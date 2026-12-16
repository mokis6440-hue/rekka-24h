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
   v670 (사장님 추가 지시 2026-12-16)
     · 상단에 [1화면] [4분할] [내위치+CCTV] 3버튼
         - 1화면 : 고른 CCTV 한 곳을 모니터에 꽉 차게(object-fit: cover, 검은 여백 0)
         - 4분할 : 가까운 CCTV 4곳을 2×2 균등 분할 동시 재생(칸 톡 → 그 CCTV 1화면)
         - 내위치+CCTV : 왼쪽(위) 지도(내 위치 핀 + CCTV 핀 + 행정동 경계·도로 지도) +
                         오른쪽(아래) 선택한 CCTV 실시간 영상 2분할(핀 톡 → 그 CCTV 1화면)
     · 모든 영상 화면 하단에 「CCTV 제목 · 거리」 반투명 어두운 띠 배지
     · 2단계 터치 : 4분할·내위치+CCTV에서 첫 터치 → 모니터 안 1화면 확대 /
                    1화면 영상 다시 터치 → 전면 전체화면(#rk-tv611.big), 한 번 더 터치·[축소]·[닫기]로 복귀
     · CCTV 영상(1화면·전면화면) 핀치 줌 + [+] [−] [1×] 버튼으로 1×~3× 확대·드래그(팬)
     · 지도 [+] [−] 버튼·드래그·핀치 확대/축소
   이모지 금지 — 그림문자 없이 SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCctvCh625) return;
  window.__rkCctvCh625 = 1;

  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var GEO = 'https://rekka-fleet.mokis6440.workers.dev';
  var PENDING_MSG = '국가교통정보센터 60만 건 증설 승인 대기 중 (12/17~18 예정)';
  var PENDING_SUB = '승인되는 즉시 이 자리에서 가장 가까운 실시간 도로 CCTV가 자동으로 재생됩니다.';
  var RETRY_PENDING_MS = 15000;
  var RETRY_IDLE_MS = 30000;
  var ZMAX = 3;

  var C = {
    built: 0, open: 0, items: [], ix: 0, seq: 0, pending: 0,
    timer: 0, retryTimer: 0, hls: null, hlsLoading: 0, geo: null,
    chipTimer: 0, mode: '1', quad: [], slotOne: null, slotSplit: null
  };
  var M = { map: null, layers: null, marks: [], bound: null, me: null, where: '', lstate: 0, lcbs: [], tileOk: 0 };
  var Z = { z: 1, tx: 0, ty: 0, ptrs: {}, drag: null, pinch: null, gestureAt: 0 };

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
  /* v670 — 영상 하단 띠 배지: 「CCTV 제목 · 거리」 */
  function badgeName(it) {
    if (!it) return '';
    var n = String(it.name || '').replace(/_/g, ' ').trim() || 'CCTV';
    var d = distTxt(it.distKm);
    return n + (d ? ' · ' + d : '');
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
    p.className = 'rkt-cctv rkc-one';
    p.hidden = true;
    p.setAttribute('role', 'region');
    p.setAttribute('aria-label', '내 주변 도로 CCTV 실시간 영상');
    p.innerHTML =
      '<div class="rkt-cctv-hd">'
      + '<span class="rkt-live"><i></i>LIVE</span>'
      + '<b id="rkc-name">내 주변 도로 CCTV</b>'
      + '<span class="rkt-cctv-sp"></span>'
      + '<span class="rkt-cctv-dist" id="rkc-dist"></span>'
      + '<span class="rkc-views" id="rkc-views" role="group" aria-label="CCTV 화면 — 1화면 · 4분할 · 내위치+CCTV">'
      + '<button type="button" class="rkt-cctv-btn rkc-view on" id="rkc-v1" data-view="1" aria-pressed="true" aria-label="1화면 — 고른 CCTV 한 곳을 꽉 차게">1화면</button>'
      + '<button type="button" class="rkt-cctv-btn rkc-view" id="rkc-v4" data-view="4" aria-pressed="false" aria-label="4분할 — 가까운 CCTV 4곳을 2×2로 동시에">4분할</button>'
      + '<button type="button" class="rkt-cctv-btn rkc-view" id="rkc-vm" data-view="map" aria-pressed="false" aria-label="내위치+CCTV — 내 위치와 CCTV 핀 지도, 선택한 CCTV 영상을 함께">내위치+CCTV</button>'
      + '</span>'
      + '<button type="button" class="rkt-cctv-btn" id="rkc-refresh">다시 찾기</button>'
      + '</div>'
      + '<div class="rkt-cctv-stage" id="rkc-stage">'
      + '<video id="rkc-v" playsinline muted autoplay preload="auto" aria-label="내 주변 도로 CCTV 실시간 영상"></video>'
      + '<div class="rkt-cctv-grid" id="rkc-grid" hidden></div>'
      + '<div class="rkt-cctv-split" id="rkc-split" hidden>'
      + '  <div class="rkc-mappane" id="rkc-mappane">'
      + '    <div class="rkc-map" id="rkc-map"></div>'
      + '    <span class="rkc-loc" id="rkc-loc" hidden></span>'
      + '    <span class="rkc-mapmsg" id="rkc-mapmsg"></span>'
      + '    <span class="rkc-mzoom" id="rkc-mzoom" role="group" aria-label="지도 확대·축소">'
      + '      <button type="button" data-mz="in" aria-label="지도 확대">+</button>'
      + '      <button type="button" data-mz="out" aria-label="지도 축소">−</button>'
      + '    </span>'
      + '  </div>'
      + '  <div class="rkc-videopane" id="rkc-videopane" role="button" aria-label="선택한 CCTV 영상 — 톡 하면 1화면으로 크게">'
      + '    <video id="rkc-sv" playsinline muted autoplay preload="auto" aria-label="선택한 도로 CCTV 실시간 영상"></video>'
      + '    <span class="rkc-sstate" id="rkc-sstate" hidden></span>'
      + '    <span class="rkc-vbadge" id="rkc-sbadge"></span>'
      + '  </div>'
      + '</div>'
      + '<span class="rkc-vbadge" id="rkc-vbadge"></span>'
      + '<div class="rkc-zoom" id="rkc-zoom" role="group" aria-label="CCTV 영상 확대·축소">'
      + '<button type="button" data-z="in" aria-label="영상 확대">+</button>'
      + '<button type="button" data-z="out" aria-label="영상 축소">−</button>'
      + '<button type="button" data-z="reset" aria-label="배율 초기화 — 지금 1배">1×</button>'
      + '</div>'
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
    bindZoom();
    /* v670 — 전면화면(big) 전환·창 크기 변경 때 지도 칸 크기를 다시 재고 핀에 맞춘다 */
    try {
      new MutationObserver(function () {
        if (!M.map || C.mode !== 'map') return;
        setTimeout(function () {
          if (!M.map || C.mode !== 'map') return;
          try { M.map.invalidateSize(); fitMap(); setTimeout(function () { try { M.map.invalidateSize(); } catch (eI) {} }, 200); } catch (eM) {}
        }, 140);
      }).observe(tv, { attributes: true, attributeFilter: ['class'] });
    } catch (eObs) {}
    window.addEventListener('resize', function () {
      if (!M.map || C.mode !== 'map') return;
      setTimeout(function () { try { M.map.invalidateSize(); } catch (eR) {} }, 180);
    });
    window.addEventListener('orientationchange', function () {
      if (!M.map || C.mode !== 'map') return;
      setTimeout(function () { try { M.map.invalidateSize(); fitMap(); } catch (eO) {} }, 320);
    });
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
      var ix = parseInt(b.getAttribute('data-ix'), 10) || 0;
      if (C.mode !== '1') { C.ix = ix; setMode('1'); return; }
      playItem(ix);
    });
    /* v670 — [1화면] [4분할] [내위치+CCTV] */
    var v1 = $('rkc-v1');
    if (v1) v1.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); setMode('1'); });
    var v4 = $('rkc-v4');
    if (v4) v4.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); setMode('4'); });
    var vm = $('rkc-vm');
    if (vm) vm.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); setMode('map'); });
    /* 4분할 칸 톡 → 그 CCTV 한 곳을 모니터 안 1화면으로 꽉 차게 */
    var grid = $('rkc-grid');
    if (grid) grid.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.rkc-tile') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      C.ix = parseInt(b.getAttribute('data-ix'), 10) || 0;
      setMode('1');
    });
    /* 내위치+CCTV 영상 칸 톡 → 1화면으로 확대 */
    var vp = $('rkc-videopane');
    if (vp) vp.addEventListener('click', function (ev) {
      if (C.mode !== 'map') return;
      if (ev.target && ev.target.closest && ev.target.closest('.rkc-sstate')) return;
      ev.preventDefault(); ev.stopPropagation();
      setMode('1');
    });
    /* 지도 [+] [−] 확대·축소 */
    var mz = $('rkc-mzoom');
    if (mz) mz.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      if (!M.map) return;
      if (b.getAttribute('data-mz') === 'in') M.map.zoomIn(); else M.map.zoomOut();
    });
    /* 영상 화면(1화면) 톡 → 전면 전체화면 · 전체화면에서 다시 톡 → 모니터로 복귀 */
    var stg = $('rkc-stage');
    if (stg) stg.addEventListener('click', function (ev) {
      var tg = ev.target;
      if (tg && tg.closest && (tg.closest('.rkc-zoom') || tg.closest('.rkc-tile') || tg.closest('#rkc-mappane') ||
          tg.closest('#rkc-videopane') || tg.closest('.rkt-cctv-msg') || tg.closest('.rkt-cctv-state'))) return;
      if (C.mode !== '1') return;
      if (Date.now() - Z.gestureAt < 420) return;        /* 방금 핀치·드래그였다면 톡으로 치지 않는다 */
      var tv = tvBox(); if (!tv) return;
      ev.preventDefault(); ev.stopPropagation();
      try {
        if (tv.classList.contains('big')) { if (window.rkTV611 && window.rkTV611.big) window.rkTV611.big(false); }
        else if (window.rkTV611 && window.rkTV611.big) window.rkTV611.big(true);
      } catch (e0) {}
    }, false);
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
    /* v711(#106267) — CCTV·위치가 안 될 때도 레키가 원인과 다시 시도할 방법을 말로 알려 준다 */
    try {
      if (b && /(못했습니다|받지 못했습니다|없습니다|한도)/.test(b) && window.rkTellProblem) {
        setTimeout(function () { try { window.rkTellProblem(b + (s ? ' ' + s : '')); } catch (eTP0) {} }, 40);
      }
    } catch (eTP1) {}
  }
  function hideMsg() { var m = $('rkc-msg'); if (m) m.hidden = true; }

  function paintDist() {
    var ds = $('rkc-dist'); if (!ds) return;
    if (C.mode === '4') { ds.textContent = '가까운 ' + Math.min(4, C.items.length) + '곳 · 2×2'; return; }
    var it = C.items[C.ix];
    var d = it ? distTxt(it.distKm) : '';
    ds.textContent = (d ? d + ' · ' : '') + (C.ix + 1) + '/' + C.items.length;
  }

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

  function stopEverything() {
    closeSlot(C.slotOne); C.slotOne = null;
    stopQuad();
    stopSplit();
    zReset();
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
          closeSlot(C.slotOne); C.slotOne = null;
          stopQuad();
          stopSplit();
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
        if (C.ix < 0 || C.ix >= out.length) C.ix = 0;
        paintList(out);
        if (C.mode === '4') startQuad();
        else if (C.mode === 'map') startSplit();
        else playItem(0);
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

  /* ── ⑤ 영상 스트림(HLS) — 한 슬롯씩 관리한다 ────────────────────────── */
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
  function closeSlot(sl) {
    if (!sl) return;
    sl.dead = 1;
    try { if (sl.retry) { clearTimeout(sl.retry); sl.retry = 0; } } catch (eR) {}
    try { if (sl.hls) { sl.hls.destroy(); sl.hls = null; } } catch (e0) {}
    var v = sl.v;
    if (v) {
      v.onplaying = v.onwaiting = v.onerror = null;
      try { v.pause(); } catch (e1) {}
      try { v.removeAttribute('src'); v.load(); } catch (e2) {}
    }
  }
  function openSlot(v, it, opts) {
    var sl = { v: v, it: it, hls: null, dead: 0, retry: 0, opts: opts || {} };
    if (!v || !it) return sl;
    var stream = it.stream || (API + '/api/cctv/stream?url=' + encodeURIComponent(it.url || ''));
    try { v.pause(); } catch (e0) {}
    try { v.removeAttribute('src'); v.load(); } catch (e1) {}
    v.muted = true;
    function st(txt, cls) { if (!sl.dead && sl.opts.onstate) sl.opts.onstate(txt, cls); }
    v.onplaying = function () { st('', 'on'); };
    v.onwaiting = function () { st('다시 연결 중…', 'wait'); };
    v.onerror = function () { st('다시 연결 중…', 'err'); if (!sl.dead && sl.opts.onerr) sl.opts.onerr(sl); };
    if (it.kind && it.kind !== 'hls') {
      try { v.src = stream; var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
      return sl;
    }
    /* v670 — hls.js(MSE)가 되면 hls.js 먼저(PC·안드로이드에서 확실히 재생) ·
       MSE가 없는 아이폰 Safari만 브라우저 기본 HLS로 */
    loadHls(function () {
      if (sl.dead) return;
      if (!window.Hls || !Hls.isSupported()) {
        try { v.src = stream; var p3 = v.play(); if (p3 && p3.catch) p3.catch(function () {}); } catch (e4) {}
        return;
      }
      try {
        var h = new Hls({
          enableWorker: true, maxBufferLength: 24, backBufferLength: 16,
          liveSyncDurationCount: 4, liveMaxLatencyDurationCount: 14,
          manifestLoadingTimeOut: 12000, fragLoadingTimeOut: 20000
        });
        sl.hls = h;
        h.on(Hls.Events.MANIFEST_PARSED, function () { sl.parsed = 1; if (!sl.dead) { try { v.play(); } catch (e5) {} } });
        h.on(Hls.Events.ERROR, function (ev, d) {
          if (d) sl.lastErr = String(d.details || d.type || 'err');
          if (d && d.fatal && !sl.dead) { st('다시 연결 중…', 'err'); if (sl.opts.onerr) sl.opts.onerr(sl); }
        });
        h.attachMedia(v);
        h.loadSource(stream);
      } catch (e6) {
        try { v.src = stream; var p6 = v.play(); if (p6 && p6.catch) p6.catch(function () {}); } catch (e7) {}
      }
    });
    return sl;
  }
  function retrySlot(sl, fn) {
    if (!sl || sl.retry) return;
    sl.retry = setTimeout(function () {
      sl.retry = 0;
      if (sl.dead) return;
      fn();
    }, 5000);
  }

  /* ── ⑤-a 1화면 ───────────────────────────────────────────────────────── */
  function playItem(ix) {
    var it = C.items[ix]; if (!it) return;
    C.ix = ix;
    var v = $('rkc-v'); if (!v) return;
    closeSlot(C.slotOne);
    hideMsg();
    setState('연결 중… · ' + shortName(it.name));
    var nm = $('rkc-name'); if (nm) nm.textContent = it.name || '내 주변 도로 CCTV';
    paintDist();
    paintListOn();
    var vb = $('rkc-vbadge'); if (vb) vb.textContent = badgeName(it);
    C.slotOne = openSlot(v, it, {
      onstate: function (txt, cls) {
        if (cls === 'on') { setState('실시간 재생 중 · ' + shortName(it.name)); hideMsg(); }
        else if (cls === 'wait') setState(txt || '다시 연결 중…');
        else if (cls === 'err') {
          setState('영상 연결이 끊겼습니다 — 다시 연결 중…');
          retrySlot(C.slotOne, function () { if (C.open && C.mode === '1') playItem(C.ix); });
        }
      }
    });
    try { if (window.rkTVRemote && window.rkTVRemote.sync) window.rkTVRemote.sync(); } catch (eR) {}
  }

  /* ── ⑤-b 4분할 (2×2 균등 · 가까운 4곳 동시 재생) ─────────────────────── */
  function stopQuad() {
    try {
      for (var i = 0; i < C.quad.length; i++) {
        var q = C.quad[i];
        q.dead = 1;
        try { if (q.retry) { clearTimeout(q.retry); q.retry = 0; } } catch (eR) {}
        try { if (q.hls) { q.hls.destroy(); } } catch (e0) {}
        try {
          var v = q.video;
          if (v) { v.onplaying = v.onwaiting = v.onerror = null; v.pause(); v.removeAttribute('src'); v.load(); }
        } catch (e1) {}
      }
    } catch (e2) {}
    C.quad = [];
    var g = $('rkc-grid');
    if (g) { try { g.innerHTML = ''; } catch (e3) {} }
  }
  function quadTag(q, txt) {
    if (q && q.tag) q.tag.textContent = q.base + (txt ? ' · ' + txt : '');
  }
  function quadStream(q) {
    var it = q.item, v = q.video;
    if (!it || !v) return;
    var stream = it.stream || (API + '/api/cctv/stream?url=' + encodeURIComponent(it.url || ''));
    try { if (q.hls) { q.hls.destroy(); q.hls = null; } } catch (e0) {}
    try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e1) {}
    v.muted = true;
    v.onplaying = function () { if (!q.dead && C.open && C.mode === '4') quadTag(q, ''); };
    v.onwaiting = function () { if (!q.dead && C.open && C.mode === '4') quadTag(q, '연결 중…'); };
    v.onerror = function () { if (!q.dead && C.open) { quadTag(q, '다시 연결 중…'); quadRetry(q); } };
    if (it.kind && it.kind !== 'hls') {
      try { v.src = stream; var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
      return;
    }
    loadHls(function () {
      if (q.dead || !C.open || C.mode !== '4') return;
      if (!window.Hls || !Hls.isSupported()) {
        try { v.src = stream; var p3 = v.play(); if (p3 && p3.catch) p3.catch(function () {}); } catch (e4) {}
        return;
      }
      try {
        var h = new Hls({
          enableWorker: true, maxBufferLength: 24, backBufferLength: 16,
          liveSyncDurationCount: 4, liveMaxLatencyDurationCount: 14,
          manifestLoadingTimeOut: 12000, fragLoadingTimeOut: 20000
        });
        q.hls = h;
        h.on(Hls.Events.MANIFEST_PARSED, function () { if (!q.dead && C.open && C.mode === '4') { try { v.play(); } catch (e5) {} } });
        h.on(Hls.Events.ERROR, function (ev, d) {
          if (d && d.fatal && !q.dead && C.open) { quadTag(q, '다시 연결 중…'); quadRetry(q); }
        });
        h.attachMedia(v);
        h.loadSource(stream);
      } catch (e6) {
        try { v.src = stream; var p6 = v.play(); if (p6 && p6.catch) p6.catch(function () {}); } catch (e7) {}
      }
    });
  }
  function quadRetry(q) {
    if (!q || q.retry) return;
    q.retry = setTimeout(function () {
      q.retry = 0;
      if (q.dead || !C.open || C.mode !== '4') return;
      quadStream(q);
    }, 5000);
  }
  function startQuad() {
    var g = $('rkc-grid');
    if (!g) return;
    var list = (C.items || []).slice(0, 4);
    stopQuad();
    if (!list.length) return;
    hideMsg();
    setState('');
    var nm = $('rkc-name'); if (nm) nm.textContent = 'CCTV 4분할';
    paintDist();
    var html = '';
    for (var i = 0; i < list.length; i++) {
      var it = list[i];
      html += '<button type="button" class="rkc-tile" data-ix="' + i + '" aria-label="' + esc(shortName(it.name)) + ' — 1화면으로 보기">'
        + '<video playsinline muted autoplay preload="auto" aria-hidden="true"></video>'
        + '<span class="rkc-tag">' + esc(badgeName(it)) + '</span></button>';
    }
    g.innerHTML = html;
    var tiles = g.querySelectorAll('.rkc-tile');
    for (var k = 0; k < tiles.length; k++) {
      var tile = tiles[k];
      var q = {
        hls: null, video: tile.querySelector('video'), tag: tile.querySelector('.rkc-tag'), tile: tile,
        item: list[k], ix: k, base: badgeName(list[k]), dead: 0, retry: 0
      };
      C.quad.push(q);
      quadStream(q);
    }
  }

  /* ── 5-c 내위치+CCTV (지도 + 선택 CCTV 영상 2분할) ───────────────────── */
  function loadLeaflet(cb) {
    if (window.L && window.L.map) return cb(true);
    if (M.lstate === 2) return cb(false);
    if (M.lstate === 1) { M.lcbs.push(cb); return; }
    M.lstate = 1; M.lcbs = [cb];
    var done = 0;
    function fin(ok) {
      if (done) return; done = 1;
      M.lstate = ok ? 3 : 2;
      var arr = M.lcbs || []; M.lcbs = [];
      for (var i = 0; i < arr.length; i++) { try { arr[i](ok); } catch (e0) {} }
    }
    var css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.appendChild(css);
    var js = document.createElement('script');
    js.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    js.onload = function () { fin(!!(window.L && window.L.map)); };
    js.onerror = function () { fin(false); };
    document.head.appendChild(js);
    setTimeout(function () { if (!done) fin(!!(window.L && window.L.map)); }, 7000);
  }
  function inRing(lat, lng, ring) {
    var inside = false;
    for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      var yi = ring[i][0], xi = ring[i][1], yj = ring[j][0], xj = ring[j][1];
      if (((yi > lat) !== (yj > lat)) && (lng < (xj - xi) * (lat - yi) / ((yj - yi) || 1e-12) + xi)) inside = !inside;
    }
    return inside;
  }
  function applyWhere(j) {
    var loc = $('rkc-loc'); if (!loc) return;
    var parts = [];
    [j.city, j.gu, j.name].forEach(function (x) { x = String(x || '').trim(); if (x && parts.indexOf(x) < 0) parts.push(x); });
    if (!parts.length) { loc.hidden = true; return; }
    M.where = parts.join(' ');
    loc.hidden = false;
    loc.textContent = M.where;
  }
  function loadWhere(me) {
    var loc = $('rkc-loc');
    if (!loc || !me) return;
    var key = 'rkgeo:where:' + Number(me.lat).toFixed(3) + ',' + Number(me.lng).toFixed(3);
    try {
      var c = JSON.parse(localStorage.getItem(key) || 'null');
      if (c && c.ok && (Date.now() - c.ms) < 86400000) { applyWhere(c); return; }
    } catch (e0) {}
    fetch(GEO + '/api/geo/where?lat=' + Number(me.lat).toFixed(5) + '&lng=' + Number(me.lng).toFixed(5), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok) { j.ms = Date.now(); try { localStorage.setItem(key, JSON.stringify(j)); } catch (e2) {} applyWhere(j); loadBoundary(me); } })
      .catch(function () {});
  }
  function loadBoundary(me) {
    if (!me || !M.map || !window.L) return;
    var nm = M.where || '';
    var key = 'rkgeo:b:' + (nm || (Number(me.lat).toFixed(2) + ',' + Number(me.lng).toFixed(2)));
    function draw(j) {
      if (!j || !j.ok || !j.rings || !j.rings.length || !M.map || !window.L) return;
      var rings = j.rings.map(function (r) { return r.map(function (p) { return [p[0], p[1]]; }); });
      var hit = false;
      for (var i = 0; i < rings.length && !hit; i++) if (inRing(me.lat, me.lng, rings[i])) hit = true;
      if (!hit) return;
      try { if (M.bound) M.layers.area.removeLayer(M.bound); } catch (e0) {}
      try {
        M.bound = L.polygon(rings, { color: '#0ea5e9', weight: 2, opacity: .9, fillColor: '#38bdf8', fillOpacity: .1, interactive: false }).addTo(M.layers.area);
      } catch (e1) {}
    }
    try {
      var c = JSON.parse(localStorage.getItem(key) || 'null');
      if (c && c.ok && (Date.now() - c.ms) < 604800000) { draw(c); return; }
    } catch (e2) {}
    fetch(GEO + '/api/geo/boundary?lat=' + Number(me.lat).toFixed(5) + '&lng=' + Number(me.lng).toFixed(5) + (nm ? '&name=' + encodeURIComponent(nm.split(' ').pop()) : ''), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (j && j.ok) { j.ms = Date.now(); try { localStorage.setItem(key, JSON.stringify(j)); } catch (e3) {} } draw(j); })
      .catch(function () {});
  }

  function fitMap() {
    if (!M.map || !window.L) return;
    var pts = [];
    var me = C.geo;
    if (me && isFinite(me.lat)) pts.push([me.lat, me.lng]);
    for (var i = 0; i < C.items.length && i < 8; i++) {
      var c = C.items[i]; if (c && isFinite(c.lat) && isFinite(c.lng)) pts.push([+c.lat, +c.lng]);
    }
    if (!pts.length) return;
    var b = L.latLngBounds(pts);
    try { M.map.fitBounds(b, { padding: [18, 18], maxZoom: 15, animate: false }); } catch (e0) {}
  }

  function paintMapPins() {
    if (!M.map || !window.L) return;
    M.layers.cams.clearLayers();
    M.layers.me.clearLayers();
    M.marks = [];
    var me = C.geo;
    if (me && isFinite(me.lat) && isFinite(me.lng)) {
      var mi = L.divIcon({ className: 'rkc-mi-wrap', html: '<span class="rkc-mepin"><i></i></span>', iconSize: [30, 30], iconAnchor: [15, 15] });
      try { L.marker([me.lat, me.lng], { icon: mi, keyboard: false, interactive: false }).addTo(M.layers.me); } catch (e0) {}
    }
    for (var i = 0; i < C.items.length && i < 8; i++) {
      (function (ix, it) {
        if (!it || !isFinite(it.lat) || !isFinite(it.lng)) { M.marks.push(null); return; }
        var ic = L.divIcon({
          className: 'rkc-ci-wrap',
          html: '<span class="rkc-campin' + (ix === C.ix ? ' on' : '') + '">' + (ix + 1) + '</span>',
          iconSize: [26, 26], iconAnchor: [13, 13]
        });
        var mk = L.marker([+it.lat, +it.lng], { icon: ic, keyboard: false }).addTo(M.layers.cams);
        try { mk.bindTooltip(esc(shortName(it.name) + (distTxt(it.distKm) ? ' · ' + distTxt(it.distKm) : '')), { direction: 'top', offset: [0, -12] }); } catch (e1) {}
        mk.on('click', function (ev) {
          try { if (ev && ev.originalEvent) L.DomEvent.stopPropagation(ev.originalEvent); } catch (e2) {}
          selectFromMap(ix);
        });
        M.marks[ix] = mk;
      })(i, C.items[i]);
    }
  }
  function paintMapSel() {
    if (!M.map || !window.L) return;
    for (var i = 0; i < M.marks.length; i++) {
      var mk = M.marks[i]; if (!mk) continue;
      try {
        mk.setIcon(L.divIcon({
          className: 'rkc-ci-wrap',
          html: '<span class="rkc-campin' + (i === C.ix ? ' on' : '') + '">' + (i + 1) + '</span>',
          iconSize: [26, 26], iconAnchor: [13, 13]
        }));
      } catch (e0) {}
    }
  }
  function buildMap() {
    var host = $('rkc-map'); if (!host) return;
    var msg = $('rkc-mapmsg'); if (msg) msg.textContent = '지도를 불러오는 중…';
    loadLeaflet(function (ok) {
      if (!ok) { if (msg) msg.textContent = '지도를 불러오지 못했습니다 — CCTV 영상은 그대로 나옵니다'; return; }
      if (msg) msg.textContent = '';
      var me = C.geo;
      if (!me && C.items[0]) me = { lat: +C.items[0].lat, lng: +C.items[0].lng };
      if (!M.map) {
        try {
          M.map = L.map(host, { zoomControl: false, attributionControl: false, minZoom: 6, maxZoom: 18 })
            .setView([me ? me.lat : 36.4, me ? me.lng : 127.8], me ? 14 : 7);
          var tl = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 });
          tl.on('load', function () { M.tileOk = 1; });
          tl.on('tileerror', function () {});
          tl.addTo(M.map);
          M.layers = { area: L.layerGroup().addTo(M.map), cams: L.layerGroup().addTo(M.map), me: L.layerGroup().addTo(M.map) };
        } catch (e0) { if (msg) msg.textContent = '지도를 열지 못했습니다'; return; }
      }
      paintMapPins();
      setTimeout(function () {
        try { M.map.invalidateSize(); } catch (e1) {}
        fitMap();
        setTimeout(function () { try { M.map.invalidateSize(); } catch (e2) {} }, 260);
      }, 140);
      loadWhere(me);
      setTimeout(function () { loadBoundary(me); }, 900);
    });
  }
  function startSplit() {
    var box = $('rkc-split'); if (!box) return;
    if (!C.items.length) return;
    if (C.ix < 0 || C.ix >= C.items.length) C.ix = 0;
    box.hidden = false;
    playSplit(C.ix);
    buildMap();
  }
  function stopSplit() {
    closeSlot(C.slotSplit); C.slotSplit = null;
    var box = $('rkc-split'); if (box) box.hidden = true;
  }
  function playSplit(ix) {
    var it = C.items[ix]; if (!it) return;
    C.ix = ix;
    var v = $('rkc-sv'); if (!v) return;
    closeSlot(C.slotSplit);
    var nm = $('rkc-name'); if (nm) nm.textContent = it.name || '내 주변 도로 CCTV';
    paintDist();
    paintListOn();
    var sb = $('rkc-sbadge'); if (sb) sb.textContent = badgeName(it);
    var ss = $('rkc-sstate');
    if (ss) { ss.textContent = '연결 중…'; ss.hidden = false; }
    C.slotSplit = openSlot(v, it, {
      onstate: function (txt, cls) {
        if (!ss) return;
        if (cls === 'on') ss.hidden = true;
        else { ss.textContent = '다시 연결 중…'; ss.hidden = false; }
        if (cls === 'err') retrySlot(C.slotSplit, function () { if (C.open && C.mode === 'map') playSplit(C.ix); });
      }
    });
    paintMapSel();
  }
  /* 지도 위 CCTV 핀 톡 → 그 CCTV를 모니터 안 1화면으로 확대 */
  function selectFromMap(ix) {
    if (!C.items[ix]) return;
    C.ix = ix;
    setMode('1');
  }

  /* ── ⑤-d 모드: 1화면 / 4분할 / 내위치+CCTV ───────────────────────────── */
  function paintMode() {
    var p = $('rk-cctv'); if (!p) return;
    var m = C.mode;
    p.classList.toggle('rkc-one', m === '1');
    p.classList.toggle('rkc-quad', m === '4');
    p.classList.toggle('rkc-split', m === 'map');
    var cur = m === '1' ? 'rkc-v1' : (m === '4' ? 'rkc-v4' : 'rkc-vm');
    ['rkc-v1', 'rkc-v4', 'rkc-vm'].forEach(function (id) {
      var b = $(id); if (!b) return;
      var on = (id === cur);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var grid = $('rkc-grid'); if (grid) grid.hidden = (m !== '4');
    var split = $('rkc-split'); if (split) split.hidden = (m !== 'map');
    var z = $('rkc-zoom'); if (z) z.hidden = (m !== '1');
  }
  function setMode(m) {
    m = (m === '4' || m === 4) ? '4' : ((m === 'map' || m === 'split') ? 'map' : '1');
    if (C.mode === m) { paintMode(); return; }
    C.mode = m;
    paintMode();
    if (!C.open) return;
    if (m === '4') {
      closeSlot(C.slotOne); C.slotOne = null; stopSplit(); zReset();
      if (C.items.length) startQuad(); else load(false);
    } else if (m === 'map') {
      stopQuad(); closeSlot(C.slotOne); C.slotOne = null; zReset();
      if (C.items.length) startSplit(); else load(false);
    } else {
      stopQuad(); stopSplit(); zReset();
      if (C.items.length) playItem(C.ix >= 0 ? C.ix : 0); else load(false);
    }
  }

  /* ── ⑤-e 영상 확대(1×~3×) · 드래그(팬) · 핀치 줌 — 1화면·전면화면 공통 ── */
  function zApply(anim) {
    var v = $('rkc-v'), host = $('rkc-stage');
    if (!v || !host) return;
    if (Z.z <= 1.001) { Z.z = 1; Z.tx = 0; Z.ty = 0; }
    var r = host.getBoundingClientRect();
    var mx = Math.max(0, (Z.z - 1) / 2 * r.width), my = Math.max(0, (Z.z - 1) / 2 * r.height);
    Z.tx = Math.max(-mx, Math.min(mx, Z.tx));
    Z.ty = Math.max(-my, Math.min(my, Z.ty));
    v.style.transition = anim ? 'transform .14s ease' : 'none';
    v.style.transform = (Z.z === 1) ? '' : ('translate(' + Z.tx.toFixed(1) + 'px,' + Z.ty.toFixed(1) + 'px) scale(' + Z.z.toFixed(3) + ')');
    var c = $('rkc-zoom');
    if (c) {
      var rb = c.querySelector('[data-z="reset"]');
      var lbl = Math.round(Z.z * 10) / 10 + '×';
      if (rb) { rb.textContent = lbl; rb.setAttribute('aria-label', '배율 초기화 — 지금 ' + lbl); }
      c.classList.toggle('zoomed', Z.z > 1.001);
    }
  }
  function zSet(nz, ax, ay) {
    nz = Math.max(1, Math.min(ZMAX, Math.round(nz * 100) / 100));
    if (nz === Z.z) { zApply(true); return; }
    if (ax != null && ay != null) {
      var k = nz / Z.z;
      Z.tx = ax - (ax - Z.tx) * k;
      Z.ty = ay - (ay - Z.ty) * k;
    }
    Z.z = nz;
    if (nz <= 1.001) { Z.z = 1; Z.tx = 0; Z.ty = 0; }
    zApply(true);
  }
  function zReset() { Z.z = 1; Z.tx = 0; Z.ty = 0; Z.ptrs = {}; Z.drag = null; Z.pinch = null; zApply(false); }

  function bindZoom() {
    var host = $('rkc-stage'); if (!host || host.__rkz) return; host.__rkz = 1;
    var ctl = $('rkc-zoom');
    if (ctl) ctl.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      var k = b.getAttribute('data-z');
      if (k === 'in') zSet(Z.z + 0.5);
      else if (k === 'out') zSet(Z.z - 0.5);
      else zReset();
    });
    host.addEventListener('pointerdown', function (ev) {
      if (C.mode !== '1') return;
      if (ev.target && ev.target.closest && ev.target.closest('.rkc-zoom, .rkt-cctv-msg, .rkt-cctv-state, .rkc-vbadge')) return;
      Z.ptrs[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
      var ids = Object.keys(Z.ptrs);
      if (ids.length === 1) {
        Z.drag = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, tx: Z.tx, ty: Z.ty };
        if (Z.z > 1.001) { try { host.setPointerCapture(ev.pointerId); } catch (e0) {} }
      } else if (ids.length === 2) {
        var a = Z.ptrs[ids[0]], b2 = Z.ptrs[ids[1]];
        Z.pinch = { d: Math.hypot(a.x - b2.x, a.y - b2.y) || 1, z: Z.z };
        Z.drag = null;
      }
    });
    host.addEventListener('pointermove', function (ev) {
      if (C.mode !== '1') return;
      var p = Z.ptrs[ev.pointerId]; if (!p) return;
      p.x = ev.clientX; p.y = ev.clientY;
      var ids = Object.keys(Z.ptrs);
      if (Z.pinch && ids.length >= 2) {
        var a = Z.ptrs[ids[0]], b2 = Z.ptrs[ids[1]];
        var d = Math.hypot(a.x - b2.x, a.y - b2.y);
        var r = host.getBoundingClientRect();
        var cx = ((a.x + b2.x) / 2) - (r.left + r.width / 2), cy = ((a.y + b2.y) / 2) - (r.top + r.height / 2);
        zSet(Z.pinch.z * (d / Z.pinch.d), cx, cy);
        Z.gestureAt = Date.now();
        if (ev.cancelable) { try { ev.preventDefault(); } catch (e1) {} }
        return;
      }
      if (Z.drag && Z.drag.id === ev.pointerId && Z.z > 1.001) {
        var dx = ev.clientX - Z.drag.x, dy = ev.clientY - Z.drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 4) Z.gestureAt = Date.now();
        Z.tx = Z.drag.tx + dx; Z.ty = Z.drag.ty + dy;
        zApply(false);
        if (ev.cancelable) { try { ev.preventDefault(); } catch (e2) {} }
      }
    });
    function end(ev) {
      if (!Z.ptrs[ev.pointerId]) return;
      delete Z.ptrs[ev.pointerId];
      var ids = Object.keys(Z.ptrs);
      if (ids.length < 2 && Z.pinch) { Z.pinch = null; Z.gestureAt = Date.now(); }
      if (ids.length === 0) Z.drag = null;
      else if (ids.length === 1 && Z.drag) { Z.drag = { id: +ids[0], x: Z.ptrs[ids[0]].x, y: Z.ptrs[ids[0]].y, tx: Z.tx, ty: Z.ty }; }
    }
    host.addEventListener('pointerup', end);
    host.addEventListener('pointercancel', end);
    host.addEventListener('wheel', function (ev) {
      if (C.mode !== '1') return;
      if (ev.target && ev.target.closest && ev.target.closest('.rkc-zoom')) return;
      ev.preventDefault();
      var r = host.getBoundingClientRect();
      zSet(Z.z + (ev.deltaY < 0 ? 0.25 : -0.25), ev.clientX - (r.left + r.width / 2), ev.clientY - (r.top + r.height / 2));
    }, { passive: false });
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
      if (C.items.length) {
        if (C.mode === '4') {
          var need = !C.quad.length;
          for (var qi = 0; !need && qi < C.quad.length; qi++) { if (!C.quad[qi].video || C.quad[qi].video.paused) need = true; }
          if (need) startQuad();
        } else if (C.mode === 'map') {
          if (!C.slotSplit || !C.slotSplit.v || C.slotSplit.v.paused) playSplit(C.ix >= 0 ? C.ix : 0);
          try { if (M.map) { M.map.invalidateSize(); } } catch (eIm) {}
        } else {
          var pv = $('rkc-v');
          if (!pv || pv.paused) playItem(C.ix >= 0 ? C.ix : 0);
        }
      } else load(false);
      return true;
    }
    C.open = 1;
    p.hidden = false;
    void p.offsetWidth;
    p.classList.add('on');
    paintMode();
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
    stopEverything();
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
    setMode: setMode,
    state: function () {
      var v = $('rkc-v');
      var tiles = [];
      for (var i = 0; i < C.quad.length; i++) {
        var q = C.quad[i];
        tiles.push({ ix: q.ix, base: q.base, tag: q.tag ? q.tag.textContent : '',
          paused: q.video ? !!q.video.paused : null, w: q.video ? q.video.videoWidth : 0, h: q.video ? q.video.videoHeight : 0 });
      }
      return {
        open: !!C.open, pending: !!C.pending, n: C.items.length, ix: C.ix, mode: C.mode,
        quad: tiles,
        name: C.items[C.ix] ? C.items[C.ix].name : '',
        distKm: C.items[C.ix] ? C.items[C.ix].distKm : null,
        names: C.items.map(function (x) { return x.name; }),
        badge: ($('rkc-vbadge') || {}).textContent || '',
        sbadge: ($('rkc-sbadge') || {}).textContent || '',
        msg: ($('rkc-msg') && !$('rkc-msg').hidden) ? ($('rkc-msg-b') || {}).textContent || '' : '',
        sub: ($('rkc-msg') && !$('rkc-msg').hidden) ? ($('rkc-msg-s') || {}).textContent || '' : '',
        state: ($('rkc-state') || {}).textContent || '',
        zoom: { z: Z.z, tx: Math.round(Z.tx), ty: Math.round(Z.ty), ctl: !!$('rkc-zoom'), hidden: !!($('rkc-zoom') || {}).hidden },
        slotOne: C.slotOne ? { parsed: C.slotOne.parsed || 0, err: C.slotOne.lastErr || '', dead: C.slotOne.dead || 0 } : null,
        map: M.map ? {
          zoom: M.map.getZoom(), lat: M.map.getCenter().lat, lng: M.map.getCenter().lng,
          pins: M.marks.filter(function (x) { return !!x; }).length, where: M.where || ($('rkc-loc') || {}).textContent || '',
          tile: M.tileOk, loc: !($('rkc-loc') || {}).hidden
        } : null,
        video: v ? { paused: v.paused, muted: v.muted, rs: v.readyState, vw: v.videoWidth, vh: v.videoHeight, ct: v.currentTime, src: (v.currentSrc || v.getAttribute('src') || '').slice(0, 60) } : null,
        splitVideo: (function () { var sv = $('rkc-sv'); return sv ? { paused: sv.paused, rs: sv.readyState, vw: sv.videoWidth, vh: sv.videoHeight, ct: sv.currentTime } : null; })(),
        geo: C.geo ? { lat: C.geo.lat, lng: C.geo.lng } : null,
        chip: !!document.querySelector('#rk-tv611 .rkt-ch[data-ch="cctv"]')
      };
    }
  };
})();
