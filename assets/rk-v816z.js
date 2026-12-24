/* ══════════════════════════════════════════════════════════════════════════════
   v816z — 45차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시·배포 금지)
     ① 바로출동 «누르면 바로 출동합니다» 15~16px · [🟢 내 위치 전송] 아래 6~8px 여백 (CSS)
     ② 멀티 모니터 — 지연 안내 텍스트를 «도로공사 지연 · 이전 화면» 짧은 1줄 칩으로 (CSS와 짝)
     ③ 멀티 모니터 — 머리줄 5개 맑은 밝은 반투명 유리 + 확대 [⤢] 밝은 유리 원형 (CSS)
     ④ 만능 카메라 — 문서 펴기(자동): 밝기/엣지 기반 4꼭짓점 자동 감지 → 원근 변환(호모그래피)으로
        반듯한 직사각형 문서로 펴서 저장 · 꼭짓점 4개 드래그 수동 미세 보정 · 원본 보존(되돌리기)
     ⑤ 장터마당(구 동영상 렉카 장터) — 당근형 3열 동영상 피드(예시 14개) · 기간 정렬(최신·1시간·오늘·이번 주·이번 달)
        · 입력 즉시 실시간 검색 · #태그 클릭 시 연관 영상 자동 묶음 · 등록 폼(동 단위 위치 자동 · 연락처 필수 · #태그 · 영상/서류 첨부)
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816z) return;
  var V = '816z';
  var html = document.documentElement;
  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function $$(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }

  /* ══ ② 멀티 모니터 — «도로공사 지연 · 이전 화면» 짧은 1줄 칩 ═══════════════════════ */
  var ITS_SHORT = '도로공사 지연 · 이전 화면';
  var ITS_LONG = '외부 도로공사 서버 일시 지연 중 — 마지막 정상 목록으로 표시';
  function fixItsNotes() {
    var ns = $$('.rk816x-its-note');
    for (var i = 0; i < ns.length; i++) {
      var n = ns[i];
      if (n.textContent !== ITS_SHORT) n.textContent = ITS_SHORT;
      if (n.getAttribute('title') !== ITS_LONG) { n.setAttribute('title', ITS_LONG); n.setAttribute('aria-label', ITS_LONG); }
      if (n.getAttribute('data-rk816z') !== '1') n.setAttribute('data-rk816z', '1');
    }
    if (ns.length) { try { window.__rk816zIts = { n: ns.length, short: ITS_SHORT, long: ITS_LONG, at: now() }; } catch (e0) {} }
    return ns.length;
  }

  /* ══ 메뉴 표기 — «동영상 렉카 장터» → «장터마당» (data-gl 은 유지해 클릭 연결 그대로) ═══ */
  function renameMenu() {
    var items = $$('.tr-gitem[data-gl="동영상 렉카 장터"]');
    for (var i = 0; i < items.length; i++) {
      var b = items[i].querySelector('b');
      if (b && b.textContent !== '장터마당') b.textContent = '장터마당';
      var al = items[i].getAttribute('aria-label') || '';
      if (al.indexOf('동영상 렉카 장터') >= 0) items[i].setAttribute('aria-label', al.replace('동영상 렉카 장터', '장터마당'));
      if (items[i].getAttribute('data-rkz') !== '1') items[i].setAttribute('data-rkz', '1');
    }
    return items.length;
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     ⑤ 장터마당 — 당근형 3열 동영상 피드
     ══════════════════════════════════════════════════════════════════════════════ */
  var ZKT_CATS = ['전체', '중고차', '렉카/부품', '전자', '금/귀금속', '옷/패션', '생활'];
  var ZKT_PERIODS = [['latest', '최신'], ['1h', '1시간'], ['today', '오늘'], ['week', '이번 주'], ['month', '이번 달']];
  var ZKT_ITEMS = [
    { id: 'z01', cat: '전자', ico: '📱', h1: '#bae6fd', h2: '#38bdf8', name: '아이폰 14 프로 256G 자급제', price: '780,000원', dong: '양평동', min: 5, dur: '0:42', tags: ['#아이폰', '#중고폰', '#전자'], desc: '배터리 91% · 케이스 2개 포함 · 직거래' },
    { id: 'z02', cat: '금/귀금속', ico: '💍', h1: '#fde68a', h2: '#f59e0b', name: '18K 금목걸이 18.4g 정품', price: '1,380,000원', dong: '목감동', min: 12, dur: '0:31', tags: ['#18k금', '#금목걸이', '#귀금속'], desc: '감정서 있음 · 실물 확인 후 직거래' },
    { id: 'z03', cat: '중고차', ico: '🚛', h1: '#bbf7d0', h2: '#22c55e', name: '2019 포터2 윈치 1톤', price: '2,350만원', dong: '화성 부곡동', min: 38, dur: '1:12', tags: ['#포터', '#윈치렉카', '#중고차'], desc: '12만km · 윈치 신품 교체 · 영상으로 360° 확인' },
    { id: 'z04', cat: '렉카/부품', ico: '⚙️', h1: '#c7d2fe', h2: '#6366f1', name: '윙바디 유압 실린더 5톤용', price: '320,000원', dong: '안산 상록구', min: 55, dur: '0:28', tags: ['#윙바디', '#유압실린더', '#포터부품'], desc: '누유 없음 · 동작 영상 첨부' },
    { id: 'z05', cat: '옷/패션', ico: '🧥', h1: '#fecaca', h2: '#f87171', name: '캐나다구스 패딩 (남성 L)', price: '420,000원', dong: '영등포', min: 190, dur: '0:35', tags: ['#패딩', '#겨울옷', '#중고의류'], desc: '3시즌 착용 · 오염 없음 · 세탁 완료' },
    { id: 'z06', cat: '생활', ico: '🧊', h1: '#d1fae5', h2: '#34d399', name: '삼성 비스포크 냉장고 600L', price: '650,000원', dong: '신화동', min: 310, dur: '0:52', tags: ['#냉장고', '#가전', '#생활'], desc: '2022년식 · 직거래 운반 협의' },
    { id: 'z07', cat: '중고차', ico: '🚐', h1: '#bfdbfe', h2: '#3b82f6', name: '2021 그랜드 스타렉스 11인승', price: '3,100만원', dong: '수암동', min: 560, dur: '1:30', tags: ['#스타렉스', '#중고차', '#승합차'], desc: '7만km · 실내 영상 확인' },
    { id: 'z08', cat: '전자', ico: '🎮', h1: '#a7f3d0', h2: '#10b981', name: '플레이스테이션 5 슬림 + 패드 2개', price: '480,000원', dong: '목감동', min: 1500, dur: '0:44', tags: ['#플스5', '#게임기', '#전자'], desc: '박스 있음 · 계정 초기화 완료' },
    { id: 'z09', cat: '금/귀금속', ico: '🪙', h1: '#fef08a', h2: '#eab308', name: '금니(18K) 정련 매입', price: '1g 86,000원', dong: '화성 동탄', min: 2900, dur: '0:19', tags: ['#금니', '#18k금', '#귀금속'], desc: '현장 계량 · 실물 확인 권장' },
    { id: 'z10', cat: '렉카/부품', ico: '🏗️', h1: '#fde68a', h2: '#d97706', name: '카고크레인 4.5m 붐', price: '2,800,000원', dong: '양평동', min: 5800, dur: '1:05', tags: ['#크레인', '#붐', '#렉카부품'], desc: '동작 영상 · 현장 확인 가능' },
    { id: 'z11', cat: '옷/패션', ico: '👟', h1: '#e9d5ff', h2: '#a855f7', name: '나이키 에어포스 270 (265)', price: '75,000원', dong: '안산', min: 8700, dur: '0:24', tags: ['#나이키', '#운동화', '#패션'], desc: '2회 착용 · 박스 있음' },
    { id: 'z12', cat: '생활', ico: '🏕️', h1: '#bae6fd', h2: '#0ea5e9', name: '캠핑 카트 + 테이블 세트', price: '95,000원', dong: '송산동', min: 17300, dur: '0:38', tags: ['#캠핑', '#레저', '#생활'], desc: '세트 일괄 · 영상 확인' },
    { id: 'z13', cat: '중고차', ico: '🚚', h1: '#fed7aa', h2: '#fb923c', name: '2017 25톤 윙바디', price: '4,800만원', dong: '화성 팔탄면', min: 32000, dur: '1:48', tags: ['#25톤', '#윙바디', '#중고차'], desc: '45만km · 정비 이력 있음' },
    { id: 'z14', cat: '전자', ico: '💻', h1: '#e0e7ff', h2: '#818cf8', name: 'LG 그램 17 (2022)', price: '690,000원', dong: '영등포', min: 50400, dur: '0:33', tags: ['#노트북', '#그램', '#전자'], desc: '배터리 88% · 충전기 포함' }
  ];
  var ZKT_LOC_KEY = 'rk816z_market_loc_v1';
  var ZKT_POSTS_KEY = 'rk816z_market_posts_v1';
  var Z = { q: '', cat: '전체', period: 'latest', tag: '', posts: [], shown: 0, related: 0, lastFilterAt: 0, loc: null, formOpen: false, opAt: 0 };

  function timeAgoTxt(m) {
    m = Math.max(0, Math.round(Number(m) || 0));
    if (m < 1) return '방금 전';
    if (m < 60) return m + '분 전';
    if (m < 1440) return Math.round(m / 60) + '시간 전';
    var d = Math.round(m / 1440);
    return d + '일 전';
  }
  function zktAll() { return Z.posts.concat(ZKT_ITEMS); }
  function minsSinceMidnight() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function periodLimit(p) {
    if (p === '1h') return 60;
    if (p === 'today') return minsSinceMidnight();
    if (p === 'week') return 7 * 24 * 60;
    if (p === 'month') return 30 * 24 * 60;
    return Infinity;
  }
  function inPeriod(it, p) { return (Number(it.min) || 0) <= periodLimit(p); }

  function zktCardHtml(it, isNew) {
    var tags = (it.tags || []).map(function (t) {
      return '<button type="button" class="zkt-tag" data-tag="' + esc(t) + '">' + esc(t) + '</button>';
    }).join('');
    return '<article class="zkt-card' + (isNew ? ' is-new' : '') + '" data-id="' + esc(it.id) + '" data-cat="' + esc(it.cat) + '" data-dong="' + esc(it.dong) + '" data-min="' + (Number(it.min) || 0) + '" data-tags="' + esc((it.tags || []).join(' ')) + '" data-name="' + esc(it.name) + '">'
      + '<button type="button" class="zkt-thumb" style="--h1:' + esc(it.h1 || '#ffd7a8') + ';--h2:' + esc(it.h2 || '#ff8a3d') + '" aria-label="' + esc(it.name) + ' — 예시 영상 보기">'
      +   '<span class="zkt-art" aria-hidden="true">' + esc(it.ico || '🎬') + '</span>'
      +   '<span class="zkt-ex">예시</span><span class="zkt-relb" hidden>연관</span>'
      +   '<span class="zkt-play">▶ 영상</span><span class="zkt-dur">' + esc(it.dur || '0:30') + '</span>'
      + '</button>'
      + '<div class="zkt-info">'
      +   '<b class="zkt-name">' + esc(it.name) + '</b>'
      +   '<span class="zkt-price">' + esc(it.price) + '</span>'
      +   '<span class="zkt-meta">' + esc(it.dong) + ' · ' + esc(timeAgoTxt(it.min)) + '</span>'
      +   '<div class="zkt-tags">' + tags + '</div>'
      + '</div>'
      + '</article>';
  }

  function zktHtml() {
    var periods = ZKT_PERIODS.map(function (p, i) {
      return '<button type="button" class="zkt-period' + (i === 0 ? ' on' : '') + '" data-zktp="' + p[0] + '" role="tab" aria-selected="' + (i === 0 ? 'true' : 'false') + '">' + p[1] + '</button>';
    }).join('');
    var cats = ZKT_CATS.map(function (c, i) {
      return '<button type="button" class="zkt-cat' + (i === 0 ? ' on' : '') + '" data-zktc="' + esc(c) + '" role="tab" aria-selected="' + (i === 0 ? 'true' : 'false') + '">' + esc(c) + '</button>';
    }).join('');
    var cards = ZKT_ITEMS.map(function (it) { return zktCardHtml(it, false); }).join('');
    return ''
      + '<div class="zkt-hd">'
      +   '<button type="button" class="zkt-back" id="rkzMktBack" aria-label="장터마당 닫기">‹</button>'
      +   '<div class="zkt-ttl"><b>장터마당</b><span class="zkt-soon">오픈 예정 · 예시</span></div>'
      +   '<button type="button" class="zkt-write" id="rkzMktWrite" aria-label="장터마당 글 올리기">＋ 글 올리기</button>'
      + '</div>'
      + '<div class="zkt-main">'
      +   '<div class="zkt-top">'
      +     '<div class="zkt-search"><span class="zkt-mag" aria-hidden="true">🔍</span>'
      +       '<input type="text" id="rkzMktQ" inputmode="search" enterkeyhint="search" aria-label="장터마당 검색 — 단어·#태그" placeholder="단어 · #태그 입력하면 바로 나와요" autocomplete="off">'
      +       '<button type="button" class="zkt-clr" id="rkzMktQClr" aria-label="검색어 지우기">✕</button></div>'
      +     '<p class="zkt-notice"><span><b>🤝 개인↔개인 직거래</b> · 플랫폼 개입 없음 · 불법·금지 물품 제외</span>'
      +       '<span>💎 금·고가품은 직거래 시 <b>실물 확인</b> 권장</span></p>'
      +     '<div class="zkt-periods" role="tablist" aria-label="기간 정렬">' + periods + '</div>'
      +     '<div class="zkt-cats" role="tablist" aria-label="품목">' + cats + '</div>'
      +     '<div class="zkt-feedhd"><b id="rkzMktCnt">14개 영상</b><span id="rkzMktSub">최신순 · 예시 데이터</span></div>'
      +     '<div class="zkt-rel" id="rkzMktRel" hidden></div>'
      +   '</div>'
      +   '<div class="zkt-feedwrap" id="rkzMktFeedWrap">'
      +     '<div class="zkt-grid" id="rkzMktGrid">' + cards + '</div>'
      +     '<div class="zkt-empty" id="rkzMktEmpty">조건에 맞는 영상이 없어요 — 다른 단어 · #태그로 찾아보세요.</div>'
      +     '<div class="zkt-footnote">⚠️ 예시 화면(오픈 예정) — 실제 동영상 업로드·서버 중개는 다음 단계에서 열려요. 개인↔개인 직거래이며 플랫폼은 거래에 개입하지 않습니다.</div>'
      +   '</div>'
      + '</div>';
  }

  function zktFormHtml() {
    return ''
      + '<div class="zkt-form-hd"><b>＋ 글 올리기</b><span>오픈 예정 미리보기 · 예시 저장</span>'
      +   '<button type="button" class="zkt-form-x" id="rkzRegClose" aria-label="글 올리기 닫기">✕</button></div>'
      + '<div class="zkt-form-body">'
      +   '<label class="zkt-fld"><span>① 위치 (동 단위 · 자동 입력·저장)</span>'
      +     '<div class="zkt-locrow"><input type="text" id="rkzRegLoc" readonly aria-label="위치 동 단위 자동 입력" value="위치 확인 중…">'
      +     '<button type="button" id="rkzRegLocBtn" aria-label="현재 위치 동 다시 확인">📍 새로고침</button></div></label>'
      +   '<label class="zkt-fld"><span>② 연락처 <em>* 필수</em></span>'
      +     '<input type="tel" id="rkzRegTel" inputmode="tel" maxlength="20" placeholder="010-0000-0000" aria-required="true" aria-label="연락처 필수">'
      +     '<em class="zkt-err" id="rkzRegTelErr" hidden>연락처를 입력해야 등록할 수 있어요</em></label>'
      +   '<label class="zkt-fld"><span>③ #태그 (달면 연관 영상이 자동으로 묶여요)</span>'
      +     '<input type="text" id="rkzRegTags" placeholder="예) #아이폰 #18k금 #포터부품" aria-label="해시태그"></label>'
      +   '<div class="zkt-fld"><span>④ 동영상 업로드</span>'
      +     '<div class="zkt-file"><input type="file" id="rkzRegVideo" accept="video/*" aria-label="동영상 업로드">'
      +     '<b id="rkzRegVideoName">선택 없음</b></div>'
      +     '<span class="zkt-hint">미리보기라 실서버 업로드 미연동 — 이 기기 화면에서만 보여요.</span></div>'
      +   '<div class="zkt-fld"><span>서류 사진 첨부 (등록증 등)</span>'
      +     '<div class="zkt-file"><input type="file" id="rkzRegDoc" accept="image/*" aria-label="서류 사진 첨부">'
      +     '<b id="rkzRegDocName">선택 없음</b></div>'
      +     '<span class="zkt-hint">등록증 같은 서류는 사진으로 첨부해요 · 주민번호·주소·연락처 등 개인정보는 가리고 올려 주세요.</span></div>'
      +   '<label class="zkt-fld"><span>제목</span><input type="text" id="rkzRegTitle" placeholder="예) 아이폰 14 프로 256G" aria-label="제목"></label>'
      +   '<label class="zkt-fld"><span>가격</span><input type="text" id="rkzRegPrice" placeholder="예) 780,000원" aria-label="가격"></label>'
      +   '<button type="button" class="zkt-form-save" id="rkzRegSubmit">등록하기 (예시 저장)</button>'
      +   '<p class="zkt-form-note">개인↔개인 직거래 · 상세 주소는 직거래 시 직접 공유해요 · 불법·거래 금지 물품은 등록할 수 없어요.</p>'
      + '</div>';
  }

  /* ── 동 단위 현재 위치 자동 ─────────────────────────────────────────────── */
  function stripMetro(n) {
    return String(n || '').replace(/^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)(특별시|광역시|특별자치시|특별자치도|도)?\s+/, '').trim();
  }
  function validDong(n) {
    n = clean(n);
    if (!n || n === '현위치' || n === '현재 위치') return '';
    return /(동|읍|면)(\s?\d+가)?$/.test(n) ? stripMetro(n) : '';
  }
  function dongFromAddress(a) {
    if (!a) return '';
    var gu = a.city_district || a.borough || a.county || a.city || a.town || '';
    var dong = a.quarter || a.suburb || a.village || a.neighbourhood || '';
    if (!dong) dong = a.town || '';
    if (!dong) return '';
    var out = [];
    if (gu && dong.indexOf(gu) < 0) out.push(gu);
    out.push(dong);
    return stripMetro(out.join(' '));
  }
  function reverseDong(lat, lng) {
    return new Promise(function (res) {
      try {
        var u = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=ko&zoom=18&addressdetails=1&lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lng);
        var timer = setTimeout(function () { res(''); }, 4200);
        fetch(u, { headers: { Accept: 'application/json' }, cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
          clearTimeout(timer); res(dongFromAddress((j && j.address) || null));
        })['catch'](function () { clearTimeout(timer); res(''); });
      } catch (e0) { res(''); }
    });
  }
  function getDong(force) {
    return new Promise(function (resolve) {
      var cached = null;
      try { cached = JSON.parse(localStorage.getItem(ZKT_LOC_KEY) || 'null'); } catch (e0) {}
      if (!force && cached && cached.dong && (now() - (cached.at || 0)) < 10 * 60000) { resolve(cached); return; }
      var mp = null; try { mp = (T() && T().state && T().state.mapPos) || null; } catch (e1) {}
      var fromMap = validDong(mp && mp.name);
      if (!force && fromMap && mp && isFinite(mp.lat) && isFinite(mp.lng)) {
        var out1 = { dong: fromMap, lat: Number(mp.lat), lng: Number(mp.lng), src: 'mapPos', at: now() };
        try { localStorage.setItem(ZKT_LOC_KEY, JSON.stringify(out1)); } catch (e2) {}
        resolve(out1); return;
      }
      function done(o) { resolve(o); }
      if (!navigator.geolocation) { done({ dong: '', lat: null, lng: null, src: 'none', at: now() }); return; }
      var fin = false;
      var guard = setTimeout(function () { if (!fin) { fin = true; done({ dong: '', lat: null, lng: null, src: 'timeout', at: now() }); } }, 5000);
      try {
        navigator.geolocation.getCurrentPosition(function (p) {
          var lat = p.coords.latitude, lng = p.coords.longitude;
          reverseDong(lat, lng).then(function (dn) {
            if (fin) return; fin = true; clearTimeout(guard);
            var o = { dong: dn || fromMap || '', lat: lat, lng: lng, src: dn ? 'nominatim' : 'gps', at: now() };
            if (o.dong) { try { localStorage.setItem(ZKT_LOC_KEY, JSON.stringify(o)); } catch (e3) {} }
            done(o);
          });
        }, function () {
          if (fin) return; fin = true; clearTimeout(guard);
          done({ dong: fromMap || '', lat: null, lng: null, src: 'denied', at: now() });
        }, { enableHighAccuracy: false, timeout: 4000, maximumAge: 60000 });
      } catch (e4) { if (!fin) { fin = true; clearTimeout(guard); done({ dong: '', lat: null, lng: null, src: 'error', at: now() }); } }
    });
  }
  function setRegLoc(dong, src) {
    var inp = id('rkzRegLoc'); if (!inp) return;
    var v = dong || '동 확인 실패 — 📍 새로고침';
    inp.value = v;
    try { window.__rk816zMktLoc = { dong: dong || '', src: src || '', at: now() }; } catch (e0) {}
  }
  function refreshRegLoc(force) {
    setRegLoc('', 'loading'); var inp = id('rkzRegLoc'); if (inp) inp.value = '위치 확인 중…';
    return getDong(force).then(function (o) {
      setRegLoc(o.dong, o.src);
      try { window.__rk816zMktLoc = { dong: o.dong || '', lat: o.lat, lng: o.lng, src: o.src, at: now() }; } catch (e0) {}
      return o;
    });
  }

  /* ── 필터 (입력 즉시 · #태그 연관 묶음) ──────────────────────────────────── */
  function zktTagMode(q) {
    var s = clean(q);
    if (!s) return '';
    var m = s.match(/^#[^\s#]+$/);
    if (m) return s;
    if (/^#[^\s#]+(\s+#[^\s#]+)+$/.test(s)) return s.split(/\s+/);
    return '';
  }
  function filterZkt() {
    var el = id('rk816xMkt'); if (!el || !el.__rkz) return;
    var grid = id('rkzMktGrid'); if (!grid) return;
    var q = clean((id('rkzMktQ') || {}).value || '');
    Z.q = q;
    var ql = q.toLowerCase();
    var tagMode = zktTagMode(q);
    var all = zktAll();
    var lim = periodLimit(Z.period);
    var shown = [], related = 0;

    /* 기간·품목 기본 거름 */
    var pool = all.filter(function (it) {
      if ((Number(it.min) || 0) > lim) return false;
      if (Z.cat !== '전체' && it.cat !== Z.cat) return false;
      return true;
    });
    /* #태그 모드 — 같은 태그 + 비슷한 품목 + 가까운 동네를 «연관»으로 자동 묶음 */
    if (tagMode) {
      var tagList = Array.isArray(tagMode) ? tagMode : [tagMode];
      var tl = tagList.map(function (t) { return t.toLowerCase(); });
      var exact = all.filter(function (it) {
        if ((Number(it.min) || 0) > lim) return false;
        var tg = (it.tags || []).map(function (t) { return t.toLowerCase(); });
        return tl.every(function (t) { return tg.indexOf(t) >= 0; });
      });
      var cats = {}, dongs = {}, tags = {};
      exact.forEach(function (it) { cats[it.cat] = 1; dongs[it.dong] = 1; (it.tags || []).forEach(function (t) { tags[t.toLowerCase()] = 1; }); });
      var relAll = all.filter(function (it) {
        if ((Number(it.min) || 0) > lim) return false;
        if (exact.indexOf(it) >= 0) return false;
        if (Z.cat !== '전체' && it.cat !== Z.cat) return false;
        if (cats[it.cat] || dongs[it.dong]) return true;
        var hit = false; (it.tags || []).forEach(function (t) { if (tags[t.toLowerCase()]) hit = true; });
        return hit;
      });
      exact.sort(function (a, b) { return (a.min || 0) - (b.min || 0); });
      relAll.sort(function (a, b) { return (a.min || 0) - (b.min || 0); });
      shown = exact.concat(relAll);
      related = relAll.length;
      Z.tag = tagList.join(' ');
      window.__rk816zMarketRel = { tag: Z.tag, exact: exact.length, related: related, total: shown.length };
    } else {
      Z.tag = '';
      var toks = ql ? ql.split(/\s+/).filter(Boolean) : [];
      shown = pool.filter(function (it) {
        if (!toks.length) return true;
        var hay = [it.name, it.price, it.dong, it.cat, (it.tags || []).join(' '), it.desc || ''].join(' ').toLowerCase();
        for (var i = 0; i < toks.length; i++) {
          var tk = toks[i];
          if (hay.indexOf(tk) < 0) return false;
        }
        return true;
      });
      shown.sort(function (a, b) { return (a.min || 0) - (b.min || 0); });
    }

    var shownIds = {};
    shown.forEach(function (it) { shownIds[it.id] = (Z.tag && shown.indexOf(it) >= 0) ? 1 : 0; });
    var relSet = {};
    if (Z.tag) { for (var si = 0; si < shown.length; si++) { relSet[shown[si].id] = si; } }
    var exactIds = {};
    if (Z.tag) {
      var tll = Z.tag.split(/\s+/).map(function (t) { return t.toLowerCase(); });
      all.forEach(function (it) {
        var tg = (it.tags || []).map(function (t) { return t.toLowerCase(); });
        var okAll = tll.every(function (t) { return tg.indexOf(t) >= 0; });
        if (okAll) exactIds[it.id] = 1;
      });
    }

    /* 카드 순서·표시 */
    $$('.zkt-card', grid).forEach(function (c) {
      var cid = c.getAttribute('data-id');
      var show = Object.prototype.hasOwnProperty.call(shownIds, cid);
      c.hidden = !show;
      var rb = c.querySelector('.zkt-relb');
      if (rb) rb.hidden = !(show && Z.tag && !exactIds[cid]);
    });
    shown.forEach(function (it) { var c = grid.querySelector('.zkt-card[data-id="' + it.id + '"]'); if (c) grid.appendChild(c); });

    Z.shown = shown.length;
    var cnt = id('rkzMktCnt'), sub = id('rkzMktSub'), emp = id('rkzMktEmpty'), rel = id('rkzMktRel');
    var plabel = '최신';
    for (var pi = 0; pi < ZKT_PERIODS.length; pi++) if (ZKT_PERIODS[pi][0] === Z.period) plabel = ZKT_PERIODS[pi][1];
    if (cnt) cnt.textContent = shown.length + '개 영상';
    if (sub) {
      if (Z.tag) sub.textContent = Z.tag + ' 연관 영상 ' + shown.length + '개 (같은 태그·비슷한 품목·가까운 동네)';
      else sub.textContent = plabel + (Z.cat !== '전체' ? ' · ' + Z.cat : '') + (q ? ' · «' + q + '»' : '') + ' · 예시 데이터';
    }
    if (emp) emp.classList.toggle('is-on', shown.length === 0);
    if (rel) {
      var chips = {};
      if (Z.tag) {
        shown.forEach(function (it) { (it.tags || []).forEach(function (t) { chips[t] = (chips[t] || 0) + 1; }); });
      } else if (q && shown.length) {
        shown.forEach(function (it) { (it.tags || []).forEach(function (t) { if (t.toLowerCase().indexOf(ql) >= 0 || ql.indexOf(t.toLowerCase()) >= 0 || true) chips[t] = (chips[t] || 0) + 1; }); });
      }
      var keys = Object.keys(chips).sort(function (a, b) { return chips[b] - chips[a]; }).slice(0, 8);
      if (keys.length && (Z.tag || q)) {
        rel.hidden = false;
        rel.innerHTML = '<b>' + esc(Z.tag ? ('「' + Z.tag + '」 연관 태그 자동 묶음') : '연관 태그') + '</b>' + keys.map(function (t) {
          return '<button type="button" data-reltag="' + esc(t) + '">' + esc(t) + ' ' + chips[t] + '</button>';
        }).join('');
      } else { rel.hidden = true; rel.innerHTML = ''; }
    }
    Z.lastFilterAt = now();
    try {
      window.__rk816zMarket = {
        open: !!(el.classList.contains('is-on')), q: q, cat: Z.cat, period: Z.period, tag: Z.tag,
        shown: shown.length, related: related, total: all.length,
        shownIds: shown.map(function (x) { return x.id; }), relIds: shown.filter(function (x) { return !exactIds[x.id]; }).map(function (x) { return x.id; }),
        posts: Z.posts.length, at: now()
      };
    } catch (e0) {}
  }

  function zktToast(msg) {
    var el = id('rk816xMkt'); if (!el) return;
    var t = el.querySelector('.zkt-toast');
    if (!t) { t = document.createElement('div'); t.className = 'zkt-toast'; el.appendChild(t); }
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(t.__tm); t.__tm = setTimeout(function () { t.classList.remove('is-on'); }, 2600);
    try { window.__rk816zToast = { msg: msg, at: now() }; } catch (e0) {}
  }

  function zktOpenForm() {
    var el = id('rk816xMkt'); if (!el) return false;
    var f = el.querySelector('.zkt-form'); if (!f) return false;
    Z.formOpen = true;
    f.classList.add('is-on');
    var err = id('rkzRegTelErr'); if (err) err.hidden = true;
    var tel = id('rkzRegTel'); if (tel) { tel.classList.remove('is-err'); }
    refreshRegLoc(false);
    try { window.__rk816zReg = { open: true, ok: null, at: now() }; } catch (e0) {}
    return true;
  }
  function zktCloseForm() {
    var el = id('rk816xMkt'); if (!el) return;
    var f = el.querySelector('.zkt-form'); if (f) f.classList.remove('is-on');
    Z.formOpen = false;
  }
  function parseTags(s) {
    s = clean(s);
    var out = [];
    var m = s.match(/#[^\s#]+/g) || [];
    m.forEach(function (t) { if (out.indexOf(t) < 0) out.push(t); });
    if (!out.length && s) {
      s.split(/[\s,]+/).forEach(function (w) { w = w.replace(/^#+/, ''); if (w && out.indexOf('#' + w) < 0) out.push('#' + w); });
    }
    return out.slice(0, 8);
  }
  function savePosts() {
    try { localStorage.setItem(ZKT_POSTS_KEY, JSON.stringify(Z.posts.slice(0, 20))); } catch (e0) {}
  }
  function zktSubmitReg() {
    var telEl = id('rkzRegTel'), errEl = id('rkzRegTelErr');
    if (!telEl) return false;
    var raw = clean(telEl.value);
    var digits = raw.replace(/\D/g, '');
    if (digits.length < 9) {
      telEl.classList.add('is-err');
      if (errEl) { errEl.hidden = false; errEl.textContent = raw ? '연락처를 다시 확인해 주세요 (숫자 9자리 이상)' : '연락처를 입력해야 등록할 수 있어요'; }
      try { telEl.focus(); } catch (e0) {}
      try { window.__rk816zReg = { open: true, ok: false, reason: raw ? 'contact_invalid' : 'contact_required', at: now() }; } catch (e1) {}
      zktToast('연락처는 꼭 입력해야 등록할 수 있어요');
      return false;
    }
    var loc = clean((id('rkzRegLoc') || {}).value || '');
    if (!loc || loc.indexOf('확인 중') >= 0 || loc.indexOf('실패') >= 0) {
      var c = null; try { c = JSON.parse(localStorage.getItem(ZKT_LOC_KEY) || 'null'); } catch (e2) {}
      loc = (c && c.dong) || '동네 미확인';
    }
    var tags = parseTags((id('rkzRegTags') || {}).value || '');
    if (!tags.length) tags = ['#장터마당'];
    var title = clean((id('rkzRegTitle') || {}).value || '') || '내 물건 팔아요';
    var price = clean((id('rkzRegPrice') || {}).value || '') || '가격 협의';
    var vidName = clean((id('rkzRegVideoName') || {}).textContent || '');
    var docName = clean((id('rkzRegDocName') || {}).textContent || '');
    var post = {
      id: 'p' + now().toString(36), cat: (Z.cat !== '전체' ? Z.cat : '생활'), ico: '🆕',
      h1: '#bbf7d0', h2: '#34d399', name: title, price: price, dong: loc, min: 0, dur: '0:15',
      tags: tags, desc: '내가 올린 글(예시)' + (vidName && vidName !== '선택 없음' ? ' · 영상: ' + vidName : '') + (docName && docName !== '선택 없음' ? ' · 서류: ' + docName : '')
    };
    Z.posts.unshift(post);
    savePosts();
    var grid = id('rkzMktGrid');
    if (grid) { var tmp = document.createElement('div'); tmp.innerHTML = zktCardHtml(post, true); grid.insertBefore(tmp.firstChild, grid.firstChild); }
    /* 저장된 위치(동) — localStorage 에 함께 저장 */
    try {
      var lc = JSON.parse(localStorage.getItem(ZKT_LOC_KEY) || '{}') || {};
      lc.dong = loc; lc.savedAt = now(); localStorage.setItem(ZKT_LOC_KEY, JSON.stringify(lc));
    } catch (e3) {}
    zktCloseForm();
    /* 새 글이 바로 보이게: 검색·품목 초기화 + 최신 */
    Z.cat = '전체'; Z.period = 'latest';
    var q = id('rkzMktQ'); if (q) q.value = '';
    $$('#rk816xMkt .zkt-cat').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-zktc') === '전체'); });
    $$('#rk816xMkt .zkt-period').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-zktp') === 'latest'); });
    filterZkt();
    var st = { open: false, ok: true, postId: post.id, dong: loc, tel: digits, tags: tags, video: vidName, doc: docName, at: now() };
    try { window.__rk816zReg = st; } catch (e4) {}
    zktToast('등록 완료(예시) · ' + loc + ' · ' + tags.join(' ') + ' · 서버 업로드 미연동');
    try { window.__rk816zPosts = Z.posts.slice(); } catch (e5) {}
    return true;
  }

  function bindZkt(el) {
    if (el.__rkzBound) return;
    el.__rkzBound = 1;
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rkzMktBack')) { e.preventDefault(); closeMarketZ(); return; }
      if (t.closest('#rkzMktWrite')) { e.preventDefault(); zktOpenForm(); return; }
      if (t.closest('#rkzRegClose')) { e.preventDefault(); zktCloseForm(); return; }
      if (t.closest('#rkzRegLocBtn')) { e.preventDefault(); refreshRegLoc(true); return; }
      if (t.closest('#rkzRegSubmit')) { e.preventDefault(); zktSubmitReg(); return; }
      var per = t.closest('.zkt-period');
      if (per) {
        Z.period = per.getAttribute('data-zktp') || 'latest';
        $$('.zkt-period', el).forEach(function (b) { b.classList.toggle('on', b === per); b.setAttribute('aria-selected', b === per ? 'true' : 'false'); });
        filterZkt(); return;
      }
      var cat = t.closest('.zkt-cat');
      if (cat) {
        Z.cat = cat.getAttribute('data-zktc') || '전체';
        $$('.zkt-cat', el).forEach(function (b) { b.classList.toggle('on', b === cat); b.setAttribute('aria-selected', b === cat ? 'true' : 'false'); });
        var q0 = id('rkzMktQ'); if (q0) q0.value = '';
        filterZkt(); return;
      }
      var tag = t.closest('.zkt-tag');
      if (tag) {
        var tv = tag.getAttribute('data-tag') || '';
        var q = id('rkzMktQ'); if (q) { q.value = tv; try { q.focus(); } catch (e0) {} }
        filterZkt(); return;
      }
      var rt = t.closest('[data-reltag]');
      if (rt) {
        var rv = rt.getAttribute('data-reltag') || '';
        var q2 = id('rkzMktQ'); if (q2) q2.value = rv;
        filterZkt(); return;
      }
      if (t.closest('#rkzMktQClr')) {
        var q3 = id('rkzMktQ'); if (q3) q3.value = '';
        filterZkt(); return;
      }
      var thumb = t.closest('.zkt-thumb');
      if (thumb) {
        var card = thumb.closest('.zkt-card');
        var nm = card ? (card.getAttribute('data-name') || '') : '';
        zktToast('🎬 «' + nm + '» — 예시 영상(오픈 예정 · 실서버 영상 재생은 다음 단계)');
        return;
      }
    });
    el.addEventListener('input', function (e) {
      var t = e.target; if (!t) return;
      if (t.id === 'rkzMktQ') { filterZkt(); return; }
      if (t.id === 'rkzRegTel') { t.classList.remove('is-err'); var er = id('rkzRegTelErr'); if (er) er.hidden = true; return; }
    });
    el.addEventListener('change', function (e) {
      var t = e.target; if (!t) return;
      if (t.id === 'rkzRegVideo') { var b = id('rkzRegVideoName'); if (b) b.textContent = (t.files && t.files[0]) ? t.files[0].name : '선택 없음'; }
      if (t.id === 'rkzRegDoc') { var b2 = id('rkzRegDocName'); if (b2) b2.textContent = (t.files && t.files[0]) ? t.files[0].name : '선택 없음'; }
    });
  }

  function ensureZkt() {
    var el = id('rk816xMkt');
    if (!el) {
      el = document.createElement('div'); el.id = 'rk816xMkt'; el.className = 'mkt-root';
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
      document.body.appendChild(el);
    }
    if (!el.__rkz) {
      el.__rkz = 1;
      el.setAttribute('data-rkz', '1');
      el.setAttribute('aria-label', '장터마당 — 개인↔개인 직거래 동영상 장터 (오픈 예정)');
      el.innerHTML = zktHtml() + '<div class="zkt-form" id="rkzMktForm">' + zktFormHtml() + '</div>';
      bindZkt(el);
      try { Z.posts = JSON.parse(localStorage.getItem(ZKT_POSTS_KEY) || '[]') || []; } catch (e0) { Z.posts = []; }
      if (Z.posts.length) {
        var grid = id('rkzMktGrid');
        Z.posts.slice().reverse().forEach(function (p) {
          if (grid) { var tmp = document.createElement('div'); tmp.innerHTML = zktCardHtml(p, false); grid.insertBefore(tmp.firstChild, grid.firstChild); }
        });
      }
      filterZkt();
    }
    return el;
  }
  function openMarketZ() {
    var el = ensureZkt();
    el.classList.add('is-on'); html.classList.add('rk816x-mkt-on');
    Z.opAt = now();
    filterZkt();
    try { if (window.rkHistPushFn) window.rkHistPushFn('rk816z-market', function () { closeMarketZ(); }); } catch (e0) {}
    try { window.__rk816zMarket = Object.assign({}, window.__rk816zMarket || {}, { open: true, at: now() }); } catch (e1) {}
    return true;
  }
  function closeMarketZ() {
    var el = id('rk816xMkt');
    if (el) { el.classList.remove('is-on'); zktCloseForm(); }
    html.classList.remove('rk816x-mkt-on');
    try { window.__rk816zMarket = Object.assign({}, window.__rk816zMarket || {}, { open: false, at: now() }); } catch (e0) {}
    return true;
  }
  try { window.rk816xMarketOpen = openMarketZ; } catch (e0) {}
  try { window.rk816zMarketOpen = openMarketZ; window.rk816zMarketClose = closeMarketZ; } catch (e1) {}

  /* ══════════════════════════════════════════════════════════════════════════════
     ④ 만능 카메라 — 문서 펴기(자동) : 4모서리 감지 + 호모그래피 원근 보정
     ══════════════════════════════════════════════════════════════════════════════ */
  var D = {
    open: false, src: '', img: null, natW: 0, natH: 0, corners: null, initial: null,
    auto: null, target: '', shotIndex: -1, shotId: '', drag: -1, scale: 1, cw: 0, ch: 0,
    applied: 0, undos: 0, lastOut: null, lastMs: 0, fromCam: false
  };

  function loadImg(url) {
    return new Promise(function (res) {
      try {
        var im = new Image();
        im.onload = function () { res(im); };
        im.onerror = function () { res(null); };
        im.src = url;
      } catch (e0) { res(null); }
    });
  }
  function dist(a, b) { return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)); }
  function quadArea(c) {
    var s = 0;
    for (var i = 0; i < c.length; i++) { var a = c[i], b = c[(i + 1) % c.length]; s += a.x * b.y - b.x * a.y; }
    return Math.abs(s) / 2;
  }

  /* ── 픽셀 기반 4모서리 자동 감지 (밝기 Otsu → 가장 큰 덩어리 → 볼록껍질 → 최대 넓이 4각형) ── */
  function detectQuadPixels(img, opts) {
    opts = opts || {};
    var minComp = (opts.minComp != null) ? Number(opts.minComp) : 0.05;
    var minFrac = (opts.minFrac != null) ? Number(opts.minFrac) : 0.05;
    var minRatio = (opts.minRatio != null) ? Number(opts.minRatio) : 0.80;
    try {
      var sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
      if (!sw || !sh) return null;
      var maxD = 560;
      var sc = Math.min(1, maxD / Math.max(sw, sh));
      var w = Math.max(24, Math.round(sw * sc)), h = Math.max(24, Math.round(sh * sc));
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, w, h);
      var data = ctx.getImageData(0, 0, w, h).data;
      var N = w * h;
      var gray = new Uint8Array(N), hist = new Uint32Array(256);
      for (var i = 0, j = 0; i < N; i++, j += 4) {
        var g = (data[j] * 77 + data[j + 1] * 150 + data[j + 2] * 29) >> 8;
        gray[i] = g; hist[g]++;
      }
      /* Otsu 문턱값 */
      var sum = 0; for (var t = 0; t < 256; t++) sum += t * hist[t];
      var sumB = 0, wB = 0, maxVar = -1, thr = 127;
      for (var t2 = 0; t2 < 256; t2++) {
        wB += hist[t2]; if (!wB) continue; var wF = N - wB; if (!wF) break;
        sumB += t2 * hist[t2];
        var mB = sumB / wB, mF = (sum - sumB) / wF;
        var vr = wB * wF * (mB - mF) * (mB - mF);
        if (vr > maxVar) { maxVar = vr; thr = t2; }
      }
      /* 테두리(배경) 평균 밝기 */
      var bm = 0, bc = 0;
      for (var x = 0; x < w; x++) { bm += gray[x] + gray[(h - 1) * w + x]; bc += 2; }
      for (var y = 0; y < h; y++) { bm += gray[y * w] + gray[y * w + w - 1]; bc += 2; }
      bm /= Math.max(1, bc);

      function tryMask(inv) {
        var mask = new Uint8Array(N);
        for (var k = 0; k < N; k++) mask[k] = inv ? (gray[k] < thr ? 1 : 0) : (gray[k] > thr ? 1 : 0);
        /* 가장 큰 연결 덩어리 (4-이웃) */
        var label = new Uint8Array(N), stack = new Int32Array(N);
        var bestArea = 0, bestRoot = -1;
        for (var s = 0; s < N; s++) {
          if (!mask[s] || label[s]) continue;
          var sp = 0, area = 0; stack[sp++] = s; label[s] = 1;
          while (sp) {
            var p = stack[--sp]; area++;
            var px = p % w, py = (p / w) | 0;
            if (px > 0 && mask[p - 1] && !label[p - 1]) { label[p - 1] = 1; stack[sp++] = p - 1; }
            if (px < w - 1 && mask[p + 1] && !label[p + 1]) { label[p + 1] = 1; stack[sp++] = p + 1; }
            if (py > 0 && mask[p - w] && !label[p - w]) { label[p - w] = 1; stack[sp++] = p - w; }
            if (py < h - 1 && mask[p + w] && !label[p + w]) { label[p + w] = 1; stack[sp++] = p + w; }
          }
          if (area > bestArea) { bestArea = area; bestRoot = s; }
        }
        if (bestRoot < 0 || bestArea < N * minComp) return null;
        /* 표시 다시 칠하기 + 경계점 수집 */
        var inComp = new Uint8Array(N); var sp2 = 0; stack[sp2++] = bestRoot; inComp[bestRoot] = 1;
        var bpts = [];
        while (sp2) {
          var q = stack[--sp2];
          var qx = q % w, qy = (q / w) | 0;
          var edge = false;
          if (qx > 0) { if (!mask[q - 1]) edge = true; else if (!inComp[q - 1]) { inComp[q - 1] = 1; stack[sp2++] = q - 1; } } else edge = true;
          if (qx < w - 1) { if (!mask[q + 1]) edge = true; else if (!inComp[q + 1]) { inComp[q + 1] = 1; stack[sp2++] = q + 1; } } else edge = true;
          if (qy > 0) { if (!mask[q - w]) edge = true; else if (!inComp[q - w]) { inComp[q - w] = 1; stack[sp2++] = q - w; } } else edge = true;
          if (qy < h - 1) { if (!mask[q + w]) edge = true; else if (!inComp[q + w]) { inComp[q + w] = 1; stack[sp2++] = q + w; } } else edge = true;
          if (edge) bpts.push({ x: qx, y: qy });
        }
        if (bpts.length < 12) return null;
        /* 볼록 껍질 (Andrew monotone chain) */
        bpts.sort(function (a, b) { return a.x - b.x || a.y - b.y; });
        function cross(o, a, b) { return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x); }
        var lower = [];
        for (var a1 = 0; a1 < bpts.length; a1++) {
          while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], bpts[a1]) <= 0) lower.pop();
          lower.push(bpts[a1]);
        }
        var upper = [];
        for (var a2 = bpts.length - 1; a2 >= 0; a2--) {
          while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], bpts[a2]) <= 0) upper.pop();
          upper.push(bpts[a2]);
        }
        lower.pop(); upper.pop();
        var hull = lower.concat(upper);
        if (hull.length < 4) return null;
        /* 꼭짓점 후보 — 네 방향 극값 */
        var tl = hull[0], tr = hull[0], br = hull[0], bl = hull[0];
        var vTL = Infinity, vTR = -Infinity, vBR = -Infinity, vBL = Infinity;
        var cx = 0, cy = 0;
        for (var k2 = 0; k2 < hull.length; k2++) {
          var pp = hull[k2]; cx += pp.x; cy += pp.y;
          var a = pp.x + pp.y, b = pp.x - pp.y;
          if (a < vTL) { vTL = a; tl = pp; }
          if (b > vTR) { vTR = b; tr = pp; }
          if (a > vBR) { vBR = a; br = pp; }
          if (b < vBL) { vBL = b; bl = pp; }
        }
        cx /= hull.length; cy /= hull.length;
        var quad = [ { x: tl.x, y: tl.y }, { x: tr.x, y: tr.y }, { x: br.x, y: br.y }, { x: bl.x, y: bl.y } ];
        /* 최대 넓이 4각형으로 꼭짓점 다듬기 (볼록껍질 위에서 2회) */
        for (var pass = 0; pass < 2; pass++) {
          for (var ci = 0; ci < 4; ci++) {
            var vx = quad[ci].x - cx, vy = quad[ci].y - cy;
            var baseA = quadArea(quad), best = quad[ci];
            for (var hk = 0; hk < hull.length; hk++) {
              var hp = hull[hk]; var hx = hp.x - cx, hy = hp.y - cy;
              var dot = hx * vx + hy * vy;
              if (dot <= 0.25 * Math.sqrt((hx * hx + hy * hy) * (vx * vx + vy * vy))) continue;
              var trial = [quad[0], quad[1], quad[2], quad[3]]; trial[ci] = { x: hp.x, y: hp.y };
              var ar = quadArea(trial);
              if (ar > baseA + 0.5) { baseA = ar; best = trial[ci]; }
            }
            quad[ci] = { x: best.x, y: best.y };
          }
        }
        /* 같은 점/뒤집힘 방지 */
        for (var u = 0; u < 4; u++) { if (dist(quad[u], quad[(u + 1) % 4]) < 4) return null; }
        var qa = quadArea(quad), ha = quadArea(hull);
        var ratio = ha > 0 ? qa / ha : 0;
        var frac = qa / (w * h);
        var ok = ratio >= minRatio && frac >= minFrac && frac <= 0.985 && bestArea >= N * minComp;
        return { ok: ok, quad: quad, ratio: ratio, areaFrac: frac, compFrac: bestArea / N, hullN: hull.length, w: w, h: h, sc: sc, thr: thr, borderMean: bm, inv: inv };
      }

      var r1 = tryMask(false), r2 = tryMask(true);
      var cands = [r1, r2].filter(Boolean);
      if (!cands.length) return null;
      cands.sort(function (a, b) {
        var sa = (a.ok ? 2 : 0) + a.ratio * 0.8 + Math.min(1, a.areaFrac) * 0.3 - (a.inv ? 0.25 : 0);
        var sb = (b.ok ? 2 : 0) + b.ratio * 0.8 + Math.min(1, b.areaFrac) * 0.3 - (b.inv ? 0.25 : 0);
        return sb - sa;
      });
      var best = cands[0];
      /* 작업 좌표 → 원본 좌표 */
      var invS = 1 / best.sc;
      var corners = best.quad.map(function (p) { return { x: Math.round(p.x * invS), y: Math.round(p.y * invS) }; });
      return { ok: best.ok, corners: corners, ratio: best.ratio, areaFrac: best.areaFrac, compFrac: best.compFrac, thr: best.thr, borderMean: Math.round(best.borderMean), inv: best.inv, workW: best.w, workH: best.h };
    } catch (e0) { return null; }
  }

  /* ── 호모그래피: 출력 직사각형(px) → 원본 4각형 ────────────────────────────── */
  function solveH(dst, src) {
    var A = [], b = [];
    for (var i = 0; i < 4; i++) {
      var x = dst[i].x, y = dst[i].y, u = src[i].x, v = src[i].y;
      A.push([x, y, 1, 0, 0, 0, -x * u, -y * u]); b.push(u);
      A.push([0, 0, 0, x, y, 1, -x * v, -y * v]); b.push(v);
    }
    var n = 8;
    for (var c = 0; c < n; c++) {
      var piv = c;
      for (var r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
      if (Math.abs(A[piv][c]) < 1e-12) return null;
      var tmpA = A[c]; A[c] = A[piv]; A[piv] = tmpA;
      var tmpB = b[c]; b[c] = b[piv]; b[piv] = tmpB;
      var div = A[c][c];
      for (var cc = c; cc < n; cc++) A[c][cc] /= div;
      b[c] /= div;
      for (var r2 = 0; r2 < n; r2++) {
        if (r2 === c) continue;
        var f = A[r2][c]; if (!f) continue;
        for (var cc2 = c; cc2 < n; cc2++) A[r2][cc2] -= f * A[c][cc2];
        b[r2] -= f * b[c];
      }
    }
    return b; /* [a,b,c,d,e,f,g,h] */
  }
  function warpQuad(img, corners, opts) {
    opts = opts || {};
    var sw = img.naturalWidth || img.width, sh = img.naturalHeight || img.height;
    var TL = corners[0], TR = corners[1], BR = corners[2], BL = corners[3];
    var wTop = dist(TL, TR), wBot = dist(BL, BR), hL = dist(TL, BL), hR = dist(TR, BR);
    var outW = Math.max(16, Math.round(Math.max(wTop, wBot)));
    var outH = Math.max(16, Math.round(Math.max(hL, hR)));
    var maxSide = opts.maxSide || 1600;
    if (Math.max(outW, outH) > maxSide) { var k = maxSide / Math.max(outW, outH); outW = Math.round(outW * k); outH = Math.round(outH * k); }
    outW = Math.max(80, outW); outH = Math.max(80, outH);
    var dst = [ { x: 0, y: 0 }, { x: outW, y: 0 }, { x: outW, y: outH }, { x: 0, y: outH } ];
    var Hh = solveH(dst, [TL, TR, BR, BL]);
    if (!Hh) return null;
    /* 원본 → 작업 캔버스 (최대 2000px) */
    var ssc = Math.min(1, 2000 / Math.max(sw, sh));
    var cw = Math.max(2, Math.round(sw * ssc)), ch = Math.max(2, Math.round(sh * ssc));
    var scv = document.createElement('canvas'); scv.width = cw; scv.height = ch;
    var sctx = scv.getContext('2d', { willReadFrequently: true });
    sctx.drawImage(img, 0, 0, cw, ch);
    var sd = sctx.getImageData(0, 0, cw, ch).data;
    var ocv = document.createElement('canvas'); ocv.width = outW; ocv.height = outH;
    var octx = ocv.getContext('2d');
    var oim = octx.createImageData(outW, outH);
    var od = oim.data;
    var a = Hh[0], b = Hh[1], c = Hh[2], d = Hh[3], e = Hh[4], f = Hh[5], g = Hh[6], h = Hh[7];
    for (var y = 0; y < outH; y++) {
      var xg = g * y + 1 - 0; /* placeholder to keep math clear below */
      for (var x = 0; x < outW; x++) {
        var den = g * x + h * y + 1;
        if (Math.abs(den) < 1e-9) den = 1e-9;
        var u = (a * x + b * y + c) / den, v = (d * x + e * y + f) / den;
        var ux = u * ssc, vy2 = v * ssc;
        if (ux < 0) ux = 0; else if (ux > cw - 1) ux = cw - 1;
        if (vy2 < 0) vy2 = 0; else if (vy2 > ch - 1) vy2 = ch - 1;
        var x0 = Math.floor(ux), y0 = Math.floor(vy2);
        var x1 = x0 < cw - 1 ? x0 + 1 : x0, y1 = y0 < ch - 1 ? y0 + 1 : y0;
        var fx = ux - x0, fy = vy2 - y0;
        var i00 = (y0 * cw + x0) * 4, i10 = (y0 * cw + x1) * 4, i01 = (y1 * cw + x0) * 4, i11 = (y1 * cw + x1) * 4;
        var w00 = (1 - fx) * (1 - fy), w10 = fx * (1 - fy), w01 = (1 - fx) * fy, w11 = fx * fy;
        var o = (y * outW + x) * 4;
        od[o] = sd[i00] * w00 + sd[i10] * w10 + sd[i01] * w01 + sd[i11] * w11;
        od[o + 1] = sd[i00 + 1] * w00 + sd[i10 + 1] * w10 + sd[i01 + 1] * w01 + sd[i11 + 1] * w11;
        od[o + 2] = sd[i00 + 2] * w00 + sd[i10 + 2] * w10 + sd[i01 + 2] * w01 + sd[i11 + 2] * w11;
        od[o + 3] = 255;
      }
    }
    /* 문서 대비 살짝 올리기 (밝기 분포 p2~p98 스트레치, 70% 섞기) — 글씨 선명하게 */
    if (opts.enhance !== false) {
      try {
        var hi = new Uint32Array(256), tot = outW * outH;
        for (var q = 0; q < tot; q++) {
          var oo = q * 4;
          var lum = (od[oo] * 77 + od[oo + 1] * 150 + od[oo + 2] * 29) >> 8;
          hi[lum]++;
        }
        function pct(p) { var acc = 0, tgt = tot * p; for (var i2 = 0; i2 < 256; i2++) { acc += hi[i2]; if (acc >= tgt) return i2; } return 255; }
        var lo = pct(0.02), hg = pct(0.98);
        if (hg - lo >= 40 && hg <= 253) {
          var lut = new Uint8Array(256), span = hg - lo, mix = 0.7;
          for (var v2 = 0; v2 < 256; v2++) {
            var st = Math.max(0, Math.min(255, (v2 - lo) / span * 255));
            lut[v2] = Math.round(v2 + (st - v2) * mix);
          }
          for (var q2 = 0; q2 < tot; q2++) {
            var o2 = q2 * 4;
            od[o2] = lut[od[o2]]; od[o2 + 1] = lut[od[o2 + 1]]; od[o2 + 2] = lut[od[o2 + 2]];
          }
        }
      } catch (eE) {}
    }
    octx.putImageData(oim, 0, 0);
    var url = ocv.toDataURL('image/jpeg', 0.92);
    return { dataUrl: url, w: outW, h: outH };
  }

  /* ── 미리보기 오버레이 ───────────────────────────────────────────────────── */
  function ensureDocOverlay() {
    var el = id('rkzDoc');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rkzDoc'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '문서 펴기(자동) — 4꼭짓점 보정');
    el.innerHTML = ''
      + '<div class="rkz-doc-hd"><b>📄 문서 펴기(자동)</b><span class="rkz-doc-badge" id="rkzDocBadge">자동 감지 중…</span>'
      + '<button type="button" class="rkz-doc-x" id="rkzDocX" aria-label="문서 펴기 닫기">✕</button></div>'
      + '<div class="rkz-doc-stage"><canvas id="rkzDocCanvas" aria-label="문서 4꼭짓점 미리보기 — 꼭짓점을 끌어 조정"></canvas>'
      + '<div class="rkz-doc-hint" id="rkzDocHint">꼭짓점 4개를 끌어 미세 조정할 수 있어요</div></div>'
      + '<div class="rkz-doc-bar">'
      +   '<button type="button" id="rkzDocAuto" aria-label="자동 감지 다시">↻ 다시 자동</button>'
      +   '<button type="button" id="rkzDocCancel" aria-label="취소">취소</button>'
      +   '<button type="button" class="rkz-doc-apply" id="rkzDocApply" aria-label="반듯하게 펴서 저장">반듯하게 저장</button>'
      + '</div>';
    document.body.appendChild(el);
    $('.rkz-doc-x', el).addEventListener('click', function (e) { e.preventDefault(); closeDocOverlay(); });
    $('.rkz-doc-bar #rkzDocCancel', el).addEventListener('click', function (e) { e.preventDefault(); closeDocOverlay(); });
    $('.rkz-doc-bar #rkzDocAuto', el).addEventListener('click', function (e) { e.preventDefault(); redoAuto(); });
    $('.rkz-doc-bar #rkzDocApply', el).addEventListener('click', function (e) { e.preventDefault(); applyDoc(); });
    var cv = id('rkzDocCanvas');
    cv.addEventListener('pointerdown', onDocDown);
    cv.addEventListener('pointermove', onDocMove);
    cv.addEventListener('pointerup', onDocUp);
    cv.addEventListener('pointercancel', onDocUp);
    window.addEventListener('resize', function () { if (D.open) drawDoc(); });
    return el;
  }
  function docPt(e) {
    var cv = id('rkzDocCanvas'); var r = cv.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (cv.width / r.width), y: (e.clientY - r.top) * (cv.height / r.height) };
  }
  function onDocDown(e) {
    if (!D.open || !D.corners) return;
    try { e.preventDefault(); } catch (e0) {}
    var p = docPt(e); var best = -1, bd = 1e9;
    for (var i = 0; i < 4; i++) {
      var c = D.corners[i]; var d = Math.sqrt((c.x * D.scale - p.x) * (c.x * D.scale - p.x) + (c.y * D.scale - p.y) * (c.y * D.scale - p.y));
      if (d < bd) { bd = d; best = i; }
    }
    if (bd <= 30) {
      D.drag = best;
      try { id('rkzDocCanvas').setPointerCapture(e.pointerId); } catch (e1) {}
    }
  }
  function onDocMove(e) {
    if (!D.open || D.drag < 0) return;
    try { e.preventDefault(); } catch (e0) {}
    var p = docPt(e);
    var c = D.corners[D.drag];
    c.x = Math.max(0, Math.min(D.natW, Math.round(p.x / D.scale)));
    c.y = Math.max(0, Math.min(D.natH, Math.round(p.y / D.scale)));
    drawDoc();
  }
  function onDocUp(e) {
    if (D.drag < 0) return;
    D.drag = -1;
    try { window.__rk816zDocEdit = { corners: D.corners.map(function (c) { return { x: c.x, y: c.y }; }), at: now() }; } catch (e0) {}
  }
  function drawDoc() {
    var cv = id('rkzDocCanvas'); if (!cv || !D.img) return;
    var stage = cv.parentNode;
    var maxW = Math.max(100, stage.clientWidth - 20), maxH = Math.max(100, stage.clientHeight - 46);
    var sc = Math.min(maxW / D.natW, maxH / D.natH, 1);
    var cw = Math.max(60, Math.round(D.natW * sc)), ch = Math.max(60, Math.round(D.natH * sc));
    if (cv.width !== cw) cv.width = cw;
    if (cv.height !== ch) cv.height = ch;
    D.scale = sc; D.cw = cw; D.ch = ch;
    var ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(D.img, 0, 0, cw, ch);
    if (D.corners) {
      var pts = D.corners.map(function (c) { return { x: c.x * sc, y: c.y * sc }; });
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, cw, ch);
      ctx.moveTo(pts[0].x, pts[0].y); for (var i = 1; i < 4; i++) ctx.lineTo(pts[i].x, pts[i].y); ctx.closePath();
      ctx.fillStyle = 'rgba(4,12,24,.58)'; ctx.fill('evenodd');
      ctx.restore();
      ctx.save();
      ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y); for (var i2 = 1; i2 < 4; i2++) ctx.lineTo(pts[i2].x, pts[i2].y); ctx.closePath();
      ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.restore();
      var r = Math.max(8, Math.min(13, Math.round(cw / 26)));
      for (var k = 0; k < 4; k++) {
        ctx.save();
        ctx.beginPath(); ctx.arc(pts[k].x, pts[k].y, r, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = '#0284c7'; ctx.stroke();
        ctx.beginPath(); ctx.arc(pts[k].x, pts[k].y, Math.max(2, r * 0.32), 0, Math.PI * 2);
        ctx.fillStyle = '#0284c7'; ctx.fill();
        ctx.restore();
      }
    }
  }
  function setDocBadge(txt, fail) {
    var b = id('rkzDocBadge'); if (!b) return;
    b.textContent = txt; b.classList.toggle('is-fail', !!fail);
  }
  function openDocOverlay() {
    var el = ensureDocOverlay(); el.classList.add('is-on'); D.open = true;
    var ap = id('rkzDocApply'); if (ap) ap.disabled = !D.corners;
  }
  function closeDocOverlay() {
    var el = id('rkzDoc'); if (el) el.classList.remove('is-on');
    D.open = false; D.drag = -1;
  }
  function camToast(msg) {
    try {
      var t = id('ctCamToast'); if (!t) return;
      t.textContent = msg; t.classList.add('is-on');
      clearTimeout(t.__rkzTm); t.__rkzTm = setTimeout(function () { t.classList.remove('is-on'); }, 2400);
    } catch (e0) {}
    try { window.__rk816zToast = { msg: msg, at: now() }; } catch (e1) {}
  }

  /* v820 — 사진 탭 [저장·분석] 자동 문서 펴기: 문서·명함이 뚜렷하게 감지되면(작은 명함 포함) 원근 보정본을 돌려준다
     · 판형(세로 문서·명함 비율)과 모서리 기울기를 확인해 애매한 물체는 건드리지 않는다(안전 우선) */
  /* v820 — 테두리(배경) 색과의 차이를 밝기로 바꾼 보조 캔버스: 색 맞춤 머리말이 있는 명함·문서도 한 덩어리로 잡는다 */
  function borderDiffCanvas(im) {
    try {
      var sw = im.naturalWidth || im.width, sh = im.naturalHeight || im.height;
      var maxD = 560, sc = Math.min(1, maxD / Math.max(sw, sh));
      var w = Math.max(24, Math.round(sw * sc)), h = Math.max(24, Math.round(sh * sc));
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var ctx = cv.getContext('2d', { willReadFrequently: true }); ctx.drawImage(im, 0, 0, w, h);
      var d = ctx.getImageData(0, 0, w, h).data;
      var br = 0, bg = 0, bb = 0, n = 0;
      function acc(x, y) { var i = (y * w + x) * 4; br += d[i]; bg += d[i + 1]; bb += d[i + 2]; n++; }
      for (var x = 0; x < w; x++) { acc(x, 0); acc(x, h - 1); }
      for (var y = 0; y < h; y++) { acc(0, y); acc(w - 1, y); }
      br /= n; bg /= n; bb /= n;
      var out = ctx.createImageData(w, h), od = out.data;
      for (var i = 0; i < d.length; i += 4) {
        var dr = d[i] - br, dg = d[i + 1] - bg, db = d[i + 2] - bb;
        var g = Math.min(255, Math.round(Math.sqrt(dr * dr + dg * dg + db * db) * 0.62));
        od[i] = od[i + 1] = od[i + 2] = g; od[i + 3] = 255;
      }
      ctx.putImageData(out, 0, 0);
      return { img: cv, w: w, h: h };
    } catch (e0) { return null; }
  }
  /* v824 (#165550·#165559) — autoFlatten 과 docScanStart 가 같은 임계값을 쓰도록 한 곳에 둔다 */
  var DOC_DET_OPTS = { minComp: 0.012, minFrac: 0.012, minRatio: 0.84 };
  /* 직접 감지 → 안 되면 테두리(배경) 차이 캔버스로 한 번 더. 둘 중 pass 인 것을 고른다(없으면 가장 나은 후보) */
  function docDetectBest(im, optsD) {
    var W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
    var res = { d0: null, d1: null, pick: null, weak: false, best: null };
    try { res.d0 = detectQuadPixels(im, optsD); } catch (e0) {}
    try {
      var bd = borderDiffCanvas(im);
      if (bd) {
        var dc = detectQuadPixels(bd.img, optsD);
        if (dc && dc.corners) {
          var sx = W / bd.w, sy = H / bd.h;
          dc.corners = dc.corners.map(function (p) { return { x: Math.round(p.x * sx), y: Math.round(p.y * sy) }; });
          res.d1 = dc;
        }
      }
    } catch (e1) {}
    var d0 = res.d0, d1 = res.d1;
    res.pick = (d1 && d1.ok) ? d1 : ((d0 && d0.ok) ? d0 : null);
    res.best = res.pick || ((d1 && d1.corners) ? d1 : ((d0 && d0.corners) ? d0 : null));
    res.weak = !!((d0 && !d0.ok) || (d1 && !d1.ok));
    return res;
  }
  function autoFlatten(dataUrl) {
    return loadImg(dataUrl).then(function (im) {
      if (!im) return { ok: false, why: 'img' };
      var W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
      var optsD = DOC_DET_OPTS;
      function judge(det) {
        if (!det || !det.corners) return null;
        if (!det.ok) return { det: det, pass: false, why: 'weak' };
        var c = det.corners;
        var wTop = dist(c[0], c[1]), wBot = dist(c[3], c[2]), hL = dist(c[0], c[3]), hR = dist(c[1], c[2]);
        var wAvg = (wTop + wBot) / 2, hAvg = (hL + hR) / 2;
        var aspect = wAvg / hAvg;
        var skew = Math.max(wTop / Math.max(1, wBot), wBot / Math.max(1, wTop), hL / Math.max(1, hR), hR / Math.max(1, hL));
        var frac = (quadArea(c) / (W * H));
        var why = '';
        if (wAvg < 24 || hAvg < 24) why = 'small';
        else if (aspect < 0.42 || aspect > 2.6) why = 'aspect';
        else if (frac >= 0.88 && skew <= 1.06) why = 'flat';
        return { det: det, corners: c, w: wAvg, h: hAvg, aspect: aspect, skew: skew, frac: frac, pass: !why, why: why };
      }
      var d0 = null, d1 = null;
      var dbest = docDetectBest(im, optsD);
      try { d0 = judge(dbest.d0); } catch (e0) {}
      try { d1 = judge(dbest.d1); } catch (e1) {}
      var pick = (d1 && d1.pass) ? d1 : ((d0 && d0.pass) ? d0 : null);
      if (!pick) {
        var weak = (d0 && d0.why === 'weak') || (d1 && d1.why === 'weak');
        return { ok: false, why: weak ? 'weak' : ((d1 && d1.why) || (d0 && d0.why) || 'none') };
      }
      var out = warpQuad(im, pick.corners, { maxSide: 1600 });
      if (!out || !out.dataUrl) return { ok: false, why: 'warp' };
      return { ok: true, url: out.dataUrl, w: out.w, h: out.h, det: { ratio: pick.det.ratio, areaFrac: pick.frac, skew: pick.skew, aspect: pick.aspect } };
    });
  }
  function docScanStart(dataUrl, opts) {
    opts = opts || {};
    var cam = null; try { cam = window.__talkCam || null; } catch (e0) {}
    var target = opts.target || '', shotIndex = -1, shotId = '';
    if (!dataUrl) {
      if (!cam || !cam.state) { camToast('만능 카메라를 먼저 열어 주세요'); return false; }
      var shots = cam.state.shots || [];
      /* v824 (#165550) — 갤러리 사진(S.galleryLast) 우선순위 보정: 갤러리 사진이 없거나 촬영 대기열보다 최신이면 갤러리 사진으로 */
      var gl = cam.state.galleryLast;
      var lastShotAt = shots.length ? (Number(shots[shots.length - 1].at) || 0) : 0;
      if (gl && gl.dataUrl && (!shots.length || (Number(gl.at) || 0) >= lastShotAt)) {
        dataUrl = gl.dataUrl; target = 'album'; D.fromCam = true;
      } else if (shots.length) {
        shotIndex = shots.length - 1; shotId = shots[shotIndex].id || ''; dataUrl = shots[shotIndex].dataUrl; target = 'shot'; D.fromCam = true;
      } else if (cam.state.shotData) {
        dataUrl = cam.state.shotData; target = 'album'; D.fromCam = true;
      } else {
        camToast('먼저 문서를 사진으로 찍어 주세요 — 찍은 사진을 반듯하게 펴 드려요');
        return false;
      }
    }
    if (!target) target = opts.target || (shotIndex >= 0 ? 'shot' : 'none');
    D.target = target; D.shotIndex = shotIndex; D.shotId = shotId; D.src = dataUrl; D.corners = null; D.initial = null; D.auto = null; D.drag = -1;
    openDocOverlay();
    setDocBadge('자동 감지 중…', false);
    var ap = id('rkzDocApply'); if (ap) ap.disabled = true;
    var hint = id('rkzDocHint'); if (hint) hint.textContent = '문서 4모서리를 찾는 중…';
    return loadImg(dataUrl).then(function (im) {
      if (!im) { setDocBadge('이미지를 열지 못했어요', true); return false; }
      D.img = im; D.natW = im.naturalWidth || im.width; D.natH = im.naturalHeight || im.height;
      /* v824 (#165550·#165559) — autoFlatten 과 동일한 임계값(DOC_DET_OPTS) + borderDiffCanvas 로 4모서리 감지 */
      var det = docDetectBest(im, DOC_DET_OPTS).best;
      D.auto = det || { ok: false };
      D.detOpts = { minComp: DOC_DET_OPTS.minComp, minFrac: DOC_DET_OPTS.minFrac, minRatio: DOC_DET_OPTS.minRatio, borderDiff: true };
      if (det && det.corners) {
        D.corners = det.corners.map(function (c) { return { x: c.x, y: c.y }; });
      } else {
        /* 기본 틀 — 원본 가장자리에서 8% 안쪽 사각형 (수동 보정 시작점) */
        var mx = D.natW * 0.08, my = D.natH * 0.08;
        D.corners = [ { x: mx, y: my }, { x: D.natW - mx, y: my }, { x: D.natW - mx, y: D.natH - my }, { x: mx, y: D.natH - my } ];
      }
      D.initial = D.corners.map(function (c) { return { x: c.x, y: c.y }; });
      drawDoc();
      var ok = !!(det && det.ok);
      setDocBadge(ok ? '자동 감지 완료' : '자동 감지 어려움 — 수동 보정', !ok);
      if (hint) hint.textContent = ok ? '자동으로 4모서리를 찾았어요 · 꼭짓점을 끌어 미세 조정할 수 있어요' : '자동 감지가 어려워요 · 꼭짓점 4개를 문서 모서리에 끌어 맞춰 주세요';
      if (ap) ap.disabled = false;
      D.lastMs = 0;
      try {
        window.__rk816zDoc = {
          state: 'preview', target: D.target, shotIndex: D.shotIndex, natW: D.natW, natH: D.natH, autoOk: ok,
          thr: D.detOpts, borderDiff: true,
          corners: D.corners.map(function (c) { return { x: c.x, y: c.y }; }), auto: det ? { ratio: det.ratio, areaFrac: det.areaFrac, thr: det.thr, borderMean: det.borderMean, inv: det.inv } : null, at: now()
        };
      } catch (e1) {}
      return true;
    });
  }
  function redoAuto() {
    if (!D.img) return false;
    var det = docDetectBest(D.img, DOC_DET_OPTS).best;
    D.auto = det || { ok: false };
    if (det && det.corners) { D.corners = det.corners.map(function (c) { return { x: c.x, y: c.y }; }); }
    else { D.corners = D.initial.map(function (c) { return { x: c.x, y: c.y }; }); }
    drawDoc();
    var ok = !!(det && det.ok);
    setDocBadge(ok ? '자동 감지 완료' : '자동 감지 어려움 — 수동 보정', !ok);
    try { window.__rk816zDocAutoRedo = (window.__rk816zDocAutoRedo || 0) + 1; } catch (e0) {}
    return ok;
  }
  function applyDoc() {
    if (!D.open || !D.img || !D.corners) return false;
    var t0 = now();
    var out = warpQuad(D.img, D.corners, {});
    if (!out) { setDocBadge('변환 실패 — 꼭짓점을 다시 맞춰 주세요', true); return false; }
    D.lastOut = out; D.lastMs = now() - t0;
    var cam = null; try { cam = window.__talkCam || null; } catch (e0) {}
    var replaced = 'none';
    if (D.target === 'shot' && cam && cam.state && cam.state.shots && cam.state.shots[D.shotIndex]) {
      var sh = cam.state.shots[D.shotIndex];
      if (!sh.origDataUrl) sh.origDataUrl = sh.dataUrl;
      sh.dataUrl = out.dataUrl; sh.docFlat = true; sh.docAt = now();
      sh.docCorners = D.corners.map(function (c) { return { x: Math.round(c.x), y: Math.round(c.y) }; });
      var imgEl = document.querySelector('#ctShotStrip .ct-shot-thumb[data-shot-idx="' + D.shotIndex + '"] img');
      if (imgEl) imgEl.src = out.dataUrl;
      if (cam.state.shotData === sh.origDataUrl) cam.state.shotData = out.dataUrl;
      var cs = id('ctCamShot');
      if (cs && !cs.hidden && (cs.src === sh.origDataUrl || cs.getAttribute('src') === sh.origDataUrl)) cs.src = out.dataUrl;
      replaced = 'shot';
    } else if (D.target === 'album' && cam && cam.state) {
      if (!cam.state.docOrigDataUrl) cam.state.docOrigDataUrl = cam.state.shotData;
      cam.state.shotData = out.dataUrl;
      var cs2 = id('ctCamShot'); if (cs2) { cs2.src = out.dataUrl; cs2.hidden = false; }
      replaced = 'album';
    }
    /* v824 — 문서스캔 사진에서 올라온 오버레이면 문서스캔 쪽에도 보정본을 반영 */
    try { if (typeof window.__rkDocScanFlatApplied === 'function') window.__rkDocScanFlatApplied(out.dataUrl); } catch (eDSf) {}
    D.applied++;
    showDocUndo(true);
    closeDocOverlay();
    camToast('문서를 반듯하게 펴서 저장했어요 · ↩ 원본 되돌리기');
    try {
      window.__rk816zDoc = {
        state: 'applied', replaced: replaced, target: D.target, shotIndex: D.shotIndex, applied: D.applied, undos: D.undos,
        corners: D.corners.map(function (c) { return { x: Math.round(c.x), y: Math.round(c.y) }; }),
        outW: out.w, outH: out.h, outLen: out.dataUrl.length, outUrl: out.dataUrl, ms: D.lastMs,
        autoOk: !!(D.auto && D.auto.ok), at: now()
      };
    } catch (e1) {}
    return true;
  }
  function showDocUndo(on) {
    var b = id('ctDocUndo'); if (!b) return;
    b.classList.toggle('is-hide', !on);
  }
  function undoDoc() {
    var cam = null; try { cam = window.__talkCam || null; } catch (e0) {}
    if (!cam || !cam.state) return false;
    var n = 0;
    var shots = cam.state.shots || [];
    for (var i = 0; i < shots.length; i++) {
      var sh = shots[i];
      if (sh.origDataUrl) {
        sh.dataUrl = sh.origDataUrl; delete sh.docFlat; delete sh.docCorners; delete sh.origDataUrl;
        var imgEl = document.querySelector('#ctShotStrip .ct-shot-thumb[data-shot-idx="' + i + '"] img');
        if (imgEl) imgEl.src = sh.dataUrl;
        if (cam.state.shotData && cam.state.shotData === sh.dataUrl) { /* same */ }
        n++;
      }
    }
    if (cam.state.docOrigDataUrl) { cam.state.shotData = cam.state.docOrigDataUrl; var cs = id('ctCamShot'); if (cs) cs.src = cam.state.docOrigDataUrl; delete cam.state.docOrigDataUrl; n++; }
    D.undos++;
    showDocUndo(false);
    camToast(n ? '원본 사진으로 되돌렸어요' : '되돌릴 문서 보정이 없어요');
    try { window.__rk816zDocUndo = { restored: n, undos: D.undos, at: now() }; } catch (e1) {}
    return n;
  }

  /* ── 만능 카메라 도구줄에 [📄 문서 펴기] + [↩ 원본 되돌리기] 버튼 ─────────────── */
  function ensureCamButtons() {
    var tools = id('ctCamTools'); if (!tools) return false;
    if (!id('ctDocScan')) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'ct-tool ct-docbtn'; b.id = 'ctDocScan';
      b.setAttribute('aria-label', '문서 펴기(자동) — 기울어져 찍힌 문서 4모서리를 자동으로 반듯하게 펴서 저장');
      b.innerHTML = '<span aria-hidden="true">📄</span> 문서 펴기';
      b.addEventListener('click', function (e) { e.preventDefault(); try { if (!window.__talkCam.isOpen()) window.__talkCam.open(); } catch (e0) {} docScanStart(''); });
      tools.appendChild(b);
    }
    if (!id('ctDocUndo')) {
      var u = document.createElement('button');
      u.type = 'button'; u.className = 'ct-tool ct-docundo is-hide'; u.id = 'ctDocUndo';
      u.setAttribute('aria-label', '원본 사진으로 되돌리기');
      u.innerHTML = '<span aria-hidden="true">↩</span> 원본';
      u.addEventListener('click', function (e) { e.preventDefault(); undoDoc(); });
      tools.appendChild(u);
    }
    var cam = null; try { cam = window.__talkCam || null; } catch (e0) {}
    var has = !!(cam && cam.state && ((cam.state.shots && cam.state.shots.length) || cam.state.shotData || (cam.state.galleryLast && cam.state.galleryLast.dataUrl)));
    var docb = id('ctDocScan');
    if (docb) {
      docb.classList.toggle('is-ready', has);
      docb.classList.toggle('is-dim', !has);
      /* v824 (#165550) — 0/30 촬영 전에는 흐리게 + «먼저 촬영» 안내 */
      var wantHtml = has ? '<span aria-hidden="true">📄</span> 문서 펴기' : '<span aria-hidden="true">📄</span> 먼저 촬영';
      if (docb.getAttribute('data-has') !== (has ? '1' : '0') || docb.innerHTML !== wantHtml) {
        docb.setAttribute('data-has', has ? '1' : '0');
        docb.innerHTML = wantHtml;
      }
      var wantAria = has ? '문서 펴기(자동) — 기울어져 찍힌 문서 4모서리를 자동으로 반듯하게 펴서 저장' : '먼저 촬영 — 촬영한 사진이 있어야 문서 펴기(자동)를 할 수 있어요';
      if (docb.getAttribute('aria-label') !== wantAria) { docb.setAttribute('aria-label', wantAria); docb.title = has ? '문서 펴기(자동)' : '먼저 촬영'; }
    }
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     부팅 · 틱
     ══════════════════════════════════════════════════════════════════════════════ */
  function tick() {
    try { fixItsNotes(); } catch (e0) {}
    try { renameMenu(); } catch (e1) {}
    try { ensureCamButtons(); } catch (e2) {}
  }
  function init() {
    tick();
    setInterval(tick, 300);
    try {
      var mo = new MutationObserver(function () { try { renameMenu(); } catch (e0) {} });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e3) {}
    window.addEventListener('load', tick);
  }
  window.__rk816z = {
    ver: V,
    marketOpen: openMarketZ, marketClose: closeMarketZ, filterZkt: filterZkt,
    docScan: docScanStart, docApply: applyDoc, docUndo: undoDoc, docRedoAuto: redoAuto, docClose: closeDocOverlay,
    autoFlatten: autoFlatten, showDocUndo: showDocUndo,
    docDetect: function (dataUrl) { return loadImg(dataUrl).then(function (im) { if (!im) return null; var d = detectQuadPixels(im); return d; }); },
    docWarp: function (dataUrl, corners) { return loadImg(dataUrl).then(function (im) { if (!im) return null; return warpQuad(im, corners, {}); }); },
    state: function () { return { ver: V, market: window.__rk816zMarket || null, reg: window.__rk816zReg || null, loc: window.__rk816zMktLoc || null, its: window.__rk816zIts || null, doc: window.__rk816zDoc || null }; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
