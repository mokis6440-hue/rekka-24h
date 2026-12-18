/* ══════════════════════════════════════════════════════════════════════════
   v794 — 구난동의서·계산기·전화모드·레키크기·회의모드·홍보영화·출동 장바구니
     (사장님 확정 2026-12-18 12:4x~13:2x)
   ① 구난동의서 1 ↔ 2-1 ↔ 2-2 탭·스와이프 + 한글 작성·서명·녹음 설명
   ② 보험사 긴급출동 비용 안내(공개 확인 KB손보·현대해상만 / 나머지는 개별 계약 문구)
   ③ [출동 장바구니] — 차량번호별 localStorage · 현장세트·계산기·동의서 공용
      · [전체 저장] [한 번에 보내기] · 관리자 인증(RK-XXXX) 때만 계약단가·정산·ERP 열림
   ④ 거리 계산 → 상단 1번 메인 모니터에 경로 지도(출발 → 경유지 → 도착 · km · [내비 열기])
   ⑤ 목소리 톤별 레키 패밀리 자동 매칭 · 음성방 스피커폰 출력 튜닝
   ⑥ 사용탭(이용설명서)·[구성] 목록 최신 안내 (3방 스와이프·바둑판 2~8칸·현장 4컷+계기판 4컷·
      구난동의서·레키 패밀리) — 고객용 글에 관리자 번호를 넣지 않는다
   이모지 금지 — 그림문자 없이 SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.__rkV794) return;
  global.__rkV794 = 1;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return [].slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function ce(tag, cls) { var e = document.createElement(tag); if (cls) e.className = cls; return e; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function toast(m) { try { if (global.setToast) global.setToast(m); else if (global.toast) global.toast(m); } catch (e) {} }
  function shown(el) {
    if (!el || el.hidden) return false;
    try { if (getComputedStyle(el).display === 'none') return false; } catch (e) {}
    var r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  }
  function copyText(txt, cb) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(txt).then(function () { if (cb) cb(true); }, function () { if (cb) cb(false); });
        return;
      }
    } catch (e) {}
    try {
      var ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta);
      if (cb) cb(true);
    } catch (e2) { if (cb) cb(false); }
  }
  function dlBlob(name, blob) {
    try {
      var u = URL.createObjectURL(blob), a = document.createElement('a');
      a.href = u; a.download = name; a.rel = 'noopener';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { a.remove(); URL.revokeObjectURL(u); } catch (e) {} }, 900);
      return true;
    } catch (e) { return false; }
  }
  function dataUrlToBlob(du) {
    try {
      var p = String(du || '').split(',');
      if (p.length < 2) return null;
      var m = /:(.*?);/.exec(p[0]) || [];
      var mime = m[1] || 'image/jpeg';
      var bin = atob(p[1]), len = bin.length, arr = new Uint8Array(len);
      for (var i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: mime });
    } catch (e) { return null; }
  }
  function canAdmin() {
    try { return !!String(localStorage.getItem('rk_admin_key_v1') || '').trim(); } catch (e) { return false; }
  }

  /* ══ ① 보험사 긴급출동 비용 안내 — 공통 문구 ════════════════════════════ */
  var INS_HTML = '<b>보험사별 긴급출동 비용 안내</b>'
    + '<div>공식 확인된 공개 기준은 <strong>KB손해보험 · 현대해상</strong> 두 곳뿐입니다. '
    + '가입자 기본 특약(대개 10km 무료, 일부 30km)과 초과 거리 유상 기준(현대해상 2,200원/km · KB손보 2,000원/km 수준 — KB손보 고장출동 16,500원 · 일반견인 55,000원+초과 2,000원/km, 차종·특약에 따라 다름)만 참고로 안내합니다.</div>'
    + '<div style="margin-top:5px;">그 밖의 보험사는 <strong>각 보험사별로 출동 업체와 개별 계약이 돼 있어 정확한 비용은 가입 보험사 또는 출동 업체 확인(1599-4984)이 필요합니다.</strong></div>';
  var INS_TXT = '보험사별 긴급출동 비용은 공식 확인된 KB손해보험·현대해상 공개 기준(가입 특약 기본 10km 무료, 초과 거리 유상 2,000~2,200원/km 수준, 차종·특약 따라 다름)만 안내하고, 나머지 보험사는 각 보험사별로 출동 업체와 개별 계약이 돼 있어 정확한 비용은 가입 보험사 또는 출동 업체 확인(1599-4984)이 필요합니다.';
  global.RK_INS794 = { html: INS_HTML, text: INS_TXT };

  /* ══ ② 출동 장바구니 — 차량번호별 localStorage (현장세트·계산기·동의서 공용) ══ */
  var CART_KEY = 'rk-cart-v794-v1';
  function cartLoad() {
    try {
      var o = JSON.parse(localStorage.getItem(CART_KEY) || 'null');
      if (o && o.vehicles && typeof o.vehicles === 'object') return o;
    } catch (e) {}
    return { v: 794, cur: '', vehicles: {} };
  }
  function cartSave(o) {
    try { o.updated = Date.now(); localStorage.setItem(CART_KEY, JSON.stringify(o)); } catch (e) {}
  }
  function plateNorm(p) { return String(p || '').replace(/\s+/g, '').toUpperCase(); }
  function cartEnsure(plate) {
    var o = cartLoad(), p = plateNorm(plate) || '번호미정';
    if (!o.vehicles[p]) {
      o.vehicles[p] = { plate: p, updatedAt: Date.now(), photos: {}, calc: null, consent: null, field: null, extras: [], notes: '', route: null };
    }
    return { o: o, p: p, v: o.vehicles[p] };
  }
  function cartTouch(plate, fn) {
    var r = cartEnsure(plate);
    try { fn(r.v, r.o); } catch (e) {}
    r.v.updatedAt = Date.now();
    cartSave(r.o);
    scheduleBars();
    return r.v;
  }
  function cartList() {
    var o = cartLoad(), arr = [];
    for (var k in o.vehicles) if (Object.prototype.hasOwnProperty.call(o.vehicles, k)) arr.push(o.vehicles[k]);
    arr.sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    return arr;
  }
  function cartCurPlate() {
    var o = cartLoad();
    if (o.cur && o.vehicles[o.cur]) return o.cur;
    var list = cartList();
    return list.length ? list[0].plate : '';
  }
  function cartSetCur(p) {
    var o = cartLoad(), pn = plateNorm(p);
    if (!pn) return '';
    if (!o.vehicles[pn]) o.vehicles[pn] = { plate: pn, updatedAt: Date.now(), photos: {}, calc: null, consent: null, field: null, extras: [], notes: '', route: null };
    o.cur = pn; cartSave(o);
    try { window.dispatchEvent(new CustomEvent('rk-cart:change', { detail: { plate: pn } })); } catch (e) {}
    return pn;
  }
  function photoCount(v) { var n = 0; for (var k in (v && v.photos) || {}) n++; return n; }
  function cartSummary(plate) {
    var p = plateNorm(plate) || cartCurPlate();
    if (!p) return { plate: '', photos: 0, hasCalc: false, hasConsent: false, extras: 0, lights: { odo: 'r', plate: 'r', body: 'r' } };
    var o = cartLoad(), v = o.vehicles[p] || { photos: {}, extras: [] };
    var ph = v.photos || {};
    function hasAny(keys) { for (var i = 0; i < keys.length; i++) if (ph[keys[i]]) return 'g'; return 'r'; }
    function passAny(keys) { for (var i = 0; i < keys.length; i++) if (ph[keys[i]] && ph[keys[i]].passed) return true; return false; }
    function light(keys) {
      var have = 0, pass = 0;
      keys.forEach(function (k) { if (ph[k]) { if (ph[k].passed) pass++; else have++; } });
      if (have >= keys.length) return 'g';
      if (have > 0) return 'y';
      if (pass >= keys.length) return 'p';
      return 'r';
    }
    var lights = {
      odo: light(['odo1', 'odo2', 'odo3', 'odo4']),
      plate: light(['plateF', 'plateR']),
      body: light(['axle', 'under', 'cargo'])
    };
    var extras = (v.extras || []).reduce(function (a, x) { return a + (Number(x.cost) || 0); }, 0);
    return { plate: p, photos: photoCount(v), hasCalc: !!v.calc, hasConsent: !!v.consent, extras: extras, lights: lights, vehicle: v };
  }
  function cartText(plate) {
    var p = plateNorm(plate) || cartCurPlate();
    var o = cartLoad(), v = o.vehicles[p] || {};
    var L = ['[렉카연대 현장 출동 장바구니]'];
    if (p) L.push('차량번호: ' + p);
    if (v.field) {
      L.push('--- 현장 출동 세트 ---');
      if (v.field.summary) L.push(String(v.field.summary).replace(/^\[현장 출동 세트\]\n?/, ''));
      L.push('사진 ' + photoCount(v) + '장');
    }
    if (v.route) L.push('경로: ' + (v.route.text || '') + (v.route.km ? ' · ' + v.route.km + 'km' : ''));
    if (v.calc) {
      L.push('--- 표준요금 계산 ---');
      if (v.calc.lines) L.push(v.calc.lines.join('\n'));
      if (v.calc.total) L.push('합계: ' + v.calc.total);
    }
    if (v.extras && v.extras.length) {
      L.push('--- 별도 장비 · 추가 협의 비용 ---');
      v.extras.forEach(function (x) { L.push('· ' + (x.name || '항목') + ': ' + (Number(x.cost) || 0).toLocaleString() + '원'); });
    }
    if (v.consent) {
      L.push('--- 구난동의서 ---');
      if (v.consent.car) L.push('사고 차량: ' + v.consent.car);
      if (v.consent.owner) L.push('차주: ' + v.consent.owner);
      if (v.consent.place) L.push('장소: ' + v.consent.place);
      if (v.consent.total) L.push('총액: ' + v.consent.total);
      if (v.consent.note) L.push('특이사항: ' + v.consent.note);
      if (v.consent.signed) L.push('서명: 완료');
      if (v.consent.recorded) L.push('현장 동의 녹음: 완료');
    }
    if (v.notes) L.push('메모: ' + v.notes);
    L.push('※ ' + INS_TXT);
    return L.join('\n');
  }
  function cartPhotos(plate) {
    var p = plateNorm(plate) || cartCurPlate();
    var o = cartLoad(), v = o.vehicles[p] || {};
    var out = [], ph = v.photos || {};
    for (var k in ph) if (Object.prototype.hasOwnProperty.call(ph, k) && ph[k] && ph[k].dataUrl) {
      out.push({ slot: k, name: ph[k].name || ('현장_' + k + '.jpg'), dataUrl: ph[k].dataUrl });
    }
    return out;
  }
  function cartDownloadAll(plate) {
    var arr = cartPhotos(plate);
    if (!arr.length) { toast('장바구니에 저장할 사진이 없어요.'); return 0; }
    arr.forEach(function (x, i) {
      var b = dataUrlToBlob(x.dataUrl);
      if (b) setTimeout(function () { dlBlob(x.name, b); }, i * 260);
    });
    toast('현장 사진 ' + arr.length + '장을 내 폰에 저장합니다.');
    return arr.length;
  }
  function cartShareAll(plate) {
    var txt = cartText(plate);
    var arr = cartPhotos(plate);
    var files = [];
    try {
      if (navigator.canShare && typeof File === 'function') {
        arr.slice(0, 10).forEach(function (x) {
          var b = dataUrlToBlob(x.dataUrl);
          if (b) { try { files.push(new File([b], x.name, { type: b.type || 'image/jpeg' })); } catch (e) {} }
        });
      }
    } catch (e) {}
    if (arr.length && files.length && navigator.canShare && navigator.canShare({ files: files })) {
      try {
        navigator.share({ title: '렉카연대 현장 출동 장바구니', text: txt, files: files }).then(function () {}, function () {});
        return true;
      } catch (e2) {}
    }
    if (arr.length && navigator.share && !files.length) {
      try { navigator.share({ title: '렉카연대 현장 출동 장바구니', text: txt }).then(function () {}, function () {}); return true; } catch (e3) {}
    }
    copyText(txt, function (ok) {
      toast(ok ? '장바구니 내용을 복사했어요 — 카톡·문자에 붙여 보내세요.' + (arr.length ? ' (사진은 [전체 저장]으로 보관)' : '') : '복사가 안 됐어요 — 길게 눌러 복사해 주세요.');
    });
    return false;
  }

  /* 장바구니 바 렌더 (계산기·동의서 공용) */
  function renderCartBar(host, ctx) {
    if (!host) return;
    var bar = host.querySelector('.rkcart794');
    if (!bar) {
      bar = ce('div', 'rkcart794');
      host.insertBefore(bar, host.firstChild);
    }
    var list = cartList();
    var cur = cartCurPlate();
    if (!cur) cur = '번호미정';
    var sm = cartSummary(cur);
    var vchips = list.slice(0, 6).map(function (v) {
      return '<button type="button" class="rc-chip' + (v.plate === cur ? ' on' : '') + '" data-rc-v="' + esc(v.plate) + '">' + esc(v.plate) + '</button>';
    }).join('');
    if (!list.length) vchips = '<span style="font-size:10.5px;color:#64748b;">아직 담긴 차량이 없어요 — 차량번호를 넣으면 자동으로 담깁니다.</span>';
    var L = sm.lights;
    function lamp(k, label) {
      var cls = k === 'g' ? 'g' : (k === 'y' ? 'y' : (k === 'p' ? 'p' : 'r'));
      var tx = k === 'g' ? '완료' : (k === 'y' ? '일부' : (k === 'p' ? '패스' : '누락'));
      return '<span class="rdf-light ' + cls + '"><i></i>' + label + ' ' + tx + '</span>';
    }
    var adm = canAdmin();
    var h = '<div class="rc-hd"><b>출동 장바구니</b>' + vchips + '</div>'
      + '<div class="rc-sum">'
      + '<span>사진 <b>' + sm.photos + '장</b></span>'
      + '<span>계산 <b>' + (sm.hasCalc ? '담김' : '없음') + '</b></span>'
      + '<span>동의서 <b>' + (sm.hasConsent ? '담김' : '없음') + '</b></span>'
      + (sm.extras ? '<span>별도비용 <b>' + sm.extras.toLocaleString() + '원</b></span>' : '')
      + '</div>'
      + (ctx === 'calc' || ctx === 'consent'
        ? '<div class="rc-sum" style="margin-bottom:7px;">' + lamp(L.odo, '계기판') + lamp(L.plate, '번호판') + lamp(L.body, '하체·적재물') + '</div>'
        : '')
      + (adm ? (function () {
        var cos = ['라이드', '금룡종합물류', 'B&G로지스', 'HJ로지스', 'D&B물류', '서림지에프', '한전 KND', '아시아나에어포트(주)'];
        var curCo = '라이드';
        try { curCo = localStorage.getItem('rk_co_sel_v794') || '라이드'; } catch (eCo) {}
        return '<div class="rc-hd" style="margin:0 0 7px;display:flex;align-items:center;gap:6px;flex-wrap:wrap;"><span style="font-size:10.5px;color:#92400e;font-weight:900;">업체별 계약단가 · 서류 장바구니 업체 선택</span>'
          + '<select class="rc-co" aria-label="업체별 계약단가·서류 장바구니 업체 선택" style="flex:1 1 150px;min-width:0;padding:6px 8px;border-radius:9px;border:1px solid #fcd34d;background:#fffbeb;color:#78350f;font-family:inherit;font-size:11px;font-weight:900;">'
          + cos.map(function (nm) { return '<option value="' + esc(nm) + '"' + (nm === curCo ? ' selected' : '') + '>' + esc(nm) + '</option>'; }).join('')
          + '</select></div>';
      })() : '')
      + '<div class="rc-acts">'
      + '<button type="button" class="rc-btn ok" data-rc-act="save">전체 저장</button>'
      + '<button type="button" class="rc-btn pri" data-rc-act="share">한 번에 보내기</button>'
      + '<button type="button" class="rc-btn" data-rc-act="calc">표준요금 계산</button>'
      + '<button type="button" class="rc-btn" data-rc-act="consent">구난동의서</button>'
      + '<button type="button" class="rc-btn" data-rc-act="erp">ERP 규격</button>'
      + (adm ? '<button type="button" class="rc-btn admin" data-rc-act="rate">계약단가·회원정산</button><button type="button" class="rc-btn admin" data-rc-act="quote">실전 견적서</button>' : '')
      + '</div>'
      + '<p class="rc-note">' + (adm ? '관리자 인증됨 — 계약단가·회원정산·실전 견적서·ERP까지 열려 있어요.' : '고객·기사 공통 장바구니 · 관리자 인증(RK 코드) 때만 계약단가·정산·실전 견적서가 열립니다.') + '</p>';
    bar.innerHTML = h;

    qa('.rc-chip[data-rc-v]', bar).forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var p = b.getAttribute('data-rc-v');
        cartSetCur(p);
        try {
          var car = $(ctx === 'consent' ? 'cn-car' : 'c-car');
          if (car) car.value = p === '번호미정' ? '' : p;
          if (ctx === 'calc' && global.calcRender) global.calcRender();
        } catch (e) {}
        renderCartBar(host, ctx);
        toast('장바구니를 ' + p + ' 차량으로 바꿨어요.');
      });
    });
    var cosel = bar.querySelector('.rc-co');
    if (cosel) cosel.addEventListener('change', function () {
      try { localStorage.setItem('rk_co_sel_v794', cosel.value); } catch (e) {}
      try { if (global.rkRate && global.rkRate.companies) { var arr = global.rkRate.companies(); for (var i = 0; i < arr.length; i++) { if (arr[i] && arr[i].name === cosel.value && global.rkRate.pick) { global.rkRate.pick(arr[i].id); break; } } } } catch (e2) {}
      toast('업체 선택: ' + cosel.value + ' — 계약단가·서류 장바구니에 적용합니다.');
    });
    qa('[data-rc-act]', bar).forEach(function (b) {
      b.addEventListener('click', function (ev) {
        ev.preventDefault(); ev.stopPropagation();
        var a = b.getAttribute('data-rc-act'), pl = cartCurPlate() || cur;
        if (a === 'save') cartDownloadAll(pl);
        else if (a === 'share') cartShareAll(pl);
        else if (a === 'calc') { try { if (global.openCalculator) global.openCalculator(0); } catch (e) {} }
        else if (a === 'consent') { try { if (global.openConsent) global.openConsent(); } catch (e) {} }
        else if (a === 'erp') {
          if (global.rkField793 && global.rkField793.erp) global.rkField793.erp();
          else { copyText(cartText(pl), function (ok) { toast(ok ? 'ERP 규격으로 정리해 복사했어요.' : '복사가 안 됐어요.'); }); }
        }
        else if (a === 'rate') {
          if (!canAdmin()) return;
          try { if (global.rkRateCalcEntry) global.rkRateCalcEntry(); else if (global.rkRateMount) global.rkRateMount(); else toast('계약단가 창을 열었어요.'); } catch (e) {}
        }
        else if (a === 'quote') {
          if (!canAdmin()) return;
          try { if (global.rkRateErpOpen) global.rkRateErpOpen(); else if (global.rkRateCalcEntry) global.rkRateCalcEntry(); } catch (e) {}
        }
      });
    });
  }
  var barT = 0;
  function scheduleBars() { if (barT) return; barT = setTimeout(function () { barT = 0; try { syncBars(); } catch (e) {} }, 140); }
  function syncBars() {
    var fv = $('fold-view');
    if (fv && !fv.hidden) {
      var panel = fv.getAttribute('data-panel');
      if (panel === 'calc') {
        var p1 = q('.rkc789-page[data-p="calc"]', fv);
        if (p1) {
          var host = q('#rk-cart-calc794', p1);
          if (!host) { host = ce('div'); host.id = 'rk-cart-calc794'; p1.insertBefore(host, p1.firstChild); }
          renderCartBar(host, 'calc');
        }
      } else if (panel === 'consent') {
        var cp1 = q('.rkcn794-page[data-p="p1"]', fv);
        if (cp1) {
          var h2 = q('#rk-cart-consent794', cp1);
          if (!h2) { h2 = ce('div'); h2.id = 'rk-cart-consent794'; var lead = q('.rkcn794-lead', cp1); if (lead && lead.nextSibling) cp1.insertBefore(h2, lead.nextSibling); else cp1.insertBefore(h2, cp1.firstChild); }
          renderCartBar(h2, 'consent');
        }
      }
    }
    try { if (shown($('rk-field')) && global.rkField793 && global.rkField793.paintCartBar) global.rkField793.paintCartBar(); } catch (e) {}
  }
  /* 계산기·동의서 값이 바뀌면 자동으로 장바구니에 담는다 */
  var snapBusy = 0;
  function snapshotCalc() {
    if (snapBusy) return;
    snapBusy = 1;
    try {
      var r = global.calcData ? global.calcData() : null;
      if (!r) return;
      var plate = plateNorm((($('c-car') || {}).value) || '');
      if (!plate) plate = cartCurPlate();
      if (!plate) return;
      var rows = global.calcRows ? global.calcRows(r) : [];
      var lines = rows.map(function (x) { return x.k + ': ' + x.v; });
      cartTouch(plate, function (v) {
        v.calc = {
          at: Date.now(), car: (($('c-car') || {}).value) || '', model: r.carModel || '', route: r.route || '',
          km: r.km, sec: r.s, total: '총 ' + (r.totalWithEq || r.total || 0).toLocaleString() + '원',
          totalWithEq: r.totalWithEq || r.total || 0, lines: lines
        };
        v.notes = r.note || v.notes || '';
      });
    } catch (e) {} finally { snapBusy = 0; }
  }
  function snapshotConsent() {
    try {
      var box = $('consent-box'); if (!box || box.hidden) return;
      var plate = plateNorm((($('cn-car') || {}).value) || '');
      if (!plate) plate = cartCurPlate();
      if (!plate) return;
      cartTouch(plate, function (v) {
        v.consent = {
          at: Date.now(), car: (($('cn-car') || {}).value) || '', owner: (($('cn-owner') || {}).value) || '',
          place: (($('cn-place') || {}).value) || '', total: (($('cs-total') || {}).value) || '',
          note: (($('cn-note') || {}).value) || '',
          signed: !!($('cs-sign-img') && $('cs-sign-img').getAttribute('src')),
          recorded: !!($('cs-rec-audio') && $('cs-rec-audio').getAttribute('src'))
        };
      });
    } catch (e) {}
  }
  function wrapCalcHooks() {
    try {
      if (global.calcRender && !global.__rkCalcRender794) {
        var o = global.calcRender;
        var w = function () { var r = o.apply(this, arguments); try { snapshotCalc(); } catch (e) {} return r; };
        w.__rk794 = 1; global.calcRender = w;
        if (global.calcRender === w) global.__rkCalcRender794 = 1;
      }
    } catch (e) {}
    try {
      if (global.calcData && !global.__rkCalcData794) {
        var o2 = global.calcData;
        var w2 = function () { var r = o2.apply(this, arguments); try { snapshotCalc(); } catch (e) {} return r; };
        w2.__rk794 = 1; global.calcData = w2;
        if (global.calcData === w2) global.__rkCalcData794 = 1;
      }
    } catch (e) {}
  }
  document.addEventListener('input', function (ev) {
    var t = ev.target;
    if (!t || !t.id) return;
    if (/^c-(car|model|route|note|km)$/.test(t.id)) { clearTimeout(snapshotCalc._t); snapshotCalc._t = setTimeout(snapshotCalc, 700); }
    if (/^cn-(car|owner|place|note)$/.test(t.id)) { clearTimeout(snapshotConsent._t); snapshotConsent._t = setTimeout(snapshotConsent, 700); }
  }, true);
  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (!t || !t.id) return;
    if (/^c-(car|sec|load|special)$/.test(t.id)) { clearTimeout(snapshotCalc._t); snapshotCalc._t = setTimeout(snapshotCalc, 300); }
    if (t.id === 'cn-car') { clearTimeout(snapshotConsent._t); snapshotConsent._t = setTimeout(snapshotConsent, 300); }
  }, true);

  global.rkCart794 = {
    key: CART_KEY, load: cartLoad, list: cartList, cur: cartCurPlate, setCur: cartSetCur, ensure: cartEnsure,
    touch: cartTouch, summary: cartSummary, text: cartText, photos: cartPhotos,
    downloadAll: cartDownloadAll, shareAll: cartShareAll, canAdmin: canAdmin,
    addPhoto: function (plate, slot, label, dataUrl, name, passed) {
      return cartTouch(plate, function (v) {
        if (!v.photos) v.photos = {};
        v.photos[slot] = { label: label || slot, dataUrl: dataUrl || '', name: name || (slot + '.jpg'), passed: !!passed, at: Date.now() };
      });
    },
    removePhoto: function (plate, slot) { return cartTouch(plate, function (v) { if (v.photos) delete v.photos[slot]; }); },
    addField: function (plate, snap) { return cartTouch(plate, function (v) { v.field = snap; }); },
    addExtras: function (plate, arr) { return cartTouch(plate, function (v) { v.extras = arr || []; }); },
    addRoute: function (plate, r) { return cartTouch(plate, function (v) { v.route = r; }); },
    snapshotCalc: snapshotCalc, snapshotConsent: snapshotConsent,
    syncBars: syncBars, renderBar: renderCartBar
  };

  /* ══ ③ 구난동의서 — 1 ↔ 2-1 ↔ 2-2 탭·스와이프 + 한글 설명 ═══════════════ */
  var CN = { built: 0, page: 'p1', x0: 0, y0: 0, dx: 0, dragging: 0 };
  function cnPage21Html() {
    return '<div class="rkcn794-lead"><b>2-1 · 작성·서명·음성 녹음 방법</b><br>처음 하는 기사님도 그대로 따라 하면 3분 안에 끝납니다. 화면을 좌우로 밀거나 위 탭을 톡 하면 1장(차량·현장) ↔ 2-1 ↔ 2-2 로 넘어갑니다.</div>'
      + '<div class="rkcn794-card"><h4>① 칸 채우기 — 위에서 아래로<em>1장 차량·현장</em></h4><ol style="margin:6px 0 0;padding-left:17px;font-size:12px;line-height:1.65;color:#273449;font-weight:700;"><li><b>표준요금계산서 내역 이어받기</b>를 먼저 누르면 차량번호·견인지·요금 내역이 저절로 들어옵니다. 계산서가 없으면 직접 적어도 됩니다.</li><li><b>사고 차량 번호 · 차주(운전자) 성명</b> — 차주가 말해 주는 이름을 그대로 적습니다.</li><li><b>사고 장소</b> — 「현재 위치 넣기」를 누르면 지금 있는 곳 주소가 들어갑니다. 고속도로면 「평택 → 수원 (경부고속도로 본선)」처럼 적습니다.</li><li><b>구난 일자·시각</b> — 기본이 지금 시각이고, 지난 출동 건은 날짜·시각을 고쳐 발행합니다.</li><li><b>기상 상태 · 구난형 차량 번호</b> — 기상은 자동, 구난차 번호는 기사님 차량 번호를 적습니다(한 번 넣으면 다음부터 자동).</li><li><b>구난 업체 정보</b> — 계산서에 저장한 사업자 정보가 자동으로 들어갑니다. 바꾸려면 [업체 정보 입력 | 수정].</li><li><b>구난 요금 총액 및 세부 내역</b> — 계산서 내역이 들어오고, 현장에서 더한 품목·금액은 이 칸에서 직접 고칠 수 있습니다. 아래 <b>총액(원)</b>도 수기로 고칠 수 있습니다.</li><li><b>특이사항 / 현장 동의 기록</b> — 적재물 수습, 신호수, 대기 시간, 차주 요청 등 현장에서 특별한 내용을 적습니다.</li></ol></div>'
      + '<div class="rkcn794-card"><h4>② 차주에게 동의 문구 읽어 주기<em>소리 내어 안내</em></h4>'
      + '<div class="rkcn794-step"><i>1</i><span><b>구난 동의 문구</b> 칸의 글을 차주(운전자)에게 소리 내어 읽어 주세요.</span></div>'
      + '<div class="rkcn794-step"><i>2</i><span>요금 총액과 추가 요금이 생길 수 있다는 점을 함께 설명합니다.</span></div>'
      + '<div class="rkcn794-step"><i>3</i><span>차주가 동의하면 다음 단계 <b>서명</b>으로 넘어갑니다.</span></div></div>'
      + '<div class="rkcn794-card"><h4>③ 차주 전자서명 받기<em>큰 서명판</em></h4>'
      + '<div class="rkcn794-step"><i>1</i><span>아래 <b>차주(운전자) 서명하기</b>를 누르면 <b>화면 가득 큰 서명판</b>이 열립니다.</span></div>'
      + '<div class="rkcn794-step"><i>2</i><span>차주의 손가락을 잡고 서명판 안에서 <b>크게</b> 서명해 주세요. 서명판 밖 페이지는 움직이지 않습니다.</span></div>'
      + '<div class="rkcn794-step"><i>3</i><span>잘못 그렸으면 <b>지우기</b>를 누르고 다시 받습니다. 다 됐으면 <b>서명 완료</b>를 누릅니다.</span></div>'
      + '<div class="rkcn794-step"><i>4</i><span>1장의 서명 칸에 서명 그림과 완료 시각이 보입니다. 다시 받으려면 서명 칸 오른쪽 <b>지우기</b>를 누르세요.</span></div>'
      + '<div class="rkcn794-tip">서명 없이 이미지로 만들면 경고가 나옵니다. 반드시 차주 서명을 받은 뒤 저장·공유해 주세요.</div></div>'
      + '<div class="rkcn794-card"><h4>④ 현장 동의 음성 녹음<em>질문을 읽고 답 듣기</em></h4>'
      + '<div class="rkcn794-step"><i>1</i><span><b>현장 동의 녹음 시작</b>을 누르면 처음 한 번 주소창의 <b>마이크 허용</b>을 묻습니다 → [허용]을 누릅니다.</span></div>'
      + '<div class="rkcn794-step"><i>2</i><span>화면에 뜬 질문(예: “구난 작업 및 견인 총 비용 ○○원에 동의하십니까?”)을 차주에게 <b>소리 내어 읽어 주고</b>, 차주의 “네” 대답이 녹음되게 합니다.</span></div>'
      + '<div class="rkcn794-step"><i>3</i><span>다시 <b>녹음 중… (누르면 멈춤)</b>을 누르면 녹음이 끝나고 <b>녹음 완료 · 시간 · 시각</b>이 표시됩니다.</span></div>'
      + '<div class="rkcn794-step"><i>4</i><span>▶ 재생으로 확인한 뒤, 말이 자동으로 글로 적힙니다. 틀린 글자는 <b>말한 내용 받아쓰기</b> 칸에서 고칠 수 있어요.</span></div>'
      + '<div class="rkcn794-step"><i>5</i><span><b>녹음 파일 저장</b>으로 내 폰에 보관하거나 <b>녹음 공유</b>로 카톡·문자·메일로 바로 보냅니다. <b>다시 녹음하기</b>를 누르면 지금 녹음을 덮어쓰고 새로 녹음합니다.</span></div></div>'
      + '<div class="rkcn794-card"><h4>⑤ 구난동의서 이미지로 만들기<em>PNG 저장·공유</em></h4>'
      + '<div class="rkcn794-step"><i>1</i><span>맨 아래 <b>구난동의서 이미지 보기 / 저장 / 공유</b>를 누르면 완제품 PNG가 만들어집니다.</span></div>'
      + '<div class="rkcn794-step"><i>2</i><span>이미지 안에 차주 서명·사업자 정보(직인)·요금 세부내역·동의 문구·특이사항·현장 동의 녹음 완료 시각이 모두 들어갑니다.</span></div>'
      + '<div class="rkcn794-step"><i>3</i><span><b>내 폰에 저장</b> 또는 <b>바로 공유</b>로 보험사·공업사·관공서에 그대로 보내세요.</span></div></div>';
  }
  function cnPage22Html() {
    return '<div class="rkcn794-lead"><b>2-2 · 표준 안내·사용법</b><br>구난동의서에 들어가는 내용의 기준과 요금 안내 원칙, 자주 묻는 질문을 모았습니다.</div>'
      + '<div class="rkcn794-card"><h4>구난동의서(별지 제15호서식)에 들어가는 것<em>법정 서식</em></h4>'
      + '<div class="rkcn794-step"><i>·</i><span><b>사고 차량</b> 번호·차종, <b>차주(운전자)</b> 성명</span></div>'
      + '<div class="rkcn794-step"><i>·</i><span><b>사고 장소</b>·구난 일자·시각·기상 상태, <b>구난형 차량</b> 번호와 업체 정보</span></div>'
      + '<div class="rkcn794-step"><i>·</i><span><b>구난 요금 세부 내역과 총액</b> — 국토교통부 표준요금(부가세 포함) 기준, 현장 추가 품목은 수기로 적습니다.</span></div>'
      + '<div class="rkcn794-step"><i>·</i><span><b>특이사항·현장 동의 기록</b>, <b>차주 전자서명</b>, <b>현장 동의 음성 녹음</b>(시각·길이)</span></div></div>'
      + '<div class="rkcn794-card"><h4>요금 기준 요약<em>국토교통부 표준요금</em></h4>'
      + '<div class="rkcn794-step"><i>1</i><span><b>구간</b> — 1구간 2.5톤 미만 / 2구간 2.5~4톤 미만 / 3구간 4~8톤 미만(5톤 공차) / 4구간 8~12톤 미만(8.5톤·11톤) / 5구간 12톤 이상(14톤·25톤·추레라)</span></div>'
      + '<div class="rkcn794-step"><i>2</i><span><b>총중량 자동 상향</b> — 기본차량 + 특장 + 적재물을 합한 총중량으로 구간이 올라갑니다. (예: 5톤 차여도 적재물 포함 12톤 이상이면 5구간)</span></div>'
      + '<div class="rkcn794-step"><i>3</i><span><b>할증</b> — 야간(20~06시) 30% · 휴일·공휴일 30%(둘 다면 합산 60%) · 악천후 30% · 특수차·특장차 30% · 고속도로 본선 10% · 위험물 적재 100~300%</span></div>'
      + '<div class="rkcn794-step"><i>4</i><span><b>별도</b> — 하체작업 1건 기본 · 구난장비(크레인 4시간 기준)·윈치(구난장비 기본료의 40%×대수) · 돌리 · 안전조치비 · 보관료</span></div>'
      + '<div class="rkcn794-step"><i>5</i><span><b>긴출(소형)·긴출(대형)</b>은 일반 견인 운임과 달리 차량 크기·작업 난이도에 따라 달라지며, 보험사 기준은 <b>가입 보험사 또는 출동 업체와 확인</b> 후 확정합니다.</span></div></div>'
      + '<div class="rkcn794-card"><h4>보험사별 긴급출동 비용 안내<em>공개 확인 기준만</em></h4><div class="rkcn794-ins" style="margin-top:0;">' + INS_HTML + '</div></div>'
      + '<div class="rkcn794-card"><h4>사용 순서 한눈에<em>현장 5단계</em></h4>'
      + '<div class="rkcn794-step"><i>1</i><span>계산서 내역 이어받기(또는 직접 입력)</span></div>'
      + '<div class="rkcn794-step"><i>2</i><span>차량·차주·장소·일시·업체·요금 확인·수기 수정</span></div>'
      + '<div class="rkcn794-step"><i>3</i><span>동의 문구를 차주에게 소리 내어 안내</span></div>'
      + '<div class="rkcn794-step"><i>4</i><span>큰 서명판에 차주 서명 → 서명 완료</span></div>'
      + '<div class="rkcn794-step"><i>5</i><span>현장 동의 녹음(질문 읽기·대답) → 멈춤 → 저장/공유 → 동의서 이미지 저장·공유</span></div></div>'
      + '<div class="rkcn794-card"><h4>자주 묻는 질문<em>개인정보</em></h4>'
      + '<div class="rkcn794-step"><i>Q</i><span>서명·녹음은 어디로 보내지나요? — <b>이 폰 안에서만</b> 만들어지고 서버로 전송되지 않습니다.</span></div>'
      + '<div class="rkcn794-step"><i>Q</i><span>녹음을 다시 받으면요? — <b>다시 녹음하기</b>는 앞서 받은 녹음을 덮어씁니다. 필요하면 먼저 <b>녹음 파일 저장</b>을 누르세요.</span></div>'
      + '<div class="rkcn794-step"><i>Q</i><span>서명을 잘못 받았어요 — 1장 서명 칸 오른쪽 <b>지우기</b>를 누르고 다시 받으세요.</span></div></div>';
  }
  function cnSetPage(p) {
    CN.page = p;
    var box = $('consent-box'); if (!box) return;
    qa('.rkcn794-tab', box).forEach(function (b) { var on = b.getAttribute('data-cnp') === p; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    qa('.rkcn794-page', box).forEach(function (pg) { pg.classList.toggle('on', pg.getAttribute('data-p') === p); });
    var body = $('fv-body'); if (body) body.scrollTop = 0;
  }
  function buildConsentTabs() {
    var box = $('consent-box'); if (!box) return;
    if (box.__rkcn794) return;
    box.__rkcn794 = 1;
    CN.built = 1;
    var bar = ce('div', 'rkcn794-tabs'); bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', '구난동의서 — 차량·현장 · 작성·서명·녹음 · 표준안내·사용법');
    [['p1', '1 차량·현장'], ['p21', '2-1 작성·서명·녹음'], ['p22', '2-2 표준안내·사용법']].forEach(function (t) {
      var b = ce('button', 'rkcn794-tab' + (t[0] === CN.page ? ' on' : ''));
      b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('data-cnp', t[0]);
      b.setAttribute('aria-selected', t[0] === CN.page ? 'true' : 'false');
      b.textContent = t[1];
      b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); cnSetPage(t[0]); });
      bar.appendChild(b);
    });
    var p1 = ce('div', 'rkcn794-page' + (CN.page === 'p1' ? ' on' : '')); p1.setAttribute('data-p', 'p1');
    var p21 = ce('div', 'rkcn794-page' + (CN.page === 'p21' ? ' on' : '')); p21.setAttribute('data-p', 'p21');
    var p22 = ce('div', 'rkcn794-page' + (CN.page === 'p22' ? ' on' : '')); p22.setAttribute('data-p', 'p22');
    /* 기존 1장 내용 전부를 p1 으로 옮긴다 */
    var kids = [].slice.call(box.children);
    kids.forEach(function (k) { p1.appendChild(k); });
    /* 접힌 섹션은 펼쳐서 바로 입력하게 */
    qa('details.rk-sec', p1).forEach(function (d) { try { d.open = true; } catch (e) {} });
    /* 1장 안내 + 수기 입력 도우미 */
    var lead1 = ce('div', 'rkcn794-lead');
    lead1.innerHTML = '<b>1 · 차량·현장 (법정 별지 제15호서식)</b><br>사고 차량·차주·구난 일시·업체·요금·특이사항을 적고, 아래에서 차주 서명과 현장 동의 녹음을 받습니다. 위 탭을 톡 하거나 <b>화면을 좌우로 밀면</b> 2-1 작성·서명·녹음 방법과 2-2 표준안내·사용법으로 넘어갑니다.';
    p1.insertBefore(lead1, p1.firstChild);
    var qk = ce('div', 'rkcn794-card');
    qk.innerHTML = '<h4>수기 입력 도우미<em>현장에서 더한 품목</em><p style="margin:0 0 4px;font-size:11.5px;line-height:1.55;color:#4b5563;font-weight:700;">아래 단추를 누르면 구난 요금 세부 내역(1장) 맨 끝에 한 줄을 붙여 줍니다. 금액은 현장에서 확인해 고쳐 적으세요.</p>'
      + '<div class="rkcn794-quick">'
      + ['하체작업', '크레인 사용', '윈치 사용', '적재물 수습', '대기·하차', '기타 협의'].map(function (nm) {
        return '<button type="button" class="rkcn794-q" data-cnq="' + nm + '">+ ' + nm + '</button>';
      }).join('') + '</div>';
    var anchor = q('.cs-acts', p1) || null;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(qk, anchor); else p1.appendChild(qk);
    qk.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-cnq]') : null;
      if (!b) return;
      ev.preventDefault();
      var nm = b.getAttribute('data-cnq');
      var fee = $('cs-fee'); if (!fee) return;
      var v = String(fee.value || '').replace(/\s+$/, '');
      fee.value = (v ? v + '\n' : '') + nm + ': ' + '0원';
      try { fee.focus(); } catch (e) {}
      toast(nm + ' 줄을 요금 내역에 붙였어요 — 금액을 적어 주세요.');
      snapshotConsent();
    });
    p21.innerHTML = cnPage21Html();
    p22.innerHTML = cnPage22Html();
    box.appendChild(bar); box.appendChild(p1); box.appendChild(p21); box.appendChild(p22);
    try { syncBars(); } catch (e) {}

    /* 좌우 스와이프 — 입력칸·서명·오디오·접힘 위에서는 넘기지 않는다 */
    var order = ['p1', 'p21', 'p22'];
    box.addEventListener('touchstart', function (ev) {
      var t = ev.target;
      if (t && t.closest && t.closest('input,textarea,select,button,audio,canvas,summary,.cs-sign,.rkcn794-quick,.rkcart794')) { CN.skip = 1; return; }
      CN.skip = 0;
      var tt = ev.touches && ev.touches[0]; if (!tt) return;
      CN.x0 = tt.clientX; CN.y0 = tt.clientY; CN.dx = 0; CN.dragging = 1;
    }, { passive: true });
    box.addEventListener('touchmove', function (ev) {
      if (!CN.dragging) return;
      var tt = ev.touches && ev.touches[0]; if (!tt) return;
      CN.dx = tt.clientX - CN.x0;
    }, { passive: true });
    box.addEventListener('touchend', function (ev) {
      if (!CN.dragging) return;
      CN.dragging = 0;
      if (CN.skip || Math.abs(CN.dx) < 60) return;
      var ix = order.indexOf(CN.page);
      var to = CN.dx < 0 ? Math.min(order.length - 1, ix + 1) : Math.max(0, ix - 1);
      if (to !== ix) cnSetPage(order[to]);
    }, { passive: true });
  }

  /* ══ ④ 계산기 2-1/2-2 — 칩 복구 클래스 · 총중량 안내 · 보험사 안내 ════════ */
  function calcEnhance() {
    var fv = $('fold-view');
    if (!fv || fv.getAttribute('data-panel') !== 'calc') return;
    qa('.rkc789-page', fv).forEach(function (pg) { if (!pg.classList.contains('pfq-wrap794')) pg.classList.add('pfq-wrap794'); });
    var p21 = q('.rkc789-page[data-p="opt"]', fv);
    if (p21 && !p21.querySelector('.rkcalc794-ins')) {
      var ins = ce('div', 'rkcalc794-ins');
      ins.innerHTML = '<b>구간·총중량 기준 (국토교통부 표준요금표 그대로)</b>'
        + '<ul><li>1구간 2.5톤 미만 · 2구간 2.5~4톤 미만 · 3구간 4~8톤 미만(5톤 공차) · <strong>4구간 8~12톤 미만(8.5톤·11톤)</strong> · <strong>5구간 12톤 이상(14톤·25톤·추레라)</strong></li>'
        + '<li><strong>총중량 자동 상향</strong> — 기본차량 + 특장 + 적재물을 합산해 구간이 올라갑니다. 예) 5톤 공차=3구간 → 적재 있음=4구간 → 적재 30% 이상·특장 포함 12톤 이상=5구간</li>'
        + '<li><strong>긴출(소형) · 긴출(대형)</strong> — 일반 견인 운임과 별도로 차량 크기·작업 난이도에 따라 달라집니다.</li></ul>';
      p21.insertBefore(ins, p21.firstChild);
    }
    var p22 = q('.rkc789-page[data-p="fee"]', fv);
    if (p22 && !p22.querySelector('.rkcalc794-ins')) {
      var ins2 = ce('div', 'rkcalc794-ins');
      ins2.innerHTML = INS_HTML;
      var hint = p22.querySelector('.calc-hint');
      if (hint && hint.parentNode) hint.parentNode.insertBefore(ins2, hint); else p22.appendChild(ins2);
    }
  }

  /* ══ ⑤ 상단 1번 메인 모니터 — 경로 지도 (출발 → 경유지 → 도착) ═════════════ */
  var RT = { tm: 0, data: null };
  function routeHide() {
    var b = $('rk-route794'); if (b) b.hidden = true;
    if (RT.tm) { clearTimeout(RT.tm); RT.tm = 0; }
  }
  function routeShow(res) {
    if (!res) return;
    var pts = res.pts || [];
    if (pts.length < 2) return;
    var scr = q('#rk-tv611 .rkt-screen') || q('.gt-stage .rkt-screen');
    if (!scr) { try { if (global.rkGateShow) global.rkGateShow(); } catch (e0) {} scr = q('#rk-tv611 .rkt-screen'); }
    if (!scr) return;
    var box = $('rk-route794');
    if (!box) {
      box = ce('div'); box.id = 'rk-route794'; box.hidden = true;
      scr.appendChild(box);
    }
    var km = res.km ? (Math.round(res.km * 10) / 10) : 0;
    var names = pts.map(function (p) { return String((p && p.name) || '').trim() || '지점'; });
    var stops = names.map(function (nm, i) {
      var cls = i === 0 ? 'start' : (i === names.length - 1 ? 'end' : 'via');
      return '<div class="rtr-stop ' + cls + '"><i></i><b>' + esc(nm.length > 10 ? nm.slice(0, 9) + '…' : nm) + '</b></div>';
    }).join('');
    var path = '<svg viewBox="0 0 320 100" preserveAspectRatio="none" aria-hidden="true">'
      + '<path d="M18 62 C 70 22, 110 88, 160 52 S 250 26, 302 58" fill="none" stroke="rgba(56,189,248,.28)" stroke-width="9" stroke-linecap="round"/>'
      + '<path d="M18 62 C 70 22, 110 88, 160 52 S 250 26, 302 58" fill="none" stroke="#38bdf8" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="10 7"/>'
      + '</svg>';
    var last = pts[pts.length - 1] || {};
    var first = pts[0] || {};
    var summary = names.join(' → ');
    box.innerHTML = '<div class="rtr-hd"><b>경로 지도</b><span>상단 1번 모니터</span><button type="button" class="rtr-x" aria-label="경로 지도 닫기">×</button></div>'
      + '<div class="rtr-map">' + path + '<div class="rtr-stops">' + stops + '</div>'
      + (km ? '<div class="rtr-km">총 ' + km.toFixed(1) + 'km · 편도</div>' : '') + '</div>'
      + '<div class="rtr-ft"><span>' + esc(summary) + '</span><button type="button" class="rtr-nav">내비 열기</button></div>';
    box.hidden = false;
    var x = q('.rtr-x', box); if (x) x.onclick = function (ev) { ev.preventDefault(); ev.stopPropagation(); routeHide(); };
    var nb = q('.rtr-nav', box); if (nb) nb.onclick = function (ev) {
      ev.preventDefault(); ev.stopPropagation();
      try {
        if (global.rkOpenNaviToPlace && last.name) { global.rkOpenNaviToPlace({ name: last.name, lat: last.lat, lng: last.lng }); return; }
        if (global.naviLaunch && last.lat != null) { global.naviCur = { name: last.name, lat: last.lat, lng: last.lng }; global.naviLaunch('kakao'); return; }
      } catch (e) {}
      var qq = encodeURIComponent(last.name || '');
      try { window.open('https://map.kakao.com/link/search/' + qq, '_blank', 'noopener'); } catch (e2) {}
    };
    RT.data = res;
    try { global.rkCart794.addRoute(global.rkCart794.cur(), { text: summary, km: km, at: Date.now() }); } catch (e3) {}
    if (RT.tm) clearTimeout(RT.tm);
    RT.tm = setTimeout(routeHide, 60000);
  }
  function wrapDist() {
    try {
      if (global.rkDistApply && !global.__rkDistApply794) {
        var o = global.rkDistApply;
        var w = function (res) { var r = o.apply(this, arguments); try { routeShow(res); } catch (e) {} return r; };
        w.__rk794 = 1; global.rkDistApply = w;
        if (global.rkDistApply === w) global.__rkDistApply794 = 1;
      }
    } catch (e) {}
  }
  global.rkRoute794 = { show: routeShow, hide: routeHide };

  /* ══ ⑥ 목소리 톤별 레키 패밀리 자동 매칭 + 스피커폰 튜닝 ══════════════════ */
  var FAM = {
    auto: { nm: '레키', img: '', msg: '' },
    mom: { nm: '엄마 레키', img: 'assets/rekki-fam-mom-v799.webp?v=799b', msg: '엄마 레키가 다정하게 대답해 드려요.' },
    daughter: { nm: '막내 딸 레키', img: 'assets/rekki-fam-daughter-v799.webp?v=799b', msg: '애교 많은 막내 딸 레키가 대답해 드려요.' },
    son: { nm: '아들 레키', img: 'assets/rekki-fam-son-v799.webp?v=799b', msg: '씩씩한 아들 레키가 대답해 드려요.' },
    dad: { nm: '아빠 레키', img: 'assets/rekki-fam-dad-v799.webp?v=799b', msg: '든든한 아빠 레키가 대답해 드려요.' }
  };
  /* v798(사장님 지시 2026-12-18) — 엄마·아빠·딸은 대화에 따른 행동이 가능해질 때까지 숨긴다.
     지금은 1:1 대화방에 새 기준컷 «아들 레키»만 고정으로 보여 준다(목소리 톤 자동 전환·선택 바 숨김). */
  var FAM_OPEN = { son: 1, mom: 0, daughter: 0, dad: 0, auto: 0 };
  var FAM_S = { mode: 'son', cur: 'son', ac: null, src: null, an: null, buf: null, stream: null, iv: 0, voiced: 0, lastFam: '', reactT: 0, lastTxt: '' };
  function famEnsureUi() {
    var hero = $('vs-hero'); if (!hero) return null;
    var d = hero.querySelector('.rkfam794');
    if (!d) {
      d = ce('div', 'rkfam794'); d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<span class="rkfam-au" aria-hidden="true"></span>'
        + '<span class="rkfam-body">'
        +   '<img alt="레키 패밀리" decoding="async">'
        +   '<span class="rkfam-fx" aria-hidden="true">'
        +     '<span class="rkfam-shine"></span>'
        +     '<span class="rkfam-beacon"></span>'
        +     '<span class="rkfam-mouth"><i></i></span>'
        +     '<span class="rkfam-listen"><i></i><i></i><i></i></span>'
        +     '<span class="rkfam-dots"><i></i><i></i><i></i></span>'
        +     '<span class="rkfam-ring"></span>'
        +     '<span class="rkfam-tw t1"></span><span class="rkfam-tw t2"></span><span class="rkfam-tw t3"></span>'
        +     '<span class="rkfam-tw t4"></span><span class="rkfam-tw t5"></span>'
        +   '</span>'
        + '</span>'
        + '<b></b>';
      hero.appendChild(d);
      var im0 = d.querySelector('img');
      if (im0) im0.addEventListener('load', function () { try { famFxLayout(); } catch (e0) {} });
    }
    return d;
  }
  function famFxLayout() {
    var hero = $('vs-hero'); if (!hero) return;
    var d = hero.querySelector('.rkfam794'); if (!d) return;
    var im = d.querySelector('img'), fx = d.querySelector('.rkfam-fx');
    if (!im || !fx) return;
    /* offset* 는 CSS 변형(부유·울렁임)을 빼고 실제 상자 크기만 준다 → 효과가 그림을 정확히 따라간다 */
    var w = im.offsetWidth, h = im.offsetHeight;
    if (!w || !h) return;
    fx.style.left = im.offsetLeft + 'px';
    fx.style.top = im.offsetTop + 'px';
    fx.style.width = w + 'px';
    fx.style.height = h + 'px';
  }
  function famReact(k) {
    var hero = $('vs-hero'); if (!hero) return;
    var d = hero.querySelector('.rkfam794'); if (!d) return;
    var cur = k || (FAM_S.mode === 'auto' ? FAM_S.cur : FAM_S.mode);
    if (!cur || cur === 'auto' || !FAM[cur]) return;
    try {
      d.classList.remove('is-react');
      void d.offsetWidth;
      d.classList.add('is-react');
      if (FAM_S.reactT) clearTimeout(FAM_S.reactT);
      FAM_S.reactT = setTimeout(function () { try { d.classList.remove('is-react'); } catch (e) {} FAM_S.reactT = 0; }, 880);
    } catch (e0) {}
  }
  function famSpeakSync() {
    /* v798 — 원조 레키가 쓰는 #rk-vs 의 상태(data-st: idle·listen·hear·think·answer·link·error)를
       그대로 읽어 새 아들 레키(.rkfam794)에 같은 상태 클래스를 붙인다. (모든 동작 100% 연결) */
    var hero = $('vs-hero'); if (!hero) return;
    var d = hero.querySelector('.rkfam794'); if (!d) return;
    var vs = $('rk-vs'); var st = vs ? (vs.getAttribute('data-st') || 'idle') : 'idle';
    if (!FAM_OPEN.mom && !FAM_OPEN.daughter && !FAM_OPEN.dad) {
      if (FAM_S.mode !== 'son' || FAM_S.cur !== 'son') { FAM_S.mode = 'son'; FAM_S.cur = 'son'; }
    }
    var on = hero.classList.contains('rkfam-on');
    var sp = on && (st === 'answer' || st === 'speak');
    if (on && !sp) { try { if (global.speechSynthesis && (global.speechSynthesis.speaking || global.speechSynthesis.pending)) sp = true; } catch (e00) {} }
    var ls = on && (st === 'listen' || st === 'hear');
    var tk = on && (st === 'think');
    var lk = on && (st === 'link' || st === 'error');
    d.setAttribute('data-st', st);
    d.classList.toggle('is-idle', on && st !== 'boot' && !sp && !ls && !tk && !lk && st !== 'link');
    d.classList.toggle('is-listen', !!ls);
    d.classList.toggle('is-think', !!tk);
    d.classList.toggle('is-speaking', !!sp);
    d.classList.toggle('is-link', !!lk);
    if (sp) d.setAttribute('data-speak', '1'); else d.removeAttribute('data-speak');
    famFxLayout();
  }
  function famWatchCall() {
    var h = $('vs-heard-tx'), a = $('vs-ans');
    var txt = ((h ? h.textContent : '') + ' ' + (a ? a.textContent : '')).replace(/\s+/g, ' ').slice(0, 160);
    if (!txt || txt === FAM_S.lastTxt) return;
    FAM_S.lastTxt = txt;
    var cur = FAM_S.mode === 'auto' ? FAM_S.cur : FAM_S.mode;
    if (!cur || !FAM[cur]) return;
    var pat = { mom: /엄마/, daughter: /딸|공주|막내/, son: /아들/, dad: /아빠/ }[cur];
    if (pat && pat.test(txt)) famReact(cur);
  }
  function famPaint() {
    var hero = $('vs-hero'); if (!hero) return;
    var d = famEnsureUi(); if (!d) return;
    var k = FAM_S.mode === 'auto' ? FAM_S.cur : FAM_S.mode;
    if (!FAM_OPEN[k]) { k = 'son'; FAM_S.mode = 'son'; FAM_S.cur = 'son'; }
    if (k === 'auto' || !FAM[k]) {
      hero.classList.remove('rkfam-on');
      if (d) { d.setAttribute('data-fam', ''); d.classList.remove('is-speaking', 'is-react'); d.removeAttribute('data-speak'); }
      return;
    }
    var f = FAM[k];
    var im = d.querySelector('img'), bx = d.querySelector('b');
    if (im && im.getAttribute('src') !== f.img) im.src = f.img;
    if (bx) bx.innerHTML = f.nm + '가 응대 중<span class="rkfam-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
    d.setAttribute('data-fam', k);
    hero.classList.add('rkfam-on');
    if (FAM_S.lastFam !== k) { FAM_S.lastFam = k; }
    famSpeakSync();
    famFxLayout();
    /* 자동 전환 시 한 번만 알려 준다 */
    if (!d.__said || d.__said !== k) {
      d.__said = k;
      if (FAM_S.mode === 'auto') toast(f.msg + ' (목소리 톤에 맞춰 자동 선택 — 배지를 톡 하면 다른 가족으로 바꿔요)');
    }
  }
  function famSet(k, manual) {
    /* 엄마·아빠·딸은 행동이 준비될 때까지 선택 불가 — 아들 레키 고정 */
    if (!FAM_OPEN[k]) k = 'son';
    if (!FAM[k]) return;
    FAM_S.mode = k; FAM_S.cur = k; famPaint();
    if (manual) famReact(k);
  }
  function famClassify(hz, rms) {
    if (!hz || !(hz > 50)) return '';
    if (hz >= 250) return 'mom';       /* 아이 목소리 → 엄마 */
    if (hz >= 160) return 'mom';       /* 여성 목소리 → 엄마 */
    if (hz <= 105 && rms < 0.09) return 'daughter';  /* 어르신(낮고 힘없는 느린 목소리) → 애교 딸 */
    if (hz < 98) return 'dad';         /* 깊은 남성 → 아빠 */
    return 'son';                      /* 성인 남성 → 아들 */
  }
  function famPitch() {
    /* v798 — 엄마·딸·아빠가 열리기 전에는 목소리 피치 자동 전환을 하지 않는다 */
    if (!FAM_OPEN.mom && !FAM_OPEN.daughter && !FAM_OPEN.dad) return;
    if (!FAM_S.an || !FAM_S.buf) return;
    var an = FAM_S.an, buf = FAM_S.buf;
    try { an.getFloatTimeDomainData(buf); } catch (e) { return; }
    var n = buf.length, sum = 0, i;
    for (i = 0; i < n; i++) sum += buf[i] * buf[i];
    var rms = Math.sqrt(sum / n);
    if (rms < 0.012) return;           /* 조용할 때는 재지 않는다 */
    FAM_S.voiced++;
    /* 자동상관법 피치(Hz) */
    var minLag = Math.floor(FAM_S.ac.sampleRate / 420);
    var maxLag = Math.floor(FAM_S.ac.sampleRate / 70);
    if (maxLag >= n) maxLag = n - 1;
    var best = 0, bestLag = 0;
    for (var lag = minLag; lag <= maxLag; lag++) {
      var c = 0;
      for (i = 0; i < n - lag; i += 2) c += buf[i] * buf[i + lag];
      if (c > best) { best = c; bestLag = lag; }
    }
    if (bestLag <= 0 || best < 0.0004 * n) return;
    var hz = FAM_S.ac.sampleRate / bestLag;
    if (hz < 65 || hz > 420) return;
    /* 8번 측정될 때마다 중간값으로 안정적으로 판정 */
    FAM_S.samples = FAM_S.samples || [];
    FAM_S.samples.push({ hz: hz, rms: rms });
    if (FAM_S.samples.length > 12) FAM_S.samples.shift();
    if (FAM_S.samples.length >= 6) {
      var hs = FAM_S.samples.map(function (x) { return x.hz; }).sort(function (a, b) { return a - b; });
      var med = hs[Math.floor(hs.length / 2)];
      var cls = famClassify(med, rms);
      if (cls && cls !== FAM_S.cur) {
        FAM_S.cur = cls;
        if (FAM_S.mode === 'auto') famPaint();
      }
    }
  }
  function famAttach() {
    var vs = $('rk-vs');
    if (!vs || vs.hidden) return;
    var st = null;
    try { st = global.rkRtStream || null; } catch (e) {}
    if (!st || (st.getAudioTracks && !st.getAudioTracks().length)) {
      /* 실시간 스트림이 없으면 미리 열어 둔 마이크(rkMicPre) 나 getUserMedia 를 직접 연다 */
      if (!FAM_S.stream && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then(function (s) {
            if (FAM_S.stream) { try { s.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} return; }
            FAM_S.stream = s; famHookStream(s);
          }).catch(function () {});
        } catch (e0) {}
      }
      return;
    }
    if (st !== FAM_S.stream) { FAM_S.stream = st; famHookStream(st); }
  }
  function famHookStream(st) {
    try {
      if (FAM_S.ac) { try { FAM_S.ac.close(); } catch (e0) {} FAM_S.ac = null; }
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      FAM_S.ac = new AC();
      FAM_S.src = FAM_S.ac.createMediaStreamSource(st);
      FAM_S.an = FAM_S.ac.createAnalyser();
      FAM_S.an.fftSize = 2048; FAM_S.an.smoothingTimeConstant = 0.5;
      FAM_S.buf = new Float32Array(FAM_S.an.fftSize);
      FAM_S.src.connect(FAM_S.an);
      /* 출력 0 통로 — 분석기가 계속 돌게 */
      var z = FAM_S.ac.createGain(); z.gain.value = 0; FAM_S.an.connect(z); z.connect(FAM_S.ac.destination);
      if (FAM_S.ac.state === 'suspended') { try { FAM_S.ac.resume(); } catch (e1) {} }
    } catch (e2) {}
  }
  function famInstallBadge() {
    var vs = $('rk-vs'); if (!vs) return;
    if (vs.__rkfamBtn) return;
    vs.__rkfamBtn = 1;
    var d = ce('div');
    d.id = 'rkfam-pick794';
    /* v798(사장님 지시) — 가족 선택 바는 당분간 숨김(대화에 따른 행동이 준비되면 다시 연다) */
    d.style.cssText = 'display:none !important;position:absolute;z-index:30;right:10px;top:46px;gap:4px;flex-wrap:wrap;justify-content:flex-end;max-width:240px;';
    d.innerHTML = ['auto', 'mom', 'daughter', 'son', 'dad'].map(function (k) {
      return '<button type="button" data-fam-pick="' + k + '" style="padding:4px 8px;border-radius:999px;border:1px solid rgba(125,211,252,.5);background:rgba(8,22,40,.62);color:#e0f2fe;font-family:inherit;font-size:10px;font-weight:900;cursor:pointer;">'
        + (k === 'auto' ? '자동' : (k === 'mom' ? '엄마' : k === 'daughter' ? '딸' : k === 'son' ? '아들' : '아빠')) + '</button>';
    }).join('');
    d.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-fam-pick]') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      famSet(b.getAttribute('data-fam-pick'), 1);
      qa('[data-fam-pick]', d).forEach(function (x) { x.style.background = x === b ? 'linear-gradient(135deg,#38bdf8,#0284c7)' : 'rgba(8,22,40,.62)'; });
    }, true);
    vs.appendChild(d);
    /* 서명 — 패밀리 배지를 톡 하면 다음 가족으로 (자동 포함) */
    var hero = $('vs-hero');
    if (hero) hero.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.rkfam794')) { famCycle(); }
    }, true);
  }
  function famCycle() {
    /* v798 — 지금은 아들 레키 고정. 캐릭터를 톡 하면 가족 바꾸기 대신 리액션만 한다 */
    if (!FAM_OPEN.mom && !FAM_OPEN.daughter && !FAM_OPEN.dad) { famReact('son'); return; }
    var order = ['auto', 'mom', 'daughter', 'son', 'dad'];
    var cur = FAM_S.mode === 'auto' ? 'auto' : FAM_S.mode;
    var nx = order[(order.indexOf(cur) + 1) % order.length];
    famSet(nx, 1);
    try { toast(nx === 'auto' ? '목소리 톤 자동 매칭으로 돌아갔어요.' : FAM[nx].nm + '로 바꿨어요.'); } catch (e) {}
  }
  function famTick() {
    var vs = $('rk-vs');
    if (!vs || vs.hidden) {
      if (FAM_S.iv) { clearInterval(FAM_S.iv); FAM_S.iv = 0; }
      return;
    }
    famInstallBadge();
    if (!global.__rkfamObs) {
      var vsEl = $('rk-vs');
      if (vsEl && global.MutationObserver) {
        try {
          new global.MutationObserver(function () { try { famSpeakSync(); famFxLayout(); } catch (eMo) {} })
            .observe(vsEl, { attributes: true, attributeFilter: ['data-st', 'hidden', 'class'] });
          global.__rkfamObs = 1;
        } catch (eMo0) {}
      }
    }
    var du = famEnsureUi();
    var want = (FAM_S.mode === 'auto' ? FAM_S.cur : FAM_S.mode);
    if (!FAM_OPEN[want]) want = 'son';
    if (du && du.getAttribute('data-fam') !== want) { try { famPaint(); } catch (eP) {} }
    famSpeakSync();
    famWatchCall();
    if (!FAM_S.iv) FAM_S.iv = setInterval(function () {
      try { famAttach(); famPitch(); famSpeakSync(); famWatchCall(); } catch (e) {}
    }, 260);
  }
  global.rkFamily794 = { set: famSet, cycle: famCycle, react: famReact, state: function () { return { mode: FAM_S.mode, cur: FAM_S.cur }; } };
  global.rkFamilyCall = famReact;

  /* 음성방 스피커폰 — Rekki 목소리 선명도·음량 미세 보정(그래프가 있으며 이득만 조정) */
  function speakerTune() {
    try {
      var a = $('rk-rt-audio');
      if (a && a._rkBoost) {
        var g = a._rkBoost;
        /* v794 — 100% 기준 이득을 2.8 → 3.15배로 올려 스피커폰에서도 또렷하게 */
        try { if (window.rkGetVoiceVol) g.gain.value = Math.pow(Number(window.rkGetVoiceVol()) || 1, 1.6) * 3.15; } catch (e0) {}
      }
    } catch (e) {}
  }

  /* ══ ⑦ 사용탭·[구성] 최신 안내 블록 (고객용 · 관리자 번호 없음) ═══════════ */
  var GUIDE794_HTML = '<div id="rk-new-v794" style="margin:0 0 10px;padding:10px 11px;border-radius:13px;border:1.5px solid #0284c7;background-image:linear-gradient(180deg,#ecfeff,#dbeafe);">'
    + '<b style="display:block;font-size:12.5px;font-weight:900;color:#0c4a6e;">최신 사용 안내 (v796) — 대형 PC·TV 100칸 상황실 · 노래방 가사 무대 · 출동 장바구니 · 레키 패밀리</b>'
    + '<ul style="margin:6px 0 0;padding-left:17px;font-size:11.5px;font-weight:800;color:#075985;line-height:1.65;">'
    + '<li><b>대형 PC·TV 멀티 와이드 100칸 상황실</b> — 고속도로 CCTV의 [상황실]에서 칸 수를 <b>2 · 4 · 8 · 10 · 20 · 30 · 40 · 50 · 최대 100칸</b>으로 고릅니다. 화면에 보이는 칸부터 연결하고(동시 3개) 나머지는 «대기 · 보이면 연결»이라 100칸에서도 브라우저가 멈추지 않습니다. 사고·IC통제가 잡힌 칸은 <b>경광등 테두리로 점멸</b>하고, 일반 돌발은 소리 없이 조용히 표시합니다.</li>'
    + '<li><b>노래방 가사 무대</b> — 레키 노래방에서 반주(YouTube MR)는 소리만 흐르게 두고, 복잡한 영상 화면은 잠시 내린 채 <b>레키 패밀리 무대 위에 큰 가사</b>만 보여 줍니다(기본 켜짐). 조명은 은은하게 낮춰 가사가 또렷합니다. 가사가 없는 곡은 <b>[반주 영상 보기]</b>를 누르면 바로 영상으로 돌아가고, <b>[가사 넣기]</b>로 붙여 넣은 가사는 다음부터 이 자리에 크게 떠니다. 재생 중에는 가족 4인이 <b>마이크를 번갈아 받아 노래하고 나머지 셋이 탬버린·박수로 응원</b>합니다.</li>'
    + '<li><b>3방 스와이프</b> — 맨 위 얇은 3방 표시(유리 폴더 · 레키 TV · 멀티 모니터)를 톡 하거나 본문을 좌우로 밀면 방이 바뀝니다. 전환할 때 가운데 제목이 미끄러집니다.</li>'
    + '<li><b>바둑판 2~8칸</b> — 멀티 모니터에서 1:2 / 1:4 판을 바꾸고, 레키 TV 모니터는 2~8칸 바둑판으로 나눠 여러 채널(3D 레키·표준요금·홍보영상·유튜브·네이버·숏폼·CCTV·라디오·돌발)을 동시에 띄웁니다. 기본은 무음이고 톡 한 칸만 소리가 납니다.</li>'
    + '<li><b>만능카메라 현장 4컷 + 계기판 4컷</b> — 카메라 막대바 [현장 4컷·ERP]를 누르면 계기판 4컷(출동 0.0 → 현장 도착 → 견인 출발 0.0 → 입고 도착, 거리 자동 계산)과 차량·하체 4컷(번호판 앞·뒤, 액슬샤프트, 하체), 적재물·윙 열림, 크레인·윈치를 찍습니다. 각 칸은 [패스]로 건너뛸 수 있고, 차량번호별 출동 장바구니에 자동으로 담깁니다.</li>'
    + '<li><b>구난동의서</b> — 1 차량·현장 / 2-1 작성·서명·음성 녹음 방법 / 2-2 표준안내·사용법 3장을 탭·좌우 스와이프로 넘깁니다. 차주 전자서명·현장 동의 녹음·완제품 PNG 저장·공유까지 한 흐름입니다.</li>'
    + '<li><b>레키 패밀리</b> — 음성 대화방에서 목소리 톤에 맞춰 엄마(아이·여성)·막내 딸(어르신)·아들·아빠 레키가 자동으로 응대합니다. 방 안의 가족 단추로 직접 바꿀 수도 있습니다.</li>'
    + '<li><b>출동 장바구니</b> — 현장 세트·요금 계산기·구난동의서의 사진·요금·서명이 차량번호별로 한 바구니에 담기고, 어느 화면에서든 [전체 저장] · [한 번에 보내기]로 보냅니다.</li>'
    + '<li><b>전화 걸기 모드</b> — 반투명 유리 화면에서 번호를 말하거나 [대표번호]·[상황실]을 한 번 누르면 바로 연결됩니다.</li>'
    + '</ul></div>';
  function prependGuide794() {
    var gs = $('guide-sheet');
    if (gs && !gs.querySelector('#rk-new-v794')) {
      var card = gs.querySelector('.rg-card') || gs;
      var h3 = card.querySelector('h3');
      var box = ce('div'); box.innerHTML = GUIDE794_HTML;
      var el = box.firstChild;
      if (h3 && h3.nextSibling) card.insertBefore(el, h3.nextSibling); else card.insertBefore(el, card.firstChild);
    }
    var bf = $('below-fold');
    if (bf && !bf.querySelector('#rk-new-v794')) {
      var b2 = ce('div'); b2.innerHTML = GUIDE794_HTML;
      var el2 = b2.firstChild;
      bf.insertBefore(el2, bf.firstChild);
    }
  }
  function fixGuideNumbers() {
    /* 고객용 설명에 관리자 비밀번호 숫자가 남지 않게 */
    try {
      qa('#guide-sheet, #below-fold').forEach(function (root) {
        var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
        var n, arr = [];
        while ((n = w.nextNode())) arr.push(n);
        arr.forEach(function (t) {
          var v = t.nodeValue;
          if (!v || v.indexOf('4984') < 0) return;
          var nv = v
            .replace(/1599[-\s]?4984/g, '1599-4984')
            .replace(/(관리자\s*)4984/g, '$1')
            .replace(/4984\s*관리자/g, '관리자 인증')
            .replace(/관리자\(4984\)/g, '관리자 인증')
            .replace(/자물쇠\(4984\)/g, '자물쇠(관리자 인증)')
            .replace(/4984\s*비밀번호/g, '관리자 비밀번호')
            .replace(/4984\s*\[/g, '관리자 [')
            .replace(/4984\s*장부/g, '관리자 장부');
          /* 남은 것은 1599-4984 뿐이 되게 지운다 */
          nv = nv.split('1599-4984').join('\u0001').replace(/4984/g, '관리자').split('\u0001').join('1599-4984');
          if (nv !== v) t.nodeValue = nv;
        });
      });
    } catch (e) {}
  }

  /* ══ ⑧ 안내(GUIDE) 문구 최신화 — rk-guide-v793 의 목차·사용법 교체 ══════ */
  function patchGuide793() {
    try {
      var g = global.rkGuide793;
      if (!g || g.__rk794) return;
      if (!g.GUIDE && !g.open) return;
      g.__rk794 = 1;
    } catch (e) {}
  }

  /* ══ ⑧-b 거리 계산 결과 감시 — 전역 함수를 덮어쓰지 못하는(=읽기 전용) 환경에서도
        #c-km · #c-route 값이 바뀌면 상단 1번 모니터에 경로 지도를 연다 ═══════════ */
  var WD = { sig: '' };
  function watchDist() {
    var km = $('c-km'), rt = $('c-route');
    if (!km || !rt) return;
    var k = String(km.value || '').trim(), r = String(rt.value || '').trim();
    var sig = k + '|' + r;
    if (!k || !r) { WD.sig = sig; return; }
    if (sig === WD.sig) return;
    WD.sig = sig;
    var names = r.split(/\s*(?:→|->|>)\s*/).filter(function (x) { return !!x; });
    if (names.length < 2) return;
    routeShow({ km: parseFloat(k) || 0, pts: names.map(function (n) { return { name: n }; }) });
  }
  function autoSnapshots() {
    var fv = $('fold-view');
    if (!fv || fv.hidden) return;
    var panel = fv.getAttribute('data-panel');
    if (panel === 'calc') { try { snapshotCalc(); } catch (e1) {} }
    else if (panel === 'consent') { try { snapshotConsent(); } catch (e2) {} }
  }

  /* ══ ⑨ 시계 ════════════════════════════════════════════════════════════ */
  function tick() {
    try { wrapCalcHooks(); } catch (e0) {}
    try { wrapDist(); } catch (e1) {}
    try { watchDist(); } catch (e1b) {}
    try { autoSnapshots(); } catch (e1c) {}
    try { calcEnhance(); } catch (e2) {}
    try { buildConsentTabs(); } catch (e3) {}
    try { syncBars(); } catch (e4) {}
    try { famTick(); } catch (e5) {}
    try { speakerTune(); } catch (e6) {}
    try { prependGuide794(); } catch (e7) {}
    try { fixGuideNumbers(); } catch (e8) {}
    try { patchGuide793(); } catch (e9) {}
  }
  try {
    tick();
    setInterval(tick, 700);
    setTimeout(tick, 500); setTimeout(tick, 1500); setTimeout(tick, 3500);
    document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 300); });
  } catch (eB) {}
})(window);
