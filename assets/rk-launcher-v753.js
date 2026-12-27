/* ══════════════════════════════════════════════════════════════════════════
   v753 — 🎨 유리 폴더 · 부채꼴 · 멀티 3스타일 대문 + One UI식 바탕/서랍 편집
   사장님 지시(2026-12-17):
     "3개다 스타일이 다르니깐 사용자 구성에 쓰도록 3개다 접목"
     "배경화면 꾸미듯" · "폰하고 똑같이 만들어서 필요한것만 메인 바탕에 깔도록"
     "수백개 앱 있어도 골라쓰게" · "서랍 빈곳엔 50개 채울꺼니깐" · "관리자 4984이건 잠금"
   · 3스타일 : 유리 폴더형 / 레키 TV·부채꼴형 / 멀티 모니터형(기존 대문 그대로)
   · 편집    : 아이콘·폴더 모으기·나누기·이름·순서·바탕에서 빼기·앱 전체에서 꺼내기·초기화
   · 배경    : 화이트 글래스 / 스카이블루 / 다크 션팅 / 내 폰 갤러리 사진 / 초기화
   · 서랍    : 4열 컬러 입체 아이콘 53개 + 즉시 검색 + ＋ 바탕에 꺼내기
   · 잠금    : 20 관리자·전국 관제는 어디에 있든 4984 PIN(rkPinAsk)을 거쳐야 열린다
   · 보완    : 20번 상세 화면 [전화] 단추 숨김 · 20개 바로 가기를 컬러 입체 타일로
   이모지 금지 — 그림문자는 앱의 SVG(#rk-ico-sprite)만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkLauncher753) return;
  window.__rkLauncher753 = 1;

  var KEY = 'rk_launcher_v753';
  var STYLE_KEYS = ['folders', 'fan', 'multi'];
  var WP_KEYS = ['white', 'sky', 'dark', 'photo'];

  /* ── 0. 작은 도우미 ─────────────────────────────────────────────────── */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function svgIco(id) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#' + id + '"/></svg>';
  }
  function sPlus() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'; }
  function sMinus() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>'; }
  function sX() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>'; }
  function sCheck() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7"/></svg>'; }
  function sLeft() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5 8 12l6.5 7"/></svg>'; }
  function sRight() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 5 16 12l-6.5 7"/></svg>'; }
  function sLock() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.4"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/></svg>'; }
  function sGrid() { return '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>'; }
  function sSearch() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.2"/><path d="m16 16 4.4 4.4"/></svg>'; }
  function sPhone() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21.5 16.6v2.7a1.9 1.9 0 0 1-2.1 1.9 18.6 18.6 0 0 1-8.1-2.9 18.3 18.3 0 0 1-5.6-5.6A18.6 18.6 0 0 1 2.8 4.5 1.9 1.9 0 0 1 4.7 2.4h2.7a1.9 1.9 0 0 1 1.9 1.6c.1 1 .4 1.9.7 2.8a1.9 1.9 0 0 1-.4 2L8.4 10a15 15 0 0 0 5.6 5.6l1.2-1.2a1.9 1.9 0 0 1 2-.4c.9.3 1.8.6 2.8.7a1.9 1.9 0 0 1 1.5 1.9z"/></svg>'; }
  function sFolder() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.2a2 2 0 0 1 2-2h4l2 2.3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg>'; }
  function sTv() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="12" rx="2.4"/><path d="M8 21h8M12 17v4"/></svg>'; }
  function sMonitor() { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4.5" width="18" height="12" rx="2.2"/><path d="M8 20h8M12 16.5V20"/></svg>'; }

  function toast(m) {
    try { var t = $('rkla-toast'); if (!t) return; t.textContent = m; t.classList.add('on'); clearTimeout(toast._t); toast._t = setTimeout(function () { t.classList.remove('on'); }, 2200); } catch (e) {}
  }

  /* ── 1. 앱 목록(53개) — 컬러 입체 아이콘 + 검색 키워드 + 실행 ───────────── */
  /* detail: 기존 20개 메뉴 안내 화면(menu-v610 ITEMS) 번호. 있으면 안내 화면(영상·설명·바로 실행)을 연다. */
  var RAW = [
    /* ── 20개 메뉴 (menu-v610 ITEMS 0~19 와 같은 순서) ── */
    { id: 'cctv', no: '01', label: 'CCTV', name: '고속도로 CCTV', ico: 'i-cctv', g: ['#38bdf8', '#1d4ed8'], kw: 'cctv 도로 교통 고속도로 실시간 카메라', detail: 0 },
    { id: 'fee', no: '02', label: '요금계산', name: '표준요금 계산', ico: 'i-calc', g: ['#fb923c', '#ea580c'], kw: '요금 계산 견인 구난 표준 국토부 요금표', detail: 1 },
    { id: 'cam', no: '03', label: '카메라', name: 'AI 카메라 판독', ico: 'i-camera', g: ['#c084fc', '#7c3aed'], kw: '카메라 판독 사진 촬영 ai 차종 특장 분석', detail: 2 },
    { id: 'talk', no: '04', label: '레키', name: '레키 상담', ico: 'i-mic', g: ['#60a5fa', '#2563eb'], kw: '레키 상담 음성 대화 ai 질문 3d', detail: 3 },
    { id: 'carreg', no: '05', label: '내차등록', name: '내 차 등록', ico: 'i-car', g: ['#34d399', '#059669'], kw: '내차 등록 번호판 차량등록 차량', detail: 4 },
    { id: 'carinfo', no: '06', label: '내차정보', name: '내 차 정보', ico: 'i-truck-check', g: ['#2dd4bf', '#0d9488'], kw: '내차 정보 정비 폐차 보험', detail: 5 },
    { id: 'reg', no: '07', label: '업체등록', name: '업체·고객 등록', ico: 'i-shop', g: ['#f472b6', '#db2777'], kw: '업체 등록 무료입점 입점 회원 고객', detail: 6 },
    { id: 'search', no: '08', label: '업체검색', name: '업체 검색', ico: 'i-search', g: ['#facc15', '#d97706'], kw: '업체 검색 주변 공업사 정비소 렉카', detail: 7 },
    { id: 'erp', no: '09', label: '물류ERS', name: '법인·물류 ERS', ico: 'i-erp', g: ['#818cf8', '#4f46e5'], kw: '물류 ers 법인 관제 erp 기사', detail: 8 },
    { id: 'meet', no: '10', label: '물류관제', name: '물류 관제', ico: 'i-fleet-map', g: ['#38bdf8', '#0369a1'], kw: '물류 관제 배차 전국 지도 상황', detail: 9 },
    { id: 'grp', no: '11', label: '가족모임', name: '가족·모임방', ico: 'i-family', g: ['#a78bfa', '#6d28d9'], kw: '가족 모임방 그룹 채팅 위치 공유', detail: 10 },
    { id: 'now', no: '12', label: '위치', name: '실시간 위치', ico: 'i-pin', g: ['#fb7185', '#e11d48'], kw: '실시간 위치 주소 지도 내위치 현재', detail: 11 },
    { id: 'docs', no: '13', label: '문서', name: '만능 문서·동의서', ico: 'i-clipboard', g: ['#fbbf24', '#b45309'], kw: '문서 동의서 계산서 서류 작성 확인서', detail: 12 },
    { id: 'tax', no: '14', label: '세금계산', name: '세금계산서', ico: 'i-receipt', g: ['#4ade80', '#15803d'], kw: '세금계산서 홈택스 부가세 계산', detail: 13 },
    { id: 'card', no: '15', label: '명함', name: '명함 저장', ico: 'i-contacts', g: ['#fda4af', '#be123c'], kw: '명함 저장 연락처 vcf 주소록', detail: 14 },
    { id: 'search2', no: '16', label: '유튜브', name: '유튜브·네이버 검색', ico: 'i-play', g: ['#f87171', '#dc2626'], kw: '유튜브 네이버 검색 영상', detail: 15 },
    { id: 'call', no: '17', label: '전화', name: '전화·비상콜', ico: 'i-phone', g: ['#fb923c', '#c2410c'], kw: '전화 비상콜 1599-4984 긴급 상황실', detail: 16 },
    { id: 'life', no: '18', label: '생활기상', name: '생활·기상 정보', ico: 'i-cloud', g: ['#7dd3fc', '#0284c7'], kw: '생활 기상 날씨 미세먼지 노면 안개', detail: 17 },
    { id: 'faq', no: '19', label: '이용안내', name: '이용안내·FAQ', ico: 'i-faq', g: ['#fde047', '#ca8a04'], kw: '이용안내 faq 사용법 도움말 설명서', detail: 18 },
    { id: 'bill', no: '20', label: '관리자', name: '개선·피드백 관리 · 라이드청구', ico: 'i-wrench', g: ['#94a3b8', '#334155'], kw: '관리자 4984 청구 정산 피드백 개선 라이드', detail: 19, lock: 1 },

    /* ── 새 기능 4종 ── */
    { id: 'shorts', no: '', label: '숏폼', name: '레키 숏폼', ico: 'i-play', g: ['#f472b6', '#be185d'], kw: '숏폼 틱톡 쇼츠 영상 레키 숏폼', run: function () { return window.rkShortsOpen ? window.rkShortsOpen({}) : false; } },
    { id: 'messenger', no: '', label: '메신저', name: '레키 메신저', ico: 'i-chat', g: ['#fbbf24', '#d97706'], kw: '메신저 채팅 톡 대화방 레키 메신저', run: function () { return window.rkMsgOpen ? window.rkMsgOpen() : false; } },
    { id: 'karaoke', no: '', label: '노래방', name: '레키 노래방', ico: 'i-music', g: ['#c084fc', '#7e22ce'], kw: '노래방 노래 mr 반주 마이크 방송', run: function () { return window.rkKaraokeOpen ? window.rkKaraokeOpen({}) : false; } },
    { id: 'lifeconv', no: '', label: '생활편의', name: '생활편의 통합', ico: 'i-home', g: ['#4ade80', '#16a34a'], kw: '생활편의 운전 차량 주부 생활 매장 편의', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({}) : false; } },

    /* ── 20개 메뉴에 딸린 추가 화면 (menu ITEMS 20~27) ── */
    { id: 'naver', no: '16', label: '네이버', name: '네이버 검색', ico: 'i-globe', g: ['#4ade80', '#15803d'], kw: '네이버 검색 업체 정보', detail: 20 },
    { id: 'yt', no: '16', label: '유튜브보기', name: '유튜브 바로보기', ico: 'i-film', g: ['#f87171', '#b91c1c'], kw: '유튜브 바로보기 현장 영상', detail: 21 },
    { id: 'consent', no: '13', label: '구난동의서', name: '구난 동의서', ico: 'i-pen', g: ['#fbbf24', '#d97706'], kw: '구난 동의서 서명 현장', detail: 22 },
    { id: 'docsbox', no: '13', label: '문서함', name: '만능 문서함', ico: 'i-folder', g: ['#f59e0b', '#b45309'], kw: '문서함 서류 보관함 보관', detail: 23 },
    { id: 'sos', no: '17', label: '비상콜', name: '긴급 비상콜', ico: 'i-siren', g: ['#ef4444', '#991b1b'], kw: '긴급 비상콜 비상 사고 화재', detail: 24 },
    { id: 'obs', no: '10', label: '관제상황실', name: '전국 관제 상황실', ico: 'i-shield-map', g: ['#64748b', '#1e293b'], kw: '전국 관제 상황실 관리자 시도 배차', detail: 25, lock: 1 },
    { id: 'pub', no: '10', label: '공개관제', name: '공개 라이브 전국관제', ico: 'i-shield-map', g: ['#38bdf8', '#0e7490'], kw: '공개 관제 전국 지도 실시간 렉카 기사 관리자 4984 외국인 영어 관제', run: function () { return window.rkPublicOpen ? window.rkPublicOpen({}) : false; } },
    { id: 'promo', no: '07', label: '광고제휴', name: '광고·제휴 안내', ico: 'i-mega', g: ['#fb923c', '#9a3412'], kw: '광고 제휴 무료 입점 문의', detail: 26 },
    { id: 'radio', no: '', label: '라디오', name: '라디오·음악', ico: 'i-radio', g: ['#fb7185', '#9f1239'], kw: '라디오 음악 방송 운전', detail: 27 },

    /* ── 생활편의 14가지 (rkLifeFeature) ── */
    { id: 'lf_proof', label: '사고증빙', name: '접촉사고 5초 증빙', ico: 'i-shield-lock', g: ['#34d399', '#0f766e'], kw: '접촉사고 증빙 사진 pdf 5초', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'proof' }) : false; } },
    { id: 'lf_sleep', label: '졸음퀴즈', name: '졸음운전 방지 레키 퀴즈', ico: 'i-sparkle', g: ['#60a5fa', '#1d4ed8'], kw: '졸음운전 퀴즈 끝말잇기 휴게소', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'sleep' }) : false; } },
    { id: 'lf_ledger', label: '차 가계부', name: '영수증 내 차 가계부', ico: 'i-receipt', g: ['#fbbf24', '#b45309'], kw: '영수증 가계부 주유 기름값 정비', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'ledger' }) : false; } },
    { id: 'lf_sos', label: '응급키트', name: '사고·방전 15초 응급키트', ico: 'i-siren', g: ['#fb7185', '#be123c'], kw: '응급키트 방전 사고 보험사 긴급출동', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'sos' }) : false; } },
    { id: 'lf_ripoff', label: '견적체크', name: '정비 견적서 바가지 체크', ico: 'i-wrench', g: ['#a78bfa', '#5b21b6'], kw: '정비 견적 바가지 시세 체크', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'ripoff' }) : false; } },
    { id: 'lf_inspect', label: '검사일', name: '자동차 검사일·리콜·과태료', ico: 'i-truck-check', g: ['#2dd4bf', '#0d9488'], kw: '자동차 검사 리콜 과태료 검사일', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'inspect' }) : false; } },
    { id: 'lf_pillar', label: '주차메모', name: '지하주차장 기둥 사진 메모', ico: 'i-pin', g: ['#f472b6', '#9d174d'], kw: '주차장 기둥 위치 메모 지하', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'pillar' }) : false; } },
    { id: 'lf_dinner', label: '저녁메뉴', name: '냉장고·영수증 → 저녁 메뉴', ico: 'i-shop', g: ['#fb923c', '#c2410c'], kw: '저녁 메뉴 요리 레시피 냉장고', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'dinner' }) : false; } },
    { id: 'lf_medicine', label: '약읽기', name: '약 봉투·설명서 큰 글씨', ico: 'i-doc', g: ['#4ade80', '#15803d'], kw: '약 봉투 복용법 큰 글씨 설명서', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'medicine' }) : false; } },
    { id: 'lf_school', label: '가정통신문', name: '가정통신문 3초 요약', ico: 'i-note', g: ['#facc15', '#a16207'], kw: '가정통신문 요약 준비물 마감일', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'school' }) : false; } },
    { id: 'lf_translate', label: '번역', name: '메뉴판·표지판 1초 번역', ico: 'i-globe', g: ['#38bdf8', '#1d4ed8'], kw: '번역 메뉴판 표지판 외국어', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'translate' }) : false; } },
    { id: 'lf_roulette', label: '룰렛', name: '오늘 뭐 먹지 룰렛·밸런스', ico: 'i-sparkle', g: ['#c084fc', '#7e22ce'], kw: '룰렛 밸런스 게임 메뉴', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'roulette' }) : false; } },
    { id: 'lf_contract', label: '계약체크', name: '계약서·고지서 3초 체크', ico: 'i-doc-up', g: ['#94a3b8', '#475569'], kw: '계약서 고지서 체크 청구 납부', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'contract' }) : false; } },
    { id: 'lf_biz', label: '사장홍보', name: '사장님 홍보 문구·마감 장부', ico: 'i-mega', g: ['#f472b6', '#be185d'], kw: '사장 홍보 문구 장부 매장 마감', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'biz' }) : false; } },

    /* ── 바로가기 · 채널 (확장 슬롯) ── */
    { id: 'tv', label: '레키 TV', name: '손안의 TV', ico: 'i-film', g: ['#38bdf8', '#4f46e5'], kw: '레키 tv 손안의 티비 채널 방송', run: function () { try { if (window.rkTvOpen && window.rkTvOpen('youtube')) return true; } catch (e) {} return window.rkVsOpen ? window.rkVsOpen() : false; } },
    { id: 'guidevideo', label: '안내영상', name: '메뉴 안내 영상', ico: 'i-play', g: ['#0ea5e9', '#075985'], kw: '안내영상 사용법 동영상 가이드', run: function () { try { if (window.openGuideSheet && window.openGuideSheet('video')) return true; } catch (e) {} return window.rkGuideOpenTv ? window.rkGuideOpenTv() : false; } },
    { id: 'site', label: '홈페이지', name: '렉카연대 홈페이지', ico: 'i-globe', g: ['#22d3ee', '#0369a1'], kw: '홈페이지 렉카연대 소개 사이트', run: function () { try { window.open('https://mokis6440-hue.github.io/', '_blank', 'noopener'); return true; } catch (e) { return false; } } },
    { id: 'blog', label: '블로그', name: '렉카연대 블로그', ico: 'i-note', g: ['#4ade80', '#047857'], kw: '블로그 네이버 자동차구조대', run: function () { try { window.open('https://blog.naver.com/mokis4984', '_blank', 'noopener'); return true; } catch (e) { return false; } } },
    { id: 'navi', label: '내비', name: '길찾기 내비', ico: 'i-nav', g: ['#f59e0b', '#b45309'], kw: '내비 길찾기 네비 지도 목적지', run: function () { return window.openNaviSheet ? window.openNaviSheet() : false; } },
    { id: 'tel1599', label: '1599-4984', name: '대표번호 전화', ico: 'i-phone', g: ['#f97316', '#9a3412'], kw: '전화 대표번호 1599-4984 콜', run: function () { try { location.href = 'tel:15994984'; return true; } catch (e) { return false; } } },
    { id: 'sms1599', label: '문자문의', name: '대표번호 문자', ico: 'i-send', g: ['#a855f7', '#6b21a8'], kw: '문자 sms 문의 1599-4984', run: function () { try { location.href = 'sms:15994984'; return true; } catch (e) { return false; } } },

    /* ── v763 확정 추가 5종(사장님: "다넣어 다필요한걸") ── */
    { id: 'fuel', label: '주유·충전소', name: '최저가 주유·충전소', ico: 'i-fuel', g: ['#fbbf24', '#d97706'], kw: '주유소 충전소 기름값 유가 전기차 최저가 휘발유 경유', run: function () { try { if (window.rkTvOpen && window.rkTvOpen('wx')) return true; } catch (e0) {} return window.openShopSearch ? window.openShopSearch('주유소') : (window.rkVsOpen ? window.rkVsOpen() : false); } },
    { id: 'parking', label: '주차장', name: '공영·무료 주차장', ico: 'i-pin', g: ['#38bdf8', '#1d4ed8'], kw: '주차장 공영 무료 주차 주변 파킹', run: function () { try { if (window.openShopSearch && window.openShopSearch('주차장')) return true; } catch (e0) {} try { if (window.rkTvOpen && window.rkTvOpen('naver')) return true; } catch (e1) {} return window.rkNowOpen ? window.rkNowOpen() : false; } },
    { id: 'consum', label: '소모품·검사일', name: '소모품·검사일 D-day', ico: 'i-truck-check', g: ['#4ade80', '#15803d'], kw: '엔진오일 타이어 소모품 정기검사 검사일 리콜 dday', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'inspect' }) : false; } },
    { id: 'roadwarn', label: '도로주의보', name: '도로 주의보 — 사고·공사·결빙', ico: 'i-cloud', g: ['#fb7185', '#be123c'], kw: '도로 주의보 사고 공사 결빙 정체 노면 안개 cctv', run: function () { try { if (window.rkCctvOpen && window.rkCctvOpen({})) return true; } catch (e0) {} try { if (window.rkTvOpen && window.rkTvOpen('wx')) return true; } catch (e1) {} return window.rkVsOpen ? window.rkVsOpen() : false; } },
    { id: 'luck', label: '운전운세', name: '운전 운세·오늘의 상식', ico: 'i-sparkle', g: ['#c084fc', '#7e22ce'], kw: '운세 운전 상식 안전운전 오늘 레키 팁', run: function () { return window.rkVsOpen ? window.rkVsOpen() : false; } },

    /* ── v763 확정 추가 5종(사장님: "ㅇㅋ") ── */
    { id: 'stampcam', label: '증거카메라', name: '사고증거 타임스탬프 카메라', ico: 'i-shield-lock', g: ['#0ea5e9', '#0369a1'], kw: '사고 증거 타임스탬프 카메라 날짜 시각 gps 주소 각인', run: function () { return window.rkCamOpen ? window.rkCamOpen('photo') : (window.rkLifeOpen ? window.rkLifeOpen({ feature: 'proof' }) : false); } },
    { id: 'reststop', label: '휴게소·쉼터', name: '고속도로 휴게소·졸음쉼터', ico: 'i-map', g: ['#22c55e', '#15803d'], kw: '휴게소 졸음쉼터 고속도로 안내 휴식', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'sleep' }) : false; } },
    { id: 'insurnote', label: '보험·연락처', name: '내 보험사·비상연락처 수첩', ico: 'i-phone', g: ['#f472b6', '#be185d'], kw: '보험사 비상 연락처 수첩 원터치 긴급', run: function () { return window.rkEmergencyOpen ? window.rkEmergencyOpen() : (window.openCallAsk ? window.openCallAsk({ preventDefault: function () {} }) : false); } },
    { id: 'wash', label: '세차지수', name: '오늘 세차해도 될까?', ico: 'i-cloud', g: ['#60a5fa', '#2563eb'], kw: '세차 비 예보 미세먼지 날씨 세차지수 3일', run: function () { try { if (window.rkTvOpen && window.rkTvOpen('wx')) return true; } catch (e0) {} return window.rkVsOpen ? window.rkVsOpen() : false; } },
    { id: 'carledger', label: '차 가계부', name: '내 차 주유·정비 가계부', ico: 'i-receipt', g: ['#f59e0b', '#b45309'], kw: '주유 정비 가계부 영수증 기름값 관리', run: function () { return window.rkLifeOpen ? window.rkLifeOpen({ feature: 'ledger' }) : false; } }
  ];

  var LIST = [];
  var APP = {};
  (function () {
    for (var i = 0; i < RAW.length; i++) {
      var a = RAW[i];
      a.cat = a.lock ? 'lock' : (a.detail != null && a.detail < 20 ? 'menu' : (a.id.indexOf('lf_') === 0 ? 'life' : 'extra'));
      a.hay = (a.label + ' ' + a.name + ' ' + (a.kw || '')).toLowerCase();
      LIST.push(a); APP[a.id] = a;
    }
  })();
  var CORE20 = LIST.slice(0, 20);   /* menu-v610 ITEMS 0~19 순서와 1:1 */

  /* ── 2. 기본 배치 ─────────────────────────────────────────────────────── */
  function defaultState() {
    return {
      style: 'folders',
      wp: 'white',
      photo: '',
      folders: [
        { id: 'f1', name: '출동·CCTV', items: ['call', 'now', 'meet', 'grp'] },
        { id: 'f2', name: '만능·서류', items: ['cam', 'fee', 'docs', 'tax'] },
        { id: 'f3', name: '방송·정보', items: ['karaoke', 'card', 'search2', 'faq'] },
        { id: 'f4', name: '생활·내차', items: ['lifeconv', 'life', 'carreg', 'carinfo'] },
        { id: 'f5', name: '업체·관리', items: ['reg', 'search', 'erp', 'radio'] }
      ],
      home: [
        { t: 'app', id: 'talk' }, { t: 'app', id: 'cctv' }, { t: 'app', id: 'shorts' }, { t: 'app', id: 'messenger' },
        { t: 'folder', id: 'f1' }, { t: 'folder', id: 'f2' }, { t: 'folder', id: 'f3' }, { t: 'folder', id: 'f4' }, { t: 'folder', id: 'f5' }
      ]
    };
  }
  var S = null;
  function normalize(o) {
    var d = defaultState();
    if (!o || typeof o !== 'object') return d;
    var out = { style: STYLE_KEYS.indexOf(o.style) >= 0 ? o.style : d.style, wp: WP_KEYS.indexOf(o.wp) >= 0 ? o.wp : d.wp, photo: typeof o.photo === 'string' ? o.photo : '', folders: [], home: [] };
    var fmap = {};
    if (Array.isArray(o.folders)) {
      for (var i = 0; i < o.folders.length; i++) {
        var f = o.folders[i]; if (!f || typeof f.id !== 'string' || fmap[f.id]) continue;
        var items = [];
        if (Array.isArray(f.items)) for (var j = 0; j < f.items.length; j++) if (APP[f.items[j]] && items.indexOf(f.items[j]) < 0) items.push(f.items[j]);
        var nf = { id: f.id, name: String(f.name == null ? '폴더' : f.name).slice(0, 24) || '폴더', items: items };
        out.folders.push(nf); fmap[nf.id] = 1;
      }
    }
    if (Array.isArray(o.home)) {
      for (var h = 0; h < o.home.length; h++) {
        var e = o.home[h]; if (!e) continue;
        if (e.t === 'app' && APP[e.id]) out.home.push({ t: 'app', id: e.id });
        else if (e.t === 'folder' && fmap[e.id]) out.home.push({ t: 'folder', id: e.id });
      }
    }
    if (!out.folders.length && !out.home.length) return d;   /* 깨진 저장값이면 기본으로 */
    return out;
  }
  function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return defaultState();
      return normalize(JSON.parse(raw));
    } catch (e) { return defaultState(); }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
    catch (e) { toast('저장 공간이 부족해 저장하지 못했습니다'); return false; }
  }
  function fid() { return 'f' + Date.now().toString(36) + Math.floor(Math.random() * 900 + 100).toString(36); }
  function folderOf(id) { for (var i = 0; i < S.folders.length; i++) if (S.folders[i].id === id) return S.folders[i]; return null; }
  function onHomeOf(appId) {
    for (var i = 0; i < S.home.length; i++) {
      var e = S.home[i];
      if (e.t === 'app' && e.id === appId) return { kind: 'app', i: i };
      if (e.t === 'folder') { var f = folderOf(e.id); if (f && f.items.indexOf(appId) >= 0) return { kind: 'folder', i: i, fid: e.id }; }
    }
    return null;
  }
  function homeCount() {
    var n = 0;
    for (var i = 0; i < S.home.length; i++) { var e = S.home[i]; if (e.t === 'app') n++; else { var f = folderOf(e.id); if (f) n += f.items.length; } }
    return n;
  }

  /* ── 3. 상태(화면 전용) ─────────────────────────────────────────────── */
  var S_UI = {
    edit: false,            /* 바탕 편집 모드 */
    sel: null,              /* {t:'app', id} 선택 */
    addMode: false,         /* 서랍: ＋ 추가 모드 */
    q: '',                  /* 서랍 검색어 */
    heroIx: 0,              /* 포트폴리오 무대 가운데 카드 */
    fanOff: 0,
    fp: null,               /* {id, edit, sel, picker, pickQ, move, rename} 폴더 팝업 */
    panel: false,
    styleSheet: false,
    booted: false
  };
  var origGateShow = null, origGateHide = null;
  var heroTimer = 0;
  var gateWatch = null;

  /* ── 4. DOM 뼈대 ────────────────────────────────────────────────────── */
  var R_HOME, R_DRAWER, R_FOLDER, R_PANEL, R_SS, R_FAB, R_CTX, R_TOAST;
  var built = false;
  var fpLpAt = 0;              /* v775 — 폴더 안 아이콘을 길게 눌러 전체화면으로 연 직후의 톡을 삼키기 위한 시각 */

  function build() {
    if (built) return;
    built = true;

    R_HOME = document.createElement('section');
    R_HOME.id = 'rkla';
    R_HOME.hidden = true;
    R_HOME.setAttribute('aria-label', '렉카연대 24시 홈');
    document.body.appendChild(R_HOME);

    R_DRAWER = document.createElement('section');
    R_DRAWER.id = 'rkla-drawer';
    R_DRAWER.hidden = true;
    R_DRAWER.setAttribute('role', 'dialog');
    R_DRAWER.setAttribute('aria-modal', 'true');
    R_DRAWER.setAttribute('aria-label', '앱 전체 서랍');
    document.body.appendChild(R_DRAWER);

    R_FOLDER = document.createElement('div');
    R_FOLDER.id = 'rkla-folder';
    R_FOLDER.hidden = true;
    document.body.appendChild(R_FOLDER);

    R_PANEL = document.createElement('div');
    R_PANEL.id = 'rkla-panel';
    R_PANEL.hidden = true;
    document.body.appendChild(R_PANEL);

    R_SS = document.createElement('div');
    R_SS.id = 'rkla-stylesheet';
    R_SS.hidden = true;
    document.body.appendChild(R_SS);

    R_FAB = document.createElement('button');
    R_FAB.id = 'rkla-fab';
    R_FAB.type = 'button';
    R_FAB.hidden = true;
    R_FAB.textContent = '구성';
    R_FAB.setAttribute('aria-label', '화면 구성 고르기 — 유리 폴더형 · 레키 TV 부채꼴형 · 멀티 모니터형');
    document.body.appendChild(R_FAB);

    R_CTX = document.createElement('div');
    R_CTX.id = 'rkla-ctx';
    R_CTX.hidden = true;
    document.body.appendChild(R_CTX);

    R_TOAST = document.createElement('div');
    R_TOAST.id = 'rkla-toast';
    R_TOAST.setAttribute('role', 'status');
    document.body.appendChild(R_TOAST);

    /* 이벤트 — 바탕·서랍·폴더·패널·시트 (위임) */
    R_HOME.addEventListener('click', onHomeClick);
    R_DRAWER.addEventListener('click', onDrawerClick);
    R_DRAWER.addEventListener('input', onDrawerInput);
    R_FOLDER.addEventListener('click', onFolderClick);
    R_FOLDER.addEventListener('input', onFolderInput);
    R_PANEL.addEventListener('click', onPanelClick);
    R_PANEL.addEventListener('change', onPanelChange);
    R_SS.addEventListener('click', onSheetClick);
    R_FAB.addEventListener('click', function () { openSheet(); });
    R_CTX.addEventListener('click', onCtxClick);

    /* 길게 누르면 편집 모드(One UI식) — 0.45초 */
    var lpT = 0, lpEl = null;
    R_HOME.addEventListener('pointerdown', function (ev) {
      var t = ev.target; if (!t || !t.closest) return;
      var item = t.closest('#rkla .rkla-item');
      if (!item || S_UI.edit) return;
      lpEl = item;
      clearTimeout(lpT);
      lpT = setTimeout(function () {
        var id = lpEl && lpEl.getAttribute('data-id');
        if (lpEl && id && lpEl.getAttribute('data-kind') === 'app') { enterEdit(id); toast('편집 모드 — 아이콘을 옮기거나 뺄 수 있어요'); }
        else if (lpEl && id && lpEl.getAttribute('data-kind') === 'folder') { enterEdit(); openFolder(id, true); }
        lpT = 0;
      }, 450);
    }, { passive: true });
    ['pointerup', 'pointercancel', 'pointerleave', 'scroll'].forEach(function (nm) {
      R_HOME.addEventListener(nm, function () { if (lpT) { clearTimeout(lpT); lpT = 0; } }, { passive: true });
    });

    /* v775(사장님 지시) — 폴더 안 아이콘을 길게 누르면(0.46초) 3단계 거치지 않고 바로 전체화면.
       편집 중에는 아이콘 고르는 중이라 걸지 않는다. */
    var fpT = 0, fpEl = null, fpX = 0, fpY = 0;
    R_FOLDER.addEventListener('pointerdown', function (ev) {
      var t = ev.target; if (!t || !t.closest) return;
      var item = t.closest('.rkla-fitem[data-fapp]');
      if (!item || !S_UI.fp || S_UI.fp.edit) return;
      fpEl = item; fpX = ev.clientX || 0; fpY = ev.clientY || 0;
      clearTimeout(fpT);
      fpT = setTimeout(function () {
        var id = fpEl && fpEl.getAttribute('data-fapp');
        fpT = 0; fpEl = null;
        if (!id) return;
        if (S_UI.fp) S_UI.fp.tap = null;
        fpLpAt = Date.now();
        launchFull(id);
      }, 460);
    }, { passive: true });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (nm) {
      R_FOLDER.addEventListener(nm, function () { if (fpT) { clearTimeout(fpT); fpT = 0; } }, { passive: true });
    });
    R_FOLDER.addEventListener('pointermove', function (ev) {
      if (!fpT) return;
      if (Math.abs((ev.clientX || 0) - fpX) + Math.abs((ev.clientY || 0) - fpY) > 12) { clearTimeout(fpT); fpT = 0; }
    }, { passive: true });

    /* 팬(부채꼴) 손가락 좌우 스와이프 */
    var fanTouch = null;
    R_HOME.addEventListener('touchstart', function (ev) {
      if (!ev.touches || !ev.touches.length) return;
      var f = ev.target && ev.target.closest ? ev.target.closest('.rkla-fan') : null;
      if (!f) return;
      fanTouch = { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
    }, { passive: true });
    R_HOME.addEventListener('touchend', function (ev) {
      if (!fanTouch) return;
      var t = (ev.changedTouches && ev.changedTouches[0]) || null; var s = fanTouch; fanTouch = null;
      if (!t) return;
      var dx = t.clientX - s.x, dy = t.clientY - s.y;
      if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      fanPage(dx < 0 ? 1 : -1);
    }, { passive: true });

    /* v770 — 위 모니터가 떠 있으면 20개 메뉴 바로가기 타일은 안내 화면을 건너뛰고
       한 번 톡에 바로 실행(담을 수 있는 화면은 모니터 칸으로) */
    document.addEventListener('click', function (ev) {
      if (!liveMounted()) return;
      var t = ev.target; if (!t || !t.closest) return;
      var q = t.closest('#rkm .rkla-qc'); if (!q) return;
      var id = q.getAttribute('data-rkla-app') || '';
      if (!id) {
        var ix = parseInt(q.getAttribute('data-q'), 10);
        var a = isFinite(ix) ? CORE20[ix] : null;
        id = a ? a.id : '';
      }
      if (!id) return;
      ev.preventDefault(); ev.stopPropagation();
      try { if (ev.stopImmediatePropagation) ev.stopImmediatePropagation(); } catch (e0) {}
      try { if (window.rkMenuGate) window.rkMenuGate(); } catch (e1) {}
      runApp(id, 'rkm');
    }, true);

    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;      if (R_FOLDER && !R_FOLDER.hidden) { closeFolder(); ev.preventDefault(); }
      else if (R_PANEL && !R_PANEL.hidden) { closePanel(); ev.preventDefault(); }
      else if (R_SS && !R_SS.hidden) { closeSheet(); ev.preventDefault(); }
      else if (R_CTX && !R_CTX.hidden) { S_UI.sel = null; renderHome(); ev.preventDefault(); }
    }, true);

    /* #rkm(20개 메뉴 안내 화면)이 생기면 바로 컬러 입체 타일로 손본다 */
    try {
      new MutationObserver(function () { if ($('rkm')) enhanceRkm(); }).observe(document.body, { childList: true, subtree: true });
    } catch (eMO) {}
  }

  /* ── 5. 스타일 · 대문 적용 ──────────────────────────────────────────── */
  function applyStyle(first) {
    build();
    var style = S.style;
    try { document.documentElement.setAttribute('data-rkla-style', style); } catch (e0) {}
    if (style === 'multi') {
      R_HOME.hidden = true;
      stopHero();
      try { if (window.rklaLive) window.rklaLive.unmount(); } catch (eLvM) {}
      try { if (origGateShow) origGateShow(); } catch (e1) {}
      paintFab();
      if (R_DRAWER && !R_DRAWER.hidden) { /* 서랍은 열어 둔 채 둔다 */ }
      return;
    }
    /* 유리 폴더형 · 레키 TV 부채꼴형 — 기존 멀티 대문은 잠시 내린다 */
    if (origGateHide) { try { origGateHide(); } catch (e2) {} }
    R_HOME.hidden = false;
    paintFab();
    renderHome();
  }
  function setStyle(k) {
    if (STYLE_KEYS.indexOf(k) < 0) return;
    S.style = k; save();
    closeFolder(); closePanel(); closeSheet();
    if (k === 'multi') { closeDrawer(true); }
    applyStyle();
    toast(k === 'folders' ? '유리 폴더형으로 바꿨습니다' : (k === 'fan' ? '레키 TV · 부채꼴형으로 바꿨습니다' : '멀티 모니터형으로 바꿨습니다'));
  }
  function paintFab() {
    if (!R_FAB) return;
    var showFab = (S.style === 'multi');
    try {
      if (showFab && $('rk-pin-ask') && !$('rk-pin-ask').hidden) showFab = false;
    } catch (e0) {}
    R_FAB.hidden = !showFab;
  }
  function wantGateHidden() {
    /* 스타일이 멀티가 아니면 기존 대문은 절대 올라오지 않게 한다 */
    if (S.style === 'multi' || !S_UI.booted) return;
    try { if (origGateHide) origGateHide(); } catch (e0) {}
  }

  /* 레키 TV 오른쪽 4버튼(메인 TV·CCTV·숏폼·노래방) — v772 부터 화면에서 걷었다(모니터가 카드 가로를 꽉 채운다).
     저장해 둔 자리 값(rkla-live-side-v770)과 부르는 곳이 남아 있어 함수는 그대로 둔다. */
  function sideHtml(side) {
    var h = '';
    for (var i = 0; i < side.length && i < 4; i++) {
      var a = APP[side[i]];
      var lb = a ? a.label : '메인 TV', sub = a ? a.name : 'LIVE TV';
      if (side[i] === 'tv') { lb = '메인 TV'; sub = '홍보영상 · 생방송'; }
      var ico = a ? iconHtml(a) : ('<span class="rkla-ico" style="--g1:#38bdf8;--g2:#2563eb">' + sTv() + '</span>');
      h += '<button type="button" class="rkla-tv-ch' + (side[i] === 'tv' ? ' main' : '') + '" data-live-pick="' + esc(side[i]) + '" data-live-slot="' + i + '"'
        + ' aria-label="' + esc(lb + ' — 위 모니터에서 열기') + '">'
        + ico + '<div><b>' + esc(lb) + '</b><span>' + esc(sub) + '</span></div></button>';
    }
    return h;
  }
  window.rklaLiveSidePaint = function () {
    var box = $('rkla-live-side'); if (!box) return;
    var st = (window.rklaLive && window.rklaLive.state) ? window.rklaLive.state() : null;
    box.innerHTML = sideHtml((st && st.side) || ['tv', 'cctv', 'shorts', 'karaoke']);
  };
  window.rklaSetStyle = function (k) { try { setStyle(k); return true; } catch (e) { return false; } };

  /* ── v770 — 모니터가 쓰는 작은 손잡이 ─────────────────────────────────── */
  window.rklaAppMeta = function (id) {
    var a = APP[id]; if (!a) return null;
    return { id: a.id, name: a.name, label: a.label, ico: a.ico, g: a.g };
  };
  window.rklaRunApp = function (id) { try { return runApp(id, 'live'); } catch (e) { return false; } };
  window.rklaFindApp = function (text) {
    var t = String(text == null ? '' : text).toLowerCase().replace(/\s+/g, '').replace(/[.!?~]/g, '');
    if (!t || t.length > 20) return '';
    var loose = '';
    for (var id in APP) {
      if (!Object.prototype.hasOwnProperty.call(APP, id)) continue;
      var a = APP[id];
      var lb = String(a.label || '').toLowerCase().replace(/\s+/g, '');
      var nm = String(a.name || '').toLowerCase().replace(/\s+/g, '');
      var kw = String(a.kw || '').toLowerCase().replace(/\s+/g, '');
      if (lb === t || nm === t) return id;
      if (lb.indexOf(t) >= 0 || nm.indexOf(t) >= 0) return id;
      if (!loose && kw.indexOf(t) >= 0) loose = id;
    }
    return loose;
  };

  /* ── 6. 바탕(홈) 그리기 ──────────────────────────────────────────────── */
  function iconHtml(app, cls) {
    return '<span class="rkla-ico ' + (cls || '') + '" style="--g1:' + app.g[0] + ';--g2:' + app.g[1] + '">' + svgIco(app.ico) + '</span>';
  }
  function folderTileInner(f) {
    var h = '';
    for (var i = 0; i < 9; i++) {
      var id = f.items[i];
      if (id && APP[id]) { var a = APP[id]; h += '<i style="--g1:' + a.g[0] + ';--g2:' + a.g[1] + '">' + svgIco(a.ico) + '</i>'; }
      else if (i === 0 && !f.items.length) h += '<i class="rkla-fplus">' + sPlus() + '</i>';
      else h += '<i style="visibility:hidden"></i>';
    }
    return h;
  }

  function heroData() {
    return [
      { id: 'talk', big: '3D 레키', sub: '터치하면 앞으로 쑥', em: '지금 열림', img: true, bg: 'linear-gradient(170deg,#7dd3fc 0%,#38bdf8 45%,#1d4ed8 100%)' },
      { id: 'cctv', big: '실시간 CCTV', sub: '전국 관제', em: '', ico: 'i-cctv', bg: 'linear-gradient(160deg,#60a5fa 0%,#1d4ed8 100%)' },
      { id: 'shorts', big: '레키 숏폼', sub: '숏폼 · 노래방', em: '', ico: 'i-play', bg: 'linear-gradient(160deg,#f9a8d4 0%,#db2777 100%)' }
    ];
  }
  function heroCardHtml(d, role, hi) {
    var img = d.img ? '<img src="assets/rekki-alpha/rk-alpha-idle.png" alt="레키" loading="lazy">' : '<span class="pc-ico" aria-hidden="true">' + svgIco(d.ico) + '</span>';
    var tag = role === 'main' ? '<em>' + esc(d.em || '지금 열림') + '</em>' : '';
    var attr = role === 'main' ? 'data-run="' + d.id + '"' : 'data-act="hero-pick" data-hi="' + hi + '"';
    return '<button type="button" class="rkla-pcard ' + role + '" ' + attr + ' aria-label="' + esc(d.big + ' — ' + (role === 'main' ? '바로 열기' : '가운데로 가져오기')) + '">'
      + '<span class="pc-img" style="background:' + d.bg + '">' + img + '</span>'
      + '<span class="pc-lb">' + tag + '<b>' + esc(d.big) + '</b><span>' + esc(d.sub) + '</span></span></button>';
  }
  function renderHero() {
    var h = $('rkla-hero'); if (!h) return;
    var H = heroData(), n = H.length, c = ((S_UI.heroIx % n) + n) % n;
    var left = H[(c + n - 1) % n], main = H[c], right = H[(c + 1) % n];
    h.innerHTML =
      '<div class="rkla-hero-chips"><span class="rkla-chip"><i></i>1 메인 모니터</span><span class="rkla-chip b"><i></i>포트폴리오 LIVE</span></div>'
      + '<div class="rkla-hero-ttl"><small>손끝에서 켜지는</small><b>포트폴리오 무대</b></div>'
      + '<div class="rkla-stage">'
        + heroCardHtml(left, 'side left', (c + n - 1) % n)
        + heroCardHtml(main, 'main', c)
        + heroCardHtml(right, 'side right', (c + 1) % n)
      + '</div>'
      + '<div class="rkla-hero-foot"><div class="rkla-dots">' + H.map(function (x, i) { return '<i class="' + (i === c ? 'on' : '') + '"></i>'; }).join('') + '</div>'
      + '<span class="rkla-hero-hint">카드를 터치하면 앞으로 쑥 — 20채널 포트폴리오</span></div>';
  }
  function stopHero() { if (heroTimer) { try { clearInterval(heroTimer); } catch (e) {} heroTimer = 0; } }
  function startHero() {
    stopHero();
    if (!$('rkla-hero')) return;          /* v770 — 포트폴리오 무대 자리는 이제 LIVE TV 모니터가 쓴다 */
    if (S.style !== 'folders' || R_HOME.hidden) return;
    heroTimer = setInterval(function () {
      if (R_HOME.hidden || S.style !== 'folders' || S_UI.edit) return;
      if (!R_FOLDER.hidden || !R_PANEL.hidden || !R_SS.hidden) return;
      S_UI.heroIx = (S_UI.heroIx + 1) % 3;
      renderHero();
    }, 4600);
  }

  function homeItemHtml(e) {
    var edit = S_UI.edit;
    if (e.t === 'app') {
      var a = APP[e.id]; if (!a) return '';
      var sel = edit && S_UI.sel && S_UI.sel.t === 'app' && S_UI.sel.id === a.id;
      return '<div class="rkla-item' + (sel ? ' is-sel' : '') + '" data-kind="app" data-id="' + a.id + '">'
        + (edit ? '<button type="button" class="rkla-rm" data-act="rm-home" data-kind="app" data-id="' + a.id + '" aria-label="' + esc(a.label + ' 바탕에서 빼기') + '">' + sMinus() + '</button>' : '')
        + '<button type="button" class="rkla-run" ' + (edit ? 'data-act="sel-app" data-id="' + a.id + '"' : 'data-run="' + a.id + '"') + ' aria-label="' + esc(a.name + (edit ? ' 선택' : ' 열기')) + '">'
        + iconHtml(a) + '<span class="rkla-lb">' + esc(a.label) + '</span></button></div>';
    }
    var f = folderOf(e.id); if (!f) return '';
    return '<div class="rkla-item" data-kind="folder" data-id="' + f.id + '">'
      + (edit ? '<button type="button" class="rkla-rm" data-act="rm-home" data-kind="folder" data-id="' + f.id + '" aria-label="' + esc(f.name + ' 폴더 바탕에서 빼기') + '">' + sMinus() + '</button>' : '')
      + '<button type="button" class="rkla-run" data-open-folder="' + f.id + '" aria-label="' + esc(f.name + ' 폴더 열기') + '">'
      + '<span class="rkla-fico">' + folderTileInner(f) + '</span><span class="rkla-lb">' + esc(f.name) + '</span></button></div>';
  }

  function homeGridHtml() {
    if (!S.home.length) return '<div class="rkla-empty" style="grid-column:1/-1;text-align:center;font-size:12px;font-weight:800;color:#64748b;padding:18px 0">바탕이 비어 있습니다 — 앱 전체 서랍에서 필요한 앱을 꺼내 보세요.</div>';
    return S.home.map(homeItemHtml).join('');
  }

  function fanItemsHtml() {
    var total = S.home.length; if (!total) return '';
    var maxOff = Math.max(0, total - 5);
    if (S_UI.fanOff > maxOff) S_UI.fanOff = maxOff;
    var arr = S.home.slice(S_UI.fanOff, S_UI.fanOff + 5);
    var h = '';
    for (var i = 0; i < arr.length; i++) {
      var e = arr[i];
      if (e.t === 'app') { var a = APP[e.id]; if (!a) continue; h += '<button type="button" class="rkla-fanitem" data-run="' + a.id + '" aria-label="' + esc(a.name + ' 열기') + '">' + iconHtml(a) + '<b>' + esc(a.label) + '</b></button>'; }
      else { var f = folderOf(e.id); if (!f) continue; h += '<button type="button" class="rkla-fanitem" data-open-folder="' + f.id + '" aria-label="' + esc(f.name + ' 폴더 열기') + '"><span class="rkla-fico">' + folderTileInner(f) + '</span><b>' + esc(f.name) + '</b></button>'; }
    }
    return h;
  }
  function fanFootHtml() {
    var total = S.home.length, pages = Math.max(1, Math.ceil(total / 5));
    var pg = Math.floor(S_UI.fanOff / 5) + 1; if (pg > pages) pg = pages;
    if (pages <= 1) return '<div class="rkla-fanfoot"><span>유리 타일을 손으로 쓱 밀면 다음 채널이 펼쳐집니다</span></div>';
    return '<div class="rkla-fanfoot"><button type="button" data-act="fan-prev" aria-label="이전 부채">' + sLeft() + '</button><span>' + pg + ' / ' + pages + ' · 손으로 쓱 펼치기</span><button type="button" data-act="fan-next" aria-label="다음 부채">' + sRight() + '</button></div>';
  }
  function stripHtml() {
    var ids = ['talk', 'cctv', 'shorts', 'messenger', 'karaoke', 'lifeconv'];
    var h = '';
    for (var i = 0; i < ids.length; i++) {
      var a = APP[ids[i]]; if (!a) continue;
      h += '<button type="button" class="rkla-scard" data-run="' + a.id + '" aria-label="' + esc(a.name + ' 열기') + '">'
        + '<span class="sc-top" style="background:linear-gradient(160deg,' + a.g[0] + ',' + a.g[1] + ')">' + iconHtml(a).replace('rkla-ico ', 'rkla-ico ') + '</span>'
        + '<span class="sc-lb"><b>' + esc(a.name) + '</b><span>' + (i === 0 ? '말로 바로 연결' : i === 1 ? '전국 관제' : i === 2 ? '15초 홍보' : i === 3 ? '실시간 대화방' : i === 4 ? '노래 · 방송' : '운전 · 차량 · 생활') + '</span></span></button>';
    }
    return h;
  }

  function styleSwitchHtml(cls) {
    return '<div class="' + (cls || 'rkla-switch') + '" role="group" aria-label="화면 구성 3스타일">'
      + '<button type="button" class="rkla-sw-btn' + (S.style === 'folders' ? ' on' : '') + '" data-style="folders">' + sGrid() + '유리 폴더</button>'
      + '<button type="button" class="rkla-sw-btn' + (S.style === 'fan' ? ' on' : '') + '" data-style="fan">' + sTv() + '레키 TV</button>'
      + '<button type="button" class="rkla-sw-btn' + (S.style === 'multi' ? ' on' : '') + '" data-style="multi">' + sMonitor() + '멀티 모니터</button>'
      + '</div>';
  }

  function renderHome() {
    if (!R_HOME) return;
    var wp = S.wp;
    R_HOME.className = 'rkla-st-' + S.style + ' wp-' + wp + ((wp === 'dark' || wp === 'photo') ? ' rkla-on-dark' : '') + (S_UI.edit ? ' rkla-editing' : '');
    if (S.style === 'multi') { R_HOME.hidden = true; return; }
    var html = '<div class="rkla-wrap">'
      + '<header class="rkla-hd">'
        + '<div class="rkla-brand"><img src="assets/rekki-alpha/rk-alpha-idle.png" alt="렉카연대"><div><b>렉카연대</b><i>미래를 보다, 현실을 산다. 편리함을 내 손에. — 렉카연대 · 레키와 함께</i></div></div>'
        + '<div class="rkla-hd-r"><a class="rkla-tel" href="tel:15994984" aria-label="대표번호 1599-4984로 전화">' + sPhone() + '1599-4984</a></div>'
      + '</header>'
      + styleSwitchHtml('rkla-switch');

    var editBtn = '<button type="button" class="rkla-edit-chip' + (S_UI.edit ? ' on' : '') + '" data-act="' + (S_UI.edit ? 'edit-done' : 'edit-start') + '">' + (S_UI.edit ? '편집 끝' : '편집') + '</button>';
    if (S.style === 'folders') {
      /* v770(사장님 지시 2026-12-17) — 옛 '포트폴리오 무대' 자리에 「단독 LIVE TV 모니터」를 건다.
         모니터는 assets/rkla-live-v770.js 가 그리고, 아래 내 바탕 폴더·편집·앱 검색은 그대로 둔다. */
      html += '<div class="rkla-folders-main">'
        + '<section class="rkla-live" id="rkla-live" aria-label="단독 LIVE TV 모니터 — TV · 내 위치 · 유튜브 · 뉴스 · 라디오"></section>'
        + '<div class="rkla-home-wrap">'
          + '<div class="rkla-sec-hd"><b>내 바탕</b><span>길게 누르거나 [편집]으로 모으기 · 나누기</span>' + editBtn + '</div>'
          + (S_UI.edit ? '<div class="rkla-editbar">'
            + '<button type="button" class="rkla-pri" data-act="open-panel">배경 꾸미기</button>'
            + '<button type="button" data-act="new-folder">' + sFolder() + '새 폴더</button>'
            + '<button type="button" data-act="home-reset">기본 배치로 초기화</button>'
            + '<button type="button" class="rkla-pri" data-act="edit-done">편집 완료</button></div>' : '')
          + '<div class="rkla-home" id="rkla-home-grid">' + homeGridHtml() + '</div>'
        + '</div>'
      + '</div>';
    } else {
      /* v772(사장님 지시 2026-12-17) — 오른쪽 4버튼(메인 TV · CCTV · 숏폼 · 노래방) 열을 걷어 내고
         모니터가 「레키 TV · LIVE」 카드 가로를 꽉 채운다(아래 포트폴리오 카드·부채꼴 독·내 바탕과 겹치던 것).
         채널은 모니터 아래 채널 줄에서 고르고, 누르거나 끌어다 놓으면 그대로 모니터 안에서 바뀐다. */
      html += '<section class="rkla-tv rkla-tv--live" aria-label="레키 TV — 메인 모니터">'
        + '<div class="rkla-tv-body">'
          + '<section class="rkla-live rkla-live--fan" id="rkla-live" aria-label="메인 TV 모니터 — TV · 내 위치 · 유튜브 · 숏폼 · 뉴스 · 라디오"></section>'
        + '</div>'
      + '</section>'
      + '<div class="rkla-fan-structured">'
        + '<div>'
          + '<section class="rkla-strip" aria-label="포트폴리오 라이브 카드"><div class="rkla-sec-hd"><b>포트폴리오 라이브 카드</b><span>카드를 터치하면 앞으로 쑥 →</span></div><div class="rkla-strip-row">' + stripHtml() + '</div></section>'
        + '</div>'
        + '<div>'
          + '<section class="rkla-fanwrap" aria-label="부채꼴 유리 독"><div class="rkla-sec-hd"><b>부채꼴 유리 독</b><span>손으로 쓱 펼치기</span></div>'
            + '<div class="rkla-fan" id="rkla-fan">' + fanItemsHtml() + '</div><div id="rkla-fanfoot">' + fanFootHtml() + '</div></section>'
        + '</div>'
      + '</div>'
      + '<div class="rkla-home-wrap">'
        + (S_UI.edit ? '<div class="rkla-editbar">'
          + '<button type="button" class="rkla-pri" data-act="open-panel">배경 꾸미기</button>'
          + '<button type="button" data-act="new-folder">' + sFolder() + '새 폴더</button>'
          + '<button type="button" data-act="home-reset">기본 배치로 초기화</button>'
          + '<button type="button" class="rkla-pri" data-act="edit-done">편집 완료</button></div>' : '')
        + '<div class="rkla-sec-hd"><b>내 바탕</b><span>아이콘·폴더를 눌러 열기</span>' + editBtn + '</div>'
        + '<div class="rkla-home" id="rkla-home-grid">' + homeGridHtml() + '</div>'
      + '</div>';
    }

    html += '<div class="rkla-bottom">'
      + '<button type="button" class="rkla-searchpill" data-act="open-drawer-search" aria-label="앱 검색 — 앱 전체 서랍 열기">' + sSearch() + '<span><b>앱 검색</b> · 63개 앱을 이름으로 찾기</span></button>'
      + '<button type="button" class="rkla-appsbtn" data-act="open-drawer" aria-label="앱 전체 서랍 열기">' + sGrid() + '앱 전체</button>'
      + '</div>'
      + '<div class="rkla-sign">미래를 보다, 현실을 산다. 편리함을 내 손에. — 렉카연대 · 레키와 함께</div>'
      + '</div>';
    R_HOME.innerHTML = html;
    try { R_HOME.setAttribute('data-wp', wp); } catch (e) {}
    /* v770 — 첫 화면 맨 위 단독 LIVE TV 모니터 붙이기(유리 폴더형 · 레키 TV형) */
    if (S.style === 'folders' || S.style === 'fan') {
      try { if (window.rklaLive) window.rklaLive.mount($('rkla-live')); } catch (eLv) {}
    } else {
      try { if (window.rklaLive) window.rklaLive.unmount(); } catch (eLv0) {}
    }
    applyPhotoVar();
    startHero();
    paintCtx();
  }

  function applyPhotoVar() {
    try {
      var root = document.documentElement;
      if (S.photo) root.style.setProperty('--rkla-photo', 'url("' + S.photo.replace(/"/g, '%22') + '")');
      else root.style.removeProperty('--rkla-photo');
    } catch (e) {}
  }
  /* 편집·배경이 바뀌면 열려 있는 우리 화면을 모두 다시 그린다 */
  function renderAll() {
    applyPhotoVar();
    if (R_HOME && !R_HOME.hidden) renderHome();
    if (R_DRAWER && !R_DRAWER.hidden) paintDrawer();
    if (S_UI.fp && R_FOLDER && !R_FOLDER.hidden) renderFolder();
    if (R_PANEL && !R_PANEL.hidden) renderPanel();
    paintCtx();
  }

  /* ── 7. 바탕 클릭 처리 ───────────────────────────────────────────────── */
  function onHomeClick(ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var styleBtn = t.closest('[data-style]');
    if (styleBtn) { ev.preventDefault(); setStyle(styleBtn.getAttribute('data-style')); return; }
    var act = t.closest('[data-act]');
    if (act) {
      var a = act.getAttribute('data-act');
      ev.preventDefault();
      if (a === 'hero-pick') { var hi = parseInt(act.getAttribute('data-hi'), 10); if (isFinite(hi)) { S_UI.heroIx = hi; renderHero(); } return; }
      if (a === 'open-drawer') { openDrawer({}); return; }
      if (a === 'open-drawer-search') { openDrawer({ focus: 1 }); return; }
      if (a === 'open-panel') { openPanel(); return; }
      if (a === 'edit-start') { enterEdit(); return; }
      if (a === 'edit-done') { exitEdit(); return; }
      if (a === 'home-reset') { resetHome(); return; }
      if (a === 'rm-home') { removeHomeEntry(act.getAttribute('data-kind'), act.getAttribute('data-id')); return; }
      if (a === 'sel-app') {
        var sid = act.getAttribute('data-id');
        S_UI.sel = (S_UI.sel && S_UI.sel.id === sid) ? null : { t: 'app', id: sid };
        renderHome(); return;
      }
      if (a === 'edit-start' || a === 'edit-done') { if (a === 'edit-start') enterEdit(); else exitEdit(); return; }
      if (a === 'new-folder') { newFolder(); return; }
      if (a === 'fan-prev') { fanPage(-1); return; }
      if (a === 'fan-next') { fanPage(1); return; }
      return;
    }
    var of = t.closest('[data-open-folder]');
    if (of) {
      ev.preventDefault();
      var fid2 = of.getAttribute('data-open-folder');
      if (S_UI.edit) openFolder(fid2, true); else openFolder(fid2, false);
      return;
    }
    var run = t.closest('[data-run]');
    if (run) { ev.preventDefault(); var id = run.getAttribute('data-run'); runApp(id, 'home'); return; }
  }

  function fanPage(dir) {
    var maxOff = Math.max(0, S.home.length - 5);
    var next = S_UI.fanOff + dir * 1;
    if (next < 0) next = 0; if (next > maxOff) next = maxOff;
    if (next === S_UI.fanOff) return;
    S_UI.fanOff = next;
    var f = $('rkla-fan'); if (f) f.innerHTML = fanItemsHtml();
    var ff = $('rkla-fanfoot'); if (ff) ff.innerHTML = fanFootHtml();
  }

  /* ── 8. 편집 조작 ────────────────────────────────────────────────────── */
  function enterEdit(selId) {
    S_UI.edit = true;
    S_UI.sel = selId && APP[selId] ? { t: 'app', id: selId } : null;
    renderHome();
    if (S_UI.sel) { try { var el = document.querySelector('#rkla [data-act="sel-app"][data-id="' + selId + '"]'); if (el) el.scrollIntoView({ block: 'nearest' }); } catch (e) {} }
  }
  function exitEdit() { S_UI.edit = false; S_UI.sel = null; closePanel(); closeCtx(); renderHome(); }
  function closeCtx() { if (R_CTX) R_CTX.hidden = true; }
  function openPanel() { S_UI.panel = true; R_PANEL.hidden = false; renderPanel(); if (!S_UI.edit) { S_UI.edit = true; renderHome(); } }
  function closePanel() { S_UI.panel = false; if (R_PANEL) R_PANEL.hidden = true; }
  function renderPanel() {
    var wps = [
      { k: 'white', t: '화이트 글래스' }, { k: 'sky', t: '스카이블루' }, { k: 'dark', t: '다크 션팅' }, { k: 'photo', t: '내 사진' }
    ];
    R_PANEL.className = 'wp-' + S.wp;
    R_PANEL.innerHTML = '<div class="rkla-pbd" data-act="panel-bg-close"></div>'
      + '<div class="rkla-pnl" role="dialog" aria-modal="true" aria-label="편집 / 꾸미기">'
        + '<div class="rkla-phd"><b>편집 / 꾸미기</b><button type="button" data-act="panel-close">닫기</button></div>'
        + '<div class="rkla-psec"><h4>배경화면</h4><div class="rkla-wps">'
          + wps.map(function (w) { return '<button type="button" class="rkla-wp' + (S.wp === w.k ? ' on' : '') + '" data-wp="' + w.k + '" aria-label="배경화면 ' + w.t + '"><i></i><b>' + w.t + '</b></button>'; }).join('')
        + '</div>'
          + '<div class="rkla-wp-row">'
            + '<label class="rkla-wp-file">내 폰 갤러리 사진 고르기<input type="file" id="rkla-wp-file" accept="image/*" aria-label="내 폰 갤러리 사진으로 배경 지정"></label>'
            + '<button type="button" class="rkla-wp-reset" data-act="wp-reset">배경 초기화</button>'
          + '</div>'
          + '<p class="rkla-wp-note">고른 사진은 이 폰에만 저장되고 밖으로 나가지 않습니다. 사진 배경 위에서도 아이콘 글씨가 잘 보이게 자동으로 어둡게 받쳐 줍니다.</p>'
        + '</div>'
        + '<div class="rkla-psec"><h4>바탕 편집</h4>'
          + '<div class="rkla-pbtns">'
            + '<button type="button" class="hot" data-act="new-folder">' + sFolder() + ' 새 폴더 만들기</button>'
            + '<button type="button" data-act="edit-done">편집 완료</button>'
            + '<button type="button" class="warn" data-act="home-reset">기본 배치로 초기화</button>'
          + '</div>'
          + '<p class="rkla-pnote">바탕의 아이콘·폴더는 편집 중에 눌러 옮길 수 있습니다. 아이콘 위 − 를 누르면 바탕에서 빠지고 앱 전체 서랍에 그대로 남습니다. 폴더를 열면 안의 아이콘을 다른 폴더로 옮기거나 밖으로 꺼내고, ＋ 로 앱을 더 넣을 수 있습니다.</p>'
        + '</div>'
      + '</div>';
  }
  function onPanelClick(ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var wpb = t.closest('[data-wp]');
    if (wpb) {
      ev.preventDefault();
      var k = wpb.getAttribute('data-wp');
      if (k === 'photo' && !S.photo) { toast('내 폰 갤러리 사진 고르기를 눌러 사진을 골라 주세요'); var fi = $('rkla-wp-file'); if (fi) { try { fi.click(); } catch (e) {} } return; }
      setWallpaper(k); return;
    }
    var act = t.closest('[data-act]');
    if (!act) return;
    var a = act.getAttribute('data-act'); ev.preventDefault();
    if (a === 'panel-close' || a === 'panel-bg-close') { closePanel(); return; }
    if (a === 'wp-reset') { setWallpaper('white'); toast('배경을 기본 화이트 글래스로 되돌렸습니다'); return; }
    if (a === 'new-folder') { newFolder(); return; }
    if (a === 'home-reset') { resetHome(); return; }
    if (a === 'edit-done') { exitEdit(); return; }
  }
  function onPanelChange(ev) {
    var t = ev.target;
    if (!t || t.id !== 'rkla-wp-file') return;
    var f = t.files && t.files[0]; if (!f) return;
    loadPhoto(f);
  }
  function loadPhoto(file) {
    try {
      var fr = new FileReader();
      fr.onload = function () {
        var img = new Image();
        img.onload = function () {
          try {
            var maxW = 1400, w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
            if (w > maxW) { h = Math.round(h * maxW / w); w = maxW; }
            var c = document.createElement('canvas'); c.width = w; c.height = h;
            var g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
            var data = c.toDataURL('image/jpeg', 0.82);
            S.photo = data; S.wp = 'photo';
            if (!save()) { S.photo = ''; S.wp = 'white'; save(); renderAll(); return; }
            renderAll();
            toast('내 사진을 배경으로 지정했습니다');
          } catch (e1) { toast('사진을 배경으로 지정하지 못했습니다'); }
        };
        img.onerror = function () { toast('사진을 읽지 못했습니다'); };
        img.src = String(fr.result || '');
      };
      fr.onerror = function () { toast('사진을 읽지 못했습니다'); };
      fr.readAsDataURL(file);
    } catch (e0) { toast('사진을 읽지 못했습니다'); }
  }
  function setWallpaper(k) {
    if (WP_KEYS.indexOf(k) < 0) return;
    S.wp = k; save(); renderAll();
  }
  function resetHome() {
    var st = S.style, wp = S.wp, photo = S.photo;
    var d = defaultState();
    d.style = st; d.wp = wp; d.photo = photo;
    S = d; S_UI.edit = false; S_UI.sel = null; S_UI.fanOff = 0;
    save(); closePanel(); closeFolder(); renderAll();
    toast('기본 배치로 초기화했습니다');
  }

  /* ── 바탕에서 빼기 / 넣기 / 옮기기 ────────────────────────────────────── */
  function removeHomeEntry(kind, id) {
    if (kind === 'folder') {
      for (var i = 0; i < S.home.length; i++) if (S.home[i].t === 'folder' && S.home[i].id === id) { S.home.splice(i, 1); break; }
      save(); renderAll(); toast('폴더를 바탕에서 뺐습니다 — 안의 앱은 앱 전체 서랍에 남아 있어요'); return;
    }
    var r = onHomeOf(id);
    if (r) removeFromHomeById(id, true);
  }
  function removeFromHomeById(appId, withToast) {
    var a = APP[appId];
    for (var i = S.home.length - 1; i >= 0; i--) {
      var e = S.home[i];
      if (e.t === 'app' && e.id === appId) { S.home.splice(i, 1); }
      else if (e.t === 'folder') {
        var f = folderOf(e.id);
        if (f) { var ix = f.items.indexOf(appId); if (ix >= 0) f.items.splice(ix, 1); }
      }
    }
    if (S_UI.sel && S_UI.sel.id === appId) S_UI.sel = null;
    save(); renderAll();
    if (withToast && a) toast(a.label + ' — 바탕에서 뺐습니다 (앱 전체 서랍에 있어요)');
  }
  function addToHome(appId, opts) {
    opts = opts || {};
    var a = APP[appId]; if (!a) return false;
    if (opts.folderId) return addToFolder(opts.folderId, appId);
    if (onHomeOf(appId)) { toast(a.label + ' 은(는) 이미 바탕에 있습니다'); return false; }
    S.home.push({ t: 'app', id: appId });
    save(); renderAll();
    toast(a.label + ' — 바탕에 꺼냈습니다');
    return true;
  }
  function addToFolder(folderId, appId) {
    var f = folderOf(folderId); if (!f || !APP[appId]) return false;
    if (f.items.indexOf(appId) >= 0) return false;
    /* 다른 폴더·단독 자리에서 옮겨 온다 */
    for (var i = S.home.length - 1; i >= 0; i--) {
      var e = S.home[i];
      if (e.t === 'app' && e.id === appId) S.home.splice(i, 1);
      else if (e.t === 'folder' && e.id !== folderId) { var g = folderOf(e.id); if (g) { var ix = g.items.indexOf(appId); if (ix >= 0) g.items.splice(ix, 1); } }
    }
    f.items.push(appId);
    save(); renderAll();
    return true;
  }
  function newFolder() {
    var n = 0; for (var i = 0; i < S.folders.length; i++) if (/^새 폴더/.test(S.folders[i].name)) n++;
    var f = { id: fid(), name: '새 폴더' + (n ? ' ' + (n + 1) : ''), items: [] };
    S.folders.push(f);
    var sel = S_UI.edit && S_UI.sel && S_UI.sel.t === 'app' ? S_UI.sel.id : null;
    if (sel && APP[sel]) {
      var idx = -1; for (var h = 0; h < S.home.length; h++) if (S.home[h].t === 'app' && S.home[h].id === sel) { idx = h; break; }
      if (idx >= 0) { S.home.splice(idx, 1); S.home.splice(idx, 0, { t: 'folder', id: f.id }); }
      else S.home.push({ t: 'folder', id: f.id });
      f.items.push(sel); S_UI.sel = null;
    } else {
      S.home.push({ t: 'folder', id: f.id });
    }
    save(); renderHome();
    /* 새 폴더를 바로 열어 이름을 바꾸고 앱을 넣게 한다 */
    openFolder(f.id, true, true);
    toast('새 폴더를 만들었습니다 — 이름을 바꾸고 앱을 넣어 보세요');
  }
  function moveHomeEntry(index, dir) {
    var j = index + dir;
    if (j < 0 || j >= S.home.length) return false;
    var tmp = S.home[index]; S.home[index] = S.home[j]; S.home[j] = tmp;
    save(); renderHome(); return true;
  }

  /* ── 9. 바탕 선택 컨텍스트 바 ─────────────────────────────────────────── */
  function paintCtx() {
    if (!R_CTX) return;
    if (!S_UI.edit || !S_UI.sel || S_UI.sel.t !== 'app' || S.style === 'multi' || !R_FOLDER.hidden || !R_PANEL.hidden) { R_CTX.hidden = true; return; }
    var a = APP[S_UI.sel.id]; if (!a) { R_CTX.hidden = true; return; }
    var idx = -1; for (var i = 0; i < S.home.length; i++) if (S.home[i].t === 'app' && S.home[i].id === a.id) idx = i;
    if (idx < 0) { R_CTX.hidden = true; return; }
    var folders = S.folders.map(function (f) { return '<button type="button" data-act="sel-to-folder" data-fid="' + f.id + '">' + esc(f.name) + '</button>'; }).join('');
    R_CTX.hidden = false;
    R_CTX.innerHTML = '<div class="rkla-ctx-hd"><span>선택: ' + esc(a.label) + ' (' + esc(a.name) + ')</span><button type="button" data-act="sel-none">선택 해제</button></div>'
      + '<div class="rkla-ctx-row">'
        + '<button type="button" data-act="sel-prev">' + sLeft() + ' 앞으로</button>'
        + '<button type="button" data-act="sel-next">뒤로 ' + sRight() + '</button>'
        + '<button type="button" class="hot" data-act="sel-newfolder">' + sFolder() + ' 새 폴더에 넣기</button>'
        + '<button type="button" class="danger" data-act="sel-remove">' + sMinus() + ' 바탕에서 빼기</button>'
      + '</div>'
      + '<div class="rkla-ctx-sub">폴더로 옮기기</div>'
      + '<div class="rkla-ctx-row">' + folders + '</div>';
  }
  function onCtxClick(ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var act = t.closest('[data-act]'); if (!act) return;
    ev.preventDefault();
    var a = act.getAttribute('data-act');
    var id = S_UI.sel && S_UI.sel.id;
    if (a === 'sel-none') { S_UI.sel = null; renderHome(); return; }
    if (!id) return;
    var idx = -1; for (var i = 0; i < S.home.length; i++) if (S.home[i].t === 'app' && S.home[i].id === id) { idx = i; break; }
    if (a === 'sel-prev') { if (idx >= 0) moveHomeEntry(idx, -1); return; }
    if (a === 'sel-next') { if (idx >= 0) moveHomeEntry(idx, 1); return; }
    if (a === 'sel-remove') { removeFromHomeById(id, true); return; }
    if (a === 'sel-newfolder') { newFolder(); return; }
    if (a === 'sel-to-folder') {
      var f = folderOf(act.getAttribute('data-fid'));
      if (f) { addToFolder(f.id, id); S_UI.sel = null; renderHome(); toast('「' + f.name + '」 폴더로 옮겼습니다'); }
      return;
    }
  }

  /* ── 10. 유리 폴더 팝업 ──────────────────────────────────────────────── */
  function openFolder(id, edit, rename) {
    var f = folderOf(id); if (!f) return;
    S_UI.fp = { id: id, edit: !!edit, sel: null, picker: false, pickQ: '', move: false, rename: !!rename };
    R_FOLDER.hidden = false;
    renderFolder();
    if (rename) { var inp = $('rkla-fp-input'); if (inp) { try { inp.focus(); inp.select(); } catch (e) {} } }
  }
  function closeFolder() { S_UI.fp = null; if (R_FOLDER) { R_FOLDER.hidden = true; R_FOLDER.innerHTML = ''; } paintCtx(); }
  function renderFolder() {
    var fp = S_UI.fp; if (!fp) return;
    var f = folderOf(fp.id); if (!f) { closeFolder(); return; }
    if (fp.sel && f.items.indexOf(fp.sel) < 0) fp.sel = null;
    var deep = (S.wp === 'dark' || S.wp === 'photo');
    R_FOLDER.className = 'wp-' + S.wp + (deep ? ' deep' : '');
    var h = '<div class="rkla-fpop-bd" data-act="fp-close"></div><div class="rkla-fpop-card" role="dialog" aria-modal="true" aria-label="' + esc(f.name) + ' 폴더">'
      + '<div class="rkla-fp-hd"><span class="rkla-fp-tag">' + (fp.edit ? '편집 중' : '유리 폴더') + '</span><button type="button" class="rkla-fp-x" data-act="fp-close" aria-label="폴더 닫기">' + sX() + '</button></div>'
      + '<div class="rkla-fp-name"><b id="rkla-fp-name">' + esc(f.name) + '</b><i>' + f.items.length + '개 앱</i></div>'
      + '<div class="rkla-fp-tools">'
        + '<button type="button" class="' + (fp.edit ? 'on' : '') + '" data-act="fp-edit">' + (fp.edit ? '편집 끝내기' : '편집') + '</button>'
        + '<button type="button" data-act="fp-rename">이름 바꾸기</button>'
        + '<button type="button" data-act="fp-mv-l">' + sLeft() + ' 폴더 앞으로</button>'
        + '<button type="button" data-act="fp-mv-r">폴더 뒤로 ' + sRight() + '</button>'
      + '</div>'
      /* v775(사장님 지시) — 폴더 안 톡 깊이 안내: 톡 = 모니터 · 길게(두 번 톡) = 바로 전체화면 */
      + (fp.edit ? '' : '<div class="rkla-fp-tip">톡 = 위 모니터에서 실행 · <b>길게 누르기(또는 두 번 톡) = 바로 전체화면</b></div>');

    if (fp.rename) {
      h += '<div class="rkla-frename"><input type="text" id="rkla-fp-input" maxlength="24" value="' + esc(f.name) + '" aria-label="폴더 이름"><button type="button" data-act="fp-rename-ok">저장</button><button type="button" class="x" data-act="fp-rename-x">취소</button></div>';
    }

    h += '<div class="rkla-fgrid" id="rkla-fgrid">';
    for (var i = 0; i < f.items.length; i++) {
      var a = APP[f.items[i]]; if (!a) continue;
      var sel = fp.edit && fp.sel === a.id;
      h += '<button type="button" class="rkla-fitem' + (sel ? ' sel' : '') + '" data-fapp="' + a.id + '" aria-label="' + esc(a.name + (fp.edit ? ' 선택' : ' 열기')) + '">'
        + iconHtml(a) + '<b>' + esc(a.label) + '</b>'
        + (a.lock ? '<span class="rkla-dc-lock" style="left:auto;right:6px;top:-3px">' + sLock() + '</span>' : '') + '</button>';
    }
    if (fp.edit) h += '<button type="button" class="rkla-fadd" data-act="fp-add"><i>' + sPlus() + '</i>앱 추가</button>';
    if (!f.items.length && !fp.edit) h += '<div style="grid-column:1/-1;text-align:center;font-size:12px;font-weight:800;color:#64748b;padding:14px 0">빈 폴더입니다 — 편집에서 앱을 넣어 보세요.</div>';
    h += '</div>';

    if (fp.edit) {
      if (fp.picker) {
        var rest = LIST.filter(function (x) { return f.items.indexOf(x.id) < 0 && (!fp.pickQ || x.hay.indexOf(fp.pickQ.toLowerCase()) >= 0); });
        h += '<div class="rkla-fpick" id="rkla-fpick"><div class="rkla-qwrap">' + sSearch() + '<input type="text" id="rkla-fpick-q" placeholder="앱 이름·키워드로 찾기" value="' + esc(fp.pickQ) + '" autocomplete="off"></div>'
          + '<div class="rkla-fpick-grid">' + rest.map(function (a) {
            return '<button type="button" class="rkla-fitem" data-pick="' + a.id + '" aria-label="' + esc(a.name + ' 폴더에 넣기') + '">' + iconHtml(a) + '<b>' + esc(a.label) + '</b></button>';
          }).join('') + (rest.length ? '' : '<div style="grid-column:1/-1;text-align:center;font-size:11px;font-weight:800;color:#64748b;padding:12px 0">찾는 앱이 없습니다</div>') + '</div></div>';
      }
      if (fp.sel) {
        var sa = APP[fp.sel];
        h += '<div class="rkla-fselinfo">선택: ' + esc(sa ? sa.name : fp.sel) + '</div>'
          + '<div class="rkla-fact">'
            + '<button type="button" class="hot" data-act="fp-sel-move">' + sRight() + ' 다른 폴더로 옮기기</button>'
            + '<button type="button" data-act="fp-sel-out">바탕에 단독으로 꺼내기</button>'
            + '<button type="button" class="danger" data-act="fp-sel-remove">' + sMinus() + ' 바탕에서 빼기 (앱 전체로)</button>'
          + '</div>';
        if (fp.move) {
          var others = S.folders.filter(function (x) { return x.id !== f.id; });
          h += '<div class="rkla-fmove"><span>옮길 폴더:</span>' + others.map(function (x) { return '<button type="button" data-mv="' + x.id + '">' + esc(x.name) + ' (' + x.items.length + ')</button>'; }).join('')
            + '<button type="button" class="hot" data-mv="__new">' + sPlus() + ' 새 폴더 만들어 옮기기</button></div>';
        }
      }
      if (!f.items.length && !fp.sel) h += '<div class="rkla-fact"><span style="font-size:11px;font-weight:800;color:#64748b">앱 추가를 눌러 이 폴더에 앱을 넣어 보세요.</span></div>';
    }
    h += '</div>';
    R_FOLDER.innerHTML = h;
  }

  function onFolderClick(ev) {
    var fp = S_UI.fp; if (!fp) return;
    var t = ev.target; if (!t || !t.closest) return;
    var f = folderOf(fp.id); if (!f) return;

    var pickBtn = t.closest('[data-pick]');
    if (pickBtn) { ev.preventDefault(); var pid = pickBtn.getAttribute('data-pick'); if (pid) { addToFolder(f.id, pid); fp.picker = false; fp.pickQ = ''; renderAll(); toast(APP[pid].label + ' — 「' + f.name + '」 폴더에 넣었습니다'); } return; }

    var actEl = t.closest('[data-act]');
    if (actEl) {
      var a = actEl.getAttribute('data-act'); ev.preventDefault();
      if (a === 'fp-close') { closeFolder(); return; }
      if (a === 'fp-edit') { fp.edit = !fp.edit; fp.sel = null; fp.picker = false; fp.move = false; renderFolder(); return; }
      if (a === 'fp-rename') { fp.rename = true; renderFolder(); var inp = $('rkla-fp-input'); if (inp) { try { inp.focus(); inp.select(); } catch (e) {} } return; }
      if (a === 'fp-rename-x') { fp.rename = false; renderFolder(); return; }
      if (a === 'fp-rename-ok') {
        var iv = $('rkla-fp-input'); var nm = iv ? String(iv.value || '').trim().slice(0, 24) : '';
        if (!nm) { toast('폴더 이름을 넣어 주세요'); return; }
        f.name = nm; fp.rename = false; save(); renderAll(); toast('폴더 이름을 「' + nm + '」(으)로 바꿨습니다'); return;
      }
      if (a === 'fp-mv-l' || a === 'fp-mv-r') {
        var idx = -1; for (var i = 0; i < S.home.length; i++) if (S.home[i].t === 'folder' && S.home[i].id === f.id) idx = i;
        if (idx >= 0) { var j = idx + (a === 'fp-mv-l' ? -1 : 1); if (j >= 0 && j < S.home.length) { var tmp = S.home[idx]; S.home[idx] = S.home[j]; S.home[j] = tmp; save(); renderHome(); renderFolder(); } }
        return;
      }
      if (a === 'fp-add') { fp.picker = !fp.picker; fp.pickQ = ''; renderFolder(); return; }
      if (a === 'fp-sel-move') { fp.move = !fp.move; renderFolder(); return; }
      if (a === 'fp-sel-out') {
        var sid = fp.sel; if (!sid) return;
        var ix = f.items.indexOf(sid); if (ix >= 0) f.items.splice(ix, 1);
        var fi = -1; for (var k = 0; k < S.home.length; k++) if (S.home[k].t === 'folder' && S.home[k].id === f.id) fi = k;
        if (fi >= 0 && !onHomeOf(sid)) S.home.splice(fi + 1, 0, { t: 'app', id: sid }); else if (!onHomeOf(sid)) S.home.push({ t: 'app', id: sid });
        fp.sel = null; fp.move = false; save(); renderAll(); toast('바탕에 단독 아이콘으로 꺼냈습니다'); return;
      }
      if (a === 'fp-sel-remove') {
        var rid = fp.sel; if (!rid) return;
        var rx = f.items.indexOf(rid); if (rx >= 0) f.items.splice(rx, 1);
        for (var h2 = 0; h2 < S.home.length; h2++) if (S.home[h2].t === 'app' && S.home[h2].id === rid) S.home.splice(h2--, 1);
        fp.sel = null; fp.move = false; save(); renderAll(); toast('바탕에서 뺐습니다 — 앱 전체 서랍에 있어요'); return;
      }
      return;
    }

    var mvBtn = t.closest('[data-mv]');
    if (mvBtn) {
      ev.preventDefault();
      var mv = mvBtn.getAttribute('data-mv'); var sid2 = fp.sel; if (!sid2) return;
      var oldIx = f.items.indexOf(sid2); if (oldIx >= 0) f.items.splice(oldIx, 1);
      var target;
      if (mv === '__new') {
        target = { id: fid(), name: '새 폴더' + (S.folders.length ? ' ' + (S.folders.length) : ''), items: [] };
        S.folders.push(target);
        var pos = -1; for (var p = 0; p < S.home.length; p++) if (S.home[p].t === 'folder' && S.home[p].id === f.id) pos = p;
        if (pos >= 0) S.home.splice(pos + 1, 0, { t: 'folder', id: target.id }); else S.home.push({ t: 'folder', id: target.id });
      } else target = folderOf(mv);
      if (!target) return;
      if (target.items.indexOf(sid2) < 0) target.items.push(sid2);
      fp.id = target.id; fp.sel = null; fp.move = false;
      save(); renderAll();
      toast('「' + target.name + '」 폴더로 옮겼습니다');
      return;
    }

    var fitem = t.closest('[data-fapp]');
    if (fitem) {
      ev.preventDefault();
      var aid = fitem.getAttribute('data-fapp');
      /* v775 — 방금 길게 눌러 전체화면으로 열었으면 따라오는 톡은 삼킨다 */
      if (fpLpAt && Date.now() - fpLpAt < 800) { fpLpAt = 0; return; }
      if (fp.edit) { fp.sel = (fp.sel === aid) ? null : aid; fp.move = false; renderFolder(); }
      else {
        /* v775 — 두 번 톡(0.42초 안에 같은 아이콘) = 3단계 건너뛰고 바로 전체화면 */
        var tapNow = Date.now(), prevTap = fp.tap;
        if (prevTap && prevTap.id === aid && tapNow - prevTap.t < 420) { fp.tap = null; launchFull(aid); }
        else { fp.tap = { id: aid, t: tapNow }; runApp(aid, 'folder'); }
      }
      return;
    }
  }
  function onFolderInput(ev) {
    var t = ev.target; if (!t) return;
    if (t.id === 'rkla-fpick-q') { if (S_UI.fp) { S_UI.fp.pickQ = t.value || ''; var q = t.value; renderFolder(); var inp = $('rkla-fpick-q'); if (inp) { try { inp.focus(); inp.setSelectionRange(q.length, q.length); } catch (e) {} } } return; }
    if (t.id === 'rkla-fp-input') { /* 이름 입력 중 — 저장 버튼/엔터로 확정 */ }
  }
  R_FOLDER && 0; /* placeholder to keep structure clear */

  /* ── 11. 앱 전체 서랍 ─────────────────────────────────────────────────── */
  function drawerOpen() { return !!(R_DRAWER && !R_DRAWER.hidden); }
  function filteredApps() {
    var q = String(S_UI.q || '').trim().toLowerCase();
    var list = LIST.filter(function (a) {
      if (a.lock) return false;                 /* 잠금 앱은 맨 뒤에 따로 */
      if (!q) return true;
      var toks = q.split(/\s+/);
      for (var i = 0; i < toks.length; i++) if (toks[i] && a.hay.indexOf(toks[i]) < 0) return false;
      return true;
    });
    var locks = LIST.filter(function (a) {
      if (!a.lock) return false;
      if (!q) return true;
      var toks = q.split(/\s+/);
      for (var i = 0; i < toks.length; i++) if (toks[i] && a.hay.indexOf(toks[i]) < 0) return false;
      return true;
    });
    return list.concat(locks);
  }
  function drawerCellHtml(a) {
    var onh = !!onHomeOf(a.id);
    return '<div class="rkla-dcell' + (a.lock ? ' locked' : '') + '" data-app="' + a.id + '">'
      + (a.lock ? '<span class="rkla-dc-lock" aria-hidden="true">' + sLock() + '</span>' : '')
      + '<button type="button" class="rkla-dc-main" data-drrun="' + a.id + '" aria-label="' + esc(a.name + (a.lock ? ' — 관리자 전용, 인증 후 열림' : ' 실행')) + '">'
        + iconHtml(a) + '<span class="rkla-dc-lb">' + esc(a.label) + '</span></button>'
      + '<button type="button" class="rkla-dc-add' + (onh ? ' on' : '') + '" data-add="' + a.id + '" aria-label="' + esc(onh ? a.label + ' 바탕에서 빼기' : a.label + ' 바탕에 꺼내기') + '" title="' + (onh ? '바탕에서 빼기' : '바탕에 꺼내기') + '">' + (onh ? sCheck() : sPlus()) + '</button>'
      + (onh ? '<span class="rkla-dc-tag onh">바탕에 있음</span>' : '<span class="rkla-dc-tag">서랍</span>')
      + '</div>';
  }
  function paintDrawer() {
    if (!R_DRAWER) return;
    var deep = (S.wp === 'dark' || S.wp === 'photo');
    R_DRAWER.className = 'wp-' + S.wp + (deep ? ' rkla-on-dark' : '');
    var q = S_UI.q || '';
    var list = filteredApps();
    var html = '<div class="rkla-wrap">'
      + '<div class="rkla-dr-hd">'
        + '<button type="button" class="rkla-dr-back" data-act="dr-close">' + sLeft() + ' 대문</button>'
        + '<b>앱 전체</b><span class="rkla-dr-count" id="rkla-dr-count">' + LIST.length + '개</span>'
      + '</div>'
      + '<div class="rkla-dr-switch" role="group" aria-label="화면 구성 3스타일">'
        + '<button type="button" class="rkla-sw-btn' + (S.style === 'folders' ? ' on' : '') + '" data-style="folders">' + sGrid() + '유리 폴더</button>'
        + '<button type="button" class="rkla-sw-btn' + (S.style === 'fan' ? ' on' : '') + '" data-style="fan">' + sTv() + '레키 TV</button>'
        + '<button type="button" class="rkla-sw-btn' + (S.style === 'multi' ? ' on' : '') + '" data-style="multi">' + sMonitor() + '멀티 모니터</button>'
      + '</div>'
      + '<div class="rkla-dr-search">'
        + '<div class="rkla-qwrap">' + sSearch() + '<input type="search" id="rkla-q" placeholder="앱 검색 — 이름 · 키워드로 바로 찾기 (예: CCTV, 요금, 노래)" autocomplete="off" enterkeyhint="search" aria-label="앱 검색" value="' + esc(q) + '">'
        + '<button type="button" class="rkla-qclear" id="rkla-qclear" data-act="dr-clear" aria-label="검색어 지우기"' + (q ? '' : ' hidden') + '>' + sX() + '</button></div>'
        + '<button type="button" class="rkla-addtop' + (S_UI.addMode ? ' on' : '') + '" id="rkla-addtop" data-act="dr-addtop" aria-label="바탕에 꺼내기">' + sPlus() + (S_UI.addMode ? '앱을 누르면 추가' : '바탕에 꺼내기') + '</button>'
      + '</div>'
      + '<div class="rkla-dr-meta"><span><b>' + list.length + '개</b> 보임 · 전체 ' + LIST.length + '개 · 바탕 ' + homeCount() + '개</span><span class="rkla-dr-hint">' + (S_UI.addMode ? '추가 모드 — 앱을 누르면 바탕에 꺼냅니다' : '＋ 배지를 누르면 바탕에 꺼내기 / 바탕에 있으면 빼기') + '</span></div>'
      + '<div class="rkla-dr-grid" id="rkla-dr-grid">' + list.map(drawerCellHtml).join('') + '</div>'
      + (list.length ? '' : '<div class="rkla-dr-empty"><b>검색 결과가 없습니다</b>다른 이름이나 키워드로 찾아보세요 (예: CCTV · 요금 · 서류 · 생활 · 노래)</div>')
      + '<div class="rkla-dr-footnote">아이콘은 바로 실행 · ＋ 는 바탕에 꺼내기 · 잠금 표시(관리자)는 4984 비밀번호를 넣어야 열립니다</div>'
      + '</div>';
    R_DRAWER.innerHTML = html;
  }
  function openDrawer(opt) {
    build();
    opt = opt || {};
    S_UI.q = ''; S_UI.addMode = false;
    paintDrawer();
    R_DRAWER.hidden = false;
    try { R_DRAWER.scrollTop = 0; } catch (e) {}
    if (opt.focus) { setTimeout(function () { var q = $('rkla-q'); if (q) { try { q.focus(); } catch (e) {} } }, 60); }
    return true;
  }
  function closeDrawer(silent) {
    if (!R_DRAWER) return false;
    R_DRAWER.hidden = true;
    S_UI.addMode = false;
    return true;
  }
  function onDrawerClick(ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var styleBtn = t.closest('[data-style]');
    if (styleBtn) { ev.preventDefault(); setStyle(styleBtn.getAttribute('data-style')); return; }
    var act = t.closest('[data-act]');
    if (act) {
      var a = act.getAttribute('data-act'); ev.preventDefault();
      if (a === 'dr-close') { closeDrawer(); return; }
      if (a === 'dr-clear') { S_UI.q = ''; paintDrawer(); var q0 = $('rkla-q'); if (q0) { try { q0.focus(); } catch (e) {} } return; }
      if (a === 'dr-addtop') { drawerAddTop(); return; }
      return;
    }
    var add = t.closest('[data-add]');
    if (add) {
      ev.preventDefault();
      var aid = add.getAttribute('data-add'); if (!aid) return;
      if (onHomeOf(aid)) removeFromHomeById(aid, true);
      else addToHome(aid);
      return;
    }
    var run = t.closest('[data-drrun]');
    if (run) {
      ev.preventDefault();
      var rid = run.getAttribute('data-drrun'); if (!rid) return;
      if (S_UI.addMode) { addToHome(rid); return; }
      runApp(rid, 'drawer');
      return;
    }
  }
  function onDrawerInput(ev) {
    var t = ev.target; if (!t || t.id !== 'rkla-q') return;
    S_UI.q = t.value || '';
    var q = t.value;
    /* 입력할 때마다 즉시 거른다 */
    paintDrawer();
    var inp = $('rkla-q'); if (inp) { try { inp.focus(); inp.setSelectionRange(q.length, q.length); } catch (e) {} }
  }
  function drawerAddTop() {
    var q = String(S_UI.q || '').trim();
    if (!q) { S_UI.addMode = !S_UI.addMode; paintDrawer(); return; }
    var list = filteredApps();
    var target = null;
    for (var i = 0; i < list.length; i++) { if (!onHomeOf(list[i].id)) { target = list[i]; break; } }
    if (!target && list.length) target = list[0];
    if (!target) { toast('검색 결과가 없습니다'); return; }
    if (onHomeOf(target.id)) { toast(target.label + ' 은(는) 이미 바탕에 있습니다'); return; }
    addToHome(target.id);
  }

  /* ── 12. 스타일 고르기 시트(멀티 모니터에서) ─────────────────────────── */
  function openSheet() {
    S_UI.styleSheet = true;
    R_SS.hidden = false;
    renderSheet();
  }
  function closeSheet() { S_UI.styleSheet = false; if (R_SS) R_SS.hidden = true; }
  function renderSheet() {
    var opts = [
      { k: 'folders', t: '유리 폴더형', d: '포트폴리오 무대 + 3×3 유리 폴더', ico: sGrid(), bg: 'linear-gradient(160deg,#38bdf8,#2563eb)' },
      { k: 'fan', t: '레키 TV · 부채꼴형', d: '레키 TV + 입체 카드 띠 + 부채꼴 독', ico: sTv(), bg: 'linear-gradient(160deg,#0ea5e9,#4f46e5)' },
      { k: 'multi', t: '멀티 모니터형', d: '기존 20채널 멀티 모니터 대문', ico: sMonitor(), bg: 'linear-gradient(160deg,#64748b,#1e293b)' }
    ];
    R_SS.innerHTML = '<div class="rkla-ss-bd" data-act="ss-close"></div><div class="rkla-ss-card" role="dialog" aria-modal="true" aria-label="화면 구성 고르기">'
      + '<h3>화면 구성 고르기</h3><p>한 번 누르면 그 스타일로 바로 바뀌고, 이 폰에 저장됩니다. 언제든 다시 바꿀 수 있습니다.</p>'
      + '<div class="rkla-ss-opts">' + opts.map(function (o) {
        return '<button type="button" class="rkla-ss-opt' + (S.style === o.k ? ' on' : '') + '" data-sstyle="' + o.k + '"><i style="background:' + o.bg + '">' + o.ico + '</i><b>' + o.t + '</b><span>' + o.d + '</span></button>';
      }).join('') + '</div>'
      + '<button type="button" class="rkla-ss-close" data-act="ss-close">닫기</button></div>';
  }
  function onSheetClick(ev) {
    var t = ev.target; if (!t || !t.closest) return;
    var o = t.closest('[data-sstyle]');
    if (o) { ev.preventDefault(); var k = o.getAttribute('data-sstyle'); closeSheet(); setStyle(k); return; }
    if (t.closest('[data-act="ss-close"]')) { ev.preventDefault(); closeSheet(); }
  }

  /* ── 13. 앱 실행 · 4984 잠금 ──────────────────────────────────────────── */
  function adminOk() { try { return String(localStorage.getItem('rk_admin_key_v1') || '') === '4984'; } catch (e) { return false; } }
  function closeAllLauncherOverlays() {
    try { closeFolder(); } catch (e) {}
    try { closePanel(); } catch (e) {}
    try { closeSheet(); } catch (e) {}
    try { closeDrawer(); } catch (e) {}
    S_UI.addMode = false;
  }
  function runApp(id, from) {
    var it = APP[id]; if (!it) return false;
    if (it.lock && !adminOk()) {
      /* 20번 관리자·전국 관제 — 어디에 있든 반드시 4984 PIN 입력창을 거친다 */
      if (typeof window.rkPinAsk === 'function') {
        window.rkPinAsk({
          sub: '비밀번호 4자리를 넣으면 「' + it.name + '」이 열립니다',
          onOk: function () { closeAllLauncherOverlays(); openApp(it); }
        });
        return true;
      }
      toast('관리자 인증이 필요합니다');
      return false;
    }
    /* v770(사장님 지시) — 위 LIVE TV 모니터가 떠 있으면 중간 안내(상세) 창을 건너뛰고
       그 자리에서 바로 연다. 화면을 담을 수 있는 앱(티비·내 위치·유튜브·숏폼)은 모니터 칸으로. */
    if (liveMounted()) {
      var host = LIVE_PANE[id];
      if (host) { try { window.rklaLive.pick(host); return true; } catch (eL0) {} }
      if (S.style === 'folders' || S.style === 'fan') {
        closeAllLauncherOverlays();
        try { window.rklaLive.pick(id); } catch (eL3) {}
        var done = false;
        try { if (it.detail != null && typeof window.rkMenuRunKey === 'function') done = !!window.rkMenuRunKey(it.id); } catch (eL2) { done = false; }
        if (!done) { try { if (typeof it.run === 'function') done = !!it.run(); } catch (eL1) { done = false; } }
        if (done) return true;
      }
    }
    return openApp(it);
  }
  /* 모니터에 담을 수 있는 앱 — 나머지는 앱 창으로 연다 */
  var LIVE_PANE = {
    tv: 'tv', now: 'now', yt: 'yt', search2: 'yt', guidevideo: 'yt', shorts: 'shorts',
    radio: 'radio', life: 'tv', fuel: 'tv', roadwarn: 'tv', parking: 'now', navi: 'now'
  };
  function liveMounted() {
    try { return !!(window.rklaLive && window.rklaLive.state && window.rklaLive.state().mounted); } catch (e) { return false; }
  }
  /* v775(사장님 지시) — 폴더 안 아이콘을 길게 누르기 · 두 번 톡 = 3단계 거치지 않고 바로 전체화면
     (아이콘 톡 → 모니터 칸 → 칸 톡 → [⛶] 세 번을 건너뛰고 한 번에)
     · 모니터에 담기는 앱(티비·내 위치·유튜브·숏폼)은 위 모니터에 올리고 곹 전체화면
     · 모니터에 담기지 않는 앱은 저 창으로 바로 열린다(그 화면이 곧 실행 화면) */
  function launchFull(id) {
    var it = APP[id]; if (!it) return false;
    if (it.lock && !adminOk()) return runApp(id, 'folder');
    if (!liveMounted()) return runApp(id, 'folder');
    var host = LIVE_PANE[id];
    if (!host) return runApp(id, 'folder');
    closeAllLauncherOverlays();
    var ok = false;
    try { ok = !!window.rklaLive.solo(host); } catch (e) { ok = false; }
    if (!ok) return runApp(id, 'folder');
    toast(it.label + ' — 바로 전체화면으로 열었습니다');
    return true;
  }
  window.rklaLaunchFull = launchFull;
  function openApp(it) {
    closeAllLauncherOverlays();
    if (it.detail != null) {
      try { if (typeof window.rkMenuOpen === 'function') { var r = window.rkMenuOpen(it.detail, 'gate'); scheduleEnhance(); return r; } } catch (e0) {}
    }
    try { if (typeof it.run === 'function') return !!it.run(); } catch (e1) { return false; }
    return false;
  }
  function scheduleEnhance() { setTimeout(enhanceRkm, 60); setTimeout(enhanceRkm, 400); }

  /* ── 14. 20개 메뉴 안내 화면(#rkm) 보완 ──────────────────────────────── */
  function enhanceRkm() {
    var r = $('rkm'); if (!r) return;
    var q = $('rkm-qrow'); if (!q) return;
    if (q.getAttribute('data-rkla') === '1') return;
    var btns = q.querySelectorAll('.rkm-qc');
    if (!btns.length) return;
    q.setAttribute('data-rkla', '1');
    for (var i = 0; i < btns.length && i < 20; i++) {
      var b = btns[i], a = CORE20[i]; if (!a) continue;
      var oldI = b.querySelector('i'); var noTxt = oldI ? oldI.textContent : (a.no || '');
      b.classList.add('rkla-qc');
      if (a.lock) b.classList.add('lock');
      b.innerHTML = '<span class="rkla-qico" style="--g1:' + a.g[0] + ';--g2:' + a.g[1] + '">' + svgIco(a.ico) + '</span>'
        + '<i class="rkla-qno">' + esc(noTxt) + '</i><b>' + esc(a.label || a.name) + '</b>';
      b.setAttribute('title', a.name);
    }
    /* 숏폼 · 메신저 · 노래방 · 생활편의도 바로 가기 타일로 연결 */
    var extraIds = ['shorts', 'messenger', 'karaoke', 'lifeconv'];
    for (var e = 0; e < extraIds.length; e++) {
      var ea = APP[extraIds[e]]; if (!ea) continue;
      var eb = document.createElement('button');
      eb.type = 'button';
      eb.className = 'rkm-qc rkla-qc rkla-qcx';
      eb.setAttribute('data-rkla-app', ea.id);
      eb.setAttribute('aria-label', ea.name + ' 바로 가기');
      eb.innerHTML = '<span class="rkla-qico" style="--g1:' + ea.g[0] + ';--g2:' + ea.g[1] + '">' + svgIco(ea.ico) + '</span><i class="rkla-qno">' + (e === 0 ? '새' : '') + '</i><b>' + esc(ea.label) + '</b>';
      q.appendChild(eb);
    }
    q.addEventListener('click', function (ev) {
      var x = ev.target && ev.target.closest ? ev.target.closest('.rkla-qcx') : null;
      if (!x) return;
      ev.preventDefault(); ev.stopPropagation();
      var id = x.getAttribute('data-rkla-app');
      try { if (window.rkMenuGate) window.rkMenuGate(); } catch (e0) {}
      runApp(id, 'rkm');
    });
  }

  /* ── 15. 부팅 · 기존 대문/서랍 연결 ──────────────────────────────────── */
  function boot() {
    if (S_UI.booted) return;
    if (!document.getElementById('rk-gate') || typeof window.rkGateShow !== 'function' || typeof window.rkGateHide !== 'function') {
      setTimeout(boot, 160); return;
    }
    S_UI.booted = true;
    origGateShow = window.rkGateShow; origGateHide = window.rkGateHide;
    window.rkGateShow = function () {
      /* 새 스타일에서는 대문이 뒤에서 다시 켜지지 않게 가로챈다 */
      if (S && S.style !== 'multi') { try { origGateHide(); } catch (e) {} if (R_HOME) R_HOME.hidden = false; return; }
      return origGateShow.apply(this, arguments);
    };
    window.rkGateHide = function () { return origGateHide.apply(this, arguments); };
    /* [앱 전체] → 새 4열 서랍(검색·바탕에 꺼내기) */
    window.rkAppsOpen = function () { return openDrawer({}); };
    window.rkAppsClose = function () { return closeDrawer(); };
    window.rkAppsToggle = function () { return drawerOpen() ? closeDrawer() : openDrawer({}); };
    window.rkAppsIsOpen = drawerOpen;

    /* 대문 머리 [앱 전체] 단추는 window 캡처에서 먼저 잡아 기존 20칸 메뉴 대신 새 서랍을 연다 */
    window.addEventListener('click', function (ev) {
      var t = ev.target; if (!t || !t.closest) return;
      if (t.closest('#gt-app')) {
        try { ev.preventDefault(); ev.stopImmediatePropagation(); ev.stopPropagation(); } catch (e0) {}
        openDrawer({});
      }
    }, true);

    /* 대문이 뒤에서 켜지면(스타일이 멀티가 아닐 때) 즉시 다시 내린다 */
    try {
      var g = document.getElementById('rk-gate');
      gateWatch = new MutationObserver(function () { if (S && S.style !== 'multi' && g && !g.hidden) { try { origGateHide(); } catch (e) {} } });
      gateWatch.observe(g, { attributes: true, attributeFilter: ['hidden', 'class', 'style'] });
    } catch (eGW) {}

    build();
    applyStyle(true);
    /* 대문 자체 부팅이 조금 늦게 show() 를 불러도 한 번 더 내린다 */
    [120, 500, 1200, 2400].forEach(function (ms) { setTimeout(function () { if (S.style !== 'multi') { try { origGateHide(); } catch (e) {} } }, ms); });
    /* 안내 화면 꾸밈 */
    try { new MutationObserver(function () { if ($('rkm')) enhanceRkm(); }).observe(document.documentElement, { attributes: true, childList: true, subtree: true }); } catch (eM2) {}
    enhanceRkm();
  }

  /* 저장값 불러오기 → DOM 준비되면 부팅 */
  S = load();
  window.rkLauncher753 = {
    state: function () { return { style: S.style, wp: S.wp, edit: S_UI.edit, home: clone(S.home), folders: clone(S.folders), photos: !!S.photo }; },
    setStyle: setStyle,
    reset: resetHome,
    openDrawer: openDrawer,
    closeDrawer: closeDrawer,
    openFolder: openFolder,
    apps: function () { return LIST.map(function (a) { return { id: a.id, label: a.label, name: a.name, lock: !!a.lock }; }); }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 60); });
  else setTimeout(boot, 60);
  setTimeout(boot, 900);
  setTimeout(boot, 2500);
})();
