/* ══════════════════════════════════════════════════════════════════════════
   v625 — 대문 메인 모니터 새 채널 「내 주변 CCTV」

   사장님 지시
     · 채널 줄(YTN·연합뉴스TV·KBS 뉴스·무료영화·홍보영상·광고영상·라디오·유튜브)에
       «• 내 주변 CCTV» 단추를 더한다.
     · 누르면 지금 있는 곳(GPS)에서 가장 가까운 도로 CCTV(/api/cctv)를 모니터 안에서 바로 보여 준다.
     · 국가교통정보센터(ITS) 60만 건 증설 승인 대기(401) 중에는
       '국가교통정보센터 60만 건 증설 승인 대기 중 (12/17~18 예정)' 안내를 띄우고,
       승인되면(목록이 들어오면) 사용자가 아무것도 누르지 않아도 바로 실시간 영상이 재생된다.
     · 전체화면(#rk-tv611.big)에서도 같은 판이 화면을 꽉 채우고, 3초 자동 숨김·터치로 다시 보기·
       [↻ 가로 전체화면]·[축소]·[닫기]는 TV 공통 장치(tv-full-v625.js)를 그대로 쓴다.
   이모지 금지 — 그림문자 없이 SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCctvCh625) return;
  window.__rkCctvCh625 = 1;

  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var PENDING_MSG = '국가교통정보센터 60만 건 증설 승인 대기 중 (12/17~18 예정)';
  var PENDING_SUB = '승인되는 즉시 이 자리에서 가장 가까운 실시간 도로 CCTV가 자동으로 재생됩니다.';
  var RETRY_PENDING_MS = 15000;
  var RETRY_IDLE_MS = 30000;

  var C = {
    built: 0, open: 0, items: [], ix: 0, seq: 0, pending: 0,
    timer: 0, retryTimer: 0, hls: null, hlsLoading: 0, geo: null,
    chipTimer: 0
  };

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function shortName(n) {
    return String(n || '').replace(/^\[[^\]]*\]\s*/, '').replace(/_/g, ' ').trim() || String(n || 'CCTV');
  }
  function distTxt(km) {
    km = Number(km);
    if (!isFinite(km) || km < 0) return '';
    return km < 1 ? Math.round(km * 1000) + 'm' : km.toFixed(1) + 'km';
  }

  /* ── ① 채널 단추 + 판 만들기 ──────────────────────────────────────────── */
  function tvBox() { return $('rk-tv611'); }

  function ensureChip() {
    var tv = tvBox();
    if (!tv) return false;
    var chs = tv.querySelector('#rkt-chs');
    if (!chs) return false;
    if (!chs.querySelector('.rkt-ch[data-ch="cctv"]')) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'rkt-ch';
      b.setAttribute('data-ch', 'cctv');
      b.setAttribute('aria-label', '내 주변 CCTV — 지금 위치에서 가장 가까운 실시간 도로 영상');
      b.innerHTML = '<span class="rkt-ch-dot"></span>내 주변 CCTV';
      var yt = chs.querySelector('.rkt-ch[data-ch="yt"]');
      if (yt && yt.parentNode === chs) chs.insertBefore(b, yt); else chs.appendChild(b);
    }
    ensurePanel(tv);
    return true;
  }

  function ensurePanel(tv) {
    if (C.built && $('rk-cctv')) return true;
    var scr = tv.querySelector('.rkt-screen');
    if (!scr) return false;
    if ($('rk-cctv')) { C.built = 1; return true; }
    var p = document.createElement('div');
    p.id = 'rk-cctv';
    p.className = 'rkt-cctv';
    p.hidden = true;
    p.setAttribute('role', 'region');
    p.setAttribute('aria-label', '내 주변 도로 CCTV 실시간 영상');
    p.innerHTML =
      '<div class="rkt-cctv-hd">'
      + '<span class="rkt-live"><i></i>LIVE</span>'
      + '<b id="rkc-name">내 주변 도로 CCTV</b>'
      + '<span class="rkt-cctv-sp"></span>'
      + '<span class="rkt-cctv-dist" id="rkc-dist"></span>'
      + '<button type="button" class="rkt-cctv-btn" id="rkc-refresh">다시 찾기</button>'
      + '</div>'
      + '<div class="rkt-cctv-stage" id="rkc-stage">'
      + '<video id="rkc-v" playsinline muted autoplay preload="auto" aria-label="내 주변 도로 CCTV 실시간 영상"></video>'
      + '<div class="rkt-cctv-state" id="rkc-state">위치를 확인하는 중…</div>'
      + '<div class="rkt-cctv-msg" id="rkc-msg" hidden>'
      + '<b id="rkc-msg-b"></b><span id="rkc-msg-s"></span>'
      + '<button type="button" class="rkt-cctv-btn on" id="rkc-again">다시 시도</button>'
      + '</div>'
      + '</div>'
      + '<div class="rkt-cctv-list" id="rkc-list" hidden></div>';
    scr.appendChild(p);
    C.built = 1;
    bindPanel(p);
    return true;
  }

  function bindPanel(p) {
    var rf = $('rkc-refresh');
    if (rf) rf.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); load(false, true); });
    var ag = $('rkc-again');
    if (ag) ag.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); load(false, true); });
    var list = $('rkc-list');
    if (list) list.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.rkc-it') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      playItem(parseInt(b.getAttribute('data-ix'), 10) || 0);
    });
    var stg = $('rkc-stage');
    if (stg) stg.addEventListener('click', function (ev) {
      var tv = tvBox();
      if (tv && !tv.classList.contains('big')) {
        ev.preventDefault(); ev.stopPropagation();
        try { if (window.rkTV611 && window.rkTV611.big) window.rkTV611.big(true); } catch (e) {}
      }
    });
  }

  /* ── ② 작은 표시 도구 ────────────────────────────────────────────────── */
  function setState(t) { var el = $('rkc-state'); if (el) { el.textContent = t || ''; el.hidden = !t; } }
  function showMsg(b, s, btn) {
    var m = $('rkc-msg'); if (!m) return;
    var bb = $('rkc-msg-b'), ss = $('rkc-msg-s'), ag = $('rkc-again');
    if (bb) bb.textContent = b || '';
    if (ss) ss.textContent = s || '';
    if (ag) ag.hidden = !btn;
    m.hidden = false;
  }
  function hideMsg() { var m = $('rkc-msg'); if (m) m.hidden = true; }

  /* ── ③ 위치 → 가장 가까운 도로 CCTV 목록(/api/cctv) ─────────────────── */
  function getPos(cb) {
    if (C.geo && Date.now() - C.geo.t < 45000) { cb(C.geo); return; }
    var done = false;
    function fin(p) {
      if (done) return; done = true;
      if (p && p.coords) {
        C.geo = { lat: Number(p.coords.latitude), lng: Number(p.coords.longitude), t: Date.now() };
        cb(C.geo); return;
      }
      /* 마지막으로 알던 위치라도 있으면 쓴다 */
      try {
        var sv = localStorage.getItem('rk-tv-lastpos-v625');
        if (sv) { var o = JSON.parse(sv); if (o && isFinite(o.lat) && isFinite(o.lng)) { C.geo = { lat: +o.lat, lng: +o.lng, t: 0 }; cb(C.geo); return; } }
      } catch (e0) {}
      cb(null);
    }
    if (!navigator.geolocation) { fin(null); return; }
    try {
      navigator.geolocation.getCurrentPosition(fin, function () { fin(null); },
        { enableHighAccuracy: false, timeout: 7000, maximumAge: 60000 });
    } catch (e1) { fin(null); }
    setTimeout(function () { fin(null); }, 7500);
  }

  function load(silent, force) {
    var seq = ++C.seq;
    if (!silent) {
      showMsg('내 위치에서 가까운 도로 CCTV를 찾는 중…', '지금 계신 곳에서 가장 가까운 실시간 도로 영상을 가져옵니다.', false);
      setState('위치 확인 중…');
    }
    getPos(function (pos) {
      if (!C.open || seq !== C.seq) return;
      if (force) C.geo = null;
      if (!pos) {
        showMsg('위치를 확인하지 못했습니다', '위치 권한을 허용하면 지금 계신 곳에서 가장 가까운 도로 CCTV를 바로 보여 드립니다.', true);
        setState('위치 확인 필요');
        return;
      }
      try { localStorage.setItem('rk-tv-lastpos-v625', JSON.stringify({ lat: pos.lat, lng: pos.lng })); } catch (eS) {}
      var url = API + '/api/cctv?lat=' + Number(pos.lat).toFixed(5) + '&lng=' + Number(pos.lng).toFixed(5)
        + '&radiusKm=15&limit=12&_=' + Date.now();
      fetch(url, { cache: 'no-store' }).then(function (r) {
        return r.text().then(function (txt) {
          var j = null; try { j = JSON.parse(txt); } catch (e) {}
          return { status: r.status, j: j, txt: txt };
        });
      }).then(function (res) {
        if (!C.open || seq !== C.seq) return;
        var j = res.j, up = j ? String(j.upstream || '') : '';
        var errTxt = j ? String(j.error || j.message || j.note || '') : '';
        /* 승인 대기(401) — HTTP 401 이거나, 빈 목록 + upstream its*:http_401 */
        var hold = res.status === 401 || /http_401/.test(up) || /401/.test(errTxt) || /unauthor/i.test(errTxt);
        if (hold) {
          C.pending = 1;
          C.items = [];
          paintList([]);
          stopHls();
          try { var v0 = $('rkc-v'); if (v0) { v0.removeAttribute('src'); v0.load(); } } catch (eV0) {}
          showMsg(PENDING_MSG, PENDING_SUB, false);
          setState('승인 대기 중 — 승인되면 자동 재생');
          return;
        }
        var items = (j && j.ok && Array.isArray(j.items)) ? j.items : [];
        if (!j || !j.ok) {
          showMsg('CCTV 목록을 받지 못했습니다', '잠시 뒤 [다시 시도]를 눌러 주세요.', true);
          setState('연결 오류');
          return;
        }
        if (!items.length) {
          if (j.quota && j.quota.blocked) {
            showMsg('국가교통정보센터 월 한도에 닿았습니다', '잠시 뒤 [다시 시도]를 눌러 주세요.', true);
            setState('목록 한도');
          } else {
            showMsg('이 근처에 실시간 도로 CCTV가 없습니다', '조금 뒤 [다시 찾기]로 다시 확인해 주세요.', true);
            setState('주변 CCTV 없음');
          }
          paintList([]);
          return;
        }
        C.pending = 0;
        /* 가까운 순 + 이름·좌표 중복 제거, 8곳까지 */
        items.sort(function (a, b) { return (Number(a.distKm) || 99) - (Number(b.distKm) || 99); });
        var seen = {}, out = [];
        for (var i = 0; i < items.length && out.length < 8; i++) {
          var it = items[i]; if (!it || !it.url) continue;
          var key = String(it.name || '') + '|' + Math.round(Number(it.lat) * 1000) + ',' + Math.round(Number(it.lng) * 1000);
          if (seen[key]) continue; seen[key] = 1; out.push(it);
        }
        if (!out.length) { showMsg('이 근처에 실시간 도로 CCTV가 없습니다', '조금 뒤 [다시 찾기]로 다시 확인해 주세요.', true); return; }
        C.items = out;
        paintList(out);
        playItem(0);
      })['catch'](function () {
        if (!C.open || seq !== C.seq) return;
        showMsg('CCTV 목록을 받지 못했습니다', '인터넷 연결을 확인하고 잠시 뒤 [다시 시도]를 눌러 주세요.', true);
        setState('연결 오류');
      });
    });
  }

  /* ── ④ 목록 단추 ─────────────────────────────────────────────────────── */
  function paintList(items) {
    var l = $('rkc-list'); if (!l) return;
    if (!items || !items.length) { l.hidden = true; l.innerHTML = ''; return; }
    l.hidden = false;
    l.innerHTML = items.map(function (it, i) {
      var d = distTxt(it.distKm);
      return '<button type="button" class="rkc-it' + (i === C.ix ? ' on' : '') + '" data-ix="' + i + '" aria-label="'
        + esc(shortName(it.name)) + ' 실시간 CCTV">' + '<b>' + esc(shortName(it.name)) + '</b>'
        + (d ? '<em>' + esc(d) + '</em>' : '') + '</button>';
    }).join('');
  }
  function paintListOn() {
    var l = $('rkc-list'); if (!l) return;
    [].slice.call(l.querySelectorAll('.rkc-it')).forEach(function (b) {
      b.classList.toggle('on', parseInt(b.getAttribute('data-ix'), 10) === C.ix);
    });
  }

  /* ── ⑤ 영상 재생(HLS) ────────────────────────────────────────────────── */
  function stopHls() {
    try { if (C.hls) { C.hls.destroy(); C.hls = null; } } catch (e) {}
  }
  function loadHls(cb) {
    if (window.Hls) { cb(); return; }
    if (C.hlsLoading) { setTimeout(function () { loadHls(cb); }, 160); return; }
    C.hlsLoading = 1;
    var s = document.createElement('script');
    s.src = 'assets/hls.min.js?v=557';
    s.onload = function () { C.hlsLoading = 0; cb(); };
    s.onerror = function () { C.hlsLoading = 0; cb(); };
    document.head.appendChild(s);
  }
  function playItem(ix) {
    var it = C.items[ix]; if (!it) return;
    C.ix = ix;
    var v = $('rkc-v'); if (!v) return;
    var stream = it.stream || (API + '/api/cctv/stream?url=' + encodeURIComponent(it.url || ''));
    hideMsg();
    setState('연결 중… · ' + shortName(it.name));
    var nm = $('rkc-name'); if (nm) nm.textContent = it.name || '내 주변 도로 CCTV';
    var ds = $('rkc-dist'); if (ds) ds.textContent = (distTxt(it.distKm) ? distTxt(it.distKm) + ' · ' : '') + (ix + 1) + '/' + C.items.length;
    paintListOn();
    if (C.retryTimer) { clearTimeout(C.retryTimer); C.retryTimer = 0; }
    stopHls();
    try { v.pause(); } catch (e0) {}
    try { v.removeAttribute('src'); v.load(); } catch (e1) {}
    v.muted = true;
    v.onplaying = function () { if (C.ix !== ix) return; setState('실시간 재생 중 · ' + shortName(it.name)); hideMsg(); };
    v.onwaiting = function () { if (C.ix === ix) setState('다시 연결 중…'); };
    v.onerror = function () { if (C.ix === ix && C.open) { setState('영상 연결이 끊겼습니다 — 다시 연결 중…'); reconn(); } };

    if (it.kind && it.kind !== 'hls') {
      try { v.src = stream; var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
      return;
    }
    try {
      if (v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl')) {
        v.src = stream; var p2 = v.play(); if (p2 && p2.catch) p2.catch(function () {});
        return;
      }
    } catch (e3) {}
    loadHls(function () {
      if (!C.open || C.ix !== ix) return;
      if (!window.Hls || !Hls.isSupported()) {
        try { v.src = stream; var p3 = v.play(); if (p3 && p3.catch) p3.catch(function () {}); } catch (e4) {}
        return;
      }
      try {
        var h = new Hls({
          enableWorker: true, maxBufferLength: 30, backBufferLength: 20,
          liveSyncDurationCount: 4, liveMaxLatencyDurationCount: 14,
          manifestLoadingTimeOut: 12000, fragLoadingTimeOut: 20000
        });
        C.hls = h;
        h.on(Hls.Events.MANIFEST_PARSED, function () { if (C.ix === ix) { try { v.play(); } catch (e5) {} } });
        h.on(Hls.Events.ERROR, function (ev, d) {
          if (d && d.fatal && C.ix === ix && C.open) { setState('영상 연결이 끊겼습니다 — 다시 연결 중…'); reconn(); }
        });
        h.attachMedia(v);
        h.loadSource(stream);
      } catch (e6) {
        try { v.src = stream; var p6 = v.play(); if (p6 && p6.catch) p6.catch(function () {}); } catch (e7) {}
      }
    });
  }
  function reconn() {
    if (C.retryTimer) return;
    C.retryTimer = setTimeout(function () {
      C.retryTimer = 0;
      if (!C.open) return;
      if (C.items.length) playItem(C.ix); else load(true);
    }, 5000);
  }

  /* ── ⑥ 열기 / 닫기 (gate-tv-v611.js 가 부른다) ───────────────────────── */
  function open() {
    if (!ensureChip()) {
      var n = 0;
      var t = setInterval(function () {
        n++;
        if (ensureChip()) { clearInterval(t); open(); return; }
        if (n > 50) clearInterval(t);
      }, 200);
      return true;
    }
    var p = $('rk-cctv'); if (!p) return false;
    if (C.open) {
      var pv = $('rkc-v');
      if (C.items.length) { if (!pv || pv.paused) playItem(C.ix); }
      else load(false);
      return true;
    }
    C.open = 1;
    p.hidden = false;
    void p.offsetWidth;
    p.classList.add('on');
    /* 새로 열 때마다 지금 위치로 새로 찾는다 */
    load(false);
    if (C.timer) clearInterval(C.timer);
    C.timer = setInterval(function () {
      if (!C.open) return;
      if (C.pending) load(true);
      else if (!C.items.length) load(true);
    }, 10000);
    return true;
  }
  function close() {
    C.open = 0;
    C.seq++;
    var p = $('rk-cctv');
    if (p) { p.classList.remove('on'); p.hidden = true; }
    if (C.timer) { clearInterval(C.timer); C.timer = 0; }
    if (C.retryTimer) { clearTimeout(C.retryTimer); C.retryTimer = 0; }
    stopHls();
    var v = $('rkc-v');
    if (v) { try { v.pause(); } catch (e0) {} try { v.removeAttribute('src'); v.load(); } catch (e1) {} }
    return true;
  }

  /* ── ⑦ 시작 — 채널 단추가 생길 때까지 지켜본다 ───────────────────────── */
  if (C.chipTimer) clearInterval(C.chipTimer);
  C.chipTimer = setInterval(function () {
    var tv = tvBox();
    if (tv && tv.querySelector('#rkt-chs')) ensureChip();
  }, 400);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ensureChip);
  else ensureChip();

  window.rkCctvCh = {
    open: open,
    close: close,
    reload: function () { return load(false, true); },
    state: function () {
      var v = $('rkc-v');
      return {
        open: !!C.open, pending: !!C.pending, n: C.items.length, ix: C.ix,
        name: C.items[C.ix] ? C.items[C.ix].name : '',
        distKm: C.items[C.ix] ? C.items[C.ix].distKm : null,
        names: C.items.map(function (x) { return x.name; }),
        msg: ($('rkc-msg') && !$('rkc-msg').hidden) ? ($('rkc-msg-b') || {}).textContent || '' : '',
        sub: ($('rkc-msg') && !$('rkc-msg').hidden) ? ($('rkc-msg-s') || {}).textContent || '' : '',
        state: ($('rkc-state') || {}).textContent || '',
        video: v ? { paused: v.paused, muted: v.muted, rs: v.readyState, vw: v.videoWidth, vh: v.videoHeight, ct: v.currentTime, src: (v.currentSrc || v.getAttribute('src') || '').slice(0, 60) } : null,
        geo: C.geo ? { lat: C.geo.lat, lng: C.geo.lng } : null,
        chip: !!document.querySelector('#rk-tv611 .rkt-ch[data-ch="cctv"]')
      };
    }
  };
})();
