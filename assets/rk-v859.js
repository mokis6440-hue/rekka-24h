/* ══════════════════════════════════════════════════════════════════════════════
   rk-v859.js — v859 보조 레이어 (v858 위에 얹음 · 로컬 미리보기 · 외부 전송 0)
   [A] 바로출동 ①~④ 단계 탭 전환 = LIFO 1겹
       탭을 바꿀 때마다 직전 단계를 닫는 «gnstep:N» 겹을 rkStack 에 쌓는다 →
       뒤로가기(폰 백 · history.back) 또는 상단 ←  1번 = 정확히 직전 단계로 역순 복귀.
   [B] 바로출동 상단 ← (단독 모드) — 위에 겹(시트·단계)이 남아 있으면 history.back() 1번으로만 내려간다
       (바닥 'gn' 이면 기존처럼 closeGoNow).
   [C] goNow 가 닫힐 때(홈 복귀 등) 남은 gnstep 겹 정리.
   검증 API: window.__rk859.state()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk859) return;
  var V = '859';
  var H = document.documentElement;
  H.setAttribute('data-rk859', V);

  var S = { ticks: 0, curStep: 0, seq: 0, inPop: 0, pushes: 0, pops: 0, log: [], obs: 0 };
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function gnEl() { return id('goNow'); }
  function gnOpen() { var g = gnEl(); return !!(g && !g.hidden && g.getBoundingClientRect().height > 0); }
  function gnStep() { var g = gnEl(); return g ? (Number(g.getAttribute('data-dvstep')) || 1) : 0; }
  function gnSheetOpen() { var s = id('dvSheet'); return !!(s && !s.hidden && s.getBoundingClientRect().height > 0); }
  function stack() { var t = T(); return (t && t.rkStack) ? t.rkStack : null; }
  function sKeys() { var st = stack(); return st ? st.map(function (x) { return String((x && x.key) || ''); }) : []; }
  function log(k, v) { try { S.log.push({ k: k, v: v, at: Date.now() }); if (S.log.length > 40) S.log.shift(); } catch (e) {} }

  /* rkStack 에 직접 1겹 추가 (rk-v816o 와 같은 방식 · talkExt 오버레이 목록은 건드리지 않는다) */
  function stepPush(prev, next) {
    var t = T(); var st = stack();
    if (!t || !st || !(t.hal && t.hal.ready)) return false;
    if (t.hal.reverting > 0) return false;
    S.seq++;
    var key = 'gnstep:' + S.seq;
    st.push({ key: key, closeFn: function () {
      S.inPop++;
      S.pops++;
      try { if (window.__rk815t && window.__rk815t.setStep) window.__rk815t.setStep(prev); } catch (e0) {}
      S.inPop--;
      S.curStep = prev;
      log('stepPop', { to: prev, from: next });
    } });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e1) {}
    try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e2) {}
    S.pushes++;
    log('stepPush', { prev: prev, next: next, key: key });
    return true;
  }

  /* dv-step 속성 변경 감시 — 탭 클릭·스와이프 모두 dvSyncStepUi 의 data-dvstep 를 바꾼다 */
  function onStepMutation() {
    var g = gnEl(); if (!g) return;
    var n = Number(g.getAttribute('data-dvstep')) || 1;
    if (!gnOpen()) { S.curStep = 0; return; }
    if (S.inPop > 0) { S.curStep = n; return; }
    var prev = S.curStep;
    if (prev && n !== prev) stepPush(prev, n);
    S.curStep = n;
  }

  function installObserver() {
    var g = gnEl(); if (!g || g.__rk859Obs || !window.MutationObserver) return;
    g.__rk859Obs = 1;
    var mo = new MutationObserver(function () { try { onStepMutation(); } catch (e) {} });
    mo.observe(g, { attributes: true, attributeFilter: ['data-dvstep', 'hidden'] });
    S.curStep = gnOpen() ? gnStep() : 0;
    S.obs = 1;
  }

  /* goNow 가 닫혀 있으면 남은 gnstep 겹은 의미가 없다 — 스택에서 조용히 걷어 낸다(히스토리 이동 0) */
  function sweepOrphans() {
    var st = stack(); if (!st || !st.length) return;
    if (gnOpen()) return;
    t: for (var i = st.length - 1; i >= 0; i--) {
      if (String(st[i].key || '').indexOf('gnstep:') === 0) {
        st.splice(i, 1);
        try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e0) {}
      }
    }
  }

  /* 상단 ← (단독 모드) — 위에 겹(시트·단계)이 남아 있으면 1겹만 history.back(), 바닥('gn')이면 기존 동작 */
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (!t.closest('#gnBack')) return;
    try {
      if (window.__rk840 && window.__rk840.state && window.__rk840.state().emb) return;   /* 임베드: rk-v840 이 history.back() 처리 */
      var g = gnEl(); if (!g || g.hidden) return;
      var st = stack(); if (!st || !st.length) return;
      var top = String((st[st.length - 1] && st[st.length - 1].key) || '');
      if (top !== 'gn') {
        e.preventDefault(); e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        log('gnBack', { via: 'history.back', top: top });
        try { history.back(); } catch (e0) {}
      }
    } catch (e1) {}
  }, true);

  function tick() {
    S.ticks++;
    try { installObserver(); } catch (e0) {}
    try { sweepOrphans(); } catch (e1) {}
    try {
      /* 탭이 열려 있는데도 curStep 이 0 이면 동기화 */
      if (gnOpen() && !S.curStep && !S.inPop) S.curStep = gnStep();
    } catch (e2) {}
    try { tickTopbar(); } catch (e3) {}
    try { tickAddr(); } catch (e4) {}
    try { tickRekkaModes(); } catch (e5) {}
    try { ensureSheetExtras(); } catch (e6) {}
    try { syncNavStack(); } catch (e7) {}
    try { installCctvPopFix(); } catch (e8) {}
    try { S.prevKeys = sKeys(); } catch (e9) {}
  }

  /* 상단 1줄(탭 + 전국 관제 + 관제 중) 문구 다듬기 · 긴급출동요청하기 부제(등록/미등록) */
  function tickTopbar() {
    var tx = id('dvRadarTx');
    if (tx) {
      var s0 = String(tx.textContent || '').trim();
      /* v860(실폰 09:40 긴급) — 360~384dp 폭에서도 절대 안 잘리게 «1차 5km 관제 중» 으로 통일
         (v840 틱이 /차\s/ 가 없으면 «1차 5km 반경 이내 관제 중» 으로 되돌리므로 차수 표기를 유지한다) */
      if (s0 && s0.indexOf('관제 중') >= 0 && !/^\d차\s+[\d.]+km\s+관제 중$/.test(s0)) {
        var m = s0.match(/^(\d)차\s+([\d.]+)\s*km\s*(?:반경\s*이내\s*)?관제\s*중/);
        if (m) { tx.setAttribute('data-rk859-full', s0); tx.textContent = m[1] + '차 ' + m[2] + 'km 관제 중'; }
      }
    }
    var qs = id('rk853DvQuickSub');
    if (qs) {
      var reg = false;
      try {
        var pj = JSON.parse(localStorage.getItem('rk853_profile_v1') || 'null');
        reg = !!(pj && pj.phone && String(pj.phone).replace(/\D/g, '').length >= 10 && (pj.car || pj.plate));
        if (!reg) { var c = JSON.parse(localStorage.getItem('rk_cust_car_v1') || 'null'); reg = !!(c && (c.tel || c.phone) && (c.car || c.model || c.plate)); }
      } catch (eR0) {}
      S.qreg = reg;
      var want = reg ? '내 차 자동 채움 · 1탭 출동요청' : '차량 미등록 · 간단 입력 후 요청';
      if (qs.textContent !== want) qs.textContent = want;
      if (qs.getAttribute('data-rk859-reg') !== String(reg)) qs.setAttribute('data-rk859-reg', String(reg));
    }
  }
  try { setInterval(tick, 180); } catch (e) {}
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick);
    tick();
  } catch (e) {}

  /* ══════════════════════════════════════════════════════════════════════════
     [D] v859 — 공용 역지오코딩 주소(번지수 포함 · 좌표 숨김)
       ① Nominatim reverse(zoom 18 · addressdetails=1) → 도로명 + 번지수
       ② 실패 시 fleet /api/geo/where(full 도로명) → 도로명
       ③ 그래도 없으면 빈 문자열 → 호출부가 좌표 폴백
     사용: window.__rk859.addrFetch(lat,lng) → Promise<{address, road, num, hasNumber, src}>
           window.__rk859.addrGet(lat,lng)  → 캐시된 결과 또는 null
           window.__rk859.addrLine(lat,lng) → "주소" 또는 "주소 없으면 빈 문자열"
     ══════════════════════════════════════════════════════════════════════════ */
  var ADR = { mem: {}, pend: {}, ttl: 30 * 60 * 1000, fetches: 0, hits: 0, fails: 0, last: null };
  function adrKey(lat, lng) { return Number(lat).toFixed(5) + ',' + Number(lng).toFixed(5); }
  function adrNorm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  /* Nominatim reverse JSON → {address, road, num, hasNumber, src} */
  function adrFromNominatim(j) {
    if (!j || !j.address) return null;
    var a = j.address;
    var prov = a.province || a.state || a.do || '';
    var city = a.city || a.municipality || a.county || a.town || '';
    var gu = a.city_district || a.borough || a.district || a.suburb_district || '';
    if (gu && gu === city) gu = '';
    var dong = a.suburb || a.quarter || a.neighbourhood || a.village || a.hamlet || a.town || '';
    if (dong && dong === city) dong = '';
    var road = a.road || a.pedestrian || '';
    var num = a.house_number || '';
    var base = [prov, city, gu, dong].filter(function (x, i, arr) { return x && arr.indexOf(x) === i; }).join(' ');
    var parts = base;
    if (road) parts = (base ? (base + ' ') : '') + road + (num ? (' ' + num) : '');
    var addr = adrNorm(parts) || adrNorm(String(j.display_name || '').split(',').slice(0, 4).reverse().join(' '));
    if (!addr) return null;
    return { address: addr, road: road, num: num, hasNumber: !!num, src: 'nominatim' };
  }
  /* fleet /api/geo/where JSON → {address, road, num, hasNumber, src} (도로명까지, 번지수 없음) */
  function adrFromFleet(j) {
    if (!j || !j.ok) return null;
    var full = String(j.full || '');
    var toks = full.split(/\s*,\s*/).map(adrNorm).filter(function (x) { return x && x !== '대한민국' && !/^\d{5}$/.test(x); });
    var road = '';
    if (toks.length && /(로|길|대로|가)$/.test(toks[0])) road = toks.shift();
    var rest = toks.slice().reverse().filter(function (x, i, arr) { return arr.indexOf(x) === i; });
    var addr = adrNorm(rest.concat(road ? [road] : []).join(' '));
    if (!addr) {
      var fb = [j.city, j.gu, j.name].filter(Boolean).filter(function (x, i, arr) { return arr.indexOf(x) === i; }).join(' ');
      addr = adrNorm(fb);
    }
    if (!addr) return null;
    return { address: addr, road: road, num: '', hasNumber: false, src: 'fleet' };
  }
  function adrStore(key, f) {
    if (!f || !f.address) return;
    ADR.mem[key] = { f: f, at: Date.now() };
    ADR.last = f;
    try { localStorage.setItem('rk_addr_v859:' + key, JSON.stringify({ address: f.address, road: f.road || '', num: f.num || '', hasNumber: !!f.hasNumber, src: f.src || '', at: Date.now() })); } catch (e0) {}
  }
  function adrGet(lat, lng) {
    if (!isFinite(Number(lat)) || !isFinite(Number(lng))) return null;
    var k = adrKey(lat, lng);
    var m = ADR.mem[k];
    if (m && (Date.now() - m.at) < ADR.ttl) return m.f;
    try {
      var s = JSON.parse(localStorage.getItem('rk_addr_v859:' + k) || 'null');
      if (s && s.address && (Date.now() - (s.at || 0)) < ADR.ttl) { ADR.mem[k] = { f: s, at: s.at || Date.now() }; return s; }
    } catch (e1) {}
    return null;
  }
  function adrFetch(lat, lng) {
    if (!isFinite(Number(lat)) || !isFinite(Number(lng)) || !Number(lat) || !Number(lng)) return Promise.resolve(null);
    var hit = adrGet(lat, lng);
    if (hit) { ADR.hits++; return Promise.resolve(hit); }
    var k = adrKey(lat, lng);
    if (ADR.pend[k]) return ADR.pend[k];
    ADR.fetches++;
    var la = Number(lat).toFixed(5), ln = Number(lng).toFixed(5);
    var p = fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=ko&zoom=18&addressdetails=1&lat=' + encodeURIComponent(la) + '&lon=' + encodeURIComponent(ln), { headers: { 'Accept': 'application/json' }, cache: 'no-store' })
      .then(function (r) { return r && r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (j) {
        var f = adrFromNominatim(j);
        if (f) return f;
        /* ② 폴백 — fleet 실지도 주소 API (도로명까지) */
        return fetch('https://rekka-fleet.mokis6440.workers.dev/api/geo/where?lat=' + la + '&lng=' + ln, { cache: 'no-store' })
          .then(function (r) { return r && r.ok ? r.json() : null; })
          .then(function (jj) { return adrFromFleet(jj); })
          .catch(function () { return null; });
      })
      .then(function (f) {
        if (f && f.address) { adrStore(k, f); return f; }
        ADR.fails++;
        return null;
      });
    ADR.pend[k] = p;
    p.then(function () { delete ADR.pend[k]; }, function () { delete ADR.pend[k]; });
    return p;
  }
  function adrLine(lat, lng) { var g = adrGet(lat, lng); return (g && g.address) ? g.address : ''; }

  /* 바로출동 지도 — 현재 좌표가 정해지면 주소 한 번 조회해 window.__goNowAddr 에 넣어 둔다 */
  function tickAddr() {
    if (!gnOpen()) return;
    var gp = null; try { gp = window.__goNowPos; } catch (e0) {}
    if (!gp || !isFinite(gp.lat) || !isFinite(gp.lng)) return;
    if (window.__goNowAddr && String(window.__goNowAddr).length > 2) return;
    var k = adrKey(gp.lat, gp.lng);
    if (S.addrTried === k) return;
    S.addrTried = k;
    adrFetch(gp.lat, gp.lng).then(function (f) {
      if (f && f.address) { try { window.__goNowAddr = f.address; } catch (e0) {} }
    });
  }


  /* ══════════════════════════════════════════════════════════════════════════
     [E] v859 — 원터치 4버튼 → «[개인 (비회원)] · [등록 고객]» 2모드 전체화면 접수 시트
         · 개인(비회원): 010 번호 필수 + 차종/번호판 + 현장 사진 + 풀 주소(번지수)
         · 등록 고객: 저장된 내 차·번호·연락처 자동 채움 → 1탭 접수
     ══════════════════════════════════════════════════════════════════════════ */
  function savedCustomer() {
    var out = { phone: '', car: '', name: '' };
    try {
      var p = JSON.parse(localStorage.getItem('rk853_profile_v1') || 'null');
      var c = JSON.parse(localStorage.getItem('rk_cust_car_v1') || 'null');
      if (p) { out.phone = p.phone || ''; out.car = [p.car || '', p.plate || ''].filter(Boolean).join(' · '); out.name = p.name || ''; }
      if (c) {
        if (!out.phone) out.phone = c.tel || c.phone || '';
        if (!out.car) out.car = [c.model || c.car || '', c.plate || c.number || ''].filter(Boolean).join(' · ');
      }
    } catch (e0) {}
    out.phone = String(out.phone || '').trim(); out.car = String(out.car || '').trim();
    return out;
  }
  function setRekkaField(idn, val) {
    var el = id(idn); if (!el) return;
    el.value = val || '';
    try { el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); } catch (e0) {}
  }
  function setRekkaMode(m) {
    var sc = savedCustomer();
    if (m === 'member' && !(sc.phone && sc.car)) {
      try { if (window.__rk815t && window.__rk815t.toast) window.__rk815t.toast('저장된 차량 정보가 없어요 — 내 차 등록 후 1탭 접수', 2200); } catch (e0) {}
      m = 'personal';
    }
    S.mode = m;
    var sub = id('dvSubRekka'); if (sub) sub.setAttribute('data-rk859-mode', m);
    if (m === 'member') { setRekkaField('dvRekkaPhone', sc.phone); setRekkaField('dvRekkaCar', sc.car); }
    else { setRekkaField('dvRekkaPhone', ''); setRekkaField('dvRekkaCar', ''); }
    try { window.__rk859Mode = { mode: m, phone: (id('dvRekkaPhone') || {}).value || '', car: (id('dvRekkaCar') || {}).value || '', at: Date.now() }; } catch (e1) {}
    tickRekkaModes();
  }
  /* v860p — 주소 줄: 이모지(📍) 대신 «고정 SVG 핀 1개 + 주소 글자» 를 주소가 바뀔 때만 1회 렌더
     (rk-v845 svgify 가 이모지를 SVG 로 바꾸며 textContent 비교가 매 tick 어긋나 빨간 📍 ↔ SVG 핀 무한 깜빡임 → 0) */
  var RK859_PIN = '<span class="rk845-svg-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 21.2s6.7-6.6 6.7-10.9a6.7 6.7 0 1 0-13.4 0c0 4.3 6.7 10.9 6.7 10.9Z"></path><circle cx="12" cy="10.2" r="2.5"></circle></svg></span>';
  function rk859AddrSet(al, text) {
    if (!al) return;
    var s = String(text == null ? '' : text);
    if (al.__rk859Addr === s && al.firstChild) return;
    al.__rk859Addr = s;
    al.innerHTML = RK859_PIN + ' ' + s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function tickRekkaModes() {
    var sub = id('dvSubRekka'); if (!sub || !sub.offsetHeight) return;
    if (!id('rk859ModeTabs')) {
      var box = document.createElement('div'); box.id = 'rk859ModeTabs'; box.setAttribute('role', 'tablist');
      box.setAttribute('aria-label', '접수 방식 — 개인(비회원) · 등록 고객');
      box.innerHTML = '<button type="button" role="tab" data-rk859-mode="personal">개인 (비회원)</button><button type="button" role="tab" data-rk859-mode="member">등록 고객</button>';
      var addr = document.createElement('div'); addr.id = 'rk859AddrLine'; addr.className = 'rk859-addrline';
      var bl = sub.querySelector('.dv-backline');
      /* v860p — ① 위치 공유와 동일: «‹ 3가지 선택으로» 바로 아래 주소 줄 → 그 아래 모드 탭 */
      if (bl && bl.nextSibling) sub.insertBefore(addr, bl.nextSibling); else sub.insertBefore(addr, sub.firstChild);
      sub.insertBefore(box, addr.nextSibling);
      box.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk859-mode]') : null; if (!b) return;
        e.preventDefault(); e.stopPropagation();
        setRekkaMode(b.getAttribute('data-rk859-mode'));
      });
      var sc0 = savedCustomer();
      var want0 = (sc0.phone && sc0.car) ? 'member' : 'personal';
      sub.setAttribute('data-rk859-mode', want0);
      S.mode = want0;
      if (want0 === 'member') { setRekkaField('dvRekkaPhone', sc0.phone); setRekkaField('dvRekkaCar', sc0.car); }
      try { window.__rk859Mode = { mode: want0, phone: (id('dvRekkaPhone') || {}).value || '', car: (id('dvRekkaCar') || {}).value || '', at: Date.now() }; } catch (e0) {}
    }
    var tabs = id('rk859ModeTabs');
    /* v860p — 항상 헤더(backline) 바로 아래 = 주소 줄(children[1]) · 그 아래 모드 탭(children[2]) · 출동 증상보다 위 */
    try {
      var adEl = id('rk859AddrLine');
      if (adEl && sub.children[1] !== adEl) sub.insertBefore(adEl, sub.children[1] || null);
      if (tabs && sub.children[2] !== tabs) sub.insertBefore(tabs, sub.children[2] || null);
    } catch (ePos) {}
    var m = sub.getAttribute('data-rk859-mode') || 'personal';
    var bs = tabs.querySelectorAll('[data-rk859-mode]');
    for (var i = 0; i < bs.length; i++) {
      var on = bs[i].getAttribute('data-rk859-mode') === m;
      if (bs[i].classList.contains('on') !== on) bs[i].classList.toggle('on', on);
      /* v860p — 이미 맞는 aria-selected 를 매 tick 다시 쓰지 않음(무의미 DOM 변경 0) */
      if (bs[i].getAttribute('aria-selected') !== (on ? 'true' : 'false')) bs[i].setAttribute('aria-selected', on ? 'true' : 'false');
    }
    var al = id('rk859AddrLine');
    if (al) {
      /* v926 (212번) — 위치 미허용(실제 GPS 없음)일 때 기본 좌표(부곡동)로 주소를 지어내지 않는다 → «위치 미연결» */
      var gp = window.__goNowPos;
      var hasGps = !!(gp && isFinite(gp.lat) && isFinite(gp.lng));
      if (!hasGps) {
        var a0 = window.__goNowAddr || '';
        rk859AddrSet(al, a0 || '위치 미연결');
      } else {
        var g = adrGet(gp.lat, gp.lng);
        var a = (g && g.address) || window.__goNowAddr || '';
        if (!a) {
          if (!S.adrTryAt || (Date.now() - S.adrTryAt) > 15000) {
            S.adrTryAt = Date.now();
            adrFetch(gp.lat, gp.lng).then(function (f) { if (f && f.address) { try { window.__goNowAddr = f.address; } catch (e1) {} rk859AddrSet(id('rk859AddrLine'), f.address); } });
          }
        }
        var tx = a ? a : ((S.adrTryAt && (Date.now() - S.adrTryAt) > 4000) ? ('위치 미연결') : '위치 확인 중…');
        rk859AddrSet(al, tx);
      }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [G] v859 — 내위치공유하기 시트 안 «지인 연락처 · 공유하기 · 내비 실행» 펼침 (#187276)
         · 3가지 선택(ivChoices): ① 지인 연락처 · ② 렉카연대 접수 · ③ 공유하기 · ④ 내비 실행
         · 렉카연대 접수 2모드 폼(dvSubRekka) 하단: 지인 연락처 | 공유하기 | 내비 실행 3열
     ══════════════════════════════════════════════════════════════════════════ */
  var NAV_IC = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 3.4 3.4 10.9l7.4 2.4 2.4 7.4z"/><path d="M20.6 3.4 9.6 13"/></svg>';
  function openNavFromSheet() {
    var p = { lat: 37.3345, lng: 126.8636 };
    try { if (window.__goNowPos && isFinite(window.__goNowPos.lat)) p = { lat: Number(window.__goNowPos.lat), lng: Number(window.__goNowPos.lng) }; } catch (e0) {}
    var ok = false;
    try { if (window.__rk815t && typeof window.__rk815t.openNav === 'function') { window.__rk815t.openNav(p.lat, p.lng, '내 위치'); ok = true; } } catch (e1) {}
    if (!ok) { try { var nb = id('dvNavBtn'); if (nb) { nb.click(); ok = true; } } catch (e2) {} }
    log('sheetNav', { ok: ok });
    return ok;
  }
  function ensureSheetExtras() {
    /* ① 3가지 선택 화면 — ④ 내비 실행 추가 · ① 이름 «지인 연락처» 로 명확히 */
    var ch = id('dvChoices');
    if (ch && !id('rk859ChoiceNav')) {
      /* rk-v815u 다국어 사전(ko)도 함께 바꿔 applyLang 이 900ms 뒤 되돌리지 않게 한다 */
      try {
        var u = window.__rk815u;
        if (u && u.I18N && u.I18N.ko) {
          u.I18N.ko.ch1b = '지인 연락처';
          u.I18N.ko.ch1i = '친구·가족에게 보내기 · 010 번호로 위치 + 내비 링크 문자';
        }
      } catch (eI0) {}
      var fb = ch.querySelector('[data-dvch="friend"]');
      if (fb) {
        var fbB = fb.querySelector('b'); var fbI = fb.querySelector('i');
        if (fbB && fbB.textContent !== '지인 연락처') fbB.textContent = '지인 연락처';
        if (fbI && fbI.textContent !== '친구·가족에게 보내기 · 010 번호로 위치 + 내비 링크 문자') fbI.textContent = '친구·가족에게 보내기 · 010 번호로 위치 + 내비 링크 문자';
        var al = '지인 연락처 — 친구·가족에게 내 위치 보내기 · 010 번호로 위치와 내비 링크 문자';
        if (fb.getAttribute('aria-label') !== al) fb.setAttribute('aria-label', al);
      }
      var b4 = document.createElement('button');
      b4.type = 'button'; b4.className = 'dv-choice'; b4.id = 'rk859ChoiceNav';
      b4.setAttribute('aria-label', '내비 실행 — 티맵·카카오내비·네이버지도로 길찾기');
      b4.innerHTML = '<em>4</em><span><b>내비 실행</b><i>티맵 · 카카오내비 · 네이버지도 목적지 자동 입력</i></span><span class="dv-chgo" aria-hidden="true">›</span>';
      b4.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openNavFromSheet(); });
      ch.appendChild(b4);
    }
    /* ② 렉카연대 접수 2모드 폼 — 빠른 3열: 지인 연락처 | 공유하기 | 내비 실행 */
    var q = id('rk825RekkaQuick');
    if (q && !id('dvRekkaNav')) {
      var nb = document.createElement('button');
      nb.type = 'button'; nb.className = 'rk825-rq-btn rk825-rq-nav'; nb.id = 'dvRekkaNav';
      nb.setAttribute('aria-label', '내비 실행 — 티맵·카카오내비·네이버지도로 길찾기');
      nb.innerHTML = '<span class="ic" aria-hidden="true">' + NAV_IC + '</span><span class="lb">내비 실행</span>';
      nb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openNavFromSheet(); });
      q.appendChild(nb);
      q.setAttribute('aria-label', '빠른 전송 — 지인 연락처 · 공유하기 · 내비 실행');
    }
    /* ③ ④ 사고·보험 부제 — 길이 줄여 한 줄로 깔끔하게 (CSS 줄바꿈 허용도 함께) */
    try {
      var p4s = document.querySelector('#dvP4 .dv-pane-hd span');
      if (p4s && p4s.getAttribute('data-u18n') === 'p4sub') {
        var t0 = String(p4s.textContent || '').trim();
        var t1 = '전산 자동 접수 미지원 · API·EDI 연동 시 가능';
        if (/^현재 전산 자동 접수 미지원/.test(t0) && t0 !== t1) p4s.textContent = t1;
      }
    } catch (e4) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [H] v859 — 보조 겹 LIFO 1겹씩: 내비 시트(gnnav) · 만능 카메라 더보기(cam:more) · 사진첩(cam:album)
         · 열리면 rkStack 에 1겹 push (history.pushState)
         · UI ✕/닫기로 닫으면 겹을 걷고 (맨 위면) 히스토리 1칸 되돌림
     ══════════════════════════════════════════════════════════════════════════ */
  function elShown(e) { if (!e || e.hidden) return false; var r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; var c; try { c = getComputedStyle(e); } catch (e0) { return true; } return c.display !== 'none' && c.visibility !== 'hidden'; }
  function navSheetOpen() { return elShown(id('dvNavSheet')); }
  function stackHas(key) { var st = stack(); if (!st) return false; for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) return true; return false; }
  var LAYERS = [
    { key: 'gnnav', open: function () { return navSheetOpen(); }, close: function () { try { if (window.__rk815t && window.__rk815t.closeNav) window.__rk815t.closeNav(); } catch (e0) {} } },
    { key: 'cam:more', open: function () { return elShown(id('rk844More')); }, close: function () { var x = id('rk844MoreX'); if (x) { try { x.click(); } catch (e0) {} } else { var m = id('rk844More'); if (m) m.hidden = true; } } },
    { key: 'cam:album', open: function () { return elShown(id('rk854Album')); }, close: function () { var x = id('rk854AlbX'); if (x) { try { x.click(); } catch (e0) {} } else { var a = id('rk854Album'); if (a) a.hidden = true; } } }
  ];
  function syncNavStack() {
    var t = T(); var st = stack(); if (!t || !st || !(t.hal && t.hal.ready)) return;
    if (t.hal.reverting > 0) return;
    for (var li = 0; li < LAYERS.length; li++) {
      var L = LAYERS[li]; var open = false; try { open = L.open(); } catch (eL0) {}
      var has = stackHas(L.key);
      if (open && !has) {
        (function (L) {
          st.push({ key: L.key, closeFn: function () { try { L.close(); } catch (e0) {} log('layerPop', { k: L.key }); } });
        })(L);
        try { history.pushState({ rkTalk: 1, d: st.length, k: L.key }, '', location.href); } catch (e1) {}
        try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e2) {}
        if (L.key === 'gnnav') S.navPushes = (S.navPushes || 0) + 1;
        log('layerPush', { k: L.key, d: st.length });
      } else if (!open && has) {
        var i = -1; for (var j = st.length - 1; j >= 0; j--) if (st[j] && st[j].key === L.key) { i = j; break; }
        var wasTop = (i === st.length - 1);
        if (i >= 0) st.splice(i, 1);
        try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e3) {}
        /* 화면 자체가 닫혀 버린 유령 겹이면 히스토리 이동 없이 걷어 낸다 */
        if ((L.key === 'gnnav' && !gnOpen()) || t.hal.reverting > 0) { log('layerSweep', { k: L.key, i: i }); continue; }
        if (wasTop) { try { history.back(); } catch (e4) {} }
        else { try { history.replaceState({ rkTalk: 1, d: st.length, k: st.length ? String(st[st.length - 1].key || '') : '' }, '', location.href); } catch (e5) {} }
        if (L.key === 'gnnav') S.navWithdraws = (S.navWithdraws || 0) + 1;
        log('layerWithdraw', { k: L.key, i: i, top: wasTop });
      }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [I] v859 — 도로 CCTV «이중 팝» 차단 (실시간 전체화면 · 6곳 화면 둘 다)
         ① 전체화면(cctv-fs) 뒤로가기 1번에 시트까지 같이 닫힘
            → rk-v856 afterPop 이 popstate 140ms 뒤 view!=='cctv' + 시트 열림을 보고 시트를 통째로 닫았음.
            → 방금 뒤로가기가 rkStack 겹을 1겹만 꺼낸 것이고 시트 겹(x:cctv-sheet)이 아직 살아 있으면
               afterPop 의 시트 닫기·히스토리 회수를 잠시 막는다. + 전체화면 플래그 정리(재진입 시 1겹 새로 쌓임)
         ② 6곳(view:cctv) 안에서 시트만 닫았는데 afterPop 이 goBackView() 로 화면까지 한 겹 더 나감
            → 방금 꺼낸 겹이 x:cctv-sheet 이고 view:cctv 가 아직 남아 있으면 goBackView 를 잠시 막는다.
     ══════════════════════════════════════════════════════════════════════════ */
  var CX = { lifoPopAt: 0, closeSkip: 0, withdrawSkip: 0, keepViewAt: 0, gbSkip: 0 };
  S.prevKeys = [];
  try {
    window.addEventListener('popstate', function (ev) {
      try {
        var stt = ev && ev.state;
        if (stt && stt.rkTalk) {
          CX.lifoPopAt = Date.now();
          try { var C = window.rkCctv; if (C && !C.fs) { C.__fs782hist = 0; C.__fsHist = 0; } } catch (eC) {}
          /* rkOnPop 이 먼저 이벤트에서 스택을 꺼냈다 — 꺼낸 겹이 cctv-sheet 이고 view:cctv 가 남았는지 */
          var cur = sKeys(); var prev = S.prevKeys || [];
          if (prev.indexOf('x:cctv-sheet') >= 0 && cur.indexOf('x:cctv-sheet') < 0 && cur.length && cur[cur.length - 1] === 'view:cctv') CX.keepViewAt = Date.now();
        }
      } catch (e0) {}
    }, false);
  } catch (ePS) {}
  function keepCctvRecently() {
    if (!((Date.now() - CX.lifoPopAt) < 700)) return false;
    return stackHas('x:cctv-sheet');
  }
  function keepCctvViewRecently() {
    return ((Date.now() - CX.keepViewAt) < 800) && stackHas('view:cctv');
  }
  function installCctvPopFix() {
    try {
      var oc = window.rkCctvClose;
      if (typeof oc === 'function' && !oc.__rk859w) {
        var wc = function () { if (keepCctvRecently()) { CX.closeSkip++; log('cctvCloseSkip', {}); return false; } return oc.apply(this, arguments); };
        wc.__rk859w = 1; window.rkCctvClose = wc;
      }
      var ow = window.rkHistWithdraw;
      if (typeof ow === 'function' && !ow.__rk859w) {
        var ww = function (idn) {
          if (keepCctvRecently() && (String(idn) === 'cctv-sheet' || String(idn) === 'rk856-live' || String(idn) === 'cctv-fs')) { CX.withdrawSkip++; log('withdrawSkip', { id: String(idn) }); return; }
          return ow.apply(this, arguments);
        };
        ww.__rk859w = 1; window.rkHistWithdraw = ww;
      }
      var tk = window.__talk;
      if (tk && typeof tk.goBackView === 'function' && !tk.goBackView.__rk859w) {
        var ogb = tk.goBackView;
        var wgb = function () { if (keepCctvViewRecently()) { CX.gbSkip++; log('goBackSkip', {}); return 'lifo-skip'; } return ogb.apply(this, arguments); };
        wgb.__rk859w = 1; tk.goBackView = wgb;
      }
    } catch (e1) {}
  }

  window.__rk859 = {
    ver: V,
    tick: tick,
    addrFetch: adrFetch, addrGet: adrGet, addrLine: adrLine, savedCustomer: savedCustomer, setRekkaMode: setRekkaMode,
    adrFromNominatim: adrFromNominatim, adrFromFleet: adrFromFleet, openNavFromSheet: openNavFromSheet,
    addrState: function () { return { fetches: ADR.fetches, hits: ADR.hits, fails: ADR.fails, keys: Object.keys(ADR.mem), last: ADR.last }; },
    state: function () {
      return { ver: V, ticks: S.ticks, curStep: S.curStep, pushes: S.pushes, pops: S.pops, seq: S.seq,
        obs: !!S.obs, gnOpen: gnOpen(), gnStep: gnStep(), sheet: gnSheetOpen(), navSheet: navSheetOpen(),
        navChoice: !!id('rk859ChoiceNav'), rekkaNav: !!id('dvRekkaNav'),
        navPushes: S.navPushes || 0, navWithdraws: S.navWithdraws || 0,
        cctvFix: { skips: CX.closeSkip, wSkips: CX.withdrawSkip, gbSkips: CX.gbSkip, wrapped: !!(window.rkCctvClose && window.rkCctvClose.__rk859w) },
        keys: sKeys(), log: S.log.slice(-14) };
    }
  };
})();
