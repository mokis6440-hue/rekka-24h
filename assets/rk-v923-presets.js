/*! rk-v923-presets.js — v923 178·180·181 «전 업종 공통 뼈대 · 10개 업종 프리셋»
   로컬 미리보기 전용 · 푸시·배포 없음 · 외부 과금/실문자/실전화 0 (시뮬레이션)

   · 공통 뼈대 엔진 1개 (window.__rkV923) 위에 10개 업종 프리셋을 끼워 바꾸는 구조
     - 레고 위젯 블록 6종: 예약·접수 / 고객·차트 / 출석·진행표 / 견적·요금 계산 / 사진 기록·앨범 / 알림 문자·홍보
       (+ 전화 연결 · 위치 안내 버튼)
     - 10개 업종: 렉카·구난 / 화물·운송 / 공업사·정비 / 식당·카페 / 미용·네일·피부샵 /
                  학원·헬스·PT / 인테리어·설비·청소 / 부동산·숙박 / 병원·상담 안내 / 탁송·대리
   · 내 가게 1면 미리보기 — 가게명 · 전화 버튼 · 핵심 버튼 4~6개 · 위젯 블록 6개 ·
     EMR 외부 연동 필요 안내(병원) · 외부 공식 연동 경계(PG/VAN·세무신고) ·
     하단 «레키로 만든 앱» 배지 · 전용 주소 rekka24h.kr/@가게아이디
   · 나만의 버튼 추가(이름 + 동작) · 말로 명령 applyVoiceCommand(text) · 기본 복원
   · 계정별 localStorage 영속 저장 (rk923_store_v1 · accounts[계정])
   · 보안: 사용자 입력은 textContent/esc() 로만 출력(innerHTML 직삽입 금지) · 외부 요청 0
   · 진입: ▦ 전체 메뉴 «내 가게 앱 만들기» 타일 (rk-v823.js GROUPS) · 음성 훅 handleUserText 감싸기
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkV923 && window.__rkV923.ver === '923') return;

  var V = '923';
  var LS = 'rk923_store_v1';
  var STACK_KEY = 'v923presets';
  var DEFAULT_PRESET = 'wrecker';
  var MAX_CUSTOM = 8;
  var MAX_NAME = 40;

  /* ── 0. 작은 도구 ─────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function copy(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return null; } }
  function logErr(where, e) {
    try { S.errors.push(String(where) + ': ' + String(e && e.message ? e.message : e)); if (S.errors.length > 20) S.errors.shift(); } catch (e0) {}
  }
  function pulse(ms) { try { if (navigator && navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} }

  /* ── 1. 둥근 SVG 아이콘 (최신형 · 선 굵기 1.9 · 둥근 끝) ────────────────── */
  function svg(inner) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var ICO = {
    back: svg('<path d="M14.6 5.1 7.7 12l6.9 6.9"/>'),
    close: svg('<path d="M6 6l12 12M18 6 6 18"/>'),
    plus: svg('<path d="M12 5v14M5 12h14"/>'),
    refresh: svg('<path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3"/><path d="M19.5 4.8v4h-4"/>'),
    phone: svg('<path d="M6.6 3.8h2.8l1.4 3.5-1.8 1.4a12 12 0 0 0 5.3 5.3l1.4-1.8 3.5 1.4v2.8a2 2 0 0 1-2.1 2A15.4 15.4 0 0 1 4.6 5.9a2 2 0 0 1 2-2.1Z"/>'),
    calendar: svg('<rect x="3.5" y="5" width="17" height="15" rx="3.2"/><path d="M3.8 10h16.4M8 3.5v3M16 3.5v3"/>'),
    user: svg('<circle cx="12" cy="8.2" r="3.6"/><path d="M4.8 20c.8-3.5 3.6-5.4 7.2-5.4s6.4 1.9 7.2 5.4"/>'),
    board: svg('<rect x="4" y="4" width="16" height="16" rx="3.6"/><path d="M8 9h8M8 13h8M8 17h5"/>'),
    calc: svg('<rect x="5" y="3.5" width="14" height="17" rx="3.2"/><path d="M8.5 7.5h7M8.5 11.5h.2M12 11.5h.2M15.5 11.5h.2M8.5 15.5h.2M12 15.5h.2M15.5 15.5h.2"/>'),
    camera: svg('<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.8l1.3-1.8h4.8L15.7 6h1.8A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5Z"/><circle cx="12" cy="12.4" r="3.1"/>'),
    bell: svg('<path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7A2.5 2.5 0 0 1 16.5 16H11l-4.2 3.2V16H7.5A2.5 2.5 0 0 1 5 13.5Z"/>'),
    map: svg('<path d="M12 21s6.4-5.4 6.4-10.4a6.4 6.4 0 1 0-12.8 0C5.6 15.6 12 21 12 21Z"/><circle cx="12" cy="10.4" r="2.3"/>'),
    copy: svg('<rect x="8" y="8" width="11" height="12" rx="2.6"/><path d="M16 8V6.5A2.5 2.5 0 0 0 13.5 4h-7A2.5 2.5 0 0 0 4 6.5v8A2.5 2.5 0 0 0 6.5 17H8"/>'),
    lock: svg('<rect x="5" y="10.5" width="14" height="10" rx="2.8"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>'),
    shield: svg('<path d="M12 3.5 19 6v5.5c0 4.4-2.9 7.6-7 9-4.1-1.4-7-4.6-7-9V6Z"/><path d="m9 12 2.2 2.2L15.2 10"/>'),
    spark: svg('<path d="M12 4v3M12 17v3M4 12h3M17 12h3M6.5 6.5l2.1 2.1M15.4 15.4l2.1 2.1M17.5 6.5l-2.1 2.1M8.6 15.4l-2.1 2.1"/>'),
    link: svg('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.2 1.2"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1.2-1.2"/>'),
    doc: svg('<path d="M7 3.5h7l4 4V20a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 5.5 20V5A1.5 1.5 0 0 1 7 3.5Z"/><path d="M14 3.5V8h4.5M9 12h6M9 16h6"/>'),
    mic: svg('<rect x="9" y="3.5" width="6" height="10.5" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'),
    qr: svg('<rect x="4" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6"/><path d="M13.5 13.5h3v3h-3zM18 16.5h2v3.5M16.5 20h-3"/>'),
    playstore: svg('<path d="M5.5 4.8v14.4a1 1 0 0 0 1.5.9l11.6-7.2a1 1 0 0 0 0-1.8L7 3.9a1 1 0 0 0-1.5.9Z"/>'),
    car: svg('<path d="M4.5 15.5v-2.2l1.7-4.2A2 2 0 0 1 8.1 8h7.8a2 2 0 0 1 1.9 1.1l1.7 4.2v2.2"/><rect x="3.5" y="14.5" width="17" height="4" rx="1.8"/><path d="M7 18.5v1.4M17 18.5v1.4"/>'),
    truck: svg('<path d="M3.5 16.5V7.5a1.5 1.5 0 0 1 1.5-1.5h8.5v10.5"/><path d="M13.5 10h3.6l3.4 3.6v2.9"/><circle cx="7.5" cy="17.5" r="1.9"/><circle cx="17" cy="17.5" r="1.9"/>'),
    wrench: svg('<path d="M15.2 4.2a4.4 4.4 0 0 0-4 6.3L4.6 17a2 2 0 1 0 2.8 2.8l6.5-6.6a4.4 4.4 0 0 0 5.6-5.4l-2.6 2.6-1.4-1.4 2.6-2.6a4.4 4.4 0 0 0-2.9-2.2Z"/>'),
    utensils: svg('<path d="M6 3.5v6.5a2 2 0 0 0 4 0V3.5M8 3.5V20.5M15.5 3.5c-1.3 1.4-2 3.4-2 5.6 0 1.7.8 2.9 2 3.4v8M15.5 3.5v17"/>'),
    scissors: svg('<circle cx="6.2" cy="6.8" r="2.4"/><circle cx="6.2" cy="17.2" r="2.4"/><path d="M8.2 8.3 19.5 17M8.2 15.7 19.5 7"/>'),
    dumbbell: svg('<path d="M6.5 9v6M4 10.5v3M17.5 9v6M20 10.5v3M6.5 12h11"/>'),
    home: svg('<path d="M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19Z"/><path d="M9.5 20.5V14h5v6.5"/>'),
    building: svg('<rect x="5" y="4" width="14" height="16.5" rx="2.4"/><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10.5 20.5v-4h3v4"/>'),
    hospital: svg('<rect x="4.5" y="4.5" width="15" height="16" rx="3.2"/><path d="M12 8v6M9 11h6"/>'),
    key: svg('<circle cx="8" cy="15.5" r="3.6"/><path d="m10.6 13 8.4-8.4M15.5 8.2l2.6 2.6M13 10.7l1.8 1.8"/>'),
    store: svg('<path d="M4 9.5 5.6 5h12.8L20 9.5a2.6 2.6 0 0 1-5.2 0 2.6 2.6 0 0 1-5.6 0 2.6 2.6 0 0 1-5.2 0Z"/><path d="M5.5 12v8h13v-8M10 20v-5h4v5"/>'),
    clock: svg('<circle cx="12" cy="12" r="8.2"/><path d="M12 7.6V12l3 2"/>')
  };

  /* ── 2. 테마 색 4종 · 버튼 동작 6종 · 위젯 블록 6종 ────────────────────── */
  var THEMES = [
    { id: 'sky', name: '하늘', c: '#0ea5e9', d: '#0369a1', t: '#e0f2fe', s: '#f0f9ff' },
    { id: 'mint', name: '민트', c: '#10b981', d: '#047857', t: '#d1fae5', s: '#ecfdf5' },
    { id: 'orange', name: '주황', c: '#f97316', d: '#c2410c', t: '#ffedd5', s: '#fff7ed' },
    { id: 'violet', name: '보라', c: '#7c3aed', d: '#5b21b6', t: '#ede9fe', s: '#f5f3ff' }
  ];
  var ACTS = [
    { id: 'phone', name: '전화', ic: 'phone' },
    { id: 'booking', name: '예약', ic: 'calendar' },
    { id: 'quote', name: '견적', ic: 'calc' },
    { id: 'sms', name: '문자초안', ic: 'bell' },
    { id: 'guide', name: '안내', ic: 'doc' },
    { id: 'link', name: '링크', ic: 'link' }
  ];
  var ACT_TALK = { phone: '전화 연결', booking: '예약·접수', quote: '견적·요금 계산', sms: '문자 초안', guide: '안내', link: '링크' };
  var BLK_IC = { booking: 'calendar', chart: 'user', board: 'board', quote: 'calc', photos: 'camera', notice: 'bell' };
  var BLK_TYPES = ['booking', 'chart', 'board', 'quote', 'photos', 'notice'];

  function actName(a) { for (var i = 0; i < ACTS.length; i++) if (ACTS[i].id === a) return ACTS[i].name; return '안내'; }
  function actIcon(a) { for (var i = 0; i < ACTS.length; i++) if (ACTS[i].id === a) return ACTS[i].ic; return 'doc'; }
  function normAct(a) {
    a = String(a == null ? '' : a).toLowerCase();
    for (var i = 0; i < ACTS.length; i++) if (ACTS[i].id === a || ACTS[i].name === a) return ACTS[i].id;
    return 'guide';
  }

  /* ── 3. 10개 업종 프리셋 (상호 예시 · 대표 색 · 핵심 버튼 5 + 전화 · 위젯 블록 6) ── */
  var PRESETS = [
    {
      id: 'wrecker', lb: '렉카·구난', icon: 'truck', theme: 0, handle: 'rekka24',
      shop: '렉카연대 24시 구난', tagline: '전국 어디서든 24시간 긴급출동 · 견인·구난', phone: '1599-4984',
      kw: /(렉카|레카|구난|견인|긴급출동)/,
      buttons: [
        { lb: '출동 접수', act: 'booking', ic: 'calendar' },
        { lb: '견인 요금 계산', act: 'quote', ic: 'calc' },
        { lb: '내 위치 안내', act: 'guide', ic: 'map' },
        { lb: '진행 확인', act: 'guide', ic: 'board' },
        { lb: '문자 안내', act: 'sms', ic: 'bell' }
      ],
      blocks: [
        { type: 'booking', title: '출동 접수', rows: [['오늘 09:40', '87더9902 · 목감동 → 강남 · 견인'], ['오늘 10:15', '82가0291 · 5톤 윙바디 · 시동 불가'], ['오늘 11:00', '31서7214 · 고속도로 갓길 · 빵구']] },
        { type: 'chart', title: '고객·차량 차트', rows: [['김*수 · 87더9902', '2020 쏘렌토 · 보험견인 접수'], ['박*호 · 82가0291', '5톤 윙바디 · 배터리 방전 이력'], ['이*영 · 31서7214', '아반떼 · 타이어 2회 교체']] },
        { type: 'board', title: '출동 진행', rows: [['접수 확인', 'done'], ['기사 배정', 'done'], ['현장 출발', 'doing'], ['견인 완료', 'todo']] },
        { type: 'quote', title: '견인 요금 계산', rows: [['기본 견인 (10km)', '120,000원'], ['거리 추가 10km', '30,000원'], ['심야 할증', '20,000원']], total: '170,000원' },
        { type: 'photos', title: '사진 기록·앨범', rows: ['출발 전 차량', '견인 고정 상태', '인도 완료'] },
        { type: 'notice', title: '알림 문자·홍보', msg: '[렉카연대] 87더9902 견인이 접수됐어요. 기사 배정 후 바로 안내드릴게요.' }
      ]
    },
    {
      id: 'truck', lb: '화물·운송', icon: 'truck', theme: 0, handle: 'cargo24',
      shop: '한빛 화물운송', tagline: '당일 배송 · 용달 · 5톤 윙바디 운송', phone: '010-2345-6789',
      kw: /(화물|운송|용달|윙바디|화물차)/,
      buttons: [
        { lb: '운송 접수', act: 'booking', ic: 'calendar' },
        { lb: '운송 요금 계산', act: 'quote', ic: 'calc' },
        { lb: '위치 안내', act: 'guide', ic: 'map' },
        { lb: '운행 진행', act: 'guide', ic: 'board' },
        { lb: '발주 문자', act: 'sms', ic: 'bell' }
      ],
      blocks: [
        { type: 'booking', title: '운송 접수', rows: [['오늘 08:30', '안산 → 부산 · 5톤 윙바디'], ['오늘 13:00', '시흥 → 인천 · 1톤 용달'], ['내일 07:00', '부산 → 대구 · 냉장 3톤']] },
        { type: 'chart', title: '거래처·차량 차트', rows: [['㈜한빛물류 · 82바3021', '5톤 윙바디 · 정기 운송'], ['대성상사 · 45가1123', '1톤 용달 · 당일 배송'], ['정*훈 기사 · 82가0291', '5톤 · 배차 단골']] },
        { type: 'board', title: '운송 진행표', rows: [['접수 완료', 'done'], ['상차 완료', 'done'], ['운행 중', 'doing'], ['하차 인수', 'todo']] },
        { type: 'quote', title: '운송 요금 계산', rows: [['기본 운임 40km', '180,000원'], ['대기료 1시간', '30,000원'], ['통행료·주차비', '별도']], total: '210,000원' },
        { type: 'photos', title: '인수·인도 사진', rows: ['상차 전 차량', '상차 완료', '하차 인도'] },
        { type: 'notice', title: '발주·도착 문자', msg: '[한빛화물] 08:30 안산 상차 완료. 부산 하차 예정 14:30입니다.' }
      ]
    },
    {
      id: 'garage', lb: '공업사·정비', icon: 'wrench', theme: 2, handle: 'autofix',
      shop: '대성 1급 정비공장', tagline: '정비·판금·도색 · 보험 수리 안내', phone: '031-555-0123',
      kw: /(공업사|정비|카센터|정비소|판금|도색|타이어)/,
      buttons: [
        { lb: '정비 예약', act: 'booking', ic: 'calendar' },
        { lb: '정비 견적', act: 'quote', ic: 'calc' },
        { lb: '위치 안내', act: 'guide', ic: 'map' },
        { lb: '작업 진행', act: 'guide', ic: 'board' },
        { lb: '완료 문자', act: 'sms', ic: 'bell' }
      ],
      blocks: [
        { type: 'booking', title: '정비 예약', rows: [['오늘 10:00', '87더9902 · 엔진오일'], ['오늘 14:00', '12가3456 · 브레이크 점검'], ['내일 09:30', '82가0291 · 판금 도색']] },
        { type: 'chart', title: '차량 차트', rows: [['87더9902 · 쏘렌토', '누유 점검 · 오일 교환'], ['12가3456 · 그랜저', '브레이크 패드 교체'], ['82가0291 · 윙바디', '브레이크 오일 보충']] },
        { type: 'board', title: '작업 진행표', rows: [['접수 완료', 'done'], ['부품 주문', 'done'], ['정비 중', 'doing'], ['출고 확인', 'todo']] },
        { type: 'quote', title: '정비 견적', rows: [['엔진오일 교환', '90,000원'], ['오일필터', '15,000원'], ['공임', '30,000원']], total: '135,000원' },
        { type: 'photos', title: '정비 사진 기록', rows: ['입고 전 차량', '부품 교체', '출고 완료'] },
        { type: 'notice', title: '정비 완료 문자', msg: '[대성정비] 87더9902 정비가 완료됐어요. 출고 가능합니다.' }
      ]
    },
    {
      id: 'restaurant', lb: '식당·카페', icon: 'utensils', theme: 2, handle: 'matjib',
      shop: '시흥 목감 순대국', tagline: '매일 끓인 사골 육수 · 포장·단체 주문 환영', phone: '031-555-0456',
      kw: /(식당|카페|분식|음식점|레스토랑|커피숍|베이커리)/,
      buttons: [
        { lb: '테이블 예약', act: 'booking', ic: 'calendar' },
        { lb: '단체 주문 계산', act: 'quote', ic: 'calc' },
        { lb: '위치 안내', act: 'guide', ic: 'map' },
        { lb: '주문 진행', act: 'guide', ic: 'board' },
        { lb: '예약 문자', act: 'sms', ic: 'bell' }
      ],
      blocks: [
        { type: 'booking', title: '테이블 예약', rows: [['오늘 12:30', '4명 · 창가'], ['오늘 18:00', '6명 · 단체석'], ['내일 12:00', '2명 · 포장 주문']] },
        { type: 'chart', title: '단골 고객 노트', rows: [['김*수', '순대국 특 · 파 많이'], ['이*영', '얼큰이 · 공기밥 2개'], ['박*호', '4인 상차림 · 예약 단골']] },
        { type: 'board', title: '주문 진행', rows: [['주문 접수', 'done'], ['조리 중', 'doing'], ['서빙', 'todo'], ['계산', 'todo']] },
        { type: 'quote', title: '단체 주문 계산', rows: [['순대국 10 × 10,000원', '100,000원'], ['수육 중', '45,000원'], ['음료 10 × 2,000원', '20,000원']], total: '165,000원' },
        { type: 'photos', title: '사진 메뉴판', rows: ['대표 메뉴', '오늘의 반찬', '매장 안내'] },
        { type: 'notice', title: '오늘의 홍보 문자', msg: '[목감 순대국] 오늘 점심 특선 순대국 10,000원! 포장 주문도 환영해요.' }
      ]
    },
    {
      id: 'beauty', lb: '미용·네일·피부샵', icon: 'scissors', theme: 3, handle: 'glowshop',
      shop: '글로우 네일 & 피부', tagline: '네일·펌·피부관리 예약제 운영', phone: '031-555-0789',
      kw: /(미용|네일|피부|헤어|살롱|뷰티)/,
      buttons: [
        { lb: '시술 예약', act: 'booking', ic: 'calendar' },
        { lb: '시술 가격표', act: 'quote', ic: 'calc' },
        { lb: '위치 안내', act: 'guide', ic: 'map' },
        { lb: '시술 진행', act: 'guide', ic: 'board' },
        { lb: '예약 문자', act: 'sms', ic: 'bell' }
      ],
      blocks: [
        { type: 'booking', title: '시술 예약', rows: [['오늘 11:00', '김*지 · 젤네일'], ['오늘 15:00', '박*은 · 속눈썹 펌'], ['내일 10:30', '이*영 · 피부관리']] },
        { type: 'chart', title: '고객 시술 차트', rows: [['김*지', '네일 3주 주기 · 민트 컬러'], ['박*은', '속눈썹 펌 · 4주 재방문'], ['이*영', '예민 피부 · 저자극']] },
        { type: 'board', title: '시술 진행', rows: [['예약 확인', 'done'], ['시술 중', 'doing'], ['마무리', 'todo'], ['다음 예약 잡기', 'todo']] },
        { type: 'quote', title: '시술 가격표', rows: [['젤네일', '50,000원'], ['속눈썹 펌', '40,000원'], ['피부관리', '70,000원']], total: '50,000원' },
        { type: 'photos', title: '시술 사진 앨범', rows: ['시술 전', '시술 후', '디자인 참고'] },
        { type: 'notice', title: '예약 확인 문자', msg: '[글로우] 내일 10:30 피부관리 예약 확인 안내드려요. 변경은 전화 주세요.' }
      ]
    },
    {
      id: 'academy', lb: '학원·헬스·PT', icon: 'dumbbell', theme: 1, handle: 'fitclass',
      shop: '한빛 헬스 & PT', tagline: '1:1 PT · 그룹 수업 · 체험 수업 예약', phone: '031-555-0321',
      kw: /(학원|헬스|필라테스|요가|과외|수강|피티)/,
      buttons: [
        { lb: '체험 예약', act: 'booking', ic: 'calendar' },
        { lb: '수강료 계산', act: 'quote', ic: 'calc' },
        { lb: '위치 안내', act: 'guide', ic: 'map' },
        { lb: '출석 확인', act: 'guide', ic: 'board' },
        { lb: '수업 알림', act: 'sms', ic: 'bell' }
      ],
      blocks: [
        { type: 'booking', title: '체험 수업 예약', rows: [['오늘 18:00', '김*우 · PT 체험'], ['오늘 19:00', '박*민 · 요가 체험'], ['내일 07:00', '이*호 · 헬스 상담']] },
        { type: 'chart', title: '회원 차트', rows: [['김*우', '주 3회 · 체중 감량 목표'], ['박*민', '요가 초급 · 목 통증'], ['이*호', '리바운드 3개월']] },
        { type: 'board', title: '오늘 출석부', rows: [['오전반 6명 중 5명 출석', 'done', '출석'], ['오후반 4명 중 3명 출석', 'doing', '체크 중'], ['저녁반 출석 체크', 'todo', '예정']] },
        { type: 'quote', title: '수강료 계산', rows: [['PT 10회', '600,000원'], ['요가 8회', '120,000원'], ['3개월 회원', '300,000원']], total: '600,000원' },
        { type: 'photos', title: '수업 사진 기록', rows: ['자세 체크', '운동 기록', '전후 사진'] },
        { type: 'notice', title: '수업 알림 문자', msg: '[한빛헬스] 오늘 18:00 PT 체험 예약 확인 안내드려요.' }
      ]
    },
    {
      id: 'interior', lb: '인테리어·설비·청소', icon: 'home', theme: 2, handle: 'cleanhome',
      shop: '바른 인테리어·설비', tagline: '인테리어 · 수전·배관 설비 · 입주 청소', phone: '031-555-0987',
      kw: /(인테리어|설비|청소|도배|배관|수전|집수리|리모델링)/,
      buttons: [
        { lb: '방문 견적 접수', act: 'booking', ic: 'calendar' },
        { lb: '공사 견적', act: 'quote', ic: 'calc' },
        { lb: '위치 안내', act: 'guide', ic: 'map' },
        { lb: '공정 진행표', act: 'guide', ic: 'board' },
        { lb: '방문 안내', act: 'sms', ic: 'bell' }
      ],
      blocks: [
        { type: 'booking', title: '방문 견적 접수', rows: [['오늘 10:00', '목감동 · 주방 수전 교체'], ['오늘 14:00', '배곧 · 도배 견적'], ['내일 09:00', '월곶 · 입주 청소']] },
        { type: 'chart', title: '고객·현장 차트', rows: [['김*수 · 목감동 아파트', '주방 누수 · 수전 교체'], ['박*희 · 배곧 신축', '도배 24평'], ['이*호 · 월곶 빌라', '입주 청소']] },
        { type: 'board', title: '공정 진행표', rows: [['현장 확인', 'done'], ['견적 전달', 'doing'], ['공사 진행', 'todo'], ['완료 검수', 'todo']] },
        { type: 'quote', title: '공사 견적', rows: [['도배 24평', '960,000원'], ['주방 수전 교체', '150,000원'], ['입주 청소', '180,000원']], total: '1,290,000원' },
        { type: 'photos', title: '시공 전·후 사진', rows: ['시공 전', '시공 중', '시공 완료'] },
        { type: 'notice', title: '방문 안내 문자', msg: '[바른인테리어] 오늘 10:00 방문 견적 예약 확인 안내드려요.' }
      ]
    },
    {
      id: 'estate', lb: '부동산·숙박', icon: 'building', theme: 0, handle: 'stayhome',
      shop: '목감 부동산 · 목감 스테이', tagline: '매매·전세·월세 · 게스트하우스 예약', phone: '031-555-0500',
      kw: /(부동산|숙박|모텔|펜션|게스트하우스|스테이|월세|전세|숙소)/,
      buttons: [
        { lb: '방문·객실 예약', act: 'booking', ic: 'calendar' },
        { lb: '숙박 요금 계산', act: 'quote', ic: 'calc' },
        { lb: '위치 안내', act: 'guide', ic: 'map' },
        { lb: '계약 진행', act: 'guide', ic: 'board' },
        { lb: '예약 안내', act: 'sms', ic: 'bell' }
      ],
      blocks: [
        { type: 'booking', title: '방문·객실 예약', rows: [['오늘 15:00', '김*수 · 매물 방문'], ['오늘 18:00', '박*지 · 2인실 1박'], ['내일 11:00', '이*호 · 전세 상담']] },
        { type: 'chart', title: '고객·매물 차트', rows: [['김*수 · 목감동 아파트', '전세 2억 4천'], ['박*지 · 스테이 2호점', '2인실 · 1박'], ['이*호 · 배곧 오피스텔', '월세 상담']] },
        { type: 'board', title: '계약·체크인 진행', rows: [['상담 완료', 'done'], ['계약금 확인', 'doing'], ['잔금·입금', 'todo'], ['열쇠 인도', 'todo']] },
        { type: 'quote', title: '숙박 요금 계산', rows: [['평일 1박', '120,000원'], ['주말 1박', '150,000원'], ['추가 인원', '20,000원']], total: '120,000원' },
        { type: 'photos', title: '매물·객실 사진', rows: ['거실', '주방', '객실'] },
        { type: 'notice', title: '예약 안내 문자', msg: '[목감 스테이] 오늘 18:00 2인실 체크인 예약 확인 안내드려요.' }
      ]
    },
    {
      id: 'hospital', lb: '병원·상담 안내', icon: 'hospital', theme: 1, handle: 'careclinic', emr: true,
      shop: '목감 연세의원', tagline: '진료 예약 · 상담 안내 · 진료 전 안내문', phone: '031-555-0110',
      kw: /(병원|의원|한의원|치과|클리닉|진료)/,
      buttons: [
        { lb: '진료 예약', act: 'booking', ic: 'calendar' },
        { lb: '진료비 안내', act: 'quote', ic: 'calc' },
        { lb: '위치 안내', act: 'guide', ic: 'map' },
        { lb: '진료 진행', act: 'guide', ic: 'board' },
        { lb: '예약 안내', act: 'sms', ic: 'bell' }
      ],
      blocks: [
        { type: 'booking', title: '진료 예약', rows: [['오늘 09:30', '김*수 · 내과 초진'], ['오늘 11:00', '박*영 · 건강검진 상담'], ['내일 14:00', '이*호 · 재진']] },
        { type: 'chart', title: '상담 고객 차트', rows: [['김*수', '혈압 약 복용 · 2주 후 재진'], ['박*영', '검진 예약 · 금식 안내'], ['이*호', '감기 증상 · 경과 확인']] },
        { type: 'board', title: '진료 진행', rows: [['접수', 'done'], ['대기', 'doing'], ['진료', 'todo'], ['수납·안내', 'todo']] },
        { type: 'quote', title: '진료비 안내 (비급여 참고)', rows: [['초진 진찰료', '15,000원'], ['상담', '20,000원'], ['예방접종', '35,000원']], total: '15,000원' },
        { type: 'photos', title: '진료 안내 자료', rows: ['진료 시간', '오시는 길', '준비물 체크'] },
        { type: 'notice', title: '예약·내원 안내 문자', msg: '[목감연세의원] 오늘 09:30 내과 진료 예약 확인 안내드려요. 신분증을 챙겨 주세요.' }
      ]
    },
    {
      id: 'takson', lb: '탁송·대리', icon: 'car', theme: 0, handle: 'batoncar',
      shop: '바른 탁송 · 대리운전', tagline: '차량 탁송 · 대리운전 · 인수·인도 사진 기록', phone: '010-3456-7890',
      kw: /(탁송|대리운전|대리|발렛)/,
      buttons: [
        { lb: '탁송 접수', act: 'booking', ic: 'calendar' },
        { lb: '탁송비 계산', act: 'quote', ic: 'calc' },
        { lb: '위치 안내', act: 'guide', ic: 'map' },
        { lb: '탁송 진행', act: 'guide', ic: 'board' },
        { lb: '안내 문자', act: 'sms', ic: 'bell' }
      ],
      blocks: [
        { type: 'booking', title: '탁송 접수', rows: [['오늘 10:00', '87더9902 · 강남 → 부산'], ['오늘 15:30', '12가3456 · 인천 → 시흥'], ['내일 08:00', '82가0291 · 목감 → 대구']] },
        { type: 'chart', title: '고객·차량 차트', rows: [['김*수 · 87더9902', '딜러사 탁송'], ['박*호 · 12가3456', '개인 인도'], ['이*영 · 82가0291', '정기 거래처']] },
        { type: 'board', title: '탁송 진행', rows: [['인수 요청', 'done'], ['차량 인수', 'doing'], ['운행 중', 'todo'], ['인도 완료', 'todo']] },
        { type: 'quote', title: '탁송비 계산', rows: [['기본 탁송 100km', '150,000원'], ['추가 50km', '40,000원'], ['야간 할증', '20,000원']], total: '210,000원' },
        { type: 'photos', title: '인수·인도 사진', rows: ['인수 전 차량', '계기판 거리', '인도 완료'] },
        { type: 'notice', title: '탁송 안내 문자', msg: '[바른탁송] 87더9902 차량 인수 완료. 부산 인도 예정 시각 안내드려요.' }
      ]
    }
  ];

  var INFO = {
    qr: {
      title: 'QR·홈 아이콘 설치 안내 (무료)',
      rows: [
        ['무료 ①', '레키 통합 앱 1개 설치', '앱에서 내 가게를 검색·즐겨찾기하고 QR 아이콘으로 고정해요. 심사 1번 · 가게 무제한 · 비용 0원.'],
        ['무료 ②', 'QR·링크 1번으로 홈 아이콘 설치', 'rekka24h.kr/@가게아이디 주소를 열고 [홈 화면에 추가]를 누르면 폰 바탕화면 아이콘(PWA)으로 바로 열려요.'],
        ['유료 ③', 'Play Store 단독 출시 (선택)', '프랜차이즈·중견 업체·협회만 자체 구글 개발자 계정(약 3.5만 원 + 심사)으로 단독 앱 출시를 대행해요.']
      ],
      honest: '지금은 로컬 미리보기 단계예요 — 실제 QR 생성과 rekka24h.kr/@가게아이디 서버 연결은 다음 배포 단계에서 열려요.'
    },
    store: {
      title: 'Play Store 단독 출시 (유료 옵션 안내)',
      rows: [
        ['대상', '프랜차이즈 · 중견 업체 · 협회', '가게마다 앱을 따로 내야 할 때만 필요한 유료 옵션이에요.'],
        ['비용', '자체 구글 개발자 계정 약 3.5만 원 + 심사', '개발자 계정은 사장님 명의로 만들어요. 별도 대행 비용은 상품화 전이라 아직 안내만 해요.'],
        ['무료 대안', '레키 통합 앱 + QR·홈 아이콘 설치', '대부분의 가게는 무료 ①·②만으로 충분해요 — 비용 0원.']
      ],
      honest: '단독 출시 대행 상품은 아직 판매 전이에요. 지금은 안내만 하고 실제 결제·신청은 받지 않아요.'
    }
  };

  /* ── 4. 상태 ──────────────────────────────────────────────────────────── */
  var S = {
    acct: '', preset: DEFAULT_PRESET, theme: null, custom: {},
    open: false, built: false, hooked: false, ticks: 0, modal: '',
    toastTimer: 0, lastToast: null, lastVoice: null, lastPersist: 0,
    entries: { allTile: false },
    stats: { opens: 0, closes: 0, preset: 0, theme: 0, added: 0, removed: 0, resets: 0, voice: 0, info: 0, quick: 0 },
    errors: []
  };

  function presetOf(pid) {
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === pid) return PRESETS[i];
    return PRESETS[0];
  }
  function themeOf(p, override) {
    var idx = (typeof override === 'number' && override >= 0 && override < THEMES.length) ? override : p.theme;
    return THEMES[idx] || THEMES[0];
  }
  function customList(pid, create) {
    if (!S.custom || typeof S.custom !== 'object') S.custom = {};
    var arr = S.custom[pid];
    if ((!arr || !arr.push) && create) { arr = []; S.custom[pid] = arr; }
    return (arr && arr.push) ? arr : [];
  }
  function customTotal() {
    var n = 0, k;
    for (k in S.custom) if (Object.prototype.hasOwnProperty.call(S.custom, k) && S.custom[k] && S.custom[k].length) n += S.custom[k].length;
    return n;
  }

  /* ── 5. 계정별 저장 (rk923_store_v1 · accounts[계정]) ─────────────────── */
  function acctOf() {
    var p = {};
    try { p = (window.__rk101 && window.__rk101.profile && window.__rk101.profile()) || {}; } catch (e) { p = {}; }
    var ph = String(p.phone || '').replace(/\D/g, '');
    if (ph.length >= 9) return 'p' + ph;
    var nm = String(p.name || p.nick || '').replace(/\s+/g, '').toLowerCase();
    if (nm) return 'n' + encodeURIComponent(nm).slice(0, 24);
    return 'guest';
  }
  function loadStore() {
    var all = {};
    try { var raw = localStorage.getItem(LS); if (raw) all = JSON.parse(raw) || {}; } catch (e) { all = {}; }
    if (!all || typeof all !== 'object') all = {};
    var accs = (all.accounts && typeof all.accounts === 'object') ? all.accounts : {};
    var a = accs[S.acct] || {};
    var okPreset = false, i;
    for (i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === a.preset) okPreset = true;
    S.preset = okPreset ? a.preset : DEFAULT_PRESET;
    S.theme = (typeof a.theme === 'number' && a.theme >= 0 && a.theme < THEMES.length) ? a.theme : null;
    var cust = {};
    if (a.custom && typeof a.custom === 'object') {
      for (var k in a.custom) {
        if (!Object.prototype.hasOwnProperty.call(a.custom, k)) continue;
        var arr = a.custom[k]; if (!arr || !arr.push) continue;
        var out = [];
        for (var j = 0; j < arr.length && out.length < MAX_CUSTOM; j++) {
          var c = arr[j]; if (!c) continue;
          var nm = clean(c.name).slice(0, MAX_NAME); if (!nm) continue;
          out.push({ id: clean(c.id).slice(0, 32) || ('c' + j + now().toString(36)), name: nm, act: normAct(c.act) });
        }
        if (out.length) cust[String(k).slice(0, 24)] = out;
      }
    }
    S.custom = cust;
  }
  function persist() {
    try {
      var all = {};
      try { var raw = localStorage.getItem(LS); if (raw) all = JSON.parse(raw) || {}; } catch (e0) { all = {}; }
      if (!all || typeof all !== 'object') all = {};
      var accs = (all.accounts && typeof all.accounts === 'object') ? all.accounts : {};
      accs[S.acct] = { preset: S.preset, theme: S.theme, custom: copy(S.custom) || {}, updatedAt: now() };
      localStorage.setItem(LS, JSON.stringify({ v: 1, accounts: accs, updatedAt: now() }));
      S.lastPersist = now();
      return true;
    } catch (e) { logErr('persist', e); return false; }
  }
  function syncAccount() {
    var a = acctOf();
    if (a !== S.acct) { S.acct = a; loadStore(); }
  }

  /* ── 6. 토스트 ────────────────────────────────────────────────────────── */
  function toast(text) {
    S.lastToast = { text: String(text || ''), at: now() };
    var el = id('rkV923Toast'); if (!el) return;
    el.textContent = String(text || '');
    el.classList.add('is-on');
    if (S.toastTimer) { try { clearTimeout(S.toastTimer); } catch (e0) {} }
    S.toastTimer = setTimeout(function () { try { el.classList.remove('is-on'); } catch (e) {} }, 2400);
  }

  /* ── 7. 렌더 ──────────────────────────────────────────────────────────── */
  function blkHtml(b, i) {
    var body = '', chip = '';
    if (b.type === 'booking') {
      chip = '접수 ' + b.rows.length + '건';
      body = b.rows.map(function (r) {
        return '<div class="rk923-blkrow"><span class="rk923-rowk">' + esc(r[0]) + '</span><span class="rk923-rowv">' + esc(r[1]) + '</span></div>';
      }).join('');
    } else if (b.type === 'chart') {
      chip = '고객 ' + b.rows.length + '명';
      body = b.rows.map(function (r) {
        return '<div class="rk923-blkrow"><span class="rk923-rowv"><b>' + esc(r[0]) + '</b><br>' + esc(r[1]) + '</span></div>';
      }).join('');
    } else if (b.type === 'board') {
      chip = '진행 ' + b.rows.length + '단계';
      body = b.rows.map(function (r) {
        var st = r[1] === 'done' ? 'is-done' : r[1] === 'doing' ? 'is-doing' : 'is-todo';
        var stt = r[2] || (r[1] === 'done' ? '완료' : r[1] === 'doing' ? '진행 중' : '예정');
        return '<div class="rk923-blkrow"><span class="rk923-rowv"><b>' + esc(r[0]) + '</b></span><em class="rk923-step ' + st + '">' + esc(stt) + '</em></div>';
      }).join('');
    } else if (b.type === 'quote') {
      chip = '예상 견적';
      body = b.rows.map(function (r) {
        return '<div class="rk923-blkrow"><span class="rk923-rowv">' + esc(r[0]) + '</span><span class="rk923-rowamt">' + esc(r[1]) + '</span></div>';
      }).join('') + '<div class="rk923-total"><span>합계</span><b>' + esc(b.total) + '</b></div>';
    } else if (b.type === 'photos') {
      chip = '사진 ' + b.rows.length + '장';
      body = '<div class="rk923-photos">' + b.rows.map(function (c) {
        return '<div class="rk923-photo">' + ICO.camera + '<span>' + esc(c) + '</span></div>';
      }).join('') + '</div>';
    } else if (b.type === 'notice') {
      chip = '문자 초안';
      body = '<div class="rk923-notice-msg">' + esc(b.msg) + '</div>'
        + '<div class="rk923-notice-row"><button type="button" class="rk923-copybtn" data-rk923-copy="' + i + '">' + ICO.copy + '초안 복사</button>'
        + '<span class="rk923-notice-note">실제 발송은 배포 후 연결</span></div>';
    }
    return '<div class="rk923-blk" data-blk="' + esc(b.type) + '">'
      + '<div class="rk923-blkhd"><span class="rk923-blkic">' + (ICO[BLK_IC[b.type]] || ICO.doc) + '</span>'
      + '<b>' + esc(b.title) + '</b><em>' + esc(chip) + '</em></div>'
      + '<div class="rk923-blkbody">' + body + '</div></div>';
  }

  function renderPills() {
    var el = id('rkV923Pills'); if (!el) return;
    el.innerHTML = PRESETS.map(function (p) {
      var on = p.id === S.preset;
      return '<button type="button" class="rk923-pill' + (on ? ' is-on' : '') + '" data-rk923-preset="' + esc(p.id) + '"'
        + ' aria-pressed="' + (on ? 'true' : 'false') + '">' + (ICO[p.icon] || ICO.store) + '<span>' + esc(p.lb) + '</span></button>';
    }).join('');
  }

  function renderSwatches() {
    var el = id('rkV923Swatches'); if (!el) return;
    var p = presetOf(S.preset);
    var cur = (typeof S.theme === 'number') ? S.theme : p.theme;
    el.innerHTML = THEMES.map(function (t, i) {
      var on = i === cur;
      return '<button type="button" class="rk923-sw' + (on ? ' is-on' : '') + '" data-rk923-theme="' + i + '"'
        + ' style="--c:' + t.c + ';--soft:' + t.s + '" aria-pressed="' + (on ? 'true' : 'false') + '"'
        + ' aria-label="테마 색 ' + esc(t.name) + '"><i aria-hidden="true"></i><span>' + esc(t.name) + '</span></button>';
    }).join('');
  }

  function renderPreview() {
    var el = id('rkV923Preview'); if (!el) return;
    var p = presetOf(S.preset);
    var th = themeOf(p, S.theme);
    el.style.setProperty('--ac', th.c);
    el.style.setProperty('--ac-d', th.d);
    el.style.setProperty('--ac-t', th.t);
    el.style.setProperty('--ac-s', th.s);
    el.setAttribute('data-preset', p.id);
    el.setAttribute('data-theme', th.id);

    var custom = customList(p.id);
    var qbtns = p.buttons.map(function (b, i) {
      return '<button type="button" class="rk923-qbtn" data-rk923-q="p' + i + '" data-act="' + esc(b.act) + '"'
        + ' aria-label="' + esc(b.lb + ' — ' + actName(b.act)) + '">' + (ICO[b.ic] || ICO.doc) + '<b>' + esc(b.lb) + '</b></button>';
    }).join('');
    qbtns += custom.map(function (c, i) {
      return '<button type="button" class="rk923-qbtn is-custom" data-rk923-q="c' + i + '" data-custom="1" data-act="' + esc(c.act) + '"'
        + ' aria-label="' + esc(c.name + ' — 내 버튼 · ' + actName(c.act)) + '"><i class="rk923-own">내 버튼</i>'
        + (ICO[actIcon(c.act)] || ICO.doc) + '<b class="rk923-ct">' + esc(c.name) + '</b></button>';
    }).join('');

    var h = ''
      + '<div class="rk923-hero">'
      +   '<div class="rk923-hero-top">'
      +     '<span class="rk923-logo" aria-hidden="true">' + (ICO[p.icon] || ICO.store) + '</span>'
      +     '<div class="rk923-hero-tx"><b class="rk923-shopname">' + esc(p.shop) + '</b>'
      +       '<span class="rk923-tagline">' + esc(p.tagline) + '</span></div>'
      +   '</div>'
      +   '<button type="button" class="rk923-callbtn" data-rk923-q="phone" data-act="phone" aria-label="' + esc('전화 연결 ' + p.phone) + '">'
      +     ICO.phone + '<b class="rk923-calltx">전화 연결 · ' + esc(p.phone) + '</b></button>'
      +   '<div class="rk923-url"><b class="rk923-handle">rekka24h.kr/@' + esc(p.handle) + '</b><em>내 가게 전용 주소 (미리보기)</em></div>'
      + '</div>'
      + (p.emr
        ? '<div class="rk923-emr" id="rkV923Emr" role="note">' + ICO.shield
          + '<div><b>EMR 외부 연동 필요</b><span>전자차트(EMR)는 병원 공식 시스템과 외부 공식 연동이 필요해요. 레키는 예약·안내·문자·기록을 돕습니다.</span></div></div>'
        : '')
      + '<div class="rk923-quick" role="group" aria-label="' + esc(p.lb + ' 핵심 버튼') + '">' + qbtns + '</div>'
      + '<div class="rk923-blocks">' + p.blocks.map(function (b, i) { return blkHtml(b, i); }).join('') + '</div>'
      + '<div class="rk923-boundary">' + ICO.lock + '<span>카드 결제(PG/VAN) · 공식 세무신고(홈택스)는 외부 공식 연동이 필요한 영역이에요.</span></div>'
      + '<div class="rk923-brandrow"><span class="rk923-brand">' + ICO.spark + '레키로 만든 앱</span>'
      +   '<span class="rk923-brandurl">rekka24h.kr/@' + esc(p.handle) + '</span></div>';
    el.innerHTML = h;
  }

  function renderCustom() {
    var el = id('rkV923CustomList'); if (!el) return;
    var list = customList(S.preset);
    if (!list.length) {
      el.innerHTML = '<span class="rk923-empty">아직 추가한 버튼이 없어요 — 위에서 이름을 넣고 [버튼 추가]를 눌러 보세요.</span>';
      return;
    }
    el.innerHTML = list.map(function (c) {
      return '<span class="rk923-cchip" data-custom-id="' + esc(c.id) + '"><b>' + esc(c.name) + '</b><em>' + esc(actName(c.act)) + '</em>'
        + '<button type="button" data-rk923-rm="' + esc(c.id) + '" aria-label="' + esc(c.name + ' 버튼 삭제') + '">×</button></span>';
    }).join('');
  }

  function renderAll() {
    if (!id('rkV923App')) return;
    renderPills();
    renderSwatches();
    renderPreview();
    renderCustom();
  }

  /* ── 8. 동작 ──────────────────────────────────────────────────────────── */
  function setPreset(pid, opts) {
    var p = null;
    for (var i = 0; i < PRESETS.length; i++) if (PRESETS[i].id === pid) p = PRESETS[i];
    if (!p) return false;
    S.preset = p.id;
    persist();
    renderAll();
    pulse(8);
    S.stats.preset++;
    if (!opts || !opts.silent) toast('‘' + p.lb + '’ 업종 1면으로 바꿨어요');
    return true;
  }

  function setTheme(idx) {
    if (idx === null || idx === undefined || idx === -1 || idx === '') {
      S.theme = null;
    } else {
      idx = Number(idx);
      if (!(idx >= 0 && idx < THEMES.length)) return false;
      var p = presetOf(S.preset);
      S.theme = (idx === p.theme) ? null : idx;
    }
    persist();
    renderAll();
    pulse(8);
    S.stats.theme++;
    var th = themeOf(presetOf(S.preset), S.theme);
    toast('테마 색을 ‘' + th.name + '’로 바꿨어요');
    return true;
  }

  function reset(opts) {
    S.preset = DEFAULT_PRESET;
    S.theme = null;
    S.custom = {};
    closeModal();
    persist();
    renderAll();
    pulse(10);
    S.stats.resets++;
    if (!opts || !opts.silent) toast('기본 화면(렉카·구난)으로 복원했어요');
    return true;
  }

  function addButton(name, act, opts) {
    name = clean(name).slice(0, MAX_NAME);
    if (!name) { toast('버튼 이름을 먼저 적어 주세요'); return { ok: false, reason: 'empty' }; }
    act = normAct(act);
    var list = customList(S.preset, true);
    if (list.length >= MAX_CUSTOM) { toast('버튼은 한 업종에 ' + MAX_CUSTOM + '개까지 추가할 수 있어요'); return { ok: false, reason: 'max' }; }
    for (var i = 0; i < list.length; i++) {
      if (list[i].name === name) { toast('같은 이름의 버튼이 이미 있어요'); return { ok: false, reason: 'dup' }; }
    }
    var item = { id: 'c' + now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), name: name, act: act };
    list.push(item);
    persist();
    renderAll();
    pulse(8);
    S.stats.added++;
    if (!opts || !opts.silent) toast('‘' + name + '’ 버튼을 추가했어요');
    return { ok: true, item: copy(item) };
  }

  function removeButton(cid) {
    var list = customList(S.preset);
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === cid) {
        var nm = list[i].name;
        list.splice(i, 1);
        if (!list.length) { try { delete S.custom[S.preset]; } catch (e) { S.custom[S.preset] = []; } }
        persist(); renderAll();
        S.stats.removed++;
        toast('‘' + nm + '’ 버튼을 지웠어요');
        return true;
      }
    }
    return false;
  }

  function addFromForm() {
    var inp = id('rkV923BtnName'), sel = id('rkV923BtnAct');
    var r = addButton(inp ? inp.value : '', sel ? sel.value : 'phone');
    if (r.ok && inp) { try { inp.value = ''; } catch (e) {} }
    return r;
  }

  /* ── 9. 말로 명령 (applyVoiceCommand) ─────────────────────────────────── */
  function actFromText(t) {
    t = String(t || '');
    if (/(문자|초안|안내문|메시지|톡)/.test(t)) return 'sms';
    if (/(견적|계산|요금|가격|단가|비용)/.test(t)) return 'quote';
    if (/(예약|접수|신청)/.test(t)) return 'booking';
    if (/(링크|홈페이지|주소|url)/i.test(t)) return 'link';
    if (/(전화|통화|콜|연락)/.test(t)) return 'phone';
    return 'guide';
  }
  function matchPreset(t) {
    for (var i = 0; i < PRESETS.length; i++) {
      var p = PRESETS[i];
      if (p.id === 'academy') {
        if (/(?:^|[^A-Za-z])pt(?:[^A-Za-z]|$)/i.test(t)) return p.id;
      }
      if (p.kw && p.kw.test(t)) return p.id;
    }
    return '';
  }
  function parseCommand(text) {
    var t = clean(text);
    if (!t) return { kind: '' };
    t = t.replace(/^(레키야|레키|렉키야|렉키)[,]?\s*/, '');
    /* ① 기본 복원 */
    if (/기본\s*화면|기본\s*복원|기본\s*상태|초기화|리셋|되돌려|원래\s*화면|원복|복원해|복원/.test(t)) return { kind: 'reset' };
    /* ② 나만의 버튼 추가 */
    var m = t.match(/[‘’'"“”`「『]([^‘’'"“”`」』]{1,40})[‘’'"“”`」』]\s*(?:버튼|메뉴|항목)?\s*(?:를|을|은|는)?\s*(?:추가|만들|넣|생성|달아|해)/);
    if (!m) m = t.match(/([가-힣A-Za-z0-9]+(?:\s+[가-힣A-Za-z0-9]+){0,3})\s*(?:버튼|메뉴)\s*(?:를|을|은|는)?\s*(?:추가|만들|넣|생성|달아)/);
    if (m) {
      var name = clean(m[1]).slice(0, MAX_NAME);
      if (name && !/(복원|초기화|리셋)/.test(name)) return { kind: 'add', name: name, act: actFromText(name + ' ' + t) };
    }
    /* ③ 업종 변경 */
    var pid = matchPreset(t);
    if (pid) return { kind: 'preset', preset: pid };
    return { kind: '' };
  }

  function applyVoiceCommand(text) {
    var raw = clean(text);
    if (!raw) return { handled: false, kind: '' };
    var pc = parseCommand(raw);
    if (!pc.kind) { S.lastVoice = { text: raw, kind: '', at: now() }; return { handled: false, kind: '' }; }
    if (!S.open) { try { open(); } catch (e0) {} }
    var out = { handled: true, kind: pc.kind, reply: '' };
    if (pc.kind === 'reset') {
      reset({ silent: true });
      out.reply = '기본 화면(렉카·구난)으로 복원했어요.';
      toast(out.reply);
    } else if (pc.kind === 'preset') {
      var p = presetOf(pc.preset);
      setPreset(p.id, { silent: true });
      out.preset = p.id;
      out.reply = '‘' + p.lb + '’ 업종 1면으로 바꿨어요 — 고객 화면이 바로 새로 그려졌어요.';
      toast('‘' + p.lb + '’ 업종 1면으로 바꿨어요');
    } else if (pc.kind === 'add') {
      var add = addButton(pc.name, pc.act, { silent: true });
      if (!add.ok) { out.handled = false; out.reason = add.reason; return out; }
      out.button = { name: add.item.name, act: add.item.act };
      out.reply = '‘' + add.item.name + '’ 버튼을 ' + actName(add.item.act) + ' 동작으로 추가했어요. 내 가게 1면에 바로 보여요.';
      toast('‘' + add.item.name + '’ 버튼을 추가했어요');
    }
    S.stats.voice++;
    S.lastVoice = { text: raw, kind: pc.kind, preset: S.preset, at: now() };
    return out;
  }

  function runVoiceInput() {
    var inp = id('rkV923Voice');
    var txt = inp ? inp.value : '';
    if (!clean(txt)) { toast('말로 할 명령을 적어 주세요 (예: 식당으로 바꿔줘)'); return { handled: false, kind: '' }; }
    var r = applyVoiceCommand(txt);
    if (r.handled && inp) { try { inp.value = ''; } catch (e) {} }
    else if (!r.handled) toast('못 알아들었어요 — 예) 식당으로 바꿔줘 · ‘김부장님 전화’ 버튼 추가해줘');
    return r;
  }

  function tryHandle(text) {
    var t = clean(text);
    if (!t) return false;
    var pc = parseCommand(t);
    /* v925 (item 3) — 앱이 닫혀 있어도 «식당으로 바꿔줘»처럼 업종 이름 + 전환 동사만으로 업종 전환 */
    var switchByPreset = (pc.kind === 'preset') && /(바꿔|바꾸|변경|전환|설정|해\s*줘|해줘|으로|로\s*$)/.test(t) && /(바꿔|바꾸|변경|전환|설정)/.test(t);
    var scoped = S.open || switchByPreset || /(가게|업종|프리셋)/.test(t);
    if (!scoped) return false;
    if (!pc.kind) return false;
    var res = applyVoiceCommand(t);
    if (!res || !res.handled) return false;
    try {
      if (window.__talk && typeof window.__talk.addBubble === 'function') {
        window.__talk.addBubble('user', t);
        window.__talk.addBubble('ai', res.reply);
      }
    } catch (e) { logErr('bubble', e); }
    return true;
  }

  /* ── 10. 안내 모달 ────────────────────────────────────────────────────── */
  function openInfo(kind) {
    var inf = INFO[kind]; if (!inf) return false;
    S.modal = kind;
    var ttl = id('rkV923ModalTtl'), body = id('rkV923ModalBody'), mod = id('rkV923Modal');
    if (ttl) ttl.textContent = inf.title;
    if (body) {
      var h = inf.rows.map(function (r) {
        return '<div class="rk923-info"><span class="rk923-tag">' + esc(r[0]) + '</span><div><b>' + esc(r[1]) + '</b><p>' + esc(r[2]) + '</p></div></div>';
      }).join('');
      h += '<div class="rk923-info is-honest">' + ICO.shield + '<div><b>솔직한 안내</b><p>' + esc(inf.honest) + '</p></div></div>';
      body.innerHTML = h;
      try { body.scrollTop = 0; } catch (e0) {}
    }
    if (mod) mod.hidden = false;
    S.stats.info++;
    return true;
  }
  function closeModal() {
    if (!S.modal) return false;
    S.modal = '';
    var mod = id('rkV923Modal'); if (mod) mod.hidden = true;
    return true;
  }

  /* ── 11. LIFO 스택 (talk-mode rkStack 공용 · v920 과 같은 형식) ───────── */
  function rkStackArr() { try { var s = window.__talk && window.__talk.rkStack; return (s && s.push) ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = rkStackArr(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkPush(key, closeFn) {
    var st = rkStackArr(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e) {}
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

  function open(opts) {
    build();
    syncAccount();
    if (!S.open) {
      S.open = true;
      var app = id('rkV923App'); if (app) app.hidden = false;
      try { document.documentElement.classList.add('rk923-open'); } catch (e0) {}
      stkPush(STACK_KEY, function () { close(true); });
      S.stats.opens++;
      renderAll();
      var bold = id('rkV923Body'); if (bold) { try { bold.scrollTop = 0; } catch (e1) {} }
    } else {
      renderAll();
    }
    return true;
  }
  function close(fromHist) {
    if (!S.open) return false;
    closeModal();
    S.open = false;
    var app = id('rkV923App'); if (app) app.hidden = true;
    try { document.documentElement.classList.remove('rk923-open'); } catch (e0) {}
    if (!fromHist) stkRemove(STACK_KEY);
    S.stats.closes++;
    return true;
  }
  function backAction() {
    if (S.modal) { closeModal(); return 'modal'; }
    close(false);
    return 'close';
  }

  /* ── 12. 클릭 · 키보드 ────────────────────────────────────────────────── */
  function onClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var el;
    if ((el = t.closest('#rkV923Back'))) { e.preventDefault(); backAction(); return; }
    if ((el = t.closest('#rkV923ModalX')) || (el = t.closest('[data-rk923-mclose]'))) { e.preventDefault(); closeModal(); return; }
    if ((el = t.closest('[data-rk923-preset]'))) { e.preventDefault(); setPreset(el.getAttribute('data-rk923-preset')); return; }
    if ((el = t.closest('[data-rk923-theme]'))) { e.preventDefault(); setTheme(Number(el.getAttribute('data-rk923-theme'))); return; }
    if ((el = t.closest('#rkV923Reset'))) { e.preventDefault(); reset(); return; }
    if ((el = t.closest('#rkV923AddBtn'))) { e.preventDefault(); addFromForm(); return; }
    if ((el = t.closest('[data-rk923-rm]'))) { e.preventDefault(); removeButton(el.getAttribute('data-rk923-rm')); return; }
    if ((el = t.closest('#rkV923VoiceGo'))) { e.preventDefault(); runVoiceInput(); return; }
    if ((el = t.closest('#rkV923InfoQr'))) { e.preventDefault(); openInfo('qr'); return; }
    if ((el = t.closest('#rkV923InfoStore'))) { e.preventDefault(); openInfo('store'); return; }
    if ((el = t.closest('[data-rk923-copy]'))) { e.preventDefault(); toast('문자 초안을 복사했어요 (미리보기 · 실제 발송은 배포 후)'); return; }
    if ((el = t.closest('[data-rk923-q]'))) {
      e.preventDefault();
      var b = el.querySelector('b');
      var lb = clean(b ? b.textContent : (el.textContent || ''));
      var act = el.getAttribute('data-act') || 'guide';
      S.stats.quick++;
      toast('‘' + lb + '’ ' + (ACT_TALK[act] || '안내') + ' 동작 — 미리보기예요. 실제 연결은 배포 후 열려요.');
      return;
    }
  }
  function onKey(e) {
    if (!e) return;
    if (e.key === 'Enter') {
      var t = e.target || {};
      if (t.id === 'rkV923BtnName') { e.preventDefault(); addFromForm(); return; }
      if (t.id === 'rkV923Voice') { e.preventDefault(); runVoiceInput(); return; }
    }
  }

  /* ── 13. 빌드 ─────────────────────────────────────────────────────────── */
  function build() {
    if (S.built && id('rkV923App')) return true;
    if (id('rkV923App')) { S.built = true; return true; }
    var app = document.createElement('div');
    app.id = 'rkV923App'; app.className = 'rk923-app'; app.hidden = true;
    app.setAttribute('role', 'dialog'); app.setAttribute('aria-modal', 'true');
    app.setAttribute('aria-label', '내 가게 앱 만들기 — 전 업종 공통 뼈대와 10개 업종 프리셋');
    app.innerHTML = ''
      + '<div class="rk923-wrap">'
      +  '<header class="rk923-hd">'
      +    '<button type="button" class="rk923-icbtn" id="rkV923Back" aria-label="뒤로 — 내 가게 앱 만들기 닫기">' + ICO.back + '</button>'
      +    '<div class="rk923-hd-tx"><b>내 가게 앱 만들기</b><span>전 업종 공통 뼈대 · 10개 업종 프리셋 · 말로도 바꿔요</span></div>'
      +  '</header>'
      +  '<main class="rk923-body" id="rkV923Body">'
      +   '<div class="rk923-grid">'
      +    '<section class="rk923-sec rk923-sec-presets" aria-label="업종 선택">'
      +      '<div class="rk923-sechd"><b>업종 선택</b><span class="rk923-sub">누르면 1면이 바로 바뀌어요</span></div>'
      +      '<div class="rk923-pills" id="rkV923Pills" role="group" aria-label="10개 업종 프리셋"></div>'
      +    '</section>'
      +    '<section class="rk923-sec rk923-sec-theme" aria-label="테마 색">'
      +      '<div class="rk923-sechd"><b>테마 색</b><span class="rk923-sub">4가지 색 · 언제든 기본 복원</span></div>'
      +      '<div class="rk923-themerow"><div class="rk923-swatches" id="rkV923Swatches" role="group" aria-label="테마 색 4종"></div>'
      +        '<button type="button" class="rk923-reset" id="rkV923Reset">' + ICO.refresh + '기본 복원</button></div>'
      +    '</section>'
      +    '<section class="rk923-sec rk923-sec-preview" aria-label="고객이 보는 내 가게 1면 미리보기">'
      +      '<div class="rk923-sechd"><b>고객이 보는 내 가게 1면</b><span class="rk923-pill-live">실시간 미리보기</span></div>'
      +      '<div class="rk923-preview" id="rkV923Preview"></div>'
      +    '</section>'
      +    '<section class="rk923-sec rk923-sec-custom" aria-label="나만의 버튼 추가">'
      +      '<div class="rk923-sechd"><b>나만의 버튼 추가</b><span class="rk923-sub">이름 + 동작을 고르면 1면에 바로 생겨요</span></div>'
      +      '<div class="rk923-form">'
      +        '<input id="rkV923BtnName" class="rk923-input" type="text" maxlength="40" autocomplete="off" placeholder="버튼 이름 (예: 김부장님 전화)" aria-label="새 버튼 이름">'
      +        '<select id="rkV923BtnAct" class="rk923-select" aria-label="새 버튼 동작">'
      +          ACTS.map(function (a) { return '<option value="' + a.id + '">' + esc(a.name) + '</option>'; }).join('')
      +        '</select>'
      +        '<button type="button" class="rk923-addbtn" id="rkV923AddBtn">' + ICO.plus + '버튼 추가</button>'
      +      '</div>'
      +      '<div class="rk923-customlist" id="rkV923CustomList" aria-live="polite"></div>'
      +      '<div class="rk923-voice">'
      +        '<input id="rkV923Voice" class="rk923-input" type="text" maxlength="90" autocomplete="off" placeholder="말로 명령 (예: 식당으로 바꿔줘 · ‘김부장님 전화’ 버튼 추가해줘)" aria-label="말로 명령">'
      +        '<button type="button" class="rk923-voicebtn" id="rkV923VoiceGo">' + ICO.mic + '말로 실행</button>'
      +      '</div>'
      +    '</section>'
      +    '<section class="rk923-sec rk923-sec-install" aria-label="설치 안내">'
      +      '<div class="rk923-sechd"><b>설치 · 출시 안내</b><span class="rk923-sub">사실 그대로 안내해요</span></div>'
      +      '<div class="rk923-installrow">'
      +        '<button type="button" class="rk923-instbtn" id="rkV923InfoQr">' + ICO.qr + '<span>QR·홈 아이콘 설치 안내</span><em>무료</em></button>'
      +        '<button type="button" class="rk923-instbtn is-paid" id="rkV923InfoStore">' + ICO.playstore + '<span>Play Store 단독 출시</span><em>유료 옵션</em></button>'
      +      '</div>'
      +    '</section>'
      +   '</div>'
      +  '</main>'
      + '</div>'
      + '<div class="rk923-modal" id="rkV923Modal" hidden>'
      +   '<div class="rk923-modal-bg" data-rk923-mclose="1"></div>'
      +   '<div class="rk923-modal-card" role="dialog" aria-modal="true" aria-labelledby="rkV923ModalTtl">'
      +     '<div class="rk923-modal-hd"><b id="rkV923ModalTtl"></b>'
      +       '<button type="button" class="rk923-modal-x" id="rkV923ModalX" aria-label="안내 닫기">' + ICO.close + '</button></div>'
      +     '<div class="rk923-modal-body" id="rkV923ModalBody"></div>'
      +   '</div>'
      + '</div>'
      + '<div class="rk923-toast" id="rkV923Toast" role="status" aria-live="polite"></div>';
    document.body.appendChild(app);
    app.addEventListener('click', onClick);
    app.addEventListener('keydown', onKey);
    S.built = true;
    renderAll();
    return true;
  }

  /* ── 14. ▦ 전체 메뉴 타일 표식 (rk-v823 GROUPS 에 등록된 항목에 표식) ── */
  function markTile() {
    var sheet = id('rk823All');
    if (!sheet) return false;
    var ts = qa('#rk823All .rk823-tile');
    for (var i = 0; i < ts.length; i++) {
      if (/내 가게 앱 만들기/.test(ts[i].textContent || '')) {
        if (ts[i].getAttribute('data-rk923tile') !== '1') ts[i].setAttribute('data-rk923tile', '1');
        S.entries.allTile = true;
        return true;
      }
    }
    return false;
  }

  /* ── 15. 음성 훅 (window.__talk.handleUserText 감싸기) ────────────────── */
  function hookTalk() {
    if (S.hooked) return;
    var T = window.__talk;
    if (!T || typeof T.handleUserText !== 'function') return;
    if (T.handleUserText.__rkV923) { S.hooked = true; return; }
    var orig = T.handleUserText;
    var wrapped = function (text, opts) {
      try { if (tryHandle(text)) return Promise.resolve(true); } catch (e) { logErr('tryHandle', e); }
      return orig.apply(this, arguments);
    };
    wrapped.__rkV923 = 1;
    T.handleUserText = wrapped;
    S.hooked = true;
  }

  /* ── 16. 검증용 상태 ──────────────────────────────────────────────────── */
  function stateOf() {
    var p = presetOf(S.preset);
    var th = themeOf(p, S.theme);
    var list = customList(p.id);
    var st = null;
    try { st = (window.__talk && window.__talk.rkStack) ? window.__talk.rkStack.map(function (x) { return x && x.key; }) : []; } catch (e) { st = []; }
    var el = id('rkV923Preview');
    var app = id('rkV923App');
    return {
      ver: V, open: S.open, preset: p.id, presetName: p.lb, shop: p.shop, handle: p.handle,
      url: 'rekka24h.kr/@' + p.handle, theme: th.id, themeOverride: (typeof S.theme === 'number') ? THEMES[S.theme].id : null,
      buttons: p.buttons.map(function (b) { return b.lb; }),
      custom: list.map(function (c) { return { id: c.id, name: c.name, act: c.act }; }),
      customCount: list.length, customAll: customTotal(),
      blockTypes: p.blocks.map(function (b) { return b.type; }), blockCount: p.blocks.length,
      blockTitles: p.blocks.map(function (b) { return b.title; }),
      emrNotice: !!p.emr,
      modal: S.modal || '',
      acct: S.acct, storeKey: LS,
      previewText: el ? (el.textContent || '').replace(/\s+/g, ' ').slice(0, 6000) : '',
      stats: copy(S.stats), lastToast: S.lastToast ? copy(S.lastToast) : null,
      lastVoice: S.lastVoice ? copy(S.lastVoice) : null,
      tileInAll: !!q('#rk823All .rk823-tile[data-rk923tile="1"]'),
      hooked: !!S.hooked,
      stack: st, errors: S.errors.slice(-5),
      geom: app ? (function () { var r = app.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), hidden: !!app.hidden }; })() : null
    };
  }

  /* ── 17. 틱 · 초기화 ──────────────────────────────────────────────────── */
  function tick() {
    S.ticks++;
    try { markTile(); } catch (e) { logErr('tile', e); }
    try { if (!S.hooked) hookTalk(); } catch (e2) { logErr('hook', e2); }
  }
  function init() {
    try { S.acct = acctOf(); loadStore(); } catch (e0) { logErr('init-store', e0); }
    try { build(); } catch (e1) { logErr('build', e1); }
    try { var app = id('rkV923App'); if (app) app.hidden = true; } catch (e2) {}
    try {
      document.addEventListener('keydown', function (e) {
        if (!e || e.key !== 'Escape' || !S.open) return;
        try { e.preventDefault(); } catch (e0) {}
        if (S.modal) closeModal(); else backAction();
      }, true);
    } catch (e3) {}
    tick();
    try { setInterval(tick, 300); } catch (e4) {}
    try { window.addEventListener('load', tick); } catch (e5) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.__rkV923 = {
    ver: V,
    open: open, close: close, isOpen: function () { return S.open; }, back: backAction,
    state: stateOf,
    presets: function () {
      return PRESETS.map(function (p) {
        return { id: p.id, lb: p.lb, shop: p.shop, handle: p.handle, url: 'rekka24h.kr/@' + p.handle, theme: THEMES[p.theme].id, blocks: p.blocks.length, blockTypes: p.blocks.map(function (b) { return b.type; }), buttons: p.buttons.map(function (b) { return b.lb; }), emr: !!p.emr };
      });
    },
    themes: function () { return THEMES.map(function (t) { return { id: t.id, name: t.name, c: t.c }; }); },
    blocks: function () { return BLK_TYPES.slice(); },
    acts: function () { return ACTS.map(function (a) { return { id: a.id, name: a.name }; }); },
    setPreset: setPreset, setTheme: setTheme, reset: reset,
    addButton: addButton, removeButton: removeButton, custom: function () { return copy(customList(S.preset)); },
    applyVoiceCommand: applyVoiceCommand, parseCommand: parseCommand, tryHandle: tryHandle,
    openInfo: openInfo, closeModal: closeModal, toast: toast,
    ensureTile: markTile
  };
})();
