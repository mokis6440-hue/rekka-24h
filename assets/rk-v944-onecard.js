/*! rk-v944-onecard.js — v944 (347번 v5 · #267556~#268023 확정) «원카드 올인원» (로컬 전용 · 푸시/배포 없음)
   ──────────────────────────────────────────────────────────────────────────────
   · 홈 화면 = «내 카드» (v5 실폰 전체화면 그대로) — 기존 7장 부채꼴 캐러셀 · «말로 다 한다» 독은 홈에서 내림(삭제 0 · 숨김만).
     기능은 [☰ 전체 메뉴](#glassPop) · [레키톡톡방] · 내 바로가기 · 가입하기 로 100% 그대로 접근.
   · 화이트 클린 실물 비율 카드 380×236 (상단 5px 포인트 바 · 1.5px 또렷한 테두리) — 홈 상단 + «내 정보» 상단(#rk933TopFix) 통합.
   · 등급 5단계(localStorage 기반 · 서버 등급 DB 미구현 — 2차 D1+솔라피 인증 예정):
       guest(비회원: 빈 공란 카드 + [가입하기]) · personal(개인회원: 파란 원 · 사업자/세금계산서 숨김) ·
       business(사업자회원: 골드/주황 원 · 뒷면 사업자/계좌/계산서 활성) · regular(정회원: 빨간 원 #BE123C + ✓ 정회원 인증 + 우선 지령) ·
       corp(법인·ERP: 다크/블랙 + 골드 원 · 차량 일괄 관리 안내)
   · 가입 완료(rk943 가입 기록) 시 [가입하기] 자동 숨김.
   · 브랜드 «렉카연대 · 레키와 함께» + 슬로건 “미래를 보다, 현실을 산다” · «대표 차량 1대 ▾» 드롭다운(①·②·③ 교체 + [+ 차량 추가])
   · 앞/뒤 1터치 전환(↻): 뒷면(기본 🔒 나만 보기) 사업자정보 · 입금 계좌 [복사] · 전자세금계산서 [바로 발행] · 명함 QR(벡터 SVG) · [내 명함 공유](선택 항목만)
   · 톤다운 긴급출동(#FFF1F2 · 1.5px #FDA4AF · #BE123C) → 4항목 확인 카드(현재 위치 · 차량 번호 · 연락처 · 고장/이상 유무 자동 채움 · 사업자/계좌 비노출) → [맞음 · 바로 접수]
   · 필수 권한 1줄 · [☰ 전체 메뉴] + “톡에서 레키에게 말하면 모든 메뉴가 바로 실행됩니다.” · 내 바로가기 4칸(localStorage 편집) · 상단 [피드백]
   검증 API: window.__rk944 = { ver, state(), setTier(t), tier(), flip(side), openSos(), vehicles(), pickVeh(id), addVeh(o), shortcuts(), setShortcuts(a), bank(), setBank(o), job(), setJob(s), share(), qrMatrix(txt) }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk944 && window.__rk944.ver === '944') return;
  var V = '944';
  var H = document.documentElement;

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function clean(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
  function digits(v) { return String(v == null ? '' : v).replace(/\D/g, ''); }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 90)); if (S.errors.length > 10) S.errors.shift(); } catch (e0) {} }
  function vib(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e0) {} }

  var S = {
    ticks: 0, built: false, myBuilt: false, errors: [], clicks: {}, side: 'front',
    modal: '', sos: { sym: '방전', loc: '', lat: 0, lng: 0, locAt: 0, bus: 0 },
    tel: 0, shares: 0, flips: 0, tiers: 0, edits: 0
  };

  /* ── 저장소 키 (기기 저장 · 서버 등급 DB 미구현) ───────────────────────────── */
  var LS_TIER = 'rk944_tier_v1';
  var LS_SHORT = 'rk944_short_v1';
  var LS_VEH = 'rk944_veh_sel_v1';
  var LS_BANK = 'rk944_bank_v1';
  var LS_JOB = 'rk944_job_v1';
  var LS_SOS = 'rk944_sos_v1';
  var GEO_WHERE = 'https://rekka-fleet.mokis6440.workers.dev/api/geo/where';
  var TEL = '15994984';

  /* ── 등급 5단계 ───────────────────────────────────────────────────────────── */
  var TIERS = {
    guest:    { lb: '비회원',      badge: '',            ring: '#94A3B8', ringW: 3,   note: '가입하면 내 카드가 채워져요' },
    personal: { lb: '개인회원',    badge: '개인회원',     ring: '#2563EB', ringW: 3 },
    business: { lb: '사업자회원',  badge: '사업자 인증',   ring: '#F59E0B', ringW: 3 },
    regular:  { lb: '정회원',      badge: '정회원 인증',   ring: '#BE123C', ringW: 3,  priority: true },
    corp:     { lb: '법인 · ERP',  badge: '법인 · ERP',   ring: '#D4A017', ringW: 3,  corp: true }
  };
  var TIER_ORDER = ['guest', 'personal', 'business', 'regular', 'corp'];

  function profile() {
    try { if (window.__rk101 && typeof window.__rk101.profile === 'function') return window.__rk101.profile() || {}; } catch (e0) {}
    try { return JSON.parse(localStorage.getItem('rk101_profile_v1') || 'null') || {}; } catch (e1) { return {}; }
  }
  function acctOf() {
    var p = profile();
    var ph = digits(p.phone);
    if (ph.length >= 9) return 'p' + ph;
    var nm = String(p.name || p.nick || '').replace(/\s+/g, '').toLowerCase();
    if (nm) return 'n' + encodeURIComponent(nm).slice(0, 24);
    return 'guest';
  }
  function lsJson(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { logErr('ls', e); return false; } }

  function joined() {
    try { if (localStorage.getItem('rk943_signup_v1')) return true; } catch (e0) {}
    return profile().badge === 'member';
  }
  function bizNow() {
    try { var j = lsJson('rk916_v1_biz_' + acctOf(), null); if (j && (j.name || j.regNo)) return j; } catch (e0) {}
    var pb = profile().biz || {};
    if (pb && (pb.name || pb.regNo)) return pb;
    return null;
  }
  function tierStored() { try { var t = localStorage.getItem(LS_TIER); if (t) { t = String(t).replace(/^"|"$/g, ''); if (TIERS[t]) return t; } } catch (e0) {} return ''; }
  function tierNow() {
    var st = tierStored();
    if (st) return st;
    if (joined()) return bizNow() ? 'business' : 'personal';
    return 'guest';
  }
  function setTier(t) {
    if (!TIERS[t]) return false;
    try { localStorage.setItem(LS_TIER, t); } catch (e0) {} S.tiers++;
    paintAll();
    try { window.__rk944Tier = { tier: t, at: now() }; } catch (e0) {}
    return true;
  }

  /* ── 내 정보 데이터 (프로필 · 아바타 · 업종 · 차량 · 계좌) ─────────────────── */
  function avatarList() {
    try { if (window.__rk101 && typeof window.__rk101.avatars === 'function') { var l = window.__rk101.avatars(); if (l && l.length) return l; } } catch (e0) {}
    try { if (window.__rk943 && typeof window.__rk943.avatars === 'function') { var l2 = window.__rk943.avatars(); if (l2 && l2.length) return l2; } } catch (e1) {}
    return [];
  }
  function avatarNow() {
    var p = profile();
    if (p.avatarMode === 'photo' && p.avatarPhoto) return p.avatarPhoto;
    var list = avatarList();
    var ic = String(p.icon || '01'); var src = '';
    for (var i = 0; i < list.length; i++) if (list[i].id === ic) { src = list[i].src; break; }
    if (!src) for (var j = 0; j < list.length; j++) if (list[j].id === '01') { src = list[j].src; break; }
    return src || 'assets/avatars3d/01_cheeky_wink_tongue.webp';
  }
  function indNow() {
    try { if (window.__rk931 && window.__rk931.state) { var st = window.__rk931.state(); if (st && st.ind) return st.ind; } } catch (e0) {}
    try { var j = lsJson('rk931_ind_v1_' + acctOf(), null); if (j && j.id) return j; } catch (e1) {}
    return null;
  }
  function jobNow() {
    try { var j = localStorage.getItem(LS_JOB); if (j) return String(j); } catch (e0) {}
    var ind = indNow();
    if (ind) return '긴급출동 · ' + (ind.label || ind.badge || '업종');
    return '업종 미정';
  }
  function nameNow() { var p = profile(); return clean(p.name || p.nick || '') || '내 이름'; }
  function phoneNow() { var p = profile(); return clean(p.phone || p.tel || ''); }

  function vehicles() {
    try { var l = window.__rk916Vehicles && window.__rk916Vehicles.list(); if (Array.isArray(l) && l.length) return l; } catch (e0) {}
    var p = profile(); var v = p.vehicle || p.car || {};
    if (v && (v.plate || v.model)) return [{ id: 'v0', plate: clean(v.plate || ''), model: clean(v.model || ''), ton: clean(v.ton || ''), kind: v.ton ? '화물차' : '승용차', rep: true }];
    return [];
  }
  function vehIdxOf(list, vid) {
    for (var i = 0; i < list.length; i++) if (list[i].id === vid) return i;
    return -1;
  }
  function curVehicle() {
    var list = vehicles(); if (!list.length) return null;
    var sel = ''; try { sel = localStorage.getItem(LS_VEH) || ''; } catch (e0) {}
    var i = vehIdxOf(list, sel);
    if (i < 0) { for (var j = 0; j < list.length; j++) if (list[j].rep) { i = j; break; } }
    if (i < 0) i = 0;
    var v = list[i];
    return { v: v, idx: i, num: i + 1, count: list.length };
  }
  function pickVeh(vid) {
    var list = vehicles();
    if (vehIdxOf(list, vid) < 0) return false;
    try { localStorage.setItem(LS_VEH, vid); } catch (e0) {}
    try { if (window.__rk916Vehicles && window.__rk916Vehicles.setRep) window.__rk916Vehicles.setRep(vid); } catch (e1) {}
    paintAll();
    return true;
  }
  function addVeh(o) {
    o = o || {};
    var plate = clean(o.plate).slice(0, 16);
    if (!plate) return null;
    var v = null;
    try { v = window.__rk916Vehicles && window.__rk916Vehicles.add ? window.__rk916Vehicles.add({ plate: plate, model: clean(o.model).slice(0, 24), ton: clean(o.ton).slice(0, 6), kind: o.kind || '화물차' }) : null; } catch (e0) { v = null; }
    if (!v) {
      /* __rk916Vehicles 없을 때 폴백 — 프로필 차량으로 저장 */
      try {
        var p = profile(); p.vehicle = { plate: plate, model: clean(o.model || ''), ton: clean(o.ton || '') };
        localStorage.setItem('rk101_profile_v1', JSON.stringify(p));
      } catch (e1) {}
      v = { id: 'v' + now(), plate: plate, model: clean(o.model || ''), ton: clean(o.ton || ''), kind: o.kind || '화물차' };
    }
    if (v && v.id) { try { localStorage.setItem(LS_VEH, v.id); } catch (e2) {} }
    paintAll();
    return v;
  }

  function bankNow() {
    var b = lsJson(LS_BANK, null);
    if (b && (b.bank || b.num)) return { bank: clean(b.bank || ''), num: clean(b.num || ''), holder: clean(b.holder || '') };
    var bz = bizNow() || {};
    if (bz.bank || bz.account) return { bank: clean(bz.bank || ''), num: clean(bz.account || bz.acct || ''), holder: clean(bz.name || '') };
    return { bank: '예시 은행', num: '000-0000-0000', holder: '' };
  }
  function bankText() { var b = bankNow(); return [b.bank, b.num].filter(Boolean).join(' · '); }
  function setBank(o) {
    var b = { bank: clean((o && o.bank) || ''), num: clean((o && o.num) || ''), holder: clean((o && o.holder) || '') };
    lsSet(LS_BANK, b); paintAll(); return b;
  }

  /* ── 내 바로가기 (기본 3 + «+ 꺼내기») ─────────────────────────────────────── */
  var SHORT_CAT = [
    { k: 'estimate', lb: '견적서',       ico: 'doc' },
    { k: 'tax',      lb: '세금계산서',   ico: 'receipt' },
    { k: 'cctv',     lb: 'CCTV',         ico: 'cctv' },
    { k: 'fare',     lb: '표준 요금표',   ico: 'fare' },
    { k: 'consent',  lb: '구난동의서',   ico: 'pen' },
    { k: 'stamp',    lb: '내 도장',       ico: 'stamp' },
    { k: 'road',     lb: '로드뷰',        ico: 'pin' },
    { k: 'loc',      lb: '내 위치',       ico: 'target' },
    { k: 'tel',      lb: '전화',          ico: 'tel' },
    { k: 'cam',      lb: '만능 카메라',   ico: 'cam' },
    { k: 'guide',    lb: '사용설명서',   ico: 'book' }
  ];
  var SHORT_DEF = ['estimate', 'tax', 'cctv'];
  function shortByK(k) { for (var i = 0; i < SHORT_CAT.length; i++) if (SHORT_CAT[i].k === k) return SHORT_CAT[i]; return null; }
  function shortcuts() {
    var a = lsJson(LS_SHORT, null);
    if (!Array.isArray(a)) return SHORT_DEF.slice();
    var out = []; a.forEach(function (k) { if (shortByK(k) && out.indexOf(k) < 0) out.push(k); });
    return out.slice(0, 3);
  }
  function setShortcuts(a) {
    var out = []; (Array.isArray(a) ? a : []).forEach(function (k) { if (shortByK(k) && out.indexOf(k) < 0 && out.length < 3) out.push(k); });
    lsSet(LS_SHORT, out); S.edits++; paintAll(); return out;
  }

  /* ── QR (벡터 SVG · 바이트 모드 · ECC M · 버전 1~10 자동 · 마스크 자동) ─────── */
  function rk944QrMatrix(text) {
    function utf8(str) {
      var out = [];
      for (var i = 0; i < str.length; i++) {
        var c = str.charCodeAt(i);
        if (c < 0x80) out.push(c);
        else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
        else if (c >= 0xd800 && c <= 0xdbff) {
          var c2 = str.charCodeAt(++i);
          var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
          out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
        } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
      }
      return out;
    }
    var RS = {
      1: [[26, 16]], 2: [[44, 28]], 3: [[70, 44]], 4: [[50, 32], [50, 32]], 5: [[67, 43], [67, 43]],
      6: [[43, 27], [43, 27], [43, 27], [43, 27]], 7: [[49, 31], [49, 31], [49, 31], [49, 31]],
      8: [[60, 38], [60, 38], [61, 39], [61, 39]], 9: [[58, 36], [58, 36], [58, 36], [59, 37], [59, 37]],
      10: [[69, 43], [69, 43], [69, 43], [69, 43], [70, 44]]
    };
    var ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };
    var data = utf8(String(text == null ? '' : text));
    var v = 0, vv, k;
    for (vv = 1; vv <= 10; vv++) {
      var dc = 0; for (k = 0; k < RS[vv].length; k++) dc += RS[vv][k][1];
      var cci = vv <= 9 ? 8 : 16;
      if (4 + cci + data.length * 8 <= dc * 8) { v = vv; break; }
    }
    if (!v) return null;
    var blocks = RS[v], totalData = 0, b0;
    for (b0 = 0; b0 < blocks.length; b0++) totalData += blocks[b0][1];
    var bits = [];
    function pushBits(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
    pushBits(4, 4);
    pushBits(data.length, v <= 9 ? 8 : 16);
    for (var i2 = 0; i2 < data.length; i2++) pushBits(data[i2], 8);
    var maxBits = totalData * 8;
    for (var t0 = 0; t0 < 4 && bits.length < maxBits; t0++) bits.push(0);
    while (bits.length % 8) bits.push(0);
    var cws = [];
    for (var p = 0; p < bits.length; p += 8) { var b = 0; for (var q2 = 0; q2 < 8; q2++) b = (b << 1) | bits[p + q2]; cws.push(b); }
    var padBytes = [0xEC, 0x11], pi = 0;
    while (cws.length < totalData) { cws.push(padBytes[pi & 1]); pi++; }
    var EXP = [], LOG = [];
    (function () { var x = 1; for (var i = 0; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; } EXP[255] = EXP[0]; })();
    function gmul(a, b2) { if (a === 0 || b2 === 0) return 0; return EXP[(LOG[a] + LOG[b2]) % 255]; }
    function rsGen(n) {
      var g = [1];
      for (var i = 0; i < n; i++) {
        var ng = []; for (var z = 0; z < g.length + 1; z++) ng.push(0);
        for (var j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= gmul(g[j], EXP[i]); }
        g = ng;
      }
      return g;
    }
    function rsEc(dataCw, n) {
      var gen = rsGen(n);
      var res = []; for (var i = 0; i < n; i++) res.push(0);
      for (var d = 0; d < dataCw.length; d++) {
        var factor = dataCw[d] ^ res[0];
        res.shift(); res.push(0);
        for (var j = 0; j < n; j++) res[j] ^= gmul(gen[j + 1], factor);
      }
      return res;
    }
    var dBlocks = [], eBlocks = [], off = 0, ecLen = blocks[0][0] - blocks[0][1];
    for (var bi = 0; bi < blocks.length; bi++) {
      var db = cws.slice(off, off + blocks[bi][1]); off += blocks[bi][1];
      dBlocks.push(db); eBlocks.push(rsEc(db, ecLen));
    }
    var final = [], maxD = 0, b2i;
    for (b2i = 0; b2i < dBlocks.length; b2i++) if (dBlocks[b2i].length > maxD) maxD = dBlocks[b2i].length;
    for (var ci = 0; ci < maxD; ci++) for (var b3 = 0; b3 < dBlocks.length; b3++) if (ci < dBlocks[b3].length) final.push(dBlocks[b3][ci]);
    for (var ci2 = 0; ci2 < ecLen; ci2++) for (var b4 = 0; b4 < eBlocks.length; b4++) final.push(eBlocks[b4][ci2]);
    var size = 17 + 4 * v;
    var M = [], FN = [];
    for (var r = 0; r < size; r++) { M.push([]); FN.push([]); for (var c = 0; c < size; c++) { M[r].push(-1); FN[r].push(0); } }
    function setFn(r2, c2, val) { M[r2][c2] = val ? 1 : 0; FN[r2][c2] = 1; }
    function finder(r0, c0) {
      for (var dr = -1; dr <= 7; dr++) for (var dc2 = -1; dc2 <= 7; dc2++) {
        var rr = r0 + dr, cc = c0 + dc2;
        if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
        var on = (dr >= 0 && dr <= 6 && dc2 >= 0 && dc2 <= 6) && ((dr === 0 || dr === 6 || dc2 === 0 || dc2 === 6) || (dr >= 2 && dr <= 4 && dc2 >= 2 && dc2 <= 4));
        setFn(rr, cc, on ? 1 : 0);
      }
    }
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
    for (var ti = 8; ti < size - 8; ti++) { if (FN[6][ti] !== 1) setFn(6, ti, ti % 2 === 0 ? 1 : 0); if (FN[ti][6] !== 1) setFn(ti, 6, ti % 2 === 0 ? 1 : 0); }
    var al = ALIGN[v];
    if (al.length) {
      var ac = al[al.length - 1];
      for (var ai = 0; ai < al.length; ai++) for (var aj = 0; aj < al.length; aj++) {
        var cr = al[ai], cc2 = al[aj];
        if ((cr === 6 && cc2 === 6) || (cr === 6 && cc2 === ac) || (cr === ac && cc2 === 6)) continue;
        for (var dr2 = -2; dr2 <= 2; dr2++) for (var dc3 = -2; dc3 <= 2; dc3++) {
          var on2 = Math.max(Math.abs(dr2), Math.abs(dc3)) !== 1;
          setFn(cr + dr2, cc2 + dc3, on2 ? 1 : 0);
        }
      }
    }
    for (var fi = 0; fi <= 8; fi++) { if (fi !== 6) { if (FN[fi][8] === 0) setFn(fi, 8, 0); if (FN[8][fi] === 0) setFn(8, fi, 0); } }
    for (var fi2 = 0; fi2 < 8; fi2++) if (FN[8][size - 1 - fi2] === 0) setFn(8, size - 1 - fi2, 0);
    for (var fi3 = 0; fi3 < 7; fi3++) if (FN[size - 1 - fi3][8] === 0) setFn(size - 1 - fi3, 8, 0);
    setFn(size - 8, 8, 1);
    if (v >= 7) {
      for (var vi = 0; vi < 18; vi++) {
        var a = Math.floor(vi / 3), b5 = vi % 3;
        if (FN[size - 11 + b5][a] === 0) setFn(size - 11 + b5, a, 0);
        if (FN[a][size - 11 + b5] === 0) setFn(a, size - 11 + b5, 0);
      }
    }
    var bitIdx = 0, totalBits = final.length * 8, up = true;
    function bitAt(i) { return (final[i >> 3] >> (7 - (i & 7))) & 1; }
    for (var col = size - 1; col > 0; col -= 2) {
      if (col === 6) col = 5;
      for (var step = 0; step < size; step++) {
        var row = up ? (size - 1 - step) : step;
        for (var dx = 0; dx < 2; dx++) {
          var c3 = col - dx;
          if (FN[row][c3]) continue;
          M[row][c3] = bitIdx < totalBits ? bitAt(bitIdx) : 0;
          bitIdx++;
        }
      }
      up = !up;
    }
    function maskFn(m, r3, c4) {
      switch (m) {
        case 0: return (r3 + c4) % 2 === 0;
        case 1: return r3 % 2 === 0;
        case 2: return c4 % 3 === 0;
        case 3: return (r3 + c4) % 3 === 0;
        case 4: return (Math.floor(r3 / 2) + Math.floor(c4 / 3)) % 2 === 0;
        case 5: return ((r3 * c4) % 2) + ((r3 * c4) % 3) === 0;
        case 6: return (((r3 * c4) % 2) + ((r3 * c4) % 3)) % 2 === 0;
        default: return (((r3 + c4) % 2) + ((r3 * c4) % 3)) % 2 === 0;
      }
    }
    function applyMask(m) {
      for (var r4 = 0; r4 < size; r4++) for (var c5 = 0; c5 < size; c5++) if (!FN[r4][c5] && maskFn(m, r4, c5)) M[r4][c5] ^= 1;
    }
    function penalty() {
      var pen = 0, r5, c6, run;
      for (r5 = 0; r5 < size; r5++) { run = 1; for (c6 = 1; c6 < size; c6++) { if (M[r5][c6] === M[r5][c6 - 1]) run++; else { if (run >= 5) pen += run - 2; run = 1; } } if (run >= 5) pen += run - 2; }
      for (c6 = 0; c6 < size; c6++) { run = 1; for (r5 = 1; r5 < size; r5++) { if (M[r5][c6] === M[r5 - 1][c6]) run++; else { if (run >= 5) pen += run - 2; run = 1; } } if (run >= 5) pen += run - 2; }
      for (r5 = 0; r5 < size - 1; r5++) for (c6 = 0; c6 < size - 1; c6++) { var s2 = M[r5][c6] + M[r5][c6 + 1] + M[r5 + 1][c6] + M[r5 + 1][c6 + 1]; if (s2 === 0 || s2 === 4) pen += 3; }
      var PAT = [1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], INV = [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1];
      for (r5 = 0; r5 < size; r5++) for (c6 = 0; c6 < size - 10; c6++) {
        var ok1 = true, ok2 = true;
        for (var i3 = 0; i3 < 11; i3++) { if (M[r5][c6 + i3] !== PAT[i3]) ok1 = false; if (M[r5][c6 + i3] !== INV[i3]) ok2 = false; }
        if (ok1) pen += 40; if (ok2) pen += 40;
      }
      for (c6 = 0; c6 < size; c6++) for (r5 = 0; r5 < size - 10; r5++) {
        var k1 = true, k2 = true;
        for (var i4 = 0; i4 < 11; i4++) { if (M[r5 + i4][c6] !== PAT[i4]) k1 = false; if (M[r5 + i4][c6] !== INV[i4]) k2 = false; }
        if (k1) pen += 40; if (k2) pen += 40;
      }
      var dark = 0; for (r5 = 0; r5 < size; r5++) for (c6 = 0; c6 < size; c6++) dark += M[r5][c6];
      pen += Math.floor(Math.abs(dark * 100 / (size * size) - 50) / 5) * 10;
      return pen;
    }
    function formatBits(m) {
      var dataBits = (0 << 3) | m;   /* ECC M = 00 */
      var rem = dataBits << 10;
      for (var i5 = 0; i5 < 5; i5++) if ((rem >> (14 - i5)) & 1) rem ^= (0x537 << (4 - i5));
      return ((dataBits << 10) | (rem & 1023)) ^ 0x5412;
    }
    function applyFormat(m) {
      var f = formatBits(m);
      function fb(i) { return (f >> i) & 1; }
      for (var i6 = 0; i6 < 15; i6++) {
        var bit = fb(i6);
        if (i6 < 6) M[i6][8] = bit;
        else if (i6 < 8) M[i6 + 1][8] = bit;
        else M[size - 15 + i6][8] = bit;
      }
      for (var i7 = 0; i7 < 15; i7++) {
        var bit2 = fb(i7);
        if (i7 < 8) M[8][size - i7 - 1] = bit2;
        else if (i7 < 9) M[8][7] = bit2;
        else M[8][15 - i7 - 1] = bit2;
      }
      M[size - 8][8] = 1;
    }
    if (v >= 7) {
      var rem2 = v << 12;
      for (var i8 = 0; i8 < 6; i8++) if ((rem2 >> (17 - i8)) & 1) rem2 ^= (0x1f25 << (5 - i8));
      var vb = (v << 12) | (rem2 & 4095);
      for (var i9 = 0; i9 < 18; i9++) {
        var bit3 = (vb >> i9) & 1, a2 = Math.floor(i9 / 3), b6 = i9 % 3;
        M[size - 11 + b6][a2] = bit3; M[a2][size - 11 + b6] = bit3;
      }
    }
    var bestM = 0, bestPen = Infinity, best = null;
    for (var m2 = 0; m2 < 8; m2++) {
      applyMask(m2);
      var pen = penalty();
      if (pen < bestPen) { bestPen = pen; bestM = m2; best = M.map(function (row2) { return row2.slice(); }); }
      applyMask(m2);
    }
    for (var r6 = 0; r6 < size; r6++) for (var c7 = 0; c7 < size; c7++) M[r6][c7] = best[r6][c7];
    applyFormat(bestM);
    return { version: v, size: size, mask: bestM, rows: M.map(function (row3) { return row3.map(function (x) { return x ? '1' : '0'; }).join(''); }) };
  }
  /* QR 페이로드 — 명함 정보(이름·회사·연락처·직함) vCard 3.0 (스캔하면 연락처 저장) */
  function qrPayload() {
    var p = profile(); var nm = nameNow(); var tel = phoneNow(); var job = jobNow();
    var bz = bizNow() || {};
    var org = (tierNow() === 'guest') ? '렉카연대' : clean(bz.name || '렉카연대');
    var L = ['BEGIN:VCARD', 'VERSION:3.0', 'FN:' + nm, 'ORG:' + org];
    if (job && job !== '업종 미정') L.push('TITLE:' + job);
    if (tel && tierNow() !== 'guest') L.push('TEL;TYPE=CELL:' + tel);
    L.push('NOTE:렉카연대 · 레키와 함께');
    L.push('END:VCARD');
    return L.join('\n');
  }
  function qrSvg() {
    var m = rk944QrMatrix(qrPayload());
    if (!m) return '';
    var q = 2, n = m.size + q * 2, rects = '';
    for (var r = 0; r < m.size; r++) {
      var row = m.rows[r], c = 0;
      while (c < m.size) {
        if (row.charAt(c) === '1') {
          var st = c;
          while (c < m.size && row.charAt(c) === '1') c++;
          rects += '<rect x="' + (st + q) + '" y="' + (r + q) + '" width="' + (c - st) + '" height="1"/>';
        } else c++;
      }
    }
    return '<svg class="rk944-qrsvg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges" role="img" aria-label="내 명함 QR — 스캔하면 연락처로 저장">'
      + '<rect width="' + n + '" height="' + n + '" fill="#ffffff"/>'
      + '<g fill="#0B1C46">' + rects + '</g></svg>';
  }

  /* ── 아이콘 (인라인 SVG · 이모지 0) ──────────────────────────────────────── */
  var SV = {
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    checkInk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    chev: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
    flip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.5 12a8.5 8.5 0 1 1-2.5-6"/><path d="M20.5 3.5V9H15"/></svg>',
    siren: '<svg class="rk944-sosico" viewBox="0 0 28 28" fill="none" aria-hidden="true"><path d="M8 19v-3.2a6 6 0 0 1 12 0V19z" fill="#FFE4E6" stroke="#BE123C" stroke-width="2" stroke-linejoin="round"/><rect x="5.4" y="18.4" width="17.2" height="3.8" rx="1.9" fill="#BE123C"/><path d="M14 3.8v2.7M5.8 6.5l1.9 1.9M22.2 6.5l-1.9 1.9" stroke="#BE123C" stroke-width="2.2" stroke-linecap="round"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    pencil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h8"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="11" height="11" rx="2.5"/><path d="M5 15V6.5A2.5 2.5 0 0 1 7.5 4H15"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="12" r="2.5"/><circle cx="17" cy="6" r="2.5"/><circle cx="17" cy="18" r="2.5"/><path d="M8.3 10.9l6.4-3.4M8.3 13.1l6.4 3.4"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7h10v9H3zM13 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17" cy="18" r="1.8"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.4-5.6 6.4-10.6a6.4 6.4 0 1 0-12.8 0C5.6 15.4 12 21 12 21z"/><circle cx="12" cy="10.3" r="2.3"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4L3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  var SHORT_ICO = {
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/></svg>',
    receipt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
    cctv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.4l14.2-4.2 1.7 5.8-14.2 4.2z"/><path d="M17.4 9.8l2.6-1"/><path d="M8.5 14.2v2a2.3 2.3 0 0 0 4.6 0v-1.5"/></svg>',
    fare: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="18" rx="3"/><path d="M9 8h6M9 12h6M9 16h3"/></svg>',
    pen: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l4-1L19 8l-3-3L5 16z"/><path d="M14 6l3 3"/></svg>',
    stamp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h16"/><path d="M6 16h12v3H6z"/><path d="M9.5 16c0-3 1.5-4 1.5-6.5A2.6 2.6 0 0 1 13.6 7 2.6 2.6 0 0 1 16 9.5c0 2.5 1.5 3.5 1.5 6.5"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.4-5.6 6.4-10.6a6.4 6.4 0 1 0-12.8 0C5.6 15.4 12 21 12 21z"/><circle cx="12" cy="10.3" r="2.3"/></svg>',
    target: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
    tel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a12 12 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.5h3l1.6-2.5h6.8L17 8.5h3v11H4z"/><circle cx="12" cy="13.5" r="3.4"/></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5.5c3-1 5.5-1 8 .7 2.5-1.7 5-1.7 8-.7V19c-3-1-5.5-1-8 .8-2.5-1.8-5-1.8-8-.8z"/><path d="M12 6.2V19.8"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  /* ── 카드 HTML (앞면 · 뒷면) — 홈/내 정보 두 곳에 같은 마크업 사용 ──────────── */
  function logoImg() { return 'assets/rekki-logo-2027-blue.webp?v=943'; }
  function cardHtml(where) {
    return '<div class="rk944-cardwrap" data-where="' + where + '" data-tier="guest" data-side="front">'
      /* 앞면 380×236 — 화이트 클린 */
      + '<section class="rk944-card rk944-front" aria-label="내 카드 앞면">'
      +   '<div class="rk944-c-top">'
      +     '<div class="rk944-c-brandwrap"><span class="rk944-badge"><i class="rk944-bicon">' + SV.check + '</i><span class="rk944-badge-tx">정회원 인증</span></span><span class="rk944-brand">렉카연대 <span class="bdot">·</span> 레키와 함께</span></div>'
      +     '<div class="rk944-clogo"><div class="rk944-logo-disc"><img src="' + logoImg() + '" alt="" draggable="false"></div></div>'
      +   '</div>'
      +   '<div class="rk944-c-mid">'
      +     '<div class="rk944-cavat"><img class="rk944-avimg" alt="내 아바타" draggable="false"></div>'
      +     '<div class="rk944-whot"><div class="rk944-nick">내 이름</div><div class="rk944-realline"><div class="rk944-real">' + SV.lock + '<span class="rk944-real-tx">실명 · 기본 비공개</span></div></div></div>'
      +     '<div class="rk944-midright"><button type="button" class="rk944-job" data-rk944="job" aria-label="직함 바꾸기"><i class="jdot"></i><span class="rk944-job-tx">업종 미정</span></button><span class="rk944-prio" hidden></span></div>'
      +   '</div>'
      +   '<div class="rk944-c-bot">'
      +     '<button type="button" class="rk944-car" data-rk944="car" aria-haspopup="listbox" aria-expanded="false" aria-label="대표 차량 바꾸기"><span class="dot"></span><span class="rk944-cnum">1</span><span class="rk944-plate">차량 추가</span>' + SV.chev + '</button>'
      +     '<div class="rk944-slogan">“미래를 보다, 현실을 산다”</div>'
      +     '<button type="button" class="rk944-flip" data-rk944="flip" aria-label="뒷면 보기">' + SV.flip + '</button>'
      +   '</div>'
      + '</section>'
      /* 뒷면 380×236 — 사업자·정산 (기본 🔒 나만 보기) */
      + '<section class="rk944-card rk944-back" aria-label="내 카드 뒷면">'
      +   '<div class="rk944-bk-cols">'
      +     '<div class="rk944-bk-left">'
      +       '<div class="rk944-bk-sec" data-sec="biz"><div class="rk944-bk-hd"><span class="p-title">사업자정보</span><span class="lockbar">' + SV.lock + '나만 보기</span></div>'
      +         '<div class="bk-line1"><span class="bk-name rk944-biz-name">사업자 정보 없음</span><span class="bk-type rk944-biz-type">일반과세자</span></div>'
      +         '<div class="bk-num rk944-biz-no">—</div></div>'
      +       '<div class="rk944-bk-sec" data-sec="acct"><div class="rk944-bk-hd"><span class="p-title">입금 계좌</span><button type="button" class="p-btn white" data-rk944="acctcopy">' + SV.copy + '복사</button></div>'
      +         '<div class="bk-val rk944-acct-val" data-rk944="acct" role="button" tabindex="0" aria-label="입금 계좌 바꾸기">예시 은행 · 000-0000-0000</div></div>'
      +       '<div class="rk944-bk-sec" data-sec="tax"><div class="rk944-bk-hd"><span class="p-title">전자세금계산서</span><button type="button" class="p-btn gold" data-rk944="taxissue">' + SV.arrow + '바로 발행</button></div>'
      +         '<div class="bk-desc">발행 정보 자동 채움 · 공급받는 자만 입력</div></div>'
      +     '</div>'
      +     '<div class="rk944-bk-right">'
      +       '<div class="rk944-bk-logo"><div class="rk944-logo-disc"><img src="' + logoImg() + '" alt="" draggable="false"></div></div>'
      +       '<div class="qr-box rk944-qrbox">' + '</div>'
      +       '<div class="bk-qrcap">내 명함 QR</div>'
      +       '<button type="button" class="flip-back" data-rk944="flipback">' + SV.flip + '앞면</button>'
      +     '</div>'
      +   '</div>'
      + '</section>'
      + '</div>';
  }

  /* ── 홈 «내 카드» 화면 ────────────────────────────────────────────────────── */
  function homeHtml() {
    var s = '';
    for (var i = 0; i < SHORT_CAT.length; i++) s += '<button type="button" class="rk944-sc" data-rk944-sc="' + SHORT_CAT[i].k + '" hidden><span class="rk944-sc-ico">' + SHORT_ICO[SHORT_CAT[i].ico] + '</span><span class="rk944-sc-lb">' + SHORT_CAT[i].lb + '</span></button>';
    return '<header class="rk944-appbar"><h1>내 카드</h1>'
      + '<button type="button" class="rk944-fb" data-rk944="feedback" aria-label="피드백 — 불편한 점·개선 의견 보내기">' + SV.pencil + '피드백</button></header>'
      + '<div class="rk944-cardhost" id="rk944CardHost">' + cardHtml('home') + '</div>'
      + '<div class="rk944-backbar">'
      +   '<button type="button" class="rk944-sharebtn" data-rk944="share">' + SV.share + '내 명함 공유</button>'
      +   '<p class="rk944-footnote">뒷면은 <b>기본 나만 보기</b> · 공유할 때 고른 항목만 전송</p>'
      + '</div>'
      + '<div class="rk944-sosblock">'
      +   '<button type="button" class="rk944-join" data-rk944="join">가입하기</button>'
      +   '<button type="button" class="rk944-sos" data-rk944="sos" aria-label="긴급출동 — 4항목 확인 후 바로 접수">' + SV.siren + '<span class="rk944-sos-main">긴급출동</span><span class="rk944-sos-sub">요약 1탭</span></button>'
      +   '<p class="rk944-perm"><b>필수 권한</b>: 위치 · 전화 · 음성 · 카메라 <span class="rk944-pm-opt">(선택: 알림·연락처)</span></p>'
      + '</div>'
      + '<div class="rk944-menublock">'
      +   '<button type="button" class="rk944-menu" data-rk944="menu" aria-label="전체 메뉴 — 모든 기능 한곳에서">'
      +     '<span class="rk944-am-ico">' + SV.menu + '</span><span class="rk944-am-t">전체 메뉴</span><span class="rk944-am-go">' + SV.chev + '</span></button>'
      +   '<p class="rk944-talkcore">“톡에서 레키에게 말하면 모든 메뉴가 바로 실행됩니다.”</p>'
      + '</div>'
      + '<div class="rk944-short">'
      +   '<div class="rk944-sc-head"><span class="t">내 바로가기</span><button type="button" class="rk944-sc-edit" data-rk944="shortedit" aria-label="내 바로가기 편집 — 꺼내기">편집</button></div>'
      +   '<div class="rk944-sc-grid" id="rk944ScGrid">' + s
      +     '<button type="button" class="rk944-sc rk944-add" data-rk944="shortedit" aria-label="꺼내기 — 자주 쓰는 기능 더 꺼내기"><span class="rk944-sc-ico">' + SHORT_ICO.plus + '</span><span class="rk944-sc-lb">꺼내기</span></button>'
      +   '</div>'
      + '</div>';
  }
  function buildHome() {
    if (S.built) return true;
    var view = q('.tr-view[data-view="home"]'); if (!view) return false;
    if (id('rk944Home')) { S.built = true; return true; }
    var sec = document.createElement('section');
    sec.id = 'rk944Home'; sec.className = 'rk944-home'; sec.setAttribute('aria-label', '내 카드 — 렌카연대 원카드');
    sec.innerHTML = homeHtml();
    view.insertBefore(sec, view.firstChild);
    sec.addEventListener('click', onHomeClick, true);
    S.built = true;
    return true;
  }
  /* 내 정보 상단(#rk933TopFix) 통합 — 같은 카드(앞/뒤) */
  function buildMyCard() {
    var fix = id('rk933TopFix'); if (!fix) return false;
    if (id('rk944MyCard')) { S.myBuilt = true; return true; }
    var d = document.createElement('div');
    d.id = 'rk944MyCard'; d.className = 'rk944-mycard';
    d.innerHTML = cardHtml('myinfo');
    var rk = id('rk931IdCard');
    if (rk && rk.parentNode === fix) fix.insertBefore(d, rk); else fix.appendChild(d);
    d.addEventListener('click', onHomeClick, true);
    S.myBuilt = true;
    return true;
  }

  /* ── 그리기 ──────────────────────────────────────────────────────────────── */
  function paintCard(root) {
    if (!root) return;
    var wrap = q('.rk944-cardwrap', root); if (!wrap) return;
    var t = tierNow(), T = TIERS[t] || TIERS.guest;
    wrap.setAttribute('data-tier', t);
    wrap.setAttribute('data-side', S.side);
    wrap.classList.toggle('is-back', S.side === 'back');
    var av = q('.rk944-avimg', wrap); if (av) { var src = avatarNow(); if (av.getAttribute('src') !== src) av.setAttribute('src', src); }
    var nm = q('.rk944-nick', wrap); if (nm) nm.textContent = nameNow();
    var bt = q('.rk944-badge-tx', wrap); if (bt) bt.textContent = T.badge || '';
    var bi = q('.rk944-bicon', wrap); if (bi) bi.style.display = T.badge ? '' : 'none';
    var jt = q('.rk944-job-tx', wrap); if (jt) jt.textContent = jobNow();
    var pr = q('.rk944-prio', wrap); if (pr) { var ptxt = (t === 'regular') ? '우선 지령' : (t === 'corp' ? '차량 일괄 관리' : ''); pr.textContent = ptxt; pr.hidden = !ptxt; }
    var realTx = q('.rk944-real-tx', wrap); if (realTx) realTx.textContent = (t === 'guest') ? '가입하면 실명으로 인증' : (t === 'corp' ? '법인 · 차량 일괄 관리 ERP' : '실명 · 기본 비공개');
    var cv = curVehicle();
    var cn = q('.rk944-cnum', wrap), pl = q('.rk944-plate', wrap);
    if (cv) { if (cn) { cn.textContent = String(cv.num); cn.style.display = ''; } if (pl) pl.textContent = cv.v.plate || cv.v.model || '차량'; }
    else { if (cn) { cn.style.display = 'none'; } if (pl) pl.textContent = '차량 추가'; }
    /* 뒷면 */
    var bz = bizNow() || {};
    var bn = q('.rk944-biz-name', wrap), bno = q('.rk944-biz-no', wrap), bty = q('.rk944-biz-type', wrap);
    if (bn) bn.textContent = bz.name || (t === 'guest' ? '가입 후 표시' : '사업자 정보 없음');
    if (bno) bno.textContent = bz.regNo || '—';
    if (bty) bty.textContent = bz.uptae ? (bz.uptae + ' · ' + (bz.jongmok || '사업자')) : '일반과세자';
    var av2 = q('.rk944-acct-val', wrap); if (av2) av2.textContent = bankText();
    var qb = q('.rk944-qrbox', wrap);
    if (qb) {
      var sig = t + '|' + nameNow() + '|' + phoneNow() + '|' + jobNow() + '|' + (bz.name || '');
      if (qb.getAttribute('data-sig') !== sig) {
        qb.innerHTML = t === 'guest' ? '<span class="rk944-qrblank">가입 후<br>내 명함 QR</span>' : qrSvg();
        qb.setAttribute('data-sig', sig);
      }
    }
    /* 비회원 빈 공란 카드 */
    var guest = (t === 'guest');
    wrap.classList.toggle('is-guest', guest);
  }
  function paintHome() {
    buildHome();
    var home = id('rk944Home'); if (!home) return;
    var t = tierNow();
    home.setAttribute('data-tier', t);
    home.setAttribute('data-side', S.side);
    home.classList.toggle('is-back', S.side === 'back');
    home.classList.toggle('is-guest', t === 'guest');
    /* 가입하기 — 가입 완료 시 자동 숨김 (localStorage 가입 기록 기준) */
    qa('.rk944-join', home).forEach(function (b) { b.hidden = (t !== 'guest'); });
    paintCard(home);
    /* 내 바로가기 4칸: 앞 3칸 = 저장된 바로가기, 마지막 = + 꺼내기 */
    var keys = shortcuts(), grid = id('rk944ScGrid'); if (!grid) return;
    var cells = qa('.rk944-sc', grid);
    for (var i = 0; i < SHORT_CAT.length; i++) {
      var cell = cells[i], k = SHORT_CAT[i].k, idx = keys.indexOf(k);
      if (!cell) continue;
      if (idx >= 0) {
        cell.hidden = false;
        cell.style.order = String(idx);
        cell.classList.remove('rk944-add');
        cell.setAttribute('data-rk944-sc', k);
        var lb = q('.rk944-sc-lb', cell); if (lb) lb.textContent = SHORT_CAT[i].lb;
        var ic = q('.rk944-sc-ico', cell); if (ic && ic.getAttribute('data-ico') !== SHORT_CAT[i].ico) { ic.innerHTML = SHORT_ICO[SHORT_CAT[i].ico]; ic.setAttribute('data-ico', SHORT_CAT[i].ico); }
      } else { cell.hidden = true; }
    }
    var add = q('.rk944-add', grid); if (add) { add.hidden = false; add.style.order = '99'; }
  }
  function paintAll() {
    try { paintHome(); } catch (e0) { logErr('paintHome', e0); }
    try { var mc = id('rk944MyCard'); if (mc) paintCard(mc); } catch (e1) { logErr('paintMy', e1); }
  }

  /* ── 토스트 ─────────────────────────────────────────────────────────────── */
  function toast(msg) {
    try {
      var el = id('rk944Toast');
      if (!el) { el = document.createElement('div'); el.id = 'rk944Toast'; el.className = 'rk944-toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
      el.textContent = String(msg || '');
      el.classList.add('on');
      clearTimeout(toast._t); toast._t = setTimeout(function () { try { el.classList.remove('on'); } catch (e0) {} }, 1900);
    } catch (e1) {}
    try { if (window.__talk && window.__talk.setStatus) window.__talk.setStatus(msg); } catch (e2) {}
    try { window.__rk944Toast = { msg: String(msg || ''), at: now() }; } catch (e3) {}
  }

  /* ── 모달 (차량 목록 · 바로가기 편집 · 명함 공유 · 직함/계좌 입력 · 4항목 확인) ── */
  function ensureModal() {
    if (id('rk944Modal')) return id('rk944Modal');
    var m = document.createElement('div');
    m.id = 'rk944Modal'; m.className = 'rk944-modal'; m.hidden = true;
    m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', '내 카드');
    m.innerHTML = '<div class="rk944-modal-bd" data-rk944="mclose"></div>'
      + '<div class="rk944-modal-card" role="document">'
      +   '<div class="rk944-modal-hd"><b id="rk944ModalTtl"></b><button type="button" class="rk944-modal-x" data-rk944="mclose" aria-label="닫기">' + SV.x + '</button></div>'
      +   '<div class="rk944-modal-body" id="rk944ModalBody"></div>'
      + '</div>';
    document.body.appendChild(m);
    m.addEventListener('click', onModalClick, true);
    return m;
  }
  function stack() { try { return (window.__talk && window.__talk.rkStack) || null; } catch (e) { return null; } }
  function histPush(key, closeFn) {
    var st = stack(); if (!Array.isArray(st)) return false;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    return true;
  }
  function histRemove(key) {
    var st = stack(); if (!Array.isArray(st)) return false;
    var idx = -1;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) idx = i;
    if (idx < 0) return false;
    var wasTop = (idx === st.length - 1);
    st.splice(idx, 1);
    if (wasTop) { try { history.back(); } catch (e0) {} }
    return true;
  }
  function openModal(kind, title, bodyHtml) {
    var m = ensureModal();
    S.modal = kind;
    var ttl = id('rk944ModalTtl'); if (ttl) ttl.textContent = title || '';
    var b = id('rk944ModalBody'); if (b) b.innerHTML = bodyHtml || '';
    m.hidden = false;
    m.setAttribute('data-kind', kind);
    try { document.body.classList.add('rk944-modal-open'); } catch (e0) {}
    histPush('rk944m', function () { closeModal(true); });
    return m;
  }
  function closeModal(fromPop) {
    var m = id('rk944Modal'); if (!m || m.hidden) { S.modal = ''; return false; }
    m.hidden = true; S.modal = '';
    try { document.body.classList.remove('rk944-modal-open'); } catch (e0) {}
    if (!fromPop) histRemove('rk944m');
    return true;
  }

  /* 차량 목록 + 추가 */
  function renderVehSheet() {
    var list = vehicles(), cur = curVehicle();
    var h = '<p class="rk944-msub">누르면 카드 차량이 바로 바뀌어요 — 앞으로 출동 접수·견적·동의서에 이 차가 자동으로 들어가요.</p><div class="rk944-vlist" role="listbox" aria-label="대표 차량 고르기">';
    if (!list.length) h += '<p class="rk944-mempty">아직 등록한 차량이 없어요 — 아래 [+ 차량 추가]로 넣어 주세요.</p>';
    for (var i = 0; i < list.length; i++) {
      var v = list[i], on = cur && cur.v && cur.v.id === v.id;
      h += '<button type="button" class="rk944-vrow' + (on ? ' is-on' : '') + '" data-rk944-veh="' + esc(v.id) + '" role="option" aria-selected="' + (on ? 'true' : 'false') + '">'
        + '<span class="rk944-vnum">' + (i + 1) + '</span>'
        + '<span class="rk944-vtx"><b>' + esc(v.plate || '번호판 없음') + '</b><small>' + esc([v.kind, v.model, v.ton ? (v.ton + '톤') : ''].filter(Boolean).join(' · ')) + '</small></span>'
        + '<span class="rk944-vchk" aria-hidden="true">' + (on ? '✓' : '') + '</span></button>';
    }
    h += '</div>'
      + '<div class="rk944-vadd">'
      +   '<div class="rk944-vadd-hd">' + SHORT_ICO.plus + ' 차량 추가</div>'
      +   '<label class="rk944-fld"><span>번호판 (필수)</span><input id="rk944VehPlate" type="text" maxlength="16" autocomplete="off" placeholder="예: 서울86자2471" enterkeyhint="next"></label>'
      +   '<div class="rk944-fld-row">'
      +     '<label class="rk944-fld"><span>차종</span><input id="rk944VehModel" type="text" maxlength="24" autocomplete="off" placeholder="예: 5톤 메가트럭"></label>'
      +     '<label class="rk944-fld rk944-fld-ton"><span>톤수</span><input id="rk944VehTon" type="text" maxlength="6" inputmode="decimal" autocomplete="off" placeholder="예: 5"></label>'
      +   '</div>'
      +   '<button type="button" class="rk944-mbtn is-primary" data-rk944="vehaddok" id="rk944VehAddOk">차량 저장</button>'
      + '</div>'
      + '<button type="button" class="rk944-mbtn" data-rk944="mclose">닫기</button>';
    return openModal('veh', '대표 차량', h);
  }

  /* 내 바로가기 편집 */
  function renderShortEditor() {
    var keys = shortcuts(); var h = '';
    h += '<p class="rk944-msub">자주 쓰는 기능을 최대 <b>3개</b>까지 꺼내 둘 수 있어요. 누르면 넣고, 다시 누르면 빠져요.</p><div class="rk944-catgrid" role="group" aria-label="내 바로가기 고르기">';
    for (var i = 0; i < SHORT_CAT.length; i++) {
      var it = SHORT_CAT[i], on = keys.indexOf(it.k) >= 0;
      h += '<button type="button" class="rk944-cat' + (on ? ' is-on' : '') + '" data-rk944-short="' + it.k + '" aria-pressed="' + (on ? 'true' : 'false') + '">'
        + '<span class="rk944-cat-ico">' + SHORT_ICO[it.ico] + '</span><span class="rk944-cat-lb">' + it.lb + '</span><span class="rk944-cat-chk">' + (on ? '✓' : '+') + '</span></button>';
    }
    h += '</div><p class="rk944-msub rk944-msub-s" id="rk944ShortNow">지금: ' + (keys.length ? keys.map(function (k) { return shortByK(k).lb; }).join(' · ') : '없음') + '</p>'
      + '<button type="button" class="rk944-mbtn is-primary" data-rk944="mclose">완료</button>';
    var m = openModal('short', '내 바로가기 편집', h);
    m.setAttribute('data-keep', '1');
    return m;
  }

  /* 명함 공유 — 선택 항목만 */
  var SHARE_ITEMS = [
    { k: 'name', lb: '이름', def: true }, { k: 'job', lb: '직함 · 업종', def: true }, { k: 'tel', lb: '연락처', def: true },
    { k: 'veh', lb: '대표 차량', def: false }, { k: 'biz', lb: '사업자정보', def: false }, { k: 'acct', lb: '입금 계좌', def: false }
  ];
  function shareState() { return lsJson('rk944_share_v1', null) || {}; }
  function shareText(sel) {
    var p = profile(), L = [];
    L.push('렉카연대 · 레키와 함께');
    if (sel.name) L.push('이름: ' + nameNow());
    if (sel.job) L.push('직함: ' + jobNow());
    if (sel.tel && phoneNow()) L.push('연락처: ' + phoneNow());
    if (sel.veh) { var cv = curVehicle(); if (cv) L.push('차량: ' + [cv.v.model, cv.v.plate].filter(Boolean).join(' · ')); }
    if (sel.biz) { var bz = bizNow() || {}; if (bz.name || bz.regNo) L.push('사업자: ' + [bz.name, bz.regNo].filter(Boolean).join(' ')); }
    if (sel.acct) L.push('입금 계좌: ' + bankText());
    L.push('https://rekka24h.kr/rekka-24h/');
    return L.join('\n');
  }
  function renderShareSheet() {
    var st = shareState(), h = '<p class="rk944-msub">보낼 항목만 골라 주세요 — 고른 것만 전송돼요. (기본은 나만 보기)</p><div class="rk944-sharelist" role="group" aria-label="공유할 항목 고르기">';
    for (var i = 0; i < SHARE_ITEMS.length; i++) {
      var it = SHARE_ITEMS[i], on = (st[it.k] == null) ? it.def : !!st[it.k];
      h += '<button type="button" class="rk944-shareitem' + (on ? ' is-on' : '') + '" data-rk944-share="' + it.k + '" aria-pressed="' + (on ? 'true' : 'false') + '"><span>' + it.lb + '</span><span class="rk944-sharechk">' + (on ? '✓' : '+') + '</span></button>';
    }
    h += '</div><pre class="rk944-shareprev" id="rk944SharePrev">' + esc(shareText(curShareSel())) + '</pre>'
      + '<button type="button" class="rk944-mbtn is-primary" data-rk944="sharego">공유하기</button>'
      + '<button type="button" class="rk944-mbtn" data-rk944="sharecopy">글 복사</button>'
      + '<button type="button" class="rk944-mbtn" data-rk944="mclose">닫기</button>';
    return openModal('share', '내 명함 공유', h);
  }
  function curShareSel() {
    var st = shareState(), sel = {};
    for (var i = 0; i < SHARE_ITEMS.length; i++) { var it = SHARE_ITEMS[i]; sel[it.k] = (st[it.k] == null) ? it.def : !!st[it.k]; }
    return sel;
  }
  function copyText(txt) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt)['catch'](function () {}); return true; } } catch (e0) {}
    try {
      var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.parentNode.removeChild(ta); return true;
    } catch (e1) { return false; }
  }

  /* 4항목 확인 카드 (긴급출동) */
  var SOS_SYMS = [ { k: '방전', lb: '시동 안 걸림' }, { k: '빵구', lb: '타이어 펑크' }, { k: '기타', lb: '기타' } ];
  function sosSaved() { return lsJson(LS_SOS, {}) || {}; }
  function locText() {
    if (S.sos.loc) return S.sos.loc;
    try { if (window.__goNowAddr && String(window.__goNowAddr).length > 1) return String(window.__goNowAddr); } catch (e0) {}
    if (S.sos.lat && S.sos.lng) return '현재 위치 (' + S.sos.lat.toFixed(4) + ', ' + S.sos.lng.toFixed(4) + ')';
    return '위치 확인 중…';
  }
  function fetchSosLoc() {
    var st = S.sos;
    if (st.loc && (now() - st.locAt) < 60000) return;
    try {
      if (!navigator.geolocation) { st.loc = '위치 미연결'; return; }
      navigator.geolocation.getCurrentPosition(function (p) {
        st.lat = p.coords.latitude; st.lng = p.coords.longitude; st.locAt = now();
        st.loc = '현재 위치 (' + st.lat.toFixed(4) + ', ' + st.lng.toFixed(4) + ')';
        try {
          fetch(GEO_WHERE + '?lat=' + encodeURIComponent(st.lat) + '&lng=' + encodeURIComponent(st.lng))
            .then(function (r) { return r.json(); })
            .then(function (j) {
              var nm = clean([(j && (j.city || j.province || '')), (j && (j.gu || '')), (j && (j.name || j.dong || ''))].filter(Boolean).join(' '));
              if (nm) { st.loc = nm; try { window.__goNowAddr = nm; window.__goNowPos = Object.assign(window.__goNowPos || {}, { lat: st.lat, lng: st.lng, addr: nm }); } catch (e0) {} }
              paintSosLoc();
            })['catch'](function () {});
        } catch (e1) {}
        paintSosLoc();
      }, function () { if (!st.loc) { st.loc = '위치 미연결'; paintSosLoc(); } }, { enableHighAccuracy: true, maximumAge: 60000, timeout: 6000 });
    } catch (e2) {}
  }
  function paintSosLoc() {
    var t = locText();
    qa('.rk944-sosloc').forEach(function (e) { e.textContent = t; });
  }
  function renderSosCard() {
    var cv = curVehicle(), ph = phoneNow();
    var sv = sosSaved();
    if (!S.sos.sym || SOS_SYMS.every(function (x) { return x.k !== S.sos.sym; })) S.sos.sym = sv.sym && SOS_SYMS.some(function (x) { return x.k === sv.sym; }) ? sv.sym : '방전';
    var plate = cv ? (cv.v.plate || '') : '';
    var h = '<div class="rk944-soshd"><span class="rk944-sosok">' + SV.checkInk + '카드에서 자동으로 불러왔어요</span><span class="rk944-soszero">타자 입력 0</span></div>'
      + '<div class="rk944-sosfrom">'
      +   '<div class="rk944-sosrow"><span class="rk944-sosic">' + SV.truck + '</span><span class="rk944-sostx"><small>선택 차량 칩</small><b id="rk944SosVeh" class="rk944-sosveh">' + (plate ? '● ' + esc(plate) : '차량을 골라 주세요') + '</b></span><button type="button" class="rk944-soschg" data-rk944="sosveh">변경</button></div>'
      +   '<div class="rk944-sosrow"><span class="rk944-sosic">' + SV.phone + '</span><span class="rk944-sostx"><small>연락처</small><b id="rk944SosPhoneV" class="rk944-sosphonev">' + esc(ph || '연락처를 넣어 주세요') + '</b></span></div>'
      +   '<div class="rk944-sosrow"><span class="rk944-sosic">' + SV.pin + '</span><span class="rk944-sostx"><small>현재 GPS 위치</small><b class="rk944-sosloc">' + esc(locText()) + '</b></span></div>'
      + '</div>'
      + '<div class="rk944-sos4">'
      +   '<div class="rk944-sos4-hd"><b>4항목만 확인하세요</b><span class="rk944-sosauto">자동 채움</span></div>'
      +   '<div class="rk944-sositem"><span class="rk944-sosn">1</span><span class="rk944-sositx"><small>현재 위치</small><b class="rk944-sosloc">' + esc(locText()) + '</b></span><span class="rk944-sosbadge">자동</span></div>'
      +   '<div class="rk944-sositem"><span class="rk944-sosn">2</span><span class="rk944-sositx"><small>차량 번호 <em>필수</em></small><input id="rk944SosPlate" class="rk944-sosinp" type="text" maxlength="16" autocomplete="off" placeholder="예: 서울86자2471" value="' + esc(plate) + '" aria-label="차량 번호 필수"></span><span class="rk944-sosbadge">자동</span></div>'
      +   '<div class="rk944-sositem"><span class="rk944-sosn">3</span><span class="rk944-sositx"><small>연락처 <em>필수</em></small><input id="rk944SosPhone" class="rk944-sosinp" type="tel" inputmode="tel" maxlength="13" autocomplete="off" placeholder="010-0000-0000" value="' + esc(ph) + '" aria-label="연락처 필수"></span><span class="rk944-sosbadge">자동</span></div>'
      +   '<div class="rk944-sositem rk944-sositem-sym"><span class="rk944-sosn">4</span><span class="rk944-sositx"><small>고장 / 이상 유무</small><div class="rk944-symchips" role="group" aria-label="고장·이상 유무">';
    SOS_SYMS.forEach(function (x) {
      h += '<button type="button" class="rk944-symchip' + (S.sos.sym === x.k ? ' is-on' : '') + '" data-rk944-sym="' + x.k + '" aria-pressed="' + (S.sos.sym === x.k ? 'true' : 'false') + '">' + (S.sos.sym === x.k ? '✓ ' : '') + x.lb + '</button>';
    });
    h += '</div></span></div></div>'
      + '<p class="rk944-sosnote">' + SV.lock + ' 사업자정보 · 계좌는 정산/세금계산서 요청 시만 별도 전달</p>'
      + '<button type="button" class="rk944-mbtn is-primary rk944-sosgo" data-rk944="sosgo" id="rk944SosGo">' + SV.checkInk + '맞음 · 바로 접수</button>'
      + '<button type="button" class="rk944-mbtn" data-rk944="sosveh2">' + SV.swap + '다른 차 선택</button>'
      + '<button type="button" class="rk944-mbtn rk944-sosx" data-rk944="mclose">닫기</button>';
    var m = openModal('sos', '긴급출동 · 4항목 확인', h);
    fetchSosLoc();
    try { window.__rk944SosOpen = { at: now(), veh: plate, phone: ph, loc: locText(), sym: S.sos.sym }; } catch (e0) {}
    return m;
  }

  /* 계좌·직함 입력 (공용 프롬프트) */
  function renderPrompt(kind) {
    var h = '';
    if (kind === 'acct') {
      var b = bankNow();
      h = '<p class="rk944-msub">뒷면 «입금 계좌» 에 표시돼요. 이 기기에만 저장돼요.</p>'
        + '<label class="rk944-fld"><span>은행</span><input id="rk944BankName" type="text" maxlength="20" autocomplete="off" value="' + esc(b.bank === '예시 은행' ? '' : b.bank) + '" placeholder="예: 국민은행"></label>'
        + '<label class="rk944-fld"><span>계좌번호</span><input id="rk944BankNum" type="text" maxlength="30" autocomplete="off" value="' + esc(b.num === '000-0000-0000' ? '' : b.num) + '" placeholder="예: 123-45-678901"></label>'
        + '<label class="rk944-fld"><span>예금주 (선택)</span><input id="rk944BankHolder" type="text" maxlength="20" autocomplete="off" value="' + esc(b.holder) + '" placeholder="예: 목인수"></label>'
        + '<button type="button" class="rk944-mbtn is-primary" data-rk944="acctok">저장</button>'
        + '<button type="button" class="rk944-mbtn" data-rk944="mclose">닫기</button>';
      return openModal('acct', '입금 계좌 바꾸기', h);
    }
    h = '<p class="rk944-msub">카드에 표시할 한 줄 직함을 적어 주세요.</p>'
      + '<label class="rk944-fld"><span>직함 · 업종</span><input id="rk944JobInp" type="text" maxlength="24" autocomplete="off" value="' + esc(jobNow() === '업종 미정' ? '' : jobNow()) + '" placeholder="예: 긴급출동 · 대형렌카"></label>'
      + '<button type="button" class="rk944-mbtn is-primary" data-rk944="jobok">저장</button>'
      + '<button type="button" class="rk944-mbtn" data-rk944="mclose">닫기</button>';
    return openModal('job', '직함 바꾸기', h);
  }

  /* ── 긴급출동 접수 (실제 기존 접수 흐름으로 전달) ─────────────────────────── */
  function submitSos() {
    var plate = clean((id('rk944SosPlate') || {}).value || '');
    var phone = clean((id('rk944SosPhone') || {}).value || '');
    if (digits(phone).length < 10) { toast('연락처(010 번호)를 넣어 주세요 — 접수에 꼭 필요해요.'); try { id('rk944SosPhone').focus(); } catch (e0) {} return false; }
    if (!plate) { toast('차량 번호를 넣어 주세요 — 접수에 꼭 필요해요.'); try { id('rk944SosPlate').focus(); } catch (e1) {} return false; }
    var sym = S.sos.sym || '방전';
    S.clicks.sosgo = (S.clicks.sosgo || 0) + 1;
    vib(10);
    try { lsSet(LS_SOS, { sym: sym, at: now() }); } catch (e2) {}
    /* 차량 번호가 새로 입력됐으면 카드 차량에도 반영 */
    var cv = curVehicle();
    if (cv && cv.v && clean(cv.v.plate) !== plate) {
      try { if (window.__rk916Vehicles && window.__rk916Vehicles.add) { /* 새 번호는 새 차량으로 추가하지 않고 접수 값만 사용 */ } } catch (e3) {}
    }
    var p = profile(); var name = clean(p.name || p.nick || '');
    var model = cv && cv.v ? clean(cv.v.model || '') : '';
    try { window.__rk944SosSubmit = { sym: sym, plate: plate, phone: phone, name: name, loc: locText(), at: now() }; } catch (e4) {}
    /* 모달은 히스토리를 건드리지 않고 눈으로만 닫는다 — 바로 아래에서 여는 출동접수(rk67)가
       뒤로가기(popstate)와 얽히지 않게(겹은 스택에 그대로 남아 뒤로가기 때 조용히 닫힘) */
    var mm = id('rk944Modal'); if (mm) mm.hidden = true; S.modal = '';
    try { document.body.classList.remove('rk944-modal-open'); } catch (eMx) {}
    /* 기존 바로출동·출동접수(rk67) 마법사로 그대로 전달
       — 모달의 히스토리 back(popstate)이 끝난 다음에 연다(안 그러면 그 back 이 방금 연 rk67 을 닫아 버린다) */
    setTimeout(function () {
      /* 현행 출동접수 진입 API(__rk867.openWip — rk67 이 열리면 wipSession 이 켜져 있어야 한다) */
      try { if (window.__rk867 && window.__rk867.openWip) window.__rk867.openWip(); else if (window.__talk && window.__talk.openGoNow) window.__talk.openGoNow({}); } catch (e5) {}
      setTimeout(function () {
        try {
          var r = window.__rk67;
          if (r && r.open && r.pickSym) {
            if (r.state && !r.state().open) r.open();
            r.pickSym(sym, { mode: 'guest', phone: phone, name: name, model: model, plate: plate });
          }
        } catch (e6) { logErr('sos67', e6); }
        setTimeout(function () {
          try {
            var ck = id('rk67Consent'); if (ck && !ck.checked) { ck.checked = true; ck.dispatchEvent(new Event('change', { bubbles: true })); }
            var ph = id('rk67Phone'); if (ph && !ph.value) ph.value = phone;
            var ca = id('rk67Car'); var cval = [model, plate].filter(Boolean).join(' · '); if (ca && !ca.value) ca.value = cval;
            var clb = id('rk67ConsentLb'); if (clb) clb.classList.remove('is-miss');
            var r2 = window.__rk67; if (r2 && r2.submit) { r2.submit(); try { window.__rk944SosSubmitted = { at: now(), stage: (r2.state ? r2.state().stage : -1) }; } catch (e7) {} }
          } catch (e8) { logErr('sos67sub', e8); }
        }, 360);
      }, 360);
    }, 420);
    return true;
  }

  /* ── 내 바로가기 동작 ─────────────────────────────────────────────────────── */
  function runShort(k) {
    S.clicks['sc_' + k] = (S.clicks['sc_' + k] || 0) + 1;
    vib(8);
    if (k === 'estimate') { try { if (window.__rk903 && window.__rk903.open) { window.__rk903.open('estimate', { from: 'onecard' }); return true; } } catch (e0) {} }
    if (k === 'tax') {
      try { if (typeof window.rkTaxOpen === 'function') { window.rkTaxOpen(null); return true; } } catch (e1) {}
      try { if (window.__rk903 && window.__rk903.open) { window.__rk903.open('invoice', { from: 'onecard' }); return true; } } catch (e2) {}
    }
    if (k === 'cctv') { try { if (window.__talk && window.__talk.openDirectAction && window.__talk.openDirectAction('gate:cctv')) return true; } catch (e3) {} }
    if (k === 'fare') { try { if (window.__talk && window.__talk.openDocSet && window.__talk.openDocSet('fee') !== false) return true; } catch (e4) {} }
    if (k === 'consent') { try { if (window.__talk && window.__talk.openDocSet && window.__talk.openDocSet('consent') !== false) return true; } catch (e5) {} }
    if (k === 'stamp') { try { if (window.__rkV926 && window.__rkV926.openStamp) { window.__rkV926.openStamp(); return true; } } catch (e6) {} }
    if (k === 'road') { try { if (window.__rk872 && window.__rk872.open) { window.__rk872.open(); return true; } } catch (e7) {} }
    if (k === 'loc') { try { if (window.__talk && window.__talk.openDirectAction && window.__talk.openDirectAction('gate:now')) return true; } catch (e8) {} }
    if (k === 'tel') { S.tel++; try { window.__rk944TelTap = { at: now() }; } catch (e9) {} try { window.location.href = 'tel:' + TEL; } catch (e10) {} return true; }
    if (k === 'cam') { try { var pb = id('photoBtn'); if (pb) { pb.click(); return true; } } catch (e11) {} }
    if (k === 'guide') { try { if (window.__talk && window.__talk.openGuide) { window.__talk.openGuide(); return true; } } catch (e12) {} }
    return false;
  }

  /* ── 홈 클릭 처리 ─────────────────────────────────────────────────────────── */
  function onHomeClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    /* 내 바로가기 4칸 — 누른 칸의 기능 실행 */
    var sc = t.closest('[data-rk944-sc]');
    if (sc) { e.preventDefault(); e.stopPropagation(); runShort(sc.getAttribute('data-rk944-sc')); return; }
    var a = t.closest('[data-rk944]'); if (!a) return;
    var act = a.getAttribute('data-rk944');
    if (act === 'feedback') { e.preventDefault(); e.stopPropagation(); S.clicks.fb = (S.clicks.fb || 0) + 1; try { if (window.__talk && window.__talk.openFeedback) { window.__talk.openFeedback(); return; } } catch (e0) {} return; }
    if (act === 'flip') { e.preventDefault(); e.stopPropagation(); S.side = (S.side === 'back') ? 'front' : 'back'; S.flips++; paintAll(); try { window.__rk944Flip = { side: S.side, at: now() }; } catch (e1) {} return; }
    if (act === 'flipback') { e.preventDefault(); e.stopPropagation(); S.side = 'front'; S.flips++; paintAll(); return; }
    if (act === 'join') { e.preventDefault(); e.stopPropagation(); S.clicks.join = (S.clicks.join || 0) + 1; try { if (window.__rk943 && window.__rk943.open) { window.__rk943.open('onecard'); return; } } catch (e2) {} try { if (window.__talk && window.__talk.openDirectAction) window.__talk.openDirectAction('gate:carinfo'); } catch (e3) {} return; }
    if (act === 'job') { e.preventDefault(); e.stopPropagation(); renderPrompt('job'); return; }
    if (act === 'car') { e.preventDefault(); e.stopPropagation(); renderVehSheet(); return; }
    if (act === 'acct') { e.preventDefault(); e.stopPropagation(); renderPrompt('acct'); return; }
    if (act === 'acctcopy') { e.preventDefault(); e.stopPropagation(); var bk = bankNow(); copyText([bk.bank, bk.num, bk.holder].filter(Boolean).join(' ')); S.clicks.acctcopy = (S.clicks.acctcopy || 0) + 1; toast('입금 계좌를 복사했어요 — ' + bankText()); try { window.__rk944AcctCopy = { at: now(), text: bankText() }; } catch (e4) {} return; }
    if (act === 'taxissue') { e.preventDefault(); e.stopPropagation(); S.clicks.taxissue = (S.clicks.taxissue || 0) + 1; runShort('tax'); return; }
    if (act === 'share') { e.preventDefault(); e.stopPropagation(); renderShareSheet(); return; }
    if (act === 'sos') { e.preventDefault(); e.stopPropagation(); S.clicks.sos = (S.clicks.sos || 0) + 1; renderSosCard(); return; }
    if (act === 'menu') { e.preventDefault(); e.stopPropagation(); S.clicks.menu = (S.clicks.menu || 0) + 1; try { if (window.__talk && window.__talk.openAllMenu) { window.__talk.openAllMenu('all'); try { window.__rk944MenuOpen = { at: now() }; } catch (e5) {} return; } } catch (e6) {} return; }
    if (act === 'shortedit') { e.preventDefault(); e.stopPropagation(); renderShortEditor(); return; }
  }

  /* ── 모달 클릭 처리 ───────────────────────────────────────────────────────── */
  function onModalClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('[data-rk944="mclose"]')) { e.preventDefault(); closeModal(); return; }
    var veh = t.closest('[data-rk944-veh]');
    if (veh) { e.preventDefault(); pickVeh(veh.getAttribute('data-rk944-veh')); var keep = id('rk944Modal').getAttribute('data-kind'); renderVehSheet(); toast('대표 차량을 바꿨어요'); return; }
    if (t.closest('#rk944VehAddOk')) {
      e.preventDefault();
      var pl = clean((id('rk944VehPlate') || {}).value || '');
      if (!pl) { toast('번호판을 넣어 주세요. (예: 서울86자2471)'); try { id('rk944VehPlate').focus(); } catch (e0) {} return; }
      var md = clean((id('rk944VehModel') || {}).value || ''), tn = clean((id('rk944VehTon') || {}).value || '');
      var v = addVeh({ plate: pl, model: md, ton: tn, kind: tn ? '화물차' : '승용차' });
      if (v) { toast('차량을 추가했어요 — ' + pl); renderVehSheet(); }
      return;
    }
    var sh = t.closest('[data-rk944-short]');
    if (sh) {
      e.preventDefault();
      var k = sh.getAttribute('data-rk944-short'); var keys = shortcuts(); var i = keys.indexOf(k);
      if (i >= 0) keys.splice(i, 1);
      else { if (keys.length >= 3) { toast('최대 3개까지 — 하나를 빼고 골라 주세요'); return; } keys.push(k); }
      setShortcuts(keys); renderShortEditor(); return;
    }
    var si = t.closest('[data-rk944-share]');
    if (si) {
      e.preventDefault();
      var sk = si.getAttribute('data-rk944-share'); var st = shareState(); var def = false;
      for (var j = 0; j < SHARE_ITEMS.length; j++) if (SHARE_ITEMS[j].k === sk) def = SHARE_ITEMS[j].def;
      var cur = (st[sk] == null) ? def : !!st[sk];
      st[sk] = !cur; lsSet('rk944_share_v1', st);
      si.classList.toggle('is-on', !cur); si.setAttribute('aria-pressed', (!cur) ? 'true' : 'false');
      var chk = q('.rk944-sharechk', si); if (chk) chk.textContent = (!cur) ? '✓' : '+';
      var pv = id('rk944SharePrev'); if (pv) pv.textContent = shareText(curShareSel());
      return;
    }
    if (t.closest('[data-rk944="sharego"]')) {
      e.preventDefault();
      var txt = shareText(curShareSel());
      S.shares++;
      try { window.__rk944Share = { text: txt, at: now(), mode: 'share' }; } catch (e2) {}
      try {
        if (navigator.share) { navigator.share({ title: '렉카연대 명함', text: txt }).then(function () { toast('명함을 보냈어요'); }, function () { copyText(txt); toast('공유 창이 안 열려 글을 복사했어요'); }); return; }
      } catch (e3) {}
      copyText(txt); toast('명함 글을 복사했어요 — 붙여넣기로 보내세요'); return;
    }
    if (t.closest('[data-rk944="sharecopy"]')) { e.preventDefault(); var tx2 = shareText(curShareSel()); copyText(tx2); try { window.__rk944Share = { text: tx2, at: now(), mode: 'copy' }; } catch (e4) {} toast('명함 글을 복사했어요'); return; }
    if (t.closest('[data-rk944="sosveh"]') || t.closest('[data-rk944="sosveh2"]')) { e.preventDefault(); renderVehSheet(); return; }
    var sy = t.closest('[data-rk944-sym]');
    if (sy) { e.preventDefault(); S.sos.sym = sy.getAttribute('data-rk944-sym'); renderSosCard(); return; }
    if (t.closest('[data-rk944="sosgo"]')) { e.preventDefault(); submitSos(); return; }
    if (t.closest('[data-rk944="acctok"]')) {
      e.preventDefault();
      var bn = clean((id('rk944BankName') || {}).value || ''), bnum = clean((id('rk944BankNum') || {}).value || ''), bh = clean((id('rk944BankHolder') || {}).value || '');
      if (!bnum) { toast('계좌번호를 넣어 주세요.'); try { id('rk944BankNum').focus(); } catch (e5) {} return; }
      setBank({ bank: bn || '은행', num: bnum, holder: bh }); closeModal(); toast('입금 계좌를 저장했어요'); return;
    }
    if (t.closest('[data-rk944="jobok"]')) {
      e.preventDefault();
      var jv = clean((id('rk944JobInp') || {}).value || '');
      if (jv) { try { localStorage.setItem(LS_JOB, jv); } catch (e6) {} } else { try { localStorage.removeItem(LS_JOB); } catch (e7) {} }
      S.edits++; paintAll(); closeModal(); toast('직함을 저장했어요'); return;
    }
    if (t.closest('[data-rk944]')) {
      var act2 = t.closest('[data-rk944]').getAttribute('data-rk944');
      if (act2 === 'flip' || act2 === 'flipback' || act2 === 'job' || act2 === 'car' || act2 === 'acctcopy' || act2 === 'taxissue' || act2 === 'share' || act2 === 'sos' || act2 === 'menu' || act2 === 'shortedit' || act2 === 'feedback' || act2 === 'join') { onHomeClick(e); return; }
    }
  }

  /* ── 주기 tick ────────────────────────────────────────────────────────────── */
  function tick() {
    S.ticks++;
    try { if (!id('rk944Home')) buildHome(); } catch (e0) { logErr('build', e0); }
    try { if (id('rk944Home') && !S.painted) { paintHome(); S.painted = 1; } } catch (e1) { logErr('paint', e1); }
    /* 내 정보가 열리면 상단 고정 카드 자리에 원카드 통합 */
    try { var pf = id('rk101Profile'); if (pf && !pf.hidden) { if (!id('rk944MyCard')) { buildMyCard(); paintAll(); } } } catch (e2) { logErr('my', e2); }
    /* 등급 자동 갱신(가입 완료 → 가입하기 자동 숨김) */
    try { var t = tierNow(); if (t !== S.lastTier) { S.lastTier = t; paintAll(); } } catch (e3) { logErr('tier', e3); }
    /* 데이터 변경 감지 — 프로필/차량/사업자/아바타가 바뀌면 카드 다시 칠함 */
    try {
      var sig = [tierNow(), nameNow(), phoneNow(), jobNow(), avatarNow(), bankText(), (function () { var c = curVehicle(); return c ? (c.v.id + c.v.plate + c.num) : 'none'; })(), (bizNow() || {}).name || '', (bizNow() || {}).regNo || '', shortcuts().join(',')].join('|');
      if (sig !== S.lastSig) { S.lastSig = sig; paintAll(); }
    } catch (e4) { logErr('sig', e4); }
  }

  function init() {
    try { H.classList.add('rk944-on'); H.setAttribute('data-rk944', '1'); } catch (e0) {}
    try { S.side = 'front'; } catch (e1) {}
    tick();
    [60, 200, 600, 1200, 2400, 4000].forEach(function (ms) { setTimeout(tick, ms); });
    try { setInterval(tick, 300); } catch (e2) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  /* ── 검증 API ─────────────────────────────────────────────────────────────── */
  function stateOf() {
    var home = id('rk944Home'), wrap = home ? q('.rk944-cardwrap', home) : null;
    var R = function (el) { if (!el) return null; var b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), b: Math.round(b.bottom), r: Math.round(b.right) }; };
    var bz = bizNow() || {};
    return {
      ver: V, ticks: S.ticks, errors: S.errors.slice(-6), built: !!home, side: S.side, tier: tierNow(), caches: S.clicks,
      clicks: S.clicks, flips: S.flips, shares: S.shares, edits: S.edits, tiers: S.tiers, tel: S.tel,
      home: { exists: !!home, rect: R(home), appbar: R(q('.rk944-appbar', home)), card: R(q('.rk944-cardwrap', home)), sos: R(q('.rk944-sos', home)), join: (function () { var j = q('.rk944-join', home); return j ? { hidden: j.hidden, rect: R(j) } : null; })(), menu: R(q('.rk944-menu', home)), sc: R(q('.rk944-short', home)), perm: R(q('.rk944-perm', home)) },
      card: { tier: wrap ? wrap.getAttribute('data-tier') : '', side: wrap ? wrap.getAttribute('data-side') : '', nick: (q('.rk944-nick', wrap) || {}).textContent || '', job: (q('.rk944-job-tx', wrap) || {}).textContent || '', plate: (q('.rk944-plate', wrap) || {}).textContent || '', cnum: (q('.rk944-cnum', wrap) || {}).textContent || '', badge: (q('.rk944-badge-tx', wrap) || {}).textContent || '', av: (q('.rk944-avimg', wrap) || {}).getAttribute ? q('.rk944-avimg', wrap).getAttribute('src') : '' },
      back: { bizName: (q('.rk944-biz-name', wrap) || {}).textContent || '', bizNo: (q('.rk944-biz-no', wrap) || {}).textContent || '', acct: (q('.rk944-acct-val', wrap) || {}).textContent || '', qrSvg: !!(q('.rk944-qrbox svg', wrap)), qrRects: qa('.rk944-qrbox rect', wrap).length },
      shortcuts: shortcuts(), shortcutCells: qa('#rk944ScGrid .rk944-sc').filter(function (c) { return !c.hidden; }).map(function (c) { return clean(c.innerText); }),
      vehicles: vehicles().map(function (v) { return { id: v.id, plate: v.plate, model: v.model, ton: v.ton, kind: v.kind, rep: !!v.rep }; }), curVeh: (function () { var c = curVehicle(); return c ? { num: c.num, plate: c.v.plate, id: c.v.id, count: c.count } : null; })(),
      modal: { kind: S.modal, open: !!(id('rk944Modal') && !id('rk944Modal').hidden) },
      sos: { sym: S.sos.sym, loc: locText(), lat: S.sos.lat, lng: S.sos.lng, submit: window.__rk944SosSubmit || null },
      myCard: { exists: !!id('rk944MyCard'), inTopFix: !!(id('rk944MyCard') && id('rk933TopFix') && id('rk944MyCard').parentNode === id('rk933TopFix')), rect: R(id('rk944MyCard')) },
      hourly: null
    };
  }
  window.__rk944 = {
    ver: V, state: stateOf, tick: tick,
    setTier: setTier, tier: tierNow, flip: function (s) { S.side = (s === 'back') ? 'back' : 'front'; S.flips++; paintAll(); return S.side; },
    openSos: renderSosCard, closeModal: function () { return closeModal(); },
    vehicles: function () { return vehicles(); }, pickVeh: pickVeh, addVeh: addVeh,
    shortcuts: shortcuts, setShortcuts: setShortcuts, bank: bankNow, setBank: setBank, job: jobNow, setJob: function (v) { try { if (v) localStorage.setItem(LS_JOB, clean(v)); else localStorage.removeItem(LS_JOB); } catch (e0) {} paintAll(); return jobNow(); },
    share: function () { renderShareSheet(); return true; }, qrMatrix: rk944QrMatrix, qrPayload: qrPayload,
    buildHome: buildHome, buildMyCard: buildMyCard
  };
  try { window.__rk944Ready = now(); } catch (eR) {}
})();
