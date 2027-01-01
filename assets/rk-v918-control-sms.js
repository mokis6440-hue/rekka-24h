/*! rk-v918-control-sms.js — v918 (123·144~148) 관제 지도·알림 문자·통화 기록
   [로컬 v918 워크트리 · 실서버 배포 없음 · 문자/전화 실발송 0]
   ────────────────────────────────────────────────────────────────────────────
   123 통화 종료 후 통화 내용 초 단위(HH:MM:SS) 채팅 기록
       · 음성방(__rk816lRoom)·연속대화(continuous)·대화방 통화(__rk71Chat.call) 감지
       · #bubbles 에 실제 말풍선(user/ai)으로 기록 + 머리줄 «📞 음성 통화 · HH:MM:SS · 4건»
       · localStorage rk918_calls_v1 영속 · 새로고침 후에도 복원 · sim 훅 포함
   144 관리자 전국 관제 지도 + 상황실·CCTV 3채널
       · 4유형(출장정비·빵구·응급출동·대형차) 색 구분 · 고객/기사 위치 모두 · 도별 숫자 클러스터
       · 🛰 상황실 탭 = 상황실 목록 + CCTV 3채널 한 화면(전체 화면)
   145 고객 화면 = 한 화면 지도(내 위치 + 오는 차 · 유형·방향) · 관제 상황실/목록은 관리자 전용
   146 17개 시·도 고유 색 경계선 + 드릴다운(전국 → 시·도 → 서울 구→동 / 시·군→읍·면)
       · 클러스터 내부 정렬: 미배정·긴급 맨 위 → 접수 순 · 다시 탭/뒤로가기(LIFO) 한 단계씩 복귀
   147 미배정 탭/필터 · 3분 경과 알림 배지·배너(사장님 010-8753-4982) · 솔라피 알림 대기열(실발송 0)
       · «안 잡힌 거 있어?» 로컬 조회 훅
   148 출동 문자 초안(배차 완료 자동) · [문자 보내기] 1탭 대기열 · «보내» 음성 훅
       · 기사 미응답 시 다음 순위 회원 자동 전화(1599-4984 발신 표기) + 관제 문자 동시 큐 미리보기
   검증 API: window.__rkV918 = { ver, state(), open(tab), close(), back(), drillProvince, drillMuni, up,
     focus(id), cluster(key), sendDraft, unanswered, template, askUnassigned, queue(), drafts(), call:{...},
     setThresholdMin, resetAlerts, resetAll, openCustomer, closeCustomer, customerState }
   ──────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rkV918 && window.__rkV918.ver === '918') return;
  var V = '918';
  var API = String(window.RK44_API_BASE || 'https://rekka-ai-proxy.mokis6440.workers.dev');
  var PIN = '4984';
  var OWNER_TEL = '010-8753-4982';
  var SENDER = '1599-4984';
  var K_CALLS = 'rk918_calls_v1';
  var K_DRAFTS = 'rk918_drafts_v1';
  var K_QUEUE = 'rk918_queue_v1';
  var K_ALERTED = 'rk918_alerted_v1';
  var K_THRESH = 'rk918_unassigned_min_v1';
  var K_SIM = 'rk918_sim_v1';
  var H = document.documentElement;

  /* 4유형 — 색 구분 */
  var TYPES = {
    repair: { key: 'repair', label: '출장정비', color: '#2563EB', tint: '#dbeafe', icon: '🔧' },
    tire: { key: 'tire', label: '빵구', color: '#F59E0B', tint: '#fef3c7', icon: '🛞' },
    emergency: { key: 'emergency', label: '응급출동', color: '#DC2626', tint: '#fee2e2', icon: '🚨' },
    heavy: { key: 'heavy', label: '대형차', color: '#7C3AED', tint: '#ede9fe', icon: '🚛' }
  };
  var TYPE_ORDER = ['repair', 'tire', 'emergency', 'heavy'];

  var S = {
    inited: false, ticks: 0, errs: [],
    ui: { open: false, tab: 'map', level: 0, pcode: '', mcode: '', focusId: '', sheet: null, kind: {}, roomBuilt: false },
    sig: '', mapSig: '', sheetSig: '',
    call: { active: false, sim: false, id: '', startedAt: 0, items: [], restored: 0 },
    calls: [],
    queue: [], drafts: [], alerted: {}, draftKeys: {},
    cctv: { items: [], at: 0, loading: false, err: false, sig: '', html: '' },
    cust: { open: false, my: null, driver: null, type: '', symptom: '', plate: '' },
    lastAlertAt: 0, histArmed: false, pendingHist: 0, flash: '',
    hooked: false, bubbleOb: null, entryTries: 0
  };
  try { S.alerted = JSON.parse(localStorage.getItem(K_ALERTED) || '{}') || {}; } catch (e0) { S.alerted = {}; }
  try { var _q = JSON.parse(localStorage.getItem(K_QUEUE) || '[]'); S.queue = Array.isArray(_q) ? _q : []; } catch (e1) { S.queue = []; }
  try { var _d = JSON.parse(localStorage.getItem(K_DRAFTS) || '[]'); S.drafts = Array.isArray(_d) ? _d : []; } catch (e2) { S.drafts = []; }
  try { var _c = JSON.parse(localStorage.getItem(K_CALLS) || '[]'); S.calls = Array.isArray(_c) ? _c : []; } catch (e3) { S.calls = []; }
  S.drafts.forEach(function (d) { if (d && d.key) S.draftKeys[d.key] = 1; });

  /* ── 공통 유틸 ─────────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function now() { return Date.now(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtClock(ms) { try { var d = new Date(Number(ms) || now()); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds()); } catch (e) { return '00:00:00'; } }
  function digits(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) { logErr('ls', e); } }
  function logErr(tag, e) { try { S.errs.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 80)); if (S.errs.length > 10) S.errs.shift(); } catch (e0) {} }
  function isAdmin() {
    try { if (lsGet('rk_admin_key_v1') === PIN) return true; } catch (e0) {}
    try { var st = window.__talk && window.__talk.state; if (st && st.adminUnlocked) return true; } catch (e1) {}
    return false;
  }
  function vibrate(ms) { try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(ms || 8); } catch (e) {} }
  function toast(msg, ms) {
    var t = id('rkV918Toast') || id('rk907Toast');
    if (!t) { try { t = document.createElement('div'); t.id = 'rkV918Toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); } catch (e) { return; } }
    t.textContent = msg;
    if (t.id === 'rk907Toast') { t.classList.add('is-on'); try { window.__rk907 && window.__rk907.toast && 0; } catch (e0) {} }
    t.classList.add('is-on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e1) {} }, ms || 2800);
  }
  function shade(hex, amt) {
    try {
      var h = String(hex || '#888').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
      if (amt < 0) { r = Math.round(r * (1 + amt)); g = Math.round(g * (1 + amt)); b = Math.round(b * (1 + amt)); }
      else { r = Math.round(r + (255 - r) * amt); g = Math.round(g + (255 - g) * amt); b = Math.round(b + (255 - b) * amt); }
      return '#' + [r, g, b].map(function (v) { return ('0' + Math.max(0, Math.min(255, v)).toString(16)).slice(-2); }).join('');
    } catch (e) { return hex; }
  }

  /* ── 저장소 ────────────────────────────────────────────────────────────── */
  function saveCalls() { try { lsSet(K_CALLS, JSON.stringify(S.calls.slice(-20))); } catch (e) {} }
  function saveDrafts() { try { lsSet(K_DRAFTS, JSON.stringify(S.drafts.slice(-40))); } catch (e) {} }
  function saveQueue() { try { lsSet(K_QUEUE, JSON.stringify(S.queue.slice(-120))); } catch (e) {} }
  function saveAlerted() { lsSet(K_ALERTED, JSON.stringify(S.alerted)); }
  function thresholdMin() { var v = parseFloat(lsGet(K_THRESH) || '3'); if (!isFinite(v) || v <= 0) v = 3; return v; }
  function setThresholdMin(m) { var v = parseFloat(m); if (!isFinite(v) || v <= 0) v = 3; lsSet(K_THRESH, String(v)); renderAll(true); return v; }
  function resetAlerts() { S.alerted = {}; saveAlerted(); return true; }
  function resetAll() {
    S.calls = []; S.drafts = []; S.queue = []; S.alerted = {}; S.draftKeys = {}; S.sig = '';
    saveCalls(); saveDrafts(); saveQueue(); saveAlerted();
    try { lsSet(K_THRESH, '3'); } catch (e) {}
    return true;
  }

  /* ── 지도 데이터(전국 17개 시·도) ─────────────────────────────────────── */
  function GEO() { return window.RK918_GEO || null; }
  function provList() { var g = GEO(); return (g && g.provinces) || []; }
  function provBy(code) { var a = provList(); for (var i = 0; i < a.length; i++) if (a[i].code === code) return a[i]; return null; }
  function muniList(pcode) { var g = GEO(); return (g && g.munis && g.munis[pcode]) || []; }
  function muniBy(pcode, mcode) { var a = muniList(pcode); for (var i = 0; i < a.length; i++) if (a[i].code === mcode) return a[i]; return null; }
  function subList(mcode) { var g = GEO(); return (g && g.subs && g.subs[mcode]) || []; }
  function wOf(lat, lng) { return { x: (Number(lng) - 124.0) * 81.0, y: (40.0 - Number(lat)) * 100.0 }; }
  var PROV_ALIASES = {
    '11': ['서울특별시', '서울시', '서울'], '31': ['경기도', '경기'], '23': ['인천광역시', '인천시', '인천'],
    '32': ['강원특별자치도', '강원도', '강원'], '33': ['충청북도', '충북'], '34': ['충청남도', '충남'],
    '29': ['세종특별자치시', '세종시', '세종'], '25': ['대전광역시', '대전시', '대전'], '35': ['전북특별자치도', '전라북도', '전북'],
    '36': ['전라남도', '전남'], '24': ['광주광역시', '광주'], '37': ['경상북도', '경북'], '22': ['대구광역시', '대구시', '대구'],
    '38': ['경상남도', '경남'], '26': ['울산광역시', '울산시', '울산'], '21': ['부산광역시', '부산시', '부산'], '39': ['제주특별자치도', '제주도', '제주']
  };
  function pipRing(x, y, ring) {
    var inside = false, n = ring.length;
    for (var i = 0, j = n - 2; i < n; j = i, i += 2) {
      var xi = ring[i], yi = ring[i + 1], xj = ring[j], yj = ring[j + 1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function inRings(x, y, rings) { var c = false; for (var i = 0; i < rings.length; i++) if (pipRing(x, y, rings[i])) c = !c; return c; }
  function geoProv(x, y) {
    var ps = provList(), i;
    for (i = 0; i < ps.length; i++) if (ps[i].polys && inRings(x, y, ps[i].polys)) return ps[i].code;
    var best = '', bd = 1e9; for (i = 0; i < ps.length; i++) { var d = Math.hypot(ps[i].cx - x, ps[i].cy - y); if (d < bd) { bd = d; best = ps[i].code; } }
    return best;
  }
  function geoMuni(pcode, x, y) {
    var ms = muniList(pcode), i;
    for (i = 0; i < ms.length; i++) if (ms[i].polys && inRings(x, y, ms[i].polys)) return ms[i].code;
    var best = '', bd = 1e9; for (i = 0; i < ms.length; i++) { var d = Math.hypot(ms[i].cx - x, ms[i].cy - y); if (d < bd) { bd = d; best = ms[i].code; } }
    return best;
  }
  function geoSub(mcode, x, y) {
    var ss = subList(mcode), best = '', bd = 1e9;
    for (var i = 0; i < ss.length; i++) { var d = Math.hypot(ss[i][1] - x, ss[i][2] - y); if (d < bd) { bd = d; best = ss[i][0]; } }
    return best;
  }
  var REG_CACHE = {};
  function regionOf(it) {
    if (!it) return null;
    var key = String(it.id) + '|' + (it.lat || '') + ',' + (it.lng || '') + '|' + (it.addr_ko || it.addr || '');
    if (REG_CACHE[key]) return REG_CACHE[key];
    var addr = String(it.addr_ko || it.addr || it.address || '');
    var lat = Number(it.lat), lng = Number(it.lng);
    var w = (isFinite(lat) && isFinite(lng) && lat && lng) ? wOf(lat, lng) : null;
    var pcode = '', mcode = '', sname = '', i, j;
    if (addr) {
      var pi = -1, plen = 0, pl = provList();
      for (i = 0; i < pl.length; i++) {
        var al = PROV_ALIASES[pl[i].code] || [];
        for (j = 0; j < al.length; j++) {
          var pos = addr.indexOf(al[j]);
          if (pos >= 0 && (pi < 0 || pos < pi || (pos === pi && al[j].length > plen))) { pi = pos; plen = al[j].length; pcode = pl[i].code; }
        }
      }
      if (pcode) {
        var ms = muniList(pcode), mi = -1, mlen = 0;
        for (i = 0; i < ms.length; i++) {
          var pp = addr.indexOf(ms[i].name);
          if (pp >= 0 && (mi < 0 || pp < mi || (pp === mi && ms[i].name.length > mlen))) { mi = pp; mlen = ms[i].name.length; mcode = ms[i].code; }
        }
        if (mcode) {
          var ss = subList(mcode), si = -1, slen = 0;
          for (i = 0; i < ss.length; i++) {
            var p2 = addr.indexOf(ss[i][0]);
            if (p2 >= 0 && (si < 0 || p2 < si || (p2 === si && ss[i][0].length > slen))) { si = p2; slen = ss[i][0].length; sname = ss[i][0]; }
          }
        }
      }
    }
    if (w) {
      if (!pcode) pcode = geoProv(w.x, w.y);
      if (pcode && !mcode) mcode = geoMuni(pcode, w.x, w.y);
      if (mcode && !sname) sname = geoSub(mcode, w.x, w.y);
    }
    var p = pcode ? provBy(pcode) : null, m = (pcode && mcode) ? muniBy(pcode, mcode) : null;
    var x = w ? w.x : (m ? m.cx : (p ? p.cx : 0)), y = w ? w.y : (m ? m.cy : (p ? p.cy : 0));
    var r = { pcode: pcode || '', pname: p ? p.name : '', pshort: p ? p.short : '', color: p ? p.color : '#64748b', mcode: mcode || '', mname: m ? m.name : '', sname: sname || '', x: x, y: y };
    REG_CACHE[key] = r; return r;
  }

  /* ── 접수 데이터 해석 ─────────────────────────────────────────────────── */
  function allItems() { try { return (window.__rk907 && window.__rk907.items) ? (window.__rk907.items() || []) : []; } catch (e) { return []; } }
  function findItem(idv) { var a = allItems(); for (var i = 0; i < a.length; i++) if (String(a[i].id) === String(idv)) return a[i]; return null; }
  function statusOf(it) { return String((it && it.status) || 'NEW').toUpperCase(); }
  function typeOf(it) {
    var s = String((it && (it.symptom || '')) + ' ' + (it && (it.symptom_code || '')) + ' ' + (it && (it.vehicle || it.car || it.car_type || it.vclass || '')));
    if (/대형|크레인|트레일러|화물|윙바디|탑차|굴삭기|중장비|25톤|11톤|5톤|버스/.test(s)) return TYPES.heavy;
    if (/빵구|타이어|펑크|바퀴/.test(s)) return TYPES.tire;
    if (/정비|고장|출장|수리/.test(s)) return TYPES.repair;
    return TYPES.emergency;
  }
  function itemTime(it) {
    if (!it) return 0;
    var v = Number(it.at) || Number(it.created_at) || Number(it.createdAt) || Number(it.updatedAt) || 0;
    if (!v && it.ts) { try { v = Date.parse(String(it.ts).replace(' ', 'T')) || 0; } catch (e) { v = 0; } }
    if (v && v < 1e12) v *= 1000;
    return v || 0;
  }
  function elapsedMin(it) { var t = itemTime(it); if (!t) return 0; return Math.max(0, (now() - t) / 60000); }
  function activeItems() { return allItems().filter(function (it) { var st = statusOf(it); return st === 'NEW' || st === 'ASSIGNED'; }); }
  function isUrgent(it) {
    if (!it) return false;
    if (statusOf(it) === 'NEW') return true;
    if (typeOf(it).key === 'emergency' && /사고|추돌|전복|충돌/.test(String(it.symptom || ''))) return true;
    return false;
  }
  /* 클러스터 빨간 강조 = 3분 넘은 미배정 또는 사고(긴급) */
  function isHot(it) {
    if (!it) return false;
    if (statusOf(it) === 'NEW' && elapsedMin(it) >= thresholdMin()) return true;
    if (typeOf(it).key === 'emergency' && /사고|추돌|전복|충돌/.test(String(it.symptom || ''))) return true;
    return false;
  }
  function sortItems(arr) {
    return arr.slice().sort(function (a, b) {
      var ra = isUrgent(a) ? 0 : 1, rb = isUrgent(b) ? 0 : 1;
      if (ra !== rb) return ra - rb;
      var ta = itemTime(a) || 9e15, tb = itemTime(b) || 9e15;
      if (ta !== tb) return ta - tb;
      return String(a.id) < String(b.id) ? -1 : 1;
    });
  }
  function shortAddr(s) {
    var x = clean(s).replace(/^\uD83D\uDCCD\s*/, ''); var p = x.split(' ');
    if (p.length >= 3) return p.slice(0, 3).join(' ');
    if (p.length >= 2) return p.slice(0, 2).join(' ');
    return x || '위치 정보 없음';
  }
  function statusLabel(it) {
    var st = statusOf(it);
    if (st === 'NEW') return '미배정';
    if (st === 'ASSIGNED') return '배정 · 출동중';
    if (st === 'DONE') return '완료';
    return st;
  }
  function splitVehicle(v) {
    var s = clean(v || ''); if (!s) return { car: '', plate: '' };
    var m = s.match(/(\d{2,3}\s?[가-힣]\s?\d{4})/);
    if (m) return { car: clean(s.replace(m[1], '')).replace(/[·,\-]+$/, ''), plate: clean(m[1]) };
    var p = s.split(/\s*[·•|,]\s*/);
    if (p.length >= 2) return { car: p.slice(0, p.length - 1).join(' '), plate: p[p.length - 1] };
    return { car: s, plate: '' };
  }
  function driverInfo(it) {
    var d = (it && it.driver) || {};
    var sv = splitVehicle(d.vehicle || d.car || '');
    return { name: clean(d.name || ''), phone: clean(d.phone || d.tel || ''), car: clean(sv.car || d.vclass || ''), plate: clean(d.plate || d.vehicle_no || sv.plate), id: d.id || '' };
  }
  function driverPos(it, reg) {
    var d = (it && it.driver) || {};
    var la = Number(d.lat), ln = Number(d.lng);
    if (isFinite(la) && isFinite(ln) && la && ln) { var w = wOf(la, ln); return { x: w.x, y: w.y, real: true }; }
    var r = reg || regionOf(it);
    return { x: r.x + 1.6, y: r.y - 1.2, real: false };
  }
  function driversWithPos() {
    var out = [], seen = {};
    activeItems().forEach(function (it) {
      if (statusOf(it) !== 'ASSIGNED') return;
      var d = it.driver; if (!d || !d.name) return;
      var key = String(d.id || d.name) + '|' + String(it.id);
      if (seen[key]) return; seen[key] = 1;
      var reg = regionOf(it), dp = driverPos(it, reg), di = driverInfo(it);
      out.push({ key: key, name: di.name, phone: di.phone, vehicle: clean(d.vehicle || ''), car: di.car, plate: di.plate, x: dp.x, y: dp.y, real: dp.real, reg: reg, item: it });
    });
    return out;
  }

  /* ── 문자 템플릿 · 대기열(실발송 0) ────────────────────────────────────── */
  function defaultKind(it) {
    var st = statusOf(it);
    if (st === 'ASSIGNED') return 'assigned';
    if (st === 'DONE') return 'done';
    return 'receipt';
  }
  function template(it, kind) {
    var k = kind || defaultKind(it), d = driverInfo(it);
    var carPlate = [d.car, d.plate].filter(Boolean).join('·');
    if (k === 'done') return '[렉카연대] ' + (d.name ? d.name + '기사님 출동이 ' : '') + '완료되었습니다. 이용해 주셔서 감사합니다.';
    if (k === 'arrived') return '[렉카연대] ' + (d.name || '기사') + '기사님(' + (carPlate || '배정 차량') + ')이 곧 도착합니다. 잠시만 기다려 주세요.';
    if (k === 'receipt') return '[렉카연대] 접수가 확인되었습니다. 기사님을 배정하고 있습니다. 잠시만 기다려 주세요.';
    return '[렉카연대] ' + (d.name || '기사') + '기사님(' + (carPlate || '배정 차량') + (d.phone ? ', ' + d.phone : '') + ')이 출동 중입니다.';
  }
  function addDraft(it, kind, key) {
    var dr = { id: 'd_' + now() + '_' + String(it.id) + '_' + kind, key: key || (String(it.id) + '|' + kind), itemId: String(it.id), kind: kind, text: template(it, kind), to: clean(it.phone || ''), at: now(), sent: false };
    var exists = false;
    for (var i = 0; i < S.drafts.length; i++) if (S.drafts[i].key === dr.key) { exists = true; dr = S.drafts[i]; break; }
    if (!exists) { S.drafts.push(dr); if (S.drafts.length > 40) S.drafts = S.drafts.slice(-40); saveDrafts(); }
    return dr;
  }
  function enqueue(rec) {
    var r = { id: 'q_' + now() + '_' + Math.random().toString(36).slice(2, 6), at: now(), channel: 'sms', kind: 'dispatch_assigned', itemId: '', to: '', toName: '', from: SENDER, provider: 'solapi', status: 'queued', statusText: '대기중 · 고정 IP 연동 후 자동 발송', text: '', via: '1tap' };
    for (var k in rec) if (rec.hasOwnProperty(k)) r[k] = rec[k];
    S.queue.push(r); if (S.queue.length > 120) S.queue = S.queue.slice(-120);
    saveQueue();
    return r;
  }
  function sendDraft(itemId, kind, via) {
    var it = findItem(itemId); if (!it) return null;
    var k = kind || S.ui.kind[String(itemId)] || defaultKind(it);
    if (k === 'auto') k = defaultKind(it);
    var txt = template(it, k);
    var d = null; for (var i = S.drafts.length - 1; i >= 0; i--) { if (String(S.drafts[i].itemId) === String(itemId) && S.drafts[i].kind === k) { d = S.drafts[i]; break; } }
    if (d) { d.sent = true; d.sentAt = now(); saveDrafts(); }
    var di = driverInfo(it);
    var rec = enqueue({ channel: 'sms', kind: k === 'assigned' ? 'dispatch_assigned' : k, itemId: String(itemId), to: clean(it.phone || (d && d.to) || ''), toName: clean(it.name || it.customer || '고객'), text: txt, via: via || '1tap' });
    S.flash = '문자 대기열에 넣었어요 — 대기중 · 고정 IP 연동 후 자동 발송';
    toast('💬 문자 대기열에 넣었어요 · 대기중(고정 IP 연동 후 자동 발송)', 2600);
    vibrate(10);
    renderAll(true);
    return rec;
  }
  /* 기사 미응답 → 다음 순위 회원 자동 전화(1599-4984 발신 표기) + 관제 문자 동시 큐 */
  function nextRankDriver(it) {
    var di = driverInfo(it);
    var roster = [];
    try { var a = JSON.parse(lsGet('rk907_drivers_v1') || 'null'); if (Array.isArray(a) && a.length) roster = a; } catch (e0) {}
    if (!roster.length) roster = [
      { id: 'd1', name: '김민수', phone: '010-2222-3333', vehicle: '5톤 윙바디 · 82가0291', member: true, level: '정회원' },
      { id: 'd2', name: '박성호', phone: '010-3333-4444', vehicle: '1톤 탑차 · 31바4082', member: true, level: '정회원' },
      { id: 'd3', name: '이정훈', phone: '010-4444-5555', vehicle: '25톤 트레일러 · 87더9902', member: false, level: '비회원' }
    ];
    /* 정회원 우선 순위 */
    var mem = roster.filter(function (r) { return r && r.member; }), non = roster.filter(function (r) { return r && !r.member; });
    var list = mem.concat(non);
    var idx = -1;
    for (var i = 0; i < list.length; i++) if (clean(list[i].name) === di.name || (di.id && list[i].id === di.id)) { idx = i; break; }
    var next = list[(idx + 1) % list.length];
    var rank = ((idx + 1) % list.length) + 1;
    return { driver: next, rank: rank };
  }
  function unanswered(itemId) {
    var it = findItem(itemId); if (!it) return [];
    var nx = nextRankDriver(it), d = nx.driver; if (!d) return [];
    var reg = regionOf(it), ty = typeOf(it);
    var call = enqueue({ channel: 'call', kind: 'auto_call', itemId: String(itemId), to: clean(d.phone || ''), toName: clean(d.name || ''), from: SENDER, text: '자동 전화 — ' + (it.symptom || '출동') + ' · ' + shortAddr(it.addr_ko || '') + ' (발신 표기 ' + SENDER + ')', via: 'unanswered_preview', rank: nx.rank, callFrom: SENDER });
    var sms = enqueue({ channel: 'sms', kind: 'control_sms', itemId: String(itemId), to: clean(d.phone || ''), toName: clean(d.name || ''), from: SENDER, text: '[렉카연대] 관제 호출 — #' + it.id + ' ' + (it.symptom || '출동') + ' · ' + shortAddr(it.addr_ko || '') + ' · ' + (ty ? ty.label : '') + '. ' + SENDER + ' 로 회신 주세요.', via: 'unanswered_preview', rank: nx.rank });
    S.flash = '기사 미응답 → ' + nx.rank + '순위 ' + (d.name || '') + ' 기사님 자동 전화(' + SENDER + ' 발신) + 관제 문자 대기열';
    toast('🔔 기사 미응답 → ' + nx.rank + '순위 ' + (d.name || '') + ' 기사님 자동 전화(' + SENDER + ' 발신 표기) + 관제 문자 동시 대기열', 3200);
    vibrate(14);
    renderAll(true);
    return [call, sms];
  }
  /* 배차 완료 시 고객 문자 초안 자동 생성 */
  function scanDrafts() {
    var arr = allItems(), ch = false;
    arr.forEach(function (it) {
      var st = statusOf(it), d = driverInfo(it);
      if (st === 'ASSIGNED' && d.name) {
        var key = String(it.id) + '|assigned|' + d.name;
        if (!S.draftKeys[key]) { S.draftKeys[key] = 1; addDraft(it, 'assigned', key); ch = true; }
      } else if (st === 'DONE') {
        var key2 = String(it.id) + '|done|' + (d.name || 'x');
        if (!S.draftKeys[key2]) { S.draftKeys[key2] = 1; addDraft(it, 'done', key2); ch = true; }
      }
    });
    return ch;
  }

  /* ── 147 미배정 알림 스캔 ──────────────────────────────────────────────── */
  function unassignedList() { return sortItems(allItems().filter(function (it) { return statusOf(it) === 'NEW'; })).slice(); }
  function overList() { var th = thresholdMin(); return unassignedList().filter(function (it) { return elapsedMin(it) >= th; }); }
  function scanUnassigned() {
    if (!isAdmin()) return false;
    var th = thresholdMin(), ch = false;
    allItems().forEach(function (it) {
      if (statusOf(it) !== 'NEW') return;
      var em = elapsedMin(it); if (em < th) return;
      var key = String(it.id); if (S.alerted[key]) return;
      S.alerted[key] = now(); ch = true;
      S.lastAlertAt = now();
      var reg = regionOf(it), ty = typeOf(it);
      enqueue({ channel: 'sms', kind: 'unassigned_alert', itemId: key, to: OWNER_TEL, toName: '사장님(목인수)', from: SENDER, text: '[렉카연대] 미배정 ' + Math.floor(em) + '분 경과 — #' + key + ' ' + (it.symptom || '출동') + '(' + ty.label + ') · ' + shortAddr(it.addr_ko || '') + '. 배정이 필요합니다.', via: 'auto' });
    });
    if (ch) saveAlerted();
    return ch;
  }
  function askUnassigned() {
    var arr = unassignedList(), th = thresholdMin();
    if (!arr.length) return '지금은 안 잡힌 출동(미배정)이 없어요. 새 접수가 들어오면 바로 알려드릴게요.';
    var parts = arr.slice(0, 5).map(function (it) {
      var r = regionOf(it), ty = typeOf(it), m = Math.round(elapsedMin(it));
      return (r.pshort || r.pname || '지역') + ' ' + (r.mname || '') + ' · ' + typeTag(it, ty) + ' · ' + m + '분 경과' + (elapsedMin(it) >= th ? ' ⏰' : '');
    });
    return '안 잡힌 출동은 ' + arr.length + '건이에요. ' + parts.join(' / ') + (arr.length > 5 ? ' 외 ' + (arr.length - 5) + '건' : '') + '.';
  }
  function typeTag(it, ty) { var sy = clean(it.symptom || ''); return (sy && sy !== ty.label) ? sy + '(' + ty.label + ')' : ty.label; }

  /* ══ 123 — 통화 기록(초 단위 HH:MM:SS) ═══════════════════════════════════ */
  function micOn() { try { return !!(window.__talk && window.__talk.state && window.__talk.state.rec); } catch (e) { return false; } }
  function callActive() {
    if (S.call.sim) return true;
    try { if (window.__rk816lRoom && window.__rk816lRoom.state && window.__rk816lRoom.state().open) return true; } catch (e0) {}
    try { if (window.__talk && window.__talk.state && window.__talk.state.continuous) return true; } catch (e1) {}
    try { if (window.__rk71Chat && window.__rk71Chat.state && window.__rk71Chat.state().call && window.__rk71Chat.state().call.on) return true; } catch (e2) {}
    return false;
  }
  function bubblesEl() { return id('bubbles'); }
  function addTs(row, at) {
    try {
      if (!row) return;
      var bub = q('.tr-bub', row); if (!bub) return;
      var old = q('.rk918-ts', bub); if (old) { old.textContent = fmtClock(at); return; }
      var sp = document.createElement('span'); sp.className = 'rk918-ts'; sp.setAttribute('data-rk918-ts', '1'); sp.textContent = fmtClock(at);
      bub.appendChild(sp);
    } catch (e) {}
  }
  function recordUtter(who, text, row, atMs) {
    var at = atMs || now();
    S.call.items.push({ who: who, text: String(text), at: at });
    if (row) { try { row.setAttribute('data-rk918-ut', S.call.id); } catch (e0) {} addTs(row, at); }
  }
  function beginCall() {
    S.call.active = true; S.call.id = 'c' + now() + Math.random().toString(36).slice(2, 5); S.call.startedAt = now(); S.call.items = [];
  }
  function endCallSession(endedAt) {
    if (!S.call.active) return null;
    S.call.active = false;
    var items = S.call.items.slice(); S.call.items = [];
    if (!items.length) return null;
    var started = S.call.startedAt, end = endedAt || now();
    var rec = { id: S.call.id, startedAt: started, endedAt: end, dur: Math.max(0, Math.round((end - started) / 1000)), items: items };
    S.calls.push(rec); if (S.calls.length > 20) S.calls = S.calls.slice(-20);
    saveCalls();
    /* 살아있는 말풍선(group) 정리 — 머리줄 삽입 */
    try {
      var bs = bubblesEl();
      if (bs) {
        var live = qa('#bubbles [data-rk918-ut="' + rec.id + '"]', bs);
        if (live.length) {
          var hd = document.createElement('div'); hd.className = 'rk918-callhd'; hd.setAttribute('data-rk918-head', rec.id); hd.setAttribute('role', 'separator');
          hd.textContent = '📞 음성 통화 · ' + fmtClock(started) + ' · ' + items.length + '건';
          bs.insertBefore(hd, live[0]);
        }
      }
    } catch (eH) { logErr('callhd', eH); }
    renderCallBtn();
    return rec;
  }
  function restoreCalls() {
    var bs = bubblesEl(); if (!bs) return 0;
    var n = 0;
    S.calls.forEach(function (rec) {
      if (!rec || !rec.items || !rec.items.length) return;
      if (q('#bubbles [data-rk918-head="' + rec.id + '"]')) return;
      var hd = document.createElement('div'); hd.className = 'rk918-callhd'; hd.setAttribute('data-rk918-head', rec.id); hd.setAttribute('role', 'separator');
      hd.textContent = '📞 음성 통화 · ' + fmtClock(rec.startedAt) + ' · ' + rec.items.length + '건';
      bs.appendChild(hd);
      rec.items.forEach(function (it, i) {
        var row = document.createElement('div'); row.className = 'tr-msg ' + (it.who === 'user' ? 'user' : 'ai') + ' rk918-log';
        row.setAttribute('data-rk918-ut', rec.id); row.setAttribute('data-rk918-restored', '1');
        if (it.who === 'ai') { var av = document.createElement('img'); av.className = 'tr-av'; av.src = 'assets/rekki-alpha/rk-alpha-idle.png'; av.alt = ''; row.appendChild(av); }
        var b = document.createElement('div'); b.className = 'tr-bub';
        var sp = document.createElement('span'); sp.textContent = it.text; b.appendChild(sp);
        var ts = document.createElement('span'); ts.className = 'rk918-ts'; ts.setAttribute('data-rk918-ts', '1'); ts.textContent = fmtClock(it.at || rec.startedAt); b.appendChild(ts);
        row.appendChild(b); bs.appendChild(row);
      });
      n++;
    });
    S.call.restored = Math.max(S.call.restored || 0, n);
    return n;
  }
  function installBubbleObserver() {
    if (S.bubbleOb) return;
    var bs = bubblesEl(); if (!bs || !window.MutationObserver) return;
    S.bubbleOb = new MutationObserver(function (muts) {
      if (!S.call.active) return;
      for (var m = 0; m < muts.length; m++) {
        var add = muts[m].addedNodes || [];
        for (var i = 0; i < add.length; i++) {
          var row = add[i]; if (!row || row.nodeType !== 1) continue;
          if (!row.classList || !row.classList.contains('tr-msg')) continue;
          if (row.classList.contains('sys') || row.classList.contains('rk918-log')) continue;
          if (row.getAttribute('data-rk918-ut')) continue;
          var who = row.classList.contains('user') ? 'user' : (row.classList.contains('ai') ? 'ai' : '');
          if (!who) continue;
          var bub = q('.tr-bub', row); if (!bub) continue;
          if (q('.tr-dots', bub)) continue;              /* 듣는 중 점 표시 임시 말풍선은 건너뜀 */
          /* 발화 원문만 — 말풍선에 덧붙는 버튼·안내(고장 부위 비춰 보기 등)는 제외 */
          var tspan = null;
          for (var c0 = 0; c0 < bub.children.length; c0++) { var ch0 = bub.children[c0]; if (ch0.tagName === 'SPAN' && !ch0.classList.contains('rk918-ts') && !ch0.classList.contains('tr-dots')) { tspan = ch0; break; } }
          var txt = clean(tspan ? tspan.textContent : bub.textContent); if (!txt) continue;
          recordUtter(who, txt, row);
        }
      }
    });
    try { S.bubbleOb.observe(bs, { childList: true }); } catch (e) { S.bubbleOb = null; }
  }
  function callTick() {
    var on = callActive();
    if (on && !S.call.active) { beginCall(); }
    else if (!on && S.call.active) { endCallSession(); }
    if (S.call.restored < S.calls.length) { try { restoreCalls(); } catch (e) {} }
  }
  /* sim 훅 — 음성방 없이 통화 기록 흐름 검증 */
  function simCallStart() { S.call.sim = true; if (!S.call.active) beginCall(); return S.call.id; }
  function simUtter(who, text, atMs) {
    if (!S.call.active) { S.call.sim = true; beginCall(); }
    var at = atMs || now();
    var row = null;
    try { if (window.__talk && window.__talk.addBubble) row = window.__talk.addBubble(who === 'user' ? 'user' : 'ai', String(text)); } catch (e0) {}
    if (row) { try { row.setAttribute('data-rk918-ut', S.call.id); } catch (e1) {} addTs(row, at); }
    S.call.items.push({ who: who === 'user' ? 'user' : 'ai', text: String(text), at: at });
    return S.call.items.length;
  }
  function simCallEnd() { S.call.sim = false; var r = endCallSession(); return r ? { id: r.id, n: r.items.length, dur: r.dur } : null; }
  function simDemo() {
    resetCallSim();
    var t0 = now() - 46000;
    simCallStart(); S.call.startedAt = t0;
    simUtter('user', '레키야, 목감동인데 주차하다가 타이어가 펑크났어요', t0 + 4000);
    simUtter('ai', '아이고, 빵꾸 났어요? 스페어타이어 있으세요?', t0 + 12000);
    simUtter('user', '응, 트렁크에 있어', t0 + 20000);
    simUtter('ai', '좋아요! 렉카연대 1599-4984로 출동 접수 도와드릴게요.', t0 + 28000);
    return simCallEnd();
  }
  function resetCallSim() { S.call.sim = false; S.call.active = false; S.call.items = []; }
  function renderCallBtn() { /* 통화 기록 칩이 필요한 경우 대비(예약) */ }

  /* ══ UI ══════════════════════════════════════════════════════════════════ */
  function ensureApp() {
    if (id('rkV918App')) return;
    var d = document.createElement('div');
    d.id = 'rkV918App'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '전국 관제 지도 · 상황실');
    d.innerHTML =
      '<header class="v918-hd">'
      + ' <button type="button" class="v918-back" id="rkV918Back" aria-label="뒤로 — 한 단계씩 복귀">‹</button>'
      + ' <div class="v918-ttl"><b id="rkV918Title">전국 관제 지도</b><span id="rkV918Sub">17개 시·도</span></div>'
      + ' <button type="button" class="v918-hbtn" id="rkV918Refresh" aria-label="새로고침">⟳</button>'
      + '</header>'
      + '<div class="v918-alert" id="rkV918Alert" hidden role="alert"></div>'
      + '<nav class="v918-tabs" id="rkV918Tabs" role="tablist" aria-label="관제 화면 전환">'
      + ' <button type="button" data-v918-tab="map" role="tab" class="is-on">🗺 전국 지도</button>'
      + ' <button type="button" data-v918-tab="un" role="tab">🚨 미배정 <i id="rkV918UnN">0</i></button>'
      + ' <button type="button" data-v918-tab="queue" role="tab">💬 문자 큐 <i id="rkV918QN">0</i></button>'
      + ' <button type="button" data-v918-tab="room" role="tab">🛰 상황실</button>'
      + '</nav>'
      + '<div class="v918-crumbs" id="rkV918Crumbs"></div>'
      + '<main class="v918-main">'
      + ' <section class="v918-pane v918-pane-map" data-v918-pane="map" role="tabpanel" aria-label="전국 관제 지도">'
      + '   <div class="v918-active" id="rkV918Active" aria-label="진행 중 출동 — 누르면 그 건만 크게 확대"></div>'
      + '   <div class="v918-mapwrap" id="rkV918MapWrap">'
      + '     <svg id="rkV918Svg" role="img" aria-label="전국 관제 지도 — 17개 시·도 색 경계선"></svg>'
      + '     <div class="v918-pins" id="rkV918Pins"></div>'
      + '     <button type="button" class="v918-scope" id="rkV918Scope"></button>'
      + '     <div class="v918-legend" id="rkV918Legend"></div>'
      + '   </div>'
      + '   <div class="v918-sheet" id="rkV918Sheet" hidden></div>'
      + ' </section>'
      + ' <section class="v918-pane" data-v918-pane="un" role="tabpanel" aria-label="미배정 출동 모아보기" hidden>'
      + '   <div class="v918-unhd" id="rkV918UnHd"></div>'
      + '   <div class="v918-list" id="rkV918UnList"></div>'
      + '   <div class="v918-unq" id="rkV918UnQ" aria-label="최근 문자·전화 대기열 요약"></div>'
      + ' </section>'
      + ' <section class="v918-pane" data-v918-pane="queue" role="tabpanel" aria-label="문자·전화 발송 대기열" hidden>'
      + '   <div class="v918-qnote">🔒 솔라피 고정 IP 프록시 연동 전 — 실제 발송 0 · 모두 «대기중»으로만 저장돼요.</div>'
      + '   <div class="v918-list" id="rkV918QList"></div>'
      + ' </section>'
      + ' <section class="v918-pane v918-pane-room" data-v918-pane="room" role="tabpanel" aria-label="상황실 + CCTV 3채널" hidden>'
      + '   <div class="v918-cctv">'
      + '     <header class="v918-cctv-hd"><b>📹 CCTV 3채널</b><span id="rkV918CctvSub"><i></i>LIVE</span></header>'
      + '     <div class="v918-cctv-row" id="rkV918CctvRow"></div>'
      + '   </div>'
      + '   <div class="v918-sit">'
      + '     <header class="v918-sit-hd"><b>🛰 상황실</b><span id="rkV918RoomSum"></span></header>'
      + '     <div class="v918-list" id="rkV918RoomSit"></div>'
      + '   </div>'
      + ' </section>'
      + '</main>';
    document.body.appendChild(d);

    var lg = id('rkV918Legend');
    if (lg) lg.innerHTML = TYPE_ORDER.map(function (k) { return '<span><i style="background:' + TYPES[k].color + '"></i>' + TYPES[k].label + '</span>'; }).join('');

    var c = document.createElement('div');
    c.id = 'rkV918Cust'; c.hidden = true; c.setAttribute('role', 'dialog'); c.setAttribute('aria-modal', 'true'); c.setAttribute('aria-label', '내 위치 · 오는 출동차');
    c.innerHTML =
      '<div class="v918c-map">'
      + '<svg id="rkV918CustSvg" role="img" aria-label="내 위치와 오는 출동차 지도"></svg>'
      + '<div class="v918c-pins" id="rkV918CustPins"></div>'
      + '</div>'
      + '<div class="v918c-top"><span class="v918c-live"><i></i>실시간</span><b id="rkV918CustTitle">출동차 오는 중</b>'
      + '<button type="button" id="rkV918CustClose" aria-label="지도 닫기">✕</button></div>'
      + '<div class="v918c-card" id="rkV918CustCard"></div>';
    document.body.appendChild(c);

    var t = document.createElement('div'); t.id = 'rkV918Toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'assertive');
    document.body.appendChild(t);
  }

  function pushHist() {
    try { if (typeof window.rkHistPushFn === 'function') window.rkHistPushFn('rkv918', function () { onHistClose(); }); } catch (e) { logErr('hist', e); }
  }
  function onHistClose() {
    if (!S.ui.open) return;
    var keep = onBack();
    if (keep) { clearTimeout(S.pendingHist); S.pendingHist = setTimeout(function () { if (S.ui.open) pushHist(); }, 70); }
    else closeApp(true);
  }
  function openApp(tab) {
    if (!isAdmin()) return false;
    ensureApp();
    var app = id('rkV918App');
    if (!S.ui.open) {
      S.ui.open = true; S.ui.tab = tab || 'map'; app.hidden = false; H.setAttribute('data-rkv918', '1');
      pushHist();
    } else if (tab) S.ui.tab = tab;
    try { S.sig = ''; S.mapSig = ''; } catch (e0) {}
    renderAll(true);
    return true;
  }
  function closeApp(byHist) {
    S.ui.open = false; S.ui.sheet = null; S.ui.focusId = '';
    var app = id('rkV918App'); if (app) app.hidden = true;
    H.removeAttribute('data-rkv918');
    if (!byHist) { try { if (typeof window.rkHistWithdraw === 'function') window.rkHistWithdraw('rkv918'); } catch (e) {} }
    renderEntryBadges();
  }
  function onBack() {
    if (!S.ui.open) return false;
    if (S.ui.tab !== 'map') { S.ui.tab = 'map'; renderAll(true); return true; }
    if (S.ui.focusId) { S.ui.focusId = ''; renderAll(true); return true; }
    if (S.ui.sheet) { S.ui.sheet = null; renderAll(true); return true; }
    if (S.ui.level === 2) { S.ui.level = 1; S.ui.mcode = ''; renderAll(true); return true; }
    if (S.ui.level === 1) { S.ui.level = 0; S.ui.pcode = ''; S.ui.mcode = ''; renderAll(true); return true; }
    return false;
  }

  /* 진입 버튼 — 관리자 «내 정보» + 상황실 머리줄 */
  function ensureEntries() {
    var adm = isAdmin();
    /* ① 내 정보 관리자 메뉴에 «전국 관제 지도» 버튼 */
    var menu = id('rk909AdminMenu');
    if (menu) {
      var old = id('rkV918AdminBtn');
      if (!adm) { if (old && old.parentNode) old.parentNode.removeChild(old); }
      else {
        var list = q('.rk909-adm-list', menu);
        if (list) {
          if (!old) {
            old = document.createElement('button'); old.type = 'button'; old.id = 'rkV918AdminBtn'; old.className = 'rk909-adm-btn v918-entry';
            old.setAttribute('data-rkv918-entry', '1');
            old.innerHTML = '<span class="ic" aria-hidden="true"><svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#0ea5e9"/><path d="M12 4.6l6.6 8.2h-3.7v6.4H9.1v-6.4H5.4z" fill="#fff"/></svg></span><span class="tx"><b>전국 관제 지도 · 상황실</b><i>17개 시·도 색 구분 · 미배정 알림 · 문자 1탭</i></span><i class="v918-ebdg" id="rkV918EntBadge" hidden>0</i><span class="go" aria-hidden="true">›</span>';
          }
          if (old.parentNode !== list) list.appendChild(old);
        }
      }
    }
    /* ② rk907 상황 카드 도구 버튼 */
    var tools = q('#rk907SitCard .rk907-sit-tools');
    var oldT = id('rkV918Tool');
    if (tools && adm) {
      if (!oldT) { oldT = document.createElement('button'); oldT.type = 'button'; oldT.id = 'rkV918Tool'; oldT.setAttribute('data-rkv918-entry', '1'); oldT.setAttribute('data-rk907-stop', '1'); oldT.textContent = '전국 관제 지도'; }
      if (oldT.parentNode !== tools) tools.appendChild(oldT);
      var want = '전국 관제 지도' + (overList().length ? ' · ' + overList().length + '건' : '');
      if (oldT.textContent !== want) oldT.textContent = want;
    } else if (oldT && oldT.parentNode) oldT.parentNode.removeChild(oldT);
    /* ③ rk907 전체 상황실 머리줄 버튼 */
    var hd = q('#rk907Ctrl .rk907-hd');
    var oldH = id('rkV918GoCtrlMap');
    if (hd && adm) {
      if (!oldH) {
        oldH = document.createElement('button'); oldH.type = 'button'; oldH.id = 'rkV918GoCtrlMap'; oldH.className = 'bell'; oldH.setAttribute('data-rkv918-entry', '1');
        oldH.setAttribute('aria-label', '전국 관제 지도 · 상황실 · CCTV 3채널 열기'); oldH.innerHTML = '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#0ea5e9"/><path d="M12 4.6l6.6 8.2h-3.7v6.4H9.1v-6.4H5.4z" fill="#fff"/></svg><i class="v918-hbdg" id="rkV918HdBdg" hidden>0</i>';
        var nb = id('rk907Notify'); if (nb && nb.parentNode === hd) hd.insertBefore(oldH, nb); else hd.appendChild(oldH);
      }
    } else if (oldH && oldH.parentNode) oldH.parentNode.removeChild(oldH);
    renderEntryBadges();
  }
  function renderEntryBadges() {
    var n = overList().length, qn = S.queue.length;
    var b = id('rkV918EntBadge'); if (b) { b.textContent = String(n); b.hidden = !(n > 0); }
    var hb = id('rkV918HdBdg'); if (hb) { hb.textContent = String(n); hb.hidden = !(n > 0); }
    var t = id('rkV918Tool'); if (t) { var w = '전국 관제 지도' + (n ? ' · ' + n + '건' : ''); if (t.textContent !== w) t.textContent = w; }
    try { H.setAttribute('data-rkv918-un', n > 0 ? '1' : '0'); } catch (e0) {}
    return { over: n, queue: qn };
  }

  /* ── 탭/헤더 ──────────────────────────────────────────────────────────── */
  function renderChrome() {
    var u = S.ui;
    qa('#rkV918Tabs [data-v918-tab]').forEach(function (b) { var on = b.getAttribute('data-v918-tab') === u.tab; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    qa('#rkV918App [data-v918-pane]').forEach(function (p) { p.hidden = p.getAttribute('data-v918-pane') !== u.tab; });
    var un = unassignedList(), over = overList();
    var unN = id('rkV918UnN'); if (unN) unN.textContent = String(un.length);
    var qN = id('rkV918QN'); if (qN) qN.textContent = String(S.queue.length);
    var al = id('rkV918Alert');
    if (al) {
      if (over.length) {
        al.hidden = false;
        var th = thresholdMin();
        al.innerHTML = '⏰ <b>미배정 ' + th + '분 경과 ' + over.length + '건</b> — 사장님(' + OWNER_TEL + ') 알림 대기열에 넣었어요 · <span>솔라피 대기중(실발송 0)</span>';
      } else al.hidden = true;
    }
    /* 탭 제목 */
    var ttl = id('rkV918Title'), sub = id('rkV918Sub');
    var names = { map: '전국 관제 지도', un: '미배정 모아보기', queue: '문자 · 자동 전화 대기열', room: '상황실 + CCTV 3채널' };
    if (ttl) ttl.textContent = names[u.tab] || '전국 관제 지도';
    if (sub) sub.textContent = u.tab === 'map' ? (u.level === 0 ? '17개 시·도' : (u.level === 1 ? (provBy(u.pcode) || {}).short + ' · 시·군·구' : ((muniBy(u.pcode, u.mcode) || {}).name || '동·읍·면'))) : (u.tab === 'un' ? un.length + '건' : (u.tab === 'queue' ? S.queue.length + '건 · 실발송 0' : 'LIVE 3채널'));
    /* crumbs */
    var cr = id('rkV918Crumbs');
    if (cr) {
      var h = '<button type="button" class="v918-cr' + (u.level === 0 && !u.focusId ? ' is-on' : '') + '" data-v918-crumb="0">전국</button>';
      if (u.level >= 1 && u.pcode) { var p = provBy(u.pcode); h += '<span>›</span><button type="button" class="v918-cr' + (u.level === 1 ? ' is-on' : '') + '" data-v918-crumb="1">' + esc(p ? p.name : '') + '</button>'; }
      if (u.level === 2 && u.mcode) { var m = muniBy(u.pcode, u.mcode); h += '<span>›</span><button type="button" class="v918-cr' + (u.level === 2 ? ' is-on' : '') + '" data-v918-crumb="2">' + esc(m ? m.name : '') + '</button>'; }
      if (u.focusId) { var fi = findItem(u.focusId); if (fi) h += '<span>›</span><button type="button" class="v918-cr is-focus" data-v918-focus="' + esc(fi.id) + '">#' + esc(fi.id) + ' 크게 보기</button>'; }
      cr.innerHTML = h;
      cr.hidden = (u.tab !== 'map');
    }
    renderEntryBadges();
  }

  /* ── 지도 렌더 ────────────────────────────────────────────────────────── */
  function pathD(rings, sx, sy) {
    var d = '';
    for (var r = 0; r < rings.length; r++) {
      var ring = rings[r];
      for (var i = 0; i < ring.length; i += 2) d += (i === 0 ? 'M' : 'L') + Math.round(sx(ring[i]) * 10) / 10 + ' ' + Math.round(sy(ring[i + 1]) * 10) / 10;
      d += 'Z';
    }
    return d;
  }
  function padBox(b, pad) { return [b[0] - pad, b[1] - pad, b[2] + pad, b[3] + pad]; }
  function mapBoxFor() {
    var u = S.ui;
    if (u.focusId) {
      var it = findItem(u.focusId); var r = it ? regionOf(it) : null;
      if (r) { var dp = it ? driverPos(it, r) : null; var x0 = r.x, y0 = r.y, x1 = r.x, y1 = r.y; if (dp) { x0 = Math.min(x0, dp.x); y0 = Math.min(y0, dp.y); x1 = Math.max(x1, dp.x); y1 = Math.max(y1, dp.y); }
        var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = Math.max(9, (x1 - x0) / 2 + 3), hh = Math.max(8, (y1 - y0) / 2 + 3); hw = Math.max(hw, hh * 0.8); return [cx - hw, cy - hh, cx + hw, cy + hh]; }
      return [40, 130, 570, 690];
    }
    if (u.level === 0) return [40, 128, 572, 692];
    if (u.level === 1) { var p = provBy(u.pcode); return padBox(p ? p.bbox : [100, 150, 500, 650], 4.5); }
    var m = muniBy(u.pcode, u.mcode); return padBox(m ? m.bbox : (provBy(u.pcode) || { bbox: [100, 150, 500, 650] }).bbox, 5);
  }
  function countByProv() {
    var map = {}; activeItems().forEach(function (it) { var r = regionOf(it); if (!r || !r.pcode) return; var c = map[r.pcode] || (map[r.pcode] = { n: 0, d: 0 }); c.n++; });
    driversWithPos().forEach(function (d) { var r = d.reg; if (r && r.pcode) { var c = map[r.pcode] || (map[r.pcode] = { n: 0, d: 0 }); c.d++; } });
    return map;
  }
  function countByMuni(pcode) {
    var map = {}; activeItems().forEach(function (it) { var r = regionOf(it); if (!r || r.pcode !== pcode || !r.mcode) return; var c = map[r.mcode] || (map[r.mcode] = { n: 0, d: 0 }); c.n++; });
    driversWithPos().forEach(function (d) { var r = d.reg; if (r && r.mcode && r.pcode === pcode) { var c = map[r.mcode] || (map[r.mcode] = { n: 0, d: 0 }); c.d++; } });
    return map;
  }
  function countBySub(mcode) {
    var map = {}; activeItems().forEach(function (it) { var r = regionOf(it); if (!r || r.mcode !== mcode || !r.sname) return; var c = map[r.sname] || (map[r.sname] = { n: 0, d: 0 }); c.n++; });
    driversWithPos().forEach(function (d) { var r = d.reg; if (r && r.mcode === mcode && r.sname) { var c = map[r.sname] || (map[r.sname] = { n: 0, d: 0 }); c.d++; } });
    return map;
  }
  function clHtml(key, label, n, d, x, y, urgent, color) {
    return '<button type="button" class="v918-cl' + (urgent ? ' is-urgent' : '') + (n ? '' : ' is-zero') + '" data-v918-cluster="' + esc(key) + '" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px;--c:' + (color || '#2563eb') + '" aria-label="' + esc(label) + ' ' + n + '건 — 눌러서 안 보기">'
      + '<b>' + n + '</b>' + (d ? '<u>🚛' + d + '</u>' : '') + '<i>' + esc(label) + '</i></button>';
  }
  function renderMap() {
    if (!S.ui.open || S.ui.tab !== 'map') return;
    var wrap = id('rkV918MapWrap'), svg = id('rkV918Svg'), pins = id('rkV918Pins'), scope = id('rkV918Scope');
    if (!wrap || !svg || !pins) return;
    var G = GEO(); if (!G) { svg.innerHTML = ''; return; }
    var W = wrap.clientWidth, Hh = wrap.clientHeight; if (W < 40 || Hh < 40) return;
    var b = mapBoxFor(); var pad = 6;
    /* 화면 비율에 맞춰 박스를 넓혀 지도를 최대한 크게 채운다(잴룩·작은 구도 꽉 차게) */
    var ar = W / Hh, _bw = Math.max(0.5, b[2] - b[0]), _bh = Math.max(0.5, b[3] - b[1]);
    if (_bw / _bh < ar) { var _nw = _bh * ar, _cx = (b[0] + b[2]) / 2; b = [_cx - _nw / 2, b[1], _cx + _nw / 2, b[3]]; }
    else if (_bw / _bh > ar) { var _nh = _bw / ar, _cy = (b[1] + b[3]) / 2; b = [b[0], _cy - _nh / 2, b[2], _cy + _nh / 2]; }
    var bw = Math.max(1, b[2] - b[0]), bh = Math.max(1, b[3] - b[1]);
    var k = Math.min((W - pad * 2) / bw, (Hh - pad * 2) / bh);
    var ox = (W - bw * k) / 2 - b[0] * k, oy = (Hh - bh * k) / 2 - b[1] * k;
    function sx(x) { return ox + x * k; } function sy(y) { return oy + y * k; }
    S.xf = { k: k, sx: sx, sy: sy, W: W, H: Hh };
    var u = S.ui, out = '', ph = '';
    try {
      if (u.focusId) {
        /* 한 건 크게 확대 */
        var it = findItem(u.focusId);
        if (it) {
          var r = regionOf(it), ty = typeOf(it);
          var m = muniBy(r.pcode, r.mcode), p = provBy(r.pcode);
          if (p) out += '<path d="' + pathD(p.polys, sx, sy) + '" fill="' + p.color + '" fill-opacity="0.10" stroke="' + p.color + '" stroke-opacity=".45" stroke-width="2" vector-effect="non-scaling-stroke" fill-rule="evenodd"></path>';
          if (m) out += '<path d="' + pathD(m.polys, sx, sy) + '" fill="' + p.color + '" fill-opacity="0.18" stroke="' + p.color + '" stroke-width="3" vector-effect="non-scaling-stroke" fill-rule="evenodd"></path>';
          /* 같은 동 주변 점 */
          var ss = subList(r.mcode), si;
          for (si = 0; si < ss.length; si++) out += '<circle cx="' + Math.round(sx(ss[si][1])) + '" cy="' + Math.round(sy(ss[si][2])) + '" r="2" fill="' + p.color + '" fill-opacity=".45"></circle>';
          var ix = sx(r.x), iy = sy(r.y);
          ph += '<span class="v918-pin is-cust is-focus" style="left:' + Math.round(ix) + 'px;top:' + Math.round(iy) + 'px;--c:' + ty.color + '" data-v918-pin="' + esc(it.id) + '"><b>' + ty.icon + '</b><i>#' + esc(it.id) + ' ' + esc(it.symptom || '출동') + '</i></span>';
          if (statusOf(it) === 'ASSIGNED') {
            var dp = driverPos(it, r), di = driverInfo(it);
            ph += '<span class="v918-pin is-drv" style="left:' + Math.round(sx(dp.x)) + 'px;top:' + Math.round(sy(dp.y)) + 'px"><b>🚛</b><i>' + esc(di.name || '기사') + '</i></span>';
            out += '<line x1="' + Math.round(sx(dp.x)) + '" y1="' + Math.round(sy(dp.y)) + '" x2="' + Math.round(ix) + '" y2="' + Math.round(iy) + '" stroke="#0c9a5b" stroke-width="2.5" stroke-dasharray="6 5" vector-effect="non-scaling-stroke"></line>';
          }
        }
      } else if (u.level === 0) {
        /* 전국 — 17개 시·도 고유 색 경계선 */
        var provs = provList().slice().sort(function (a, b2) {
          function area(p) { var bb = p.bbox; return (bb[2] - bb[0]) * (bb[3] - bb[1]); }
          return area(b2) - area(a);
        });
        var cnt = countByProv();
        provs.forEach(function (p) {
          /* v926 (219번) — 진한 원색 채우기 → 연하고 밝은 파스텔 채우기 + 깔끔한 진한 경계선(핀·숫자·라벨 가독성↑) */
          out += '<path class="v918-prov" data-v918-prov="' + p.code + '" data-pastel="1" d="' + pathD(p.polys, sx, sy) + '" fill="' + shade(p.color, 0.86) + '" fill-opacity="1" stroke="' + shade(p.color, -0.42) + '" stroke-width="2.2" vector-effect="non-scaling-stroke" stroke-linejoin="round" fill-rule="evenodd"></path>';
        });
        provs.forEach(function (p) {
          var c = cnt[p.code] || { n: 0, d: 0 };
          var OFF = { '11': [-16, 24], '31': [20, -10], '23': [-24, -2], '25': [18, 12], '29': [-3, 16], '24': [12, 6], '22': [15, -4], '21': [12, 15], '26': [20, -4], '33': [12, -12], '34': [-17, -4], '35': [-15, 4], '36': [-11, 14], '37': [12, 0], '38': [-9, 12], '32': [0, -10], '39': [0, 0] };
          var of = OFF[p.code] || [0, 0];
          var x = sx(p.cx) + of[0], y = sy(p.cy) + of[1] - 4;
          if (c.n || c.d) ph += clHtml('p:' + p.code, p.short, c.n, c.d, x, y, hasUrgentIn(function (it) { return (regionOf(it) || {}).pcode === p.code; }), p.color);
          else ph += '<span class="v918-lbl is-lg" role="button" tabindex="0" data-v918-prov="' + p.code + '" data-pname="' + esc(p.short) + '" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px">' + esc(p.short) + '</span>';
        });
      } else if (u.level === 1) {
        var p1 = provBy(u.pcode); if (!p1) { S.ui.level = 0; renderMap(); return; }
        /* 다른 시·도는 흐리게 */
        provList().forEach(function (p) {
          if (p.code === p1.code) return;
          out += '<path d="' + pathD(p.polys, sx, sy) + '" fill="#e7edf5" stroke="#cbd6e5" stroke-width="1" vector-effect="non-scaling-stroke" fill-rule="evenodd"></path>';
        });
        out += '<path d="' + pathD(p1.polys, sx, sy) + '" fill="' + p1.color + '" fill-opacity=".16" stroke="' + p1.color + '" stroke-width="4.5" vector-effect="non-scaling-stroke" stroke-linejoin="round" fill-rule="evenodd"></path>';
        var ms = muniList(p1.code), cm = countByMuni(p1.code);
        ms.forEach(function (m2) {
          var sel = m2.code === u.mcode;
          out += '<path class="v918-muni' + (sel ? ' is-sel' : '') + '" data-v918-muni="' + m2.code + '" d="' + pathD(m2.polys, sx, sy) + '" fill="' + (sel ? p1.color : '#ffffff') + '" fill-opacity="' + (sel ? '.5' : '.9') + '" stroke="' + p1.color + '" stroke-width="' + (sel ? 3.5 : 1.4) + '" vector-effect="non-scaling-stroke" stroke-linejoin="round" fill-rule="evenodd"></path>';
        });
        ms.forEach(function (m2) {
          var c = cm[m2.code] || { n: 0, d: 0 };
          var x = sx(m2.cx), y = sy(m2.cy);
          var bb = m2.bbox, area = Math.max(1, (bb[2] - bb[0]) * (bb[3] - bb[1]));
          if (c.n || c.d) ph += clHtml('m:' + m2.code, m2.name, c.n, c.d, x, y, hasUrgentIn(function (it) { return (regionOf(it) || {}).mcode === m2.code; }), p1.color);
          else if (area >= 26 || ms.length <= 26) ph += '<span class="v918-lbl" data-v918-muni="' + m2.code + '" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) + 'px">' + esc(m2.name) + '</span>';
        });
      } else if (u.level === 2) {
        var p2 = provBy(u.pcode), m3 = muniBy(u.pcode, u.mcode);
        if (!p2 || !m3) { S.ui.level = 1; renderMap(); return; }
        out += '<path d="' + pathD(m3.polys, sx, sy) + '" fill="' + p2.color + '" fill-opacity=".16" stroke="' + p2.color + '" stroke-width="4.5" vector-effect="non-scaling-stroke" stroke-linejoin="round" fill-rule="evenodd"></path>';
        var ss2 = subList(m3.code), cs = countBySub(m3.code), i2;
        for (i2 = 0; i2 < ss2.length; i2++) {
          out += '<circle cx="' + Math.round(sx(ss2[i2][1])) + '" cy="' + Math.round(sy(ss2[i2][2])) + '" r="2.1" fill="' + p2.color + '" fill-opacity=".55"></circle>';
        }
        for (i2 = 0; i2 < ss2.length; i2++) {
          var c2 = cs[ss2[i2][0]]; if (!c2) continue;
          ph += clHtml('s:' + ss2[i2][0], ss2[i2][0], c2.n, c2.d, sx(ss2[i2][1]), sy(ss2[i2][2]), hasUrgentIn(function (it) { var rr = regionOf(it); return rr.mcode === m3.code && rr.sname === ss2[i2][0]; }), p2.color);
        }
        /* 이 시·군 기사 위치 */
        driversWithPos().forEach(function (d) {
          if (!d.reg || d.reg.mcode !== m3.code) return;
          /* 클러스터에 이미 계수되므로 개별 핀은 미배정 없는 기사만 강조하지 않음(중복 0) */
        });
      }
    } catch (eR) { logErr('renderMap', eR); }
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh); svg.setAttribute('width', W); svg.setAttribute('height', Hh);
    svg.innerHTML = out;
    pins.innerHTML = ph;
    if (scope) {
      var stx = '', show = true;
      if (u.focusId) { stx = '#' + u.focusId + ' 크게 보기'; }
      else if (u.level === 0) stx = '전국 · 17개 시·도';
      else if (u.level === 1) { var pp = provBy(u.pcode); stx = (pp ? pp.name : '') + ' — 다시 누르면 전국'; }
      else { var mm = muniBy(u.pcode, u.mcode); stx = (mm ? mm.name : '') + ' — 다시 누르면 위로'; }
      scope.textContent = stx; scope.hidden = !show;
      scope.setAttribute('data-v918-scope', String(u.level));
    }
    S.mapSig = sigOfItems() + '|' + u.level + '|' + u.pcode + '|' + u.mcode + '|' + u.focusId + '|' + W + 'x' + Hh;
  }
  function hasUrgentIn(pred) { var a = activeItems(); for (var i = 0; i < a.length; i++) if (pred(a[i]) && isHot(a[i])) return true; return false; }

  function renderActive() {
    var box = id('rkV918Active'); if (!box) return;
    var arr = sortItems(activeItems());
    if (!arr.length) { box.innerHTML = '<span class="v918-active-empty">진행 중인 출동이 없어요 — 새 접수가 들어오면 바로 표시돼요</span>'; return; }
    box.innerHTML = arr.slice(0, 30).map(function (it) {
      var ty = typeOf(it), r = regionOf(it), m = Math.round(elapsedMin(it)), st = statusOf(it);
      return '<button type="button" class="v918-chip' + (isUrgent(it) ? ' is-urgent' : '') + (String(S.ui.focusId) === String(it.id) ? ' is-sel' : '') + '" data-v918-focus="' + esc(it.id) + '" style="--c:' + ty.color + '">'
        + '<i></i><b>#' + esc(it.id) + '</b> ' + esc(it.symptom || '출동') + ' · ' + esc((r.pshort || '') + ' ' + (r.mname || '')) + ' · ' + (st === 'NEW' ? '<em class="is-new">미배정</em> ' : '<em class="is-asg">배정</em> ') + m + '분</button>';
    }).join('');
  }

  function clusterList(level, key) {
    var arr = activeItems().filter(function (it) {
      var r = regionOf(it) || {};
      if (level === 0 || key.indexOf('p:') === 0) return r.pcode === key.slice(2);
      if (key.indexOf('m:') === 0) return r.mcode === key.slice(2);
      if (key.indexOf('s:') === 0) return r.mcode === S.ui.mcode && r.sname === key.slice(2);
      return false;
    });
    return sortItems(arr);
  }
  function clusterTitle(key) {
    if (key.indexOf('p:') === 0) { var p = provBy(key.slice(2)); return p ? p.name : '시·도'; }
    if (key.indexOf('m:') === 0) { var m = muniBy(S.ui.pcode, key.slice(2)); var p2 = provBy(S.ui.pcode); return (p2 ? p2.short + ' ' : '') + (m ? m.name : ''); }
    if (key.indexOf('s:') === 0) { var m2 = muniBy(S.ui.pcode, S.ui.mcode); return (m2 ? m2.name + ' ' : '') + key.slice(2); }
    return '';
  }
  function itemCardHtml(it, opts) {
    opts = opts || {};
    var ty = typeOf(it), st = statusOf(it), d = driverInfo(it), r = regionOf(it);
    var m = Math.round(elapsedMin(it)), em = elapsedMin(it) >= thresholdMin() && st === 'NEW';
    var kinds = st === 'ASSIGNED' ? ['assigned', 'arrived', 'done'] : (st === 'DONE' ? ['done'] : ['receipt']);
    var k = S.ui.kind[String(it.id)] || kinds[0];
    var h = '<article class="v918-card is-' + st.toLowerCase() + (isUrgent(it) ? ' is-urgent' : '') + '" data-v918-card="' + esc(it.id) + '" style="--c:' + ty.color + ';--tint:' + ty.tint + '">'
      + '<div class="v918-card-top"><span class="v918-type">' + ty.icon + ' ' + ty.label + '</span><b class="v918-name">#' + esc(it.id) + ' · ' + esc(it.symptom || '출동') + '</b>'
      + '<span class="v918-st is-' + st.toLowerCase() + '">' + esc(statusLabel(it)) + '</span></div>'
      + '<div class="v918-card-addr">📍 ' + esc(clean(it.addr_ko || '') || ((r.pshort || '') + ' ' + (r.mname || '') + ' ' + (r.sname || '')).trim() || '위치 정보 없음') + '</div>'
      + '<div class="v918-card-meta"><span class="v918-el' + (em ? ' is-over' : '') + '">⏱ ' + m + '분 경과' + (em ? ' ⏰' : '') + '</span>'
      + '<span>🕒 ' + esc(fmtClock(itemTime(it) || now())) + '</span>' + (it.phone ? '<span>📞 ' + esc(it.phone) + '</span>' : (it.phone_masked ? '<span>📞 ' + esc(it.phone_masked) + '</span>' : '')) + '</div>';
    if (d.name) h += '<div class="v918-card-drv">🚛 ' + esc(d.name) + ' 기사님' + (d.car || d.plate ? ' · ' + esc([d.car, d.plate].filter(Boolean).join('·')) : '') + (d.phone ? ' · ' + esc(d.phone) : '') + '</div>';
    if (opts.focus) {
      h += '<div class="v918-tpls" role="group" aria-label="문자 템플릿">' + kinds.map(function (kk) {
        var lb = kk === 'assigned' ? '출동 중' : (kk === 'arrived' ? '도착' : (kk === 'done' ? '완료' : '접수 확인'));
        return '<button type="button" class="v918-tpl' + (kk === k ? ' is-on' : '') + '" data-v918-tpl="' + kk + '" data-v918-id="' + esc(it.id) + '">' + lb + '</button>';
      }).join('') + '</div>'
        + '<div class="v918-tpltext" id="rkV918TplText">' + esc(template(it, k)) + '</div>';
    }
    h += '<div class="v918-acts">'
      + '<button type="button" class="v918-btn is-sms" data-v918-send="' + esc(it.id) + '" data-v918-kind="' + k + '" aria-label="#' + esc(it.id) + ' 고객에게 문자 보내기 — 발송 대기열">💬 문자 보내기</button>';
    if (st === 'ASSIGNED') h += '<button type="button" class="v918-btn is-next" data-v918-callnext="' + esc(it.id) + '" aria-label="#' + esc(it.id) + ' 기사 미응답 시 다음 순위 자동 전화 + 관제 문자">기사 미응답 → 다음 순위</button>';
    if (opts.focus) h += '<button type="button" class="v918-btn is-cls" data-v918-sheet-x="1">닫기</button>';
    h += '</div></article>';
    return h;
  }
  function renderSheet() {
    var sh = id('rkV918Sheet'); if (!sh) return;
    var u = S.ui;
    if (u.focusId) {
      var it = findItem(u.focusId);
      if (it) { sh.hidden = false; sh.innerHTML = itemCardHtml(it, { focus: true }); return; }
      u.focusId = '';
    }
    if (u.sheet && u.sheet.key) {
      var arr = clusterList(u.sheet.level, u.sheet.key);
      sh.hidden = false;
      sh.innerHTML = '<div class="v918-sheet-hd"><b>' + esc(clusterTitle(u.sheet.key)) + '</b><span>' + arr.length + '건 · 미배정·긴급 맨 위 → 접수 순</span><button type="button" data-v918-sheet-x="1" aria-label="목록 닫기">✕</button></div>'
        + '<div class="v918-sheet-list">' + (arr.length ? arr.map(function (x) { return itemCardHtml(x, {}); }).join('') : '<div class="v918-empty">이 지역에 진행 중인 출동이 없어요.</div>') + '</div>';
      return;
    }
    sh.hidden = true; sh.innerHTML = '';
  }
  function renderUn() {
    var hd = id('rkV918UnHd'), list = id('rkV918UnList'); if (!list) return;
    var arr = unassignedList(), over = overList(), th = thresholdMin();
    if (hd) {
      var strip = S.queue.slice(-6).reverse().map(function (r) {
        var ch = r.channel === 'call' ? '📞' : '💬';
        var kl = r.kind === 'unassigned_alert' ? '미배정 경과' : (r.kind === 'auto_call' ? '다음 순위 전화' : (r.kind === 'control_sms' ? '관제 문자' : (r.kind === 'dispatch_assigned' ? '출동 안내' : (r.kind === 'receipt' ? '접수 확인' : '문자'))));
        return '<span class="' + (r.channel === 'call' ? 'is-call' : '') + '">' + ch + ' ' + kl + ' → <b>' + esc(r.to || '') + '</b> <em>대기중</em></span>';
      }).join('');
      hd.innerHTML = '<div class="v918-unsum"><span class="is-new">미배정 <b>' + arr.length + '</b>건</span><span class="is-over' + (over.length ? ' is-on' : '') + '">⏰ ' + th + '분 경과 <b>' + over.length + '</b>건</span><span class="is-who">사장님 ' + OWNER_TEL + '</span></div>'
        + '<p class="v918-unnote">미배정 = 기사가 아직 배정되지 않은 새 접수 · ' + th + '분이 지나면 사장님께 알림 대기열로 알려드려요(실발송 0).</p>'
        + (strip ? '<div class="v918-unqtop" aria-label="문자·자동전화 대기열 요약 — 발신 ' + SENDER + '"><span class="is-from">📮 모든 발신 ' + SENDER + '</span>' + strip + '</div>' : '');
    }
    list.innerHTML = arr.length ? arr.map(function (it) { return itemCardHtml(it, {}); }).join('') : '<div class="v918-empty">지금은 미배정 출동이 없어요. 새 접수가 들어오면 이곳에 바로 떠요.</div>';
    var uq = id('rkV918UnQ');
    if (uq) {
      var last = S.queue.slice(-3).reverse();
      uq.innerHTML = '<div class="v918-qsec"><b>💬 최근 문자·전화 대기열</b><span>' + S.queue.length + '건 · 실발송 0 · 발신 ' + SENDER + '</span></div>'
        + (last.length ? last.map(function (r) {
          var ch = r.channel === 'call' ? '📞 자동 전화' : '💬 문자';
          return '<div class="v918-uqrow"><span class="v918-qch">' + ch + '</span><b>' + esc(r.to || '') + (r.toName ? ' (' + esc(r.toName) + ')' : '') + '</b><em>' + esc(r.statusText || '대기중 · 고정 IP 연동 후 자동 발송') + '</em><p>' + esc(r.text || '') + '</p></div>';
        }).join('') : '<div class="v918-empty">아직 대기열이 비어 있어요.</div>');
    }
  }
  function renderQueue() {
    var list = id('rkV918QList'); if (!list) return;
    var h = '';
    var pend = S.drafts.filter(function (d) { return !d.sent; }).slice().reverse();
    if (pend.length) {
      h += '<div class="v918-qsec"><b>자동 생성 초안 — 배차 완료 문자</b><span>' + pend.length + '건</span></div>';
      h += pend.slice(0, 12).map(function (d) {
        var it = findItem(d.itemId), ty = it ? typeOf(it) : null;
        return '<article class="v918-qcard is-draft" data-v918-q="' + esc(d.id) + '" style="--c:' + (ty ? ty.color : '#2563eb') + '">'
          + '<div class="v918-qtop"><span class="v918-qch">💬 문자 초안</span><b>#' + esc(d.itemId) + '</b><span class="v918-qst">자동 생성 · ' + esc(fmtClock(d.at)) + '</span></div>'
          + '<div class="v918-qto">고객 ' + esc(d.to || (it && it.phone) || '번호 확인 중') + ' ← ' + SENDER + '</div>'
          + '<div class="v918-qtext">' + esc(d.text) + '</div>'
          + '<div class="v918-qacts"><button type="button" class="v918-btn is-sms" data-v918-send="' + esc(d.itemId) + '" data-v918-kind="' + esc(d.kind) + '">💬 문자 보내기 (1탭 대기열)</button></div></article>';
      }).join('');
    }
    var q = S.queue.slice().reverse();
    h += '<div class="v918-qsec"><b>발송 대기열</b><span>' + q.length + '건 · 실발송 0</span></div>';
    if (!q.length) h += '<div class="v918-empty">아직 대기열이 비어 있어요. [문자 보내기]를 누르면 여기에 «대기중»으로 쌓여요.</div>';
    h += q.slice(0, 60).map(function (r) {
      var it = findItem(r.itemId), ty = it ? typeOf(it) : null;
      var ch = r.channel === 'call' ? '📞 자동 전화' : '💬 문자';
      var kl = r.kind === 'auto_call' ? '다음 순위 자동 전화' : (r.kind === 'control_sms' ? '관제 문자' : (r.kind === 'unassigned_alert' ? '미배정 3분 경과 알림' : (r.kind === 'arrived' ? '도착 안내' : (r.kind === 'done' ? '완료 안내' : (r.kind === 'receipt' ? '접수 확인' : '출동 안내')))));
      return '<article class="v918-qcard is-' + esc(r.channel) + '" data-v918-q="' + esc(r.id) + '" style="--c:' + (ty ? ty.color : (r.channel === 'call' ? '#7c3aed' : '#2563eb')) + '">'
        + '<div class="v918-qtop"><span class="v918-qch">' + ch + '</span><b>' + esc(kl) + '</b><span class="v918-qst">' + (r.rank ? r.rank + '순위 · ' : '') + esc(fmtClock(r.at)) + '</span></div>'
        + '<div class="v918-qto">' + (r.channel === 'call' ? '☎ ' : '→ ') + esc(r.to || '번호 없음') + (r.toName ? ' (' + esc(r.toName) + ')' : '') + ' · 발신 ' + esc(r.from || SENDER) + '</div>'
        + '<div class="v918-qtext">' + esc(r.text) + '</div>'
        + '<div class="v918-qstate"><i></i>' + esc(r.statusText || '대기중 · 고정 IP 연동 후 자동 발송') + '</div></article>';
    }).join('');
    list.innerHTML = h;
  }
  function renderRoom() {
    var list = id('rkV918RoomSit'), sum = id('rkV918RoomSum');
    if (list) {
      var arr = sortItems(activeItems());
      var nw = 0, asg = 0; arr.forEach(function (it) { if (statusOf(it) === 'NEW') nw++; else if (statusOf(it) === 'ASSIGNED') asg++; });
      if (sum) sum.innerHTML = '<span class="is-new">미배정 <b>' + nw + '</b></span><span class="is-asg">배정 <b>' + asg + '</b></span>';
      list.innerHTML = arr.length ? arr.map(function (it) { return itemCardHtml(it, {}); }).join('') : '<div class="v918-empty">진행 중인 출동이 없어요.</div>';
    }
    var row = id('rkV918CctvRow');
    if (row) {
      var sig = S.cctv.items.map(function (x) { return (x.name || '') + '|' + (x.stream || x.url || '') + '|' + (x.kind || ''); }).join('~') + '|' + (S.cctv.err ? 'E' : '');
      if (sig !== S.cctv.sig) {
        S.cctv.sig = sig;
        var h = '';
        for (var i = 0; i < 3; i++) {
          var it = S.cctv.items[i];
          if (it) {
            var src = esc(it.stream || it.url || '');
            var media = (it.kind === 'mp4' || it.kind === 'video' || /\.mp4|\.webm/.test(src))
              ? '<video muted autoplay playsinline preload="metadata" src="' + src + '"></video>'
              : '<img src="' + src + '" alt="CCTV ' + (i + 1) + '채널">';
            h += '<div class="v918-cctvtile" data-v918-ch="' + (i + 1) + '">' + media + '<span class="v918-cch">CH' + (i + 1) + '</span><span class="v918-clive"><i></i>LIVE</span><span class="v918-cname">' + esc(it.name || ('채널 ' + (i + 1))) + '</span></div>';
          } else {
            h += '<div class="v918-cctvtile is-wait" data-v918-ch="' + (i + 1) + '"><span class="v918-cch">CH' + (i + 1) + '</span><span class="v918-cwait">' + (S.cctv.loading ? '연결 중…' : '채널 ' + (i + 1) + ' · 연결 대기') + '</span></div>';
          }
        }
        row.innerHTML = h;
      }
      if (!S.cctv.at && !S.cctv.loading) loadCctv();
      else if (S.cctv.err && !S.cctv.loading && now() - S.cctv.at > 60000) loadCctv();
    }
  }
  function loadCctv(force) {
    if (S.cctv.loading) return;
    if (!force && S.cctv.items.length && now() - S.cctv.at < 60000) return;
    S.cctv.loading = true; S.cctv.err = false;
    var lat = 37.3343, lng = 126.864;
    try { var st = window.__rk907 && window.__rk907.state && window.__rk907.state(); } catch (e0) {}
    try {
      fetch(API + '/api/cctv?lat=' + lat + '&lng=' + lng + '&radiusKm=60&limit=3&road=hw', { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) { S.cctv.loading = false; S.cctv.at = now(); S.cctv.items = ((j && j.items) || []).slice(0, 3); S.cctv.sig = ''; renderRoom(); })
        ['catch'](function () { S.cctv.loading = false; S.cctv.err = true; S.cctv.at = now(); S.cctv.sig = ''; renderRoom(); });
    } catch (e) { S.cctv.loading = false; S.cctv.err = true; S.cctv.at = now(); }
  }

  /* ── 전체 렌더 ────────────────────────────────────────────────────────── */
  function sigOfItems() {
    var a = activeItems().map(function (it) {
      var d = driverInfo(it); var r = regionOf(it) || {};
      return it.id + ':' + statusOf(it) + ':' + (it.symptom || '') + ':' + (d.name || '') + ':' + (r.mcode || '') + ':' + (r.sname || '') + ':' + Math.round(elapsedMin(it) / 1) + ':' + (isUrgent(it) ? 1 : 0);
    });
    return a.join('|') + '||' + S.queue.length + '||' + S.drafts.filter(function (d) { return !d.sent; }).length + '||' + S.ui.kind[S.ui.focusId] + '||' + overList().length + '||' + (S.queue.length ? S.queue[S.queue.length - 1].id : '');
  }
  function renderAll(force) {
    if (!S.ui.open) return;
    renderChrome();
    var sig = sigOfItems();
    if (!force && sig === S.sig && S.ui.tab === S.lastTab) return;
    S.lastTab = S.ui.tab; S.sig = sig;
    if (S.ui.tab === 'map') { renderActive(); renderSheet(); renderMap(); }
    else if (S.ui.tab === 'un') renderUn();
    else if (S.ui.tab === 'queue') renderQueue();
    else if (S.ui.tab === 'room') { renderRoom(); }
  }

  /* ── 클릭 처리 ───────────────────────────────────────────────────────── */
  function focusItem(idv) {
    var it = findItem(idv); if (!it) return false;
    var r = regionOf(it);
    S.ui.focusId = String(idv); S.ui.sheet = null;
    if (S.ui.tab !== 'map') S.ui.tab = 'map';
    if (r && r.pcode && !S.ui.pcode) { S.ui.pcode = r.pcode; }
    if (r && r.mcode && !S.ui.mcode) { S.ui.mcode = r.mcode; }
    renderAll(true);
    return true;
  }
  function drillProvince(code) {
    if (!provBy(code)) return false;
    if (S.ui.level === 1 && S.ui.pcode === code) { S.ui.level = 0; S.ui.pcode = ''; S.ui.mcode = ''; S.ui.focusId = ''; S.ui.sheet = null; renderAll(true); return true; }
    S.ui.level = 1; S.ui.pcode = code; S.ui.mcode = ''; S.ui.focusId = ''; S.ui.sheet = null; renderAll(true); return true;
  }
  function drillMuni(mcode) {
    if (!S.ui.pcode) return false;
    var m = muniBy(S.ui.pcode, mcode); if (!m) return false;
    if (S.ui.level === 2 && S.ui.mcode === mcode) { S.ui.level = 1; S.ui.mcode = ''; S.ui.sheet = null; S.ui.focusId = ''; renderAll(true); return true; }
    S.ui.level = 2; S.ui.mcode = mcode; S.ui.focusId = ''; S.ui.sheet = null; renderAll(true); return true;
  }
  function openCluster(key) {
    var lvl = key.indexOf('p:') === 0 ? 0 : (key.indexOf('m:') === 0 ? 1 : 2);
    if (lvl === 0) return drillProvince(key.slice(2));
    if (lvl === 1) return drillMuni(key.slice(2));
    if (S.ui.sheet && S.ui.sheet.key === key) { S.ui.sheet = null; renderAll(true); return true; }
    S.ui.sheet = { type: 'cluster', level: 2, key: key }; S.ui.focusId = '';
    renderAll(true); return true;
  }
  function upLevel(to) {
    var t = Number(to);
    if (t === 0) { S.ui.level = 0; S.ui.pcode = ''; S.ui.mcode = ''; }
    else if (t === 1 && S.ui.pcode) { S.ui.level = 1; S.ui.mcode = ''; }
    S.ui.sheet = null; S.ui.focusId = ''; renderAll(true);
  }
  function onClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    /* 진입 버튼(관리자) */
    var ent = t.closest('[data-rkv918-entry]');
    if (ent) {
      e.preventDefault(); e.stopPropagation();
      /* 내 정보 안 버튼은 프로필을 먼저 닫고(뒤로가기 1칸 소비) 잠시 뒤 지도를 연다 — 히스토리 pop 에 새 겹이 먹히지 않게 */
      if (ent.id === 'rkV918AdminBtn' || ent.id === 'rkV918Tool') {
        if (ent.id === 'rkV918AdminBtn') { try { window.__rk101 && window.__rk101.close && window.__rk101.close(); } catch (eC) {} }
        setTimeout(function () { openApp(ent.id === 'rkV918Tool' && overList().length ? 'un' : 'map'); }, 200);
        return;
      }
      openApp('map'); return;
    }
    if (t.closest('#rkV918CustClose')) { e.preventDefault(); closeCustomer(); return; }
    if (!S.ui.open) return;
    if (t.closest('#rkV918Back')) { e.preventDefault(); e.stopPropagation(); var keep = onBack(); if (!keep) closeApp(false); return; }
    if (t.closest('#rkV918Refresh')) { e.preventDefault(); try { window.__rk907 && window.__rk907.refresh && window.__rk907.refresh(); } catch (e0) {} S.cctv.at = 0; renderAll(true); return; }
    var tab = t.closest('[data-v918-tab]');
    if (tab) { e.preventDefault(); S.ui.tab = tab.getAttribute('data-v918-tab'); if (S.ui.tab === 'room') loadCctv(true); renderAll(true); return; }
    var cr = t.closest('[data-v918-crumb]');
    if (cr) { e.preventDefault(); upLevel(cr.getAttribute('data-v918-crumb')); return; }
    if (t.closest('#rkV918Scope')) { e.preventDefault(); if (S.ui.focusId) { S.ui.focusId = ''; renderAll(true); } else if (S.ui.level === 2) { S.ui.level = 1; S.ui.mcode = ''; renderAll(true); } else if (S.ui.level === 1) { S.ui.level = 0; S.ui.pcode = ''; renderAll(true); } return; }
    var cl = t.closest('[data-v918-cluster]'); if (cl) { e.preventDefault(); e.stopPropagation(); openCluster(cl.getAttribute('data-v918-cluster')); return; }
    var prov = t.closest('[data-v918-prov]'); if (prov) { e.preventDefault(); drillProvince(prov.getAttribute('data-v918-prov')); return; }
    var mu = t.closest('[data-v918-muni]'); if (mu) { e.preventDefault(); drillMuni(mu.getAttribute('data-v918-muni')); return; }
    var fo = t.closest('[data-v918-focus]'); if (fo) { e.preventDefault(); e.stopPropagation(); focusItem(fo.getAttribute('data-v918-focus')); return; }
    if (t.closest('[data-v918-sheet-x]')) { e.preventDefault(); e.stopPropagation(); S.ui.focusId = ''; S.ui.sheet = null; renderAll(true); return; }
    var tp = t.closest('[data-v918-tpl]'); if (tp) { e.preventDefault(); var pid = tp.getAttribute('data-v918-id'); S.ui.kind[String(pid)] = tp.getAttribute('data-v918-tpl'); renderAll(true); return; }
    var sd = t.closest('[data-v918-send]'); if (sd) { e.preventDefault(); e.stopPropagation(); sendDraft(sd.getAttribute('data-v918-send'), sd.getAttribute('data-v918-kind'), '1tap'); return; }
    var cn = t.closest('[data-v918-callnext]'); if (cn) { e.preventDefault(); e.stopPropagation(); unanswered(cn.getAttribute('data-v918-callnext')); return; }
    /* 카드 탭 = 그 건만 크게 확대 */
    var cd = t.closest('#rkV918Sheet [data-v918-card]');
    if (cd) { e.preventDefault(); e.stopPropagation(); focusItem(cd.getAttribute('data-v918-card')); return; }
  }

  /* ── 145 고객 한 화면 지도(내 위치 + 오는 차) ──────────────────────────── */
  function openCustomer(opts) {
    opts = opts || {};
    ensureApp();
    var c = id('rkV918Cust'); if (!c) return false;
    var item = opts.item || null;
    if (!item && opts.itemId) item = findItem(opts.itemId);
    var my = opts.my || null, drv = opts.driver || null, ty = opts.type || '';
    if (item) {
      var r = regionOf(item);
      my = my || { lat: Number(item.lat) || 37.3345, lng: Number(item.lng) || 126.8636 };
      if (statusOf(item) === 'ASSIGNED' && item.driver) {
        var dp = driverPos(item, r);
        drv = drv || { x: dp.x, y: dp.y, name: driverInfo(item).name, vehicle: clean(item.driver.vehicle || ''), phone: driverInfo(item).phone };
      }
      ty = ty || typeOf(item).key; opts.symptom = opts.symptom || item.symptom || '출동';
    }
    if (!my) my = { lat: 37.3345, lng: 126.8636 };
    var w = wOf(my.lat, my.lng);
    var dw = null;
    if (drv && (drv.lat || drv.x)) { dw = (drv.x != null) ? { x: drv.x, y: drv.y } : wOf(drv.lat, drv.lng); }
    S.cust = { open: true, my: { x: w.x, y: w.y, lat: my.lat, lng: my.lng }, driver: dw ? { x: dw.x, y: dw.y, name: drv.name || '기사', vehicle: drv.vehicle || '', phone: drv.phone || '' } : null, type: ty || 'emergency', symptom: opts.symptom || '출동', plate: (drv && drv.plate) || '' };
    c.hidden = false;
    try { S.ui.custPushed = true; if (typeof window.rkHistPushFn === 'function') window.rkHistPushFn('rkv918-cust', function () { closeCustomer(true); }); } catch (e0) {}
    renderCustomer();
    return true;
  }
  function closeCustomer(byHist) {
    S.cust.open = false;
    var c = id('rkV918Cust'); if (c) c.hidden = true;
    if (!byHist) { try { if (typeof window.rkHistWithdraw === 'function') window.rkHistWithdraw('rkv918-cust'); } catch (e) {} }
  }
  function renderCustomer() {
    if (!S.cust.open) return;
    var c = id('rkV918Cust'); if (!c || c.hidden) return;
    var svg = id('rkV918CustSvg'), pins = id('rkV918CustPins');
    var W = c.clientWidth || window.innerWidth, Hh = c.clientHeight || window.innerHeight;
    var G = GEO(); var my = S.cust.my, dv = S.cust.driver;
    var pts = [{ x: my.x, y: my.y }]; if (dv) pts.push({ x: dv.x, y: dv.y });
    var x0 = Math.min.apply(null, pts.map(function (p) { return p.x; })), x1 = Math.max.apply(null, pts.map(function (p) { return p.x; }));
    var y0 = Math.min.apply(null, pts.map(function (p) { return p.y; })), y1 = Math.max.apply(null, pts.map(function (p) { return p.y; }));
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    var hw = Math.max(3.4, (x1 - x0) / 2 + 1.3), hh = Math.max(3.0, (y1 - y0) / 2 + 1.3);
    hw = Math.max(hw, hh * 0.72);
    var bw = hw * 2, bh = hh * 2, k = Math.min(W / bw, Hh / bh);
    var ox = W / 2 - cx * k, oy = Hh / 2 - cy * k;
    function sx(x) { return ox + x * k; } function sy(y) { return oy + y * k; }
    var out = '';
    if (G) {
      provList().forEach(function (p) {
        var bb = p.bbox; if (bb[2] < cx - hw - 30 || bb[0] > cx + hw + 30 || bb[3] < cy - hh - 30 || bb[1] > cy + hh + 30) return;
        out += '<path d="' + pathD(p.polys, sx, sy) + '" fill="' + p.color + '" fill-opacity=".10" stroke="' + p.color + '" stroke-opacity=".7" stroke-width="2.5" vector-effect="non-scaling-stroke" fill-rule="evenodd"></path>';
      });
      /* 같은 시·군 경계 */
      try {
        var pc = geoProv(my.x, my.y); if (pc) muniList(pc).forEach(function (m) {
          var bb = m.bbox; if (bb[2] < cx - hw - 6 || bb[0] > cx + hw + 6 || bb[3] < cy - hh - 6 || bb[1] > cy + hh + 6) return;
          out += '<path d="' + pathD(m.polys, sx, sy) + '" fill="none" stroke="#94a3b8" stroke-opacity=".5" stroke-width="1.2" vector-effect="non-scaling-stroke" stroke-dasharray="3 3"></path>';
        });
      } catch (e0) {}
    }
    var mx = sx(my.x), myy = sy(my.y);
    var ph = '<span class="v918-pin is-me" style="left:' + Math.round(mx) + 'px;top:' + Math.round(myy) + 'px"><b>●</b><i>내 위치</i></span>';
    if (dv) {
      var dx = sx(dv.x), dy = sy(dv.y);
      var ang = Math.atan2(myy - dy, mx - dx) * 180 / Math.PI;
      out += '<line x1="' + Math.round(dx) + '" y1="' + Math.round(dy) + '" x2="' + Math.round(mx) + '" y2="' + Math.round(myy) + '" stroke="#0c9a5b" stroke-width="3" stroke-dasharray="7 6" vector-effect="non-scaling-stroke"></line>';
      ph += '<span class="v918-pin is-truck" style="left:' + Math.round(dx) + 'px;top:' + Math.round(dy) + 'px;--rot:' + Math.round(ang) + 'deg"><b>🚛</b><em style="transform:rotate(' + Math.round(ang) + 'deg)">➤</em><i>' + esc(dv.name) + ' 기사님</i></span>';
    }
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + Hh); svg.setAttribute('width', W); svg.setAttribute('height', Hh);
    svg.innerHTML = out; pins.innerHTML = ph;
    var ty = TYPES[S.cust.type] || TYPES.emergency;
    var tt = id('rkV918CustTitle'); if (tt) tt.textContent = dv ? (dv.name + ' 기사님 오는 중') : (S.cust.symptom + ' · 기사 배정 중');
    var cd = id('rkV918CustCard');
    if (cd) cd.innerHTML = '<span class="v918c-type" style="--c:' + ty.color + '">' + ty.icon + ' ' + ty.label + '</span>'
      + '<b>' + esc(S.cust.symptom) + '</b>'
      + (dv ? '<span class="v918c-drv">🚛 ' + esc(dv.name) + ' 기사님' + (dv.vehicle ? ' · ' + esc(dv.vehicle) : '') + (dv.phone ? ' · ' + esc(dv.phone) : '') + '</span>' : '<span class="v918c-drv">기사님을 배정하고 있어요…</span>')
      + '<span class="v918c-note">실시간 위치 · 방향(➤)은 오는 쪽을 가리켜요</span>';
  }

  /* ── 음성/채팅 훅 ─────────────────────────────────────────────────────── */
  function tryHandle(text) {
    var raw = clean(text || ''); if (!raw) return false;
    var t = raw.replace(/^(레키야|레키|렉키야|렉키)[,]?\s*/, '');
    /* 147 — «안 잡힌 거 있어?» */
    if (/(안\s*잡힌|안잡힌|미배정|배정\s*안\s*된|아직\s*배정)/.test(t) && /(있|어때|몇|알려|보여|조회|상황|건)/.test(t) && !/(배정해|배정해줘|잡아)/.test(t)) {
      if (!isAdmin()) return false;
      try { window.__talk.addBubble('user', raw); window.__talk.addBubble('ai', askUnassigned()); } catch (e0) {}
      S.flash = 'askUnassigned'; try { window.__rkV918LastVoice = { kind: 'unassigned', text: askUnassigned(), at: now() }; } catch (e1) {}
      return true;
    }
    /* 148 — «보내» (초안·대기 중인 문자가 있을 때만) */
    if (/^(보내|보내줘|보내라|보내세요|발송|발송해|발송해줘)$/.test(t.replace(/[.!?~]/g, ''))) {
      var pend = null; for (var i = S.drafts.length - 1; i >= 0; i--) if (!S.drafts[i].sent) { pend = S.drafts[i]; break; }
      if (!pend) return false;
      var rec = sendDraft(pend.itemId, pend.kind, 'voice');
      var msg = '고객님께 출동 문자를 발송 대기열에 넣었어요 — «대기중 · 고정 IP 연동 후 자동 발송»(' + (rec && rec.to ? rec.to : '번호 확인 중') + ').';
      try { window.__talk.addBubble('user', raw); window.__talk.addBubble('ai', msg); } catch (e2) {}
      try { window.__rkV918LastVoice = { kind: 'send', text: msg, at: now(), recId: rec && rec.id }; } catch (e3) {}
      return true;
    }
    /* 관리자 — «전국 관제 지도 열어줘» */
    if (isAdmin() && /(전국\s*)?관제\s*지도|전국\s*지도|미배정\s*(목록|탭|보여)/.test(t) && /(열어|보여|켜|띄워|봐)/.test(t) && !/(꺼|닫|끄)/.test(t)) {
      openApp(/(미배정)/.test(t) ? 'un' : 'map');
      try { window.__talk.addBubble('user', raw); window.__talk.addBubble('ai', '전국 관제 지도(17개 시·도)를 열었어요. 도를 누르면 구·동까지 확대돼요.'); } catch (e4) {}
      return true;
    }
    return false;
  }
  function hookTalk() {
    if (S.hooked) return;
    var T = window.__talk;
    if (!T || typeof T.handleUserText !== 'function') return;
    if (T.handleUserText.__rkV918) { S.hooked = true; return; }
    var orig = T.handleUserText;
    var wrapped = function (text, opts) {
      try { if (tryHandle(text)) return Promise.resolve(true); } catch (e) { logErr('tryHandle', e); }
      return orig.apply(this, arguments);
    };
    wrapped.__rkV918 = 1;
    T.handleUserText = wrapped;
    S.hooked = true;
    try { window.__rkV918HandleWrapped = true; } catch (e0) {}
  }

  /* ── 틱 ──────────────────────────────────────────────────────────────── */
  function tick() {
    S.ticks++;
    try {
      if (!S.hooked) hookTalk();
      if (!S.bubbleOb) installBubbleObserver();
      try { callTick(); } catch (eC) { logErr('callTick', eC); }
      try { if (scanDrafts()) { /* 새 초안 */ } } catch (eD) { logErr('drafts', eD); }
      try { scanUnassigned(); } catch (eU) { logErr('unassigned', eU); }
      try { ensureEntries(); } catch (eE) { logErr('entries', eE); }
      if (S.ui.open) {
        if (!isAdmin()) { closeApp(false); }
        else {
          renderAll(false);
          if (S.ui.tab === 'map') {
            var wr = id('rkV918MapWrap');
            if (wr) { var ws = wr.clientWidth + 'x' + wr.clientHeight; if (ws !== S.wrapSize) { S.wrapSize = ws; renderMap(); } }
          }
        }
      }
      if (S.cust.open) renderCustomer();
    } catch (e) { logErr('tick', e); }
  }

  function init() {
    ensureApp();
    hookTalk();
    installBubbleObserver();
    try { restoreCalls(); } catch (e0) {}
    document.addEventListener('click', onClick, true);
    try { window.addEventListener('resize', function () { if (S.ui.open) { S.mapSig = ''; renderAll(true); } if (S.cust.open) renderCustomer(); }); } catch (e2) {}
    try { setInterval(tick, 320); } catch (e3) {}
    tick();
    setTimeout(tick, 600); setTimeout(tick, 1500); setTimeout(function () { try { restoreCalls(); } catch (e4) {} }, 2500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  /* ── 검증 API ────────────────────────────────────────────────────────── */
  window.__rkV918 = {
    ver: V,
    open: openApp, close: function () { closeApp(false); return true; }, back: function () { return onBack(); },
    drillProvince: drillProvince, drillMuni: drillMuni, up: function (to) { upLevel(to); return true; },
    focus: focusItem, cluster: openCluster,
    sendDraft: sendDraft, unanswered: unanswered, template: template, askUnassigned: askUnassigned,
    queue: function () { return S.queue.slice(); }, drafts: function () { return S.drafts.slice(); },
    clearQueue: function () { S.queue = []; saveQueue(); renderAll(true); return true; },
    setThresholdMin: setThresholdMin, resetAlerts: resetAlerts, resetAll: resetAll,
    openCustomer: openCustomer, closeCustomer: function () { closeCustomer(false); return true; },
    customerState: function () { return { open: !!S.cust.open, my: S.cust.my, driver: S.cust.driver, type: S.cust.type, symptom: S.cust.symptom }; },
    tryHandle: tryHandle,
    call: { simStart: simCallStart, simUtter: simUtter, simEnd: simCallEnd, simDemo: simDemo, reset: resetCallSim },
    geo: function () { var g = GEO(); return { ok: !!g, provinces: provList().length, munis: g ? Object.keys(g.munis).reduce(function (a, k) { return a + g.munis[k].length; }, 0) : 0, subs: g ? Object.keys(g.subs).reduce(function (a, k) { return a + g.subs[k].length; }, 0) : 0 }; },
    state: function () {
      var u = S.ui, G = GEO();
      var clusters = qa('#rkV918Pins .v918-cl').map(function (b) { return { key: b.getAttribute('data-v918-cluster'), n: Number((q('b', b) || {}).textContent || 0), label: clean((q('i', b) || {}).textContent || '') }; });
      var un = unassignedList(), over = overList();
      var p1 = u.pcode ? provBy(u.pcode) : null, m1 = u.mcode ? muniBy(u.pcode, u.mcode) : null;
      var sheetEl = id('rkV918Sheet');
      return {
        ver: V, open: u.open, tab: u.tab, level: u.level, pcode: u.pcode, pname: p1 ? p1.name : '', mcode: u.mcode, mname: m1 ? m1.name : '',
        focusId: u.focusId, sheet: u.sheet ? { key: u.sheet.key, title: clusterTitle(u.sheet.key), ids: clusterList(u.sheet.level, u.sheet.key).map(function (x) { return String(x.id); }) } : null,
        sheetOpen: !!(sheetEl && !sheetEl.hidden), sheetText: clean(sheetEl ? sheetEl.textContent : '').slice(0, 520),
        clusters: clusters, active: activeItems().length, total: allItems().length,
        geo: { provinces: provList().length, provPaths: qa('#rkV918Svg .v918-prov').length, muniPaths: qa('#rkV918Svg .v918-muni').length, subs: G ? 0 : 0 },
        provinceColors: provList().map(function (p) { return { code: p.code, short: p.short, color: p.color }; }),
        types: TYPE_ORDER.map(function (k) { return { key: k, label: TYPES[k].label, color: TYPES[k].color, n: activeItems().filter(function (it) { return typeOf(it).key === k; }).length }; }),
        drivers: driversWithPos().map(function (d) { return { name: d.name, x: Math.round(d.x), y: Math.round(d.y), pcode: d.reg.pcode, mcode: d.reg.mcode }; }),
        activeChips: qa('#rkV918Active [data-v918-focus]').map(function (b) { return { id: b.getAttribute('data-v918-focus'), text: clean(b.textContent), urgent: b.classList.contains('is-urgent') }; }),
        crumb: clean((id('rkV918Crumbs') || {}).textContent || ''),
        unassigned: { n: un.length, over: over.length, thresholdMin: thresholdMin(), list: un.map(function (it) { var r = regionOf(it); return { id: String(it.id), region: (r.pshort || '') + ' ' + (r.mname || '') + ' ' + (r.sname || ''), type: typeOf(it).label, min: Math.round(elapsedMin(it)), over: elapsedMin(it) >= thresholdMin() }; }) },
        alert: { hidden: !!(id('rkV918Alert') || {}).hidden, text: clean((id('rkV918Alert') || {}).textContent || ''), badge: Number((id('rkV918EntBadge') || {}).textContent || 0), alerted: Object.keys(S.alerted).length },
        queue: S.queue.map(function (r) { return { id: r.id, channel: r.channel, kind: r.kind, to: r.to, toName: r.toName, from: r.from, text: r.text, status: r.status, statusText: r.statusText, itemId: r.itemId, rank: r.rank || 0, via: r.via }; }),
        drafts: S.drafts.map(function (d) { return { id: d.id, itemId: d.itemId, kind: d.kind, to: d.to, text: d.text, sent: !!d.sent }; }),
        room: { cctvTiles: qa('#rkV918CctvRow .v918-cctvtile').length, cctvMedia: qa('#rkV918CctvRow video, #rkV918CctvRow img').length, sitCards: qa('#rkV918RoomSit .v918-card').length, cctvNames: S.cctv.items.map(function (x) { return x.name || ''; }), err: !!S.cctv.err },
        call: { active: S.call.active, sim: S.call.sim, sessions: S.calls.length, restoredGroups: S.call.restored, last: S.calls.length ? { id: S.calls[S.calls.length - 1].id, n: S.calls[S.calls.length - 1].items.length, startedAt: S.calls[S.calls.length - 1].startedAt } : null },
        customer: { open: !!S.cust.open, driver: S.cust.driver, type: S.cust.type },
        admin: isAdmin(), entries: { adminBtn: !!id('rkV918AdminBtn'), tool: !!id('rkV918Tool'), ctrlBtn: !!id('rkV918GoCtrlMap') },
        lastVoice: window.__rkV918LastVoice || null, errors: S.errs.slice(-6), ticks: S.ticks
      };
    },
    ui: function () { return { open: S.ui.open, tab: S.ui.tab, level: S.ui.level, pcode: S.ui.pcode, mcode: S.ui.mcode, focusId: S.ui.focusId }; }
  };
})();
