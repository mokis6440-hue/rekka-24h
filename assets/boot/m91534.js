/* m91534 — index.html L91534 에서 분리 (v621) */
(function () {
  'use strict';
  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function won(n) {
    var v = Math.round(Number(n || 0));
    if (!isFinite(v)) v = 0;
    return v.toLocaleString('ko-KR');
  }

  /* ══════════════════════════════════════════════════════════════
     ① 투명 유리 미니 자막 탭
     ══════════════════════════════════════════════════════════════ */
  function vmLive() {
    var live = false;
    try { live = !!window.rkRtActive; } catch (e0) {}
    if (!live) { try { live = !!window.rkHfOn; } catch (e1) {} }
    return live;
  }
  function vmMicMuted() {
    var muted = false;
    try {
      if (window.rkRtStream && window.rkRtStream.getAudioTracks) {
        var t = window.rkRtStream.getAudioTracks()[0];
        if (t) muted = (t.enabled === false);
      }
    } catch (e) { muted = false; }
    return muted;
  }
  function vmPaint() {
    var el = $('rk-vmini'), b = $('rk-vmini-mic'), st = $('rk-vmini-st');
    var live = vmLive(), muted = vmMicMuted();
    if (el) { el.classList.toggle('live', live); el.classList.toggle('muted', !live || muted); }
    if (b) {
      b.classList.toggle('muted', !live || muted);
      b.setAttribute('aria-pressed', (!live || muted) ? 'false' : 'true');
      b.setAttribute('aria-label', (!live || muted) ? '마이크 켜기' : '마이크 끄기');
    }
    if (st) st.textContent = !live ? '대화가 멈췄어요' : (muted ? '마이크 꺼짐' : '듣고 있어요');
  }
  function vmText(tx) {
    var e = $('rk-vmini-tx');
    if (!e || tx == null || tx === '') return;
    var s = String(tx).replace(/\s+/g, ' ').trim();
    if (s.length > 150) s = s.slice(0, 150) + '…';
    e.textContent = s;
  }
  var vmHideT = 0;
  /* 입력칸(#ask-box) 바로 위에 붙인다 — 화면 크기·키보드에 따라 달라지므로 매번 잰다 */
  function vmLift() {
    var el = $('rk-vmini');
    if (!el) return;
    var ask = $('ask-box'), h = 0;
    try {
      var r = ask ? ask.getBoundingClientRect() : null;
      if (r && r.height > 0 && r.top < window.innerHeight) h = window.innerHeight - r.top;
    } catch (e0) { h = 0; }
    el.style.bottom = h > 0 ? Math.round(h + 8) + 'px' : 'calc(env(safe-area-inset-bottom, 0px) + 84px)';
  }
  function vmShow(tx) {
    var el = $('rk-vmini');
    if (!el) return;
    try { clearTimeout(vmHideT); } catch (e0) {}
    el.hidden = false;
    try { document.body.classList.add('rk-vmini-on'); } catch (e2) {}
    vmLift();
    try {
      requestAnimationFrame(function () { el.classList.add('on'); vmLift(); });
    } catch (e1) { el.classList.add('on'); }
    vmText(tx);
    vmPaint();
  }
  try {
    window.addEventListener('resize', function () { if (window.rkVsMiniLift) window.rkVsMiniLift(); });
  } catch (eWs) {}
  window.rkVsMiniLift = vmLift;
  /* 떠 있는 동안 마이크 상태를 가끔 맞춘다(연결이 끊기거나 다시 붙을 때) */
  try {
    setInterval(function () {
      var el = $('rk-vmini');
      if (el && !el.hidden && el.classList.contains('on')) vmPaint();
    }, 1500);
  } catch (eIv) {}
  function vmHide() {
    var el = $('rk-vmini');
    try { document.body.classList.remove('rk-vmini-on'); } catch (e0) {}
    if (!el) return;
    el.classList.remove('on');
    try {
      clearTimeout(vmHideT);
      vmHideT = setTimeout(function () { if (el && !el.classList.contains('on')) el.hidden = true; }, 240);
    } catch (e1) { el.hidden = true; }
  }
  window.rkVsMiniShow = vmShow;
  window.rkVsMiniHide = vmHide;
  window.rkVsMiniPaint = vmPaint;
  /* 대화방을 접을 때(최소화) — 말이 살아 있으면 유리 탭을 남긴다 */
  window.rkVsMiniAuto = function () {
    if (vmLive()) vmShow(vmTextNow() || '말로 이어서 물어보세요');
    else vmHide();
  };
  function vmTextNow() {
    var e = $('rk-vmini-tx');
    var t = e ? String(e.textContent || '').trim() : '';
    return (t && t !== '말로 이어서 물어보세요') ? t : '';
  }
  /* 자막이 흐를 때마다 유리 탭에 그대로 옮긴다 */
  window.rkVsMiniFeed = function (kind, text) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!s) return;
    var el = $('rk-vmini');
    if (!el || el.hidden) return;
    vmText(s);
    vmPaint();
  };
  window.rkVsMiniMic = function () {
    if (!vmLive()) {
      vmHide();
      try { if (window.rkVsOpen) rkVsOpen(); } catch (e0) {}
      try { if (window.rkRtStart) rkRtStart(); } catch (e1) {}
      return false;
    }
    var muted = false;
    try {
      if (window.rkRtStream && window.rkRtStream.getAudioTracks) {
        var t = window.rkRtStream.getAudioTracks()[0];
        if (t) { t.enabled = !t.enabled; muted = (t.enabled === false); }
      }
    } catch (e2) {}
    vmPaint();
    vmText(muted ? '마이크를 껐어요 — 다시 누르면 듣습니다' : '다시 듣고 있어요');
    return false;
  };
  window.rkVsMiniBack = function () {
    vmHide();
    try { if (window.rkVsOpen) rkVsOpen(); } catch (e0) {}
    return false;
  };
  /* "메시지 창 보여줘" — 큰 대화방을 접고 결과(#v-log)를 보여 준다 */
  window.rkShowMsgWin = function (quiet) {
    var wasLive = vmLive();
    try { if (window.rkVsMin) rkVsMin(); } catch (e0) {}
    try { if (typeof rkEnterChat === 'function') rkEnterChat(); } catch (e1) {}
    try { var log = $('v-log'); if (log) log.scrollTop = log.scrollHeight; } catch (e2) {}
    setTimeout(function () {
      try { var l2 = $('v-log'); if (l2) l2.scrollTop = l2.scrollHeight; } catch (e3) {}
    }, 220);
    if (wasLive) vmShow('메시지 창에서 결과를 보여 드리고 있어요 — 말로 이어서 물어보세요');
    if (!quiet) { try { setToast('메시지 창을 열었어요 — 결과는 여기에서 보세요.'); } catch (e4) {} }
    return false;
  };
  /* 네이버·유튜브·지도·검색을 여는 순간 — 큰 틀 대신 유리 탭만 */
  window.rkVsMiniForSite = function (label) {
    if (!vmLive()) return;
    vmShow((label ? ('레키: ' + label + ' 화면을 열었어요. ') : '') + '말로 이어서 물어보세요');
  };
  /* "메시지 창 보여줘 · 검색 결과 보여줘 · 화면 내려줘" 류의 말 */
  var RE_WIN1 = /(메시지|메세지|메시|채팅|대화|검색\s*결과|검색결과|결과)\s*(?:창|화면|칸)?\s*(?:으로|에|좀|을|를|은|는|이)?\s*(?:보여|띄워|열어|펼쳐|내려|전환)/;
  var RE_WIN2 = /(?:화면|창)\s*(?:좀|을|를)?\s*(?:내려|접어|보여|전환)/;
  var RE_WIN3 = /(?:보여\s*줘야지|보여야지)\s*(?:메시지|메세지|메시|채팅|대화)/;
  window.rkVsWinCmd = function (t) {
    var s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
    if (!s || s.length > 40) return false;
    if (/(닫아|꺼|종료|그만|나가|홈|처음|첫화면)/.test(s)) return false;
    if (!(RE_WIN1.test(s) || RE_WIN2.test(s) || RE_WIN3.test(s))) return false;
    try { if (typeof addBub === 'function') { rkEnterChat(); addBub('me', s); } } catch (e0) {}
    window.rkShowMsgWin(true);
    try {
      addBub('ai', '메시지 창으로 내려 드렸어요.\n네이버·유튜브·지도 결과는 이 화면에서 그대로 보시고, 아래 유리 탭에 대고 “다음 영상”·“닫아 줘”처럼 계속 말씀하시면 됩니다.');
    } catch (e1) {}
    try { rkPendSay('메시지 창에서 보여 드리고 있어요. 말로 이어서 물어보세요.'); } catch (e2) {}
    return true;
  };

  /* ══════════════════════════════════════════════════════════════
     ② 관리자 — 라이드·쿠팡 청구·견적서
     ══════════════════════════════════════════════════════════════ */
  var LS_R = 'rk_inv_rates_v1', LS_E = 'rk_inv_entries_v1';

  /* 미니앱 「렉카연대 청구·견적서」·「라이드 출동내역」의 회원 명부(실제 25건에서 확인) */
  var DEF_MEMBERS = [
    { name: '김성균', cars: '95주2713' },
    { name: '최종화', cars: '82가0291' },
    { name: '박상민', cars: '95부1373' },
    { name: '장기해', cars: '경기88바8190' },
    { name: '정경섭', cars: '94두6528,서울81배8091,95주2733,82가0261' },
    { name: '김영민', cars: '서울90바7087,경기88바8195' },
    { name: '이제수', cars: '94두6381,인천85자3018' },
    { name: '이광렬', cars: '87모1520' },
    { name: '김민주', cars: '87모1636' },
    { name: '전승우', cars: '95주2733' },
    { name: '신훈철', cars: '94두6390,87고8139' },
    { name: '설동철', cars: '경기88바8210' },
    { name: '홍영주', cars: '95주2712' },
    { name: '홍규화', cars: '94두6528' },
    { name: '서동진', cars: '89보1317,인천85자3018' },
    { name: '지준명', cars: '인천85자3018' },
    { name: '이기채', cars: '광주82바3764' },
    { name: '공규남', cars: '' },
    { name: '권청우', cars: '82가0293' }
  ];

  function defRates() {
    var m = [];
    for (var i = 0; i < DEF_MEMBERS.length; i++) {
      m.push({ name: DEF_MEMBERS[i].name, cars: DEF_MEMBERS[i].cars, bank: '', acct: '', holder: '', rate: 100 });
    }
    return {
      sec: {
        '1': { base: 120000, km: 3000 },
        '2': { base: 145000, km: 3000 },
        '3': { base: 170000, km: 3000 },
        '4': { base: 200000, km: 5000 },
        '5': { base: 250000, km: 5000 }
      },
      callBase: 50000,
      tireBase: 30000,
      emptyKm: 3000,
      freeKm: 10,
      loadTon: 30000,
      surTow: 30000,
      surCall: 10000,
      taxPct: 5,
      roundWon: 10000,
      q: {
        /* 긴출·타이어는 실제 청구서 공급가(현장출동 + 작업)에서 그대로 가져왔다.
           94두6528 주간 110,000 → 청구 100,000 / 심야 143,000 → 청구 130,000,
           서울81배8091 65,000 → 야간 84,500 → 청구 80,000. */
        service: 110000,
        tire: 65000,
        /* 견인·구난은 회원지급 + 마진으로 제안한다(최근 견인 6건에서 확인한 평균 마진 35만).
           실제 청구액이 다르면 작성 화면의 [청구 공급가(직접)]에 넣으면 그 값으로 계산한다. */
        margin: 350000,
        farFrom: 100,
        farKm: 6500,
        night: 30,
        holiday: 30,
        rain: 30,
        snow: 30,
        highway: 10,
        special: 30,
        max: 60,
        vat: 10,
        rideOff: 10
      },
      members: m
    };
  }
  var RATES = null, ENTRIES = null;
  /* v596 — 이 기기에서 지운 서버 건 표시. 지운 직후 서버 목록을 당겨도 다시 살아나지 않게 한다. */
  var LS_DEL = 'rk_inv_deleted_v1';
  var INV_DEL = null;
  function loadDeleted() {
    if (INV_DEL) return INV_DEL;
    try { INV_DEL = JSON.parse(localStorage.getItem(LS_DEL) || '{}') || {}; } catch (e) { INV_DEL = {}; }
    return INV_DEL;
  }
  function saveDeleted() { try { localStorage.setItem(LS_DEL, JSON.stringify(INV_DEL || {})); } catch (e0) {} }
  function loadRates() {
    if (RATES) return RATES;
    var d = defRates();
    try {
      var raw = localStorage.getItem(LS_R);
      if (raw) {
        var o = JSON.parse(raw) || {};
        if (o.sec && o.sec['5']) { d.sec = o.sec; }
        ['callBase', 'tireBase', 'emptyKm', 'freeKm', 'loadTon', 'surTow', 'surCall', 'taxPct', 'roundWon'].forEach(function (k) {
          if (typeof o[k] === 'number' && isFinite(o[k])) d[k] = o[k];
        });
        if (o.q && o.q.sec) { for (var qk in d.q) { if (o.q[qk] !== undefined) d.q[qk] = o.q[qk]; } d.q.sec = o.q.sec; }
        if (o.members && o.members.length) d.members = o.members;
      }
    } catch (e0) {}
    RATES = d;
    return RATES;
  }
  function saveRates(r) {
    RATES = r;
    try { localStorage.setItem(LS_R, JSON.stringify(r)); } catch (e0) {}
  }
  function loadEntries() {
    if (ENTRIES) return ENTRIES;
    try { ENTRIES = JSON.parse(localStorage.getItem(LS_E) || '[]') || []; } catch (e0) { ENTRIES = []; }
    if (!(ENTRIES instanceof Array)) ENTRIES = [];
    return ENTRIES;
  }
  function persist() {
    try { localStorage.setItem(LS_E, JSON.stringify(ENTRIES || [])); } catch (e0) {}
  }
  function newId() { return 'IV' + Date.now().toString(36) + Math.floor(Math.random() * 900 + 100); }

  /* ══════════════════════════════════════════════════════════════════════
     v596(#87466) — 24시 앱 [라이드청구] ↔ 서버(렉카연대 fleet Worker) ↔ 미니앱 두 곳 동기화
     · 저장·수정·삭제할 때마다 서버 KV 에도 같은 건을 올린다(POST /api/inv/save·delete).
     · [라이드청구]를 열 때 서버 목록을 당겨(GET /api/inv/list) 같은 id·같은 차량·같은 날짜는
       중복으로 만들지 않고 최신 값만 채워 넣는다. 서버에 아직 없는 예전 건은 한 번 올려 둔다.
     · 미니앱 「렉카연대 청구·견적서」(33e3ba67) · 「라이드 출동내역」(3f3fc292)의 백엔드가
       같은 주소를 당겨 가 자기 장부와 병합한다.
     ══════════════════════════════════════════════════════════════════════ */
  var INV_SRV = 'https://rekka-fleet.mokis6440.workers.dev';
  var INV_SYNC = { busy: 0, at: 0, added: 0, upd: 0, err: '' };
  function invSrvKey() { try { return admKey() || '4984'; } catch (e) { return '4984'; } }
  function invPack(e) {
    return {
      id: e.id, plate: e.plate, date: e.date, time: e.time, from: e.from, to: e.to,
      work: e.work, tons: e.tons, sec: e.sec,
      /* v599 — 12월 장부 건은 km 를 보내지 않는다(미니앱이 메모 뒤에 ' | 87km'를 덧붙여 장부 메모가 바뀌기 때문).
         거리는 이 앱이 LED 값으로 들고 있어 화면·견적서에는 그대로 나온다. */
      km: /^D25-/.test(String(e.id || '')) ? '' : e.km,
      empty: e.empty, load: e.load,
      toll: e.toll, etc: e.etc, member: e.member, memberRate: e.memberRate,
      supply: e.supply, supplyAuto: e.supplyAuto, vat: e.vat, total: e.total,
      ride: e.ride, tax: e.tax, payout: e.payout, net: e.net,
      memo: e.memo, estNo: e.estNo, createdAt: e.createdAt, updatedAt: e.updatedAt,
      /* v599 — 선결재 상태도 서버에 함께 남긴다(다른 기기에서 열어도 그대로)
         v606 — 언제 바꿨는지(prepaidAt)도 같이 — 앱·미니앱이 어느 쪽이 새 값인지 이 칸으로만 견준다 */
      prepaid: e.prepaid ? 1 : 0, prepaidDate: e.prepaidDate || '', prepaidAt: e.prepaidAt || '', ledger: e.ledger ? 1 : 0
    };
  }
  /* 한 건 올리기 — 실패해도 화면 저장은 그대로 둔다(다음에 열 때 다시 올린다) */
  function invPush(ent, cb) {
    if (!ent || !ent.id) { if (cb) cb(false, null); return; }
    var body = JSON.stringify({ key: invSrvKey(), item: invPack(ent) });
    fetch(INV_SRV + '/api/inv/save', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body
    }).then(function (r) { return r.json(); }).then(function (d) {
      if (d && d.ok) {
        var st = (d.item && d.item.saved_at) || '';
        ent.syncedAt = st || new Date().toISOString();
        INV_SYNC.at = Date.now();
        INV_SYNC.err = '';
        try { persist(); } catch (e0) {}
        if (cb) cb(true, d);
      } else if (cb) cb(false, d);
    })['catch'](function () { if (cb) cb(false, null); });
  }
  /* v606 — 선결재만 서버에 바로 알린다(/api/inv/prepay).
     장부(D25-xx) 건은 updatedAt 이 날짜뿐이라 /api/inv/save 로 통째 보내면 '옛 값'으로 걸러져
     선결재가 서버에 안 남았다(사장님이 12/14에 겪은 그 문제). 이 길은 선결재 세 칸만 고친다. */
  function invPrepay(id, on, date, at, cb) {
    if (!id) { if (cb) cb(false); return; }
    fetch(INV_SRV + '/api/inv/prepay', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: invSrvKey(), id: String(id), prepaid: on ? 1 : 0, date: date || '', at: at || new Date().toISOString() })
    }).then(function (r) { return r.json(); }).then(function (d) { if (cb) cb(!!(d && d.ok), d); })
      ['catch'](function () { if (cb) cb(false); });
  }
  function invDelete(id, cb) {
    if (!id) return;
    fetch(INV_SRV + '/api/inv/delete', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: invSrvKey(), id: id })
    }).then(function (r) { return r.json(); }).then(function (d) { if (cb) cb(!!(d && d.ok)); })
      ['catch'](function () { if (cb) cb(false); });
  }
  /* 서버 건 → 앱 건 */
  /* v607 — 공급가만 있고 부가세·합계가 0 으로 저장된 건을 10% 기준으로 되살린다(합계 0원 방지) */
  function invMoney(supply, vat, total) {
    var ch = Number(supply || 0), v = Number(vat || 0), t = Number(total || 0);
    if (ch > 0 && (v <= 0 || t <= 0)) { v = Math.round(ch * 0.1); t = ch + v; }
    return { vat: v, total: t };
  }
  function invFromServer(sv) {
    sv = sv || {};
    var _m = invMoney(sv.supply, sv.vat, sv.total);
    return {
      id: String(sv.id || ''), plate: String(sv.plate || ''), date: String(sv.date || ''),
      time: String(sv.time || ''), from: String(sv.from || ''), to: String(sv.to || ''),
      work: String(sv.work || '견인'), tons: String(sv.tons || ''), sec: String(sv.sec || ''),
      km: String(sv.km || ''), empty: String(sv.empty || ''), load: String(sv.load || ''),
      toll: String(sv.toll || ''), etc: String(sv.etc || ''),
      member: String(sv.member || ''), memberRate: 100,
      supplyOver: '', supply: Number(sv.supply || 0), supplyAuto: Number(sv.supplyAuto || sv.supply || 0),
      vat: _m.vat, total: _m.total, ride: Number(sv.ride || 0),
      tax: Number(sv.tax || 0), payout: Number(sv.payout || 0), net: Number(sv.net || 0),
      pLines: [], qLines: [], memo: String(sv.memo || ''), estNo: String(sv.estNo || ''), photo: '',
      createdAt: String(sv.createdAt || sv.updatedAt || ''), updatedAt: String(sv.updatedAt || ''),
      prepaid: !!sv.prepaid, prepaidDate: String(sv.prepaidDate || ''),
      prepaidAt: String(sv.prepaidAt || ''),
      syncedAt: String(sv.saved_at || ''), fromServer: 1
    };
  }
  /* 같은 차량 · 같은 날 · 같은 작업이 이미 있는지(앱이 계산한 예전 건과 중복 방지) */
  function invSameJob(a, sv) {
    var p = String(sv.plate || '').replace(/\s/g, ''), d = String(sv.date || ''), w = String(sv.work || '');
    if (!p || !d) return null;
    for (var i = 0; i < a.length; i++) {
      var e = a[i];
      if (String(e.plate || '').replace(/\s/g, '') !== p) continue;
      if (String(e.date || '') !== d) continue;
      if (w && String(e.work || '') && String(e.work || '') !== w) continue;
      return e;
    }
    return null;
  }
  /* 서버 목록을 앱 장부에 병합 — 지우지 않고 더하고, 같은 건은 더 새로운 값만 반영 */
  function invMergeServer(items) {
    var a = loadEntries(), look = allEntries(), byId = {}, i;
    for (i = 0; i < a.length; i++) byId[a[i].id] = a[i];
    var added = 0, upd = 0;
    var DEL = loadDeleted();
    for (i = 0; i < items.length; i++) {
      var sv = items[i] || {};
      if (!sv.id) continue;
      /* 이 기기에서 지운 건은 서버가 아직 목록에 들고 있어도 다시 넣지 않는다(최신 저장이면 다시 살린다) */
      if (DEL[sv.id] && String(DEL[sv.id]) >= String(sv.updatedAt || '')) continue;
      /* v599 — 12월 장부 25건(D25-xx)은 앱 장부에 또 만들지 않고, 서버의 선결재 상태만 받아 온다 */
      if (/^D25-[0-9]+$/.test(String(sv.id))) {
        var ppo = loadPp(), cur = ppo[sv.id] || null;
        /* v606 — 선결재는 '언제 바꿨나'(prepaidAt)로만 견준다. 없으면 옛 기록이라 화면 값을 지킨다. */
        var svAt = String(sv.prepaidAt || '');
        if (svAt && (sv.prepaid !== undefined && sv.prepaid !== null) && (!cur || svAt > String(cur.at || ''))) {
          ppo[sv.id] = { p: sv.prepaid ? 1 : 0, d: String(sv.prepaidDate || ''), at: svAt };
          savePp();
        }
        continue;
      }
      var hit = byId[sv.id] || invSameJob(look, sv);
      if (hit) {
        var newer = String(sv.updatedAt || '') > String(hit.updatedAt || '');
        if (newer) {
          hit.plate = String(sv.plate || hit.plate); hit.date = String(sv.date || hit.date);
          hit.time = String(sv.time || hit.time); hit.from = String(sv.from || hit.from);
          hit.to = String(sv.to || hit.to); hit.work = String(sv.work || hit.work);
          hit.tons = String(sv.tons || hit.tons); hit.sec = String(sv.sec || hit.sec);
          hit.km = String(sv.km || hit.km); hit.member = String(sv.member || hit.member);
          hit.supply = Number(sv.supply || hit.supply); hit.vat = Number(sv.vat || hit.vat);
          hit.total = Number(sv.total || hit.total); hit.ride = Number(sv.ride || hit.ride);
          hit.tax = Number(sv.tax || hit.tax); hit.payout = Number(sv.payout || hit.payout);
          hit.net = Number(sv.net || hit.net); hit.memo = String(sv.memo || hit.memo);
          hit.updatedAt = String(sv.updatedAt || hit.updatedAt);
          upd++;
        }
        hit.syncedAt = String(sv.saved_at || hit.syncedAt || '');
        /* v606 — 앱에서 만든 건도 선결재가 서버 쪽이 더 새로우면 그 값을 따른다 */
        if (String(sv.prepaidAt || '') && (!hit.prepaidAt || String(sv.prepaidAt) > String(hit.prepaidAt))) {
          hit.prepaid = !!sv.prepaid;
          hit.prepaidDate = String(sv.prepaidDate || '');
          hit.prepaidAt = String(sv.prepaidAt || '');
          upd++;
        }
        byId[sv.id] = hit;
        continue;
      }
      var ent = invFromServer(sv);
      a.push(ent); byId[ent.id] = ent; added++;
    }
    if (added || upd) {
      a.sort(function (x, y) { return String(y.updatedAt || '').localeCompare(String(x.updatedAt || '')); });
      ENTRIES = a;
      persist();
    }
    return { added: added, upd: upd };
  }
  /* 서버에서 당기기 */
  function invPull(cb) {
    if (INV_SYNC.busy) { if (cb) cb(false, 0, 0); return; }
    INV_SYNC.busy = 1;
    fetch(INV_SRV + '/api/inv/list?key=' + encodeURIComponent(invSrvKey()), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        INV_SYNC.busy = 0;
        INV_SYNC.at = Date.now();
        if (!d || !d.ok) { INV_SYNC.err = (d && d.error) || 'error'; if (cb) cb(false, 0, 0); return; }
        INV_SYNC.err = '';
        var res = invMergeServer(d.items || []);
        INV_SYNC.added = res.added; INV_SYNC.upd = res.upd;
        if (cb) cb(true, res.added, res.upd);
      })['catch'](function () {
        INV_SYNC.busy = 0; INV_SYNC.err = 'network';
        if (cb) cb(false, 0, 0);
      });
  }
  window.rkInvPull = invPull;
  window.adiSyncNow = function () {
    try { setToast('서버에서 최신 청구 건을 받는 중…'); } catch (e0) {}
    invPull(function (ok, added, upd) {
      try {
        setToast(ok
          ? ('서버 동기화 완료 — 새 건 ' + added + ' · 갱신 ' + upd + ' · 모두 ' + loadEntries().length + '건')
          : '서버에 연결하지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
      } catch (e1) {}
      try { if (admState && admState.tab === 'inv') admInvRender($('adm-list')); } catch (e2) {}
    });
    return false;
  };

  function memberOf(name) {
    var R = loadRates(), n = String(name || '').trim();
    if (!n) return null;
    for (var i = 0; i < R.members.length; i++) if (R.members[i].name === n) return R.members[i];
    return null;
  }
  function memberByName(txt) {
    var R = loadRates(), s = String(txt || '');
    for (var i = 0; i < R.members.length; i++) {
      if (R.members[i].name && s.indexOf(R.members[i].name) >= 0) return R.members[i];
    }
    return null;
  }
  function memberByPlate(plate) {
    var R = loadRates(), p = String(plate || '').replace(/\s/g, '');
    if (!p) return null;
    for (var i = 0; i < R.members.length; i++) {
      var cars = String(R.members[i].cars || '').split(',');
      for (var j = 0; j < cars.length; j++) if (cars[j].trim() && cars[j].trim() === p) return R.members[i];
    }
    return null;
  }
  function secOfTons(t) {
    var v = Number(t || 0);
    if (!v || !isFinite(v)) return '';
    if (v <= 1) return '1';
    if (v <= 2.5) return '2';
    if (v <= 3.5) return '3';
    if (v <= 5) return '4';
    return '5';
  }
  function roundTo(v, unit) {
    var u = Number(unit || 10000);
    if (!u) return Math.round(Number(v || 0));
    return Math.round(Number(v || 0) / u) * u;
  }
  function isCallWork(w) { return /긴출|배터리|충전|잠금|시동|서비스|에어/.test(String(w || '')); }
  function isTireWork(w) { return /타이어|펑크/.test(String(w || '')); }

  /* 자동 정산 — 회원 지급액과 청구액을 한 번에 낸다 (근거 줄까지 함께) */
  function invCalc(e) {
    /* v787 — 이원화 단가 엔진(업체 계약단가 · 국토부 표준요금)이 있으면 그 계산을 쓴다.
       4984 관리자 [계약단가]에서 고른 업체와 레키가 채운 값이 같은 계산기로 돌아간다. */
    try { if (window.rkRateCalcEntry) { var _v787c = window.rkRateCalcEntry(e || {}); if (_v787c) return _v787c; } } catch (e787) {}
    var R = loadRates();
    e = e || {};
    var work = e.work || '견인';
    var f = e.f || {};
    var toll = Number(e.toll || 0) || 0;
    var etc = Number(e.etc || 0) || 0;
    var km = Number(e.km || 0) || 0;
    var empty = Number(e.empty || 0) || 0;
    var load = Number(e.load || 0) || 0;
    var sec = e.sec || secOfTons(e.tons) || '5';
    var free = Number(R.freeKm || 10);
    var rowSur = !!(f.night || f.holiday || f.rain || f.snow);
    var callS = !!(f.night || f.holiday);
    var out = { sec: sec, pLines: [], qLines: [], payout: 0, supply: 0, vat: 0, total: 0, ride: 0, tax: 0, net: 0 };

    /* ── 회원 지급 ── */
    var raw = 0;
    if (isCallWork(work)) {
      raw += Number(R.callBase || 0);
      out.pLines.push({ k: '긴출 기본', v: R.callBase });
      if (callS && Number(R.surCall || 0)) { raw += Number(R.surCall); out.pLines.push({ k: '야간·휴일', v: R.surCall }); }
    } else if (isTireWork(work)) {
      raw += Number(R.tireBase || 0);
      out.pLines.push({ k: '타이어 수리', v: R.tireBase });
      if (callS && Number(R.surCall || 0)) { raw += Number(R.surCall); out.pLines.push({ k: '야간·휴일', v: R.surCall }); }
    } else {
      var sb = Number((R.sec[sec] || {}).base || 0);
      var sk = Number((R.sec[sec] || {}).km || 0);
      raw += sb;
      out.pLines.push({ k: sec + '구간 기본', v: sb });
      if (empty > free) {
        var ekm = empty - free, ev = ekm * Number(R.emptyKm || 0);
        raw += ev;
        out.pLines.push({ k: '공차 ' + ekm + 'km', v: ev });
      }
      if (km > free) {
        var xkm = km - free, xv = xkm * sk;
        raw += xv;
        out.pLines.push({ k: '견인 ' + xkm + 'km', v: xv });
      }
      if (load > 0 && Number(R.loadTon || 0)) {
        var lv = load * Number(R.loadTon);
        raw += lv;
        out.pLines.push({ k: '적재 ' + load + '톤', v: lv });
      }
      if (rowSur && Number(R.surTow || 0)) { raw += Number(R.surTow); out.pLines.push({ k: '야간·휴일·비·눈', v: R.surTow }); }
    }
    if (toll) { raw += toll; out.pLines.push({ k: '실비(통행료)', v: toll }); }
    if (etc) { raw += etc; out.pLines.push({ k: '기타 추가', v: etc }); }
    out.payoutRaw = raw;
    out.payout = roundTo(raw * (Number(e.memberRate || 100) / 100), R.roundWon);

    /* ── 청구(라이드) ── */
    var q = R.q, qraw = 0, pct = 0;
    if (f.night) pct += Number(q.night || 0);
    if (f.holiday) pct += Number(q.holiday || 0);
    if (f.rain) pct += Number(q.rain || 0);
    if (f.snow) pct += Number(q.snow || 0);
    if (f.highway) pct += Number(q.highway || 0);
    if (f.special) pct += Number(q.special || 0);
    if (pct > Number(q.max || 60)) pct = Number(q.max || 60);
    if (isCallWork(work) || isTireWork(work)) {
      /* 긴출·타이어 — 공급가 = (현장출동 + 작업) × 할증 */
      var qb = Number((isCallWork(work) ? q.service : q.tire) || 0);
      qraw = qb;
      out.qLines.push({ k: (isCallWork(work) ? '현장출동+긴출' : '현장출동+타이어'), v: qb });
      if (pct > 0) { var sv = Math.round(qb * pct / 100); qraw += sv; out.qLines.push({ k: '할증 ' + pct + '%', v: sv }); }
      if (etc) { qraw += etc; out.qLines.push({ k: '부품·실비', v: etc }); }
    } else {
      /* 견인·구난 — 회원지급 + 마진(실제 청구 비율에서 확인한 값) */
      var mg = Number(q.margin || 0);
      qraw = out.payout + mg;
      out.qLines.push({ k: '회원지급 기준', v: out.payout });
      out.qLines.push({ k: '마진', v: mg });
      if (km > Number(q.farFrom || 100)) {
        var fk = Math.round((km - Number(q.farFrom || 100)) * Number(q.farKm || 0));
        qraw += fk;
        out.qLines.push({ k: '장거리 ' + Math.round(km - q.farFrom) + 'km', v: fk });
      }
      if (f.special && Number(q.special || 0) > 0) {
        var sp = Math.round(qraw * Math.min(Number(q.special), Number(q.max)) / 100);
        qraw += sp;
        out.qLines.push({ k: '특수용도형 ' + Number(q.special) + '%', v: sp });
      }
    }
    out.supplyAuto = roundTo(qraw, 1000);
    var ov = Number(e.supplyOver || 0);
    out.supply = ov > 0 ? ov : out.supplyAuto;
    out.supplyManual = ov > 0;
    out.vat = Math.round(out.supply * Number(q.vat || 10) / 100);
    out.total = out.supply + out.vat;
    out.ride = roundTo(out.supply * (1 - Number(q.rideOff || 0) / 100), R.roundWon);
    out.tax = Math.round(out.ride * Number(R.taxPct || 5) / 100);
    out.net = out.ride - out.tax - out.payout;
    return out;
  }

  /* ══ 작성 폼 상태 ══ */
  var INV = { sub: 'new', draft: null, editId: '', photo: '', flags: {}, calc: null, sel: '' };
  function blankDraft() {
    var d = new Date();
    var mm = ('0' + (d.getMonth() + 1)).slice(-2), dd = ('0' + d.getDate()).slice(-2);
    return {
      plate: '', date: d.getFullYear() + '-' + mm + '-' + dd, time: '', from: '', to: '',
      work: '견인', tons: '', sec: '', km: '', empty: '', load: '', toll: '', etc: '',
      unload: '', unloadPlace: '',   /* v788 — 경유지(캠프) 적재물 하차 시간 · 캠프 이름 */
      /* v791c — 실전 품목: 하체작업(건·규격) · 크레인(대·단가) · 윈치 · 작업보조 · 특수장비 · 잔해물 */
      undercar: '', undercarName: '', crane: '', craneUnit: '', winch: '', assist: '',
      towingbar: '', rearAssist: '', debris: '',
      member: '', supplyOver: '', memo: '', estNo: '', f: {}, photo: '', memberRate: 100
    };
  }
  function syncFromDom() {
    var d = INV.draft || blankDraft();
    function v(id) { var e = $(id); return e ? e.value : undefined; }
    if (v('adi-plate') !== undefined) d.plate = v('adi-plate');
    if (v('adi-date') !== undefined) d.date = v('adi-date');
    if (v('adi-time') !== undefined) d.time = v('adi-time');
    if (v('adi-from') !== undefined) d.from = v('adi-from');
    if (v('adi-to') !== undefined) d.to = v('adi-to');
    if (v('adi-work') !== undefined) d.work = v('adi-work');
    if (v('adi-tons') !== undefined) d.tons = v('adi-tons');
    if (v('adi-sec') !== undefined) d.sec = v('adi-sec');
    if (v('adi-km') !== undefined) d.km = v('adi-km');
    if (v('adi-empty') !== undefined) d.empty = v('adi-empty');
    if (v('adi-load') !== undefined) d.load = v('adi-load');
    if (v('adi-unload') !== undefined) d.unload = v('adi-unload');
    if (v('adi-unload-place') !== undefined) d.unloadPlace = v('adi-unload-place');
    /* v791c — 실전 품목 칸 */
    if (v('adi-undercar') !== undefined) d.undercar = v('adi-undercar');
    if (v('adi-undercar-name') !== undefined) d.undercarName = v('adi-undercar-name');
    if (v('adi-crane') !== undefined) d.crane = v('adi-crane');
    if (v('adi-crane-unit') !== undefined) d.craneUnit = v('adi-crane-unit');
    if (v('adi-winch') !== undefined) d.winch = v('adi-winch');
    if (v('adi-assist') !== undefined) d.assist = v('adi-assist');
    if (v('adi-towingbar') !== undefined) d.towingbar = v('adi-towingbar');
    if (v('adi-rearassist') !== undefined) d.rearAssist = v('adi-rearassist');
    if (v('adi-debris') !== undefined) d.debris = v('adi-debris');
    if (v('adi-toll') !== undefined) d.toll = v('adi-toll');
    if (v('adi-etc') !== undefined) d.etc = v('adi-etc');
    if (v('adi-member') !== undefined) d.member = v('adi-member');
    if (v('adi-supply') !== undefined) d.supplyOver = v('adi-supply');
    if (v('adi-memo') !== undefined) d.memo = v('adi-memo');
    if (v('adi-est') !== undefined) d.estNo = v('adi-est');
    var m = memberOf(d.member);
    d.memberRate = m ? Number(m.rate || 100) : 100;
    INV.draft = d;
    return d;
  }
  window.adiSync = function () { syncFromDom(); };
  window.adiChip = function (btn, key) {
    var on = btn.classList.toggle('on');
    var d = syncFromDom();
    d.f = d.f || {};
    d.f[key] = on;
    INV.draft = d;
    adiCalcShow();
    return false;
  };
  window.adiMemberPick = function (name) {
    var d = syncFromDom();
    d.member = name;
    var m = memberOf(name);
    if (m) {
      if (!d.plate && m.cars) {
        d.plate = String(m.cars).split(',')[0].trim();
        var p = $('adi-plate'); if (p) p.value = d.plate;
      }
      d.memberRate = Number(m.rate || 100);
    }
    INV.draft = d;
    var info = $('adi-meminfo');
    if (info) {
      info.innerHTML = m
        ? ('<b>' + esc(m.name) + '</b> · 차량 ' + esc(m.cars || '미등록') + ' · 계좌 '
          + esc(m.bank ? (m.bank + ' ' + m.acct) : '미등록') + ' · 정산율 ' + esc(m.rate || 100) + '%')
        : '등록된 회원이 아닙니다 — 계약단가 설정에서 차량·계좌를 먼저 넣어 주세요.';
    }
    adiCalcShow();
    return false;
  };
  window.adiAutoSec = function () {
    var d = syncFromDom();
    var s = secOfTons(d.tons);
    if (s) {
      d.sec = s;
      var el = $('adi-sec'); if (el) el.value = s;
      INV.draft = d;
    }
    adiCalcShow();
  };

  /* 자동정산 카드 */
  function lineHtml(lines) {
    var h = '';
    for (var i = 0; i < lines.length; i++) {
      h += '<div class="row"><span>' + esc(lines[i].k) + '</span><b>' + won(lines[i].v) + '</b></div>';
    }
    if (!h) h = '<div class="row"><span>계산 내역 없음</span><b>0</b></div>';
    return h;
  }
  function adiCalcShow() {
    var box = $('adi-res');
    if (!box) return null;
    var d = syncFromDom();
    var c = invCalc(d);
    INV.calc = c;
    var ttl = (d.plate ? d.plate : '차량 미입력') + ' · ' + (d.work || '견인') + ' · ' + c.sec + '구간';
    box.innerHTML =
        '<div class="adi-h"><b>자동 정산</b><span class="k">' + esc(ttl) + '</span></div>'
      + '<div class="row"><span>회원 지급</span><b>' + won(c.payout) + '원</b></div>'
      + '<div class="adi-note" style="padding-left:2px;">' + esc(c.pLines.map(function (x) { return x.k + ' ' + won(x.v); }).join(' + ')) + '</div>'
      + '<div class="sep"></div>'
      + '<div class="row"><span>청구 공급가</span><b>' + won(c.supply) + '원' + (c.supplyManual ? ' (직접 입력)' : '') + '</b></div>'
      + (c.est && c.est.supply ? ('<div class="adi-note" style="padding-left:2px;">견적서 — 공급가 <b>' + won(c.est.supply) + '원</b> · 부가세 ' + won(c.est.vat) + '원 · 합계 <b>' + won(c.est.total) + '원</b> (공제 전)</div>') : '')
      + '<div class="adi-note" style="padding-left:2px;">' + esc(c.qLines.map(function (x) { return x.k + ' ' + won(x.v); }).join(' + ')) + '</div>'
      + '<div class="adi-note" style="padding-left:2px;">'
      + (/긴출|배터리|충전|잠금|서비스|타이어|펑크/.test(String(d.work || ''))
          ? '공급가에서 10% 공제한 뒤 만원 단위로 반올림한 금액이 라이드 입금액입니다.'
          : '품목 순서는 출동거리 → 기본견인 → 하체작업 → 추가견인 → 적재물 → 구난장비 → 할증. 공급가에서 10% 공제 후 만 원 단위로 반올림한 금액이 라이드 입금액입니다.')
      + '</div>'
      + '<div class="row"><span>부가세 10%</span><b>' + won(c.vat) + '원</b></div>'
      + '<div class="row"><span>청구 합계(VAT 포함)</span><b>' + won(c.total) + '원</b></div>'
      + '<div class="sep"></div>'
      + '<div class="row"><span>라이드 입금(10% 공제·만원 반올림)</span><b>' + won(c.ride) + '원</b></div>'
      + '<div class="row"><span>종소세 5% 공제</span><b>' + won(c.tax) + '원</b></div>'
      + '<div class="row big"><span>회사 몫(순매출)</span><b>' + won(c.net) + '원</b></div>';
    return c;
  }
  window.adiCalcShow = adiCalcShow;

  /* ══ 자동정산 결과를 건에 담는다 ══ */
  function entryFromDom(id) {
    var d = syncFromDom();
    var c = invCalc(d);
    var now = new Date();
    return {
      id: id || INV.editId || newId(),
      plate: String(d.plate || '').replace(/\s/g, ''),
      date: d.date || '', time: d.time || '', from: d.from || '', to: d.to || '',
      work: d.work || '견인', tons: d.tons || '', sec: c.sec, km: d.km || '', empty: d.empty || '',
      load: d.load || '', toll: d.toll || '', etc: d.etc || '', f: d.f || {},
      unload: d.unload || '', unloadPlace: d.unloadPlace || '',   /* v788 — 캠프 하차 시간·경유지 */
      undercar: d.undercar || '', undercarName: d.undercarName || '',
      crane: d.crane || '', craneUnit: d.craneUnit || '', winch: d.winch || '', assist: d.assist || '',
      towingbar: d.towingbar || '', rearAssist: d.rearAssist || '', debris: d.debris || '',
      member: d.member || '', memberRate: d.memberRate || 100,
      supplyOver: d.supplyOver || '', supply: c.supply, supplyAuto: c.supplyAuto,
      vat: c.vat, total: c.total, ride: c.ride, tax: c.tax, payout: c.payout, net: c.net,
      pLines: c.pLines, qLines: c.qLines,
      memo: d.memo || '', estNo: d.estNo || '', photo: INV.photo || d.photo || '',
      createdAt: (INV.editId && (findEntry(INV.editId) || {}).createdAt) || now.toISOString(),
      updatedAt: now.toISOString(), syncedAt: ''
    };
  }
  function findEntry(id) {
    var a = allEntries();
    for (var i = 0; i < a.length; i++) if (a[i].id === id) return a[i];
    return null;
  }
  window.adiSave = function () {
    var ent = entryFromDom();
    if (!ent.plate) { try { setToast('차량번호를 먼저 넣어 주세요.'); } catch (e0) {} return false; }
    if (!ent.km && !isCallWork(ent.work) && !isTireWork(ent.work)) {
      try { setToast('출동거리(km)를 넣으면 정산이 정확해집니다.'); } catch (e1) {}
    }
    var a = loadEntries(), hit = -1;
    for (var i = 0; i < a.length; i++) if (a[i].id === ent.id) { hit = i; break; }
    if (hit >= 0) a[hit] = ent; else a.unshift(ent);
    a.sort(function (x, y) { return String(y.updatedAt || '').localeCompare(String(x.updatedAt || '')); });
    ENTRIES = a;
    persist();
    try { loadDeleted(); if (INV_DEL[ent.id]) { delete INV_DEL[ent.id]; saveDeleted(); } } catch (eD2) {}
    /* v596(#87466) — 저장과 동시에 서버에도 올린다(미니앱 두 곳이 이 목록을 당겨 간다) */
    try {
      invPush(ent, function (ok) {
        try { if (admState && admState.tab === 'inv') admInvRender($('adm-list')); } catch (eP) {}
        if (!ok) { try { setToast('서버 동기화는 잠시 뒤 다시 시도합니다 — 화면에는 저장됐습니다.'); } catch (eP2) {} }
      });
    } catch (eP3) {}
    INV.editId = '';
    INV.draft = null;
    INV.photo = '';
    window.adiSub('list');
    try { setToast('저장했습니다 — ' + ent.plate + ' · 회원지급 ' + won(ent.payout) + '원'); } catch (e2) {}
    try { if (admState && admState.tab === 'inv') admLoad(); } catch (e3) {}
    return false;
  };
  window.adiNew = function () {
    INV.editId = ''; INV.draft = null; INV.photo = ''; INV.calc = null;
    window.adiSub('new');
    return false;
  };
  window.adiEdit = function (id) {
    var e = findEntry(id);
    if (!e) return false;
    INV.editId = id;
    INV.photo = e.photo || '';
    INV.draft = {
      plate: e.plate, date: e.date, time: e.time, from: e.from, to: e.to, work: e.work,
      tons: e.tons, sec: e.sec, km: e.km, empty: e.empty, load: e.load, toll: e.toll, etc: e.etc,
      unload: e.unload == null ? '' : e.unload, unloadPlace: e.unloadPlace || '',
      undercar: e.undercar == null ? '' : e.undercar, undercarName: e.undercarName || '',
      crane: e.crane == null ? '' : e.crane, craneUnit: e.craneUnit || '', winch: e.winch == null ? '' : e.winch,
      assist: e.assist == null ? '' : e.assist, towingbar: e.towingbar == null ? '' : e.towingbar,
      rearAssist: e.rearAssist == null ? '' : e.rearAssist, debris: e.debris == null ? '' : e.debris,
      member: e.member, supplyOver: e.supplyOver, memo: e.memo, estNo: e.estNo, f: e.f || {},
      photo: e.photo || '', memberRate: e.memberRate
    };
    window.adiSub('new');
    return false;
  };
  window.adiDel = function (id) {
    var e = findEntry(id);
    if (!e) return false;
    if (!window.confirm(e.plate + ' ' + e.date + ' 건을 지울까요?')) return false;
    var a = loadEntries().filter(function (x) { return x.id !== id; });
    ENTRIES = a; persist();
    try { loadDeleted(); INV_DEL[id] = new Date().toISOString(); saveDeleted(); } catch (eD1) {}
    try { invDelete(id); } catch (eD0) {}
    try { setToast('지웠습니다.'); } catch (e0) {}
    admLoad();
    return false;
  };

  /* ══ 화면 ══ */
  window.adiSub = function (w) {
    /* v599 — [주차별 청구표]·[회원결재]·[서류함]은 관리자 15번째 칸 [청구·견적]에서 연다 */
    var bill = (w === 'week' || w === 'member' || w === 'doc');
    INV.sub = bill ? w : ((w === 'list' || w === 'rate') ? w : 'new');
    var want = bill ? 'bill' : 'inv';
    try {
      if (typeof admState !== 'undefined' && admState.tab !== want && typeof admTab === 'function') { admTab(want); return false; }
    } catch (eT) {}
    try { admLoad(); } catch (e0) {}
    return false;
  };
  var WORK_LIST = ['견인', '긴급출동', '배터리충전', '타이어교체', '타이어펑크', '잠금해제', '구난', '윈치', '기타'];

  function memberOptions(sel) {
    var R = loadRates(), h = '<option value="">회원 선택</option>';
    for (var i = 0; i < R.members.length; i++) {
      var n = R.members[i].name;
      h += '<option value="' + esc(n) + '"' + (n === sel ? ' selected' : '') + '>' + esc(n) + '</option>';
    }
    return h;
  }
  function memberChips(sel) {
    var R = loadRates(), h = '';
    for (var i = 0; i < R.members.length; i++) {
      var n = R.members[i].name;
      h += '<button type="button" class="' + (n === sel ? 'on' : '') + '" onclick="adiMemberPick(\'' + esc(n) + '\')">' + esc(n) + '</button>';
    }
    return h;
  }
  function flagChip(key, label) {
    return '<button type="button" class="adi-chip' + (INV.draft && INV.draft.f && INV.draft.f[key] ? ' on' : '')
      + '" data-f="' + key + '" onclick="adiChip(this,\'' + key + '\')">' + esc(label) + '</button>';
  }

  function formHtml() {
    var d = INV.draft || blankDraft();
    INV.draft = d;
    var sec = d.sec || '';
    var mem = memberOf(d.member);
    return '<div class="adi-wrap">'
      + subBar('inv')
      + (INV.editId ? '<div class="adi-note" style="color:#1d4ed8;"><b>수정 중</b> — 저장하면 이 건이 바뀌고 자동정산도 다시 계산됩니다.</div>' : '')

      /* 사진 */
      + '<div class="adi-card">'
      + '<div class="adi-h"><b>현장 사진 · 자르기 · 레키 분석</b><span class="k">찍고 → 자르고 → 읽힌다</span></div>'
      + '<div class="adi-photo">'
      + '<input type="file" id="adi-file-cam" accept="image/*" capture="environment" onchange="adiFilePicked(this)" style="display:none">'
      + '<input type="file" id="adi-file-gal" accept="image/*" onchange="adiFilePicked(this)" style="display:none">'
      + '<button type="button" class="adi-btn go" onclick="adiPickPhoto(true)">사진 찍기</button>'
      + '<button type="button" class="adi-btn" onclick="adiPickPhoto(false)">갤러리</button>'
      + '<button type="button" class="adi-btn ghost" onclick="adiAnalyze()">레키 분석</button>'
      + '</div>'
      + '<div class="adi-photo" id="adi-photo-box">' + (INV.photo ? '<span class="adi-thumb"><img src="' + INV.photo + '" alt="자른 사진"><button type="button" aria-label="사진 지우기" onclick="adiClearPhoto()">×</button></span>' : '<span class="adi-note">아직 사진이 없습니다 — 찍으면 먼저 자르기 창이 열립니다.</span>') + '</div>'
      + '<div class="adi-note" id="adi-ai-note">차량번호·차종·현장을 사진에서 읽어 아래 칸에 채웁니다.</div>'
      + '</div>'

      /* 출동 문자 */
      + '<div class="adi-card">'
      + '<div class="adi-h"><b>출동 문자 분석</b><span class="k">배차·출동 문자를 붙여넣기</span></div>'
      + '<div class="adi-f"><label class="w">문자 내용<textarea id="adi-sms" placeholder="예) 95주2713 8.5톤 파비스 부천 오정구 신흥로511번길 112 → 서울 서초구 양재대로12길 25 12/11 04:10 견인 배차"></textarea></label></div>'
      + '<div class="adi-row2"><button type="button" class="adi-btn go" onclick="adiParseSms()">문자에서 자동 채우기</button>'
      + '<button type="button" class="adi-btn ghost" onclick="adiPasteSms()">붙여넣기</button></div>'
      + '<div class="adi-note" id="adi-sms-note">차량번호·일시·출발/도착·작업·회원을 찾아 넣습니다.</div>'
      + '</div>'

      /* 기본 정보 */
      + '<div class="adi-card">'
      + '<div class="adi-h"><b>출동 기본 정보</b><span class="k">' + (mem ? ('지정 차량 ' + esc(mem.cars || '-')) : '회원을 고르면 차량·계좌가 붙습니다') + '</span></div>'
      + '<div class="adi-f">'
      + '<label>차량번호<input id="adi-plate" type="text" inputmode="text" autocomplete="off" value="' + esc(d.plate) + '" onchange="adiSync();adiCalcShow()" placeholder="95주2713"></label>'
      + '<label>일자<input id="adi-date" type="date" value="' + esc(d.date) + '" onchange="adiSync();adiCalcShow()"></label>'
      + '<label>시각<input id="adi-time" type="time" value="' + esc(d.time) + '" onchange="adiSync();adiCalcShow()"></label>'
      + '<label>작업유형<select id="adi-work" onchange="adiSync();adiCalcShow()">'
      + WORK_LIST.map(function (w) { return '<option' + (w === d.work ? ' selected' : '') + '>' + esc(w) + '</option>'; }).join('')
      + '</select></label>'
      + '<label>출발지<input id="adi-from" type="text" value="' + esc(d.from) + '" onchange="adiSync()" placeholder="부천 쿠팡2센터"></label>'
      + '<label>도착지<input id="adi-to" type="text" value="' + esc(d.to) + '" onchange="adiSync()" placeholder="서울 서초"></label>'
      + '<label>톤수 / 차종<input id="adi-tons" type="text" inputmode="decimal" value="' + esc(d.tons) + '" onchange="adiSync();adiAutoSec()" placeholder="8.5 / 5T 메가트럭"></label>'
      + '<label>구간<select id="adi-sec" onchange="adiSync();adiCalcShow()">'
      + '<option value=""' + (!sec ? ' selected' : '') + '>자동</option>'
      + ['1', '2', '3', '4', '5'].map(function (s) { return '<option value="' + s + '"' + (sec === s ? ' selected' : '') + '>' + s + '구간</option>'; }).join('')
      + '</select></label>'
      + '<label class="w">출동회원<select id="adi-member" onchange="adiMemberPick(this.value)">' + memberOptions(d.member) + '</select></label>'
      + '</div>'
      + '<div class="adi-mem">' + memberChips(d.member) + '</div>'
      + '<div class="adi-note" id="adi-meminfo">' + (mem ? ('<b>' + esc(mem.name) + '</b> · 차량 ' + esc(mem.cars || '미등록') + ' · 계좌 ' + esc(mem.bank ? (mem.bank + ' ' + mem.acct) : '미등록') + ' · 정산율 ' + esc(mem.rate || 100) + '%') : '회원을 고르면 등록된 차량번호·계좌·정산율이 자동으로 붙습니다.') + '</div>'
      + '</div>'

      /* 운행 */
      + '<div class="adi-card">'
      + '<div class="adi-h"><b>운행 · 비용</b><span class="k">10km까지는 기본 포함</span></div>'
      + '<div class="adi-f">'
      + '<label>출동거리(km)<input id="adi-km" type="text" inputmode="decimal" value="' + esc(d.km) + '" onchange="adiSync();adiCalcShow()" placeholder="19"></label>'
      + '<label>공차거리(km)<input id="adi-empty" type="text" inputmode="decimal" value="' + esc(d.empty) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>적재(톤)<input id="adi-load" type="text" inputmode="decimal" value="' + esc(d.load) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      /* v788 — 경유지 캠프 적재물 하차: 시간을 넣으면 시간당 단가(라이드 50,000원)로 더해진다 */
      + '<label>경유지(캠프)<input id="adi-unload-place" type="text" value="' + esc(d.unloadPlace) + '" onchange="adiSync();adiCalcShow()" placeholder="봉동캠프"></label>'
      + '<label>캠프 하차(시간)<input id="adi-unload" type="text" inputmode="decimal" value="' + esc(d.unload) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      /* v791c — 실전 품목: 하체작업(건·규격) · 구난장비 크레인 · 윈치 · 작업보조 · 특수장비 · 잔해물 */
      + '<label>하체작업(건)<input id="adi-undercar" type="text" inputmode="numeric" value="' + esc(d.undercar) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>하체 규격<input id="adi-undercar-name" type="text" value="' + esc(d.undercarName) + '" onchange="adiSync();adiCalcShow()" placeholder="액슬·단도리"></label>'
      + '<label>크레인(대)<input id="adi-crane" type="text" inputmode="numeric" value="' + esc(d.crane) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>크레인 단가<input id="adi-crane-unit" type="text" inputmode="numeric" value="' + esc(d.craneUnit) + '" onchange="adiSync();adiCalcShow()" placeholder="804,800"></label>'
      + '<label>윈치(대)<input id="adi-winch" type="text" inputmode="numeric" value="' + esc(d.winch) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>작업보조(명)<input id="adi-assist" type="text" inputmode="numeric" value="' + esc(d.assist) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>특수장비(건)<input id="adi-towingbar" type="text" inputmode="numeric" value="' + esc(d.towingbar) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>후방잔해물(건)<input id="adi-rearassist" type="text" inputmode="numeric" value="' + esc(d.rearAssist) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>사고잔해물(건)<input id="adi-debris" type="text" inputmode="numeric" value="' + esc(d.debris) + '" onchange="adiSync();adiCalcShow()" placeholder="0"></label>'
      + '<label>실비(통행료)<input id="adi-toll" type="text" inputmode="numeric" value="' + esc(d.toll) + '" onchange="adiSync();adiCalcShow()" placeholder="11200"></label>'
      + '<label>기타 추가금<input id="adi-etc" type="text" inputmode="numeric" value="' + esc(d.etc) + '" onchange="adiSync();adiCalcShow()" placeholder="하체·윈치 등"></label>'
      + '<label>청구 공급가(직접)<input id="adi-supply" type="text" inputmode="numeric" value="' + esc(d.supplyOver) + '" onchange="adiSync();adiCalcShow()" placeholder="비우면 자동"></label>'
      + '</div>'
      + '<div class="adi-chips">' + flagChip('night', '야간') + flagChip('holiday', '휴일') + flagChip('rain', '비')
      + flagChip('snow', '눈') + flagChip('highway', '고속도로') + flagChip('special', '특수용도형')
      + flagChip('over12', '12톤이상') + flagChip('rearRisk', '후방견인위험') + '</div>'
      + '<div class="adi-f">'
      + '<label class="w">메모 (현장 상황 · 하체작업 · 윈치)<textarea id="adi-memo" onchange="adiSync()" placeholder="하체 샤프트 탈거·에어공급 1건, 윈치 사용">' + esc(d.memo) + '</textarea></label>'
      + '</div>'
      + '</div>'

      /* 결과 */
      + '<div class="adi-res" id="adi-res"></div>'
      + '<div class="adi-row2">'
      + '<button type="button" class="adi-btn go" onclick="adiConfirm()">등록 확인</button>'
      + '<button type="button" class="adi-btn save" onclick="adiSave()">' + (INV.editId ? '수정 저장' : '저장') + '</button>'
      + '</div>'
      + '<div class="adi-row2"><button type="button" class="adi-btn ghost" onclick="adiNew()">새로 쓰기</button></div>'
      + '</div>';
  }

  window.adiConfirm = function () {
    adiCalcShow();
    var c = INV.calc;
    if (!c) return false;
    try { setToast('자동 정산 — 회원지급 ' + won(c.payout) + '원 · 청구 ' + won(c.total) + '원'); } catch (e0) {}
    var box = $('adi-res');
    if (box && box.scrollIntoView) { try { box.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e1) {} }
    return false;
  };

  function invHhmm(ts) {
    try {
      var d = new Date(ts);
      return ('0' + (d.getMonth() + 1)).slice(-2) + '/' + ('0' + d.getDate()).slice(-2) + ' '
        + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    } catch (e) { return ''; }
  }
  function listHtml() {
    var a = allEntries(), i, e, h = '';
    var tp = 0, tc = 0, tn = 0;
    /* v599 — 매출은 미니앱 머리글과 같은 셈(청구 × 0.95 − 회원지급)으로 센다 */
    for (i = 0; i < a.length; i++) {
      tp += Number(a[i].payout || 0);
      tc += Number(a[i].total || 0);
      tn += Math.round(Number(a[i].supply || 0) * 0.95 - Number(a[i].payout || 0));
    }
    h += '<div class="adi-wrap">' + subBar('inv');
    h += '<div class="adi-row2"><button type="button" class="adi-btn go" onclick="adiSub(\'week\')">주차별 청구표 · 회원결재 · 서류함 열기</button></div>';
    h += '<div class="adi-syncbar">'
      + '<span>' + (INV_SYNC.err ? '서버 연결이 안 됩니다 — 다시 눌러 주세요'
        : (INV_SYNC.at ? ('서버 동기화 ' + invHhmm(INV_SYNC.at) + ' · 새 건 ' + INV_SYNC.added + ' · 갱신 ' + INV_SYNC.upd)
          : '서버와 아직 맞추지 않았습니다')) + '</span>'
      + '<button type="button" onclick="adiSyncNow()">서버 동기화</button></div>';
    h += '<div class="adi-tot"><div class="row"><span>등록 ' + a.length + '건</span><span>회원지급 ' + won(tp) + '원</span></div>'
      + '<div class="row"><span>청구 합계(VAT 포함)</span><span>' + won(tc) + '원</span></div>'
      + '<div class="row"><span>매출 합계 (5% 공제후)</span><span>' + won(tn) + '원</span></div></div>';
    if (!a.length) {
      h += '<div class="adi-empty">아직 등록한 건이 없습니다. [작성·수정]에서 첫 건을 만들어 보세요.</div></div>';
      return h;
    }
    for (i = 0; i < a.length; i++) {
      e = a[i];
      var isLed = /^D25-[0-9]+$/.test(String(e.id || ''));
      h += '<div class="adi-item' + (e.syncedAt ? ' sync' : '') + '">'
        + '<div class="tp"><span>' + esc(e.plate || '-') + ' · ' + esc(e.work || '') + '</span><span class="amt">' + won(e.total) + '원</span></div>'
        + '<div class="sm">' + esc(e.date || '') + (e.time ? ' ' + esc(e.time) : '') + ' · ' + esc(e.member || '회원 미지정')
        + ' · ' + esc(e.sec || '-') + '구간' + (e.km ? ' · ' + esc(e.km) + 'km' : '')
        + ' · 회원지급 ' + won(e.payout) + '원' + (e.prepaid ? ' · 선결재' : ' · 미결제') + (isLed ? ' · 12월 장부' : '') + '</div>'
        + '<div class="sm">' + esc(e.from || '-') + ' → ' + esc(e.to || '-') + (e.memo ? ' · ' + esc(e.memo).slice(0, 40) : '') + '</div>'
        + '<div class="acts">'
        + '<button type="button" class="pri" onclick="adiEdit(\'' + esc(e.id) + '\')">수정</button>'
        + '<button type="button" onclick="adiPng(\'' + esc(e.id) + '\')">청구서</button>'
        + '<button type="button" onclick="adiDoc(\'' + esc(e.id) + '\',\'est\')">견적서</button>'
        + '<button type="button" onclick="adiSyncSettle(\'' + esc(e.id) + '\')">정산 반영</button>'
        + (isLed ? '<button type="button" onclick="adiCopyLedger(\'' + esc(e.id) + '\')">장부 복사</button>'
          : '<button type="button" onclick="adiCopyLedger(\'' + esc(e.id) + '\')">장부 복사</button>'
            + '<button type="button" onclick="adiDel(\'' + esc(e.id) + '\')">삭제</button>')
        + '</div></div>';
    }
    h += '</div>';
    return h;
  }

  function rateField(id, label, val, step) {
    return '<label>' + esc(label) + '<input id="' + id + '" type="text" inputmode="numeric" value="' + esc(val) + '"' + (step ? ' data-step="' + step + '"' : '') + '></label>';
  }
  function ratesHtml() {
    var R = loadRates(), i, h = '';
    h += '<div class="adi-wrap">' + subBar('inv');
    h += '<div class="adi-card"><div class="adi-h"><b>회원 지급 단가</b><span class="k">미니앱 장부와 같은 기준</span></div><div class="adi-f">';
    ['3', '4', '5'].forEach(function (s) {
      h += rateField('ads-sec' + s + 'b', s + '구간 기본', (R.sec[s] || {}).base);
      h += rateField('ads-sec' + s + 'k', s + '구간 추가 km당', (R.sec[s] || {}).km);
    });
    h += rateField('ads-call', '긴출(배터리·잠금) 기본', R.callBase);
    h += rateField('ads-tire', '타이어 수리 기본', R.tireBase);
    h += rateField('ads-empty', '공차 km당', R.emptyKm);
    h += rateField('ads-free', '기본 포함 km', R.freeKm);
    h += rateField('ads-load', '적재 톤당', R.loadTon);
    h += rateField('ads-surtow', '견인 야간·휴일·비·눈', R.surTow);
    h += rateField('ads-surcall', '긴출 야간·휴일', R.surCall);
    h += rateField('ads-tax', '종소세 공제(%)', R.taxPct);
    h += '</div><div class="adi-note">만원 단위 반올림(5천 원 이상 올림)은 고정입니다.</div></div>';

    h += '<div class="adi-card"><div class="adi-h"><b>청구(라이드) 단가</b><span class="k">자동 제안값 — 건마다 직접 고칠 수 있음</span></div><div class="adi-f">';
    h += rateField('ads-qservice', '긴출 공급가(현장출동+작업)', R.q.service);
    h += rateField('ads-qtire', '타이어 공급가(현장출동+작업)', R.q.tire);
    h += rateField('ads-qmargin', '견인 청구 마진', R.q.margin);
    h += rateField('ads-qfarfrom', '장거리 기준(km)', R.q.farFrom);
    h += rateField('ads-qfarkm', '장거리 km당', R.q.farKm);
    h += rateField('ads-qnight', '야간 할증(%)', R.q.night);
    h += rateField('ads-qholiday', '휴일 할증(%)', R.q.holiday);
    h += rateField('ads-qrain', '비 할증(%)', R.q.rain);
    h += rateField('ads-qmax', '할증 합계 상한(%)', R.q.max);
    h += rateField('ads-qspecial', '특수용도형 할증(%)', R.q.special);
    h += rateField('ads-qride', '라이드 공제(%)', R.q.rideOff);
    h += '</div><div class="adi-note">청구액은 기준값입니다. 실제 청구 금액이 다르면 작성 화면의 <b>청구 공급가(직접)</b>에 넣으면 그 값으로 계산합니다.</div></div>';

    h += '<div class="adi-card"><div class="adi-h"><b>회원별 정산율 · 계좌</b><span class="k">회원 이름을 고르면 자동 연결</span></div>';
    for (i = 0; i < R.members.length; i++) {
      var m = R.members[i];
      h += '<div class="adi-f" style="margin-bottom:4px;">'
        + '<label>' + esc(m.name) + ' 차량<input id="ads-mcar' + i + '" type="text" value="' + esc(m.cars || '') + '" placeholder="95주2713,87모1520"></label>'
        + '<label>정산율(%)<input id="ads-mrate' + i + '" type="text" inputmode="numeric" value="' + esc(m.rate || 100) + '"></label>'
        + '<label>' + esc(m.name) + ' 은행<input id="ads-mbank' + i + '" type="text" value="' + esc(m.bank || '') + '" placeholder="국민"></label>'
        + '<label>계좌번호<input id="ads-macct' + i + '" type="text" inputmode="numeric" value="' + esc(m.acct || '') + '" placeholder="123-456-789"></label>'
        + '</div>';
    }
    h += '</div>'
      + '<div class="adi-row2"><button type="button" class="adi-btn save" onclick="adiRatesSave()">단가 저장</button>'
      + '<button type="button" class="adi-btn ghost" onclick="adiRatesReset()">기본값으로</button></div>'
      + '</div>';
    return h;
  }
  window.adiRatesSave = function () {
    var R = loadRates();
    function n(id) { var e = $(id); var v = e ? Number(String(e.value).replace(/[^0-9.]/g, '')) : 0; return isFinite(v) ? v : 0; }
    ['3', '4', '5'].forEach(function (s) {
      if (!R.sec[s]) R.sec[s] = { base: 0, km: 0 };
      R.sec[s].base = n('ads-sec' + s + 'b');
      R.sec[s].km = n('ads-sec' + s + 'k');
    });
    R.callBase = n('ads-call'); R.tireBase = n('ads-tire');
    R.emptyKm = n('ads-empty'); R.freeKm = n('ads-free'); R.loadTon = n('ads-load');
    R.surTow = n('ads-surtow'); R.surCall = n('ads-surcall'); R.taxPct = n('ads-tax');
    R.q.service = n('ads-qservice'); R.q.tire = n('ads-qtire');
    R.q.margin = n('ads-qmargin'); R.q.farFrom = n('ads-qfarfrom'); R.q.farKm = n('ads-qfarkm');
    R.q.special = n('ads-qspecial');
    R.q.night = n('ads-qnight'); R.q.holiday = n('ads-qholiday'); R.q.rain = n('ads-qrain');
    R.q.max = n('ads-qmax'); R.q.rideOff = n('ads-qride');
    for (var i = 0; i < R.members.length; i++) {
      var e1 = $('ads-mcar' + i), e2 = $('ads-mrate' + i), e3 = $('ads-mbank' + i), e4 = $('ads-macct' + i);
      if (e1) R.members[i].cars = String(e1.value || '').replace(/\s/g, '');
      if (e2) R.members[i].rate = n('ads-mrate' + i) || 100;
      if (e3) R.members[i].bank = String(e3.value || '').trim();
      if (e4) R.members[i].acct = String(e4.value || '').trim();
    }
    saveRates(R);
    try { setToast('계약단가를 저장했습니다 — 새 건부터 적용됩니다.'); } catch (e0) {}
    return false;
  };
  window.adiRatesReset = function () {
    if (!window.confirm('단가·회원 설정을 처음 값으로 되돌릴까요?')) return false;
    try { localStorage.removeItem(LS_R); } catch (e0) {}
    RATES = null; loadRates();
    try { setToast('기본값으로 되돌렸습니다.'); } catch (e1) {}
    admLoad();
    return false;
  };

  window.admInvRender = function (list) {
    if (!list) return;
    /* v791c — 레키가 관리자 모듈보다 먼저 견적을 계산한 경우 localStorage 에 남긴 작성 초안을 꺼내 채운다 */
    try {
      if (!INV.draft) {
        var _pend = JSON.parse(localStorage.getItem('rk_rate_draft_v787') || 'null');
        if (_pend && (_pend.plate || _pend.member)) {
          INV.draft = _pend; INV.sub = 'new'; INV.editId = '';
          localStorage.removeItem('rk_rate_draft_v787');
        }
      }
    } catch (ePend) {}
    if (curTab() === 'bill') {
      if (INV.sub !== 'member' && INV.sub !== 'doc') INV.sub = 'week';
      var tag = 'bill|' + INV.sub;
      if (INV.lastRender !== tag) { try { list.scrollTop = 0; } catch (eSc0) {} INV.lastRender = tag; }
      if (INV.sub === 'member') list.innerHTML = memberHtml();
      else if (INV.sub === 'doc') list.innerHTML = docHtml();
      else list.innerHTML = weekHtml();
      /* 고른 주차·회원 칩만 가로로 가운데 — 세로 스크롤은 건드리지 않는다 */
      try {
        var bar = list.querySelector('.wk-bar') || list.querySelector('.adi-mem-bar');
        var on = bar ? bar.querySelector('.on') : null;
        if (bar && on) bar.scrollLeft = Math.max(0, on.offsetLeft - Math.round((bar.clientWidth - on.offsetWidth) / 2));
      } catch (eBillS) {}
      return;
    }
    if (INV.sub === 'list') list.innerHTML = listHtml();
    else if (INV.sub === 'rate') list.innerHTML = ratesHtml();
    else { list.innerHTML = formHtml(); adiCalcShow(); }
    /* v787 — [계약단가] 화면 맨 위에 업체별 단가표(업체 선택·등록·수정)를 얹는다 */
    try { if (window.rkRateMount) window.rkRateMount(list); } catch (e787m) {}
  };

  /* ══ 사진 · 자르기 · 레키 분석 ══ */
  window.adiPickPhoto = function (cam) {
    var el = $(cam ? 'adi-file-cam' : 'adi-file-gal');
    if (el) { try { el.value = ''; el.click(); } catch (e0) {} }
    return false;
  };
  window.adiFilePicked = function (input) {
    var f = input && input.files && input.files[0];
    if (!f) return false;
    rkCropOpen(f, function (dataUrl) {
      INV.photo = dataUrl;
      var box = $('adi-photo-box');
      if (box) box.innerHTML = '<span class="adi-thumb"><img src="' + dataUrl + '" alt="자른 사진"><button type="button" aria-label="사진 지우기" onclick="adiClearPhoto()">×</button></span>';
      adiAnalyze();
    });
    return false;
  };
  window.adiClearPhoto = function () {
    INV.photo = '';
    var box = $('adi-photo-box');
    if (box) box.innerHTML = '<span class="adi-note">아직 사진이 없습니다 — 찍으면 먼저 자르기 창이 열립니다.</span>';
    return false;
  };
  /* v602e — 14번 채널에서 고른 사진(여러 장)을 자르기 창 없이 바로 넣을 때 쓴다 */
  window.adiSetPhoto = function (dataUrl) {
    INV.photo = String(dataUrl || '');
    return true;
  };
  window.adiAnalyze = function () {
    var note = $('adi-ai-note');
    if (!INV.photo) { if (note) note.textContent = '먼저 사진을 찍거나 골라 주세요.'; return false; }
    if (note) note.textContent = '레키가 사진을 보고 있어요…';
    CROP.snap = { 'adi-plate': (($('adi-plate') || {}).value || ''), 'adi-tons': (($('adi-tons') || {}).value || ''),
      'adi-date': (($('adi-date') || {}).value || ''), 'adi-time': (($('adi-time') || {}).value || ''),
      'adi-work': (($('adi-work') || {}).value || '') };
    var api = (typeof RK_AI_URL === 'string' ? RK_AI_URL : 'https://rekka-ai-proxy.mokis6440.workers.dev') + '/api/vision';
    var qq = '이 사진은 렉카(긴급출동) 현장 사진입니다. 차량번호, 차종(톤수 포함), 촬영 일시, 장소, 작업 내용을 찾아 주세요. '
      + '답은 아래 형식으로만, 각 줄에 하나씩 주세요.\n차량번호: ...\n차종: ...\n일시: ...\n장소: ...\n작업: ...';
    fetch(api, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: INV.photo, mode: 'ask', q: qq, appMode: 'tow' })
    }).then(function (r) { return r.json(); }).then(function (j) {
      var ans = (j && j.ok && j.result) ? String(j.result.answer || '') : '';
      if (!ans) { if (note) note.textContent = '사진을 읽지 못했습니다. 직접 넣어 주세요.'; return; }
      var got = {};
      ans.replace(/(차량번호|차종|일시|장소|작업)\s*[:：]\s*([^\n]+)/g, function (m0, k, v) { got[k] = String(v).trim(); return m0; });
      var d = syncFromDom(), hit = [];
      /* 분석을 기다리는 사이 문자 분석·직접 입력으로 채운 칸은 덮어쓰지 않는다 */
      var snap = CROP.snap || {};
      function free2(id) { var e = $(id); return !e || !String(e.value || '').trim() || String(e.value).trim() === String(snap[id] || '').trim(); }
      if (got['차량번호'] && free2('adi-plate')) {
        var pm = got['차량번호'].match(/\d{2,3}\s*[가-힣]\s*\d{4}/);
        if (pm) { d.plate = pm[0].replace(/\s/g, ''); var p = $('adi-plate'); if (p) p.value = d.plate; hit.push('차량번호'); }
      }
      if (got['차종'] && free2('adi-tons')) {
        var tm = got['차종'].match(/(\d+(?:\.\d+)?)\s*(?:톤|t|T)/);
        if (tm) { d.tons = tm[1]; var t2 = $('adi-tons'); if (t2) t2.value = d.tons; hit.push('톤수'); }
      }
      if (got['작업']) {
        var w = got['작업'];
        var ww = /배터리|충전/.test(w) ? '배터리충전' : (/타이어|펑크/.test(w) ? '타이어교체' : (/잠금/.test(w) ? '잠금해제' : (/구난/.test(w) ? '구난' : (/견인/.test(w) ? '견인' : ''))));
        if (ww && free2('adi-work')) { d.work = ww; var wl = $('adi-work'); if (wl) wl.value = ww; hit.push('작업'); }
      }
      if (got['일시']) {
        var dm = got['일시'].match(/(\d{4})[-.\/](\d{1,2})[-.\/](\d{1,2})/);
        if (dm && free2('adi-date')) { d.date = dm[1] + '-' + ('0' + dm[2]).slice(-2) + '-' + ('0' + dm[3]).slice(-2); var de = $('adi-date'); if (de) de.value = d.date; hit.push('일시'); }
        var tm2 = got['일시'].match(/(\d{1,2}):(\d{2})/);
        if (tm2 && free2('adi-time')) { d.time = ('0' + tm2[1]).slice(-2) + ':' + tm2[2]; var te = $('adi-time'); if (te) te.value = d.time; hit.push('시각'); }
      }
      if (got['장소']) { d.memo = (d.memo ? d.memo + ' | ' : '') + got['장소']; var me = $('adi-memo'); if (me) me.value = d.memo; hit.push('장소'); }
      INV.draft = d;
      adiCalcShow();
      if (note) note.textContent = hit.length ? ('사진에서 ' + hit.join('·') + '을(를) 채웠습니다.' + (got['차량번호'] ? '' : ' 번호판이 잘 보이게 다시 잘라 보세요.')) : '사진에서 확실한 값을 찾지 못했습니다. 직접 넣어 주세요.';
    })['catch'](function () {
      if (note) note.textContent = '사진 분석은 인터넷이 필요합니다. 직접 넣어 주세요.';
    });
    return false;
  };

  /* ── 자르기(크롭) ── */
  var CROP = { img: null, st: null, box: null, x: 0, y: 0, w: 0, h: 0, cb: null, drag: null, dw: 0, dh: 0 };
  window.rkCropOpen = function (file, cb) {
    var box = $('rk-crop');
    if (!box) return false;
    var fr = new FileReader();
    fr.onload = function () {
      var im = $('rk-crop-img');
      if (!im) return;
      im.onload = function () {
        box.hidden = false;
        try { rkCropReset(); } catch (e0) {}
      };
      im.src = fr.result;
      CROP.cb = cb;
    };
    fr.readAsDataURL(file);
    return false;
  };
  window.rkCropReset = function () {
    var im = $('rk-crop-img'), bx = $('rk-crop-box'), st = $('rk-crop-stage');
    if (!im || !bx || !st) return;
    var r = im.getBoundingClientRect(), sr = st.getBoundingClientRect();
    CROP.st = st; CROP.box = bx; CROP.img = im;
    CROP.dw = im.clientWidth; CROP.dh = im.clientHeight;
    var ox = r.left - sr.left, oy = r.top - sr.top;
    var w = Math.max(80, Math.round(CROP.dw * 0.86)), h = Math.max(60, Math.round(CROP.dh * 0.5));
    CROP.x = Math.round(ox + (CROP.dw - w) / 2);
    CROP.y = Math.round(oy + (CROP.dh - h) / 2);
    CROP.w = w; CROP.h = h;
    bx.style.left = CROP.x + 'px'; bx.style.top = CROP.y + 'px';
    bx.style.width = CROP.w + 'px'; bx.style.height = CROP.h + 'px';
    if (!bx.__bound) { rkCropBind(); bx.__bound = 1; }
  };
  function rkCropBind() {
    var bx = $('rk-crop-box'), st = $('rk-crop-stage');
    if (!bx || !st) return;
    function pt(ev) {
      var t = (ev.touches && ev.touches[0]) ? ev.touches[0] : ev;
      return { x: t.clientX, y: t.clientY };
    }
    function down(ev, mode) {
      var p = pt(ev), sr = st.getBoundingClientRect(), br = bx.getBoundingClientRect();
      CROP.drag = { mode: mode, sx: p.x, sy: p.y, bx: br.left - sr.left, by: br.top - sr.top, bw: br.width, bh: br.height };
      try { ev.preventDefault(); } catch (e0) {}
      try { ev.stopPropagation(); } catch (e1) {}
    }
    function move(ev) {
      if (!CROP.drag) return;
      var d = CROP.drag, p = pt(ev), dx = p.x - d.sx, dy = p.y - d.sy;
      var x = d.bx, y = d.by, w = d.bw, h = d.bh, m = 44;
      if (d.mode === 'move') {
        x = Math.max(0, Math.min(CROP.dw - w, d.bx + dx));
        y = Math.max(0, Math.min(CROP.dh - h, d.by + dy));
      } else {
        if (d.mode.indexOf('w') >= 0) { x = Math.max(0, Math.min(d.bx + d.bw - m, d.bx + dx)); w = d.bx + d.bw - x; }
        if (d.mode.indexOf('e') >= 0) { w = Math.max(m, Math.min(CROP.dw - d.bx, d.bw + dx)); }
        if (d.mode.indexOf('n') >= 0) { y = Math.max(0, Math.min(d.by + d.bh - m, d.by + dy)); h = d.by + d.bh - y; }
        if (d.mode.indexOf('s') >= 0) { h = Math.max(m, Math.min(CROP.dh - d.by, d.bh + dy)); }
      }
      CROP.x = x; CROP.y = y; CROP.w = w; CROP.h = h;
      bx.style.left = x + 'px'; bx.style.top = y + 'px'; bx.style.width = w + 'px'; bx.style.height = h + 'px';
      try { ev.preventDefault(); } catch (e2) {}
    }
    function up() { CROP.drag = null; }
    bx.addEventListener('mousedown', function (e) { down(e, 'move'); });
    bx.addEventListener('touchstart', function (e) { down(e, 'move'); }, { passive: false });
    var hs = bx.querySelectorAll('b[data-h]');
    for (var i = 0; i < hs.length; i++) {
      (function (h) {
        var mode = h.getAttribute('data-h');
        h.addEventListener('mousedown', function (e) { down(e, mode); });
        h.addEventListener('touchstart', function (e) { down(e, mode); }, { passive: false });
      })(hs[i]);
    }
    document.addEventListener('mousemove', move);
    document.addEventListener('touchmove', move, { passive: false });
    document.addEventListener('mouseup', up);
    document.addEventListener('touchend', up);
  }
  window.rkCropCancel = function () {
    var b = $('rk-crop'); if (b) b.hidden = true;
    return false;
  };
  window.rkCropApply = function () {
    var im = $('rk-crop-img');
    if (!im || !im.naturalWidth) { window.rkCropCancel(); return false; }
    var sx = im.naturalWidth / (CROP.dw || im.clientWidth || 1);
    var sy = im.naturalHeight / (CROP.dh || im.clientHeight || 1);
    /* 화면 좌표 → 사진 좌표 (박스는 스테이지 기준, 사진도 스테이지에서 가운데 정렬) */
    var st = $('rk-crop-stage'), sr = st.getBoundingClientRect(), ir = im.getBoundingClientRect();
    var offX = ir.left - sr.left, offY = ir.top - sr.top;
    var cx = Math.max(0, (CROP.x - offX)), cy = Math.max(0, (CROP.y - offY));
    var cw = Math.min(CROP.w, ir.width - cx), ch = Math.min(CROP.h, ir.height - cy);
    var px = Math.round(cx * (im.naturalWidth / ir.width));
    var py = Math.round(cy * (im.naturalHeight / ir.height));
    var pw = Math.max(8, Math.round(cw * (im.naturalWidth / ir.width)));
    var ph = Math.max(8, Math.round(ch * (im.naturalHeight / ir.height)));
    var cv = document.createElement('canvas');
    var MAX = 1280;
    var scale = Math.min(1, MAX / Math.max(pw, ph));
    cv.width = Math.round(pw * scale); cv.height = Math.round(ph * scale);
    var ctx = cv.getContext('2d');
    try {
      ctx.drawImage(im, px, py, pw, ph, 0, 0, cv.width, cv.height);
    } catch (e0) { try { window.rkCropCancel(); } catch (e1) {} return false; }
    var out = '';
    try { out = cv.toDataURL('image/jpeg', 0.86); } catch (e2) { out = ''; }
    try { window.rkCropCancel(); } catch (e3) {}
    if (out && typeof CROP.cb === 'function') { try { CROP.cb(out); } catch (e4) {} }
    return false;
  };

  /* ══ 출동 문자 분석 ══ */
  window.adiPasteSms = function () {
    var ta = $('adi-sms');
    if (!ta) return false;
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then(function (t) {
          if (t) { ta.value = t; adiParseSms(); }
        }, function () { try { ta.focus(); } catch (e0) {} });
        return false;
      }
    } catch (e1) {}
    try { ta.focus(); } catch (e2) {}
    try { setToast('입력칸을 길게 눌러 붙여넣기 해 주세요.'); } catch (e3) {}
    return false;
  };
  window.adiParseSms = function () {
    var ta = $('adi-sms'), note = $('adi-sms-note');
    var s = ta ? String(ta.value || '') : '';
    s = s.replace(/\r/g, '');
    if (!s.trim()) { if (note) note.textContent = '문자 내용을 먼저 붙여넣어 주세요.'; return false; }
    var d = syncFromDom(), got = [];
    var pm = s.replace(/\s+/g, ' ').match(/(\d{2,3})\s*([가-힣])\s*(\d{4})/);
    if (pm) { d.plate = pm[1] + pm[2] + pm[3]; got.push('차량번호'); }
    var dm = s.match(/(20\d{2})[-.\/](\d{1,2})[-.\/](\d{1,2})/) || s.match(/(\d{1,2})\s*월\s*(\d{1,2})\s*일/);
    if (dm) {
      if (dm.length === 4) d.date = dm[1] + '-' + ('0' + dm[2]).slice(-2) + '-' + ('0' + dm[3]).slice(-2);
      else { var y = new Date().getFullYear(); d.date = y + '-' + ('0' + dm[1]).slice(-2) + '-' + ('0' + dm[2]).slice(-2); }
      got.push('일자');
    } else {
      var dm2 = s.match(/(?:^|\s)(\d{1,2})\/(\d{1,2})(?:\s|$)/);
      if (dm2) { d.date = new Date().getFullYear() + '-' + ('0' + dm2[1]).slice(-2) + '-' + ('0' + dm2[2]).slice(-2); got.push('일자'); }
    }
    var tm = s.match(/(\d{1,2})\s*:\s*(\d{2})/);
    if (tm) { d.time = ('0' + tm[1]).slice(-2) + ':' + tm[2]; got.push('시각'); }
    else {
      var tm4 = s.match(/(?:관제|배차|접수)\s*(\d{2})(\d{2})/);
      if (tm4) { d.time = tm4[1] + ':' + tm4[2]; got.push('관제시각'); }
    }
    var arrow = s.split(/\s*(?:→|->|⇒|~|에서)\s*/);
    if (arrow.length >= 2) {
      var a0 = arrow[0], a1 = arrow[1];
      a0 = a0.replace(/.*?(?=\S)/, '');
      if (pm) a0 = a0.split(pm[0]).pop() || a0;
      var f = a0.replace(/^[^\s가-힣0-9]*/, '').replace(/\s{2,}/g, ' ').trim();
      /* "8.5톤 파비스 부천 오정구 …" 처럼 앞에 붙은 톤수·차종은 주소가 아니다 */
      var f2 = f.replace(/^.*?(?:\d+(?:\.\d+)?\s*(?:톤|t|T)\s*)?[가-힣]{0,6}(?:파비스|구쎈|메가트럭|윙바디|탑차|카고|덤프|KUXEN|kuxen)\s*/, '');
      if (f2 && f2.length >= 2) f = f2;
      if (f) { d.from = f.slice(-40); got.push('출발지'); }
      var t1 = a1.replace(/(\d{1,2}\s*월|\d{1,2}\/\d{1,2}|\d{1,2}:\d{2}).*$/, '').trim();
      if (t1) { d.to = t1.slice(0, 40); got.push('도착지'); }
    }
    var fm = s.match(/출발\s*[:：]?\s*([^\n,]{2,40})/);
    if (fm) { d.from = fm[1].trim(); if (got.indexOf('출발지') < 0) got.push('출발지'); }
    var tom = s.match(/도착\s*[:：]?\s*([^\n,]{2,40})/);
    if (tom) { d.to = tom[1].trim(); if (got.indexOf('도착지') < 0) got.push('도착지'); }
    var tons = s.match(/(\d+(?:\.\d+)?)\s*(?:톤|t(?![a-z])|T(?![A-Z]))/);
    if (tons) { d.tons = tons[1]; got.push('톤수'); }
    var kms = s.match(/(\d+(?:\.\d+)?)\s*(?:km|키로|킬로)/i);
    if (kms) { d.km = kms[1]; got.push('거리'); }
    var wk = '';
    if (/배터리|충전/.test(s)) wk = '배터리충전';
    else if (/타이어|펑크/.test(s)) wk = /펑크/.test(s) ? '타이어펑크' : '타이어교체';
    else if (/잠금/.test(s)) wk = '잠금해제';
    else if (/구난/.test(s)) wk = '구난';
    else if (/긴급출동|긴출/.test(s)) wk = '긴급출동';
    else if (/견인/.test(s)) wk = '견인';
    if (wk) { d.work = wk; got.push('작업'); }
    var mem = memberByName(s) || memberByPlate(d.plate);
    if (mem) { d.member = mem.name; if (!d.plate && mem.cars) d.plate = String(mem.cars).split(',')[0].trim(); got.push('회원 ' + mem.name); }
    if (/(야간|심야|새벽)/.test(s)) { d.f = d.f || {}; d.f.night = true; got.push('야간'); }
    if (/(휴일|공휴일|일요일)/.test(s)) { d.f = d.f || {}; d.f.holiday = true; got.push('휴일'); }
    if (/(비\b|우천|폭우)/.test(s)) { d.f = d.f || {}; d.f.rain = true; got.push('비'); }
    if (/(눈|폭설)/.test(s)) { d.f = d.f || {}; d.f.snow = true; got.push('눈'); }
    if (/고속도로/.test(s)) { d.f = d.f || {}; d.f.highway = true; got.push('고속도로'); }
    INV.draft = d;
    /* 화면에 반영 */
    function setv(id, v) { var e = $(id); if (e && v !== undefined && v !== '') e.value = v; }
    setv('adi-plate', d.plate); setv('adi-date', d.date); setv('adi-time', d.time);
    setv('adi-from', d.from); setv('adi-to', d.to); setv('adi-tons', d.tons);
    setv('adi-km', d.km); setv('adi-work', d.work); setv('adi-member', d.member);
    try { adiAutoSec(); } catch (e0) {}
    try { adiMemberPick(d.member || ''); } catch (e1) {}
    /* 할증 칩 표시만 손으로 맞춘다(폼 전체를 다시 그리면 방금 쓴 글과 안내문이 날아간다) */
    try {
      var chips = document.querySelectorAll('.adi-chip[data-f]');
      for (var ci = 0; ci < chips.length; ci++) {
        var fk2 = chips[ci].getAttribute('data-f');
        chips[ci].classList.toggle('on', !!(d.f && d.f[fk2]));
      }
    } catch (e2) {}
    if (note) note.textContent = got.length ? ('문자에서 ' + got.join(' · ') + ' 을(를) 채웠습니다. 빠진 값만 손으로 넣어 주세요.') : '문자에서 값을 찾지 못했습니다. 직접 넣어 주세요.';
    return false;
  };

  /* ══ 청구서 PNG ══ */
  window.adiPng = function (id, withSettle, retUrl) {
    var e = findEntry(id);
    if (!e) return false;
    var W = 1080, H = 1420;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    var F = '"Noto Sans CJK KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
    /* 헤더 */
    var g = c.createLinearGradient(0, 0, W, 210);
    g.addColorStop(0, '#0b3a7a'); g.addColorStop(1, '#0e7490');
    c.fillStyle = g; c.fillRect(0, 0, W, 210);
    c.fillStyle = '#ffffff'; c.font = '900 54px ' + F;
    c.fillText('렉카연대', 60, 92);
    c.font = '800 26px ' + F; c.fillStyle = '#bfe6ff';
    c.fillText('전국 렉카 · 긴급출동  |  1599-4984', 60, 136);
    c.font = '900 40px ' + F; c.fillStyle = '#ffffff';
    c.fillText('라이드(쿠팡) 청구서', 60, 186);
    c.textAlign = 'right'; c.font = '800 24px ' + F; c.fillStyle = '#d7f0ff';
    c.fillText(String(e.date || '').replace(/-/g, '.') + (e.time ? ' ' + e.time : ''), W - 60, 92);
    c.fillText('No. ' + (e.estNo || e.id.slice(-6)), W - 60, 130);
    c.textAlign = 'left';

    var y = 260;
    c.fillStyle = '#0f172a'; c.font = '900 34px ' + F;
    c.fillText(e.plate || '-', 60, y);
    c.font = '800 24px ' + F; c.fillStyle = '#334155';
    c.fillText((e.tons ? e.tons + '톤 ' : '') + (e.work || '') + ' · ' + (e.sec || '-') + '구간', 320, y - 2);
    y += 46;
    c.font = '700 22px ' + F; c.fillStyle = '#475569';
    if (e.from) { c.fillText('출발 ' + e.from, 60, y); y += 32; }
    if (e.to) { c.fillText('도착 ' + e.to, 60, y); y += 32; }
    y += 18;

    /* 표 — 고객(라이드)에게 보이는 줄만. 회원지급·마진은 넣지 않는다 */
    var rows = [];
    rows.push(['항목', '금액(원)']);
    rows.push([(e.work || '출동') + ' (' + (e.sec || '-') + '구간' + (e.km ? ' ' + e.km + 'km' : '') + ')', won(e.supply)]);
    rows.push(['공급가액', won(e.supply)]);
    rows.push(['부가세(10%)', won(e.vat)]);
    rows.push(['청구 합계', won(e.total)]);
    var rh = 54, tw = W - 120;
    for (var i = 0; i < rows.length; i++) {
      var isHead = (i === 0), isLast = (i === rows.length - 1);
      c.fillStyle = isHead ? '#e2e8f0' : (isLast ? '#dbeafe' : (i % 2 ? '#f8fafc' : '#ffffff'));
      c.fillRect(60, y, tw, rh);
      c.strokeStyle = '#cbd5e1'; c.lineWidth = 2; c.strokeRect(60, y, tw, rh);
      c.fillStyle = isHead ? '#0f172a' : '#0f172a';
      c.font = (isHead || isLast ? '900 ' : '800 ') + '24px ' + F;
      c.fillText(rows[i][0], 84, y + 36);
      c.textAlign = 'right';
      c.fillText(rows[i][1], W - 84, y + 36);
      c.textAlign = 'left';
      y += rh;
    }
    y += 44;
    /* 회원 정산 · 매출 — 관리자용으로 만들 때만 */
    var box = withSettle ? [['회원 지급', won(e.payout) + '원'], ['라이드 입금(10% 공제)', won(e.ride) + '원'],
      ['종소세 5%', won(e.tax) + '원'], ['회사 몫(순매출)', won(e.net) + '원']] : [];
    if (box.length) {
    c.fillStyle = '#f0f9ff'; c.fillRect(60, y, tw, 44 + box.length * 46);
    c.strokeStyle = '#7dd3fc'; c.strokeRect(60, y, tw, 44 + box.length * 46);
    c.fillStyle = '#0369a1'; c.font = '900 24px ' + F;
    c.fillText('정산 (관리자 전용)', 84, y + 32);
    y += 44;
    for (var j = 0; j < box.length; j++) {
      c.fillStyle = '#164e63'; c.font = '800 23px ' + F;
      c.fillText(box[j][0], 84, y + 32);
      c.textAlign = 'right'; c.font = '900 24px ' + F;
      c.fillText(box[j][1], W - 84, y + 32); c.textAlign = 'left';
      y += 46;
    }
    }
    if (e.memo) {
      y += 30;
      c.fillStyle = '#475569'; c.font = '700 21px ' + F;
      var txt = String(e.memo);
      var line = '', ln = 0;
      for (var k = 0; k < txt.length; k++) {
        line += txt[k];
        if (c.measureText(line).width > tw - 40 || k === txt.length - 1) {
          c.fillText(line, 60, y + ln * 32); ln++;
          line = '';
          if (ln > 3) break;
        }
      }
      y += ln * 32;
    }
    /* 꼬리 — 빈 공간이 남지 않게 내용 높이에 맞춰 자른다 */
    var cut = Math.min(H, Math.max(620, Math.round(y) + 84));
    var cv2 = document.createElement('canvas');
    cv2.width = W; cv2.height = cut;
    var c2 = cv2.getContext('2d');
    c2.fillStyle = '#ffffff'; c2.fillRect(0, 0, W, cut);
    try { c2.drawImage(cv, 0, 0); } catch (eCut) {}
    c2.fillStyle = '#94a3b8'; c2.font = '700 19px ' + F;
    c2.fillText('렉카연대 긴급출동 서비스 · 348-12-03479 · 대표 목인수 · 1599-4984 / 010-4949-1079', 60, cut - 40);
    var url = '';
    try { url = cv2.toDataURL('image/png'); } catch (eP) { url = ''; }
    if (!url) { try { setToast('이미지를 만들지 못했습니다.'); } catch (eQ) {} return false; }
    if (retUrl) return url;          /* v602e — 채널 [세팅 실행]이 그림을 받아 카드로 띄운다 */
    var img = $('adi-png-img'), save = $('adi-png-save'), wrap = $('adi-png');
    if (img) img.src = url;
    if (save) {
      var nm = '청구서_' + (e.plate || '') + '_' + String(e.date || '').replace(/-/g, '') + '.png';
      save.href = url; save.setAttribute('download', nm);
    }
    if (wrap) wrap.hidden = false;
    INV.pngSettle = !!withSettle;
    try {
      INV.pngId = e.id;
      var sw = $('adi-png-more');
      if (sw) sw.textContent = withSettle ? '고객용으로 다시' : '정산 포함해 다시';
    } catch (eSw2) {}
    return false;
  };
  /* v602e(#90143) — 세 가지 서류(견적서 · 메세지청구 · 라이드 청구서)를 한 번에 dataURL 로 */
  /* v602e(#90114) — 레키가 회원·차량을 알고 답하도록 목록을 내준다(저장본 없으면 기본 18명) */
  window.adiMembers = function () {
    try {
      var R = loadRates();
      return (R.members || []).map(function (m) { return { name: m.name, cars: m.cars }; });
    } catch (e0) { return []; }
  };
  window.adiDocUrl = function (id, kind) {
    var a = allEntries(), e = null, i;
    for (i = 0; i < a.length; i++) if (a[i].id === id) { e = a[i]; break; }
    if (!e) return '';
    try {
      if (kind === 'est') return drawEstimate(e).toDataURL('image/png');
      if (kind === 'msg') return drawMsg(e).toDataURL('image/png');
      return String(window.adiPng(id, false, true) || '');
    } catch (e0) { return ''; }
  };
  window.adiPngMore = function () {
    if (!INV.pngId) return false;
    var cur = INV.pngSettle ? false : true;
    INV.pngSettle = cur;
    return window.adiPng(INV.pngId, cur);
  };
  window.adiPngClose = function () { var w = $('adi-png'); if (w) w.hidden = true; return false; };

  /* ══ 장부(미니앱) 형식 복사 ══ */
  window.adiCopyLedger = function (id) {
    var e = findEntry(id);
    if (!e) return false;
    var line = [e.plate, (e.from || '-') + '→' + (e.to || '-'), e.work, (e.km ? e.km + 'km' : '-'), e.member || '-'].join(' | ');
    var body = '라이드 출동내역 · 렉카연대 청구·견적서 반영용\n'
      + line + '\n'
      + '회원결재 ' + won(e.payout) + '원 / 청구 ' + won(e.total) + '원 / 매출 ' + won(e.net) + '원\n'
      + JSON.stringify({
        date: e.date, car: e.plate, item: e.work, km: e.km, member: e.member,
        payout: e.payout, charge: e.total, net: e.net, memo: e.memo
      });
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(body).then(function () {
          try { setToast('장부 형식으로 복사했습니다 — 미니앱에 붙여넣으세요.'); } catch (e0) {}
        }, function () { try { setToast('복사가 막혔습니다. 길게 눌러 복사해 주세요.'); } catch (e1) {} });
      } else { throw new Error('no'); }
    } catch (e2) { try { setToast('복사가 막혔습니다. 길게 눌러 복사해 주세요.'); } catch (e3) {} }
    return false;
  };

  /* ══ 정산 탭(서버 KV)으로 반영 — 무엇이 들어가는지 먼저 보여 주고 확인받는다 ══ */
  window.adiSyncSettle = function (id) {
    var e = findEntry(id);
    if (!e) return false;
    var msg = '정산 탭에 이렇게 반영합니다.\n\n'
      + '차량 ' + e.plate + ' · ' + (e.date || '') + '\n'
      + '회원 ' + (e.member || '-') + ' · ' + (e.work || '') + '\n'
      + '공급가 ' + won(e.supply) + '원 / 청구 ' + won(e.total) + '원' + ((e.net !== undefined) ? ('\n매출(회사 몫) ' + won(e.net) + '원') : '')
      + '\n\n같은 차량의 배차 기록을 찾아 그 건에 붙입니다.';
    if (!window.confirm(msg)) return false;
    var base = (typeof RK_FLEET_BASE === 'string') ? RK_FLEET_BASE : 'https://rekka-fleet.mokis6440.workers.dev';
    var key = (typeof admKey === 'function') ? admKey() : '4984';
    fetch(base + '/api/dispatch/list?kind=dispatch&limit=100&key=' + encodeURIComponent(key), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var items = (j && j.items) ? j.items : [];
        var hit = null;
        for (var i = 0; i < items.length; i++) {
          var it = items[i] || {};
          if (String(it.vehicle_no || '').replace(/\s/g, '') === String(e.plate || '').replace(/\s/g, '')) { hit = it; break; }
        }
        if (!hit) {
          try { setToast('배차 기록에서 ' + e.plate + ' 건을 찾지 못했습니다. 미니앱 장부로 보내 주세요.'); } catch (e0) {}
          return;
        }
        var body = {
          key: key, company_code: hit.company_code, id: String(hit.id),
          company: hit.company || '', no: e.plate, driver: e.member || '',
          phone: hit.phone || '', date: String(hit.at || hit.saved_at || e.date || '').slice(0, 19),
          service: e.work || '', supply: Math.round(e.supply || 0), gross: Math.round(e.total || 0), fee: 5
        };
        return fetch(base + '/api/settle/save', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
          body: JSON.stringify(body)
        }).then(function (r2) { return r2.ok ? r2.json() : null; }).then(function (j2) {
          if (!j2 || !j2.ok) { try { setToast('정산 반영에 실패했습니다 — 관리자 키를 확인해 주세요.'); } catch (e1) {} return; }
          e.syncedAt = new Date().toISOString(); persist();
          try { setToast('정산 탭에 반영했습니다 — 공급가 ' + won(e.supply) + '원'); } catch (e2) {}
          try { if (typeof admSet !== 'undefined') admSet.at = 0; } catch (e3) {}
          admLoad();
        });
      })['catch'](function () { try { setToast('인터넷 연결을 확인해 주세요.'); } catch (e4) {} });
    return false;
  };

  /* ══════════════════════════════════════════════════════════════
     음성 명령 — "95주2713 거리 40km로 수정해 줘"
                 "방금 등록한 건 윈치 추가해 줘"
                 "김성균 청구 내역 보여줘"
     ══════════════════════════════════════════════════════════════ */
  function invSay(txt, spk) {
    try { addBub('ai', txt); } catch (e0) {}
    try { if (typeof rkPendSay === 'function') rkPendSay(spk || txt); } catch (e1) {}
  }
  function plateIn(t) {
    var m = String(t || '').replace(/\s+/g, ' ').match(/(\d{2,3})\s*([가-힣])\s*(\d{4})/);
    return m ? (m[1] + m[2] + m[3]) : '';
  }
  function latestEntry() {
    var a = allEntries();
    return a.length ? a[0] : null;
  }
  function entryByPlate(p) {
    var a = allEntries(), pp = String(p || '').replace(/\s/g, '');
    for (var i = 0; i < a.length; i++) if (String(a[i].plate || '').replace(/\s/g, '') === pp) return a[i];
    return null;
  }
  function memberSummary(name) {
    var a = allEntries(), list = [], i, pay = 0, chg = 0, net = 0;
    for (i = 0; i < a.length; i++) {
      if (String(a[i].member || '') !== name) continue;
      list.push(a[i]); pay += Number(a[i].payout || 0); chg += Number(a[i].total || 0); net += Number(a[i].net || 0);
    }
    return { list: list, pay: pay, chg: chg, net: net };
  }
  window.rkInvVoiceCmd = function (t) {
    var s = String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
    if (!s || s.length > 60) return false;
    var plate0 = plateIn(s);
    var editish = /(수정|변경|바꿔|고쳐|추가|빼|정정|올려|내려)/.test(s);
    /* "95주2713 거리 40킬로로 수정해 줘"처럼 번호판 + 고치는 말이면 청구라는 단어가 없어도 받는다 */
    if (!/(청구|정산|견적|라이드|쿠팡|출동건|출동 건|등록한|장부)/.test(s) && !(plate0 && editish)) return false;
    var plate = plate0;
    var mem = memberByName(s);
    var wantEdit = /(수정|변경|바꿔|고쳐|추가|빼|삭제|정정|올려|내려)/.test(s);
    var wantSee = /(보여|알려|조회|내역|얼마|합계|정리|뭐야|뭐지)/.test(s);

    if (wantEdit) {
      var ent = plate ? entryByPlate(plate) : null;
      if (!ent && /(방금|최근|마지막|아까|조금 전)/.test(s)) ent = latestEntry();
      if (!ent && mem) {
        var sm0 = memberSummary(mem.name);
        ent = sm0.list.length ? sm0.list[0] : null;
      }
      if (ent) { invEditByVoice(ent, s); return true; }
      if (plate) {
        invSay(plate + ' 로 등록된 건이 없습니다. 관리자 → 라이드·쿠팡 청구·견적서에서 먼저 등록해 주세요.',
          plate + '로 등록된 청구 건이 없습니다.');
        return true;
      }
    }
    if (wantSee) {
      if (mem) {
        var sm = memberSummary(mem.name);
        if (!sm.list.length) {
          invSay(mem.name + ' 님은 앱에 등록한 청구 건이 아직 없습니다. 미니앱 장부에는 있을 수 있어요.',
            mem.name + ' 님 청구 내역은 앱에 아직 없습니다.');
          return true;
        }
        var h = mem.name + ' 님 청구 내역 — ' + sm.list.length + '건\n'
          + '청구 합계 ' + won(sm.chg) + '원 · 회원지급 ' + won(sm.pay) + '원 · 회사 몫 ' + won(sm.net) + '원\n';
        for (var i = 0; i < Math.min(3, sm.list.length); i++) {
          var x = sm.list[i];
          h += '\n· ' + (x.date || '') + ' ' + (x.plate || '') + ' ' + (x.work || '') + ' ' + won(x.total) + '원';
        }
        invSay(h, mem.name + ' 님은 ' + sm.list.length + '건, 청구 합계 ' + won(sm.chg) + '원입니다.');
        return true;
      }
      if (plate) {
        var e2 = entryByPlate(plate);
        if (e2) {
          invSay(plate + ' — ' + (e2.date || '') + ' ' + (e2.work || '') + ' ' + (e2.sec || '') + '구간'
            + (e2.km ? ' ' + e2.km + 'km' : '') + '\n회원지급 ' + won(e2.payout) + '원 · 청구 ' + won(e2.total) + '원 · 회사 몫 ' + won(e2.net) + '원',
            plate + ' 건은 청구 ' + won(e2.total) + '원, 회원지급 ' + won(e2.payout) + '원입니다.');
          return true;
        }
      }
    }
    return false;
  };
  function invEditByVoice(ent, s) {
    var d = {
      plate: ent.plate, date: ent.date, time: ent.time, from: ent.from, to: ent.to, work: ent.work,
      tons: ent.tons, sec: ent.sec, km: ent.km, empty: ent.empty, load: ent.load, toll: ent.toll,
      etc: ent.etc, member: ent.member, supplyOver: ent.supplyOver, memo: ent.memo, estNo: ent.estNo,
      f: ent.f || {}, photo: ent.photo || '', memberRate: ent.memberRate || 100
    };
    var changed = [];
    var m;
    if ((m = s.match(/(?:거리|이동거리|주행)\s*(?:를|은|는|이)?\s*(\d+(?:\.\d+)?)\s*(?:km|키로|킬로)/))) { d.km = m[1]; changed.push('거리 ' + m[1] + 'km'); }
    if ((m = s.match(/공차\s*(?:거리)?\s*(?:를|은|는|가)?\s*(\d+(?:\.\d+)?)\s*(?:km|키로|킬로)?/))) { d.empty = m[1]; changed.push('공차 ' + m[1] + 'km'); }
    if ((m = s.match(/(?:통행료|실비)\s*(?:를|은|는)?\s*([\d,]+)/))) { d.toll = m[1].replace(/,/g, ''); changed.push('통행료 ' + won(d.toll) + '원'); }
    if ((m = s.match(/(?:금액|청구액|청구가|공급가)\s*(?:를|은|는)?\s*([\d,]+)\s*원?/))) { d.supplyOver = m[1].replace(/,/g, ''); changed.push('청구 공급가 ' + won(d.supplyOver) + '원'); }
    if ((m = s.match(/(\d+(?:\.\d+)?)\s*톤/))) { d.tons = m[1]; changed.push('톤수 ' + m[1]); }
    if ((m = s.match(/([1-5])\s*구간/))) { d.sec = m[1]; changed.push(m[1] + '구간'); }
    if (/(윈치|크레인|하체|액슬|에어|샤프트)/.test(s)) {
      var w = s.match(/(윈치|크레인|하체|액슬|에어|샤프트)/)[1];
      if (/(빼|삭제|없|미사용)/.test(s)) {
        d.memo = String(d.memo || '').replace(new RegExp(w, 'g'), '').replace(/\s{2,}/g, ' ').trim();
        changed.push(w + ' 빼기');
      } else {
        d.memo = (d.memo ? d.memo + ' | ' : '') + w + ' 추가';
        changed.push(w + ' 추가');
      }
    }
    if (/(야간|심야)/.test(s)) { d.f = d.f || {}; d.f.night = !/(빼|해제|취소)/.test(s); changed.push('야간 ' + (d.f.night ? '적용' : '해제')); }
    if (/휴일/.test(s)) { d.f = d.f || {}; d.f.holiday = !/(빼|해제|취소)/.test(s); changed.push('휴일 ' + (d.f.holiday ? '적용' : '해제')); }
    if (/(비|우천)/.test(s)) { d.f = d.f || {}; d.f.rain = !/(빼|해제|취소)/.test(s); changed.push('비 ' + (d.f.rain ? '적용' : '해제')); }
    if (/눈/.test(s)) { d.f = d.f || {}; d.f.snow = !/(빼|해제|취소)/.test(s); changed.push('눈 ' + (d.f.snow ? '적용' : '해제')); }
    var mem = memberByName(s);
    if (mem && mem.name !== d.member && /(회원|담당|기사)/.test(s)) { d.member = mem.name; changed.push('회원 ' + mem.name); }
    if (!changed.length) {
      invSay(ent.plate + ' 건을 찾았습니다. 무엇을 바꿀지 말씀해 주세요 — 예) "거리 40킬로로", "통행료 11200", "윈치 추가".',
        ent.plate + ' 건을 찾았습니다. 무엇을 바꿀까요?');
      return;
    }
    var c = invCalc(d);
    var now = new Date().toISOString();
    ent.km = d.km; ent.empty = d.empty; ent.toll = d.toll; ent.etc = d.etc; ent.supplyOver = d.supplyOver;
    ent.tons = d.tons; ent.sec = d.sec || c.sec; ent.memo = d.memo; ent.f = d.f; ent.member = d.member;
    ent.supply = c.supply; ent.supplyAuto = c.supplyAuto; ent.vat = c.vat; ent.total = c.total;
    ent.ride = c.ride; ent.tax = c.tax; ent.payout = c.payout; ent.net = c.net;
    ent.pLines = c.pLines; ent.qLines = c.qLines; ent.updatedAt = now; ent.syncedAt = '';
    persist();
    invSay(ent.plate + ' 건을 고쳤습니다 — ' + changed.join(', ') + '\n'
      + '회원지급 ' + won(ent.payout) + '원 · 청구 ' + won(ent.total) + '원 · 회사 몫 ' + won(ent.net) + '원',
      ent.plate + ' 건을 고쳤습니다. 회원지급 ' + won(ent.payout) + '원, 청구 ' + won(ent.total) + '원입니다.');
    try { if (typeof admState !== 'undefined' && admState.tab === 'inv') admLoad(); } catch (e0) {}
  }


  /* ══════════════════════════════════════════════════════════════════════
     v599 — 24시 앱 하나로 12월 청구표·회원결재·서류함까지 끝낸다
     · 12월 장부 25건 = 「렉카연대 청구·견적서」·「라이드 출동내역」 장부의 실제 값
       (차량·일자·시각·출발/도착·품목·회원·회원지급·청구·메모·선결재·견적번호)
     · 이 25건은 미니앱 장부의 원본이라 지우지 않는다(고치면 이 앱 장부가 이긴다).
     · [선결재]/[미결제]는 이 기기 저장값 + 렉카연대 서버(/api/inv/save)에 함께 남는다.
     · 관리자 15번째 칸 [청구·견적] = 주차별 청구표 / 회원결재 / 서류함
     ══════════════════════════════════════════════════════════════════════ */
  var LED = [
    {"n": 1, "d": "2026-11-30", "t": "16:17", "c": "94두6390", "m": "8.5T 구쎈", "l": "곤지암 광여로 189-9→포천 신북면 중앙로 350", "f1": "곤지암 광여로 189-9", "f2": "포천 신북면 중앙로 350", "w": "견인", "nt": "87km", "mb": "신훈철", "ct": "010-6284-3366", "p": 640000, "ch": 870000, "pp": 0, "en": "", "wk": "w1", "km": "87", "sec": ""},
    {"n": 2, "d": "2026-12-01", "t": "08:21", "c": "87모1636", "m": "8.5T 파비스", "l": "쿠팡 남양주3캠프(화도)", "f1": "쿠팡 남양주3캠프(화도)", "f2": "", "w": "잠금해제", "nt": "", "mb": "김민주", "ct": "김준오 010-9912-6180", "p": 50000, "ch": 100000, "pp": 1, "en": "", "wk": "w1", "km": "", "sec": ""},
    {"n": 3, "d": "2026-12-02", "t": "09:27", "c": "95주2733", "m": "8.5T 파비스", "l": "시흥 광석동 548", "f1": "시흥 광석동 548", "f2": "", "w": "배터리충전", "nt": "", "mb": "전승우", "ct": "미확인 010-8932-6996", "p": 50000, "ch": 100000, "pp": 1, "en": "", "wk": "w1", "km": "", "sec": ""},
    {"n": 4, "d": "2026-12-03", "t": "09:56", "c": "82가0291", "m": "5T 메가트럭", "l": "대전IC→벌곡휴게소→광주 그린자동차공업사", "f1": "대전IC", "f2": "벌곡휴게소→광주 그린자동차공업사", "w": "견인", "nt": "공차거리 40km/견인 161km/통행료 11,200", "mb": "최종화", "ct": "최현서 010-2581-1646", "p": 1060000, "ch": 1680000, "pp": 0, "en": "", "wk": "w1", "km": "161", "sec": ""},
    {"n": 5, "d": "2026-12-03", "t": "12:33", "c": "82가0261", "m": "5T 메가트럭", "l": "부천 오정구 오정동", "f1": "부천 오정구 오정동", "f2": "", "w": "배터리충전", "nt": "", "mb": "정경섭", "ct": "김아람 010-8283-5805", "p": 50000, "ch": 100000, "pp": 1, "en": "", "wk": "w1", "km": "", "sec": ""},
    {"n": 6, "d": "2026-12-04", "t": "00:01", "c": "94두6528", "m": "타타대우 KUXEN", "l": "인천항동", "f1": "인천항동", "f2": "", "w": "배터리충전", "nt": "티제이물류센터 6층", "mb": "홍규화", "ct": "천재홍 010-8960-4040", "p": 60000, "ch": 130000, "pp": 0, "en": "", "wk": "w1", "km": "", "sec": ""},
    {"n": 7, "d": "2026-12-04", "t": "08:39", "c": "서울90바7087", "m": "볼보 대형 윙바디", "l": "양주 쿠팡센터→화도 볼보사업소", "f1": "양주 쿠팡센터", "f2": "화도 볼보사업소", "w": "견인", "nt": "49.1km", "mb": "김영민", "ct": "조종민 010-5215-3595", "p": 450000, "ch": 730000, "pp": 0, "en": "", "wk": "w1", "km": "49.1", "sec": ""},
    {"n": 8, "d": "2026-12-04", "t": "09:20", "c": "95주2733", "m": "8.5T 파비스", "l": "시흥 광석동 548", "f1": "시흥 광석동 548", "f2": "", "w": "배터리충전", "nt": "", "mb": "전승우", "ct": "김태형 010-8932-6996", "p": 50000, "ch": 100000, "pp": 1, "en": "", "wk": "w1", "km": "", "sec": ""},
    {"n": 9, "d": "2026-12-04", "t": "10:15", "c": "87모1520", "m": "8.5T 파비스", "l": "쿠팡 양주2캠프", "f1": "쿠팡 양주2캠프", "f2": "", "w": "배터리충전", "nt": "견인접수 | 현장충전", "mb": "이광렬", "ct": "김동해 010-8988-0478", "p": 50000, "ch": 100000, "pp": 0, "en": "", "wk": "w1", "km": "", "sec": ""},
    {"n": 10, "d": "2026-12-05", "t": "14:52", "c": "94두6381", "m": "8.5T 구쎈", "l": "인천 서구 남청라IC→김포 타타대우사업소", "f1": "인천 서구 남청라IC", "f2": "김포 타타대우사업소", "w": "견인", "nt": "견인 19km/우천 +3만", "mb": "이제수", "ct": "", "p": 330000, "ch": 630000, "pp": 0, "en": "", "wk": "w1", "km": "19", "sec": ""},
    {"n": 11, "d": "2026-12-07", "t": "09:18", "c": "경기88바8195", "m": "8.5T FE", "l": "화도읍 차산리→화도 볼보사업소", "f1": "화도읍 차산리", "f2": "화도 볼보사업소", "w": "견인", "nt": "기본 2.7km | 액슬샤프트 1건 | 우천 +3만", "mb": "김영민", "ct": "", "p": 280000, "ch": 400000, "pp": 0, "en": "", "wk": "w2", "km": "2.7", "sec": ""},
    {"n": 12, "d": "2026-12-08", "t": "15:50", "c": "경기88바8190", "m": "8.5t 윙바디", "l": "양지 주북리(세종포천고속도로)→포천 대성공업사", "f1": "양지 주북리(세종포천고속도로)", "f2": "포천 대성공업사", "w": "견인", "nt": "공차 45km | 견인 122km | 액슬샤프트 1건 | 비 +3만", "mb": "장기해", "ct": "홍승화 010-8777-9880", "p": 950000, "ch": 1520000, "pp": 0, "en": "", "wk": "w2", "km": "122", "sec": ""},
    {"n": 13, "d": "2026-12-09", "t": "07:30", "c": "인천85자3018", "m": "8.5T 구쎈", "l": "인천 계양구 봉오대로894번길 33-12→김포 타타대우", "f1": "인천 계양구 봉오대로894번길 33-12", "f2": "김포 타타대우", "w": "견인", "nt": "공차 20km | 견인 18km | 액슬·에어 1건 | 비 +3만", "mb": "이제수", "ct": "김민철 010-3438-0856", "p": 350000, "ch": 510000, "pp": 0, "en": "", "wk": "w2", "km": "18", "sec": ""},
    {"n": 14, "d": "2026-12-09", "t": "11:00", "c": "95주2733", "m": "8.5T 파비스", "l": "경기 부천시 오정구 신흥로511번길 112 부천 저온물류센터", "f1": "경기 부천시 오정구 신흥로511번길 112 부천 저온물류센터", "f2": "", "w": "배터리충전", "nt": "", "mb": "정경섭", "ct": "박서준 010-5179-0927", "p": 50000, "ch": 100000, "pp": 0, "en": "", "wk": "w2", "km": "", "sec": ""},
    {"n": 15, "d": "2026-12-09", "t": "14:01", "c": "95부1373", "m": "8.5T 파비스", "l": "완주 봉동읍(익산IC)→광주 그린자동차공업사", "f1": "완주 봉동읍(익산IC)", "f2": "광주 그린자동차공업사", "w": "견인", "nt": "견인 113.4km | 챔버·샤프트 2건 | 비 +3만", "mb": "박상민", "ct": "박선필 010-4123-9441", "p": 800000, "ch": 1450000, "pp": 0, "en": "", "wk": "w2", "km": "113.4", "sec": ""},
    {"n": 16, "d": "2026-12-09", "t": "15:50", "c": "광주82바3764", "m": "13.5T 파비스", "l": "광주 광산구 평동산단7번로 1 쿠팡 광주2서브허브→광주 북구 삼소로 452-47 그린자동차공업사", "f1": "광주 광산구 평동산단7번로 1 쿠팡 광주2서브허브", "f2": "광주 북구 삼소로 452-47 그린자동차공업사", "w": "견인", "nt": "공차 25.4km | 견인 27.1km | 하체 핸들교정 1건 | 할증 110%(후방견인 별건 50% 포함) | 분배기 에어관련고장 우천관계로 하체작업 수행불능으로 후방위험견인", "mb": "이기채", "ct": "범준호 010-5912-1259", "p": 410000, "ch": 840000, "pp": 0, "en": "", "wk": "w2", "km": "27.1", "sec": ""},
    {"n": 17, "d": "2026-12-10", "t": "13:01", "c": "인천85자3018", "m": "8.5T 구쎈", "l": "원창동 쿠팡 인천22센터→계양구 서운동 130-3", "f1": "원창동 쿠팡 인천22센터", "f2": "계양구 서운동 130-3", "w": "견인", "nt": "공차 15km | 견인 20.2km | 에어연결·액슬작업 2건 | 비 +3만", "mb": "서동진", "ct": "김성빈 010-9504-0745", "p": 350000, "ch": 670000, "pp": 0, "en": "E02612-0020", "wk": "w2", "km": "20.2", "sec": ""},
    {"n": 18, "d": "2026-12-10", "t": "23:57", "c": "89보1317", "m": "5T 메가트럭", "l": "인천 제물포구 서해대로209번길 74 쿠팡 인천15센터", "f1": "인천 제물포구 서해대로209번길 74 쿠팡 인천15센터", "f2": "", "w": "배터리충전", "nt": "쿠팡 인천15센터 | 심야 +30% | ERP 등록", "mb": "서동진", "ct": "최윤필 010-8636-5834", "p": 60000, "ch": 130000, "pp": 0, "en": "E02612-0021", "wk": "w2", "km": "", "sec": ""},
    {"n": 19, "d": "2026-12-11", "t": "04:10", "c": "95주2713", "m": "8.5T 파비스", "l": "서울 서초구 양재대로12길 25 한국화물터미널", "f1": "서울 서초구 양재대로12길 25 한국화물터미널", "f2": "", "w": "타이어교체", "nt": "295/80R/22.5 · 야간 +30% · ERP 등록", "mb": "김성균", "ct": "도준우 010-2990-2180", "p": 620000, "ch": 750000, "pp": 0, "en": "E02612-0022", "wk": "w2", "km": "", "sec": ""},
    {"n": 20, "d": "2026-12-11", "t": "07:40", "c": "인천85자3018", "m": "8.5T 구쎈", "l": "인천 계양구 서운동 130-3(봉오대로894번길 33-12)→김포 타타대우", "f1": "인천 계양구 서운동 130-3(봉오대로894번길 33-12)", "f2": "김포 타타대우", "w": "견인", "nt": "공차 19km | 견인 18km | 하체작업 2건 | 특수용도형 +30%", "mb": "지준명", "ct": "김민철 010-3438-0856", "p": 320000, "ch": 540000, "pp": 0, "en": "E02612-0023", "wk": "w2", "km": "18", "sec": ""},
    {"n": 21, "d": "2026-12-12", "t": "04:48", "c": "서울81배8091", "m": "소형 봉고3 탑차", "l": "경기 부천시 오정구 신흥로511번길 80 켄달스퀘어 부천 로지스틱스파크", "f1": "경기 부천시 오정구 신흥로511번길 80 켄달스퀘어 부천 로지스틱스파크", "f2": "", "w": "타이어펑크", "nt": "타이어 지렁이(플러그) 수리 | 야간 +1만", "mb": "정경섭", "ct": "유병수 010-9781-4044", "p": 30000, "ch": 80000, "pp": 0, "en": "E02612-0024", "wk": "w2", "km": "", "sec": ""},
    {"n": 22, "d": "2026-12-12", "t": "12:04", "c": "94두6528", "m": "타타대우 KUXEN 대형화물", "l": "경기 부천시 오정구 신흥로511번길 112 쿠팡 부천2센터", "f1": "경기 부천시 오정구 신흥로511번길 112 쿠팡 부천2센터", "f2": "", "w": "배터리충전", "nt": "", "mb": "정경섭", "ct": "이학근 010-7361-0111", "p": 50000, "ch": 100000, "pp": 0, "en": "E02612-0025", "wk": "w2", "km": "", "sec": ""},
    {"n": 23, "d": "2026-12-12", "t": "15:51", "c": "87고8139", "m": "5T 메가트럭", "l": "경기 광주시 곤지암읍 광여로 189-9 쿠팡 곤지암1센터→경기 과천시 주암동 162", "f1": "경기 광주시 곤지암읍 광여로 189-9 쿠팡 곤지암1센터", "f2": "경기 과천시 주암동 162", "w": "견인", "nt": "4구간 | 견인 39km | 하체 샤프트 탈거·에어공급 2건 | 특수용도형 +30%", "mb": "신훈철", "ct": "조성범 010-9439-4004", "p": 345000, "ch": 540000, "pp": 0, "en": "E02612-0026", "wk": "w2", "km": "39", "sec": "4"},
    {"n": 24, "d": "2026-12-12", "t": "21:47", "c": "경기88바8210", "m": "8.5T 구쎈", "l": "경기 시흥시 군자로 110(월곶동)→인천 (주)대우트럭 김포정비사업소", "f1": "경기 시흥시 군자로 110(월곶동)", "f2": "인천 (주)대우트럭 김포정비사업소", "w": "견인", "nt": "견인 42km(5구간) | 하체 샤프트 탈거·에어공급 2건 | 특수용도형 30% + 야간 30%", "mb": "설동철", "ct": "박순호 010-6666-6637", "p": 440000, "ch": 830000, "pp": 0, "en": "E02612-0027", "wk": "w2", "km": "42", "sec": "5"},
    {"n": 25, "d": "2026-12-14", "t": "11:24", "c": "95주2712", "m": "8.5T 파비스", "l": "경기 용인시 처인구 양지읍 남평로 113 쿠팡 양지4신선센터", "f1": "경기 용인시 처인구 양지읍 남평로 113 쿠팡 양지4신선센터", "f2": "", "w": "배터리충전", "nt": "ERP 등록", "mb": "홍영주", "ct": "이민규 010-8783-7603", "p": 50000, "ch": 100000, "pp": 0, "en": "E02612-0028", "wk": "w3", "km": "", "sec": ""}]

  var LS_PP = 'rk_inv_prepaid_v1', PP_D = null;
  function loadPp() {
    if (PP_D) return PP_D;
    try { PP_D = JSON.parse(localStorage.getItem(LS_PP) || '{}') || {}; } catch (e0) { PP_D = {}; }
    if (!PP_D || typeof PP_D !== 'object') PP_D = {};
    return PP_D;
  }
  function savePp() { try { localStorage.setItem(LS_PP, JSON.stringify(PP_D || {})); } catch (e0) {} }
  function ledId(n) { var s = String(n); while (s.length < 2) s = '0' + s; return 'D25-' + s; }
  function isLed(id) { return /^D25-[0-9]+$/.test(String(id || '')); }
  function dowOf(d) {
    var t = new Date(String(d || '').slice(0, 10) + 'T00:00:00');
    if (!isFinite(t.getTime())) return '';
    return ['일', '월', '화', '수', '목', '금', '토'][t.getDay()];
  }
  function mdOf(d) {
    var p = String(d || '').slice(0, 10).split('-');
    if (p.length < 3) return String(d || '');
    return Number(p[1]) + '/' + Number(p[2]);
  }
  function korDate(d) {
    var p = String(d || '').slice(0, 10).split('-');
    if (p.length < 3) return String(d || '');
    return p[0] + '년 ' + Number(p[1]) + '월 ' + Number(p[2]) + '일 (' + dowOf(d) + '요일)';
  }
  function wonDot(d) { return String(d || '').slice(0, 10).replace(/-/g, '.'); }
  function monthOf(e) {
    var d = String((e && e.date) || '').slice(0, 10);
    if (String(e && e.week) === 'w1' && d === '2026-11-30') return '2026-12';
    return d.slice(0, 7);
  }
  function round10(v) { return Math.round(Number(v || 0) / 10000) * 10000; }

  /* 12월 장부 25건 → 앱 장부 한 건 */
  function ledEntry(r) {
    var id = ledId(r.n), ov = loadPp()[id] || null;
    var ch = Number(r.ch || 0), p = Number(r.p || 0);
    var vat = Math.round(ch * 0.1);
    return {
      id: id, plate: r.c, date: r.d, time: r.t, from: r.f1 || '', to: r.f2 || '',
      work: r.w, tons: r.m, sec: r.sec || '', km: r.km || '', empty: '', load: '', toll: '', etc: '',
      f: {}, member: r.mb, memberRate: 100,
      supplyOver: '', supply: ch, supplyAuto: ch, vat: vat, total: ch + vat,
      ride: round10(ch * 0.9), tax: Math.round(ch * 0.05), payout: p, net: Math.round(ch * 0.95 - p),
      pLines: [], qLines: [], memo: r.nt || '', estNo: r.en || '',
      prepaid: ov ? !!ov.p : !!r.pp, prepaidDate: ov ? String(ov.d || '') : '', prepaidAt: ov ? String(ov.at || '') : '',
      ledger: 1, week: r.wk || '', loc: r.l || '', contact: r.ct || '', noteRaw: r.nt || '',
      createdAt: r.d, updatedAt: r.d, syncedAt: ''
    };
  }
  function ledEntries() {
    var out = [];
    for (var i = 0; i < LED.length; i++) out.push(ledEntry(LED[i]));
    return out;
  }
  /* 장부 25건 + 앱에서 만든 건 (같은 id 면 앱에 저장된 값이 이긴다) */
  function allEntries() {
    var base = ledEntries(), st = loadEntries(), by = {}, led = {}, out = [], i;
    for (i = 0; i < base.length; i++) { by[base[i].id] = base[i]; led[base[i].id] = 1; }
    for (i = 0; i < st.length; i++) { if (st[i] && st[i].id) by[st[i].id] = st[i]; }
    for (i = 0; i < base.length; i++) out.push(by[base[i].id] || base[i]);
    for (i = 0; i < st.length; i++) { if (st[i] && st[i].id && !led[st[i].id]) out.push(st[i]); }
    out.sort(function (x, y) {
      var a = String(y.date || '') + ' ' + String(y.time || ''), b = String(x.date || '') + ' ' + String(x.time || '');
      return a < b ? -1 : (a > b ? 1 : 0);
    });
    return out;
  }
  function byDateAsc(x, y) {
    var a = String(x.date || '') + ' ' + String(x.time || ''), b = String(y.date || '') + ' ' + String(y.time || '');
    return a < b ? -1 : (a > b ? 1 : 0);
  }

  /* ── 주차 ── */
  var WEEKS = [
    { k: 'w1', label: '1주차', from: '2026-11-30', to: '2026-12-05' },
    { k: 'w2', label: '2주차', from: '2026-12-06', to: '2026-12-12' },
    { k: 'w3', label: '3주차', from: '2026-12-13', to: '2026-12-19' },
    { k: 'w4', label: '4주차', from: '2026-12-20', to: '2026-12-26' },
    { k: 'w5', label: '5주차', from: '2026-12-27', to: '2026-12-31' }
  ];
  function weekOf(date) {
    var d = String(date || '').slice(0, 10);
    for (var i = 0; i < WEEKS.length; i++) if (d >= WEEKS[i].from && d <= WEEKS[i].to) return WEEKS[i].k;
    return '';
  }
  function weekDef(k) { for (var i = 0; i < WEEKS.length; i++) if (WEEKS[i].k === k) return WEEKS[i]; return WEEKS[1]; }
  function weekOfEntry(e) { var k = weekOf(e.date); return k || String(e.week || ''); }
  function weekRange(k) {
    var w = weekDef(k);
    return mdOf(w.from) + '~' + mdOf(w.to);
  }

  /* ── 합계 (미니앱 머리글과 같은 셈) ── */
  function agg(list) {
    var o = { n: 0, supply: 0, vat: 0, total: 0, tax: 0, net: 0, payout: 0, paid: 0, unpaid: 0, unpaidPay: 0 };
    for (var i = 0; i < list.length; i++) {
      var e = list[i], ch = Number(e.supply || 0), p = Number(e.payout || 0);
      o.n++;
      o.supply += ch;
      /* v607 — 건별 vat/total 이 0 으로 저장된 건(예: 82가0293 · IVmxo22vh8252)이
         주차·월 합계를 0원으로 깎지 않게, 공급가가 있으면 부가세 10%로 되살려 더한다. */
      var _vat = Number(e.vat || 0), _tot = Number(e.total || 0);
      if (ch > 0 && (_vat <= 0 || _tot <= 0)) { _vat = Math.round(ch * 0.1); _tot = ch + _vat; }
      o.vat += _vat;
      o.total += _tot;
      o.tax += Math.round(ch * 0.05);
      o.net += Math.round(ch * 0.95 - p);
      o.payout += p;
      if (e.prepaid) o.paid++;
      else { o.unpaid++; o.unpaidPay += p; }
    }
    return o;
  }

  function curTab() { try { return (typeof admState !== 'undefined' && admState.tab) ? admState.tab : 'inv'; } catch (e) { return 'inv'; } }
  function subBar(mode) {
    var items = mode === 'bill'
      ? [['week', '주차별 청구표'], ['member', '회원결재'], ['doc', '서류함']]
      : [['new', '작성·수정'], ['list', '등록 목록'], ['rate', '계약단가']];
    var h = '<div class="adi-sub">', i;
    for (i = 0; i < items.length; i++) {
      h += '<button type="button" class="' + (INV.sub === items[i][0] ? 'on' : '') + '" onclick="adiSub(\'' + items[i][0] + '\')">' + items[i][1] + '</button>';
    }
    return h + '</div>';
  }
  function kbox(k, v, cls) {
    return '<div class="adi-kbox' + (cls ? ' ' + cls : '') + '"><div class="k">' + esc(k) + '</div><div class="v">' + esc(v) + '</div></div>';
  }

  /* ══ [주차별 청구표] ══ */
  window.adiWeekSel = function (k) {
    INV.wk = k || 'w2';
    try { admLoad(); } catch (e0) {}
    return false;
  };
  function weekHtml() {
    var all = allEntries(), list = [], i;
    for (i = 0; i < all.length; i++) if (monthOf(all[i]) === '2026-12') list.push(all[i]);
    var k = agg(list);
    var wk = INV.wk || '';
    if (!wk) {
      for (i = WEEKS.length - 1; i >= 0; i--) {
        var has = null;
        for (var j = 0; j < list.length; j++) if (weekOfEntry(list[j]) === WEEKS[i].k) { has = WEEKS[i].k; break; }
        if (has) { wk = has; break; }
      }
      if (!wk) wk = 'w2';
    }
    INV.wk = wk;
    var wl = [], w;
    for (i = 0; i < list.length; i++) if (weekOfEntry(list[i]) === wk) wl.push(list[i]);
    wl.sort(byDateAsc);
    w = agg(wl);
    var def = weekDef(wk);
    var h = '<div class="adi-wrap">' + subBar('bill');

    /* 이번 달 요약 — 미니앱 머리글과 같은 숫자 */
    h += '<div class="adi-card"><div class="adi-h"><b>2026년 12월 청구표</b><span class="k">' + k.n + '건 · 선결재 ' + k.paid + ' · 미결제 ' + k.unpaid + '</span></div>'
      + '<div class="adi-grid4">'
      + kbox('청구 합계 (VAT별도)', won(k.supply) + '원')
      + kbox('청구 (VAT포함)', won(k.total) + '원')
      + kbox('종소세 5% 누적', won(k.tax) + '원', 'tax')
      + kbox('매출 합계 (5% 공제후)', won(k.net) + '원', 'net')
      + '</div></div>';

    /* 주차 칩 */
    h += '<div class="wk-bar">';
    for (i = 0; i < WEEKS.length; i++) {
      var c = 0;
      for (var q = 0; q < list.length; q++) if (weekOfEntry(list[q]) === WEEKS[i].k) c++;
      h += '<button type="button" class="wk-chip' + (WEEKS[i].k === wk ? ' on' : '') + '" onclick="adiWeekSel(\'' + WEEKS[i].k + '\')">'
        + '<b>12월 ' + WEEKS[i].label + '</b><span>' + (c ? (c + '건') : '예정') + '</span></button>';
    }
    h += '</div>';

    /* 선택 주차 청구표 */
    h += '<div class="adi-card"><div class="adi-h"><b>12월 ' + esc(def.label) + ' 청구표</b><span class="k">' + esc(weekRange(wk)) + '</span></div>'
      + '<div class="adi-tot"><div class="row"><span>출동 ' + w.n + '건</span><span>공급가 ' + won(w.supply) + '원</span></div>'
      + '<div class="row"><span>부가세 10%</span><span>' + won(w.vat) + '원</span></div>'
      + '<div class="row"><span>청구 합계(VAT 포함)</span><span>' + won(w.total) + '원</span></div></div>';
    if (!wl.length) {
      h += '<div class="adi-empty">이 주차에는 아직 출동 내역이 없습니다.</div>';
    } else {
      h += '<table class="adi-tb"><thead><tr><th>No</th><th>일자</th><th>차량번호</th><th>품목</th><th class="r">금액(원)</th></tr></thead><tbody>';
      for (i = 0; i < wl.length; i++) {
        var e = wl[i];
        h += '<tr><td>' + (i + 1) + '</td><td>' + mdOf(e.date) + '(' + dowOf(e.date) + ')</td>'
          + '<td class="pl">' + esc(e.plate || '-') + '</td><td>' + esc(e.work || '') + '</td>'
          + '<td class="r">' + won(e.supply) + '</td></tr>';
      }
      h += '</tbody></table>';
    }
    h += '<div class="adi-note">쿠팡 라이드(주)로 매주 월요일 오전 9시에 보내는 청구표입니다. 아래 버튼을 누르면 그대로 보낼 수 있는 청구표 PNG가 만들어집니다.</div>'
      + '<div class="adi-row2"><button type="button" class="adi-btn save" onclick="adiWeekPng()">12월 ' + esc(def.label) + ' 청구표 PNG 저장·공유</button></div>'
      + '</div></div>';
    return h;
  }

  /* ══ [회원결재] ══ */
  window.adiMemSel = function (n) {
    INV.memSel = n || '';
    try { admLoad(); } catch (e0) {}
    return false;
  };
  function memberHtml() {
    var all = allEntries(), list = [], i, byMem = {}, order = [];
    for (i = 0; i < all.length; i++) if (monthOf(all[i]) === '2026-12') list.push(all[i]);
    for (i = 0; i < list.length; i++) {
      var n = String(list[i].member || '회원 미지정');
      if (!byMem[n]) { byMem[n] = { name: n, n: 0, pay: 0, ch: 0, paid: 0 }; order.push(n); }
      byMem[n].n++; byMem[n].pay += Number(list[i].payout || 0); byMem[n].ch += Number(list[i].supply || 0);
      if (list[i].prepaid) byMem[n].paid++;
    }
    order.sort(function (a, b) { return byMem[b].pay - byMem[a].pay; });
    var k = agg(list);
    var sel = INV.memSel || '';
    var show = sel ? list.filter(function (e) { return String(e.member || '회원 미지정') === sel; }) : list;
    show.sort(byDateAsc);
    var sk = agg(show);

    var h = '<div class="adi-wrap">' + subBar('bill');
    h += '<div class="adi-card"><div class="adi-h"><b>회원결재</b><span class="k">12월 ' + k.n + '건 · ' + (sel ? esc(sel) : '전체') + '</span></div>'
      + '<div class="adi-grid4">'
      + kbox('회원결재 합계', won(sk.payout) + '원')
      + kbox('■ 선결재', won(sk.payout - sk.unpaidPay) + '원', 'net')
      + kbox('미결제 잔여', won(sk.unpaidPay) + '원', 'tax')
      + kbox('청구 합계 (VAT별도)', won(sk.supply) + '원')
      + '</div></div>';
    /* 회원 칩 */
    h += '<div class="adi-mem-bar">'
      + '<button type="button" class="adi-mem2' + (!sel ? ' on' : '') + '" onclick="adiMemSel(\'\')">전체<span>' + k.n + '건 · ' + won(k.payout) + '원</span></button>';
    for (i = 0; i < order.length; i++) {
      var m = byMem[order[i]];
      h += '<button type="button" class="adi-mem2' + (sel === m.name ? ' on' : '') + '" onclick="adiMemSel(\'' + esc(m.name).replace(/'/g, '') + '\')">'
        + esc(m.name) + '<span>' + m.n + '건 · ' + won(m.pay) + '원</span></button>';
    }
    h += '</div>';

    /* 월간·연간 누적 */
    h += '<div class="adi-card"><div class="adi-h"><b>' + (sel ? esc(sel) + ' 님' : '전체') + ' 누적</b><span class="k">선결재 ' + (sk.n - sk.unpaid) + ' · 미결제 ' + sk.unpaid + '</span></div>'
      + '<div class="adi-tot">'
      + '<div class="row"><span>12월 누적</span><span>' + sk.n + '건 · 지급 ' + won(sk.payout) + '원</span></div>'
      + '<div class="row"><span>2026년 누적</span><span>' + sk.n + '건 · 지급 ' + won(sk.payout) + '원</span></div>'
      + '<div class="row"><span>■ 선결재 ' + (sk.n - sk.unpaid) + '건</span><span>' + won(sk.payout - sk.unpaidPay) + '원</span></div>'
      + '<div class="row"><span>미결제 잔여 ' + sk.unpaid + '건</span><span>' + won(sk.unpaidPay) + '원</span></div>'
      + '</div></div>';

    if (!show.length) {
      h += '<div class="adi-empty">이 회원의 12월 출동 내역이 없습니다.</div></div>';
      return h;
    }
    for (i = 0; i < show.length; i++) {
      var e = show[i];
      var pp = !!e.prepaid;
      h += '<div class="adi-item">'
        + '<div class="tp"><span>' + esc(e.plate || '-') + ' · ' + esc(e.work || '') + '</span><span class="amt">' + won(e.supply) + '원</span></div>'
        + '<div class="sm">' + mdOf(e.date) + '(' + dowOf(e.date) + ')' + (e.time ? ' ' + esc(e.time) : '') + ' · ' + esc(e.member || '회원 미지정') + (e.tons ? ' · ' + esc(e.tons) : '') + '</div>'
        + '<div class="sm">' + esc(e.from || '-') + (e.to ? ' → ' + esc(e.to) : '') + '</div>'
        + '<div class="sm">회원지급 <b>' + won(e.payout) + '원</b> · 청구 ' + won(e.supply) + '원 (VAT별도)</div>'
        + '<div class="pp-row"><button type="button" class="pp-btn ' + (pp ? 'ok' : 'no') + '" onclick="adiPrepaid(\'' + esc(e.id) + '\')">'
        + (pp ? '■ 선결재' : '미결제') + '</button>'
        + (pp ? '<span class="pp-when">' + (e.prepaidDate ? wonDot(e.prepaidDate) + ' 선결재' : '선결재 (날짜 미기록)') + '</span>' : '')
        + '<span style="flex:1"></span>'
        + '<button type="button" class="adi-btn ghost" style="flex:0 0 auto;padding:5px 9px;font-size:10.5px;" onclick="adiDoc(\'' + esc(e.id) + '\',\'msg\')">메세지청구</button>'
        + '</div></div>';
    }
    h += '</div>';
    return h;
  }

  /* 선결재 ↔ 미결제 — 이 기기 + 서버에 함께 남긴다 */
  window.adiPrepaid = function (id) {
    var a = allEntries(), e = null, i;
    for (i = 0; i < a.length; i++) if (a[i].id === id) { e = a[i]; break; }
    if (!e) return false;
    var next = !e.prepaid;
    var p = loadPp();
    var nowIso = (new Date()).toISOString();
    p[id] = { p: next ? 1 : 0, d: next ? nowIso.slice(0, 10) : '', at: nowIso };
    savePp();
    e.prepaid = next;
    e.prepaidDate = p[id].d;
    e.prepaidAt = nowIso;
    if (!isLed(id)) {
      var st = loadEntries();
      for (i = 0; i < st.length; i++) if (st[i].id === id) { st[i].prepaid = next; st[i].prepaidDate = e.prepaidDate; st[i].prepaidAt = nowIso; break; }
      ENTRIES = st; persist();
    }
    try { setToast((e.plate || '') + ' ' + mdOf(e.date) + ' — ' + (next ? '선결재' : '미결제') + '로 바꿨습니다.'); } catch (e0) {}
    /* v606 — 서버에는 선결재 전용 길(/api/inv/prepay)로 먼저 알리고, 내용도 함께 올린다 */
    try { invPrepay(id, next, e.prepaidDate, nowIso, null); } catch (ePp) {}
    try { invPush(e); } catch (e1) {}
    try { admLoad(); } catch (e2) {}
    return false;
  };

  /* ══ [서류함] ══ */
  var DOC_Q = '';
  window.adiSearch = function (v) {
    DOC_Q = String(v || '');
    var box = $('adi-doclist');
    if (box) box.innerHTML = docListHtml();
    var c = $('adi-doc-count');
    if (c) c.textContent = docCountText();
    return false;
  };
  function docCountText() {
    var a = allEntries().filter(function (e) { return monthOf(e) === '2026-12'; });
    var n = docMatch(a).length;
    if (!normQ(DOC_Q)) return '12월 장부 ' + a.length + '건';
    return n + '건 / 12월 장부 ' + a.length + '건';
  }
  function normQ(s) {
    return String(s || '').toLowerCase().replace(/[\s\-\.\/()]/g, '');
  }
  function docMatch(list) {
    var q = normQ(DOC_Q);
    if (!q) return list;
    var out = [], i;
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      var bag = normQ([e.plate, e.date, mdOf(e.date), e.from, e.to, e.loc, e.member, e.work, e.tons, e.memo].join(' '));
      if (bag.indexOf(q) >= 0) out.push(e);
    }
    return out;
  }
  function docListHtml() {
    var a = allEntries().filter(function (e) { return monthOf(e) === '2026-12'; });
    var list = docMatch(a);
    if (!list.length) return '<div class="adi-empty">찾는 출동 건이 없습니다.</div>';
    var h = '', i;
    for (i = 0; i < list.length; i++) {
      var e = list[i];
      h += '<div class="adi-item">'
        + '<div class="tp"><span>' + esc(e.plate || '-') + ' · ' + esc(e.work || '') + '</span><span class="amt">' + won(e.supply) + '원</span></div>'
        + '<div class="sm">' + mdOf(e.date) + '(' + dowOf(e.date) + ')' + (e.time ? ' ' + esc(e.time) : '') + ' · ' + esc(e.member || '회원 미지정') + (e.tons ? ' · ' + esc(e.tons) : '') + (e.estNo ? ' · ' + esc(e.estNo) : '') + '</div>'
        + '<div class="sm">' + esc(e.from || '-') + (e.to ? ' → ' + esc(e.to) : '') + '</div>'
        + '<div class="doc-row">'
        + '<button type="button" class="alt" onclick="adiDoc(\'' + esc(e.id) + '\',\'est\')">견적서 PNG</button>'
        + '<button type="button" onclick="adiDoc(\'' + esc(e.id) + '\',\'inv\')">청구서 PNG</button>'
        + '<button type="button" class="msg" onclick="adiDoc(\'' + esc(e.id) + '\',\'msg\')">메세지청구 PNG</button>'
        + '</div></div>';
    }
    return h;
  }
  function docHtml() {
    var h = '<div class="adi-wrap">' + subBar('bill');
    h += '<div class="adi-card"><div class="adi-h"><b>서류함</b><span class="k" id="adi-doc-count">' + esc(docCountText()) + '</span></div>'
      + '<div class="adi-qbar"><input id="adi-q" class="adi-q" type="search" autocomplete="off" placeholder="차량번호 · 날짜 · 지역 · 회원명" value="' + esc(DOC_Q) + '" oninput="adiSearch(this.value)"></div>'
      + '<div class="adi-note">버튼 한 번이면 그 건의 서류가 PNG로 만들어집니다. 만들어 둔 문서는 미니앱 서류함에도 그대로 있습니다.</div></div>'
      + '<div id="adi-doclist" style="display:flex;flex-direction:column;gap:8px;">' + docListHtml() + '</div>'
      + '</div>';
    return h;
  }

  /* ══ 서류 PNG 만들기 (공통) ══ */
  var DOCF = '"Noto Sans CJK KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
  function ncv(W, H) {
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
    return { cv: cv, c: c };
  }
  function txt(c, s, x, y, size, weight, color, align) {
    c.font = (weight || 800) + ' ' + size + 'px ' + DOCF;
    c.fillStyle = color || '#0f172a';
    c.textAlign = align || 'left';
    c.fillText(String(s == null ? '' : s), x, y);
    c.textAlign = 'left';
  }
  function txtFit(c, s, x, y, size, weight, color, maxW, align) {
    c.font = (weight || 800) + ' ' + size + 'px ' + DOCF;
    c.fillStyle = color || '#0f172a';
    c.textAlign = align || 'left';
    var t = String(s == null ? '' : s);
    if (c.measureText(t).width > maxW) {
      while (t.length > 1 && c.measureText(t + '…').width > maxW) t = t.slice(0, -1);
      t += '…';
    }
    c.fillText(t, x, y);
    c.textAlign = 'left';
  }
  function rrect(c, x, y, w, h, r) {
    var rr = Math.min(r || 8, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y);
    c.lineTo(x + w - rr, y); c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr); c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h); c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr); c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }
  function todayStr() {
    var d = new Date();
    return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  }
  function korAmt(n) {
    var D = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
    var U = ['', '십', '백', '천'];
    var BIG = ['', '만', '억', '조'];
    function four(v) {
      var s = '', i, d;
      for (i = 3; i >= 0; i--) {
        d = Math.floor(v / Math.pow(10, i)) % 10;
        if (!d) continue;
        s += (d === 1 && i > 0 ? '' : D[d]) + U[i];
      }
      return s;
    }
    var v = Math.round(Number(n || 0)), out = '', g = 0, part;
    if (!v) return '영';
    while (v > 0 && g < BIG.length) {
      part = v % 10000;
      if (part) out = four(part) + BIG[g] + out;
      v = Math.floor(v / 10000);
      g++;
    }
    return out;
  }
  function surPct(memo) {
    var s = String(memo || ''), p = 0, m;
    var re = /(야간|심야|비|우천|눈|폭설|휴일|공휴일|특수용도형|악천후)\s*\+?\s*(\d{1,3})\s*%/g;
    while ((m = re.exec(s))) p += Number(m[2]);
    if (!p) {
      var m2 = s.match(/할증\s*(\d{1,3})\s*%/);
      if (m2) p = Number(m2[1]);
    }
    if (p > 200) p = 200;
    return p;
  }
  function noteOf(e) {
    var s = String(e.memo || '');
    if (!s) return '';
    var parts = s.split(/\s*[|·]\s*|\s*\/\s*/), out = [], i;
    for (i = 0; i < parts.length; i++) {
      var p = String(parts[i] || '').trim();
      if (!p) continue;
      if (/^(공차|견인|출동거리|기본|주행)\s*[\d.]+\s*km/.test(p)) continue;
      if (/^[\d.]+\s*km$/.test(p)) continue;
      if (/^(비|우천|눈|야간|심야|휴일)\s*\+?\s*\d+(만|원|%)$/.test(p)) continue;
      if (/^쿠팡\s.*(센터|캠프)$/.test(p)) continue;
      if (/^할증\s*\d+%/.test(p)) p = p.replace(/\s*\(.*$/, '');
      out.push(p);
    }
    var t = out.join(' · ');
    if (t.length > 32) t = t.slice(0, 31) + '…';
    return t;
  }
  function pngOpen(url, name, cap, kind) {
    var img = $('adi-png-img'), save = $('adi-png-save'), wrap = $('adi-png'), more = $('adi-png-more'), capEl = $('adi-png-cap');
    if (img) img.src = url;
    if (save) { save.href = url; save.setAttribute('download', name); }
    if (more) more.hidden = (kind !== 'inv');
    if (capEl) capEl.textContent = cap || '';
    if (wrap) wrap.hidden = false;
    INV.pngUrl = url; INV.pngName = name; INV.pngKind = kind || '';
  }
  window.adiPngShare = function () {
    var u = INV.pngUrl, n = INV.pngName || '렉카연대.png';
    if (!u) return false;
    try {
      if (navigator.share && window.File && window.atob) {
        var bin = atob(String(u).split(',')[1] || '');
        var arr = new Uint8Array(bin.length), i;
        for (i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        var f = new File([arr], n, { type: 'image/png' });
        if (navigator.canShare && !navigator.canShare({ files: [f] })) throw new Error('nos');
        navigator.share({ files: [f], title: n })['catch'](function () {});
        return false;
      }
    } catch (e0) {}
    try { setToast('[폰에 저장]을 누른 뒤 사진첩에서 카톡·문자로 보내 주세요.'); } catch (e1) {}
    return false;
  };

  /* ══ ① 주간 청구표 PNG — 쿠팡 라이드(주)로 보내는 그 청구표 ══ */
  window.adiWeekPng = function () {
    var wk = INV.wk || 'w2';
    var all = allEntries(), list = [], i;
    for (i = 0; i < all.length; i++) if (monthOf(all[i]) === '2026-12' && weekOfEntry(all[i]) === wk) list.push(all[i]);
    list.sort(byDateAsc);
    if (!list.length) {
      try { setToast('이 주차에는 출동 내역이 없어 청구표를 만들 수 없습니다.'); } catch (e0) {}
      return false;
    }
    var url = '';
    try { url = drawWeekly(list, wk).toDataURL('image/png'); } catch (e1) { url = ''; }
    if (!url) { try { setToast('이미지를 만들지 못했습니다.'); } catch (e2) {} return false; }
    var def = weekDef(wk);
    pngOpen(url, '쿠팡라이드_청구표_12월' + def.label + '.png', '12월 ' + def.label + ' 청구표 · ' + list.length + '건', 'week');
    return false;
  };
  function drawWeekly(list, wk) {
    var W = 1240, P = 64, RP = W - P, i, k, y;
    var w = weekDef(wk), s = agg(list);
    var rows = list.slice(0).sort(byDateAsc);
    var TH = 54, RH = 52;
    var headH = 330;
    var H = headH + TH + RH * rows.length + 118 + 120;
    var o = ncv(W, H), c = o.c;

    c.fillStyle = '#16305e'; c.fillRect(0, 0, W, 12);
    c.font = '900 26px ' + DOCF;
    var cw = c.measureText('coupang').width;
    txt(c, 'coupang', P, 64, 26, 900, '#c2410c');
    txt(c, '/ RIDE CARE SERVICE STATEMENT', P + cw + 12, 64, 14, 700, '#64748b');
    txt(c, '12월 긴급출동 서비스내역', P, 118, 44, 900, '#10233f');
    txt(c, '기간: ' + w.from + ' ~ ' + w.to + '   ·   발행일: ' + todayStr(), P, 154, 18, 700, '#64748b');

    var rx = RP - 78;
    txt(c, '렉카연대 대형렉카', rx, 64, 23, 900, '#10233f', 'right');
    txt(c, '사업자번호 133-57-00925  |  대표 목지수', rx, 94, 15.5, 700, '#334155', 'right');
    txt(c, '대표번호 1599-4984  |  담당 목인수', rx, 118, 15.5, 700, '#334155', 'right');
    txt(c, '수신  라이드(주) 귀중 (참조: 석호민 부장)', rx, 142, 15.5, 700, '#334155', 'right');
    c.strokeStyle = '#b91c1c'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(RP - 36, 86, 34, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(RP - 36, 86, 28, 0, Math.PI * 2); c.stroke();
    txt(c, '렉카', RP - 36, 81, 12, 900, '#b91c1c', 'center');
    txt(c, '연대', RP - 36, 97, 12, 900, '#b91c1c', 'center');

    c.strokeStyle = '#10233f'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(P, 180); c.lineTo(RP, 180); c.stroke();

    rrect(c, P, 204, RP - P, 92, 10);
    c.fillStyle = '#eef4fc'; c.fill();
    c.strokeStyle = '#cfe0f5'; c.lineWidth = 1.5; c.stroke();
    txt(c, '총 출동건수', P + 26, 236, 16, 700, '#64748b');
    txt(c, s.n + '건', P + 26, 274, 28, 900, '#10233f');
    c.strokeStyle = '#d6e4f7'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(P + 212, 218); c.lineTo(P + 212, 282); c.stroke();
    txt(c, '청구 합계금액 (VAT 포함)', P + 242, 236, 16, 700, '#64748b');
    txt(c, '공급가액 ' + won(s.supply) + ' + 부가세 ' + won(s.vat), P + 242, 270, 15, 700, '#475569');
    txt(c, 'W ' + won(s.total), RP - 26, 276, 34, 900, '#10233f', 'right');

    var cx = [P, P + 58, P + 122, P + 180, P + 396, P + 604, P + 790, RP];
    y = headH;
    c.fillStyle = '#16305e'; c.fillRect(P, y, RP - P, TH);
    var heads = ['No.', '일자', '요일', '차량번호', '품목', '금액 (원)', '특이사항'];
    var al = ['center', 'center', 'center', 'left', 'left', 'right', 'left'];
    for (i = 0; i < heads.length; i++) {
      var wcol = cx[i + 1] - cx[i];
      var xh = al[i] === 'center' ? cx[i] + wcol / 2 : (al[i] === 'right' ? cx[i + 1] - 18 : cx[i] + 16);
      txt(c, heads[i], xh, y + TH / 2 + 7, 18, 900, '#ffffff', al[i]);
    }
    y += TH;

    /* 같은 날짜끼리 일자·요일 칸을 합친다 */
    var groups = [], g0 = 0;
    for (i = 0; i < rows.length; i++) {
      if (i === rows.length - 1 || String(rows[i + 1].date) !== String(rows[i].date)) {
        groups.push({ a: g0, b: i, date: rows[i].date });
        g0 = i + 1;
      }
    }
    var top = y;
    for (i = 0; i < rows.length; i++) {
      if (i % 2 === 1) { c.fillStyle = '#f4f8fd'; c.fillRect(P, y, RP - P, RH); }
      var e = rows[i];
      txt(c, String(i + 1), cx[0] + (cx[1] - cx[0]) / 2, y + 34, 19, 800, '#10233f', 'center');
      txtFit(c, e.plate || '-', cx[3] + 16, y + 34, 19, 900, '#10233f', cx[4] - cx[3] - 26);
      txtFit(c, e.work || '', cx[4] + 16, y + 34, 19, 800, '#10233f', cx[5] - cx[4] - 26);
      txt(c, won(e.supply), cx[6] - 18, y + 34, 19, 900, '#10233f', 'right');
      txtFit(c, noteOf(e), cx[6] + 16, y + 34, 15.5, 700, '#1d4ed8', RP - cx[6] - 30);
      y += RH;
    }
    var bot = y;
    c.strokeStyle = '#cfdcf0'; c.lineWidth = 1;
    c.strokeRect(P, top, RP - P, bot - top);
    for (k = 3; k < cx.length - 1; k++) {
      c.beginPath(); c.moveTo(cx[k], top); c.lineTo(cx[k], bot); c.stroke();
    }
    for (i = 0; i < groups.length; i++) {
      var gy = top + groups[i].a * RH, gh = (groups[i].b - groups[i].a + 1) * RH;
      if (i > 0) { c.beginPath(); c.moveTo(P, gy); c.lineTo(cx[3], gy); c.stroke(); }
      txt(c, String(Number(String(groups[i].date).slice(8, 10))), cx[1] + (cx[2] - cx[1]) / 2, gy + gh / 2 + 7, 19, 800, '#10233f', 'center');
      txt(c, dowOf(groups[i].date), cx[2] + (cx[3] - cx[2]) / 2, gy + gh / 2 + 7, 19, 800, '#10233f', 'center');
    }
    c.beginPath(); c.moveTo(cx[1], top); c.lineTo(cx[1], bot); c.stroke();
    for (k = 1; k <= 2; k++) { c.beginPath(); c.moveTo(P, top); c.lineTo(P, top); c.stroke(); }

    /* 합계 줄 */
    y = bot + 26;
    rrect(c, P, y, RP - P, 56, 8);
    c.fillStyle = '#eef4fc'; c.fill();
    c.strokeStyle = '#16305e'; c.lineWidth = 2; c.stroke();
    txt(c, '합  계', P + 26, y + 36, 21, 900, '#10233f');
    txt(c, '총 ' + s.n + '건', P + 240, y + 36, 20, 800, '#10233f');
    txt(c, won(s.supply) + '원 (VAT 별도)', RP - 26, y + 36, 21, 900, '#10233f', 'right');

    c.strokeStyle = '#e2e8f0'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(P, H - 86); c.lineTo(RP, H - 86); c.stroke();
    txt(c, '렉카연대 대형렉카  ·  전국 24시 대형렉카  ·  긴급출동 1599-4984', P, H - 56, 15, 700, '#94a3b8');
    txt(c, '1 / 1', RP, H - 56, 15, 700, '#94a3b8', 'right');
    return o.cv;
  }

  /* ══ ② 견적서 PNG ══ */
  function estLines(e) {
    /* v791c — 레키·계약단가 엔진(rk-rate)이 계산한 품목 줄(qLines)이 있으면
       실제 견적서처럼 그 순서(출동거리 → 기본견인 → 하체작업 → 추가견인 → 적재물 → 구난장비 → 할증)와
       규격·수량·단가를 그대로 쓴다. 장부(D25-xx)처럼 qLines 가 없는 건은 예전 계산으로 돌아간다. */
    if (e && e.qLines && e.qLines.length) {
      var out = [];
      for (var qi = 0; qi < e.qLines.length; qi++) {
        var L = e.qLines[qi] || {};
        var amt = Number(L.v != null ? L.v : L.a) || 0;
        if (!amt) continue;
        out.push({
          n: L.k || '항목', s: L.s || '',
          q: (L.q != null ? L.q : 1), u: (L.u != null ? L.u : amt), a: amt
        });
      }
      if (out.length) return out;
    }
    var sup = Number(e.supply || 0), pct = surPct(e.memo);
    var base = pct ? Math.round(sup / (1 + pct / 100)) : sup;
    var sur = sup - base, lines = [];
    var km = Number(e.km || 0), dist = 0;
    if (km > 10) { var over = Math.round(km) - 10; dist = over * 3000; if (dist > base) dist = base; }
    var toll = 0, tm = String(e.memo || '').match(/통행료\s*([\d,]+)/);
    if (tm) toll = Number(String(tm[1]).replace(/,/g, '')) || 0;
    if (toll + dist > base) toll = Math.max(0, base - dist);
    var workAmt = base - dist - toll;
    if (dist > 0) lines.push({ n: '출동거리', s: Math.round(km) + 'km', q: Math.round(dist / 3000), u: 3000, a: dist });
    if (toll > 0) lines.push({ n: '통행료(실비)', s: '', q: 1, u: toll, a: toll });
    lines.push({ n: (e.work || '견인') + ' (현장 출동·작업)', s: e.tons || '', q: 1, u: workAmt, a: workAmt });
    if (sur > 0) lines.push({ n: '할증', s: pct + '%', q: 1, u: sur, a: sur });
    return lines;
  }
  function drawEstimate(e) {
    var W = 1240, P = 64, RP = W - P, i;
    var lines = estLines(e), sup = Number(e.supply || 0);
    /* v791c — 레키·계약단가 엔진이 계산한 품목 줄(qLines)이 있으면 그 줄 합계가 견적 공급가다
       (82가0293: 줄 합계 2,000,480 · VAT 200,048 · 합계 2,200,528 — 청구 공급가 1,800,000 과 구분) */
    if (e && e.qLines && e.qLines.length) {
      var _sa = 0;
      for (i = 0; i < lines.length; i++) _sa += Number(lines[i].a || 0);
      if (_sa > 0) sup = _sa;
    }
    var vat = Math.round(sup * 0.1), tot = sup + vat;
    var yAmt = 520;
    var H = 1400;                     /* 내용에 맞춰 아래에서 다시 만든다 */
    var o = ncv(W, H), c = o.c;
    var y;

    txt(c, '견 적 서', W / 2, 118, 44, 900, '#0f172a', 'center');
    txt(c, 'No. ' + (e.estNo || ('D25-' + String(e.id || '').slice(-2))), P, 166, 20, 700, '#334155');
    c.strokeStyle = '#0f172a'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(P, 182); c.lineTo(RP, 182); c.stroke();

    /* 받는 곳 */
    txt(c, (e.plate || '') + '  라이드(주) 귀중', P, 224, 25, 900, '#0f172a');
    var rows = [
      ['견 적 일', String(e.date || '').replace(/-/g, '-')],
      ['납 기 일', ''],
      ['유 효 일', ''],
      ['결제조건', ''],
      ['참 조', '귀사 담당자'],
      ['전화번호', String(e.contact || '').replace(/^[^0-9]*/, '')],
      ['이 메 일', '']
    ];
    y = 258;
    for (i = 0; i < rows.length; i++) {
      txt(c, rows[i][0], P + 10, y, 17, 700, '#334155');
      txt(c, rows[i][1], P + 130, y, 17, 800, '#0f172a');
      y += 30;
    }
    txt(c, '아래와 같이 견적 합니다.', P, y + 22, 18, 800, '#0f172a');
    yAmt = Math.max(520, y + 62);

    /* 주는 곳 */
    var bx = 660, by = 220;
    txt(c, '렉카연대 대형렉카', bx, by, 24, 900, '#0f172a');
    c.strokeStyle = '#b91c1c'; c.lineWidth = 2;
    c.beginPath(); c.arc(RP - 56, by - 8, 32, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(RP - 56, by - 8, 26, 0, Math.PI * 2); c.stroke();
    txt(c, '렉카', RP - 56, by - 13, 11, 900, '#b91c1c', 'center');
    txt(c, '연대', RP - 56, by + 2, 11, 900, '#b91c1c', 'center');
    var info = [
      ['등 록 번 호', '133-57-00925'],
      ['대    표', '목지수'],
      ['업    태', '운송업'],
      ['종    목', '긴급출동서비스'],
      ['전화번호', '1599-4984  FAX: 031-405-7207'],
      ['주    소', '경기도 고양시 일산서구 구산로 105, 2층 (구산동)'],
      ['담    당', '목인수']
    ];
    by = 258;
    for (i = 0; i < info.length; i++) {
      txt(c, info[i][0], bx + 6, by, 17, 700, '#334155');
      txtFit(c, info[i][1], bx + 150, by, 17, 800, '#0f172a', RP - (bx + 150) - 6);
      by += 30;
    }
    txt(c, '(M: 010-8753-4982  E: mokis6440@gmail.com)', bx + 150, by + 4, 15, 700, '#475569');

    /* 견적금액 — 받는 곳·주는 곳 글자가 끝난 바로 아래 */
    y = yAmt;
    c.strokeStyle = '#0f172a'; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(P, y - 40); c.lineTo(RP, y - 40); c.stroke();
    txt(c, '견적금액', P + 22, y, 18, 800, '#334155');
    txt(c, '(VAT포함)', P + 22, y + 24, 14, 700, '#64748b');
    txt(c, '일금 ' + korAmt(tot) + '원정(W' + won(tot) + ')', RP - 22, y + 4, 26, 900, '#0f172a', 'right');

    /* 표 */
    y += 44;
    var cx = [P, P + 64, P + 300, P + 470, P + 556, P + 686, P + 856, P + 986, RP];
    var heads = ['No.', '품 명', '규격', '수량', '단가', '공급가액', '세액', '합계'];
    c.fillStyle = '#e8eef7'; c.fillRect(P, y, RP - P, 44);
    for (i = 0; i < heads.length; i++) {
      var alc = i >= 3 ? 'right' : 'center';
      var xx = alc === 'right' ? cx[i + 1] - 12 : cx[i] + (cx[i + 1] - cx[i]) / 2;
      txt(c, heads[i], xx, y + 28, 16, 900, '#0f172a', alc);
    }
    y += 44;
    var vatSum = 0, vatEach = [];
    for (i = 0; i < lines.length; i++) vatEach.push(Math.round(lines[i].a * 0.1));
    var sumEach = 0;
    for (i = 0; i < vatEach.length - 1; i++) sumEach += vatEach[i];
    vatEach[vatEach.length - 1] = Math.max(0, vat - sumEach);
    for (i = 0; i < lines.length; i++) {
      var L = lines[i];
      c.strokeStyle = '#dbe3ee'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(P, y + 44); c.lineTo(RP, y + 44); c.stroke();
      txt(c, String(i + 1), cx[0] + (cx[1] - cx[0]) / 2, y + 30, 16, 700, '#0f172a', 'center');
      txtFit(c, L.n, cx[1] + 10, y + 30, 16, 800, '#0f172a', cx[2] - cx[1] - 20);
      txtFit(c, L.s, cx[2] + 10, y + 30, 15, 700, '#334155', cx[3] - cx[2] - 16);
      txt(c, won(L.q), cx[4] - 12, y + 30, 16, 700, '#0f172a', 'right');
      txt(c, won(L.u), cx[5] - 12, y + 30, 16, 700, '#0f172a', 'right');
      txt(c, won(L.a), cx[6] - 12, y + 30, 16, 800, '#0f172a', 'right');
      txt(c, won(vatEach[i]), cx[7] - 12, y + 30, 16, 700, '#334155', 'right');
      txt(c, won(L.a + vatEach[i]), cx[8] - 12, y + 30, 16, 800, '#0f172a', 'right');
      vatSum += vatEach[i];
      y += 44;
    }
    c.fillStyle = '#eef4fc'; c.fillRect(P, y, RP - P, 48);
    c.strokeStyle = '#0f172a'; c.lineWidth = 1.2; c.strokeRect(P, y, RP - P, 48);
    txt(c, '합계', cx[2] + 10, y + 32, 17, 900, '#0f172a');
    txt(c, won(sup), cx[6] - 12, y + 32, 17, 900, '#0f172a', 'right');
    txt(c, won(vatSum), cx[7] - 12, y + 32, 17, 900, '#0f172a', 'right');
    txt(c, won(sup + vatSum), cx[8] - 12, y + 32, 17, 900, '#0f172a', 'right');
    y += 48;

    /* 꼬리 — 실제 내용 높이에 맞춰 자른다 */
    H = y + 300;
    var cut2 = document.createElement('canvas');
    cut2.width = W; cut2.height = H;
    var c2 = cut2.getContext('2d');
    c2.fillStyle = '#ffffff'; c2.fillRect(0, 0, W, H);
    try { c2.drawImage(o.cv, 0, 0); } catch (eCut) {}
    c = c2;
    var fy = H - 210;
    c.strokeStyle = '#0f172a'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(P, fy); c.lineTo(RP, fy); c.stroke();
    txtFit(c, e.loc || ((e.from || '') + (e.to ? ' → ' + e.to : '')), W / 2, fy + 44, 17, 800, '#0f172a', RP - P - 40, 'center');
    txt(c, e.tons ? e.tons : '', W / 2, fy + 74, 15, 700, '#475569', 'center');
    if (e.memo) txtFit(c, '※ ' + e.memo, W / 2, fy + 106, 14, 700, '#475569', RP - P - 40, 'center');
    txt(c, '※ 공급 ' + won(sup) + '원 (VAT ' + won(vat) + '원 별도)', W / 2, fy + 136, 14, 700, '#475569', 'center');
    txt(c, '렉카연대 대형렉카 · 1599-4984 · 담당 목인수', W / 2, fy + 172, 14, 700, '#94a3b8', 'center');
    c.beginPath(); c.moveTo(P, fy + 190); c.lineTo(RP, fy + 190); c.stroke();
    txt(c, '1 / 1', W / 2, fy + 208, 14, 700, '#94a3b8', 'center');
    return cut2;
  }

  /* ══ ③ 메세지청구 PNG — 접수 문자를 정리한 장 ══ */
  function drawMsg(e) {
    var W = 1240, P = 60, RP = W - P, i;
    var rows = [
      ['요청내용', (isTireWork(e.work) ? '긴급출동 · ' : '') + (e.work || '견인')],
      ['차량번호 / 차종', (e.plate || '-') + (e.tons ? ' / ' + e.tons : '')],
      ['고객명', String(e.contact || '').replace(/\s*0\d[\d-]*\s*$/, '').trim() || '-'],
      ['연락처', (String(e.contact || '').match(/0\d[\d-]{7,}/) || [''])[0] || '-'],
      ['출동지', e.loc || ((e.from || '') + (e.to ? ' → ' + e.to : ''))],
      ['접수일시', String(e.date || '') + ' ' + String(e.time || '')],
      ['전달사항', e.memo || '-'],
      ['담당', e.member || '-']
    ];
    var rowH = 62, top = 384;
    var H = top + rows.length * rowH + 300;
    var o = ncv(W, H), c = o.c;

    c.fillStyle = '#eef1f6'; c.fillRect(0, 0, W, H);
    rrect(c, 40, 26, W - 80, H - 52, 26);
    c.fillStyle = '#ffffff'; c.fill();
    c.strokeStyle = '#e2e8f0'; c.lineWidth = 1.5; c.stroke();

    var x0 = 132;
    txt(c, korDate(e.date) + (e.time ? '  ·  관제 ' + String(e.time).slice(0, 5) : ''), x0, 118, 22, 700, '#64748b');
    txt(c, '[Web발신] [라이드케어] 긴급출동 요청', x0, 172, 28, 900, '#0f172a');
    txt(c, '긴급출동 진행 부탁드립니다.', x0, 212, 22, 700, '#334155');
    txt(c, '출동 접수 정보', x0, 292, 26, 900, '#10233f');

    rrect(c, P + 44, top - 36, W - 2 * (P + 44), rows.length * rowH + 28, 16);
    c.fillStyle = '#f4f7fb'; c.fill();
    c.strokeStyle = '#e2e8f0'; c.lineWidth = 1; c.stroke();
    var ly = top - 6;
    for (i = 0; i < rows.length; i++) {
      txt(c, rows[i][0], x0, ly + 38, 20, 700, '#64748b');
      txtFit(c, rows[i][1], x0 + 260, ly + 38, 20, 800, '#0f172a', RP - (x0 + 260) - 40);
      if (i < rows.length - 1) {
        c.strokeStyle = '#e6ebf3';
        c.beginPath(); c.moveTo(x0, ly + rowH - 4); c.lineTo(RP - 60, ly + rowH - 4); c.stroke();
      }
      ly += rowH;
    }

    var by = top + rows.length * rowH + 12;
    rrect(c, P + 44, by, W - 2 * (P + 44), 150, 14);
    c.fillStyle = '#fdf2f2'; c.fill();
    c.strokeStyle = '#fecaca'; c.lineWidth = 1.5; c.stroke();
    txt(c, '청구금액', x0, by + 46, 21, 700, '#7f1d1d');
    /* v791c — 메세지청구 카드는 실제 카드처럼 부가세 별도 청구액(e.supply)을 크게 보여 준다(82가0293 → 1,800,000) */
    txt(c, 'W' + won(e.supply), x0, by + 112, 44, 900, '#dc2626');
    txt(c, '(부가세 별도 · VAT 포함 ' + won(e.total) + '원)', x0 + 380, by + 108, 18, 700, '#b91c1c');
    txt(c, '※ 접수 문자·현장 확인서 기준으로 정리했습니다.', x0, by + 210, 16, 700, '#94a3b8');
    txt(c, '렉카연대 대형렉카 · 긴급출동 1599-4984', W - x0, by + 210, 16, 800, '#94a3b8', 'right');
    return o.cv;
  }

  /* ══ 서류함 버튼 → PNG ══ */
  window.adiDoc = function (id, kind) {
    var a = allEntries(), e = null, i;
    for (i = 0; i < a.length; i++) if (a[i].id === id) { e = a[i]; break; }
    if (!e) return false;
    if (kind === 'inv') { INV.pngId = id; INV.pngSettle = false; return window.adiPng(id, false); }
    var url = '', cap = '', name = '';
    try {
      if (kind === 'est') {
        url = drawEstimate(e).toDataURL('image/png');
        cap = '견적서 · ' + (e.plate || '') + ' · ' + mdOf(e.date);
        name = '견적서_' + (e.plate || '') + '_' + String(e.date || '').replace(/-/g, '') + '.png';
      } else {
        url = drawMsg(e).toDataURL('image/png');
        cap = '메세지청구 · ' + (e.plate || '') + ' · ' + mdOf(e.date);
        name = '메세지청구_' + (e.plate || '') + '_' + String(e.date || '').replace(/-/g, '') + '.png';
      }
    } catch (e0) { url = ''; }
    if (!url) { try { setToast('이미지를 만들지 못했습니다.'); } catch (e1) {} return false; }
    pngOpen(url, name, cap, kind);
    return false;
  };

  /* 바깥에서 쓰는 손잡이 */
  window.rkInv = {
    rates: loadRates, entries: loadEntries, calc: invCalc,
    /* v787 — 레키가 계산한 값을 작성 화면에 그대로 넣는다 */
    all: allEntries,
    fill: function (d) {
      INV.draft = d || blankDraft();
      INV.sub = 'new'; INV.editId = ''; INV.calc = null;
      try {
        if (typeof admState !== 'undefined' && admState.tab === 'inv') { admInvRender($('adm-list')); }
      } catch (e0) {}
      return true;
    },
    save: function (e) { var a = loadEntries(); var id = (e && e.id) || newId(); var hit = -1; for (var i = 0; i < a.length; i++) if (a[i].id === id) { hit = i; break; } if (hit >= 0) a[hit] = e; else a.unshift(e); persist(); return id; },
    clear: function () { ENTRIES = []; persist(); }
  };
  /* v791c — 이 모듈은 관리자를 열 때 늦게 실린다. 모듈이 실린 직후 레키가 남긴 견적 초안(rk_rate_draft_v787)이나
     직전에 실패한 관리자 화면이 있으면 한 번 다시 그려, 첫 화면에서도 채워진 값이 바로 보이게 한다. */
  try {
    setTimeout(function () {
      try {
        if (typeof window.admLoad !== 'function') return;
        var _need = false;
        try { if (localStorage.getItem('rk_rate_draft_v787')) _need = true; } catch (eL0) {}
        var _list = $('adm-list');
        if (_list && _list.innerHTML && _list.innerHTML.indexOf('화면을 열지 못했습니다') >= 0) _need = true;
        if (_need) window.admLoad();
      } catch (eL1) {}
    }, 80);
  } catch (eL2) {}
})();