/*! rk-v860k.js — v860k 「CCTV 전 화면 + 공개 라이브 전국관제」 로컬 미리보기 보조 레이어
    (커밋·배포 전용 아님 · 기존 파일 무수정 · rk-v860k.css 와 짝)

   ① 도로 CCTV 6분할 상단 «접고 펼치기»
        · #rk860kFoldBar 를 .tr-view-cctv 맨 위에 넣는다 (화면 맨 위 1탭)
        · 접힘 = html.rk860k-cctvview.rk860k-fold → 전역 앱바(도로 CCTV 제목 줄) + 지역 검색 줄 숨김
        · 기본값 «접힘» (localStorage rk860k_cctv_fold_v1) · 6칸 영상이 위에서부터 크게
   ② [고속도로] 탭 ↔ 일반국도 섞임 차단 (사장님 실폰 캡처)
        · 원인: /api/cctv 는 road=hw/rd 로 정확히 걸러 주지만, 실패·지연 시 클라이언트
          «마지막 성공 목록 캐시(rk_cctv_last_doc_v1)» 와 늦게 도착한 이전 필터 응답이
          «도로 구분 없이» 현재 탭 목록을 덮어쓴다 → 고속도로 탭에 «국도 39·77호선» 카드.
        · 수정: ① window.fetch 래퍼 — road=hw/rd 요청 응답을 도로 구분으로 한 번 더 정확히 거른다
                ② tick 가드 — 현재 탭(고속도로/일반국도)과 맞지 않는 카드는 숨기고 상단에 안내
   ③ 공개 라이브 전국관제 (#rkpb-root)
        · 📷 카메라 (우측 플로팅 + 하단 [카메라] + 4종 칸) — 캡처 단계에서 가로채
          «같은 탭 제스처 안에서 동기로» 보드 닫기 → 만능 카메라 열기 (setTimeout 240ms 제거)
          → 실패하면 #rk860kCamFb 대체 시트(기기 카메라 촬영 / 앨범)
        · [관리자] 탭 — talk.html 에는 rkAdminWarn·openAdminSheet 가 없다(경고 토스트만 뜨고 끝).
          → #rk860kAdm PIN 모달을 직접 띄워 __talk.matchAdminCmd + unlockAdmin 으로 인증
            (평문 PIN 을 화면에 쓰지 않는다) → 인증되면 관리자 역할로 전환
        · 상단 부제 1줄 맞춤(좁은 폭에선 짧은 말로, 전문은 data-full 보관)
   ④ 검증용: window.__rk860k.state() · foldSet(v) · toggleFold() */
