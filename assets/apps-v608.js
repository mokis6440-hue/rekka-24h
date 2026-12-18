/* ══════════════════════════════════════════════════════════════════════════
   v608 (#94331 · #94336 · #94351 · #94366) — [앱 전체] → [전체 메뉴]
   · 대문 우측 위 [앱 전체]를 누르면, 무거운 레거시 화면(1/4~4/4 영상·구형 음성창)
     대신 깔끔한 20칸 원터치 [전체 메뉴]가 열린다.
   · 레거시 DOM·함수는 지우지 않는다(그대로 두고 화면만 덮는다). 대신 열 때
     모든 동영상·오디오를 반드시 멈춰 배터리·이중 재생을 막는다.
   · 타일은 앱의 기존 기능을 그대로 부른다(먹통 0건). 한 함수가 없으면 다음 후보로.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var ICON = function (id, w) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"'
      + ' style="width:' + (w || 19) + 'px;height:' + (w || 19) + 'px;fill:none;stroke:currentColor;'
      + 'stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round"><use href="#' + id + '"/></svg>';
  };

  /* ── 타일 정의 — run: 앞에서부터 시도해 처음 열린 기능을 쓴다 ────────── */
  var TILES = [
    { k: 'cctv', t: '고속도로 CCTV', ico: 'i-cctv', hot: 1,
      run: [function () { return window.rkCctvOpen && window.rkCctvOpen({}); },
            function () { return window.rkTvOpen && window.rkTvOpen('cctv'); }] },
    { k: 'calc', t: '표준요금 계산', ico: 'i-calc', hot: 1,
      run: [function () { return window.openCalc && window.openCalc(); },
            function () { return window.rkDocCenter && window.rkDocCenter('calc'); }] },
    { k: 'cam', t: 'AI 카메라 판독', ico: 'i-camera', hot: 1,
      run: [function () { return window.rkCamOpen && window.rkCamOpen('photo'); },
            function () { return window.rkTvOpen && window.rkTvOpen('cam'); }] },
    { k: 'talk', t: '레키 음성상담', ico: 'i-mic', hot: 1,
      run: [function () { return window.rkVsOpen && window.rkVsOpen(); },
            function () { return window.openVoice && window.openVoice(); }] },
    { k: 'here', t: '실시간 내 위치', ico: 'i-pin',
      run: [function () { return window.openLocTrack && window.openLocTrack(); },
            function () { return window.rkNowOpen && window.rkNowOpen(); }] },
    { k: 'shop', t: '주변 업체 검색', ico: 'i-search',
      run: [function () { return window.rkNowOpen && window.rkNowOpen(); },
            function () { return window.openShopSearch && window.openShopSearch(''); }] },
    { k: 'naver', t: '네이버 검색', ico: 'i-globe',
      run: [function () { return openChannel('naver'); }] },
    { k: 'yt', t: '유튜브 바로보기', ico: 'i-play',
      run: [function () { return openChannel('youtube'); }] },
    { k: 'radio', t: '라디오·음악', ico: 'i-radio',
      run: [function () { return window.openRadioSheet && window.openRadioSheet('menu'); },
            function () { return window.rkTvOpen && window.rkTvOpen('radio'); }] },
    { k: 'wx', t: '날씨·유가·노면', ico: 'i-cloud',
      run: [function () { return openChannel('wx'); }] },
    { k: 'consent', t: '구난 동의서', ico: 'i-clipboard',
      run: [function () { return window.rkDocCenter && window.rkDocCenter('consent'); }] },
    { k: 'docs', t: '만능 문서함', ico: 'i-folder',
      run: [function () { return window.rkDocCenter && window.rkDocCenter('box'); },
            function () { return window.rkDocCenter && window.rkDocCenter('check'); }] },
    { k: 'card', t: '명함 연락처', ico: 'i-contacts',
      run: [function () { return window.rkCardOpen && window.rkCardOpen(); }] },
    { k: 'group', t: '운전·모임 위치', ico: 'i-family',
      run: [function () { return window.rkGrpOpen && window.rkGrpOpen(); },
            function () { return window.rkTvOpen && window.rkTvOpen('meet'); }] },
    { k: 'sos', t: '긴급 비상콜', ico: 'i-siren', sos: 1,
      /* v611 — 렉카연대 1599-4984 · 112 경찰 · 119 소방 · 1588-2504 고속도로 상황실을
         한 화면에서 원터치로 고르고, 같은 화면에서 사고제보까지 올린다 */
      run: [function () { return window.rkEmergencyOpen && window.rkEmergencyOpen(); },
            function () { return window.openCallAsk && window.openCallAsk({ preventDefault: function () {} }); },
            function () { try { location.href = 'tel:15994984'; return true; } catch (e) { return false; } }] },
    { k: 'faq', t: '이용안내 FAQ', ico: 'i-faq',
      run: [function () { return window.rkGuideOpenTv && window.rkGuideOpenTv(); },
            function () { return window.rkOpenMenu && window.rkOpenMenu(); }] }
  ];

  var DARK = [
    { k: 'obs', t: '전국 관제 상황실', ico: 'i-shield-map', lock: 1,
      run: [function () { return window.openDispatchAdmin && window.openDispatchAdmin(); }] },
    { k: 'tax', t: '세금계산서 도우미', ico: 'i-receipt',
      run: [function () { return window.rkTaxOpen && window.rkTaxOpen(null); }] },
    /* v609(#94981·#94986·#94991) — 사장님 최종 확정: 이 칸은 **광고주·제휴처 문의**용으로 이름을 분명히.
       업체·기사 등록은 위쪽 밝은 고객 영역의 [무료 회원·업체등록] 배너가 맡는다. */
    { k: 'promo', t: '광고·제휴 안내', ico: 'i-mega',
      run: [function () { return window.openPrtBenefit && window.openPrtBenefit('menu'); }] },
    { k: 'admin', t: '개선·피드백 관리자모드', ico: 'i-wrench', lock: 1,
      run: [function () { return window.openFeedback && window.openFeedback(true); },
            function () { return window.rkTvOpenBill && window.rkTvOpenBill(); }] }
  ];

  var root = null, built = false;

  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  function tileHtml(it) {
    /* v609 — t2 가 있으면 두 줄(예: '업체·기사' / '무료입점·광고')로 보여 준다 */
    var tx = esc(it.t) + (it.t2 ? '<em class="t-tx2">' + esc(it.t2) + '</em>' : '');
    return '<button type="button" class="rka-tile' + (it.hot ? ' hot' : '') + (it.sos ? ' sos' : '') + '"'
      + ' data-k="' + esc(it.k) + '" aria-label="' + esc(it.full || it.t) + ' — 바로 열기">'
      + (it.lock ? '<span class="rka-lock" aria-hidden="true">' + ICON('i-lock', 11) + '</span>' : '')
      + '<span class="t-ico" aria-hidden="true">' + ICON(it.ico) + '</span>'
      + '<span class="t-tx">' + tx + '</span></button>';
  }

  function build() {
    if (built) return root;
    built = true;
    root = el('section');
    root.id = 'rk-apps';
    root.setAttribute('aria-label', '전체 메뉴 — 20개 원터치');
    root.hidden = true;

    var top = el('div', 'rka-top');
    top.innerHTML =
      '<div class="rka-bar">'
        + '<button type="button" class="rka-back" id="rka-back" aria-label="대문으로 돌아가기">'
          + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 4.5 7.5 12 15 19.5"/></svg>'
          + '대문으로</button>'
        + '<b class="rka-ttl">전체 메뉴</b>'
        + '<a class="rka-tel" href="tel:15994984" aria-label="대표번호 1599-4984로 전화">'
          + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.6a2 2 0 0 1-.5 2.1L8.1 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.6 2.6.7a2 2 0 0 1 1.7 2Z"/></svg>'
          + '1599-4984</a>'
      + '</div>'
      + '<div class="rka-note">'
        + '<span class="rka-note-tx"><b>말하기 곤란할 땐 터치로 바로</b>'
        + '<span>음성 없이 조용히 한 번에 열립니다</span></span>'
        + '<button type="button" class="rka-quiet" id="rka-quiet" aria-pressed="false" aria-label="조용한 모드 — 소리를 모두 끕니다">'
          + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/></svg>'
          + '조용한 모드</button>'
      + '</div>';
    root.appendChild(top);

    var body = el('div', 'rka-body');
    var inner = el('div', 'rka-inner');

    /* ══ v609(#94981·#94986·#94991) — 무료 회원·업체등록 ══════════════════
       사장님: "일반 고객·기사·신규 업체 누구나 바로 가입/등록 창으로 들어가게."
       고객 영역 **맨 앞**에 큰 배너를 두고, 누르면 ① 고객(내 차) 등록 ② 기사·업체 등록
       ③ 광고·제휴 문의 세 갈래를 그 자리에서 고르게 한다(1번 더 누르면 각 등록 창). */
    var reg = el('div', 'rka-reg');
    reg.innerHTML =
      '<button type="button" class="rka-reg-btn" id="rka-reg" aria-expanded="false" '
      + 'aria-label="무료 회원·업체등록 — 고객·기사·신규 업체 누구나 무료로 등록">'
      + '<span class="rka-reg-ico" aria-hidden="true">' + ICON('i-person', 21) + '</span>'
      + '<span class="rka-reg-tx"><b>무료 회원·업체등록</b><i>고객 · 기사 · 신규 업체 누구나 무료</i></span>'
      + '<span class="rka-reg-go">등록하기</span></button>'
      + '<div class="rka-reg-pick" id="rka-reg-pick" hidden>'
      + '<button type="button" class="rka-reg-p" data-reg="cust"><span class="p-ico" aria-hidden="true">' + ICON('i-car', 16) + '</span><b>고객 · 내 차 등록</b><i>차량등록증 사진 한 장</i></button>'
      + '<button type="button" class="rka-reg-p" data-reg="prt"><span class="p-ico" aria-hidden="true">' + ICON('i-truck', 16) + '</span><b>기사 · 업체 등록</b><i>사업자등록증 · 차량등록증</i></button>'
      + '<button type="button" class="rka-reg-p" data-reg="ad"><span class="p-ico" aria-hidden="true">' + ICON('i-mega', 16) + '</span><b>광고 · 제휴 문의</b><i>무료 입점 · 제휴 안내</i></button>'
      + '</div>';
    inner.appendChild(reg);

    /* v611 — 사고·전복·정차 차량을 목격하면 여기서 한 번에 제보(대문 TV 1순위 속보로 송출) */
    var rep = el('div', 'rka-rep');
    rep.innerHTML =
      '<button type="button" class="rka-rep-btn" id="rka-rep" '
      + 'aria-label="실시간 사고제보 — 영상 또는 문자·사진으로 올리면 대문 TV 긴급 속보로 송출">'
      + '<span class="rka-rep-ico" aria-hidden="true">' + ICON('i-siren', 20) + '</span>'
      + '<span class="rka-rep-tx"><b>실시간 사고제보</b><i>영상 · 사진 · 문자로 올리면 대문 TV 1순위 속보</i></span>'
      + '<span class="rka-rep-go">제보하기</span></button>';
    inner.appendChild(rep);

    /* v731 (사장님 지시) — 「생활편의」 통합 배너: 운전·차량 7 + 주부·생활·2040·매장 7 = 14가지 */
    var lifeB = el('div', 'rka-life');
    lifeB.innerHTML =
      '<button type="button" class="rka-life-btn" id="rka-life" aria-label="생활편의 — 운전·차량·주부·생활·2040·사장님 14가지 통합 메뉴 열기">'
      + '<span class="rka-life-ico" aria-hidden="true">' + ICON('i-sparkle', 20) + '</span>'
      + '<span class="rka-life-tx"><b>생활편의</b><i>운전·차량 · 주부·생활 · 2040 · 사장님 — 14가지 원터치</i></span>'
      + '<span class="rka-life-go">열기</span></button>';
    inner.appendChild(lifeB);

    var h1 = el('div', 'rka-hd', '<b>고객 · 생활 · 현장 메뉴 (16)</b><span>원터치 실행</span>');
    var g1 = el('div', 'rka-grid');
    g1.innerHTML = TILES.map(tileHtml).join('');
    inner.appendChild(h1);
    inner.appendChild(g1);

    var dark = el('div', 'rka-dark');
    var h2 = el('div', 'rka-hd', '<b>기사 · 제휴 · 운영 업무 (4)</b><span>원터치 · 인증 연결</span>');
    var g2 = el('div', 'rka-grid');
    g2.innerHTML = DARK.map(tileHtml).join('');
    dark.appendChild(h2);
    dark.appendChild(g2);
    inner.appendChild(dark);
    inner.appendChild(el('p', 'rka-foot', '미래를 보다, 현실을 산다. 편리함을 내 손에. — 렉카연대 · 레키와 함께'));
    body.appendChild(inner);
    root.appendChild(body);

    document.body.appendChild(root);

    root.querySelector('#rka-back').addEventListener('click', function (ev) {
      ev.preventDefault();
      close();
      try { if (typeof window.rkGateShow === 'function') window.rkGateShow(); } catch (e) {}
    });
    root.querySelector('#rka-quiet').addEventListener('click', function (ev) {
      ev.preventDefault();
      var on = this.getAttribute('data-on') === '1' ? false : true;
      this.setAttribute('data-on', on ? '1' : '0');
      this.setAttribute('aria-pressed', on ? 'true' : 'false');
      try { if (window.rk607SetMuted) window.rk607SetMuted(on); } catch (e) {}
      if (on) { try { speechSynthesis.cancel(); } catch (e2) {} silenceMedia(); }
      try { if (typeof window.setToast === 'function') window.setToast(on ? '조용한 모드 — 소리를 모두 껐습니다.' : '소리를 다시 켰습니다.'); } catch (e3) {}
    });
    root.querySelectorAll('.rka-tile').forEach(function (b) {
      b.addEventListener('click', function (ev) { ev.preventDefault(); runTile(this.getAttribute('data-k')); });
    });
    /* v731 — 생활편의 통합 배너 */
    var lifeBtn = root.querySelector('#rka-life');
    if (lifeBtn) lifeBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      var okL = false;
      try { okL = !!(window.rkLifeOpen && window.rkLifeOpen({})); } catch (eLife) { okL = false; }
      if (!okL) { try { if (typeof window.setToast === 'function') window.setToast('생활편의를 여는 중입니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (eLife2) {} }
    });
    /* v611 — 실시간 사고제보 배너 */
    var repBtn = root.querySelector('#rka-rep');
    if (repBtn) repBtn.addEventListener('click', function (ev) {
      ev.preventDefault();
      var ok = false;
      try { ok = !!(window.rkReportOpen && window.rkReportOpen('video')); } catch (eRep) { ok = false; }
      if (!ok) { try { if (typeof window.setToast === 'function') window.setToast('제보 창을 여는 중입니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (eRep2) {} }
    });
    /* v609 — 무료 회원·업체등록 배너 → 고객/기사/광고 세 갈래 */
    var regBtn = root.querySelector('#rka-reg'), regPick = root.querySelector('#rka-reg-pick');
    if (regBtn && regPick) {
      regBtn.addEventListener('click', function (ev) {
        ev.preventDefault();
        var open = regPick.hidden;
        regPick.hidden = !open;
        regBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        regBtn.classList.toggle('on', open);
      });
      regPick.querySelectorAll('.rka-reg-p').forEach(function (b) {
        b.addEventListener('click', function (ev) {
          ev.preventDefault();
          var k = this.getAttribute('data-reg');
          var ok = false;
          try {
            if (k === 'cust') ok = !!(window.openCustReg && window.openCustReg());
            else if (k === 'prt') ok = !!(window.openPartnerReg && window.openPartnerReg());
            else { window.openPrtBenefit && window.openPrtBenefit('menu'); ok = true; }
          } catch (eReg) { ok = false; }
          if (!ok) {
            try { if (typeof window.setToast === 'function') window.setToast('등록 창을 여는 중입니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (eReg2) {}
          }
        });
      });
    }
    return root;
  }

  /* ── 동영상·오디오 정지(레거시 자동재생 금지) ───────────────────────── */
  function silenceMedia() {
    try {
      var vs = document.querySelectorAll('video');
      for (var i = 0; i < vs.length; i++) {
        try { vs[i].autoplay = false; vs[i].removeAttribute('autoplay'); } catch (e0) {}
        try { if (!vs[i].paused) vs[i].pause(); } catch (e1) {}
      }
      var as = document.querySelectorAll('audio');
      for (var j = 0; j < as.length; j++) { try { if (!as[j].paused) as[j].pause(); } catch (e2) {} }
    } catch (e) {}
  }
  /* 레거시 화면이 스스로 영상을 다시 틀어도 메뉴가 떠 있는 동안은 계속 멈춰 둔다 */
  var guardT = 0;
  function startGuard() {
    if (guardT) return;
    guardT = setInterval(silenceMedia, 400);
  }
  function stopGuard() {
    if (!guardT) return;
    clearInterval(guardT);
    guardT = 0;
  }

  /* ── 손안의 티비(4채널) 안의 앱을 연다 — 방이 닫혀 있으면 방을 먼저 열고 그 칸에 올린다 ── */
  function openChannel(app, opts) {
    var run = function () {
      try {
        if (window.rkTvOpen) return !!window.rkTvOpen(app, opts || {});
      } catch (e) {}
      return false;
    };
    var vs = document.getElementById('rk-vs');
    if (!vs || vs.hidden) {
      try { if (window.rkVsOpen) window.rkVsOpen(); } catch (e0) {}
      setTimeout(run, 420);
      setTimeout(run, 1100);
      return true;
    }
    return run();
  }
  window.rkAppsOpenChannel = openChannel;

  function runTile(k) {
    var all = TILES.concat(DARK), it = null;
    for (var i = 0; i < all.length; i++) if (all[i].k === k) { it = all[i]; break; }
    if (!it) return;
    for (var n = 0; n < it.run.length; n++) {
      var ok = false;
      try { ok = it.run[n](); } catch (e) { ok = false; }
      if (ok) { try { if (window.rkAppsTrack) window.rkAppsTrack(k); } catch (e2) {} return; }
    }
    try { if (typeof window.setToast === 'function') window.setToast('「' + it.t + '」 창을 여는 중입니다 — 잠시 뒤 다시 눌러 주세요.'); } catch (e3) {}
  }

  /* 레거시 배경영상은 메뉴가 떠 있는 동안 스스로 다시 틀지 못하게 한다 */
  var origTvPlay = null;
  function muteLegacyTvPlay() {
    try {
      if (typeof window.rkTvPlay === 'function' && !origTvPlay) {
        origTvPlay = window.rkTvPlay;
        window.rkTvPlay = function () { /* 전체 메뉴가 떠 있는 동안 레거시 배경영상은 켜지 않는다 */ };
      }
    } catch (e) {}
  }
  function restoreLegacyTvPlay() {
    try {
      if (origTvPlay) { window.rkTvPlay = origTvPlay; origTvPlay = null; }
    } catch (e) {}
  }

  function open() {
    build();
    root.hidden = false;
    try { document.body.classList.add('rk-apps-on'); } catch (e) {}
    try { document.documentElement.classList.add('rk-gate-lock'); } catch (e0) {}
    /* v609(#95003) — 열려 있는 동안 하단을 가리는 안내 토스트는 즉시 걷는다 */
    try {
      var zt = document.getElementById('rk-zoom-tip');
      if (zt) zt.classList.remove('on');
      var st = document.getElementById('sms-toast');
      if (st) { st.classList.remove('show'); st.textContent = ''; }
    } catch (eT0) {}
    muteLegacyTvPlay();
    silenceMedia();
    startGuard();
    try { setTimeout(silenceMedia, 60); setTimeout(silenceMedia, 450); } catch (eSM) {}
    /* 구형 음성창이 떠 있었으면 닫는다(이중 영상·이중 소리 방지) */
    try { var vs = document.getElementById('rk-vs'); if (vs && !vs.hidden && window.rkVsEnd) window.rkVsEnd(); } catch (e2) {}
    try { root.querySelector('.rka-body').scrollTop = 0; } catch (e3) {}
    return true;
  }
  function isOpen() { return !!(root && !root.hidden); }
  function close() {
    if (root) root.hidden = true;
    stopGuard();
    restoreLegacyTvPlay();
    try { document.body.classList.remove('rk-apps-on'); } catch (e) {}
    try { document.documentElement.classList.remove('rk-gate-lock'); } catch (e0) {}
    return false;
  }
  window.rkAppsOpen = open;
  window.rkAppsClose = close;
  window.rkAppsToggle = function () { return isOpen() ? close() : open(); };
  window.rkAppsIsOpen = isOpen;

  /* ── [앱 전체] 버튼에 연결(대문 쪽 처리보다 먼저 가로챈) ─────────── */
  function hookGateApp() {
    if (window.__rkAppsHooked) return;
    window.__rkAppsHooked = 1;
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var b = t.closest('#gt-app');
      if (!b) return;
      /* 대문의 기본 처리(대문 숨김)는 그대로 두고, 그 위에 전체 메뉴를 올린다 */
      open();
    }, true);
  }
  hookGateApp();

  /* 영상 칸을 빨리 바꿀 때 나는 "play() interrupted" 알림은 오류가 아니라 정상 전환음이다 — 화면을 멈추지 않게 삼킨다 */
  try {
    window.addEventListener('unhandledrejection', function (ev) {
      try {
        var m = String((ev.reason && (ev.reason.message || ev.reason)) || '');
        if (/play\(\) request was interrupted|play\(\) failed because the (user|media)/i.test(m)) ev.preventDefault();
      } catch (e) {}
    });
  } catch (eUR) {}

  /* 뒤로가기: 메뉴가 떠 있으면 메뉴만 닫고 대문으로 */
  document.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Escape' || !isOpen()) return;
    close();
    try { if (typeof window.rkGateShow === 'function') window.rkGateShow(); } catch (e) {}
  }, true);

  document.addEventListener('DOMContentLoaded', hookGateApp);
})();
