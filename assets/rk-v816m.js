/* ══════════════════════════════════════════════════════════════════════════════
   v816m — 33차 미리보기 보조(로컬 전용 · 배포 보류 · 커밋·푸시·배포 금지)
   앱 안 «사용설명서» — 승인 시안 01 그대로
     · 필수 권한 3가지(카메라·마이크·위치) + [권한 한 번에 확인] → v816l 권한 팝업(showPerm('all'))
     · 전체 공개 목차 21개(홈 노출 10 + 상단 바·폴더·음성 11) — 각 항목 [자세히 ›] = /guide/<slug>.html
     · 실시간·음성 핵심 2(실시간 뉴스 · 전면 레키 1:1 음성방) — [자세히 ›] = /guide/<slug>.html
     · 맨 아래 🔒 관리자 전용 설명서(잠금) — PIN 4984 확인 후에만 전용 안내 5개 생성·표시
       (공개 목차·공개 홈페이지에는 관리자 상세 내용 0)
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816m) return;

  function $(s) { try { return document.querySelector(s); } catch (e) { return null; } }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function log(k, v) { try { window['__rk816m' + k] = v; } catch (e) {} }

  var GUIDE_BASE = 'guide/';   /* talk.html 기준 상대경로 — 배포 시 /rekka-24h/guide/<slug>.html · 로컬 /guide/<slug>.html */
  function guideHref(slug) { return GUIDE_BASE + slug + '.html'; }

  /* ── 공개 목차 21 + 핵심 2 (slug 은 /guide/<slug>.html 파일명과 1:1) ───────── */
  var HOME10 = [
    { slug: 'signup',   title: '가입하기',          desc: '사진 한 장으로 업체·고객 등록', ico: 'img:assets/widgets/01_signup.webp' },
    { slug: 'notice-tv', title: '공지사항 TV',       desc: '전국 공지·긴급 소식을 TV로',     ico: 'sv1' },
    { slug: 'dispatch', title: '바로출동요청',       desc: '위치·차량 확인 후 바로 접수',     ico: 'img:assets/widgets/03_dispatch.webp' },
    { slug: 'camera',   title: '만능 카메라',        desc: '찍는 순간 판독·서류까지 한 번에', ico: 'img:assets/widgets/04_camera.webp' },
    { slug: 'fare',     title: '견인요금계산기',      desc: '국토부 표준요금 즉시 계산',       ico: 'img:assets/widgets/05_fare.webp' },
    { slug: 'youtube',  title: '유튜브공식채널',       desc: '렉카연대 공식 영상 모아보기',      ico: 'img:assets/widgets/06_youtube.webp' },
    { slug: 'cctv',     title: '고속도로·국도 CCTV',  desc: '내 주변 도로 실시간 영상',        ico: 'img:assets/widgets/07_cctv.webp' },
    { slug: 'docscan',  title: '자동인식 카메라',      desc: '번호판·계기판 자동 인식',         ico: 'img:assets/widgets/08_docscan.webp' },
    { slug: 'manual',   title: '사용설명서',          desc: '지금 보고 있는 전체 안내',        ico: 'img:assets/widgets/09_manual.webp' },
    { slug: 'feedback', title: '피드백·개선 문의',     desc: '불편한 점은 말로 바로 제보',       ico: 'img:assets/widgets/10_feedback.webp' }
  ];
  var UI11 = [
    { slug: 'map',       title: '경로·지도',           desc: '출발지→도착지 최단 경로 한눈에', ico: 'sv2' },
    { slug: 'consent',   title: '구난동의서',          desc: '차주 서명·음성 동의까지 한 번에', ico: 'sv3' },
    { slug: 'feedoc',    title: '표준요금계산서 3장 세트', desc: '1 · 2-1 · 2-2 한 번에 발급', ico: 'sv4' },
    { slug: 'weather',   title: '날씨',               desc: '내 위치 기준 시간별 날씨·미세먼지', ico: 'sv5' },
    { slug: 'rekki-talk', title: '레키와 대화',         desc: '말로 묻고 바로 실행하는 1:1 대화', ico: 'rekki' },
    { slug: 'move',      title: '이동',               desc: '내 위치·목적지 길안내 바로 시작',  ico: 'sv6' },
    { slug: 'multi',     title: '멀티 모니터',          desc: '4채널을 한 화면에 동시에',        ico: 'sv7' },
    { slug: 'karaoke',   title: '노래방',             desc: '유튜브 반주와 함께 노래·점수',     ico: 'sv8' },
    { slug: 'naver',     title: '네이버',             desc: '업체·매장 검색 결과를 카드로',     ico: 'letter' },
    { slug: 'life',      title: '생활편의',            desc: '주유·주차·세차·정비 모아보기',     ico: 'sv9' },
    { slug: 'official',  title: '공식채널',            desc: '유튜브·블로그 공식 소식 한곳에',   ico: 'sv10' }
  ];
  var CORE2 = [
    { slug: 'livenews', title: '실시간 뉴스', desc: 'KBS · YTN · 연합뉴스TV를 한 자리에서', kind: 'news',
      tagline: '24시간 실시간', chips: ['KBS', 'YTN', '연합뉴스TV'] },
    { slug: 'voice-room', title: '전면 레키 1:1 음성방', desc: '화면 가득 레키와 1:1 음성 대화', kind: 'voice',
      tagline: '🎙 말로 다 한다', chips: ['“카메라 켜줘”', '“CCTV 보여줘”', '“계산서 열어”'] }
  ];
  var ALL23 = HOME10.concat(UI11).concat(CORE2.map(function (c) { return { slug: c.slug, title: c.title, desc: c.desc, core: true }; }));

  /* ── 관리자 전용 설명서 5개 (PIN 4984 확인 후에만 DOM 에 생성) ─────────────── */
  var ADMIN_ITEMS = [
    { t: 'ERP 등록',   d: '라이드 ERP · 업체·고객 등록 — 출동 내역을 ERP 규격으로 정리해 복사하고 업체·고객·차량 정보를 등록합니다.' },
    { t: '물류 관제',  d: '물류·법인 출동 관제 — 배차 현황과 도착·완료 상태를 보고, 상황실에서 일정을 조정합니다.' },
    { t: '청구/정산',  d: '청구서·견적서·세금계산서 — 라이드 청구, 회원결재·정산 내역을 한 화면에서 처리합니다.' },
    { t: '내 작업일보', d: '현장 수입·미수금·분배금 — 오늘 내 출동과 정산 요약을 나만 보는 작업일보로 확인합니다.' },
    { t: '전국 관제',  d: '전국 관제 지도·상황실 — 공개 라이브 전국관제와 상황실 멀티뷰로 전국 출동 현황을 봅니다.' }
  ];

  /* ── SVG 아이콘 (승인 시안 그대로) ──────────────────────────────────────── */
  var SVGS = {
    sv1: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="2.6" y="6.2" width="18.8" height="13" rx="2.8"/><path d="M8 2.9 12 6.2l4-3.3"/><path d="M7.2 11.6h5.4"/></svg>',
    sv2: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 21.2c-.3 0-.6-.1-.8-.3C10.6 20.3 5 15.4 5 10.1a7 7 0 1 1 14 0c0 5.3-5.6 10.2-6.2 10.8-.2.2-.5.3-.8.3Zm0-8.5a2.7 2.7 0 1 0 0-5.4 2.7 2.7 0 0 0 0 5.4Z"/></svg>',
    sv3: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2.8h8.2L19 7.6v13.6H6V2.8Z"/><path d="M14 2.8v5h5"/><path d="M9 12h6"/><path d="M9 15.6h6"/><path d="M9 19h3.6"/></svg>',
    sv4: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 3h13v18l-2.2-1.6L14 21l-2-1.6L10 21l-2.3-1.6L5.5 21V3Z"/><path d="M9 8h6"/><path d="M9 11.6h6"/><path d="M9 15.2h3.8"/></svg>',
    sv5: '<svg viewBox="0 0 24 24" fill="#fff"><circle cx="8.2" cy="8.2" r="3.2"/><path d="M8.2 2.2v1.4M2.4 8.2h1.4M4.1 4.1l1 1M12.3 4.1l-1 1M3.8 12.2l1-1" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/><path d="M8 19.6h9.4a3.3 3.3 0 0 0 .5-6.6 4.6 4.6 0 0 0-8.8-1.2A4 4 0 0 0 8 19.6Z"/></svg>',
    sv6: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M21 3 3 10.4l7.3 3.3L13.6 21 21 3Z"/></svg>',
    sv7: '<svg viewBox="0 0 24 24" fill="#fff"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>',
    sv8: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="2.6" width="6" height="11" rx="3"/><path d="M5.5 11.2a6.5 6.5 0 0 0 13 0"/><path d="M12 17.7v3.4"/><path d="M8.6 21.1h6.8"/></svg>',
    sv9: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M15.2 3.2a5.2 5.2 0 0 0-5 6.9L3 17.3V21h3.7l7.2-7.2a5.2 5.2 0 0 0 6.9-5l-3 3-2.7-.8-.8-2.7 3-3Z"/></svg>',
    sv10: '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 9.6v4.8l4.2.7V8.9l-4.2.7Z" fill="#fff"/><path d="M7.4 8.9 18.2 4.4v15.2L7.4 15.1"/><path d="M18.2 9.2a3 3 0 0 1 0 5.6"/><path d="M6 15.3l1.2 4.3"/></svg>'
  };

  function iconHtml(it) {
    var ico = it.ico || '';
    if (ico.indexOf('img:') === 0) return '<span class="m-ic" aria-hidden="true"><img src="' + esc(ico.slice(4)) + '" alt="" draggable="false" decoding="async"></span>';
    if (ico === 'rekki') return '<span class="m-ic rekki" aria-hidden="true"><img src="assets/rekki-mascot/rekki_hair_official.webp" alt="" draggable="false" decoding="async"></span>';
    if (ico === 'letter') return '<span class="m-ic letter" aria-hidden="true">N</span>';
    return '<span class="m-ic svg ' + esc(ico) + '" aria-hidden="true">' + (SVGS[ico] || '') + '</span>';
  }
  function rowHtml(it) {
    return '<a class="m-row" data-slug="' + esc(it.slug) + '" href="' + esc(guideHref(it.slug)) + '" target="_blank" rel="noopener" aria-label="' + esc(it.title) + ' — 홈페이지 상세 안내 (자세히)">'
      + iconHtml(it)
      + '<span class="m-tx"><b>' + esc(it.title) + '</b><span>' + esc(it.desc) + '</span></span>'
      + '<span class="m-detail">자세히 ›</span></a>';
  }
  function featHtml(c) {
    var eq = '<div class="m-eq" aria-hidden="true"><i style="height:6px"></i><i style="height:12px"></i><i style="height:8px"></i><i style="height:15px"></i><i style="height:10px"></i><i style="height:13px"></i><i style="height:5px"></i><i style="height:9px"></i><i style="height:14px"></i></div>';
    var visual = c.kind === 'news'
      ? '<div class="m-news-screen" aria-hidden="true"><div class="m-ns-top"><span class="m-ns-live">LIVE</span><b>뉴스</b></div><div class="m-ns-body"><span class="ln"></span><span class="ln w2"></span><span class="ln w3"></span><span class="pic"></span></div></div>'
      : '<div class="m-voice-img" aria-hidden="true"><img src="assets/rekki-mascot/rekki_hair_official.webp" alt="" draggable="false" decoding="async">' + eq + '</div>';
    var chips = c.chips.map(function (ch, i) {
      var cls = c.kind === 'news' ? (i === 0 ? 'kbs' : (i === 1 ? 'ytn' : 'yonhap')) : '';
      return '<span' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(ch) + '</span>';
    }).join('');
    var tag = c.kind === 'news'
      ? '<span class="m-tagline live"><i></i>' + esc(c.tagline) + '</span>'
      : '<span class="m-tagline talk">' + esc(c.tagline) + '</span>';
    return '<a class="m-feat ' + esc(c.kind) + '" data-slug="' + esc(c.slug) + '" href="' + esc(guideHref(c.slug)) + '" target="_blank" rel="noopener" aria-label="' + esc(c.title) + ' — 홈페이지 상세 안내 (자세히)">'
      + visual
      + '<div class="m-feat-t">' + tag + '<b>' + esc(c.title) + '</b><small>' + esc(c.desc) + '</small><div class="m-fchips">' + chips + '</div></div>'
      + '<span class="m-detail">자세히 ›</span></a>';
  }

  var OV = null;
  var state = { open: false, adminRevealed: false, at: 0 };

  function build() {
    if (OV && OV.parentNode) return OV;
    var d = document.createElement('div');
    d.id = 'rk816mManual';
    d.className = 'rk816m';
    d.hidden = true;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '사용설명서');
    d.innerHTML = ''
      + '<div class="m-bg" aria-hidden="true"></div>'
      + '<div class="m-panel">'
      +   '<header class="m-appbar">'
      +     '<button type="button" class="m-home" id="rk816mHome" aria-label="홈으로 복귀" title="홈으로 복귀"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2 3.5 10a1 1 0 0 0 .6 1.8H6v6.7A1.5 1.5 0 0 0 7.5 20h3.2v-5h2.6v5h3.2a1.5 1.5 0 0 0 1.5-1.5v-6.7h1.9a1 1 0 0 0 .6-1.8L12 3.2Z"/></svg></button>'
      +     '<div class="m-ab-t"><b>사용설명서</b><span>전체 공개 목차 21개 · 렉카연대 24시</span></div>'
      +     '<div class="m-ab-r"><button type="button" class="m-pill m-pill-fb" id="rk816mFb">개선문의</button><button type="button" class="m-pill m-pill-back" id="rk816mBack">복귀</button></div>'
      +   '</header>'
      +   '<div class="m-scroll" id="rk816mScroll">'
      +     '<section class="m-perm" aria-label="필수 권한 3가지">'
      +       '<div class="m-perm-h">'
      +         '<div class="m-sh-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2.2 4.8 5.1v6c0 4.5 3 8.4 7.2 10.7 4.2-2.3 7.2-6.2 7.2-10.7v-6L12 2.2Zm-1 13.6-3.2-3.2 1.4-1.4 1.8 1.8 4.4-4.4 1.4 1.4-5.8 5.8Z"/></svg></div>'
      +         '<div class="m-perm-t"><b>필수 권한 3가지</b><span>처음 한 번만 허용하면 끝나요</span></div>'
      +         '<span class="m-perm-note">필수</span>'
      +       '</div>'
      +       '<div class="m-perm-chips"><span class="m-pchip"><i>📷</i>카메라</span><span class="m-pchip"><i>🎤</i>마이크</span><span class="m-pchip"><i>📍</i>위치</span></div>'
      +       '<button type="button" class="m-perm-btn" id="rk816mPermBtn"><span class="ck">✓</span>권한 한 번에 확인<span class="arr">›</span></button>'
      +     '</section>'
      +     '<div class="m-tochead"><div class="m-tt"><b>전체 공개 목차</b><span class="m-cnt">21개</span></div><span class="m-th-note">자세히 › = 홈페이지 상세</span></div>'
      +     '<div class="m-grp"><span class="gi">🏠</span><b>홈 노출</b><span class="gc">10</span><i></i></div>'
      +     '<div class="m-rows" id="rk816mRowsHome">' + HOME10.map(rowHtml).join('') + '</div>'
      +     '<div class="m-grp"><span class="gi">🧩</span><b>상단 바·폴더·음성</b><span class="gc">11</span><i></i></div>'
      +     '<div class="m-rows" id="rk816mRowsUi">' + UI11.map(rowHtml).join('') + '</div>'
      +     '<div class="m-sechead"><span class="dot"></span><b>실시간 · 음성 핵심</b><span class="m-cnt">핵심 2</span></div>'
      +     '<div id="rk816mCore2">' + CORE2.map(featHtml).join('') + '</div>'
      +     '<div class="m-endribbon"><span class="ok">✓</span>전체 공개 목차 21개 끝<i></i></div>'
      +     '<div class="m-lockwrap">'
      +       '<div class="m-lockcard" id="rk816mLock">'
      +         '<div class="m-lk-top"><div class="m-lk-ico" aria-hidden="true">🔒</div><div class="m-lk-t"><b>관리자 전용 설명서 <em>(잠금)</em></b><span>관리자 비밀번호로만 열립니다 · 공개 목차에 표시 안 됨</span></div></div>'
      +         '<div class="m-lk-chips"><span>🔒 ERP 등록</span><span>🔒 물류 관제</span><span>🔒 청구/정산</span><span>🔒 내 작업일보</span><span>🔒 전국 관제</span></div>'
      +         '<button type="button" class="m-lk-btn" id="rk816mUnlockBtn">🔑 관리자 인증 후 열기</button>'
      +         '<div class="m-lk-note" id="rk816mLkNote">※ 위 5개 항목은 공개 목차에 나오지 않고 잠금 안에만 따로 보관됩니다.</div>'
      +         '<div class="m-lk-ok" id="rk816mLkOk" hidden><i>🔓</i><span>관리자 인증 완료 · 아래 전용 설명서가 열렸습니다</span><button type="button" id="rk816mRelock">다시 잠그기</button></div>'
      +       '</div>'
      +       '<div class="m-adminpanel" id="rk816mAdminPanel" hidden></div>'
      +     '</div>'
      +     '<div class="m-foot">렉카연대 24시 · <b>사용설명서</b> — 항목을 톡 하면 홈페이지 최종본의 해당 상세 안내로 이어집니다.</div>'
      +   '</div>'
      + '</div>';
    document.body.appendChild(d);
    OV = d;
    bind();
    return d;
  }

  function bind() {
    var b;
    if ((b = $('#rk816mHome'))) b.addEventListener('click', function (e) { e.preventDefault(); closeManual(); });
    if ((b = $('#rk816mBack'))) b.addEventListener('click', function (e) { e.preventDefault(); closeManual(); });
    if ((b = $('#rk816mFb'))) b.addEventListener('click', function (e) {
      e.preventDefault(); closeManual();
      setTimeout(function () { try { var t = T(); if (t && t.openFeedback) t.openFeedback(); } catch (e0) {} }, 80);
    });
    if ((b = $('#rk816mPermBtn'))) b.addEventListener('click', function (e) {
      e.preventDefault();
      try {
        if (window.__rk816l && typeof window.__rk816l.showPerm === 'function') window.__rk816l.showPerm('all', { reason: 'manual' });
        else if (typeof window.showPerm === 'function') window.showPerm('all', { reason: 'manual' });
      } catch (e0) {}
      log('PermAsk', { at: Date.now() });
    });
    if ((b = $('#rk816mUnlockBtn'))) b.addEventListener('click', function (e) { e.preventDefault(); askUnlock(); });
    if ((b = $('#rk816mRelock'))) b.addEventListener('click', function (e) { e.preventDefault(); relock(); });
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !isOpen()) return;
      var pin = document.getElementById('rk-pin-ask');
      if (pin && !pin.hidden) return;
      var pm = document.getElementById('rk816mPin');
      if (pm && !pm.hidden) { pm.hidden = true; return; }
      var perm = document.getElementById('rk816lPerm');
      if (perm && perm.classList && perm.classList.contains('is-on')) return;
      try { e.preventDefault(); } catch (e0) {}
      closeManual();
    });
  }

  /* ── 열기/닫기 — 옛 #talkGuide 를 실제로 열어 두고(스택·뒤로가기 유지) 시각만 매뉴얼로 교체 ── */
  function showOverlay() {
    var d = build();
    d.hidden = false;
    try { document.documentElement.classList.add('rk816m-open'); } catch (e0) {}
    var sc = $('#rk816mScroll'); if (sc) sc.scrollTop = 0;
    state.open = true; state.at = Date.now();
    syncAdminView();
    log('Open', { at: state.at });
  }
  function hideOverlay() {
    if (OV) OV.hidden = true;
    try { document.documentElement.classList.remove('rk816m-open'); } catch (e0) {}
    state.open = false;
    log('Close', { at: Date.now() });
  }
  function sync() {
    var gd = document.getElementById('talkGuide');
    var on = !!(gd && !gd.hidden);
    if (on) showOverlay(); else hideOverlay();
  }
  function watchGuide() {
    var gd = document.getElementById('talkGuide');
    if (!gd || gd.__rk816mWatched) return;
    gd.__rk816mWatched = 1;
    try {
      if (window.MutationObserver) new MutationObserver(function () { sync(); }).observe(gd, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e0) {}
    sync();
  }
  function openManual() {
    var t = T();
    var gd = document.getElementById('talkGuide');
    if (gd && gd.hidden) {
      if (t && typeof t.__rk816mOrigOpen === 'function') { try { t.__rk816mOrigOpen(); } catch (e0) {} }
    }
    showOverlay();
    return true;
  }
  function closeManual() {
    var t = T();
    var gd = document.getElementById('talkGuide');
    try { if (gd && !gd.hidden && t && typeof t.closeGuide === 'function') t.closeGuide(); } catch (e0) {}
    try { if (t) { window.__talkGuideOpen = false; } } catch (e1) {}
    hideOverlay();
    return true;
  }
  function isOpen() { return !!(OV && !OV.hidden); }

  /* ── 관리자 잠금 (PIN 4984 확인 후에만 전용 안내 5개 생성) ──────────────── */
  function adminOk() {
    try { if (String(localStorage.getItem('rk_admin_key_v1') || '') === '4984') return true; } catch (e0) {}
    try { var t = T(); if (t && t.state && t.state.adminUnlocked) return true; } catch (e1) {}
    return false;
  }
  function renderAdmin() {
    var p = $('#rk816mAdminPanel');
    if (!p) return;
    p.innerHTML = ''
      + '<div class="m-adminhd"><span class="ai" aria-hidden="true">🔓</span><div><b>관리자 전용 설명서</b><span>관리자 인증이 확인됐습니다 · 이 기기에서만 보입니다</span></div></div>'
      + '<ul class="m-adminlist">' + ADMIN_ITEMS.map(function (it, i) {
          return '<li><span class="ano" aria-hidden="true">' + (i + 1) + '</span><div><b>' + esc(it.t) + '</b><span>' + esc(it.d) + '</span></div></li>';
        }).join('') + '</ul>'
      + '<p class="m-adminnote">※ 관리자 전용 내용은 공개 목차와 홈페이지에는 표시되지 않고, 이 잠금 안에서만 보입니다.</p>';
    p.hidden = false;
    state.adminRevealed = true;
  }
  function syncAdminView() {
    var ok = adminOk();
    var btn = $('#rk816mUnlockBtn'), note = $('#rk816mLkNote'), lok = $('#rk816mLkOk'), p = $('#rk816mAdminPanel');
    if (ok) {
      if (btn) btn.hidden = true;
      if (note) note.hidden = true;
      if (lok) lok.hidden = false;
      if (p && !p.innerHTML) renderAdmin(); else if (p) p.hidden = false;
      state.adminRevealed = true;
    } else {
      if (btn) btn.hidden = false;
      if (note) note.hidden = false;
      if (lok) lok.hidden = true;
      if (p) { p.hidden = true; p.innerHTML = ''; }
      state.adminRevealed = false;
    }
  }
  function revealAdmin() {
    try {
      var t = T();
      if (t && typeof t.unlockAdmin === 'function') t.unlockAdmin();
      else localStorage.setItem('rk_admin_key_v1', '4984');
    } catch (e0) { try { localStorage.setItem('rk_admin_key_v1', '4984'); } catch (e1) {} }
    renderAdmin();
    var btn = $('#rk816mUnlockBtn'), note = $('#rk816mLkNote'), lok = $('#rk816mLkOk');
    if (btn) btn.hidden = true;
    if (note) note.hidden = true;
    if (lok) lok.hidden = false;
    setTimeout(function () { try { var pp = $('#rk816mAdminPanel'); if (pp && pp.scrollIntoView) pp.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e2) {} }, 90);
    log('AdminUnlocked', { at: Date.now() });
  }
  function askUnlock() {
    if (adminOk()) { revealAdmin(); return; }
    if (typeof window.rkPinAsk === 'function') {
      window.rkPinAsk({
        sub: '관리자 비밀번호 4자리를 넣으면 관리자 전용 설명서가 열립니다',
        status: '관리자 전용 설명서 (잠금)',
        goText: '열기',
        onOk: function () { revealAdmin(); }
      });
      log('PinAsk', { at: Date.now() });
      return;
    }
    openPinModal();
  }
  function pinModal() {
    var d = document.getElementById('rk816mPin');
    if (d) return d;
    d = document.createElement('div');
    d.id = 'rk816mPin'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '관리자 전용 설명서 잠금');
    d.innerHTML = ''
      + '<div class="m-pin-veil" id="rk816mPinVeil"></div>'
      + '<div class="m-pin-card">'
      +   '<div class="m-pin-hd"><div class="m-pin-ico" aria-hidden="true">🔒</div><div><b>관리자 전용 설명서 (잠금)</b><span>관리자 비밀번호 4자리를 넣어 주세요</span></div></div>'
      +   '<input id="rk816mPinIn" class="m-pin-in" type="password" inputmode="numeric" autocomplete="off" maxlength="8" placeholder="비밀번호 4자리" aria-label="관리자 비밀번호">'
      +   '<div class="m-pin-st" id="rk816mPinSt" role="alert"></div>'
      +   '<div class="m-pin-btns"><button type="button" class="m-pin-cancel" id="rk816mPinCancel">취소</button><button type="button" class="m-pin-go" id="rk816mPinGo">열기</button></div>'
      +   '<div class="m-pin-note">※ 관리자 전용 안내 5개는 비밀번호 확인 뒤에만 열립니다.</div>'
      + '</div>';
    document.body.appendChild(d);
    d.querySelector('#rk816mPinVeil').addEventListener('click', function () { d.hidden = true; });
    d.querySelector('#rk816mPinCancel').addEventListener('click', function () { d.hidden = true; });
    d.querySelector('#rk816mPinGo').addEventListener('click', function () { submitPin(); });
    d.querySelector('#rk816mPinIn').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); submitPin(); } });
    return d;
  }
  function submitPin() {
    var d = document.getElementById('rk816mPin'); if (!d || d.hidden) return false;
    var inp = d.querySelector('#rk816mPinIn'), st = d.querySelector('#rk816mPinSt');
    var v = clean(String((inp && inp.value) || '')).replace(/[^0-9]/g, '');
    if (v === '4984') {
      if (st) st.textContent = '';
      if (inp) inp.value = '';
      d.hidden = true;
      revealAdmin();
      log('PinOk', { at: Date.now() });
      return true;
    }
    if (st) st.textContent = v ? '비밀번호가 맞지 않아요. 다시 넣어 주세요.' : '비밀번호 4자리를 넣어 주세요.';
    if (inp) { inp.value = ''; try { inp.focus(); } catch (e0) {} }
    log('PinBad', { at: Date.now() });
    return false;
  }
  function openPinModal() {
    var d = pinModal();
    var inp = d.querySelector('#rk816mPinIn'), st = d.querySelector('#rk816mPinSt');
    if (inp) inp.value = '';
    if (st) st.textContent = '';
    d.hidden = false;
    log('PinAsk', { at: Date.now() });
    setTimeout(function () { try { inp.focus(); } catch (e0) {} }, 60);
  }
  function closePinModal() { var d = document.getElementById('rk816mPin'); if (d) d.hidden = true; }
  function relock() {
    try { localStorage.removeItem('rk_admin_key_v1'); } catch (e0) {}
    try { var t = T(); if (t && typeof t.lockAdmin === 'function') t.lockAdmin(); } catch (e1) {}
    syncAdminView();
    log('Relocked', { at: Date.now() });
  }

  function hookTalk() {
    var t = T();
    if (!t || t.__rk816mHooked) return !!t;
    try {
      if (typeof t.openGuide === 'function' && !t.__rk816mOrigOpen) t.__rk816mOrigOpen = t.openGuide;
      t.openGuide = function () { return openManual(); };
      t.__rk816mHooked = 1;
    } catch (e0) {}
    return true;
  }

  function init() {
    build();
    window.__rk816m = {
      version: '816m', at: Date.now(),
      GUIDE_BASE: GUIDE_BASE, guideHref: guideHref,
      HOME10: HOME10, UI11: UI11, CORE2: CORE2, ALL23: ALL23,
      open: openManual, close: closeManual, isOpen: isOpen,
      adminOk: adminOk, revealAdmin: revealAdmin, relock: relock, askUnlock: askUnlock, openPinModal: openPinModal, closePinModal: closePinModal, submitPin: submitPin,
      state: function () { return Object.assign({}, state, { open: isOpen(), adminOk: adminOk() }); }
    };
    watchGuide();
    hookTalk();
    try { window.addEventListener('load', function () { watchGuide(); hookTalk(); }); } catch (e0) {}
    try { setInterval(function () { if (!window.__talk || !window.__talk.__rk816mHooked) hookTalk(); var gd = document.getElementById('talkGuide'); if (gd && !gd.__rk816mWatched) watchGuide(); }, 600); } catch (e1) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
