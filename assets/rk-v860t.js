/*! rk-v860t.js — v860t 「실전 테스트 TOP5 버그 + 37~42번」 로컬 미리보기 보조 레이어
   (커밋·푸시·서버 배포 금지 · 대표님 눈검수·승인 후 배포)
   검증용 API: window.__rk860t = { ver, fast, tick, state, cycleSplit, setSplit, swapMain,
                                  openMiniChat, closeMiniChat, openPip, closePip, BASIS_LINE } */
(function () {
  'use strict';
  if (window.__rk860t) return;
  var V = '860t';
  var H = document.documentElement;
  var T = {
    ticks: 0, docBlock: false, docBlockAt: 0,
    cctvSplit: 0, swaps: 0, miniChat: false, mcPrev: 0, mcSig: '', sel3: null, hls3: null,
    pip: { open: false, opens: 0, shots: 0, attached: 0, big: false },
    pub: { fixShown: 0, retry: 0, camBlocked: 0, markerOne: 0 },
    trLang: '', fastHits: {}, splitAt: 0
  };
  var BASIS_LINE = '※ 견인·구난만 국토교통부 고시(2020.10.1 시행) 적용 / 출장정비·출장빵구는 법정 고시 없음(업체 시세 참고)';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function vis(el) { if (!el) return false; try { var r = el.getBoundingClientRect(); var c = getComputedStyle(el); return r.width > 0 && r.height > 0 && c.display !== 'none' && c.visibility !== 'hidden'; } catch (e) { return false; } }
  function now() { return Date.now(); }
  function setH(k, v) { try { if (v) H.setAttribute(k, v); else H.removeAttribute(k); } catch (e) {} }
  function toast(msg) {
    try { if (typeof window.setToast === 'function') { window.setToast(msg); return; } } catch (e) {}
    try { if (window.RK_PUB && typeof window.RK_PUB.toast === 'function') { window.RK_PUB.toast(msg); return; } } catch (e1) {}
    try {
      var t = id('rk860tToast');
      if (!t) { t = document.createElement('div'); t.id = 'rk860tToast'; t.style.cssText = 'position:fixed;left:50%;bottom:66px;transform:translateX(-50%);z-index:2147483000;max-width:88vw;padding:9px 14px;border-radius:12px;background:rgba(15,23,42,.92);color:#f8fafc;font:800 12.5px/1.35 Pretendard,"Noto Sans KR",sans-serif;text-align:center;box-shadow:0 8px 22px rgba(2,6,23,.35);pointer-events:none;opacity:0;transition:opacity .18s'; document.body.appendChild(t); }
      t.textContent = msg; t.style.opacity = '1';
      clearTimeout(t._tm); t._tm = setTimeout(function () { try { t.style.opacity = '0'; } catch (e2) {} }, 1900);
    } catch (e3) {}
  }

  /* ═════════════════════════════════════════════════════════════════════════
     TOP5 고속 직답 — handleUserText(text) 에서 fixTalkTypos 뒤에 호출된다
     ═════════════════════════════════════════════════════════════════════════ */
  var REPLY_CHULJANG = [
    '출장정비 기본요금은 출장 기본비 기준 15만~20만 원 정도예요 (20km 내외 · 대형·화물차 시세 기준).',
    '· 대형 타이어 펑크 패치(출장빵구): 5만~10만 원 (탈부착·난이도 별도 협의)',
    '· 현장 긴급 전기·에어·연료 응급(출장정비): 10만~15만 원 + 부품 실비',
    '· 야간·심야·휴일·고속도로 할증 +20~50% 협의 · 통행료 실비 별도',
    '출장정비는 국토교통부 법정 고시 요금표가 없어 업체 시세 기준이에요 — 정확한 금액은 출장 업체·현장 확인이 필요해요.',
    BASIS_LINE
  ].join('\n');
  var REPLY_REGCAR = [
    '네! 내 차 등록증 올리는 칸을 열었어요.',
    '📷 카메라로 촬영 또는 🖼 갤러리에서 고르기 — 둘 중 하나로 등록증 사진을 올려 주세요.',
    '차량번호·차명·소유자·총중량·공차중량은 사진에서 자동으로 읽어 채워 드려요.'
  ].join('\n');
  var REPLY_DIFF = [
    '두 방식은 이래요.',
    '· 🚛 피견인차 — 견인·구난할 고장·사고 차량을 등록하는 칸이에요. 등록증 사진을 올리면 차량번호·차명·소유자·총중량·공차중량이 자동으로 채워져요.',
    '· 📝 가입하기 — 연락처만 넣고 필수 개인정보 동의만 체크하는 초간편 고객 가입이에요.',
    '둘 다 [내 차 정보] 시트의 [🚛 피견인차] / [📝 가입하기] 두 탭에 있어요.'
  ].join('\n');
  var REPLY_FOREIGN = '네! 외국인 대화를 열었어요. 상대 언어(English·中文·日本語·Tiếng Việt 등 8개국어)를 고르고 🎤 상대방 말하기 · 🎤 내 말하기로 바로 통역하세요.';
  var REPLY_NOTICETV = '네! 공지사항 TV를 열었어요. 긴급공지·업데이트·기상특보·이용안내를 영상과 함께 확인하실 수 있어요.';

  function openRegCarPick() {
    try { if (window.__talk && window.__talk.openDocSet) window.__talk.openDocSet('fee'); } catch (e) {}
    setTimeout(function () {
      try { if (window.__rk860s && window.__rk860s.openDocPick) window.__rk860s.openDocPick(); } catch (e) {}
    }, 320);
  }

  function fast(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return null;
    var t = s.replace(/[?!.,~…。！？]+$/g, '').trim();
    if (!t) return null;
    function hit(code, obj) { T.fastHits[code] = (T.fastHits[code] || 0) + 1; T.lastFastAt = now(); T.lastFastTx = s; return obj; }

    /* 3-1 출장정비 기본요금 — 직전 견적 반복·0원 요금표 열기 차단 */
    if (/출장\s*정비|출장\s*기본\s*(?:요금|비|비용)?|출장비\s*기본|출장\s*빵구/.test(t)
      && /(얼마|요금|비용|가격|단가|기준|시세|알려|뭐|뭔|어때|정도)/.test(t)
      && !/(\d+\s*km|킬로|거리|톤|견인|구난|크레인|윈치|하체)/.test(t)) {
      return hit('chuljang', { intent: 'chat', command: '출장정비 기본요금', reply: REPLY_CHULJANG, run: null });
    }
    /* 3-2 내 차 등록증 어떻게 올려? — 실제 등록증 시트 오픈 + 안내 */
    if (/등록증/.test(t) && /(어떻게|어케|올려|올리|등록|첨부|찍어|사진|넣어|넣는|방법|어디)/.test(t)
      && !/(피견인차|가입|차이|뭐가|뭐야|무슨|비교)/.test(t) && !/(요금|견적)/.test(t)) {
      return hit('regcar', { intent: 'chat', command: '내 차 등록증 올리기', reply: REPLY_REGCAR, run: openRegCarPick });
    }
    /* 3-3 피견인차 ↔ 가입하기 차이 — 무료 입점 오연결 금지 */
    if (/피견인차/.test(t) && /(가입|차이|다른|달라|뭐가|무엇|비교|어떤\s*거)/.test(t)) {
      return hit('diff', { intent: 'chat', command: '피견인차 가입하기 차이', reply: REPLY_DIFF, run: null });
    }
    /* 4-1 외국인 대화 — 유튜브 오연결 차단, 실제 #rkTr816p 오픈 */
    if (/(외국인|외국어|통역)/.test(t) && /(대화|톡|채팅|열어|시작|하자|켜|모드|틀어)/.test(t)
      && !/(닫|꺼|종료|끄|유튜브|유투브|노래|음악)/.test(t)) {
      return hit('foreign', { intent: 'chat', command: '외국인 대화 열기', reply: REPLY_FOREIGN,
        run: function () { try { if (typeof window.rk816pTrOpen === 'function') window.rk816pTrOpen({}); } catch (e) {} } });
    }
    /* 4-2 공지사항 TV — 유튜브 빈 화면 대신 실제 공지TV 오픈 */
    if (/(공지\s*사항\s*(?:tv|티비)|공지\s*(?:tv|티비)|공지사항\s*(?:영상|보여|틀어|켜|열어)|^공지사항$|^공지\s*사항$)/i.test(t)) {
      return hit('noticetv', { intent: 'chat', command: '공지사항 TV 열기', reply: REPLY_NOTICETV,
        run: function () { try { if (window.__talk && window.__talk.openReelAd) window.__talk.openReelAd(); } catch (e) {} } });
    }
    return null;
  }

  /* ═════════════════════════════════════════════════════════════════════════
     TOP1 — 서류·서명패드·등록증/내 차 시트가 열려 있으면 하단 채팅바 숨김
     ═════════════════════════════════════════════════════════════════════════ */
  function docBlockTick() {
    var st = (window.__talk && window.__talk.state) || {};
    var on = false;
    if (st.view === 'docset') on = true;
    if (!on) { var m = id('dsSigModal'); if (m && !m.hidden) on = true; }
    if (!on) {
      var dp = id('rk860sDocPick'), mc = id('rk860sMyCar');
      if (dp && !dp.hidden) on = true;
      if (mc && !mc.hidden) on = true;
    }
    if (!on) { var dsw = id('dsWrap'); if (dsw && !dsw.hidden && vis(dsw) && st.view === 'docset') on = true; }
    if (on !== T.docBlock) {
      T.docBlock = on;
      setH('data-rk860t-docblock', on ? '1' : '');
      if (on) T.docBlockAt = now();
    }
  }

  /* ═════════════════════════════════════════════════════════════════════════
     41) 홈 대문 상단 5칸 — [홈] [날씨 0°] [가+/가 작게] [새로고침] [🌙 밤]
     ═════════════════════════════════════════════════════════════════════════ */
  function homeTick() {
    if (H.getAttribute('data-rko') !== 'home') return;
    var ab = id('trAppbar'); if (!ab) return;
    var wb = id('rk860tWxBtn');
    if (!wb) {
      wb = document.createElement('button');
      wb.type = 'button'; wb.id = 'rk860tWxBtn'; wb.className = 'rk860t-wxbtn';
      wb.setAttribute('aria-label', '실시간 날씨 — 누르면 날씨를 알려드려요');
      wb.textContent = '날씨';
      wb.addEventListener('click', function (e) {
        try { e.preventDefault(); } catch (e0) {}
        try { if (window.__talk && window.__talk.handleUserText) window.__talk.handleUserText('날씨 알려줘'); } catch (e1) {}
      });
      var ui = id('uiModeBtn');
      if (ui && ui.parentNode === ab) ab.insertBefore(wb, ui); else ab.appendChild(wb);
    }
    /* 날씨 — rk-v850 sayLabel() 실값(바람 -1°)에서 기온만 «날씨 -1°» */
    var wx = '날씨';
    try {
      var lab = (window.__rk850 && typeof window.__rk850.sayLabel === 'function') ? String(window.__rk850.sayLabel()) : '';
      var mm = lab.match(/(-?\d+)\s*°/);
      var tp = null;
      if (mm) tp = mm[1];
      if (tp == null) {
        var cands = [window.__rekkiWeatherState, window.__talkBgFx, window.__talkWeather, window.__rekkiWeatherNow];
        for (var ci = 0; ci < cands.length; ci++) {
          var c0 = cands[ci];
          if (c0 && c0.temp != null && c0.temp !== '' && isFinite(Number(c0.temp))) { tp = String(Math.round(Number(c0.temp))); break; }
        }
      }
      if (tp != null) wx = '날씨 ' + tp + '°';
      else if (lab) wx = '날씨 ' + lab.split(' ')[0];
    } catch (eWx) {}
    if (wb.textContent !== wx) wb.textContent = wx;
    /* [가+ / 가 작게] — 글씨는 CSS(::after, html[data-rk847-txt])가 표시 → rk-v847 글씨 쓰기와 싸우지 않는다 */
    /* [☀ 낮 / 🌙 밤] — 자동이어도 지금 적용된 테마 이름만 */
    var tb = id('rk846ThemeBtn');
    if (tb) {
      var tx = tb.querySelector('.rk846-tb-tx');
      var md = H.getAttribute('data-rk846-mode') || 'auto';
      var ef = H.getAttribute('data-rk846-theme') || 'day';
      var wantT = (md === 'night' || (md === 'auto' && ef === 'night')) ? '밤' : '낮';
      if (tx && tx.textContent !== wantT) tx.textContent = wantT;
    }
  }

  /* ═════════════════════════════════════════════════════════════════════════
     37~39) 공개 라이브 전국관제
     ═════════════════════════════════════════════════════════════════════════ */
  var CAM_CACHE_KEY = 'rk860t_cams_v1';
  function loadCamCache() {
    try {
      var j = JSON.parse(localStorage.getItem(CAM_CACHE_KEY) || 'null');
      if (j && j.items && j.items.length) return j.items;
    } catch (e) {}
    return null;
  }
  function saveCamCache(items) {
    try { localStorage.setItem(CAM_CACHE_KEY, JSON.stringify({ at: now(), items: items.slice(0, 6) })); } catch (e) {}
  }
  function synthResp(text, status) {
    return {
      status: status || 200, ok: true,
      text: function () { return Promise.resolve(text); },
      json: function () { try { return Promise.resolve(JSON.parse(text)); } catch (e) { return Promise.resolve({}); } }
    };
  }

  /* 38) 전국관제 CCTV 요청 — road=hw 빠른 경로 + 8초 타임아웃 → 캐시/빈 목록으로 즉시 풀어 «가까운 CCTV를 찾고 있어요…» 멈춤 0
     v860v — 실서버 1차 응답 3.05s 를 삼키던 2.6s → 8s 완화 · 타임아웃 뒤 늦게 도착한 응답도 버리지 않고
     캐시 저장 + 공개관제 CCTV 칸 자동 다시 그리기(검은 화면 → 목록·영상 복구) */
  var CAM_WAIT_MS = 8000;
  function rerenderPublicCctv() {
    try {
      var root = id('rkpb-root'); if (!root || !root.classList.contains('on')) return false;
      var cc = root.querySelector('#rkpb-cctv');
      if (!cc || !(cc.classList.contains('on') || cc.getAttribute('data-open') === '1')) return false;
      var btn = root.querySelector('.rkpb-tools [data-act="cctv"]') || root.querySelector('.rkpb-bottom [data-act="cctv"]') || root.querySelector('[data-act="cctv"]');
      if (!btn) return false;
      T.pub.lateRender = (T.pub.lateRender || 0) + 1;
      try { btn.click(); } catch (e0) {}
      return true;
    } catch (e1) { return false; }
  }
  function installFetch() {
    var orig = window.fetch;
    if (!orig || orig.__rk860t) return;
    var wrapped = function (input, init) {
      var url = '';
      try { url = typeof input === 'string' ? input : ((input && input.url) || ''); } catch (e) {}
      if (/\/api\/cctv\?/.test(url) && !/[?&]road=/.test(url) && /radiusKm=20/.test(url) && /limit=12/.test(url)) {
        /* 직전 타임아웃 뒤 늦은 응답으로 캐시가 막 채워졌으면 그 캐시로 즉시 재렌더 (30초 안) */
        try {
          if (T.pub.cacheBurstAt && (now() - T.pub.cacheBurstAt) < 30000) {
            var c0 = loadCamCache();
            if (c0 && c0.length) {
              T.pub.cacheUsed = (T.pub.cacheUsed || 0) + 1;
              return Promise.resolve(synthResp(JSON.stringify({ ok: true, items: c0, cached: 'rk860t-burst' })));
            }
          }
        } catch (e0c) {}
        var u2 = url + '&road=hw';
        return new Promise(function (resolve) {
          var done = false, timedOut = false, ctl = null;
          try { ctl = new AbortController(); } catch (e1) {}
          var opts = {};
          try { if (init) for (var k in init) opts[k] = init[k]; } catch (e2) {}
          if (ctl) opts.signal = ctl.signal;
          var real = orig.call(window, u2, opts).then(function (r) {
            return r.text().then(function (tx) { return { s: r.status, t: tx }; });
          });
          var tm = setTimeout(function () {
            if (done) return;
            done = true; timedOut = true;
            var cached = loadCamCache();
            /* v860v — 타임아웃이어도 요청을 끊지 않는다: 늦게라도 응답이 오면 캐시 저장 + 자동 재렌더 */
            if (cached) {
              T.pub.cacheUsed = (T.pub.cacheUsed || 0) + 1;
              resolve(synthResp(JSON.stringify({ ok: true, items: cached, cached: 'rk860t' })));
            } else {
              T.pub.timeout = (T.pub.timeout || 0) + 1;
              resolve(synthResp(JSON.stringify({ ok: true, items: [], timeout: true })));
            }
          }, CAM_WAIT_MS);
          real.then(function (res) {
            var j = null;
            try { j = JSON.parse(res.t); } catch (e4) {}
            var items = (j && j.ok && j.items && j.items.length) ? j.items : null;
            if (items) saveCamCache(items);
            if (timedOut) {
              if (items) {
                T.pub.late = (T.pub.late || 0) + 1;
                T.pub.cacheBurstAt = now();
                setTimeout(rerenderPublicCctv, 60);
              }
              return;
            }
            if (done) return;
            done = true; clearTimeout(tm);
            resolve(synthResp(res.t, res.s));
          }, function () {
            if (done) return;
            done = true; clearTimeout(tm);
            resolve(synthResp(JSON.stringify({ ok: true, items: [] })));
          });
        });
      }
      return orig.apply(window, arguments);
    };
    wrapped.__rk860t = 1;
    try { window.fetch = wrapped; } catch (e5) {}
  }

  function ensureCcFix() {
    var root = id('rkpb-root'); if (!root) return;
    var msg = root.querySelector('#rkpb-ccmsg'); if (!msg) return;
    var cctv = root.querySelector('#rkpb-cctv');
    var open = !!(cctv && (cctv.classList.contains('on') || cctv.getAttribute('data-open') === '1') && !cctv.hidden);
    /* v860v — 8초 동안 «찾고 있어요» 로딩 중에는 다시 시도 버튼을 붙이지 않는다 (타임아웃/빈 목록 뒤에만) */
    var lead0 = (msg.firstChild && msg.firstChild.nodeType === 3) ? String(msg.firstChild.textContent || '') : '';
    var loading0 = /(찾고\s*있어요|Looking for nearby|正在查找|探しています|Đang tìm)/.test(lead0);
    if (!open || msg.hidden || loading0) { var old0 = msg.querySelector('#rk860tCcFix'); if (old0 && old0.parentNode) old0.parentNode.removeChild(old0); return; }
    var fixing = msg.querySelector('#rk860tCcFix');
    if (fixing) return;
    var box = document.createElement('div');
    box.id = 'rk860tCcFix';
    var note = document.createElement('span'); note.className = 'rk860t-cc-note';
    note.textContent = '고속도로 CCTV를 바로 찾지 못했어요 — 다시 시도하거나 앱 CCTV로 크게 볼 수 있어요.';
    var btns = document.createElement('div'); btns.className = 'rk860t-cc-btns';
    var b1 = document.createElement('button'); b1.type = 'button'; b1.id = 'rk860tCcRetry'; b1.textContent = '↻ 다시 시도';
    var b2 = document.createElement('button'); b2.type = 'button'; b2.id = 'rk860tCcApp'; b2.textContent = '앱 CCTV로 크게 보기';
    btns.appendChild(b1); btns.appendChild(b2);
    box.appendChild(note); box.appendChild(btns);
    msg.appendChild(box);
    T.pub.fixShown++;
    b1.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation(); T.pub.retry++;
      try {
        var tbtn = root.querySelector('.rkpb-tools [data-act="cctv"]') || root.querySelector('.rkpb-bottom [data-act="cctv"]');
        if (tbtn) tbtn.click();
      } catch (e0) {}
    });
    b2.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      try { var ab = root.querySelector('[data-act="cctvapp"]'); if (ab) ab.click(); } catch (e0) {}
    });
  }

  function pubTick() {
    var root = id('rkpb-root');
    var onPub = !!(root && root.classList.contains('on'));
    /* [카메라] 클릭은 rk-v860t PIP 가 전담 — rk-v860k 의 «바로 만능카메라» 가로채기 해제 (보드 열려 있을 때만) */
    if (window.__rk860kCamBypass !== (onPub ? 1 : 0)) { try { window.__rk860kCamBypass = onPub ? 1 : 0; } catch (eBp) {} }
    if (!onPub) return;
    /* 37① 1줄 제목 — «공개 라이브 전국관제» → «전국관제» (잘림 0) */
    try {
      var tb = root.querySelector('.rkpb-ttl b');
      if (tb && /공개\s*라이브/.test(tb.textContent || '')) {
        tb.textContent = String(tb.textContent).replace(/공개\s*라이브\s*/, '').trim() || '전국관제';
      }
    } catch (eTb) {}
    /* 37-④ 중앙 레키 마커 — 최신 레키 1개만 (img·구버전 rk856-mkvid 숨김) */
    var pins = qa('#rkpb-root .rkh3-mepin');
    for (var i = 0; i < pins.length; i++) {
      var pin = pins[i];
      var v860r = pin.querySelector('video.rk860r-v');
      var vok = pin.classList.contains('rk860r-vok') || !!(v860r && v860r.readyState >= 2 && v860r.videoWidth > 0);
      var had = pin.classList.contains('rk860t-one');
      if (vok && !had) { pin.classList.add('rk860t-one'); T.pub.markerOne++; }
      else if (!vok && had) pin.classList.remove('rk860t-one');
    }
    /* 37-③ 실시간 송출 · 관제망 거점 · 도로 돌발 — 도로 돌발 칸이 없으면 0으로 채워 3칸 유지
       (v914 — 관리자 사무실 모드 rk914-office 에서는 «실시간 출동» 한 칸만 두므로 채우지 않는다) */
    var st = root.querySelector('#rkpb-status');
    var off914 = root.classList.contains('rk914-office');
    if (st && !off914 && !st.querySelector('.rk860t-st-warn') && !/도로\s*돌발|road alerts|道路突发|道路突発|Sự cố/i.test(st.textContent || '')) {
      var sp = document.createElement('span'); sp.className = 'calm rk860t-st-warn'; sp.textContent = '도로 돌발 0';
      st.appendChild(sp);
    }
    /* 38) CCTV 재시도·앱 CCTV 버튼 */
    try { ensureCcFix(); } catch (eCc) {}
  }

  /* ── 39) 전국관제 [카메라] — 우상단 PIP 미리보기 → 셔터 → 내 위치 전송 · ② 렉카연대 접수 현장 사진 자동 첨부 ── */
  function setPipMsg(txt) {
    var el = id('rk860tPip'); if (!el) return;
    var m = el.querySelector('.rk860t-pip-msg'); if (!m) return;
    if (txt) { m.hidden = false; m.textContent = txt; } else { m.hidden = true; m.textContent = ''; }
  }
  function ensurePip() {
    if (id('rk860tPip')) return id('rk860tPip');
    var el = document.createElement('div');
    el.id = 'rk860tPip'; el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', '현장 카메라 미니화면(PIP) — 실시간 미리보기 · 촬영 · 크게 보기 · 닫기');
    el.innerHTML = ''
      + '<div class="rk860t-pip-v"><video playsinline muted autoplay aria-label="현장 카메라 미리보기"></video><span class="rk860t-pip-tag">📷 현장 카메라</span></div>'
      + '<div class="rk860t-pip-msg" hidden></div>'
      + '<div class="rk860t-pip-bar">'
      + '  <button type="button" class="rk860t-bigbtn" aria-label="크게 보기">⤢</button>'
      + '  <button type="button" class="rk860t-shut" aria-label="촬영 — 내 위치 전송 · 현장 사진에 자동 첨부">●</button>'
      + '  <button type="button" class="rk860t-xbtn" aria-label="닫기">✕</button>'
      + '</div>';
    document.body.appendChild(el);
    el.querySelector('.rk860t-shut').addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} pipShoot(); });
    el.querySelector('.rk860t-bigbtn').addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} T.pip.big = !T.pip.big; el.classList.toggle('rk860t-big', T.pip.big); });
    el.querySelector('.rk860t-xbtn').addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} closePip(); });
    return el;
  }
  function openPip() {
    var el = ensurePip();
    el.hidden = false; T.pip.open = true; T.pip.opens++;
    setPipMsg('');
    var v = el.querySelector('video');
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
          .then(function (s) {
            T.pip.stream = s;
            try { v.srcObject = s; var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e0) {}
            setPipMsg('');
          })['catch'](function () { setPipMsg('카메라 권한이 필요해요 — 브라우저에서 허용을 눌러 주세요.'); });
      } else setPipMsg('이 기기에서는 카메라 미리보기를 지원하지 않아요.');
    } catch (e1) { setPipMsg('카메라를 열지 못했어요.'); }
    return el;
  }
  function stopStream() {
    try { if (T.pip.stream) { T.pip.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } } catch (e0) {}
    T.pip.stream = null;
  }
  function closePip() {
    var el = id('rk860tPip');
    if (el) { try { var v = el.querySelector('video'); if (v) { v.srcObject = null; } } catch (e0) {} }
    stopStream();
    if (el) el.hidden = true;
    T.pip.open = false;
  }
  function pipShoot() {
    var el = id('rk860tPip'); if (!el) return;
    var v = el.querySelector('video');
    var data = '';
    try {
      var w = v.videoWidth || 0, h = v.videoHeight || 0;
      if (w && h) {
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        var cx = cv.getContext('2d'); cx.drawImage(v, 0, 0, w, h);
        data = cv.toDataURL('image/jpeg', 0.86);
      }
    } catch (e0) { data = ''; }
    T.pip.shots++;
    closePip();
    if (!data) { toast('촬영하지 못했어요 — 카메라 권한을 확인해 주세요.'); return; }
    T.pip.lastShot = { at: now(), len: data.length, w: (v.videoWidth || 0), h: (v.videoHeight || 0) };
    try { if (window.RK_PUB && typeof window.RK_PUB.close === 'function') window.RK_PUB.close(); } catch (e1) {}
    setTimeout(function () { gotoSitePhoto(data); }, 140);
  }
  function gotoSitePhoto(data) {
    var tries = 0;
    (function step() {
      tries++;
      try {
        var gn = id('goNow');
        if (!gn || gn.hidden || (gn.classList && !gn.classList.contains('dv-on') && !gn.getAttribute('data-dvstep'))) {
          if (window.__talk && typeof window.__talk.openGoNow === 'function') window.__talk.openGoNow({});
        }
      } catch (eG) {}
      if (tries === 2 || tries === 3) { try { if (window.__rk815t && window.__rk815t.openSheet) window.__rk815t.openSheet('rekka'); } catch (eS) {} }
      if (tries === 3 || tries === 4 || tries === 5) {
        try {
          if (window.__rk815u && typeof window.__rk815u.addIntakePhotoData === 'function') {
            var n0 = (window.__rk815uPhotoCount && window.__rk815uPhotoCount()) || 0;
            if (!T.pip.attached || n0 < 1) {
              window.__rk815u.addIntakePhotoData(data, function () { T.pip.attached++; });
            }
          }
        } catch (eA) {}
      }
      if (tries < 6) setTimeout(step, 240);
    })();
  }

  function installPub() {
    /* [카메라] 클릭 — rk-v860k 의 바로-만능카메라 튕김을 막고 PIP 미리보기 */
    var down = function (e) {
      try {
        var t = e.target;
        if (!t || !t.closest) return;
        var root = t.closest('#rkpb-root');
        if (!root || !root.classList.contains('on')) return;
        if (t.closest('[data-act="cam"]')) {
          window.__rk860kCamBypass = 1;
        }
      } catch (e1) {}
    };
    try { document.addEventListener('pointerdown', down, true); } catch (e2) {}
    try { document.addEventListener('mousedown', down, true); } catch (e2b) {}
    try { document.addEventListener('touchstart', down, true); } catch (e2c) {}
    try {
      document.addEventListener('click', function (e) {
        try {
          var t = e.target;
          if (!t || !t.closest) return;
          var root = t.closest('#rkpb-root');
          if (!root || !root.classList.contains('on')) return;
          var btn = t.closest('[data-act="cam"]');
          if (!btn) return;
          e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
          T.pub.camBlocked++;
          openPip();
        } catch (e1) {}
      }, true);
    } catch (e3) {}
  }

  /* ═════════════════════════════════════════════════════════════════════════
     40) 도로 CCTV — [+화면] 분할 · [채팅] 미니 톡방 · 깜빡임 제거 · 하단 여백
     ═════════════════════════════════════════════════════════════════════════ */
  function updateSplitUi() {
    var duo = id('cctv-duo');
    if (duo) {
      duo.classList.toggle('rk860t-split3', T.cctvSplit === 2);
      duo.classList.toggle('rk860t-split1', T.cctvSplit === 0);
      duo.classList.toggle('rk860t-swapready', T.cctvSplit === 2);
    }
    var s3 = id('cctv-slot3');
    if (s3) s3.hidden = !(T.cctvSplit === 2);
    try {
      var add = id('cnvb-add');
      if (add) add.setAttribute('aria-label', T.cctvSplit === 0 ? '＋화면 — 2분할(상단 1메인 + 하단 1)' : (T.cctvSplit === 1 ? '＋화면 — 3분할(상단 1메인 + 하단 좌·우 1+1)' : '＋화면 — 1메인으로'));
    } catch (e0) {}
  }
  function ensureSlot3() {
    if (id('cctv-slot3')) return id('cctv-slot3');
    var s2 = id('cctv-slot2'); if (!s2) return null;
    var s3 = s2.cloneNode(true);
    qa('[id]', s3).forEach(function (el) { el.id = String(el.id).replace(/2$/, '3'); });
    s3.id = 'cctv-slot3';
    s3.hidden = true;
    s3.classList.remove('focus');
    s3.setAttribute('data-slot', '2');
    var st = s3.querySelector('#cctv-stage3');
    if (st) { st.removeAttribute('onclick'); st.setAttribute('aria-label', '세 번째 실시간 CCTV 영상 — 누르면 상단 메인과 자리 교체'); }
    /* 버튼 안의 인라인 onclick 이 2번 창 함수를 부르지 않게 정리 */
    qa('button[onclick]', s3).forEach(function (b) {
      var oc = String(b.getAttribute('onclick') || '');
      if (/rkCctvTap2|rkCctvFull2|rkCctvSlotClose2|rkCctvNavClick/.test(oc)) b.removeAttribute('onclick');
    });
    var x = s3.querySelector('.cctv-slotx'); if (x) { x.removeAttribute('onclick'); x.style.display = 'none'; }
    s2.parentNode.appendChild(s3);
    return s3;
  }
  function playSlot3(it) {
    var v = id('cctv-video3'); if (!v || !it) return;
    var n = id('cctv-now-name3');
    if (n) n.textContent = (it.name || 'CCTV') + (it.distKm != null ? (' · ' + it.distKm + 'km') : '');
    var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
    var stream = it.stream || (API + '/api/cctv/stream?url=' + encodeURIComponent(it.url || ''));
    try { v.muted = true; v.removeAttribute('src'); v.load(); } catch (e0) {}
    if (it.kind && it.kind !== 'hls') {
      try { v.loop = true; v.src = stream + (stream.indexOf('?') >= 0 ? '&' : '?') + 't=' + now(); var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e1) {}
      return;
    }
    var go = function () {
      if (!window.Hls || !Hls.isSupported()) { try { v.src = stream; var p2 = v.play(); if (p2 && p2.catch) p2.catch(function () {}); } catch (e2) {} return; }
      try {
        if (T.hls3) { try { T.hls3.destroy(); } catch (e3) {} T.hls3 = null; }
        var h = new Hls({ enableWorker: true, maxBufferLength: 20, liveSyncDurationCount: 4, manifestLoadingTimeOut: 12000, fragLoadingTimeOut: 20000 });
        T.hls3 = h;
        h.on(Hls.Events.MANIFEST_PARSED, function () { try { v.play(); } catch (e4) {} });
        h.attachMedia(v); h.loadSource(stream);
      } catch (e5) { try { v.src = stream; v.play().catch(function () {}); } catch (e6) {} }
    };
    try { if (typeof window.rkCctvHls === 'function') window.rkCctvHls(go); else go(); } catch (e7) { go(); }
  }
  function setSplit(n) {
    n = Math.max(0, Math.min(2, Number(n) | 0));
    T.cctvSplit = n; T.splitAt = now();
    /* 4+1 방 모드(rk-room-v773)는 duo 를 매 tick 접는다 → 분할 모드로 갈 때 방 모드를 먼저 닫는다 */
    if (n > 0) {
      try {
        var pl = id('cctv-player');
        if (pl && pl.classList.contains('room') && typeof window.rkRoomSet === 'function') window.rkRoomSet(false, true);
      } catch (eRm) {}
    }
    try {
      if (n === 0) { if (typeof window.rkCctvDuoSet === 'function') window.rkCctvDuoSet(false, true); }
      else { if (typeof window.rkCctvDuoSet === 'function') window.rkCctvDuoSet(true, true); }
    } catch (e0) {}
    if (n === 2) {
      var s3 = ensureSlot3();
      if (s3) s3.hidden = false;
      var items = (window.rkCctv && window.rkCctv.items) || [];
      if (items.length) {
        var it = null;
        var cur = (window.rkCctv && window.rkCctv.sel) || null;
        var cur2 = (window.rkCctv && window.rkCctv.sel2) || null;
        for (var i = 0; i < items.length; i++) { if ((!cur || items[i].name !== cur.name) && (!cur2 || items[i].name !== cur2.name)) { it = items[i]; break; } }
        it = it || items[2] || items[1] || items[0];
        T.sel3 = it; playSlot3(it);
      }
    } else if (n === 0) {
      try { if (T.hls3) { T.hls3.destroy(); T.hls3 = null; } var v3 = id('cctv-video3'); if (v3) { v3.removeAttribute('src'); v3.load(); } } catch (e1) {}
      T.sel3 = null;
    }
    updateSplitUi();
    return T.cctvSplit;
  }
  function cycleSplit() {
    var nxt = (T.cctvSplit + 1) % 3;
    setSplit(nxt);
    toast(nxt === 0 ? '1메인 — 상단 한 화면만 크게 봐요.' : (nxt === 1 ? '2분할 — 상단 1메인 + 하단 1.' : '3분할 — 상단 1메인 + 하단 좌·우 1+1. 아래 작은 화면을 누르면 메인과 자리 교체!'));
    return false;
  }
  function swapMain(which) {
    var rc = window.rkCctv; if (!rc) return false;
    var mainIt = rc.sel || null;
    var other = which === '2' ? (rc.sel2 || null) : (T.sel3 || null);
    if (!other) return false;
    if (which === '2') { try { if (typeof window.rkCctvStop2 === 'function') window.rkCctvStop2(); } catch (e0) {} }
    else { try { if (T.hls3) { T.hls3.destroy(); T.hls3 = null; } var v3 = id('cctv-video3'); if (v3) { v3.removeAttribute('src'); v3.load(); } } catch (e1) {} }
    try { if (typeof window.rkCctvPlay2 === 'function') rc.sel2 = null; } catch (e2) {}
    try { if (typeof window.rkCctvStartSource === 'function') window.rkCctvStartSource(other, false); } catch (e3) {}
    if (which === '2') { if (mainIt && typeof window.rkCctvPlay2 === 'function') { try { window.rkCctvPlay2(mainIt); } catch (e4) {} } }
    else { T.sel3 = mainIt; playSlot3(mainIt); }
    T.swaps++;
    toast('자리 교체 — 「' + String(other.name || 'CCTV').slice(0, 18) + '」을 위 메인으로 올렸어요.');
    return true;
  }

  /* 미니 톡방 */
  function mcRows() {
    var out = [];
    try {
      var rows = qa('#bubbles .tr-msg');
      var pick = rows.slice(-10);
      for (var i = 0; i < pick.length; i++) {
        var r = pick[i];
        var b = r.querySelector('.tr-bub') || r;
        var tx = String(b.innerText || b.textContent || '').replace(/\s+/g, ' ').trim();
        if (!tx) continue;
        var isAi = r.classList.contains('ai') || /\bai\b/.test(r.className);
        out.push({ me: !isAi, t: tx.slice(0, 220) });
      }
    } catch (e) {}
    return out;
  }
  function ensureMiniChat() {
    if (id('rk860tMiniChat')) return id('rk860tMiniChat');
    var el = document.createElement('div');
    el.id = 'rk860tMiniChat'; el.hidden = true;
    el.setAttribute('role', 'region'); el.setAttribute('aria-label', '미니 톡방 — 영상 보면서 레키와 대화');
    el.innerHTML = ''
      + '<div class="rk860t-mc-hd"><b>💬 미니 톡방 · 레키</b>'
      + '  <button type="button" class="rk860t-mc-exp" aria-label="전체 톡방으로 확장">전체 톡방</button>'
      + '  <button type="button" class="rk860t-mc-x" aria-label="미니 톡방 닫기">✕ 닫기</button></div>'
      + '<div class="rk860t-mc-list" id="rk860tMcList"></div>'
      + '<div class="rk860t-mc-in"><input type="text" id="rk860tMcInput" placeholder="레키에게 말해 보세요" autocomplete="off" enterkeyhint="send" aria-label="미니 톡방 입력">'
      + '  <button type="button" id="rk860tMcSend">보내기</button></div>';
    document.body.appendChild(el);
    var inp = el.querySelector('#rk860tMcInput');
    function send() {
      var tx = String(inp.value || '').trim(); if (!tx) return;
      inp.value = '';
      try { if (window.__talk && window.__talk.handleUserText) window.__talk.handleUserText(tx); } catch (e) {}
      setTimeout(mcSync, 200);
    }
    el.querySelector('#rk860tMcSend').addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} send(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} send(); } });
    el.querySelector('.rk860t-mc-x').addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} closeMiniChat(); });
    el.querySelector('.rk860t-mc-exp').addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      closeMiniChat();
      try {
        var sh = id('cctv-sheet');
        if (window.__talk && window.__talk.openView) window.__talk.openView('home', { raw: '' });
        try { if (window.__talk && window.__talk.rkStack && typeof window.__rk816oChatOpen === 'function') window.__rk816oChatOpen(); } catch (e1) {}
        var ta = id('textInput'); if (ta) { try { ta.focus(); } catch (e2) {} }
      } catch (e3) {}
    });
    return el;
  }
  function mcSync() {
    var el = id('rk860tMiniChat'); if (!el || el.hidden) return;
    var list = el.querySelector('#rk860tMcList'); if (!list) return;
    var rows = mcRows();
    var sig = rows.map(function (r) { return (r.me ? 'U' : 'A') + r.t; }).join('|');
    if (sig === T.mcSig) return;
    T.mcSig = sig;
    list.innerHTML = rows.length ? rows.map(function (r) {
      return '<div class="rk860t-mc-row ' + (r.me ? 'me' : 'ai') + '">' + String(r.t).replace(/[&<>]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]; }) + '</div>';
    }).join('') : '<div class="rk860t-mc-row ai">아래에 물어보면 레키가 바로 대답해요.</div>';
    try { list.scrollTop = list.scrollHeight; } catch (e0) {}
  }
  function openMiniChat() {
    T.mcPrev = T.cctvSplit;
    if (T.cctvSplit !== 0) setSplit(0);
    var el = ensureMiniChat(); el.hidden = false; T.miniChat = true;
    mcSync();
    setTimeout(mcSync, 250);
    return true;
  }
  function closeMiniChat() {
    T.miniChat = false;
    var el = id('rk860tMiniChat'); if (el) el.hidden = true;
    var back = T.mcPrev; T.mcPrev = 0;
    if (back) setSplit(back);
    return true;
  }

  function cctvTick() {
    ensureNavWrap();
    var sh = id('cctv-sheet'); if (!sh || sh.hidden) return;
    /* ① 지난 녹화 영상 검색 — «녹화 검색» 탭이 켜져 있을 때만 표시 */
    var archTab = id('cctv-tab-arch');
    var archOn = !!(archTab && archTab.classList.contains('on'));
    var arch = id('cctv-arch');
    if (arch && !archOn && !arch.hidden) arch.hidden = true;
    /* ④ 깜빡임 제거 — 관심 CCTV 버튼 글자를 한 가지로 고정 */
    var fav = id('cctv-favadd');
    if (fav) {
      var want = fav.classList.contains('on') ? '− 관심 CCTV 해제' : '+ 관심 CCTV 추가';
      var ftx = fav.querySelector('.rk860w-fav-tx');
      if (ftx) { if (ftx.textContent !== want) ftx.textContent = want; }
      else if ((fav.textContent || '').trim() !== want) fav.textContent = want;
    }
    var mv = id('cctv-mvbtn');
    if (mv && !mv.querySelector('svg')) {
      mv.innerHTML = '<svg class="rk-ico" width="12" height="12" aria-hidden="true" focusable="false"><use href="#i-fleet-map"></use></svg>상황실';
    }
    updateSplitUi();
    if (T.miniChat) mcSync();
  }
  function navWrap(k) {
    if (k === 'add') return cycleSplit();
    if (k === 'chat') { if (T.miniChat) closeMiniChat(); else openMiniChat(); return false; }
    if (typeof navWrap._orig === 'function') return navWrap._orig(k);
    return false;
  }
  function ensureNavWrap() {
    var cur = window.rkCctvNavGo;
    if (cur === navWrap) return;
    if (typeof cur === 'function' && cur !== navWrap) navWrap._orig = cur;
    try { window.rkCctvNavGo = navWrap; } catch (e0) {}
    try { if (typeof rkCctvNavGo !== 'undefined' && rkCctvNavGo !== navWrap) rkCctvNavGo = navWrap; } catch (e1) {}
  }
  function installCctv() {
    /* [+화면] · [채팅] — rkCctvNavGo 전역 함수를 감싼다 (boot 스크립트가 늦게 로드되면 tick 에서 다시 감쌈) */
    ensureNavWrap();
    /* 하단 3버튼(#cnvb-add · #cnvb-chat) 직접 캡처 — 전역 함수가 다른 레이어에 덮어써져도 버튼은 항상 동작 */
    try {
      document.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        var addB = t.closest('#cnvb-add'), chatB = t.closest('#cnvb-chat');
        if (!addB && !chatB) return;
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        if (addB) cycleSplit();
        else if (T.miniChat) closeMiniChat();
        else openMiniChat();
      }, true);
    } catch (eBt) {}
    /* 3분할 — 하단 작은 화면 터치 → 상단 메인과 자리 교체 (전체화면 토글 가로채기) */
    try {
      document.addEventListener('click', function (e) {
        if (T.cctvSplit !== 2) return;
        var t = e.target;
        if (!t || !t.closest) return;
        var s2 = t.closest('#cctv-slot2'), s3 = t.closest('#cctv-slot3');
        if (!s2 && !s3) return;
        if (t.closest('button')) return;
        if (!t.closest('.cctv-stage')) return;
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        swapMain(s2 ? '2' : '3');
      }, true);
    } catch (e0) {}
  }

  /* ═════════════════════════════════════════════════════════════════════════
     42) 외국인 대화 — 상대방 칸도 선택 언어로 자동 표시
     ═════════════════════════════════════════════════════════════════════════ */
  var TR_L = {
    en: { badge: 'Other person', listen: 'Listen', speak: 'Speak', mic: '🎤 Other person speaks', say: '🔊 Listen again', send: 'Send', ph: 'Translation appears here', aria: 'Type in the other person’s language' },
    zh: { badge: '对方', listen: '听', speak: '说', mic: '🎤 对方说话', say: '🔊 再听一遍', send: '发送', ph: '翻译内容会显示在这里', aria: '用对方的语言直接输入' },
    ja: { badge: '相手', listen: '聞く', speak: '話す', mic: '🎤 相手が話す', say: '🔊 もう一度聞く', send: '送信', ph: '通訳した文がここに表示されます', aria: '相手の言語で直接入力' },
    vi: { badge: 'Đối phương', listen: 'Nghe', speak: 'Nói', mic: '🎤 Đối phương nói', say: '🔊 Nghe lại', send: 'Gửi', ph: 'Bản dịch sẽ hiện ở đây', aria: 'Nhập trực tiếp bằng ngôn ngữ đối phương' },
    th: { badge: 'คู่สนทนา', listen: 'ฟัง', speak: 'พูด', mic: '🎤 คู่สนทนาพูด', say: '🔊 ฟังอีกครั้ง', send: 'ส่ง', ph: 'คำแปลจะแสดงที่นี่', aria: 'พิมพ์ด้วยภาษาของคู่สนทนา' },
    ru: { badge: 'Собеседник', listen: 'Слушать', speak: 'Говорить', mic: '🎤 Говорит собеседник', say: '🔊 Прослушать снова', send: 'Отправить', ph: 'Перевод появится здесь', aria: 'Введите текст на языке собеседника' },
    uz: { badge: 'Suhbatdosh', listen: 'Tinglash', speak: 'Gapirish', mic: '🎤 Suhbatdosh gapirsin', say: '🔊 Qayta eshitish', send: 'Yuborish', ph: 'Tarjima shu yerda chiqadi', aria: 'Suhbatdosh tili bilan yozing' },
    id: { badge: 'Lawan bicara', listen: 'Dengar', speak: 'Bicara', mic: '🎤 Lawan bicara bicara', say: '🔊 Dengarkan lagi', send: 'Kirim', ph: 'Terjemahan muncul di sini', aria: 'Ketik dalam bahasa lawan bicara' }
  };
  function setLamp(el, txt) {
    if (!el) return;
    var cur = String(el.textContent || '').replace(/\s+/g, ' ').trim();
    if (cur !== txt) el.innerHTML = '<i></i>' + txt;
  }
  function trTick() {
    var el = id('rkTr816p');
    if (!el || el.hidden) { if (T.trLang) T.trLang = ''; return; }
    var tr = window.__rk816p; if (!tr || typeof tr.state !== 'function') return;
    var st = null; try { st = tr.state(); } catch (e) { return; }
    if (!st || !st.open) return;
    var lang = String(st.lang || 'en').toLowerCase();
    var L = TR_L[lang]; if (!L) return;
    T.trLang = lang;
    var them = id('rktThem'); if (!them) return;
    var badge = them.querySelector('.rkt-badge');
    if (badge && badge.textContent !== L.badge) badge.textContent = L.badge;
    setLamp(them.querySelector('.rkt-lamp-listen'), L.listen);
    setLamp(them.querySelector('.rkt-lamp-speak'), L.speak);
    var mic = id('rktThemMic');
    if (mic && mic.textContent !== L.mic) { mic.textContent = L.mic; mic.setAttribute('aria-label', L.mic.replace(/^🎤\s*/, '') + ' — 누르고 상대 언어로 말하면 한국어로 통역'); }
    var say = id('rktThemSay');
    if (say && say.textContent !== L.say) { say.textContent = L.say; say.setAttribute('aria-label', L.say); }
    var send = id('rktThemSend');
    if (send && send.textContent !== L.send) send.textContent = L.send;
    var inp = id('rktThemInput');
    if (inp) {
      if (inp.getAttribute('placeholder') !== L.aria) inp.setAttribute('placeholder', L.aria);
      if (inp.getAttribute('aria-label') !== L.aria) inp.setAttribute('aria-label', L.aria);
    }
    var tx = id('rktThemText');
    if (tx && !st.themText) {
      if (tx.textContent !== L.ph) tx.textContent = L.ph;
    }
  }

  /* ═════════════════════════════════════════════════════════════════════════
     tick
     ═════════════════════════════════════════════════════════════════════════ */
  /* 고속 직답으로 답한 턴은 rk-v816l 말풍선 스캐너(가입하기 단어 등)가 가로채지 않게 미리 표시 */
  function installFastGuard() {
    var box = id('bubbles');
    if (!box || typeof MutationObserver === 'undefined') return false;
    var norm = function (x) { return String(x || '').replace(/\s+/g, ' ').trim(); };
    var stamp = function () {
      try {
        var rows = qa('#bubbles .tr-msg.user .tr-bub');
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          if (r.hasAttribute('data-rk816l-seen')) continue;
          var tx = norm(r.textContent);
          if (T.lastFastTx && tx === norm(T.lastFastTx) && (now() - T.lastFastAt) < 3000) {
            r.setAttribute('data-rk816l-seen', '1');
            T.fastGuarded = (T.fastGuarded || 0) + 1;
          }
        }
      } catch (e0) {}
    };
    try {
      new MutationObserver(function () { stamp(); }).observe(box, { childList: true, subtree: true });
      stamp();
      return true;
    } catch (e1) { return false; }
  }

  function tick() {
    T.ticks++;
    try { docBlockTick(); } catch (e0) {}
    try { homeTick(); } catch (e1) {}
    try { pubTick(); } catch (e2) {}
    try { cctvTick(); } catch (e3) {}
    try { trTick(); } catch (e4) {}
  }

  function init() {
    setH('data-rk860t', V);
    try { installFetch(); } catch (e0) {}
    try { installPub(); } catch (e1) {}
    try { installCctv(); } catch (e2) {}
    try { installFastGuard(); } catch (e2b) {}
    try { setInterval(function () { if (!T.fastGuardOn) T.fastGuardOn = installFastGuard(); }, 500); } catch (e2c) {}
    try { setInterval(tick, 380); } catch (e3) {}
    try { tick(); } catch (e4) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk860t = {
    ver: V, BASIS_LINE: BASIS_LINE, fast: fast, tick: tick,
    cycleSplit: cycleSplit, setSplit: setSplit, swapMain: swapMain,
    openMiniChat: openMiniChat, closeMiniChat: closeMiniChat,
    openPip: openPip, closePip: closePip,
    replies: { chuljang: REPLY_CHULJANG, regcar: REPLY_REGCAR, diff: REPLY_DIFF, foreign: REPLY_FOREIGN, noticetv: REPLY_NOTICETV },
    state: function () {
      function R(el) { if (!el) return null; var r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom), disp: getComputedStyle(el).display }; }
      var duo = id('cctv-duo'), arch = id('cctv-arch');
      var fav = id('cctv-favadd');
      return JSON.parse(JSON.stringify({
        ver: V, ticks: T.ticks, docBlock: T.docBlock, docBlockAttr: H.getAttribute('data-rk860t-docblock') || '',
        cctvSplit: T.cctvSplit, swaps: T.swaps, miniChat: T.miniChat, mcPrev: T.mcPrev, sel3: T.sel3 ? T.sel3.name : null,
        split3: !!(duo && duo.classList.contains('rk860t-split3')), archHidden: arch ? !!arch.hidden : null,
        favTxt: fav ? String(fav.textContent || '').trim() : null,
        slot3: R(id('cctv-slot3')), slot2: R(id('cctv-slot2')), slot1: R(id('cctv-slot1')),
        pip: { open: T.pip.open, opens: T.pip.opens, shots: T.pip.shots, attached: T.pip.attached, big: T.pip.big, lastShot: T.pip.lastShot || null },
        pub: { fixShown: T.pub.fixShown, retry: T.pub.retry, camBlocked: T.pub.camBlocked, markerOne: T.pub.markerOne, timeout: T.pub.timeout || 0, cacheUsed: T.pub.cacheUsed || 0, late: T.pub.late || 0, lateRender: T.pub.lateRender || 0 },
        trLang: T.trLang, fastHits: T.fastHits
      }));
    }
  };
})();