(function () {
  'use strict';
  if (window.__rk860k) return;
  var V = '860k';
  try { document.documentElement.setAttribute('data-rk860k', V); } catch (eH) {}

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function txt(e) { return e ? String(e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function now() { return Date.now(); }
  function viewNow() { try { return (window.__talk && window.__talk.state && window.__talk.state.view) || ''; } catch (e) { return ''; } }

  var FOLD_KEY = 'rk860k_cctv_fold_v1';
  var S = {
    ticks: 0,
    fold: '1', foldToggles: 0, foldBuilds: 0,
    camClicks: 0, camOpens: 0, camFails: 0, camFbOpens: 0,
    admOpens: 0, admOk: 0, admFail: 0,
    roadDrops: 0, roadGuardHides: 0, roadNote: '', roadFetches: 0,
    foldTaps: 0, foldSwipes: 0, sweepN: 0, radarHidden: 0, stateHidden: 0,
    err: ''
  };
  try { var fv = localStorage.getItem(FOLD_KEY); if (fv === '0' || fv === '1') S.fold = fv; } catch (eF0) {}

  /* ══════════════════════════════════════════════════════════════════════════
     ① 도로 CCTV 6분할 — 상단 접고/펼치기
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureFoldBar() {
    var view = q('.tr-view-cctv'); if (!view) return null;
    var bar = id('rk860kFoldBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'rk860kFoldBar'; bar.className = 'rk860k-foldbar';
      bar.innerHTML = '<button type="button" id="rk860kFoldBtn" aria-controls="rk860CctvBar" aria-expanded="false">'
        + '<span class="rk860k-fa" aria-hidden="true">▾</span>'
        + '<span id="rk860kFoldTx">펼치기 — 도로 CCTV 제목 · 지역 검색</span>'
        + '<span id="rk860kRoadNote" class="rk860k-rnote" hidden></span></button>';
      view.insertBefore(bar, view.firstChild);
      bar.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        toggleFold();
        return false;
      });
      S.foldBuilds++;
    }
    return bar;
  }
  /* 펼친 상태 — 전역 앱바 오른쪽 끝에 작은 사각 «▴ 접기» 버튼 (추가 줄 0) */
  function ensureMiniFold() {
    var ab = id('trAppbar'); if (!ab) return null;
    var b = id('rk860kFoldMini');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.id = 'rk860kFoldMini';
      b.setAttribute('aria-label', '접기 — 도로 CCTV 제목·지역 검색 줄을 접고 6칸 영상 크게 보기');
      b.setAttribute('title', '접기 — 6칸 영상 크게');
      b.textContent = '▴';
      ab.appendChild(b);
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        foldSet('1');
        return false;
      });
      S.foldBuilds++;
    }
    return b;
  }
  function toggleFold() {
    S.foldToggles++;
    S.fold = (S.fold === '1') ? '0' : '1';
    try { localStorage.setItem(FOLD_KEY, S.fold); } catch (e0) {}
    applyFold();
    try { window.__rk860kFoldAt = now(); } catch (e1) {}
    return S.fold;
  }
  function foldSet(v) {
    S.fold = (v === '1' || v === 1 || v === true) ? '1' : '0';
    try { localStorage.setItem(FOLD_KEY, S.fold); } catch (e0) {}
    applyFold();
    return S.fold;
  }
  function applyFold() {
    var html = document.documentElement;
    var sheet = id('cctv-sheet');
    var sheetOpen = !!(sheet && !sheet.hidden) || document.body.classList.contains('rk860-sheet-on');
    var inCctv = (viewNow() === 'cctv') && !sheetOpen && !!(q('.tr-view-cctv.is-on') || q('.tr-view-cctv') && !sheetOpen);
    var folded = inCctv && S.fold === '1';
    if (html.classList.contains('rk860k-cctvview') !== inCctv) html.classList.toggle('rk860k-cctvview', inCctv);
    if (html.classList.contains('rk860k-fold') !== folded) html.classList.toggle('rk860k-fold', folded);
    var btn = id('rk860kFoldBtn');
    if (btn) {
      var exp = (S.fold === '1') ? 'false' : 'true';
      if (btn.getAttribute('aria-expanded') !== exp) btn.setAttribute('aria-expanded', exp);
      var fa = btn.querySelector('.rk860k-fa'), tx = id('rk860kFoldTx');
      if (fa && fa.textContent !== (folded ? '▾' : '▴')) fa.textContent = folded ? '▾' : '▴';
      var wantTx = folded ? '펼치기 — 도로 CCTV 제목 · 지역 검색' : '접기 — 6칸 영상 크게 보기';
      if (tx && tx.textContent !== wantTx) tx.textContent = wantTx;
    }
    if (inCctv) ensureMiniFold();
    try { window.__rk860kFold = { fold: S.fold, inCctv: inCctv, sheetOpen: sheetOpen, folded: folded }; } catch (e2) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② 고속도로 ↔ 일반국도 섞임 차단
     ══════════════════════════════════════════════════════════════════════════ */
  function nameOf(it) { return String((it && (it.name || it.cctvname)) || ''); }
  function isRdName(n) { return /국도|지방도|\d{1,3}\s*호선/.test(String(n || '')); }
  function isHwName(n) { return /고속|경부|서해안|영동|중부|호남|남해|중앙|동해|서울외곽|제2경인|인천대교|외곽순환|IC|JC|TG|휴게소|분기점|나들목/.test(String(n || '')); }
  function roadOkName(n, road) {
    if (road === 'hw') return !isRdName(n);
    if (road === 'rd') return isRdName(n) ? true : !isHwName(n);
    return true;
  }
  function roadOkItem(it, road) {
    var r = String((it && it.road) || '').toLowerCase();
    if (road === 'hw') return !(r === 'rd' || isRdName(nameOf(it)));
    if (road === 'rd') { if (isRdName(nameOf(it))) return true; if (r === 'hw') return false; return roadOkName(nameOf(it), road); }
    return true;
  }
  /* /api/cctv 응답을 요청한 road 기준으로 한 번 더 정확히 거른다 (worker 무수정) */
  function installFetchRoadFilter() {
    try {
      if (window.__rk860kFetch || typeof window.fetch !== 'function') return;
      var orig = window.fetch;
      window.fetch = function (input, init) {
        var url = '';
        try { url = (typeof input === 'string') ? input : ((input && input.url) || ''); } catch (e0) { url = ''; }
        var p = orig.apply(this, arguments);
        try {
          if (!url || url.indexOf('/api/cctv?') < 0) return p;
          var m = url.match(/[?&]road=(hw|rd)(?:&|$)/);
          var road = m ? m[1] : '';
          if (!road) return p;
          S.roadFetches++;
          return p.then(function (res) {
            try {
              if (!res || !res.ok) return res;
              var ct = String((res.headers && res.headers.get('content-type')) || '');
              if (ct.indexOf('json') < 0) return res;
              return res.clone().json().then(function (j) {
                try {
                  if (!j || !Array.isArray(j.items)) return res;
                  var before = j.items.length;
                  var kept = j.items.filter(function (it) { return roadOkItem(it, road); });
                  if (kept.length === before) return res;
                  var out = {};
                  for (var k in j) out[k] = j[k];
                  out.items = kept;
                  out.rk860kDropped = before - kept.length;
                  out.rk860kRoad = road;
                  if (!kept.length) { out.rk860Empty = true; out.rk860Road = (road === 'hw' ? '고속도로' : '일반국도'); }
                  S.roadDrops += (before - kept.length);
                  try { window.__rk860kRoadDrop = { road: road, dropped: before - kept.length, at: now(), url: url.slice(0, 120) }; } catch (e1) {}
                  var hdr = new Headers(res.headers);
                  hdr.set('content-type', 'application/json; charset=utf-8');
                  return new Response(JSON.stringify(out), { status: res.status, statusText: res.statusText, headers: hdr });
                } catch (e2) { return res; }
              })['catch'](function () { return res; });
            } catch (e3) { return res; }
          });
        } catch (e4) { return p; }
      };
      window.__rk860kFetch = 1;
    } catch (eF) {}
  }
  function showRoadNote(t) {
    var prev = S.roadNote || '';
    S.roadNote = t || '';
    var n = id('rk860kRoadNote');
    if (n) {
      if (t) { if (n.textContent !== t) n.textContent = t; if (n.hidden) n.hidden = false; }
      else { if (!n.hidden) n.hidden = true; if (n.textContent) n.textContent = ''; }
    }
    /* 펼친 상태(스트립 숨김)에서도 알 수 있게 — 새로 생길 때만 토스트 1번 */
    if (t && t !== prev && (now() - (S.noteToastAt || 0)) > 4000) {
      S.noteToastAt = now();
      try { if (typeof window.setToast === 'function') window.setToast(t + ' — 다른 도로 CCTV는 탭을 다시 골라 주세요'); } catch (eT) {}
    }
  }
  /* 최종 안전망 — 현재 탭 도로와 맞지 않는 카드(이전 필터·캐시 폴백)는 숨긴다 */
  function roadGuard() {
    if (viewNow() !== 'cctv') { showRoadNote(''); return; }
    var cs = (window.__rk860 && window.__rk860.cctvState) || null;
    if (!cs) return;
    var eff = (cs.road === 'rd') ? 'rd' : ((cs.road === 'hw' && (!cs.quick || cs.quick === 'jam')) ? 'hw' : '');
    if (!eff) { showRoadNote(''); return; }
    var hid = 0;
    qa('#cctvGrid .tr-cctv-card').forEach(function (card) {
      var nm = txt(card.querySelector('.tr-cctv-name'));
      if (!nm) return;
      if (card.__rk860kName !== nm) {
        card.__rk860kName = nm;
        var bad = !roadOkName(nm, eff);
        if (card.classList.contains('rk860k-excl') !== bad) card.classList.toggle('rk860k-excl', bad);
        if (bad) { if (!card.__rk860kHid) S.roadGuardHides++; card.__rk860kHid = 1; }
        else card.__rk860kHid = 0;
      }
      if (card.classList.contains('rk860k-excl')) hid++;
    });
    if (hid) showRoadNote(eff === 'hw' ? ('국도 항목 ' + hid + '개 숨김') : ('고속도로 항목 ' + hid + '개 숨김'));
    else showRoadNote('');
    try { window.__rk860kRoadGuard = { road: eff, hid: hid, at: now() }; } catch (e0) {}
  }

  /* v922 (167) — ③ 공개 라이브 전국관제(#rkpb-root) 전용 카메라·관리자 인증 가로채기 코드 삭제(그 화면 자체가 앱에서 빠졌다) */

  /* ══════════════════════════════════════════════════════════════════════════
     ★ v860m 17번 — 하단 «▾ 펼치기 — 메뉴 · 검색 · 하단 버튼» 터치 보강
       · 실폰 #195717: 손끝이 조금만 움직여도 클릭이 취소돼 «안 열림» → 터치 이동 12px 이내면 1회 토글
       · 좌우로 밀면(≥ 40px) 페이지 전환(rkCctvPage)으로 넘겨 «펼치기» 와 부딪히지 않게
     ══════════════════════════════════════════════════════════════════════════ */
  function foldToggle() {
    var f = window.__rk857 && typeof window.__rk857.fold === 'function' ? window.__rk857.fold : null;
    if (f) { try { var v = f(); S.foldTaps++; try { window.__rk860mFold = { at: now(), fold: document.documentElement.getAttribute('data-rk857-fold'), n: S.foldTaps }; } catch (e0) {} return v; } catch (e1) {} }
    return null;
  }
  function wireFoldTap() {
    var btn = id('rk857CctvFoldBtn'); if (!btn || btn.__rk860mTap) return;
    btn.__rk860mTap = 1;
    var sx = 0, sy = 0, st = 0, moved = false;
    btn.addEventListener('touchstart', function (e) {
      var t = e.touches && e.touches[0]; if (!t) return;
      sx = t.clientX; sy = t.clientY; st = now(); moved = false;
    }, { passive: true });
    btn.addEventListener('touchmove', function (e) {
      var t = e.touches && e.touches[0]; if (!t) return;
      if (Math.abs(t.clientX - sx) > 12 || Math.abs(t.clientY - sy) > 12) moved = true;
    }, { passive: true });
    btn.addEventListener('touchend', function (e) {
      var t = e.changedTouches && e.changedTouches[0]; if (!t) return;
      var dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        /* 좌우 스와이프 — 모니터 ↔ 목록 ↔ 설명서 페이지 전환 (펼치기 토글과 안 부딪힘) */
        try { e.preventDefault(); } catch (e0) {}
        S.foldSwipes++;
        var cur = (typeof window.rkCctvPageNow === 'function') ? Number(window.rkCctvPageNow()) || 1 : 1;
        var nxt = dx < 0 ? Math.min(3, cur + 1) : Math.max(1, cur - 1);
        if (typeof window.rkCctvPage === 'function') { try { window.rkCctvPage(nxt); } catch (e1) {} }
        try { window.__rk860mFoldSwipe = { dir: dx < 0 ? 1 : -1, from: cur, to: nxt, at: now() }; } catch (e2) {}
        return;
      }
      if (moved || now() - st > 900) return;
      /* 탭 — 합성 click 을 막고 직접 1회 토글 (두 번 토글 0) */
      try { e.preventDefault(); } catch (e3) {}
      foldToggle();
    }, { passive: false });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ★ v860m 17번 ② [상황실] 멀티뷰 박스(#cctv-mv) — m73327.js rkCctvMvOpen 이 쓰는 컨테이너
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureMvBox() {
    var box = id('cctv-mv');
    if (box) return box;
    box = document.createElement('div');
    box.id = 'cctv-mv'; box.className = 'cctv-mv'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '상황실 멀티뷰 — 관심 CCTV 여러 칸');
    box.innerHTML = '<div class="rk860m-mv-hd"><b id="cctv-mv-cnt">관심 CCTV 멀티뷰</b>'
      + '<button type="button" id="cctv-mv-x" aria-label="상황실 멀티뷰 닫기">✕ 닫기</button></div>'
      + '<div id="cctv-mv-grid"></div>';
    document.body.appendChild(box);
    var x = id('cctv-mv-x');
    if (x) x.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} try { window.rkCctvMvClose(false); } catch (e1) {} });
    return box;
  }
  try {
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      if (t.closest('#cctv-mvbtn')) { try { ensureMvBox(); } catch (eM) {} }
    }, true);
  } catch (eMvC) {}

  /* ══════════════════════════════════════════════════════════════════════════
     ★ v860m 16번 ② 탭·카드·버튼 «빛 한 바퀴» 스윕 (#196127·#196137·#196158)
       · 누를 때만 1회(0.85초) — 평소엔 아무 애니메이션 없음 (배터리·발열 0)
     ══════════════════════════════════════════════════════════════════════════ */
  var SWEEP_SEL = '.rk860h-roadbox, #cctv-sheet .cctv-tab, #goNow .dv-step, #rk834SatGo button, #pfDeck .tr-pf-card, #photoBtn, #contBtn, #rk860lReelBar button';
  /* v890 (123·전역 실선 제거 #219267·#219270·#219287) — 화면 진입 시 시계 방향으로 한 바퀴 휙 도는
     얇은 세로/가로 conic-gradient «빛 한 바퀴» 스윕 실선(.rk860m-sweepring)을 완전 차단(무동작).
     · 카드를 톡 해 화면(공지사항 TV · CCTV)이 열리는 순간, 옛 카드 자리 둘레를 0.85초 돌던 얇은 실선의 주범.
     · DOM 생성 자체를 하지 않고, 혹시 남아 있으면 즉시 제거한다. */
  function sweepAt(t) {
    try { var old = document.querySelectorAll('.rk860m-sweepring'); for (var i = 0; i < old.length; i++) { if (old[i].parentNode) old[i].parentNode.removeChild(old[i]); } } catch (e0) {}
    return false;
  }
  try { document.addEventListener('click', function (e) { sweepAt(e.target); }, true); } catch (eSw) {}

  /* ══════════════════════════════════════════════════════════════════════════
     ★ v860m 18번 — CCTV 영상 «실제 재생 중»이면 레이더 즉시 숨김 (6분할·1창·2창·4+1 공통)
       · 실폰 #195768: 영상이 나오는데도 레이더 원이 남아 있음 → 재생 조건을 상태 클래스와 무관하게 직접 확인
     ══════════════════════════════════════════════════════════════════════════ */
  function playingNow(v) {
    if (!v) return false;
    try {
      if (v.hidden) return false;
      if (v.paused || v.ended) return false;
      if (v.readyState < 2) return false;
      if (v.videoWidth && v.videoWidth > 0) return true;      /* 실제 프레임 디코드 확인 */
      return v.getClientRects().length > 0 && v.clientWidth > 8;
    } catch (e0) { return false; }
  }
  function syncRadarPlay() {
    try {
      var grid = id('cctvGrid');
      if (grid) {
        qa('.tr-cctv-card', grid).forEach(function (card) {
          var v = card.querySelector('video');
          if (!playingNow(v)) return;
          if (!card.classList.contains('rk860m-playing')) card.classList.add('rk860m-playing');
          if (card.classList.contains('is-loading')) card.classList.remove('is-loading');
          if (!card.classList.contains('is-ready')) card.classList.add('is-ready');
          if (card.classList.contains('rk853-timeout')) card.classList.remove('rk853-timeout');
          var r = card.querySelector('.rk853-radar');
          if (r && r.style.display !== 'none') { r.style.display = 'none'; S.radarHidden++; }
        });
      }
      /* 1창(#cctv-state) · 2창(#cctv-state2) — 재생 중이면 「다시 연결 중…」 레이더 덮개 숨김 */
      [['cctv-state', 'cctv-video'], ['cctv-state2', 'cctv-video2']].forEach(function (p) {
        var st = id(p[0]); if (!st || st.hidden) return;
        var v = id(p[1]);
        var altV = null;
        if (!v) { var s2 = id(p[0] === 'cctv-state' ? 'cctv-stage' : 'cctv-stage2'); if (s2) altV = s2.querySelector('video'); }
        if (playingNow(v || altV)) { st.hidden = true; S.stateHidden++; }
      });
      /* 4+1 상황실 타일 — 로딩 레이더(.tr-mm-ph)가 재생 중에 남아 있으면 숨김 */
      qa('#cctv-room .rkc-rt, #cctv-room .tr-mm-tile').forEach(function (tile) {
        var v = tile.querySelector('video');
        if (!playingNow(v)) return;
        var ph = tile.querySelector('.tr-mm-ph');
        if (ph && ph.parentNode) { ph.style.display = 'none'; S.radarHidden++; }
      });
    } catch (e1) { S.err = String(e1); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     tick
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    try {
      S.ticks++;
      if (viewNow() === 'cctv') { ensureFoldBar(); roadGuard(); }
      applyFold();
      wireFoldTap();
      syncRadarPlay();
    } catch (e) { S.err = String(e); }
  }

  installFetchRoadFilter();
  try { setInterval(tick, 240); } catch (eI) {}
  tick();

  window.__rk860k = {
    V: V,
    tick: tick,
    toggleFold: toggleFold,
    foldSet: foldSet,
    state: function () {
      var cs = (window.__rk860 && window.__rk860.cctvState) || {};
      var html = document.documentElement;
      var adm = id('rk860kAdm');
      return {
        V: V, ticks: S.ticks, err: S.err,
        fold: S.fold, foldToggles: S.foldToggles, foldBuilds: S.foldBuilds,
        cctvview: html.classList.contains('rk860k-cctvview'), foldCls: html.classList.contains('rk860k-fold'),
        camClicks: S.camClicks, camOpens: S.camOpens, camFails: S.camFails, camFbOpens: S.camFbOpens,
        admOpens: S.admOpens, admOk: S.admOk, admFail: S.admFail, admOpen: !!(adm && !adm.hidden),
        roadDrops: S.roadDrops, roadGuardHides: S.roadGuardHides, roadNote: S.roadNote, roadFetches: S.roadFetches,
        road: cs.road || '', quick: cs.quick || '',
        foldTaps: S.foldTaps, foldSwipes: S.foldSwipes, sweepN: S.sweepN, radarHidden: S.radarHidden, stateHidden: S.stateHidden,
        mvBox: !!id('cctv-mv'), mvOpen: !!(id('cctv-mv') && !id('cctv-mv').hidden)
      };
    }
  };
})();
