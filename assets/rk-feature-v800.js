/* ══ v800 — 📋 표준 요금표 전체화면 · 🗺 말로 경로 지도 · 🏗 중장비 4시간 요금 · 📚 부품 도감 학습 ══
   신규 파일(별도 모듈) — 다른 UI 작업 파일과 겹치지 않게 index.html 에 script 한 줄만 추가한다.
   · 표준 요금표: "표준 요금표 띄워줘/보여줘/열어줘" → 전체 화면(fixed inset:0) 오버레이, 스크롤 가능·큰 글씨.
     자동 소리 없음(첫 진입 무음) · 닫기 X·ESC·"닫아" · 오버레이 중에도 실시간 음성(마이크)은 그대로 살아 있음.
   · 경로 지도: "명송 IC에서 천안 IC까지" → 출발·도착 마커·경로선·총 거리·예상 시간 지도 오버레이.
     무료 OSM Nominatim(지명) + OSRM(경로) 사용 — 키·결제 없음.
   · 중장비(크레인·트레인) 시간 요금: 기본 4시간 804,800원 · 초과 시간당 201,200원(804,800÷4) ·
     자정 넘김 이어 누적 · 장비 대수 곱셈 · 이동·대기 시간은 협의(자동 산입 금지).
   · 부품 도감 학습: window._rkAdminKey(운영자 키)가 있을 때만 /api/parts/learn 호출. */
