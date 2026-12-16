/* m100837 — index.html L100837 에서 분리 (v621) */
(function () {
  'use strict';

  /* ── ① 20개 메뉴 안내 영상 (대문 20채널과 같은 순서 · 제목·소제목·세 줄 설명) ── */
  var GDV = [
    { no: '01', t: '고속도로 실시간 CCTV', s: '실시간 도로 4분할', tags: '전국 고속도로 4분할 · 가까운 도로부터 바로 · 손가락으로 확대', q: 'CCTV', run: 'rkCctvGuide()' },
    { no: '02', t: '표준요금 자동 계산', s: '국토부 요금표 자동', tags: '국토부 요금표 그대로 · 거리·톤수·할증 자동 · 계산서까지 한 번에', q: '표준요금', run: 'openCalc()' },
    { no: '03', t: 'AI 카메라 판독', s: '찍으면 바로 분석', tags: '사진 한 장이면 판독 · 차종·특장·사고 분석 · 현장에서 바로 확인', q: '카메라', run: "rkCamOpen('photo')" },
    { no: '04', t: '레키 상담', s: '말로 바로 연결', tags: '말로 물으면 바로 · 음성으로 실시간 대화 · 24시간 끊임없이', q: '음성대화', run: 'rkVsOpen()' },
    { no: '05', t: '내 차 등록', s: '번호판·차종 저장', tags: '등록증만 찍으면 끝 · 차량번호 자동 입력 · 연락처까지 한 번에', q: '내 차 등록', run: 'openCustReg()' },
    { no: '06', t: '내 차 정보', s: '정비·폐차·보험', tags: '정비·폐차·보험사 · 이력이 한 화면에 · 필요할 때 바로 전송', q: '보험', run: 'openCarShare()' },
    { no: '07', t: '업체·고객 등록', s: '사진 한 장으로 등록', tags: '사진 한 장 무료 입점 · 전국 검색에 노출 · 홍보 페이지까지', q: '업체 등록', run: 'openPartnerReg()' },
    { no: '08', t: '업체 검색', s: '네이버처럼 등록업체 먼저', tags: '내 주변 가까운 순 · 렉카·공업사 한눈에 · 눌러서 바로 전화', q: '업체 검색', run: 'rkNowOpen()' },
    { no: '09', t: '법인·물류 ERS', s: '물류 관제 연동', tags: '회사 코드 하나로 · 기사 전원 관리 · ERP·API 연동', q: 'ERP', run: 'rkErpOpen()' },
    { no: '10', t: '물류 관제', s: '전국 배차 상황', tags: '전 차량 위치 한 판에 · 운행·대기·완료 표시 · 실시간 GPS 관제', q: '관제', run: 'openFleetMap()' },
    { no: '11', t: '가족·모임', s: '그룹 채팅 · 위치 공유', tags: '가족 위치 함께 보고 · 단체톡으로 안부 · 도착까지 확인', q: '모임', run: 'rkGrpOpen()' },
    { no: '12', t: '실시간 위치', s: '3자 위치·CCTV·지역지도', tags: '실시간 위치·도로 CCTV 2분할 · 내 위치·반경·주변 CCTV · 원링크 공유로 바로 전달', q: '실시간 위치', run: 'openLocTrack()' },
    { no: '13', t: '만능 문서·동의서', s: '사고·출동 확인서', tags: '표준요금계산서 발행 · 구난동의서 서명 · 현장에서 즉시 완료', q: '동의서', run: "rkDocCenter('check')" },
    { no: '14', t: '세금계산서', s: '사업자등록증 자동 입력', tags: '사업자등록증 찍으면 자동 입력 · 상호·번호·대표자·주소 자동 등록 · 부족한 칸만 고쳐 복사·홈택스', q: '세금계산서', run: 'rkTaxOpen(null)' },
    { no: '15', t: '명함 저장', s: '찍어서 연락처로', tags: '명함만 찍으면 · 연락처 자동 정리 · vcf로 저장', q: '명함', run: 'rkCardOpen()' },
    { no: '16', t: '유튜브·네이버 검색', s: '영상 · 업체 · 정보', tags: '앱에서 그대로 검색 · 견인 현장 영상까지 · 7번 채널 하나로', q: '유튜브', run: 'rkTvOpenYt()' },
    { no: '17', t: '전화·비상콜', s: '1599-4984 원터치', tags: '1599-4984 바로 · 말로 이름만 불러도 · 비상콜 원터치', q: '전화', run: "location.href='tel:15994984'" },
    { no: '18', t: '생활·기상 정보', s: '날씨 · 노면 · 안개', tags: '날씨·기온 한눈에 · 미세먼지까지 확인 · 주변 편의시설 안내', q: '날씨', run: '' },
    { no: '19', t: '이용안내·FAQ', s: '사용법 · 사고제보', tags: '궁금한 것 한 번에 · 말로 물어도 답변 · 쓰는 법 바로 확인', q: '사용법', run: '' },
    { no: '20', t: '개선·피드백 관리', s: '관리자모드', tags: '바로 실행 → 관리자 잠금 · 비밀번호 4자리 → 관리자모드 · 청구·정산·피드백 확인', q: '관리자', run: 'rkTvBillOpen()', lock: 1 }
  ];
  window.RK_GDV = GDV;
  var CUR = -1;

  function admOn() { try { return String(localStorage.getItem('rk_admin_key_v1') || '') === '4984'; } catch (e) { return false; } }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function toast(m) { try { setToast(m); } catch (e) {} }

  function gdvBuild() {
    var host = document.getElementById('gdv-grid');
    if (!host || host.getAttribute('data-built') === '1') return;
    var h = '';
    for (var i = 0; i < GDV.length; i++) {
      var it = GDV[i];
      h += '<button type="button" class="gdv-card" onclick="gdVidOpen(' + i + ')" aria-label="' + esc(it.no) + ' ' + esc(it.t) + ' 안내 영상 재생">'
        + '<span class="gdv-th"><img src="assets/guide-videos/' + it.no + '.jpg?v=gv5" alt="" loading="lazy" decoding="async" width="960" height="540">'
        + '<span class="gdv-no">' + esc(it.no) + '</span>'
        + (it.lock && !admOn() ? '<span class="gdv-lock"><svg class="rk-ico" width="11" height="11" aria-hidden="true" focusable="false"><use href="#i-lock"/></svg>잠금</span>' : '')
        + '<span class="gdv-play" aria-hidden="true"><svg class="rk-ico" width="11" height="11" aria-hidden="true" focusable="false"><use href="#i-play"/></svg></span>'
        + '</span>'
        + '<span class="gdv-tt"><b>' + esc(it.t) + '</b><span>' + esc(it.s) + '</span></span></button>';
    }
    host.innerHTML = h;
    host.setAttribute('data-built', '1');
  }
  window.gdvBuild = gdvBuild;

  function gdVidOpen(i) {
    var it = GDV[i];
    if (!it) return;
    if (it.lock && !admOn()) { toast('개선·피드백 관리 안내 영상은 관리자 인증 전용입니다.'); return; }
    CUR = i;
    var box = document.getElementById('gd-vid');
    var v = document.getElementById('gd-vid-v');
    var no = document.getElementById('gd-vid-no'), tt = document.getElementById('gd-vid-tt');
    var tg = document.getElementById('gd-vid-tags'), run = document.getElementById('gd-vid-run');
    if (no) no.textContent = it.no;
    if (tt) tt.textContent = it.t;
    if (tg) tg.textContent = it.tags;
    if (run) run.hidden = !it.run;
    if (box) box.hidden = false;
    if (v) {
      try { v.pause(); } catch (e0) {}
      v.src = 'assets/guide-videos/' + it.no + '.mp4?v=gv5';
      try { v.load(); } catch (e1) {}
      try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
    }
  }
  function gdVidClose() {
    var box = document.getElementById('gd-vid');
    var v = document.getElementById('gd-vid-v');
    if (v) { try { v.pause(); } catch (e0) {} }
    if (box) box.hidden = true;
    if (v) { try { v.removeAttribute('src'); v.load(); } catch (e1) {} }
    CUR = -1;
  }
  /* [글로 읽기] — 그 메뉴 낱말로 기존 '전체 사용법' 탭을 검색해 보여 준다(글 설명 탭은 그대로) */
  function gdVidRead() {
    var it = CUR >= 0 ? GDV[CUR] : null;
    gdVidClose();
    var q = document.getElementById('gd-q');
    if (q) q.value = it ? it.q : '';
    try { guideTab('all'); } catch (e) {}
  }
  /* [바로 실행] — 영상을 닫고 그 메뉴 화면을 그 자리에서 연다 */
  function gdVidRun() {
    var it = CUR >= 0 ? GDV[CUR] : null;
    if (!it || !it.run) return;
    gdVidClose();
    try { closeGuideSheet(); } catch (e0) {}
    try { (new Function(it.run))(); } catch (e1) { toast('이 메뉴는 앱 화면에서 열어 주세요.'); }
  }
  window.gdVidOpen = gdVidOpen; window.gdVidClose = gdVidClose;
  window.gdVidRead = gdVidRead; window.gdVidRun = gdVidRun;

  /* 이용안내 창을 닫으면 영상도 같이 멈춘다 */
  try {
    var _cgs = window.closeGuideSheet;
    if (typeof _cgs === 'function' && !_cgs.__v605) {
      var _w = function () { try { gdVidClose(); } catch (e0) {} return _cgs.apply(this, arguments); };
      _w.__v605 = 1; window.closeGuideSheet = _w;
    }
  } catch (eGs) {}

  /* ── ② 관리자 전용 [실시간 모드] 토글 ─────────────────────────────────
     관리자 비밀번호로 열렸을 때만 RekkiRealtime.mountToggle() 로 음성 창 머리줄에 붙는다.
     키를 지우면(잠그기) 토글을 지우고 진행 중이면 바로 끊는다. */
  function rkRtSync() {
    var on = admOn();
    var b = document.getElementById('rk-rt-toggle');
    try { document.body.classList.toggle('rk-rt-admin', on); } catch (eCls) {}
    if (on) {
      if (!b && window.RekkiRealtime && typeof window.RekkiRealtime.mountToggle === 'function') {
        try { window.RekkiRealtime.mountToggle(); } catch (e0) {}
      }
    } else if (b) {
      try { if (window.RekkiRealtime && window.RekkiRealtime.state && window.RekkiRealtime.state().on) window.RekkiRealtime.stop('admin-lock'); } catch (e1) {}
      try { if (b.parentNode) b.parentNode.removeChild(b); } catch (e2) {}
    }
  }
  window.rkRtAdminSync = rkRtSync;

  function boot() {
    try { rkRtSync(); } catch (e0) {}
    /* 음성 창을 열 때마다 한 번 더 — 방금 관리자 비밀번호를 넣은 경우에도 바로 보이게 */
    try {
      var o = window.rkVsOpen;
      if (typeof o === 'function' && !o.__rkRt605) {
        var w = function () { try { rkRtSync(); } catch (e1) {} return o.apply(this, arguments); };
        w.__rkRt605 = 1; window.rkVsOpen = w;
      }
    } catch (e2) {}
    /* 잠그기/관리자 창 열기와 어긋나지 않게 잠금 상태를 1초에 한 번만 살핀다
       (관리자 창·대문·TV 채널 어느 곳에서 관리자 비밀번호를 넣어도 바로 뜨게) */
    try {
      setInterval(function () {
        var vs = document.getElementById('rk-vs');
        if (!vs || vs.hidden) return;
        var has = !!document.getElementById('rk-rt-toggle');
        if (has !== admOn()) rkRtSync();
      }, 1000);
    } catch (e3) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();