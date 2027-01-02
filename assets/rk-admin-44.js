/* ══════════════════════════════════════════════════════════════════════════
   rk-admin-44.js — 44번 관리자 대시보드 + 초간편 가입(업종 7종) UI 모듈
   작성 2026-12-28 · 의존성 0 (이 파일 + rk-admin-44.css) · 파스텔 톤 · 6규격 대응
   ──────────────────────────────────────────────────────────────────────────
   ■ 붙이는 법
       <link rel="stylesheet" href="rk-admin-44.css">
       <div data-rk44="signup"></div>     ← 초간편 가입 (연락처 + 업종 7종 + 동의)
       <div data-rk44="admin"></div>      ← 관리자 대시보드 (PIN 잠금)
       <script>window.RK44_API_BASE = 'https://rekka-ai-proxy.mokis6440.workers.dev';</script>
       <script src="rk-admin-44.js"></script>
     · data-api="https://..." 또는 RKAdmin44.mountSignup(el, { apiBase, orgId, src })
     · 방문 집계: RKAdmin44.trackVisit() — 기기당 하루 1회만 POST /api/visit (쓰기 최소화)
     · 가입 API:  POST /api/signup  { phone, category, categoryCustom?, orgId, consent:true }
     · 관리자:    GET /api/admin/stats · GET /api/admin/members · DELETE /api/admin/member
                  POST /api/admin/member(메모·업종 수정) — 헤더 X-Rekka-Admin: <PIN>
   ■ 전화번호는 대표 1599-4984 · 문자전용 010-4949-1079 만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var VERSION = 'r44-v1-20261228';
  var DEF_API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var TEL_MAIN = '1599-4984';
  var TEL_SMS = '010-4949-1079';

  /* v929b (254번) — 옛 유니코드 이모지(🚗 🚛 🚐 🔧 📦 🏢 ✏️) → 컬러 배지형 인라인 SVG 아이콘 */
  function rk44Badge(id, c1, c2, glyph) {
    return '<svg class="rk929b-ico" viewBox="0 0 40 40" aria-hidden="true" focusable="false">'
      + '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>'
      + '<rect x="0.5" y="0.5" width="39" height="39" rx="12" fill="url(#' + id + ')"/>' + glyph + '</svg>';
  }
  var RK44_GLYPH = {
    customer: '<path fill="#fff" d="M8 23.2l1.9-5.6a3 3 0 0 1 2.9-2.1h14.4a3 3 0 0 1 2.9 2.1L32 23.2v4.9a1.4 1.4 0 0 1-1.4 1.4h-1.4a1.4 1.4 0 0 1-1.4-1.4v-1.3H12.2v1.3a1.4 1.4 0 0 1-1.4 1.4H9.4A1.4 1.4 0 0 1 8 28.1v-4.9z"/>'
      + '<circle cx="13.4" cy="27.8" r="3.1" fill="#fff"/><circle cx="13.4" cy="27.8" r="1.3" fill="url(#I)"/>'
      + '<circle cx="26.6" cy="27.8" r="3.1" fill="#fff"/><circle cx="26.6" cy="27.8" r="1.3" fill="url(#I)"/>'
      + '<rect x="13.2" y="19.2" width="5.6" height="2.2" rx="1.1" fill="url(#I)" opacity=".38"/><rect x="21.2" y="19.2" width="5.6" height="2.2" rx="1.1" fill="url(#I)" opacity=".38"/>',
    dispatch: '<path fill="#fff" d="M7 15.2c0-.9.7-1.6 1.6-1.6h11.8c.9 0 1.6.7 1.6 1.6V21h3.9c.7 0 1.3.3 1.7.9l3 4.3c.3.4.4.9.4 1.4v1.9c0 .8-.6 1.4-1.4 1.4h-2.5a3.6 3.6 0 0 0-7.1 0h-7.5a3.6 3.6 0 0 0-7.1 0H8.4A1.4 1.4 0 0 1 7 29.5V15.2z"/>'
      + '<circle cx="13.4" cy="29.6" r="3.3" fill="#fff"/><circle cx="13.4" cy="29.6" r="1.4" fill="url(#I)"/>'
      + '<circle cx="27.3" cy="29.6" r="3.3" fill="#fff"/><circle cx="27.3" cy="29.6" r="1.4" fill="url(#I)"/>',
    taksong: '<path fill="#fff" d="M8 15.8c0-.9.7-1.6 1.6-1.6h13.6c.5 0 .9.2 1.2.5l5.6 5.9c.3.3.5.8.5 1.2v4.7c0 .8-.6 1.4-1.4 1.4h-1.5a3.5 3.5 0 0 0-6.8 0h-7.9a3.5 3.5 0 0 0-6.8 0h-.6A1.5 1.5 0 0 1 8 26.4V15.8z"/>'
      + '<rect x="11.4" y="17.2" width="5.4" height="4.2" rx="1.1" fill="url(#I)" opacity=".42"/><rect x="18.4" y="17.2" width="5.4" height="4.2" rx="1.1" fill="url(#I)" opacity=".42"/>'
      + '<circle cx="13.6" cy="28.4" r="3.1" fill="#fff"/><circle cx="13.6" cy="28.4" r="1.3" fill="url(#I)"/>'
      + '<circle cx="26.4" cy="28.4" r="3.1" fill="#fff"/><circle cx="26.4" cy="28.4" r="1.3" fill="url(#I)"/>',
    bodyshop: '<path fill="#fff" d="M29.4 11.2a7.4 7.4 0 0 0-9.2 9l-8.6 8.6a2.4 2.4 0 0 0 3.4 3.4l8.6-8.6a7.4 7.4 0 0 0 9-9.2l-3.8 3.8-3-3 3.6-4z"/>'
      + '<circle cx="11.4" cy="28.6" r="1.2" fill="url(#I)" opacity=".55"/>',
    logistics: '<path fill="#fff" d="M20 8.6l11 5.4v11.2L20 31l-11-5.8V14z"/>'
      + '<path fill="url(#I)" opacity=".30" d="M20 20.4l11-5.4v10.2L20 31V20.4z"/>'
      + '<path fill="url(#I)" opacity=".48" d="M20 20.4L9 15V25.2L20 31V20.4z"/>'
      + '<path fill="url(#I)" opacity=".22" d="M20 20.4l11-5.4-11-5.4-11 5.4z"/>',
    corporate: '<path fill="#fff" d="M11 11.6c0-.9.7-1.6 1.6-1.6h14.8c.9 0 1.6.7 1.6 1.6V29h-6.6v-5.2h-4.8V29H11V11.6z"/>'
      + '<g fill="url(#I)" opacity=".52"><rect x="14" y="13.4" width="3.4" height="3" rx=".9"/><rect x="18.3" y="13.4" width="3.4" height="3" rx=".9"/><rect x="22.6" y="13.4" width="3.4" height="3" rx=".9"/>'
      + '<rect x="14" y="18.6" width="3.4" height="3" rx=".9"/><rect x="18.3" y="18.6" width="3.4" height="3" rx=".9"/><rect x="22.6" y="18.6" width="3.4" height="3" rx=".9"/></g>',
    etc: '<path fill="#fff" d="M26.7 9.8a2.5 2.5 0 0 1 3.5 3.5l-1.8 1.8-3.5-3.5 1.8-1.8zM23.5 13l3.5 3.5-11.6 11.6-4.8 1.3 1.3-4.8L23.5 13z"/>'
  };
  var RK44_TONE = {
    customer: ['#7cc4fb', '#2f8fe8'], dispatch: ['#5fe0b0', '#12a46f'], taksong: ['#b9a5ff', '#7c5cf0'],
    bodyshop: ['#ffb877', '#f2812f'], logistics: ['#7cc4fb', '#2f8fe8'], corporate: ['#5fe0b0', '#12a46f'],
    etc: ['#ff9dc0', '#e8598d']
  };
  function catIco(code) {
    var t = RK44_TONE[code] || RK44_TONE.etc;
    var g = (RK44_GLYPH[code] || RK44_GLYPH.etc).replace(/url\(#I\)/g, 'url(#rkV44G_' + code + ')');
    return rk44Badge('rkV44G_' + code, t[0], t[1], g);
  }
  var CATS = [
    { code: 'customer',  label: '고객',         fullLabel: '고객',                    sub: '일반 차주',          ico: catIco('customer'), tone: 'sky' },
    { code: 'dispatch',  label: '출동업체',     fullLabel: '출동업체(렉카·긴급출동)',   sub: '렉카·긴급출동',      ico: catIco('dispatch'), tone: 'mint' },
    { code: 'taksong',   label: '탁송',         fullLabel: '탁송(차량 탁송·대리운전)', sub: '차량 탁송·대리운전', ico: catIco('taksong'), tone: 'lilac' },
    { code: 'bodyshop',  label: '공업사·정비소', fullLabel: '공업사·정비소',           sub: '정비·공업사',        ico: catIco('bodyshop'), tone: 'peach' },
    { code: 'logistics', label: '물류·화물',     fullLabel: '물류·화물',               sub: '화물차·물류',        ico: catIco('logistics'), tone: 'sky' },
    { code: 'corporate', label: '법인·보험',     fullLabel: '법인·보험',               sub: '법인·보험사',        ico: catIco('corporate'), tone: 'mint' },
    { code: 'etc',       label: '기타',         fullLabel: '기타(직접입력)',           sub: '직접입력',           ico: catIco('etc'), tone: 'pink', custom: true }
  ];

  function catByCode(code) {
    for (var i = 0; i < CATS.length; i++) if (CATS[i].code === code) return CATS[i];
    return null;
  }
  function toneOf(code) { var c = catByCode(code); return c ? c.tone : 'sky'; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function digits(v) { return String(v == null ? '' : v).replace(/[^\d]/g, '').slice(0, 14); }
  function fmtPhone(v) {
    var d = digits(v);
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length === 10) {
      if (d.slice(0, 2) === '02') return d.slice(0, 2) + '-' + d.slice(2, 6) + '-' + d.slice(6);
      return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    }
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function kstDay(ms) {
    var d = new Date((ms == null ? Date.now() : Number(ms)) + 9 * 3600 * 1000);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function kstStamp(ms) {
    if (!ms) return '';
    var d = new Date(Number(ms) + 9 * 3600 * 1000);
    if (isNaN(d.getTime())) return '';
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate())
      + ' ' + pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes());
  }
  function num(n) { return Number(n || 0).toLocaleString('ko-KR'); }

  function apiBaseOf(el, opts) {
    if (opts && opts.apiBase != null) return String(opts.apiBase);
    var da = el && el.getAttribute ? el.getAttribute('data-api') : null;
    if (da != null && da !== '') return da;
    if (typeof window !== 'undefined' && window.RK44_API_BASE != null) return String(window.RK44_API_BASE);
    return DEF_API;
  }

  function apiReq(base, path, opt) {
    opt = opt || {};
    var h = { 'Content-Type': 'application/json' };
    if (opt.pin) h['X-Rekka-Admin'] = String(opt.pin);
    var init = { method: opt.method || 'GET', headers: h, cache: 'no-store' };
    if (opt.body != null) init.body = JSON.stringify(opt.body);
    return fetch(String(base || '').replace(/\/+$/, '') + path, init).then(function (r) {
      return r.text().then(function (t) {
        var j = null;
        try { j = t ? JSON.parse(t) : null; } catch (e) {}
        return { status: r.status, ok: !!(r.ok && j && j.ok), json: j };
      });
    }).catch(function () {
      return { status: 0, ok: false, json: { ok: false, error: 'network' } };
    });
  }

  /* ── 익명 기기 지문(개인정보 없음 · 무작위 값) ─────────────────────────── */
  function deviceHash() {
    var KEY = 'rk44_device_v1';
    try {
      var v = localStorage.getItem(KEY) || '';
      if (/^[a-f0-9]{32}$/.test(v)) return v;
      var a = new Uint8Array(16), i;
      if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(a);
      else for (i = 0; i < 16; i++) a[i] = Math.floor(Math.random() * 256);
      var s = '';
      for (i = 0; i < a.length; i++) s += ('0' + a[i].toString(16)).slice(-2);
      try { localStorage.setItem(KEY, s); } catch (e1) {}
      return s;
    } catch (e) {
      return 'd' + Math.random().toString(16).slice(2) + Date.now().toString(16);
    }
  }

  /* ── POST /api/visit — 기기당 하루 1회만 (쓰기 최소화) ─────────────────── */
  function trackVisit(opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      try {
        var day = kstDay();
        var last = '';
        try { last = localStorage.getItem('rk44_lastvisit_v1') || ''; } catch (e0) {}
        if (!opts.force && last === day) { resolve({ ok: true, skipped: true }); return; }
        var base = apiBaseOf(null, opts);
        var dh = opts.deviceHash || deviceHash();
        fetch(String(base || '').replace(/\/+$/, '') + '/api/visit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ deviceHash: dh, src: opts.src || 'app' })
        }).then(function (r) { return r.text(); }).then(function (t) {
          var j = null;
          try { j = t ? JSON.parse(t) : null; } catch (e1) {}
          if (j && j.ok) { try { localStorage.setItem('rk44_lastvisit_v1', day); } catch (e2) {} }
          resolve(j || { ok: false });
        }).catch(function () { resolve({ ok: false, error: 'network' }); });
      } catch (e) { resolve({ ok: false, error: String(e) }); }
    });
  }

  /* ══ 1) 초간편 가입 — 연락처 + 업종 7종 + 동의 ═════════════════════════ */
  function mountSignup(el, opts) {
    if (!el) return null;
    opts = opts || {};
    var base = apiBaseOf(el, opts);
    var orgId = opts.orgId || (el.getAttribute && el.getAttribute('data-org')) || 'rekka';
    var st = { phone: '', cat: '', custom: '', consent: false, busy: false, err: '', done: null };

    el.classList.add('rk44');
    el.classList.add('rk44-signup');
    el.innerHTML = signupHtml();
    el.__rk44 = { kind: 'signup', state: st, base: base };

    var q = function (sel) { return el.querySelector(sel); };
    var telInp, ck, go, msg, etcWrap, rich;

    function canSubmit() {
      var d = digits(st.phone);
      return d.length >= 8 && !!st.cat && (st.cat !== 'etc' || !!st.custom.trim()) && st.consent;
    }
    function setErr(t) { st.err = t || ''; paintMsg(); }
    function paintMsg() {
      if (!msg) return;
      msg.textContent = st.err || '';
      msg.classList.remove('ok');
    }
    function sync() {
      var i, btns = el.querySelectorAll('.rk44-cat[data-cat]');
      for (i = 0; i < btns.length; i++) {
        var on = btns[i].getAttribute('data-cat') === st.cat;
        btns[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
      if (etcWrap) etcWrap.hidden = (st.cat !== 'etc');
      if (ck) ck.checked = !!st.consent;
      if (go) {
        go.disabled = !(canSubmit() && !st.busy);
        go.textContent = st.busy ? '저장 중…' : '가입하기';
      }
      paintMsg();
    }
    function showDone() {
      var d = st.done || {};
      var body = el.querySelectorAll('.rk44-su-body');
      for (var i = 0; i < body.length; i++) body[i].hidden = true;
      if (rich) {
        rich.innerHTML = '<b>' + esc(d.phone || st.phone) + '</b> · ' + esc(d.label || '')
          + (d.updated ? '<br>기존에 저장된 연락처라 <b>업종·동의를 최신으로 갱신</b>했어요.' : '');
      }
      var done = q('#rk44su-done');
      if (done) done.hidden = false;
    }
    function resetForm() {
      st.phone = ''; st.cat = ''; st.custom = ''; st.consent = false; st.busy = false; st.err = ''; st.done = null;
      if (telInp) telInp.value = '';
      if (q('#rk44su-custom')) q('#rk44su-custom').value = '';
      var done = q('#rk44su-done'); if (done) done.hidden = true;
      var body = el.querySelectorAll('.rk44-su-body');
      for (var i = 0; i < body.length; i++) body[i].hidden = false;
      sync();
      try { if (telInp) telInp.focus(); } catch (e) {}
    }
    function errText(r) {
      var e = (r && r.json && r.json.error) || '';
      if (e === 'phone_required' || e === 'phone_invalid') return '연락처(전화번호)를 정확히 입력해 주세요 — 숫자 8자리 이상.';
      if (e === 'category_invalid') return '가입 업종을 7가지 중 하나 골라 주세요.';
      if (e === 'category_custom_required') return '기타 업종은 직접입력 칸에 적어 주세요.';
      if (e === 'consent_required') return '개인정보 이용 동의에 체크해 주세요.';
      if (e === 'rate_limited') return '잠시 뒤에 다시 시도해 주세요.';
      if (e === 'network' || r.status === 0) return '연결이 안 됐어요. 잠시 뒤 다시 시도해 주세요.';
      return '가입을 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.';
    }
    function submit() {
      if (st.busy) return;
      if (!canSubmit()) {
        var d = digits(st.phone);
        if (d.length < 8) setErr('연락처(전화번호)를 정확히 입력해 주세요 — 숫자 8자리 이상.');
        else if (!st.cat) setErr('가입 업종을 7가지 중 하나 골라 주세요.');
        else if (st.cat === 'etc' && !st.custom.trim()) setErr('기타 업종은 직접입력 칸에 적어 주세요.');
        else if (!st.consent) setErr('개인정보 이용 동의에 체크해 주세요.');
        return;
      }
      st.busy = true; st.err = ''; sync();
      var body = {
        phone: st.phone,
        category: st.cat,
        categoryCustom: st.cat === 'etc' ? st.custom.trim() : '',
        consent: true,
        orgId: orgId,
        src: opts.src || 'signup'
      };
      apiReq(base, '/api/signup', { method: 'POST', body: body }).then(function (r) {
        st.busy = false;
        if (!r.ok) { st.err = errText(r); sync(); return; }
        var m = (r.json && r.json.member) || {};
        var c = catByCode(m.category || st.cat);
        var label = c ? c.fullLabel : '';
        if ((m.category || st.cat) === 'etc' && m.categoryCustom) label = '기타 · ' + m.categoryCustom;
        st.done = { phone: m.phone || st.phone, label: label, updated: !!(r.json && r.json.updated) };
        /* v941 (292③ #260250) — 가입 성공 순간: 전화번호를 «내 정보»에 반영하고, 게스트 키에 묶여 있던
           업종(rk931_ind_v1_guest)을 새 계정 키(rk931_ind_v1_p<숫자>)로 이관 + 신분증 카드 즉시 갱신 */
        try { if (window.__rk941SignupBridge) window.__rk941SignupBridge(st, m); } catch (eBrg) {}
        showDone();
      });
    }

    telInp = q('#rk44su-tel'); ck = q('#rk44su-consent'); go = q('#rk44su-go'); msg = q('#rk44su-msg');
    etcWrap = q('#rk44su-etcwrap'); rich = q('#rk44su-doneline');

    if (telInp) telInp.addEventListener('input', function () {
      var v = fmtPhone(telInp.value);
      if (telInp.value !== v) telInp.value = v;
      st.phone = v; st.err = ''; sync();
    });
    var cu = q('#rk44su-custom');
    if (cu) cu.addEventListener('input', function () { st.custom = cu.value; st.err = ''; sync(); });
    if (ck) ck.addEventListener('change', function () { st.consent = !!ck.checked; st.err = ''; sync(); });
    el.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!t || !el.contains(t)) return;
      if (t.getAttribute('data-cat')) {
        st.cat = t.getAttribute('data-cat'); st.err = ''; sync();
        if (st.cat === 'etc' && cu) { try { cu.focus(); } catch (e0) {} }
        return;
      }
      if (t.id === 'rk44su-go') { submit(); return; }
      if (t.id === 'rk44su-again') { resetForm(); return; }
    });
    sync();
    if (opts.visit !== false) trackVisit({ apiBase: base, src: opts.src || 'signup', force: !!opts.visitForce });
    return el.__rk44;
  }

  function signupHtml() {
    var h = '';
    h += '<div class="rk44-card rk44-su">';
    h += '<div class="rk44-su-hero rk44-su-body">';
    h += '<span class="rk44-mark">렉카연대</span>';
    h += '<h1 class="rk44-h1">초간편 가입</h1>';
    h += '<p class="rk44-sub">연락처와 업종만 적거나 말하면 끝나요</p>';
    h += '</div>';
    h += '<div class="rk44-su-body">';
    h += '<div class="rk44-field"><label class="rk44-lb" for="rk44su-tel">연락처 <em>필수</em></label>';
    h += '<input id="rk44su-tel" class="rk44-inp" type="tel" inputmode="numeric" maxlength="13" placeholder="010-0000-0000" autocomplete="tel" aria-label="연락처 필수"></div>';
    h += '<div class="rk44-field"><div class="rk44-lb">가입 업종 <em>7가지 중 하나</em></div>';
    h += '<div class="rk44-cats" role="group" aria-label="가입 업종 7종">';
    for (var i = 0; i < CATS.length; i++) {
      var c = CATS[i];
      h += '<button type="button" class="rk44-cat tone-' + c.tone + '" data-cat="' + c.code + '" aria-pressed="false">'
        + '<span class="rk44-cat-ico rk929b-badge" aria-hidden="true">' + c.ico + '</span>'
        + '<span class="rk44-cat-tx"><b>' + esc(c.label) + '</b><small>' + esc(c.sub) + '</small></span>'
        + '<span class="rk44-cat-ck" aria-hidden="true">✓</span>'
        + '</button>';
    }
    h += '</div>';
    h += '<div class="rk44-etcwrap" id="rk44su-etcwrap" hidden>'
      + '<input id="rk44su-custom" class="rk44-inp" type="text" maxlength="40" placeholder="예) 세차장 · 주유소" aria-label="기타 업종 직접입력"></div>';
    h += '</div>';
    h += '<label class="rk44-consent"><input type="checkbox" id="rk44su-consent">'
      + '<span><b>[필수]</b> 개인정보 이용 동의 — 연락처·업종은 가입 확인과 출동·배차 안내에만 쓰고, 삭제 요청 시 지체 없이 파기해요.</span></label>';
    h += '<div class="rk44-msg" id="rk44su-msg" role="alert"></div>';
    h += '<div class="rk44-su-actions"><button type="button" class="rk44-go" id="rk44su-go" disabled>가입하기</button></div>';
    h += '</div>';
    h += '<div class="rk44-done" id="rk44su-done" hidden>';
    h += '<div class="rk44-done-ico" aria-hidden="true">✓</div>';
    h += '<h2>가입 완료</h2>';
    h += '<p>연락처와 업종이 안전하게 저장됐어요</p>';
    h += '<div class="rk44-done-line" id="rk44su-doneline"></div>';
    h += '<button type="button" class="rk44-btn" id="rk44su-again">다른 연락처로 가입하기</button>';
    h += '</div>';
    h += '<p class="rk44-foot">문의 대표번호 <b>' + TEL_MAIN + '</b> · 문자전용 <b>' + TEL_SMS + '</b></p>';
    h += '</div>';
    return h;
  }

  /* ══ 2) 관리자 대시보드 — PIN 잠금 · 3칸 요약 · 7종 타일 · 명단 ═════════ */
  function mountDashboard(el, opts) {
    if (!el) return null;
    opts = opts || {};
    var base = apiBaseOf(el, opts);
    var st = {
      pin: '', authed: false, busy: false, pinErr: '', err: '',
      stats: null, members: [], membersTotal: 0, membersAll: 0,
      filterCat: '', filterOrg: '', q: '',
      deleteAsk: '', memoEdit: '', memoDraft: '', loading: false, qTimer: null
    };

    el.classList.add('rk44');
    el.classList.add('rk44-admin');
    el.innerHTML = '<div id="rk44-root"></div>';
    el.__rk44 = { kind: 'admin', state: st, base: base };
    var root = el.querySelector('#rk44-root');
    function pick(sel) { return el.querySelector(sel); }

    /* ── 잠금 화면 ── */
    function renderLock() {
      root.innerHTML = '<div class="rk44-card rk44-lock">'
        + '<div class="rk44-lock-ico" aria-hidden="true">🔒</div>'
        + '<h1 class="rk44-h1">관리자 대시보드</h1>'
        + '<p class="rk44-sub">대표님 전용 — PIN 4자리를 넣어 주세요</p>'
        + '<input id="rk44-pin" class="rk44-inp" type="password" inputmode="numeric" maxlength="8" placeholder="••••" autocomplete="off" aria-label="관리자 PIN">'
        + '<div class="rk44-msg" id="rk44-pinmsg" role="alert"></div>'
        + '<button type="button" class="rk44-go" id="rk44-unlock">열기</button>'
        + '<p class="rk44-foot">가입·방문 현황은 관리자만 볼 수 있어요 · 문의 <b>' + TEL_MAIN + '</b></p>'
        + '</div>';
      if (st.pinErr) setPinMsg(st.pinErr, /확인 중/.test(st.pinErr));
    }
    function setPinMsg(t, neutral) {
      var m = pick('#rk44-pinmsg');
      if (!m) return;
      m.textContent = t || '';
      m.style.color = neutral ? '#5f6b86' : '';
    }
    function tryUnlock(pin) {
      pin = String(pin || '').replace(/\D/g, '').slice(0, 8);
      if (!pin) { setPinMsg('PIN을 넣어 주세요.'); return; }
      if (st.busy) return;
      st.busy = true;
      setPinMsg('확인 중…', true);
      apiReq(base, '/api/admin/stats', { pin: pin }).then(function (r) {
        st.busy = false;
        if (r.status === 401 || r.status === 403) { st.pinErr = 'PIN이 맞지 않아요. 다시 넣어 주세요.'; setPinMsg(st.pinErr); return; }
        if (!r.ok) { st.pinErr = '서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.'; setPinMsg(st.pinErr); return; }
        st.pin = pin; st.authed = true; st.pinErr = ''; st.err = '';
        st.stats = r.json;
        renderShell();
        loadMembers();
      });
    }
    function lockNow(msg) {
      st.pin = ''; st.authed = false; st.stats = null;
      st.members = []; st.membersTotal = 0; st.membersAll = 0;
      st.deleteAsk = ''; st.memoEdit = ''; st.filterCat = ''; st.filterOrg = ''; st.q = '';
      st.pinErr = msg || '';
      renderLock();
    }
    function showErr(t) { var e = pick('#rk44-errcard'); if (!e) return; e.textContent = t || ''; e.hidden = !t; }
    function hideErr() { showErr(''); }

    /* ── 대시보드 뼈대 ── */
    function renderShell() {
      root.innerHTML = shellHtml();
      paintStats(); paintCats(); paintOrgSelect(); paintList();
    }
    function paintStats() {
      var s = st.stats; if (!s) return;
      var sm = s.summary || {}, dt = s.detail || {}, tn = dt.todayNew || {};
      var a = pick('#rk44-n-users'), b = pick('#rk44-n-today'), c = pick('#rk44-n-signups');
      if (a) a.textContent = num(sm.totalUsers);
      if (b) b.textContent = num(sm.todayNew);
      if (c) c.textContent = num(sm.totalSignups);
      var sa = pick('#rk44-sub-users'), sb = pick('#rk44-sub-today'), sc = pick('#rk44-sub-signups');
      if (sa) sa.textContent = '익명 방문·활성 기기';
      if (sb) sb.textContent = '새 기기 ' + num(tn.newDevices) + ' · 새 가입 ' + num(tn.newSignups);
      if (sc) sc.textContent = '오늘 +' + num(tn.newSignups);
      var sub = pick('#rk44-dash-sub');
      if (sub) { sub.textContent = (s.today || '') + ' 기준'; sub.title = '한국시간(KST) 기준'; }
    }
    function paintCats() {
      var s = st.stats; if (!s) return;
      var grid = pick('#rk44-catgrid'); if (!grid) return;
      var cats = s.categories || [], h = '';
      for (var i = 0; i < cats.length; i++) {
        var c = cats[i];
        h += '<button type="button" class="rk44-cat rk44-cat-count tone-' + toneOf(c.code) + '" data-acat="' + esc(c.code) + '" aria-pressed="'
          + (st.filterCat === c.code ? 'true' : 'false') + '">'
          + '<span class="rk44-cat-ico rk929b-badge" aria-hidden="true">' + (catByCode(c.code) ? catByCode(c.code).ico : (c.ico || '')) + '</span>'
          + '<span class="rk44-cat-tx"><b>' + esc(c.label) + '</b><small>' + esc(c.sub || '') + '</small></span>'
          + '<b class="rk44-cat-n">' + num(c.count) + '</b>'
          + '</button>';
      }
      grid.innerHTML = h;
    }
    function paintOrgSelect() {
      var sel = pick('#rk44-org'); if (!sel) return;
      var orgs = (st.stats && st.stats.orgs) || {};
      var keys = Object.keys(orgs);
      if (keys.indexOf('rekka') < 0) keys.unshift('rekka');
      if (st.filterOrg && keys.indexOf(st.filterOrg) < 0) keys.push(st.filterOrg);
      var h = '<option value="">전체 org</option>';
      for (var i = 0; i < keys.length; i++) {
        var k = keys[i];
        h += '<option value="' + esc(k) + '"' + (st.filterOrg === k ? ' selected' : '') + '>' + esc(k) + ' (' + num(orgs[k] || 0) + ')</option>';
      }
      sel.innerHTML = h;
      sel.value = st.filterOrg || '';
    }
    function findMember(phone) {
      for (var i = 0; i < st.members.length; i++) if (st.members[i].phone === phone) return st.members[i];
      return null;
    }
    function memberRowHtml(m) {
      var c = catByCode(m.category);
      var tone = toneOf(m.category);
      var label = (c ? c.label : (m.categoryLabel || '기타'));
      if (m.category === 'etc' && m.categoryCustom) label = '기타 · ' + m.categoryCustom;
      var memo = m.memo || '';
      var editing = st.memoEdit === m.phone;
      var asking = st.deleteAsk === m.phone;
      var h = '';
      h += '<div class="rk44-row" data-phone="' + esc(m.phone) + '">';
      h += '<div class="rk44-row-top"><b class="rk44-row-tel">' + esc(m.phone) + '</b>'
        + '<span class="rk44-pill tone-' + tone + '">' + esc(((c && c.ico) ? c.ico + ' ' : '') + label) + '</span>'
        + '<span class="rk44-org">org: ' + esc(m.orgId || 'rekka') + '</span></div>';
      h += '<div class="rk44-row-meta"><span>가입 ' + esc(m.createdAtText || kstStamp(m.createdAt)) + '</span>'
        + '<span class="rk44-ok">' + (m.consent ? '동의 ✓' : '동의 ✗') + '</span></div>';
      if (editing) {
        h += '<div class="rk44-memoedit"><input class="rk44-inp" id="rk44-memo-inp" type="text" maxlength="120" value="' + esc(st.memoDraft) + '" placeholder="메모 (예: 탁송 기사님 · 연락 가능)" aria-label="메모">'
          + '<button type="button" data-act="memo-save" class="go">저장</button>'
          + '<button type="button" data-act="memo-cancel">취소</button></div>';
      } else {
        h += '<div class="rk44-row-memo' + (memo ? '' : ' empty') + '">' + (memo ? esc(memo) : '메모 없음') + '</div>';
      }
      if (asking) {
        h += '<div class="rk44-delask"><span class="rk44-delask-tx">' + esc(m.phone) + ' 연락처를 바로 파기할까요?</span>'
          + '<button type="button" data-act="del-ok" class="go">삭제 확인</button>'
          + '<button type="button" data-act="del-no">취소</button></div>';
      } else if (!editing) {
        h += '<div class="rk44-row-acts"><button type="button" data-act="memo">✏️ 메모</button>'
          + '<button type="button" data-act="del" class="danger">🗑 삭제</button></div>';
      }
      h += '</div>';
      return h;
    }
    function paintList() {
      var listEl = pick('#rk44-list'); if (!listEl) return;
      var title = pick('#rk44-list-title'), cnt = pick('#rk44-list-count');
      var c = catByCode(st.filterCat);
      if (title) title.textContent = c ? (c.label + ' 명단') : '전체 명단';
      if (cnt) cnt.textContent = num(st.membersTotal) + '명' + (st.membersTotal !== st.membersAll ? ' / 전체 ' + num(st.membersAll) + '명' : '');
      if (!st.members.length) {
        listEl.innerHTML = '<div class="rk44-empty"><b>🗂</b>' + (st.loading ? '불러오는 중…' : '조건에 맞는 가입자가 없어요') + '</div>';
        return;
      }
      var h = '';
      for (var i = 0; i < st.members.length; i++) h += memberRowHtml(st.members[i]);
      listEl.innerHTML = h;
    }

    /* ── 불러오기 ── */
    function loadStats() {
      return apiReq(base, '/api/admin/stats', { pin: st.pin }).then(function (r) {
        if (r.status === 401 || r.status === 403) { lockNow('PIN이 만료됐어요. 다시 넣어 주세요.'); return; }
        if (!r.ok) { showErr('통계를 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'); return; }
        st.stats = r.json;
        paintStats(); paintCats(); paintOrgSelect();
      });
    }
    function loadMembers() {
      if (!st.authed) return Promise.resolve();
      var qi = pick('#rk44-q');
      if (qi) st.q = String(qi.value || '').trim();
      var qs = [];
      if (st.filterCat) qs.push('category=' + encodeURIComponent(st.filterCat));
      if (st.filterOrg) qs.push('orgId=' + encodeURIComponent(st.filterOrg));
      if (st.q) qs.push('q=' + encodeURIComponent(st.q));
      qs.push('limit=200');
      st.loading = true;
      return apiReq(base, '/api/admin/members?' + qs.join('&'), { pin: st.pin }).then(function (r) {
        st.loading = false;
        if (r.status === 401 || r.status === 403) { lockNow('PIN이 만료됐어요. 다시 넣어 주세요.'); return; }
        if (!r.ok) { showErr('명단을 불러오지 못했어요. 잠시 뒤 다시 시도해 주세요.'); return; }
        st.members = r.json.items || [];
        st.membersTotal = r.json.total || 0;
        st.membersAll = r.json.all || 0;
        paintList();
      });
    }
    function refresh() {
      if (!st.authed) return;
      hideErr();
      loadStats(); loadMembers();
    }
    function doDelete(phone) {
      if (!phone) return;
      apiReq(base, '/api/admin/member?phone=' + encodeURIComponent(phone), { method: 'DELETE', pin: st.pin }).then(function (r) {
        if (r.status === 401 || r.status === 403) { lockNow('PIN이 만료됐어요. 다시 넣어 주세요.'); return; }
        st.deleteAsk = '';
        if (!r.ok) {
          var e = (r.json && r.json.error) || '';
          showErr('삭제하지 못했어요 — ' + (e === 'not_found' ? '이미 없는 연락처예요.' : '잠시 뒤 다시 시도해 주세요.'));
          loadMembers();
          return;
        }
        hideErr();
        loadStats(); loadMembers();
      });
    }
    function saveMemo(phone, memo) {
      if (!phone) return;
      apiReq(base, '/api/admin/member', { method: 'POST', pin: st.pin, body: { phone: phone, memo: String(memo == null ? '' : memo) } }).then(function (r) {
        if (r.status === 401 || r.status === 403) { lockNow('PIN이 만료됐어요. 다시 넣어 주세요.'); return; }
        if (!r.ok) { showErr('메모를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.'); return; }
        hideErr();
        st.memoEdit = '';
        loadMembers();
      });
    }

    /* ── 이벤트 (el 에 위임 — 다시 그려도 유지) ── */
    el.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button') : null;
      if (!t || !el.contains(t)) return;
      if (t.id === 'rk44-unlock') { var pi = pick('#rk44-pin'); tryUnlock(pi ? pi.value : ''); return; }
      if (t.id === 'rk44-refresh') { refresh(); return; }
      if (t.id === 'rk44-lockbtn') { lockNow(''); return; }
      var acat = t.getAttribute('data-acat');
      if (acat) {
        st.filterCat = (st.filterCat === acat) ? '' : acat;
        paintCats();
        loadMembers();
        return;
      }
      var act = t.getAttribute('data-act');
      if (!act) return;
      var row = t.closest('.rk44-row');
      var phone = row ? row.getAttribute('data-phone') : '';
      if (act === 'del') { st.deleteAsk = phone; st.memoEdit = ''; paintList(); return; }
      if (act === 'del-no') { st.deleteAsk = ''; paintList(); return; }
      if (act === 'del-ok') { doDelete(st.deleteAsk || phone); return; }
      if (act === 'memo') {
        st.memoEdit = phone; st.deleteAsk = '';
        var m0 = findMember(phone);
        st.memoDraft = (m0 && m0.memo) || '';
        paintList();
        try { var mi = pick('#rk44-memo-inp'); if (mi) { mi.focus(); mi.setSelectionRange(mi.value.length, mi.value.length); } } catch (eM) {}
        return;
      }
      if (act === 'memo-cancel') { st.memoEdit = ''; paintList(); return; }
      if (act === 'memo-save') { var inp = pick('#rk44-memo-inp'); saveMemo(phone, inp ? inp.value : ''); return; }
    });
    el.addEventListener('input', function (e) {
      var t = e.target;
      if (!t) return;
      if (t.id === 'rk44-q') {
        if (st.qTimer) clearTimeout(st.qTimer);
        st.qTimer = setTimeout(function () { loadMembers(); }, 260);
      }
    });
    el.addEventListener('change', function (e) {
      var t = e.target;
      if (!t) return;
      if (t.id === 'rk44-org') { st.filterOrg = String(t.value || ''); loadMembers(); }
    });
    el.addEventListener('keydown', function (e) {
      var t = e.target;
      if (!t) return;
      if (e.key !== 'Enter') return;
      if (t.id === 'rk44-pin') { e.preventDefault(); tryUnlock(t.value); }
      else if (t.id === 'rk44-memo-inp') {
        e.preventDefault();
        var row = t.closest ? t.closest('.rk44-row') : null;
        saveMemo(row ? row.getAttribute('data-phone') : '', t.value);
      }
    });

    renderLock();
    if (opts.pin) tryUnlock(opts.pin);
    return el.__rk44;
  }

  function shellHtml() {
    var h = '';
    h += '<div class="rk44-dash">';
    h += '<header class="rk44-top"><div class="rk44-top-tx">'
      + '<span class="rk44-mark">렉카연대</span>'
      + '<h1 class="rk44-h1">관리자 대시보드</h1>'
      + '<p class="rk44-sub" id="rk44-dash-sub">가입·방문 현황</p>'
      + '</div><div class="rk44-top-btns">'
      + '<button type="button" class="rk44-btn ghost" id="rk44-refresh">🔄 새로고침</button>'
      + '<button type="button" class="rk44-btn ghost" id="rk44-lockbtn">🔒 잠금</button>'
      + '</div></header>';
    h += '<div class="rk44-errcard" id="rk44-errcard" role="alert" hidden></div>';
    h += '<section class="rk44-sum" aria-label="요약 3칸">'
      + '<div class="rk44-sc tone-sky"><span class="rk44-sc-lb">전체 유저수</span><b class="rk44-sc-n" id="rk44-n-users">–</b><small class="rk44-sc-sub" id="rk44-sub-users">익명 방문·활성 기기</small></div>'
      + '<div class="rk44-sc tone-mint"><span class="rk44-sc-lb">오늘 신규</span><b class="rk44-sc-n" id="rk44-n-today">–</b><small class="rk44-sc-sub" id="rk44-sub-today">새 기기 · 새 가입</small></div>'
      + '<div class="rk44-sc tone-lilac"><span class="rk44-sc-lb">누적 가입</span><b class="rk44-sc-n" id="rk44-n-signups">–</b><small class="rk44-sc-sub" id="rk44-sub-signups">오늘 +0</small></div>'
      + '</section>';
    h += '<section class="rk44-catsec" aria-label="업종별 가입 현황">'
      + '<div class="rk44-sechd"><h2>업종별 가입 현황</h2><span class="rk44-hint">7종 · 카드를 누르면 명단만 골라요</span></div>'
      + '<div class="rk44-cats rk44-cats7" id="rk44-catgrid"></div>'
      + '</section>';
    h += '<section class="rk44-listsec" aria-label="업종별 명단">'
      + '<div class="rk44-sechd"><h2 id="rk44-list-title">전체 명단</h2><span class="rk44-hint" id="rk44-list-count">0명</span></div>'
      + '<div class="rk44-filters">'
      + '<input id="rk44-q" class="rk44-inp sm" type="search" placeholder="연락처·메모 검색" aria-label="연락처·메모 검색">'
      + '<select id="rk44-org" class="rk44-sel" aria-label="orgId 필터"><option value="">전체 org</option></select>'
      + '</div>'
      + '<div class="rk44-list" id="rk44-list"></div>'
      + '</section>';
    h += '<p class="rk44-footbar">서버 보관: Cloudflare KV · 삭제 요청 즉시 파기 · 문의 <b>' + TEL_MAIN + '</b> · 문자전용 <b>' + TEL_SMS + '</b></p>';
    h += '</div>';
    return h;
  }

  /* ══ 자동 마운트 — [data-rk44="signup|admin"] ═══════════════════════════ */
  function autoMount() {
    var els = document.querySelectorAll('[data-rk44]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.getAttribute('data-mounted44') === '1') continue;
      var kind = el.getAttribute('data-rk44');
      if (kind === 'signup') { el.setAttribute('data-mounted44', '1'); mountSignup(el); }
      else if (kind === 'admin') { el.setAttribute('data-mounted44', '1'); mountDashboard(el); }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autoMount);
  else autoMount();

  window.RKAdmin44 = {
    VERSION: VERSION,
    CATEGORIES: CATS,
    TEL_MAIN: TEL_MAIN,
    TEL_SMS: TEL_SMS,
    deviceHash: deviceHash,
    trackVisit: trackVisit,
    mountSignup: mountSignup,
    mountDashboard: mountDashboard,
    autoMount: autoMount
  };
})();