(function (global) {
  'use strict';
  var W = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var FEETBL_ID = 'rk800-feetbl';
  var ROUTE_ID = 'rk800-route';

  function el(id) { return document.getElementById(id); }
  function addBubSafe(who, txt) { try { if (typeof addBub === 'function') addBub(who, txt); } catch (e) {} }
  function enterChatSafe() { try { if (typeof enterChat === 'function') enterChat(); } catch (e) {} }

  /* ── 중장비·크레인 시간 요금 (기본 4시간 804,800원 · 초과 시간당 201,200원) ── */
  var CRANE_BASE4 = 804800, CRANE_HOUR = 201200, CRANE_BASE_HOURS = 4;
  function craneFee(hours, units, opt) {
    opt = opt || {};
    var h = Number(hours);
    if (!isFinite(h) || h < 0) h = 0;
    var u = Math.max(1, Math.floor(Number(units) || 1));
    var base = CRANE_BASE4;
    var extraH = Math.max(0, Math.ceil((h - CRANE_BASE_HOURS) * 100) / 100);
    var extra = Math.round(extraH * CRANE_HOUR);
    var per = base + extra;
    var total = per * u;
    function won(n) { try { return Math.round(n).toLocaleString('ko-KR') + '원'; } catch (e) { return String(n) + '원'; } }
    var txt = '기본 4시간 ' + won(base) + (extraH > 0 ? (', 초과 ' + extraH + '시간 × 시간당 ' + won(CRANE_HOUR) + ' = ' + won(extra) + ' 추가') : '')
      + ', 1대 합계 ' + won(per) + (u > 1 ? (' × ' + u + '대 = ' + won(total)) : '')
      + '. 이동·대기 시간은 협의로 넣는 게 보통입니다' + (opt.waitIncluded ? ' (이번 견적은 이동·대기 포함 협의분입니다).' : '.');
    return { hours: h, baseHours: CRANE_BASE_HOURS, extraHours: extraH, base: base, extra: extra, perUnit: per, units: u, total: total, text: txt };
  }
  /* 시작·종료 시각(둘 다) 기준 총 작업시간 — 자정을 넘겨도 이어서 누적 (예: 20:00~08:00 = 12시간) */
  function workHours(startStr, endStr) {
    function toMin(s) { var m = String(s || '').match(/(\d{1,2})\s*[:시]\s*(\d{1,2})?/); if (!m) return NaN; return parseInt(m[1], 10) * 60 + parseInt(m[2] || '0', 10); }
    var a = toMin(startStr), b = toMin(endStr);
    if (!isFinite(a) || !isFinite(b)) return NaN;
    var diff = b - a;
    if (diff < 0) diff += 24 * 60;             /* 자정 넘김 — 끊지 않고 이어 누적 */
    return Math.round((diff / 60) * 100) / 100;
  }
  function craneFeeFromTimes(startStr, endStr, units, opt) {
    var h = workHours(startStr, endStr);
    if (!isFinite(h)) return null;
    var r = craneFee(h, units, opt);
    r.start = startStr; r.end = endStr;
    return r;
  }
  global.rk800CraneFee = craneFee;
  global.rk800WorkHours = workHours;
  global.rk800CraneFeeFromTimes = craneFeeFromTimes;

  /* ── 표준 요금표 전체화면 ─────────────────────────────────────────────── */
  var FEE_FALLBACK = [[10, [72200, 100300, 128000, 154400, 174500]], [15, [84000, 117000, 154600, 188300, 216200]], [20, [95600, 133800, 171300, 209600, 242500]], [25, [107400, 150500, 191500, 235300, 274100]], [30, [119100, 167200, 212600, 261100, 304100]], [35, [130800, 184000, 233800, 287000, 334200]], [40, [142500, 200700, 254900, 312900, 364300]], [45, [154200, 217500, 276100, 338800, 394500]], [50, [165900, 234200, 297200, 364700, 424600]], [55, [177600, 251000, 318400, 390600, 454700]], [60, [189300, 267700, 339500, 416500, 484800]], [65, [201000, 284400, 360600, 442400, 514900]], [70, [212700, 301200, 381800, 468300, 545100]], [75, [224400, 317900, 402900, 494200, 575200]], [80, [236100, 334600, 424000, 520100, 605300]], [85, [247800, 351400, 445200, 546000, 635400]], [90, [259500, 368100, 466300, 571900, 665600]], [95, [271200, 384800, 487400, 597800, 695700]], [100, [282900, 401600, 508600, 623700, 725800]]];
  function fee5() { try { if (typeof FEE5 !== 'undefined' && FEE5 && FEE5.length) return FEE5; } catch (e) {} return FEE_FALLBACK; }
  function won(n) { try { return Number(n).toLocaleString('ko-KR') + '원'; } catch (e) { return String(n) + '원'; } }
  function feeTableHtml() {
    var f5 = fee5();
    var tiers = ['1구간 (2.5톤 미만)', '2구간 (2.5~4톤)', '3구간 (4~8톤 · 5톤 공차)', '4구간 (8~12톤 · 5톤 적재)', '5구간 (12톤 이상 · 트레일러)'];
    var rows = '';
    rows += '<table style="width:100%;border-collapse:collapse;font-size:12.5px;line-height:1.45;background:#fff;">';
    rows += '<thead><tr style="background:#0f172a;color:#fff;"><th style="padding:6px 4px;border:1px solid #334155;">거리</th>';
    for (var t = 0; t < tiers.length; t++) rows += '<th style="padding:6px 4px;border:1px solid #334155;font-size:11.5px;">' + tiers[t] + '</th>';
    rows += '</tr></thead><tbody>';
    for (var i = 0; i < f5.length; i++) {
      var r = f5[i] || [];
      rows += '<tr' + (i % 2 ? ' style="background:#f8fafc;"' : '') + '><td style="padding:5px 4px;border:1px solid #cbd5e1;font-weight:800;text-align:center;">' + r[0] + 'km</td>';
      for (var k = 0; k < 5; k++) rows += '<td style="padding:5px 3px;border:1px solid #cbd5e1;text-align:right;white-space:nowrap;">' + won((r[1] || [])[k] || 0) + '</td>';
      rows += '</tr>';
    }
    rows += '</tbody></table>';
    var head = '<div style="display:flex;align-items:center;gap:8px;padding:12px 14px;background:linear-gradient(135deg,#0b1220,#1e3a8a);color:#fff;position:sticky;top:0;z-index:5;">'
      + '<b style="font-size:17px;letter-spacing:-.3px;">표준 요금표</b>'
      + '<span style="font-size:11.5px;opacity:.85;">국토교통부 구난요금(부가세 포함)</span>'
      + '<span style="flex:1 1 auto;"></span>'
      + '<button type="button" id="rk800-ft-x" aria-label="표준 요금표 닫기" style="width:36px;height:36px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.12);color:#fff;font-size:18px;font-weight:900;cursor:pointer;">✕</button>'
      + '</div>';
    var body = '<div style="padding:12px 12px 28px;max-width:760px;margin:0 auto;">'
      + '<p style="margin:0 0 8px;font-size:12.5px;color:#334155;">기본 견인(10km 기준) 및 거리별 표준 견인요금입니다. 부가세 포함 · 100km 초과는 10km당 가산.</p>'
      + rows
      + '<h3 style="margin:16px 0 6px;font-size:14.5px;color:#0f172a;">할증 기준</h3>'
      + '<ul style="margin:0 0 4px;padding-left:18px;font-size:13px;line-height:1.7;color:#0f172a;">'
      + '<li>야간(밤 8시~아침 6시) <b>30%</b> · 심야 동일</li>'
      + '<li>휴일(일요일·공휴일) <b>30%</b> · 야간+휴일 합산 최대 <b>60%</b></li>'
      + '<li>고속도로 본선 작업 <b>10%</b></li>'
      + '<li>악천후(비·눈·안개) <b>30%</b></li>'
      + '<li>특수용도형(특장차) <b>30%</b> · 적재 중량 12톤 이상/적재 30% 이상 <b>30%</b></li>'
      + '<li>위험·협소 지역, 적재물 수습·캠프 하차(시간당 50,000원) 등은 현장 협의</li>'
      + '</ul>'
      + '<h3 style="margin:16px 0 6px;font-size:14.5px;color:#0f172a;">중장비·크레인(트레인) 시간 요금</h3>'
      + '<ul style="margin:0 0 4px;padding-left:18px;font-size:13px;line-height:1.7;color:#0f172a;">'
      + '<li><b>기본 4시간 804,800원</b> (5구간 기준)</li>'
      + '<li>4시간 초과분은 <b>시간당 201,200원</b> (804,800 ÷ 4 · 현장에서 20만 원 단위로 말해도 됨)</li>'
      + '<li>시작 시각과 종료 시각 <b>둘 다</b> 기준으로 총 작업시간 산정 — 자정을 넘겨 아침까지 이어도 끊지 않고 누적</li>'
      + '<li>현장에 크레인·트레일러·렉카가 여러 대면 <b>대수별로 각각</b> 산정</li>'
      + '<li><b>이동·대기 시간은 협의 사항</b> — 자동 포함하지 않고 확인 질문(포함 시 견적·청구 비고에 메모)</li>'
      + '</ul>'
      + '<h3 style="margin:16px 0 6px;font-size:14.5px;color:#0f172a;">기타</h3>'
      + '<ul style="margin:0 0 10px;padding-left:18px;font-size:13px;line-height:1.7;color:#0f172a;">'
      + '<li>하체작업(에어공급·챔버해제·샤프트 등)은 1건 기본 적용, 추가 작업은 현장 확인 후 사전 고지 협의</li>'
      + '<li>구난장비(크레인·윈치) 비용은 별도 · 윈치는 구난장비 기본료의 40% 기준</li>'
      + '<li>표에 없는 조합(예: 5톤 특장 + 고속도로 야간)은 임의로 계산하지 않고 확인 후 안내합니다</li>'
      + '<li><b>최종 금액은 현장에서 기사님과 합의</b>로 확정됩니다 · 출동 접수 <b>1599-4984</b></li>'
      + '</ul>'
      + '<p style="margin:0;font-size:11.5px;color:#64748b;">※ 이 화면은 소리를 내지 않습니다. 닫기는 오른쪽 위 ✕ · 휴대폰 뒤로가기 · "닫아"로 하세요.</p>'
      + '</div>';
    return head + '<div style="background:#f1f5f9;min-height:calc(100% - 60px);">' + body + '</div>';
  }
  function feeTableClose() {
    var o = el(FEETBL_ID);
    if (o) { try { o.parentNode.removeChild(o); } catch (e) {} }
    try { document.documentElement.style.overflow = ''; document.body.style.overflow = ''; } catch (e2) {}
  }
  function feeTableOpen() {
    feeTableClose();
    var o = document.createElement('div');
    o.id = FEETBL_ID;
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', '표준 요금표 전체화면');
    o.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;width:100vw;height:100vh;height:100dvh;z-index:2147483000;background:#f1f5f9;color:#0f172a;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;';
    o.innerHTML = feeTableHtml();
    document.body.appendChild(o);
    try { document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; } catch (e1) {}
    var x = el('rk800-ft-x');
    if (x) x.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); feeTableClose(); };
    try {
      o.addEventListener('click', function (ev) { if (ev.target === o) feeTableClose(); });
      if (!window._rk800EscHooked) {
        window._rk800EscHooked = 1;
        document.addEventListener('keydown', function (ev) { if (ev && ev.key === 'Escape') { feeTableClose(); routeClose(); } }, true);
      }
    } catch (e2) {}
    try { if (window.__rkStat) window.__rkStat('fee_table_open', 'fullscreen'); } catch (e3) {}
    return true;
  }
  global.rk800FeeTableOpen = feeTableOpen;
  global.rk800FeeTableClose = feeTableClose;
  global.rk800FeeTableIsOpen = function () { return !!el(FEETBL_ID); };

  /* ── 말로 경로 지도 (지명 geocode → OSRM 경로 → 지도 오버레이) ─────────── */
  function fen(s) { return String(s || '').toLowerCase().replace(/\s+/g, '').replace(/[.,!?~"'()\-]/g, ''); }
  function geocode(q) {
    var clean = String(q || '').replace(/\s+/g, ' ').trim();
    if (!clean) return Promise.resolve(null);
    var tries = [clean];
    if (/IC|나들목|톨게이트/i.test(clean)) tries.push(clean.replace(/\s*(IC|나들목|톨게이트)\s*/ig, ' ').trim());
    tries.push(clean + ' 대한민국');
    function one(qq) {
      var url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=3&accept-language=ko&countrycodes=kr&q=' + encodeURIComponent(qq);
      return fetch(url, { headers: { 'Accept': 'application/json' } }).then(function (r) { return r.json(); }).then(function (arr) {
        if (arr && arr.length) {
          var best = arr[0];
          return { lat: parseFloat(best.lat), lng: parseFloat(best.lon), name: String(best.display_name || qq).split(',')[0].trim() || qq, raw: best.display_name || qq };
        }
        return null;
      }).catch(function () { return null; });
    }
    var p = Promise.resolve(null), chain = Promise.resolve();
    tries.forEach(function (q2) {
      chain = chain.then(function (found) { if (found) return found; return one(q2); });
    });
    return chain;
  }
  function routeBetween(from, to) {
    return new Promise(function (resolve) {
      Promise.all([from.lat != null ? Promise.resolve(from) : geocode(from.name), geocode(to.name)]).then(function (pair) {
        var o = pair[0], d = pair[1];
        if (!o || !d) { resolve({ ok: false, error: 'geocode', from: o, to: d }); return; }
        var oUrl = dUrl(o.lat, o.lng, d.lat, d.lng);
        fetch(oUrl).then(function (r) { return r.json(); }).then(function (j) {
          if (j && j.routes && j.routes[0]) {
            var rt = j.routes[0];
            resolve({ ok: true, o: o, d: d, km: Math.round(rt.distance / 100) / 10, min: Math.round((rt.duration || 0) / 60), coords: (rt.geometry && rt.geometry.coordinates) || [] });
          } else resolve({ ok: false, error: 'route', o: o, d: d });
        }).catch(function () { resolve({ ok: false, error: 'route', o: o, d: d }); });
      });
    });
  }
  function dUrl(lat1, lng1, lat2, lng2) {
    return 'https://router.project-osrm.org/route/v1/driving/' + lng1 + ',' + lat1 + ';' + lng2 + ',' + lat2 + '?overview=full&geometries=geojson&alternatives=false&steps=false';
  }
  function routeClose() { var o = el(ROUTE_ID); if (o) { try { o.parentNode.removeChild(o); } catch (e) {} } try { document.documentElement.style.overflow = ''; document.body.style.overflow = ''; } catch (e2) {} }
  function routeOpen(opts) {
    opts = opts || {};
    var from = opts.from || '현재 위치', to = opts.to || '';
    routeClose();
    var o = document.createElement('div');
    o.id = ROUTE_ID;
    o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', '경로 지도');
    o.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;width:100vw;height:100vh;height:100dvh;z-index:2147483000;background:#f8fafc;color:#0f172a;overflow-y:auto;-webkit-overflow-scrolling:touch;';
    o.innerHTML = '<div style="display:flex;align-items:center;gap:8px;padding:12px 14px;background:linear-gradient(135deg,#0b1220,#1e3a8a);color:#fff;position:sticky;top:0;z-index:5;">'
      + '<b style="font-size:16px;">경로 지도</b><span id="rk800-rt-ttl" style="font-size:12px;opacity:.9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 auto;"></span>'
      + '<button type="button" id="rk800-rt-x" aria-label="경로 지도 닫기" style="width:36px;height:36px;border-radius:10px;border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.12);color:#fff;font-size:18px;font-weight:900;cursor:pointer;">✕</button></div>'
      + '<div style="padding:10px 12px 30px;max-width:760px;margin:0 auto;">'
      + '<div id="rk800-rt-sum" style="font-size:14px;font-weight:800;color:#0f172a;line-height:1.5;padding:10px 12px;background:#fff;border:1px solid #cbd5e1;border-radius:12px;margin-bottom:10px;">경로를 확인하고 있어요…</div>'
      + '<div id="rk800-rt-map" style="width:100%;position:relative;background:#e2e8f0;border-radius:14px;overflow:hidden;min-height:280px;"></div>'
      + '<p style="margin:8px 0 0;font-size:11.5px;color:#64748b;">지도·경로: OpenStreetMap · OSRM (무료 공개 데이터) · 실제 교통 상황과 다를 수 있습니다.</p>'
      + '</div>';
    document.body.appendChild(o);
    try { document.documentElement.style.overflow = 'hidden'; document.body.style.overflow = 'hidden'; } catch (e1) {}
    var x = el('rk800-rt-x');
    if (x) x.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); routeClose(); };
    var ttl = el('rk800-rt-ttl'); if (ttl) ttl.textContent = from + ' → ' + to;
    routeBetween(opts.fromObj || { name: from }, { name: to }).then(function (r) {
      var sum = el('rk800-rt-sum'); var host = el('rk800-rt-map');
      if (!el(ROUTE_ID)) return;
      if (!r.ok) {
        var why = r.error === 'geocode' ? '출발지나 도착지 위치를 찾지 못했어요. 지명을 조금 더 정확히 말씀해 주세요.' : '경로를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.';
        if (sum) sum.textContent = why;
        if (host) host.innerHTML = '<div style="padding:20px;font-size:13px;color:#334155;">' + why + '<br>정확한 거리·요금은 1599-4984로 확인해 주세요.</div>';
        if (opts.speak) try { if (window.rk800SpeakText) window.rk800SpeakText(why); } catch (e) {}
        return;
      }
      var line = r.o.name + '에서 ' + r.d.name + '까지 약 ' + r.km + 'km, 약 ' + r.min + '분 걸립니다.';
      if (opts.truck) line += ' ' + opts.truck + ' 기준 견인 요금은 출동 접수 1599-4984로 확인해 주세요.';
      if (sum) sum.textContent = line;
      if (host) {
        try {
          if (typeof window.rkAppendRouteMap === 'function') {
            host.style.width = '100%';
            window.rkAppendRouteMap(host, { o: r.o, d: r.d, coords: r.coords, from: r.o.name, to: r.d.name, legs: [{ km: r.km, min: r.min }] });
            var rm = host.querySelector('.rk-route-map');
            if (rm) { try { rm.style.width = '100%'; rm.style.maxWidth = '100%'; } catch (eS) {} }
          } else {
            host.innerHTML = '<div style="padding:16px;font-size:13px;">' + line + '</div>';
          }
        } catch (eM) { host.innerHTML = '<div style="padding:16px;font-size:13px;">' + line + '</div>'; }
      }
      try {
        var linkRow = document.createElement('div');
        linkRow.style.cssText = 'display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;';
        var mk = function (label, href, bg) {
          var a = document.createElement('a'); a.textContent = label; a.href = href; a.target = '_blank'; a.rel = 'noopener';
          a.style.cssText = 'flex:1 1 140px;text-align:center;padding:10px 12px;border-radius:11px;font-weight:800;font-size:13px;text-decoration:none;color:#fff;background:' + bg + ';';
          return a;
        };
        linkRow.appendChild(mk('네이버 지도에서 보기', 'https://map.naver.com/v5/directions/' + encodeURIComponent(r.o.lng + ',' + r.o.lat + ',' + encodeURIComponent(r.o.name)) + '/' + encodeURIComponent(r.d.lng + ',' + r.d.lat + ',' + encodeURIComponent(r.d.name)) + '/-/car', '#03c75a'));
        linkRow.appendChild(mk('티맵으로 길안내', 'https://apis.openapi.sk.com/tmap/app/routes?appKey=&goalname=' + encodeURIComponent(r.d.name) + '&goalx=' + r.d.lng + '&goaly=' + r.d.lat, '#e11d48'));
        var s = el('rk800-rt-sum'); if (s && s.parentNode) s.parentNode.insertBefore(linkRow, s.nextSibling);
      } catch (eL) {}
      if (opts.speak) try { if (window.rk800SpeakText) window.rk800SpeakText(line); } catch (e) {}
      try { if (opts.onRoute) opts.onRoute(line, r); } catch (eC) {}
    });
    return true;
  }
  /* "A에서 B까지" 문장에서 출발·도착 해석 */
  function parseRouteCmd(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    var m = t.match(/(.+?)\s*(?:에서|부터)\s*(?:경유\s*(.+?)\s*)?(.+?)\s*까지/);
    var from = '', to = '';
    if (m) { from = String(m[1] || '').replace(/^(레키야|레키)\s*/, '').trim(); to = String(m[3] || '').trim(); }
    else {
      var m2 = t.match(/(.+?)\s*까지\s*(?:가는\s*길|경로|거리|얼마나|몇\s*킬로|몇km|요금)/);
      if (m2) { from = '현재 위치'; to = String(m2[1] || '').replace(/^(레키야|레키)\s*/, '').trim(); }
    }
    var truck = '';
    var mt = t.match(/([0-9]+(?:\.[0-9]+)?|이점오|삼점오|일|이|삼|사|오|육|칠|팔|구|십|이십오)\s*톤\s*(윙바디|윙|트레일러|추레라|덤프|탑차|냉동탑차|카고|트럭|특장|리프트)?/);
    if (mt) {
      var nm = { '이점오': '2.5', '삼점오': '3.5', '일': '1', '이': '2', '삼': '3', '사': '4', '오': '5', '육': '6', '칠': '7', '팔': '8', '구': '9', '십': '10', '이십오': '25' };
      truck = (nm[mt[1]] || mt[1]) + '톤' + (mt[2] ? ' ' + mt[2] : '');
    }
    if (from) from = from.replace(/(에서|부터)$/, '').trim();
    if (/지금\s*내\s*위치|현재\s*위치|내\s*위치|여기|현위치/.test(from)) from = '현재 위치';
    to = to.replace(/(까지|IC|나들목)$/i, function (x) { return /IC|나들목/i.test(x) ? x : ''; }).trim();
    return { from: from, to: to, truck: truck };
  }
  function routeOpenFromCmd(cmd, opts) {
    opts = opts || {};
    var p = parseRouteCmd(cmd);
    if (!p.to) return false;
    var go = function (lat, lng, nm) {
      var fromObj = (p.from && p.from !== '현재 위치') ? { name: p.from } : { lat: lat, lng: lng, name: nm || '현재 위치' };
      routeOpen({ from: (p.from && p.from !== '현재 위치') ? p.from : (nm || '현재 위치'), to: p.to, fromObj: fromObj, truck: p.truck, speak: opts.speak });
    };
    if (p.from && p.from !== '현재 위치') { go(null, null, ''); return true; }
    try {
      if (typeof lastLat !== 'undefined' && lastLat && typeof lastLng !== 'undefined' && lastLng) { go(lastLat, lastLng, (typeof lastPlace !== 'undefined' && lastPlace) ? lastPlace : '현재 위치'); return true; }
    } catch (e0) {}
    try {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function (pos) {
          go(pos.coords.latitude, pos.coords.longitude, '현재 위치');
        }, function () { go(37.5665, 126.9780, '서울'); }, { timeout: 2500, maximumAge: 60000 });
        return true;
      }
    } catch (e1) {}
    go(37.5665, 126.9780, '서울');
    return true;
  }
  global.rk800RouteOpen = routeOpen;
  global.rk800RouteClose = routeClose;
  global.rk800RouteOpenFromCmd = routeOpenFromCmd;
  global.rk800RouteIsOpen = function () { return !!el(ROUTE_ID); };
  global.rk800ParseRoute = parseRouteCmd;

  /* ── 부품 도감 학습(운영자 키 있을 때만) ──────────────────────────────── */
  function partsLearn(payload) {
    var k = window._rkAdminKey || '';
    if (!k) return Promise.resolve({ ok: false, error: 'admin_key_required' });
    return fetch(W + '/api/parts/learn', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Rekka-Key': k }, body: JSON.stringify(payload || {}) })
      .then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: 'net' }; });
  }
  global.rk800PartsLearn = partsLearn;

  /* ── 서류함 열기 (open_doc) — assets/doc-index-v800.json 인덱스로 찾기 ─────── */
  var DOC_INDEX = null;
  var DOC_OVERLAY_ID = 'rk800-doc';
  function docClose() { var o = el(DOC_OVERLAY_ID); if (o) { try { o.parentNode.removeChild(o); } catch (e) {} } try { document.documentElement.style.overflow = ''; document.body.style.overflow = ''; } catch (e2) {} }
  function docIndexLoad() {
    if (DOC_INDEX) return Promise.resolve(DOC_INDEX);
    return fetch('assets/doc-index-v800.json?v=800h', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { DOC_INDEX = j || { aliases: {}, docs: [] }; return DOC_INDEX; })
      .catch(function () { DOC_INDEX = { aliases: {}, docs: [] }; return DOC_INDEX; });
  }
  function docFlat(x) { return String(x || '').toLowerCase().replace(/\s+/g, '').replace(/[·.,\/\-]/g, ''); }
  function docFind(idx, spoken) {
    var sp = docFlat(spoken);
    var aliases = idx.aliases || {}, docs = idx.docs || [];
    var canonical = '';
    Object.keys(aliases).forEach(function (k) {
      if (canonical) return;
      if (docFlat(k) === sp || docFlat(k).indexOf(sp) >= 0 || sp.indexOf(docFlat(k)) >= 0) canonical = k;
      (aliases[k] || []).forEach(function (a) { if (!canonical && (docFlat(a) === sp || sp.indexOf(docFlat(a)) >= 0)) canonical = k; });
    });
    var keys = canonical ? [docFlat(canonical)] : [sp];
    if (canonical) (aliases[canonical] || []).forEach(function (a) { keys.push(docFlat(a)); });
    for (var i = 0; i < docs.length; i++) {
      var d = docs[i] || {};
      var names = [d.name, d.title].concat(d.aliases || []).filter(Boolean).map(docFlat);
      for (var j = 0; j < names.length; j++) {
        if (names[j] && (keys.indexOf(names[j]) >= 0 || names[j].indexOf(sp) >= 0 || sp.indexOf(names[j]) >= 0)) return { doc: d, canonical: canonical || d.name || spoken };
      }
    }
    return { doc: null, canonical: canonical || spoken };
  }
  function docViewerOpen(d) {
    docClose();
    var o = document.createElement('div');
    o.id = DOC_OVERLAY_ID; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', String(d.name || '서류'));
    o.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;width:100vw;height:100vh;height:100dvh;z-index:2147483000;background:#0f172a;color:#e2e8f0;overflow:auto;display:flex;flex-direction:column;';
    var type = String(d.type || '').toLowerCase();
    var bodyHtml = '';
    if (type === 'pdf') bodyHtml = '<iframe src="' + String(d.path).replace(/"/g, '') + '#view=FitH" style="flex:1 1 auto;width:100%;border:0;background:#fff;min-height:70vh;"></iframe>';
    else bodyHtml = '<div id="rk800-doc-scroll" style="flex:1 1 auto;overflow:auto;padding:10px;text-align:center;"><img id="rk800-doc-img" src="' + String(d.path).replace(/"/g, '') + '" alt="' + String(d.name || '').replace(/"/g, '') + '" style="max-width:100%;height:auto;background:#fff;border-radius:8px;transition:width .15s;"></div>';
    o.innerHTML = '<div style="display:flex;align-items:center;gap:8px;padding:12px 14px;background:#0b1220;position:sticky;top:0;z-index:5;">'
      + '<b style="font-size:16px;">' + String(d.name || '서류').replace(/</g, '&lt;') + '</b><span style="flex:1 1 auto;"></span>'
      + (type === 'pdf' ? '' : '<button type="button" id="rk800-doc-zoom" style="height:34px;padding:0 12px;border-radius:9px;border:1px solid #475569;background:#1e293b;color:#fff;font-weight:800;cursor:pointer;">확대</button>')
      + '<button type="button" id="rk800-doc-x" aria-label="서류 닫기" style="width:36px;height:36px;border-radius:10px;border:1px solid #475569;background:#1e293b;color:#fff;font-size:18px;font-weight:900;cursor:pointer;">✕</button></div>'
      + bodyHtml + '<p style="margin:0;padding:8px 12px 14px;font-size:11.5px;color:#94a3b8;">소리 없음 · 닫기는 ✕ · ESC · "닫아" · 음성 대화는 계속됩니다.</p>';
    document.body.appendChild(o);
    try { document.documentElement.style.overflow = 'hidden'; } catch (e1) {}
    var x = el('rk800-doc-x'); if (x) x.onclick = function (ev) { if (ev && ev.preventDefault) ev.preventDefault(); docClose(); };
    var zb = el('rk800-doc-zoom'), im = el('rk800-doc-img'), zoomed = false;
    if (zb && im) zb.onclick = function () { zoomed = !zoomed; im.style.width = zoomed ? '210%' : '100%'; im.style.maxWidth = zoomed ? 'none' : '100%'; zb.textContent = zoomed ? '원래 크기' : '확대'; };
    return true;
  }
  function docOpen(text) {
    var raw = String(text || '').replace(/\s+/g, ' ').trim();
    var nm = raw.replace(/^(레키야|레키)\s*/, '').replace(/\s*(열어줘|열어|보여줘|보여|띄워줘|띄워|열람|화면에|전체화면|전체 화면|좀|줘)+$/g, '').trim();
    /* 구난동의서는 새 PNG 양식이 아니라 앱에 원래 있던 구난동의서 화면(openConsent)을 바로 연다 — 별칭(분할/분활 동의서·동의서 양식 등)도 여기로 */
    if (/(구난\s*동의|구난동의| 군안\s*동의|군안동|구난동|고난\s*동의|분할\s*(작업\s*)?동의|분할작업동의|분할동의|분활\s*동의|분활동의|동의서|사인\s*받을\s*서류|차주\s*동의)/.test(nm + ' ' + raw)) {
      enterChatSafe();
      try {
        if (typeof window.rk800OrigRespond === 'function') window.rk800OrigRespond('구난동의서 열어줘');
      } catch (eCon0) {}
      return Promise.resolve({ ok: true, existing: 'consent' });
    }
    return docIndexLoad().then(function (idx) {
      var f = docFind(idx, nm);
      if (f.doc && f.doc.path) {
        enterChatSafe(); docViewerOpen(f.doc);
        addBubSafe('ai', f.doc.name + ' 화면에 열었습니다. 음성 대화는 그대로 이어할 수 있어요.');
        return { ok: true, opened: f.doc.name, path: f.doc.path };
      }
      enterChatSafe();
      addBubSafe('ai', '아직 서류함에 ' + (f.canonical || nm) + '이(가) 없습니다 — 만들어서 띄워드릴까요?');
      try { if (window._rk800SpeakText) window._rk800SpeakText('아직 서류함에 ' + (f.canonical || nm) + '이 없습니다. 만들어서 띄워드릴까요?'); } catch (e0) {}
      return { ok: false, missing: f.canonical || nm };
    });
  }
  function docMatchText(t) {
    var flat = String(t || '').replace(/\s+/g, '');
    if (!/(열어|보여|띄워|전체화면|화면에|열람|꺼내|써|사인)/.test(flat)) return false;
    if (/요금표/.test(flat)) return false;   /* 표준 요금표는 전체화면 요금표 오버레이가 담당 */
    return /(분할\s*동의서|분할\s*작업\s*동의서|분할\s*작업동의서|구난\s*동의서|구난서|동의서|견적서|청구서|청구표|사업자\s*등록증|약정서|제휴\s*약정|정산\s*약정)/.test(t);
  }
  global.rk800DocOpen = docOpen;
  global.rk800DocViewerOpen = docViewerOpen;
  global.rk800DocClose = docClose;
  global.rk800DocIsOpen = function () { return !!el(DOC_OVERLAY_ID); };

  /* ── respond 래퍼: 표준 요금표·경로 지도 명령을 먼저 받는다 ──────────────── */
  var ORIG_RESPOND = null;
  function hookRespond() {
    try {
      if (typeof window.respond === 'function' && !window.respond.__rk800ft) ORIG_RESPOND = window.respond;
      if (typeof window.respond !== 'function' || window.respond.__rk800ft) return;
      var orig = window.respond;
      ORIG_RESPOND = orig;
      var w = function (text) {
        try {
          var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
          var flat = t.replace(/\s+/g, '');
          /* 열린 오버레이 닫기 */
          if ((el(FEETBL_ID) || el(ROUTE_ID) || el(DOC_OVERLAY_ID)) && /^(닫아|닫아줘|닫어|창닫아|창닫아줘|뒤로|뒤로가기|나가|나가기|그만|그만봐|치워|아니야|아니|아니에요|그거아니야|그거아니에요|내려|내려줘|취소|취소해)$/.test(flat)) {
            var wasDoc = !!el(DOC_OVERLAY_ID);
            feeTableClose(); routeClose(); docClose();
            addBubSafe('ai', '닫았습니다.');
            try { if (wasDoc && window.rk800SpeakText) window.rk800SpeakText('닫았습니다.'); } catch (eCd) {}
            return;
          }
          /* 서류 열기(open_doc) — '분할 동의서 열어줘' 등 */
          if (docMatchText(t) && !/(견적|청구|요금)\s*(계산|산정|내줘|해줘|만들)/.test(t)) {
            docOpen(t);
            return;
          }
          /* 표준 요금표 → 전체 화면 */
          if (/(표준\s*요금표|요금표|표준요금|견인\s*요금표|구난\s*요금표)/.test(t)
              && /(띄워|보여|열어|열|켜|전체|크게|화면|보자|보기|봐|줘)/.test(t)
              && !/(견적|계산서|청구|이미지|뽑|만들|보내|문자)/.test(t)
              || /^(표준\s*)?요금표(전체화면|전체)?$/.test(flat)) {
            enterChatSafe();
            feeTableOpen();
            addBubSafe('ai', '표준 요금표를 전체 화면으로 열었습니다. 위아래로 넘겨 보시고, 닫을 때는 ✕ 또는 "닫아"라고 말씀해 주세요.');
            return;
          }
          /* 경로 지도 — "A에서 B까지" 또는 "B까지 경로/거리/얼마나 걸려" */
          if (/(IC|나들목|톨게이트|역|터미널|공항|휴게소|해수욕장|에서\s*.+?\s*까지|부터\s*.+?\s*까지)/i.test(t)
              && /(에서|부터)\s*.+?\s*까지/.test(t)) {
            var p = parseRouteCmd(t);
            if (p.from && p.to && p.to.length >= 1) {
              enterChatSafe();
              routeOpenFromCmd(t, { speak: false });
              addBubSafe('ai', '경로 지도를 띄웠습니다. ' + p.from + ' → ' + p.to + (p.truck ? ' (' + p.truck + ')' : ''));
              return;
            }
          }
          if (/까지\s*(경로|가는\s*길|지도|얼마나\s*걸|몇\s*킬로|몇\s*km)/i.test(t) && !/견인\s*요금|견적|요금\s*얼마/.test(t)) {
            var p2 = parseRouteCmd(t);
            if (p2.to) {
              enterChatSafe();
              routeOpenFromCmd(t, { speak: false });
              addBubSafe('ai', '경로 지도를 띄웠습니다. ' + (p2.from || '현재 위치') + ' → ' + p2.to);
              return;
            }
          }
        } catch (e0) {}
        if (orig.__rkb === 1) return orig.call(this, text);
        return orig.apply(this, arguments);
      };
      w.__rk800ft = 1;
      window.respond = w;
      try { respond = w; } catch (e1) {}
    } catch (e) {}
  }
  window.rk800OrigRespond = function (t) {
    try { if (ORIG_RESPOND) return ORIG_RESPOND.call(window, t); } catch (e) {}
    try { if (typeof window.respond === 'function' && !window.respond.__rk800ft) return window.respond(t); } catch (e2) {}
    return undefined;
  };
  hookRespond();
  window.rk800HookRespond = hookRespond;
  var _hkN = 0; var _hkT = setInterval(function () { _hkN++; hookRespond(); if ((window.respond && window.respond.__rk800ft) || _hkN > 120) clearInterval(_hkT); }, 500);

  /* 창 닫기(뒤로/상단 닫기)에도 오버레이를 함께 닫는다 */
  (function hookClose() {
    try {
      ['rkTopClose', 'rkCloseTopOverlay', 'rkHomeReset'].forEach(function (n) {
        var f = window[n];
        if (typeof f === 'function' && !f.__rk800ft) {
          var w = function () { try { feeTableClose(); routeClose(); docClose(); } catch (e) {} return f.apply(this, arguments); };
          w.__rk800ft = 1; window[n] = w;
        }
      });
    } catch (e) {}
  })();
})(window);
