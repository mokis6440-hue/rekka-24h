/*! rk-v926-hanajungi.js — v926 «내 레키폼 · (주)하나전기» (로컬 전용 · 푸시/배포 없음 · 외부 전송 0)
   ──────────────────────────────────────────────────────────────────────────────
   · «내 정보»(#rkHubHubBody)에 «내 레키폼 · (주)하나전기» 접힘 아코디언 카드 1장 추가
   · 보이는 사람: 본인 계정(전화번호 010-2215-6150 · 목진석) 또는 관리자(목인수)
       → 일반 고객·비회원에게는 DOM에 아예 만들지 않는다 (0%)
   · 기본 등록 1호: (주)하나전기 · 회장 목진석
       대표 이랑숙 · 631-81-02719 · 031-271-0482 · 010-2215-6150
       월~토 08:00 – 18:00 · 일요일 휴무
       경기도 수원시 권선구 호매실로90번길 24 프리마비즈타워 441호
       전기공사 출장전문 · 누전공사 · 승압공사 · 증설공사 · 조명공사 · 인테리어전기
   · 버튼(최소 뼈대): ✏️ 수정·저장 / 🌐 페이지 열기 / 🎬 15초 영상 보기 / ↩ 기본값 복원(2회 확인)
   · v929 (248 P1-12) — 관리자 PIN 평문 제거: 공개 JS 에는 PIN 문자열 대신 SHA-256 해시와 비교한다
   · 저장 → localStorage 'rk_rekiform_hanajungi_v1' → hanajungi/index.html 이 읽어 바로 덮어씀
   · 계좌번호·비밀번호 칸 없음 · 민감 파일 0
   검증 API: window.__rkV926Hana = { ver, K, DEFAULT, state(), openForm(), closeForm(), save(), reset(),
              openVideo(), closeVideo(), tick() }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rkV926Hana && window.__rkV926Hana.ver === '926') return;

  var VER = '926';
  var K_RF = 'rk_rekiform_hanajungi_v1';
  var CARD_ID = 'rkV926HanaCard';
  var FOLD_KEY = '내 레키폼 · (주)하나전기';
  var OWNER_PHONE = '01022156150';     /* 목진석 회장님 본인 계정 */
  var ADMIN_PHONE = '01087534982';     /* 목인수 사장님(관리자) */
  /* v929 P1-12 — 공개 JS 에 평문 PIN 을 두지 않는다 (SHA-256 해시 비교 · 잠금 해제 동작 동일) */
  var ADMIN_PIN_SHA256 = 'ab94b64d0a16a786ea4f1b522182641e8f3784754706e5a6b9c152079bacc9ef';
  var STACK_FORM = 'v926hanaForm';
  var STACK_VIDEO = 'v926hanaVideo';
  var ARM_MS = 4000;

  var DEF = {
    name: '(주)하나전기',
    ceo: '이랑숙',
    chair: '목진석',
    bizNo: '631-81-02719',
    tel: '031-271-0482',
    mobile: '010-2215-6150',
    hours: '월~토 08:00 – 18:00 · 일요일 휴무',
    addr: '경기도 수원시 권선구 호매실로90번길 24 프리마비즈타워 441호',
    spec: '전기공사 출장전문 · 누전공사 · 승압공사 · 증설공사 · 조명공사 · 인테리어전기',
    intro: '출장전문부터 인테리어전기까지, 한 곳에서.\n30년 이상 경험의 전기 전문 기업입니다.'
  };
  var FIELDS = [
    { k: 'name',   lb: '상호' },
    { k: 'ceo',    lb: '대표자' },
    { k: 'chair',  lb: '회장' },
    { k: 'bizNo',  lb: '사업자등록번호' },
    { k: 'tel',    lb: '대표전화' },
    { k: 'mobile', lb: '출장전화' },
    { k: 'hours',  lb: '영업시간' },
    { k: 'addr',   lb: '주소' },
    { k: 'spec',   lb: '전문분야' },
    { k: 'intro',  lb: '소개 문구', multi: true }
  ];

  var S = {
    ticks: 0, built: false, formOpen: false, videoOpen: false,
    saved: null, sig: '', lastToast: '', toastT: 0, armAt: 0, msgT: 0,
    clicks: {}, errors: []
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function digits(s) { return String(s == null ? '' : s).replace(/\D/g, ''); }
  function logErr(where, e) {
    try { S.errors.push(String(where) + ': ' + String((e && e.message) || e).slice(0, 80)); if (S.errors.length > 8) S.errors.shift(); } catch (e0) {}
  }
  function pulse(ms) { try { if (navigator && navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} }

  /* ── 1. 권한 — 본인 계정(010-2215-6150 · 목진석) 또는 관리자(목인수) ── */
  /* v929 P1-12 — 동기 SHA-256 (외부 라이브러리 0) · PIN 원문 없이 해시만 비교 */
  function sha256Hex(msg) {
    var K = [0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];
    var H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
    var bytes = [];
    var s = String(msg == null ? '' : msg);
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) { bytes.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else if (c < 0xd800 || c >= 0xe000) { bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
      else { i++; var c2 = 0x10000 + (((c & 0x3ff) << 10) | (s.charCodeAt(i) & 0x3ff)); bytes.push(0xf0 | (c2 >> 18), 0x80 | ((c2 >> 12) & 63), 0x80 | ((c2 >> 6) & 63), 0x80 | (c2 & 63)); }
    }
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    var hi = Math.floor(bitLen / 0x100000000), lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255, (lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    var w = new Array(64);
    for (var off = 0; off < bytes.length; off += 64) {
      for (var j = 0; j < 16; j++) w[j] = ((bytes[off + j * 4] << 24) | (bytes[off + j * 4 + 1] << 16) | (bytes[off + j * 4 + 2] << 8) | bytes[off + j * 4 + 3]) >>> 0;
      for (var j2 = 16; j2 < 64; j2++) {
        var s0 = rotr(w[j2 - 15], 7) ^ rotr(w[j2 - 15], 18) ^ (w[j2 - 15] >>> 3);
        var s1 = rotr(w[j2 - 2], 17) ^ rotr(w[j2 - 2], 19) ^ (w[j2 - 2] >>> 10);
        w[j2] = (w[j2 - 16] + s0 + w[j2 - 7] + s1) >>> 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (var k = 0; k < 64; k++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ ((~e) & g);
        var t1 = (h + S1 + ch + K[k] + w[k]) >>> 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    var out = '';
    for (var n2 = 0; n2 < 8; n2++) out += ('00000000' + H[n2].toString(16)).slice(-8);
    return out;
  }
  function adminPinOk(v) { try { return !!v && sha256Hex(String(v)) === ADMIN_PIN_SHA256; } catch (eP92) { return false; } }
  function profile() {
    try { return (window.__rk101 && window.__rk101.profile && window.__rk101.profile()) || {}; } catch (e) { return {}; }
  }
  function isAdmin() {
    try { if (adminPinOk(localStorage.getItem('rk_admin_key_v1'))) return true; } catch (e0) {}
    try { var st = window.__talk && window.__talk.state; if (st && st.adminUnlocked) return true; } catch (e1) {}
    try { if (digits(profile().phone) === ADMIN_PHONE) return true; } catch (e2) {}
    return false;
  }
  function isOwner() {
    var p = profile();
    var ph = digits(p.phone || '');
    if (ph === OWNER_PHONE) return true;
    var nm = clean(p.name || '') || clean(p.nick || '');
    if (!ph && /목진석/.test(nm)) return true;
    return false;
  }
  function allowed() { return isOwner() || isAdmin(); }

  /* ── 2. 저장 · 현재값 ─────────────────────────────────────────────────── */
  function loadSaved() {
    try {
      var raw = localStorage.getItem(K_RF);
      if (!raw) return null;
      var v = JSON.parse(raw);
      if (!v || typeof v !== 'object') return null;
      var o = { v: 1, updatedAt: Number(v.updatedAt) || 0 }, any = false;
      for (var i = 0; i < FIELDS.length; i++) {
        var k = FIELDS[i].k;
        if (typeof v[k] === 'string' && v[k].trim()) { o[k] = v[k].trim(); any = true; }
      }
      return any ? o : null;
    } catch (e) { logErr('loadSaved', e); return null; }
  }
  function current() {
    var d = {};
    for (var i = 0; i < FIELDS.length; i++) {
      var k = FIELDS[i].k;
      d[k] = (S.saved && typeof S.saved[k] === 'string' && S.saved[k]) ? S.saved[k] : DEF[k];
    }
    return d;
  }
  function isSaved() { return !!(S.saved && typeof S.saved === 'object'); }

  /* ── 3. 토스트 ────────────────────────────────────────────────────────── */
  function toast(msg) {
    S.lastToast = String(msg || '');
    var t = id('rkV926hToast');
    if (!t) {
      t = document.createElement('div'); t.id = 'rkV926hToast'; t.className = 'rk926h-toast';
      t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = S.lastToast;
    t.classList.add('is-on');
    clearTimeout(S.toastT);
    S.toastT = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e) {} }, 2400);
  }

  /* ── 4. 카드 ──────────────────────────────────────────────────────────── */
  function rowHtml(f, d) {
    var v = d[f.k];
    var body;
    if (f.k === 'tel') body = '<a href="tel:' + digits(v) + '">' + esc(v) + '</a>';
    else if (f.k === 'mobile') body = '<a href="tel:' + digits(v) + '">' + esc(v) + '</a>';
    else if (f.multi) body = esc(v).replace(/\n/g, '<br>');
    else body = esc(v);
    return '<div class="rk926h-row" data-rk926h-row="' + f.k + '"><dt>' + esc(f.lb) + '</dt><dd>' + body + '</dd></div>';
  }
  function rowsHtml(d) {
    return FIELDS.map(function (f) { return rowHtml(f, d); }).join('');
  }

  var RKH = { build: '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#0ea5e9"/><path d="M4.6 20V9.6l4-2.4v2.6l3.4-2 3.4 2V7.2l4 2.4V20z" fill="#fff"/><rect x="9.8" y="13.2" width="4.4" height="6.8" fill="#0ea5e9"/></svg>', edit: '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#38bdf8"/><path d="M5.4 16.9l1.1-4 7-7a1.9 1.9 0 0 1 2.7 0l1.9 1.9a1.9 1.9 0 0 1 0 2.7l-7 7-4 1.1z" fill="#fff"/></svg>', globe: '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#22c55e"/><circle cx="12" cy="12" r="7.6" fill="#fff"/><path d="M4.6 12h14.8M12 4.4c2.4 2.2 3.6 4.8 3.6 7.6S14.4 17.4 12 19.6c-2.4-2.2-3.6-4.8-3.6-7.6S9.6 6.6 12 4.4z" fill="none" stroke="#16a34a" stroke-width="1.4"/></svg>', video: '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#ef4444"/><rect x="3.8" y="6.4" width="16.4" height="11.2" rx="3.2" fill="#fff"/><path d="M10.6 9.4l4.6 2.6-4.6 2.6z" fill="#ef4444"/></svg>', undo: '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#64748b"/><path d="M9.4 7.2 4.8 11.8l4.6 4.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.6 11.8h7.4a5 5 0 0 1 0 10h-2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>' };
  function build() {
    if (id(CARD_ID)) { S.built = true; return true; }
    var body = id('rkHubHubBody'); if (!body) return false;
    var sec = document.createElement('section');
    sec.id = CARD_ID;
    sec.className = 'rk101-pcard rk926h-card';
    sec.setAttribute('aria-label', '내 레키폼 — (주)하나전기 · 회장 목진석');
    sec.innerHTML = ''
      + '<div class="rk926h-top">'
      +   '<span class="rk926h-hero" aria-hidden="true">' + RKH.build + '</span>'
      +   '<div class="rk926h-top-tx"><b id="rkV926hTitle"></b><em id="rkV926hRole"></em></div>'
      +   '<span class="rk926h-state" id="rkV926hState">기본값</span>'
      + '</div>'
      + '<dl class="rk926h-list" id="rkV926hList"></dl>'
      + '<div class="rk926h-btns">'
      +   '<button type="button" class="rk926h-btn is-primary" id="rkV926hEdit">' + RKH.edit + '<em>수정·저장</em></button>'
      +   '<a class="rk926h-btn" id="rkV926hOpen" href="hanajungi/index.html" target="_blank" rel="noopener">' + RKH.globe + '<em>페이지 열기</em></a>'
      +   '<button type="button" class="rk926h-btn" id="rkV926hVideo">' + RKH.video + '<em>15초 영상 보기</em></button>'
      +   '<button type="button" class="rk926h-btn is-reset" id="rkV926hReset">' + RKH.undo + '<em>기본값 복원</em></button>'
      + '</div>'
      + '<p class="rk926h-note">저장한 값은 이 폰의 <b>hanajungi/index.html</b>에 바로 반영돼요 · 계좌번호·비밀번호는 받지 않아요</p>';
    body.appendChild(sec);
    sec.addEventListener('click', onClick);
    S.built = true;
    S.sig = '';
    render();
    return true;
  }
  function destroy() {
    var c = id(CARD_ID);
    if (c && c.parentNode) c.parentNode.removeChild(c);
    S.built = false; S.sig = '';
  }

  function render() {
    if (!id(CARD_ID)) return;
    var d = current();
    var saved = isSaved();
    var sig = JSON.stringify(d) + '|' + (saved ? '1' : '0') + '|' + (isOwner() ? 'o' : 'a');
    if (sig !== S.sig) {
      S.sig = sig;
      var t = id('rkV926hTitle'); if (t) t.textContent = d.name + ' · 회장 ' + d.chair;
      var role = id('rkV926hRole'); if (role) role.textContent = isOwner() ? '내 레키폼 · 입점 관리 1호' : '관리자 관리용 · 레키폼 · 입점 관리 1호';
      var st = id('rkV926hState');
      if (st) { st.textContent = saved ? '저장됨' : '기본값'; st.classList.toggle('is-saved', saved); }
      var list = id('rkV926hList'); if (list) list.innerHTML = rowsHtml(d);
      S.armAt = 0;
      var rb = id('rkV926hReset');
      if (rb) { rb.classList.remove('is-armed'); rb.innerHTML = RKH.undo + '<em>기본값 복원</em>'; }
    }
  }

  function onClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rkV926hEdit')) { e.preventDefault(); openForm(); return; }
    if (t.closest('#rkV926hVideo')) { e.preventDefault(); openVideo(); return; }
    if (t.closest('#rkV926hReset')) { e.preventDefault(); doReset(); return; }
    if (t.closest('#rkV926hOpen')) { S.clicks.openPage = (S.clicks.openPage || 0) + 1; return; }
  }

  /* ── 5. 수정·저장 폼 (최소 뼈대 · 전체 화면 시트) ─────────────────────── */
  function buildForm() {
    if (id('rkV926hForm')) return true;
    var el = document.createElement('div');
    el.id = 'rkV926hForm'; el.className = 'rk926h-modal'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '레키폼 수정 · 저장');
    var fields = FIELDS.map(function (f) {
      var inner = f.multi
        ? '<textarea class="rk926h-inp" id="rkV926hF_' + f.k + '" rows="3" maxlength="300" aria-label="' + esc(f.lb) + '"></textarea>'
        : '<input class="rk926h-inp" id="rkV926hF_' + f.k + '" type="text" maxlength="120" autocomplete="off" aria-label="' + esc(f.lb) + '">';
      return '<div class="rk926h-fld"><label for="rkV926hF_' + f.k + '">' + esc(f.lb) + '</label>' + inner + '</div>';
    }).join('');
    el.innerHTML = ''
      + '<div class="rk926h-sheet">'
      +   '<header class="rk926h-sheet-hd">'
      +     '<button type="button" class="rk926h-x" id="rkV926hFormBack" aria-label="뒤로 — 닫기">←</button>'
      +     '<b>' + RKH.edit + ' 레키폼 수정 · 저장</b><em>내 레키폼 · 입점 1호</em>'
      +   '</header>'
      +   '<div class="rk926h-form-body" id="rkV926hFormBody">' + fields + '</div>'
      +   '<div class="rk926h-msg" id="rkV926hFormMsg" role="alert"></div>'
      +   '<div class="rk926h-form-foot">'
      +     '<button type="button" class="rk926h-btn" id="rkV926hFormCancel">취소</button>'
      +     '<button type="button" class="rk926h-btn is-primary" id="rkV926hFormSave">저장</button>'
      +   '</div>'
      +   '<p class="rk926h-note rk926h-form-note">저장하면 하나전기 페이지(hanajungi/)에 바로 반영돼요 · 계좌번호·비밀번호 칸은 없어요</p>'
      + '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', onFormClick);
    return true;
  }
  function fillForm() {
    var d = current();
    for (var i = 0; i < FIELDS.length; i++) {
      var f = FIELDS[i], el = id('rkV926hF_' + f.k);
      if (el) el.value = d[f.k];
    }
    var msg = id('rkV926hFormMsg'); if (msg) msg.textContent = '';
    var bd = id('rkV926hFormBody'); if (bd) { try { bd.scrollTop = 0; } catch (e0) {} }
  }
  function onFormClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rkV926hFormBack') || t.closest('#rkV926hFormCancel')) { e.preventDefault(); closeForm(false); return; }
    if (t.closest('#rkV926hFormSave')) { e.preventDefault(); saveForm(); return; }
  }
  function openForm() {
    if (!allowed()) return false;
    buildForm();
    fillForm();
    S.formOpen = true;
    var el = id('rkV926hForm'); if (el) el.hidden = false;
    stkPush(STACK_FORM, function () { closeForm(true); });
    S.clicks.openForm = (S.clicks.openForm || 0) + 1;
    pulse(8);
    return true;
  }
  function closeForm(fromHist) {
    if (!S.formOpen) return false;
    S.formOpen = false;
    var el = id('rkV926hForm'); if (el) el.hidden = true;
    if (!fromHist) stkRemove(STACK_FORM);
    S.clicks.closeForm = (S.clicks.closeForm || 0) + 1;
    return true;
  }
  function saveForm() {
    var msg = id('rkV926hFormMsg');
    var rec = { v: 1, updatedAt: now() };
    for (var i = 0; i < FIELDS.length; i++) {
      var f = FIELDS[i], el = id('rkV926hF_' + f.k);
      var v = el ? String(el.value || '') : '';
      if (f.multi) v = v.replace(/\r/g, '').split('\n').map(function (s) { return clean(s); }).filter(Boolean).join('\n');
      else v = clean(v);
      rec[f.k] = v;
    }
    if (!rec.name) {
      if (msg) msg.textContent = '상호는 꼭 넣어 주세요.';
      var n = id('rkV926hF_name'); if (n) { try { n.focus(); } catch (eF) {} }
      return false;
    }
    /* 빈 칸은 기본값으로 채워 페이지가 비지 않게 */
    for (var j = 0; j < FIELDS.length; j++) { var k = FIELDS[j].k; if (!rec[k]) rec[k] = DEF[k]; }
    try { localStorage.setItem(K_RF, JSON.stringify(rec)); }
    catch (e) { if (msg) msg.textContent = '저장 공간이 부족해 저장하지 못했어요.'; logErr('save', e); return false; }
    S.saved = rec;
    if (msg) msg.textContent = '';
    render();
    closeForm(false);
    S.clicks.save = (S.clicks.save || 0) + 1;
    toast('저장했어요 · 하나전기 페이지에 바로 반영');
    pulse(12);
    return true;
  }

  /* ── 6. 기본값 복원 (2회 확인 · 4초) ──────────────────────────────────── */
  function paintResetBtn() {
    var b = id('rkV926hReset'); if (!b) return;
    if (S.armAt && (now() - S.armAt) > ARM_MS) {
      S.armAt = 0; b.classList.remove('is-armed'); b.innerHTML = RKH.undo + '<em>기본값 복원</em>';
    }
  }
  function doReset() {
    if (!allowed()) return false;
    var t = now();
    var btn = id('rkV926hReset');
    if (S.armAt && (t - S.armAt) <= ARM_MS) {
      S.armAt = 0;
      try { localStorage.removeItem(K_RF); } catch (e0) {}
      S.saved = null;
      if (btn) { btn.classList.remove('is-armed'); btn.textContent = '↩ 기본값 복원'; }
      render();
      S.clicks.reset = (S.clicks.reset || 0) + 1;
      toast('기본값으로 되돌렸어요');
      pulse(10);
      return true;
    }
    S.armAt = t;
    if (btn) { btn.classList.add('is-armed'); btn.textContent = '한 번 더 누르면 복원'; }
    toast('한 번 더 누르면 기본값으로 돌아가요 (4초 안에)');
    setTimeout(paintResetBtn, ARM_MS + 60);
    S.clicks.resetArm = (S.clicks.resetArm || 0) + 1;
    return false;
  }

  /* ── 7. 15초 영상 보기 ────────────────────────────────────────────────── */
  function buildVideo() {
    if (id('rkV926hVideoModal')) return true;
    var el = document.createElement('div');
    el.id = 'rkV926hVideoModal'; el.className = 'rk926h-modal'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '(주)하나전기 15초 영상');
    el.innerHTML = ''
      + '<div class="rk926h-sheet">'
      +   '<header class="rk926h-sheet-hd">'
      +     '<button type="button" class="rk926h-x" id="rkV926hVideoBack" aria-label="뒤로 — 영상 닫기">←</button>'
      +     '<b>' + RKH.video + ' (주)하나전기 15초 영상</b><em>15초</em>'
      +   '</header>'
      +   '<div class="rk926h-vwrap">'
      +     '<video id="rkV926hVideoEl" src="hanajungi/hanajungi_promo_15s.mp4" controls playsinline preload="metadata"></video>'
      +     '<p class="rk926h-note">hanajungi · 하나전기 15초 소개 영상</p>'
      +   '</div>'
      + '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rkV926hVideoBack')) { e.preventDefault(); closeVideo(false); }
      else if (t === el) { e.preventDefault(); closeVideo(false); }
    });
    return true;
  }
  function openVideo() {
    if (!allowed()) return false;
    buildVideo();
    S.videoOpen = true;
    var el = id('rkV926hVideoModal'); if (el) el.hidden = false;
    var v = id('rkV926hVideoEl');
    if (v) { try { v.currentTime = 0; var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e0) {} }
    stkPush(STACK_VIDEO, function () { closeVideo(true); });
    S.clicks.openVideo = (S.clicks.openVideo || 0) + 1;
    pulse(8);
    return true;
  }
  function closeVideo(fromHist) {
    if (!S.videoOpen) return false;
    S.videoOpen = false;
    var el = id('rkV926hVideoModal'); if (el) el.hidden = true;
    var v = id('rkV926hVideoEl'); if (v) { try { v.pause(); } catch (e0) {} }
    if (!fromHist) stkRemove(STACK_VIDEO);
    S.clicks.closeVideo = (S.clicks.closeVideo || 0) + 1;
    return true;
  }

  /* ── 8. LIFO 스택 (talk-mode rkStack 공용) ────────────────────────────── */
  function rkStackArr() { try { var s = window.__talk && window.__talk.rkStack; return (s && s.push) ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = rkStackArr(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkPush(key, closeFn) {
    var st = rkStackArr(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e) {}
    try { if (window.__talk && typeof window.__talk.syncHistory === 'function') window.__talk.syncHistory(); } catch (e2) {}
    return true;
  }
  function stkRemove(key) {
    var st = rkStackArr(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    if (wasTop) { try { history.back(); } catch (e) {} }
    return true;
  }

  /* ── 9. tick ──────────────────────────────────────────────────────────── */
  function tick() {
    S.ticks++;
    try {
      var ok = allowed();
      if (!ok) {
        if (id(CARD_ID)) destroy();
        if (S.formOpen) closeForm(true);
        if (S.videoOpen) closeVideo(true);
        return;
      }
      var pf = id('rk101Profile');
      if (pf && pf.hidden && !id(CARD_ID)) { /* 내 정보를 처음 열 때 만든다 */ }
      if ((pf && !pf.hidden) || id(CARD_ID)) {
        if (!id(CARD_ID)) build();
        render();
      }
    } catch (e) { logErr('tick', e); }
  }

  function init() {
    try { S.saved = loadSaved(); } catch (e0) { logErr('initLoad', e0); }
    tick();
    setTimeout(tick, 300); setTimeout(tick, 900); setTimeout(tick, 1800); setTimeout(tick, 3200);
    setInterval(tick, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  /* ── 10. 검증 API ─────────────────────────────────────────────────────── */
  function stateOf() {
    var card = id(CARD_ID);
    return {
      ver: VER, key: K_RF, allowed: allowed(), owner: isOwner(), admin: isAdmin(),
      built: !!card, foldKey: FOLD_KEY,
      formOpen: S.formOpen, videoOpen: S.videoOpen,
      saved: isSaved(), current: current(), defaults: JSON.parse(JSON.stringify(DEF)),
      lastToast: S.lastToast, clicks: JSON.parse(JSON.stringify(S.clicks)), errors: S.errors.slice(),
      cardHidden: card ? !!card.hidden : null,
      foldOpen: card ? card.classList.contains('is-open') : null,
      geom: card ? (function () { var r = card.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) }; })() : null
    };
  }
  window.__rkV926Hana = {
    ver: VER, K: K_RF, DEFAULT: JSON.parse(JSON.stringify(DEF)), FIELDS: FIELDS.slice(),
    state: stateOf, tick: tick,
    openForm: openForm, closeForm: closeForm, save: saveForm,
    reset: doReset, openVideo: openVideo, closeVideo: closeVideo,
    isAllowed: allowed, isOwner: isOwner, isAdmin: isAdmin
  };
})();
