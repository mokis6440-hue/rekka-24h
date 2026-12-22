/* ══════════════════════════════════════════════════════════════════════════════
   rk-v816q.js — 37차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시 금지)
     ① 공지사항 TV — #reelClose 를 #tvNotice 오른쪽 같은 줄(.rkq-tv-row)로 합침
        (위 40px 빈 줄 제거 → 영상이 위로 올라오고 닫기는 공지 줄에 나란히)
     ② 멀티 모니터 — 미수신 타일에 세로 정렬 안내(.rkq-stale-ov: 뱃지 + [다시 시도]) 부착
        · v816o 의 ::after 뱃지/절대배치 버튼은 CSS 로 끔 · 제목 «고속 CCTV 1·2» 잘림 0 보정
     ③ 외국인 대화(각자 폰 2폰 모드) — 실제 Worker 서버 폴링 연결
        · 방 생성 POST /api/tr/room → TR-XXXXX (오프라인·로컬은 BroadcastChannel 폴백)
        · 전송 POST /api/tr/room/msg (rk-v816p.sendRoom 이 이미 호출)
        · 수신 GET /api/tr/room?code=TR-XXXXX&since=rev — 약 1.8초 간격
        · document.hidden / 화면 닫힘 / LIFO 종료 시 즉시 타이머 해제
        · 메시지 i(rev) 기준 중복 제거 + 같은 브라우저 두 탭의 BroadcastChannel 메시지와 병행 중복 0
        · 방 생성 직후 KV 지연(404 room_not_found · rev 0)은 에러 없이 조용히 재시도
        · 연결 상태 뱃지: 🟢 실시간 연결됨 / 🟡 재연결 중 / ⚪ 오프라인(사전 모드)
        · 검증용: window.__rk816q.state()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816q) return;
  var VERSION = '816q';
  var W = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  function q(id) { return document.getElementById(id); }
  function now() { return Date.now(); }

  /* ── ①b 3장 세트 — 페이지 내용 위에서도 좌우 책장 스와이프 (기본 핸들러는 .ds-zoomin 안쪽을 제외해 8px 가장자리에서만 동작) ── */
  function dsPageNow() {
    var w = q('dsWrap');
    var v = w ? w.getAttribute('data-dspage') : null;
    if (v != null && v !== '') { var n = parseInt(v, 10); if (isFinite(n)) return n; }
    var on = document.querySelector('.ds-tabs .ds-tab.on');
    return on ? (parseInt(on.getAttribute('data-dspage'), 10) || 0) : 0;
  }
  function dsSwipeBind() {
    var tr = q('dsTrack'); if (!tr || tr.__rkqDssw) return; tr.__rkqDssw = 1;
    var st = { x: 0, y: 0, ok: false, w0: 0 };
    tr.addEventListener('touchstart', function (e) {
      st.ok = false;
      if (!e.touches || e.touches.length !== 1) return;
      var tg = e.target;
      if (!tg || !tg.closest || !tg.closest('.ds-zoomin')) return;   /* 가장자리(기본 핸들러 담당)는 건드리지 않음 */
      if (tg.closest('input, textarea, select, #cnSign, #cnSignWrap, .ds-signwrap, #cnSignClear, .ds-kmbar, .ds-kmchips, .ds-pgedge, #dsPrev, #dsSigModal, #dsSheet, #dsPrevZoom, .ds-zoomed')) return;
      var el = tg;
      while (el && el !== tr) {
        if (el.nodeType === 1) {
          var cs = getComputedStyle(el);
          if (cs && (cs.overflowX === 'auto' || cs.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 2) return;
        }
        el = el.parentElement;
      }
      st.x = e.touches[0].clientX; st.y = e.touches[0].clientY; st.ok = true;
      st.w0 = window.__talkDSSwipes || 0;
    }, { passive: true });
    tr.addEventListener('touchend', function (e) {
      if (!st.ok) return; st.ok = false;
      var tt = e.changedTouches && e.changedTouches[0]; if (!tt) return;
      var dx = tt.clientX - st.x, dy = tt.clientY - st.y;
      if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
      if ((window.__talkDSSwipes || 0) !== st.w0) return;   /* 기본 핸들러가 이미 넘겼으면 중복 금지 */
      var cur = dsPageNow();
      var nxt = dx < 0 ? Math.min(2, cur + 1) : Math.max(0, cur - 1);
      if (nxt === cur) return;
      try { if (window.__talk && typeof window.__talk.dsSetPage === 'function') window.__talk.dsSetPage(nxt); } catch (e0) {}
      try { window.__rkqDsSwipe = { dx: Math.round(dx), page: nxt, at: Date.now() }; } catch (e1) {}
    }, { passive: true });
    tr.addEventListener('touchcancel', function () { st.ok = false; }, { passive: true });
  }

  /* ── ① 공지사항 TV — 닫기 버튼을 긴급공지 줄 오른쪽에 나란히 ─────────────── */
  var TV_TABS = ['urgent', 'updates', 'weather', 'guide'];
  function tvTabNow() { var on = document.querySelector('#tvTabs .tv-tab.on'); return on ? on.getAttribute('data-tvt') : 'urgent'; }
  function tvSwipeStep(dir) {
    var cur = tvTabNow();
    var i = TV_TABS.indexOf(cur); if (i < 0) i = 0;
    var n = (i + dir + TV_TABS.length) % TV_TABS.length;
    var b = document.querySelector('#tvTabs .tv-tab[data-tvt="' + TV_TABS[n] + '"]');
    if (b) b.click();
    try { window.__rkqTvSwipe = { dir: dir, tab: TV_TABS[n], at: Date.now() }; } catch (e0) {}
  }
  function tvSwipeBind() {
    ['tvTabs', 'tvPanel'].forEach(function (id) {
      var el = q(id); if (!el || el.__rkqSw) return; el.__rkqSw = 1;
      var st = { x: 0, y: 0, ok: false };
      el.addEventListener('touchstart', function (e) {
        if (!e.touches || e.touches.length !== 1) { st.ok = false; return; }
        st.x = e.touches[0].clientX; st.y = e.touches[0].clientY; st.ok = true;
      }, { passive: true });
      el.addEventListener('touchend', function (e) {
        if (!st.ok) return; st.ok = false;
        var tt = e.changedTouches && e.changedTouches[0]; if (!tt) return;
        var dx = tt.clientX - st.x, dy = tt.clientY - st.y;
        if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.3) return;   /* 세로 스크롤은 그대로 */
        tvSwipeStep(dx < 0 ? 1 : -1);
      }, { passive: true });
      el.addEventListener('touchcancel', function () { st.ok = false; }, { passive: true });
    });
  }
  var tvMerged = 0;
  function tvMerge() {
    tvSwipeBind();
    dsSwipeBind();
    camMetaFix();
    var notice = q('tvNotice'), close = q('reelClose');
    if (!notice || !close) return;
    var row = q('rkqTvRow');
    if (row && notice.parentNode === row && close.parentNode === row) { tvMerged = 1; return; }
    var view = notice.closest('.tr-view-reel') || close.closest('.tr-view-reel');
    if (!view) return;
    if (!row) {
      row = document.createElement('div');
      row.id = 'rkqTvRow'; row.className = 'rkq-tv-row';
      view.insertBefore(row, notice);
    }
    if (notice.parentNode !== row) row.appendChild(notice);
    if (close.parentNode !== row) row.appendChild(close);
    tvMerged = 1;
  }

  /* ── ①c 만능 카메라 — 날짜·주소 바(.ct-top-meta)를 40px 상단 바 바깥(#ctCamFrame)으로 옮김 ── */
  function camMetaFix() {
    var meta = document.querySelector('#ctCam .ct-top-meta');
    if (!meta) return;
    var frame = q('ctCamFrame') || q('ctCam');
    if (frame && meta.parentNode !== frame) { try { frame.appendChild(meta); } catch (e0) {} }
  }

  /* ── ② 멀티 모니터 — 미수신 안내(세로 정렬) + 제목 보정 ───────────────────── */
  var staleOverlays = 0;
  function multiLabelFix(tile) {
    var b = tile.querySelector('.tr-mm-cap b');
    if (!b) return;
    var t = b.textContent || '';
    if (t.indexOf('고속도로 CCTV ') === 0) b.textContent = t.replace('고속도로 CCTV ', '고속 CCTV ');
  }
  function multiSubTrim() {
    var sub = q('mmSub');
    if (!sub) return;
    var t = sub.textContent || '';
    if (t.indexOf('좌우로 넘기기') >= 0) sub.textContent = t.replace(/\s*·\s*좌우로 넘기기\s*$/, '').trim();
  }
  function multiSync() {
    var grid = q('mmGrid');
    if (!grid) return;
    multiSubTrim();
    var tiles = grid.querySelectorAll('.tr-mm-tile');
    for (var i = 0; i < tiles.length; i++) {
      var tile = tiles[i];
      multiLabelFix(tile);
      var stale = tile.classList.contains('rko-stale');
      var ov = null;
      for (var k = 0; k < tile.children.length; k++) { if (tile.children[k].classList && tile.children[k].classList.contains('rkq-stale-ov')) { ov = tile.children[k]; break; } }
      if (stale) {
        if (!ov) {
          ov = document.createElement('div');
          ov.className = 'rkq-stale-ov';
          ov.setAttribute('role', 'status');
          var bd = document.createElement('span'); bd.className = 'rkq-stale-badge'; bd.textContent = '연결 안 됨 · 신호 없음';
          var rb = document.createElement('button'); rb.type = 'button'; rb.className = 'rkq-stale-retry'; rb.textContent = '다시 시도';
          rb.setAttribute('aria-label', '연결 다시 시도 — 국도 CCTV 다시 불러오기');
          rb.addEventListener('click', function (e) {
            try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
            var tl = this.closest ? this.closest('.tr-mm-tile') : null;
            if (!tl) return;
            var orig = tl.querySelector('.rk-o-retry');
            if (orig) { try { orig.click(); } catch (e1) { tl.classList.remove('rko-stale'); } }
            else tl.classList.remove('rko-stale');
          });
          ov.appendChild(bd); ov.appendChild(rb);
          tile.appendChild(ov);
          staleOverlays++;
        }
      } else if (ov && ov.parentNode) {
        ov.parentNode.removeChild(ov);
        staleOverlays = Math.max(0, staleOverlays - 1);
      } else if (ov) {
        staleOverlays = Math.max(0, staleOverlays - 1);
      }
    }
  }

  /* ── ③ 외국인 대화 — 별도 폰 2대 실시간 서버 폴링 ─────────────────────────── */
  var POLL_MS = 1800;          /* 정상 폴링 간격 약 1.8초 */
  var KV_RETRY_FIRST = 450;    /* 방 생성 직후 KV 지연 재시도 시작 간격 */
  var TR = {
    active: false, room: '', role: '', timer: 0, inFlight: false, paused: false,
    conn: 'offline', rev: 0, seen: {}, seenCnt: 0, pollCount: 0, failCount: 0,
    ready: false, startedAt: 0, lastPollAt: 0, lastOkAt: 0, lastHttp: 0, lastErr: '',
    delivered: 0, lastDelivered: null, bc: null, localSeen: [], dupSkipped: 0, stoppedAt: 0, stopReason: ''
  };
  var TR_BADGE = {
    live: '🟢 실시간 연결됨',
    retry: '🟡 재연결 중',
    offline: '⚪ 오프라인(사전 모드)'
  };
  var TR_BADGE_CLS = { live: 'is-live', retry: 'is-retry', offline: 'is-off' };
  function trP(){ try { return (window.__rk816p && typeof window.__rk816p.state === 'function') ? window.__rk816p.state() : null; } catch (e0) { return null; } }
  function trBadgeEl() { return q('rktConn'); }
  function trBadgeEnsure() {
    var host = q('rkTr816p');
    if (!host) return null;
    var el = trBadgeEl();
    if (el) return el;
    var row = document.createElement('div');
    row.id = 'rktConnRow'; row.className = 'rkt-conn-row';
    el = document.createElement('span');
    el.id = 'rktConn'; el.className = 'rkt-conn is-off'; el.setAttribute('data-conn', 'offline');
    el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.textContent = TR_BADGE.offline;
    row.appendChild(el);
    var langs = host.querySelector('.rkt-langs');
    if (langs && langs.parentNode === host) host.insertBefore(row, langs.nextSibling);
    else host.insertBefore(row, host.firstChild);
    return el;
  }
  function trBadgePaint() {
    var el = trBadgeEnsure();
    if (!el) return;
    var s = TR.conn === 'live' || TR.conn === 'retry' ? TR.conn : 'offline';
    el.textContent = TR_BADGE[s];
    el.className = 'rkt-conn ' + TR_BADGE_CLS[s];
    el.setAttribute('data-conn', s);
  }
  function trConnSet(s) {
    if (TR.conn === s) { trBadgePaint(); return; }
    TR.conn = s;
    trBadgePaint();
  }
  function trSig(m) { return String(m.role || m.from || '') + '|' + String(m.lang || '') + '|' + String(m.src || m.text || '') + '|' + String(m.out || ''); }
  function trLocalSeenAdd(m) {
    try {
      TR.localSeen.push({ sig: trSig(m), at: now() });
      if (TR.localSeen.length > 40) TR.localSeen = TR.localSeen.slice(-40);
    } catch (e0) {}
  }
  function trLocalSeenConsume(sig) {
    for (var i = TR.localSeen.length - 1; i >= 0; i--) {
      if (TR.localSeen[i].sig === sig && now() - TR.localSeen[i].at < 15000) { TR.localSeen.splice(i, 1); return true; }
    }
    return false;
  }
  function trClearTimer() {
    if (TR.timer) { try { clearTimeout(TR.timer); } catch (e0) {} TR.timer = 0; }
  }
  function trStop(reason) {
    trClearTimer();
    var was = TR.active;
    TR.active = false; TR.inFlight = false; TR.paused = false;
    TR.room = ''; TR.role = ''; TR.rev = 0; TR.seen = {}; TR.seenCnt = 0; TR.ready = false; TR.failCount = 0;
    TR.lastErr = '';
    try { if (TR.bc) { TR.bc.close(); TR.bc = null; } } catch (e0) {}
    TR.localSeen = [];
    if (was) TR.stoppedAt = now();
    TR.stopReason = reason || '';
    trConnSet('offline');
  }
  function trOpenChannel(room) {
    try { if (TR.bc) { TR.bc.close(); TR.bc = null; } } catch (e0) {}
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      var bc = new BroadcastChannel('rk-tr-' + room);
      /* 같은 브라우저 두 탭: rk-v816p 이 직접 보낸 BroadcastChannel 메시지를 기억해 두었다가
         서버 폴링으로 같은 메시지가 오면 중복으로 그리지 않는다 */
      bc.onmessage = function (ev) {
        var m = ev && ev.data;
        if (!m || m.kind !== 'tr-msg') return;
        if (TR.role && m.from === TR.role) return;
        trLocalSeenAdd(m);
      };
      TR.bc = bc;
    } catch (e1) { TR.bc = null; }
  }
  function trStart(room, role) {
    trStop('restart');
    TR.active = true; TR.room = room; TR.role = role; TR.rev = 0; TR.seen = {}; TR.seenCnt = 0;
    TR.pollCount = 0; TR.failCount = 0; TR.ready = false; TR.inFlight = false; TR.paused = false;
    TR.startedAt = now(); TR.delivered = 0; TR.lastDelivered = null; TR.dupSkipped = 0;
    trOpenChannel(room);
    trConnSet('retry');
    trPollNow();
  }
  function trSchedule() {
    trClearTimer();
    if (!TR.active) return;
    if (TR.paused) return;
    var wait;
    if (TR.ready) wait = POLL_MS;
    else wait = Math.min(POLL_MS, KV_RETRY_FIRST + (TR.failCount * 320));   /* KV 지연: 0.45s → 0.77s → 1.09s → 1.41s → 1.73s → 1.8s */
    TR.timer = setTimeout(trPollNow, wait);
  }
  function trDeliver(m) {
    /* 서버 메시지 → BroadcastChannel 로 넣어 rk-v816p 내부 handleRemote 가 그리게 한다 */
    var sig = trSig(m);
    if (trLocalSeenConsume(sig)) { TR.dupSkipped++; return; }
    var myLang = (TR.role === 'guest') ? null : 'ko';
    try {
      if (!TR.bc) trOpenChannel(TR.room);
      if (TR.bc) {
        TR.bc.postMessage({
          kind: 'tr-msg', code: TR.room, from: m.role, srcLang: m.lang, tgtLang: (m.lang === 'ko' ? 'ko' : 'ko'),
          src: m.src, out: m.out, ok: !!m.ok, ts: m.at || now(), seq: m.i, sid: 'srv:' + m.i, server: 1
        });
      }
    } catch (e0) {}
    TR.delivered++;
    TR.lastDelivered = { i: m.i, role: m.role, lang: m.lang, src: m.src, out: m.out, ok: !!m.ok, at: now() };
  }
  function trPollNow() {
    if (!TR.active) return;
    trClearTimer();
    if (typeof document !== 'undefined' && document.hidden) { TR.paused = true; return; }
    TR.paused = false;
    if (TR.inFlight) return;
    var room = TR.room, role = TR.role;
    if (!room || !role) { trStop('no_room'); return; }
    TR.inFlight = true;
    TR.lastPollAt = now();
    var url = W + '/api/tr/room?code=' + encodeURIComponent(room) + '&room=' + encodeURIComponent(room) + '&since=' + TR.rev + '&_=' + now();
    var ctl = null, tm = 0;
    try {
      if (typeof AbortController === 'function') {
        ctl = new AbortController();
        tm = setTimeout(function () { try { ctl.abort(); } catch (e0) {} }, 4500);
      }
    } catch (e1) { ctl = null; }
    var done = function (status, j, err) {
      if (tm) { try { clearTimeout(tm); } catch (e2) {} }
      TR.inFlight = false;
      TR.pollCount++;
      if (!TR.active || TR.room !== room || TR.role !== role) return;
      TR.lastHttp = status || 0;
      if (status === 200 && j && j.ok) {
        TR.ready = true; TR.failCount = 0; TR.lastOkAt = now(); TR.lastErr = '';
        trConnSet('live');
        var msgs = (j.msgs && j.msgs.length) ? j.msgs : [];
        for (var i = 0; i < msgs.length; i++) {
          var m = msgs[i];
          if (!m) continue;
          var idx = Number(m.i) || 0;
          var key = 'i' + idx;
          if (!TR.seen[key]) { TR.seen[key] = 1; TR.seenCnt++; }
          if (idx > TR.rev) TR.rev = idx;
          if (m.role === TR.role) continue;   /* 내가 보낸 메시지는 이미 내 화면에 있음 */
          trDeliver(m);
        }
        if (typeof j.rev === 'number' && j.rev > TR.rev) TR.rev = j.rev;
        /* seen 은 최근 120개만 유지 */
        var ks = Object.keys(TR.seen);
        if (ks.length > 120) { ks.sort(function (a, b) { return (parseInt(a.slice(1), 10) || 0) - (parseInt(b.slice(1), 10) || 0); }); for (var x = 0; x < ks.length - 120; x++) delete TR.seen[ks[x]]; TR.seenCnt = Object.keys(TR.seen).length; }
      } else {
        /* 404 room_not_found (KV 결과적 일관성 지연) · 5xx · ok:false → 에러 표시 없이 조용히 재시도 */
        TR.failCount++;
        TR.lastErr = err || (j && j.error) || ('http_' + (status || 0));
        trConnSet('retry');
      }
      trSchedule();
    };
    try {
      fetch(url, { method: 'GET', mode: 'cors', cache: 'no-store', signal: ctl ? ctl.signal : undefined })
        .then(function (r) {
          return r.json().then(function (j) { return { status: r.status, j: j }; },
                               function () { return { status: r.status, j: null }; });
        })
        .then(function (res) { done(res.status, res.j, null); })
        ['catch'](function (e3) { done(0, null, (e3 && e3.name) || 'network'); });
    } catch (e4) { done(0, null, 'exception'); }
  }
  function trWatch() {
    trBadgeEnsure();
    multiSync();
    tvMerge();
    var s = trP();
    if (s && s.open && s.room && s.role) {
      if (!s.useApi) {
        /* 로컬 미리보기(오프라인) — 기존 BroadcastChannel 폴백 그대로, 뱃지 ⚪ */
        if (TR.active) trStop('offline_mode');
        TR.room = s.room; TR.role = s.role;
        trConnSet('offline');
        return;
      }
      if (!TR.active || TR.room !== s.room || TR.role !== s.role) trStart(s.room, s.role);
    } else {
      if (TR.active) trStop('closed');
      trConnSet('offline');
    }
  }

  /* document.hidden — 숨김 동안 폴링 타이머 정지, 다시 보이면 즉시 재개 */
  try {
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        if (TR.active) { trClearTimer(); TR.paused = true; }
      } else if (TR.active) {
        TR.paused = false;
        trPollNow();
      }
    });
  } catch (eVis) {}

  /* ── 초기화 ──────────────────────────────────────────────────────────────── */
  function init() {
    tvMerge(); multiSync(); trBadgeEnsure(); trBadgePaint();
    setInterval(trWatch, 250);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ── 검증·보조 API ───────────────────────────────────────────────────────── */
  window.__rk816q = {
    version: VERSION,
    state: function () {
      var el = trBadgeEl();
      return {
        version: VERSION,
        tvMerged: !!tvMerged,
        tvRow: !!q('rkqTvRow'),
        staleOverlays: staleOverlays,
        conn: TR.conn, badge: el ? el.textContent : '', badgeCls: el ? el.className : '',
        room: TR.room, role: TR.role, active: TR.active, polling: !!TR.timer, inFlight: !!TR.inFlight,
        paused: TR.paused, ready: TR.ready, rev: TR.rev, seen: TR.seenCnt, pollCount: TR.pollCount,
        failCount: TR.failCount, delivered: TR.delivered, dupSkipped: TR.dupSkipped,
        lastDelivered: TR.lastDelivered, lastHttp: TR.lastHttp, lastErr: TR.lastErr,
        lastPollAt: TR.lastPollAt, lastOkAt: TR.lastOkAt, stoppedAt: TR.stoppedAt, stopReason: TR.stopReason
      };
    },
    pollNow: trPollNow,
    stop: function () { trStop('manual'); },
    sync: trWatch
  };
})();
