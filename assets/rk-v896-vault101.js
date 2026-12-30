/*! rk-v896-vault101.js — 4번(101번) 자체 보관함(500MB) + 하단 4탭 + 내 정보 허브
   ───────────────────────────────────────────────────────────────────────────────
   · v898 (#221796·#221807) — 하단 4탭 개편: 위 «카메라 | 로드뷰 | 레키톡» 과 겹치는 채팅·레키로드뷰 탭 제거
   · #rk101Tab   — 하단 4탭 얇은 유리 바 [홈 · 모임 · 보관함 · 내 정보]
       ① 홈       → 홈 처음 화면(열린 보관함·내 정보 화면 닫고 홈으로 · LIFO)
       ② 모임     → 기존 레키톡 가족·모임방 __talk.openTalkBundle('room')
       ③ 보관함   → 자체 보관함 화면(IndexedDB · 500MB)
       ④ 내 정보  → 내 정보 허브(프로필·차량·.vcf·보관함 바로가기)
     홈 7:3(70:30)에서만 보이고 카메라·로드뷰·대화방·자판·100% 확장에선 자동 숨김.
   · v898 (#221779) — 내 정보 프로필 아바타 개편: 선 아이콘 6종 → 탭형 컬러 아바타 15종
       [사람: 남자·여자·어른·아이·기사] [캐릭터: 레키·레키 트럭·레키 후크·레키 불빛·레키 스타] [차량·업무: 견인차·화물차·승용차·정비·안전]
       기존 «내 차 색상» 6색 그라데이션 그대로 · localStorage rk101_profile_v1 저장 · 내부 정산/계좌 정보 0% 유지.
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
  var NIGHT_START = 18 * 60 + 30, NIGHT_END = 6 * 60;  /* 18:30 ~ 06:00 (KST) */

  var KL = { photo: '사진', video: '영상', voice: '음성', doc: '서류' };
  var KINDS = [{ k: 'all', t: '전체' }, { k: 'photo', t: '사진' }, { k: 'video', t: '영상' }, { k: 'voice', t: '음성' }, { k: 'doc', t: '서류' }];
  var DATES = [{ k: 'all', t: '전체 기간' }, { k: 'today', t: '오늘' }, { k: '7d', t: '7일' }, { k: '30d', t: '30일' }];
  var PF_COLORS = ['#0ea5e9', '#2563eb', '#10b981', '#f59e0b', '#ef4444', '#64748b'];
  /* v898 — 탭형 컬러 아바타: 사람 / 캐릭터 / 차량·업무 (각 5종 · 15종) */
  var PF_AVTABS = [
    { k: 'people', t: '사람', items: ['man', 'woman', 'elder', 'kid', 'driver'] },
    { k: 'char', t: '캐릭터', items: ['rekki', 'rekkitruck', 'rekkihook', 'rekkilight', 'rekkistar'] },
    { k: 'work', t: '차량·업무', items: ['tow', 'truck', 'car', 'wrench', 'shield'] }
  ];
  var PF_AVLABEL = {
    man: '남자', woman: '여자', elder: '어른', kid: '아이', driver: '기사',
    rekki: '레키', rekkitruck: '레키 트럭', rekkihook: '레키 후크', rekkilight: '레키 불빛', rekkistar: '레키 스타',
    tow: '견인차', truck: '화물차', car: '승용차', wrench: '정비', shield: '안전'
  };
  var PF_LEGACY = { person: 'man', star: 'rekkistar' };   /* v896 저장값 → v898 아바타 */
  var PF_ICONS = (function () { var a = []; PF_AVTABS.forEach(function (t) { t.items.forEach(function (k) { a.push(k); }); }); return a; })();
  /* 아바타 그림 — 컬러 원 위 흰색 픽토그램 (viewBox 0 0 48 48) */
  var PF_AVSVG = {
    man: '<circle cx="24" cy="17.6" r="8.2" fill="#fff"/><path d="M15.8 15.6c.7-4.8 4-7.6 8.2-7.6s7.5 2.8 8.2 7.6c-2.2-2.3-5-3.4-8.2-3.4s-6 1.1-8.2 3.4z" fill="rgba(10,26,50,.34)"/><path d="M7.2 42.5c.5-8.7 7.4-14.2 16.8-14.2s16.3 5.5 16.8 14.2z" fill="#fff"/>',
    woman: '<path d="M11.6 21.5C11.6 13 16.9 7.2 24 7.2s12.4 5.8 12.4 14.3v9.2c0 2.3-1.8 4.1-4.1 4.1H15.7c-2.3 0-4.1-1.8-4.1-4.1z" fill="rgba(10,26,50,.34)"/><circle cx="24" cy="19" r="7.6" fill="#fff"/><path d="M8.4 42.5c.6-7.9 7-12.8 15.6-12.8s15 4.9 15.6 12.8z" fill="#fff"/>',
    elder: '<circle cx="24" cy="8.4" r="3.4" fill="rgba(10,26,50,.34)"/><circle cx="24" cy="19" r="8" fill="#fff"/><path d="M16 15.8c.6-4.6 3.9-7.2 8-7.2s7.4 2.6 8 7.2c-2.2-2.2-4.9-3.2-8-3.2s-5.8 1-8 3.2z" fill="rgba(10,26,50,.34)"/><circle cx="20.4" cy="19.4" r="3.1" fill="none" stroke="rgba(10,26,50,.55)" stroke-width="1.6"/><circle cx="27.6" cy="19.4" r="3.1" fill="none" stroke="rgba(10,26,50,.55)" stroke-width="1.6"/><path d="M23.5 19.4h1" stroke="rgba(10,26,50,.55)" stroke-width="1.6"/><path d="M7.2 42.5c.5-8.7 7.4-14.2 16.8-14.2s16.3 5.5 16.8 14.2z" fill="#fff"/>',
    kid: '<circle cx="24" cy="20" r="6.8" fill="#fff"/><path d="M17.4 18.4c.8-4.1 3.4-6.4 6.6-6.4s5.8 2.3 6.6 6.4c-1.6-1.6-3.8-2.4-6.6-2.4s-5 .8-6.6 2.4z" fill="rgba(10,26,50,.34)"/><path d="M20.6 10.6c1.2-2.6 5.6-2.6 6.8 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M10.2 42.5c.6-6.8 6-11 13.8-11s13.2 4.2 13.8 11z" fill="#fff"/>',
    driver: '<circle cx="24" cy="19.4" r="7.6" fill="#fff"/><path d="M14.2 16.2c.8-4.8 4.3-8 9.8-8s9 3.2 9.8 8z" fill="rgba(10,26,50,.4)"/><rect x="12.4" y="15.2" width="23.2" height="2.6" rx="1.3" fill="rgba(10,26,50,.5)"/><path d="M7.2 42.5c.5-8.7 7.4-14.2 16.8-14.2s16.3 5.5 16.8 14.2z" fill="#fff"/>',
    rekki: '<rect x="9" y="16" width="30" height="20" rx="8" fill="#fff"/><circle cx="19" cy="24.6" r="3.4" fill="rgba(10,30,60,.78)"/><circle cx="29" cy="24.6" r="3.4" fill="rgba(10,30,60,.78)"/><circle cx="20.2" cy="23.4" r="1.1" fill="#fff"/><circle cx="30.2" cy="23.4" r="1.1" fill="#fff"/><path d="M19 30.2c1.6 1.5 3.4 2.2 5 2.2s3.4-.7 5-2.2" fill="none" stroke="rgba(10,30,60,.78)" stroke-width="2" stroke-linecap="round"/><rect x="19.6" y="10" width="8.8" height="4.2" rx="2.1" fill="#fbbf24"/>',
    rekkitruck: '<rect x="6.6" y="22" width="20.4" height="13" rx="3" fill="#fff"/><path d="M27 25h5.4l5.2 5v5H27z" fill="#fff"/><circle cx="14" cy="37" r="3.4" fill="#fff"/><circle cx="31" cy="37" r="3.4" fill="#fff"/><rect x="11" y="17" width="8.6" height="3.4" rx="1.7" fill="#fbbf24"/><circle cx="13" cy="28" r="1.7" fill="rgba(10,30,60,.72)"/><circle cx="18.6" cy="28" r="1.7" fill="rgba(10,30,60,.72)"/><path d="M13 31.4c1 .8 2.4 1.2 3.4 1.2s2.4-.4 3.4-1.2" fill="none" stroke="rgba(10,30,60,.72)" stroke-width="1.6" stroke-linecap="round"/>',
    rekkihook: '<path d="M29 8v13.5a9 9 0 0 1-18 0v-1.5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/><path d="M11 20l-4.2 4.6L11 29.2l4.2-4.6z" fill="#fff"/><rect x="26" y="5.4" width="9" height="4.4" rx="2.2" fill="#fbbf24"/>',
    rekkilight: '<rect x="10" y="24" width="28" height="9" rx="4.5" fill="#fff"/><path d="M12 19l-5-4.6M24 17v-6M36 19l5-4.6" fill="none" stroke="#fde68a" stroke-width="3.2" stroke-linecap="round"/><circle cx="17" cy="28.5" r="2.6" fill="rgba(10,30,60,.6)"/><circle cx="31" cy="28.5" r="2.6" fill="rgba(10,30,60,.6)"/>',
    rekkistar: '<path d="M24 6.4l5.1 10.4 11.5 1.7-8.3 8.1 2 11.4L24 32.6 13.7 38l2-11.4-8.3-8.1 11.5-1.7z" fill="#fff"/>',
    tow: '<rect x="6" y="24" width="22" height="12" rx="2.6" fill="#fff"/><path d="M28 26h5l5.4 5.4V36H28z" fill="#fff"/><circle cx="13" cy="37.5" r="3.6" fill="#fff"/><circle cx="32" cy="37.5" r="3.6" fill="#fff"/><path d="M9 24l6-8h12l3 5" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 16v6" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/>',
    truck: '<rect x="5" y="19" width="26" height="15" rx="2.6" fill="#fff"/><path d="M31 23h6l5 5.4V34H31z" fill="#fff"/><circle cx="13" cy="36.5" r="3.6" fill="#fff"/><circle cx="33" cy="36.5" r="3.6" fill="#fff"/><rect x="19" y="21.4" width="10" height="2.2" rx="1.1" fill="rgba(10,30,60,.3)"/>',
    car: '<path d="M7 31l2.6-8.2a4 4 0 0 1 3.8-2.8h13.2a4 4 0 0 1 3.1 1.5L33.4 26H37a3 3 0 0 1 3 3v3H7z" fill="#fff"/><circle cx="14.5" cy="34.5" r="4.2" fill="#fff"/><circle cx="31.5" cy="34.5" r="4.2" fill="#fff"/><circle cx="14.5" cy="34.5" r="1.8" fill="rgba(10,30,60,.5)"/><circle cx="31.5" cy="34.5" r="1.8" fill="rgba(10,30,60,.5)"/>',
    wrench: '<path d="M29.4 6.8a10.6 10.6 0 0 0-9.8 14.6L7.4 33.6a4.4 4.4 0 0 0 6.2 6.2l12.2-12.2a10.6 10.6 0 0 0 14.6-9.8l-6 6-5.2-5.2z" fill="#fff"/>',
    shield: '<path d="M24 5.6 10.8 10.8v9.6c0 8 5.4 15 13.2 17.4 7.8-2.4 13.2-9.4 13.2-17.4v-9.6z" fill="#fff"/><path d="m18.8 23.8 3.8 3.8 7-7.4" fill="none" stroke="rgba(10,30,60,.55)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'
  };
  function AV(name) {
    return '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">' + (PF_AVSVG[name] || PF_AVSVG.man) + '</svg>';
  }
  function normIcon(k) {
    k = String(k || '');
    if (PF_ICONS.indexOf(k) >= 0) return k;
    if (PF_LEGACY[k]) return PF_LEGACY[k];
    return 'man';
  }
  function avTabOf(k) {
    for (var i = 0; i < PF_AVTABS.length; i++) if (PF_AVTABS[i].items.indexOf(k) >= 0) return PF_AVTABS[i].k;
    return PF_AVTABS[0].k;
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
    stop: G('<rect x="6.4" y="6.4" width="11.2" height="11.2" rx="2"/>', 2)
  };
  function KIC(k) { return IC[k] || IC.photo; }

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
    hist: { screen: false, detail: false },
    camSeen: {}, camScans: 0, camSaved: 0,
    storage: { quota: 0, usage: 0, ok: false },
    profile: null, pfEdit: null, pfTab: 'people',
    rec: null, recUI: 0,
    simNight: null, dimOn: false,
    lastAct: null, lastToast: '', toastT: 0, holdScreen: false,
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

      /* 내 정보 허브 */
      '<section id="rk101Profile" class="rk101-screen" hidden role="dialog" aria-modal="true" aria-label="내 정보">' +
        '<div class="rk101-sheet">' +
          '<header class="rk101-hd">' +
            '<span class="rk101-hd-ic">' + IC.person + '</span>' +
            '<div class="rk101-hd-tx"><b>내 정보</b><span id="rk101PfSub">비회원 · 이 폰에만 저장</span></div>' +
            '<button type="button" class="rk101-icbtn" id="rk101ProfileX" aria-label="내 정보 닫기">' + IC.x + '</button>' +
          '</header>' +
          '<div class="rk101-pbody">' +
            '<section class="rk101-pcard" aria-label="내 프로필">' +
              '<div class="rk101-pf-top">' +
                '<span class="rk101-pf-av" id="rk101PfAv"></span>' +
                '<div class="rk101-pf-info">' +
                  '<div class="rk101-pf-badges"><div class="rk101-seg" role="group" aria-label="회원 구분">' +
                    '<button type="button" data-badge="guest">비회원</button>' +
                    '<button type="button" data-badge="member">정회원</button>' +
                  '</div></div>' +
                  '<input class="rk101-inp" id="rk101PfNick" type="text" maxlength="24" placeholder="레키톡 닉네임 (예: 목감 렉카 아저씨)" autocomplete="off" aria-label="레키톡 닉네임">' +
                '</div>' +
              '</div>' +
              '<span class="rk101-lbl">프로필 아바타</span>' +
              '<div class="rk101-avtabs" id="rk101PfAvTabs" role="tablist" aria-label="아바타 종류 — 사람 · 캐릭터 · 차량·업무"></div>' +
              '<div class="rk101-ico-pick rk101-avgrid" id="rk101PfIcons" role="group" aria-label="프로필 아바타 고르기"></div>' +
              '<span class="rk101-lbl" style="margin-top:9px">내 차 색상</span>' +
              '<div class="rk101-sw-pick" id="rk101PfColors" role="group" aria-label="차 색상 고르기"></div>' +
            '</section>' +
            '<section class="rk101-pcard" aria-label="내 차량 정보">' +
              '<div class="rk101-pcard-hd">' + IC.car + '<b>내 차량 정보</b><em>출동 · 요금 · 동의서 자동 채움</em></div>' +
              '<div class="rk101-row3">' +
                '<div><span class="rk101-lbl">차종</span><input class="rk101-inp" id="rk101PfCarModel" type="text" maxlength="24" placeholder="예: 렉카 5톤" autocomplete="off" aria-label="차종"></div>' +
                '<div><span class="rk101-lbl">톤수</span><input class="rk101-inp" id="rk101PfCarTon" type="text" inputmode="decimal" maxlength="6" placeholder="예: 5" autocomplete="off" aria-label="톤수"></div>' +
                '<div><span class="rk101-lbl">차량번호</span><input class="rk101-inp" id="rk101PfCarPlate" type="text" maxlength="16" placeholder="예: 12가 3456" autocomplete="off" aria-label="차량번호"></div>' +
              '</div>' +
              '<button type="button" class="rk101-btn is-primary is-wide" id="rk101PfSave">' + IC.save + '<span>내 정보 저장</span></button>' +
              '<p class="rk101-pnote" style="margin-top:7px">저장한 차량 정보는 출동 접수 · 표준요금 계산서 · 동의서 칸에 자동으로 채워져요.</p>' +
            '</section>' +
            '<section class="rk101-pcard" aria-label="연락처 백업과 내 기록">' +
              '<div class="rk101-pcard-hd">' + IC.contacts + '<b>연락처 · 내 기록</b><em>이 폰에만</em></div>' +
              '<div class="rk101-pf-grid2">' +
                '<button type="button" class="rk101-btn" id="rk101PfVcfBk">' + IC.download + '<span>연락처 백업 .vcf</span></button>' +
                '<button type="button" class="rk101-btn" id="rk101PfVcfRs">' + IC.share + '<span>연락처 복원 .vcf</span></button>' +
              '</div>' +
              '<button type="button" class="rk101-vault-link" id="rk101PfVault">' + IC.vault +
                '<span><b>내 기록 모아보기</b><em id="rk101PfVaultSub">자체 보관함 0개 · 0MB / 500MB</em></span>' +
                '<span class="rk101-go" aria-hidden="true">›</span>' +
              '</button>' +
            '</section>' +
            '<p class="rk101-pnote">내 정보 · 차량 정보 · 보관함은 이 폰에만 저장되고 외부로 보내지 않아요.</p>' +
          '</div>' +
        '</div>' +
      '</section>' +

      /* 토스트 · 자동 야간 딤 */
      '<div id="rk101Toast" role="status" aria-live="polite"></div>' +
      '<div id="rk101Dim" aria-hidden="true" hidden></div>';

    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
    try { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); } catch (e0) {}
    S.built = true;
  }

  /* ── 프로필 ─────────────────────────────────────────────────────────────── */
  function pfDefault() { return { nick: '', badge: 'guest', icon: 'man', color: '#0ea5e9', car: { model: '', ton: '', plate: '' }, updatedAt: 0 }; }
  function loadProfile() {
    var p = pfDefault();
    try {
      var j = JSON.parse(localStorage.getItem(PF_KEY) || 'null');
      if (j && typeof j === 'object') {
        p.nick = String(j.nick || '').slice(0, 24);
        p.badge = j.badge === 'member' ? 'member' : 'guest';
        p.icon = normIcon(j.icon);
        p.color = PF_COLORS.indexOf(j.color) >= 0 ? j.color : '#0ea5e9';
        p.car = { model: String((j.car && j.car.model) || '').slice(0, 24), ton: String((j.car && j.car.ton) || '').slice(0, 6), plate: String((j.car && j.car.plate) || '').slice(0, 16) };
        p.updatedAt = Number(j.updatedAt) || 0;
      }
    } catch (e) {}
    S.profile = p; S.pfEdit = JSON.parse(JSON.stringify(p));
    /* 저장된 차량이 있고 출동접수 저장본이 없으면 훅으로 채워 둔다 */
    try {
      if ((p.car.model || p.car.plate) && !localStorage.getItem('rk_ds_car_v1')) writeCarHook(p);
    } catch (e1) {}
  }
  function writeCarHook(p) {
    try {
      var carType = [p.car.model, p.car.ton ? (p.car.ton + '톤') : ''].filter(Boolean).join(' ').trim();
      localStorage.setItem('rk_ds_car_v1', JSON.stringify({ carType: carType, carNo: p.car.plate, ton: p.car.ton }));
      return true;
    } catch (e) { return false; }
  }
  function vehicle() {
    var p = S.profile || pfDefault();
    var text = [p.car.model, p.car.ton ? (p.car.ton + '톤') : '', p.car.plate].filter(Boolean).join(' · ');
    return { model: p.car.model, ton: p.car.ton, plate: p.car.plate, text: text };
  }
  function saveProfile() {
    var p = pfDefault();
    var nickEl = id('rk101PfNick'); var modelEl = id('rk101PfCarModel'); var tonEl = id('rk101PfCarTon'); var plateEl = id('rk101PfCarPlate');
    p.nick = String((nickEl && nickEl.value) || '').trim().slice(0, 24);
    p.badge = (S.pfEdit && S.pfEdit.badge === 'member') ? 'member' : 'guest';
    p.icon = normIcon(S.pfEdit && S.pfEdit.icon);
    p.color = (S.pfEdit && PF_COLORS.indexOf(S.pfEdit.color) >= 0) ? S.pfEdit.color : '#0ea5e9';
    p.car = {
      model: String((modelEl && modelEl.value) || '').trim().slice(0, 24),
      ton: String((tonEl && tonEl.value) || '').trim().slice(0, 6),
      plate: String((plateEl && plateEl.value) || '').trim().slice(0, 16)
    };
    p.updatedAt = now();
    try { localStorage.setItem(PF_KEY, JSON.stringify(p)); } catch (e) { S.errors.push('pf:' + String(e)); }
    S.profile = p; S.pfEdit = JSON.parse(JSON.stringify(p));
    if (p.car.model || p.car.plate) writeCarHook(p);
    S.lastAct = { type: 'profile-save', nick: p.nick, badge: p.badge, car: p.car, at: now() };
    S.events.profiles++;
    toast('내 정보를 저장했어요');
    renderProfile();
    return p;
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
    if (!S.pfTab) S.pfTab = avTabOf(curIcon);
    var av = id('rk101PfAv');
    if (av) {
      av.innerHTML = AV(curIcon);
      av.style.background = 'linear-gradient(145deg, ' + lighten(p.color, .38) + ' 0%, ' + p.color + ' 60%, ' + darken(p.color, .22) + ' 100%)';
      av.setAttribute('data-icon', curIcon);
    }
    var sub = id('rk101PfSub');
    if (sub) sub.textContent = (p.badge === 'member' ? '정회원' : '비회원') + (p.nick ? (' · ' + p.nick) : '') + ' · 이 폰에만 저장';
    qa('#rk101Profile [data-badge]').forEach(function (b) {
      var on = b.getAttribute('data-badge') === p.badge;
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var nick = id('rk101PfNick'); if (nick && document.activeElement !== nick) nick.value = p.nick || '';
    var avt = id('rk101PfAvTabs');
    if (avt) {
      var curTab = S.pfTab || avTabOf(curIcon);
      var tm = '';
      for (var t = 0; t < PF_AVTABS.length; t++) {
        var tb = PF_AVTABS[t], onT = (tb.k === curTab);
        tm += '<button type="button" role="tab" class="rk101-avtab' + (onT ? ' is-on' : '') + '" data-avtab="' + tb.k + '" aria-selected="' + (onT ? 'true' : 'false') + '">' + tb.t + '</button>';
      }
      avt.innerHTML = tm;
    }
    var icons = id('rk101PfIcons');
    if (icons) {
      var curTab2 = S.pfTab || avTabOf(curIcon);
      var group = PF_AVTABS[0];
      for (var g = 0; g < PF_AVTABS.length; g++) if (PF_AVTABS[g].k === curTab2) group = PF_AVTABS[g];
      var im = '';
      for (var i = 0; i < group.items.length; i++) {
        var k = group.items[i], onA = (curIcon === k);
        im += '<button type="button" class="rk101-av-opt' + (onA ? ' is-on' : '') + '" data-icon="' + k + '" aria-label="프로필 아바타 ' + PF_AVLABEL[k] + '" aria-pressed="' + (onA ? 'true' : 'false') + '">' +
          '<span class="rk101-av-circ" style="background:linear-gradient(145deg,' + lighten(p.color, .38) + ' 0%,' + p.color + ' 60%,' + darken(p.color, .22) + ' 100%)">' + AV(k) + '</span>' +
          '<span class="rk101-av-lb">' + PF_AVLABEL[k] + '</span></button>';
      }
      icons.innerHTML = im;
    }
    var cols = id('rk101PfColors');
    if (cols) {
      var cm = '';
      for (var c = 0; c < PF_COLORS.length; c++) cm += '<button type="button" class="rk101-sw' + (p.color === PF_COLORS[c] ? ' is-on' : '') + '" data-color="' + PF_COLORS[c] + '" style="background:' + PF_COLORS[c] + '" aria-label="차 색상 ' + PF_COLORS[c] + '" aria-pressed="' + (p.color === PF_COLORS[c] ? 'true' : 'false') + '"></button>';
      cols.innerHTML = cm;
    }
    var mm = id('rk101PfCarModel'), tn = id('rk101PfCarTon'), pl = id('rk101PfCarPlate');
    if (mm && document.activeElement !== mm) mm.value = p.car.model || '';
    if (tn && document.activeElement !== tn) tn.value = p.car.ton || '';
    if (pl && document.activeElement !== pl) pl.value = p.car.plate || '';
    renderCap();
  }
  function lighten(hex, amt) {
    try {
      var c = hex.replace('#', ''); var r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
      r = Math.round(r + (255 - r) * amt); g = Math.round(g + (255 - g) * amt); b = Math.round(b + (255 - b) * amt);
      return '#' + pad2hex(r) + pad2hex(g) + pad2hex(b);
    } catch (e) { return hex; }
  }
  function darken(hex, amt) {
    try {
      var c = hex.replace('#', ''); var r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
      r = Math.round(r * (1 - amt)); g = Math.round(g * (1 - amt)); b = Math.round(b * (1 - amt));
      return '#' + pad2hex(r) + pad2hex(g) + pad2hex(b);
    } catch (e) { return hex; }
  }
  function pad2hex(n) { var h = Math.max(0, Math.min(255, n)).toString(16); return h.length < 2 ? '0' + h : h; }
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
    if (src && it.thumb) {
      img.src = src; img.hidden = false; if (ph) ph.hidden = true;
    } else if (it.thumb) {
      img.src = it.thumb; img.hidden = false; if (ph) ph.hidden = true;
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
    if (p) p.hidden = (name !== 'profile');
    if (d) d.hidden = true;
    hideAddPop();
    if (name === 'vault') { renderVault(); S.events.vaults++; }
    else if (name === 'profile') { S.pfTab = avTabOf(normIcon(S.pfEdit && S.pfEdit.icon)); renderProfile(); }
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
    S.screen = null; S.detail = null; S.holdScreen = false;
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
    if (S.detail) { S.detail = null; var d0 = id('rk101Detail'); if (d0) d0.hidden = true; if (!fromPop) { histRemove(HIST_DETAIL); } S.hist.detail = false; }
    var was = S.screen;
    hideScreensDom();
    if (!fromPop) { histRemove(HIST_SCREEN); S.hist.screen = false; }
    S.lastAct = { type: 'screen-close', was: was, fromPop: !!fromPop, at: now() };
    return true;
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
      if (h >= (window.innerHeight || 0) * 0.88) return false;   /* 100% 확장 → 자동 숨김 */
    }
    return true;
  }
  function syncBar() {
    var tab = id('rk101Tab'); if (!tab) return;
    var show = barVisible();
    if (tab.hidden === show) tab.hidden = !show;
    H().classList.toggle('rk101-bar-on', show);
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
      var avt = t.closest('[data-avtab]');
      if (avt) { e.preventDefault(); S.pfTab = avt.getAttribute('data-avtab'); renderProfile(); return; }
      var ic = t.closest('[data-icon]');
      if (ic) { e.preventDefault(); S.pfEdit.icon = normIcon(ic.getAttribute('data-icon')); renderProfile(); return; }
      var sw = t.closest('[data-color]');
      if (sw) { e.preventDefault(); S.pfEdit.color = sw.getAttribute('data-color'); renderProfile(); return; }
      if (t.closest('#rk101PfSave')) { e.preventDefault(); saveProfile(); return; }
      if (t.closest('#rk101PfVault')) { e.preventDefault(); openScreen('vault'); return; }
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

    /* Esc — 상세 → 화면 역순 닫기 (다른 레이어보다 먼저) */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || (!S.detail && !S.screen)) return;
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      if (S.detail) closeDetail(false);
      else if (S.screen) closeScreen(false);
    }, true);

    /* 뒤로가기 안전망 — talk-mode rkOnPop 이 못 닫은 stale 상태에서도 LIFO */
    window.addEventListener('popstate', function (e) {
      if (!S.detail && !S.screen) return;
      var st = e && e.state;
      if (st && st.rkTalk && (st.k === HIST_DETAIL || st.k === HIST_SCREEN)) return;   /* 아직 우리 엔트리 · rkOnPop 이 pop */
      if (S.detail) { detailFromPop(); if (S.hist.detail) histRemove(HIST_DETAIL); S.hist.detail = false; }
      else if (S.screen) { if (S.hist.screen) { S.hist.screen = false; } screenFromPop(); }
    });
  }

  /* ── 주기 동기화 ────────────────────────────────────────────────────────── */
  function tick() {
    try { syncBar(); } catch (e0) {}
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
        open: S.screen === 'profile', badge: S.pfEdit ? S.pfEdit.badge : '', icon: S.pfEdit ? S.pfEdit.icon : '', color: S.pfEdit ? S.pfEdit.color : '',
        nick: (id('rk101PfNick') || {}).value || '', model: (id('rk101PfCarModel') || {}).value || '', ton: (id('rk101PfCarTon') || {}).value || '', plate: (id('rk101PfCarPlate') || {}).value || '',
        saved: S.profile ? { nick: S.profile.nick, badge: S.profile.badge, icon: S.profile.icon, color: S.profile.color, car: S.profile.car, updatedAt: S.profile.updatedAt } : null,
        sub: (id('rk101PfSub') || {}).textContent || '',
        vaultSub: (id('rk101PfVaultSub') || {}).textContent || '',
        hook: (function () { try { return JSON.parse(localStorage.getItem('rk_ds_car_v1') || 'null'); } catch (e) { return null; } })(),
        icons: qa('#rk101PfIcons .rk101-av-opt').length, colors: qa('#rk101PfColors .rk101-sw').length,
        avTab: S.pfTab || '', avTabs: qa('#rk101PfAvTabs .rk101-avtab').length, avTotal: PF_ICONS.length,
        avGroups: PF_AVTABS.map(function (x) { return { k: x.k, t: x.t, n: x.items.length }; }),
        avShown: qa('#rk101PfIcons .rk101-av-opt').map(function (b) { return b.getAttribute('data-icon'); })
      },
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
    closeDetail: function () { return closeDetail(false); },
    tab: tabClick,
    filter: function (kind, event, date) { if (kind != null) S.filter.kind = kind; if (event != null) S.filter.event = event; if (date != null) S.filter.date = date; renderVault(); return JSON.parse(JSON.stringify(S.filter)); },
    select: toggleSel,
    clearSel: function () { S.sel = {}; renderVault(); return true; },
    openDetail: openDetail,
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
    profile: function () { return JSON.parse(JSON.stringify(S.profile)); },
    pfEdit: function (patch) { if (patch && typeof patch === 'object') { for (var k in patch) S.pfEdit[k] = patch[k]; renderProfile(); } return JSON.parse(JSON.stringify(S.pfEdit)); },
    vehicle: vehicle,
    nightForMinutes: nightForMinutes,
    simNight: function (v) { S.simNight = (v === null || v === undefined) ? null : !!v; S.dimOn = !S.simNight; applyAutoNight(); return { dim: S.dimOn, sim: S.simNight }; },
    scanCam: scanCam,
    reload: reload,
    clearAll: function () { return idbClear().then(function () { S.sel = {}; S.simUsed = 0; return reload(); }); },
    toast: toast
  };
})();
