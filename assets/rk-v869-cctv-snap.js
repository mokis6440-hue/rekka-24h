/* ══════════════════════════════════════════════════════════════════════════════
   rk-v869-cctv-snap.js — 69번 도로 CCTV 세로 자석 스냅 5분할 (로컬 미리보기 전용)

   · 도로 CCTV 화면(state.view === 'cctv')일 때만 html.rk869-on + #rk869Root 를 띄운다.
     다른 화면(홈 · 67번 출동접수 · 71번 대화방 · 바로출동 · 66번 관제)은 건드리지 않는다.
   · 세로 자석 스냅(scroll-snap-type: y mandatory) — 한 구간 = 한 화면
       0) 고속도로  5분할  →  위로 스크롤 →  1) 전용도로 5분할  →  2) 시내도로 5분할
     · 상단 1줄: ‹ 뒤로 · 현재 구간 이름 · 점 인디케이터 3개
     · 보이는 구간만 영상 로딩 (다른 구간 영상은 즉시 정지)
   · 큰 1 + 작은 4 (2×2) 5분할
     · 작은 칸 1탭 = 위 큰 메인 화면과 즉시 로테이션 교대 (전체화면 아님!)
     · 전체화면은 각 칸 전용 ⤢ 버튼을 눌렀을 때만
   · 녹화 — 칸마다 ● 버튼, 최대 2칸 동시 (빨간 ● REC mm:ss 배지)
     · 3번째 칸 시도 → 시작 막고 «최대 2칸까지 동시 녹화할 수 있어요.» 토스트
     · v905 수리: 두 칸 모두 실제 MediaRecorder(1채널·2채널 동일 옵션 · 생성 실패 시 옵션 낮춰 재시도) →
       정지 시 칸마다 Blob(video/webm)을 만들어 자체 보관함(__rk101.addVideoBlob)에 «도로CCTV N채널 · 이름» + 파일명 note 로 각각 저장
     · 1탭 교대(rotate)는 영상 요소를 옮기지 않고 «칸 번호»만 맞바꿔 재생·녹화가 끊기지 않는다(HLS 재로딩 0),
       확대(⤢)·구간 이동 중에도 녹화 중인 칸 영상은 계속 재생(끊김 0) — 녹화는 칸 번호를 따라간다
   · 빈 슬롯·전용도로·시내도로(미연결) → «이 구간은 영상이 없어요.»

   검증 API: window.__rk869 = { version, state(), activate, deactivate, rotate(slot),
              toggleRec(slot, sec), openFs(slot), closeFs(), gotoSection(i), reload() }
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk869 && window.__rk869.version === '869') return;

  var VERSION = '869';
  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var SECS = [
    { k: 'hw', name: '고속도로' },
    { k: 'rd', name: '일반국도' },   /* v940 (275번) — 고속도로 / 일반국도 구분 탭 */
    { k: 'ex', name: '전용도로' },
    { k: 'city', name: '시내도로' }
  ];
  var EMPTY_MSG = '이 구간은 영상이 없어요.';
  var REC_BLOCK_MSG = '최대 2칸까지 동시 녹화할 수 있어요.';
  var MAX_REC = 2;
  var MAX_SLOTS = 5;
  /* v927 (236번) — 동시 재생 최대 4창. 15창(3구간×5칸)을 한꺼번에 붙이면 스트림이 몰려 502·지연이 났다
     → 지금 보는 구간에서 4칸만 라이브 연결, 나머지는 «클릭해서 보기» 대기 카드(순차 대기) */
  var MAX_LIVE = 4;
  var FRESH_MS = 120000;
  /* v879 — 고속도로 CCTV 「불러오는 중…」 멈춤 수리: ITS 응답 지연 시 10초 타임아웃 → 자동 1회 재시도 → 저장된 목록/다시 시도 안내 */
  var HW_CACHE_KEY = 'rk869_hw_cache_v1';
  var HW_FETCH_TIMEOUT = 10000;
  var HW_CACHE_MAX_AGE = 10 * 60 * 1000;

  var html = document.documentElement;

  /* ── 0. 작은 도구 ─────────────────────────────────────────────────────── */
  function now() { return Date.now(); }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function stamp() {
    var d = new Date();
    return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
  }
  function clock(secs) { var s = Math.max(0, Math.floor(secs || 0)); return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); }

  /* ── 1. 상태 ──────────────────────────────────────────────────────────── */
  var S = {
    built: false,
    on: false, secIdx: 0,
    loading: false, fetching: false, fetched: 0, lastFetchAt: 0, lastUrl: '', err: '',
    hwStale: false, hwSlow: false, hwRetry: 0, hwAbort: null, hwTimer: 0, hwSlowTimer: 0,
    secItems: { hw: [], ex: [], city: [] },   /* 불러온 항목 (최대 5) */
    order: { hw: initOrder(0), ex: initOrder(0), city: initOrder(0) }, /* 칸(0=메인) → 항목 번호, -1 = 빈 칸 */
    tilesBySec: { hw: [], ex: [], city: [] },
    rec: {},                                   /* 'sec:slot' → 진행 중 녹화 */
    recs: [], recDoneCount: 0, recBlocked: 0,
    recSavedOk: 0, lastSaveToastAt: 0, lastSaveToastText: '',
    fs: { open: false, sec: '', slot: -1, name: '', hls: null },
    rotates: 0, opens: 0, closes: 0, fsOpens: 0, fsCloses: 0, secChanges: 0,
    liveWakes: 0, liveEvicts: 0, liveBlocked: 0,
    roomHold: false,   /* v917 — 대화방·음성방 안에서 화면 전환 없이 이 CCTV 오버레이만 띄우는 홀드(0겹 LIFO) */
    toastTimer: 0, scrollRaf: 0
  };

  function initOrder(n) {
    var o = [];
    for (var i = 0; i < MAX_SLOTS; i++) o.push(i < n ? i : -1);
    return o;
  }
  function curSec() { return SECS[S.secIdx].k; }
  function recKey(sec, slot) { return sec + ':' + slot; }
  /* v905 — 칸(slot)은 DOM 순서가 아니라 data-rk869-slot 속성으로 찾는다(교대 = 속성 맞바꾸기 · 영상 요소 이동 0) */
  function tileEl(sec, slot) {
    var list = S.tilesBySec[sec] || [];
    var want = String(slot);
    for (var i = 0; i < list.length; i++) if (list[i].getAttribute('data-rk869-slot') === want) return list[i];
    return null;
  }
  function secEl(sec) { return q('#rk869Snap .rk869-sec[data-rk869-sec="' + sec + '"]'); }
  function fsEl() { return id('rk869Fs'); }

  /* ── 2. DOM 만들기 ────────────────────────────────────────────────────── */
  function tileHtml(slot) {
    return '<div class="rk869-tile" data-rk869-slot="' + slot + '" data-empty="1" role="group" aria-label="' + (slot === 0 ? '메인 화면' : '작은 화면 ' + slot) + '">'
      + '<div class="rk869-media">'
      + '<video class="rk869-vid" muted playsinline loop preload="metadata" aria-hidden="true"></video>'
      + '<img class="rk869-img" alt="" hidden>'
      + '</div>'
      + '<div class="rk869-wait" hidden>불러오는 중…</div>'
      + '<div class="rk869-empty"><span>' + esc(EMPTY_MSG) + '</span></div>'
      + '<div class="rk869-wait4" hidden role="button" aria-label="대기 중인 CCTV — 눌러서 보기">'
      +   '<span class="rk869-wait4-play" aria-hidden="true">▶</span>'
      +   '<b class="rk869-wait4-t">클릭해서 보기</b>'
      +   '<em class="rk869-wait4-s">순차 대기 · 동시 4창</em>'
      + '</div>'
      + '<div class="rk869-dead" hidden role="status"><span class="rk869-deadtx">영상이 잠시 연결되지 않아요</span><span class="rk869-deadsub">잠시 후 ↻ 다시 시도를 눌러 주세요</span><button type="button" class="rk869-vretry" data-rk869-vretry="1">↻ 다시 시도</button></div>'
      + '<div class="rk869-cap" hidden><span class="rk869-name"></span><span class="rk869-dist"></span></div>'
      + '<span class="rk869-recbadge" hidden><i></i><b>REC 00:00</b></span>'
      + '<button type="button" class="rk869-expand" data-rk869-expand="1" aria-label="전체화면으로 보기" hidden>⤢</button>'
      + '<button type="button" class="rk869-recbtn" data-rk869-recbtn="1" aria-label="이 칸 녹화" hidden>●</button>'
      + '</div>';
  }

  function buildDom() {
    if (S.built) return;
    S.built = true;

    var root = document.createElement('div');
    root.id = 'rk869Root';
    root.className = 'rk869-root';
    root.hidden = true;
    root.setAttribute('data-rk869-sec', 'hw');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-label', '도로 CCTV 세로 스냅 5분할');

    var dots = SECS.map(function (s, i) {
      return '<button type="button" class="rk869-dot" data-rk869-dot="' + i + '" role="tab" aria-selected="' + (i === 0 ? 'true' : 'false') + '" aria-label="' + esc(s.name) + ' 구간으로 이동"></button>';
    }).join('');

    var secs = SECS.map(function (s, i) {
      var tiles = '';
      for (var t = 0; t < MAX_SLOTS; t++) tiles += tileHtml(t);
      return '<section class="rk869-sec" data-rk869-sec="' + s.k + '" data-rk869-idx="' + i + '" aria-label="' + esc(s.name) + ' 5분할">'
        + '<div class="rk869-grid">' + tiles + '</div></section>';
    }).join('');

    root.innerHTML = '<header class="rk869-head">'
      + '<button type="button" class="rk869-back" id="rk869Back" aria-label="뒤로 — 도로 CCTV 닫기">‹</button>'
      + '<div class="rk869-titlewrap"><b class="rk869-secname" id="rk869SecName">고속도로</b>'
      + '<span class="rk869-dots" id="rk869Dots" role="tablist" aria-label="도로 구간">' + dots + '</span></div>'
      + '<span class="rk869-headspace" aria-hidden="true"></span>'
      + '</header>'
      + '<div class="rk869-errbar" id="rk869ErrBar" hidden role="status" aria-live="polite"><span id="rk869ErrTxt"></span><button type="button" class="rk869-retry" id="rk869Retry">↻ 다시 시도</button></div>'
      + '<div class="rk869-snap" id="rk869Snap" tabindex="-1">' + secs + '</div>'
      + '<div class="rk869-toast" id="rk869Toast" role="status" aria-live="polite"></div>';

    var fs = document.createElement('div');
    fs.id = 'rk869Fs';
    fs.className = 'rk869-fs';
    fs.hidden = true;
    fs.setAttribute('role', 'dialog');
    fs.setAttribute('aria-modal', 'true');
    fs.setAttribute('aria-label', 'CCTV 전체화면');
    fs.innerHTML = '<video id="rk869FsVid" class="rk869-fs-vid" muted playsinline loop preload="auto"></video>'
      + '<img id="rk869FsImg" class="rk869-fs-img" alt="" hidden>'
      + '<div class="rk869-fs-top"><span class="rk869-fs-name" id="rk869FsName"></span>'
      + '<button type="button" class="rk869-fs-x" id="rk869FsClose" aria-label="전체화면 닫기">✕</button></div>'
      + '<span class="rk869-fs-hint">화면을 탭하면 닫혀요</span>';

    document.body.appendChild(root);
    document.body.appendChild(fs);

    /* 타일 목록·영상 이벤트 연결 */
    SECS.forEach(function (s) {
      S.tilesBySec[s.k] = qa('.rk869-tile', secEl(s.k));
      S.tilesBySec[s.k].forEach(function (tile) {
        var v = q('video', tile);
        if (v) {
          v.addEventListener('loadeddata', function () { if (tile.__item) { tile.setAttribute('data-ready', '1'); if (v.videoWidth > 0) { paintTileDead(tile, false); clearTileWatch(tile); } } });
          v.addEventListener('playing', function () { if (tile.__item) { tile.setAttribute('data-ready', '1'); paintTileDead(tile, false); clearTileWatch(tile); } });
          v.addEventListener('error', function () { if (tile.__item) { clearTileWatch(tile); paintTileDead(tile, true, 'error'); } });
          v.addEventListener('stalled', function () { if (tile.__item && S.on && v.readyState < 2) armTileWatch(tile, v, 2600); });
        }
        var im = q('img', tile);
        if (im) {
          im.addEventListener('load', function () { if (tile.__item) { tile.setAttribute('data-ready', '1'); paintTileDead(tile, false); } });
          im.addEventListener('error', function () { if (tile.__item) paintTileDead(tile, true, 'error'); });
        }
      });
    });

    /* 클릭 위임: ‹ 뒤로 · 점 · ⤢ 전체화면 · ● 녹화 · 작은 칸 1탭 = 로테이션 */
    root.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;

      if (t.closest('#rk869Back')) { e.preventDefault(); e.stopPropagation(); goBack(); return; }

      if (t.closest('#rk869Retry')) { e.preventDefault(); e.stopPropagation(); if (curSec() === 'rd') { ensureRd(true); return; } if (!S.fetching) { S.hwRetry = 0; loadHw(); } return; }

      if (t.closest('[data-rk869-vretry]')) {
        e.preventDefault(); e.stopPropagation();
        var tileD = t.closest('.rk869-tile');
        if (tileD) retryTile(tileD);
        return;
      }

      var dot = t.closest('[data-rk869-dot]');
      if (dot) { e.preventDefault(); e.stopPropagation(); gotoSection(Number(dot.getAttribute('data-rk869-dot'))); return; }

      var eco = t.closest('[data-rk869-expand]');
      if (eco) {
        e.preventDefault(); e.stopPropagation();
        var tileE = eco.closest('.rk869-tile');
        if (tileE) openFs(tileSec(tileE), Number(tileE.getAttribute('data-rk869-slot')));
        return;
      }

      var rco = t.closest('[data-rk869-recbtn]');
      if (rco) {
        e.preventDefault(); e.stopPropagation();
        var tileR = rco.closest('.rk869-tile');
        if (tileR) toggleRec(tileSec(tileR), Number(tileR.getAttribute('data-rk869-slot')));
        return;
      }

      var tile = t.closest('.rk869-tile');
      if (tile) {
        var slot = Number(tile.getAttribute('data-rk869-slot'));
        /* v927 — «클릭해서 보기» 대기 카드: 누르면 그 칸을 연결(라이브 4창 제한 안에서 자리 바꿔 잡는다)
           252 — 작은 칸이면 연결과 동시에 «상단 메인 창»으로 올린다(작은 창 1탭 = 메인으로 교체 재생) */
        if (tile.getAttribute('data-wait4') === '1' && tile.__item) {
          e.preventDefault();
          var woke = wakeTile(tile);
          if (woke && slot > 0) rotate(tileSec(tile), slot);
          return;
        }
        if (slot > 0) { e.preventDefault(); rotate(tileSec(tile), slot); } /* 작은 칸 1탭 = 위 큰 화면과 교대 */
        return;
      }
    });

    /* 스냅 스크롤 → 현재 구간 갱신 */
    var snap = id('rk869Snap');
    snap.addEventListener('scroll', function () {
      if (S.scrollRaf) return;
      S.scrollRaf = (window.requestAnimationFrame || setTimeout)(function () {
        S.scrollRaf = 0;
        syncFromScroll();
      }, 16);
    }, { passive: true });

    /* 전체화면 닫기 */
    var fsClose = id('rk869FsClose');
    if (fsClose) fsClose.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); closeFs(); });
    fs.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('#rk869FsClose')) return;
      /* 252 — 핀치줌·끌어서 이동(팬) 직후의 손가락 뗌은 «닫기»가 아니다 */
      if (Date.now() < (window.__rk917FsIgnoreUntil || 0)) return;
      closeFs();
    });
  }

  function tileSec(tile) {
    var sec = tile && tile.closest ? tile.closest('.rk869-sec') : null;
    return sec ? sec.getAttribute('data-rk869-sec') : '';
  }

  /* ── 3. 위치 ──────────────────────────────────────────────────────────── */
  function curPos() {
    try {
      var mp = window.__talk && window.__talk.state && window.__talk.state.mapPos;
      if (mp && isFinite(Number(mp.lat)) && isFinite(Number(mp.lng))) return { lat: Number(mp.lat), lng: Number(mp.lng) };
    } catch (e0) {}
    try {
      var j = JSON.parse(localStorage.getItem('rk_cctv_pos_v1') || 'null');
      if (j && isFinite(Number(j.lat)) && isFinite(Number(j.lng))) return { lat: Number(j.lat), lng: Number(j.lng) };
    } catch (e1) {}
    return { lat: 37.3345, lng: 126.8636 };
  }

  /* ── 4. 고속도로 목록 불러오기 (전용도로·시내도로 = 공개 영상 API 없음 → 정직 빈 상태) ── */
  function hwCacheGet() {
    try {
      var j = JSON.parse(localStorage.getItem(HW_CACHE_KEY) || 'null');
      if (j && j.at && (now() - j.at) < HW_CACHE_MAX_AGE && j.items && j.items.length) return j;
    } catch (e0) {}
    return null;
  }
  function hwCacheSet(items) {
    try { localStorage.setItem(HW_CACHE_KEY, JSON.stringify({ at: now(), items: (items || []).slice(0, MAX_SLOTS) })); } catch (e0) {}
  }
  function hwSetWaitText(slow) {
    qa('.rk869-sec[data-rk869-sec="hw"] .rk869-wait').forEach(function (w) {
      w.textContent = slow ? '불러오는 중… (서버 응답이 늦어요)' : '불러오는 중…';
    });
  }
  function paintErrBar() {
    var bar = id('rk869ErrBar'), tx = id('rk869ErrTxt'), rb = id('rk869Retry');
    var showHw = !!(S.on && curSec() === 'hw' && S.err && !(S.secItems.hw && S.secItems.hw.length));
    var showRd = !!(S.on && curSec() === 'rd' && RD.err && !(S.secItems.rd && S.secItems.rd.length));
    var show = showHw || showRd;
    if (bar) bar.hidden = !show;
    if (tx) tx.textContent = show ? (showHw ? ((S.err === 'timeout') ? '고속도로 CCTV 목록 응답이 늦어지고 있어요' : '고속도로 CCTV 목록을 불러오지 못했어요') : (RD.err === 'timeout' ? '일반국도 CCTV 목록 응답이 늦어지고 있어요' : '일반국도 CCTV 목록을 불러오지 못했어요')) : '';
    if (rb) rb.disabled = !!S.loading || !!RD.fetching;
  }
  /* ══ v940 (275번) — 일반국도(road=rd) 목록 불러오기 · 5칸 타일 · 실시간 영상 ══ */
  var RD = { loading: false, fetching: false, err: '', lastAt: 0 };
  function loadRd() {
    if (RD.fetching) return;
    RD.fetching = true; RD.loading = true; RD.err = '';
    renderSection('rd'); paintErrBar();
    var p = curPos();
    var u = API + '/api/cctv?lat=' + Number(p.lat).toFixed(5) + '&lng=' + Number(p.lng).toFixed(5) + '&radiusKm=45&limit=24&road=rd';
    S.lastUrl = u;
    var _of = (typeof window.__rk860xOrigFetch === 'function') ? window.__rk860xOrigFetch : window.fetch;
    try {
      _of.call(window, u, { cache: 'no-store' })
        .then(function (r) { if (!r || !r.ok) throw new Error('http_' + (r ? r.status : '0')); return r.json(); })
        .then(function (j) {
          RD.fetching = false; RD.loading = false; RD.lastAt = now();
          if (j && j.ok === false) throw new Error(String(j.error || 'api_error'));
          var items = (j && j.items) ? j.items.slice(0, MAX_SLOTS) : [];
          S.secItems.rd = items; S.order.rd = initOrder(items.length);
          RD.err = '';
          try { window.__rk940Rd = { ok: true, n: items.length, at: now(), names: items.map(function (x) { return x.name || ''; }) }; } catch (eRd0) {}
          renderSection('rd'); paintErrBar(); applyPlayback();
        })
        ['catch'](function (e) {
          RD.fetching = false; RD.loading = false;
          RD.err = String((e && e.message) || e || 'fetch');
          if (!(S.secItems.rd && S.secItems.rd.length)) { S.secItems.rd = []; S.order.rd = initOrder(0); }
          try { window.__rk940Rd = { ok: false, err: RD.err, at: now() }; } catch (eRd1) {}
          renderSection('rd'); paintErrBar();
        });
    } catch (e0) { RD.fetching = false; RD.loading = false; RD.err = 'ex'; }
  }
  function ensureRd(force) {
    if (RD.fetching) return;
    if (!force && RD.lastAt && (now() - RD.lastAt) < FRESH_MS) return;
    loadRd();
  }
  function loadHw() {
    if (S.fetching) return;
    S.fetching = true; S.loading = true; S.err = ''; S.hwStale = false; S.hwSlow = false;
    /* v879 — 지난 성공 목록(10분)이 있으면 «불러오는 중»으로 멈추지 않고 먼저 보여 준다 */
    if (!(S.secItems.hw && S.secItems.hw.length)) {
      var hc = hwCacheGet();
      if (hc) { S.secItems.hw = hc.items.slice(0, MAX_SLOTS); S.order.hw = initOrder(S.secItems.hw.length); S.hwStale = true; }
    }
    renderSection('hw');
    paintErrBar();
    if (S.hwStale) { try { toast('저장된 목록을 먼저 보여 드려요 — 최신 목록을 확인하는 중이에요'); } catch (eSt0) {} }
    var p = curPos();
    var u = API + '/api/cctv?lat=' + Number(p.lat).toFixed(5) + '&lng=' + Number(p.lng).toFixed(5)
      + '&radiusKm=45&limit=24&road=hw';
    S.lastUrl = u;
    var ctl = null;
    try { if (typeof AbortController === 'function') ctl = new AbortController(); } catch (eC) { ctl = null; }
    S.hwAbort = ctl;
    S.hwTimer = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (eT) {} }, HW_FETCH_TIMEOUT);
    S.hwSlowTimer = setTimeout(function () {
      if (!S.loading) return;
      S.hwSlow = true; hwSetWaitText(true);
      try { toast('고속도로 CCTV 목록 응답이 늦어지고 있어요 — 잠시만 기다려 주세요'); } catch (eSl) {}
    }, 4500);
    function clearHwTimers() {
      if (S.hwTimer) { clearTimeout(S.hwTimer); S.hwTimer = 0; }
      if (S.hwSlowTimer) { clearTimeout(S.hwSlowTimer); S.hwSlowTimer = 0; }
      S.hwAbort = null;
    }
    /* v879 — rk860x fetch 래퍼는 signal 을 넘기지 않아 10초 타임아웃이 무력화됨 → 원본 fetch 를 써서 abort 를 살린다 */
    var _of = (typeof window.__rk860xOrigFetch === 'function') ? window.__rk860xOrigFetch : window.fetch;
    _of.call(window, u, { cache: 'no-store', signal: ctl ? ctl.signal : undefined })
      .then(function (r) {
        if (!r || !r.ok) throw new Error('http_' + (r ? r.status : '0'));
        return r.json();
      })
      .then(function (j) {
        clearHwTimers();
        S.fetching = false; S.loading = false; S.lastFetchAt = now(); S.hwSlow = false; S.hwRetry = 0;
        if (j && j.ok === false) throw new Error(String(j.error || 'api_error'));
        var items = (j && j.items) ? j.items.slice(0, MAX_SLOTS) : [];
        S.secItems.hw = items;
        S.order.hw = initOrder(items.length);
        S.fetched++;
        if (items.length) hwCacheSet(items);
        S.err = '';
        hwSetWaitText(false);
        renderSection('hw');
        paintErrBar();
        applyPlayback();
      })
      .catch(function (e) {
        clearHwTimers();
        S.fetching = false; S.loading = false; S.hwSlow = false;
        var timedOut = !!(e && (e.name === 'AbortError' || /abort/i.test(String(e.message || e))));
        S.err = timedOut ? 'timeout' : String((e && e.message) || e || 'fetch');
        hwSetWaitText(false);
        /* 자동 재시도 1회 — ITS 서버가 잠깐 응답을 끊은 경우 다음 요청은 이어질 때가 많다 */
        if (timedOut && (S.hwRetry || 0) < 1) {
          S.hwRetry = (S.hwRetry || 0) + 1;
          try { toast('응답이 없어 다시 불러오는 중이에요…'); } catch (eR) {}
          setTimeout(function () { if (S.on) loadHw(); }, 600);
          return;
        }
        if (!(S.secItems.hw && S.secItems.hw.length)) {
          S.secItems.hw = [];
          S.order.hw = initOrder(0);
        } else {
          S.hwStale = true;
          try { toast('서버 응답이 늦어 저장된 목록을 보여 드려요 — ↻ 다시 시도해 주세요'); } catch (eR2) {}
        }
        renderSection('hw');
        paintErrBar();
      });
  }

  /* ── 5. 타일 렌더 ─────────────────────────────────────────────────────── */
  function renderSection(sec) {
    for (var i = 0; i < MAX_SLOTS; i++) renderTile(sec, i);
    if (sec === curSec()) syncLive();   /* v927 — 지금 구간에서 라이브 4창만 골라 붙인다 */
  }

  function renderTile(sec, slot) {
    var tile = tileEl(sec, slot);
    if (!tile) return;
    var ord = S.order[sec] || [];
    var idx = ord[slot] == null ? -1 : ord[slot];
    var it = idx >= 0 ? (S.secItems[sec] || [])[idx] : null;

    var waitEl = q('.rk869-wait', tile);
    var emptyEl = q('.rk869-empty', tile);
    var capEl = q('.rk869-cap', tile);
    var nameEl = q('.rk869-name', tile);
    var distEl = q('.rk869-dist', tile);
    var recBtn = q('.rk869-recbtn', tile);
    var expBtn = q('.rk869-expand', tile);

    if (!it) {
      tile.setAttribute('data-empty', '1');
      tile.removeAttribute('data-ready');
      tile.removeAttribute('data-dead');
      tile.__live = false;
      paintWait4(tile, false);
      if (capEl) capEl.hidden = true;
      if (nameEl) nameEl.textContent = '';
      if (distEl) distEl.textContent = '';
      if (recBtn) recBtn.hidden = true;
      if (expBtn) expBtn.hidden = true;
      detachTile(tile);
      tile.__item = null;
      var loading = (sec === 'hw' && S.loading) || (sec === 'rd' && RD.loading);
      if (waitEl) {
        waitEl.hidden = !loading;
        if (loading) waitEl.textContent = (sec === 'hw' && S.hwSlow) ? '불러오는 중… (서버 응답이 늦어요)' : '불러오는 중…';
      }
      if (emptyEl) {
        emptyEl.hidden = !!loading;
        var spE = q('span', emptyEl);
        if (spE) {
          if (sec === 'hw' && S.err) spE.textContent = (S.err === 'timeout') ? '목록 응답이 늦어요 — ↻ 다시 시도' : '목록을 불러오지 못했어요 — ↻ 다시 시도';
          else if (sec === 'rd' && RD.err) spE.textContent = '일반국도 목록을 불러오지 못했어요 — ↻ 다시 시도';
          else spE.textContent = EMPTY_MSG;
        }
      }
      return;
    }

    tile.setAttribute('data-empty', '0');
    if (waitEl) waitEl.hidden = true;
    if (emptyEl) emptyEl.hidden = true;
    if (capEl) capEl.hidden = false;
    if (nameEl) nameEl.textContent = it.name || '도로 CCTV';
    if (distEl) distEl.textContent = (it.distKm != null && it.distKm !== '' && isFinite(Number(it.distKm))) ? (Number(it.distKm) + 'km') : '';
    if (recBtn) { recBtn.hidden = false; recBtn.setAttribute('aria-label', S.rec[recKey(sec, slot)] ? '녹화 정지' : '이 칸 녹화'); }
    if (expBtn) expBtn.hidden = false;
    /* 보이는 구간만 영상 로딩 — v927 (236번) 동시 재생 최대 4창 제한:
       지금 «라이브» 로 뽑힌 칸만 붙이고, 나머지는 syncLive 가 «클릭해서 보기» 대기 카드로 둔다 */
    if (S.on && sec === curSec()) {
      tile.__item = it;
      if (tile.__live) { paintWait4(tile, false); attachTile(tile, it); }
      else { detachTile(tile); paintWait4(tile, true); }
    }
  }

  /* ══ v927 (236번) — CCTV 멀티뷰 동시 재생 최대 4창 제한 ═══════════════════════
     · 15창(3구간×5칸)을 한꺼번에 붙이면 스트림이 몰려 502·24초 지연 → 지금 보는 구간에서
       최대 4칸만 라이브로 연결하고 나머지 칸은 «클릭해서 보기» 대기 카드(순차 대기)로 둔다.
     · 대기 카드를 누르면 그 칸을 연결하고, 녹화 중이 아닌 라이브 칸 중 가장 작은 칸 1개를 대기로 돌린다.
     · 다른 구간으로 넘기면 «녹화 중»인 칸만 남기고 연결을 끊는다(동시 연결 4창 안으로). ══════════ */
  function tileRecording(tile) {
    if (!tile) return false;
    var sec = tileSec(tile), slot = Number(tile.getAttribute('data-rk869-slot'));
    return !!S.rec[recKey(sec, slot)];
  }
  function liveTilesAll() {
    var out = [];
    SECS.forEach(function (s) { (S.tilesBySec[s.k] || []).forEach(function (t) { if (t.__live) out.push(t); }); });
    return out;
  }
  function liveNames() {
    return liveTilesAll().map(function (t) { return (t.__item && t.__item.name) || ''; });
  }
  function sortedTiles(sec) {
    return (S.tilesBySec[sec] || []).slice().sort(function (a, b) { return Number(a.getAttribute('data-rk869-slot')) - Number(b.getAttribute('data-rk869-slot')); });
  }
  function paintWait4(tile, on) {
    if (!tile) return;
    var w = q('.rk869-wait4', tile);
    var eb = q('.rk869-expand', tile), rb = q('.rk869-recbtn', tile);
    if (on) {
      tile.setAttribute('data-wait4', '1');
      if (w) w.hidden = false;
      if (eb) eb.hidden = true;
      if (rb) rb.hidden = true;
      try { tile.setAttribute('aria-label', ((tile.__item && tile.__item.name) || 'CCTV') + ' — 대기 중 · 눌러서 보기'); } catch (e0) {}
    } else {
      tile.removeAttribute('data-wait4');
      if (w) w.hidden = true;
      if (tile.__item) { if (eb) eb.hidden = false; if (rb) rb.hidden = false; }
      try {
        var sl = Number(tile.getAttribute('data-rk869-slot'));
        tile.setAttribute('aria-label', sl === 0 ? '메인 화면' : '작은 화면 ' + sl);
      } catch (e1) {}
    }
  }
  function syncLive() {
    if (!S.on) return false;
    var sec = curSec();
    /* 다른 구간은 «녹화 중»인 칸만 남기고 연결을 끊는다 */
    SECS.forEach(function (s) {
      if (s.k === sec) return;
      (S.tilesBySec[s.k] || []).forEach(function (t) {
        if (t.__live && !tileRecording(t)) { t.__live = false; detachTile(t); paintWait4(t, true); }
      });
    });
    var n = liveTilesAll().length;
    sortedTiles(sec).forEach(function (t) {
      if (!t.__item) { t.__live = false; paintWait4(t, false); return; }
      if (t.__live) { paintWait4(t, false); attachTile(t, t.__item); return; }
      if (n < MAX_LIVE) { t.__live = true; n++; paintWait4(t, false); attachTile(t, t.__item); }
      else { paintWait4(t, true); }
    });
    try { window.__rk869Live = { max: MAX_LIVE, n: liveTilesAll().length, names: liveNames(), wakes: S.liveWakes || 0, evicts: S.liveEvicts || 0 }; } catch (e2) {}
    applyPlayback();
    return true;
  }
  function wakeTile(tile) {
    if (!tile || !tile.__item || tile.__live) return false;
    var sec = tileSec(tile);
    if (sec !== curSec()) return false;
    if (liveTilesAll().length >= MAX_LIVE) {
      var cands = liveTilesAll().filter(function (t) { return tileSec(t) === sec && t !== tile && !tileRecording(t); })
        .sort(function (a, b) { return Number(b.getAttribute('data-rk869-slot')) - Number(a.getAttribute('data-rk869-slot')); });
      var out = cands[0];
      if (!out) {
        S.liveBlocked = (S.liveBlocked || 0) + 1;
        try { toast('지금은 다른 칸을 녹화 중이라 바꿀 수 없어요 — 녹화를 멈춘 뒤 다시 눌러 주세요'); } catch (e0) {}
        return false;
      }
      out.__live = false;
      detachTile(out);
      paintWait4(out, true);
      S.liveEvicts = (S.liveEvicts || 0) + 1;
      try { window.__rk869Evicted = { name: (out.__item && out.__item.name) || '', at: now() }; } catch (e1) {}
    }
    tile.__live = true;
    paintWait4(tile, false);
    attachTile(tile, tile.__item);
    applyPlayback();
    S.liveWakes = (S.liveWakes || 0) + 1;
    try { toast('「' + ((tile.__item && tile.__item.name) || 'CCTV') + '」 연결 — 동시 재생은 최대 4창이에요'); } catch (e2) {}
    try { window.__rk869Woke = { name: (tile.__item && tile.__item.name) || '', at: now(), n: liveTilesAll().length }; } catch (e3) {}
    return true;
  }

  /* ══ v881 (95번) — CCTV 검은 화면 폴백: 타일이 에러·무프레임(검정)으로 멈추면
     무한 검정 대신 «영상이 나오지 않아요» + [↻ 다시 시도] 를 즉시 보여 준다 ══ */
  function paintTileDead(tile, dead, why) {
    if (!tile) return;
    var d = q('.rk869-dead', tile);
    if (dead) { tile.setAttribute('data-dead', '1'); if (why) tile.setAttribute('data-dead-why', why); }
    else { tile.removeAttribute('data-dead'); tile.removeAttribute('data-dead-why'); }
    if (d) d.hidden = !dead;
    if (dead) { try { window.__rk869Dead = { name: (tile.__item && tile.__item.name) || '', why: why || '', at: now() }; } catch (eDd0) {} }
  }
  function clearTileWatch(tile) { if (tile && tile.__wd) { clearTimeout(tile.__wd); tile.__wd = 0; } }
  function armTileWatch(tile, v, ms) {
    clearTileWatch(tile);
    if (!tile || !v) return;
    tile.__wd = setTimeout(function () {
      tile.__wd = 0;
      if (!S.on || !tile.__item || tile.getAttribute('data-empty') === '1') return;
      try {
        var ok = !!(v.readyState >= 2 && v.videoWidth > 0 && !v.paused && v.currentTime > (tile.__ct0 || 0));
        if (!ok) paintTileDead(tile, true, (v.error ? 'error' : 'stall'));
      } catch (eWd) {}
    }, ms || 7000);
  }
  function retryTile(tile) {
    if (!tile || !tile.__item) return false;
    var it = tile.__item;
    var sec = tileSec(tile), slot = Number(tile.getAttribute('data-rk869-slot'));
    paintTileDead(tile, false);
    tile.__srcKey = '';
    var stream2 = String(it.stream || '');
    stream2 += ((stream2.indexOf('?') >= 0) ? '&' : '?') + '_r=' + now();
    attachTile(tile, { kind: it.kind, stream: stream2, name: it.name, distKm: it.distKm });
    applyPlayback();
    S.retries = (S.retries || 0) + 1;
    try { window.__rk869Retry = { sec: sec, slot: slot, name: it.name || '', n: S.retries, at: now() }; } catch (eRt0) {}
    try { toast('다시 연결하는 중이에요…'); } catch (eRt1) {}
    return true;
  }
  function detachTile(tile) {
    try { if (tile.__hls) { tile.__hls.destroy(); tile.__hls = null; } } catch (e0) {}
    clearTileWatch(tile);
    paintTileDead(tile, false);
    var v = q('video', tile);
    if (v) {
      try { v.pause(); } catch (e1) {}
      try { v.removeAttribute('src'); } catch (e2) {}
      v.hidden = false;
    }
    var im = q('img', tile);
    if (im) { try { im.removeAttribute('src'); } catch (e3) {} im.hidden = true; }
    tile.__srcKey = '';
  }

  function attachTile(tile, it) {
    tile.__item = it;
    var key = (it.kind || '') + '|' + (it.stream || '');
    if (tile.__srcKey === key) return;
    detachTile(tile);
    tile.__srcKey = key;
    tile.removeAttribute('data-ready');
    tile.removeAttribute('data-dead');
    paintTileDead(tile, false);
    var v = q('video', tile), im = q('img', tile);
    if (it.kind === 'img') {
      if (v) v.hidden = true;
      if (im) { im.hidden = false; try { im.src = it.stream; } catch (e0) {} }
      return;
    }
    if (im) im.hidden = true;
    if (v) {
      v.hidden = false;
      v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
      /* 녹화(캔버스 캡처)가 막히지 않게 CORS 로 읽는다 — 워커 스트림은 Access-Control-Allow-Origin: * 를 준다 */
      try { v.crossOrigin = 'anonymous'; } catch (eC) {}
      try { window.__rk927Own = 1; } catch (eOwn0) {}
      if (it.kind === 'hls' && window.Hls && window.Hls.isSupported && window.Hls.isSupported()) {
        try {
          var h = new window.Hls({ capLevelToPlayerSize: true });
          h.loadSource(it.stream); h.attachMedia(v);
          tile.__hls = h;
          /* v927 (236번) — 단건 오류(502·차단 등) 빠른 안내: hls 치명적 오류면 7초 기다리지 않고 바로
             «영상이 잠시 연결되지 않아요 + ↻ 다시 시도» 폴백 카드를 띄운다 */
          try {
            if (typeof h.on === 'function' && window.Hls.Events && window.Hls.Events.ERROR) {
              h.on(window.Hls.Events.ERROR, function (ev, data) {
                try {
                  if (!data || !data.fatal) return;
                  if (tile.__hls !== h) return;
                  clearTileWatch(tile);
                  paintTileDead(tile, true, data.type === 'networkError' ? 'net' : 'error');
                } catch (eHf0) {}
              });
            }
          } catch (eHf1) {}
        } catch (eH) { try { v.src = it.stream; } catch (eH2) {} }
      } else {
        try { v.src = it.stream; } catch (eV) {}
      }
      try { window.__rk927Own = 0; } catch (eOwn1) {}
      try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (eP) {}
      try { tile.__ct0 = v.currentTime || 0; } catch (eCt0) {}
      /* v881 (95번) — 7초 안에 첫 프레임(videoWidth>0·재생 진행)이 없으면 검은 화면 폴백 */
      armTileWatch(tile, v, 7000);
    }
  }

  /* 보이는 구간만 재생 — 다른 구간은 즉시 일시정지 (발열·데이터 0)
     v905 — 녹화 중인 칸은 확대(⤢)·다른 구간으로 넘어가도 계속 재생(녹화 끊김 0) */
  function applyPlayback() {
    if (!S.on) return;
    var cur = curSec();
    SECS.forEach(function (s) {
      (S.tilesBySec[s.k] || []).forEach(function (tile) {
        var v = q('video', tile);
        if (!v) return;
        var it = tile.__item;
        var slotN = Number(tile.getAttribute('data-rk869-slot'));
        var recOn = !!S.rec[recKey(s.k, slotN)];
        var showSec = (s.k === cur) && !S.fs.open;
        var play = !!it && !!tile.__live && it.kind !== 'img' && !v.hidden && (showSec || recOn);
        if (play) {
          try { if (v.paused) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } } catch (e0) {}
        } else {
          try { if (!v.paused) v.pause(); } catch (e1) {}
        }
      });
    });
    if (S.fs.open) {
      var fv = id('rk869FsVid');
      if (fv) { try { if (fv.paused && id('rk869FsImg') && id('rk869FsImg').hidden) { var p2 = fv.play(); if (p2 && p2.catch) p2.catch(function () {}); } } catch (e2) {} }
    }
  }

  /* ── 6. 구간 전환 (세로 자석 스냅) ────────────────────────────────────── */
  function syncFromScroll() {
    var snap = id('rk869Snap');
    if (!snap) return;
    var h = snap.clientHeight || 1;
    var idx = Math.round(snap.scrollTop / h);
    if (idx < 0) idx = 0;
    if (idx > SECS.length - 1) idx = SECS.length - 1;
    if (idx !== S.secIdx) setActiveSection(idx);
  }

  function setActiveSection(idx) {
    if (idx < 0) idx = 0;
    if (idx > SECS.length - 1) idx = SECS.length - 1;
    S.secIdx = idx;
    S.secChanges++;
    updateHead();
    var sec = SECS[idx].k;
    if (sec === 'rd') ensureRd();
    renderSection(sec);      /* 이제 보이는 구간의 영상만 붙인다 */
    applyPlayback();
  }

  function gotoSection(i) {
    var snap = id('rk869Snap');
    if (!snap) return;
    var idx = Math.max(0, Math.min(SECS.length - 1, Number(i) || 0));
    try { snap.scrollTo({ top: idx * snap.clientHeight, behavior: 'smooth' }); }
    catch (e0) { snap.scrollTop = idx * snap.clientHeight; }
    /* 부드러운 스크롤이 안 되는 환경(모션 최소화 등)에서도 확실히 반영 */
    setTimeout(function () {
      var want = idx * snap.clientHeight;
      if (Math.abs(snap.scrollTop - want) > 2) { try { snap.scrollTop = want; } catch (e1) {} syncFromScroll(); }
    }, 380);
  }

  function updateHead() {
    var sec = SECS[S.secIdx];
    try { paintErrBar(); } catch (eEb0) {}
    var nameEl = id('rk869SecName');
    if (nameEl) nameEl.textContent = sec.name;
    qa('.rk869-dot').forEach(function (b, i) { b.setAttribute('aria-selected', i === S.secIdx ? 'true' : 'false'); });
    var root = id('rk869Root');
    if (root) root.setAttribute('data-rk869-sec', sec.k);
    var snap = id('rk869Snap');
    if (snap) snap.setAttribute('data-rk869-sec', sec.k);
  }

  /* ── 7. 로테이션 — 작은 칸 1탭 = 위 큰 메인 화면과 교대 ────────────────── */
  function moveRecOnRotate(sec, s0, s1) {
    var ka = recKey(sec, s0), kb = recKey(sec, s1);
    var ra = S.rec[ka] || null, rb = S.rec[kb] || null;
    delete S.rec[ka]; delete S.rec[kb];
    if (ra) { ra.slot = s1; ra.key = kb; S.rec[kb] = ra; }
    if (rb) { rb.slot = s0; rb.key = ka; S.rec[ka] = rb; }
    [s0, s1].forEach(function (sl) {
      var t = tileEl(sec, sl); if (!t) return;
      var on = !!S.rec[recKey(sec, sl)];
      t.setAttribute('data-rk869-rec', on ? '1' : '0');
      var badge = q('.rk869-recbadge', t); if (badge) badge.hidden = !on;
      var rb2 = q('.rk869-recbtn', t);
      if (rb2) { rb2.textContent = on ? '■' : '●'; rb2.setAttribute('aria-label', on ? '녹화 정지' : '이 칸 녹화'); }
    });
  }
  function rotate(sec, slot) {
    if (sec !== curSec()) return false;
    if (!(slot > 0)) return false;
    var ord = S.order[sec];
    if (!ord) return false;
    if (ord[slot] < 0 || ord[0] < 0) return false;   /* 빈 칸은 교대 불가 */
    var tmp = ord[0]; ord[0] = ord[slot]; ord[slot] = tmp;
    /* v905 — 영상 요소를 옮기지 않고 «칸 번호»(data-rk869-slot)만 맞바꾼다 → 재생·녹화가 끊기지 않는다(HLS 재로딩 0) */
    var t0r = tileEl(sec, 0), tkr = tileEl(sec, slot);
    if (t0r && tkr) {
      t0r.setAttribute('data-rk869-slot', String(slot));
      t0r.setAttribute('aria-label', '작은 화면 ' + slot);
      tkr.setAttribute('data-rk869-slot', '0');
      tkr.setAttribute('aria-label', '메인 화면');
    }
    moveRecOnRotate(sec, 0, slot);
    renderTile(sec, 0);
    renderTile(sec, slot);
    applyPlayback();
    S.rotates++;
    var tile0 = tileEl(sec, 0);
    if (tile0 && tile0.classList) {
      tile0.classList.remove('rk869-pop');
      void tile0.offsetWidth;
      tile0.classList.add('rk869-pop');
    }
    return true;
  }

  /* ── 8. 녹화 — 칸마다 ●, 최대 2칸 동시 ─────────────────────────────────── */
  var REC_MIMES = ['video/webm;codecs=vp8', 'video/webm;codecs=vp9', 'video/webm', 'video/mp4'];
  function pickMime() {
    try {
      if (!window.MediaRecorder || typeof window.MediaRecorder.isTypeSupported !== 'function') return '';
      for (var i = 0; i < REC_MIMES.length; i++) if (window.MediaRecorder.isTypeSupported(REC_MIMES[i])) return REC_MIMES[i];
    } catch (e) {}
    return '';
  }

  function toggleRec(sec, slot) {
    var k = recKey(sec, slot);
    if (S.rec[k]) { stopRec(k); return 'stopped'; }
    if (sec !== curSec()) return 'other-sec';
    var ord = S.order[sec];
    if (!ord || ord[slot] < 0) return 'empty';
    if (Object.keys(S.rec).length >= MAX_REC) {
      S.recBlocked++;
      toast(REC_BLOCK_MSG);
      return 'blocked';
    }
    var made = startRec(sec, slot);
    if (!made) { toast('이 칸은 녹화를 시작할 수 없어요 — 영상이 나온 뒤 다시 눌러 주세요.'); return 'failed'; }
    return 'started';
  }

  /* v905 — 칸마다 독립 MediaRecorder. 두 채널 옵션이 달라 두 번째만 생성이 실패하는 기기를 없앴다:
     (1) 1·2채널 같은 옵션(420kbps · vp8) → (2) 비트레이트만 → (3) mime만 → (4) 기본 생성자 순으로 폴백. */
  function makeRecorder(stream) {
    var mime = pickMime();
    var tries = [];
    if (mime) tries.push({ mimeType: mime, videoBitsPerSecond: 420000 });
    tries.push({ videoBitsPerSecond: 420000 });
    if (mime) tries.push({ mimeType: mime });
    tries.push({});
    for (var i = 0; i < tries.length; i++) {
      try { var mr = new window.MediaRecorder(stream, tries[i]); if (mr) return mr; } catch (e0) {}
    }
    return null;
  }

  /* 채널 번호는 녹화를 시작할 때 붙인다(1·2… 비어 있는 가장 작은 번호) — 교대로 칸이 바뀌어도 파일명의 채널 번호는 그대로 */
  function nextCh() {
    var used = {};
    Object.keys(S.rec).forEach(function (k) { used[S.rec[k].ch] = 1; });
    for (var c = 1; c <= MAX_SLOTS; c++) if (!used[c]) return c;
    return 1;
  }
  function startRec(sec, slot) {
    var tile = tileEl(sec, slot);
    if (!tile || !tile.__item) return null;
    var v = q('video', tile);
    var rec = {
      key: recKey(sec, slot), sec: sec, slot: slot, ch: nextCh(), startedAt: now(),
      name: (tile.__item && tile.__item.name) || '도로 CCTV',
      chunks: [], size: 0, frames: 0, mime: '', timerOnly: false, done: false, startErr: '',
      recorder: null, drawTimer: null, canvas: null, stream: null
    };
    var ok = false;
    try {
      var vw = (v && v.videoWidth) || 480, vh = (v && v.videoHeight) || 270;
      var cw = Math.min(640, vw || 640);
      var ch = Math.max(2, Math.round((vh || 270) * cw / (vw || 480)));
      var cv = document.createElement('canvas');
      cv.width = cw; cv.height = ch;
      var g = cv.getContext('2d');
      rec.canvas = cv;
      var stream = null;
      if (cv.captureStream) { try { stream = cv.captureStream(8); } catch (e1) { stream = null; } }
      var mr = (stream && window.MediaRecorder) ? makeRecorder(stream) : null;
      if (mr) {
        rec.stream = stream;
        rec.mime = mr.mimeType || pickMime() || 'video/webm';
        mr.ondataavailable = function (ev) {
          if (ev.data && ev.data.size) { rec.chunks.push(ev.data); rec.size += ev.data.size; }
        };
        mr.onerror = function (ev) { rec.recErr = String((ev && ev.error && ev.error.name) || 'error'); };
        mr.onstop = function () { finishRec(rec); };
        try { mr.start(500); rec.recorder = mr; ok = true; }
        catch (eSt) { rec.startErr = String((eSt && eSt.name) || eSt || 'start'); try { mr.stop(); } catch (eSt2) {} rec.recorder = null; }
      } else {
        rec.startErr = stream ? 'no_recorder' : 'no_capture';
      }
      if (ok) {
        /* 그리는 영상은 «지금 그 카메라가 있는 칸»에서 찾는다 — 교대(rotate)로 카메라가 옮겨가도 따라간다 */
        rec.drawTimer = setInterval(function () {
          try {
            var tl = tileEl(rec.sec, rec.slot);
            var vv = tl ? q('video', tl) : null;
            if (vv && vv.readyState >= 2 && vv.videoWidth) { g.drawImage(vv, 0, 0, cw, ch); rec.frames++; rec.lastDrawAt = now(); }
          } catch (e0) {}
        }, 125);
      }
    } catch (eR) {
      rec.startErr = String((eR && eR.name) || eR || 'err');
      ok = false;
    }
    if (!ok) {
      /* 정직하게 실패 — REC 배지를 띄워 놓고 «저장됨» 이라고 하지 않는다 */
      if (rec.stream) { try { rec.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e0) {} }); } catch (eS0) {} }
      rec.timerOnly = true; rec.done = true;
      S.lastRecFail = { sec: sec, slot: slot, why: rec.startErr || 'err', at: now() };
      return null;
    }

    S.rec[recKey(sec, slot)] = rec;
    tile.setAttribute('data-rk869-rec', '1');
    var badge = q('.rk869-recbadge', tile);
    if (badge) badge.hidden = false;
    var rb = q('.rk869-recbtn', tile);
    if (rb) { rb.textContent = '■'; rb.setAttribute('aria-label', '녹화 정지'); }
    updateRecBadges();
    return rec;
  }

  function stopRec(k) {
    var rec = S.rec[k];
    if (!rec) return false;
    delete S.rec[k];
    if (rec.drawTimer) { clearInterval(rec.drawTimer); rec.drawTimer = null; }
    var tile = tileEl(rec.sec, rec.slot);
    if (tile) {
      tile.setAttribute('data-rk869-rec', '0');
      var badge = q('.rk869-recbadge', tile);
      if (badge) badge.hidden = true;
      var rb = q('.rk869-recbtn', tile);
      if (rb) { rb.textContent = '●'; rb.setAttribute('aria-label', '이 칸 녹화'); }
    }
    try {
      if (rec.recorder && rec.recorder.state !== 'inactive') rec.recorder.stop();
      else finishRec(rec);
    } catch (e0) { finishRec(rec); }
    return true;
  }

  function safeFileBase(name) {
    var s = String(name || '도로 CCTV').replace(/^\[[^\]]*\]\s*/, '').replace(/[\/:*?"<>|\s·]+/g, '_').replace(/^_+|_+$/g, '');
    return s.slice(0, 36) || '도로CCTV';
  }
  /* 정지 → 칸마다 Blob(video/webm) → 지난 녹화 보관함(rkArchSave)에 «N채널 · 이름» 으로 각각 저장 */
  function finishRec(rec) {
    if (rec.done) return;
    rec.done = true;
    try {
      if (rec.recorder && rec.recorder.stream) {
        rec.recorder.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e0) {} });
      }
      if (rec.stream) { rec.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e0) {} }); }
    } catch (eS) {}
    var dur = Math.max(0, Math.round((now() - rec.startedAt) / 100) / 10);
    var ch = rec.ch || (rec.slot + 1);   /* 시작할 때 붙인 채널 번호(교대해도 그대로) */
    var chunks = rec.chunks || [];
    var type = (chunks[0] && chunks[0].type) || rec.mime || 'video/webm';
    var blob = null;
    try { if (chunks.length) blob = new Blob(chunks, { type: type }); } catch (eB) { blob = null; }
    var size = blob ? (blob.size || 0) : 0;
    var ext = /mp4/i.test(type) ? 'mp4' : 'webm';
    var file = '도로CCTV_' + ch + '채널_' + safeFileBase(rec.name) + '_' + stamp() + '.' + ext;
    var info = {
      sec: rec.sec, slot: rec.slot, ch: ch, name: rec.name || '', dur: dur, size: size, frames: rec.frames,
      mime: type, timerOnly: false, file: file, saved: false, store: '', archId: '', err: rec.startErr || rec.recErr || ''
    };
    S.recDoneCount++;
    if (size > 0 && blob) {
      rec.blob = blob;
      S.blobLog = S.blobLog || [];
      S.blobLog.push({ file: file, ch: ch, size: size, type: type, at: rec.startedAt, blob: blob });
      if (S.blobLog.length > 4) S.blobLog.shift();
      var savedMsg = '녹화 저장됨 · ' + ch + '채널 ' + clock(dur) + ' · ' + Math.max(1, Math.round(size / 1024)) + 'KB';
      /* ① 자체 보관함(__rk101 · 하단 [보관함] 탭) 영상으로 조용히 저장 — 파일명(칸 구분)은 note 에 남는다 */
      if (window.__rk101 && typeof window.__rk101.addVideoBlob === 'function') {
        try {
          var vname = '도로CCTV ' + ch + '채널 · ' + (rec.name || '도로 CCTV');
          var vrec = window.__rk101.addVideoBlob(vname, blob, Math.max(1000, Math.round(dur * 1000)), file);
          if (vrec) {
            info.saved = true; info.archId = vrec.id || ''; info.store = 'vault';
            S.recSavedOk = (S.recSavedOk || 0) + 1;
            pushSavedToast(savedMsg);
            updateRecBadges();
          }
        } catch (eV) {}
      }
      /* ② 지난 녹화 보관함(rkArchSave)이 있는 빌드면 그곳에도 */
      if (!info.saved && typeof window.rkArchSave === 'function') {
        try {
          window.rkArchSave(blob, {
            at: rec.startedAt, dur: Math.max(1, Math.round(dur)),
            name: ch + '채널 · ' + (rec.name || '도로 CCTV'), slot: ch, kind: 'manual'
          }, function (okSave) {
            info.saved = !!okSave;
            if (okSave) {
              info.store = 'arch';
              S.recSavedOk = (S.recSavedOk || 0) + 1;
              try {
                var mt = (window.rkArch && window.rkArch.meta) || [];
                for (var i = 0; i < mt.length; i++) if (mt[i] && mt[i].at === rec.startedAt) { info.archId = mt[i].id; break; }
              } catch (eM) {}
              pushSavedToast(savedMsg);
              updateRecBadges();
            } else {
              if (S.on) toast(ch + '채널 녹화 저장 실패 — 저장 공간을 확인해 주세요.');
            }
          });
        } catch (eSave) { info.saved = false; }
      }
      /* ③ 보관함이 없는·거절한 경우(60초 초과 등) — 파일로 내려받기 폴백 (파일명에 칸 구분) */
      if (!info.saved) {
        try {
          var a = document.createElement('a'); var u = URL.createObjectURL(blob);
          a.href = u; a.download = file; a.rel = 'noopener';
          document.body.appendChild(a); a.click();
          setTimeout(function () { try { URL.revokeObjectURL(u); } catch (e0) {} try { a.parentNode.removeChild(a); } catch (e1) {} }, 5000);
          info.saved = true; info.store = 'download'; S.recSavedOk = (S.recSavedOk || 0) + 1;
          pushSavedToast(savedMsg);
        } catch (eD) { info.saved = false; }
      }
    } else {
      if (S.on) toast('녹화된 내용이 없어요 · ' + ch + '채널 (영상이 나오지 않았어요)');
    }
    S.recs.push(info);
    if (S.recs.length > 12) S.recs.shift();
  }
  /* 동시에 두 칸을 정지하면 «녹화 저장됨 · 1채널 00:05 · 120KB · 2채널 00:05 · 88KB» 한 줄로 합친다 */
  function pushSavedToast(msg) {
    if (!S.on) return;
    var t = now();
    if (t - (S.lastSaveToastAt || 0) < 2000 && S.lastSaveToastText) {
      var add = String(msg).replace(/^녹화 저장됨 · /, '');
      S.lastSaveToastText = S.lastSaveToastText + ' · ' + add;
      S.lastSaveToastAt = t;
      toast(S.lastSaveToastText);
    } else {
      S.lastSaveToastText = msg;
      S.lastSaveToastAt = t;
      toast(msg);
    }
  }

  function stopAllRec() {
    Object.keys(S.rec).forEach(function (k) { stopRec(k); });
  }

  function updateRecBadges() {
    Object.keys(S.rec).forEach(function (k) {
      var rec = S.rec[k];
      var secs = Math.floor((now() - rec.startedAt) / 1000);
      rec.elapsedSec = secs;
      var tile = tileEl(rec.sec, rec.slot);
      if (!tile) return;
      var b = q('.rk869-recbadge b', tile);
      var txt = 'REC ' + clock(secs);
      if (b && b.textContent !== txt) b.textContent = txt;
    });
  }

  /* ── 9. 크리스탈 토스트 ───────────────────────────────────────────────── */
  function toast(text) {
    var el = id('rk869Toast');
    if (!el) return;
    el.textContent = text;
    el.classList.add('is-on');
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2500);
  }
  function hideToast() {
    var el = id('rk869Toast');
    if (el) el.classList.remove('is-on');
    clearTimeout(S.toastTimer);
  }

  /* ── 10. ⤢ 전체화면 (이 버튼을 눌렀을 때만) ─────────────────────────────── */
  function openFs(sec, slot) {
    if (sec !== curSec()) return false;
    var ord = S.order[sec];
    if (!ord || ord[slot] < 0) return false;
    var it = (S.secItems[sec] || [])[ord[slot]];
    if (!it) return false;
    ensureFsDom();
    var fs = fsEl();
    var v = id('rk869FsVid'), im = id('rk869FsImg');
    var nameEl = id('rk869FsName');
    if (nameEl) nameEl.textContent = it.name || '도로 CCTV';
    S.fs.open = true; S.fs.sec = sec; S.fs.slot = slot; S.fs.name = it.name || '';
    S.fsOpens++;
    fs.hidden = false;
    fs.setAttribute('data-rk869-sec', sec);

    if (it.kind === 'img') {
      if (v) { try { v.pause(); } catch (e0) {} v.hidden = true; }
      if (im) { im.hidden = false; try { im.src = it.stream; } catch (e1) {} }
    } else {
      if (im) im.hidden = true;
      if (v) {
        v.hidden = false;
        try { v.crossOrigin = 'anonymous'; } catch (eC0) {}
        try { if (S.fs.hls) { S.fs.hls.destroy(); S.fs.hls = null; } } catch (e2) {}
        try { window.__rk927Own = 1; } catch (eOwn2) {}
        if (it.kind === 'hls' && window.Hls && window.Hls.isSupported && window.Hls.isSupported()) {
          try {
            S.fs.hls = new window.Hls({ capLevelToPlayerSize: true });
            S.fs.hls.loadSource(it.stream); S.fs.hls.attachMedia(v);
          } catch (eH) { try { v.src = it.stream; } catch (eH2) {} }
        } else {
          try { v.src = it.stream; } catch (e3) {}
        }
        try { window.__rk927Own = 0; } catch (eOwn3) {}
        try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e4) {}
      }
    }
    applyPlayback();  /* 뒤 타일은 잠시 정지 (같은 영상 이중 로딩 방지) */
    return true;
  }

  function ensureFsDom() {
    if (fsEl()) return;
    buildDom();
  }

  function closeFs() {
    if (!S.fs.open) return false;
    var fs = fsEl();
    var v = id('rk869FsVid'), im = id('rk869FsImg');
    try { if (S.fs.hls) { S.fs.hls.destroy(); S.fs.hls = null; } } catch (e0) {}
    if (v) { try { v.pause(); v.removeAttribute('src'); } catch (e1) {} }
    if (im) { try { im.removeAttribute('src'); } catch (e2) {} }
    if (fs) fs.hidden = true;
    S.fs.open = false; S.fs.sec = ''; S.fs.slot = -1; S.fs.name = '';
    S.fsCloses++;
    applyPlayback();
    return true;
  }

  /* ── 11. 켜기 / 끄기 ──────────────────────────────────────────────────── */
  function goBack() {
    /* v925 (item 7) — 카메라(현장 촬영)에서 들어온 CCTV 는 «‹ 뒤로» 1번 = 카메라 화면으로 LIFO 복귀 */
    try {
      if (window.__rk925CctvFromCam) {
        window.__rk925CctvFromCam = 0;
        var T0 = window.__talk;
        if (T0 && T0.openView) T0.openView('home', { raw: '' });
        try { if (window.__talkCam && typeof window.__talkCam.open === 'function') window.__talkCam.open(); } catch (eC0) {}
        try { window.__rk925CctvBack = { to: 'cam', at: Date.now() }; } catch (eC1) {}
        return;
      }
    } catch (e0) {}
    /* 그 밖에는 공통 LIFO 1겹 뒤로(스택이 없으면 홈) — 예전처럼 무조건 홈 직행 금지 */
    try {
      var T = window.__talk;
      if (T && typeof T.goBackView === 'function') {
        if (T.rkStack && T.rkStack.length > 0) { T.goBackView(); return; }
        if (T.openView) { T.openView('home', { raw: '' }); return; }
      }
    } catch (e1) {}
    try { if (window.__talk && window.__talk.goBackView) window.__talk.goBackView(); } catch (e2) {}
  }

  function activate() {
    if (S.on) return;
    buildDom();
    S.on = true; S.opens++;
    html.classList.add('rk869-on');
    var root = id('rk869Root');
    if (root) root.hidden = false;
    var snap = id('rk869Snap');
    try { if (snap) snap.scrollTop = 0; } catch (e0) {}
    S.secIdx = 0;
    updateHead();
    var fresh = !S.lastFetchAt || (now() - S.lastFetchAt) > FRESH_MS;
    if (!S.secItems.hw.length || fresh) {
      if (!S.fetching) loadHw(); else renderSection('hw');
    } else {
      renderSection('hw');
    }
    applyPlayback();
  }

  function deactivate() {
    if (!S.on) return;
    S.roomHold = false;
    if (S.fs.open) closeFs();
    stopAllRec();
    S.on = false; S.closes++;
    try { paintErrBar(); } catch (eEb1) {}
    hideToast();
    html.classList.remove('rk869-on');
    var root = id('rk869Root');
    if (root) root.hidden = true;
    SECS.forEach(function (s) {
      (S.tilesBySec[s.k] || []).forEach(function (tile) {
        var v = q('video', tile);
        if (v) { try { v.pause(); } catch (e0) {} }
      });
    });
  }

  /* ── 12. 150ms 틱 — 화면(뷰) 전환 감지 + REC 타이머 ────────────────────── */
  function tick() {
    try {
      var T = window.__talk;
      var view = (T && T.state && T.state.view) || '';
      var hold = !!S.roomHold;   /* v917 — 대화방·음성방 내부 열기(방 유지) */
      if ((view === 'cctv' || hold) && !S.on) activate();
      else if (view !== 'cctv' && !hold && S.on) deactivate();
      if (S.on) updateRecBadges();
    } catch (e) { S.tickErr = String(e); }
  }

  /* ── 13. 검증용 상태 ──────────────────────────────────────────────────── */
  function snapshot() {
    var out = {
      on: S.on, sec: curSec(), secIdx: S.secIdx, secName: SECS[S.secIdx].name,
      secNames: SECS.map(function (s) { return s.name; }),
      loading: !!S.loading, fetched: S.fetched || 0, err: S.err || '', lastUrl: S.lastUrl || '',
      hwStale: !!S.hwStale, hwSlow: !!S.hwSlow, hwRetry: S.hwRetry || 0,
      errBar: (function () { var b = id('rk869ErrBar'); return !!(b && !b.hidden); })(), errTxt: (function () { var e = id('rk869ErrTxt'); return e ? (e.textContent || '') : ''; })(),
      orders: clone(S.order), items: {}, tiles: {},
      recCount: Object.keys(S.rec).length, recs: [],
      recBlocked: S.recBlocked || 0, recDone: S.recDoneCount || 0, recSaved: clone(S.recs),
      recSavedOk: S.recSavedOk || 0, lastRecFail: clone(S.lastRecFail || null),
      recBlobs: (S.blobLog || []).map(function (b) { return { file: b.file, ch: b.ch, size: b.size, type: b.type, at: b.at }; }),
      fs: { open: !!S.fs.open, slot: S.fs.slot, name: S.fs.name || '' },
      toast: (function () { var t = id('rk869Toast'); return { on: !!(t && t.classList.contains('is-on')), text: t ? (t.textContent || '') : '' }; })(),
      rotates: S.rotates || 0, opens: S.opens || 0, closes: S.closes || 0, retries: S.retries || 0,
      deadN: qa('.rk869-sec[data-rk869-sec="hw"] .rk869-tile[data-dead="1"]').length,
      /* v927 (236번) 동시 재생 4창 제한 상태 */
      liveMax: MAX_LIVE, liveN: liveTilesAll().length, liveNames: liveNames(),
      wait4N: qa('.rk869-tile[data-wait4="1"]').length, liveWakes: S.liveWakes || 0, liveEvicts: S.liveEvicts || 0, liveBlocked: S.liveBlocked || 0,
      fsOpens: S.fsOpens || 0, fsCloses: S.fsCloses || 0, secChanges: S.secChanges || 0,
      scrollTop: 0, secH: 0, snapType: '', snapAlign: '', snapStop: '',
      htmlCls: html.className
    };
    try {
      var snap = id('rk869Snap');
      if (snap) {
        out.scrollTop = Math.round(snap.scrollTop);
        out.secH = snap.clientHeight;
        var cs = getComputedStyle(snap);
        out.snapType = cs.scrollSnapType;
      }
      var sec0 = q('#rk869Snap .rk869-sec');
      if (sec0) { var scs = getComputedStyle(sec0); out.snapAlign = scs.scrollSnapAlign; out.snapStop = scs.scrollSnapStop; }
    } catch (e0) {}
    SECS.forEach(function (s) {
      out.items[s.k] = (S.secItems[s.k] || []).map(function (it) { return (it && it.name) || ''; });
      out.tiles[s.k] = (S.tilesBySec[s.k] || []).slice().sort(function (ta, tb) { return Number(ta.getAttribute('data-rk869-slot')) - Number(tb.getAttribute('data-rk869-slot')); }).map(function (tile) {
        var i = Number(tile.getAttribute('data-rk869-slot'));
        var v = q('video', tile);
        var it = tile.__item;
        var rec = S.rec[recKey(s.k, i)];
        var badge = q('.rk869-recbadge', tile);
        var wait = q('.rk869-wait', tile);
        var emp = q('.rk869-empty', tile);
        var expb = q('.rk869-expand', tile);
        var rb = q('.rk869-recbtn', tile);
        return {
          slot: i, empty: tile.getAttribute('data-empty') === '1', name: it ? (it.name || '') : '',
          ready: tile.getAttribute('data-ready') === '1', dead: tile.getAttribute('data-dead') === '1',
          deadWhy: tile.getAttribute('data-dead-why') || '', deadShown: (function () { var d = q('.rk869-dead', tile); return d ? !d.hidden : false; })(),
          vw: v ? (v.videoWidth || 0) : 0, rs: v ? (v.readyState || 0) : 0, ct: v ? Math.round((v.currentTime || 0) * 10) / 10 : 0,
          paused: v ? v.paused : null, rec: !!rec,
          recText: badge ? String(badge.textContent || '').trim() : '',
          recBadgeHidden: badge ? badge.hidden : null,
          waitShown: wait ? !wait.hidden : false,
          wait4: tile.getAttribute('data-wait4') === '1',
          live: !!tile.__live,
          emptyShown: emp ? !emp.hidden : false,
          emptyText: emp ? String((q('span', emp) || {}).textContent || '').trim() : '',
          expandHidden: expb ? expb.hidden : null, recBtnHidden: rb ? rb.hidden : null
        };
      });
    });
    Object.keys(S.rec).forEach(function (k) {
      var r = S.rec[k];
      var secs = Math.floor((now() - r.startedAt) / 1000);
      out.recs.push({ key: k, sec: r.sec, slot: r.slot, ch: r.ch || (r.slot + 1), name: r.name || '', secs: secs, clock: clock(secs), timerOnly: !!r.timerOnly, mime: r.mime || '', frames: r.frames, chunks: (r.chunks || []).length, bytes: r.size || 0, mrState: (r.recorder && r.recorder.state) || '', mrLive: !!(r.recorder && r.recorder.state === 'recording') });
    });
    return out;
  }

  window.__rk869 = {
    version: VERSION,
    state: snapshot,
    activate: activate,
    deactivate: deactivate,
    rotate: rotate,
    toggleRec: toggleRec,
    openFs: openFs,
    closeFs: closeFs,
    gotoSection: gotoSection,
    /* v917 — 대화방·음성방 내부 열기: state.view 를 바꾸지 않고 이 오버레이만 유지 */
    setRoomHold: function (v) { S.roomHold = !!v; return S.roomHold; },
    roomHold: function () { return !!S.roomHold; },
    reload: loadHw,
    curSec: curSec,
    EMPTY_MSG: EMPTY_MSG,
    REC_BLOCK_MSG: REC_BLOCK_MSG,
    MAX_REC: MAX_REC,
    MAX_SLOTS: MAX_SLOTS,
    /* v905 검증용 — 마지막으로 만든 Blob(칸별) 목록과 바이트(앞 8바이트로 EBML/webm 매직 확인) */
    blobs: function () {
      return (S.blobLog || []).map(function (b) { return { file: b.file, ch: b.ch, size: b.size, type: b.type, at: b.at }; });
    },
    blobBytes: function (i, n) {
      var b = (S.blobLog || [])[i];
      if (!b || !b.blob) return Promise.resolve('');
      var want = Math.min(n || 8, b.blob.size || 0);
      return b.blob.slice(0, want).arrayBuffer().then(function (ab) {
        var u = new Uint8Array(ab), out = '';
        for (var k = 0; k < u.length; k++) out += (u[k] < 16 ? '0' : '') + u[k].toString(16);
        return out;
      });
    }
  };

  /* ── 14. 시작 ─────────────────────────────────────────────────────────── */
  function boot() {
    buildDom();
    tick();
    setInterval(tick, 150);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

})();
