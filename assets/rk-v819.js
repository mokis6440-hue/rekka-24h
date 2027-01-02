/*! rk-v819.js — v819 미리보기: 3장 세트(구난동의서 · 표준요금표 · 표준요금계산서) 전부 개편 + 견적조회 + 레키 음성 doc_lookup
   · 로컬 미리보기 전용(커밋·배포 없음)
   · talk-mode.js 의 dsSync / dsSetPage / dsOnOpen / dsPreview / dsSavePdf 훅으로 동작
   · 기존 v806~v818c 서류 마크업(.ds-track)은 .rk819-on 클래스로 숨기고 #rk819Top·#rk819Host·#rk819Bottom 을 새로 그린다.
   · 상태는 기존 dsState(__talk.dsState)를 그대로 쓰고, v819 전용 필드(bodyItems·workerNames·viaList·tripType·biz·extraChecks·photos·rec)만 확장한다. */
(function () {
  'use strict';
  if (window.__rk819) return;
  var VERSION = 'v819';
  var VISION_URL = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/vision';
  var OCR_PROMPT = '이 그림은 화면에 손가락으로 직접 쓴 한국어 손글씨다. 보이는 글자를 왼쪽에서 오른쪽으로, 위에서 아래로 한 줄도 빠뜨리지 말고 그대로 옮겨 적어라. 숫자·금액·차량번호·날짜·주소는 한 글자도 바꾸지 말고 원문 그대로 적어라. 읽기 어려운 글자는 [못 읽음]으로 표시하라. 설명·요약·추측은 쓰지 말고 옮겨 적은 글자만 내놓아라.';
  var K_BIZ = 'rk819_biz_v1', K_DOCS = 'rk819_docs_v1', K_QUOTES = 'rk819_quotes_v1', K_PRINT = 'rk819_printopt_v1';
  var AGREE_SHORT = '위 차량의 구난과 안내받은 총 요금(추가 실비 포함)에 동의합니다.';
  var BODY_ITEMS = ['액슬샤프트 탈착(고정)', '챔버 해제', '에어 공급', '단도리 작업', '기타'];
  var TRIP_TYPES = ['구난 + 견인', '견인(구난 없음)', '구난(견인 없음)', '회차'];
  var EXTRA7 = [
    '차량 전복·추락·침수·화재 등 고난도 위험 노출',
    '기상 악화·야간 고속도로 2차사고 위험 작업',
    '현장 지휘통제·수신호·장비보조·출장정비/빵구·환경복구 인력',
    '특수구난 장비 포함 추가 철물공구·모든 장비',
    '중장비·지게차·화물차·트레일러·집게차·저상차량 외부 동원',
    '적재물 수습 인력·크레인 작업·폐기물 처리',
    '특수 상황 후방견인 (차량 전도 및 위험 노출) 가중'
  ];
  /* v848 — 공급자 기본값에 특정 업체 정보를 박지 않는다. 가입·저장한 본인 정보만 불러온다. */
  function savedOwnBiz819() {
    var keys = ['rk_member_reg_v1', 'rk-partner-last-v1', 'rk_fleet_reg_v1', 'rk_biz_stamp', 'rk817c_biz_v1'];
    for (var i = 0; i < keys.length; i++) {
      try {
        var j = JSON.parse(localStorage.getItem(keys[i]) || 'null');
        if (!j || typeof j !== 'object') continue;
        var b = { name: String(j.company || j.name || ''), ceo: String(j.ceo || ''), reg: String(j.bizNo || j.no || j.reg || ''),
          addr: String(j.bizAddr || j.addr || ''), tel: String(j.tel || ''), uptae: String(j.bizType || j.type || j.uptae || ''),
          jongmok: String(j.bizItem || j.item || j.jongmok || '') };
        if (b.name === '○○렉카') b.name = '';
        if (b.ceo === '홍길동') b.ceo = '';
        if (b.reg === '000-00-00000') b.reg = '';
        if (b.name || b.reg) return b;
      } catch (e) {}
    }
    return null;
  }
  var R = { mounted: false, pick: null, printOpt: 'calc', lookup: null, detailId: '', zoom: 100, lastSync: 0, lastFlash: '', autoSaved: '' };

  function T() { return window.__talk || null; }
  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function $$(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function won(n) { return Number(n || 0).toLocaleString('ko-KR'); }
  function wonW(n) { return won(n) + '원'; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function stamp(d) { d = d || new Date(); return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function nowMs() { return Date.now(); }
  function S() { var t = T(); return t ? t.dsState : null; }
  function C() { var t = T(); try { return t ? t.dsCalc() : null; } catch (e) { return null; } }
  function segOf(i) { var t = T(); return (t && t.DS_SEGS) ? t.DS_SEGS[Math.max(0, Math.min(4, i | 0))] : { label: (i + 1) + '구간', cap: '' }; }
  function loadJSON(k, dflt) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? dflt : v; } catch (e) { return dflt; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function toast(msg) {
    var el = document.getElementById('rk819Toast'); if (!el) return;
    el.textContent = msg; el.classList.add('on');
    clearTimeout(R._toastT); R._toastT = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }
  /* 뒤로가기 LIFO 스택(qtalk.rkStack) — legacy rkStackPush/rkStackRemove 와 같은 형식 */
  function stackKeys() { var st = T().rkStack; return st.map(function (x) { return x.key; }); }
  function stackPush(key, closeFn) {
    var t = T(); if (!t || !t.rkStack) return -1;
    var st = t.rkStack; var i = -1;
    for (var k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i >= 0) { if (typeof closeFn === 'function') st[i].closeFn = closeFn; return i; }
    st.push({ key: key, closeFn: (typeof closeFn === 'function') ? closeFn : function () {} });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    try { window.__talkNavDepth = st.length; window.__talkNavPath = stackKeys(); } catch (e1) {}
    return st.length - 1;
  }
  function stackRemove(key) {
    var t = T(); if (!t || !t.rkStack) return false;
    var st = t.rkStack; var i = -1;
    for (var k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    try { window.__talkNavDepth = st.length; window.__talkNavPath = stackKeys(); } catch (e1) {}
    if (wasTop) { try { history.back(); } catch (e2) {} }
    return true;
  }

  /* ── 상태 확장 필드 ─────────────────────────────────────────────────────── */
  function loadBiz() {
    var b = loadJSON(K_BIZ, null);
    /* v848 긴급수정 — 계산서 편집 기록이 비면 가입·서류함 기록의 본인 사업자 정보를 읽는다 */
    if (!b || !(b.name || b.reg || b.ceo)) {
      var m = loadJSON('rk_member_reg_v1', null) || loadJSON('rk-partner-last-v1', null) || {};
      var c = loadJSON('rk817c_biz_v1', null) || {};
      b = { name: m.company || c.name || '', ceo: m.ceo || c.ceo || '', reg: m.bizNo || c.no || '',
        addr: m.bizAddr || m.addr || c.addr || '', tel: m.tel || c.tel || '',
        uptae: m.bizType || '', jongmok: m.bizItem || '' };
    }
    if (b && typeof b === 'object') return { name: b.name || '', ceo: b.ceo || '', reg: b.reg || '', addr: b.addr || '', tel: b.tel || '', uptae: b.uptae || '운송업', jongmok: b.jongmok || '구난형 특수자동차' };
    return { name: '', ceo: '', reg: '', addr: '', tel: '', uptae: '운송업', jongmok: '구난형 특수자동차' };
  }
  function persistBiz() { var d = S(); if (d && d.biz) saveJSON(K_BIZ, d.biz); }
  function ensureFields() {
    var d = S(); if (!d) return;
    if (Object.prototype.toString.call(d.bodyItems) !== '[object Array]') d.bodyItems = [];
    if (Object.prototype.toString.call(d.workerNames) !== '[object Array]') d.workerNames = d.worker ? [d.worker] : [];
    if (Object.prototype.toString.call(d.viaList) !== '[object Array]') d.viaList = (d.via && String(d.via).trim()) ? [String(d.via)] : [];
    if (d.tripType == null) d.tripType = '';
    if (!d.biz || typeof d.biz !== 'object') d.biz = loadBiz();
    if (Object.prototype.toString.call(d.extraChecks) !== '[object Array]') d.extraChecks = [false, false, false, false, false, false, false];
    while (d.extraChecks.length < 7) d.extraChecks.push(false);
    if (Object.prototype.toString.call(d.photos) !== '[object Array]') d.photos = [];
    if (d.rec === undefined) d.rec = null;
    if (d.sigAt == null) d.sigAt = '';
    if (!d.owner) d.owner = '';
    if (!d.place) d.place = '';
    if (!d.truck) d.truck = '';
    if (!d.when) d.when = stamp();
    if (d.rec == null) { try { if (window.cnRec && window.cnRec.endedAt) d.rec = { dur: Number(window.cnRec.dur) || 0, at: window.cnRec.endedAt }; } catch (e0) {} }
  }
  function workerList() {
    var d = S(); var out = [];
    (d.workerNames || []).forEach(function (n) { n = String(n || '').trim(); if (n && out.indexOf(n) < 0) out.push(n); });
    if (!out.length && d.worker) out.push(String(d.worker).trim());
    return out;
  }
  function viaList() { var d = S(); return (d.viaList || []).map(function (x) { return String(x || '').trim(); }); }
  function sync() { var t = T(); if (!t) return null; try { return t.dsSync(); } catch (e) { return null; } }
  function q91yes(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }

  /* ══ TOP BAR ═══════════════════════════════════════════════════════════ */
  function buildTop(wrap) {
    var el = document.createElement('div');
    el.id = 'rk819Top';
    el.innerHTML = ''
      + '<div class="r819-toprow">'
      + '  <button type="button" class="r819-x" id="rk819Close" aria-label="서류 세트 닫기">✕</button>'
      + '  <div class="r819-ttl"><b id="rk819Title">구난동의서 · 별지 제15호서식</b><span id="rk819PgChip">1/3</span></div>'
      + '  <button type="button" class="r819-zoom" id="rk819ZoomBtn" aria-label="배율 — 누르면 100%로 되돌리기">100%</button>'
      + '</div>'
      + '<div class="r819-tabrow">'
      + '  <div class="r819-tabs" role="tablist" aria-label="서류 3장 전환">'
      + '    <button type="button" class="r819-tab on" role="tab" data-r819tab="0" id="rk819Tab0" aria-selected="true"><i>1</i><span>동의서</span></button>'
      + '    <button type="button" class="r819-tab" role="tab" data-r819tab="fee" id="rk819Tab2" aria-selected="false"><i>2</i><span>요금표</span></button>'
      + '    <button type="button" class="r819-tab" role="tab" data-r819tab="1" id="rk819Tab1" aria-selected="false"><i>3</i><span>계산서</span></button>'
      + '  </div>'
      + '  <button type="button" class="r819-swipe" id="rk819LookupBtn" aria-label="견적조회 — 지난 계산서·동의서·사진 검색"><em>⇄</em>견적조회</button>'
      + '</div>';
    wrap.insertBefore(el, wrap.firstChild);
  }

  /* ══ 1/3 구난동의서 ════════════════════════════════════════════════════ */
  function consentHtml() {
    var t = T();
    var agree = t ? (t.QD_CONSENT_TEXT || '') : '';
    var note = t ? (t.QD_CONSENT_NOTE || '') : '';
    var h = '';
    h += '<div class="r819-head-green"><div class="hg-l"><small>국토교통부 표준요금 기준 · 차량 구난</small><b>구난 동의서</b></div>'
      + '<div class="hg-r"><em>[별지 제15호서식]</em><span id="csWhen"></span></div></div>';
    /* 좌우 2열 통합 카드 — v820 접이식(#164003·#164018): 미입력 시 펼침 · 채워지면 자동 접힘 · 탭하면 다시 펼쳐 수정 */
    h += '<div class="r819-card rk820-fold open" id="r819ConsentCar" data-rk820fold="car">'
      + '<button type="button" class="rk820-fold-h" id="rk820CarFoldH" aria-expanded="true"><span class="ic">🚗</span><b>사고 차량·공급자 정보</b><span class="sum" id="rk820CarSum">미입력</span><span class="cv">▾</span></button>'
      + '<div class="rk820-fold-b"><div class="r819-cols2">'
      + ' <div class="col">'
      + '  <div class="r819-colhd"><span class="ic">🚗</span><b>사고 차량·운전자</b>'
      + '    <button type="button" class="tap" data-r819pick="own" aria-label="사고 차량·운전자 탭해서 입력 — 사진·갤러리·손글씨·문자">탭해서 입력 <i>📷 ✍️ ⌨️</i></button></div>'
      + kv('차량번호', 'cn-car', 'carNo', '12가3456')
      + kv('차종', 'cn-cartype', 'carType', '5톤 윙')
      + kv('차주(운전자)', 'cn-owner', 'owner', '홍길동')
      + kv('구난형 차량', 'cn-truck', 'truck', '82가0291')
      + kv('구난 일시', 'cn-when', 'when', '2026.12.31 07:05')
      + kv('사고 장소', 'cn-place', 'place', '사고 장소')
      + ' </div>'
      + ' <div class="col">'
      + '  <div class="r819-colhd"><span class="ic">🏢</span><b>구난 업체 정보·공급자</b></div>'
      + kv('상호', 'r819biz-name', 'biz.name', '본인 상호')
      + kv('대표자', 'r819biz-ceo', 'biz.ceo', '본인 대표자')
      + kv('등록번호', 'r819biz-reg', 'biz.reg', '본인 등록번호')
      + kv('사업장소재지', 'r819biz-addr', 'biz.addr', '본인 사업장 주소')
      + kv('연락처', 'r819biz-tel', 'biz.tel', '본인 연락처')
      + ' </div>'
      + '</div></div></div>';
    /* 구난 요금 및 세부 내역 */
    h += '<div class="r819-feehd"><b>구난 요금 · 세부 내역</b><span class="sync">요금표 자동 동기화</span><span class="tot"><span id="r819CTot">0</span>원</span></div>';
    h += '<div class="r819-acc tow" data-r819acc="c-tow"><button type="button" class="acc-h"><span class="ic">🚛</span><span class="mid"><span class="nm">견인운임</span><span class="sub" id="r819CTowSub">—</span></span><b class="amt" id="r819CTowAmt">0원</b><span class="cv">▾</span></button>'
      + '<div class="acc-b"><div id="r819CTowLines"></div><button type="button" class="r819-chip" data-r819goto="1" style="margin-top:6px">요금표에서 수정 →</button></div></div>';
    h += '<div class="r819-acc crane" data-r819acc="c-crane"><button type="button" class="acc-h"><span class="ic">🏗️</span><span class="mid"><span class="nm">구난장비</span><span class="sub" id="r819CCraneSub">—</span></span><b class="amt" id="r819CCraneAmt">0원</b><span class="cv">▾</span></button>'
      + '<div class="acc-b"><div id="r819CCraneLines"></div><button type="button" class="r819-chip" data-r819goto="1" style="margin-top:6px">요금표에서 수정 →</button></div></div>';
    h += '<div class="r819-acc body" data-r819acc="c-body"><button type="button" class="acc-h"><span class="ic">🔧</span><span class="mid"><span class="nm">하체작업</span><span class="sub" id="r819CBodySub">—</span></span><b class="amt" id="r819CBodyAmt">0원</b><span class="cv">▾</span></button>'
      + '<div class="acc-b"><div id="r819CBodyLines"></div><button type="button" class="r819-chip" data-r819goto="1" style="margin-top:6px">요금표에서 수정 →</button></div></div>';
    h += '<div class="r819-acc sur" data-r819acc="c-sur"><button type="button" class="acc-h"><span class="ic">⚡</span><span class="mid"><span class="nm">할증</span><span class="sub" id="r819CSurSub">선택 없음</span></span><b class="amt" id="r819CSurAmt">선택 없음</b><span class="cv">▾</span></button>'
      + '<div class="acc-b"><div id="r819CSurLines"></div><button type="button" class="r819-chip" data-r819goto="1" style="margin-top:6px">요금표에서 수정 →</button></div></div>';
    h += '<div class="r819-acc extra" data-r819acc="c-extra"><button type="button" class="acc-h"><span class="ic">🧾</span><span class="mid"><span class="nm">추가 실비</span><span class="sub" id="r819CExtraSub">없음</span></span><b class="amt" id="r819CExtraAmt">없음</b><span class="cv">▾</span></button>'
      + '<div class="acc-b"><div id="r819CExtraLines"></div>'
      + '  <div class="r819-extrax"><h5>추가 실비 · 외부 동원 (사전 합의)</h5><div id="r819Extra7"></div></div>'
      + '  <button type="button" class="r819-chip" data-r819goto="1" style="margin-top:6px">요금표에서 추가 실비 입력 →</button></div></div>';
    h += '<div class="r819-invnote" style="padding:2px 4px 6px">기본은 한 줄 접힘 — 누르면 펼쳐서 넣고 뺍니다 · 총 금액은 자동 다시 계산</div>';
    /* 동의 문구 — 짧고 간결하게 + 법정 예외 조항은 접힘 줄에만 */
    h += '<div class="r819-card r819-agree"><h4>동의 문구</h4>'
      + '<p>' + esc(AGREE_SHORT) + ' <span class="r819-chip-em">사전 현장 고지 · 녹음 및 작업 사진 증빙 첨부</span></p>'
      + '<div class="r819-lawfold"><button type="button" class="r819-lawbtn" id="r819LawBtn" data-r819law="1" aria-expanded="false">법령 예외 안내 ▾</button>'
      + '<p class="note" id="r819LawNote" hidden>' + esc(note || agree) + '</p></div></div>';
    /* 서명 1줄 */
    h += '<div class="r819-signrow" id="r819SignRow">'
      + ' <div class="sl"><b>차주(운전자) 서명</b><small>손가락 서명 · 원본 자동 저장</small></div>'
      + ' <button type="button" class="r819-signwrap" id="cnSignWrap" aria-label="차주 서명 — 탭하면 큰 서명 패드가 열려요">'
      + '   <canvas id="cnSign" aria-hidden="true"></canvas>'
      + '   <span class="sigph" id="cnSignPh">✍️ 탭하여 크게 서명</span>'
      + '   <span class="sigdone"><b>✓ 서명 완료</b><small id="r819SigAt"></small></span>'
      + ' </button>'
      + ' <button type="button" class="r819-signclear" id="cnSignClear" disabled aria-label="서명 지우기">지우기</button>'
      + '</div>';
    /* 현장 동의 녹음 1줄 */
    h += '<div class="r819-line1 rec" id="r819RecRow"><span>🎙</span><b>현장 동의 녹음</b><span class="badge">구두 동의</span>'
      + '<small id="r819RecTxt">차주 목소리로 차량번호·금액·목적지</small>'
      + '<button type="button" id="rk819RecBtn">녹음 시작</button></div>';
    /* 첨부 증빙 1줄 */
    h += '<div class="r819-line1" id="r819AttachRow"><span>📎</span><b>첨부 증빙</b><small id="r819AttachTxt">현장 사진 없음 · 녹음 없음 · 서명 전</small>'
      + '<button type="button" id="rk819PhotoBtn">사진 추가</button>'
      + '<input type="file" id="rk819PhotoInput" accept="image/*" multiple hidden></div>';
    return h;
  }
  function kv(label, id, field, ph) {
    return '<div class="r819-kv" data-r819kv="' + field + '"><label for="' + id + '">' + esc(label) + '</label>'
      + '<input id="' + id + '" data-r819f="' + field + '" type="text" autocomplete="off" placeholder="' + esc(ph) + '"></div>';
  }

  /* ══ 계산서 페이지 — 요금 항목 접이식 입력(옛 2/3 표준요금표를 2/2 계산서 안으로 통합 #164082) ══ */
  function feeAccHtml() {
    var t = T();
    var h = '';
    /* 견인운임 */
    h += '<div class="r819-acc tone-tow" data-r819acc="f-tow"><button type="button" class="acc-h"><span class="ic">🚛</span><span class="mid"><span class="nm">견인운임 <span class="autoChip">계산 자동</span></span><span class="sub" id="r819FTowSub">—</span></span><b class="amt" id="r819FTowAmt">0원</b><span class="cv">▾</span></button>'
      + '<div class="acc-b">'
      + '  <div class="r819-subhd">구간 <small>차량 톤수 기준 1~5구간</small></div>'
      + '  <div class="r819-segchips" id="r819SegChips">' + [0, 1, 2, 3, 4].map(function (i) { var s = segOf(i); return '<button type="button" class="r819-segchip" data-r819seg="' + i + '">' + s.label + '<br><small>' + esc(s.cap) + '</small></button>'; }).join('') + '</div>'
      + '  <div class="r819-kmrow"><span class="klb">거리</span>'
      + '    <button type="button" data-r819km="-1" aria-label="1km 줄이기">−</button>'
      + '    <input id="r819Km" type="text" inputmode="numeric" autocomplete="off" aria-label="견인 거리 km">'
      + '    <span class="kunit">km</span>'
      + '    <button type="button" data-r819km="1" aria-label="1km 늘리기">+</button>'
      + '    <span class="khint" id="r819KmHint">5km 단위 올림 · 100km 초과는 10km당 가산</span></div>'
      + '</div></div>';
    /* 할증적용 */
    h += '<div class="r819-acc tone-sur" data-r819acc="f-sur"><button type="button" class="acc-h"><span class="ic">⚡</span><span class="mid"><span class="nm">할증적용 <small>9가지 중 선택</small></span><span class="sub" id="r819FSurSub">선택 없음</span></span><span class="subtle" id="r819FSurAmt">선택 없음</span><span class="cv">▾</span></button>'
      + '<div class="acc-b"><div class="r819-subhd">할증적용 · 소계 ① <small>견인운임 + 하체작업비 + 안전조치비 + 할증</small></div><div class="r819-chips" id="r819SurChips"></div><div class="r819-note" id="r819SurNote"></div></div></div>';
    /* 하체작업 — v832(#168640): 세부 작업 칩을 여러 개 골라도 1건이 기본 · 건수는 [−][+] 로 명시 선택 */
    h += '<div class="r819-acc tone-body" data-r819acc="f-body"><button type="button" class="acc-h"><span class="ic">🔧</span><span class="mid"><span class="nm">하체작업</span><span class="sub" id="r819FBodySub">—</span></span><b class="amt" id="r819FBodyAmt">0원</b><span class="cv">▾</span></button>'
      + '<div class="acc-b"><div class="r819-subhd">하체작업 · 세부 작업 5종 <small>여러 개 골라도 1건이 기본 · 건수는 아래에서 직접 늘려요 (1건 = ' + (t ? won(t.DS_BODY[0]) : '') + '~구간별 하체작업비)</small></div><div class="r819-chips" id="r819BodyChips"></div>'
      + '  <div class="r819-qtyrow r819-bcntrow"><span class="qlb">하체작업 건수 <small>기본 1건 · 실제 작업 건수만 [＋]</small></span><span class="r819-qty"><button type="button" data-r819bcnt="-1" aria-label="하체작업 건수 줄이기">−</button><span id="r819Q_bcnt">1건</span><button type="button" data-r819bcnt="1" aria-label="하체작업 건수 늘리기">+</button></span><span class="qamt" id="r819A_bcnt">0원</span></div>'
      + '</div></div>';
    /* 구난장비 */
    h += '<div class="r819-acc tone-crane" data-r819acc="f-crane"><button type="button" class="acc-h"><span class="ic">🏗️</span><span class="mid"><span class="nm">구난장비</span><span class="sub" id="r819FCraneSub">—</span></span><b class="amt" id="r819FCraneAmt">0원</b><span class="cv">▾</span></button>'
      + '<div class="acc-b" id="r819CraneBody">'
      + '  <div class="r819-qtyrow"><span class="qlb">크레인 <small>기본 4시간 · 구간별 단가</small></span><span class="r819-qty"><button type="button" data-r819qty="crane:-1">−</button><span id="r819Q_crane">0</span><button type="button" data-r819qty="crane:1">+</button></span><span class="qamt" id="r819A_crane">0원</span></div>'
      + '  <div class="r819-qtyrow"><span class="qlb">윈치 <small>크레인의 40%</small></span><span class="r819-qty"><button type="button" data-r819qty="winch:-1">−</button><span id="r819Q_winch">0</span><button type="button" data-r819qty="winch:1">+</button></span><span class="qamt" id="r819A_winch">0원</span></div>'
      + '  <div class="r819-qtyrow"><span class="qlb">돌리 <small>견인장비 · 1회 77,000원</small></span><span class="r819-qty"><button type="button" data-r819qty="dolly:-1">−</button><span id="r819Q_dolly">0</span><button type="button" data-r819qty="dolly:1">+</button></span><span class="qamt" id="r819A_dolly">0원</span></div>'
      + '  <div class="r819-qtyrow"><span class="qlb">보관료 <small>72시간 이상 · 1일당 · 1회 최대 500,000원</small></span><span class="r819-qty"><button type="button" data-r819qty="store:-1">−</button><span id="r819Q_store">0일</span><button type="button" data-r819qty="store:1">+</button></span><span class="qamt" id="r819A_store">0원</span></div>'
      + '</div></div>';
    /* 추가장비사용료 (크레인 ≥ 1일 때 주황) */
    h += '<div class="r819-acc amber" id="r819OtRow" hidden>'
      + ' <div class="acc-h" style="display:flex"><span class="ic" style="flex:0 0 auto;width:30px;height:30px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;background:#ffedd5">⏱</span>'
      + '   <span class="mid" style="flex:1 1 auto;min-width:0"><span class="nm" style="display:flex;align-items:center;gap:5px;font-size:14px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">추가장비사용료 · 시간당 사용시간 <span class="r819-otbadge">크레인 ≥ 1 자동 표시</span></span></span>'
      + '   <span class="cv" style="font-size:11px;color:#b45309">▴</span></div>'
      + ' <div class="acc-b">'
      + '   <div class="r819-amber-sub" id="r819OtSub">크레인 1대 — 기본 4시간 포함, 초과분만 시간당 부과</div>'
      + '   <div class="r819-steprow"><span class="lb">시간당 사용시간</span>'
      + '     <span class="r819-step"><button type="button" data-r819ot="-1">−</button><span id="r819OtQty">0시간</span><button type="button" data-r819ot="1">+</button></span>'
      + '     <span class="addamt" id="r819OtAmt">추가 0원</span></div>'
      + '   <div class="r819-note" id="r819OtNote" hidden></div>'
      + ' </div></div>';
    /* 안전조치 */
    h += '<div class="r819-acc tone-safe" data-r819acc="f-safety"><button type="button" class="acc-h"><span class="ic">🛡️</span><span class="mid"><span class="nm">안전조치</span><span class="sub" id="r819FSafetySub">없음</span></span><span class="subtle" id="r819FSafetyAmt">없음</span><span class="cv">▾</span></button>'
      + '<div class="acc-b"><div class="r819-chips">'
      + '  <button type="button" class="r819-chip" id="r819SafetyOn" data-r819safety="1"><i>□</i>안전조치 15,000원</button>'
      + '  <button type="button" class="r819-chip" id="r819SafetyFlame" data-r819safety="flame"><i>□</i>불꽃신호기 +15,000원</button>'
      + '</div></div></div>';
    /* 기타 신고요금 — v832(#168908): 안전조치 아래 6번째 아코디언 (협의 대기료·도선료·통행료·특수장비·실비 → 소계 ② · 표 «기타 신고요금» 행 연동) */
    h += '<div class="r819-acc tone-etc" data-r819acc="f-etc"><button type="button" class="acc-h"><span class="ic">🧾</span><span class="mid"><span class="nm">기타 신고요금</span><span class="sub" id="r819FEtcSub">없음</span></span><span class="subtle" id="r819FEtcAmt">없음</span><span class="cv">▾</span></button>'
      + '<div class="acc-b"><div class="r819-subhd">기타 신고요금 · 협의 항목 <small>대기료 · 도선료 · 통행료 · 특수장비 · 실비 (사전 협의 후 입력 · 소계 ② 합산)</small></div>'
      + '  <div class="r819-chips" id="r819EtcQuick">'
      + ['대기료', '도선료', '통행료', '특수장비', '실비'].map(function (x) { return '<button type="button" class="r819-chip" data-r819etc="' + x + '"><i>＋</i>' + x + '</button>'; }).join('')
      + '  </div>'
      + '  <div class="r819-etclist" id="r819EtcRows"></div>'
      + '  <div class="r819-note">협의한 항목만 이름·금액을 적어 주세요 — 소계 ② 와 공식 표 «기타 신고요금» 행에 바로 반영됩니다.</div>'
      + '</div></div>';
    /* (옛 2/3 «요금표» 페이지의 «전체 표 구성» 표는 2/2 계산서 아래 공식 [붙임 1] 전체 표로 통합 — 여기서는 더 이상 만들지 않는다) */
    return h;
  }

  /* ══ 2/2 표준요금 계산서 (요금표 입력 + 계산서 입력 + 공식 전체 표 통합) ═════════ */
  /* v860 2차 (#189445) — 접수 번호 오늘 날짜 자동 생성 (YYYY-MMDD-0001) */
  function rk860bTodayReceiptNo() {
    try {
      var d = new Date(Date.now() + 9 * 3600 * 1000);
      return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + ('0' + d.getUTCDate()).slice(-2) + '-0001';
    } catch (e0) { return ''; }
  }
  function invoiceHtml() {
    var h = '';
    h += '<div class="r819-invhead"><small>국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준</small><b>차량 견인·구난 운임 요금 표준계산서</b></div>';
    h += '<div class="r819-insrow">'
      + '<label><span>보험사 :</span><input id="r819InsCo" data-r819f="insCo" type="text" autocomplete="off" placeholder="○○손해보험"></label>'
      + '<label><span>접수 번호 :</span><input id="r819InsNo" data-r819f="insNo" type="text" autocomplete="off" placeholder="' + esc(rk860bTodayReceiptNo()) + '"></label></div>';
    /* 3개 큰 제목 접고 펼치기 바 */
    h += '<div class="r819-big own" data-r819big="own"><button type="button" class="bh"><span class="ic">🚛</span><b>피견인차</b><span class="sum" id="r819OwnSum">—</span><span class="cv">▾</span></button>'
      + '<div class="bb">'
      + ' <div class="fld"><label>견인일자</label><input id="r819OwnDate" data-r819f="towDate" type="text" autocomplete="off" placeholder="비우면 구난 일시"></div>'
      + ' <div class="fld"><label>차명</label><input id="r819OwnName" data-r819f="carType2" type="text" autocomplete="off" placeholder="5톤 윙"></div>'
      + ' <div class="fld"><label>차량번호</label><input id="r819OwnNo" data-r819f="carNo2" type="text" autocomplete="off" placeholder="12가3456"></div>'
      + ' <div class="fld"><label>연락처</label><input id="r819OwnTel" data-r819f="ownerTel" type="text" inputmode="tel" autocomplete="off" placeholder="010-0000-0000">'
      + '   <span class="mini4"><button type="button" data-r819pick="own" aria-label="사진 찍기">📷</button><button type="button" data-r819pick="own:gal" aria-label="갤러리·내 서류함">🖼</button><button type="button" data-r819pick="own:hand" aria-label="손글씨로 쓰기">✍️</button><button type="button" data-r819pick="own:type" aria-label="문자로 직접 입력">⌨️</button></span></div>'
      + '</div></div>';
    h += '<div class="r819-big sup" data-r819big="sup"><button type="button" class="bh"><span class="ic">🏢</span><b>공급자</b><span class="sum" id="r819SupSum">—</span><span class="cv">▾</span></button>'
      + '<div class="bb">'
      + ' <div class="fld"><label>등록번호</label><input id="r819SupReg" data-r819f="biz.reg" type="text" autocomplete="off" placeholder="000-00-00000"></div>'
      + ' <div class="fld"><label>상호</label><input id="r819SupName" data-r819f="biz.name" type="text" autocomplete="off" placeholder="○○렉카"></div>'
      + ' <div class="fld"><label>대표자</label><input id="r819SupCeo" data-r819f="biz.ceo" type="text" autocomplete="off" placeholder="레키친구"></div>'
      + ' <div class="fld"><label>사업장소재지</label><input id="r819SupAddr" data-r819f="biz.addr" type="text" autocomplete="off" placeholder="○○시 ○○구 ○○로 00"></div>'
      + ' <div class="fld"><label>업태 / 종목</label><input id="r819SupUptae" data-r819f="biz.uptae" type="text" autocomplete="off" placeholder="운송업 · 구난형 특수자동차">'
      + '   <span class="mini4"><button type="button" data-r819pick="biz" aria-label="사진 찍기">📷</button><button type="button" data-r819pick="biz:gal" aria-label="갤러리·내 서류함">🖼</button><button type="button" data-r819pick="biz:hand" aria-label="손글씨로 쓰기">✍️</button><button type="button" data-r819pick="biz:type" aria-label="문자로 직접 입력">⌨️</button></span></div>'
      + ' <button type="button" class="r819-chip" id="r819MyBiz" style="margin-top:6px">🏢 내 사업자 정보 불러오기</button>'
      + '</div></div>';
    h += '<div class="r819-big trk" data-r819big="trk"><button type="button" class="bh"><span class="ic">🚚</span><b>견인차</b><span class="sum" id="r819TrkSum">—</span><span class="cv">▾</span></button>'
      + '<div class="bb" id="r819TrkBody">'
      + ' <div class="trow"><label>차량번호</label><input class="nm-inp" id="r819TrkNo" data-r819f="truck" type="text" autocomplete="off" placeholder="82가0291"><span class="auto">구난형 차량</span></div>'
      + ' <div class="trow"><label>작업구분</label><div class="r819-trip" id="r819Trip">' + TRIP_TYPES.map(function (x) { return '<button type="button" data-r819trip="' + esc(x) + '"><i>□</i>' + esc(x) + '</button>'; }).join('') + '</div></div>'
      + ' <div class="trow"><label>작업자(운송종사자)</label><span class="cnt" id="r819WorkerCnt">0명</span><span class="auto" style="margin-left:auto">A4 자동 맞춤 · 1~7명 전원 표시</span></div>'
      + ' <div class="trow"><label></label><div class="names" id="r819WorkerNames"></div></div>'
      + ' <div class="trow"><label></label><input class="nm-inp" id="r819WorkerNew" type="text" placeholder="작업자 이름 (여러 명은 쉼표로)" style="flex:1 1 auto;min-width:0"><button type="button" class="addbtn" id="r819WorkerAdd">+ 작업자 추가</button></div>'
      + ' <div class="trow"><label>출발지</label><div class="via1"><span class="tag o">출발지</span><input id="r819From" data-r819f="towFrom" type="text" autocomplete="off" placeholder="사고 장소와 같으면 비움"></div></div>'
      + ' <div id="r819Vias"></div>'
      + ' <div class="trow" id="r819ViaAddRow"><label>경유지</label><div class="via1"><span class="tag">경유지</span><input id="r819ViaNew" type="text" autocomplete="off" placeholder="경유지 주소 (여러 곳은 추가)"></div><button type="button" class="addbtn" id="r819ViaAdd">+ 추가</button></div>'
      + ' <div class="trow"><label>도착지</label><div class="via1"><span class="tag d">도착지</span><input id="r819To" data-r819f="towTo" type="text" autocomplete="off" placeholder="OO정비공장"></div></div>'
      + ' <div class="trow"><label>일시</label><div class="via1"><span class="tag o">시작</span><input id="r819Start" data-r819f="towStart" type="text" autocomplete="off" placeholder="2026.12.31 06:40"></div></div>'
      + ' <div class="trow"><label></label><div class="via1"><span class="tag d">도착</span><input id="r819End" data-r819f="towEnd" type="text" autocomplete="off" placeholder="2026.12.31 07:05"></div></div>'
      + '</div></div>';
    /* 요금 항목 입력 (옛 2/3 표준요금표 — 미입력만 펼침·채워지면 자동 접힘) */
    h += '<div class="rk820-subhd2" id="rk820FeeHead"><b>요금 항목</b><small>미입력만 펼침 · 채워지면 자동 접힘</small></div>';
    h += feeAccHtml();
    h += '<div class="rk820-sheetsec" id="rk820InvSec">'
      + '<div class="rk820-sheethd"><i class="dot"></i><b>작성된 완료표 · 전체 표 구성</b><span class="live">실시간 반영 확인</span><span class="stamp off" id="r819InvStamp">변경하면 바로 반영돼요</span></div>'
      + '<div class="rk820-official" id="rk820InvSheet" aria-label="차량 견인·구난 운임 요금 표준계산서 — 작성된 완료표 전체 표"></div>'
      + '<div class="r819-invnote" style="padding-top:6px">완료·적용된 항목만 표시돼요 — 위 입력 바에서 채우거나 고치면 이 공식 전체 표에 바로 반영됩니다. (A4 인쇄·PDF·저장은 공식 양식 전체)</div></div>';
    return h;
  }

  /* ══ HOST MOUNT ════════════════════════════════════════════════════════ */
  function buildHost(wrap) {
    var host = document.createElement('div');
    host.id = 'rk819Host';
    host.innerHTML = ''
      + '<div class="r819-page on" data-rk819p="0"><div class="r819-scroll" id="r819Sc0">' + consentHtml() + '</div></div>'
      + '<div class="r819-page" data-rk819p="1"><div class="r819-scroll" id="r819Sc1">' + invoiceHtml() + '</div></div>';
    var track = document.getElementById('dsTrack');
    if (track && track.parentNode === wrap) wrap.insertBefore(host, track); else wrap.appendChild(host);
    buildPick(wrap); buildPrintSheet(wrap); buildLookup(wrap);
    var tt = document.createElement('div'); tt.id = 'rk819Toast'; tt.setAttribute('role', 'status'); tt.setAttribute('aria-live', 'polite'); wrap.appendChild(tt);
  }
  function buildBottom(wrap) {
    var b = document.createElement('div'); b.id = 'rk819Bottom';
    b.innerHTML = '<button type="button" class="save" id="rk819SaveBtn">💾 저장하기</button>'
      + '<button type="button" id="rk819ShareBtn">📤 공유하기</button>'
      + '<button type="button" class="print" id="rk819PrintBtn">🖨 A4 인쇄/PDF</button>';
    wrap.appendChild(b);
  }

  /* ══ 4갈래 입력 시트 ═══════════════════════════════════════════════════ */
  function buildPick(wrap) {
    var el = document.createElement('div'); el.id = 'rk819Pick'; el.hidden = true;
    el.innerHTML = '<div class="r819-bd" data-r819pickclose="1"></div>'
      + '<div class="r819-sheet" role="dialog" aria-modal="true" aria-label="어떻게 채울까요 — 4갈래 입력">'
      + ' <div class="grab"></div>'
      + ' <div class="shd"><b>어떻게 채울까요?</b><span id="r819PickTarget">탭한 칸: 공급자(사업자등록증)</span></div>'
      + ' <div class="r819-ptabs" id="r819PickTabs">'
      + '   <button type="button" class="on" data-r819pkt="biz">🏢 공급자 · 사업자등록증</button>'
      + '   <button type="button" data-r819pkt="own">🚗 피견인차 · 차량등록증</button>'
      + ' </div>'
      + ' <button type="button" class="r819-opt primary" data-r819way="cam"><span class="oi">📷</span><span class="ot"><b>사진 찍기</b><small>문서 카메라 자동 보정 — 상호·대표·등록번호 자동 인식</small></span><span class="cv">›</span></button>'
      + ' <button type="button" class="r819-opt" data-r819way="gal"><span class="oi">🖼</span><span class="ot"><b>갤러리 · 내 서류함</b><small>저장된 등록증 1터치로 불러오기</small></span><span class="cv">›</span></button>'
      + ' <button type="button" class="r819-opt" data-r819way="hand"><span class="oi">✍️</span><span class="ot"><b>손글씨로 쓰기</b><small>필기판에 쓰면 글씨 인식</small></span><span class="cv">›</span></button>'
      + ' <button type="button" class="r819-opt" data-r819way="type"><span class="oi">⌨️</span><span class="ot"><b>문자로 직접 입력</b><small>수기 칸을 하나씩 채우기</small></span><span class="cv">›</span></button>'
      + ' <div class="r819-padwrap" id="r819PadWrap" hidden>'
      + '   <canvas id="r819Pad" aria-label="손글씨 필기판"></canvas>'
      + '   <div class="r819-padrow"><button type="button" id="r819PadClear">지우기</button><button type="button" class="pri" id="r819PadRec">인식해서 채우기</button></div>'
      + ' </div>'
      + ' <input type="file" id="r819PickCam" accept="image/*" capture="environment" hidden>'
      + ' <input type="file" id="r819PickGal" accept="image/*" hidden>'
      + ' <div class="footnote">입력한 사업자 정보는 이 기기 브라우저에만 저장 · 언제든 수정</div>'
      + ' <button type="button" class="shclose" data-r819pickclose="1">닫기</button>'
      + '</div>';
    wrap.appendChild(el);
  }
  function openPick(target) {
    var el = document.getElementById('rk819Pick'); if (!el) return;
    var parts = String(target || 'biz').split(':');
    R.pick = { target: parts[0] === 'own' ? 'own' : 'biz', way: parts[1] || '' };
    el.hidden = false;
    paintPick();
    stackPush('rk819pick', function () { closePick(true); });
    if (R.pick.way === 'hand') { $('#r819PadWrap', el).hidden = false; padInit(); }
    if (R.pick.way === 'type') { closePick(false); focusTargetField(R.pick.target); }
  }
  function paintPick() {
    var el = document.getElementById('rk819Pick'); if (!el) return;
    var tg = R.pick ? R.pick.target : 'biz';
    $$('#r819PickTabs button', el).forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-r819pkt') === tg); });
    var lab = document.getElementById('r819PickTarget');
    if (lab) lab.textContent = '탭한 칸: ' + (tg === 'biz' ? '공급자(사업자등록증)' : '피견인차(차량등록증)');
  }
  function closePick(byBack) {
    var el = document.getElementById('rk819Pick'); if (!el || el.hidden) return;
    el.hidden = true;
    if (!byBack) stackRemove('rk819pick');
    try { window.__rk819PickState = { open: false, target: R.pick && R.pick.target }; } catch (e0) {}
  }
  function focusTargetField(tg) {
    var p = R.lastPage || 0;
    var id = p === 0 ? (tg === 'biz' ? 'r819biz-name' : 'cn-car') : (tg === 'biz' ? 'r819SupName' : 'r819OwnNo');
    var e = document.getElementById(id); if (!e) return;
    if (p === 2) { var big = e.closest('.r819-big'); if (big) openBig(big.getAttribute('data-r819big'), true); }
    try { e.focus(); } catch (e0) {}
  }

  /* 손글씨 미니 필기판 */
  var PAD = { cv: null, ctx: null, drawing: false, last: null, ink: false, bound: false };
  function padInit() {
    var cv = document.getElementById('r819Pad'); if (!cv) return;
    var r = cv.getBoundingClientRect(); var w = Math.max(220, Math.round(r.width || 320)), h = Math.max(90, Math.round(r.height || 130));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv._sw = w; cv._sh = h;
    var ctx = cv.getContext('2d'); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b2d4d';
    PAD.cv = cv; PAD.ctx = ctx; PAD.ink = false;
    if (PAD.bound) return; PAD.bound = true;
    function pt(e) { var rr = cv.getBoundingClientRect(); return { x: (e.clientX - rr.left) * (cv._sw / Math.max(1, rr.width)), y: (e.clientY - rr.top) * (cv._sh / Math.max(1, rr.height)) }; }
    cv.addEventListener('pointerdown', function (e) { e.preventDefault(); PAD.drawing = true; PAD.last = pt(e); try { cv.setPointerCapture(e.pointerId); } catch (e0) {} });
    cv.addEventListener('pointermove', function (e) {
      if (!PAD.drawing) return; e.preventDefault(); var p = pt(e);
      if (PAD.last) { PAD.ctx.beginPath(); PAD.ctx.moveTo(PAD.last.x, PAD.last.y); PAD.ctx.lineTo(p.x, p.y); PAD.ctx.stroke(); PAD.ink = true; }
      PAD.last = p;
    });
    function up() { PAD.drawing = false; }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  }
  function padDataUrl() {
    var cv = PAD.cv; if (!cv || !PAD.ink) return '';
    try {
      var out = document.createElement('canvas'); out.width = cv._sw; out.height = cv._sh; var x = out.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, out.width, out.height); x.drawImage(cv, 0, 0, out.width, out.height);
      return out.toDataURL('image/jpeg', 0.82);
    } catch (e) { return ''; }
  }
  function padRecognize() {
    var data = padDataUrl();
    if (!data) { toast('먼저 화면에 글씨를 써 주세요'); return Promise.resolve({ ok: false, text: '' }); }
    return fetch(VISION_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify({ image: data, mode: 'handwrite', prompt: OCR_PROMPT }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        var tx = '';
        if (j && j.result) tx = j.result.handwriting || j.result.text || '';
        if (!tx && j && j.text) tx = j.text;
        tx = String(tx || '').trim();
        if (tx) { applyOcrText(R.pick && R.pick.target || 'biz', tx); toast('손글씨를 인식해서 채웠어요'); } else toast('인식하지 못했어요 — 다시 써 주세요');
        return { ok: !!tx, text: tx };
      })['catch'](function () { toast('인식하지 못했어요 — 다시 써 주세요'); return { ok: false, text: '' }; });
  }

  /* 사진/갤러리 → 자동 인식(가능하면) */
  function readFileToDataUrl(file, maxW, q) {
    return new Promise(function (res) {
      try {
        var fr = new FileReader();
        fr.onload = function () {
          var url = String(fr.result || '');
          try {
            var im = new Image();
            im.onload = function () {
              try {
                var mw = maxW || 1000, sc = Math.min(1, mw / Math.max(im.width, im.height));
                var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.width * sc)); cv.height = Math.max(1, Math.round(im.height * sc));
                cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
                res(cv.toDataURL('image/jpeg', q || 0.78));
              } catch (e0) { res(url); }
            };
            im.onerror = function () { res(url); };
            im.src = url;
          } catch (e1) { res(url); }
        };
        fr.onerror = function () { res(''); };
        fr.readAsDataURL(file);
      } catch (e) { res(''); }
    });
  }
  function applyOcrText(tg, tx) {
    var lines = String(tx || '').split(/\n+/).map(function (x) { return x.replace(/\s+/g, ' ').trim(); }).filter(Boolean);
    if (!lines.length) return;
    var regM = tx.match(/\b\d{3}\s*-\s*\d{2}\s*-\s*\d{5}\b/);
    var telM = tx.match(/\b(?:0\d{1,2}[- ]?\d{3,4}[- ]?\d{4}|1[5-9]\d{2}[- ]?\d{4})\b/);
    var carM = tx.match(/\b\d{2,3}\s*[가-힣]\s*\d{4}\b/);
    var d = S(); if (!d) return;
    var used = {};
    if (tg === 'biz') {
      if (regM) { d.biz.reg = regM[0].replace(/\s+/g, ''); used[regM[0]] = 1; }
      if (telM) { d.biz.tel = telM[0]; used[telM[0]] = 1; }
      var rest = lines.filter(function (l) { return !used[l] && !(regM && l.indexOf(regM[0]) >= 0) && !(telM && l.indexOf(telM[0]) >= 0) && !/사업자|등록증|법인|등록번호/.test(l); });
      rest.forEach(function (l) {
        if (!d.biz.name && !/(시|도|구|동|로|길|읍|면)\s*\d*/.test(l) && !/(대표자|대표)/.test(l) && l.length <= 22) { d.biz.name = l; return; }
        if (!d.biz.ceo && /(대표자|대표)\s*[:：]?\s*\S+/.test(l)) { d.biz.ceo = l.replace(/^.*?(대표자|대표)\s*[:：]?\s*/, '').trim(); return; }
        if (!d.biz.addr && /(시|도|구|동|로|길|읍|면)/.test(l) && l.length > 6) { d.biz.addr = l; return; }
        if (!d.biz.ceo && /^[가-힣]{2,4}$/.test(l)) { d.biz.ceo = l; return; }
      });
      if (!d.biz.name && rest.length) d.biz.name = rest[0];
      persistBiz();
    } else {
      /* v860s — 피견인차 등록증은 전용 파서(차량번호·차명·차종·소유자·총중량·공차중량·연식 + 오분류 차단)가 채운다 */
      if (window.__rk860s && typeof window.__rk860s.applyCarRegOcr === 'function') { window.__rk860s.applyCarRegOcr(tx); return; }
      if (carM) { d.carNo = carM[0].replace(/\s+/g, ''); used[carM[0]] = 1; }
      var rest2 = lines.filter(function (l) { return !used[l] && !(carM && l.indexOf(carM[0]) >= 0) && !/등록증|자동차|차량등록/.test(l); });
      rest2.forEach(function (l) {
        if (!d.carType && /\d+(\.\d+)?\s*톤|승용|화물|버스|특수/.test(l)) d.carType = l;
        else if (!d.owner && /^(차주|소유자|운전자)\s*[:：]?/.test(l)) d.owner = l.replace(/^(차주|소유자|운전자)\s*[:：]?\s*/, '');
        else if (!d.place && /(시|도|구|동|로|길|읍|면)/.test(l) && l.length > 6) d.place = l;
      });
    }
    sync();
  }
  function pickPhotoSelected(way, file) {
    if (!file) return;
    var tg = R.pick ? R.pick.target : 'biz';
    readFileToDataUrl(file, 1000, 0.82).then(function (url) {
      var docs = loadJSON(K_DOCS, {}); docs[tg] = { url: url, at: nowMs(), name: file.name || '' }; saveJSON(K_DOCS, docs);
      var body = { image: url, mode: way === 'cam' ? 'doc' : 'doc', prompt: tg === 'biz' ? '사업자등록증 사진에서 상호·대표자·등록번호(사업자번호)·사업장소재지·연락처를 읽어 줄별로 적어라.' : '자동차등록증 사진에서 자동차등록번호(차량번호)·차명·차종·소유자 성명·총중량·공차중량·연식을 「항목: 값」 한 줄씩으로 적어라.' };
      return fetch(VISION_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store', body: JSON.stringify(body) })
        .then(function (r) { return r.json(); }).then(function (j) {
          var tx = '';
          if (j && j.result) tx = j.result.handwriting || j.result.text || '';
          if (!tx && j && j.text) tx = j.text;
          if (tx) { applyOcrText(tg, tx); toast('문서를 인식해서 채웠어요'); } else toast('사진을 붙였어요 — 칸을 직접 확인해 주세요');
        })['catch'](function () { toast('사진을 붙였어요 — 칸을 직접 확인해 주세요'); });
    });
  }

  /* ══ 인쇄 시트 ═════════════════════════════════════════════════════════ */
  function buildPrintSheet(wrap) {
    var el = document.createElement('div'); el.id = 'rk819Print'; el.hidden = true;
    el.innerHTML = '<div class="r819-bd" data-r819printclose="1"></div>'
      + '<div class="r819-sheet" role="dialog" aria-modal="true" aria-label="A4 인쇄 · PDF 저장">'
      + ' <div class="grab"></div>'
      + ' <div class="shd"><b>A4 인쇄 · PDF 저장</b><span>1장 자동 맞춤</span></div>'
      + ' <button type="button" class="r819-chkline on" data-r819popt="calc"><span class="cb">✓</span><span class="ct"><b>표준계산서 1장</b><small>[붙임 1] 차량 견인·구난 운임 요금 표준계산서</small></span></button>'
      + ' <button type="button" class="r819-chkline" data-r819popt="combo"><span class="cb">✓</span><span class="ct"><b>계산서 + 동의서 합본 1장</b><small>점선 아래 견인·구난 동의서 핵심 요약 + 서명까지 한 장에</small></span></button>'
      + ' <button type="button" class="r819-pbtn" id="r819DoPrint">🖨 인쇄 / PDF로 저장</button>'
      + ' <button type="button" class="shclose" data-r819printclose="1">닫기</button>'
      + '</div>';
    wrap.appendChild(el);
    try { var o = localStorage.getItem(K_PRINT); if (o === 'combo') R.printOpt = 'combo'; } catch (e0) {}
  }
  function openPrint() { var el = document.getElementById('rk819Print'); if (!el) return; el.hidden = false; paintPrintOpt(); stackPush('rk819print', function () { closePrint(true); }); }
  function closePrint(byBack) { var el = document.getElementById('rk819Print'); if (!el || el.hidden) return; el.hidden = true; if (!byBack) stackRemove('rk819print'); }
  function paintPrintOpt() {
    $$('#rk819Print [data-r819popt]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-r819popt') === R.printOpt); });
  }

  /* ══ 견적조회 ══════════════════════════════════════════════════════════ */
  function buildLookup(wrap) {
    var el = document.createElement('div'); el.id = 'rk819Lookup'; el.hidden = true;
    el.innerHTML = ''
      + '<div class="lk-hd"><b>🔎 견적조회</b><button type="button" id="r819LkClose" aria-label="견적조회 닫기">✕</button></div>'
      + '<div class="lk-body" id="r819LkBody">'
      + ' <div class="lk-search"><input id="r819LkQ" type="text" autocomplete="off" placeholder="날짜 · 차량번호 검색 (예: 12가3456 · 어제 · 12-24)" aria-label="견적조회 검색"><button type="button" id="r819LkGo">검색</button></div>'
      + ' <div id="r819LkList"></div>'
      + '</div>'
      + '<div class="lk-detail" id="r819LkDetail">'
      + ' <div class="lk-hd"><button type="button" id="r819LkBack" aria-label="목록으로">‹</button><b id="r819LkDTtl">견적 상세</b><button type="button" id="r819LkClose2" aria-label="견적조회 닫기">✕</button></div>'
      + ' <div class="lk-body" id="r819LkDBody"></div>'
      + ' <div class="r819-lkacts"><button type="button" id="r819LkLoad">계산서 열기</button><button type="button" id="r819LkReprint">재인쇄</button><button type="button" class="pri" id="r819LkShare">공유</button></div>'
      + '</div>';
    wrap.appendChild(el);
  }
  function quotesAll() { var a = loadJSON(K_QUOTES, []); return Object.prototype.toString.call(a) === '[object Array]' ? a : []; }
  function quotesSave(rec) {
    var all = quotesAll(); var i = -1;
    for (var k = 0; k < all.length; k++) if (all[k].id === rec.id) { i = k; break; }
    if (i >= 0) all[i] = rec; else all.unshift(rec);
    all.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    if (all.length > 80) all = all.slice(0, 80);
    var ok = saveJSON(K_QUOTES, all);
    if (!ok) { /* 사진 데이터가 커서 실패하면 사진을 줄여 재시도 */
      try { all.forEach(function (r) { if (r.snapshot && r.snapshot.photos && r.snapshot.photos.length > 2) r.snapshot.photos = r.snapshot.photos.slice(0, 2); }); ok = saveJSON(K_QUOTES, all); } catch (e0) {}
    }
    try { window.__rk819QuotesCount = all.length; } catch (e1) {}
    return ok;
  }
  function recordId(d) { return ymd() + '_' + (String(d.carNo || '').replace(/\s+/g, '') || '차량'); }
  function buildRecord() {
    var t = T(), d = S(); var c = C(); if (!t || !d || !c) return null;
    var sigUrl = ''; try { var cv = document.getElementById('cnSign'); if (cv && window.__talkDSInk) sigUrl = cv.toDataURL('image/png'); } catch (e0) {}
    var query = d.towFrom || d.place || '';
    var rec = {
      id: recordId(d), date: ymd(), at: nowMs(), when: d.when || stamp(), carNo: d.carNo || '', carType: d.carType || '',
      owner: d.owner || '', truck: d.truck || '', total: c.total, sub1: c.sub1, sub2: c.sub2,
      seg: c.seg, segLabel: segOf(c.seg).label, km: d.km || 0,
      snapshot: {
        summaryLines: (function () { try { return t.dsSummaryLines(c); } catch (e) { return []; } })(),
        invoiceRows: (function () { try { return t.dsInvoiceRows(c, t.dsAttachInfo()); } catch (e) { return null; } })(),
        consent: {
          carNo: d.carNo || '', carType: d.carType || '', owner: d.owner || '', truck: d.truck || '', when: d.when || d.place || '', place: d.place || '',
          biz: JSON.parse(JSON.stringify(d.biz || {})), extraChecks: (d.extraChecks || []).slice(), sig: sigUrl, sigAt: d.sigAt || ''
        },
        rec: d.rec ? { dur: d.rec.dur || 0, at: d.rec.at || '', data: d.rec.data || '' } : null,
        photos: (d.photos || []).slice(0, 8),
        extras7: (d.extraChecks || []).map(function (v, i) { return v ? EXTRA7[i] : ''; }).filter(Boolean),
        state: JSON.parse(JSON.stringify({
          seg: d.seg, km: d.km, towOn: d.towOn, bodyOn: d.bodyOn, bodyItems: d.bodyItems, crane: d.crane, craneOt: d.craneOt, winch: d.winch, dolly: d.dolly,
          store: d.store, safetyOn: d.safetyOn, safetyFlame: d.safetyFlame, sur: d.sur, extras: d.extras, note: d.note, carNo: d.carNo, carType: d.carType,
          owner: d.owner, place: d.place, truck: d.truck, when: d.when, workerNames: d.workerNames, viaList: d.viaList, tripType: d.tripType,
          biz: d.biz, towFrom: d.towFrom, via: d.via, towTo: d.towTo, towStart: d.towStart, towEnd: d.towEnd, towDate: d.towDate, ownerTel: d.ownerTel,
          insCo: d.insCo, insNo: d.insNo, craneState: d.craneState, weight: d.weight, bodyMemo: d.bodyMemo, safetyMemo: d.safetyMemo, winchMemo: d.winchMemo, storeIn: d.storeIn
        }))
      }
    };
    return rec;
  }
  function saveRecord(manual) {
    var rec = buildRecord(); if (!rec) return null;
    var d = S();
    if (!manual && !rec.carNo && !rec.total && !rec.owner) return null;
    var ok = quotesSave(rec);
    try { window.__rk819LastSave = { id: rec.id, at: rec.at, total: rec.total, ok: ok, manual: !!manual }; } catch (e0) {}
    if (manual) toast(ok ? '저장 완료 — 견적조회에 보관했어요' : '저장 공간이 부족해 사진을 줄여 저장했어요');
    return rec;
  }
  function autoSaveSoon() {
    clearTimeout(R._autoT);
    R._autoT = setTimeout(function () {
      try { var d = S(); if (!d) return; if (T().state.view !== 'docset') return; saveRecord(false); } catch (e0) {}
    }, 500);
  }
  function matchQuery(rec, q) {
    q = String(q || '').trim().toLowerCase(); if (!q) return true;
    var d = new Date();
    var words = { '오늘': ymd(d), '어제': ymd(new Date(d.getTime() - 86400000)), '그제': ymd(new Date(d.getTime() - 2 * 86400000)), '그저께': ymd(new Date(d.getTime() - 2 * 86400000)) };
    var terms = q.split(/\s+/);
    return terms.every(function (tm) {
      if (words[tm]) return (rec.date || '') === words[tm];
      var hay = [rec.carNo, rec.owner, rec.carType, rec.date, rec.when, (rec.date || '').slice(5), (rec.date || '').replace(/-/g, ''), rec.segLabel, rec.snapshot && rec.snapshot.consent ? rec.snapshot.consent.place : ''].join(' ').toLowerCase();
      return hay.indexOf(tm) >= 0;
    });
  }
  function openLookup(opts) {
    opts = opts || {};
    ensure();
    var el = document.getElementById('rk819Lookup'); if (!el) return null;
    R.lookup = { q: opts.q || opts.carNo || '', day: opts.day || '', autoFirst: !!opts.autoFirst };
    if (opts.carNo && !R.lookup.q) R.lookup.q = opts.carNo;
    el.hidden = false;
    var inp = document.getElementById('r819LkQ'); if (inp) inp.value = R.lookup.q || '';
    var det = document.getElementById('r819LkDetail'); if (det) det.classList.remove('on');
    renderLookupList();
    stackPush('rk819lookup', function () { closeLookup(true); });
    try { window.__rk819Lookup = { open: true, q: R.lookup.q, day: R.lookup.day, count: (window.__rk819LookupShown || []).length }; } catch (e0) {}
    if (opts.autoFirst) { var shown = window.__rk819LookupShown || []; if (shown.length === 1) showLookupDetail(shown[0].id); }
    return true;
  }
  function closeLookup(byBack) {
    var el = document.getElementById('rk819Lookup'); if (!el || el.hidden) return;
    el.hidden = true; var det = document.getElementById('rk819LkDetail'); if (det) det.classList.remove('on');
    if (!byBack) stackRemove('rk819lookup');
    try { window.__rk819Lookup = { open: false }; } catch (e0) {}
  }
  function renderLookupList() {
    var list = document.getElementById('r819LkList'); if (!list) return;
    var q = (document.getElementById('r819LkQ') || {}).value || '';
    var all = quotesAll();
    if (R.lookup && R.lookup.day && !q) {
      var d = new Date(); var off = R.lookup.day === '어제' ? 1 : (R.lookup.day === '그제' ? 2 : 0);
      q = ymd(new Date(d.getTime() - off * 86400000));
    }
    var shown = all.filter(function (r) { return matchQuery(r, q); });
    window.__rk819LookupShown = shown;
    if (!shown.length) {
      list.innerHTML = '<div class="r819-lkempty">' + (all.length ? '검색 결과가 없어요.<br>날짜(예: 12-24 · 어제)나 차량번호(예: 12가3456)로 검색해 보세요.' : '아직 저장된 견적이 없어요.<br>서류를 작성하고 [저장하기]를 누르면 여기에 차곡차곡 쌓여요.') + '</div>';
      return;
    }
    list.innerHTML = shown.map(function (r) {
      var dd = String(r.date || '').split('-');
      var ph = (r.snapshot && r.snapshot.photos) ? r.snapshot.photos.length : 0;
      var hasSig = !!(r.snapshot && r.snapshot.consent && r.snapshot.consent.sig);
      return '<button type="button" class="r819-lkcard" data-r819lk="' + esc(r.id) + '">'
        + '<span class="dt"><b>' + esc(dd[2] || '--') + '</b><small>' + esc((dd[1] || '--') + '월') + '</small></span>'
        + '<span class="mi"><b>' + esc(r.carNo || '차량 미입력') + (r.carType ? ' · ' + esc(r.carType) : '') + '</b>'
        + '<small>' + esc(r.owner || '차주 미입력') + ' · ' + esc(r.segLabel || '') + ' ' + esc(r.km || 0) + 'km · ' + (hasSig ? '서명 완료' : '서명 전') + ' · 사진 ' + ph + '장</small></span>'
        + '<span class="am">' + wonW(r.total) + '</span></button>';
    }).join('');
    try { window.__rk819Lookup = { open: true, q: q, count: shown.length }; } catch (e0) {}
    var cnt = document.getElementById('r819LkCount'); if (cnt) cnt.textContent = shown.length + '건';
  }
  function showLookupDetail(id) {
    var rec = null; quotesAll().forEach(function (r) { if (r.id === id) rec = r; });
    if (!rec) return;
    R.detailId = id;
    var det = document.getElementById('r819LkDetail'); if (det) det.classList.add('on');
    var ttl = document.getElementById('r819LkDTtl'); if (ttl) ttl.textContent = (rec.carNo || '차량') + ' · ' + (rec.date || '');
    var body = document.getElementById('r819LkDBody'); if (!body) return;
    var sn = rec.snapshot || {}, cs = sn.consent || {}, lines = sn.summaryLines || [];
    var h = '';
    h += '<div class="r819-lksec"><h4>📄 계산서 <small>' + esc(rec.when || '') + '</small></h4>'
      + '<div class="kv"><span>차량</span><b>' + esc(rec.carNo || '—') + ' · ' + esc(rec.carType || '—') + '</b></div>'
      + '<div class="kv"><span>구간 · 거리</span><b>' + esc(rec.segLabel || '') + ' · ' + esc(rec.km || 0) + 'km</b></div>'
      + '<div class="kv"><span>소계 ① (할증적용)</span><b>' + wonW(rec.sub1) + '</b></div>'
      + '<div class="kv"><span>소계 ② (할증미적용)</span><b>' + wonW(rec.sub2) + '</b></div>'
      + '<div class="kv"><span>청구 합계</span><b style="color:#1d4ed8">' + wonW(rec.total) + '</b></div>'
      + (lines.length ? '<div style="margin-top:5px;font-size:10.5px;font-weight:800;color:#37587a;line-height:1.5">' + lines.map(function (l) { return '· ' + esc(l); }).join('<br>') + '</div>' : '')
      + '</div>';
    h += '<div class="r819-lksec"><h4>✍️ 구난동의서 <small>' + (cs.sigAt ? '서명 ' + esc(cs.sigAt) : '서명 전') + '</small></h4>'
      + '<div class="kv"><span>차주(운전자)</span><b>' + esc(cs.owner || '—') + '</b></div>'
      + '<div class="kv"><span>구난형 차량</span><b>' + esc(cs.truck || '—') + '</b></div>'
      + '<div class="kv"><span>사고 장소</span><b>' + esc(cs.place || '—') + '</b></div>'
      + '<div class="kv"><span>공급자</span><b>' + esc((cs.biz && cs.biz.name) || '—') + '</b></div>'
      + (sn.extras7 && sn.extras7.length ? '<div class="kv"><span>추가 실비 · 외부 동원</span><b style="max-width:62%;text-align:right">' + sn.extras7.map(esc).join('<br>') + '</b></div>' : '')
      + (cs.sig ? '<img class="sigimg" src="' + cs.sig + '" alt="차주 서명">' : '<div class="kv"><span>서명</span><b>서명 전</b></div>')
      + '</div>';
    h += '<div class="r819-lksec"><h4>🎙 현장 동의 녹음 <small>' + (sn.rec ? ('00:' + pad2(Math.round(sn.rec.dur || 0))) : '없음') + '</small></h4>'
      + (sn.rec ? ('<audio controls playsinline style="width:100%" src="' + (sn.rec.data || '') + '"></audio>') : '<div style="font-size:11px;font-weight:800;color:#94a3b8">녹음 없음</div>')
      + '</div>';
    h += '<div class="r819-lksec"><h4>📷 현장 사진 <small>' + ((sn.photos || []).length) + '장</small></h4>'
      + ((sn.photos && sn.photos.length) ? ('<div class="r819-lkphotos">' + sn.photos.map(function (p) { return '<img src="' + p + '" alt="현장 사진">'; }).join('') + '</div>') : '<div style="font-size:11px;font-weight:800;color:#94a3b8">첨부된 현장 사진이 없어요</div>')
      + '</div>';
    body.innerHTML = h;
    try { window.__rk819LookupDetail = { id: rec.id, total: rec.total, lineCount: lines.length, photos: (sn.photos || []).length, hasSig: !!cs.sig }; } catch (e0) {}
  }
  function loadRecordToDocset(id) {
    var rec = null; quotesAll().forEach(function (r) { if (r.id === id) rec = r; });
    if (!rec || !rec.snapshot || !rec.snapshot.state) return false;
    var d = S(); var st = rec.snapshot.state;
    Object.keys(st).forEach(function (k) { d[k] = st[k]; });
    d.bodyItems = (st.bodyItems || []).slice(); d.workerNames = (st.workerNames || []).slice(); d.viaList = (st.viaList || []).slice();
    d.photos = (rec.snapshot.photos || []).slice(); d.extraChecks = ((rec.snapshot.consent && rec.snapshot.consent.extraChecks) || []).slice();
    d.sigAt = (rec.snapshot.consent && rec.snapshot.consent.sigAt) || '';
    closeLookup(false);
    sync();
    var t = T(); if (t && t.openDocSet) t.openDocSet('invoice');
    try { window.__rk819Loaded = { id: rec.id }; } catch (e0) {}
    return true;
  }
  function shareRecord(id) {
    var rec = null; quotesAll().forEach(function (r) { if (r.id === id) rec = r; });
    if (!rec) return;
    var text = '[렉카연대 표준계산서] ' + (rec.date || '') + ' ' + (rec.carNo || '') + ' ' + (rec.carType || '') + '\n'
      + '청구 합계 ' + wonW(rec.total) + ' (소계① ' + wonW(rec.sub1) + ' + 소계② ' + wonW(rec.sub2) + ')\n'
      + (rec.snapshot && rec.snapshot.summaryLines ? rec.snapshot.summaryLines.join('\n') : '');
    try { window.__rk819LastShare = { id: rec.id, text: text }; } catch (e0) {}
    if (navigator.share) { navigator.share({ title: '렉카연대 표준계산서', text: text })['catch'](function () {}); toast('공유 창을 열었어요'); }
    else if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(function () { toast('계산서 내용을 복사했어요'); }, function () { toast('공유할 내용을 준비했어요'); }); toast('공유할 내용을 복사했어요'); }
    else toast('공유할 내용을 준비했어요');
  }

  /* ══ 인쇄 HTML (A4 1장 자동 맞춤) ═══════════════════════════════════════ */
  function invoiceTableRows(c) {
    var d = S();
    var rows = [];
    var kmT = c.tow.on ? (c.tow.manual ? ((c.tow.km > 0 ? c.tow.km + 'km · ' : '') + '협의금액') : String(c.tow.rounded || c.tow.km) + 'km') : '—';
    var towNote = '';
    if (c.tow.on) {
      if (c.tow.manual) towNote = '협의';
      else if (c.tow.km <= 100 && c.tow.rounded !== c.tow.km) towNote = c.tow.km + '→' + c.tow.rounded + 'km 5km 올림';
    }
    rows.push({ grp: '할증적용', key: 'tow', tone: '', nm: '견인운임', dt: '구간 : ' + (c.seg + 1) + '구간\n거리 : ' + kmT, am: c.tow.amount, rm: towNote, sub: false });
    var bItems = (c.body && c.body.items) || [];
    var bm = bItems.length ? ('하체작업 (' + bItems.join(' · ') + ')') : (String(d.bodyMemo || '').trim() || (c.body.on ? '하체작업' : ''));
    rows.push({ grp: '할증적용', key: 'body', nm: '하체작업비', dt: '작업내용 : ' + (c.body.on ? (bm || '하체작업') : '없음'), am: c.body.amount, rm: c.body.on ? (c.body.count + '건') : '—' });
    var sm = String(d.safetyMemo || '').trim() || (c.safety.on ? (c.safety.flame ? '불꽃신호기' : '안전조치') : '');
    rows.push({ grp: '할증적용', key: 'safety', nm: '안전조치비', dt: '내용 : ' + (c.safety.on ? (sm || '안전조치') : '없음'), am: c.safety.amount, rm: c.safety.on ? '1식' : '—' });
    var sn = c.surList.map(function (q) { return q.short; });
    rows.push({ grp: '할증적용', key: 'sur', nm: '할증료', dt: '할증 항목 : ' + (sn.length ? sn.join(' · ') : '없음') + '\n할증률 : ' + (c.pctSum ? c.pctSum + '%' : '없음'), am: c.surAmt, rm: '' });
    /* v832 — 회차비는 할증료 칸에 합산하지 않고 별도 줄로 분리 */
    if (c.turn.on) rows.push({ grp: '할증적용', key: 'turn', nm: '회차비', dt: '회차 작업 — 하체작업비 + 10km 운임의 50%', am: c.turn.amount, rm: '' });
    rows.push({ grp: '할증적용', key: 'sub1', sub: true, nm: '소계 ① (할증적용 합)', am: c.sub1, rm: '100원 미만 4사5입' });
    var otHrs = 4 + (c.craneOt.on ? c.craneOt.qty : 0);
    var craneDetail = '';
    if (c.crane.on) {
      craneDetail = '구난상태 : ' + (d.craneState || '—') + '\n사용시간 : ' + otHrs + '시간 · 크레인 ' + c.crane.qty + '대' + (c.craneOt.on ? ' (기본 4시간 + 초과 ' + c.craneOt.qty + '시간)' : '');
    } else craneDetail = '사용시간 : 없음';
    rows.push({ grp: '할증미적용', key: 'crane', tone: 'mi', nm: '구난장비사용료\n(기본 4시간)', dt: craneDetail, am: c.crane.amount + c.craneOt.amount, rm: c.crane.on ? (c.crane.qty + '대') : '—' });
    rows.push({ grp: '할증미적용', key: 'winch', nm: '윈치사용료\n(구난장비의 40%)', dt: '작업내용 : ' + (c.winch.on ? ('윈치 ' + c.winch.qty + '대') : '없음'), am: c.winch.amount, rm: c.winch.on ? (c.winch.qty > 1 ? c.winch.qty + '대' : '40% 자동') : '—' });
    rows.push({ grp: '할증미적용', key: 'dolly', nm: '견인장비사용료\n(돌리)', dt: '적용기준 : ' + (c.dolly.on ? (d.dollyType || '돌리') : '없음'), am: c.dolly.amount, rm: c.dolly.on ? (c.dolly.qty + '회') : '—' });
    rows.push({ grp: '할증미적용', key: 'store', nm: '보관료\n(일당)', dt: '입고일시 : ' + (d.storeIn || d.when || '—') + '\n총 ' + (c.store.on ? c.store.days : 0) + '일간 보관', am: c.store.amount, rm: c.store.on ? (c.store.days + '일') : '—' });
    var exTxt = '';
    try { exTxt = T().dsInvExtrasDetail ? T().dsInvExtrasDetail(c, { attach: false }) : ''; } catch (e2) {}
    rows.push({ grp: '할증미적용', key: 'etc', nm: '기타 신고요금', dt: exTxt || '없음', am: c.extrasTotal, rm: c.extrasTotal ? '' : '—' });
    rows.push({ grp: '할증미적용', key: 'sub2', sub: true, nm: '소계 ② (할증미적용 합)', am: c.sub2 });
    return rows;
  }

  /* 화면 계산서 완성표 — v820: 요약 몇 줄 대신 공식 [붙임 1] 전체 표(피견인차·공급자·견인차·경로·작업자 + 적용 항목 전부)를 그대로 렌더 */
  function paintInvoiceTable(c) {
    var box = document.getElementById('rk820InvSheet'); if (!box) return;
    var html = '';
    try { html = printBodyHtml('invoice', 'calc'); } catch (e0) { html = ''; }
    if (!html) html = '<div class="rk820-official-empty">2/3 요금표에서 구간·거리를 고르면 여기에 공식 표준계산서 전체 표가 채워집니다.</div>';
    if (box.__last !== html) {
      box.innerHTML = html; box.__last = html;
      try {
        var trs = box.querySelectorAll('.itbl tbody tr');
        window.__rk820InvSheet = { len: html.length, rows: trs.length, hasBox: !!box.querySelector('.box'), at: Date.now() };
      } catch (e1) {}
    }
  }
  /* v820(옛 요약표) — 사용하지 않음(참고용으로 남김: 다른 헬퍼가 없으면 건드리지 않는다) */
  function paintInvoiceTableOld(c) {
    var body = document.getElementById('r819InvBody'); if (!body) return;
    var d = S();
    var rows = invoiceTableRows(c);
    var h = '';
    var groups = [
      { g: '할증적용', tone: '', keys: ['tow', 'body', 'safety', 'sur', 'sub1'] },
      { g: '할증미적용', tone: 'mi', keys: ['crane', 'winch', 'dolly', 'store', 'etc', 'sub2'] }
    ];
    groups.forEach(function (G) {
      var list = rows.filter(function (r) { return r.grp === G.g && !r.sub && Number(r.am || 0) > 0; });
      if (!list.length) return;
      var sub = rows.filter(function (r) { return r.grp === G.g && r.sub; })[0];
      var n = list.length + (sub ? 1 : 0);
      list.forEach(function (r, i) {
        h += '<tr>';
        if (i === 0) h += '<th class="grp ' + G.tone + '" rowspan="' + n + '">' + G.g + '</th>';
        h += '<th class="nm">' + esc(r.nm).replace(/\n/g, '<br>') + '</th>';
        if (r.key === 'crane') {
          var st = d.craneState || '';
          h += '<td class="dt">'
            + '<span class="stchk' + (st === '전복' ? ' on' : '') + '" data-r819cstate="전복" role="button" tabindex="0"><b>' + (st === '전복' ? '☑' : '☐') + '</b> 전복</span> '
            + '<span class="stchk' + (st === '전도' ? ' on' : '') + '" data-r819cstate="전도" role="button" tabindex="0"><b>' + (st === '전도' ? '☑' : '☐') + '</b> 전도</span> '
            + '<span class="stchk' + (st === '추락' ? ' on' : '') + '" data-r819cstate="추락" role="button" tabindex="0"><b>' + (st === '추락' ? '☑' : '☐') + '</b> 추락</span><br>'
            + esc(r.dt).split('\n').slice(1).join('<br>') + '</td>';
        } else {
          h += '<td class="dt">' + esc(r.dt).replace(/\n/g, '<br>') + '</td>';
        }
        h += '<td class="am">' + won(r.am) + '</td>'
          + '<td class="rm">' + esc(r.rm && r.rm !== '—' ? r.rm : '') + '</td></tr>';
      });
      if (sub) {
        h += '<tr class="sub"><td colspan="2" class="nm">' + esc(sub.nm) + '</td><td class="am">' + won(sub.am) + '</td><td class="rm"></td></tr>';
      }
    });
    if (!h) h = '<tr><td colspan="5" class="c muted" style="padding:16px 6px;font-size:11px">2/3 요금표에서 구간·거리를 고르면 여기에 작성된 완료표가 채워집니다.</td></tr>';
    else h += '<tr class="grand"><td colspan="3" class="nm">청구 합계 (소계 ① + ② · 부가세 포함)</td><td class="am big">' + won(c.total) + '원</td><td class="rm">' + (d.tripType === '회차' ? '회차' : '') + '</td></tr>';
    if (body.innerHTML !== h) body.innerHTML = h;
  }

  /* 인쇄용 전체 HTML (A4 1장 · 자동 맞춤 스크립트 포함) */
  function printCss() {
    return ''
      + '@page{size:A4;margin:0}*{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#0b1c2c}'
      + '.sheet{width:210mm;min-height:297mm;padding:7mm 7mm 6mm;font-family:"Pretendard","Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif;font-size:var(--fs,11.2px);line-height:var(--lh,1.32)}'
      + '.t1{text-align:center;font-size:calc(var(--fs,11.2px) * 1.72);font-weight:900;letter-spacing:-.5px;margin:0 0 1mm}'
      + '.t0{text-align:center;font-size:calc(var(--fs,11.2px) * .96);font-weight:800;color:#4c1d95;margin:0 0 .6mm}'
      + '.meta{display:flex;justify-content:space-between;font-size:calc(var(--fs,11.2px) * 1.02);font-weight:900;margin:1.2mm 0 .8mm}'
      + 'table{width:100%;border-collapse:collapse;table-layout:fixed}'
      + 'th,td{border:.5pt solid #334155;padding:.7mm .8mm;font-size:var(--fs,11.2px);font-weight:800;vertical-align:middle;word-break:keep-all;overflow-wrap:anywhere}'
      + '.box th,.box td{text-align:left}.box th.k{width:22%;background:#f1f5f9;font-weight:900;color:#1e3a5f}'
      + '.box .v{width:7%;background:#e0f2fe;text-align:center;font-weight:900;letter-spacing:.5px;writing-mode:vertical-rl}'
      + '.itbl thead th{background:#eef4fb;text-align:center;font-weight:900}'
      + '.itbl th.grp{background:#eaf3fc;text-align:center;font-weight:900;writing-mode:vertical-rl;letter-spacing:2px;width:5%}'
      + '.itbl th.grp.mi{background:#fff3e6}.itbl th.nm{font-weight:900;text-align:center;width:15%}'
      + '.itbl td.dt{font-size:calc(var(--fs,11.2px) * .94);line-height:1.3}.itbl td.am{text-align:right;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}'
      + '.itbl td.rm{text-align:center;font-size:calc(var(--fs,11.2px) * .9);color:#475569}'
      + '.itbl tr.sub td{background:#f1f7fd;font-weight:900}.itbl tr.grand td{background:#e3effc;font-weight:900}'
      + '.itbl tr.grand td.big{font-size:calc(var(--fs,11.2px) * 1.45);text-align:right;font-weight:900}'
      + '.names{padding:0;margin:0;list-style:none;display:flex;flex-wrap:wrap;gap:.6mm}'
      + '.names li{border:.5pt solid #64748b;border-radius:1.2mm;padding:0 1.2mm;font-weight:900}'
      + '.cut{border-top:1px dashed #64748b;margin:3mm 0 1.6mm;text-align:center;font-size:calc(var(--fs,11.2px) * .86);color:#64748b;font-weight:800}'
      + '.agree{font-size:calc(var(--fs,11.2px) * .94);font-weight:800;line-height:1.4;margin:1mm 0}'
      + '.sig{display:flex;gap:2mm;align-items:center;margin-top:1.2mm}.sig .sl{font-weight:900}.sig img{height:14mm;max-width:70mm;object-fit:contain;border-bottom:.5pt solid #334155}'
      + '.sig .sst{font-weight:900;color:#15803d;font-size:calc(var(--fs,11.2px) * .92)}'
      + '.foot{font-size:calc(var(--fs,11.2px) * .84);color:#64748b;font-weight:800;margin-top:1.2mm}'
      + '.sec{font-weight:900;margin:2mm 0 .8mm;font-size:calc(var(--fs,11.2px) * 1.05)}';
  }
  function printBodyHtml(kind, opt, recOverride) {
    var t = T(), d = S(); var c = C(); if (!t || !d || !c) return '';
    var rec = recOverride || null;
    var cs = rec ? ((rec.snapshot && rec.snapshot.consent) || {}) : d;
    var total = rec ? rec.total : c.total;
    var sub1 = rec ? rec.sub1 : c.sub1, sub2 = rec ? rec.sub2 : c.sub2;
    var carNo = rec ? (rec.carNo || '') : (d.carNo || ''), carType = rec ? (rec.carType || '') : (d.carType || '');
    var owner = rec ? (cs.owner || '') : (d.owner || '');
    var truck = rec ? (rec.truck || '') : (d.truck || '');
    var biz = rec ? (cs.biz || {}) : (d.biz || {});
    var wk = rec ? ((rec.snapshot && rec.snapshot.state && rec.snapshot.state.workerNames) || []) : workerList();
    var vias = rec ? ((rec.snapshot && rec.snapshot.state && rec.snapshot.state.viaList) || []) : viaList();
    var trip = rec ? ((rec.snapshot && rec.snapshot.state && rec.snapshot.state.tripType) || '') : (d.tripType || '');
    var when = rec ? (rec.when || '') : (d.when || '');
    var st = rec ? ((rec.snapshot && rec.snapshot.state) || {}) : d;
    var h = '';
    h += '<div class="t0">국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준</div>';
    h += '<div class="t1">차량 견인·구난 운임 요금 표준계산서</div>';
    h += '<div class="meta"><span>보험사 : ' + esc(st.insCo || '') + '</span><span>접수 번호 : ' + esc(st.insNo || '') + '</span><span>견인일자 : ' + esc(st.towDate || when) + '</span></div>';
    /* 피견인차 | 공급자 */
    h += '<table class="box"><colgroup><col style="width:7%"><col style="width:24%"><col style="width:19%"><col style="width:7%"><col style="width:14%"><col style="width:29%"></colgroup><tbody>'
      + '<tr><th class="v" rowspan="4">피견인차</th><th class="k">차량번호</th><td rowspan="1">' + esc(carNo) + '</td>'
      + '<th class="v" rowspan="4">공급자</th><th class="k">등록번호</th><td>' + esc(biz.reg || '') + '</td></tr>'
      + '<tr><th class="k">차명</th><td>' + esc(carType) + '</td><th class="k">상호</th><td>' + esc(biz.name || '') + ' <span style="font-weight:800">대표 ' + esc(biz.ceo || '') + '</span></td></tr>'
      + '<tr><th class="k">운전자</th><td>' + esc(owner) + '</td><th class="k">사업장소재지</th><td>' + esc(biz.addr || '') + '</td></tr>'
      + '<tr><th class="k">연락처</th><td>' + esc(st.ownerTel || '') + '</td><th class="k">업태 / 종목</th><td>' + esc((biz.uptae || '운송업') + ' / ' + (biz.jongmok || '구난형 특수자동차')) + '</td></tr>'
      + '</tbody></table>';
    /* 견인차 */
    h += '<table class="box" style="margin-top:.8mm"><colgroup><col style="width:7%"><col style="width:24%"><col style="width:69%"></colgroup><tbody>'
      + '<tr><th class="v" rowspan="' + (4 + vias.length) + '">견인차</th><th class="k">차량번호 / 작업구분</th><td>' + esc(truck) + (trip ? ' &nbsp;·&nbsp; <b>' + esc(trip) + '</b>' : '') + '</td></tr>'
      + '<tr><th class="k">작업자(운송종사자)</th><td><ul class="names">' + (wk.length ? wk.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') : '<li>—</li>') + '</ul></td></tr>'
      + '<tr><th class="k">출발지 → 도착지</th><td>' + esc(st.towFrom || st.place || '') + (vias.length ? vias.map(function (v, i) { return ' → <b>경유' + (i + 1) + '</b> ' + esc(v); }).join('') : '') + ' → ' + esc(st.towTo || '') + '</td></tr>'
      + '<tr><th class="k">견인 시작 · 도착 일시</th><td>' + esc(st.towStart || '') + ' ~ ' + esc(st.towEnd || '') + '</td></tr>'
      + '</tbody></table>';
    /* 공식 표 */
    var rows = rec ? (rec.snapshot && rec.snapshot.invoiceRows) : null;
    if (rec && rows && rows.rows) {
      /* 저장된 스냅샷 기준 — v819: 청구된 금액이 있는 항목만 출력(미적용 0건) */
      h += '<table class="itbl" style="margin-top:1mm"><colgroup><col style="width:5%"><col style="width:15%"><col style="width:46%"><col style="width:20%"><col style="width:14%"></colgroup><thead><tr><th></th><th>구분</th><th>산출내역</th><th>금액</th><th>비고</th></tr></thead><tbody>';
      rows.rows.forEach(function (g) {
        var items = (g.items || []).filter(function (it) { return Number(it.amount || 0) > 0; });
        if (!items.length) return;
        var n = items.length + 1;
        items.forEach(function (it, i) {
          h += '<tr>';
          if (i === 0) h += '<th class="grp ' + (g.tone === 'orange' ? 'mi' : '') + '" rowspan="' + n + '">' + esc(g.group) + '</th>';
          h += '<th class="nm">' + esc(it.nameLines ? it.nameLines.join(' ') : it.name) + '</th><td class="dt">' + esc(it.detail || '').replace(/\n/g, '<br>') + '</td><td class="am">' + won(it.amount) + '</td><td class="rm">' + esc(it.note && it.note !== '—' ? it.note : '') + '</td></tr>';
        });
        h += '<tr class="sub"><td colspan="2">' + esc(g.sub.label) + '</td><td class="am">' + won(g.sub.amount) + '</td><td class="rm">' + (g.sub.label === '소계 ①' ? '100원 미만 4사5입' : '—') + '</td></tr>';
      });
      h += '<tr class="grand"><td colspan="3">청구 합계 (소계 ① + ② · 부가세 포함)</td><td class="big">' + won(total) + '원</td><td class="rm"></td></tr></tbody></table>';
    } else {
      var rr = invoiceTableRows(c);
      h += '<table class="itbl" style="margin-top:1mm"><colgroup><col style="width:5%"><col style="width:15%"><col style="width:46%"><col style="width:20%"><col style="width:14%"></colgroup><thead><tr><th></th><th>구분</th><th>산출내역</th><th>금액</th><th>비고</th></tr></thead><tbody>';
      [{ g: '할증적용', tone: '' }, { g: '할증미적용', tone: 'mi' }].forEach(function (G) {
        var list = rr.filter(function (r) { return r.grp === G.g && !r.sub && Number(r.am || 0) > 0; });
        if (!list.length) return;
        var sub = rr.filter(function (r) { return r.grp === G.g && r.sub; })[0];
        var n = list.length + 1;
        list.forEach(function (r, i) {
          h += '<tr>';
          if (i === 0) h += '<th class="grp ' + G.tone + '" rowspan="' + n + '">' + G.g + '</th>';
          h += '<th class="nm">' + esc(r.nm).replace(/\n/g, '<br>') + '</th><td class="dt">' + esc(r.dt).replace(/\n/g, '<br>') + '</td><td class="am">' + won(r.am) + '</td><td class="rm">' + esc(r.rm && r.rm !== '—' ? r.rm : '') + '</td></tr>';
        });
        h += '<tr class="sub"><td colspan="2">' + esc(sub.nm) + '</td><td class="am">' + won(sub.am) + '</td><td class="rm">' + esc(sub.rm && sub.rm !== '—' ? sub.rm : '—') + '</td></tr>';
      });
      h += '<tr class="grand"><td colspan="3">청구 합계 (소계 ① + ② · 부가세 포함)</td><td class="big">' + won(total) + '원</td><td class="rm"></td></tr></tbody></table>';
    }
    if (opt === 'combo') {
      /* 점선 아래 견인·구난 동의서 핵심 요약 + 서명 — 청구된 항목만 */
      var e7 = rec ? ((rec.snapshot && rec.snapshot.extras7) || []) : (d.extraChecks || []).map(function (v, i) { return v ? EXTRA7[i] : ''; }).filter(Boolean);
      var sig = rec ? (cs.sig || '') : '';
      if (!sig) { try { var cv = document.getElementById('cnSign'); if (cv && window.__talkDSInk) sig = cv.toDataURL('image/png'); } catch (e0) {} }
      var sigAt = rec ? (cs.sigAt || '') : (d.sigAt || '');
      var recD = rec ? (rec.snapshot && rec.snapshot.rec) : d.rec;
      var phn = rec ? ((rec.snapshot && rec.snapshot.photos) || []).length : (d.photos || []).length;
      var lines = rec ? ((rec.snapshot && rec.snapshot.summaryLines) || []) : (function () { try { return T().dsSummaryLines(c); } catch (e9) { return []; } })();
      var bill = (lines || []).filter(function (l) { return !/(^|\s)(없음|선택 없음|미선택)(\s|$)/.test(l) && !/ — 0원$/.test(l) && !/요금표에서/.test(l); });
      h += '<div class="cut">✂ ─────────── 견인·구난 동의서 (핵심 요약 · 서명) ───────────</div>';
      h += '<div style="text-align:center;font-weight:900;font-size:calc(var(--fs,11.2px) * 1.25)">구 난 동 의 서 <span style="font-size:.8em;font-weight:800">[별지 제15호서식]</span></div>';
      h += '<table class="box" style="margin-top:.8mm"><colgroup><col style="width:22%"><col style="width:28%"><col style="width:22%"><col style="width:28%"></colgroup><tbody>'
        + '<tr><th class="k">차량번호</th><td>' + esc(carNo) + '</td><th class="k">차종</th><td>' + esc(carType) + '</td></tr>'
        + '<tr><th class="k">차주(운전자)</th><td>' + esc(owner) + '</td><th class="k">구난형 차량</th><td>' + esc(truck) + '</td></tr>'
        + '<tr><th class="k">구난 일시</th><td>' + esc(when) + '</td><th class="k">사고 장소</th><td>' + esc(st.place || '') + '</td></tr>'
        + '<tr><th class="k">공급자</th><td>' + esc((biz.name || '') + ' · ' + (biz.ceo || '')) + '</td><th class="k">등록번호 · 연락처</th><td>' + esc((biz.reg || '') + ' · ' + (biz.tel || '')) + '</td></tr>'
        + '<tr><th class="k">총 금액</th><td colspan="3"><b>' + won(total) + '원</b> (소계 ① ' + won(sub1) + ' + 소계 ② ' + won(sub2) + ')</td></tr>'
        + '</tbody></table>';
      if (bill.length) h += '<p class="agree" style="font-size:.9em"><b>청구 내역:</b> ' + bill.map(function (x) { return esc(x); }).join(' / ') + '</p>';
      h += '<p class="agree">' + esc(AGREE_SHORT) + ' <b>사전 현장 고지 · 녹음 및 작업 사진 증빙 첨부</b></p>';
      if (e7.length) h += '<p class="agree"><b>추가 실비 · 외부 동원 (사전 합의):</b> ' + e7.map(function (x) { return '☑ ' + esc(x); }).join(' / ') + '</p>';
      h += '<div class="sig"><span class="sl">차주(운전자) 서명 :</span>' + (sig ? '<img src="' + sig + '" alt="서명">' : '<span style="border-bottom:.5pt solid #334155;min-width:45mm;display:inline-block">&nbsp;</span>')
        + (sigAt ? '<span class="sst">✓ 서명 완료 ' + esc(sigAt) + '</span>' : '')
        + '<span class="sst" style="color:#475569">' + (recD ? ('🎙 녹음 ' + pad2(Math.round(recD.dur || 0)) + '초') : '') + (phn ? (' · 📷 사진 ' + phn + '장') : '') + '</span></div>';
      h += '<div class="foot">※ 이 동의서는 국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준에 따릅니다. — 렉카연대 1599-4984</div>';
    } else {
      h += '<div class="foot">국토교통부 고시 「구난형 특수자동차 운임·요금표」 기준 · 부가세 포함</div>';
    }
    return h;
  }
  function buildPrintHtml(kind, opt, recOverride) {
    opt = opt || R.printOpt || 'calc';
    var body = printBodyHtml(kind || 'invoice', opt, recOverride);
    if (!body) return '';
    var fitJs = '<script>(function(){function fit(){var s=document.querySelector(".sheet"),inner=document.getElementById("fit");if(!s||!inner)return;var limit=(297-7-6)*96/25.4-2;var fs=11.6;var lh=1.32;for(var i=0;i<32;i++){s.style.setProperty("--fs",fs.toFixed(2)+"px");s.style.setProperty("--lh",lh.toFixed(2));if(inner.getBoundingClientRect().height<=limit)break;fs-=0.2;if(lh>1.14)lh-=0.01;}var hh=inner.getBoundingClientRect().height;window.__rk819Fit={fs:Math.round(fs*100)/100,lh:Math.round(lh*100)/100,h:Math.round(hh),limit:Math.round(limit),fits:hh<=limit+2};}if(document.readyState==="complete"||document.readyState==="interactive")setTimeout(fit,30);else window.addEventListener("load",function(){setTimeout(fit,30);});window.addEventListener("beforeprint",fit);})();<\/script>';
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"><title>' + esc('렉카연대 ' + (opt === 'combo' ? '표준계산서+동의서 합본' : '표준계산서')) + '</title>'
      + '<style>' + printCss() + '</style></head><body><div class="sheet"><div id="fit">' + body + '</div></div>' + fitJs + '</body></html>';
  }
  function doPrint(kind, opt) {
    opt = opt || R.printOpt || 'calc';
    var html = buildPrintHtml(kind, opt);
    if (!html) return null;
    try { window.__talkDSPrintHtml = html; window.__rk819PrintHtml = html; } catch (e0) {}
    R.lastPrint = { kind: kind || 'invoice', opt: opt, htmlLen: html.length, at: nowMs() };
    try { window.__talkDSPrint = R.lastPrint; } catch (e1) {}
    var w = null;
    try { w = window.open('', '_blank'); } catch (e2) { w = null; }
    if (w) {
      try {
        w.document.open(); w.document.write(html); w.document.close();
        setTimeout(function () { try { w.focus(); w.print(); } catch (e3) {} }, 450);
        R.lastPrint.via = 'window';
      } catch (e4) { w = null; }
    }
    if (!w) {
      try {
        var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0';
        document.body.appendChild(f); f.srcdoc = html;
        f.onload = function () { setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e5) {} setTimeout(function () { try { f.parentNode.removeChild(f); } catch (e6) {} }, 60000); }, 380); };
        R.lastPrint.via = 'iframe';
      } catch (e7) {}
    }
    try { window.__talkDSLast = { kind: kind || 'invoice', fmt: 'pdf', opt: opt, name: '표준요금계산서.pdf', printed: !!w }; } catch (e8) {}
    toast(opt === 'combo' ? '계산서 + 동의서 합본 1장 인쇄 창을 열었어요' : 'A4 1장 인쇄 창을 열었어요 — 「PDF로 저장」을 고르세요');
    return R.lastPrint;
  }
  function printNow(kind) { return doPrint(kind || (T().dsState && T().dsState.page === 0 ? 'consent' : 'invoice'), R.printOpt); }

  /* 미리보기(#dsPrev 오버레이) */
  function preview(kind) {
    var t = T(); if (!t) return null;
    kind = kind || (t.dsState.page === 0 ? 'consent' : (t.dsState.page === 1 ? 'fee' : 'invoice'));
    if (kind === 'fee') { toast('요금표는 아래 [전체 표 구성]에서 실시간으로 확인할 수 있어요'); kind = 'invoice'; }
    var html = buildPrintHtml(kind === 'consent' ? 'invoice' : 'invoice', R.printOpt);
    var pv = document.getElementById('dsPrev'); if (!pv) return null;
    var body = document.getElementById('dsPrevBody'); var stage = document.getElementById('dsPrevStage');
    if (stage) stage.innerHTML = '<div class="ds-pvpage"><span class="ds-pvno">A4 완성본</span><div id="rk819PvHost" style="width:356px;overflow:hidden"></div></div>';
    var host = document.getElementById('rk819PvHost');
    if (host) {
      /* 미리보기 = 인쇄 HTML 의 .sheet 를 356px 폭에 맞춰 축소 */
      var sc = 356 / (210 * 96 / 25.4);
      var fr = document.createElement('iframe'); fr.style.cssText = 'width:' + (210 * 96 / 25.4) + 'px;height:' + (297 * 96 / 25.4) + 'px;border:0;transform:scale(' + sc.toFixed(4) + ');transform-origin:0 0;background:#fff';
      fr.srcdoc = html; host.appendChild(fr);
    }
    var ttl = document.getElementById('dsPrevTitle'); if (ttl) ttl.textContent = (kind === 'consent' ? '구난동의서' : '표준 요금 계산서') + ' 미리보기';
    var sub = document.getElementById('dsPrevSub'); if (sub) sub.textContent = R.printOpt === 'combo' ? '합본 1장 · A4' : '1장 · A4';
    pv.hidden = false;
    t.dsPrevZoomReset && t.dsPrevZoomReset();
    window.__talkDSPrev = { kind: kind, pages: 1, w: 794, h: 1123 };
    stackPush('preview', function () { var e = document.getElementById('dsPrev'); if (e) e.hidden = true; try { t.dsPrevZoomReset && t.dsPrevZoomReset(); } catch (e0) {} });
    return window.__talkDSPrev;
  }

  /* ══ PAINT ═════════════════════════════════════════════════════════════ */
  function setTxt(id, s) { var e = document.getElementById(id); if (e && e.textContent !== s) e.textContent = s; }
  function setHtml(id, s) { var e = document.getElementById(id); if (e && e.innerHTML !== s) e.innerHTML = s; }
  function setVal(id, v) { var e = document.getElementById(id); if (e && document.activeElement !== e && e.value !== v) e.value = v; }

  /* ══ v832 — 기타 신고요금 입력 행 (협의 대기료·도선료·통행료·특수장비·실비 → ds.extras → 소계 ② · 표 연동) ══ */
  function paintEtcRows(c) {
    var box = document.getElementById('r819EtcRows'); if (!box) return;
    var d = S(); if (!d) return;
    /* 입력 중인 칸은 건드리지 않는다 */
    var act = document.activeElement;
    if (act && box.contains(act) && act.getAttribute && act.getAttribute('data-r819etcf')) return;
    var list = d.extras || [];
    if (!list.length) { box.innerHTML = '<div class="r819-etc-empty">아직 없음 — 위 항목을 누르면 바로 추가돼요.</div><button type="button" class="r819-chip" id="r819EtcAdd" data-r819etcadd="1"><i>＋</i>직접 추가</button>'; return; }
    var h = '';
    list.forEach(function (e, i) {
      h += '<div class="r819-etcrow" data-r819etci="' + e.id + '">'
        + '<input class="etcn" data-r819etcf="name" data-r819etci="' + e.id + '" type="text" placeholder="항목명 (예: 대기료)" autocomplete="off" aria-label="기타 신고요금 항목명" value="' + esc(e.name || '') + '">'
        + '<input class="etca" data-r819etcf="amount" data-r819etci="' + e.id + '" type="text" inputmode="numeric" placeholder="금액" autocomplete="off" aria-label="기타 신고요금 금액" value="' + (e.amount ? won(e.amount) : '') + '">'
        + '<button type="button" class="etcdel" data-r819etcdel="' + e.id + '" aria-label="이 기타 신고요금 행 삭제">×</button></div>';
    });
    h += '<button type="button" class="r819-chip" id="r819EtcAdd" data-r819etcadd="1"><i>＋</i>직접 추가</button>';
    if (box.innerHTML !== h) box.innerHTML = h;
  }
  function paint(c) {
    var t = T(), d = S(); if (!t || !d) return;
    c = c || C(); if (!c) return;
    var DS_SURS = t.DS_SURS || [];
    /* ── 상단·요금·동의 ── */
    setTxt('r819CTot', won(c.total));
    setTxt('csWhen', d.when || '');
    /* 동의서 2열 입력값 */
    setVal('cn-car', d.carNo || ''); setVal('cn-cartype', d.carType || ''); setVal('cn-owner', d.owner || '');
    setVal('cn-truck', d.truck || ''); setVal('cn-when', d.when || ''); setVal('cn-place', d.place || '');
    setVal('r819biz-name', d.biz.name || ''); setVal('r819biz-ceo', d.biz.ceo || ''); setVal('r819biz-reg', d.biz.reg || '');
    setVal('r819biz-addr', d.biz.addr || ''); setVal('r819biz-tel', d.biz.tel || '');
    /* 동의서 요금 5행 */
    var segL = segOf(c.seg).label;
    var kmL = c.tow.on ? (c.tow.manual ? ((c.tow.km > 0 ? c.tow.km + 'km · ' : '') + '협의') : ((c.tow.rounded || c.tow.km) + 'km')) : '—';
    setTxt('r819CTowSub', c.tow.on ? (segL + ' · ' + kmL) : '미선택');
    setTxt('r819CTowAmt', c.tow.on ? wonW(c.tow.amount) : '미선택');
    setHtml('r819CTowLines', c.tow.on ? [('<div class="ln">' + esc(c.segLabel) + ' · ' + esc(kmL) + ' → <b>' + wonW(c.tow.amount) + '</b></div>'), (c.tow.manual ? '<div class="ln">협의 금액 직접 입력 (자동 ' + wonW(c.tow.autoAmount || 0) + ')</div>' : '')].join('') : '<div class="ln">요금표에서 구간·거리를 고르면 자동으로 들어와요.</div>');
    var craneTot = c.crane.amount + c.craneOt.amount + c.winch.amount + c.dolly.amount + c.store.amount;
    var craneSub = [];
    if (c.crane.on) craneSub.push('크레인 ' + c.crane.qty + '대'); if (c.winch.on) craneSub.push('윈치 ' + c.winch.qty + '대');
    if (c.dolly.on) craneSub.push('돌리 ' + c.dolly.qty + '회'); if (c.store.on) craneSub.push('보관 ' + c.store.days + '일');
    setTxt('r819CCraneSub', craneSub.length ? craneSub.join(' · ') : '없음');
    setTxt('r819CCraneAmt', craneTot ? wonW(craneTot) : '없음');
    var cl = [];
    if (c.crane.on) cl.push('<div class="ln">크레인(기본 4시간) × ' + c.crane.qty + '대 — ' + wonW(c.crane.amount) + '</div>');
    if (c.craneOt.on) cl.push('<div class="ln">추가장비사용료(크레인 추가 ' + c.craneOt.qty + '시간 × ' + c.crane.qty + '대) — ' + wonW(c.craneOt.amount) + '</div>');
    if (c.winch.on) cl.push('<div class="ln">윈치(40%) × ' + c.winch.qty + '대 — ' + wonW(c.winch.amount) + '</div>');
    if (c.dolly.on) cl.push('<div class="ln">돌리 × ' + c.dolly.qty + '회 — ' + wonW(c.dolly.amount) + '</div>');
    if (c.store.on) cl.push('<div class="ln">보관료 ' + c.store.days + '일' + (c.store.capped ? ' (상한 500,000원)' : '') + ' — ' + wonW(c.store.amount) + '</div>');
    setHtml('r819CCraneLines', cl.length ? cl.join('') : '<div class="ln">크레인·윈치·돌리·보관료를 요금표에서 고르면 합산돼요.</div>');
    setTxt('r819CBodySub', c.body.on ? (c.body.count + '건 · ' + (c.body.items.length ? c.body.items.join(', ') : '하체작업')) : '없음');
    setTxt('r819CBodyAmt', c.body.on ? wonW(c.body.amount) : '없음');
    setHtml('r819CBodyLines', c.body.on ? ('<div class="ln">' + esc(d.bodyMemo || (c.body.items.join(' · ') || '하체작업')) + ' × ' + c.body.count + '건 = <b>' + wonW(c.body.amount) + '</b> (1건 ' + wonW(c.body.unit) + ')</div>') : '<div class="ln">하체작업 소분류를 고르면 건수만큼 자동 합산돼요.</div>');
    /* v832 — 회차비는 할증료에 합산하지 않고 별도 줄로 분리 (견인운임이 있으면 자동 해제) */
    var surNames = c.surList.map(function (q) { return q.short; });
    setTxt('r819CSurSub', (surNames.length ? (surNames.join('·') + ' (총 ' + c.pctSum + '%)') : (c.turn.on ? '' : '선택 없음')) + (c.turn.on ? (surNames.length ? ' + ' : '') + '회차비' : ''));
    var surTot = c.surAmt + c.turn.amount;
    setTxt('r819CSurAmt', surTot ? wonW(surTot) : '선택 없음');
    setHtml('r819CSurLines', (surNames.length ? '<div class="ln">' + esc(surNames.join(' · ')) + ' · 할증률 ' + c.pctSum + '% × 기준액 ' + wonW(c.surBase) + ' = <b>' + wonW(c.surAmt) + '</b></div>' : '') + (c.turn.on ? '<div class="ln">회차비 별도 — <b>' + wonW(c.turn.amount) + '</b></div>' : '') + (c.surConflict ? '<div class="ln">※ 위험물 ↔ 12t 30% 적재는 중복 적용하지 않아요.</div>' : '') + ((!surNames.length && !c.turn.on) ? '<div class="ln">기상특보·야간·휴일·특수용도형·고속도로·회차·위험물·화약류·방사선·30% 적재 중 고르면 자동 계산돼요.</div>' : ''));
    setTxt('r819CExtraSub', c.extras.length ? (c.extras.map(function (e) { return e.name || '실비'; }).join(' · ')) : '없음');
    setTxt('r819CExtraAmt', c.extrasTotal ? wonW(c.extrasTotal) : '없음');
    setHtml('r819CExtraLines', c.extras.length ? c.extras.map(function (e) { return '<div class="ln">' + esc(e.name || '실비') + ' — ' + wonW(e.amount) + '</div>'; }).join('') : '<div class="ln">요금표에서 추가 실비(특수장비·적재물·인력·기타)를 입력할 수 있어요.</div>');
    /* 7개 체크박스 */
    var e7html = EXTRA7.map(function (x, i) { return '<label class="r819-chk"><input type="checkbox" data-r819e7="' + i + '"' + (d.extraChecks[i] ? ' checked' : '') + '><span>' + esc(x) + '</span></label>'; }).join('');
    if (R._e7html !== e7html) { setHtml('r819Extra7', e7html); R._e7html = e7html; }
    /* 서명 상태 — dsUpdateSignUI 훅에서도 불림 */
    var ink = !!window.__talkDSInk;
    if (ink && !d.sigAt) d.sigAt = stamp();
    if (!ink) { /* 서명 지우기 시각도 초기화 */ if (R._wasInk) d.sigAt = ''; }
    R._wasInk = ink;
    setTxt('r819SigAt', ink ? (d.sigAt || stamp()) : '');
    var sw = document.getElementById('cnSignWrap'); if (sw) sw.classList.toggle('has-ink', ink);
    /* 녹음·첨부 1줄 */
    var recTxt = document.getElementById('r819RecTxt'), recBtn = document.getElementById('rk819RecBtn');
    if (d.rec && (d.rec.dur || d.rec.at)) {
      if (recTxt) recTxt.textContent = '● 녹음 완료 · 00:' + pad2(Math.round(d.rec.dur || 0)) + (d.rec.at ? ' · ' + d.rec.at : '');
      if (recBtn) { recBtn.textContent = d.rec.data ? '▶ 재생' : '다시 녹음'; recBtn.className = d.rec.data ? '' : ''; }
    } else if (R.recording) {
      if (recTxt) recTxt.textContent = '● LIVE 녹음 중 · ' + recFmt(nowMs() - (REC.t0 || nowMs())) + ' · 탭하면 멈춤';
      if (recBtn) { recBtn.textContent = '● LIVE · 녹음 멈춤'; recBtn.className = 'stop'; }
      var rrow = document.getElementById('r819RecRow'); if (rrow) rrow.classList.add('is-live');
    } else {
      if (recTxt) recTxt.textContent = '차주 목소리로 차량번호·금액·목적지';
      if (recBtn) { recBtn.textContent = '녹음 시작'; recBtn.className = 'go'; }
    }
    var attTxt = document.getElementById('r819AttachTxt');
    if (attTxt) {
      var parts = [];
      parts.push(d.photos.length ? ('📷 현장 사진 ' + d.photos.length + '장 첨부됨') : '📷 현장 사진 없음');
      parts.push((d.rec && (d.rec.dur || d.rec.at)) ? ('🎙 녹음 00:' + pad2(Math.round(d.rec.dur || 0))) : '🎙 녹음 없음');
      parts.push(ink ? '✍️ 서명 원본 저장' : '✍️ 서명 전');
      attTxt.textContent = parts.join(' · ');
    }
    /* ── 2/3 표준요금표 ── */
    setTxt('r819FTowSub', c.tow.on ? (segL + ' · ' + kmL) : '구간·거리를 고르세요');
    setTxt('r819FTowAmt', c.tow.on ? wonW(c.tow.amount) : '0원');
    $$('#r819SegChips [data-r819seg]').forEach(function (b) { b.classList.toggle('on', Number(b.getAttribute('data-r819seg')) === c.seg); });
    setVal('r819Km', d.km > 0 ? String(d.km) : '');
    setTxt('r819KmHint', c.tow.on && c.tow.km > 100 ? ('100km + ' + c.tow.units + 'km 추가 · ' + wonW(c.tow.incAmt)) : (c.tow.on && c.tow.rounded !== c.tow.km ? (c.tow.km + ' → ' + c.tow.rounded + 'km (5km 올림)') : '5km 단위 올림 · 100km 초과는 10km당 가산'));
    /* 할증 chips */
    if (!R._surChipsBuilt) {
      var sc = document.getElementById('r819SurChips');
      if (sc) sc.innerHTML = DS_SURS.map(function (s) { return '<button type="button" class="r819-chip red" data-r819sur="' + s.k + '"><i>□</i>' + esc(s.label) + '</button>'; }).join('');
      R._surChipsBuilt = true;
    }
    $$('#r819SurChips [data-r819sur]').forEach(function (b) { var k = b.getAttribute('data-r819sur'); var on = !!d.sur[k]; b.classList.toggle('on', on); var i = b.querySelector('i'); if (i) i.textContent = on ? '☑' : '□'; });
    setTxt('r819FSurSub', (surNames.length ? (surNames.join('·') + ' (총 ' + c.pctSum + '%)') : (c.turn.on ? '' : '선택 없음')) + (c.turn.on ? (surNames.length ? ' + ' : '') + '회차비' : ''));
    setTxt('r819FSurAmt', surTot ? wonW(surTot) : '선택 없음');
    setTxt('r819SurNote', c.surConflict ? '⚠ 위험물 ↔ 12t 30% 적재는 중복 적용되지 않아요(위험물류 선택 시 30% 적재 제외).' : (c.turn.autoOff ? '⚠ 견인운임이 적용된 작업에서는 회차비가 자동 해제돼요 — 회차 단독 작업은 견인운임을 비워 주세요.' : '※ 할증은 견인운임 + 하체작업비 + 안전조치비에만 적용 · 크레인·윈치 제외 · 소계 ① 100원 미만 4사5입(반올림)'));
    /* 하체 chips */
    if (!R._bodyChipsBuilt) {
      var bc = document.getElementById('r819BodyChips');
      if (bc) bc.innerHTML = BODY_ITEMS.map(function (x) { return '<button type="button" class="r819-chip" data-r819body="' + esc(x) + '"><i>□</i>' + esc(x) + '</button>'; }).join('');
      R._bodyChipsBuilt = true;
    }
    var bi = d.bodyItems || [];
    $$('#r819BodyChips [data-r819body]').forEach(function (b) { var on = bi.indexOf(b.getAttribute('data-r819body')) >= 0; b.classList.toggle('on', on); var i = b.querySelector('i'); if (i) i.textContent = on ? '☑' : '□'; });
    setTxt('r819FBodySub', c.body.on ? (c.body.count + '건 · ' + (bi.length ? bi.join(', ') : '하체작업')) : '없음');
    setTxt('r819FBodyAmt', c.body.on ? wonW(c.body.amount) : '0원');
    setTxt('r819Q_bcnt', (c.body.on ? c.body.count : 1) + '건');
    setTxt('r819A_bcnt', wonW(c.body.unit * (c.body.on ? c.body.count : 1)));
    /* 구난장비 qty */
    ['crane', 'winch', 'dolly'].forEach(function (k) { setTxt('r819Q_' + k, String(c[k].qty)); setTxt('r819A_' + k, wonW(c[k].amount)); setTxt('r819Q_' + k, String(c[k].qty)); });
    setTxt('r819Q_store', (c.store.on ? c.store.days : 0) + '일'); setTxt('r819A_store', wonW(c.store.amount));
    setTxt('r819FCraneSub', craneSub.length ? craneSub.join(' · ') : '없음');
    setTxt('r819FCraneAmt', craneTot ? wonW(craneTot) : '0원');
    /* 추가장비사용료 amber row */
    var otRow = document.getElementById('r819OtRow');
    if (otRow) {
      var showOt = c.crane.qty >= 1;
      otRow.hidden = !showOt;
      if (showOt) {
        setTxt('r819OtSub', '크레인 ' + c.crane.qty + '대' + (c.winch.qty ? (' · 윈치 ' + c.winch.qty + '대') : '') + ' — 기본 4시간 포함, 초과분만 시간당 부과 (' + wonW(c.craneOt.unit) + '/h × 크레인 ' + c.crane.qty + '대)');
        setTxt('r819OtQty', c.craneOt.on ? (c.craneOt.qty + '시간') : (d.craneOt && d.craneOt.qty ? d.craneOt.qty + '시간' : '0시간'));
        setTxt('r819OtAmt', '추가 ' + wonW(c.craneOt.amount));
        var otNote = document.getElementById('r819OtNote');
        if (otNote) { otNote.hidden = !c.craneOt.blocked; if (c.craneOt.blocked) otNote.textContent = '⚠ 승용·12인승 이하 승합(1구간 포함)은 크레인 초과시간 불인정 — 추가장비사용료가 계산되지 않아요.'; }
      }
    }
    /* 안전조치 */
    var sOn = document.getElementById('r819SafetyOn'), sFl = document.getElementById('r819SafetyFlame');
    if (sOn) { sOn.classList.toggle('on', !!d.safetyOn); var i1 = sOn.querySelector('i'); if (i1) i1.textContent = d.safetyOn ? '☑' : '□'; }
    if (sFl) { sFl.classList.toggle('on', !!(d.safetyOn && d.safetyFlame)); var i2 = sFl.querySelector('i'); if (i2) i2.textContent = (d.safetyOn && d.safetyFlame) ? '☑' : '□'; }
    setTxt('r819FSafetySub', c.safety.on ? (c.safety.flame ? '불꽃신호기 포함' : '안전조치') : '없음');
    setTxt('r819FSafetyAmt', c.safety.on ? wonW(c.safety.amount) : '없음');
    /* 기타 신고요금 — v832 6번째 아코디언 (소계 ② · 공식 표 «기타 신고요금» 행 연동) */
    var exList = c.extras.filter(function (e) { return e.name || e.amount > 0; });
    setTxt('r819FEtcSub', exList.length ? exList.map(function (e) { return e.name || '실비'; }).join(' · ') : '없음');
    setTxt('r819FEtcAmt', c.extrasTotal ? wonW(c.extrasTotal) : '없음');
    paintEtcRows(c);
    /* 전체 표 구성 — v820(#164018): 완료·적용된 항목만 노출(0원·미적용·선택 없음 숨김) */
    var rows = [
      ['견인운임', c.tow.on ? (segL + ' · ' + kmL) : '미선택', c.tow.on ? won(c.tow.amount) : '—', 'f-tow', !!c.tow.on],
      ['하체작업', c.body.on ? ((c.body.items.length ? c.body.items.join(' · ') : '하체작업') + ' ' + c.body.count + '건') : '없음', c.body.on ? won(c.body.amount) : '—', 'f-body', !!c.body.on],
      ['크레인', (c.crane.on ? c.crane.qty : 0) + '대', c.crane.amount ? won(c.crane.amount) : '0', 'f-crane', !!(c.crane.on && c.crane.amount > 0)],
      ['윈치', (c.winch.on ? c.winch.qty : 0) + '대', c.winch.amount ? won(c.winch.amount) : '0', 'f-crane', !!(c.winch.on && c.winch.amount > 0)],
      ['추가장비사용료', (c.craneOt.on ? c.craneOt.qty : 0) + '시간', c.craneOt.amount ? won(c.craneOt.amount) : '0', 'r819OtRow', !!(c.craneOt.on && c.craneOt.amount > 0)],
      ['안전조치', c.safety.on ? (c.safety.flame ? '불꽃신호기' : '안전조치') : '없음', c.safety.on ? won(c.safety.amount) : '—', 'f-safety', !!c.safety.on],
      ['기타 신고요금', exList.length ? exList.map(function (e) { return (e.name || '실비') + ' ' + won(e.amount); }).join(' · ') : '없음', c.extrasTotal ? won(c.extrasTotal) : '—', 'f-etc', c.extrasTotal > 0],
      ['할증적용', surNames.length ? (surNames.join('·') + ' ' + c.pctSum + '%') : '선택 없음', c.surAmt ? won(c.surAmt) : '—', 'f-sur', c.surAmt > 0],
      ['회차비', c.turn.on ? '하체작업비 + 10km 운임의 50%' : '없음', c.turn.on ? won(c.turn.amount) : '—', 'f-sur', !!c.turn.on],
      ['소계 ①', '견인운임 + 하체작업 + 안전조치 + 할증 · 100원 미만 4사5입', won(c.sub1), 'sub', c.sub1 > 0],
      ['소계 ②', '크레인 + 윈치 + 추가장비 + 돌리·보관·실비 (할증 미적용)', won(c.sub2), 'sub', c.sub2 > 0],
      ['청구 합계', '소계 ① + ② (부가세 포함)', won(c.total) + '원', 'grand', c.total > 0]
    ].filter(function (r) { return r[4]; });
    var fh = rows.length ? rows.map(function (r) {
      var cls = r[3] === 'grand' ? 'grand' : (r[3] === 'sub' ? 'sub' : '');
      var fl = R.lastFlash && R.lastFlash === r[3] ? ' flash' : '';
      return '<tr class="' + cls + fl + '" data-r819row="' + r[3] + '"><td class="nm">' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td><td class="r">' + esc(r[2]) + '</td></tr>';
    }).join('') : '<tr><td colspan="3" class="c muted" style="padding:12px 6px;font-size:11px">요금표에서 항목을 고르면 적용·완료된 항목만 여기에 표시됩니다.</td></tr>';
    setHtml('r819FullBody', fh);
    /* ── 3/3 계산서 ── */
    setVal('r819InsCo', d.insCo || ''); setVal('r819InsNo', d.insNo || '');
    setVal('r819OwnDate', d.towDate || ''); setVal('r819OwnName', d.carType || ''); setVal('r819OwnNo', d.carNo || ''); setVal('r819OwnTel', d.ownerTel || '');
    setVal('r819SupReg', d.biz.reg || ''); setVal('r819SupName', d.biz.name || ''); setVal('r819SupCeo', d.biz.ceo || ''); setVal('r819SupAddr', d.biz.addr || '');
    setVal('r819SupUptae', [d.biz.uptae || '운송업', d.biz.jongmok || '구난형 특수자동차'].join(' / '));
    setVal('r819TrkNo', d.truck || '');
    setVal('r819From', d.towFrom || ''); setVal('r819To', d.towTo || ''); setVal('r819Start', d.towStart || ''); setVal('r819End', d.towEnd || '');
    setTxt('r819OwnSum', (d.carNo || '—') + ' · ' + (d.carType || '차종 미입력'));
    setTxt('r819SupSum', (d.biz.name || d.biz.reg) ? ((d.biz.name || '') + ' · ' + (d.biz.reg || '')) : '사업자 정보가 아직 없어요 — 가입하기에서 등록해 주세요');
    var wl = workerList();
    setTxt('r819TrkSum', (d.truck || '—') + ' · 작업자 ' + wl.length + '명');
    /* 작업구분 */
    $$('#r819Trip [data-r819trip]').forEach(function (b) { var on = b.getAttribute('data-r819trip') === d.tripType; b.classList.toggle('on', on); var i = b.querySelector('i'); if (i) i.textContent = on ? '☑' : '□'; });
    /* 작업자 이름 전원 (외 N명 금지) */
    setTxt('r819WorkerCnt', wl.length + '명');
    if (R._wkHtml !== JSON.stringify(wl)) {
      setHtml('r819WorkerNames', wl.length ? wl.map(function (n, i) { return '<span class="nmchip">' + esc(n) + '<button type="button" data-r819wkdel="' + i + '" aria-label="' + esc(n) + ' 빼기">×</button></span>'; }).join('') : '<span style="font-size:11px;font-weight:800;color:#94a3b8">이름을 넣고 [+ 추가]</span>');
      R._wkHtml = JSON.stringify(wl);
    }
    /* 경유지 목록 */
    var vias = viaList();
    if (R._viaHtml !== JSON.stringify(vias)) {
      setHtml('r819Vias', vias.map(function (v, i) {
        return '<div class="trow"><label>경유' + (i + 1) + '</label><div class="via1"><span class="tag">경유' + (i + 1) + '</span><input data-r819via="' + i + '" type="text" value="' + esc(v) + '" autocomplete="off" placeholder="경유지 주소"></div><button type="button" class="addbtn" data-r819viadel="' + i + '">×</button></div>';
      }).join(''));
      R._viaHtml = JSON.stringify(vias);
    }
    /* 공식 표 + 자동 맞춤 */
    paintInvoiceTable(c);
    fitPaper();
  }
  function fitPaper() {
    var paper = document.getElementById('r819Paper'); if (!paper) return;
    var w = paper.clientWidth || 0; if (w < 40) return;
    var a4 = w * 1.4142;
    var fs = 10.5; paper.style.setProperty('--r819f', fs + 'px');
    var guard = 0, h = paper.getBoundingClientRect().height;
    while (guard++ < 20 && h > a4 + 1 && fs > 7.6) {
      fs = Math.round((fs - 0.3) * 10) / 10; paper.style.setProperty('--r819f', fs + 'px'); h = paper.getBoundingClientRect().height;
    }
    paper.setAttribute('data-fitpx', String(fs)); paper.setAttribute('data-fits', h <= a4 + 2 ? '1' : '0');
    try { window.__talkDSFit = window.__talkDSFit || {}; window.__talkDSFit.v819 = { fs: fs, h: Math.round(h), a4: Math.round(a4), fits: h <= a4 + 2 }; } catch (e0) {}
  }

  function flash(key) {
    R.lastFlash = key;
    var st = document.getElementById('r819Stamp');
    if (st) { st.classList.remove('off'); st.textContent = '방금 반영됨 ✓'; }
    clearTimeout(R._flashT); R._flashT = setTimeout(function () { R.lastFlash = ''; var s2 = document.getElementById('r819Stamp'); if (s2) { s2.classList.add('off'); s2.textContent = '변경하면 바로 반영돼요'; } }, 2200);
  }

  /* ══ PAGE / SYNC HOOKS ═════════════════════════════════════════════════ */
  var TITLES = ['구난동의서 · 별지 제15호서식', '표준요금 계산서'];
  function onSign() { try { paint(); } catch (e0) {} }
  function visPageOf(p) { p = Number(p) || 0; return p >= 1 ? 1 : 0; }
  function onPage(p) {
    p = Math.max(0, Math.min(2, Number(p) || 0));
    /* 2장 통합(#164082): 옛 3번째 페이지(2=계산서)로 들어오면 1(계산서)로 정규화 */
    if (p === 2) { try { T().dsSetPage(1, { silent: true }); return; } catch (eN0) {} }
    var vp = visPageOf(p);
    /* v860 2차 (#189470) — «요금표» 탭: 계산서 페이지 안의 요금 항목 구간으로 바로 이동 */
    var feeMode = (vp === 1) && (window.__rk860bFeeTab === true);
    R.visPage = vp; R.feeMode = feeMode;
    $$('#rk819Host .r819-page').forEach(function (el) { el.classList.toggle('on', Number(el.getAttribute('data-rk819p')) === vp); });
    var t0 = document.getElementById('rk819Tab0'), t1 = document.getElementById('rk819Tab1'), t2 = document.getElementById('rk819Tab2');
    if (t0) { t0.classList.toggle('on', vp === 0); t0.setAttribute('aria-selected', vp === 0 ? 'true' : 'false'); }
    if (t1) { t1.classList.toggle('on', vp === 1 && !feeMode); t1.setAttribute('aria-selected', (vp === 1 && !feeMode) ? 'true' : 'false'); }
    if (t2) { t2.classList.toggle('on', feeMode); t2.setAttribute('aria-selected', feeMode ? 'true' : 'false'); }
    setTxt('rk819Title', feeMode ? '표준 요금표' : TITLES[vp]); setTxt('rk819PgChip', feeMode ? '요금표' : ((vp + 1) + '/2'));
    try {
      var sc = document.getElementById('r819Sc' + vp);
      if (sc) {
        if (feeMode) {
          var fh = document.getElementById('rk820FeeHead');
          var top = fh ? Math.max(0, (fh.offsetTop - 8)) : 0;
          sc.scrollTop = top;
          try { window.__rk860bFeeScroll = { top: Math.round(sc.scrollTop), at: Date.now() }; } catch (eFs0) {}
        } else sc.scrollTop = 0;
      }
    } catch (e0) {}
    try { window.__rk819Page = vp; window.__rk860bFeeTabOn = feeMode; } catch (e1) {}
  }
  function onSync(c, att) {
    if (!R.mounted) return;
    paint(c);
    autoSaveSoon();
    var st = document.getElementById('r819Stamp'), ist = document.getElementById('r819InvStamp');
    if ((st || ist) && R._prevTotal !== undefined && R._prevTotal !== c.total) {
      if (st) { st.classList.remove('off'); st.textContent = '방금 반영됨 ✓'; }
      if (ist) { ist.classList.remove('off'); ist.textContent = '방금 반영됨 ✓'; }
      clearTimeout(R._stampT); R._stampT = setTimeout(function () { if (st) { st.classList.add('off'); st.textContent = '변경하면 바로 반영돼요'; } if (ist) { ist.classList.add('off'); ist.textContent = '변경하면 바로 반영돼요'; } }, 2200);
    }
    R._prevTotal = c.total;
  }

  function observeRootView() {
    try {
      var root = document.getElementById('talkRoot'); if (!root || R._rootObs) return; R._rootObs = 1;
      var apply = function () {
        var on = root.getAttribute('data-view') === 'docset';
        root.classList.toggle('ds-full', on && R.mounted);
        if (!on) { try { closePick(true); closePrint(true); closeLookup(true); } catch (e0) {} }
      };
      new MutationObserver(apply).observe(root, { attributes: true, attributeFilter: ['data-view'] });
      R.applyRoot = apply; apply();
    } catch (e1) {}
  }
  function observePage(wrap) {
    try {
      new MutationObserver(function () {
        var p = Number(wrap.getAttribute('data-dspage') || 0); if (p !== R.lastPage) { R.lastPage = p; onPage(p); }
      }).observe(wrap, { attributes: true, attributeFilter: ['data-dspage'] });
      R.lastPage = Number(wrap.getAttribute('data-dspage') || 0);
    } catch (e0) {}
  }

  /* ══ EVENTS (delegated) ════════════════════════════════════════════════ */
  function fieldSet(path, val) {
    var d = S(); if (!d) return;
    if (path.indexOf('biz.') === 0) { d.biz[path.slice(4)] = val; persistBiz(); }
    else if (path === 'carNo2') d.carNo = val;
    else if (path === 'carType2') d.carType = val;
    else d[path] = val;
    if (path === 'carNo' || path === 'carType') { try { localStorage.setItem('rk_ds_car_v1', JSON.stringify({ carNo: d.carNo, carType: d.carType })); } catch (e0) {} }
    sync();
  }
  function readField(elm) {
    var path = elm.getAttribute('data-r819f'); if (path) { fieldSet(path, elm.value); return; }
    var id = elm.id;
    if (id === 'r819Km') { var v = String(elm.value || '').replace(/[^0-9.]/g, ''); T().dsSetKm(v); return; }
    if (elm.hasAttribute && elm.hasAttribute('data-r819via')) { var d = S(); var i = Number(elm.getAttribute('data-r819via')); if (d.viaList && d.viaList[i] !== undefined) { d.viaList[i] = elm.value; sync(); } return; }
  }
  function openBig(key, force) {
    var el = $('.r819-big[data-r819big="' + key + '"]'); if (!el) return;
    if (force === true) el.classList.add('open'); else el.classList.toggle('open');
    try { window.__rk819Bars = $$('#rk819Host .r819-big').map(function (b) { return { k: b.getAttribute('data-r819big'), open: b.classList.contains('open') }; }); } catch (e0) {}
  }
  function toggleAcc(h) {
    var acc = h.closest('.r819-acc'); if (!acc) return;
    if (acc.classList.contains('amber')) return;
    acc.classList.toggle('open');
  }
  function bindEvents(wrap) {
    if (R.eventsBound) return; R.eventsBound = true;
    /* change / input */
    wrap.addEventListener('input', function (e) {
      var t = e.target;
      if (!t || !t.getAttribute) return;
      if (t.hasAttribute('data-r819etcf')) {
        var eid = Number(t.getAttribute('data-r819etci')); var dd = S();
        var ex = (dd.extras || []).filter(function (x) { return x.id === eid; })[0];
        if (ex) {
          if (t.getAttribute('data-r819etcf') === 'name') ex.name = String(t.value || '').slice(0, 40);
          else {
            var nv = Number(String(t.value || '').replace(/[^0-9]/g, '')) || 0; ex.amount = nv;
            var fm = nv ? won(nv) : '';
            if (String(t.value) !== fm) { t.value = fm; try { t.setSelectionRange(fm.length, fm.length); } catch (eFm0) {} }
          }
          sync();
        }
        return;
      }
      if (t.hasAttribute('data-r819f') || t.hasAttribute('data-r819via')) readField(t);
      else if (t.id === 'r819Km') readField(t);
      else if (t.id === 'r819LkQ') renderLookupList();
    });
    wrap.addEventListener('change', function (e) {
      var t = e.target;
      if (t && t.getAttribute && t.getAttribute('data-r819e7') != null) {
        var i = Number(t.getAttribute('data-r819e7')); var d = S(); if (d.extraChecks[i] !== t.checked) { d.extraChecks[i] = t.checked; sync(); }
      }
    });
    wrap.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var b;
      if ((b = t.closest('#rk819Close'))) { try { if (window.__rk860 && window.__rk860.docBack && typeof window.__rk860.docBack.smart === 'function') { window.__rk860.docBack.smart(); } else if ((R.visPage || 0) > 0) { window.__rk860bFeeTab = false; T().dsSetPage(0, { silent: true }); } else T().dsBack(); } catch (e0) {} return; }
      if ((b = t.closest('#rk819ZoomBtn'))) { R.zoom = R.zoom >= 120 ? 100 : R.zoom + 10; var host = document.getElementById('rk819Host'); if (host) host.style.fontSize = (R.zoom === 100 ? '' : (R.zoom + '%')); b.textContent = R.zoom + '%'; return; }
      if ((b = t.closest('[data-r819tab]'))) {
        var _tv = b.getAttribute('data-r819tab');
        /* v940 (9번) — 1 동의서 → 2 요금표 → 3 계산서 탭 전환마다 뒤로가기 겹을 1개씩 쌓는다(LIFO: 뒤로가기 1번 = 직전 탭) */
        var _st = S() || {}; var _curFee = !!window.__rk860bFeeTab; var _curPage = Number(_st.page);
        var _isFeeTab = (_tv === 'fee');
        var _is0 = (Number(_tv) === 0);
        var _isSame = _isFeeTab ? (_curFee && _curPage === 1) : (_is0 ? (_curPage === 0 && !_curFee) : (_curPage === 1 && !_curFee));
        if (_isSame) { if (_isFeeTab) onPage(1); return; }
        var _snap = { fee: _curFee, page: _curPage };
        var _applyTab = function (fee, page) {
          if (fee) { window.__rk860bFeeTab = true; try { T().dsSetPage(1, { silent: true }); } catch (eTb0) {} onPage(1); return; }
          window.__rk860bFeeTab = false; try { T().dsSetPage(page === 0 ? 0 : 1, { silent: true }); } catch (eTb1) {} onPage(page === 0 ? 0 : 1);
        };
        if (_isFeeTab) { _applyTab(true, 1); stackPush('dstab:fee:' + Date.now(), function () { _applyTab(_snap.fee, _snap.page); }); return; }
        if (_is0) { _applyTab(false, 0); stackPush('dstab:0:' + Date.now(), function () { _applyTab(_snap.fee, _snap.page); }); return; }
        _applyTab(false, 1); stackPush('dstab:1:' + Date.now(), function () { _applyTab(_snap.fee, _snap.page); });
        return;
      }
      if ((b = t.closest('#rk819LookupBtn'))) { openLookup({}); return; }
      if ((b = t.closest('[data-r819goto]'))) { T().dsSetPage(Number(b.getAttribute('data-r819goto'))); return; }
      if ((b = t.closest('.r819-acc > .acc-h'))) { toggleAcc(b); return; }
      if ((b = t.closest('[data-r819pick]'))) { openPick(b.getAttribute('data-r819pick')); return; }
      if ((b = t.closest('.r819-big > .bh'))) { openBig(b.closest('.r819-big').getAttribute('data-r819big')); return; }
      if ((b = t.closest('[data-r819seg]'))) { T().dsSelectSeg(Number(b.getAttribute('data-r819seg'))); flash('f-tow'); return; }
      if ((b = t.closest('[data-r819km]'))) { T().dsStepKm(Number(b.getAttribute('data-r819km'))); flash('f-tow'); return; }
      if ((b = t.closest('[data-r819sur]'))) { var k = b.getAttribute('data-r819sur'); var d1 = S(); if (k === 'load30' && (d1.sur.haz || d1.sur.exp || d1.sur.rad)) { ['haz', 'exp', 'rad'].forEach(function (x) { d1.sur[x] = false; }); d1.sur.load30 = true; toast('위험물 ↔ 12t 30% 적재는 중복 적용되지 않아 위험물을 해제했어요'); sync(); } else if ((k === 'haz' || k === 'exp' || k === 'rad') && d1.sur.load30) { d1.sur.load30 = false; T().dsToggleSur(k); toast('위험물 ↔ 12t 30% 적재는 중복 적용되지 않아 30% 적재를 해제했어요'); } else T().dsToggleSur(k); flash('f-sur'); return; }
      if ((b = t.closest('[data-r819body]'))) {
        var lb = b.getAttribute('data-r819body'); var d2 = S(); var arr = d2.bodyItems || (d2.bodyItems = []);
        var ix = arr.indexOf(lb);
        if (ix >= 0) { arr.splice(ix, 1); d2.bodyOn = arr.length > 0 || !!String(d2.bodyMemo || '').trim(); }
        else { arr.push(lb); d2.bodyOn = true; }
        if (!d2.bodyCount) d2.bodyCount = 1;   /* v832 — 세부 작업을 여러 개 골라도 건수는 1건 기본 */
        d2.bodyMemo = arr.join(' · ');
        sync(); flash('f-body'); return;
      }
      if ((b = t.closest('[data-r819bcnt]'))) {
        var dbc = S(); var dbdir = Number(b.getAttribute('data-r819bcnt')) || 0;
        var dbcur = Math.max(1, Math.min(99, Number(dbc.bodyCount) || 1));
        dbc.bodyCount = Math.max(1, Math.min(99, dbcur + dbdir));
        if (!dbc.bodyOn && !((dbc.bodyItems || []).length)) dbc.bodyOn = true;
        sync(); flash('f-body'); return;
      }
      if ((b = t.closest('[data-r819etc]'))) { var nmE = b.getAttribute('data-r819etc'); if (typeof T().dsAddExtra === 'function') { T().dsAddExtra('etc', nmE, 0); flash('f-etc'); } return; }
      if ((b = t.closest('[data-r819etcadd]'))) { if (typeof T().dsAddExtra === 'function') { T().dsAddExtra('etc', '', 0); flash('f-etc'); } return; }
      if ((b = t.closest('[data-r819etcdel]'))) { var didE = Number(b.getAttribute('data-r819etcdel')); if (typeof T().dsDelExtra === 'function') { T().dsDelExtra(didE); flash('f-etc'); } return; }
      if ((b = t.closest('[data-r819qty]'))) { var pr = b.getAttribute('data-r819qty').split(':'); T().dsQtyStep(pr[0], Number(pr[1])); flash('f-crane'); return; }
      if ((b = t.closest('[data-r819ot]'))) {
        var dir = Number(b.getAttribute('data-r819ot')); var d3 = S();
        var nq = Math.max(0, Math.min(99, (Number(d3.craneOt.qty) || 0) + dir));
        if (d3.craneOt.blocked || (d3.seg === 0)) { toast('승용·12인승 이하 승합은 크레인 초과시간 불인정'); return; }
        if (nq <= 0) { d3.craneOt.on = false; d3.craneOt.qty = 0; } else { d3.craneOt.on = true; d3.craneOt.qty = nq; }
        sync(); flash('r819OtRow'); return;
      }
      if ((b = t.closest('[data-r819safety]'))) {
        var d4 = S(); var w2 = b.getAttribute('data-r819safety');
        if (w2 === 'flame') { if (!d4.safetyOn) d4.safetyOn = true; d4.safetyFlame = !d4.safetyFlame; } else { d4.safetyOn = !d4.safetyOn; if (!d4.safetyOn) d4.safetyFlame = false; }
        sync(); flash('f-safety'); return;
      }
      if ((b = t.closest('[data-r819trip]'))) {
        var d5 = S(); var ty = b.getAttribute('data-r819trip'); d5.tripType = (d5.tripType === ty) ? '' : ty;
        /* v832 — 회차비 ↔ 견인운임 상호 배타 */
        if (d5.tripType === '회차') { d5.sur.turn = true; d5.towOn = false; if (Number(d5.km) > 0) d5.km = 0; }
        if (d5.tripType && d5.tripType !== '회차') { d5.sur.turn = false; }
        if (d5.tripType === '견인(구난 없음)') { d5.crane.on = false; d5.crane.qty = 0; d5.craneOt.on = false; d5.craneOt.qty = 0; d5.winch.on = false; d5.winch.qty = 0; }
        if (d5.tripType === '구난(견인 없음)') { d5.towOn = false; }
        sync(); return;
      }
      if ((b = t.closest('#r819WorkerAdd'))) { addWorker(); return; }
      if ((b = t.closest('[data-r819wkdel]'))) { var d6 = S(); var i6 = Number(b.getAttribute('data-r819wkdel')); var wl = workerList(); wl.splice(i6, 1); d6.workerNames = wl; d6.worker = wl[0] || ''; sync(); return; }
      if ((b = t.closest('#r819ViaAdd'))) { var vi = document.getElementById('r819ViaNew'); var vv = vi ? String(vi.value || '').trim() : ''; if (!vv) { toast('경유지 주소를 입력해 주세요'); return; } var d7 = S(); d7.viaList = (d7.viaList || []).concat([vv]); d7.via = d7.viaList.join(' · '); if (vi) vi.value = ''; sync(); return; }
      if ((b = t.closest('[data-r819viadel]'))) { var d8 = S(); var i8 = Number(b.getAttribute('data-r819viadel')); d8.viaList.splice(i8, 1); d8.via = d8.viaList.join(' · '); sync(); return; }
      if ((b = t.closest('[data-r819cstate]'))) { var d9 = S(); var stv = b.getAttribute('data-r819cstate'); d9.craneState = (d9.craneState === stv) ? '' : stv; sync(); return; }
      if ((b = t.closest('[data-r819law]'))) { var ln = document.getElementById('r819LawNote'); if (ln) { ln.hidden = !ln.hidden; b.setAttribute('aria-expanded', ln.hidden ? 'false' : 'true'); b.textContent = ln.hidden ? '법령 예외 안내 ▾' : '법령 예외 안내 ▴'; } return; }
      if ((b = t.closest('#r819MyBiz'))) { var mine819 = savedOwnBiz819(); if (!mine819) { toast('아직 저장된 내 사업자 정보가 없어요 — 가입하기에서 사업자등록증을 찍어 저장해 주세요'); return; } var d10 = S(); d10.biz = mine819; persistBiz(); sync(); toast('내 사업자 정보를 불러왔어요'); return; }
      if ((b = t.closest('#rk819SaveBtn'))) { saveRecord(true); return; }
      if ((b = t.closest('#rk819ShareBtn'))) { shareCurrent(); return; }
      if ((b = t.closest('#rk819PrintBtn'))) { openPrint(); return; }
      if ((b = t.closest('[data-r819printclose]'))) { closePrint(); return; }
      if ((b = t.closest('[data-r819popt]'))) { R.printOpt = b.getAttribute('data-r819popt'); try { localStorage.setItem(K_PRINT, R.printOpt); } catch (e0) {} paintPrintOpt(); return; }
      if ((b = t.closest('#r819DoPrint'))) { closePrint(false); doPrint('invoice', R.printOpt); return; }
      if ((b = t.closest('[data-r819pickclose]'))) { closePick(); return; }
      if ((b = t.closest('[data-r819pkt]'))) { R.pick.target = b.getAttribute('data-r819pkt'); paintPick(); return; }
      if ((b = t.closest('[data-r819way]'))) {
        var way = b.getAttribute('data-r819way');
        if (way === 'type') { var tg = R.pick.target; closePick(); focusTargetField(tg); return; }
        if (way === 'hand') { var pw = document.getElementById('r819PadWrap'); if (pw) pw.hidden = false; padInit(); return; }
        var inp = document.getElementById(way === 'cam' ? 'r819PickCam' : 'r819PickGal'); if (inp) { R.pick.way = way; inp.value = ''; inp.click(); }
        return;
      }
      if ((b = t.closest('#r819PadClear'))) { if (PAD.cv) { var x = PAD.cv.getContext('2d'); x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, PAD.cv.width, PAD.cv.height); x.restore(); PAD.ink = false; } return; }
      if ((b = t.closest('#r819PadRec'))) { padRecognize(); return; }
      if ((b = t.closest('#rk819PhotoBtn'))) { var pi = document.getElementById('rk819PhotoInput'); if (pi) { pi.value = ''; pi.click(); } return; }
      if ((b = t.closest('#rk819RecBtn'))) { recToggle(); return; }
      if ((b = t.closest('#r819LkClose')) || (b = t.closest('#r819LkClose2'))) { closeLookup(); return; }
      if ((b = t.closest('#r819LkBack'))) { var det = document.getElementById('r819LkDetail'); if (det) det.classList.remove('on'); return; }
      if ((b = t.closest('#r819LkGo'))) { renderLookupList(); return; }
      if ((b = t.closest('[data-r819lk]'))) { showLookupDetail(b.getAttribute('data-r819lk')); return; }
      if ((b = t.closest('#r819LkLoad'))) { if (R.detailId) loadRecordToDocset(R.detailId); return; }
      if ((b = t.closest('#r819LkReprint'))) { var rec = null; quotesAll().forEach(function (r) { if (r.id === R.detailId) rec = r; }); if (rec) { var html = buildPrintHtml('invoice', R.printOpt, rec); try { window.__rk819PrintHtml = html; window.__talkDSPrintHtml = html; } catch (e1) {} doPrintFromHtml(html, R.printOpt); } return; }
      if ((b = t.closest('#r819LkShare'))) { shareRecord(R.detailId); return; }
    });
    wrap.addEventListener('keydown', function (e) {
      var t = e.target; if (!t) return;
      if (e.key === 'Enter' && t.id === 'r819WorkerNew') { e.preventDefault(); addWorker(); }
      if (e.key === 'Enter' && t.id === 'r819ViaAdd') { }
      if (e.key === 'Enter' && t.id === 'r819ViaNew') { e.preventDefault(); var ab = document.getElementById('r819ViaAdd'); if (ab) ab.click(); }
      if (e.key === 'Enter' && t.id === 'r819LkQ') { e.preventDefault(); renderLookupList(); }
      if (e.key === 'Enter' && t.id === 'r819Km') { e.preventDefault(); try { t.blur(); } catch (e0) {} }
    });
    var cam = document.getElementById('r819PickCam'), gal = document.getElementById('r819PickGal'), ph = document.getElementById('rk819PhotoInput');
    if (cam) cam.addEventListener('change', function () { pickPhotoSelected('cam', cam.files && cam.files[0]); closePick(); });
    if (gal) gal.addEventListener('change', function () { pickPhotoSelected('gal', gal.files && gal.files[0]); closePick(); });
    if (ph) ph.addEventListener('change', function () { addPhotos(ph.files); });
  }
  function doPrintFromHtml(html, opt) {
    if (!html) return null;
    try { window.__talkDSPrintHtml = html; window.__rk819PrintHtml = html; } catch (e0) {}
    R.lastPrint = { kind: 'invoice', opt: opt || 'calc', htmlLen: html.length, at: nowMs(), record: true };
    try { window.__talkDSPrint = R.lastPrint; } catch (e1) {}
    var w = null; try { w = window.open('', '_blank'); } catch (e2) {}
    if (w) { try { w.document.open(); w.document.write(html); w.document.close(); setTimeout(function () { try { w.focus(); w.print(); } catch (e3) {} }, 450); R.lastPrint.via = 'window'; } catch (e4) { w = null; } }
    toast(opt === 'combo' ? '합본 1장 인쇄 창을 열었어요' : 'A4 1장 인쇄 창을 열었어요');
    return R.lastPrint;
  }
  function addWorker() {
    var inp = document.getElementById('r819WorkerNew'); if (!inp) return;
    var nm = String(inp.value || '').replace(/\s+/g, ' ').trim();
    if (!nm) { toast('작업자 이름을 입력해 주세요'); return; }
    var d = S(); var wl = workerList();
    nm.split(/[,\s·/]+/).forEach(function (x) { x = x.trim(); if (x && wl.indexOf(x) < 0) wl.push(x); });
    d.workerNames = wl; d.worker = wl[0] || ''; inp.value = '';
    sync();
  }
  function addPhotos(files) {
    if (!files || !files.length) return;
    var d = S(); var arr = d.photos || (d.photos = []);
    var list = Array.prototype.slice.call(files).slice(0, 8);
    Promise.all(list.map(function (f) { return readFileToDataUrl(f, 720, 0.68); })).then(function (urls) {
      urls.forEach(function (u) { if (u) arr.push(u); });
      if (arr.length > 12) arr.length = 12;
      sync(); toast('현장 사진 ' + urls.filter(Boolean).length + '장 첨부');
    });
  }
  function shareCurrent() {
    var rec = saveRecord(false) || buildRecord(); if (!rec) return;
    shareRecord(rec.id);
  }

  /* ── 현장 동의 녹음 (MediaRecorder) ── */
  var REC = { mr: null, stream: null, chunks: [], t0: 0, timer: null };
  /* v824 (#165902·#165907·#165918) — 녹음 시작/정지 알림음(Web Audio 합성) · ● LIVE 녹음 중 + 경과 시간 · 펄스 */
  function recBeep(kind) { try { if (typeof window.rk824Beep === 'function') window.rk824Beep(kind); } catch (e0) {} }
  function recFmt(ms) { var t = Math.max(0, Math.round(ms / 1000)); return Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + (t % 60); }
  function recLive() {
    var row = document.getElementById('r819RecRow'), txt = document.getElementById('r819RecTxt');
    if (row) row.classList.add('is-live');
    if (txt) txt.textContent = '● LIVE 녹음 중 · ' + recFmt(nowMs() - (REC.t0 || nowMs())) + ' · 탭하면 멈춤';
  }
  function recSetLive(on) {
    var row = document.getElementById('r819RecRow');
    if (REC.timer) { clearInterval(REC.timer); REC.timer = null; }
    if (on) { recLive(); REC.timer = setInterval(function () { if (R.recording) recLive(); else { clearInterval(REC.timer); REC.timer = null; } }, 500); }
    else if (row) row.classList.remove('is-live');
    try { document.documentElement.classList.toggle('rk824-rec-live', !!on); } catch (e1) {}
  }
  function recToggle() {
    var d = S(); if (!d) return;
    if (R.recording) { recBeep('stop'); recSetLive(false); try { REC.mr && REC.mr.stop(); } catch (e0) {} return; }
    if (d.rec && d.rec.data) { playRec(d.rec.data); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') { toast('이 기기에서는 녹음을 지원하지 않아요'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
      REC.stream = s; REC.chunks = []; REC.t0 = nowMs();
      try { REC.mr = new MediaRecorder(s); } catch (e1) { toast('녹음을 시작하지 못했어요'); return; }
      REC.mr.ondataavailable = function (ev) { if (ev.data && ev.data.size) REC.chunks.push(ev.data); };
      REC.mr.onstop = function () {
        var sec = Math.max(1, Math.round((nowMs() - REC.t0) / 1000));
        var blob = new Blob(REC.chunks, { type: (REC.mr && REC.mr.mimeType) || 'audio/webm' });
        var fr = new FileReader(); fr.onload = function () { d.rec = { dur: sec, at: stamp(), data: String(fr.result || '') }; R.recording = false; recSetLive(false); sync(); toast('현장 동의 녹음 완료 · 00:' + pad2(sec)); };
        fr.readAsDataURL(blob);
        try { s.getTracks().forEach(function (t) { t.stop(); }); } catch (e2) {}
      };
      recBeep('start'); REC.mr.start(); R.recording = true; recSetLive(true); paint(); toast('현장 동의 녹음을 시작했어요 — 차주 목소리로 차량번호·금액·목적지를 말씀해 주세요');
    })['catch'](function () { toast('마이크 권한이 필요해요 — 허용 후 다시 눌러 주세요'); });
  }
  function playRec(data) {
    try { var a = new Audio(data); a.play(); } catch (e0) { toast('녹음을 재생할 수 없어요'); }
  }

  /* ══ ENSURE ════════════════════════════════════════════════════════════ */
  function ensure() {
    if (!T() || !S()) return false;
    ensureFields();
    var wrap = document.getElementById('dsWrap'); if (!wrap) return false;
    if (!R.mounted) {
      if (!wrap.classList.contains('rk819-on')) wrap.classList.add('rk819-on');
      /* 옛 1/3 동의서 종이(중복 id) 비우기 */
      var cp = document.getElementById('dsConsentPaper'); if (cp) cp.innerHTML = '';
      buildTop(wrap); buildHost(wrap); buildBottom(wrap);
      bindEvents(wrap); observePage(wrap); observeRootView();
      if (S().bodyItems && S().bodyItems.length) S().bodyOn = true;
      R.mounted = true;
    }
    try { onPage(Number(wrap.getAttribute('data-dspage') || 0)); } catch (e0) {}
    try { if (R.applyRoot) R.applyRoot(); } catch (e2) {}
    paint();
    return true;
  }

  /* ══ 공개 API ══════════════════════════════════════════════════════════ */
  function state() {
    var d = S(); var c = C();
    return {
      version: VERSION, mounted: R.mounted, page: R.lastPage || 0, printOpt: R.printOpt, zoom: R.zoom,
      total: c ? c.total : 0, sub1: c ? c.sub1 : 0, sub2: c ? c.sub2 : 0,
      carNo: d ? d.carNo : '', workerNames: d ? workerList() : [], viaList: d ? viaList() : [],
      bodyItems: d ? (d.bodyItems || []) : [], extraChecks: d ? (d.extraChecks || []) : [], tripType: d ? d.tripType : '',
      photos: d ? (d.photos || []).length : 0, rec: d ? d.rec : null, hasInk: !!window.__talkDSInk,
      quotes: quotesAll().length, pick: R.pick, lookup: window.__rk819Lookup || null
    };
  }
  function setState(patch) {
    var d = S(); if (!d || !patch) return;
    Object.keys(patch).forEach(function (k) { d[k] = patch[k]; });
    if (patch.bodyItems) d.bodyOn = patch.bodyItems.length > 0;
    for (var i = 0; i < 4; i++) d.sur[i] = false;
    sync();
  }
  function applyCase(k) {
    k = k || {};
    var d = S(); ensureFields();
    d.seg = Number(k.seg != null ? k.seg : d.seg) || 0;
    d.km = Number(k.km != null ? k.km : d.km) || 0; d.towOn = d.km > 0;
    d.amtManual = false; d.amtManualVal = 0;
    if (k.carNo != null) d.carNo = k.carNo; if (k.carType != null) d.carType = k.carType;
    if (k.owner != null) d.owner = k.owner; if (k.place != null) d.place = k.place; if (k.truck != null) d.truck = k.truck;
    if (k.when) d.when = k.when;
    if (k.bodyItems) { d.bodyItems = k.bodyItems.slice(); d.bodyOn = d.bodyItems.length > 0; d.bodyMemo = d.bodyItems.join(' · '); } else if (k.bodyOn === false) { d.bodyItems = []; d.bodyOn = false; }
    if (k.bodyCount != null) d.bodyCount = Math.max(1, Math.min(99, Number(k.bodyCount) || 1));   /* v832 — 하체작업 건수 명시 선택(기본 1건) */
    if (k.extras != null && Object.prototype.toString.call(k.extras) === '[object Array]') {
      d.extras = k.extras.map(function (e, i) { return { id: 9000 + i, cat: e.cat || 'etc', name: e.name || '', amount: Math.max(0, Number(e.amount) || 0), receipt: e.receipt || '' }; });
    }
    if (k.sur) { d.sur = {}; k.sur.forEach(function (x) { d.sur[x] = true; }); }
    if (k.crane) { d.crane.on = (k.crane.qty || 0) > 0; d.crane.qty = k.crane.qty || 0; }
    if (k.craneOt) { d.craneOt.on = !!k.craneOt.on && (k.craneOt.qty || 0) > 0; d.craneOt.qty = k.craneOt.qty || 0; }
    if (k.winch) { d.winch.on = (k.winch.qty || 0) > 0; d.winch.qty = k.winch.qty || 0; }
    if (k.dolly) { d.dolly.on = (k.dolly.qty || 0) > 0; d.dolly.qty = k.dolly.qty || 0; }
    if (k.safety) { d.safetyOn = !!k.safety.on; d.safetyFlame = !!k.safety.flame; }
    if (k.workerNames) { d.workerNames = k.workerNames.slice(); d.worker = k.workerNames[0] || ''; }
    if (k.viaList) { d.viaList = k.viaList.slice(); d.via = d.viaList.join(' · '); }
    if (k.tripType != null) d.tripType = k.tripType;
    if (k.biz) d.biz = Object.assign({}, d.biz, k.biz);
    if (k.towFrom != null) d.towFrom = k.towFrom; if (k.towTo != null) d.towTo = k.towTo; if (k.towStart != null) d.towStart = k.towStart; if (k.towEnd != null) d.towEnd = k.towEnd;
    if (k.insCo != null) d.insCo = k.insCo; if (k.insNo != null) d.insNo = k.insNo; if (k.ownerTel != null) d.ownerTel = k.ownerTel;
    if (k.extraChecks) d.extraChecks = k.extraChecks.slice();
    if (k.photos) d.photos = k.photos.slice();
    if (k.rec !== undefined) d.rec = k.rec;
    if (k.sigAt != null) d.sigAt = k.sigAt;
    if (k.craneState != null) d.craneState = k.craneState;
    var c = sync();
    return c;
  }

  window.__rk819 = {
    version: VERSION, ensure: ensure, onSync: onSync, onPage: onPage, onSign: onSign, state: state, setState: setState, applyCase: applyCase,
    ownsDocset: function () { return R.mounted || true; },
    openPick: openPick, closePick: closePick, openPrint: openPrint, closePrint: closePrint, doPrint: doPrint, printNow: printNow,
    buildPrintHtml: buildPrintHtml, preview: preview, saveRecord: saveRecord, quotes: quotesAll,
    openLookup: openLookup, closeLookup: closeLookup, showLookupDetail: showLookupDetail, loadRecordToDocset: loadRecordToDocset,
    paint: paint, fitPaper: fitPaper, openBig: openBig, addWorker: addWorker, EXTRA7: EXTRA7, BODY_ITEMS: BODY_ITEMS, TRIP_TYPES: TRIP_TYPES,
    setRec: function (r) { var d = S(); d.rec = r ? { dur: Number(r.dur) || 0, at: r.at || stamp(), data: r.data || '' } : null; sync(); },
    setSigAt: function (v) { var d = S(); d.sigAt = v || stamp(); sync(); }
  };
  try { window.__talk.openQuoteLookup = function (opts) { return openLookup(opts || {}); }; window.__talk.rk819Quotes = quotesAll; } catch (e0) {}
  try { window.__rk819Boot = nowMs(); } catch (e1) {}
  /* talk.html 로드 직후가 아니라 docset 이 열릴 때 ensure 가 불린다(dsOnOpen 훅). */
  function boot() { try { if (T() && S() && document.getElementById('dsWrap') && (T().state.view === 'docset')) ensure(); } catch (e0) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 600); });
  else setTimeout(boot, 600);
})();
