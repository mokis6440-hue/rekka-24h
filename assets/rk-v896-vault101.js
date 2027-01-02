/*! rk-v896-vault101.js — 4번(101번) 자체 보관함(500MB) + 하단 4탭 + 내 정보 허브
   ───────────────────────────────────────────────────────────────────────────────
   · v898 (#221796·#221807) — 하단 4탭 개편: 위 «카메라 | 로드뷰 | 레키톡» 과 겹치는 채팅·레키로드뷰 탭 제거
   · #rk101Tab   — 하단 4탭 얇은 유리 바 [홈 · 모임 · 보관함 · 내 정보]
       ① 홈       → 홈 처음 화면(열린 보관함·내 정보 화면 닫고 홈으로 · LIFO)
       ② 모임     → 기존 레키톡 가족·모임방 __talk.openTalkBundle('room')
       ③ 보관함   → 자체 보관함 화면(IndexedDB · 500MB)
       ④ 내 정보  → 내 정보 허브(프로필·차량·.vcf·보관함 바로가기)
     홈 7:3(70:30)에서만 보이고 카메라·로드뷰·대화방·자판·100% 확장에선 자동 숨김.
   · v900 (40번) — 내 정보 프로필 아바타를 3D 아바타 50종(assets/avatars3d/ 01~50 WebP 256×256)으로 전면 교체
       · «프로필 아바타» 라벨 아래 가로 스와이프 레일(1줄 · scroll-snap-type: x mandatory · 터치 드래그 · 선택 링)
       · 옛 v898 탭형 선 아이콘 15종(사람·캐릭터·차량·업무) · «내 차 색상» 6색 전부 삭제 · 선택 즉시 미리보기 반영 + localStorage rk101_profile_v1 저장
       · 내부 정산/계좌 정보 0% 유지.
   · 자체 보관함 — IndexedDB 'rk101_vault' · 500MB 안전 한도(450MB=90% 경고 배너)
       · 만능 카메라 촬영 사진 자동 저장(긴 변 1600px JPEG 최적화 · 폰 갤러리 자동 다운로드 0 → 크롬 배너 0)
       · 영상 720p·60초 가이드/상한 · 음성 메모 녹음(최대 60초) · 서류 추가
       · 종류(전체/사진/영상/음성/서류) · 사건 · 기간 필터 · 체크 선택 → 폰에 저장 · 웹 공유 · 견적서 · 동의서 · 삭제
       · 항목 상세 보기 · LIFO 뒤로가기(rkStack 'rk101' 화면 / 'rk101d' 상세 / Esc / × / 바깥 탭)
   · 자동 야간 — 한국시간 18:30~06:00 에만 10% 소프트 딤(#rk101Dim · 딥 네이비 0 · v899d 10%)
       · 수동 테마 토글(rk846)은 그대로 · 기본값 자동
   · v895 미세 버그 — «내 현장 사진첩에 자동 저장됨» 안내바 ↔ «레키톡 우상단 스택에 쌓았어요» 토스트 세로 분리
   검증 API: window.__rk101 = { version, state(), openVault(), openProfile(), close(), addTestItem(), addTestFromUrl(),
             simulateUsed(), filter(), select(), openDetail(), closeDetail(), act(), saveProfile(), profile(), vehicle(),
             simNight(), nightForMinutes(), scanCam(), reload(), toast() }
   ─────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk101 && window.__rk101.version === '101') return;

  var VER = '101';
  var MB = 1024 * 1024;
  var LIMIT = 500 * MB;                 /* 전체 안전 한도 500MB */
  var WARN_RATIO = 0.90;
  var WARN_BYTES = LIMIT * WARN_RATIO;  /* 450MB */
  var PHOTO_MAX = 1600;                 /* 사진 긴 변 최대 1600px JPEG */
  var PHOTO_Q = 0.82;
  var THUMB_MAX = 320;
  var VIDEO_MAX_SEC = 60;               /* 영상·음성 60초 상한 */
  var VIDEO_GUIDE = '720p · 60초';
  var DB_NAME = 'rk101_vault', DB_VER = 1, STORE = 'items';
  var PF_KEY = 'rk101_profile_v1';
  var HIST_SCREEN = 'rk101', HIST_DETAIL = 'rk101d';
  var HIST_AVM = 'rk101avm';   /* v906 (106) 캐릭터 고르기 목록 펼침 1겹(LIFO) */
  var NIGHT_START = 18 * 60 + 30, NIGHT_END = 6 * 60;  /* 18:30 ~ 06:00 (KST) */

  var KL = { photo: '사진', video: '영상', voice: '음성', doc: '서류' };
  var KINDS = [{ k: 'all', t: '전체' }, { k: 'photo', t: '사진' }, { k: 'video', t: '영상' }, { k: 'voice', t: '음성' }, { k: 'doc', t: '서류' }];
  var DATES = [{ k: 'all', t: '전체 기간' }, { k: 'today', t: '오늘' }, { k: '7d', t: '7일' }, { k: '30d', t: '30일' }];
  /* v900 — 프로필 3D 아바타 50종 (assets/avatars3d/ · 256×256 WebP) · 좌우 스와이프 레일
     · 옛 v898 탭형 선 아이콘 아바타(사람·캐릭터·차량·업무 15종) · 내 차 색상 6색 전부 삭제 */
  var PF_AV_DIR = 'assets/avatars3d/';
  var PF_AV_FILES = [
    '01_cheeky_wink_tongue.webp',
    '02_cheeky_halfsmile_woman.webp',
    '03_cheeky_grin_man.webp',
    '04_cheeky_spiky_youth.webp',
    '05_cheeky_shy_wink_woman.webp',
    '06_cheeky_suit_man.webp',
    '07_cheeky_sporty_woman.webp',
    '08_cheeky_mischief_man.webp',
    '09_cheeky_ponytail_woman.webp',
    '10_cheeky_wink_man.webp',
    '11_gentle_navy_suit.webp',
    '12_gentle_glasses_intellect.webp',
    '13_gentle_trenchcoat.webp',
    '14_gentle_ivory_jacket_lady.webp',
    '15_gentle_sage_glasses_lady.webp',
    '16_gentle_graceful_lady.webp',
    '17_gentle_navy_blazer.webp',
    '18_gentle_pearl_smile_lady.webp',
    '19_gentle_calm_cardigan_man.webp',
    '20_gentle_wave_lady.webp',
    '21_elem_wink_girl.webp',
    '22_elem_twinbun_girl.webp',
    '23_elem_tongue_boy.webp',
    '24_elem_glasses_girl.webp',
    '25_elem_spiky_boy.webp',
    '26_elem_neat_boy.webp',
    '27_elem_cardigan_girl.webp',
    '28_elem_ribbonband_girl.webp',
    '29_elem_neat_shirt_boy.webp',
    '30_elem_lady_style_girl.webp',
    '31_cheeky_freckle_buns_woman.webp',
    '32_cheeky_baseball_cap_woman.webp',
    '33_cheeky_teal_knit_woman.webp',
    '34_cheeky_cap_man.webp',
    '35_cheeky_city_man.webp',
    '36_gentle_grey_suit.webp',
    '37_gentle_trench_lady.webp',
    '38_gentle_ivory_turtleneck_lady.webp',
    '39_gentle_burgundy_blazer_lady.webp',
    '40_gentle_linen_jacket.webp',
    '41_elem_glasses_boy.webp',
    '42_elem_braids_girl.webp',
    '43_elem_big_toothy_grin_boy.webp',
    '44_elem_sporty_cut_boy.webp',
    '45_elem_hairband_girl.webp',
    '46_elem_tomboy_girl.webp',
    '47_elem_check_dress_girl.webp',
    '48_elem_shirt_uniform_boy.webp',
    '49_elem_ribbon_twintail_girl.webp',
    '50_elem_hanbok_boy.webp'
  ];
  var PF_AVATARS = PF_AV_FILES.map(function (f, i) {
    var id = (i < 9 ? '0' : '') + (i + 1);
    return { id: id, n: i + 1, src: PF_AV_DIR + f };
  });
  /* v901(64번) — 공식 레키 캐릭터 아바타 31종 (+ v914 #237927 물구나무 발장구 · 조교 레키 (2) = 33종) (assets/rekki-avatars/ · 256×256 WebP)
     · 파란 앞머리(남) · 갈색 앞머리(남) · 연보라 리본(여) 그대로 유지 + 중복 제거 고유 장면 28종
       (민머리 · 흰배경 중복본 · 장면 겹침 제외) */
  var PF_RK_DIR = 'assets/rekki-avatars/';
  var PF_RK_LIST = [
    ['r01_official_blue', '공식 레키'],
    ['r02_brown_hair', '갈색 앞머리 레키'],
    ['r03_girl_lilac', '연보라 리본 레키'],
    ['r04_base_smile', '기본 미소'],
    ['r05_wink', '윙크'],
    ['r06_crying_hanky', '눈물 손수건'],
    ['r07_sad', '슬픔'],
    ['r08_thinking', '생각 중'],
    ['r09_hungry', '배고파 꼬르륵'],
    ['r10_hi_bubble', '안녕 인사'],
    ['r11_running', '출동 달리기'],
    ['r12_sick_fever', '아파요 열'],
    ['r13_exhausted', '지침'],
    ['r14_lounging_rest', '누워 쉬기'],
    ['r15_hand_heart', '손하트'],
    ['r16_engine_repair', '고장 정비'],
    ['r17_tire_puncture', '타이어 펑크'],
    ['r18_battery_jump', '배터리 점프'],
    ['r19_towing_red_car', '빨간차 견인'],
    ['r20_fuel_delivery', '비상 급유'],
    ['r21_rope_pull', '밧줄 구난'],
    ['r22_scene_laptop', '노트북 사무실'],
    ['r23_scene_headphones', '헤드폰 듣기'],
    ['r24_handstand_wave', '물구나무 인사'],
    ['r25_handstand_bboy', '브레이크댄스'],
    ['r26_cap_rekki', '레키 모자'],
    ['r27_sunglasses', '선글라스'],
    ['r28_rockstar', '락스타 노래방'],
    ['r29_rain', '비 오는 날'],
    ['r30_snow_cold', '눈 추운 날'],
    ['r31_ski_winter', '스키 겨울'],
    /* v914 (#237927 «아이콘 내정보에도») — 승인된 새 두 모습: 물구나무 발장구 · 조교 레키 (2) */
    ['r32_handstand_kick', '물구나무 발장구'],
    ['r33_instructor_coach', '조교 레키 (2)'],
    /* v905(84번) — 레키톡톡방 직급 전용 레키: 방장 금색 · 부방장 레드 쌍따봉 */
    ['host_gold', '방장 금색 레키', 'assets/rekki-mascot/rekki_host_gold.webp?v=905'],
    ['cohost_red', '부방장 레드 레키', 'assets/rekki-mascot/rekki_cohost_red.webp?v=905']
  ];
  var PF_RK_AVATARS = PF_RK_LIST.map(function (x, i) {
    return { id: x[0], n: i + 1, name: x[1], rk: true, src: x[2] || (PF_RK_DIR + x[0] + '.webp') };
  });
  var PF_ALL_AVATARS = PF_AVATARS.concat(PF_RK_AVATARS);
  var PF_AV_BY_ID = {};
  PF_ALL_AVATARS.forEach(function (a) { PF_AV_BY_ID[a.id] = a; });
  function normIcon(k) {
    k = String(k || '');
    return PF_AV_BY_ID[k] ? k : '01';   /* 저장값이 없거나 옛 아이콘(man 등)이면 01번 3D 아바타 */
  }
  function avSrc(k) {
    var a = PF_AV_BY_ID[normIcon(k)];
    return a ? a.src : PF_AVATARS[0].src;
  }

  /* ── 라인 SVG 아이콘(이모지 0) ──────────────────────────────────────────── */
  function G(inner, sw) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var IC = {
    home: G('<path d="M4 11.2 12 4l8 7.2"/><path d="M6.2 9.8v8.6a1.4 1.4 0 0 0 1.4 1.4h8.8a1.4 1.4 0 0 0 1.4-1.4V9.8"/><path d="M10 19.8v-5h4v5"/>'),
    chat: G('<path d="M4.4 6.2A2.6 2.6 0 0 1 7 3.6h10a2.6 2.6 0 0 1 2.6 2.6v7.4a2.6 2.6 0 0 1-2.6 2.6H10.2l-4.4 3.4v-3.4h-.2A2.6 2.6 0 0 1 4.4 13.6z"/><path d="M8.6 8.4h6.8M8.6 11.6h4.2"/>'),
    road: G('<path d="M12 21.2s6.4-5.7 6.4-10.6a6.4 6.4 0 1 0-12.8 0C5.6 15.5 12 21.2 12 21.2z"/><circle cx="12" cy="10.4" r="2.3"/>'),
    meet: G('<circle cx="9" cy="8.4" r="3.1"/><path d="M3.4 19.4c0-3.1 2.5-5.4 5.6-5.4s5.6 2.3 5.6 5.4"/><path d="M16 5.6a3.1 3.1 0 0 1 0 5.6M17.8 14.6c1.9.7 3 2.5 3 4.8"/>'),
    vault: G('<rect x="3.6" y="4.4" width="16.8" height="4.6" rx="1.6"/><path d="M5.2 9v9a1.6 1.6 0 0 0 1.6 1.6h10.4a1.6 1.6 0 0 0 1.6-1.6V9"/><path d="M9.8 13.2h4.4"/>'),
    person: G('<circle cx="12" cy="8.4" r="3.6"/><path d="M5 20.4c0-3.6 3.1-6.2 7-6.2s7 2.6 7 6.2"/>'),
    plus: G('<path d="M12 5v14M5 12h14"/>', 2.2),
    x: G('<path d="M6 6l12 12M18 6 6 18"/>', 2.3),
    check: G('<path d="M5 12.8l4.2 4.2L19 7.4"/>', 3),
    download: G('<path d="M12 4v11"/><path d="m7.6 10.8 4.4 4.4 4.4-4.4"/><path d="M4.6 19.4h14.8"/>'),
    share: G('<path d="M12 15V4.2"/><path d="m8.2 7.8 3.8-3.8 3.8 3.8"/><path d="M5.2 12.4v6.2a1.4 1.4 0 0 0 1.4 1.4h10.8a1.4 1.4 0 0 0 1.4-1.4v-6.2"/>'),
    receipt: G('<path d="M6 3.6h12v17l-2.4-1.5-2.4 1.5-2.4-1.5L8.4 20.6 6 19z"/><path d="M9 8.2h6M9 11.6h6M9 15h3.6"/>'),
    consent: G('<rect x="5" y="4" width="14" height="17" rx="2.4"/><path d="M9.2 4.2V3h5.6v1.2M8.8 11.2h6.4M8.8 15h3.6"/><path d="M14.4 16.2l1.7 1.7 3.1-3.3"/>'),
    trash: G('<path d="M4.5 7h15M9.5 7V4.8h5V7M6.8 7l.8 12.2a1.4 1.4 0 0 0 1.4 1.3h6a1.4 1.4 0 0 0 1.4-1.3L17.2 7M10 11v5.5M14 11v5.5"/>'),
    warn: G('<path d="M12 3.8 2.9 19.4a1.2 1.2 0 0 0 1 1.8h16.2a1.2 1.2 0 0 0 1-1.8z"/><path d="M12 9.6v4.6M12 17.2v.1"/>', 2),
    photo: G('<rect x="3.5" y="5" width="17" height="14" rx="2.6"/><circle cx="8.8" cy="10" r="1.6"/><path d="M4.5 16.6l4.4-4.1 3 2.7 2.6-2.3 4.9 4.3"/>'),
    video: G('<rect x="3.2" y="6.4" width="12.2" height="11.2" rx="2.4"/><path d="m15.4 10.6 5.4-3.2v9.2l-5.4-3.2z"/>'),
    voice: G('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'),
    doc: G('<path d="M13.6 3.2H7.2a2.4 2.4 0 0 0-2.4 2.4v12.8a2.4 2.4 0 0 0 2.4 2.4h9.6a2.4 2.4 0 0 0 2.4-2.4V8.6z"/><path d="M13.6 3.2v5.4h5.6"/><path d="M8.4 13.2h7.2M8.4 16.6h4.4"/>'),
    car: G('<path d="M3.6 16.4v-4c0-1.4.5-2.7 1.4-3.7l1.6-1.8a3.2 3.2 0 0 1 2.4-1.1h6a3.2 3.2 0 0 1 2.4 1.1l1.6 1.8c.9 1 1.4 2.3 1.4 3.7v4"/><path d="M3.6 16.4h16.8"/><circle cx="7.6" cy="16.6" r="1.7"/><circle cx="16.4" cy="16.6" r="1.7"/>'),
    truck: G('<path d="M2.9 16.4V7.6a1.3 1.3 0 0 1 1.3-1.3h7.4a1.3 1.3 0 0 1 1.3 1.3v8.8"/><path d="M12.9 10.4h3.5l3.7 3.1v2.9"/><circle cx="6.5" cy="17.2" r="1.7"/><circle cx="16.6" cy="17.2" r="1.7"/><path d="M8.2 17.2h6.7"/>'),
    star: G('<path d="M12 3.5l2.6 5.3 5.9.86-4.27 4.16 1.01 5.88L12 16.9l-5.24 2.8 1.01-5.88L3.5 9.66l5.9-.86z"/>'),
    wrench: G('<path d="M14.7 3.4a5.3 5.3 0 0 0-4.9 7.3L3.1 17.4a2.2 2.2 0 0 0 3.1 3.1l6.7-6.7a5.3 5.3 0 0 0 7.3-4.9l-3 3-2.6-2.6z"/>'),
    shield: G('<path d="M12 2.9 4.6 5.6v6c0 4.4 3 8.2 7.4 9.5 4.4-1.3 7.4-5.1 7.4-9.5v-6z"/><path d="m9 11.8 2.2 2.2 4-4.2"/>'),
    contacts: G('<rect x="5" y="3.2" width="14.4" height="17.6" rx="2.2"/><path d="M8.5 9.4h7.4M8.5 13h7.4M8.5 16.6h4.4"/>'),
    chevron: G('<path d="m9 5.5 6.5 6.5L9 18.5"/>', 2.2),
    save: G('<path d="M5 4.4h11.2L19 7.2V19.6a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1z"/><path d="M8.2 4.4v5h6.6v-5M8.6 20.6v-6.2h6.8v6.2"/>'),
    play: G('<path d="M8.4 5.6 18.6 12 8.4 18.4z"/>'),
    stop: G('<rect x="6.4" y="6.4" width="11.2" height="11.2" rx="2"/>', 2),
    /* v900 (51·52번) — 내 정보 단일 허브 아이콘 */
    back: G('<path d="m15 5.5-6.5 6.5L15 18.5"/>', 2.2),
    phone: G('<path d="M6.4 3.6h3.1l1.5 3.9-2 1.4a12.4 12.4 0 0 0 6.1 6.1l1.4-2 3.9 1.5v3.1a1.8 1.8 0 0 1-1.9 1.8C10.3 19.1 4.9 13.7 4.6 5.5a1.8 1.8 0 0 1 1.8-1.9z"/>'),
    camera: G('<path d="M4.2 8.4a1.9 1.9 0 0 1 1.9-1.9h1.6l1-1.6h4.6l1 1.6h1.6a1.9 1.9 0 0 1 1.9 1.9v8.2a1.9 1.9 0 0 1-1.9 1.9H6.1a1.9 1.9 0 0 1-1.9-1.9z"/><circle cx="12" cy="12.4" r="3"/>'),
    edit: G('<path d="M4.4 19.6h4l9.6-9.6-4-4-9.6 9.6z"/><path d="m12.6 7.4 4 4"/>'),
    guide: G('<path d="M4.4 5.2A1.6 1.6 0 0 1 6 3.6h9.4a2 2 0 0 1 2 2v14.8H6a1.6 1.6 0 0 1-1.6-1.6z"/><path d="M8 7.6h6.4M8 11.2h6.4M8 14.8h3.6"/>'),
    biz: G('<rect x="4" y="7" width="16" height="12.4" rx="2"/><path d="M9 7V4.8h6V7M4 12.2h16M10.4 11v2.6h3.2V11"/>'),
    pin: G('<path d="M12 21s5.6-5.2 5.6-9.6a5.6 5.6 0 1 0-11.2 0C6.4 15.8 12 21 12 21z"/><circle cx="12" cy="11.2" r="2"/>')
  };
  function KIC(k) { return IC[k] || IC.photo; }
  /* v914 (150번) — 내 사진(프로필 사진) 올리기 버튼 = 최신형 색 유리 타일 아이콘(rk-v914-sprite · rk-cam-gal/rk-cam-shutter).
     보류된 17번(88번 독자 아이콘 2단계) 세트는 쓰지 않는다. */
  function LAT(sym) {
    return '<svg class="rk101-latest-ico" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><use href="#' + sym + '"></use></svg>';
  }

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function H() { return document.documentElement; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ── 상태 ───────────────────────────────────────────────────────────────── */
  var S = {
    built: false, items: [], used: 0, simUsed: 0,
    screen: null, detail: null, sel: {}, filter: { kind: 'all', event: 'all', date: 'all' },
    hist: { screen: false, detail: false, hub: false }, avMode: '',
    camSeen: {}, camScans: 0, camSaved: 0,
    storage: { quota: 0, usage: 0, ok: false },
    profile: null, pfEdit: null,
    rec: null, recUI: 0,
    simNight: null, dimOn: false,
    lastAct: null, lastToast: '', toastT: 0, holdScreen: false, subHold: false, subHoldPrev: false, subSawLayer: false,
    lastBlobUrl: '', chain: Promise.resolve(),
    db: null, errors: [], events: { tabs: 0, vaults: 0, profiles: 0, saves: 0, deletes: 0, downloads: 0, shares: 0, links: 0, warnBtn: 0 }
  };

  /* ── 작은 유틸 ──────────────────────────────────────────────────────────── */
  function fmtBytes(b) {
    b = Number(b) || 0;
    if (b < 1024) return b + 'B';
    if (b < MB) return (b / 1024).toFixed(b < 10240 ? 1 : 0) + 'KB';
    if (b < 1024 * MB) return (b / MB).toFixed(1) + 'MB';
    return (b / (1024 * MB)).toFixed(2) + 'GB';
  }
  function fmtWhen(ts) {
    var d = new Date(ts || now());
    return pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtWhenFull(ts) {
    var d = new Date(ts || now());
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function dayStart(ts) { var d = new Date(ts); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function fileStamp(ts) {
    var d = new Date(ts || now());
    return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '_' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
  }
  function extOf(it) {
    var m = String(it.mime || '');
    if (it.kind === 'photo') return 'jpg';
    if (it.kind === 'voice') return /mp4|m4a/.test(m) ? 'm4a' : (/mpeg/.test(m) ? 'mp3' : 'webm');
    if (it.kind === 'video') return /webm/.test(m) ? 'webm' : (/quicktime/.test(m) ? 'mov' : 'mp4');
    var nm = String(it.name || ''); var dot = nm.lastIndexOf('.');
    if (dot > 0) return nm.slice(dot + 1).toLowerCase();
    return /pdf/.test(m) ? 'pdf' : 'bin';
  }
  function fileName(it) {
    return '렉카연대_보관함_' + (KL[it.kind] || '파일') + '_' + fileStamp(it.ts) + '.' + extOf(it);
  }
  function itemBytes(it) { return Math.max(0, Number(it && it.bytes) || 0); }
  function fmtCap(b) { b = Number(b) || 0; return b > 0 ? fmtBytes(b) : '0MB'; }
  function itemById(x) { for (var i = 0; i < S.items.length; i++) if (S.items[i].id === x) return S.items[i]; return null; }
  function eventOf(it) { return String((it && it.event) || '').trim() || '내 기록'; }

  /* ── IndexedDB ──────────────────────────────────────────────────────────── */
  function dbOpen() {
    if (S.db) return Promise.resolve(S.db);
    return new Promise(function (res, rej) {
      try {
        var rq = indexedDB.open(DB_NAME, DB_VER);
        rq.onupgradeneeded = function () {
          var db = rq.result;
          if (!db.objectStoreNames.contains(STORE)) {
            var st = db.createObjectStore(STORE, { keyPath: 'id' });
            try { st.createIndex('ts', 'ts', { unique: false }); } catch (e0) {}
          }
        };
        rq.onsuccess = function () { S.db = rq.result; res(S.db); };
        rq.onerror = function () { rej(rq.error || new Error('idb')); };
      } catch (e) { rej(e); }
    });
  }
  function idbAll() {
    return dbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        try {
          var out = []; var tx = db.transaction(STORE, 'readonly'); var rq = tx.objectStore(STORE).openCursor();
          rq.onsuccess = function () { var c = rq.result; if (c) { out.push(c.value); c.continue(); } else res(out); };
          rq.onerror = function () { rej(rq.error); };
        } catch (e) { rej(e); }
      });
    });
  }
  function idbPut(rec) {
    return dbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        try {
          var tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(rec);
          tx.oncomplete = function () { res(true); }; tx.onerror = function () { rej(tx.error); }; tx.onabort = function () { rej(tx.error); };
        } catch (e) { rej(e); }
      });
    });
  }
  function idbDel(k) {
    return dbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        try {
          var tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).delete(k);
          tx.oncomplete = function () { res(true); }; tx.onerror = function () { rej(tx.error); };
        } catch (e) { rej(e); }
      });
    });
  }
  function idbClear() {
    return dbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        try { var tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).clear(); tx.oncomplete = function () { res(true); }; tx.onerror = function () { rej(tx.error); }; } catch (e) { rej(e); }
      });
    });
  }

  /* ── 이미지 최적화(긴 변 1600px JPEG) · 썸네일 ─────────────────────────── */
  function dataUrlToBlob(u) {
    try {
      var p = u.split(','), m = (p[0].match(/:(.*?);/) || [])[1] || 'image/jpeg', b = atob(p[1]);
      var n = b.length, a = new Uint8Array(n);
      while (n--) a[n] = b.charCodeAt(n);
      return new Blob([a], { type: m });
    } catch (e) { return null; }
  }
  function blobToDataUrl(blob) {
    return new Promise(function (res) {
      try {
        var fr = new FileReader();
        fr.onload = function () { res(String(fr.result || '')); };
        fr.onerror = function () { res(''); };
        fr.readAsDataURL(blob);
      } catch (e) { res(''); }
    });
  }
  function optimizeImage(src, cb) {
    var url = (typeof src === 'string') ? src : URL.createObjectURL(src);
    var img = new Image();
    img.onload = function () {
      try {
        var w = img.naturalWidth || img.width || 0, h = img.naturalHeight || img.height || 0;
        if (!w || !h) { if (typeof src !== 'string') { try { URL.revokeObjectURL(url); } catch (e0) {} } cb('size'); return; }
        var sc = Math.min(1, PHOTO_MAX / Math.max(w, h));
        var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
        var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
        cv.getContext('2d').drawImage(img, 0, 0, cw, ch);
        var ts = Math.min(1, THUMB_MAX / Math.max(cw, ch));
        var tw = Math.max(1, Math.round(cw * ts)), th = Math.max(1, Math.round(ch * ts));
        var tcv = document.createElement('canvas'); tcv.width = tw; tcv.height = th;
        tcv.getContext('2d').drawImage(cv, 0, 0, tw, th);
        var thumb = '';
        try { thumb = tcv.toDataURL('image/jpeg', 0.70); } catch (e1) {}
        var done = function (blob) {
          if (typeof src !== 'string') { try { URL.revokeObjectURL(url); } catch (e2) {} }
          if (!blob) blob = (typeof src === 'string') ? dataUrlToBlob(src) : src;
          cb(null, { blob: blob, thumb: thumb, w: cw, h: ch, srcW: w, srcH: h, optimized: sc < 1 });
        };
        if (cv.toBlob) cv.toBlob(function (b) { done(b); }, 'image/jpeg', PHOTO_Q);
        else { var u = cv.toDataURL('image/jpeg', PHOTO_Q); done(dataUrlToBlob(u)); }
      } catch (e) { if (typeof src !== 'string') { try { URL.revokeObjectURL(url); } catch (e3) {} } cb(String(e)); }
    };
    img.onerror = function () { if (typeof src !== 'string') { try { URL.revokeObjectURL(url); } catch (e4) {} } cb('decode'); };
    img.src = url;
  }

  /* ── 저장(put) · 다시 읽기(reload) ──────────────────────────────────────── */
  function putItem(rec, opts) {
    opts = opts || {};
    var bytes = itemBytes(rec);
    if (!rec.sim && (S.used + bytes) > LIMIT) {
      toast('보관함이 가득 찼어요 (500MB) — 오래된 항목을 정리해 주세요');
      S.lastAct = { type: 'put-reject-full', name: rec.name, at: now() };
      return Promise.resolve(null);
    }
    if (!rec.id) rec.id = 'v' + now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
    if (!rec.ts) rec.ts = now();
    rec.bytes = bytes;
    rec.event = eventOf(rec);
    rec.mime = rec.mime || '';
    rec.name = String(rec.name || (KL[rec.kind] || '파일')).slice(0, 60);
    rec.note = String(rec.note || '').slice(0, 200);
    rec.thumb = rec.thumb || '';
    rec.savedAt = now();
    var p = S.chain = S.chain.then(function () { return idbPut(rec); }).then(function () {
      S.events.saves++;
      S.lastAct = { type: 'put', id: rec.id, kind: rec.kind, bytes: bytes, at: now() };
      if (!opts.silent) toast((KL[rec.kind] || '파일') + '을(를) 자체 보관함에 저장했어요');
      return reload().then(function () { return rec; });
    }, function (e) { S.errors.push('put:' + String(e)); return null; });
    return p;
  }
  function reload() {
    return idbAll().then(function (list) {
      S.items = (list || []).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
      var u = 0; for (var i = 0; i < S.items.length; i++) u += itemBytes(S.items[i]);
      S.used = u;
      /* 선택 상태에서 사라진 항목 정리 */
      for (var k in S.sel) if (S.sel[k] && !itemById(k)) delete S.sel[k];
      estimate(true);
      renderAll();
      return S.items.length;
    }, function (e) { S.errors.push('reload:' + String(e)); renderAll(); return 0; });
  }
  function estimate(render) {
    try {
      if (navigator.storage && navigator.storage.estimate) {
        navigator.storage.estimate().then(function (e) {
          S.storage = { quota: Number(e.quota) || 0, usage: Number(e.usage) || 0, ok: true };
          if (render !== false) renderCap();
        }, function () {});
      }
    } catch (e0) {}
  }

  /* ── 자동 야간(한국시간 18:30~06:00) — 10% 소프트 딤 (v899e) ────────────── */
  function kstMinutes(d) {
    var x = d || new Date();
    return (x.getUTCHours() * 60 + x.getUTCMinutes() + 9 * 60) % 1440;
  }
  function nightForMinutes(m) {
    m = ((Number(m) % 1440) + 1440) % 1440;
    return (m >= NIGHT_START) || (m < NIGHT_END);
  }
  function autoNightWanted() {
    if (S.simNight !== null) return !!S.simNight;
    var mode = H().getAttribute('data-rk846-mode') || 'auto';
    if (mode !== 'auto') return false;                /* 수동 낮/밤 고정은 기존 그대로 */
    if (H().getAttribute('data-rk846-theme') === 'night') return false;
    return nightForMinutes(kstMinutes());
  }
  function applyAutoNight() {
    var on = autoNightWanted();
    if (on !== S.dimOn) {
      S.dimOn = on;
      var ov = id('rk101Dim');
      if (ov) ov.hidden = !on;
      if (on) H().classList.add('rk101-dim'); else H().classList.remove('rk101-dim');
      S.lastAct = { type: 'dim', on: on, at: now() };
    }
    return on;
  }

  /* ── 토스트 ─────────────────────────────────────────────────────────────── */
  function toast(msg) {
    var t = id('rk101Toast'); if (!t) return;
    t.textContent = String(msg || '');
    t.classList.add('is-on');
    clearTimeout(S.toastT);
    S.toastT = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e) {} }, 2300);
    S.lastToast = String(msg || '');
  }

  /* ── DOM 만들기 ─────────────────────────────────────────────────────────── */
  function buildDom() {
    if (S.built) return;
    var wrap = document.createElement('div');
    wrap.id = 'rk101Root';
    wrap.innerHTML =
      /* 하단 4탭 (v898 · #221796·#221807 — 위 카메라|로드뷰|레키톡과 겹치는 채팅·레키로드뷰 탭 제거) */
      '<nav id="rk101Tab" role="navigation" aria-label="하단 4탭 — 홈 · 모임 · 보관함 · 내 정보" hidden>' +
        '<button type="button" class="rk101-tb" data-tab="home" aria-label="홈 — 처음 화면">' + IC.home + '<span class="rk101-tb-lb">홈</span></button>' +
        '<button type="button" class="rk101-tb" data-tab="meet" aria-label="모임 — 레키톡 가족·모임방">' + IC.meet + '<span class="rk101-tb-lb">모임</span></button>' +
        '<button type="button" class="rk101-tb" data-tab="vault" aria-label="보관함 — 자체 보관함 500MB">' + IC.vault + '<span class="rk101-tb-lb">보관함</span><span class="rk101-tb-n" id="rk101TabN" hidden>0</span></button>' +
        '<button type="button" class="rk101-tb" data-tab="profile" aria-label="내 정보 — 프로필 · 내 차량 · 연락처 백업">' + IC.person + '<span class="rk101-tb-lb">내 정보</span></button>' +
      '</nav>' +

      /* 자체 보관함 화면 */
      '<section id="rk101Vault" class="rk101-screen" hidden role="dialog" aria-modal="true" aria-label="자체 보관함">' +
        '<div class="rk101-sheet">' +
          '<header class="rk101-hd">' +
            '<span class="rk101-hd-ic">' + IC.vault + '</span>' +
            '<div class="rk101-hd-tx"><b>자체 보관함</b><span id="rk101VaultSub">0개 · 0MB / 500MB</span></div>' +
            '<button type="button" class="rk101-icbtn is-add" id="rk101AddBtn" aria-haspopup="true" aria-expanded="false" aria-label="보관함에 추가 — 사진 · 영상 · 음성 메모 · 서류">' + IC.plus + '</button>' +
            '<button type="button" class="rk101-icbtn" id="rk101VaultX" aria-label="보관함 닫기">' + IC.x + '</button>' +
          '</header>' +
          '<div id="rk101AddPop" hidden>' +
            '<button type="button" data-add="media">' + IC.photo + '<span>사진 · 영상 추가</span></button>' +
            '<button type="button" data-add="voice" id="rk101AddVoice">' + IC.voice + '<span id="rk101AddVoiceTx">음성 메모 녹음</span></button>' +
            '<button type="button" data-add="doc">' + IC.doc + '<span>서류 추가 (PDF · 문서)</span></button>' +
            '<p>사진은 긴 변 1600px JPEG 로 자동 최적화 · 영상은 720p · 60초까지 보관</p>' +
          '</div>' +
          '<div class="rk101-warn" id="rk101Warn" hidden role="alert">' + IC.warn +
            '<p>보관함이 90% (450MB) 찼어요 — 오래된 파일을 정리하거나 폰에 백업해 주세요.</p>' +
            '<button type="button" id="rk101WarnBtn">오래된 항목 선택</button>' +
          '</div>' +
          '<div class="rk101-cap" id="rk101Cap">' +
            '<div class="rk101-cap-top"><b>500MB 안전 한도</b><span id="rk101CapTx">0MB / 500MB · 0%</span></div>' +
            '<div class="rk101-capbar"><i id="rk101CapFill"></i></div>' +
            '<div class="rk101-cap-note" id="rk101CapNote">사진 긴 변 1600px JPEG 자동 최적화 · 영상 720p · 60초까지</div>' +
          '</div>' +
          '<div class="rk101-chips" id="rk101Kinds" role="tablist" aria-label="종류 필터"></div>' +
          '<div class="rk101-row2"><div class="rk101-chips" id="rk101Events" aria-label="사건 필터"></div></div>' +
          '<div class="rk101-row2"><div class="rk101-chips" id="rk101Dates" aria-label="기간 필터"></div></div>' +
          '<div class="rk101-grid" id="rk101Grid" aria-live="polite"></div>' +
          '<div class="rk101-empty" id="rk101Empty" hidden>' +
            '<span class="rk101-empty-ic">' + IC.vault + '</span>' +
            '<b id="rk101EmptyTtl">아직 보관한 파일이 없어요</b>' +
            '<p id="rk101EmptyTx">만능 카메라로 찍으면 폰 갤러리와 섞이지 않는<br>자체 보관함에 자동으로 저장돼요.</p>' +
            '<button type="button" id="rk101EmptyAdd">＋ 사진 추가</button>' +
          '</div>' +
          '<footer class="rk101-acts" id="rk101Acts" role="group" aria-label="선택 항목 동작">' +
            '<button type="button" class="rk101-act" data-act="download" disabled>' + IC.download + '<span>폰에 저장</span></button>' +
            '<button type="button" class="rk101-act" data-act="share" disabled>' + IC.share + '<span>웹 공유</span></button>' +
            '<button type="button" class="rk101-act" data-act="est" disabled>' + IC.receipt + '<span>견적서</span></button>' +
            '<button type="button" class="rk101-act" data-act="consent" disabled>' + IC.consent + '<span>동의서</span></button>' +
            '<button type="button" class="rk101-act is-del" data-act="del" disabled>' + IC.trash + '<span>삭제</span></button>' +
          '</footer>' +
        '</div>' +
        '<input type="file" id="rk101FMedia" accept="image/*,video/*" multiple hidden>' +
        '<input type="file" id="rk101FDoc" accept="application/pdf,.pdf,.txt,.doc,.docx,image/*" multiple hidden>' +
        '<input type="file" id="rk101FAudio" accept="audio/*" hidden>' +
      '</section>' +

      /* 항목 상세 */
      '<div id="rk101Detail" hidden role="dialog" aria-modal="true" aria-label="보관 항목 상세 보기">' +
        '<div class="rk101-dt-card">' +
          '<div class="rk101-dt-prev" id="rk101DtPrev">' +
            '<img id="rk101DtImg" alt="" hidden draggable="false">' +
            '<div class="rk101-card-ph" id="rk101DtPh" hidden><span id="rk101DtPhIc"></span><em id="rk101DtPhLb"></em></div>' +
            '<button type="button" class="rk101-dt-x" id="rk101DtX" aria-label="상세 닫기">' + IC.x + '</button>' +
          '</div>' +
          '<div class="rk101-dt-body">' +
            '<h3 id="rk101DtName"></h3>' +
            '<div class="rk101-dt-meta" id="rk101DtMeta"></div>' +
            '<p class="rk101-dt-note" id="rk101DtNote"></p>' +
            '<div class="rk101-dt-acts" id="rk101DtActs" role="group" aria-label="이 항목 동작">' +
              '<button type="button" class="rk101-act" data-act="download">' + IC.download + '<span>폰에 저장</span></button>' +
              '<button type="button" class="rk101-act" data-act="share">' + IC.share + '<span>웹 공유</span></button>' +
              '<button type="button" class="rk101-act" data-act="est">' + IC.receipt + '<span>견적서</span></button>' +
              '<button type="button" class="rk101-act" data-act="consent">' + IC.consent + '<span>동의서</span></button>' +
              '<button type="button" class="rk101-act is-del" data-act="del">' + IC.trash + '<span>삭제</span></button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* 내 정보 허브 — v900 51·52번 단일 허브(가입 통합 · 차량+사업자+업장사진 · 아바타 사진줌) */
      '<section id="rk101Profile" class="rk101-screen" hidden role="dialog" aria-modal="true" aria-label="내 정보">' +
        '<div class="rk101-sheet">' +
          '<header class="rk101-hd">' +
            '<button type="button" class="rk101-icbtn rkhub-back" id="rkHubBack" aria-label="이전 단계" hidden>' + IC.back + '</button>' +
            '<span class="rk101-hd-ic" id="rkHubHdIc">' + IC.person + '</span>' +
            '<div class="rk101-hd-tx"><b id="rk101PfTitle">내 정보</b><span id="rk101PfSub">비회원</span></div>' +
            '<button type="button" class="rk101-icbtn" id="rk101ProfileX" aria-label="내 정보 닫기">' + IC.x + '</button>' +
          '</header>' +
          '<div class="rk101-pbody" id="rkHubHubBody">' +
            /* ① 상단 — 프로필 · 닉네임 · 한 줄 상태메시지 · 전화번호 · 권한 배지(마이크/위치/카메라) */
            '<section class="rk101-pcard" aria-label="내 프로필">' +
              '<div class="rk101-pf-top">' +
                '<span class="rk101-pf-av" id="rk101PfAv"></span>' +
                '<div class="rk101-pf-info">' +
                  '<div class="rk101-pf-badges"><div class="rk101-seg" role="group" aria-label="회원 구분">' +
                    '<button type="button" data-badge="guest">비회원</button>' +
                    '<button type="button" data-badge="member">정회원</button>' +
                  '</div></div>' +
                  '<input class="rk101-inp" id="rk101PfNick" type="text" maxlength="24" placeholder="레키톡 닉네임 (예: 레키친구)" autocomplete="off" aria-label="레키톡 닉네임">' +
                  '<input class="rk101-inp rkhub-status" id="rk101PfStatus" type="text" maxlength="40" placeholder="한 줄 상태메시지 (예: 24시간 긴급출동)" autocomplete="off" aria-label="한 줄 상태메시지">' +
                '</div>' +
              '</div>' +
              '<div class="rkhub-phone-row">' +
                '<span class="rkhub-phone-ic" aria-hidden="true">' + IC.phone + '</span>' +
                '<span class="rkhub-phone-lb">전화번호</span>' +
                '<input class="rk101-inp rkhub-phone-inp" id="rk101PfPhone" type="tel" inputmode="tel" maxlength="13" placeholder="010-0000-0000" autocomplete="off" aria-label="전화번호">' +
              '</div>' +
              '<button type="button" class="rk101-btn is-primary is-wide" id="rk101PfSave">' + IC.save + '<span>내 정보 저장</span></button>' +
            '</section>' +
            /* ② 아바타 꾸미기 — 3D 아바타 50종 스와이프 레일 + 사진 촬영 / 갤러리(원형 줌 크롭) */
            '<section class="rk101-pcard" aria-label="프로필 아바타 꾸미기">' +
              '<div class="rkhub-av-hd">' +
                '<span class="rk101-lbl rkhub-av-lbl">프로필 아바타</span>' +
                '<div class="rkhub-av-pick">' +
                  '<button type="button" class="rkhub-av-btn" id="rkHubAvCam">' + LAT('rk-cam-shutter') + '<span>사진 촬영</span></button>' +
                  '<button type="button" class="rkhub-av-btn" id="rkHubAvGal">' + LAT('rk-cam-gal') + '<span>갤러리</span></button>' +
                '</div>' +
              '</div>' +
              /* v906 (106번) — 캐릭터 고르기: 처음엔 «직접 | 레키 | 사람 아이콘» 아이콘 3개만, 누르면 해당 목록이 펼쳐지고(LIFO) 다시 누르거나 뒤로가기로 접힘 */
              '<div class="rkhub-av-modes" id="rk101PfModes" role="tablist" aria-label="캐릭터 고르기">' +
                '<button type="button" class="rkhub-av-mode" data-avmode="direct" role="tab" aria-selected="false">' + LAT('rk-cam-gal') + '<b>직접</b><small>내 사진</small></button>' +
                '<button type="button" class="rkhub-av-mode" data-avmode="rekki" role="tab" aria-selected="false"><img src="assets/rekki-avatars/r01_official_blue.webp" alt="" width="44" height="44" draggable="false"><b>레키</b><small>' + PF_RK_AVATARS.length + '종</small></button>' +
                '<button type="button" class="rkhub-av-mode" data-avmode="people" role="tab" aria-selected="false"><img src="assets/avatars3d/01_cheeky_wink_tongue.webp" alt="" width="44" height="44" draggable="false"><b>사람 아이콘</b><small>' + PF_AVATARS.length + '종</small></button>' +
              '</div>' +
              '<div class="rk101-avs" id="rk101PfIcons" role="listbox" hidden aria-label="프로필 아바타 고르기 — 좌우로 밀어서 고르세요"></div>' +
              '<input type="file" id="rkHubAvCamFile" accept="image/*" capture="user" hidden>' +
              '<input type="file" id="rkHubAvGalFile" accept="image/*" hidden>' +
            '</section>' +
            /* ③ 내 차량 + 내 사업자 + 업장 사진(1~10장) — 원터치 3단계 등록(가입 통합) */
            '<section class="rk101-pcard" aria-label="내 차량과 내 사업자">' +
              '<div class="rk101-pcard-hd rkhub-bizhd">' + IC.biz + '<b>내 차량 · 내 사업자</b><em>출동·동의서·견적·청구·세금계산서 자동 채움</em></div>' +
              '<div class="rkhub-sum" id="rkHubSummary"></div>' +
              '<button type="button" class="rk101-btn is-primary is-wide" id="rkHubOpenJoin">' + IC.edit + '<span id="rkHubOpenJoinTx">가입 · 내 차량·사업자 등록</span></button>' +
            '</section>' +
            /* ④ 핵심 사용법 딱 4줄 */
            '<section class="rk101-pcard rkhub-use" aria-label="핵심 사용법">' +
              '<div class="rk101-pcard-hd">' + IC.guide + '<b>핵심 사용법</b><em>딱 4줄</em></div>' +
              '<ol class="rkhub-use-list">' +
                '<li><span class="rkhub-use-n">1</span><div><b>카메라</b><p>촬영·판독·자동저장 → 톡방 3장 스택</p></div></li>' +
                '<li><span class="rkhub-use-n">2</span><div><b>대화</b><p>말로 접수·견적·길 안내</p></div></li>' +
                '<li><span class="rkhub-use-n">3</span><div><b>레키톡톡방</b><p>단톡·1:1 비밀대화·가족 안심</p></div></li>' +
                '<li><span class="rkhub-use-n">4</span><div><b>위치 공유</b><p>기본 OFF · 켤 때만 ‘동·구’ 단위 표시</p></div></li>' +
              '</ol>' +
            '</section>' +
            /* ⑤ 연락처 · 내 기록 */
            '<section class="rk101-pcard" aria-label="연락처 백업과 내 기록">' +
              '<div class="rk101-pcard-hd">' + IC.contacts + '<b>연락처 · 내 기록</b><em>내 것만</em></div>' +
              '<div class="rk101-pf-grid2">' +
                '<button type="button" class="rk101-btn" id="rk101PfVcfBk">' + IC.download + '<span>연락처 백업 .vcf</span></button>' +
                '<button type="button" class="rk101-btn" id="rk101PfVcfRs">' + IC.share + '<span>연락처 복원 .vcf</span></button>' +
              '</div>' +
              '<button type="button" class="rk101-vault-link" id="rk101PfVault">' + IC.vault +
                '<span><b>내 기록 모아보기</b><em id="rk101PfVaultSub">자체 보관함 0개 · 0MB / 500MB</em></span>' +
                '<span class="rk101-go" aria-hidden="true">›</span>' +
              '</button>' +
            '</section>' +
            '<p class="rk101-pnote">내 정보는 안전하게 보관돼요.</p>' +
          '</div>' +

          /* 3단계 등록 흐름 — 홈 «가입하기» 단축 입구 → 내 정보 안에서 통합 등록 */
          '<div class="rkhub-flow" id="rkHubFlow" hidden>' +
            '<div class="rkhub-steps" id="rkHubSteps" role="tablist" aria-label="가입 단계">' +
              '<span class="rkhub-step" data-step="1"><i>1</i>유형</span><span class="rkhub-step-ar" aria-hidden="true">›</span>' +
              '<span class="rkhub-step" data-step="2"><i>2</i>서류·사진</span><span class="rkhub-step-ar" aria-hidden="true">›</span>' +
              '<span class="rkhub-step" data-step="3"><i>3</i>정보 확인</span>' +
            '</div>' +
            '<div class="rkhub-fbody" id="rkHubFlowBody"></div>' +
            '<div class="rkhub-fmsg" id="rkHubFlowMsg" role="alert" hidden></div>' +
            '<div class="rkhub-facts" id="rkHubFlowActs"></div>' +
            '<input type="file" id="rkHubDocFile" accept="image/*" multiple hidden>' +
          '</div>' +
        '</div>' +
      '</section>' +

      /* 52번 — 아바타 사진 원형 줌 크롭 모달(드래그 + 슬라이더 + 핀치) */
      '<div id="rkHubAvModal" class="rkhub-avmodal" hidden role="dialog" aria-modal="true" aria-label="프로필 사진 맞추기">' +
        '<div class="rkhub-avcard">' +
          '<header class="rkhub-avcard-hd"><b>프로필 사진 맞추기</b><button type="button" class="rk101-icbtn" id="rkHubAvX" aria-label="사진 맞추기 닫기">' + IC.x + '</button></header>' +
          '<div class="rkhub-avstage-wrap">' +
            '<div class="rkhub-avstage" id="rkHubAvStage" aria-label="원 안에서 드래그해 위치를 맞추세요">' +
              '<img id="rkHubAvImg" alt="" draggable="false">' +
              '<span class="rkhub-avring" aria-hidden="true"></span>' +
            '</div>' +
          '</div>' +
          '<div class="rkhub-avzoom">' +
            '<span class="rkhub-avzoom-lb">축소</span>' +
            '<input type="range" id="rkHubAvZoom" min="1" max="3" step="0.01" value="1" aria-label="사진 확대·축소">' +
            '<span class="rkhub-avzoom-lb">확대</span>' +
            '<b class="rkhub-avzoom-v" id="rkHubAvZoomV">1.0×</b>' +
          '</div>' +
          '<p class="rkhub-avtip">원 안에서 <b>손가락으로 끌어</b> 위치를 옮기고, <b>두 손가락(핀치) 또는 슬라이더</b>로 크기를 맞춰요. 저장하면 256×256 프로필 사진으로 적용돼요.</p>' +
          '<div class="rkhub-avacts">' +
            '<button type="button" class="rk101-btn" id="rkHubAvCancel">취소</button>' +
            '<button type="button" class="rk101-btn is-primary" id="rkHubAvSave">' + IC.save + '<span>이 사진으로 저장</span></button>' +
          '</div>' +
        '</div>' +
      '</div>' +

      /* 토스트 · 자동 야간 딤 */
      '<div id="rk101Toast" role="status" aria-live="polite"></div>' +
      '<div id="rk101Dim" aria-hidden="true" hidden></div>';

    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
    try { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); } catch (e0) {}
    S.built = true;
  }

  /* ── 프로필 ─────────────────────────────────────────────────────────────── */
  function pfDefault() {
    return { nick: '', statusMsg: '', phone: '', name: '', badge: 'guest', icon: '01', avatarMode: 'avatar', avatarPhoto: '',
      car: { model: '', ton: '', plate: '' }, vehicle: { plate: '', model: '', year: '', ton: '' },
      biz: { name: '', regNo: '', ceo: '', uptae: '', jongmok: '', addr: '', email: '', category: '' },
      docs: { car: '', biz: '' }, photos: [], regType: '', regLabel: '', consent: false, regDoneAt: 0, updatedAt: 0 };
  }
  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return null; } }
  function normalizeProfile(j) {
    var p = pfDefault(); j = (j && typeof j === 'object') ? j : {};
    p.nick = String(j.nick || '').slice(0, 24);
    p.statusMsg = String(j.statusMsg || '').slice(0, 40);
    p.phone = String(j.phone || j.tel || '').slice(0, 13);
    p.name = String(j.name || '').slice(0, 24);
    p.badge = j.badge === 'member' ? 'member' : 'guest';
    p.icon = normIcon(j.icon);
    p.avatarMode = j.avatarMode === 'photo' ? 'photo' : 'avatar';
    p.avatarPhoto = (typeof j.avatarPhoto === 'string' && /^data:image\//.test(j.avatarPhoto)) ? j.avatarPhoto : '';
    if (p.avatarMode === 'photo' && !p.avatarPhoto) p.avatarMode = 'avatar';
    var c = (j.car && typeof j.car === 'object') ? j.car : {};
    p.car = { model: String(c.model || '').slice(0, 24), ton: String(c.ton || '').slice(0, 6), plate: String(c.plate || '').slice(0, 16) };
    var v = (j.vehicle && typeof j.vehicle === 'object') ? j.vehicle : {};
    p.vehicle = { plate: String(v.plate || p.car.plate || '').slice(0, 16), model: String(v.model || p.car.model || '').slice(0, 24),
      year: String(v.year || '').slice(0, 6), ton: String(v.ton || p.car.ton || '').slice(0, 6) };
    var b = (j.biz && typeof j.biz === 'object') ? j.biz : {};
    p.biz = { name: String(b.name || '').slice(0, 40), regNo: String(b.regNo || '').slice(0, 14), ceo: String(b.ceo || '').slice(0, 24),
      uptae: String(b.uptae || '').slice(0, 30), jongmok: String(b.jongmok || '').slice(0, 40), addr: String(b.addr || '').slice(0, 80),
      email: String(b.email || '').slice(0, 60), category: String(b.category || '').slice(0, 16) };
    var d = (j.docs && typeof j.docs === 'object') ? j.docs : {};
    p.docs = { car: /^data:image\//.test(String(d.car || '')) ? d.car : '', biz: /^data:image\//.test(String(d.biz || '')) ? d.biz : '' };
    p.photos = Array.isArray(j.photos) ? j.photos.filter(function (x) { return typeof x === 'string' && /^data:image\//.test(x); }).slice(0, 10) : [];
    p.regType = HUB_TYPES[j.regType] ? j.regType : '';
    p.regLabel = String(j.regLabel || (HUB_TYPES[p.regType] ? HUB_TYPES[p.regType].label : '')).slice(0, 20);
    p.consent = !!j.consent;
    p.regDoneAt = Number(j.regDoneAt) || 0;
    p.updatedAt = Number(j.updatedAt) || 0;
    return p;
  }
  function loadProfile() {
    var p = pfDefault();
    try {
      var j = JSON.parse(localStorage.getItem(PF_KEY) || 'null');
      if (j && typeof j === 'object') p = normalizeProfile(j);
    } catch (e) {}
    S.profile = p; S.pfEdit = clone(p);
    S.hub.files = { car: p.docs.car ? [p.docs.car] : [], biz: p.docs.biz ? [p.docs.biz] : [], place: (p.photos || []).slice(0, 10) };
    /* 저장된 차량이 있고 출동접수 저장본이 없으면 훅으로 채워 둔다 */
    try {
      if ((p.vehicle.model || p.vehicle.plate) && !localStorage.getItem('rk_ds_car_v1')) writeCarHook(p);
    } catch (e1) {}
  }
  function writeCarHook(p) {
    try {
      var v = (p && p.vehicle) || {};
      var carType = [v.model, v.ton ? (v.ton + '톤') : ''].filter(Boolean).join(' ').trim();
      localStorage.setItem('rk_ds_car_v1', JSON.stringify({ carType: carType, carNo: v.plate, ton: v.ton }));
      return true;
    } catch (e) { return false; }
  }
  function vehicle() {
    var p = S.profile || pfDefault();
    var v = p.vehicle || {};
    var text = [v.model, v.year ? (v.year + '년') : '', v.ton ? (v.ton + '톤') : '', v.plate].filter(Boolean).join(' · ');
    return { model: v.model, ton: v.ton, year: v.year, plate: v.plate, text: text };
  }
  /* v900 (51번) — 내 정보 저장: 닉네임 · 한 줄 상태메시지 · 전화번호 (+ 배지 · 아바타 모드) */
  function saveProfile() {
    var p = clone(S.profile || pfDefault()) || pfDefault();
    var nickEl = id('rk101PfNick'), stEl = id('rk101PfStatus'), phEl = id('rk101PfPhone');
    p.nick = String((nickEl && nickEl.value) || '').trim().slice(0, 24);
    p.statusMsg = String((stEl && stEl.value) || '').trim().slice(0, 40);
    p.phone = fmtHubPhone((phEl && phEl.value) || '');
    p.badge = (S.pfEdit && S.pfEdit.badge === 'member') ? 'member' : 'guest';
    p.icon = normIcon(S.pfEdit && S.pfEdit.icon);
    p.updatedAt = now();
    try { localStorage.setItem(PF_KEY, JSON.stringify(p)); } catch (e) { S.errors.push('pf:' + String(e)); }
    S.profile = normalizeProfile(p); S.pfEdit = clone(S.profile);
    if (S.profile.vehicle.model || S.profile.vehicle.plate) writeCarHook(S.profile);
    S.lastAct = { type: 'profile-save', nick: p.nick, statusMsg: p.statusMsg, phone: p.phone, badge: p.badge, at: now() };
    S.events.profiles++;
    toast('내 정보를 저장했어요');
    renderProfile();
    return clone(S.profile);
  }
  /* v941 (292③ #260250) — «초간편 가입» 처럼 다른 화면에서 가입·인증으로 받은 전화번호·이름을
     «내 정보»(rk101_profile_v1)에 즉시 반영하는 통로. 화면 입력칸을 거치지 않고 S.profile·LS를 같이
     갱신해야 이후 «내 정보 저장»을 다시 눌러도 방금 받은 번호가 지워지지 않는다. */
  function profilePatch(patch) {
    try {
      patch = patch || {};
      var p = clone(S.profile || pfDefault()) || pfDefault();
      var changed = false;
      if (patch.phone) { var ph = fmtHubPhone(String(patch.phone)); if (ph && ph !== p.phone) { p.phone = ph; changed = true; } }
      if (patch.name && !p.name) { p.name = String(patch.name).trim().slice(0, 24); if (p.name) changed = true; }
      if (patch.nick && !p.nick) { p.nick = String(patch.nick).trim().slice(0, 24); changed = true; }
      /* v943 (305번) — 카드 아이콘(아바타) 즉시 교체·저장: 내 정보 아바타 레일·신분증 카드와 같은 값 */
      if (patch.icon) { var icv = normIcon(patch.icon); if (icv !== p.icon || p.avatarMode !== 'avatar') { p.icon = icv; p.avatarMode = 'avatar'; changed = true; } }
      if (!changed) return clone(S.profile || p);
      p.updatedAt = now();
      try { localStorage.setItem(PF_KEY, JSON.stringify(p)); } catch (e0) { S.errors.push('pfpatch:' + String(e0)); }
      S.profile = normalizeProfile(p); S.pfEdit = clone(S.profile);
      try { writeHubCompat(S.profile); } catch (e1) {}
      S.lastAct = { type: 'profile-patch', phone: S.profile.phone, name: S.profile.name, at: now() };
      S.events.profiles++;
      try { if (S.built) renderProfile(); } catch (e2) {}
      return clone(S.profile);
    } catch (e) { S.errors.push('pfpatch:' + String(e)); return null; }
  }
  /* v903 (65번) — 원터치 서류 스캔(사업자등록증·자동차등록증·명함·손글씨) 결과를 내 정보에 1탭 저장.
     · kind: 'biz' | 'car' | 'card' | 'note' · vals: { name, regNo, ceo, addr, email, phone, plate, model, year, ton }
     · 저장 뒤 writeHubCompat 으로 호환 키(rk_member_reg_v1 · rk_cust_car_v1 · rk_ds_car_v1)도 같이 갱신 */
  function applyScan(kind, vals, img) {
    try {
      vals = vals || {};
      var p = clone(S.profile || pfDefault()) || pfDefault();
      if (kind === 'biz') {
        if (vals.name) p.biz.name = String(vals.name).slice(0, 40);
        if (vals.regNo) p.biz.regNo = String(vals.regNo).slice(0, 14);
        if (vals.ceo) p.biz.ceo = String(vals.ceo).slice(0, 24);
        if (vals.addr) p.biz.addr = String(vals.addr).slice(0, 80);
        if (vals.email) p.biz.email = String(vals.email).slice(0, 60);
        if (vals.phone) p.phone = fmtHubPhone(vals.phone);
        if (typeof img === 'string' && /^data:image\//.test(img)) p.docs.biz = img;
        p.biz.category = classifyHubBiz((p.biz.uptae || '') + ' ' + (p.biz.jongmok || '') + ' ' + (vals.name || ''));
      } else if (kind === 'car') {
        if (vals.plate) p.vehicle.plate = String(vals.plate).replace(/\s+/g, '').slice(0, 16);
        if (vals.model) p.vehicle.model = String(vals.model).slice(0, 24);
        if (vals.year) p.vehicle.year = String(vals.year).slice(0, 6);
        if (vals.ton) p.vehicle.ton = String(vals.ton).slice(0, 6);
        p.car = { model: p.vehicle.model, ton: p.vehicle.ton, plate: p.vehicle.plate };
        if (typeof img === 'string' && /^data:image\//.test(img)) p.docs.car = img;
      } else if (kind === 'card') {
        if (vals.name) { p.name = String(vals.name).slice(0, 24); p.nick = p.nick || p.name; }
        if (vals.phone) p.phone = fmtHubPhone(vals.phone);
        if (vals.email && !p.biz.email) p.biz.email = String(vals.email).slice(0, 60);
      } else return false;
      p.updatedAt = now();
      try { localStorage.setItem(PF_KEY, JSON.stringify(p)); } catch (e1) { S.errors.push('pf:' + String(e1)); return false; }
      S.profile = normalizeProfile(p); S.pfEdit = clone(S.profile);
      try { writeHubCompat(S.profile); } catch (e2) {}
      S.lastAct = { type: 'scan-save', kind: kind, at: now() };
      S.events.profiles++;
      try { renderProfile(); } catch (e3) {}
      return true;
    } catch (e0) { return false; }
  }

  /* ── 필터 / 목록 ────────────────────────────────────────────────────────── */
  function filtered() {
    var f = S.filter, out = [], t0 = now();
    var ds = dayStart(t0);
    for (var i = 0; i < S.items.length; i++) {
      var it = S.items[i];
      if (f.kind !== 'all' && it.kind !== f.kind) continue;
      if (f.event !== 'all' && eventOf(it) !== f.event) continue;
      if (f.date !== 'all') {
        var ts = it.ts || 0;
        if (f.date === 'today' && ts < ds) continue;
        if (f.date === '7d' && ts < t0 - 7 * 86400000) continue;
        if (f.date === '30d' && ts < t0 - 30 * 86400000) continue;
      }
      out.push(it);
    }
    return out;
  }
  function selectedIds() {
    var out = [];
    for (var i = 0; i < S.items.length; i++) if (S.sel[S.items[i].id]) out.push(S.items[i].id);
    return out;
  }
  function toggleSel(x, on) {
    if (on == null) on = !S.sel[x];
    if (on) S.sel[x] = 1; else delete S.sel[x];
    renderVault();
    return !!on;
  }
  function setFilter(part, val) {
    if (part in S.filter) { S.filter[part] = val; renderVault(); }
    return S.filter;
  }
  function totalDisplayUsed() { return S.used + S.simUsed; }
  function warnOn() { return totalDisplayUsed() >= WARN_BYTES; }

  /* ── 렌더: 탭 · 보관함 · 내 정보 · 상세 ────────────────────────────────── */
  function renderTab() {
    var n = id('rk101TabN');
    if (n) { n.textContent = String(S.items.length); n.hidden = !S.items.length; }
    var tab = id('rk101Tab'); if (!tab) return;
    qa('.rk101-tb', tab).forEach(function (b) {
      var k = b.getAttribute('data-tab');
      var on = (k === 'home' && !S.screen) || (k === 'vault' && S.screen === 'vault') || (k === 'profile' && S.screen === 'profile');
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-current', on ? 'page' : 'false');
    });
  }
  function renderCap() {
    var used = totalDisplayUsed();
    var pct = clamp(Math.round((used / LIMIT) * 1000) / 10, 0, 100);
    var tx = id('rk101CapTx'); if (tx) tx.textContent = fmtCap(used) + ' / 500MB · ' + pct + '%';
    var fill = id('rk101CapFill'); if (fill) fill.style.width = Math.max(0, Math.min(100, pct)) + '%';
    var cap = id('rk101Cap'); if (cap) cap.classList.toggle('is-warn', warnOn());
    var w = id('rk101Warn'); if (w) w.hidden = !warnOn();
    var sub = id('rk101VaultSub');
    if (sub) sub.textContent = S.items.length + '개 · ' + fmtCap(used) + ' / 500MB' + (warnOn() ? ' · 90% 경고' : '');
    var note = id('rk101CapNote');
    if (note) {
      var s = '사진 긴 변 1600px JPEG 자동 최적화 · 영상 720p · 60초까지';
      if (S.storage.ok && S.storage.quota > 0) {
        var free = Math.max(0, S.storage.quota - S.storage.usage);
        s += ' · 폰 여유 ' + fmtBytes(free);
      }
      note.textContent = s;
    }
    var vs = id('rk101PfVaultSub');
    if (vs) vs.textContent = '자체 보관함 ' + S.items.length + '개 · ' + fmtCap(used) + ' / 500MB';
  }
  function renderChips() {
    var kinds = id('rk101Kinds');
    if (kinds) {
      var html = '';
      for (var i = 0; i < KINDS.length; i++) {
        var k = KINDS[i];
        var cnt = 0;
        for (var j = 0; j < S.items.length; j++) if (k.k === 'all' || S.items[j].kind === k.k) cnt++;
        html += '<button type="button" class="rk101-chip' + (S.filter.kind === k.k ? ' is-on' : '') + '" role="tab" aria-selected="' + (S.filter.kind === k.k ? 'true' : 'false') + '" data-kind="' + k.k + '">' +
          (k.k === 'all' ? '' : KIC(k.k)) + '<span>' + k.t + '</span><b>' + cnt + '</b></button>';
      }
      kinds.innerHTML = html;
    }
    var evs = id('rk101Events');
    if (evs) {
      var seen = {}, list = [];
      for (var a = 0; a < S.items.length; a++) { var e = eventOf(S.items[a]); if (!seen[e]) { seen[e] = 1; list.push(e); } }
      if (S.filter.event !== 'all' && !seen[S.filter.event]) S.filter.event = 'all';
      var eh = '<button type="button" class="rk101-chip rk101-chip-s' + (S.filter.event === 'all' ? ' is-on' : '') + '" data-event="all">사건 전체</button>';
      for (var b = 0; b < list.length; b++) {
        eh += '<button type="button" class="rk101-chip rk101-chip-s' + (S.filter.event === list[b] ? ' is-on' : '') + '" data-event="' + esc(list[b]) + '">' + esc(list[b]) + '</button>';
      }
      evs.innerHTML = eh;
    }
    var dts = id('rk101Dates');
    if (dts) {
      var dh = '<span class="rk101-chip-s" style="display:inline-flex;align-items:center;padding:0 2px 0 4px;font-size:10.5px;font-weight:800;color:#6b88a3">기간</span>';
      for (var d = 0; d < DATES.length; d++) {
        var dd = DATES[d];
        dh += '<button type="button" class="rk101-chip rk101-chip-s' + (S.filter.date === dd.k ? ' is-on' : '') + '" data-date="' + dd.k + '">' + dd.t + '</button>';
      }
      dts.innerHTML = dh;
    }
  }
  function cardHtml(it) {
    var sel = !!S.sel[it.id];
    var thumb = it.thumb
      ? '<img class="rk101-card-thumb" src="' + it.thumb + '" alt="" draggable="false">'
      : '<div class="rk101-card-ph k-' + it.kind + '">' + KIC(it.kind) + '<em>' + KL[it.kind] + (it.dur ? ' · ' + it.dur + '초' : '') + '</em></div>';
    return '<div class="rk101-card' + (sel ? ' is-sel' : '') + '" data-id="' + esc(it.id) + '">' +
      thumb +
      '<span class="rk101-card-kb">' + KIC(it.kind) + '<span>' + KL[it.kind] + '</span></span>' +
      '<button type="button" class="rk101-card-chk" data-chk="' + esc(it.id) + '" aria-pressed="' + (sel ? 'true' : 'false') + '" aria-label="' + esc(it.name) + ' 선택">' + IC.check + '</button>' +
      '<span class="rk101-card-ft"><b>' + esc(it.name) + '</b><span>' + esc(fmtWhen(it.ts)) + ' · ' + fmtBytes(it.bytes) + '</span></span>' +
    '</div>';
  }
  function renderVault() {
    renderCap();
    renderChips();
    var grid = id('rk101Grid'), empty = id('rk101Empty');
    if (!grid) return;
    var list = filtered();
    if (!S.items.length) {
      grid.innerHTML = '';
      grid.hidden = true;
      if (empty) { empty.hidden = false; var t = id('rk101EmptyTtl'), x = id('rk101EmptyTx'); if (t) t.textContent = '아직 보관한 파일이 없어요'; if (x) x.innerHTML = '만능 카메라로 찍으면 폰 갤러리와 섞이지 않는<br>자체 보관함에 자동으로 저장돼요.'; }
    } else if (!list.length) {
      grid.innerHTML = '';
      grid.hidden = true;
      if (empty) { empty.hidden = false; var t2 = id('rk101EmptyTtl'), x2 = id('rk101EmptyTx'); if (t2) t2.textContent = '이 필터에 맞는 항목이 없어요'; if (x2) x2.textContent = '위의 종류 · 사건 · 기간 칩을 바꿔 보세요.'; }
    } else {
      if (empty) empty.hidden = true;
      grid.hidden = false;
      var h = '';
      for (var i = 0; i < list.length; i++) h += cardHtml(list[i]);
      grid.innerHTML = h;
    }
    var n = selectedIds().length;
    qa('#rk101Acts .rk101-act').forEach(function (b) { b.disabled = (n === 0); });
    renderTab();
  }
  function renderProfile() {
    var p = S.pfEdit || pfDefault();
    var curIcon = normIcon(p.icon);
    var av = id('rk101PfAv');
    if (av) {
      var usePhoto = (p.avatarMode === 'photo' && p.avatarPhoto);
      var src = usePhoto ? p.avatarPhoto : avSrc(curIcon);
      var avImg = av.querySelector('.rk101-pf-avimg');
      if (!avImg) { av.innerHTML = '<img class="rk101-pf-avimg" src="' + src + '" alt="" draggable="false">'; }
      else if (avImg.getAttribute('src') !== src) { avImg.src = src; }
      av.setAttribute('data-icon', curIcon);
      av.setAttribute('data-mode', usePhoto ? 'photo' : 'avatar');
    }
    qa('#rk101Profile [data-badge]').forEach(function (b) {
      var on = b.getAttribute('data-badge') === p.badge;
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var nick = id('rk101PfNick'); if (nick && document.activeElement !== nick) nick.value = p.nick || '';
    var stt = id('rk101PfStatus'); if (stt && document.activeElement !== stt) stt.value = p.statusMsg || '';
    var ph = id('rk101PfPhone'); if (ph && document.activeElement !== ph) ph.value = p.phone || '';
    renderAvatarRail(curIcon);
    renderHubSummary();
    renderHubHeader();
    renderCap();
  }
  /* v900 — 3D 아바타 50종 좌우 스와이프 레일: 처음 한 번만 그리고, 선택 바뀔 때는 is-on 만 토글(스크롤 위치 유지) */
  function renderAvatarRail(curId) {
    /* v906 (106번) — 처음엔 3개 아이콘(직접 | 레키 | 사람 아이콘)만. 선택한 목록만 펼쳐서 보여 준다 */
    var rail = id('rk101PfIcons');
    if (!rail) return;
    var mode = S.avMode || '';
    if (!mode) { rail.hidden = true; rail.setAttribute('data-cur', ''); return; }
    rail.hidden = false;
    var key = mode + ':' + String(mode === 'rekki' ? PF_RK_AVATARS.length : PF_AVATARS.length);
    if (rail.getAttribute('data-count') !== key) {
      var h = '';
      if (mode === 'rekki') {
        for (var k = 0; k < PF_RK_AVATARS.length; k++) {
          var ra = PF_RK_AVATARS[k], ron = (ra.id === curId);
          h += '<button type="button" class="rk101-avs-item rk901-av-rk' + (ron ? ' is-on' : '') + '" data-icon="' + ra.id + '" data-kind="rekki" role="option" aria-selected="' + (ron ? 'true' : 'false') + '" aria-label="레키 아바타 ' + ra.n + '번 ' + ra.name + '">' +
            '<img class="rk101-avs-img" src="' + ra.src + '" alt="" width="72" height="72" decoding="async" draggable="false"></button>';
        }
      } else {
        for (var i = 0; i < PF_AVATARS.length; i++) {
          var a = PF_AVATARS[i], on = (a.id === curId);
          h += '<button type="button" class="rk101-avs-item' + (on ? ' is-on' : '') + '" data-icon="' + a.id + '" data-kind="3d" role="option" aria-selected="' + (on ? 'true' : 'false') + '" aria-label="프로필 아바타 ' + a.n + '번">' +
            '<img class="rk101-avs-img" src="' + a.src + '" alt="" width="72" height="72" ' + (i < 6 ? '' : 'loading="lazy" ') + 'decoding="async" draggable="false"></button>';
        }
      }
      rail.innerHTML = h;
      rail.setAttribute('data-count', key);
      rail.setAttribute('data-cur', curId);
      rail.scrollLeft = 0;
    } else if (rail.getAttribute('data-cur') !== curId) {
      qa('.rk101-avs-item', rail).forEach(function (b) {
        var on = b.getAttribute('data-icon') === curId;
        b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      rail.setAttribute('data-cur', curId);
    }
    qa('#rk101PfModes .rkhub-av-mode').forEach(function (b) {
      var on = b.getAttribute('data-avmode') === mode;
      b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }
  function avModeClose() {
    S.avMode = '';
    qa('#rk101PfModes .rkhub-av-mode').forEach(function (b) { b.classList.remove('is-on'); b.setAttribute('aria-selected', 'false'); });
    try { renderProfile(); } catch (e0) {}
  }
  function avModeSet(mode) {
    if (mode === 'direct') { var fg = id('rkHubAvGalFile'); if (fg) { fg.value = ''; fg.click(); } return; }   /* 직접 = 내 사진 업로드 */
    if (mode && S.avMode === mode) mode = '';   /* 같은 아이콘을 다시 누르면 접힘 */
    S.avMode = mode || '';
    if (S.avMode && !histHas(HIST_AVM)) { try { histPush(HIST_AVM, function () { avModeClose(); }); } catch (e1) {} }
    if (!S.avMode) { try { histRemove(HIST_AVM); } catch (e2) {} }
    try { renderProfile(); } catch (e3) {}
    try { if (S.avMode) { var cur = (S.profile && S.profile.icon) ? normIcon(S.profile.icon) : '01'; centerAvatar(cur, true); } } catch (e4) {}
    try { window.__rk106AvMode = { mode: S.avMode, at: now() }; } catch (e5) {}
  }
  function centerAvatar(idv, raf) {
    var rail = id('rk101PfIcons'); if (!rail) return false;
    var it = rail.querySelector('.rk101-avs-item[data-icon="' + normIcon(idv) + '"]');
    if (!it) return false;
    var target = Math.max(0, it.offsetLeft - Math.round((rail.clientWidth - it.offsetWidth) / 2));
    if (raf) { rail.scrollLeft = target; return true; }
    try { rail.scrollTo({ left: target, behavior: 'smooth' }); } catch (e) { rail.scrollLeft = target; }
    return true;
  }
  /* 아바타 선택 = 바로 이 폰에 저장 (미리보기 + localStorage 영구 저장 · «내 정보 저장» 안 눌러도 유지) */
  function persistAvatar(idv) {
    idv = normIcon(idv);
    var p;
    try { p = S.profile ? JSON.parse(JSON.stringify(S.profile)) : pfDefault(); } catch (e0) { p = pfDefault(); }
    if (!p || typeof p !== 'object') p = pfDefault();
    if (!p.car) p.car = { model: '', ton: '', plate: '' };
    p.icon = idv; p.avatarMode = 'avatar'; p.updatedAt = now();
    try { localStorage.setItem(PF_KEY, JSON.stringify(p)); } catch (e1) { S.errors.push('pf:' + String(e1)); }
    S.profile = normalizeProfile(p);
    S.lastAct = { type: 'avatar-pick', icon: idv, at: now() };
    return p;
  }
  function bindAvatarRail(rail) {
    if (!rail || rail.__rkAvDrag) return;
    rail.__rkAvDrag = true;
    var down = null;
    rail.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') return;            /* 터치는 기본 가로 스크롤(pan-x · scroll-snap) */
      if (e.button != null && e.button !== 0) return;
      down = { x: e.clientX, sl: rail.scrollLeft, moved: false, id: e.pointerId };
    });
    rail.addEventListener('pointermove', function (e) {
      if (!down || e.pointerId !== down.id) return;
      var dx = e.clientX - down.x;
      if (!down.moved && Math.abs(dx) > 5) {
        down.moved = true;
        rail.classList.add('is-drag');
        try { rail.setPointerCapture(e.pointerId); } catch (e0) {}
      }
      if (down.moved) { rail.scrollLeft = down.sl - dx; e.preventDefault(); }
    });
    function endDrag(e) {
      if (!down) return;
      var moved = down.moved, pid = down.id;
      down = null;
      rail.classList.remove('is-drag');
      if (moved) {
        rail.__rkSuppressClick = now();
        try { rail.releasePointerCapture(pid); } catch (e0) {}
      }
    }
    rail.addEventListener('pointerup', endDrag);
    rail.addEventListener('pointercancel', endDrag);
    rail.addEventListener('click', function (e) {
      if (rail.__rkSuppressClick && (now() - rail.__rkSuppressClick) < 350) {
        rail.__rkSuppressClick = 0;
        e.preventDefault(); e.stopPropagation();
      }
    }, true);
  }
  /* ══════════════════════════════════════════════════════════════════════════
     v900 (51·52번) — 내 정보 단일 허브
       · 51번: 홈 «가입하기» 단축 입구 → 내 정보 안 원터치 3단계 등록(단일 데이터·단일 화면)
           1/3 유형 — 4대 카드(개인고객 · 차주·운전자 · 견인 업체 · 물류·법인) + 칩(탁송 · 공업사·정비소 · 기타)
           2/3 서류·사진 — 자동차등록증 · 사업자등록증 · 회사(업장) 사진(기타는 1~10장) · ERP 차량등록
           3/3 정보 확인·저장 — 내 차량 + 내 사업자(상호·사업자번호·대표자·업태·종목·주소·세금계산서 이메일) + 연락처 + 동의
           → 출동접수 · 동의서 · 견적서 · 청구서 · 세금계산서 1탭 자동 채움 브리지 window.__rkHub51.getAutoFill()
       · 52번: 아바타 «사진 촬영 / 갤러리» → 원형 마스크 안 드래그 · 슬라이더 · 핀치 → 256×256 JPEG 저장(이 폰에만)
       · 권한 배지(마이크 · 위치 · 카메라)는 상태만 표시 — 자동 팝업 금지, 칩을 눌렀을 때만 요청
       · 내부 정산 · 회원결재 · 마진 · 계좌 번호 0% · 외부 전송 0
     ══════════════════════════════════════════════════════════════════════════ */
  var HIST_AV = 'rk101av';
  var HIST_HUB = 'rk101hub';
  var HUB_PHOTO_MAX = 10;
  var HUB_PHOTO_CHARS = 9000;
  var HUB_TYPES = {
    personal:    { id: 'personal',    label: '개인고객',      sub: '등록증',                   card: true,  docs: ['car'],           hasVehicle: true,  hasBiz: false, hasPlace: false, icon: 'car' },
    ownerDriver: { id: 'ownerDriver', label: '차주 · 운전자', sub: '사업자 · 등록증',          card: true,  docs: ['biz', 'car'],    hasVehicle: true,  hasBiz: true,  hasPlace: false, icon: 'truck' },
    tow:         { id: 'tow',         label: '견인 업체',     sub: '등록증 · 사업자',          card: true,  docs: ['car', 'biz'],    hasVehicle: true,  hasBiz: true,  hasPlace: false, icon: 'car' },
    logistics:   { id: 'logistics',   label: '물류 · 법인',   sub: '사업자등록증 · ERP 차량등록', card: true, docs: ['biz'],          hasVehicle: true,  hasBiz: true,  hasPlace: false, erp: true, icon: 'truck' },
    taksong:     { id: 'taksong',     label: '탁송',          sub: '이름 · 전화번호만',        chip: true,  docs: [],                hasVehicle: false, hasBiz: false, hasPlace: false, direct: true, icon: 'car' },
    bodyshop:    { id: 'bodyshop',    label: '공업사 · 정비소', sub: '사업자등록증 · 회사 사진',  chip: true,  docs: ['biz', 'place'],  hasVehicle: false, hasBiz: true,  hasPlace: true, placeLabel: '회사(업장) 사진', icon: 'wrench' },
    etc:         { id: 'etc',         label: '기타',          sub: '업종 자동분류 · 사진 1~10장', chip: true, docs: ['biz', 'place'], hasVehicle: false, hasBiz: true,  hasPlace: true, placeLabel: '업장 사진', icon: 'biz' }
  };
  var HUB_CARDS = ['personal', 'ownerDriver', 'tow', 'logistics'];
  var HUB_CHIPS = ['taksong', 'bodyshop', 'etc'];
  var HUB_DOC_LB = { car: '자동차등록증', biz: '사업자등록증', place: '업장 사진' };
  var HUB_BIZ_CATS = [
    { k: '중고차매장', re: /중고\s*차|중고차|매매업|자동차\s*매매|수출|수입/ },
    { k: '폐차장', re: /폐차|해체|재활용|고철/ },
    { k: '정비업체', re: /정비|수리|공업사|카센터|타이어|판금|도장|세차/ },
    { k: '식당', re: /식당|음식|분식|휴게|카페|레스토랑|반점|치킨|제과/ },
    { k: '전자', re: /전자|통신|컴퓨터|휴대폰|가전/ },
    { k: '용품점', re: /용품|부품|오토|자동차용품/ },
    { k: '일반매장', re: /소매|도매|매장|마트|상점|백화점|편의점|판매/ }
  ];
  S.hub = {
    flow: { active: false, step: 1, type: '' }, files: { car: [], biz: [], place: [] },
    ocr: null, vals: null, bizCat: '', erp: false, docSlot: '', docMode: 'gal', consent: false,
    av: { open: false, iw: 0, ih: 0, zoom: 1, ox: 0, oy: 0, base: 1, stage: 0, ptrs: {}, pinch: null },
    perms: { mic: 'prompt', geo: 'prompt', cam: 'prompt' }, permsOk: { mic: false, geo: false, cam: false }, permReq: 0, geo: null
  };
  function classifyHubBiz(text) {
    var s = String(text || '');
    if (!s.trim()) return '';
    for (var i = 0; i < HUB_BIZ_CATS.length; i++) if (HUB_BIZ_CATS[i].re.test(s)) return HUB_BIZ_CATS[i].k;
    return '기타';
  }
  function fmtHubPhone(v) {
    var d = String(v || '').replace(/\D/g, '').slice(0, 11);
    if (!d) return '';
    if (d.indexOf('02') === 0) {
      if (d.length <= 6) return d.slice(0, 2) + '-' + d.slice(2);
      if (d.length <= 9) return d.slice(0, 2) + '-' + d.slice(2, d.length - 4) + '-' + d.slice(d.length - 4);
      return d.slice(0, 2) + '-' + d.slice(2, 6) + '-' + d.slice(6, 10);
    }
    if (d.length <= 6) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, d.length - 4) + '-' + d.slice(d.length - 4);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7, 11);
  }
  function hubType() { return HUB_TYPES[S.hub.flow && S.hub.flow.type] || null; }
  function hubFlowActive() { return !!(S.hub && S.hub.flow && S.hub.flow.active); }

  /* ── 허브 헤더 · 요약 ──────────────────────────────────────────────────── */
  function renderHubHeader() {
    var f = S.hub.flow || {}, t = HUB_TYPES[f.type];
    var title = id('rk101PfTitle'), sub = id('rk101PfSub'), back = id('rkHubBack'), body = id('rkHubHubBody'), flow = id('rkHubFlow');
    if (flow) flow.hidden = !f.active;
    /* 3단계 흐름에서는 하단 고정 [이전]/[저장] 바 위로 토스트를 올려 겹침 0 */
    try { H().classList.toggle('rk101-hubflow', !!f.active); } catch (eHf) {}
    if (body) body.hidden = !!f.active;
    if (back) back.hidden = !f.active;
    if (f.active) {
      if (title) title.textContent = '가입하기';
      if (sub) sub.textContent = f.step + '/3 ' + (f.step === 1 ? '가입 유형' : f.step === 2 ? '서류·사진' : '정보 확인') + (t ? (' · ' + t.label) : '');
    } else {
      if (title) title.textContent = '내 정보';
      var p = S.pfEdit || pfDefault();
      if (sub) sub.textContent = (p.badge === 'member' ? '정회원' : '비회원') + (p.nick ? (' · ' + p.nick) : '');
    }
  }
  function renderHubSummary() {
    var el = id('rkHubSummary'); if (!el) return;
    var p = S.profile || pfDefault();
    var t = HUB_TYPES[p.regType] || null;
    var v = p.vehicle || {}, b = p.biz || {};
    var hasV = !!(v.plate || v.model), hasB = !!(b.name || b.regNo), ph = (p.photos || []).length;
    var btnTx = id('rkHubOpenJoinTx');
    if (btnTx) btnTx.textContent = (t || hasV || hasB) ? '내 차량 · 사업자 수정' : '가입 · 내 차량·사업자 등록';
    if (!t && !hasV && !hasB && !ph) {
      el.innerHTML = '<div class="rkhub-sum-empty"><b>아직 등록한 차량 · 사업자 정보가 없어요</b><p>아래 버튼을 누르면 <b>1/3 유형 → 2/3 서류·사진 → 3/3 정보 확인</b> 순서로 5초 만에 끝나요.</p></div>';
      return;
    }
    var h = '';
    if (t) h += '<div class="rkhub-sum-type"><span class="rkhub-sum-badge">' + esc(t.label) + '</span><span class="rkhub-sum-meta">' + (p.regDoneAt ? (fmtWhenFull(p.regDoneAt) + ' 등록') : '') + '</span></div>';
    if (p.name || p.phone) h += '<div class="rkhub-sum-row"><span class="rkhub-sum-k">이름 · 전화</span><span class="rkhub-sum-v">' + esc([p.name, p.phone].filter(Boolean).join(' · ')) + '</span></div>';
    if (hasV) h += '<div class="rkhub-sum-row"><span class="rkhub-sum-k">내 차량</span><span class="rkhub-sum-v">' + esc([v.model, v.year ? (v.year + '년') : '', v.ton ? (v.ton + '톤') : '', v.plate].filter(Boolean).join(' · ')) + '</span></div>';
    if (hasB) h += '<div class="rkhub-sum-row"><span class="rkhub-sum-k">내 사업자</span><span class="rkhub-sum-v">' + esc([b.name, b.regNo, b.ceo].filter(Boolean).join(' · ')) + (b.category ? ' <b class="rkhub-cat">' + esc(b.category) + '</b>' : '') + '</span></div>';
    if (hasB && (b.uptae || b.jongmok)) h += '<div class="rkhub-sum-row"><span class="rkhub-sum-k">업태·종목</span><span class="rkhub-sum-v">' + esc([b.uptae, b.jongmok].filter(Boolean).join(' / ')) + '</span></div>';
    if (hasB && b.addr) h += '<div class="rkhub-sum-row"><span class="rkhub-sum-k">사업장 주소</span><span class="rkhub-sum-v">' + esc(b.addr) + '</span></div>';
    if (hasB && b.email) h += '<div class="rkhub-sum-row"><span class="rkhub-sum-k">세금계산서</span><span class="rkhub-sum-v">' + esc(b.email) + '</span></div>';
    if (ph) {
      h += '<div class="rkhub-sum-photos">';
      for (var i = 0; i < Math.min(ph, 10); i++) h += '<span class="rkhub-sum-ph"><img src="' + p.photos[i] + '" alt="업장 사진 ' + (i + 1) + '" draggable="false"></span>';
      h += '<em>업장 사진 ' + ph + '장</em></div>';
    }
    var docs = p.docs || {};
    if (docs.car || docs.biz) {
      h += '<div class="rkhub-sum-docs"><span class="rkhub-sum-docsk">첨부 서류</span>';
      if (docs.car) h += '<span class="rkhub-sum-doc"><img src="' + docs.car + '" alt="자동차등록증" draggable="false">자동차등록증</span>';
      if (docs.biz) h += '<span class="rkhub-sum-doc"><img src="' + docs.biz + '" alt="사업자등록증" draggable="false">사업자등록증</span>';
      h += '</div>';
    }
    el.innerHTML = h;
  }

  /* ── 3단계 등록 흐름 ─────────────────────────────────────────────────────── */
  function hubResetFilesFromProfile(p) {
    S.hub.files = { car: (p && p.docs && p.docs.car) ? [p.docs.car] : [], biz: (p && p.docs && p.docs.biz) ? [p.docs.biz] : [], place: (p && p.photos ? p.photos : []).slice(0, HUB_PHOTO_MAX) };
  }
  function hubOpenFlow(startStep, typeId) {
    var p = S.profile || pfDefault();
    var type = HUB_TYPES[typeId] ? typeId : ((HUB_TYPES[p.regType] && startStep === 3) ? p.regType : '');
    if (S.screen !== 'profile') openScreen('profile');
    S.hub.flow = { active: true, step: startStep || 1, type: type };
    S.hub.ocr = null; S.hub.vals = null; S.hub.bizCat = (p.biz && p.biz.category) || ''; S.hub.erp = false; S.hub.consent = !!p.consent;
    hubResetFilesFromProfile(p);
    renderFlow();
    hubHistPush();
    return hubState();
  }
  /* 홈 «가입하기» 단축 입구 → 내 정보 안 원터치 3단계 등록 직행 */
  function openJoin() {
    /* v943 (305번) — 가입하기는 새 «내 정보 · 비회원 + 파란 신분증 + 8개 허용 + 한 줄 자동 분류» 화면 하나로 통일 */
    try { if (window.__rk943 && typeof window.__rk943.open === 'function') { window.__rk943.open('hub'); return true; } } catch (eJ943) {}
    if (S.screen !== 'profile') openScreen('profile');
    S.hub.flow = { active: true, step: 1, type: '' };
    S.hub.ocr = null; S.hub.vals = null; S.hub.bizCat = ''; S.hub.erp = false; S.hub.consent = false;
    S.hub.files = { car: [], biz: [], place: [] };
    renderFlow();
    hubHistPush();
    var body = id('rkHubFlowBody'); if (body) body.scrollTop = 0;
    S.lastAct = { type: 'hub-join-open', at: now() };
    return hubState();
  }
  function hubBack() {
    var f = S.hub.flow; if (!f || !f.active) return false;
    if (f.step > 1) { f.step--; renderFlow(); }
    else { f.active = false; renderFlow(); }
    return true;
  }
  function hubPickType(tid) {
    var t = HUB_TYPES[tid]; var f = S.hub.flow;
    if (!t || !f || !f.active) return false;
    if (f.type !== tid) { S.hub.files = { car: [], biz: [], place: [] }; S.hub.ocr = null; S.hub.vals = null; S.hub.bizCat = ''; S.hub.erp = false; S.hub.consent = false; }
    f.type = tid;
    f.step = t.direct ? 3 : 2;
    renderFlow();
    var body = id('rkHubFlowBody'); if (body) body.scrollTop = 0;
    S.lastAct = { type: 'hub-type', type: tid, at: now() };
    return true;
  }
  function hubValsInit() {
    var p = S.profile || pfDefault(); var o = S.hub.ocr || {};
    var base = {
      name: o.name || p.name || p.nick || '', phone: o.phone || p.phone || '010-',
      carPlate: o.carPlate || (p.vehicle && p.vehicle.plate) || '', carModel: o.carModel || (p.vehicle && p.vehicle.model) || '',
      carYear: o.carYear || (p.vehicle && p.vehicle.year) || '', carTon: o.carTon || (p.vehicle && p.vehicle.ton) || '',
      bizName: o.bizName || (p.biz && p.biz.name) || '', bizNo: o.bizNo || (p.biz && p.biz.regNo) || '', ceo: o.ceo || (p.biz && p.biz.ceo) || '',
      uptae: o.uptae || (p.biz && p.biz.uptae) || '', jongmok: o.jongmok || (p.biz && p.biz.jongmok) || '',
      addr: o.addr || (p.biz && p.biz.addr) || '', email: o.email || (p.biz && p.biz.email) || ''
    };
    if (!S.hub.vals) S.hub.vals = base;
    else Object.keys(base).forEach(function (k) { if (S.hub.vals[k] == null || S.hub.vals[k] === '') S.hub.vals[k] = base[k]; });
    return S.hub.vals;
  }
  function hubApplyOcr(obj) {
    obj = obj || {};
    S.hub.ocr = Object.assign({}, S.hub.ocr || {}, obj);
    var f = S.hub.flow;
    if (f && f.active) {
      if (f.step < 3) f.step = 3;
      var v = hubValsInit();
      Object.keys(obj).forEach(function (k) { if (obj[k] != null && obj[k] !== '' && k in v) v[k] = obj[k]; });
      S.hub.vals = v;
      S.hub.bizCat = classifyHubBiz((v.uptae || '') + ' ' + (v.jongmok || ''));
      renderFlow();
    }
    return clone(S.hub.ocr);
  }
  function hubStep1Html() {
    var h = '<div class="rkhub-fhead"><b>어떤 분이세요?</b><span>한 번 누르면 바로 다음 단계로 넘어가요</span></div>';
    h += '<div class="rkhub-cards" role="group" aria-label="가입 유형 4가지">';
    HUB_CARDS.forEach(function (k) {
      var t = HUB_TYPES[k];
      h += '<button type="button" class="rkhub-tcard" data-type="' + k + '" aria-label="' + esc(t.label + ' — ' + t.sub) + '">' +
        '<span class="rkhub-tcard-ic" aria-hidden="true">' + (IC[t.icon] || IC.car) + '</span>' +
        '<span class="rkhub-tcard-tx"><b>' + esc(t.label) + '</b><em>' + esc(t.sub) + '</em></span>' +
        '<i class="rkhub-tcard-go" aria-hidden="true">›</i></button>';
    });
    h += '</div>';
    h += '<div class="rkhub-chips-hd">그 외</div><div class="rkhub-chips" role="group" aria-label="그 외 가입 유형">';
    HUB_CHIPS.forEach(function (k) {
      var t = HUB_TYPES[k];
      h += '<button type="button" class="rkhub-tchip" data-type="' + k + '" aria-label="' + esc(t.label + ' — ' + t.sub) + '">' +
        '<span class="rkhub-tchip-ic" aria-hidden="true">' + (IC[t.icon] || IC.biz) + '</span>' +
        '<span class="rkhub-tchip-tx"><b>' + esc(t.label) + '</b><em>' + esc(t.sub) + '</em></span>' +
        '<i class="rkhub-tchip-go" aria-hidden="true">›</i></button>';
    });
    h += '</div>';
    h += '<p class="rkhub-fnote">고른 유형은 <b>내 정보</b>에 그대로 저장되고, 차량·사업자 정보는 출동접수 · 동의서 · 견적서 · 청구서 · 세금계산서에 자동으로 채워져요.</p>';
    return h;
  }
  function hubStep2Html() {
    var t = hubType(); if (!t) return '';
    var h = '<div class="rkhub-fhead"><b>' + esc(t.label) + ' 서류·사진</b><span>' + esc(t.sub) + ' · 촬영하거나 갤러리에서 고르면 돼요</span></div><div class="rkhub-docs">';
    t.docs.forEach(function (slot) {
      var lb = slot === 'place' ? (t.placeLabel || '업장 사진') : HUB_DOC_LB[slot];
      var arr = S.hub.files[slot] || [];
      var max = slot === 'place' ? HUB_PHOTO_MAX : 1;
      var ic = slot === 'car' ? IC.car : slot === 'biz' ? IC.biz : IC.photo;
      h += '<div class="rkhub-doc" data-slot="' + slot + '">' +
        '<div class="rkhub-doc-hd"><span class="rkhub-doc-ic" aria-hidden="true">' + ic + '</span><b>' + esc(lb) + '</b><em>' + arr.length + '/' + max + '</em></div>';
      h += '<div class="rkhub-doc-body' + (arr.length ? '' : ' is-empty') + '">';
      if (arr.length) {
        h += '<div class="rkhub-doc-thumbs">';
        arr.forEach(function (src, i) {
          h += '<span class="rkhub-doc-th"><img src="' + src + '" alt="' + esc(lb) + ' ' + (i + 1) + '" draggable="false"><button type="button" class="rkhub-doc-x" data-rm="' + slot + '" data-idx="' + i + '" aria-label="' + esc(lb) + ' ' + (i + 1) + ' 삭제">×</button></span>';
        });
        h += '</div>';
      } else {
        h += '<span class="rkhub-doc-hint">' + ic + '<em>' + esc(lb) + ' 사진을 넣어 주세요</em></span>';
      }
      h += '<div class="rkhub-doc-btns">' +
        '<button type="button" class="rkhub-doc-btn" data-pick="' + slot + '" data-mode="cam">' + IC.camera + '<span>촬영</span></button>' +
        '<button type="button" class="rkhub-doc-btn" data-pick="' + slot + '" data-mode="gal">' + IC.photo + '<span>갤러리' + (slot === 'place' ? ' (최대 10장)' : '') + '</span></button>' +
        '</div></div></div>';
    });
    if (t.erp) {
      h += '<div class="rkhub-erp"><div class="rkhub-erp-tx"><b>ERP 차량등록</b><em>사업자등록증으로 등록한 차량을 ERP 차량 목록에도 올려요</em></div>' +
        '<button type="button" class="rk101-btn' + (S.hub.erp ? ' is-primary' : '') + '" id="rkHubErpBtn" aria-pressed="' + (S.hub.erp ? 'true' : 'false') + '">' + (S.hub.erp ? 'ERP 등록 됨' : 'ERP 차량등록') + '</button></div>';
    }
    h += '</div><p class="rkhub-fnote">서류는 나중에 <b>내 정보</b>에서 다시 바꿀 수 있어요.</p>';
    return h;
  }
  function hubStep3Html() {
    var t = hubType(); if (!t) return '';
    var v = hubValsInit();
    var h = '<div class="rkhub-fhead"><b>' + esc(t.label) + ' · 정보 확인</b><span>' + (t.direct ? '이름과 전화번호만 넣으면 바로 가입 완료!' : '사진에서 읽은 정보가 자동으로 채워졌어요 · 고치고 저장하세요') + '</span></div>';
    h += '<div class="rkhub-form">';
    h += '<div class="rkhub-fgroup"><div class="rkhub-fgroup-hd">연락처</div><div class="rkhub-fgrid2">' +
      '<label class="rkhub-field"><span>이름 <b class="rkhub-req">*</b></span><input class="rk101-inp" id="rkHubName" data-f="name" type="text" maxlength="24" placeholder="예: 목인수" autocomplete="off" value="' + esc(v.name) + '"></label>' +
      '<label class="rkhub-field"><span>전화번호 <b class="rkhub-req">*</b></span><input class="rk101-inp" id="rkHubPhone" data-f="phone" type="tel" inputmode="tel" maxlength="13" placeholder="010-0000-0000" autocomplete="off" value="' + esc(v.phone) + '"></label>' +
      '</div></div>';
    if (t.hasVehicle) {
      h += '<div class="rkhub-fgroup"><div class="rkhub-fgroup-hd">내 차량</div><div class="rkhub-fgrid2">' +
        '<label class="rkhub-field"><span>차량번호 <b class="rkhub-req">*</b></span><input class="rk101-inp" id="rkHubCarPlate" data-f="carPlate" type="text" maxlength="16" placeholder="예: 12가 3456" autocomplete="off" value="' + esc(v.carPlate) + '"></label>' +
        '<label class="rkhub-field"><span>차종</span><input class="rk101-inp" id="rkHubCarModel" data-f="carModel" type="text" maxlength="24" placeholder="예: 렉카 5톤" autocomplete="off" value="' + esc(v.carModel) + '"></label>' +
        '<label class="rkhub-field"><span>연식</span><input class="rk101-inp" id="rkHubCarYear" data-f="carYear" type="text" inputmode="numeric" maxlength="6" placeholder="예: 2021" autocomplete="off" value="' + esc(v.carYear) + '"></label>' +
        '<label class="rkhub-field"><span>톤수</span><input class="rk101-inp" id="rkHubCarTon" data-f="carTon" type="text" inputmode="decimal" maxlength="6" placeholder="예: 5" autocomplete="off" value="' + esc(v.carTon) + '"></label>' +
        '</div></div>';
    }
    if (t.hasBiz) {
      var cat = S.hub.bizCat || classifyHubBiz((v.uptae || '') + ' ' + (v.jongmok || '')) || (S.profile && S.profile.biz && S.profile.biz.category) || '';
      h += '<div class="rkhub-fgroup"><div class="rkhub-fgroup-hd">내 사업자 <span class="rkhub-cat" id="rkHubBizCat"' + (cat ? '' : ' hidden') + '>' + (cat ? ('자동 분류 · ' + esc(cat)) : '') + '</span></div><div class="rkhub-fgrid2">' +
        '<label class="rkhub-field"><span>상호 <b class="rkhub-req">*</b></span><input class="rk101-inp" id="rkHubBizName" data-f="bizName" type="text" maxlength="40" placeholder="예: 강남중고차" autocomplete="off" value="' + esc(v.bizName) + '"></label>' +
        '<label class="rkhub-field"><span>사업자번호 <b class="rkhub-req">*</b></span><input class="rk101-inp" id="rkHubBizNo" data-f="bizNo" type="text" inputmode="numeric" maxlength="14" placeholder="000-00-00000" autocomplete="off" value="' + esc(v.bizNo) + '"></label>' +
        '<label class="rkhub-field"><span>대표자</span><input class="rk101-inp" id="rkHubCeo" data-f="ceo" type="text" maxlength="24" placeholder="예: 목인수" autocomplete="off" value="' + esc(v.ceo) + '"></label>' +
        '<label class="rkhub-field"><span>업태</span><input class="rk101-inp" id="rkHubUptae" data-f="uptae" type="text" maxlength="30" placeholder="예: 소매업" autocomplete="off" value="' + esc(v.uptae) + '"></label>' +
        '<label class="rkhub-field"><span>종목</span><input class="rk101-inp" id="rkHubJongmok" data-f="jongmok" type="text" maxlength="40" placeholder="예: 중고자동차 매매업" autocomplete="off" value="' + esc(v.jongmok) + '"></label>' +
        '<label class="rkhub-field"><span>세금계산서 이메일</span><input class="rk101-inp" id="rkHubEmail" data-f="email" type="email" maxlength="60" placeholder="예: tax@example.com" autocomplete="off" value="' + esc(v.email) + '"></label>' +
        '<label class="rkhub-field rkhub-field-full"><span>사업장 주소</span><input class="rk101-inp" id="rkHubAddr" data-f="addr" type="text" maxlength="80" placeholder="예: 서울특별시 강남구 테헤란로 1" autocomplete="off" value="' + esc(v.addr) + '"></label>' +
        '</div></div>';
    }
    if (t.hasPlace) {
      var arr = S.hub.files.place || [];
      h += '<div class="rkhub-fgroup"><div class="rkhub-fgroup-hd">' + esc(t.placeLabel || '업장 사진') + ' <span class="rkhub-cnt">' + arr.length + '/10장</span></div>';
      h += '<div class="rkhub-doc-thumbs">';
      arr.forEach(function (src, i) { h += '<span class="rkhub-doc-th"><img src="' + src + '" alt="업장 사진 ' + (i + 1) + '" draggable="false"><button type="button" class="rkhub-doc-x" data-rm="place" data-idx="' + i + '" aria-label="업장 사진 ' + (i + 1) + ' 삭제">×</button></span>'; });
      h += '<button type="button" class="rkhub-doc-add" data-pick="place" data-mode="gal" aria-label="업장 사진 추가">＋</button></div>';
      if (!arr.length) h += '<p class="rkhub-fnote">업장 사진을 1장 이상 올려 주세요 (최대 10장).</p>';
      h += '</div>';
    }
    if (t.direct) {
      h += '<div class="rkhub-tkinfo">' +
        '<div class="rkhub-tkinfo-hd">' + IC.truck + '<b>탁송은 이렇게 가입해요</b><em>서류 0장</em></div>' +
        '<ul class="rkhub-tkinfo-list">' +
        '<li><i>1</i><div><b>전차종 운행</b><p>매일 다른 차를 몰아도 이름·전화번호만 있으면 접수돼요</p></div></li>' +
        '<li><i>2</i><div><b>서류 없이 완료</b><p>자동차등록증·사업자등록증 없이 바로 가입 완료</p></div></li>' +
        '<li><i>3</i><div><b>차량은 접수할 때</b><p>출동·탁송 접수 화면에서 그때그때 차량만 확인해요</p></div></li>' +
        '</ul></div>';
    }
    h += '<label class="rkhub-consent"><input type="checkbox" id="rkHubConsent"' + (S.hub.consent ? ' checked' : '') + '><span>개인정보 수집·이용 및 서비스 이용에 동의해요 <b class="rkhub-req">*</b></span></label>';
    h += '<p class="rkhub-fnote rkhub-priv">출동접수 · 동의서 · 견적서 · 청구서 · 세금계산서에 1탭 자동 채움으로 이어져요.</p>';
    h += '</div>';
    return h;
  }
  function renderFlow() {
    var f = S.hub.flow || {};
    var flowEl = id('rkHubFlow'), body = id('rkHubFlowBody'), acts = id('rkHubFlowActs'), msg = id('rkHubFlowMsg');
    if (!flowEl || !body || !acts) return;
    if (!f.active) { renderHubHeader(); return; }
    renderHubHeader();
    qa('#rkHubSteps .rkhub-step').forEach(function (s) {
      var n = Number(s.getAttribute('data-step'));
      s.classList.toggle('is-on', n === f.step);
      s.classList.toggle('is-done', n < f.step);
    });
    if (msg) { msg.hidden = true; msg.textContent = ''; }
    if (f.step === 1) {
      body.innerHTML = hubStep1Html();
      acts.innerHTML = '<button type="button" class="rk101-btn rkhub-hubclose" data-fact="hubclose">' + IC.back + '<span>내 정보로 돌아가기</span></button>';
    } else if (f.step === 2) {
      body.innerHTML = hubStep2Html();
      acts.innerHTML = '<button type="button" class="rk101-btn rkhub-prev" data-fact="prev">' + IC.back + '<span>이전</span></button>' +
        '<button type="button" class="rk101-btn is-primary rkhub-next" data-fact="next"><span>' + (hubType() && hubType().direct ? '다음' : '다음 · 정보 확인') + '</span>' + IC.chevron + '</button>';
    } else {
      body.innerHTML = hubStep3Html();
      acts.innerHTML = '<button type="button" class="rk101-btn rkhub-prev" data-fact="prev">' + IC.back + '<span>이전</span></button>' +
        '<button type="button" class="rk101-btn is-primary rkhub-next" data-fact="save">' + IC.save + '<span>' + (f.type === 'taksong' ? '가입 완료' : '저장 · 가입 완료') + '</span></button>';
    }
    body.scrollTop = 0;
    /* 내용이 짧은 단계(1/3 · 2/3)는 남는 자리를 가운데로 모아 위·아래 빈 여백이 어색하지 않게 */
    var sheetEl = flowEl ? flowEl.parentNode : null;
    var centerIfShort = function () {
      try {
        if (!body || !sheetEl) return;
        sheetEl.classList.remove('is-fit'); body.classList.remove('is-center');
        var kids = body.children, last = kids[kids.length - 1];
        if (!last) return;
        var contentH = last.getBoundingClientRect().bottom - body.getBoundingClientRect().top + 10;
        var short = contentH <= body.clientHeight - 24;
        if (short) { sheetEl.classList.add('is-fit'); body.classList.add('is-center'); }
      } catch (eCc) {}
    };
    centerIfShort();
    try { requestAnimationFrame(centerIfShort); } catch (eRaf) {}
    setTimeout(centerIfShort, 260);
  }
  function hubSave() {
    var f = S.hub.flow, t = hubType();
    if (!f || !f.active || !t) return false;
    var v = hubValsInit();
    qa('#rkHubFlowBody [data-f]').forEach(function (el) { S.hub.vals[el.getAttribute('data-f')] = String(el.value || '').trim(); });
    Object.keys(v).forEach(function (k) { if (S.hub.vals[k] == null) S.hub.vals[k] = v[k]; });
    v = S.hub.vals;
    var ck = id('rkHubConsent');
    S.hub.consent = !!(ck && ck.checked);
    v.phone = fmtHubPhone(v.phone);
    var err = '';
    if (!v.name) err = '이름을 입력해 주세요.';
    else if (String(v.phone || '').replace(/\D/g, '').length < 9) err = '전화번호를 정확히 입력해 주세요. (예: 010-1234-5678)';
    else if (t.hasVehicle && !v.carPlate) err = '차량번호를 입력해 주세요.';
    else if (t.hasBiz && !v.bizName) err = '상호(업체명)를 입력해 주세요.';
    else if (t.hasBiz && String(v.bizNo || '').replace(/\D/g, '').length < 10) err = '사업자등록번호 10자리를 입력해 주세요.';
    else if (t.hasPlace && !(S.hub.files.place || []).length) err = (t.placeLabel || '업장 사진') + '을(를) 1장 이상 올려 주세요.';
    else if (!S.hub.consent) err = '개인정보 수집·이용 동의에 체크해 주세요.';
    if (err) {
      var msg = id('rkHubFlowMsg'); if (msg) { msg.textContent = err; msg.hidden = false; }
      try { msg.scrollIntoView({ block: 'nearest' }); } catch (eMv) {}
      S.lastAct = { type: 'hub-validate-fail', msg: err, at: now() };
      return false;
    }
    var p = clone(S.profile || pfDefault()) || pfDefault();
    p.name = v.name.slice(0, 24); p.phone = v.phone; p.nick = p.nick || v.name.slice(0, 24);
    p.regType = f.type; p.regLabel = t.label; p.regDoneAt = now(); p.consent = true; p.updatedAt = now();
    if (t.hasVehicle) {
      p.vehicle = { plate: String(v.carPlate || '').trim().slice(0, 16), model: String(v.carModel || '').trim().slice(0, 24), year: String(v.carYear || '').trim().slice(0, 6), ton: String(v.carTon || '').trim().slice(0, 6) };
      p.car = { model: p.vehicle.model, ton: p.vehicle.ton, plate: p.vehicle.plate };
    }
    if (t.hasBiz) {
      var cat = classifyHubBiz((v.uptae || '') + ' ' + (v.jongmok || ''));
      p.biz = { name: String(v.bizName || '').trim().slice(0, 40), regNo: String(v.bizNo || '').trim().slice(0, 14), ceo: String(v.ceo || '').trim().slice(0, 24),
        uptae: String(v.uptae || '').trim().slice(0, 30), jongmok: String(v.jongmok || '').trim().slice(0, 40), addr: String(v.addr || '').trim().slice(0, 80),
        email: String(v.email || '').trim().slice(0, 60), category: cat };
    }
    p.docs = { car: (S.hub.files.car && S.hub.files.car[0]) || '', biz: (S.hub.files.biz && S.hub.files.biz[0]) || '' };
    if (t.hasPlace) p.photos = (S.hub.files.place || []).slice(0, HUB_PHOTO_MAX);
    try { localStorage.setItem(PF_KEY, JSON.stringify(p)); } catch (e) { S.errors.push('pf:' + String(e)); toast('저장 공간이 부족해요 · 사진을 줄여 주세요'); return false; }
    S.profile = normalizeProfile(p); S.pfEdit = clone(S.profile);
    writeHubCompat(S.profile);
    f.active = false;
    hubHistDrop();
    S.lastAct = { type: 'hub-save', regType: f.type, name: S.profile.name, at: now() };
    S.events.profiles++;
    renderProfile();
    renderFlow();
    toast(t.label + ' 가입 · 내 정보 저장 완료');
    return true;
  }
  /* 다른 화면(출동접수 · 동의서 · 견적서 · 청구서 · 세금계산서)이 읽는 자동 채움 호환 키 */
  function writeHubCompat(p) {
    try {
      var v = (p && p.vehicle) || {}, b = (p && p.biz) || {};
      var carType = [v.model, v.ton ? (v.ton + '톤') : ''].filter(Boolean).join(' ').trim();
      if (v.plate || carType) localStorage.setItem('rk_ds_car_v1', JSON.stringify({ carNo: v.plate || '', carType: carType, ton: v.ton || '' }));
      if (p.name || p.phone || v.plate) {
        var prev = {}; try { prev = JSON.parse(localStorage.getItem('rk_cust_car_v1') || '{}') || {}; } catch (e0) {}
        var cc = { memberType: p.regType || 'personal', memberTypeLabel: p.regLabel || '', name: p.name || prev.name || '', tel: p.phone || prev.tel || '',
          car: v.plate || prev.car || '', model: carType || prev.model || '', area: b.addr || prev.area || '', ins: prev.ins || '', savedAt: now() };
        localStorage.setItem('rk_cust_car_v1', JSON.stringify(cc));
      }
      if (b.name || b.regNo) {
        var prevM = {}; try { prevM = JSON.parse(localStorage.getItem('rk_member_reg_v1') || '{}') || {}; } catch (e1) {}
        var m = { memberType: p.regType || prevM.memberType || '', memberTypeLabel: p.regLabel || prevM.memberTypeLabel || '', memberTypeCustom: b.category || prevM.memberTypeCustom || '',
          name: p.name || prevM.name || '', tel: p.phone || prevM.tel || '', company: b.name || prevM.company || '', ceo: b.ceo || prevM.ceo || '', bizNo: b.regNo || prevM.bizNo || '',
          bizAddr: b.addr || prevM.bizAddr || '', addr: b.addr || prevM.addr || '', bizType: b.uptae || prevM.bizType || '', type: b.uptae || prevM.type || '',
          bizItem: b.jongmok || prevM.bizItem || '', item: b.jongmok || prevM.item || '', email: b.email || prevM.email || '', savedAt: now() };
        localStorage.setItem('rk_member_reg_v1', JSON.stringify(m));
        var kmap = { personal: 'rk_cust_car_v1', ownerDriver: 'rk_driver_reg_v1', tow: 'rk-partner-last-v1', logistics: 'rk_fleet_reg_v1', bodyshop: 'rk_bodyshop_reg_v1', etc: 'rk_other_reg_v1', taksong: 'rk_taksong_reg_v1' };
        var kk = kmap[p.regType]; if (kk && kk !== 'rk_cust_car_v1') localStorage.setItem(kk, JSON.stringify(m));
      }
    } catch (e) {}
  }
  /* 자동 채움 브리지 — 출동접수 · 동의서 · 견적서 · 청구서 · 세금계산서가 1탭으로 읽는다 */
  function autoFill() {
    var p = S.profile || pfDefault();
    var v = p.vehicle || {}, b = p.biz || {};
    var carType = [v.model, v.ton ? (v.ton + '톤') : ''].filter(Boolean).join(' ').trim();
    var avSrcOut = (p.avatarMode === 'photo' && p.avatarPhoto) ? p.avatarPhoto : avSrc(p.icon);
    var hasV = !!(v.plate || v.model), hasB = !!(b.name || b.regNo);
    var ready = !!(hasV || hasB || (p.name && p.phone));
    var nm = p.name || '', tel = p.phone || '';
    return {
      ready: ready, type: p.regType || '', typeLabel: p.regLabel || '',
      name: nm, tel: tel, phone: tel, nickname: p.nick || '', statusMsg: p.statusMsg || '',
      avatar: { mode: (p.avatarMode === 'photo' && p.avatarPhoto) ? 'photo' : 'avatar', icon: p.icon || '01', src: avSrcOut },
      vehicle: { plate: v.plate || '', model: v.model || '', year: v.year || '', ton: v.ton || '', carType: carType, text: [v.model, v.year ? (v.year + '년') : '', v.ton ? (v.ton + '톤') : '', v.plate].filter(Boolean).join(' · ') },
      biz: { name: b.name || '', regNo: b.regNo || '', ceo: b.ceo || '', uptae: b.uptae || '', jongmok: b.jongmok || '', addr: b.addr || '', email: b.email || '', category: b.category || '' },
      photos: (p.photos || []).slice(0, 10),
      docPhotos: { car: (p.docs && p.docs.car) || '', biz: (p.docs && p.docs.biz) || '' },
      consent: !!p.consent, updatedAt: p.updatedAt || 0,
      dispatch: { name: nm, tel: tel, carNo: v.plate || '', carType: carType, area: b.addr || '' },
      consentDoc: { name: nm, tel: tel, carNo: v.plate || '', carType: carType, company: b.name || '', bizNo: b.regNo || '', addr: b.addr || '' },
      estimate: { customerName: nm, tel: tel, carNo: v.plate || '', carModel: carType, company: b.name || '', bizNo: b.regNo || '', ceo: b.ceo || '', addr: b.addr || '', email: b.email || '' },
      invoice: { customerName: nm, tel: tel, carNo: v.plate || '', carModel: carType, company: b.name || '', bizNo: b.regNo || '', ceo: b.ceo || '', addr: b.addr || '', email: b.email || '' },
      taxInvoice: { company: b.name || '', bizNo: b.regNo || '', ceo: b.ceo || '', addr: b.addr || '', bizType: b.uptae || '', bizItem: b.jongmok || '', email: b.email || '', tel: tel }
    };
  }
  function talkProfile() {
    var af = autoFill();
    return { avatar: af.avatar, nickname: af.nickname, statusMsg: af.statusMsg };
  }

  /* ── 51번: 서류·업장 사진 첨부 ─────────────────────────────────────────── */
  function hubCompressImage(file, cb) {
    try {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          try {
            var side = 520, q = 0.66, out = '';
            var sw = img.naturalWidth || 1, sh = img.naturalHeight || 1;
            for (var k = 0; k < 9; k++) {
              var sc = Math.min(1, side / Math.max(sw, sh));
              var w = Math.max(1, Math.round(sw * sc)), h = Math.max(1, Math.round(sh * sc));
              var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
              var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(img, 0, 0, w, h);
              out = cv.toDataURL('image/jpeg', q);
              if (out.length <= HUB_PHOTO_CHARS) break;
              side = Math.round(side * 0.8); q = Math.max(0.38, q - 0.05);
            }
            cb(out);
          } catch (e1) { cb(''); }
        };
        img.onerror = function () { cb(''); };
        img.src = String(fr.result || '');
      };
      fr.onerror = function () { cb(''); };
      fr.readAsDataURL(file);
    } catch (e) { cb(''); }
  }
  function hubOpenDocPick(slot, mode) {
    var inp = id('rkHubDocFile'); if (!inp) return false;
    S.hub.docSlot = slot || 'place'; S.hub.docMode = mode || 'gal';
    try {
      inp.multiple = (slot === 'place');
      if (mode === 'cam') inp.setAttribute('capture', 'environment'); else inp.removeAttribute('capture');
    } catch (e0) {}
    inp.value = '';
    inp.click();
    return true;
  }
  function hubHandleDocFiles(files) {
    var slot = S.hub.docSlot || 'place';
    var arr = Array.prototype.slice.call(files || []).filter(function (f) { return f && (!f.type || /^image\//.test(f.type)); });
    if (!arr.length) return false;
    var max = slot === 'place' ? HUB_PHOTO_MAX : 1;
    if (slot !== 'place') S.hub.files[slot] = [];
    if (!S.hub.files[slot]) S.hub.files[slot] = [];
    var room = max - S.hub.files[slot].length;
    arr = arr.slice(0, Math.max(0, room));
    var i = 0;
    (function next() {
      if (i >= arr.length) { renderFlow(); return; }
      var f = arr[i++];
      hubCompressImage(f, function (data) {
        if (data && S.hub.files[slot].length < max) S.hub.files[slot].push(data);
        next();
      });
    })();
    return true;
  }
  function hubRemovePhoto(slot, idx) {
    var arr = S.hub.files[slot]; if (!arr) return false;
    arr.splice(Number(idx) || 0, 1);
    renderFlow();
    return true;
  }

  /* ── 52번: 아바타 사진 — 원형 마스크 드래그 · 슬라이더 · 핀치 → 256×256 저장 ── */
  function renderAvCrop() {
    var a = S.hub.av; var img = id('rkHubAvImg'), st = id('rkHubAvStage');
    if (!a || !a.iw || !img || !st) return;
    var s = a.base * a.zoom;
    var dw = a.iw * s, dh = a.ih * s, box = a.stage || 1;
    img.style.width = dw.toFixed(2) + 'px'; img.style.height = dh.toFixed(2) + 'px';
    img.style.left = (box / 2 - dw / 2 + a.ox).toFixed(2) + 'px';
    img.style.top = (box / 2 - dh / 2 + a.oy).toFixed(2) + 'px';
    var zv = id('rkHubAvZoomV'); if (zv) zv.textContent = a.zoom.toFixed(1) + '×';
    var zr = id('rkHubAvZoom'); if (zr && Math.abs(Number(zr.value) - a.zoom) > 0.005) zr.value = String(a.zoom);
  }
  function avClamp() {
    var a = S.hub.av; var s = a.base * a.zoom, box = a.stage || 1;
    var dw = a.iw * s, dh = a.ih * s;
    var mx = Math.max(0, (dw - box) / 2), my = Math.max(0, (dh - box) / 2);
    a.ox = clamp(a.ox, -mx, mx); a.oy = clamp(a.oy, -my, my);
  }
  function avFit(reset) {
    var st = id('rkHubAvStage'); if (!st) return;
    var r = st.getBoundingClientRect(); var a = S.hub.av;
    var box = Math.round(r.width || 280);
    a.stage = box;
    a.base = Math.max(box / (a.iw || 1), box / (a.ih || 1));
    if (reset) { a.zoom = 1; a.ox = 0; a.oy = 0; }
    avClamp(); renderAvCrop();
  }
  function setAvZoom(z) {
    var a = S.hub.av; if (!a || !a.open) return false;
    a.zoom = clamp(Number(z) || 1, 1, 3);
    avClamp(); renderAvCrop();
    return a.zoom;
  }
  function openAvPhoto(src) {
    var modal = id('rkHubAvModal'), img = id('rkHubAvImg');
    if (!modal || !img) return false;
    if (!src) return false;
    S.hub.av = { open: true, iw: 0, ih: 0, zoom: 1, ox: 0, oy: 0, base: 1, stage: 0, ptrs: {}, pinch: null };
    modal.hidden = false;
    img.onload = function () {
      S.hub.av.iw = img.naturalWidth || img.width || 1;
      S.hub.av.ih = img.naturalHeight || img.height || 1;
      avFit(true);
    };
    img.onerror = function () { toast('사진을 읽지 못했어요'); closeAvPhoto(false); };
    img.src = src;
    try { histPush(HIST_AV, function () { closeAvPhoto(true); }); } catch (e0) {}
    S.lastAct = { type: 'avatar-photo-open', at: now() };
    return true;
  }
  function closeAvPhoto(fromPop) {
    var modal = id('rkHubAvModal');
    if (!modal || modal.hidden) return false;
    modal.hidden = true;
    S.hub.av.open = false; S.hub.av.ptrs = {}; S.hub.av.pinch = null;
    if (!fromPop) histRemove(HIST_AV);
    return true;
  }
  function avSave() {
    var a = S.hub.av; if (!a || !a.open || !a.iw) return false;
    var box = a.stage || 1, s = a.base * a.zoom;
    var sx = (a.iw / 2) - (box / 2) / s - a.ox / s;
    var sy = (a.ih / 2) - (box / 2) / s - a.oy / s;
    var sw = box / s, sh = box / s;
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 256;
    var cx = cv.getContext('2d');
    cx.fillStyle = '#fff'; cx.fillRect(0, 0, 256, 256);
    try { cx.drawImage(id('rkHubAvImg'), sx, sy, sw, sh, 0, 0, 256, 256); } catch (e) { toast('사진을 저장하지 못했어요'); return false; }
    var data = ''; try { data = cv.toDataURL('image/jpeg', 0.86); } catch (e1) {}
    if (!data) { toast('사진을 저장하지 못했어요'); return false; }
    var p = clone(S.profile || pfDefault()) || pfDefault();
    p.avatarMode = 'photo'; p.avatarPhoto = data; p.updatedAt = now();
    try { localStorage.setItem(PF_KEY, JSON.stringify(p)); } catch (e2) { S.errors.push('pf:' + String(e2)); toast('저장 공간이 부족해요'); return false; }
    S.profile = normalizeProfile(p); S.pfEdit = clone(S.profile);
    closeAvPhoto(false);
    renderProfile();
    toast('프로필 사진으로 저장했어요');
    S.lastAct = { type: 'avatar-photo', at: now(), chars: data.length };
    S.events.profiles++;
    return true;
  }
  function bindAvStage() {
    var st = id('rkHubAvStage'); if (!st || st.__rkAvBound) return; st.__rkAvBound = true;
    st.addEventListener('pointerdown', function (e) {
      if (!S.hub.av.open) return;
      e.preventDefault();
      try { st.setPointerCapture(e.pointerId); } catch (e0) {}
      var a = S.hub.av; a.ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ks = Object.keys(a.ptrs);
      if (ks.length === 2) { var p0 = a.ptrs[ks[0]], p1 = a.ptrs[ks[1]]; a.pinch = { d: Math.hypot(p0.x - p1.x, p0.y - p1.y), z: a.zoom }; }
    });
    st.addEventListener('pointermove', function (e) {
      var a = S.hub.av; if (!a.open || !a.ptrs[e.pointerId]) return;
      e.preventDefault();
      var prev = a.ptrs[e.pointerId];
      var dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      a.ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ks = Object.keys(a.ptrs);
      if (ks.length >= 2 && a.pinch) {
        var p0 = a.ptrs[ks[0]], p1 = a.ptrs[ks[1]];
        var d = Math.hypot(p0.x - p1.x, p0.y - p1.y);
        if (a.pinch.d > 0) setAvZoom(a.pinch.z * (d / a.pinch.d));
      } else {
        a.ox += dx; a.oy += dy; avClamp(); renderAvCrop();
      }
    });
    function endP(e) { var a = S.hub.av; if (!a || !a.ptrs) return; delete a.ptrs[e.pointerId]; if (Object.keys(a.ptrs).length < 2) a.pinch = null; }
    st.addEventListener('pointerup', endP); st.addEventListener('pointercancel', endP);
    st.addEventListener('wheel', function (e) { if (!S.hub.av.open) return; e.preventDefault(); setAvZoom(S.hub.av.zoom * (e.deltaY < 0 ? 1.08 : 0.925)); }, { passive: false });
    var zr = id('rkHubAvZoom');
    if (zr) zr.addEventListener('input', function () { setAvZoom(zr.value); });
    window.addEventListener('resize', function () { if (S.hub.av.open && S.hub.av.iw) { var z = S.hub.av.zoom; avFit(false); S.hub.av.zoom = z; avClamp(); renderAvCrop(); } });
  }
  function hubPickAvFile(file) {
    if (!file) return false;
    try {
      var fr = new FileReader();
      fr.onload = function () { openAvPhoto(String(fr.result || '')); };
      fr.onerror = function () { toast('사진을 읽지 못했어요'); };
      fr.readAsDataURL(file);
      return true;
    } catch (e) { toast('사진을 읽지 못했어요'); return false; }
  }
  /* ── 3단계 흐름 LIFO — 안드로이드 뒤로가기·브라우저 Back: 3/3 → 2/3 → 1/3 → 내 정보 → 홈 ── */
  function hubHistPush() {
    if (S.hist.hub) return false;
    S.hist.hub = histPush(HIST_HUB, function () { hubHistBack(); });
    return true;
  }
  function hubHistDrop() {
    if (!S.hist.hub) return false;
    S.hist.hub = false;
    histRemove(HIST_HUB);
    return true;
  }
  function hubHistBack() {
    S.hist.hub = false;
    var f = S.hub.flow;
    if (!f || !f.active) return false;
    if (f.step > 1) { f.step--; renderFlow(); hubHistPush(); }
    else { f.active = false; renderFlow(); }
    return true;
  }
  function hubState() {
    var f = S.hub.flow || {}, t = HUB_TYPES[f.type];
    return {
      active: !!f.active, step: f.step || 0, type: f.type || '', typeLabel: t ? t.label : '', direct: !!(t && t.direct),
      files: { car: (S.hub.files.car || []).length, biz: (S.hub.files.biz || []).length, place: (S.hub.files.place || []).length },
      ocr: S.hub.ocr ? clone(S.hub.ocr) : null, bizCat: S.hub.bizCat || '', erp: !!S.hub.erp,
      perms: clone(S.hub.perms), permsOk: clone(S.hub.permsOk || {}), permReq: S.hub.permReq || 0, avOpen: !!S.hub.av.open, avZoom: S.hub.av.zoom || 1,
      ready: !!autoFill().ready
    };
  }

  function renderDetail() {
    var d = id('rk101Detail'); if (!d) return;
    var it = S.detail ? itemById(S.detail) : null;
    if (!it) { d.hidden = true; return; }
    var img = id('rk101DtImg'), ph = id('rk101DtPh');
    if (S.lastBlobUrl) { try { URL.revokeObjectURL(S.lastBlobUrl); } catch (e0) {} S.lastBlobUrl = ''; }
    var src = '';
    if (it.thumb) src = it.thumb;
    if (it.blob && it.blob.size && /^image\//.test(it.mime || '')) {
      try { S.lastBlobUrl = URL.createObjectURL(it.blob); src = S.lastBlobUrl; } catch (e1) {}
    } else if (it.blob && it.blob.size && (it.kind === 'video' || it.kind === 'voice')) {
      /* 비디오·음성은 썸네일 우선, 없으면 아이콘 */
    }
    /* v904 (#227519) — blob(원본 사진)만 있고 thumb 가 비어도 사진을 그대로 보여 준다(placeholder 오판 0) */
    if (src) {
      if (img.getAttribute('src') !== src) img.src = src;
      img.hidden = false; if (ph) ph.hidden = true;
    } else {
      img.hidden = true; if (ph) {
        ph.hidden = false;
        ph.className = 'rk101-card-ph k-' + it.kind;
        var ic = id('rk101DtPhIc'), lb = id('rk101DtPhLb');
        if (ic) ic.innerHTML = KIC(it.kind);
        if (lb && lb.tagName) lb.textContent = KL[it.kind] + (it.dur ? ' · ' + it.dur + '초' : '');
      }
    }
    var nm = id('rk101DtName'); if (nm) nm.textContent = it.name;
    var meta = id('rk101DtMeta');
    if (meta) {
      var chips = [KL[it.kind] || '파일', fmtWhenFull(it.ts), fmtBytes(it.bytes)];
      if (it.dur) chips.push(String(it.dur) + '초');
      if (it.w && it.h) chips.push(it.w + '×' + it.h);
      chips.push(eventOf(it));
      meta.innerHTML = chips.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('');
    }
    var note = id('rk101DtNote');
    if (note) {
      var s = it.note || '';
      if (!s) {
        if (it.kind === 'photo') s = '긴 변 1600px JPEG 로 최적화해 보관 중 · [폰에 저장]을 누를 때만 폰으로 내려받아요.';
        else if (it.kind === 'video') s = '영상은 720p · 60초까지 보관 · [폰에 저장]을 누를 때만 폰으로 내려받아요.';
        else if (it.kind === 'voice') s = '음성 메모 · 최대 60초 · [폰에 저장]을 누를 때만 폰으로 내려받아요.';
        else s = '서류는 이 보관함에만 저장돼요.';
        if (it.sim) s += ' (용량 테스트용 항목)';
      }
      note.textContent = s;
    }
  }
  function renderAll() { renderVault(); renderProfile(); renderTab(); }

  /* ── LIFO 히스토리 ──────────────────────────────────────────────────────── */
  function rkSt() { try { return (window.__talk && window.__talk.rkStack) || null; } catch (e) { return null; } }
  function histPush(key, closeFn) {
    var st = rkSt(); if (!Array.isArray(st)) return false;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    return true;
  }
  function histRemove(key) {
    var st = rkSt(); if (!Array.isArray(st)) return false;
    var idx = -1;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) idx = i;
    if (idx < 0) return false;
    var wasTop = (idx === st.length - 1);
    st.splice(idx, 1);
    if (wasTop) { try { history.back(); } catch (e0) {} }
    return true;
  }
  function histDropQuiet(key) {
    var st = rkSt(); if (!Array.isArray(st)) return false;
    for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) { st.splice(i, 1); return true; }
    return false;
  }
  function histHas(key) {
    var st = rkSt(); if (!Array.isArray(st)) return false;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) return true;
    return false;
  }

  /* ── 화면 열기 / 닫기 ───────────────────────────────────────────────────── */
  function openScreen(name) {
    if (S.screen === name) return true;
    if (!S.screen) {
      var self = { fromPop: false };
      S.hist.screen = histPush(HIST_SCREEN, function () { screenFromPop(); });
    }
    S.screen = name; S.detail = null;
    if (S.lastBlobUrl) { try { URL.revokeObjectURL(S.lastBlobUrl); } catch (e0) {} S.lastBlobUrl = ''; }
    var v = id('rk101Vault'), p = id('rk101Profile'), d = id('rk101Detail');
    if (v) v.hidden = (name !== 'vault');
    if (p) {
      p.hidden = (name !== 'profile');
      /* v938 (242) — 하위 메뉴를 위해 잠시 가려 둔 표시(display:none)가 남아 있으면 지운다 */
      if (name === 'profile') { try { if (p.style.display === 'none') p.style.display = ''; } catch (eP0) {} }
    }
    if (d) d.hidden = true;
    hideAddPop();
    if (name === 'vault') { renderVault(); S.events.vaults++; }
    if (name === 'profile') {
      S.hub.vaultFrom = '';
      bindAvatarRail(id('rk101PfIcons')); bindAvStage(); renderProfile(); renderFlow();
      centerAvatar(S.pfEdit && S.pfEdit.icon, true);
    }
    H().classList.add('rk101-screen-open');
    S.lastAct = { type: 'screen-open', screen: name, at: now() };
    syncBar();
    return true;
  }
  function hideScreensDom() {
    var v = id('rk101Vault'), p = id('rk101Profile'), d = id('rk101Detail');
    if (v) v.hidden = true;
    if (p) p.hidden = true;
    if (d) d.hidden = true;
    if (S.lastBlobUrl) { try { URL.revokeObjectURL(S.lastBlobUrl); } catch (e0) {} S.lastBlobUrl = ''; }
    S.screen = null; S.detail = null; S.holdScreen = false; S.subHold = false; S.subHoldPrev = false;
    try { H().classList.remove('rk101-subhide'); } catch (eP0b) {}
    try { var _p0 = id('rk101Profile'); if (_p0 && _p0.style.display === 'none') _p0.style.display = ''; } catch (eP0c) {}
    if (S.hub && S.hub.flow) S.hub.flow.active = false;
    try { if (S.hist.hub) { S.hist.hub = false; histDropQuiet(HIST_HUB); } } catch (eHh) {}
    try { if (S.hub && S.hub.av && S.hub.av.open) closeAvPhoto(true); } catch (eAvc) {}
    H().classList.remove('rk101-screen-open');
    hideAddPop();
    syncBar(); renderTab();
  }
  function screenFromPop() {
    /* rkStackPop 이 이미 겹을 꺼낸 뒤 closeFn 호출 */
    S.hist.screen = false; S.hist.detail = false;
    hideScreensDom();
    S.lastAct = { type: 'screen-close', fromPop: true, at: now() };
  }
  function closeScreen(fromPop) {
    if (!S.screen) return false;
    /* 내 정보 → 자체 보관함으로 들어온 경우: 닫으면 보관함만 닫고 내 정보로 복귀(LIFO 1겹) */
    if (S.screen === 'vault' && S.hub && S.hub.vaultFrom === 'profile' && !fromPop) {
      S.hub.vaultFrom = '';
      S.screen = 'vault';
      return openScreen('profile');
    }
    S.hub.vaultFrom = '';
    if (S.detail) { S.detail = null; var d0 = id('rk101Detail'); if (d0) d0.hidden = true; if (!fromPop) { histRemove(HIST_DETAIL); } S.hist.detail = false; }
    var was = S.screen;
    hideScreensDom();
    if (!fromPop) { histRemove(HIST_SCREEN); S.hist.screen = false; }
    S.lastAct = { type: 'screen-close', was: was, fromPop: !!fromPop, at: now() };
    return true;
  }
  /* v938 (242) — 내 정보 위에 관리자 하위 메뉴를 «한 겹» 더 얹을 때:
     내 정보 겹(rkStack 'rk101' · 히스토리)은 그대로 두고 화면만 잠시 가린다.
     → 뒤로가기 1번 = 하위 메뉴 닫힘 → 내 정보 복귀.
     (예전처럼 close() 로 먼저 닫으면 history.back() 이 곧바로 여는 새 겹을 먹어 홈으로 튕겼다.)
     ※ #rk101Profile 에 display:flex !important 규칙이 있어 인라인 display:none 로는 안 가려진다
       → html.rk101-subhide 클래스 + !important 규칙(스타일 1줄을 스스로 넣는다)으로 가린다. */
  function subHideCss() {
    try {
      if (id('rk101SubHideCss')) return;
      var st = document.createElement('style'); st.id = 'rk101SubHideCss';
      st.textContent = 'html.rk101-subhide body #rk101Profile.rk101-screen{display:none !important}';
      (document.head || document.documentElement).appendChild(st);
    } catch (eSC0) {}
  }
  function subOpen() {
    if (S.screen !== 'profile') return false;
    var p = id('rk101Profile'); if (!p) return false;
    if (!S.subHold) { S.subHoldPrev = !!S.holdScreen; S.subHold = true; S.subSawLayer = false; }
    S.holdScreen = true;   /* 열린 화면 위에 하위 메뉴가 떠 있는 동안 자동 닫힘 금지 */
    subHideCss();
    try { H().classList.add('rk101-subhide'); } catch (eSO1) {}
    S.lastAct = { type: 'sub-open', at: now() };
    return true;
  }
  function subReveal(why) {
    if (!S.subHold) return false;
    S.subHold = false; S.subSawLayer = false;
    S.holdScreen = !!S.subHoldPrev; S.subHoldPrev = false;
    try { H().classList.remove('rk101-subhide'); } catch (eSR1) {}
    var p = id('rk101Profile');
    if (p && S.screen === 'profile') { try { p.style.display = ''; } catch (eSR0) {} p.hidden = false; }
    S.lastAct = { type: 'sub-reveal', why: why || '', at: now() };
    return true;
  }
  /* v938 (242) — 안전망: 하위 모듈이 자기 rkStack 겹을 직접 빼서(예: rk99 «닫기» 버튼)
     talk-mode rkStackRemove 를 거치지 않는 경우에도 맨 위가 다시 내 정보가 되면 되살린다. */
  function subTick() {
    if (!S.subHold) return;
    try {
      var st = rkSt(); if (!Array.isArray(st)) return;
      var top = st.length ? st[st.length - 1] : null;
      if (top && top.key && top.key !== HIST_SCREEN) { S.subSawLayer = true; return; }
      if (S.subSawLayer) subReveal('tick-top');
    } catch (eST) {}
  }
  function openDetail(x) {
    var it = itemById(x); if (!it) return false;
    if (!S.detail) { histPush(HIST_DETAIL, function () { detailFromPop(); }); }
    S.detail = x;
    renderDetail();
    var d = id('rk101Detail'); if (d) d.hidden = false;
    S.lastAct = { type: 'detail-open', id: x, at: now() };
    return true;
  }
  function detailFromPop() {
    S.hist.detail = false;
    S.detail = null;
    var d = id('rk101Detail'); if (d) d.hidden = true;
    if (S.lastBlobUrl) { try { URL.revokeObjectURL(S.lastBlobUrl); } catch (e0) {} S.lastBlobUrl = ''; }
    S.lastAct = { type: 'detail-close', fromPop: true, at: now() };
    renderVault();
  }
  function closeDetail(fromPop) {
    if (!S.detail) return false;
    var was = S.detail;
    S.detail = null;
    var d = id('rk101Detail'); if (d) d.hidden = true;
    if (S.lastBlobUrl) { try { URL.revokeObjectURL(S.lastBlobUrl); } catch (e0) {} S.lastBlobUrl = ''; }
    if (!fromPop) { histRemove(HIST_DETAIL); S.hist.detail = false; }
    S.lastAct = { type: 'detail-close', was: was, fromPop: !!fromPop, at: now() };
    renderVault();
    return true;
  }

  /* ── 하단 4탭 (v898): 보이기/숨기기 · 동작 ───────────────────────────────── */
  function roomOpen() { var r = id('rk871Room'); return !!(r && !r.hidden); }
  function camOpen() { var c = id('ctCam'); return !!(c && !c.hidden); }
  function roadOpen() { try { return !!(window.__rk872 && window.__rk872.state && window.__rk872.state().open); } catch (e) { return false; } }
  function homeFull() { return H().getAttribute('data-rko') === 'home' && H().classList.contains('rko-home-full'); }
  function barVisible() {
    if (!homeFull()) return false;
    /* v894 만능 카메라 장면(rk876-on: 촬영·동의서·별첨 내역표·저장 미리보기 모달 포함)은 전체 화면 → 4탭 자동 숨김.
       (안 숨기면 z-index 최상위 탭 바가 저장 미리보기 [닫기]/[저장] 등 장면 하단 버튼을 가로챔) */
    if (H().classList.contains('rk876-on')) return false;
    if (H().classList.contains('rko-hometalk') || H().classList.contains('rk71-min')) return false;
    if (H().classList.contains('rk889-kb')) return false;
    if (camOpen() || roomOpen() || roadOpen()) return false;
    var ap = id('appPane');
    if (ap) {
      var h = ap.getBoundingClientRect().height;
      /* v944 — 홈 «내 카드» 전체화면(v5)은 하단 4탭(52px)을 남긴다: 100% 확장(0.96+)일 때만 탭 자동 숨김 */
      if (h >= (window.innerHeight || 0) * 0.96) return false;   /* 100% 확장 → 자동 숨김 */
    }
    return true;
  }
  function syncBar() {
    var tab = id('rk101Tab'); if (!tab) return;
    var show = barVisible();
    if (tab.hidden === show) tab.hidden = !show;
    H().classList.toggle('rk101-bar-on', show);
    /* v906 (93번) — 키보드(rk889-kb)가 올라와 하단 탭이 숨겨지더라도, 열린 «내 정보»·«보관함» 화면은 자동으로 닫지 않는다
       (실폰에서 내 정보 입력칸 터치 → 키보드 → 화면이 홈으로 튕기던 버그). 탭만 숨기고 화면은 그대로 유지. */
    var kbOnlyHide = !show && H().classList.contains('rk889-kb') && (S.screen === 'profile' || S.screen === 'vault');
    if (kbOnlyHide) { renderTab(); return; }
    if (!show && S.screen && !S.holdScreen) {
      /* 홈 밖으로 나가면(대화방·카메라 등) 화면도 조용히 닫는다
         — v897: + 서랍 «현장 사진» 카드에서 «자체 보관함 열기» 로 연 경우(holdScreen)는 유지 */
      if (S.detail) { S.detail = null; }
      var v = id('rk101Vault'), p = id('rk101Profile'), d = id('rk101Detail');
      if (v) v.hidden = true; if (p) p.hidden = true; if (d) d.hidden = true;
      S.screen = null; H().classList.remove('rk101-screen-open');
      S.lastAct = { type: 'screen-auto-close', at: now() };
    }
    renderTab();
  }
  function tabClick(name) {
    S.events.tabs++;
    S.lastAct = { type: 'tab', name: name, at: now() };
    /* v898 — 하단 4탭 [홈 · 모임 · 보관함 · 내 정보] */
    if (name === 'home') {
      if (S.screen) { closeScreen(false); return; }           /* 열린 보관함·내 정보 화면은 LIFO 로 닫고 홈으로 */
      try { var hb0 = id('homeBtn'); if (hb0) hb0.click(); } catch (eH) {}
      renderTab();
      return;
    }
    if (name === 'vault') { if (S.screen === 'vault') closeScreen(false); else openScreen('vault'); return; }
    if (name === 'profile') { if (S.screen === 'profile') closeScreen(false); else openScreen('profile'); return; }
    var hadScreen = !!S.screen;
    if (hadScreen) closeScreen(false);
    var run = function () {
      if (name === 'meet') {
        try { if (window.__talk && typeof window.__talk.openTalkBundle === 'function') { window.__talk.openTalkBundle('room'); return; } } catch (e4) {}
        try { if (typeof window.rkGrpOpen === 'function') { window.rkGrpOpen(); return; } } catch (e5) {}
        toast('모임방을 여는 길을 찾지 못했어요');
      }
    };
    if (hadScreen) setTimeout(run, 260); else run();
  }

  /* ── 항목 동작: 폰에 저장 · 웹 공유 · 견적서 · 동의서 · 삭제 ─────────────── */
  function itemsOf(ids) {
    var out = [];
    (ids || []).forEach(function (x) { var it = itemById(x); if (it) out.push(it); });
    return out;
  }
  function triggerDownload(it) {
    try {
      var url = '', revoke = false;
      if (it.blob && it.blob.size) { url = URL.createObjectURL(it.blob); revoke = true; }
      else if (it.thumb) url = it.thumb;
      if (!url) return false;
      var a = document.createElement('a');
      a.href = url; a.download = fileName(it); a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { a.remove(); } catch (e0) {} if (revoke) { try { URL.revokeObjectURL(url); } catch (e1) {} } }, 1200);
      S.events.downloads++;
      return true;
    } catch (e) { S.errors.push('dl:' + String(e)); return false; }
  }
  function copyText(t) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).catch(function () {}); return true; } } catch (e0) {}
    try {
      var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-999px'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); var ok = document.execCommand('copy'); ta.remove(); return ok;
    } catch (e1) { return false; }
  }
  function doDownload(ids) {
    var list = itemsOf(ids); if (!list.length) return 0;
    var n = 0; list.forEach(function (it) { if (triggerDownload(it)) n++; });
    toast(n + '개를 폰에 저장했어요');
    S.lastAct = { type: 'download', n: n, ids: ids, at: now() };
    return n;
  }
  function doShare(ids) {
    var list = itemsOf(ids); if (!list.length) return 0;
    var files = [];
    try {
      list.forEach(function (it) {
        if (it.blob && it.blob.size && typeof File === 'function') {
          try { files.push(new File([it.blob], fileName(it), { type: it.mime || 'application/octet-stream' })); } catch (e0) {}
        }
      });
      if (files.length && navigator.share && navigator.canShare && navigator.canShare({ files: files })) {
        S.events.shares++;
        S.lastAct = { type: 'share-native', n: files.length, at: now() };
        navigator.share({ files: files, title: '렉카연대 24시 자체 보관함', text: '렉카연대 자체 보관함에서 보낸 파일 ' + files.length + '개' }).catch(function () {});
        toast('공유 창을 열었어요');
        return files.length;
      }
    } catch (e1) {}
    var link = location.origin + location.pathname + '#rk101vault=' + list.map(function (it) { return it.id; }).join(',');
    copyText(link);
    S.events.shares++;
    S.lastAct = { type: 'share-link', n: list.length, at: now() };
    toast('공유 링크를 복사했어요');
    return list.length;
  }
  function firstPhoto(ids) {
    var list = itemsOf(ids);
    for (var i = 0; i < list.length; i++) if (list[i].kind === 'photo' && (list[i].blob || list[i].thumb)) return list[i];
    for (var j = 0; j < list.length; j++) if (list[j].kind === 'video' && list[j].thumb) return list[j];
    return null;
  }
  function doLink(kind, ids) {
    var it = firstPhoto(ids);
    if (!it) { toast('견적서 · 동의서에 연결할 사진을 선택해 주세요'); return false; }
    S.lastAct = { type: 'link-' + kind, id: it.id, at: now() };
    closeDetailIfAny();
    closeScreen(false);
    var iv = 0;
    setTimeout(function () {
      try {
        if (window.__rk871 && typeof window.__rk871.open === 'function' && !roomOpen()) window.__rk871.open();
      } catch (e0) {}
      var waitBuilt = function (tries) {
        var rk126 = window.__rk126;
        var st = null; try { st = rk126 && rk126.state ? rk126.state() : null; } catch (e1) {}
        if (!rk126 || !st || !st.built) {
          if (tries > 30) { toast('사진 스택 연결을 찾지 못했어요'); return; }
          setTimeout(function () { waitBuilt(tries + 1); }, 120);
          return;
        }
        var getU = (it.blob && it.blob.size && /^image\//.test(it.mime || '')) ? blobToDataUrl(it.blob) : Promise.resolve(it.thumb || '');
        getU.then(function (u) {
          if (!u) u = it.thumb;
          if (!u) { toast('사진을 읽지 못했어요'); return; }
          rk126.pushPhoto(u, { id: 'v' + it.id, label: '보관함', type: 'vault' }).then(function (entry) {
            if (!entry) { toast('연결하지 못했어요'); return; }
            try { rk126.openPicker(); rk126.select(entry.id); rk126.act(kind); } catch (e2) { S.errors.push('act:' + String(e2)); }
            S.events.links++;
            S.lastAct = { type: 'linked-' + kind, id: it.id, entry: entry.id, at: now() };
            toast(kind === 'est' ? '견적서 사진으로 대화방에 연결했어요' : '동의서 사진으로 대화방에 연결했어요');
          });
        });
      };
      waitBuilt(0);
    }, 240);
    return true;
  }
  function closeDetailIfAny() {
    if (S.detail) { S.detail = null; var d = id('rk101Detail'); if (d) d.hidden = true; histRemove(HIST_DETAIL); S.hist.detail = false; }
  }
  function doDelete(ids) {
    var list = itemsOf(ids); if (!list.length) return 0;
    S.chain = S.chain.then(function () {
      return Promise.all(list.map(function (it) { return idbDel(it.id).catch(function () {}); }));
    }).then(function () {
      S.events.deletes += list.length;
      S.lastAct = { type: 'delete', n: list.length, ids: ids, at: now() };
      S.sel = {};
      if (S.detail && ids.indexOf(S.detail) >= 0) { closeDetailIfAny(); }
      toast(list.length + '개를 삭제했어요');
      return reload();
    });
    return list.length;
  }
  function act(kind, ids) {
    if (!ids) ids = S.detail ? [S.detail] : selectedIds();
    if (kind === 'download') return doDownload(ids);
    if (kind === 'share') return doShare(ids);
    if (kind === 'est' || kind === 'consent') return doLink(kind, ids);
    if (kind === 'del' || kind === 'delete') return doDelete(ids);
    return false;
  }
  function warnSelectOldest() {
    /* 90% 경고 — 오래된 것부터 15% 분량(약 75MB)만큼 골라 선택해 준다 */
    S.events.warnBtn++;
    var target = LIMIT * 0.15;
    var asc = S.items.slice().sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    var acc = 0, picked = 0;
    S.sel = {};
    for (var i = 0; i < asc.length && acc < target; i++) { S.sel[asc[i].id] = 1; acc += itemBytes(asc[i]); picked++; }
    S.lastAct = { type: 'warn-select', picked: picked, bytes: acc, at: now() };
    toast('오래된 항목 ' + picked + '개를 골랐어요 — 폰에 저장 후 삭제해 주세요');
    renderVault();
    return picked;
  }

  /* ── 추가: 사진 · 영상 · 음성 메모 · 서류 ───────────────────────────────── */
  function hideAddPop() {
    var p = id('rk101AddPop'); if (p) p.hidden = true;
    var b = id('rk101AddBtn'); if (b) { b.setAttribute('aria-expanded', 'false'); }
  }
  function toggleAddPop() {
    var p = id('rk101AddPop'); if (!p) return;
    var show = p.hidden;
    p.hidden = !show;
    var b = id('rk101AddBtn'); if (b) b.setAttribute('aria-expanded', show ? 'true' : 'false');
  }
  function addPhotoFile(file) {
    optimizeImage(file, function (err, o) {
      if (err || !o) { toast('사진을 읽지 못했어요'); return; }
      putItem({ kind: 'photo', name: String(file.name || '사진').replace(/\.[^.]+$/, '') || '사진', bytes: (o.blob && o.blob.size) || file.size, mime: 'image/jpeg', ts: now(), event: '현장', thumb: o.thumb, blob: o.blob, w: o.w, h: o.h, source: 'add' });
    });
  }
  function addVideoFile(file) {
    var url = URL.createObjectURL(file);
    var v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; v.playsInline = true;
    var done = false;
    var fin = function (dur, thumb) {
      if (done) return; done = true;
      try { URL.revokeObjectURL(url); } catch (eR) {}
      putItem({ kind: 'video', name: String(file.name || '영상').replace(/\.[^.]+$/, '') || '영상', bytes: file.size, mime: file.type || 'video/mp4', ts: now(), event: '현장', dur: Math.round(dur || 0), thumb: thumb || '', blob: file, source: 'add' });
    };
    v.onloadedmetadata = function () {
      var dur = v.duration;
      if (isFinite(dur) && dur > VIDEO_MAX_SEC + 0.5) {
        done = true;
        try { URL.revokeObjectURL(url); } catch (e0) {}
        toast('영상은 60초까지 보관할 수 있어요 · 나눠서 담아 주세요');
        S.lastAct = { type: 'video-too-long', dur: Math.round(dur), at: now() };
        return;
      }
      try { v.currentTime = Math.min(0.1, Math.max(0, (dur || 1) * 0.1)); } catch (e1) {}
      v.onseeked = function () {
        var thumb = '';
        try {
          var tw = 320, th = Math.round(320 * ((v.videoHeight || 9) / (v.videoWidth || 16))) || 180;
          var cv = document.createElement('canvas'); cv.width = tw; cv.height = th;
          cv.getContext('2d').drawImage(v, 0, 0, tw, th);
          thumb = cv.toDataURL('image/jpeg', 0.68);
        } catch (e2) {}
        fin(dur, thumb);
      };
      /* 썸네일 캡처가 안 되는 브라우저 — 1.2초 뒤에도 안 오면 썸네일 없이 저장 */
      setTimeout(function () { fin(dur, ''); }, 1200);
    };
    v.onerror = function () { fin(0, ''); };
    v.src = url;
  }
  function addDocFile(file) {
    putItem({ kind: 'doc', name: String(file.name || '서류'), bytes: file.size, mime: file.type || 'application/pdf', ts: now(), event: '서류', thumb: '', blob: file, source: 'add' });
  }
  function addVoiceFile(file) {
    if (file.size > 8 * MB) { toast('음성 파일이 너무 커요 (8MB 이하)'); return; }
    putItem({ kind: 'voice', name: String(file.name || '음성 메모').replace(/\.[^.]+$/, '') || '음성 메모', bytes: file.size, mime: file.type || 'audio/webm', ts: now(), event: '음성', dur: 0, thumb: '', blob: file, source: 'add' });
  }
  function handleFiles(files) {
    var fs = Array.prototype.slice.call(files || []);
    fs.forEach(function (f) {
      var ty = String(f.type || ''), nm = String(f.name || '');
      if (/^image\//.test(ty) || /\.(jpe?g|png|webp|gif|bmp|heic)$/i.test(nm)) addPhotoFile(f);
      else if (/^video\//.test(ty) || /\.(mp4|webm|mov|m4v)$/i.test(nm)) addVideoFile(f);
      else if (/^audio\//.test(ty) || /\.(mp3|m4a|wav|ogg|webm)$/i.test(nm)) addVoiceFile(f);
      else addDocFile(f);
    });
    S.lastAct = { type: 'files-add', n: fs.length, at: now() };
  }
  function updateRecUI(sec) {
    var tx = id('rk101AddVoiceTx'); if (!tx) return;
    var b = qa('#rk101AddPop [data-add="voice"]')[0];
    if (S.rec) { tx.textContent = '음성 메모 녹음 중 · ' + Math.floor(sec || 0) + '초 (눌러서 정지)'; if (b) b.style.background = 'rgba(254,226,226,.9)'; }
    else { tx.textContent = '음성 메모 녹음 (최대 60초)'; if (b) b.style.background = ''; }
  }
  function stopRec() { try { if (S.rec && S.rec.stop) S.rec.stop(); } catch (e) {} }
  function toggleRec() {
    if (S.rec) { stopRec(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') { toast('이 기기에서는 음성 녹음을 할 수 없어요'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var mr = null;
      try { mr = new MediaRecorder(stream); } catch (e0) { try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e1) {} toast('녹음을 시작하지 못했어요'); return; }
      var chunks = [], t0 = now(), rec = { mr: mr, stream: stream, t0: t0, timer: 0 };
      rec.stop = function () { try { if (mr.state !== 'inactive') mr.stop(); } catch (e2) {} };
      mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = function () {
        clearInterval(rec.timer);
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e3) {}
        var dur = Math.max(1, Math.round((now() - t0) / 1000));
        var blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        if (S.rec === rec) S.rec = null;
        updateRecUI(0);
        if (!blob.size) { toast('녹음된 소리가 없어요'); return; }
        putItem({ kind: 'voice', name: '음성 메모 ' + fmtWhen(now()), bytes: blob.size, mime: blob.type || 'audio/webm', ts: now(), event: '음성', dur: dur, thumb: '', blob: blob, source: 'voice' });
      };
      S.rec = rec;
      try { mr.start(); } catch (e4) { S.rec = null; toast('녹음을 시작하지 못했어요'); return; }
      updateRecUI(0);
      toast('음성 메모 녹음 중 — 최대 60초');
      rec.timer = setInterval(function () {
        var sec = (now() - t0) / 1000;
        updateRecUI(sec);
        if (sec >= VIDEO_MAX_SEC) rec.stop();
      }, 250);
    }, function () { toast('마이크 권한이 필요해요'); });
  }

  /* ── 만능 카메라 자동 저장(IndexedDB) ───────────────────────────────────── */
  function scanCam() {
    try {
      var api = window.__talkCam; if (!api || typeof api.getShots !== 'function') return 0;
      var shots = api.getShots() || [];
      S.camScans++;
      var added = 0;
      for (var i = 0; i < shots.length; i++) {
        var sh = shots[i]; if (!sh || !sh.dataUrl) continue;
        var key = String(sh.id || ('c' + (sh.at || '') + '_' + i));
        if (S.camSeen[key]) continue;
        S.camSeen[key] = 1;
        ingestCamShot(sh, key);
        added++;
      }
      return added;
    } catch (e) { S.errors.push('cam:' + String(e)); return 0; }
  }
  function ingestCamShot(sh, key) {
    var ts = Number(sh.at) || now();
    optimizeImage(sh.dataUrl, function (err, o) {
      if (err || !o) return;
      var d = new Date(ts);
      var name = '촬영 ' + pad2(d.getMonth() + 1) + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
      putItem({
        id: 'cam_' + key, kind: 'photo', name: name, bytes: (o.blob && o.blob.size) || 0, mime: 'image/jpeg',
        ts: ts, event: String(sh.loc || '').trim() || '현장', note: String(sh.memo || ''),
        thumb: o.thumb, blob: o.blob, w: o.w, h: o.h, source: 'camera'
      }, { silent: true }).then(function (rec) { if (rec) { S.camSaved++; S.lastAct = { type: 'cam-saved', id: rec.id, bytes: rec.bytes, at: now() }; } });
    });
  }

  /* ── v895 미세 버그 — 토스트 ↔ 안내바 세로 분리 ─────────────────────────── */
  function syncToastLift() {
    var a = id('rk854AlbToast'), t = id('rk871Toast');
    var overlap = !!(a && a.classList.contains('is-on') && t && t.classList.contains('is-on'));
    if (overlap !== H().classList.contains('rk101-tlift')) H().classList.toggle('rk101-tlift', overlap);
    return overlap;
  }
  function watchToasts() {
    try {
      var mo = new MutationObserver(function () { try { syncToastLift(); } catch (e0) {} });
      var attach = function () {
        ['rk854AlbToast', 'rk871Toast'].forEach(function (x) {
          var el = id(x);
          if (el && !el.__rk101mo) { el.__rk101mo = 1; mo.observe(el, { attributes: true, attributeFilter: ['class'] }); }
        });
      };
      attach();
      new MutationObserver(function () { attach(); try { syncToastLift(); } catch (e1) {} })
        .observe(document.body, { childList: true });
      syncToastLift();
    } catch (e2) {}
  }

  /* ── 이벤트 연결 ────────────────────────────────────────────────────────── */
  function wire() {
    var tab = id('rk101Tab');
    if (tab) tab.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.rk101-tb') : null;
      if (!b) return;
      e.preventDefault();
      tabClick(b.getAttribute('data-tab'));
    });

    var vx = id('rk101VaultX'); if (vx) vx.addEventListener('click', function (e) { e.preventDefault(); closeScreen(false); });
    var px = id('rk101ProfileX'); if (px) px.addEventListener('click', function (e) { e.preventDefault(); closeScreen(false); });
    var addB = id('rk101AddBtn'); if (addB) addB.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); toggleAddPop(); });
    var addPop = id('rk101AddPop');
    if (addPop) addPop.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-add]') : null; if (!b) return;
      e.preventDefault(); e.stopPropagation();
      var k = b.getAttribute('data-add');
      if (k === 'media') { hideAddPop(); var f = id('rk101FMedia'); if (f) { f.value = ''; f.click(); } }
      else if (k === 'doc') { hideAddPop(); var f2 = id('rk101FDoc'); if (f2) { f2.value = ''; f2.click(); } }
      else if (k === 'voice') { toggleRec(); }
    });
    document.addEventListener('pointerdown', function (e) {
      var p = id('rk101AddPop'); if (!p || p.hidden) return;
      var t = e.target;
      if (t && t.closest && (t.closest('#rk101AddPop') || t.closest('#rk101AddBtn'))) return;
      hideAddPop();
    }, true);

    ['rk101FMedia', 'rk101FDoc', 'rk101FAudio'].forEach(function (fid) {
      var el = id(fid); if (!el) return;
      el.addEventListener('change', function () {
        if (el.files && el.files.length) handleFiles(el.files);
        try { el.value = ''; } catch (e0) {}
      });
    });

    var wb = id('rk101WarnBtn'); if (wb) wb.addEventListener('click', function (e) { e.preventDefault(); warnSelectOldest(); });
    var ea = id('rk101EmptyAdd'); if (ea) ea.addEventListener('click', function (e) { e.preventDefault(); toggleAddPop(); });

    var kinds = id('rk101Kinds');
    if (kinds) kinds.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-kind]') : null; if (!b) return;
      e.preventDefault(); setFilter('kind', b.getAttribute('data-kind'));
    });
    var evs = id('rk101Events');
    if (evs) evs.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-event]') : null; if (!b) return;
      e.preventDefault(); setFilter('event', b.getAttribute('data-event'));
    });
    var dts = id('rk101Dates');
    if (dts) dts.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-date]') : null; if (!b) return;
      e.preventDefault(); setFilter('date', b.getAttribute('data-date'));
    });

    var grid = id('rk101Grid');
    if (grid) grid.addEventListener('click', function (e) {
      var t = e.target;
      var chk = t && t.closest ? t.closest('[data-chk]') : null;
      if (chk) { e.preventDefault(); e.stopPropagation(); toggleSel(chk.getAttribute('data-chk')); return; }
      var card = t && t.closest ? t.closest('.rk101-card') : null;
      if (card) { e.preventDefault(); openDetail(card.getAttribute('data-id')); }
    });

    var acts = id('rk101Acts');
    if (acts) acts.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-act]') : null; if (!b || b.disabled) return;
      e.preventDefault(); act(b.getAttribute('data-act'));
    });
    var dacts = id('rk101DtActs');
    if (dacts) dacts.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-act]') : null; if (!b) return;
      e.preventDefault(); act(b.getAttribute('data-act'), S.detail ? [S.detail] : []);
    });

    var dt = id('rk101Detail');
    if (dt) dt.addEventListener('click', function (e) {
      if (e.target === dt) { e.preventDefault(); closeDetail(false); return; }
      var bx = e.target && e.target.closest ? e.target.closest('#rk101DtX') : null;
      if (bx) { e.preventDefault(); closeDetail(false); }
    });

    /* 내 정보 */
    var pf = id('rk101Profile');
    if (pf) pf.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var bg = t.closest('[data-badge]');
      if (bg) { e.preventDefault(); S.pfEdit.badge = bg.getAttribute('data-badge'); renderProfile(); return; }
      var avo = t.closest('.rk101-avs-item');
      if (avo) {
        e.preventDefault();
        var nid = normIcon(avo.getAttribute('data-icon'));
        if (S.pfEdit) S.pfEdit.icon = nid;
        renderProfile();
        persistAvatar(nid);
        return;
      }
      if (t.closest('#rk101PfSave')) { e.preventDefault(); saveProfile(); return; }
      /* v900 51·52번 — 아바타 사진 · 3단계 등록 흐름 (v922 166: 중복 권한 3칩 삭제) */
      var avm = t.closest('#rk101PfModes .rkhub-av-mode');
      if (avm) { e.preventDefault(); avModeSet(avm.getAttribute('data-avmode')); return; }
      if (t.closest('#rkHubAvCam')) { e.preventDefault(); var fc = id('rkHubAvCamFile'); if (fc) { fc.value = ''; fc.click(); } return; }
      if (t.closest('#rkHubAvGal')) { e.preventDefault(); var fg = id('rkHubAvGalFile'); if (fg) { fg.value = ''; fg.click(); } return; }
      if (t.closest('#rkHubOpenJoin')) {
        e.preventDefault();
        /* v943 (305번) — 내 정보 [가입/수정] 도 같은 새 가입하기 화면으로 통일 */
        try { if (window.__rk943 && typeof window.__rk943.open === 'function') { window.__rk943.open('myinfo'); return; } } catch (eJ943b) {}
        var pp = S.profile || pfDefault();
        if (pp.regType && HUB_TYPES[pp.regType]) hubOpenFlow(3, pp.regType); else hubOpenFlow(1, '');
        return;
      }
      if (t.closest('#rkHubBack')) { e.preventDefault(); hubBack(); return; }
      var ty = t.closest('#rkHubFlow [data-type]');
      if (ty) { e.preventDefault(); hubPickType(ty.getAttribute('data-type')); return; }
      var pk = t.closest('[data-pick]');
      if (pk) { e.preventDefault(); hubOpenDocPick(pk.getAttribute('data-pick'), pk.getAttribute('data-mode')); return; }
      var rm = t.closest('[data-rm]');
      if (rm) { e.preventDefault(); hubRemovePhoto(rm.getAttribute('data-rm'), rm.getAttribute('data-idx')); return; }
      if (t.closest('#rkHubErpBtn')) {
        e.preventDefault(); S.hub.erp = !S.hub.erp; renderFlow();
        toast(S.hub.erp ? 'ERP 차량등록을 함께 켰어요' : 'ERP 차량등록을 껐어요'); return;
      }
      var fact = t.closest('[data-fact]');
      if (fact) {
        e.preventDefault();
        var fa = fact.getAttribute('data-fact');
        if (fa === 'prev') { hubBack(); return; }
        if (fa === 'next') { if (S.hub.flow.step === 2) { S.hub.flow.step = 3; renderFlow(); } return; }
        if (fa === 'save') { hubSave(); return; }
        if (fa === 'hubclose') { S.hub.flow.active = false; renderFlow(); hubHistDrop(); return; }
        return;
      }
      if (t.closest('#rk101PfVault')) { e.preventDefault(); S.hub.vaultFrom = 'profile'; openScreen('vault'); return; }
      if (t.closest('#rk101PfVcfBk')) {
        e.preventDefault();
        try {
          if (typeof window.rkExportContactsVcf === 'function') { window.rkExportContactsVcf(true); toast('연락처 .vcf 백업을 만들었어요'); }
          else toast('연락처 백업을 찾지 못했어요');
        } catch (e0) { toast('연락처 백업을 찾지 못했어요'); }
        S.lastAct = { type: 'vcf-backup', at: now() };
        return;
      }
      if (t.closest('#rk101PfVcfRs')) {
        e.preventDefault();
        try {
          if (typeof window.rkVcfPick === 'function') { window.rkVcfPick(); S.lastAct = { type: 'vcf-restore', at: now() }; }
          else toast('연락처 복원을 찾지 못했어요');
        } catch (e1) { toast('연락처 복원을 찾지 못했어요'); }
        return;
      }
    });
    var nick = id('rk101PfNick');
    if (nick) nick.addEventListener('input', function () { if (S.pfEdit) S.pfEdit.nick = String(nick.value || '').slice(0, 24); });
    var stm = id('rk101PfStatus');
    if (stm) stm.addEventListener('input', function () { if (S.pfEdit) S.pfEdit.statusMsg = String(stm.value || '').slice(0, 40); });
    var phn = id('rk101PfPhone');
    if (phn) phn.addEventListener('blur', function () { var f = fmtHubPhone(phn.value); if (f) phn.value = f; });
    /* v900 51·52번 — 흐름 입력칸 · 동의 체크 · 분류 자동 반영 */
    var flowBody = id('rkHubFlowBody');
    if (flowBody) {
      flowBody.addEventListener('input', function (e) {
        var el = e.target; if (!el || !el.getAttribute) return;
        var f = el.getAttribute('data-f'); if (!f) return;
        if (!S.hub.vals) S.hub.vals = {};
        S.hub.vals[f] = String(el.value || '');
        if (f === 'uptae' || f === 'jongmok') {
          var cat = classifyHubBiz((S.hub.vals.uptae || '') + ' ' + (S.hub.vals.jongmok || ''));
          S.hub.bizCat = cat;
          var bc = id('rkHubBizCat');
          if (bc) { if (cat) { bc.textContent = '자동 분류 · ' + cat; bc.hidden = false; } else { bc.hidden = true; bc.textContent = ''; } }
        }
      });
      flowBody.addEventListener('change', function (e) {
        var el = e.target;
        if (el && el.id === 'rkHubConsent') S.hub.consent = !!el.checked;
      });
    }
    var avCamF = id('rkHubAvCamFile');
    if (avCamF) avCamF.addEventListener('change', function () { if (avCamF.files && avCamF.files[0]) hubPickAvFile(avCamF.files[0]); try { avCamF.value = ''; } catch (e0) {} });
    var avGalF = id('rkHubAvGalFile');
    if (avGalF) avGalF.addEventListener('change', function () { if (avGalF.files && avGalF.files[0]) hubPickAvFile(avGalF.files[0]); try { avGalF.value = ''; } catch (e1) {} });
    var docF = id('rkHubDocFile');
    if (docF) docF.addEventListener('change', function () { if (docF.files && docF.files.length) hubHandleDocFiles(docF.files); try { docF.value = ''; } catch (e2) {} });
    var avModal = id('rkHubAvModal');
    if (avModal) avModal.addEventListener('click', function (e) {
      if (e.target === avModal) { e.preventDefault(); closeAvPhoto(false); return; }
      if (e.target && e.target.closest && e.target.closest('#rkHubAvX')) { e.preventDefault(); closeAvPhoto(false); return; }
      if (e.target && e.target.closest && e.target.closest('#rkHubAvCancel')) { e.preventDefault(); closeAvPhoto(false); return; }
      if (e.target && e.target.closest && e.target.closest('#rkHubAvSave')) { e.preventDefault(); avSave(); return; }
    });
    bindAvStage();

    /* Esc — 상세 → 화면 역순 닫기 (다른 레이어보다 먼저) */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || (!S.detail && !S.screen && !(S.hub && S.hub.av && S.hub.av.open))) return;
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      if (S.hub && S.hub.av && S.hub.av.open) closeAvPhoto(false);
      else if (S.detail) closeDetail(false);
      else if (S.hub && S.hub.flow && S.hub.flow.active) { S.hub.flow.active = false; renderFlow(); hubHistDrop(); }
      else if (S.screen) closeScreen(false);
    }, true);

    /* 뒤로가기 안전망 — talk-mode rkOnPop 이 못 닫은 stale 상태에서도 LIFO */
    window.addEventListener('popstate', function (e) {
      if (!S.detail && !S.screen && !(S.hub && S.hub.av && S.hub.av.open)) return;
      var st = e && e.state;
      if (st && st.rkTalk && (st.k === HIST_DETAIL || st.k === HIST_SCREEN || st.k === HIST_AV || st.k === HIST_HUB || st.k === HIST_AVM)) return;   /* 아직 우리 엔트리 · rkOnPop 이 pop */
      if (S.hub && S.hub.av && S.hub.av.open) { closeAvPhoto(true); return; }
      if (S.detail) { detailFromPop(); if (S.hist.detail) histRemove(HIST_DETAIL); S.hist.detail = false; }
      else if (S.screen) { if (S.hist.screen) { S.hist.screen = false; } screenFromPop(); }
    });
  }

  /* ── 주기 동기화 ────────────────────────────────────────────────────────── */
  function tick() {
    try { syncBar(); } catch (e0) {}
    try { subTick(); } catch (e0s) {}
    try { syncToastLift(); } catch (e1) {}
    try { applyAutoNight(); } catch (e2) {}
  }

  function init() {
    buildDom();
    loadProfile();
    wire();
    watchToasts();
    S.chain = reload().catch(function () { return 0; });
    reload();
    /* URL 시뮬: ?rk101night=1|0 (야간 스크린샷용) */
    try {
      var m = String(location.search || '').match(/[?&]rk101night=(1|0)/);
      if (m) S.simNight = (m[1] === '1');
    } catch (e0) {}
    tick();
    setInterval(tick, 250);
    setInterval(function () { try { scanCam(); } catch (e1) {} }, 650);
    try {
      new MutationObserver(function () { try { syncBar(); } catch (e2) {} })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-rko', 'class', 'data-rk846-theme', 'data-rk846-mode'] });
    } catch (e3) {}
    window.addEventListener('resize', function () { tick(); });
    document.addEventListener('visibilitychange', function () { tick(); });
    /* 첫 스캔 지연 실행 — 카메라 API 준비 뒤 */
    setTimeout(function () { try { scanCam(); } catch (e4) {} }, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ══════════════════════════════════════════════════════════════════════════
     검증 API
     ══════════════════════════════════════════════════════════════════════════ */
  function R(el) {
    if (!el) return null;
    var b = el.getBoundingClientRect();
    return { l: Math.round(b.left * 10) / 10, t: Math.round(b.top * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, r: Math.round(b.right * 10) / 10, b: Math.round(b.bottom * 10) / 10 };
  }
  function inter(a, b) {
    if (!a || !b) return 0;
    var w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    return (w > 0 && h > 0) ? Math.round(w * h * 10) / 10 : 0;
  }
  function state() {
    var tab = id('rk101Tab');
    var tb = R(tab);
    var btns = qa('#rk101Tab .rk101-tb').map(function (b) {
      return { k: b.getAttribute('data-tab'), rect: R(b), on: b.classList.contains('is-on'), label: (b.querySelector('.rk101-tb-lb') || {}).textContent || '' };
    });
    var used = totalDisplayUsed();
    var list = filtered();
    var a = id('rk854AlbToast'), t = id('rk871Toast');
    var ar = (a && a.classList.contains('is-on')) ? R(a) : null, tr = (t && t.classList.contains('is-on')) ? R(t) : null;
    var dt = id('rk101Detail');
    return {
      version: VER, limit: LIMIT, warnBytes: WARN_BYTES, built: S.built,
      tab: {
        visible: !!(tab && !tab.hidden), rect: tb, btns: btns, active: H().classList.contains('rk101-bar-on'),
        barOn: H().classList.contains('rk101-bar-on'), count: S.items.length,
        badge: (id('rk101TabN') || {}).textContent || '', badgeHidden: id('rk101TabN') ? id('rk101TabN').hidden : null
      },
      home: {
        rko: H().getAttribute('data-rko'), homeFull: H().classList.contains('rko-home-full'),
        appPane: R(id('appPane')), pfStage: R(id('pfStage')), chatPane: R(id('chatPane')),
        inputBar: R(id('inputBar')), rk103Bar: R(id('rk103Bar')), talk: R(id('rk103Talk')), row: R(id('rk103Cam')), badge: R(id('rk103Badge'))
      },
      vault: {
        open: S.screen === 'vault',
        screen: S.screen,
        used: used, realUsed: S.used, simUsed: S.simUsed, pct: Math.round((used / LIMIT) * 1000) / 10,
        capTx: (id('rk101CapTx') || {}).textContent || '',
        capFillW: (id('rk101CapFill') || {}).style ? id('rk101CapFill').style.width : '',
        warn: !(id('rk101Warn') ? id('rk101Warn').hidden : true),
        capWarnClass: !!(id('rk101Cap') && id('rk101Cap').classList.contains('is-warn')),
        sub: (id('rk101VaultSub') || {}).textContent || '',
        filter: JSON.parse(JSON.stringify(S.filter)),
        filteredCount: list.length, totalCount: S.items.length,
        cards: qa('#rk101Grid .rk101-card').length,
        cardKinds: qa('#rk101Grid .rk101-card .rk101-card-kb span').map(function (x) { return x.textContent; }),
        kindChips: qa('#rk101Kinds .rk101-chip').length, eventChips: qa('#rk101Events .rk101-chip').length, dateChips: qa('#rk101Dates [data-date]').length,
        selected: selectedIds(),
        actsDisabled: qa('#rk101Acts .rk101-act').map(function (b) { return !!b.disabled; }),
        acts: qa('#rk101Acts .rk101-act').map(function (b) { return b.getAttribute('data-act'); }),
        emptyShown: !!(id('rk101Empty') && !id('rk101Empty').hidden),
        detail: S.detail, detailOpen: !!(dt && !dt.hidden),
        detailName: (id('rk101DtName') || {}).textContent || '',
        detailMeta: qa('#rk101DtMeta span').map(function (x) { return x.textContent; }),
        addPopOpen: !!(id('rk101AddPop') && !id('rk101AddPop').hidden),
        items: S.items.map(function (it) { return { id: it.id, kind: it.kind, name: it.name, event: eventOf(it), ts: it.ts, bytes: itemBytes(it), dur: it.dur || 0, hasThumb: !!it.thumb, hasBlob: !!(it.blob && it.blob.size), sim: !!it.sim }; })
      },
      profile: {
        open: S.screen === 'profile', badge: S.pfEdit ? S.pfEdit.badge : '', icon: S.pfEdit ? S.pfEdit.icon : '', color: '',
        nick: (id('rk101PfNick') || {}).value || '', statusMsg: (id('rk101PfStatus') || {}).value || '', phone: (id('rk101PfPhone') || {}).value || '',
        model: (S.profile && S.profile.vehicle && S.profile.vehicle.model) || '', ton: (S.profile && S.profile.vehicle && S.profile.vehicle.ton) || '', plate: (S.profile && S.profile.vehicle && S.profile.vehicle.plate) || '',
        saved: S.profile ? { nick: S.profile.nick, statusMsg: S.profile.statusMsg, phone: S.profile.phone, name: S.profile.name, badge: S.profile.badge, icon: S.profile.icon, avatarMode: S.profile.avatarMode, avatarPhotoChars: (S.profile.avatarPhoto || '').length, car: S.profile.car, vehicle: S.profile.vehicle, biz: S.profile.biz, regType: S.profile.regType, regLabel: S.profile.regLabel, photos: (S.profile.photos || []).length, consent: S.profile.consent, updatedAt: S.profile.updatedAt } : null,
        sub: (id('rk101PfSub') || {}).textContent || '',
        vaultSub: (id('rk101PfVaultSub') || {}).textContent || '',
        hook: (function () { try { return JSON.parse(localStorage.getItem('rk_ds_car_v1') || 'null'); } catch (e) { return null; } })(),
        icons: qa('#rk101PfIcons .rk101-avs-item').length, colors: 0,
        avTab: '', avTabs: 0, avTotal: PF_ALL_AVATARS.length, avRkTotal: PF_RK_AVATARS.length, avRk: qa('#rk101PfIcons .rk101-avs-item[data-kind="rekki"]').length, avRkOn: (function () { var b = qa('#rk101PfIcons .rk101-avs-item.rk901-av-rk.is-on')[0]; return b ? b.getAttribute('data-icon') : ''; })(),
        avGroups: [],
        avSelected: (function () { var b = qa('#rk101PfIcons .rk101-avs-item.is-on')[0]; return b ? b.getAttribute('data-icon') : ''; })(),
        avLoaded: qa('#rk101PfIcons .rk101-avs-img').filter(function (im) { return im.complete && im.naturalWidth > 0; }).length,
        avRail: (function () { var r = id('rk101PfIcons'); return r ? { sl: Math.round(r.scrollLeft), sw: r.scrollWidth, cw: r.clientWidth } : null; })(),
        avShown: qa('#rk101PfIcons .rk101-avs-item').map(function (b) { return b.getAttribute('data-icon'); }),
        hub: hubState(), autoFill: autoFill()
      },
      hub: hubState(),
      dim: { on: S.dimOn, sim: S.simNight, cls: H().classList.contains('rk101-dim'), overlay: !!id('rk101Dim') && !id('rk101Dim').hidden, mode: H().getAttribute('data-rk846-mode') || '', theme: H().getAttribute('data-rk846-theme') || '' },
      toast: { albOn: !!(a && a.classList.contains('is-on')), albRect: ar, stackOn: !!(t && t.classList.contains('is-on')), stackRect: tr, overlapArea: inter(ar, tr), lift: H().classList.contains('rk101-tlift'), last: S.lastToast },
      hist: (function () { var st = rkSt(); return st ? st.map(function (x) { return x.key; }) : []; })(),
      storage: S.storage, cam: { seen: Object.keys(S.camSeen).length, scans: S.camScans, saved: S.camSaved },
      events: JSON.parse(JSON.stringify(S.events)), lastAct: S.lastAct, errors: S.errors.slice(-6),
      vw: window.innerWidth, vh: window.innerHeight
    };
  }

  /* 테스트 항목 만들기 — 그림 thumd(그라데이션) + 지정 용량 */
  function testThumb(kind, hue, label) {
    try {
      var cv = document.createElement('canvas'); cv.width = 320; cv.height = 320;
      var g = cv.getContext('2d');
      var gr = g.createLinearGradient(0, 0, 320, 320);
      gr.addColorStop(0, 'hsl(' + hue + ',72%,58%)'); gr.addColorStop(1, 'hsl(' + ((hue + 40) % 360) + ',70%,38%)');
      g.fillStyle = gr; g.fillRect(0, 0, 320, 320);
      g.fillStyle = 'rgba(255,255,255,.20)'; g.beginPath(); g.arc(230, 90, 70, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(8,30,56,.28)'; g.beginPath(); g.arc(90, 250, 110, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(255,255,255,.92)'; g.font = '900 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(label || KL[kind] || '사진'), 160, 160);
      return cv.toDataURL('image/jpeg', 0.72);
    } catch (e) { return ''; }
  }
  function addTestItem(o) {
    o = o || {};
    var kind = o.kind || 'photo';
    var bytes = Number(o.bytes) || (kind === 'photo' ? 2.4 * MB : kind === 'video' ? 18 * MB : kind === 'voice' ? 420 * 1024 : 1.1 * MB);
    var thumb = o.thumb || ((kind === 'photo' || kind === 'video') ? testThumb(kind, o.hue == null ? Math.round(Math.random() * 360) : o.hue, o.label || KL[kind]) : '');
    var blob = null;
    if (!o.bytes || bytes <= 4 * MB) {
      try { blob = new Blob([new Uint8Array(Math.min(bytes, 64 * 1024))], { type: kind === 'photo' ? 'image/jpeg' : kind === 'video' ? 'video/mp4' : kind === 'voice' ? 'audio/webm' : 'application/pdf' }); } catch (e0) {}
    } else {
      try { blob = new Blob([new Uint8Array(1024)], { type: kind === 'photo' ? 'image/jpeg' : kind === 'video' ? 'video/mp4' : kind === 'voice' ? 'audio/webm' : 'application/pdf' }); } catch (e1) {}
    }
    var rec = {
      id: o.id || ('t' + now().toString(36) + Math.floor(Math.random() * 1e5).toString(36)),
      kind: kind, name: o.name || (KL[kind] + ' 테스트'), bytes: bytes, mime: o.mime || (kind === 'photo' ? 'image/jpeg' : kind === 'video' ? 'video/mp4' : kind === 'voice' ? 'audio/webm' : 'application/pdf'),
      ts: o.ts || now(), event: o.event || (kind === 'voice' ? '음성' : kind === 'doc' ? '서류' : '현장'),
      note: o.note || '', dur: o.dur || (kind === 'video' ? 42 : kind === 'voice' ? 18 : 0),
      thumb: thumb, blob: blob, source: 'test', sim: true
    };
    return putItem(rec, { silent: true });
  }
  function addTestFromUrl(url, o) {
    o = o || {};
    return fetch(url).then(function (r) { return r.blob(); }).then(function (b) {
      return new Promise(function (res) {
        optimizeImage(b, function (err, opt) {
          if (err || !opt) { res(null); return; }
          var rec = {
            id: o.id || ('u' + now().toString(36) + Math.floor(Math.random() * 1e5).toString(36)),
            kind: 'photo', name: o.name || '현장 사진', bytes: o.bytes || (opt.blob ? opt.blob.size : 0) || 1000, mime: 'image/jpeg',
            ts: o.ts || now(), event: o.event || '현장', note: o.note || '', dur: 0,
            thumb: opt.thumb, blob: opt.blob, w: opt.w, h: opt.h, source: 'test', sim: false
          };
          putItem(rec, { silent: true }).then(function (r2) { res(r2); });
        });
      });
    }, function () { return null; });
  }

  window.__rk101 = {
    version: VER, LIMIT: LIMIT, WARN_BYTES: WARN_BYTES, WARN_RATIO: WARN_RATIO, PHOTO_MAX: PHOTO_MAX, VIDEO_MAX_SEC: VIDEO_MAX_SEC, VIDEO_GUIDE: VIDEO_GUIDE,
    state: state,
    openVault: function () { return openScreen('vault'); },
    openProfile: function () { return openScreen('profile'); },
    close: function () { return closeScreen(false); },
    subOpen: subOpen, subReveal: subReveal,
    closeDetail: function () { return closeDetail(false); },
    tab: tabClick,
    filter: function (kind, event, date) { if (kind != null) S.filter.kind = kind; if (event != null) S.filter.event = event; if (date != null) S.filter.date = date; renderVault(); return JSON.parse(JSON.stringify(S.filter)); },
    select: toggleSel,
    clearSel: function () { S.sel = {}; renderVault(); return true; },
    openDetail: openDetail,
    /* v904 — 74번 전체보기 라이트박스/분리 조각이 항목 원본(blob·치수·안내문)을 읽는 공식 통로 */
    getItem: function (x) {
      var it = itemById(x); if (!it) return null;
      return { id: it.id, kind: it.kind, name: it.name, ts: it.ts, bytes: it.bytes, w: it.w || 0, h: it.h || 0, dur: it.dur || 0,
        mime: it.mime || '', note: it.note || '', event: eventOf(it), thumb: it.thumb || '',
        blob: (it.blob && it.blob.size) ? it.blob : null, sim: !!it.sim, source: it.source || '' };
    },
    act: act,
    holdScreen: function (on) { S.holdScreen = !!on; return S.holdScreen; },
    addTestItem: addTestItem,
    addTestFromUrl: addTestFromUrl,
    /* v897 — 구난동의서 확인서 PNG 등 서류(Blob)를 자체 보관함(서류)에 실제 저장 */
    addDocBlob: function (name, blob, note) {
      if (!blob) return Promise.resolve(null);
      var rec = { kind: 'doc', name: String(name || '서류'), bytes: blob.size || 0, mime: blob.type || 'image/png', ts: now(), event: '동의서', note: String(note || ''), dur: 0, thumb: '', blob: blob, source: 'doc' };
      return putItem(rec, {});
    },
    /* v942g — 318번: 레키톡 «꾹 눌러 이미지로 저장» 카드(PNG Blob + 압축 썸네일 + 검색·재가공용 원본 글자)를 자체 보관함(서류 · 레키톡)에 조용히 저장.
       호출: rk-v942g-318.js — { name, blob(PNG), ts, thumb(jpeg dataURL), w, h, text(원본 글자), theme, note } */
    addTalkCard: function (o) {
      o = o || {};
      if (!o.blob || !o.blob.size) return Promise.resolve(null);
      var rec = { kind: 'doc', name: String(o.name || '레키톡 이미지'), bytes: o.blob.size || 0, mime: o.mime || 'image/png',
        ts: Number(o.ts) || now(), event: '레키톡', note: String(o.note || '레키톡 답글 이미지'), dur: 0,
        thumb: String(o.thumb || ''), blob: o.blob, w: Number(o.w) || 0, h: Number(o.h) || 0,
        text: String(o.text || '').slice(0, 20000), theme: String(o.theme || ''), source: 'rk318' };
      return putItem(rec, { silent: true });
    },
    /* v917 — 카메라·CCTV 캡처/촬영 사진(Blob)을 자체 보관함(사진)에 조용히 저장(ts 지정 = 촬영 시각 그대로 보존).
       rk-v917-camera-cctv.js 의 무응답 자동 저장 · 도로CCTV 캡처 · 시간대 사진 검색이 이 통로를 쓴다. */
    addPhotoBlob: function (name, blob, ts, note) {
      if (!blob) return Promise.resolve(null);
      return new Promise(function (res) {
        try {
          optimizeImage(blob, function (err, o) {
            if (err || !o) { res(null); return; }
            var rec = { kind: 'photo', name: String(name || '사진'), bytes: (o.blob && o.blob.size) || blob.size || 0, mime: 'image/jpeg',
              ts: Number(ts) || now(), event: '현장', note: String(note || ''), dur: 0, thumb: o.thumb || '', blob: o.blob, w: o.w || 0, h: o.h || 0, source: 'record' };
            putItem(rec, { silent: true }).then(function (r) { res(r); }, function () { res(null); });
          });
        } catch (e0) { res(null); }
      });
    },
    /* v899 — 카메라 영상 녹화(Blob)를 자체 보관함(영상)에 조용히 저장 — 자동 다운로드(크롬 배너) 0.
       내려받기는 사용자가 보관함에서 [폰에 저장]을 직접 누를 때만. */
    addVideoBlob: function (name, blob, ms, fileName) {
      if (!blob || !blob.size) return null;
      var dur = Math.round((Number(ms) || 0) / 1000);
      if (dur > VIDEO_MAX_SEC + 0.5) { toast('영상은 ' + VIDEO_MAX_SEC + '초까지 보관할 수 있어요 · 나눠서 촬영해 주세요'); return null; }
      var rec = { kind: 'video', name: String(name || '영상 촬영'), bytes: blob.size || 0, mime: blob.type || 'video/webm', ts: now(), event: '현장', dur: dur, thumb: '', blob: blob, source: 'record', note: String(fileName || '').slice(0, 200) };
      putItem(rec, { silent: true });
      return rec;
    },
    simulateUsed: function (bytes) { S.simUsed = Math.max(0, Number(bytes) || 0); renderVault(); return { used: totalDisplayUsed(), warn: warnOn() }; },
    warnSelectOldest: warnSelectOldest,
    saveProfile: saveProfile,
    profilePatch: profilePatch,
    /* v943 (305번) — 카드 아이콘 고르기 시트가 쓰는 아바타 목록(레키 35 · 사람 50) */
    avatars: function () { return PF_ALL_AVATARS.map(function (a) { return { id: a.id, n: a.n, name: a.name || '', rk: !!a.rk, src: a.src }; }); },
    applyScan: applyScan,
    profile: function () { return JSON.parse(JSON.stringify(S.profile)); },
    /* v900 (51·52번) 내 정보 단일 허브 API */
    openJoin: openJoin,
    openHubFlow: hubOpenFlow,
    hubState: hubState,
    hubPickType: hubPickType,
    hubBack: hubBack,
    hubApplyOcr: hubApplyOcr,
    hubSave: hubSave,
    getAutoFill: autoFill,
    talkProfile: talkProfile,
    openAvPhoto: openAvPhoto,
    closeAvPhoto: closeAvPhoto,
    setAvZoom: setAvZoom,
    avSave: avSave,
    pfEdit: function (patch) { if (patch && typeof patch === 'object') { for (var k in patch) S.pfEdit[k] = patch[k]; renderProfile(); } return JSON.parse(JSON.stringify(S.pfEdit)); },
    vehicle: vehicle,
    nightForMinutes: nightForMinutes,
    simNight: function (v) { S.simNight = (v === null || v === undefined) ? null : !!v; S.dimOn = !S.simNight; applyAutoNight(); return { dim: S.dimOn, sim: S.simNight }; },
    scanCam: scanCam,
    reload: reload,
    clearAll: function () { return idbClear().then(function () { S.sel = {}; S.simUsed = 0; return reload(); }); },
    toast: toast
  };

  /* v900 (51·52번) — 내 정보 단일 허브 공개 브리지
     · getAutoFill() — 출동접수 · 동의서 · 견적서 · 청구서 · 세금계산서 1탭 자동 채움
     · avatar · nickname · statusMsg — 레키톡톡방 프로필 연동 데이터 */
  window.__rkHub51 = {
    version: '51',
    state: hubState,
    openJoin: openJoin,
    openFlow: hubOpenFlow,
    openProfile: function () { return openScreen('profile'); },
    pickType: hubPickType,
    back: hubBack,
    applyOcr: hubApplyOcr,
    save: hubSave,
    getAutoFill: autoFill,
    talkProfile: talkProfile,
    openPhoto: openAvPhoto,
    closePhoto: closeAvPhoto,
    setZoom: setAvZoom,
    savePhoto: avSave,
    TYPES: HUB_TYPES
  };
})();
