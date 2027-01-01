/* ══════════════════════════════════════════════════════════════════════════════
   rk-v842.js — v842 로컬 미리보기 (커밋·푸시·실서버 배포 금지 · worker.js 무수정)
     ② 톡방 레키 프로필 — 원(프레임 .rk842-avring) 그대로 + 투명 레키 몸체(원 밖 빼꼼)
     ③ 경로·지도 — 실패 시 출발지·도착지 입력 칸 + [현위치] · 상단 1줄 견적 요약(하단 HUD 대신)
     ④ 도로 CCTV — /api/cctv 타임아웃(25초 · v891 118번: 15→25초, 워커 캐시 없는 격자 실조회 20~24초 성공 반영)·로딩/오류 안내 분리 · 검색창 placeholder ·
        하단 홈 라인 아이콘 · 녹화 중인 칸 빨간 테두리 + ● REC mm:ss · 녹화 종료 배너
        [녹화 검색에서 바로 보기]
     ⑤ 사용설명서 — «전화걸기는 별도 허용 없이 바로 사용» 1줄 · [내 연락처 불러오기(.vcf)] ·
        갤럭시 3줄 내보내기 안내 · 권한 미허용 시 [권한 한 번에 확인] 발광(셋 다 허용되면 자동 정지)
   검증용: window.__rk842.state() · cctv() · perm() · quote() · rec · routeForm
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk842) return;
  var V = '842';
  var AV_PNG = 'assets/rekki-mascot/rekki_hair_official.webp';
  var HOME_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3.6 10.4 12 3.7l8.4 6.7"/><path d="M5.6 9.4V20h12.8V9.4"/><path d="M10 20v-5.2h4V20"/></svg>';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function htmlEl() { return document.documentElement; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  var S = {
    ticks: 0, avRings: 0, avStatic: 0,
    quote: null, routeForm: 0, routeSatHide: 0,
    cctv: { loads: 0, ok: 0, timeout: 0, errors: 0, empty: 0, rewritten: 0 },
    rec: { ms: 0 },
    perm: { camera: 'prompt', mic: 'prompt', location: 'prompt', all: false, glow: false, at: 0 },
    manual: { injected: 0, vcf: 0, gal: 0 },
    recBanner: 0
  };

  /* ══════════════════════════════════════════════════════════════════════════
     ② 톡방 레키 프로필 — 원 밖으로 빼꼼
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureAvatarPeek() {
    var box = id('bubbles'); if (!box) return;
    var rows = qa('.tr-msg.ai', box);
    for (var i = 0; i < rows.length; i++) {
      var row = rows[i];
      if (!row.querySelector(':scope > .rk842-avring')) {
        var ring = document.createElement('span');
        ring.className = 'rk842-avring'; ring.setAttribute('aria-hidden', 'true');
        row.insertBefore(ring, row.firstChild);
        S.avRings++;
      }
      var av = row.querySelector(':scope > .tr-av');
      if (av && av.tagName === 'IMG') {
        var src = String(av.getAttribute('src') || '');
        if (src.indexOf('rk-alpha-') < 0) { av.src = AV_PNG; S.avStatic++; }
      }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ③ 경로·지도 — 상단 1줄 견적 요약 · 실패 시 입력 칸 · [일반|위성] 조건부
     ══════════════════════════════════════════════════════════════════════════ */
  function quoteFromLastAi() {
    var rows = qa('#bubbles .tr-msg.ai');
    for (var i = rows.length - 1; i >= 0; i--) {
      var bub = rows[i].querySelector('.tr-bub');
      var tx = bub ? String(bub.textContent || '') : '';
      if (!tx.replace(/\s+/g, '')) continue;   /* 「레키가 생각 중」 점 말풍선 등 건너뜀 */
      var mt = tx.match(/합계\s*:\s*([0-9][0-9,]*)\s*원/);
      var mk = tx.match(/([0-9]+(?:\.[0-9]+)?)\s*km/);
      var mu = tx.match(/([^\n]+?)\s*→\s*([^\n·]+?)\s*·\s*([0-9]+(?:\.[0-9]+)?)\s*km/);
      if (mt && mk && /견인요금\s*:/.test(tx)) {
        return { from: mu ? mu[1].trim() : '', to: mu ? mu[2].trim() : '', km: mk[1], total: mt[1].replace(/,/g, '') };
      }
      return null;   /* 최신 AI 말풍선이 견적이 아니면 표시 안 함 */
    }
    return null;
  }
  function ensureQuoteTop(view) {
    if (!view) return null;
    var el = id('rk842QTop');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rk842QTop'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      el.innerHTML = '<span class="rk842-qt-route" id="rk842QTopRoute"></span><span class="rk842-qt-note">채팅창에 안내해 드렸어요</span>';
      var sum = id('routeSum');
      if (sum && sum.parentNode === view) view.insertBefore(el, sum); else view.appendChild(el);
    }
    return el;
  }
  function syncRoute() {
    var t = T(); var st = (t && t.state) || {};
    var view = q('.tr-view-route.is-on') || q('.tr-view-route');
    if (st.view !== 'route') {
      htmlEl().classList.remove('rk842-routeq', 'rk842-routeform');
      return;
    }
    if (!view) return;
    /* [일반|위성] — 실제 지도 타일이 그려졌을 때만 */
    var map = id('routeMap');
    var hasMap = !!(map && map.querySelector('img.tr-tile, .leaflet-tile, .tr-map-inner img, canvas'));
    var tog = id('rk827MapLayer');
    if (tog) {
      var hide = !hasMap;
      if (tog.getAttribute('data-rk842-hide') !== (hide ? '1' : '0')) {
        tog.setAttribute('data-rk842-hide', hide ? '1' : '0');
        tog.style.display = hide ? 'none' : '';
        if (hide) S.routeSatHide++;
      }
    }
    /* 상단 1줄 견적 요약 (하단 HUD 대신) */
    var qi = quoteFromLastAi();
    var showQ = !!(qi && st.route && (st.route.km != null));
    if (showQ) {
      var el = ensureQuoteTop(view);
      if (el) {
        var oN = qi.from || (st.route.o && st.route.o.name) || '';
        var dN = qi.to || (st.route.d && st.route.d.name) || '';
        var rEl = el.querySelector('#rk842QTopRoute');
        if (rEl) {
          var fillSum = function (o, d) {
            rEl.innerHTML = (o && d ? esc(o + ' → ' + d + ' · ') : '') + esc(qi.km + 'km · 합계 ') + '<b>' + esc(Number(qi.total).toLocaleString('ko-KR') + '원') + '</b>';
          };
          fillSum(oN, dN);
          /* 한 줄에 다 안 들어가면 «시흥시 물왕동 → 군포시 부곡동» 을 «물왕동 → 부곡동» 으로 줄여 합계까지 보이게 */
          try {
            if (rEl.scrollWidth > rEl.clientWidth + 1 && oN && dN) {
              var shortOf = function (x) { var p = String(x).split(/\s+/); return p.length > 1 ? p[p.length - 1] : x; };
              fillSum(shortOf(oN), shortOf(dN));
            }
          } catch (eQt) {}
        }
        S.quote = { from: oN, to: dN, km: qi.km, total: qi.total, at: now() };
      }
      htmlEl().classList.add('rk842-routeq');
    } else {
      htmlEl().classList.remove('rk842-routeq');
      S.quote = null;
    }
    /* 위치 못 찾음 — 빈 화면 대신 출발지·도착지 입력 칸 + [현위치] */
    var F = st.routeFail;
    var showForm = !!(F && F.error === 'geocode' && !F.found && !st.route);
    var form = id('rk842RouteForm');
    if (showForm) {
      if (!form) { form = buildRouteForm(view); S.routeForm++; }
      var lp = st.lastRouteParsed || {};
      var fi = id('rk842RouteFrom'), ti = id('rk842RouteTo');
      if (fi && !fi.value) fi.value = String(lp.from || '').replace(/^현재 위치$/, '');
      if (ti && !ti.value) ti.value = String(lp.to || '');
      htmlEl().classList.add('rk842-routeform');
    } else {
      htmlEl().classList.remove('rk842-routeform');
    }
  }
  function buildRouteForm(view) {
    var f = document.createElement('form');
    f.id = 'rk842RouteForm'; f.className = 'rk842-routeform'; f.setAttribute('autocomplete', 'off');
    f.setAttribute('aria-label', '경로 다시 찾기 — 출발지·도착지 입력');
    f.innerHTML = ''
      + '<div class="rk842-rf-hd"><b>출발지·도착지를 다시 확인해 주세요</b><span>지명을 직접 고치거나 [현위치]를 눌러 다시 찾아보세요</span></div>'
      + '<label class="rk842-rf-row"><span>출발</span><input id="rk842RouteFrom" type="text" inputmode="text" enterkeyhint="next" placeholder="예) 서울 강남구 역삼동" aria-label="출발지"><button type="button" class="rk842-rf-here" id="rk842RouteHere" aria-label="출발지를 현재 위치로">📍 현위치</button></label>'
      + '<label class="rk842-rf-row"><span>도착</span><input id="rk842RouteTo" type="text" inputmode="text" enterkeyhint="search" placeholder="예) 서울 서초구 서초동" aria-label="도착지"></label>'
      + '<button type="submit" class="rk842-rf-go" id="rk842RouteGo">경로 찾기</button>';
    f.addEventListener('submit', function (e) {
      try { e.preventDefault(); } catch (e0) {}
      submitRouteForm();
    });
    f.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#rk842RouteHere')) {
        try { e.preventDefault(); } catch (e1) {}
        var fi = id('rk842RouteFrom');
        if (fi) { fi.value = '현재 위치'; fi.focus(); }
        try { window.__rk842RouteHere = { at: now() }; } catch (e2) {}
      }
    });
    var sum = id('routeSum');
    if (sum && sum.parentNode === view) view.insertBefore(f, sum); else view.appendChild(f);
    return f;
  }
  function submitRouteForm() {
    var fi = id('rk842RouteFrom'), ti = id('rk842RouteTo');
    var from = fi ? String(fi.value || '').trim() : '', to = ti ? String(ti.value || '').trim() : '';
    var t = T();
    if (!to) { if (ti) ti.focus(); return false; }
    if (!from) from = '현재 위치';
    try { window.__rk842RouteSubmit = { from: from, to: to, at: now() }; } catch (e0) {}
    if (t && typeof t.runRouteFromText === 'function') { t.runRouteFromText(from + '에서 ' + to + '까지'); return true; }
    return false;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ④ 도로 CCTV — 타임아웃 · 로딩/오류 안내 분리 · REC · 검색창/홈 아이콘
     ══════════════════════════════════════════════════════════════════════════ */
  var CCT = { status: 'idle', startedAt: 0, doneAt: 0, n: 0, timeout: false, lastUrl: '', timeoutMs: 25000, emptyStreak: 0, lastAct: '', stopped: false };
  function installLoadHook() {
    if (window.__rk842LoadHook || typeof window.rkCctvLoad !== 'function') return;
    var orig = window.rkCctvLoad;
    window.rkCctvLoad = function (o) {
      o = o || {};
      var manual = !!o.restart && !o.retry && !o.autoRetry && !o.silent;
      if (manual) { CCT.stopped = false; if (CCT.emptyStreak >= 3) CCT.emptyStreak = 0; }
      if (CCT.stopped && !manual) return undefined;
      return orig.apply(this, arguments);
    };
    window.__rk842LoadHook = 1;
  }
  function installCctvObserver() {
    if (window.__rk842CctvObs) return;
    var sh = id('cctv-sheet'); if (!sh || !window.MutationObserver) return;
    var pend = 0;
    var mo = new MutationObserver(function () { if (pend) return; pend = setTimeout(function () { pend = 0; try { syncCctv(); } catch (e0) {} }, 40); });
    mo.observe(sh, { childList: true, subtree: true, characterData: true });
    window.__rk842CctvObs = mo;
  }
  function synthJson(obj) {
    try { return new Response(JSON.stringify(obj), { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' } }); }
    catch (e) { return null; }
  }
  function installCctvFetch() {
    if (!window.fetch || window.fetch.__rk842) return;
    var prev = window.fetch.bind(window);
    var wrapped = function (input, init) {
      var url = '';
      try { url = (typeof input === 'string') ? input : ((input && input.url) || ''); } catch (e0) {}
      if (url.indexOf('/api/cctv?') < 0 || url.indexOf('/api/cctv/stream') >= 0) return prev(input, init);
      S.cctv.loads++;
      CCT.status = 'loading'; CCT.startedAt = now(); CCT.doneAt = 0; CCT.timeout = false; CCT.n = 0; CCT.lastUrl = url.slice(0, 180);
      var settled = false, timer = 0, ctl = null;
      try { if (typeof AbortController === 'function') ctl = new AbortController(); } catch (e1) {}
      var o = init ? Object.assign({}, init) : {};
      if (ctl && !o.signal) o.signal = ctl.signal;
      return new Promise(function (resolve) {
        function finish(resp, status, n) {
          if (settled) return; settled = true;
          if (timer) { try { clearTimeout(timer); } catch (e2) {} timer = 0; }
          CCT.status = status; CCT.doneAt = now(); CCT.n = n || 0;
          if (status === 'ok') { S.cctv.ok++; CCT.emptyStreak = 0; }
          else if (status === 'timeout') { S.cctv.timeout++; CCT.timeout = true; }
          else if (status === 'empty') { S.cctv.empty++; CCT.emptyStreak++; }
          else if (status === 'error' || status === 'needloc') { S.cctv.errors++; }
          resolve(resp || synthJson({ ok: false, items: [], timeout: true, rk842: 'timeout' }));
        }
        timer = setTimeout(function () {
          try { if (ctl) ctl.abort(); } catch (e3) {}
          finish(synthJson({ ok: false, items: [], timeout: true, delayed: true, rk842: 'timeout' }), 'timeout', 0);
        }, CCT.timeoutMs);
        var p;
        try { p = prev(input, o); } catch (e4) { finish(synthJson({ ok: false, items: [], delayed: true, rk842: 'error' }), 'error', 0); return; }
        Promise.resolve(p).then(function (resp) {
          if (!resp) { finish(synthJson({ ok: false, items: [], delayed: true, rk842: 'error' }), 'error', 0); return; }
          if (resp.ok === false) { finish(resp, 'error', 0); return; }
          try {
            if (resp.clone && resp.clone().json) {
              resp.clone().json().then(function (j) {
                var n = (j && j.items && j.items.length) || 0;
                var stt = 'ok';
                if (j && j.ok && n) stt = 'ok';
                else if (j && (j.needLoc || j.rk829 === 'need-loc')) stt = 'needloc';
                else if (j && (j.timeout || j.rk842 === 'timeout')) stt = 'timeout';
                else if (j && j.ok) stt = 'empty';
                else stt = 'error';
                finish(resp, stt, n);
              }, function () { finish(resp, 'ok', 0); });
              return;
            }
          } catch (e5) {}
          finish(resp, 'ok', 0);
        }, function (err) {
          var ab = !!(err && (err.name === 'AbortError' || /abort/i.test(String(err && err.message))));
          finish(synthJson({ ok: false, items: [], timeout: ab, delayed: true, rk842: ab ? 'timeout' : 'error' }), ab ? 'timeout' : 'error', 0);
        });
      });
    };
    wrapped.__rk842 = 1;
    try { window.fetch = wrapped; } catch (e6) {}
  }

  function ensureCctvPaint() {
    var inp = id('cctv-q');
    if (inp && !inp.getAttribute('placeholder')) inp.setAttribute('placeholder', '예) 세류사거리 · 매송IC');
    var hb = q('#cctv-bnav .cnvb.home .cnvb-ic');
    if (hb && !hb.querySelector('svg')) { hb.innerHTML = HOME_SVG; S.cctv.homeIcon = 1; }
  }
  function cctvMsg() {
    var n = (window.rkCctv && window.rkCctv.items) ? window.rkCctv.items.length : 0;
    var age = CCT.startedAt ? (now() - CCT.startedAt) : 0;
    var pending = (CCT.status === 'loading' && age < CCT.timeoutMs + 700) || (!CCT.doneAt && CCT.startedAt && age < CCT.timeoutMs + 700);
    if (n > 0) return { kind: 'ready', n: n };
    if (CCT.status === 'timeout' || (CCT.startedAt && !CCT.doneAt && age >= CCT.timeoutMs + 700)) return { kind: 'timeout', n: 0 };
    if (CCT.status === 'needloc') return { kind: 'needloc', n: 0 };
    if (CCT.status === 'error') return { kind: 'error', n: 0 };
    if (CCT.status === 'empty' && CCT.emptyStreak >= 3) {
      /* 자동 재시도 3회 넘게 빈 목록 — 무한 루프 멈추고 정직 안내 */
      CCT.stopped = true;
      try { if (window.rkCctv && window.rkCctv._emptyRetryT) { clearTimeout(window.rkCctv._emptyRetryT); window.rkCctv._emptyRetryT = 0; } if (window.rkCctv) window.rkCctv._emptyRetry = 99; } catch (e0) {}
      return { kind: 'error', n: 0 };
    }
    if (CCT.status === 'empty') return { kind: 'loading', n: 0 };
    if (CCT.status === 'idle') return { kind: 'idle', n: 0 };
    return { kind: 'loading', n: 0 };
  }
  function syncCctv() {
    var sh = id('cctv-sheet');
    if (!sh || sh.hidden) return;
    ensureCctvPaint();
    var m = cctvMsg();
    var secs = Math.round(CCT.timeoutMs / 1000);
    var tileTxt = '', sumTxt = '', fbTxt = '', noteTxt = '', showAgain = true;
    if (m.kind === 'loading') {
      tileTxt = 'CCTV 목록 불러오는 중…';
      sumTxt = 'CCTV 목록 불러오는 중…';
      fbTxt = 'CCTV 목록을 불러오는 중이에요…';
      showAgain = false;
    } else if (m.kind === 'timeout') {
      tileTxt = 'CCTV 응답 지연 · 잠시 후 다시 찾기';
      sumTxt = 'CCTV 응답 지연';
      fbTxt = 'CCTV 서버 응답 지연(' + secs + '초 초과) — 잠시 후 [다시 찾기]';
      noteTxt = 'CCTV 서버 응답 시간 초과(' + secs + '초) — 잠시 뒤 [다시 찾기]를 눌러 주세요.';
    } else if (m.kind === 'needloc') {
      tileTxt = '위치 확인 필요 — [현위치]';
      sumTxt = '위치 확인 필요';
      fbTxt = '위치를 확인할 수 없어요 — [현위치]를 눌러 주세요';
      noteTxt = '위치 확인 필요 — [현위치]를 눌러 허용하거나 지역 이름(예: 수원)으로 검색해 주세요.';
    } else if (m.kind === 'error') {
      tileTxt = 'CCTV 목록을 받지 못했어요';
      sumTxt = 'CCTV 목록 오류';
      fbTxt = 'CCTV 목록을 받지 못했어요 — 잠시 후 [다시 찾기]';
      noteTxt = 'CCTV 목록을 받지 못했습니다 — 잠시 뒤 [다시 찾기]를 눌러 주세요.';
    } else if (m.kind === 'idle') {
      tileTxt = 'CCTV 목록 준비 중…'; sumTxt = 'CCTV 목록 준비 중…'; fbTxt = 'CCTV 영상 연결 준비 중…'; showAgain = false;
    }
    /* 칸 상태 문구 */
    qa('#cctv-sheet .rkc-rt-st').forEach(function (el) {
      var tx = String(el.textContent || '');
      if (tx.indexOf('CCTV 목록 다시 찾는 중') >= 0 || tx.indexOf('CCTV 목록 불러오는 중') >= 0 || tx.indexOf('CCTV 응답 지연') >= 0 || tx.indexOf('CCTV 목록을 받지') >= 0 || tx.indexOf('위치 확인 필요') >= 0) {
        if (tileTxt && tx !== tileTxt) { el.textContent = tileTxt; S.cctv.rewritten++; }
      }
    });
    /* 815h 합계 문구 */
    var sm = id('rk815hSum');
    if (sm && sm.textContent && sm.textContent.indexOf('반경') >= 0 && sm.textContent.indexOf('CCTV') >= 0) {
      var rk = (sm.textContent.match(/반경\s*([0-9]+)\s*km/) || [])[1] || '15';
      var want = (sumTxt || ('CCTV ' + m.n + '곳')) + ' · 반경 ' + rk + 'km';
      if (sm.textContent !== want) { sm.textContent = want; S.cctv.rewritten++; }
    }
    /* 폴백 상자 — 로딩/오류 문구 분리 (실제 스트림 오류일 때만 «실시간 영상이 지금은 어렵습니다») */
    var fb = q('#cctv-stage .cctv-pane1-fallback');
    if (fb) {
      var p = fb.querySelector('.rk813-fb-box p'), btn = fb.querySelector('.rk813-fb-again');
      var wantFb = (m.n > 0) ? '실시간 영상이 지금은 어렵습니다' : (fbTxt || '실시간 영상이 지금은 어렵습니다');
      if (p && p.textContent !== wantFb) { p.textContent = wantFb; S.cctv.rewritten++; }
      if (btn) btn.hidden = !showAgain;
    }
    /* 목록 안내줄 */
    var ln = id('cctv-listnote');
    if (ln && noteTxt) {
      var lt = String(ln.textContent || '');
      if (lt.indexOf('받지 못') >= 0 || lt.indexOf('응답 시간 초과') >= 0 || lt.indexOf('위치 확인') >= 0 || lt.indexOf('찾는 중') >= 0 || lt.indexOf('다시 찾는 중') >= 0) {
        if (lt !== noteTxt) { ln.textContent = noteTxt; S.cctv.rewritten++; }
      }
    }
  }
  function installRecHook() {
    if (window.__rk842RecHook) return true;
    if (typeof window.rkCctvRecFinish !== 'function') return false;
    var orig = window.rkCctvRecFinish;
    window.rkCctvRecFinish = function () {
      var had = !!(window.rkCctv && window.rkCctv.recChunks && window.rkCctv.recChunks.length);
      var r = orig.apply(this, arguments);
      try { if (had) showRecDone(); } catch (e0) {}
      return r;
    };
    window.__rk842RecHook = 1;
    return true;
  }
  function fmtRec(ms) {
    var t = Math.max(0, Math.floor(ms / 1000)), m = Math.floor(t / 60), s = t % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }
  function recBadge(main) {
    var b = document.createElement('span');
    b.className = 'rk842-rec' + (main ? ' rk842-rec-main' : '');
    b.setAttribute('aria-hidden', 'true');
    b.innerHTML = '<i></i><b>REC</b><em>00:00</em>';
    return b;
  }
  function clearRecMarks() {
    qa('.rk842-rec').forEach(function (b) { try { b.parentNode.removeChild(b); } catch (e0) {} });
    qa('.rk842-rec-on').forEach(function (el) { el.classList.remove('rk842-rec-on'); });
  }
  function syncRec() {
    var sh = id('cctv-sheet');
    var C = window.rkCctv || null;
    var rec = !!(C && C.rec);
    if (!rec) { if (S.rec.ms) { clearRecMarks(); S.rec.ms = 0; } return; }
    var ms = Math.max(0, now() - (C.recAt || now()));
    S.rec.ms = ms;
    var tgt = null;
    try { if (typeof window.rkCctvFocusItem === 'function') tgt = window.rkCctvFocusItem(); } catch (e1) {}
    if (!tgt) tgt = (C.focus === 1 ? C.sel2 : C.sel) || C.sel || C.sel2;
    var nm = tgt ? String(tgt.name || '') : '';
    var short = nm.replace(/^\[[^\]]*\]\s*/, '').replace(/_/g, ' ').trim();
    var slot = 0; try { slot = (typeof window.rkCctvFocusSlot === 'function') ? window.rkCctvFocusSlot() : (C.focus === 1 ? 1 : 0); } catch (e2) { slot = C.focus === 1 ? 1 : 0; }
    /* 4+1 칸(1~4번) 중 녹화 중인 카메라 표시 */
    var cells = qa('#cctv-sheet .rkc-rt');
    var marked = 0;
    for (var i = 0; i < cells.length; i++) {
      var el = cells[i];
      var cn = String((el.querySelector('.rkc-rt-nm') || {}).textContent || '').trim();
      var hit = !!(short && cn && cn === short);
      if (hit) { marked++; el.classList.add('rk842-rec-on'); }
      else el.classList.remove('rk842-rec-on');
      var b = el.querySelector('.rk842-rec');
      if (hit) {
        if (!b) { b = recBadge(false); el.appendChild(b); }
        var em = b.querySelector('em'); if (em) em.textContent = fmtRec(ms);
      } else if (b && b.parentNode) { b.parentNode.removeChild(b); }
    }
    /* 큰 창(1번 창 / 2번 창) — 녹화 중인 창에 표시 */
    var stages = [id('cctv-stage'), id('cctv-stage2')];
    for (var k = 0; k < stages.length; k++) {
      var stg = stages[k]; if (!stg) continue;
      var on = (k === slot) && (marked === 0 || k === 1);
      /* 2창 모드가 아니면 stage2 는 숨김 상태 → 표시하지 않는다 */
      if (on && k === 1) { try { if (stg.offsetParent === null) on = false; } catch (e3) {} }
      stg.classList.toggle('rk842-rec-on', !!on);
      var sb = stg.querySelector('.rk842-rec');
      if (on) {
        if (!sb) { sb = recBadge(true); stg.appendChild(sb); }
        var se = sb.querySelector('em'); if (se) se.textContent = fmtRec(ms);
      } else if (sb && sb.parentNode) { sb.parentNode.removeChild(sb); }
    }
  }
  function showRecDone() {
    var d = id('rk842RecDone');
    if (!d) {
      d = document.createElement('div');
      d.id = 'rk842RecDone'; d.setAttribute('role', 'status'); d.setAttribute('aria-live', 'polite');
      d.innerHTML = '<span class="rk842-rd-tx">녹화 저장 완료 · 폰 <b>다운로드(Download)</b> 폴더에 있어요</span>'
        + '<button type="button" class="rk842-rd-go" id="rk842RecGo">녹화 검색에서 바로 보기</button>'
        + '<button type="button" class="rk842-rd-x" id="rk842RecX" aria-label="녹화 저장 안내 닫기">✕</button>';
      d.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('#rk842RecGo')) {
          try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
          hideRecDone();
          try {
            var tab = id('cctv-tab-arch');
            if (tab) tab.click(); else if (typeof window.rkArchTab === 'function') window.rkArchTab(1);
          } catch (e1) {}
          try { window.__rk842RecGo = { at: now() }; } catch (e2) {}
        } else if (t.closest('#rk842RecX')) {
          try { e.preventDefault(); e.stopPropagation(); } catch (e3) {}
          hideRecDone();
        }
      });
      document.body.appendChild(d);
    }
    htmlEl().classList.add('rk842-rec-done');
    S.recBanner++;
    clearTimeout(showRecDone._t);
    showRecDone._t = setTimeout(hideRecDone, 15000);
    try { window.__rk842RecDone = { at: now(), n: S.recBanner }; } catch (e4) {}
  }
  function hideRecDone() { htmlEl().classList.remove('rk842-rec-done'); clearTimeout(showRecDone._t); }

  /* ══════════════════════════════════════════════════════════════════════════
     ⑤ 사용설명서 — 전화걸기 1줄 · .vcf · 갤럭시 3줄 · 권한 발광
     ══════════════════════════════════════════════════════════════════════════ */
  var GAL_STEPS = '<li>연락처 앱 → 오른쪽 위 <b>☰(더보기)</b> → <b>설정</b></li>'
    + '<li><b>연락처 관리</b> → <b>연락처 내보내기</b> → <b>.vcf</b> 선택</li>'
    + '<li>저장된 파일을 <b>[내 연락처 불러오기(.vcf)]</b>에서 고르면 끝!</li>';
  function ensureManualPerm() {
    var root = id('rk816mManual');
    if (!root) return;
    var sec = root.querySelector('.m-perm');
    if (!sec) return;
    var btn = id('rk816mPermBtn');
    if (!id('rk842PermLine') && btn) {
      var line = document.createElement('p');
      line.id = 'rk842PermLine'; line.className = 'rk842-perm-line';
      line.innerHTML = '<i aria-hidden="true">📞</i>전화걸기는 별도 허용 없이 바로 사용';
      btn.parentNode.insertBefore(line, btn);
      S.manual.injected++;
    }
    if (!id('rk842PermVcf') && btn) {
      var wrap = document.createElement('div');
      wrap.id = 'rk842PermVcf'; wrap.className = 'rk842-perm-vcf';
      wrap.innerHTML = '<button type="button" class="rk842-vcf-btn" id="rk842ManualVcf" aria-label="내 연락처 불러오기(.vcf) — 내 폰 연락처 파일 불러오기">📇 내 연락처 불러오기(.vcf)</button>'
        + '<button type="button" class="rk842-gal-link" id="rk842GalGuide" aria-expanded="false" aria-controls="rk842GalSteps">갤럭시 내보내기 3줄 안내 ▾</button>';
      btn.parentNode.insertBefore(wrap, btn);
      var steps = document.createElement('ol');
      steps.id = 'rk842GalSteps'; steps.className = 'rk842-gal-steps'; steps.hidden = true;
      steps.innerHTML = GAL_STEPS;
      btn.parentNode.insertBefore(steps, btn);
      wrap.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('#rk842GalGuide')) {
          try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
          var st = id('rk842GalSteps');
          if (st) { st.hidden = !st.hidden; var g = id('rk842GalGuide'); if (g) { g.setAttribute('aria-expanded', st.hidden ? 'false' : 'true'); g.textContent = '갤럭시 내보내기 3줄 안내 ' + (st.hidden ? '▾' : '▴'); } S.manual.gal++; }
        } else if (t.closest('#rk842ManualVcf')) {
          try { e.preventDefault(); e.stopPropagation(); } catch (e1) {}
          openVcfFromManual();
        }
      });
    }
    /* 연락처 시트 안에도 갤럭시 3줄 안내 */
    var body = id('rk837SheetBody');
    if (body && !id('rk842GalInSheet')) {
      var gs = document.createElement('div');
      gs.id = 'rk842GalInSheet'; gs.className = 'rk842-gal-sheet';
      gs.innerHTML = '<b>갤럭시 연락처 내보내기 3줄</b><ol>' + GAL_STEPS + '</ol>';
      var guide = body.querySelector('.rk837-guide');
      if (guide && guide.parentNode === body) body.insertBefore(gs, guide); else body.insertBefore(gs, body.firstChild);
    }
  }
  function openVcfFromManual() {
    S.manual.vcf++;
    try { window.__rk842ManualVcf = { at: now() }; } catch (e0) {}
    try { var mb = id('rk816mBack'); if (mb) mb.click(); } catch (e1) {}
    setTimeout(function () {
      try { if (window.__rk837 && typeof window.__rk837.openSheet === 'function') window.__rk837.openSheet(); } catch (e2) {}
    }, 90);
  }
  function permQuery(name) {
    return new Promise(function (res) {
      try {
        var forced = window.__rk842PermForce;
        if (forced != null) {
          if (forced === 'all' || forced === 'granted') return res('granted');
          if (typeof forced === 'string') return res(forced);
          if (typeof forced === 'object' && forced[name] != null) return res(String(forced[name]));
        }
        if (!navigator.permissions || !navigator.permissions.query) return res('prompt');
        var p = navigator.permissions.query({ name: name });
        if (!p || !p.then) return res('prompt');
        p.then(function (s) { res((s && s.state) || 'prompt'); }, function () { res('prompt'); });
      } catch (e) { res('prompt'); }
    });
  }
  var permBusy = false;
  function refreshPerm() {
    if (permBusy) return;
    permBusy = true;
    Promise.all([permQuery('camera'), permQuery('microphone'), permQuery('geolocation')]).then(function (arr) {
      permBusy = false;
      S.perm.camera = arr[0]; S.perm.mic = arr[1]; S.perm.location = arr[2];
      S.perm.all = (arr[0] === 'granted' && arr[1] === 'granted' && arr[2] === 'granted');
      S.perm.at = now();
    }, function () { permBusy = false; });
  }
  function syncPermGlow() {
    var btn = id('rk816mPermBtn');
    if (!btn) return;
    var glow = !S.perm.all;
    if (S.perm.glow !== glow || btn.classList.contains('rk842-glow') !== glow) {
      btn.classList.toggle('rk842-glow', glow);
      btn.setAttribute('data-rk842-perm', S.perm.all ? 'all' : 'partial');
      S.perm.glow = glow;
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     주기 동기화
     ══════════════════════════════════════════════════════════════════════════ */
  var PERM_N = 0;
  function tick() {
    S.ticks++;
    try { ensureAvatarPeek(); } catch (e0) {}
    try { syncRoute(); } catch (e1) {}
    try { syncCctv(); } catch (e2) {}
    try { syncRec(); } catch (e3) {}
    try { ensureManualPerm(); } catch (e4) {}
    try { syncPermGlow(); } catch (e5) {}
    try { installRecHook(); } catch (e6) {}
    try { installLoadHook(); } catch (e8) {}
    try { installCctvObserver(); } catch (e9) {}
    if (S.ticks % 8 === 1) { PERM_N++; try { refreshPerm(); } catch (e7) {} }
  }
  function init() {
    try { installCctvFetch(); } catch (e0) {}
    try { tick(); } catch (e1) {}
    try { setInterval(tick, 250); } catch (e2) {}
    try { refreshPerm(); } catch (e3) {}
    try { window.addEventListener('resize', tick); } catch (e4) {}
    try { document.addEventListener('click', function () { setTimeout(tick, 60); }, true); } catch (e5) {}
    try { document.addEventListener('submit', function () { setTimeout(tick, 60); }, true); } catch (e6) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk842 = {
    ver: V,
    tick: tick,
    cctv: function () { return { status: CCT.status, stopped: CCT.stopped, n: CCT.n, timeout: CCT.timeout, startedAt: CCT.startedAt, doneAt: CCT.doneAt, timeoutMs: CCT.timeoutMs, emptyStreak: CCT.emptyStreak, loads: S.cctv.loads, ok: S.cctv.ok, timeoutN: S.cctv.timeout, empty: S.cctv.empty, errors: S.cctv.errors, rewritten: S.cctv.rewritten, msg: cctvMsg() }; },
    perm: function () { return { camera: S.perm.camera, mic: S.perm.mic, location: S.perm.location, all: S.perm.all, glow: S.perm.glow, at: S.perm.at }; },
    refreshPerm: refreshPerm,
    quote: function () { return S.quote; },
    rec: function () { return { ms: S.rec.ms, banner: S.recBanner }; },
    state: function () {
      return {
        ver: V, ticks: S.ticks, avRings: S.avRings, avStatic: S.avStatic,
        quote: S.quote, routeForm: S.routeForm, routeSatHide: S.routeSatHide,
        cctv: window.__rk842.cctv(), rec: window.__rk842.rec(), perm: window.__rk842.perm(),
        manual: { injected: S.manual.injected, vcf: S.manual.vcf, gal: S.manual.gal },
        recBanner: S.recBanner,
        htmlClass: htmlEl().className
      };
    }
  };
})();
