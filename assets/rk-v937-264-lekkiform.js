/*! rk-v937-264-lekkiform.js — v937 (264번) 사업자 공개 노출 · 레키폼(233번) 표준 6단 · 자체 검색 DB(234번) (로컬 전용 · 푸시·배포 없음 · 외부 전송 0)
   ──────────────────────────────────────────────────────────────────────────────
   ① 내 정보(#rkHubHubBody, 신분증 카드 바로 아래 order -21) — «가게 공개 노출» 카드 1장
      · 개인 고객(승용차 차주 등) = 무조건 비공개 고정(스위치 없음 · 검색 노출 0% · 공개 항목 저장 0)
      · 사업자(업종 자동 분류 rk931 또는 내 정보 사업자 값) = 본인이 [공개 노출 ON/OFF] 스위치로만 공개
        → 기본값 OFF · 명시적으로 켤 때만 자체 검색 DB(rk937_db_v1)에 기록
      · v937 숨김 지시(#254733) — 미완성 레키폼 미리보기 버튼·6단 페이지 진입은 화면에서 숨김(자체 검색은 유지)
      · [공개 내용 편집] — 상호 · 업종 · 지역 · 한 줄 강점 · 전화번호 · 영업시간 · 서비스(4~6개) · 경력/자격
   ② 레키폼(233번) 표준 6단 — ⑴ 히어로(상호 · 업종 배지 · 한 줄 강점 · 원터치 전화/문의)
      ⑵ 핵심 서비스 4~6개 ⑶ 신뢰 · 인증 요약(사업자 확인 배지 · 경력/자격) ⑷ 현장 · 공간 사진(확대)
      ⑸ 오시는 길 · 영업시간 · 지도 버튼(tel: + 지도 길찾기) ⑹ 하단 작은 «레키로 만든 페이지» 배지
      · 민감 정보(사업자등록증 원본 이미지 · 계좌번호 · 대표자 주민번호/개인번호 · ID/PW)는 자동 제외
        (공개 레코드는 허용된 항목만 새로 만들어 쓰고, 민감 문구 · 주민번호 · 계좌/카드 형태는 걸러낸다)
   ③ 자체 검색 DB(234번) — 홈 «검색» 입구(#rk937HomeSearch) → 전체화면 «찾기»(#rk937Search)
      · 지역 + 업종(예: 호매실 전기 · 안산 렉카 · 시흥 타이어) → 외부 포털로 나가지 않고 앱 안에서 검색
      · 184번 광고 분리: «광고 · 스폰서» 칸(배지) 과 «일반» 칸을 나눠 보여 준다(1호 시드 (주)하나전기 = 스폰서)
      · 결과 카드 탭 → 작은 «연락처 요약» 시트(#rk937Sheet: 상호·업종·지역·한 줄 소개 + 전화 걸기·지도 길찾기·문의)
   ④ 뒤로가기 LIFO (talk-mode rkStack 공용) — 연락처 시트 → 검색 목록 → 홈/내 정보
   ⑤ 영구 디자인 헌법 — 100% 전체화면(뒤 비침 0 · 양옆 여백 0) · 옛 유니코드 이모지 0(컬러 SVG) ·
      안내글 최소 · 차분한 흰/연회색/소프트 블루 · 터치 44px+
   검증 API: window.__rk937 = { ver, state(), openSearch(), closeSearch(), setQuery(), search(),
              toggle(on), save(fields), openPreview(), openForm(id), closeForm(), openZoom(i), closeZoom(),
              record(id), db(), tick(), el() }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk937 && window.__rk937.ver === '937') return;

  var VER = '937';
  var LS_DB = 'rk937_db_v1';
  var LS_BIZ = 'rk937_biz_v1';
  var STK_SEARCH = 'rk937search', STK_FORM = 'rk937form', STK_ZOOM = 'rk937zoom', STK_SHEET = 'rk937sheet';
  var OPEN_KEYS = [STK_ZOOM, STK_FORM, STK_SHEET, STK_SEARCH];

  /* ══ 아이콘 — 전부 컬러/라인 SVG (옛 유니코드 이모지 0) ═══════════════════ */
  var IC = {
    search: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.6" cy="10.6" r="6.3" fill="#dbeafe" stroke="#1d5bd8" stroke-width="2.2"/><path d="m15.4 15.4 4.7 4.7" fill="none" stroke="#1d5bd8" stroke-width="2.6" stroke-linecap="round"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.8 5 7.8 12l7 7" fill="none" stroke="#334155" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
    caret: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 5.5 6.8 6.5-6.8 6.5" fill="none" stroke="#94a9c4" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    shop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.4 10.2v8.6c0 .8.7 1.5 1.5 1.5h12.2c.8 0 1.5-.7 1.5-1.5v-8.6" fill="#e0edff"/><path d="M2.9 10h18.2l-1.1-3.4a1.6 1.6 0 0 0-1.5-1.1H6.5a1.6 1.6 0 0 0-1.5 1.1L2.9 10z" fill="#2563eb"/><path d="M9.4 20.3v-5h5.2v5" fill="#ffffff" stroke="#2563eb" stroke-width="1.5"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.7 3.6h2.5c.4 0 .8.3.9.7l1 3.4c.1.4 0 .8-.3 1L10 10.2a12 12 0 0 0 3.8 3.8l1.5-1.8c.3-.3.7-.4 1.1-.3l3.4 1c.4.1.7.5.7.9v2.5c0 1.1-.9 2-2 2C9.5 18.3 5.7 14.5 5.7 5.6c0-1.1.9-2 2-2z" fill="currentColor"/></svg>',
    phoneC: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#16a34a"/><path d="M7.9 7.3h1.9c.3 0 .6.2.7.5l.7 2.4c.1.3 0 .6-.2.8l-1 1.1a9 9 0 0 0 2.9 2.9l1.1-1c.2-.2.5-.3.8-.2l2.4.7c.3.1.5.4.5.7v1.9c0 .8-.7 1.5-1.5 1.5-5 0-8.8-3.8-8.8-8.8 0-.8.7-1.5 1.5-1.5z" fill="#ffffff"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.6s6.6-6.5 6.6-11.1a6.6 6.6 0 1 0-13.2 0c0 4.6 6.6 11.1 6.6 11.1z" fill="#e0edff" stroke="#1d5bd8" stroke-width="1.8"/><circle cx="12" cy="10.4" r="2.4" fill="#1d5bd8"/></svg>',
    clock: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#e0edff" stroke="#1d5bd8" stroke-width="1.8"/><path d="M12 7.2V12l3.1 2" fill="none" stroke="#1d5bd8" stroke-width="2" stroke-linecap="round"/></svg>',
    shield: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 4.7 5.5v5.9c0 4.4 3 8.3 7.3 9.6 4.3-1.3 7.3-5.2 7.3-9.6V5.5z" fill="#dcfce7" stroke="#16a34a" stroke-width="1.8"/><path d="m8.4 12.1 2.5 2.5 4.8-5" fill="none" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    shieldG: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8 4.7 5.5v5.9c0 4.4 3 8.3 7.3 9.6 4.3-1.3 7.3-5.2 7.3-9.6V5.5z" fill="#dcfce7" stroke="#16a34a" stroke-width="1.8"/><path d="m8.4 12.1 2.5 2.5 4.8-5" fill="none" stroke="#16a34a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    medal: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9.2" r="5.9" fill="#fef3c7" stroke="#d97706" stroke-width="1.8"/><path d="m8.6 14.3-1.5 7.2 4.9-2.6 4.9 2.6-1.5-7.2" fill="#f59e0b"/></svg>',
    image: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.4" y="4.8" width="17.2" height="14.4" rx="3" fill="#e0edff" stroke="#1d5bd8" stroke-width="1.8"/><circle cx="8.7" cy="9.6" r="1.7" fill="#1d5bd8"/><path d="m4.6 17.4 4.6-4.5a2 2 0 0 1 2.8 0l4.3 4.3" fill="none" stroke="#1d5bd8" stroke-width="1.8" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.6" y="10.4" width="14.8" height="10.2" rx="2.8" fill="#e2e8f0" stroke="#64748b" stroke-width="1.7"/><path d="M8.2 10.4V7.6a3.8 3.8 0 0 1 7.6 0v2.8" fill="none" stroke="#64748b" stroke-width="1.9"/><circle cx="12" cy="15.4" r="1.4" fill="#64748b"/></svg>',
    mega: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 10.4v3.2c0 .6.5 1.1 1.1 1.1h2.2l6.4 3.6V5.6L6.7 9.3H4.5c-.6 0-1.1.5-1.1 1.1z" fill="#f59e0b"/><path d="M16.4 8.8a4 4 0 0 1 0 6.4M19 6.4a7.4 7.4 0 0 1 0 11.2" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.6 6.4a2.2 2.2 0 0 1 2.2-2.2h10.4a2.2 2.2 0 0 1 2.2 2.2v7.6a2.2 2.2 0 0 1-2.2 2.2h-6.1l-3.9 3a.5.5 0 0 1-.8-.4v-2.6h-1.6a2.2 2.2 0 0 1-2.2-2.2V6.4z" fill="currentColor"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5.4 12.4 4.3 4.3 8.9-9" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    eye: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.8 12s3.2-6.2 9.2-6.2S21.2 12 21.2 12s-3.2 6.2-9.2 6.2S2.8 12 2.8 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/></svg>',
    pen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.6 4.2a2.2 2.2 0 0 1 3.1 3.1L8.5 17.5l-4.2 1 1-4.2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M14.2 5.6 17.3 8.7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.2 10.6 12 3.6l7.8 7v8.4c0 .8-.6 1.4-1.4 1.4H5.6c-.8 0-1.4-.6-1.4-1.4z" fill="#e0edff" stroke="#1d5bd8" stroke-width="1.8"/></svg>'
  };

  /* ══ 업종 프리셋 — rk931 업종 id 와 같은 이름 (서비스 4~6 기본값 · 검색 낱말) ═══ */
  var PRESETS = {
    tow:       { label: '렉카 · 견인',     kw: '렉카 레커 견인 구난 긴급출동 토잉', svc: ['24시 긴급견인', '사고 차량 견인', '구난 출동', '장거리 운송'] },
    cargo:     { label: '화물 · 운송',     kw: '화물 화물차 운송 용달 윙바디 카고 탑차 장거리', svc: ['화물 운송', '용달 배송', '윙바디 운송', '장거리 운송'] },
    bodyshop:  { label: '공업사 · 정비',   kw: '공업사 정비 카센터 타이어 판금 도장 수리 오일', svc: ['엔진 · 오일 정비', '타이어 교환', '판금 · 도장', '사고 수리'] },
    carwash:   { label: '세차 · 광택',     kw: '세차 세차장 광택 코팅 디테일링', svc: ['손세차', '광택 코팅', '실내 크리닝', '하부 세차'] },
    logistics: { label: '보험 · 물류',     kw: '물류 보험 배차 운송 주선 창고', svc: ['물류 배차', '운송 주선', '창고 보관', '보험 안내'] },
    food:      { label: '분식 · 음식점',   kw: '김밥 분식 음식점 식당 카페 치킨 도시락 떡볶이', svc: ['김밥', '라면 · 떡볶이', '도시락', '포장 · 배달'] },
    beauty:    { label: '미용 · 네일',     kw: '미용실 미용 헤어 이발 네일 피부', svc: ['커트', '펌 · 염색', '네일 케어', '헤어 클리닉'] },
    academy:   { label: '학원 · 헬스',     kw: '학원 과외 교습 헬스 요가 필라테스 태권도', svc: ['기초 수업', '주말 특강', '1:1 상담', '체험 수업'] },
    interior:  { label: '인테리어 · 설비', kw: '인테리어 설비 전기 누전 승압 증설 조명 배관 공사 수리', svc: ['누전공사', '승압공사', '증설공사', '조명공사', '배관 설비', '인테리어'] },
    realty:    { label: '부동산 · 숙박',   kw: '부동산 중개 숙박 펜션 모텔 호텔', svc: ['매매 · 전세 상담', '월세 상담', '상가 중개', '숙박 예약'] },
    medical:   { label: '병원 · 상담',     kw: '병원 의원 한의원 치과 약국 상담 클리닉', svc: ['진료 예약', '건강 검진', '상담', '예방 접종'] },
    taksong:   { label: '탁송 · 대리',     kw: '탁송 대리운전 대리 용차', svc: ['신차 탁송', '장거리 탁송', '대리운전', '용차'] }
  };
  var BIZ_INDS = { tow: 1, cargo: 1, bodyshop: 1, carwash: 1, logistics: 1, food: 1, beauty: 1, academy: 1, interior: 1, realty: 1, medical: 1 };
  var BIZ_REGS = { ownerDriver: 1, tow: 1, logistics: 1, bodyshop: 1, etc: 1 };
  var DEF_SVC = ['전문 상담', '현장 방문', '견적 안내', '사후 관리'];

  /* ══ 1호 시드 (234번 · 233번 기준) — (주)하나전기 (수원 · 호매실 · 전기) ═════ */
  var SEED = {
    id: 'seed-hanajungi', acct: 'seed', sponsor: true, verified: true,
    name: '(주)하나전기', industry: '전기공사', indKey: 'interior',
    region: '수원 · 호매실',
    strength: '출장전문부터 인테리어전기까지, 한 곳에서',
    desc: '30년 이상 경험의 전기 전문 기업입니다.',
    phone: '031-271-0482', phone2: '010-2215-6150',
    hours: '월~토 08:00 – 18:00 · 일요일 휴무',
    addr: '경기도 수원시 권선구 호매실로90번길 24 프리마비즈타워 441호',
    services: ['전기공사 출장전문', '누전공사', '승압공사', '증설공사', '조명공사', '인테리어전기'],
    career: '30년 이상 경력',
    bizNo: '631-81-02719',
    kw: '전기 전기공사 누전 승압 증설 조명 인테리어전기 호매실 수원 권선구 출장',
    photos: [
      { src: 'hanajungi/assets/door.jpg', cap: '정문 · (주)하나전기 441호' },
      { src: 'hanajungi/assets/office.jpg', cap: '회의실 · 사무실' },
      { src: 'hanajungi/assets/awards.jpg', cap: '위촉장 · 표창장 진열장' },
      { src: 'hanajungi/assets/shelves.jpg', cap: '전기 · 조명 자재 창고' },
      { src: 'hanajungi/assets/pnl.jpg', cap: '자동제어 배전반' },
      { src: 'hanajungi/assets/pole.jpg', cap: '전신주 인입 작업' },
      { src: 'hanajungi/assets/ct.jpg', cap: '계량기함' },
      { src: 'hanajungi/assets/acb.jpg', cap: '대형 수전 설비' }
    ]
  };

  var S = {
    ticks: 0, tier: '', q: '', results: null, lastSig: '',
    searchOpen: false, formOpen: false, zoomOpen: false,
    formRec: null, formMode: '', zoomIdx: -1, sheetOpen: false, sheetRec: null,
    clicks: {}, errors: [], dbBuilt: 0
  };

  /* ── 공통 도구 ─────────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function trim(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 90)); if (S.errors.length > 8) S.errors.shift(); } catch (e0) {} }
  function setText(elId, v) { var e = id(elId); if (e && e.textContent !== v) e.textContent = v; }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { logErr('ls', e); return false; } }
  function vib(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e0) {} }
  function digits(s) { return String(s == null ? '' : s).replace(/\D/g, ''); }

  function toast(msg) {
    var t = id('rk937Toast');
    if (!t) {
      t = document.createElement('div'); t.id = 'rk937Toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      (document.body || document.documentElement).appendChild(t);
    }
    t.textContent = String(msg || '');
    t.classList.add('is-on');
    try { clearTimeout(toast._t); } catch (e0) {}
    toast._t = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e) {} }, 2300);
  }

  /* ── talk-mode rkStack 공용 LIFO (v926 한성재와 같은 방식) ──────────────── */
  function rkStackArr() { try { var s = window.__talk && window.__talk.rkStack; return (s && s.push) ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = rkStackArr(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkPush(key, closeFn) {
    var st = rkStackArr(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e) {}
    try { if (window.__talk && typeof window.__talk.syncHistory === 'function') window.__talk.syncHistory(); } catch (e2) {}
    return true;
  }
  function stkRemove(key) {
    var st = rkStackArr(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    if (wasTop) { try { history.back(); } catch (e) {} }
    return true;
  }
  function stackKeys() { var st = rkStackArr(); if (!st) return []; return st.map(function (x) { return x && x.key; }); }

  /* ══ 프로필 · 업종 읽기 ══════════════════════════════════════════════════ */
  function profileRaw() {
    try { if (window.__rk101 && typeof window.__rk101.profile === 'function') { var p = window.__rk101.profile(); if (p && typeof p === 'object') return p; } } catch (e) {}
    var j = lsGet('rk101_profile_v1', null); return (j && typeof j === 'object') ? j : {};
  }
  function acctOf() {
    var p = profileRaw();
    var ph = String(p.phone || '').replace(/\D/g, '');
    if (ph.length >= 9) return 'p' + ph;
    var nm = String(p.name || p.nick || '').replace(/\s+/g, '').toLowerCase();
    if (nm) return 'n' + encodeURIComponent(nm).slice(0, 24);
    return 'guest';
  }
  function indOf() {
    try { var s = window.__rk931 && window.__rk931.state ? window.__rk931.state() : null; if (s && s.ind && s.ind.id) return s.ind; } catch (e0) {}
    var j = lsGet('rk931_ind_v1_' + acctOf(), null);
    if (j && j.id) return j;
    return null;
  }
  /* 개인 고객 vs 사업자 — 개인 고객은 무조건 비공개 고정 */
  function tierOf() {
    var p = profileRaw(), b = (p && p.biz && typeof p.biz === 'object') ? p.biz : {};
    if (trim(b.name) || trim(b.regNo) || trim(b.ceo) || trim(b.uptae) || trim(b.jongmok)) return 'biz';
    var ind = indOf(); var indId = ind && ind.id;
    if (indId && BIZ_INDS[indId]) return 'biz';
    var rt = String((p && p.regType) || '');
    if (rt === 'personal' || rt === 'taksong') return 'personal';
    if (BIZ_REGS[rt]) return 'biz';
    if (indId === 'personal' || indId === 'taksong') return 'personal';
    return 'none';
  }

  function regionOf(addr) {
    var a = trim(addr); if (!a) return '';
    var PROV = /^(경기도|경기|서울특별시|서울|인천광역시|인천|부산광역시|부산|대구광역시|대구|광주광역시|광주|대전광역시|대전|울산광역시|울산|세종특별자치시|세종|강원특별자치도|강원|충청북도|충북|충청남도|충남|전북특별자치도|전북|전라남도|전남|경상북도|경북|경상남도|경남|제주특별자치도|제주)$/;
    var toks = a.split(/\s+/).filter(function (t) { return t && !PROV.test(t); });
    return toks.slice(0, 2).join(' ');
  }

  /* ══ 민감 정보 차단 — 공개 항목에는 허용된 것만 새로 만든다 ═══════════════ */
  var SENS_RE = /(계좌|은행\s*\d|주민(등록)?\s*번호|비밀번호|패스워드|password|passwd|(^|[^a-z])pw([^a-z]|$)|아이디\s*[:：]|로그인\s*(정보|비번)|CVC|보안\s*코드)/i;
  function scrub(v) {
    var s = trim(v); if (!s) return '';
    if (SENS_RE.test(s)) return '';                                   /* 계좌 · 주민번호 · ID/PW 문구 = 통째로 제외 */
    s = s.replace(/\d{6}\s*[-–]\s*[1-4]\d{6}/g, '');                   /* 주민등록번호 형태 */
    s = s.replace(/(?:\d{4}\s*[-–]\s*){3}\d{4}/g, '');                 /* 카드번호 4-4-4-4 */
    s = s.replace(/\d{2,4}\s*[-–]\s*\d{2,6}\s*[-–]\s*\d{5,7}/g, function (m) {
      return digits(m).length >= 12 ? '' : m;                         /* 12자리 이상 계좌 형태만 제거(전화·사업자번호 보존) */
    });
    return trim(s.replace(/\s{2,}/g, ' '));
  }
  function cleanPhone(v) { return trim(String(v == null ? '' : v).replace(/[^\d+\-() ]/g, '')); }

  /* ══ 업종 · 폼 값 ════════════════════════════════════════════════════════ */
  function bizKey(acct) { return LS_BIZ + '_' + (acct || acctOf()); }
  function bizStore(acct) {
    var s = lsGet(bizKey(acct), null);
    if (!s || typeof s !== 'object') s = {};
    if (typeof s.on !== 'boolean') s.on = false;
    if (!s.form || typeof s.form !== 'object') s.form = {};
    return s;
  }
  function saveBizStore(st, acct) { st.updatedAt = now(); return lsSet(bizKey(acct), st); }

  function defaultServices(indId) { var P = PRESETS[indId]; return (P && P.svc) ? P.svc.slice() : DEF_SVC.slice(); }

  function derivedForm() {
    var p = profileRaw(), b = (p && p.biz) || {};
    var ind = indOf(); var indId = ind && ind.id;
    var d = {
      name: trim(b.name) || '',
      industry: trim(b.uptae) || (ind && (trim(ind.label) || trim(ind.badge))) || '',
      region: regionOf(b.addr),
      strength: trim(p.statusMsg) || '',
      phone: cleanPhone(p.phone || ''),
      hours: '',
      services: defaultServices(indId).join(', '),
      career: ''
    };
    return d;
  }
  function currentForm() {
    var d = derivedForm(), st = bizStore().form || {}, out = {};
    ['name', 'industry', 'region', 'strength', 'phone', 'hours', 'services', 'career'].forEach(function (k) {
      var v = trim(st[k]); out[k] = v || d[k] || '';
    });
    out.phone = cleanPhone(out.phone);
    return out;
  }

  function parseServices(str, indId) {
    var raw = String(str == null ? '' : str).split(/[,\n·\/]+/).map(trim).filter(Boolean);
    var out = [];
    for (var i = 0; i < raw.length && out.length < 6; i++) { var s = scrub(raw[i]); if (s && out.indexOf(s) < 0) out.push(s); }
    if (out.length < 4) {
      var d = defaultServices(indId);
      for (var j = 0; j < d.length && out.length < 4; j++) if (out.indexOf(d[j]) < 0) out.push(d[j]);
    }
    return out.slice(0, 6);
  }

  /* ══ 공개 레코드 · 자체 검색 DB (234번) ══════════════════════════════════ */
  function publicPhotos(p) {
    var arr = (p && Array.isArray(p.photos)) ? p.photos : [];
    var out = [];
    for (var i = 0; i < arr.length && out.length < 6; i++) {
      var s = String(arr[i] || '');
      if (/^data:image\//.test(s)) out.push({ src: s, cap: '현장 · 공간 사진 ' + (out.length + 1) });
    }
    return out;   /* p.docs(사업자등록증·자동차등록증 원본) 는 절대 넣지 않는다 */
  }

  function recordFromForm(acct, f, st) {
    var p = profileRaw(), b = (p && p.biz) || {};
    var own = (acct === acctOf());
    var indId = (st && st.ind) || (indOf() && indOf().id) || 'etc';
    var P = PRESETS[indId] || null;
    var name = scrub(f.name); if (!name) return null;
    var rec = {
      id: 'u:' + acct, acct: acct, sponsor: false, verified: false,
      name: name,
      industry: scrub(f.industry) || (P ? P.label : '사업자'),
      indKey: indId,
      region: scrub(f.region),
      strength: scrub(f.strength),
      desc: '',
      phone: cleanPhone(scrub(f.phone)),
      hours: scrub(f.hours),
      addr: own ? scrub(b.addr) : '',
      services: parseServices(f.services, indId),
      career: scrub(f.career),
      kw: (P ? P.kw : ''),
      photos: own ? publicPhotos(p) : [],
      bizNo: '',
      updatedAt: now()
    };
    if (own && rec.verified !== true) {
      if (trim(b.regNo) || trim(b.name)) { rec.verified = true; rec.bizNo = trim(b.regNo) ? trim(b.regNo) : ''; }
    }
    return rec;
  }

  function readDb() {
    var j = lsGet(LS_DB, null);
    if (j && Array.isArray(j.items)) return j;
    return { ver: 937, updatedAt: 0, items: [] };
  }
  function rebuildDb() {
    var items = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf(LS_BIZ + '_') !== 0) continue;
        var acct = k.slice((LS_BIZ + '_').length);
        var st = lsGet(k, null);
        if (!st || st.on !== true || !st.form) continue;
        if (acct === acctOf() && tierOf() !== 'biz') {             /* 개인 고객은 무조건 비공개 고정(옛 저장값도 내보내지 않고 끈다) */
          if (st.on === true) { st.on = false; lsSet(k, st); }
          continue;
        }
        var rec = recordFromForm(acct, st.form, st);
        if (rec) items.push(rec);
      }
    } catch (e) { logErr('rebuildDb', e); }
    lsSet(LS_DB, { ver: 937, updatedAt: now(), items: items });
    S.dbBuilt++;
    return items;
  }
  function allRecords() { return [SEED].concat(readDb().items); }
  function recById(rid) {
    if (!rid) return null;
    if (rid === SEED.id) return SEED;
    var items = readDb().items;
    for (var i = 0; i < items.length; i++) if (items[i].id === rid) return items[i];
    return null;
  }

  /* ══ 검색 (지역 + 업종 · 외부 포털 0) ═══════════════════════════════════ */
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, '').replace(/[·・.,!?'"()\[\]{}<>\/\\_\-~]/g, ''); }
  function scoreRec(rec, toks) {
    if (!toks.length) return 1;
    var hn = norm(rec.name), hi = norm(rec.industry), hr = norm(rec.region), ha = norm(rec.addr);
    var hst = norm(rec.strength), hd = norm(rec.desc), hs = norm((rec.services || []).join(' ')), hk = norm(rec.kw || ''), hc = norm(rec.career || '');
    var all = hn + ' ' + hi + ' ' + hr + ' ' + ha + ' ' + hst + ' ' + hd + ' ' + hs + ' ' + hk + ' ' + hc;
    var sc = 0;
    for (var i = 0; i < toks.length; i++) {
      var t = toks[i]; if (all.indexOf(t) < 0) return 0;
      var one = 0;
      if (hn.indexOf(t) >= 0) one += 90;
      if (hi.indexOf(t) >= 0) one += 50;
      if (hs.indexOf(t) >= 0) one += 35;
      if (hk.indexOf(t) >= 0) one += 30;
      if (hr.indexOf(t) >= 0) one += 28;
      if (ha.indexOf(t) >= 0) one += 18;
      if (hst.indexOf(t) >= 0) one += 12;
      if (hd.indexOf(t) >= 0) one += 8;
      if (hc.indexOf(t) >= 0) one += 8;
      sc += one || 5;
    }
    if (rec.verified) sc += 4;
    return sc;
  }
  function runQuery(qv) {
    var raw = trim(qv);
    var toks = raw ? raw.split(/\s+/).map(norm).filter(Boolean) : [];
    var out = { q: raw, sponsor: [], general: [], total: 0 };
    var all = allRecords();
    for (var i = 0; i < all.length; i++) {
      var r = all[i]; var sc = scoreRec(r, toks); if (!sc) continue;
      if (r.sponsor) out.sponsor.push({ rec: r, s: sc }); else out.general.push({ rec: r, s: sc });
    }
    out.general.sort(function (a, b) { if (b.s !== a.s) return b.s - a.s; return (b.rec.updatedAt || 0) - (a.rec.updatedAt || 0); });
    out.total = out.sponsor.length + out.general.length;
    out.sponsorRecs = out.sponsor.map(function (x) { return x.rec; });
    out.generalRecs = out.general.map(function (x) { return x.rec; });
    return out;
  }

  /* ══ 공개 노출 ON/OFF · 저장 ═════════════════════════════════════════════ */
  function setExposure(on) {
    on = !!on;
    var tier = tierOf();
    if (tier !== 'biz') {
      toast(tier === 'personal' ? '개인 고객은 검색에 노출되지 않아요' : '사업자만 공개할 수 있어요');
      return false;
    }
    var st = bizStore();
    if (on) {
      var f = currentForm();
      if (!f.name) { toast('상호를 먼저 적어 주세요'); openEditPanel(true); return false; }
      st.form = f; st.ind = (indOf() && indOf().id) || st.ind || 'etc';
      st.on = true;
    } else { st.on = false; }
    saveBizStore(st); rebuildDb(); paintCard();
    S.clicks.toggle = (S.clicks.toggle || 0) + 1;
    vib(10);
    toast(on ? '검색에 공개했어요' : '공개를 껐어요');
    return true;
  }

  function saveFields(fields) {
    if (tierOf() !== 'biz') return false;
    var st = bizStore();
    var cur = currentForm();
    var f = {};
    ['name', 'industry', 'region', 'strength', 'phone', 'hours', 'services', 'career'].forEach(function (k) {
      f[k] = (fields && fields[k] != null) ? trim(fields[k]) : cur[k];
    });
    if (!f.name) { toast('상호를 먼저 적어 주세요'); return false; }
    st.form = f; st.ind = (indOf() && indOf().id) || st.ind || 'etc';
    saveBizStore(st); rebuildDb(); paintCard();
    S.clicks.save = (S.clicks.save || 0) + 1;
    toast('저장했어요');
    return true;
  }

  /* ══ ① 내 정보 «가게 공개 노출» 카드 ═════════════════════════════════════ */
  function editHtml() {
    return '<div class="rk937-ed-g">' +
      '<label>상호<input id="rk937InName" type="text" maxlength="40" autocomplete="off" placeholder="예: 목감전기"></label>' +
      '<label>업종<input id="rk937InIndustry" type="text" maxlength="30" autocomplete="off" placeholder="예: 전기공사"></label>' +
      '<label>지역<input id="rk937InRegion" type="text" maxlength="30" autocomplete="off" placeholder="예: 시흥 목감동"></label>' +
      '<label>전화번호<input id="rk937InPhone" type="tel" inputmode="tel" maxlength="20" autocomplete="off" placeholder="예: 031-000-0000"></label>' +
      '<label class="wide">한 줄 강점<input id="rk937InStrength" type="text" maxlength="50" autocomplete="off" placeholder="예: 24시 출동 · 정품 부품"></label>' +
      '<label class="wide">영업시간<input id="rk937InHours" type="text" maxlength="50" autocomplete="off" placeholder="예: 연중무휴 09:00 – 20:00"></label>' +
      '<label class="wide">서비스 4~6개<input id="rk937InServices" type="text" maxlength="120" autocomplete="off" placeholder="쉼표로 구분 · 예: 누전공사, 승압공사, 조명공사, 증설공사"></label>' +
      '<label class="wide">경력 · 자격<input id="rk937InCareer" type="text" maxlength="40" autocomplete="off" placeholder="예: 경력 15년 · 전기공사업"></label>' +
    '</div>' +
    '<button type="button" class="rk937-c-btn is-main is-wide" id="rk937Save">' + IC.check + '저장</button>' +
    '<p class="rk937-ed-fine">사업자등록증 사본 · 계좌번호 · 주민번호는 공개하지 않아요</p>';
  }

  function ensureCard() {
    var body = id('rkHubHubBody'); if (!body) return null;
    var c = id('rk937Card');
    if (!c) {
      c = document.createElement('section');
      c.id = 'rk937Card'; c.className = 'rk937-card'; c.setAttribute('aria-label', '가게 공개 노출');
      c.innerHTML =
        '<div class="rk937-c-hd">' +
          '<span class="rk937-c-ic" aria-hidden="true">' + IC.shop + '</span>' +
          '<div class="rk937-c-ttl"><b>가게 공개 노출</b><span id="rk937CState">비공개</span></div>' +
          '<button type="button" class="rk937-sw" id="rk937Sw" role="switch" aria-checked="false" aria-label="공개 노출"><i></i></button>' +
          '<span class="rk937-lockpill" id="rk937LockPill">' + IC.lock + '비공개 고정</span>' +
        '</div>' +
        '<div class="rk937-c-biz" id="rk937BizBox">' +
          /* v937 (숨김 지시 #254733) — 미완성 레키폼 미리보기 버튼 제거 · 공개 스위치·편집만 */
          '<div class="rk937-c-acts">' +
            '<button type="button" class="rk937-c-btn is-main" id="rk937EditBtn" aria-expanded="false">' + IC.pen + '공개 내용 편집</button>' +
          '</div>' +
          '<div class="rk937-edit" id="rk937EditPanel" hidden>' + editHtml() + '</div>' +
        '</div>' +
        '<div class="rk937-c-lock" id="rk937LockBox">' + IC.lock +
          '<div><b id="rk937LockT">비공개 고정</b><span id="rk937LockS">개인 고객은 검색에 노출되지 않아요</span></div>' +
        '</div>';
      body.appendChild(c);
      var sw = id('rk937Sw');
      if (sw) sw.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} setExposure(sw.getAttribute('aria-checked') !== 'true'); });
      var eb = id('rk937EditBtn');
      if (eb) eb.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        var pan = id('rk937EditPanel'); if (!pan) return;
        if (pan.hidden) openEditPanel(true); else { pan.hidden = true; eb.setAttribute('aria-expanded', 'false'); }
      });
      var sv = id('rk937Save');
      if (sv) sv.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        var f = {
          name: (id('rk937InName') || {}).value || '', industry: (id('rk937InIndustry') || {}).value || '',
          region: (id('rk937InRegion') || {}).value || '', strength: (id('rk937InStrength') || {}).value || '',
          phone: (id('rk937InPhone') || {}).value || '', hours: (id('rk937InHours') || {}).value || '',
          services: (id('rk937InServices') || {}).value || '', career: (id('rk937InCareer') || {}).value || ''
        };
        if (saveFields(f)) { var pan = id('rk937EditPanel'); if (pan) pan.hidden = true; var eb2 = id('rk937EditBtn'); if (eb2) eb2.setAttribute('aria-expanded', 'false'); }
      });
    }
    return c;
  }

  function fillEditInputs() {
    var f = currentForm();
    var set = function (elId, v) { var e = id(elId); if (e && e.value !== v) e.value = v; };
    set('rk937InName', f.name || ''); set('rk937InIndustry', f.industry || ''); set('rk937InRegion', f.region || '');
    set('rk937InStrength', f.strength || ''); set('rk937InPhone', f.phone || ''); set('rk937InHours', f.hours || '');
    set('rk937InServices', f.services || ''); set('rk937InCareer', f.career || '');
  }
  function openEditPanel(focusName) {
    ensureCard();
    var pan = id('rk937EditPanel'); if (!pan) return false;
    fillEditInputs();
    pan.hidden = false;
    var eb = id('rk937EditBtn'); if (eb) eb.setAttribute('aria-expanded', 'true');
    if (focusName) { try { var n = id('rk937InName'); if (n) n.focus(); } catch (e0) {} }
    try { if (pan.scrollIntoView) pan.scrollIntoView({ block: 'nearest' }); } catch (e1) {}
    return true;
  }

  function paintCard() {
    var c = id('rk937Card'); if (!c) return;
    var tier = tierOf(); S.tier = tier;
    var st = bizStore(); var on = (tier === 'biz' && st.on === true);
    if (c.getAttribute('data-tier') !== tier) c.setAttribute('data-tier', tier);
    if (c.getAttribute('data-on') !== (on ? '1' : '0')) c.setAttribute('data-on', on ? '1' : '0');
    var isBiz = (tier === 'biz');
    var show = function (elId, v) { var e = id(elId); if (e && e.hidden === v) e.hidden = !v; };
    show('rk937Sw', isBiz); show('rk937LockPill', !isBiz); show('rk937BizBox', isBiz); show('rk937LockBox', !isBiz);
    var sw = id('rk937Sw');
    if (sw) { var a = on ? 'true' : 'false'; if (sw.getAttribute('aria-checked') !== a) sw.setAttribute('aria-checked', a); }
    setText('rk937CState', isBiz ? (on ? '공개 중 · 검색에 보여요' : '비공개 · 검색에 안 보여요')
      : (tier === 'personal' ? '개인 고객 · 비공개 고정' : '사업자만 공개할 수 있어요'));
    if (!isBiz) {
      setText('rk937LockT', tier === 'personal' ? '비공개 고정' : '사업자만 공개');
      setText('rk937LockS', tier === 'personal' ? '개인 고객은 검색에 노출되지 않아요' : '업종을 사업자로 고르면 공개할 수 있어요');
    }
  }

  /* ══ 홈 «검색» 입구 ══════════════════════════════════════════════════════ */
  function ensureHomeEntry() {
    var b = id('rk937HomeSearch');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.id = 'rk937HomeSearch'; b.className = 'rk937-homesearch';
      b.setAttribute('aria-label', '앱 안에서 찾기 — 지역이나 업종 검색');
      b.innerHTML = IC.search + '<span>검색</span>';
      b.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} openSearch(); });
      (document.body || document.documentElement).appendChild(b);
    }
    return b;
  }
  function tickHomeEntry() {
    var b = ensureHomeEntry(); if (!b) return;
    var view = ''; try { view = String((window.__talk && window.__talk.state && window.__talk.state.view) || ''); } catch (e0) {}
    var H = document.documentElement;
    var hide = false;
    if (view !== 'home') hide = true;
    if (H.classList.contains('rk101-screen-open') || H.classList.contains('rk927-topoff') || H.classList.contains('rk937-open')) hide = true;
    /* v938 — 레키톡 대화창(rk71-min) · 음성방(rk104-on · #rk104Root)이 열리면 검색 알약 즉시 숨김(뒤로가기·레키 얼굴 겹침 0px²) */
    if (H.classList.contains('rk71-min') || H.classList.contains('rk104-on')) hide = true;
    try { var vr = id('rk104Root'); if (vr && !vr.hidden) hide = true; } catch (eVR) {}
    try { var nvb = id('rk930NewVer'); if (nvb) { var nr = nvb.getBoundingClientRect(); if (nr.width > 1 && nr.height > 1) hide = true; } } catch (eNV) {}
    try {
      var ov = document.querySelector('.rk101-screen:not([hidden]), #rk932Root:not([hidden]), #rk929Root:not([hidden]), #rk823All:not([hidden])');
      if (ov) hide = true;
    } catch (e1) {}
    if (b.hidden !== hide) b.hidden = hide;
    if (hide) return;
    /* 위치 — 상단 고정 칩(톡 소리 · 드라이브 · 전체)과 겹치지 않는 빈칸에 놓는다 */
    var drv = id('rkV921HomeBtn'), snd = id('rk860xSndBtn');
    var w = window.innerWidth || 412;
    var end = w - 8;
    try { if (drv) { var d = drv.getBoundingClientRect(); if (d.width > 1 && d.left > 4) end = Math.round(d.left) - 6; } } catch (e2) {}
    var left = 8;
    try { if (snd) { var s = snd.getBoundingClientRect(); if (s.width > 1 && s.height > 1) left = Math.round(s.right) + 6; } } catch (e3) {}
    var avail = end - left;
    if (avail < 54) { b.hidden = true; return; }
    var bw = Math.min(avail, 240);
    if (b.style.left !== left + 'px') b.style.left = left + 'px';
    if (b.style.width !== bw + 'px') b.style.width = bw + 'px';
    if (b.style.maxWidth !== bw + 'px') b.style.maxWidth = bw + 'px';
  }

  /* ══ ② «찾기» 전체화면 (자체 검색 DB) ════════════════════════════════════ */
  function cardHtml(rec, isAd) {
    var top = '<b>' + esc(rec.name) + '</b>';
    if (isAd) top += '<em class="rk937-ad">광고 · 스폰서</em>';
    else if (rec.verified) top += '<em class="rk937-vf">' + IC.shield + '사업자 확인</em>';
    var sub = [rec.industry, rec.region].filter(Boolean).join(' · ');
    return '<button type="button" class="rk937-rcard' + (isAd ? ' is-ad' : '') + '" data-rk937-open="' + esc(rec.id) + '" aria-label="' + esc(rec.name) + ' 연락처 보기">' +
      '<span class="rk937-rc-ic" aria-hidden="true">' + IC.shop + '</span>' +
      '<span class="rk937-rc-tx">' +
        '<span class="rk937-rc-top">' + top + '</span>' +
        (sub ? '<span class="rk937-rc-sub">' + esc(sub) + '</span>' : '') +
        (rec.strength ? '<span class="rk937-rc-desc">' + esc(rec.strength) + '</span>' : '') +
      '</span>' +
      '<span class="rk937-rc-go" aria-hidden="true">' + IC.caret + '</span>' +
    '</button>';
  }

  function ensureSearch() {
    var el = id('rk937Search');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rk937Search'; el.className = 'rk937-scr'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '렉카연대 찾기');
    el.innerHTML =
      '<div class="rk937-shell">' +
        '<header class="rk937-hd">' +
          '<button type="button" class="rk937-ib" id="rk937SerBack" aria-label="뒤로 가기">' + IC.back + '</button>' +
          '<div class="rk937-hd-ttl"><b>렉카연대 찾기</b></div>' +
        '</header>' +
        '<form class="rk937-ser" id="rk937SerForm" role="search" autocomplete="off">' +
          '<span class="rk937-ser-ic" aria-hidden="true">' + IC.search + '</span>' +
          '<input id="rk937SerQ" class="rk937-ser-q" type="search" inputmode="search" enterkeyhint="search" autocomplete="off" placeholder="지역 · 업종 (예: 호매실 전기)" aria-label="지역과 업종 검색">' +
          '<button type="submit" class="rk937-ser-go" id="rk937SerGo">검색</button>' +
        '</form>' +
        '<div class="rk937-chips" id="rk937Chips" role="group" aria-label="추천 검색어">' +
          '<button type="button" data-q="호매실 전기">호매실 전기</button>' +
          '<button type="button" data-q="안산 렉카">안산 렉카</button>' +
          '<button type="button" data-q="시흥 타이어">시흥 타이어</button>' +
        '</div>' +
        '<div class="rk937-scroll" id="rk937List" aria-live="polite"></div>' +
      '</div>';
    (document.body || document.documentElement).appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-rk937-open], #rk937SerBack, #rk937Chips button') : null;
      if (!t) return;
      if (t.id === 'rk937SerBack') { try { e.preventDefault(); } catch (e0) {} closeSearch(); return; }
      var qv = t.getAttribute('data-q');
      if (qv) { try { e.preventDefault(); } catch (e1) {} setQuery(qv, true); return; }
      var oid = t.getAttribute('data-rk937-open');
      if (oid) { try { e.preventDefault(); } catch (e2) {} var rec = recById(oid); if (rec) openSheet(rec); }
    });
    var fm = id('rk937SerForm');
    if (fm) fm.addEventListener('submit', function (e) { try { e.preventDefault(); } catch (e0) {} setQuery((id('rk937SerQ') || {}).value || '', false); });
    var qi = id('rk937SerQ');
    if (qi) qi.addEventListener('input', function () { S.q = String(qi.value || ''); paintResults(); });
    return el;
  }

  function paintResults() {
    var r = runQuery(S.q);
    S.results = { q: r.q, sponsor: r.sponsorRecs.map(function (x) { return x.name; }), general: r.generalRecs.map(function (x) { return x.name; }), total: r.total };
    var list = id('rk937List'); if (!list) return S.results;
    var h = '';
    if (r.sponsor.length) {
      h += '<div class="rk937-sec is-ad"><span class="rk937-sec-lb"><i></i>광고 · 스폰서</span></div>';
      h += r.sponsor.map(function (x) { return cardHtml(x.rec, true); }).join('');
    }
    if (r.general.length) {
      h += '<div class="rk937-sec"><span class="rk937-sec-lb">일반</span></div>';
      h += r.general.map(function (x) { return cardHtml(x.rec, false); }).join('');
    }
    if (!r.total) {
      h += '<div class="rk937-empty">' + IC.search + '<b>공개된 가게가 아직 없어요</b><span>다른 지역이나 업종으로 찾아보세요</span></div>';
    }
    list.innerHTML = h;
    return S.results;
  }

  function setQuery(qv, updateInput) {
    S.q = String(qv == null ? '' : qv);
    var inp = id('rk937SerQ'); if (inp && updateInput) inp.value = S.q;
    var sc = id('rk937List'); if (sc) sc.scrollTop = 0;
    return paintResults();
  }

  function openSearch(qv) {
    ensureSearch();
    if (!S.searchOpen) {
      S.searchOpen = true;
      var el = id('rk937Search'); if (el) el.hidden = false;
      stkPush(STK_SEARCH, function () { closeSearch(true); });
      S.clicks.openSearch = (S.clicks.openSearch || 0) + 1;
    }
    if (typeof qv === 'string') setQuery(qv, true); else paintResults();
    syncOpenClass();
    return true;
  }
  function closeSearch(fromPop) {
    if (!S.searchOpen) return false;
    if (S.sheetOpen) { try { closeSheet(true); } catch (e0) {} }
    if (S.formOpen) { try { closeForm(true); } catch (e0) {} }
    S.searchOpen = false;
    var el = id('rk937Search'); if (el) el.hidden = true;
    S.clicks.closeSearch = (S.clicks.closeSearch || 0) + 1;
    syncOpenClass();
    if (!fromPop) stkRemove(STK_SEARCH);
    return true;
  }
  function syncOpenClass() {
    try { document.documentElement.classList.toggle('rk937-open', !!(S.searchOpen || S.sheetOpen || S.formOpen || S.zoomOpen)); } catch (e0) {}
  }

  /* ══ ③ «연락처 요약» — 검색 결과 카드 탭 → 작은 시트 (미완성 6단 레키폼 숨김 #254733) ═════ */
  function ensureSheet() {
    var el = id('rk937Sheet');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rk937Sheet'; el.className = 'rk937-sheet'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '연락처 요약');
    el.innerHTML =
      '<div class="rk937-sh-dim" data-rk937-shclose="1"></div>' +
      '<div class="rk937-sh-panel" role="document">' +
        '<div class="rk937-sh-hd">' +
          '<span class="rk937-sh-ic" aria-hidden="true">' + IC.shop + '</span>' +
          '<div class="rk937-sh-ttl"><b id="rk937ShName"></b><span id="rk937ShSub"></span></div>' +
          '<button type="button" class="rk937-sh-x" id="rk937ShX" aria-label="닫기">' + IC.x + '</button>' +
        '</div>' +
        '<div class="rk937-sh-badges" id="rk937ShBadges"></div>' +
        '<p class="rk937-sh-desc" id="rk937ShDesc" hidden></p>' +
        '<div class="rk937-sh-meta" id="rk937ShMeta"></div>' +
        '<div class="rk937-sh-acts">' +
          '<a class="rk937-sh-btn is-primary" id="rk937ShCall" href="#"><i aria-hidden="true">' + IC.phone + '</i>전화 걸기</a>' +
          '<a class="rk937-sh-btn" id="rk937ShMap" href="#" target="_blank" rel="noopener"><i aria-hidden="true">' + IC.pin + '</i>지도 길찾기</a>' +
          '<button type="button" class="rk937-sh-btn is-wide" id="rk937ShAsk"><i aria-hidden="true">' + IC.chat + '</i>문의</button>' +
        '</div>' +
      '</div>';
    (document.body || document.documentElement).appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-rk937-shclose], #rk937ShX, #rk937ShAsk') : null;
      if (!t) return;
      if (t.id === 'rk937ShAsk') { try { e.preventDefault(); } catch (e1) {} askInquiry(); return; }
      try { e.preventDefault(); } catch (e0) {}
      closeSheet();
    });
    return el;
  }

  function fillSheet(rec) {
    ensureSheet();
    var tel = digits(rec.phone || rec.phone2 || '');
    var q = trim((rec.name || '') + ' ' + (rec.addr || rec.region || ''));
    var mapHref = 'https://map.naver.com/p/search/' + encodeURIComponent(q || rec.name || '');
    var call = id('rk937ShCall'); if (call) call.setAttribute('href', tel ? ('tel:' + tel) : '#'); hideEl(call, !!tel);
    var map = id('rk937ShMap'); if (map) map.setAttribute('href', mapHref);
    setText('rk937ShName', rec.name || '');
    var sub = [rec.industry, rec.region].filter(Boolean).join(' · ');
    setText('rk937ShSub', sub); hideEl(id('rk937ShSub'), !!sub);
    var badgeHtml = '';
    if (rec.sponsor) badgeHtml += '<em class="rk937-ad">광고 · 스폰서</em>';
    else if (rec.verified) badgeHtml += '<em class="rk937-vf">' + IC.shield + '사업자 확인</em>';
    var bd = id('rk937ShBadges'); if (bd) { bd.innerHTML = badgeHtml; hideEl(bd, !badgeHtml); }
    var desc = rec.strength || rec.desc || '';
    setText('rk937ShDesc', desc); hideEl(id('rk937ShDesc'), !!desc);
    var meta = [];
    if (rec.hours) meta.push('<div class="rk937-sh-row"><span class="rk937-sh-iic" aria-hidden="true">' + IC.clock + '</span><span>' + esc(rec.hours) + '</span></div>');
    var tx = [rec.phone, rec.phone2].filter(Boolean).join(' · ');
    if (tx) meta.push('<div class="rk937-sh-row"><span class="rk937-sh-iic" aria-hidden="true">' + IC.phoneC + '</span><span>' + esc(tx) + '</span></div>');
    if (rec.addr) meta.push('<div class="rk937-sh-row"><span class="rk937-sh-iic" aria-hidden="true">' + IC.pin + '</span><span>' + esc(rec.addr) + '</span></div>');
    var mt = id('rk937ShMeta'); if (mt) { mt.innerHTML = meta.join(''); hideEl(mt, !meta.length); }
  }

  function openSheet(recOrId) {
    var rec = (typeof recOrId === 'string') ? recById(recOrId) : recOrId;
    if (!rec) return false;
    ensureSheet();
    fillSheet(rec);
    S.sheetRec = rec;
    if (!S.sheetOpen) {
      S.sheetOpen = true;
      var el = id('rk937Sheet'); if (el) el.hidden = false;
      stkPush(STK_SHEET, function () { closeSheet(true); });
      S.clicks.openSheet = (S.clicks.openSheet || 0) + 1;
    }
    syncOpenClass();
    return true;
  }
  function closeSheet(fromPop) {
    if (!S.sheetOpen) return false;
    S.sheetOpen = false;
    var el = id('rk937Sheet'); if (el) el.hidden = true;
    S.clicks.closeSheet = (S.clicks.closeSheet || 0) + 1;
    syncOpenClass();
    if (!fromPop) stkRemove(STK_SHEET);
    return true;
  }

  /* ══ ③ 레키폼 — 표준 6단 홍보 페이지 (100% 전체화면) ═════════════════════ */
  function ensureForm() {
    var el = id('rk937Form');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rk937Form'; el.className = 'rk937-scr rk937-scr-form'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '레키폼');
    el.innerHTML =
      '<div class="rk937-shell rk937f-shell">' +
        '<header class="rk937-hd">' +
          '<button type="button" class="rk937-ib" id="rk937FormBack" aria-label="뒤로 가기">' + IC.back + '</button>' +
          '<div class="rk937-hd-ttl"><b id="rk937FormTitle">레키폼</b></div>' +
          '<span class="rk937f-mode" id="rk937FormMode" hidden>미리보기</span>' +
        '</header>' +
        '<div class="rk937f-scroll" id="rk937FormScroll">' +
          '<div class="rk937f-inner">' +
            '<section class="rk937f-hero" data-sec="1">' +
              '<div class="rk937f-hero-top">' +
                '<span class="rk937f-ind" id="rk937fInd">사업자</span>' +
                '<span class="rk937f-ad" id="rk937fAd" hidden>' + IC.mega + '광고 · 스폰서</span>' +
              '</div>' +
              '<h1 class="rk937f-name" id="rk937fName">내 가게</h1>' +
              '<p class="rk937f-strength" id="rk937fStrength"></p>' +
              '<p class="rk937f-desc" id="rk937fDesc"></p>' +
              '<div class="rk937f-cta">' +
                '<a class="rk937f-btn is-primary" id="rk937fCall" href="#"><i aria-hidden="true">' + IC.phone + '</i>전화 문의</a>' +
                '<button type="button" class="rk937f-btn" id="rk937fAsk"><i aria-hidden="true">' + IC.chat + '</i>문의</button>' +
              '</div>' +
            '</section>' +
            '<section class="rk937f-sec" data-sec="2">' +
              '<h2>핵심 서비스</h2>' +
              '<div class="rk937f-svcs" id="rk937fSvcs"></div>' +
            '</section>' +
            '<section class="rk937f-sec" data-sec="3">' +
              '<h2>신뢰 · 인증</h2>' +
              '<div class="rk937f-trust" id="rk937fTrust"></div>' +
              '<p class="rk937f-fine">사업자등록증 사본 등 민감한 서류는 공개하지 않아요</p>' +
            '</section>' +
            '<section class="rk937f-sec" data-sec="4">' +
              '<h2>현장 · 공간</h2>' +
              '<div class="rk937f-gals" id="rk937fGals"></div>' +
            '</section>' +
            '<section class="rk937f-sec" data-sec="5">' +
              '<h2>오시는 길</h2>' +
              '<div class="rk937f-info">' +
                '<div class="rk937f-irow" id="rk937fHoursRow"><span class="rk937f-iic" aria-hidden="true">' + IC.clock + '</span><div><em>영업시간</em><b id="rk937fHours"></b></div></div>' +
                '<div class="rk937f-irow" id="rk937fAddrRow"><span class="rk937f-iic" aria-hidden="true">' + IC.pin + '</span><div><em>주소</em><b id="rk937fAddr"></b></div></div>' +
                '<div class="rk937f-irow" id="rk937fTelRow"><span class="rk937f-iic" aria-hidden="true">' + IC.phoneC + '</span><div><em>전화</em><b id="rk937fTel"></b></div></div>' +
              '</div>' +
              '<div class="rk937f-cta rk937f-cta2">' +
                '<a class="rk937f-btn is-primary" id="rk937fCall2" href="#"><i aria-hidden="true">' + IC.phone + '</i>전화 걸기</a>' +
                '<a class="rk937f-btn" id="rk937fMap" href="#" target="_blank" rel="noopener"><i aria-hidden="true">' + IC.pin + '</i>지도 길찾기</a>' +
              '</div>' +
            '</section>' +
            '<footer class="rk937f-foot" data-sec="6">' +
              '<span class="rk937f-made"><span class="rk937f-r" aria-hidden="true">R</span>레키로 만든 페이지</span>' +
            '</footer>' +
          '</div>' +
        '</div>' +
      '</div>';
    (document.body || document.documentElement).appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button, a, [data-rk937-gal]') : null;
      if (!t) return;
      if (t.id === 'rk937FormBack') { try { e.preventDefault(); } catch (e0) {} closeForm(); return; }
      if (t.id === 'rk937fAsk') { try { e.preventDefault(); } catch (e1) {} askInquiry(); return; }
      var gi = t.getAttribute('data-rk937-gal');
      if (gi != null) { try { e.preventDefault(); } catch (e2) {} openZoom(Number(gi)); return; }
    });
    return el;
  }

  function clearEl(el) { if (el) { try { el.innerHTML = ''; } catch (e0) {} } }
  function hideEl(el, v) { if (el && el.hidden !== !v) el.hidden = !v; }

  function fillForm(rec, mode) {
    S.formRec = rec; S.formMode = mode;
    ensureForm();
    var tel = digits(rec.phone || rec.phone2 || '');
    var q = trim((rec.name || '') + ' ' + (rec.addr || rec.region || ''));
    var mapHref = 'https://map.naver.com/p/search/' + encodeURIComponent(q || rec.name || '');
    var setA = function (elId, href) { var a = id(elId); if (a) a.setAttribute('href', href); };
    setA('rk937fCall', tel ? ('tel:' + tel) : '#');
    setA('rk937fCall2', tel ? ('tel:' + tel) : '#');
    setA('rk937fMap', mapHref);
    hideEl(id('rk937fCall'), !!tel); hideEl(id('rk937fCall2'), !!tel);
    setText('rk937fInd', rec.industry || '사업자');
    hideEl(id('rk937fAd'), !!rec.sponsor);
    setText('rk937fName', rec.name || '내 가게');
    setText('rk937fStrength', rec.strength || ''); hideEl(id('rk937fStrength'), !!rec.strength);
    setText('rk937fDesc', rec.desc || ''); hideEl(id('rk937fDesc'), !!rec.desc);
    var modeEl = id('rk937FormMode');
    if (modeEl) { var mt = (mode === 'preview') ? '미리보기' : ''; if (modeEl.textContent !== mt) modeEl.textContent = mt; modeEl.hidden = !mt; }
    /* ② 핵심 서비스 4~6개 */
    var sv = id('rk937fSvcs');
    if (sv) {
      var list = (rec.services || []).slice(0, 6);
      sv.innerHTML = list.map(function (s) {
        return '<div class="rk937f-svc"><i aria-hidden="true">' + IC.check + '</i><span>' + esc(s) + '</span></div>';
      }).join('');
    }
    /* ③ 신뢰 · 인증 (민감 사본 0 — 배지 · 경력/자격 요약만) */
    var tr = id('rk937fTrust');
    if (tr) {
      var th = '';
      if (rec.verified) th += '<span class="rk937f-tchip is-verified">' + IC.shield + '사업자 확인' + (rec.bizNo ? '<small>' + esc(rec.bizNo) + '</small>' : '') + '</span>';
      else th += '<span class="rk937f-tchip is-pending">' + IC.shieldG + '사업자 확인 준비 중</span>';
      if (rec.career) th += '<span class="rk937f-tchip">' + IC.medal + '<span>' + esc(rec.career) + '</span></span>';
      tr.innerHTML = th;
    }
    /* ④ 현장 · 공간 사진 (탭 → 크게 보기) */
    var gs = id('rk937fGals');
    if (gs) {
      var ph = (rec.photos || []).filter(function (x) { return x && (x.src || x.url); });
      if (ph.length) {
        gs.innerHTML = ph.map(function (x, i) {
          var src = x.src || x.url;
          return '<button type="button" class="rk937f-gal" data-rk937-gal="' + i + '" aria-label="' + esc(x.cap || ('현장 사진 ' + (i + 1))) + ' 크게 보기">' +
            '<img src="' + esc(src) + '" alt="' + esc(x.cap || '현장 사진') + '" loading="lazy" draggable="false"></button>';
        }).join('');
      } else {
        gs.innerHTML = '<div class="rk937f-gal-empty">' + IC.image + '<span>현장 · 공간 사진은 준비 중이에요</span></div>';
      }
    }
    /* ⑤ 오시는 길 · 영업시간 */
    setText('rk937fHours', rec.hours || ''); hideEl(id('rk937fHoursRow'), !!rec.hours);
    setText('rk937fAddr', rec.addr || rec.region || ''); hideEl(id('rk937fAddrRow'), !!(rec.addr || rec.region));
    var telTx = [rec.phone, rec.phone2].filter(Boolean).join(' · ');
    setText('rk937fTel', telTx); hideEl(id('rk937fTelRow'), !!telTx);
    /* ⑥ 배지 */
    var sc = id('rk937FormScroll'); if (sc) sc.scrollTop = 0;
  }

  function openForm(recOrId, mode) {
    var rec = (typeof recOrId === 'string') ? recById(recOrId) : recOrId;
    if (!rec) return false;
    ensureForm();
    fillForm(rec, mode || 'public');
    if (!S.formOpen) {
      S.formOpen = true;
      var el = id('rk937Form'); if (el) el.hidden = false;
      stkPush(STK_FORM, function () { closeForm(true); });
      S.clicks.openForm = (S.clicks.openForm || 0) + 1;
    }
    syncOpenClass();
    return true;
  }
  function closeForm(fromPop) {
    if (!S.formOpen) return false;
    if (S.zoomOpen) { S.zoomOpen = false; var z0 = id('rk937Zoom'); if (z0) z0.hidden = true; }
    S.formOpen = false;
    var el = id('rk937Form'); if (el) el.hidden = true;
    S.clicks.closeForm = (S.clicks.closeForm || 0) + 1;
    syncOpenClass();
    if (!fromPop) stkRemove(STK_FORM);
    return true;
  }
  function openPreview() {
    if (tierOf() !== 'biz') { toast(tierOf() === 'personal' ? '개인 고객은 레키폼을 만들지 않아요' : '사업자만 레키폼을 만들 수 있어요'); return false; }
    var f = currentForm();
    var st = bizStore();
    var rec = recordFromForm(acctOf(), f, { ind: (indOf() && indOf().id) || st.ind || 'etc' });
    if (!rec) { toast('상호를 먼저 적어 주세요'); openEditPanel(true); return false; }
    rec.id = 'preview';
    return openForm(rec, 'preview');
  }

  /* ══ 사진 확대 ══════════════════════════════════════════════════════════ */
  function ensureZoom() {
    var z = id('rk937Zoom');
    if (z) return z;
    z = document.createElement('div');
    z.id = 'rk937Zoom'; z.tabIndex = -1; z.hidden = true;
    z.setAttribute('role', 'dialog'); z.setAttribute('aria-modal', 'true'); z.setAttribute('aria-label', '사진 크게 보기');
    z.innerHTML = '<img id="rk937ZoomImg" alt=""><div class="rk937-zoom-cap" id="rk937ZoomCap"></div>' +
      '<button type="button" class="rk937-zoom-x" id="rk937ZoomX" aria-label="확대 닫기">' + IC.x + '</button>';
    (document.body || document.documentElement).appendChild(z);
    z.addEventListener('click', function (e) {
      try { e.preventDefault(); } catch (e0) {}
      if (e.target && (e.target.id === 'rk937ZoomX' || e.target === z)) closeZoom();
    });
    return z;
  }
  function openZoom(i) {
    var rec = S.formRec; if (!rec) return false;
    var ph = (rec.photos || []).filter(function (x) { return x && (x.src || x.url); });
    i = Number(i) || 0; if (!ph[i]) return false;
    var z = ensureZoom();
    var im = id('rk937ZoomImg'); if (im) { im.src = ph[i].src || ph[i].url; im.alt = ph[i].cap || '현장 사진'; }
    setText('rk937ZoomCap', ph[i].cap || ('현장 사진 ' + (i + 1)));
    S.zoomIdx = i; S.zoomOpen = true;
    z.hidden = false;
    stkPush(STK_ZOOM, function () { closeZoom(true); });
    syncOpenClass();
    S.clicks.zoom = (S.clicks.zoom || 0) + 1;
    return true;
  }
  function closeZoom(fromPop) {
    if (!S.zoomOpen) return false;
    S.zoomOpen = false;
    var z = id('rk937Zoom'); if (z) z.hidden = true;
    var im = id('rk937ZoomImg'); if (im) { try { im.removeAttribute('src'); } catch (e0) {} }
    syncOpenClass();
    if (!fromPop) stkRemove(STK_ZOOM);
    return true;
  }

  /* ══ «문의» — 채팅 입력칸에 문의 문구를 넣고 우리 겹만 정리(홈 복귀) ═══════ */
  function closeAllOwn(goBack) {
    S.zoomOpen = false; var z = id('rk937Zoom'); if (z) z.hidden = true;
    S.sheetOpen = false; var sh = id('rk937Sheet'); if (sh) sh.hidden = true;
    S.formOpen = false; var f = id('rk937Form'); if (f) f.hidden = true;
    S.searchOpen = false; var s = id('rk937Search'); if (s) s.hidden = true;
    syncOpenClass();
    var st = rkStackArr(), n = 0;
    if (st) { for (var i = st.length - 1; i >= 0; i--) { if (st[i] && OPEN_KEYS.indexOf(st[i].key) >= 0) { st.splice(i, 1); n++; } } }
    if (goBack && n > 0) { try { history.go(-n); } catch (e0) {} }
    return n;
  }
  function askInquiry() {
    var rec = S.sheetRec || S.formRec; if (!rec) return false;
    var msg = '「' + (rec.name || '') + '」 문의드려요';
    try {
      var ti = document.getElementById('textInput');
      if (ti) { ti.value = msg; try { ti.dispatchEvent(new Event('input', { bubbles: true })); } catch (e0) {} }
    } catch (e1) {}
    S.clicks.inquiry = (S.clicks.inquiry || 0) + 1;
    closeAllOwn(true);
    toast('문의 문구를 채팅 입력칸에 넣었어요');
    return true;
  }

  /* ══ tick · init ════════════════════════════════════════════════════════ */
  function sigOf() {
    var p = profileRaw(), b = (p && p.biz) || {};
    var ind = indOf();
    return [acctOf(), trim(b.name), trim(b.regNo), trim(b.addr), trim(p.statusMsg), trim(p.phone), (p && p.photos ? p.photos.length : 0), ind && ind.id].join('|');
  }
  function tick() {
    S.ticks++;
    try {
      tickHomeEntry();
      var pf = id('rk101Profile');
      var open = !!(pf && !pf.hidden);
      if (open) { ensureCard(); paintCard(); }
      else if (id('rk101Profile') && id('rkHubHubBody') && !id('rk937Card')) { ensureCard(); }
      if (S.ticks % 4 === 0) {
        var sg = sigOf();
        if (sg !== S.lastSig) {
          S.lastSig = sg;
          rebuildDb();
          if (open) paintCard();
        }
      }
    } catch (e0) { logErr('tick', e0); }
  }

  function init() {
    try { rebuildDb(); S.lastSig = sigOf(); } catch (e0) { logErr('initDb', e0); }
    tick();
    [150, 450, 900, 1800, 3200].forEach(function (ms) { setTimeout(tick, ms); });
    try { setInterval(tick, 350); } catch (e1) {}
    try {
      var pf = id('rk101Profile');
      if (pf && window.MutationObserver) new MutationObserver(function () { try { tick(); } catch (e2) {} }).observe(pf, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e3) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  /* ══ 검증 API ══════════════════════════════════════════════════════════ */
  function stateOf() {
    var tier = tierOf(), st = bizStore(), db = readDb();
    var c = id('rk937Card');
    var r = null; if (c) { var b = c.getBoundingClientRect(); r = { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), b: Math.round(b.bottom) }; }
    return {
      ver: VER, ticks: S.ticks, acct: acctOf(), tier: tier, on: (tier === 'biz' && st.on === true),
      stored: st.form ? JSON.parse(JSON.stringify(st.form)) : {}, current: currentForm(),
      dbCount: db.items.length, dbNames: db.items.map(function (x) { return x.name; }),
      searchOpen: !!S.searchOpen, sheetOpen: !!S.sheetOpen, formOpen: !!S.formOpen, zoomOpen: !!S.zoomOpen, formMode: S.formMode,
      sheetRec: S.sheetRec ? { id: S.sheetRec.id, name: S.sheetRec.name, sponsor: !!S.sheetRec.sponsor } : null,
      q: S.q, results: S.results ? JSON.parse(JSON.stringify(S.results)) : null,
      formRec: S.formRec ? { id: S.formRec.id, name: S.formRec.name, sponsor: !!S.formRec.sponsor, services: (S.formRec.services || []).slice(), photos: (S.formRec.photos || []).length } : null,
      homeEntry: !!(id('rk937HomeSearch') && !id('rk937HomeSearch').hidden),
      card: c ? { tier: c.getAttribute('data-tier'), on: c.getAttribute('data-on'), rect: r, order: getComputedStyle(c).order, editOpen: !!(id('rk937EditPanel') && !id('rk937EditPanel').hidden) } : null,
      stack: stackKeys(), clicks: JSON.parse(JSON.stringify(S.clicks)), errors: S.errors.slice()
    };
  }
  window.__rk937 = {
    ver: VER, state: stateOf, tick: tick,
    openSearch: openSearch, closeSearch: closeSearch, setQuery: setQuery, search: function (qv) { return setQuery(qv, true); },
    toggle: setExposure, save: saveFields, openPreview: openPreview,
    openForm: function (x) { return openForm(x, 'public'); }, closeForm: closeForm,
    openSheet: openSheet, closeSheet: closeSheet,
    openZoom: openZoom, closeZoom: closeZoom, ask: askInquiry,
    record: recById, db: readDb, seed: SEED,
    el: function () { return { card: id('rk937Card'), search: id('rk937Search'), sheet: id('rk937Sheet'), form: id('rk937Form'), zoom: id('rk937Zoom'), home: id('rk937HomeSearch') }; }
  };
})();
