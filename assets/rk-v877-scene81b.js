/*! rk-v877-scene81b.js — 81b 현장 원스톱 풀세트 (로컬 미리보기 전용 · 커밋·배포 금지)
   ──────────────────────────────────────────────────────────────────────────
   ① 사진 4갈래 자동 분류: 일반 사진 / 정상 차량 / 구난·빵구·정비(사고·구난·견인 · 빵구·정비) / 사업자·서류
      - 81번 사건 보관함(#rk876AlbumScroll) 최상단에 «사진 유형» 자동 분류 배지 + 1탭 전환 칩 4개 주입
      - 일반 사진: 보관·메모·질문 답변만(동의서·견적서 버튼 자동 노출 안 함)
      - 정상 차량: 렉카/견인 편향 없이 중립 안내 칩 8종
        차종·연식 / 차량가액(시세) / 부품 정보 / 전기계통·배선 / 윙유압·특장업체 /
        서비스센터·정비소·검사소 / 폐차·조기폐차 / 직접 질문   (작은 «모의 안내» 배지)
      - 구난·빵구·정비: 기존 81번 동의서·파손 면책·서명 흐름 + [별첨 내역표 PNG] · [정식 견적서·청구서 PNG]
      - 사업자·서류: 사업자등록증 자동 추출 패널(법인/상호·등록번호·대표자·소재지·업태/종목·담당자·
        세금계산서 메일·전화, «주민등록번호 자동 제외» 배지) → [견적서·청구서 PNG 생성] 직결
   ② 동적 별첨 내역표 PNG (900×1140): 프리셋 대형·위험물 구난 / 출장 빵구 / 출장 정비 / 직접 구성
      · 행 추가·삭제·즉시 수정 → 공급가액·부가세(10%)·총액 실시간 검산 → PNG 미리보기 · 이미지 저장
   ③ 동명이인·복수 사업자 1탭 확인 카드: 공급자/수신자 후보가 2곳 이상(김태중 (가칭) 구미 / 동탄)이면
      단정하지 않고 [동명이인·복수 후보 확인] 모달을 먼저 띄워 1탭 확정
   ④ 사업자등록증 → 정식 견적서·청구서 PNG (960×1340): 공급자(발행)·공급받는자(수신) 2단 박스 ·
      세금계산서 이메일 · 차량번호 · 동적 품목표 · 공급가액 · 부가세(10%) · 총 청구 금액(VAT 포함) · 유의사항
      «주민등록번호 0건» 배지 (실제 개인번호·주민등록번호 하드코딩 0건 — 전부 가짜 placeholder)
   · rk-v876-scene81 파일은 무수정. 이 파일은 #rk876Root 오버레이에 얹는 확장 레이어입니다.
   · 검증 API: window.__rk877 = { version, state(), openAnnex(), openInvoice(), genAnnex(), setPreset(p),
       addRow(), delRow(i), setRow(i,patch), setPhotoType(t), pickCandidate(id), openPicker(kind),
       closePicker(), back(), ... }
   ────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk877 && window.__rk877.version === '877') return;

  var VERSION = '877';
  var ANNEX_NOTICE = '위 세부 항목 금액은 합의 총액 기준 예시 배분이며 협의 수정 가능합니다.';
  var PNG_FONT = '"Noto Sans KR", Pretendard, sans-serif';

  var TYPE_LABEL = { general: '일반 사진', normal: '정상 차량', accident: '사고·구난·견인', repair: '빵구·정비', docs: '사업자·서류' };
  var MAIN_CHIPS = [
    { key: 'general', label: '일반 사진' },
    { key: 'normal', label: '정상 차량' },
    { key: 'accident', label: '구난·빵구·정비' },
    { key: 'docs', label: '사업자·서류' }
  ];
  var NEUTRAL_CHIPS = [
    { key: 'spec', label: '차종·연식' },
    { key: 'value', label: '차량가액(시세)' },
    { key: 'parts', label: '부품 정보' },
    { key: 'elec', label: '전기계통·배선' },
    { key: 'wing', label: '윙유압·특장업체' },
    { key: 'shop', label: '서비스센터·정비소·검사소' },
    { key: 'scrap', label: '폐차·조기폐차' },
    { key: 'ask', label: '직접 질문' }
  ];
  var NEUTRAL_ANSWERS = {
    spec: '차종·연식 안내: 등록증의 차명·연식·형식과 차대번호(VIN)로 확인하는 것이 가장 정확해요. 사진만으로는 세대·트림 구분이 어려울 수 있어요.',
    value: '차량가액(시세) 안내: 연식·주행거리·사고 이력에 따라 시세가 달라져요. 실시간 시세 조회는 정식 데이터 연결 후 제공돼요.',
    parts: '부품 정보 안내: 부품 번호·가격·호환 여부는 차대번호(VIN) 기준으로 확인해요. 사진의 부품은 모양이 비슷해도 규격이 다를 수 있어요.',
    elec: '전기계통·배선 안내: 배터리·퓨즈·경고등 점등, 배선 단선·접촉불량을 순서대로 점검해요. ⚠ 배선에서 탄내·연기·스파크가 나면 즉시 시동(전원)을 끄고 안전거리를 확보하세요. 임의 합선·개조는 금물이에요.',
    wing: '윙유압·특장업체 안내: 윙바디 유압실린더·호스 누유, 파워게이트 작동 불량, 냉동·보냉 성능 저하는 윙유압·특장 전문 수리업체에서 점검해요. 가까운 특장 수리업체 위치를 안내해 드려요.',
    shop: '서비스센터·정비소·검사소 안내: 가까운 서비스센터·정비소·검사소의 위치와 운영시간을 안내해요. 정기검사·종합검사소도 함께 찾아드려요.',
    scrap: '폐차·조기폐차 안내: 지원금·대상 조건·가까운 폐차장을 안내해요. 조기폐차는 차량 연식·배출가스 등급·지역 예산에 따라 조건이 달라져요.'
  };

  var PRESETS = {
    hazmat: {
      label: '대형·위험물 구난',
      note: '대형차·위험물 구난처럼 표준 구난표에 없는 항목도 현장 상황에 맞춰 동적으로 구성해요.',
      items: [
        { name: '크레인·구난장비 2대', spec: '25톤 · 윈치 포함 · 4시간', amount: 3600000 },
        { name: '구난장비 초과 1대', spec: '크레인 1대 추가', amount: 900000 },
        { name: '윈치 작업', spec: '기준 40%', amount: 1200000 },
        { name: '기능인력', spec: '1명 · 4시간', amount: 400000 },
        { name: '위험물 안전관리', spec: 'UN 표찰 · 방호', amount: 600000 },
        { name: '야간 할증', spec: '20%', amount: 400000 }
      ]
    },
    flat: {
      label: '출장 빵구',
      note: '출장 기본 15만~20만 원 기준이에요. 타이어 규격과 위치를 직접 입력하면 내역에 반영돼요.',
      tire: true,
      items: [
        { name: '출장 기본', spec: '15만~20만 원 기준 · 이동 포함', amount: 180000 },
        { name: '타이어 펑크 수리·교체', spec: '규격 225/65R17 · 위치 앞왼쪽', amount: 90000 },
        { name: '타이어 신품 공급(선택)', spec: '규격 225/65R17', amount: 150000 },
        { name: '야간·휴일 할증', spec: '20%', amount: 54000 }
      ]
    },
    repair: {
      label: '출장 정비',
      note: '부품·공임·출장비·할증을 직접 입력해 현장 작업에 맞게 구성해요.',
      items: [
        { name: '부품', spec: '예: 브레이크 패드', amount: 120000 },
        { name: '공임', spec: '정비 작업', amount: 100000 },
        { name: '출장비', spec: '이동거리 기준', amount: 80000 },
        { name: '할증', spec: '야간·휴일', amount: 40000 }
      ]
    },
    custom: {
      label: '직접 구성',
      note: '항목을 자유롭게 추가·삭제해 내역표를 직접 만들어요.',
      items: [
        { name: '항목 1', spec: '', amount: 0 },
        { name: '항목 2', spec: '', amount: 0 }
      ]
    }
  };
  var PRESET_ORDER = ['hazmat', 'flat', 'repair', 'custom'];

  var BIZ_LABELS = { corp: '법인/상호', regNo: '사업자등록번호', ceo: '대표자', addr: '소재지', biz: '업태/종목', manager: '담당자', email: '세금계산서 메일', phone: '전화' };
  var BIZ_FIELDS = ['corp', 'regNo', 'ceo', 'addr', 'biz', 'manager', 'email', 'phone'];
  var MOCK_RECIPIENT = {
    corp: '(주)렉카연대', regNo: '000-00-00000', ceo: '레키친구', addr: '서울특별시 강남구 테헤란로 100',
    biz: '운수업 / 견인·구난', manager: '담당자', email: 'tax@example.com', phone: '010-0000-0000'
  };
  /* 동명이인·복수 후보 — 전부 가칭·가짜 placeholder(실제 개인정보 0건) */
  var CANDIDATES = [
    { id: 'cand_gumi', name: '레키친구', tag: '(가칭)', region: '강남', corp: '개인사업자', regNo: '000-00-00001', ceo: '레키친구', addr: '서울특별시 강남구 테헤란로 10', biz: '운송업 / 화물', manager: '레키친구', email: 'gangnam-tax@example.com', phone: '010-0000-0001' },
    { id: 'cand_dongtan', name: '레키친구', tag: '(가칭)', region: '서초', corp: '개인사업자', regNo: '000-00-00002', ceo: '레키친구', addr: '서울특별시 서초구 서초대로 20', biz: '운송업 / 화물', manager: '레키친구', email: 'seocho-tax@example.com', phone: '010-0000-0002' }
  ];

  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }
  function now() { return Date.now(); }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function qsel(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qall(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function fmtTs(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function digits(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }
  function money(n) { return (Number(n) || 0).toLocaleString('en-US'); }
  function pulse() { try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(8); } catch (e0) {} }
  function setText(i, t) { var e = id(i); if (e) e.textContent = t; }

  var S877 = {
    built: false, lastSig: '', curCaseId: '', type: '', autoType: '', renderedKey: '', panelType: '',
    byCase: {}, itemHint: {}, uploadQueue: [],
    annex: { preset: 'hazmat', touched: false, items: clone(PRESETS.hazmat.items), tireSpec: '225/65R17', tirePos: '앞왼쪽', pngDataUrl: '', meta: null },
    biz: { recipient: clone(MOCK_RECIPIENT), supplier: null, vehicleNo: '', extracted: false },
    inv: { pngDataUrl: '', meta: null },
    ov: { open: false, nav: [], view: '' },
    picker: { open: false, kind: 'supplier' },
    zoom: { annex: false, inv: false },
    toast: { text: '', at: 0, hidden: true }, toastTimer: 0,
    counts: { autoClassRuns: 0, typeChips: 0, neutralChips: 0, annexOpens: 0, invoiceOpens: 0, pickerOpens: 0, pickerPicks: 0, rowsAdded: 0, rowsDeleted: 0, annexPngs: 0, invoices: 0, histBacks: 0, qaAsks: 0, memoEdits: 0, ovCloses: 0, docEdits: 0 },
    lastAct: null
  };

  function setAct(type, extra) {
    var o = { type: type, at: now() };
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k];
    S877.lastAct = o;
  }
  function toast(msg) {
    var t = id('rk877Toast'); if (!t) return;
    t.textContent = String(msg || ''); t.hidden = false;
    S877.toast = { text: String(msg || ''), at: now(), hidden: false };
    clearTimeout(S877.toastTimer);
    S877.toastTimer = setTimeout(function () { if (t) t.hidden = true; S877.toast.hidden = true; }, 2600);
  }
  function rkState() { try { return (window.__rk876 && window.__rk876.state) ? window.__rk876.state() : null; } catch (e) { return null; } }
  function caseRec(cid) {
    if (!S877.byCase[cid]) S877.byCase[cid] = { manual: false, type: 'general', autoType: 'general', memo: '', q: '', askAns: '', nKey: '', nText: '', nq: '' };
    return S877.byCase[cid];
  }
  function curRec() { return S877.curCaseId ? caseRec(S877.curCaseId) : null; }
  /* v886 106 — % 할증 행 자동 계산: 비(非)할증 소계 × (pct/100), 사용자가 직접 금액을 입력했을 때만 수동 유지
     ※ '윈치 작업 · 기준 40%' 같은 참고 표기가 있는 일반 작업 행은 제외 —
       이름에 «할증»이 있는 행 또는 규격/수량이 «20%»처럼 할증률만 적힌 행만 할증 행으로 본다. */
  function pctOfItem(it) {
    if (!it) return null;
    var name = String(it.name || ''), spec = String(it.spec || '');
    var m = (name + ' ' + spec).match(/(\d+(?:\.\d+)?)\s*%/);
    if (!m) return null;
    var v = parseFloat(m[1]);
    if (!(v > 0) || v > 100) return null;
    var pureSpec = /^\s*\d+(?:\.\d+)?\s*%\s*$/.test(spec);
    if (!/할증/.test(name) && !pureSpec) return null;
    return v;
  }
  function isPctRow(it) { return pctOfItem(it) != null; }
  function annexRecalc() {
    var items = S877.annex.items; var base = 0, i, it, p;
    for (i = 0; i < items.length; i++) { it = items[i]; if (!isPctRow(it)) base += Number(digits(it.amount)) || 0; }
    for (i = 0; i < items.length; i++) {
      it = items[i]; p = pctOfItem(it);
      if (p != null && !it.manual) it.amount = Math.round(base * p / 100);
    }
    return base;
  }
  function annexCalc() {
    var base = annexRecalc();
    var supply = 0; var items = S877.annex.items;
    for (var i = 0; i < items.length; i++) supply += Number(digits(items[i].amount)) || 0;
    var vat = Math.round(supply * 0.1);
    return { supply: supply, vat: vat, total: supply + vat, pctBase: base };
  }
  function autoTagText(it) {
    var p = pctOfItem(it);
    if (p == null) return '';
    return it.manual ? '수동' : ('자동 ' + p + '%');
  }
  function syncAnnexAmountInputs(skip) {
    var rows = qall('#rk877Rows .rk877-row');
    for (var j = 0; j < rows.length; j++) {
      var it = S877.annex.items[j]; if (!it) continue;
      var isP = isPctRow(it);
      if (rows[j].className.indexOf('is-pct') < 0 && isP) rows[j].className += ' is-pct';
      else if (rows[j].className.indexOf('is-pct') >= 0 && !isP) rows[j].className = rows[j].className.replace(/\s*is-pct/g, '');
      var tag = rows[j].querySelector('.rk877-auto-tag');
      if (tag) {
        var tt = isP ? autoTagText(it) : '';
        if (tag.textContent !== tt) tag.textContent = tt;
        if (isP) tag.removeAttribute('hidden'); else tag.setAttribute('hidden', '');
        tag.className = 'rk877-auto-tag' + (it.manual ? ' is-manual' : '');
      }
      if (!isP) continue;
      var inp = rows[j].querySelector('.rk877-ri-amt');
      if (!inp || inp === skip || document.activeElement === inp) continue;
      var v = it.amount ? money(digits(it.amount)) : '';
      if (inp.value !== v) inp.value = v;
    }
  }

  /* ── 1. 자동 분류(로컬 모의 분류 — 파일명/모의 장면 기반) ─────────────────── */
  function classifyName(name) {
    var n = String(name || '');
    if (/사업자|등록증|세금계산|법인|명함|통장|계약서|서류|사업자등록/i.test(n)) return 'docs';
    if (/빵구|타이어|펑크|정비|부품|오일|브레이크|패드|와이퍼|배터리|수리/i.test(n)) return 'repair';
    if (/사고|구난|견인|전도|추락|파손|위험물|크레인|윈치|긴급출동/i.test(n)) return 'accident';
    if (/정상|주차|세차|신차|내차|내\s?차|중고/i.test(n)) return 'normal';
    return 'general';
  }
  function aggregateHints(hints) {
    var has = { docs: false, repair: false, accident: false, normal: false, general: false };
    for (var i = 0; i < hints.length; i++) if (hints[i] && has[hints[i]] === false) has[hints[i]] = true;
    if (has.docs) return 'docs';
    if (has.repair) return 'repair';
    if (has.accident) return 'accident';
    if (has.normal) return 'normal';
    return 'general';
  }
  function syncCases(s) {
    for (var i = 0; i < s.cases.length; i++) {
      var c = s.cases[i]; var rec = caseRec(c.id);
      var hints = [];
      for (var j = 0; j < c.items.length; j++) {
        var it = c.items[j];
        if (!S877.itemHint[it.id]) {
          if (it.uploaded) {
            var h = 'general';
            if (S877.uploadQueue.length) h = classifyName(S877.uploadQueue.shift().name);
            S877.itemHint[it.id] = h;
          } else {
            S877.itemHint[it.id] = 'accident'; /* 모의 카메라 장면 = 사고·구난 현장 */
          }
        }
        hints.push(S877.itemHint[it.id]);
      }
      var auto = aggregateHints(hints);
      if (rec.autoType !== auto) { rec.autoType = auto; S877.counts.autoClassRuns++; }
      if (!rec.manual) rec.type = auto;
    }
  }

  /* ── 2. 사건 보관함 최상단 «사진 유형» 블록 ───────────────────────────────── */
  function topHtml() {
    var h = '<div class="rk877-typecard">'
      + '<div class="rk877-typehd"><b>사진 유형</b><span class="rk877-autobadge" id="rk877AutoBadge">자동 분류 · 일반 사진</span></div>'
      + '<div class="rk877-chips" role="tablist" aria-label="사진 유형 4갈래 자동 분류">';
    for (var i = 0; i < MAIN_CHIPS.length; i++) h += '<button type="button" class="rk877-chip" role="tab" aria-selected="false" data-type="' + MAIN_CHIPS[i].key + '">' + esc(MAIN_CHIPS[i].label) + '</button>';
    h += '</div></div><div id="rk877Panel"></div>';
    return h;
  }

  function supplierBoxHtml() {
    var sp = S877.biz.supplier;
    if (!sp) return '<div class="rk877-supplier-empty">아직 공급자를 고르지 않았어요. 같은 이름 후보가 2곳(김태중 (가칭) 구미 / 동탄)이라, 단정하지 않고 1탭 확인 카드를 먼저 띄워요.</div>';
    return '<div class="rk877-supplier-sel" id="rk877SupplierSel">'
      + '<div class="rk877-supplier-nm"><b>' + esc(sp.name) + '</b> <em>' + esc(sp.tag || '') + '</em> <i>' + esc(sp.region) + '</i></div>'
      + '<div class="rk877-supplier-line">사업자등록번호 ' + esc(sp.regNo) + ' · ' + esc(sp.corp) + '</div>'
      + '<div class="rk877-supplier-line">' + esc(sp.addr) + '</div>'
      + '<div class="rk877-supplier-line">대표 ' + esc(sp.ceo) + ' · ' + esc(sp.email) + ' · ' + esc(sp.phone) + '</div>'
      + '</div>';
  }

  function panelHtml(rec, t) {
    if (t === 'general') {
      return '<div class="rk877-card rk877-general" id="rk877General">'
        + '<div class="rk877-cardhd"><b>일반 사진 보관</b><span class="rk877-soft">보관 · 메모 · 질문 답변</span></div>'
        + '<p class="rk877-note">일반 사진은 보관·메모·질문 답변만 해요. 동의서·견적서 절차를 자동으로 띄우지 않습니다.</p>'
        + '<label class="rk877-field-lb" for="rk877Memo">메모</label>'
        + '<textarea id="rk877Memo" class="rk877-memo" rows="2" placeholder="현장 메모를 적어 두세요">' + esc(rec.memo || '') + '</textarea>'
        + '<div class="rk877-qa"><input id="rk877Q" type="text" placeholder="사진에 대해 궁금한 점" value="' + esc(rec.q || '') + '" autocomplete="off"><button type="button" id="rk877Ask" class="rk877-askbtn">질문</button></div>'
        + '<div class="rk877-answer" id="rk877Answer"' + (rec.askAns ? '' : ' hidden') + '>' + esc(rec.askAns || '') + '</div>'
        + '</div>';
    }
    if (t === 'normal') {
      var h = '<div class="rk877-card rk877-normal" id="rk877Normal">'
        + '<div class="rk877-cardhd"><b>정상 차량 · 중립 안내</b><span class="rk877-mockbadge" id="rk877NeutralMock">모의 안내</span></div>'
        + '<p class="rk877-note">정상 차량 사진이에요. 필요한 정보를 골라서 확인해 보세요.</p>'
        + '<div class="rk877-nchips" role="group" aria-label="정상 차량 중립 안내 8종">';
      for (var i = 0; i < NEUTRAL_CHIPS.length; i++) h += '<button type="button" class="rk877-nchip' + (rec.nKey === NEUTRAL_CHIPS[i].key ? ' is-on' : '') + '" data-n="' + NEUTRAL_CHIPS[i].key + '">' + esc(NEUTRAL_CHIPS[i].label) + '</button>';
      h += '</div>'
        + '<div class="rk877-nanswer" id="rk877NAnswer"' + (rec.nKey && rec.nText ? '' : ' hidden') + '>' + esc(rec.nText || '') + '</div>'
        + '<div class="rk877-nask" id="rk877NAsk"' + (rec.nKey === 'ask' ? '' : ' hidden') + '><input id="rk877NQ" type="text" placeholder="차량에 대해 무엇이든 물어보세요" value="' + esc(rec.nq || '') + '" autocomplete="off"><button type="button" id="rk877NAskBtn" class="rk877-askbtn">질문</button></div>'
        + '</div>';
      return h;
    }
    if (t === 'accident' || t === 'repair') {
      return '<div class="rk877-card rk877-actpanel" id="rk877ActPanel">'
        + '<div class="rk877-cardhd"><b>현장 원스톱</b><span class="rk877-soft" id="rk877ActSub">' + (t === 'repair' ? '빵구·정비' : '사고·구난·견인') + '</span></div>'
        + '<div class="rk877-subseg" role="group" aria-label="작업 유형">'
        + '<button type="button" class="rk877-sub' + (t === 'accident' ? ' is-on' : '') + '" data-sub="accident" aria-pressed="' + (t === 'accident' ? 'true' : 'false') + '">사고·구난·견인</button>'
        + '<button type="button" class="rk877-sub' + (t === 'repair' ? ' is-on' : '') + '" data-sub="repair" aria-pressed="' + (t === 'repair' ? 'true' : 'false') + '">빵구·정비</button>'
        + '</div>'
        + '<div class="rk877-quickrow">'
        + '<button type="button" class="rk877-qbtn" id="rk877OpenAnnex">별첨 내역표 PNG</button>'
        + '<button type="button" class="rk877-qbtn rk877-qbtn-pri" id="rk877OpenInvoice">정식 견적서·청구서 PNG</button>'
        + '</div>'
        + '<p class="rk877-note">아래 [구난동의서 생성]으로 파손 면책·서명 동의서를 이어서 만들고, 별첨 내역표 PNG로 세부 항목을 붙여요.</p>'
        + '</div>';
    }
    /* docs */
    var r = S877.biz.recipient;
    var h2 = '<div class="rk877-card rk877-docs" id="rk877Docs">'
      + '<div class="rk877-cardhd"><b>사업자등록증 자동 추출</b><span class="rk877-mockbadge">모의 추출</span></div>'
      + '<div class="rk877-privacy-row"><span class="rk877-privacy" id="rk877PrivacyBadge">주민등록번호 자동 제외 · 0건</span></div>'
      + '<p class="rk877-note">사진에서 공급받는자(수신) 정보를 채웠어요. 모든 칸은 직접 수정할 수 있고, 주민등록번호는 추출·저장하지 않아요.</p>'
      + '<div class="rk877-fields">';
    for (var k = 0; k < BIZ_FIELDS.length; k++) {
      var f = BIZ_FIELDS[k];
      h2 += '<label class="rk877-fld' + ((f === 'corp' || f === 'addr') ? ' rk877-fld-wide' : '') + '" for="rk877BF_' + f + '"><span>' + esc(BIZ_LABELS[f]) + '</span><input id="rk877BF_' + f + '" data-bf="recipient.' + f + '" type="text" value="' + esc(r[f] || '') + '" autocomplete="off"></label>';
    }
    h2 += '</div>'
      + '<label class="rk877-fld rk877-fld-wide" for="rk877BVehicle"><span>차량번호 (청구 대상)</span><input id="rk877BVehicle" data-bf="vehicleNo" type="text" value="' + esc(S877.biz.vehicleNo || '') + '" placeholder="예: 12가3456" autocomplete="off"></label>'
      + '<div class="rk877-supplier">'
      + '<div class="rk877-subhd"><b>공급자(발행)</b><span class="rk877-soft" id="rk877SupplierState">' + (S877.biz.supplier ? '선택 완료' : '선택 필요 · 동명이인 후보 2곳') + '</span></div>'
      + '<div id="rk877SupplierBox">' + supplierBoxHtml() + '</div>'
      + '<div class="rk877-pickrow">'
      + '<button type="button" class="rk877-qbtn" id="rk877PickSupplier">공급자 선택 · 동명이인 후보 확인</button>'
      + '<button type="button" class="rk877-qbtn" id="rk877PickRecipient">수신자 후보 확인</button>'
      + '</div>'
      + '</div>'
      + '<button type="button" class="rk877-bigbtn" id="rk877GenInvoice">견적서·청구서 PNG 생성</button>'
      + '</div>';
    return h2;
  }

  function applyTypeUi(rec, force) {
    var root = id('rk876Root'); if (!root) return;
    var t = rec ? rec.type : 'general';
    root.classList.remove('rk877-t-general', 'rk877-t-normal', 'rk877-t-accident', 'rk877-t-repair', 'rk877-t-docs');
    root.classList.add('rk877-t-' + t);
    var badge = id('rk877AutoBadge');
    if (badge) badge.textContent = (rec && rec.manual ? '직접 선택 · ' : '자동 분류 · ') + (TYPE_LABEL[t] || '일반 사진');
    var chipKey = (t === 'accident' || t === 'repair') ? 'accident' : t;
    qall('#rk877Top .rk877-chip').forEach(function (b) {
      var on = b.getAttribute('data-type') === chipKey;
      b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var key = S877.curCaseId + ':' + t;
    if (force || S877.renderedKey !== key) {
      S877.renderedKey = key; S877.panelType = t;
      var panel = id('rk877Panel'); if (panel) panel.innerHTML = panelHtml(rec || { memo: '', q: '', askAns: '', nKey: '', nText: '', nq: '' }, t);
    }
  }

  /* ── 3. 상단 블록 이벤트 ──────────────────────────────────────────────────── */
  function onChipClick(key) {
    if (!S877.curCaseId) return;
    var rec = caseRec(S877.curCaseId);
    if (key === 'accident' && (rec.type === 'accident' || rec.type === 'repair')) {
      /* 이미 구난·빵구·정비 안이면 현재 하위 유형 유지 */
    } else rec.type = key;
    rec.manual = true; S877.type = rec.type; S877.autoType = rec.autoType;
    S877.counts.typeChips++; pulse();
    applyTypeUi(rec, true);
    setAct('type-chip', { type: key, result: rec.type });
  }
  function neutralClick(key) {
    var rec = curRec(); if (!rec) return;
    rec.nKey = key; S877.counts.neutralChips++;
    if (key === 'ask') { rec.nText = ''; }
    else rec.nText = NEUTRAL_ANSWERS[key] || '';
    qall('#rk877Top .rk877-nchip').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-n') === key); });
    var ans = id('rk877NAnswer'), ask = id('rk877NAsk');
    if (ans) { if (key === 'ask') { ans.hidden = true; ans.textContent = ''; } else { ans.hidden = false; ans.textContent = rec.nText; } }
    if (ask) ask.hidden = key !== 'ask';
    if (key === 'ask') { var q = id('rk877NQ'); if (q) { try { q.focus(); } catch (e0) {} } }
    else if (ans) { try { ans.scrollIntoView({ block: 'nearest' }); } catch (e1) {} }
    pulse(); setAct('neutral-chip', { key: key });
  }
  function neutralAsk() {
    var rec = curRec(); if (!rec) return;
    var q = id('rk877NQ'); var v = (q && q.value.trim()) || '';
    rec.nq = v; rec.nKey = 'ask';
    rec.nText = (v ? ('“' + v + '” — ') : '') + '모의 답변이에요. 정식 정보 연결 후 실제 정보로 안내해 드려요.';
    S877.counts.qaAsks++;
    qall('#rk877Top .rk877-nchip').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-n') === 'ask'); });
    var ans = id('rk877NAnswer'); if (ans) { ans.hidden = false; ans.textContent = rec.nText; }
    setAct('neutral-ask', { q: v });
  }
  function generalAsk() {
    var rec = curRec(); if (!rec) return;
    var q = id('rk877Q'); var v = (q && q.value.trim()) || '';
    rec.q = v;
    rec.askAns = (v ? ('“' + v + '” — ') : '') + '일반 사진 질문에 대한 모의 답변이에요. 사진을 보관해 두고 나중에 다시 물어봐도 돼요.';
    S877.counts.qaAsks++;
    var ans = id('rk877Answer'); if (ans) { ans.hidden = false; ans.textContent = rec.askAns; }
    setAct('general-ask', { q: v });
  }
  function onTopInput(e) {
    var t = e.target; if (!t) return;
    var rec = curRec();
    if (t.id === 'rk877Memo' && rec) { rec.memo = t.value; S877.counts.memoEdits++; setAct('memo', { len: t.value.length }); return; }
    if (t.id === 'rk877Q' && rec) { rec.q = t.value; return; }
    if (t.id === 'rk877NQ' && rec) { rec.nq = t.value; return; }
    var bf = t.getAttribute && t.getAttribute('data-bf');
    if (bf) {
      if (bf === 'vehicleNo') S877.biz.vehicleNo = t.value;
      else if (bf.indexOf('recipient.') === 0) { S877.biz.recipient[bf.slice(10)] = t.value; }
      S877.counts.docEdits++; setAct('doc-edit', { f: bf });
    }
  }
  function onTopClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var chip = t.closest('.rk877-chip'); if (chip) { e.preventDefault(); onChipClick(chip.getAttribute('data-type')); return; }
    var nc = t.closest('.rk877-nchip'); if (nc) { e.preventDefault(); neutralClick(nc.getAttribute('data-n')); return; }
    var sub = t.closest('.rk877-sub'); if (sub) {
      e.preventDefault();
      var rec = curRec(); if (!rec) return;
      rec.type = sub.getAttribute('data-sub') === 'repair' ? 'repair' : 'accident';
      rec.manual = true; S877.type = rec.type;
      applyTypeUi(rec, true); setAct('sub-type', { type: rec.type }); return;
    }
    if (t.closest('#rk877Ask')) { e.preventDefault(); generalAsk(); return; }
    if (t.closest('#rk877NAskBtn')) { e.preventDefault(); neutralAsk(); return; }
    if (t.closest('#rk877OpenAnnex')) { e.preventDefault(); openAnnex(); return; }
    if (t.closest('#rk877OpenInvoice')) { e.preventDefault(); openInvoice(); return; }
    if (t.closest('#rk877PickSupplier')) { e.preventDefault(); openPicker('supplier'); return; }
    if (t.closest('#rk877PickRecipient')) { e.preventDefault(); openPicker('recipient'); return; }
    if (t.closest('#rk877GenInvoice')) { e.preventDefault(); openInvoice(); return; }
  }

  /* ── 4. 별첨 내역표 편집·PNG ──────────────────────────────────────────────── */
  function ensureAnnexForType() {
    if (S877.annex.touched) return;
    var p = (S877.type === 'repair') ? 'repair' : 'hazmat';
    S877.annex.preset = p;
    S877.annex.items = clone(PRESETS[p].items);
  }
  function applyTireToItems() {
    var a = S877.annex; var spec = String(a.tireSpec || '').trim(); var pos = String(a.tirePos || '').trim();
    for (var i = 0; i < a.items.length; i++) {
      var it = a.items[i]; var nm = String(it.name || '');
      if (nm.indexOf('타이어 펑크') >= 0) it.spec = '규격 ' + (spec || '-') + ' · 위치 ' + (pos || '-');
      else if (nm.indexOf('타이어 신품') >= 0) it.spec = '규격 ' + (spec || '-');
    }
  }
  function renderAnnexEditor() {
    var a = S877.annex;
    var pv = id('rk877Presets');
    if (pv) {
      var h = '';
      for (var i = 0; i < PRESET_ORDER.length; i++) {
        var k = PRESET_ORDER[i];
        h += '<button type="button" class="rk877-preset' + (a.preset === k ? ' is-on' : '') + '" data-preset="' + k + '" aria-pressed="' + (a.preset === k ? 'true' : 'false') + '">' + esc(PRESETS[k].label) + '</button>';
      }
      pv.innerHTML = h;
    }
    setText('rk877PresetNote', PRESETS[a.preset].note);
    var tf = id('rk877TireFields'); if (tf) tf.hidden = a.preset !== 'flat';
    var ts = id('rk877TireSpec'), tp = id('rk877TirePos');
    if (ts) ts.value = a.tireSpec || '';
    if (tp) tp.value = a.tirePos || '';
    annexRecalc();
    renderAnnexRows();
    paintAnnexCalc();
  }
  function renderAnnexRows() {
    var host = id('rk877Rows'); if (!host) return;
    var a = S877.annex; var h = '';
    for (var i = 0; i < a.items.length; i++) {
      var it = a.items[i];
      var pct = isPctRow(it);
      h += '<div class="rk877-row' + (pct ? ' is-pct' : '') + '" data-i="' + i + '">'
        + '<span class="rk877-rowno">' + (i + 1) + '</span>'
        + '<div class="rk877-rowmain">'
        + '<input class="rk877-ri rk877-ri-name" data-f="name" type="text" placeholder="항목명" value="' + esc(it.name || '') + '" aria-label="항목명 ' + (i + 1) + '" autocomplete="off">'
        + '<input class="rk877-ri rk877-ri-spec" data-f="spec" type="text" placeholder="규격 / 수량" value="' + esc(it.spec || '') + '" aria-label="규격 수량 ' + (i + 1) + '" autocomplete="off">'
        + '</div>'
        + '<div class="rk877-rowamt"><em class="rk877-auto-tag' + (it.manual ? ' is-manual' : '') + '"' + (pct ? '' : ' hidden') + '>' + esc(autoTagText(it)) + '</em><input class="rk877-ri rk877-ri-amt" data-f="amount" inputmode="numeric" type="text" placeholder="0" value="' + (it.amount ? money(digits(it.amount)) : '') + '" aria-label="금액 ' + (i + 1) + '" autocomplete="off"><span>원</span></div>'
        + '<button type="button" class="rk877-ri-del" aria-label="항목 ' + (i + 1) + ' 삭제">삭제</button>'
        + '</div>';
    }
    if (!a.items.length) h = '<div class="rk877-empty">항목이 없어요. [＋ 항목 추가]로 시작해 보세요.</div>';
    host.innerHTML = h;
    setText('rk877RowCount', a.items.length + '개 항목');
  }
  function paintAnnexCalc() {
    var c = annexCalc();
    setText('rk877Supply', money(c.supply) + '원');
    setText('rk877Vat', money(c.vat) + '원');
    setText('rk877Total', money(c.total) + '원');
  }
  function setPreset(k) {
    if (!PRESETS[k]) return false;
    var a = S877.annex; a.preset = k; a.touched = true;
    a.items = clone(PRESETS[k].items);
    for (var i = 0; i < a.items.length; i++) delete a.items[i].manual;
    if (k === 'flat') { if (a.tireSpec && a.tirePos) applyTireToItems(); }
    renderAnnexEditor();
    setAct('preset', { preset: k });
    return k;
  }
  function addRow() {
    S877.annex.touched = true;
    S877.annex.items.push({ name: '', spec: '', amount: 0 });
    S877.counts.rowsAdded++;
    annexRecalc(); renderAnnexRows(); paintAnnexCalc(); setAct('row-add', { n: S877.annex.items.length });
    return S877.annex.items.length;
  }
  function delRow(i) {
    if (i < 0 || i >= S877.annex.items.length) return false;
    S877.annex.touched = true;
    S877.annex.items.splice(i, 1);
    S877.counts.rowsDeleted++;
    annexRecalc(); renderAnnexRows(); paintAnnexCalc(); setAct('row-del', { i: i });
    return true;
  }
  function setRow(i, patch) {
    var it = S877.annex.items[i]; if (!it || !patch) return false;
    S877.annex.touched = true;
    var hasLabel = Object.prototype.hasOwnProperty.call(patch, 'name') || Object.prototype.hasOwnProperty.call(patch, 'spec');
    for (var k in patch) if (Object.prototype.hasOwnProperty.call(patch, k)) {
      if (k === 'amount') {
        it.amount = Number(digits(patch[k])) || 0;
        if (isPctRow(it)) it.manual = it.amount > 0;
      } else it[k] = String(patch[k] == null ? '' : patch[k]);
    }
    if (hasLabel) it.manual = false;
    annexRecalc(); renderAnnexRows(); paintAnnexCalc();
    return true;
  }
  function onOverlayInput(e) {
    var t = e.target; if (!t || !t.classList) return;
    if (t.classList.contains('rk877-ri')) {
      var row = t.closest('.rk877-row'); if (!row) return;
      var i = Number(row.getAttribute('data-i')); var f = t.getAttribute('data-f'); var it = S877.annex.items[i]; if (!it) return;
      if (f === 'amount') {
        var d = digits(t.value); it.amount = d ? Number(d) : 0;
        if (isPctRow(it)) it.manual = !!d; /* 사용자가 직접 금액을 입력했을 때만 수동 유지, 비우면 자동 복귀 */
        var fmt = d ? money(Number(d)) : ''; if (t.value !== fmt) t.value = fmt;
        S877.annex.touched = true;
        annexRecalc();
        syncAnnexAmountInputs(t);
        paintAnnexCalc();
        return;
      }
      it[f] = t.value;
      if (f === 'name' || f === 'spec') it.manual = false; /* 할증율(%) 변경 → 자동 재계산 */
      S877.annex.touched = true;
      annexRecalc();
      syncAnnexAmountInputs(null);
      paintAnnexCalc();
      return;
    }
    if (t.id === 'rk877TireSpec' || t.id === 'rk877TirePos') {
      if (t.id === 'rk877TireSpec') S877.annex.tireSpec = t.value; else S877.annex.tirePos = t.value;
      S877.annex.touched = true;
      applyTireToItems();
      var rows = qall('#rk877Rows .rk877-row');
      for (var j = 0; j < rows.length; j++) {
        var it2 = S877.annex.items[j]; if (!it2) continue;
        var sp = rows[j].querySelector('.rk877-ri-spec');
        if (sp && document.activeElement !== sp) sp.value = it2.spec || '';
      }
      paintAnnexCalc();
    }
  }
  function onOverlayClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk877OvTopBack') || t.closest('#rk877OvBack')) { e.preventDefault(); requestOvBack(); return; }
    var p = t.closest('.rk877-preset'); if (p) { e.preventDefault(); setPreset(p.getAttribute('data-preset')); return; }
    if (t.closest('#rk877AddRow')) { e.preventDefault(); addRow(); return; }
    var del = t.closest('.rk877-ri-del'); if (del) {
      e.preventDefault();
      var rw = del.closest('.rk877-row'); if (rw) delRow(Number(rw.getAttribute('data-i')));
      return;
    }
    if (t.closest('#rk877GenAnnex')) { e.preventDefault(); genAnnex(); return; }
    if (t.closest('#rk877AnnexSave')) { e.preventDefault(); openAnnexSavePreview(); return; }
    if (t.closest('#rk877InvSave')) { e.preventDefault(); openInvoiceSavePreview(); return; }
    if (t.closest('#rk877AnnexEditBack') || t.closest('#rk877InvEditBack')) { e.preventDefault(); requestOvBack(); return; }
    var sc1 = t.closest('#rk877AnnexPngScroll'); if (sc1) { sc1.classList.toggle('is-zoom'); S877.zoom.annex = sc1.classList.contains('is-zoom'); setAct('annex-zoom', { zoom: S877.zoom.annex }); return; }
    var sc2 = t.closest('#rk877InvPngScroll'); if (sc2) { sc2.classList.toggle('is-zoom'); S877.zoom.inv = sc2.classList.contains('is-zoom'); setAct('inv-zoom', { zoom: S877.zoom.inv }); return; }
  }

  /* ── 5. 캔버스 그리기 도우미 ──────────────────────────────────────────────── */
  function rr(g, x, y, w, h, r) {
    g.beginPath();
    if (typeof g.roundRect === 'function') { g.roundRect(x, y, w, h, r); return; }
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function fitFont(g, text, maxW, size, weight, minSize) {
    var s = size; var min = minSize || 11;
    while (s > min) { g.font = (weight || 'bold') + ' ' + s + 'px ' + PNG_FONT; if (g.measureText(String(text == null ? '' : text)).width <= maxW) break; s -= 1; }
    g.font = (weight || 'bold') + ' ' + s + 'px ' + PNG_FONT;
    return s;
  }
  function drawFit(g, text, x, y, maxW, size, weight, minSize) { fitFont(g, text, maxW, size, weight, minSize); g.fillText(String(text == null ? '' : text), x, y); }
  function wrapLines(g, text, maxW) {
    var out = [], line = ''; var str = String(text == null ? '' : text);
    for (var i = 0; i < str.length; i++) {
      if (str[i] === '\n') { out.push(line); line = ''; continue; }
      var test = line + str[i];
      if (g.measureText(test).width > maxW && line) { out.push(line); line = str[i]; }
      else line = test;
    }
    if (line) out.push(line);
    return out;
  }

  function makeAnnexPng() {
    var a = S877.annex; var c = annexCalc();
    var s = rkState() || {}; var d = s.draft || {};
    var plate = S877.biz.vehicleNo || d.plate || '미확인';
    var client = d.client || '현장 고객';
    var ts = fmtTs(new Date());
    var W = 900, H = 1140;
    var oc = document.createElement('canvas'); oc.width = W; oc.height = H;
    var g = oc.getContext('2d');
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    /* 머리띠 */
    var gr = g.createLinearGradient(0, 0, W, 132); gr.addColorStop(0, '#074699'); gr.addColorStop(1, '#0b66d6');
    g.fillStyle = gr; g.fillRect(0, 0, W, 132);
    g.fillStyle = '#fff'; g.font = 'bold 44px ' + PNG_FONT; g.fillText('별 첨 내 역 표', 46, 68);
    g.font = '21px ' + PNG_FONT; g.fillStyle = 'rgba(255,255,255,.94)';
    drawFit(g, PRESETS[a.preset].label + ' · ' + plate + ' · ' + ts, 46, 108, W - 92, 21, 'normal', 13);
    g.textAlign = 'right'; g.fillStyle = 'rgba(255,255,255,.94)'; g.font = 'bold 20px ' + PNG_FONT; g.fillText('전국렉카연대', W - 46, 58);
    g.font = '16px ' + PNG_FONT; g.fillStyle = 'rgba(255,255,255,.86)'; g.fillText('합의 총액 기준 예시 배분', W - 46, 86);
    g.textAlign = 'left';
    /* 사건 정보 박스 */
    var iy = 150;
    g.fillStyle = '#f8fafc'; g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; rr(g, 42, iy, W - 84, 120, 16); g.fill(); g.stroke();
    var metaRows = [['차량번호', plate], ['상호 / 고객', client], ['작성일시', ts]];
    for (var i = 0; i < metaRows.length; i++) {
      var ry = iy + 32 + i * 32;
      g.fillStyle = '#475569'; g.font = 'bold 18px ' + PNG_FONT; g.fillText(metaRows[i][0], 66, ry);
      g.fillStyle = (i === 0) ? '#074699' : '#0f172a';
      drawFit(g, metaRows[i][1], 222, ry, W - 222 - 66, (i === 0) ? 24 : 19, 'bold', 13);
    }
    /* 표 */
    var tx0 = 42, tx1 = W - 42, ty = 290, hdrH = 52;
    var colNo = 92, colSpec = 498, colAmt = 664;
    g.fillStyle = '#eef6ff'; rr(g, tx0, ty, tx1 - tx0, hdrH, 12); g.fill();
    g.fillStyle = '#0b66d6'; g.font = 'bold 17px ' + PNG_FONT;
    g.textAlign = 'center'; g.fillText('No', (tx0 + colNo) / 2, ty + 33); g.textAlign = 'left';
    g.fillText('항목', colNo + 14, ty + 33); g.fillText('규격 / 수량', colSpec + 14, ty + 33);
    g.textAlign = 'right'; g.fillText('금액', tx1 - 16, ty + 33); g.textAlign = 'left';
    var items = a.items;
    var n = Math.max(1, items.length);
    var y0 = ty + hdrH;
    var rowH = Math.max(38, Math.min(76, Math.floor((820 - y0) / n)));
    g.textBaseline = 'middle';
    for (var j = 0; j < items.length; j++) {
      var it = items[j]; var yy = y0 + j * rowH; var cy = yy + rowH / 2;
      if (j % 2 === 1) { g.fillStyle = '#f8fbff'; g.fillRect(tx0, yy, tx1 - tx0, rowH); }
      g.strokeStyle = '#e2e8f0'; g.lineWidth = 1; g.beginPath(); g.moveTo(tx0, yy + rowH); g.lineTo(tx1, yy + rowH); g.stroke();
      g.fillStyle = '#0b66d6'; g.font = 'bold 18px ' + PNG_FONT; g.textAlign = 'center'; g.fillText(String(j + 1), (tx0 + colNo) / 2, cy + 1); g.textAlign = 'left';
      g.fillStyle = '#0f172a'; drawFit(g, it.name || '-', colNo + 14, cy + 1, colSpec - colNo - 26, Math.min(21, rowH - 20), 'bold', 11);
      g.fillStyle = '#526480'; drawFit(g, it.spec || '', colSpec + 14, cy + 1, colAmt - colSpec - 26, Math.min(17, rowH - 26), 'normal', 10);
      g.fillStyle = '#0f172a'; g.textAlign = 'right'; drawFit(g, money(digits(it.amount)) + '원', tx1 - 16, cy + 1, colAmt + 230 - tx1 + 40, Math.min(22, rowH - 20), 'bold', 11); g.textAlign = 'left';
    }
    g.textBaseline = 'alphabetic';
    var tblEnd = y0 + items.length * rowH;
    g.strokeStyle = '#cbd5e1'; g.lineWidth = 1.5; rr(g, tx0, ty, tx1 - tx0, tblEnd - ty, 12); g.stroke();
    /* 합계 박스 */
    var sy = 840;
    g.fillStyle = '#eef6ff'; g.strokeStyle = '#9dc6fb'; g.lineWidth = 2; rr(g, 42, sy, W - 84, 144, 16); g.fill(); g.stroke();
    g.fillStyle = '#334155'; g.font = 'bold 19px ' + PNG_FONT; g.fillText('공급가액', 70, sy + 38);
    g.fillStyle = '#0f172a'; g.font = 'bold 24px ' + PNG_FONT; g.textAlign = 'right'; g.fillText(money(c.supply) + '원', W - 70, sy + 38); g.textAlign = 'left';
    g.fillStyle = '#334155'; g.font = 'bold 19px ' + PNG_FONT; g.fillText('부가세 (10%)', 70, sy + 76);
    g.fillStyle = '#0f172a'; g.font = 'bold 24px ' + PNG_FONT; g.textAlign = 'right'; g.fillText(money(c.vat) + '원', W - 70, sy + 76); g.textAlign = 'left';
    g.strokeStyle = '#b9d4f0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(64, sy + 94); g.lineTo(W - 64, sy + 94); g.stroke();
    g.fillStyle = '#074699'; g.font = 'bold 22px ' + PNG_FONT; g.fillText('총액 (VAT 포함)', 70, sy + 128);
    g.font = 'bold 38px ' + PNG_FONT; g.textAlign = 'right'; g.fillText(money(c.total) + '원', W - 70, sy + 130); g.textAlign = 'left';
    /* 필수 안내 문구 */
    var ny = 1000;
    g.fillStyle = '#fff7ed'; g.strokeStyle = '#fdba74'; g.lineWidth = 2; rr(g, 42, ny, W - 84, 92, 14); g.fill(); g.stroke();
    g.fillStyle = '#9a3412'; g.font = 'bold 20px ' + PNG_FONT;
    var lines = wrapLines(g, ANNEX_NOTICE, W - 42 - 66 - 24);
    if (lines.length <= 1) g.fillText(lines[0] || ANNEX_NOTICE, 66, ny + 55);
    else { for (var li = 0; li < lines.length && li < 2; li++) g.fillText(lines[li], 66, ny + 38 + li * 28); }
    /* 꼬리말 */
    g.fillStyle = '#94a3b8'; g.font = '15px ' + PNG_FONT; g.fillText('전국렉카연대 · 1599-4984 · 현장 원스톱', 46, H - 22);

    var meta = {
      title: '별첨 내역표', w: W, h: H, preset: a.preset, presetLabel: PRESETS[a.preset].label, plate: plate, client: client, ts: ts,
      items: clone(items), supply: c.supply, vat: c.vat, total: c.total, notice: ANNEX_NOTICE,
      tireSpec: a.tireSpec || '', tirePos: a.tirePos || '',
      sections: ['header', 'info', 'table', 'totals', 'notice', 'footer']
    };
    return { dataUrl: oc.toDataURL('image/png'), meta: meta };
  }

  function makeInvoicePng() {
    var a = S877.annex; var c = annexCalc();
    var s = rkState() || {}; var d = s.draft || {};
    var r = S877.biz.recipient; var sp = S877.biz.supplier || {};
    var plate = S877.biz.vehicleNo || d.plate || '미확인';
    var ts = fmtTs(new Date());
    var items = [];
    for (var i = 0; i < a.items.length; i++) {
      var it = a.items[i];
      if (String(it.name || '').trim() !== '' && (Number(digits(it.amount)) || 0) > 0) items.push({ name: it.name, spec: it.spec || '', amount: Number(digits(it.amount)) || 0 });
    }
    if (!items.length) items.push({ name: '(항목 없음)', spec: '', amount: 0 });
    var W = 960, H = 1340;
    var oc = document.createElement('canvas'); oc.width = W; oc.height = H;
    var g = oc.getContext('2d');
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    /* 머리띠 */
    var gr = g.createLinearGradient(0, 0, W, 132); gr.addColorStop(0, '#074699'); gr.addColorStop(1, '#0b66d6');
    g.fillStyle = gr; g.fillRect(0, 0, W, 132);
    g.fillStyle = '#fff'; g.font = 'bold 44px ' + PNG_FONT; g.fillText('견적서 · 청구서', 46, 72);
    g.font = '20px ' + PNG_FONT; g.fillStyle = 'rgba(255,255,255,.94)';
    drawFit(g, '공급자 발행용 · 작성일시 ' + ts, 46, 110, W - 340, 20, 'normal', 13);
    /* 주민등록번호 0건 배지 */
    var pillW = 186, pillH = 36, pillX = W - 46 - pillW, pillY = 26;
    g.fillStyle = 'rgba(255,255,255,.16)'; g.strokeStyle = 'rgba(255,255,255,.62)'; g.lineWidth = 1.5; rr(g, pillX, pillY, pillW, pillH, 18); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.font = 'bold 17px ' + PNG_FONT; g.textAlign = 'center'; g.fillText('주민등록번호 0건', pillX + pillW / 2, pillY + 24); g.textAlign = 'left';
    g.textAlign = 'right'; g.font = 'bold 18px ' + PNG_FONT; g.fillStyle = 'rgba(255,255,255,.92)'; g.fillText('전국렉카연대', W - 46, 98); g.textAlign = 'left';

    /* 공급자 · 공급받는자 2단 박스 */
    var bx = [42, 487], bw = 431, by = 150, bh = 302;
    var supName = (String(sp.name || '') + ' ' + String(sp.tag || '') + ' ' + String(sp.region || '')).replace(/\s+/g, ' ').trim();
    var supRows = [
      ['상호', supName || '-'],
      ['사업자등록번호', sp.regNo || '-'],
      ['대표자', sp.ceo || '-'],
      ['소재지', sp.addr || '-'],
      ['업태·종목', sp.biz || '-'],
      ['담당자·연락처', [sp.manager || '', sp.phone || ''].filter(Boolean).join(' · ') || '-'],
      ['세금계산서 메일', sp.email || '-']
    ];
    var rcRows = [
      ['상호', r.corp || '-'],
      ['사업자등록번호', r.regNo || '-'],
      ['대표자', r.ceo || '-'],
      ['소재지', r.addr || '-'],
      ['업태·종목', r.biz || '-'],
      ['담당자·연락처', [r.manager || '', r.phone || ''].filter(Boolean).join(' · ') || '-'],
      ['세금계산서 메일', r.email || '-']
    ];
    var boxes = [{ x: bx[0], title: '공급자 (발행)', rows: supRows }, { x: bx[1], title: '공급받는자 (수신)', rows: rcRows }];
    for (var b = 0; b < boxes.length; b++) {
      var box = boxes[b];
      g.fillStyle = '#f8fafc'; g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; rr(g, box.x, by, bw, bh, 16); g.fill(); g.stroke();
      g.fillStyle = '#eef6ff'; rr(g, box.x, by, bw, 44, 16); g.fill(); g.fillRect(box.x, by + 24, bw, 20);
      g.strokeStyle = '#cbd5e1'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(box.x, by + 44); g.lineTo(box.x + bw, by + 44); g.stroke();
      g.fillStyle = '#074699'; g.font = 'bold 20px ' + PNG_FONT; g.fillText(box.title, box.x + 18, by + 30);
      for (var rr2 = 0; rr2 < box.rows.length; rr2++) {
        var ry = by + 76 + rr2 * 32;
        g.fillStyle = '#64748b'; g.font = 'bold 13px ' + PNG_FONT; drawFit(g, box.rows[rr2][0], box.x + 18, ry, 100, 13, 'bold', 10);
        g.fillStyle = (rr2 === 0) ? '#074699' : '#0f172a';
        drawFit(g, box.rows[rr2][1], box.x + 126, ry, bw - 126 - 14, (rr2 === 0) ? 18 : 15.5, 'bold', 10.5);
      }
    }
    /* 메타 바 */
    g.fillStyle = '#eef6ff'; g.strokeStyle = '#9dc6fb'; g.lineWidth = 1.5; rr(g, 42, 464, W - 84, 42, 12); g.fill(); g.stroke();
    g.fillStyle = '#334155'; g.font = 'bold 16px ' + PNG_FONT; g.fillText('작성일시  ' + ts, 62, 492);
    g.fillStyle = '#074699'; g.font = 'bold 20px ' + PNG_FONT; g.textAlign = 'right'; g.fillText('차량번호  ' + plate, W - 62, 493); g.textAlign = 'left';
    /* 품목 표 */
    var tx0 = 42, tx1 = W - 42, ty = 520, hdrH = 48;
    var colNo = 88, colSpec = 468, colAmt = 686;
    g.fillStyle = '#eef6ff'; rr(g, tx0, ty, tx1 - tx0, hdrH, 12); g.fill();
    g.fillStyle = '#0b66d6'; g.font = 'bold 16px ' + PNG_FONT;
    g.textAlign = 'center'; g.fillText('No', (tx0 + colNo) / 2, ty + 31); g.textAlign = 'left';
    g.fillText('항목', colNo + 14, ty + 31); g.fillText('규격 / 수량', colSpec + 14, ty + 31);
    g.textAlign = 'right'; g.fillText('금액', tx1 - 16, ty + 31); g.textAlign = 'left';
    var n = Math.max(1, items.length);
    var y0 = ty + hdrH;
    var rowH = Math.max(38, Math.min(58, Math.floor((986 - y0) / n)));
    g.textBaseline = 'middle';
    for (var j = 0; j < items.length; j++) {
      var it2 = items[j]; var yy = y0 + j * rowH; var cy = yy + rowH / 2;
      if (j % 2 === 1) { g.fillStyle = '#f8fbff'; g.fillRect(tx0, yy, tx1 - tx0, rowH); }
      g.strokeStyle = '#e2e8f0'; g.lineWidth = 1; g.beginPath(); g.moveTo(tx0, yy + rowH); g.lineTo(tx1, yy + rowH); g.stroke();
      g.fillStyle = '#0b66d6'; g.font = 'bold 17px ' + PNG_FONT; g.textAlign = 'center'; g.fillText(String(j + 1), (tx0 + colNo) / 2, cy + 1); g.textAlign = 'left';
      g.fillStyle = '#0f172a'; drawFit(g, it2.name || '-', colNo + 14, cy + 1, colSpec - colNo - 26, Math.min(20, rowH - 18), 'bold', 11);
      g.fillStyle = '#526480'; drawFit(g, it2.spec || '', colSpec + 14, cy + 1, colAmt - colSpec - 26, Math.min(15.5, rowH - 24), 'normal', 10);
      g.fillStyle = '#0f172a'; g.textAlign = 'right'; drawFit(g, money(it2.amount) + '원', tx1 - 16, cy + 1, 210, Math.min(21, rowH - 18), 'bold', 11); g.textAlign = 'left';
    }
    g.textBaseline = 'alphabetic';
    var tblEnd = y0 + items.length * rowH;
    g.strokeStyle = '#cbd5e1'; g.lineWidth = 1.5; rr(g, tx0, ty, tx1 - tx0, tblEnd - ty, 12); g.stroke();
    /* 합계 */
    var sy = 1000;
    g.fillStyle = '#eef6ff'; g.strokeStyle = '#6094d8'; g.lineWidth = 2; rr(g, 42, sy, W - 84, 132, 18); g.fill(); g.stroke();
    g.fillStyle = '#334155'; g.font = 'bold 18px ' + PNG_FONT; g.fillText('공급가액', 66, sy + 36);
    g.fillStyle = '#0f172a'; g.font = 'bold 24px ' + PNG_FONT; g.textAlign = 'right'; g.fillText(money(c.supply) + '원', W - 66, sy + 36); g.textAlign = 'left';
    g.fillStyle = '#334155'; g.font = 'bold 18px ' + PNG_FONT; g.fillText('부가세 (10%)', 66, sy + 70);
    g.fillStyle = '#0f172a'; g.font = 'bold 24px ' + PNG_FONT; g.textAlign = 'right'; g.fillText(money(c.vat) + '원', W - 66, sy + 70); g.textAlign = 'left';
    g.strokeStyle = '#b9d4f0'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(60, sy + 86); g.lineTo(W - 60, sy + 86); g.stroke();
    g.fillStyle = '#074699'; g.font = 'bold 21px ' + PNG_FONT; g.fillText('총 청구 금액 (VAT 포함)', 66, sy + 118);
    g.font = 'bold 34px ' + PNG_FONT; g.textAlign = 'right'; g.fillText(money(c.total) + '원', W - 66, sy + 120); g.textAlign = 'left';
    /* 유의사항 */
    var uy = 1148;
    g.fillStyle = '#f8fafc'; g.strokeStyle = '#d9e3f0'; g.lineWidth = 1.5; rr(g, 42, uy, W - 84, 142, 14); g.fill(); g.stroke();
    g.fillStyle = '#334155'; g.font = 'bold 17px ' + PNG_FONT; g.fillText('유의사항', 64, uy + 30);
    g.fillStyle = '#475569'; g.font = '15px ' + PNG_FONT;
    var notes = [
      '· ' + ANNEX_NOTICE,
      '· 본 문서는 현장 견적·청구용이며, 세금계산서는 세금계산서 이메일로 별도 발행됩니다.',
      '· 주민등록번호는 수집·표시하지 않습니다(0건).'
    ];
    for (var ni = 0; ni < notes.length; ni++) drawFit(g, notes[ni], 64, uy + 60 + ni * 27, W - 64 - 66, 15, 'normal', 10);
    g.fillStyle = '#94a3b8'; g.font = '15px ' + PNG_FONT; g.fillText('전국렉카연대 · 1599-4984 · 현장 원스톱', 46, H - 20);

    var meta = {
      title: '견적서·청구서', w: W, h: H, supply: c.supply, vat: c.vat, total: c.total, plate: plate, ts: ts,
      recipient: clone(r), supplier: clone(sp), supplierLabel: supName || '',
      items: clone(items), notice: ANNEX_NOTICE, email: r.email || '', vehicleNo: plate,
      rrCount: 0, privacyBadge: '주민등록번호 0건',
      sections: ['header', 'supplier', 'recipient', 'meta', 'table', 'totals', 'notes', 'footer']
    };
    return { dataUrl: oc.toDataURL('image/png'), meta: meta };
  }

  /* ── 6. 오버레이(별첨 내역표 편집 · PNG 미리보기) ─────────────────────────── */
  var OV_HTML = ''
    + '<header class="rk-shell-topbar rk877-ovtop" id="rk877OvTop">'
    + '<button type="button" class="rk-shell-backbtn" id="rk877OvTopBack" aria-label="뒤로 — 별첨 내역표">'
    + '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5.5 8.5 12 15 18.5"/></svg>'
    + '</button>'
    + '<div class="rk877-ovtitle"><b id="rk877OvTitle">별첨 내역표</b><span id="rk877OvSub">프리셋 · 동적 항목 편집</span></div>'
    + '</header>'
    + '<div class="rk877-ovstage">'
    + '<section class="rk877-ovview" data-ov="annex">'
    + '<div class="rk877-ovscroll" id="rk877AnnexScroll">'
    + '<div class="rk877-card">'
    + '<div class="rk877-cardhd"><b>프리셋</b><span class="rk877-soft">표준 양식에 없는 항목도 동적으로</span></div>'
    + '<div class="rk877-presets" id="rk877Presets"></div>'
    + '<p class="rk877-presetnote" id="rk877PresetNote"></p>'
    + '<div class="rk877-tire" id="rk877TireFields" hidden>'
    + '<label class="rk877-fld" for="rk877TireSpec"><span>타이어 규격</span><input id="rk877TireSpec" type="text" placeholder="예: 225/65R17" autocomplete="off"></label>'
    + '<label class="rk877-fld" for="rk877TirePos"><span>위치</span><input id="rk877TirePos" type="text" placeholder="예: 앞왼쪽" autocomplete="off"></label>'
    + '</div>'
    + '</div>'
    + '<div class="rk877-card">'
    + '<div class="rk877-cardhd"><b>세부 항목</b><span class="rk877-soft" id="rk877RowCount"></span><button type="button" class="rk877-addbtn" id="rk877AddRow">＋ 항목 추가</button></div>'
    + '<div class="rk877-rows" id="rk877Rows"></div>'
    + '</div>'
    + '<div class="rk877-card rk877-sumcard">'
    + '<div class="rk877-sumrow"><span>공급가액</span><b id="rk877Supply">0원</b></div>'
    + '<div class="rk877-sumrow"><span>부가세 (10%)</span><b id="rk877Vat">0원</b></div>'
    + '<div class="rk877-sumrow rk877-sumtot"><span>총액 (VAT 포함)</span><b id="rk877Total">0원</b></div>'
    + '<p class="rk877-notice" id="rk877AnnexNotice">' + esc(ANNEX_NOTICE) + '</p>'
    + '</div>'
    + '</div>'
    + '<div class="rk877-ovactions"><button type="button" class="rk877-bigbtn" id="rk877GenAnnex">내역표 PNG 생성·저장</button></div>'
    + '</section>'
    + '<section class="rk877-ovview" data-ov="annexPng" hidden>'
    + '<div class="rk877-pngstage">'
    + '<div class="rk877-pngscroll" id="rk877AnnexPngScroll"><img id="rk877AnnexImg" alt="별첨 내역표 PNG 미리보기"></div>'
    + '<div class="rk877-pngmeta" id="rk877AnnexPngMeta"></div>'
    + '</div>'
    + '<div class="rk877-ovactions">'
    + '<a class="rk877-bigbtn rk877-savebtn" id="rk877AnnexSave" href="#" download="별첨내역표.png">이미지 저장</a>'
    + '<button type="button" class="rk877-qbtn" id="rk877AnnexEditBack">← 편집으로</button>'
    + '</div>'
    + '</section>'
    + '<section class="rk877-ovview" data-ov="invoicePng" hidden>'
    + '<div class="rk877-pngstage">'
    + '<div class="rk877-pngscroll" id="rk877InvPngScroll"><img id="rk877InvImg" alt="정식 견적서·청구서 PNG 미리보기"></div>'
    + '<div class="rk877-pngmeta" id="rk877InvPngMeta"></div>'
    + '</div>'
    + '<div class="rk877-ovactions">'
    + '<a class="rk877-bigbtn rk877-savebtn" id="rk877InvSave" href="#" download="견적서청구서.png">이미지 저장</a>'
    + '<button type="button" class="rk877-qbtn" id="rk877InvEditBack">← 편집으로</button>'
    + '</div>'
    + '</section>'
    + '</div>'
    + '<footer class="rk877-ovfoot rk-shell-foot"><button type="button" class="rk-shell-back" id="rk877OvBack">← 뒤로</button></footer>';

  function pickerHtml() {
    var h = '<div class="rk877-picker-card" role="dialog" aria-modal="true" aria-label="동명이인·복수 후보 확인">'
      + '<div class="rk877-picker-hd"><b>동명이인·복수 후보 확인</b><span class="rk877-mockbadge">가칭·모의</span></div>'
      + '<p class="rk877-picker-sub">같은 이름의 후보가 <b>2곳</b> 있어요. 섣불리 정하지 말고 1탭으로 맞는 곳을 골라 주세요.</p>'
      + '<div class="rk877-picker-kind" id="rk877PickerKind">공급자(발행) 후보 2곳</div>'
      + '<div class="rk877-picker-list" id="rk877PickerList">';
    for (var i = 0; i < CANDIDATES.length; i++) {
      var c = CANDIDATES[i];
      h += '<button type="button" class="rk877-cand" data-cand="' + c.id + '">'
        + '<span class="rk877-cand-top"><b>' + esc(c.name) + '</b> <em>' + esc(c.tag || '') + '</em> <i class="rk877-cand-region">' + esc(c.region) + '</i></span>'
        + '<span class="rk877-cand-line">사업자등록번호 ' + esc(c.regNo) + ' · ' + esc(c.corp) + '</span>'
        + '<span class="rk877-cand-line">' + esc(c.addr) + '</span>'
        + '<span class="rk877-cand-cta">이 후보로 1탭 선택 ›</span>'
        + '</button>';
    }
    h += '</div>'
      + '<p class="rk877-picker-foot">실제 개인번호·주민등록번호 0건 · 표시된 값은 모두 가짜 placeholder예요.</p>'
      + '<button type="button" class="rk877-picker-x" id="rk877PickerX">닫기</button>'
      + '</div>';
    return h;
  }

  function buildOverlay() {
    if (id('rk877Root')) return;
    var root = document.createElement('div');
    root.id = 'rk877Root';
    root.className = 'rk-shell rk-shell-light rk877-root';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '별첨 내역표 · 정식 견적서·청구서 PNG');
    root.innerHTML = OV_HTML;
    document.body.appendChild(root);

    var pw = document.createElement('div');
    pw.id = 'rk877PickerWrap'; pw.className = 'rk877-pickerwrap'; pw.hidden = true;
    pw.innerHTML = pickerHtml();
    document.body.appendChild(pw);

    var ts = document.createElement('div');
    ts.id = 'rk877Toast'; ts.className = 'rk877-toast'; ts.hidden = true; ts.setAttribute('role', 'status'); ts.setAttribute('aria-live', 'polite');
    document.body.appendChild(ts);

    root.addEventListener('click', onOverlayClick);
    root.addEventListener('input', onOverlayInput);
    pw.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var cand = t.closest('.rk877-cand');
      if (cand) { e.preventDefault(); pickCandidate(cand.getAttribute('data-cand')); return; }
      if (t.closest('#rk877PickerX') || t === pw) { e.preventDefault(); closePicker(); }
    });
    try { window.addEventListener('popstate', onPop); } catch (e0) {}
  }

  function histPush() {
    var rd = 1;
    try { rd = (window.__rk876.state().nav || []).length || 1; } catch (e0) {}
    try {
      history.pushState({ rkTalk: 1, d: rd, k: 'rk877', rk876: 1, vd: rd, rk877: 1, rk877d: S877.ov.nav.length }, '', location.href);
    } catch (e1) {}
  }
  function onPop(e) {
    if (S877.picker.open) closePicker();
    if (!S877.ov.open) return;
    var st = e && e.state;
    if (st && st.rk877 && (st.rk877d | 0) >= 1) {
      var d = st.rk877d | 0;
      if (d < S877.ov.nav.length) S877.ov.nav = S877.ov.nav.slice(0, d);
      S877.counts.histBacks++;
      showOv(S877.ov.nav[S877.ov.nav.length - 1]);
      setAct('ov-back', { view: S877.ov.view, d: d });
      return;
    }
    hardCloseOv('pop');
  }
  function requestOvBack() {
    if (!S877.ov.open) return;
    var d0 = S877.ov.nav.length;
    try { history.back(); } catch (e0) { hardCloseOv('ui'); return; }
    setTimeout(function () { if (S877.ov.open && S877.ov.nav.length === d0) hardCloseOv('fallback'); }, 520);
  }
  function hardCloseOv(reason) {
    if (!S877.ov.open) return;
    S877.ov.open = false; S877.ov.nav = []; S877.ov.view = '';
    S877.counts.ovCloses++;
    var root = id('rk877Root'); if (root) root.hidden = true;
    setAct('ov-close', { reason: reason || '' });
  }
  function openOv(view) {
    if (!S877.ov.open) {
      S877.ov.open = true; S877.ov.nav = [view];
      var root = id('rk877Root'); if (root) root.hidden = false;
    } else {
      if (S877.ov.nav[S877.ov.nav.length - 1] === view) { showOv(view); return; }
      S877.ov.nav.push(view);
    }
    histPush();
    showOv(view);
  }
  function showOv(v) {
    S877.ov.view = v;
    qall('#rk877Root .rk877-ovview').forEach(function (el) { el.hidden = el.getAttribute('data-ov') !== v; });
    var t = id('rk877OvTitle'), sb = id('rk877OvSub');
    if (v === 'annex') { if (t) t.textContent = '별첨 내역표'; if (sb) sb.textContent = '프리셋 · 동적 항목 편집'; renderAnnexEditor(); }
    else if (v === 'annexPng') { if (t) t.textContent = '내역표 PNG 미리보기'; if (sb) sb.textContent = '900×1140 PNG'; renderAnnexPng(); }
    else if (v === 'invoicePng') { if (t) t.textContent = '정식 견적서·청구서'; if (sb) sb.textContent = 'PNG 960×1340'; renderInvoicePng(); }
  }

  function renderAnnexPng() {
    var img = id('rk877AnnexImg');
    if (img && S877.annex.pngDataUrl) img.src = S877.annex.pngDataUrl;
    var sc = id('rk877AnnexPngScroll'); if (sc) sc.classList.remove('is-zoom');
    var save = id('rk877AnnexSave');
    var m = S877.annex.meta;
    if (save) {
      save.setAttribute('href', S877.annex.pngDataUrl || '#');
      save.setAttribute('download', '별첨내역표_' + (m ? m.presetLabel.replace(/\s+/g, '') : '현장') + '_' + ((m && m.plate) ? m.plate : '현장') + '.png');
    }
    var metaEl = id('rk877AnnexPngMeta');
    if (metaEl) metaEl.textContent = m ? ('900×1140 · 공급가 ' + money(m.supply) + ' · 부가세 ' + money(m.vat) + ' · 총액 ' + money(m.total) + '원') : '';
  }
  function renderInvoicePng() {
    var img = id('rk877InvImg');
    if (img && S877.inv.pngDataUrl) img.src = S877.inv.pngDataUrl;
    var sc = id('rk877InvPngScroll'); if (sc) sc.classList.remove('is-zoom');
    var save = id('rk877InvSave'); var m = S877.inv.meta;
    if (save) {
      save.setAttribute('href', S877.inv.pngDataUrl || '#');
      save.setAttribute('download', '견적서청구서_' + ((m && m.plate) ? m.plate : '현장') + '.png');
    }
    var metaEl = id('rk877InvPngMeta');
    if (metaEl) metaEl.textContent = m ? ('960×1340 · 공급가 ' + money(m.supply) + ' · 부가세 ' + money(m.vat) + ' · 총 청구 ' + money(m.total) + '원') : '';
  }

  function openAnnex() {
    ensureAnnexForType();
    S877.counts.annexOpens++;
    openOv('annex');
    setAct('annex-open');
    return true;
  }
  function openSavePreview(opts) {
    try { if (window.__rk876 && typeof window.__rk876.openSavePreview === 'function') return window.__rk876.openSavePreview(opts); } catch (e0) {}
    return false;
  }
  function annexPngFilename() {
    var m = S877.annex.meta;
    return '별첨내역표_' + (m ? m.presetLabel.replace(/\s+/g, '') : '현장') + '_' + ((m && m.plate) ? m.plate : '현장') + '.png';
  }
  function openAnnexSavePreview() {
    var m = S877.annex.meta; if (!S877.annex.pngDataUrl || !m) return false;
    return openSavePreview({ title: '별첨 내역표', sub: '900×1140 · 총액 ' + money(m.total) + '원', filename: annexPngFilename(), dataUrl: S877.annex.pngDataUrl });
  }
  function invoicePngFilename() {
    var m = S877.inv.meta;
    return '견적서청구서_' + ((m && m.plate) ? m.plate : '현장') + '.png';
  }
  function openInvoiceSavePreview() {
    var m = S877.inv.meta; if (!S877.inv.pngDataUrl || !m) return false;
    return openSavePreview({ title: '정식 견적서·청구서', sub: '960×1340 · 총 청구 ' + money(m.total) + '원', filename: invoicePngFilename(), dataUrl: S877.inv.pngDataUrl });
  }
  function genAnnex() {
    var r = makeAnnexPng();
    S877.annex.pngDataUrl = r.dataUrl; S877.annex.meta = r.meta; S877.counts.annexPngs++;
    setAct('annex-png', { len: r.dataUrl.length });
    if (S877.ov.open && S877.ov.nav[S877.ov.nav.length - 1] === 'annex') {
      S877.ov.nav.push('annexPng'); histPush(); showOv('annexPng');
    } else openOv('annexPng');
    openAnnexSavePreview();
    return true;
  }
  function openInvoice() {
    S877.counts.invoiceOpens++;
    if (!S877.biz.supplier) {
      toast('공급자 후보가 2곳이에요 — 1탭 확인 카드에서 먼저 골라 주세요');
      openPicker('supplier');
      return false;
    }
    var r = S877.biz.recipient;
    if (!String(r.corp || '').trim() || !String(r.regNo || '').trim()) {
      toast('공급받는자 상호·사업자등록번호를 입력해 주세요');
      return false;
    }
    ensureAnnexForType();
    var hasAny = false;
    for (var i = 0; i < S877.annex.items.length; i++) {
      var it = S877.annex.items[i];
      if (String(it.name || '').trim() !== '' && (Number(digits(it.amount)) || 0) > 0) { hasAny = true; break; }
    }
    if (!hasAny) { toast('별첨 내역표 항목을 먼저 채워 주세요'); return false; }
    if (!S877.biz.vehicleNo) {
      try { var s = rkState(); var pl = (s && s.draft && s.draft.plate) || ''; if (pl) S877.biz.vehicleNo = pl; } catch (e0) {}
    }
    var res = makeInvoicePng();
    S877.inv.pngDataUrl = res.dataUrl; S877.inv.meta = res.meta; S877.counts.invoices++;
    setAct('invoice-png', { len: res.dataUrl.length });
    openOv('invoicePng');
    openInvoiceSavePreview();
    return true;
  }

  /* ── 7. 동명이인·복수 후보 1탭 확인 카드 ──────────────────────────────────── */
  function openPicker(kind) {
    S877.picker.open = true; S877.picker.kind = (kind === 'recipient') ? 'recipient' : 'supplier';
    S877.counts.pickerOpens++;
    setText('rk877PickerKind', S877.picker.kind === 'supplier' ? '공급자(발행) 후보 2곳' : '수신자(공급받는자) 후보 2곳');
    var wrap = id('rk877PickerWrap'); if (wrap) wrap.hidden = false;
    pulse(); setAct('picker-open', { kind: S877.picker.kind });
    return true;
  }
  function closePicker() {
    if (!S877.picker.open) return;
    S877.picker.open = false;
    var wrap = id('rk877PickerWrap'); if (wrap) wrap.hidden = true;
    setAct('picker-close');
  }
  function pickCandidate(cid) {
    var cand = null;
    for (var i = 0; i < CANDIDATES.length; i++) if (CANDIDATES[i].id === cid) cand = CANDIDATES[i];
    if (!cand) return false;
    var kind = S877.picker.kind;
    if (kind === 'supplier') S877.biz.supplier = clone(cand);
    else {
      var r = S877.biz.recipient;
      r.corp = (cand.name + ' ' + (cand.tag || '') + ' ' + cand.region).replace(/\s+/g, ' ').trim();
      r.regNo = cand.regNo; r.ceo = cand.ceo; r.addr = cand.addr; r.biz = cand.biz; r.manager = cand.manager; r.email = cand.email; r.phone = cand.phone;
    }
    S877.counts.pickerPicks++;
    closePicker();
    var rec = curRec();
    if (rec && rec.type === 'docs') { S877.renderedKey = ''; applyTypeUi(rec, true); }
    toast(kind === 'supplier' ? ('공급자: ' + cand.name + ' ' + (cand.tag || '') + ' ' + cand.region + ' 선택 완료') : ('수신자: ' + cand.name + ' ' + (cand.tag || '') + ' ' + cand.region + ' 선택 완료'));
    setAct('picker-pick', { kind: kind, id: cid });
    return true;
  }

  /* ── 8. 동기화 tick ───────────────────────────────────────────────────────── */
  function tick() {
    var s = rkState(); if (!s) return;
    var sig = [s.open ? 1 : 0, s.view, s.curCase, (s.nav || []).length].join('|');
    for (var i = 0; i < s.cases.length; i++) {
      var cc = s.cases[i]; var last = cc.items[cc.items.length - 1];
      sig += ',' + cc.id + ':' + cc.count + ':' + (cc.aiDone ? 1 : 0) + ':' + (last ? last.id : '-');
    }
    if (sig !== S877.lastSig) {
      S877.lastSig = sig;
      syncCases(s);
      var cur = s.cases[s.curCase];
      S877.curCaseId = cur ? cur.id : '';
      var rec = S877.curCaseId ? caseRec(S877.curCaseId) : null;
      if (rec) {
        if (rec.type !== S877.type || rec.autoType !== S877.autoType) setAct('type-sync', { type: rec.type, auto: rec.autoType });
        S877.type = rec.type; S877.autoType = rec.autoType;
        if (rec.type === 'docs' && !S877.biz.extracted) { S877.biz.extracted = true; setAct('docs-extract'); }
      }
      applyTypeUi(rec, false);
    }
  }

  /* ── 9. 검증 API ──────────────────────────────────────────────────────────── */
  function state() {
    var rs = rkState();
    var rec = curRec();
    var c = annexCalc();
    var a = S877.annex;
    return {
      version: VERSION,
      rkOpen: rs ? rs.open : false, rkView: rs ? rs.view : '', curCase: rs ? rs.curCase : -1,
      curCaseId: S877.curCaseId, type: S877.type, autoType: S877.autoType,
      manual: rec ? !!rec.manual : false,
      cases: rs ? rs.cases.map(function (cc) { var r2 = S877.byCase[cc.id] || null; return { id: cc.id, count: cc.count, type: r2 ? r2.type : '', autoType: r2 ? r2.autoType : '', manual: r2 ? !!r2.manual : false }; }) : [],
      chips: MAIN_CHIPS.map(function (x) { return x.key + ':' + x.label; }),
      neutralChips: NEUTRAL_CHIPS.map(function (x) { return x.key + ':' + x.label; }),
      neutral: rec ? { key: rec.nKey || '', text: rec.nText || '', q: rec.nq || '' } : null,
      general: rec ? { memo: rec.memo || '', q: rec.q || '', answer: rec.askAns || '' } : null,
      annex: {
        preset: a.preset, label: PRESETS[a.preset].label, touched: !!a.touched, items: clone(a.items),
        tireSpec: a.tireSpec || '', tirePos: a.tirePos || '', calc: c, notice: ANNEX_NOTICE,
        pctRows: a.items.map(function (it, ix) { var p = pctOfItem(it); return p == null ? null : { i: ix, name: it.name || '', pct: p, amount: Number(digits(it.amount)) || 0, manual: !!it.manual }; }).filter(Boolean),
        hasPng: !!(a.pngDataUrl && a.pngDataUrl.length > 1000), pngLen: a.pngDataUrl ? a.pngDataUrl.length : 0,
        meta: a.meta ? clone(a.meta) : null
      },
      savePreview: (function () { try { return window.__rk876 && window.__rk876.state ? window.__rk876.state().savePreview : null; } catch (e4) { return null; } })(),
      biz: { recipient: clone(S877.biz.recipient), supplier: S877.biz.supplier ? clone(S877.biz.supplier) : null, vehicleNo: S877.biz.vehicleNo || '', extracted: !!S877.biz.extracted },
      inv: { hasPng: !!(S877.inv.pngDataUrl && S877.inv.pngDataUrl.length > 1000), pngLen: S877.inv.pngDataUrl ? S877.inv.pngDataUrl.length : 0, meta: S877.inv.meta ? clone(S877.inv.meta) : null },
      ov: { open: S877.ov.open, view: S877.ov.view, nav: S877.ov.nav.slice(), rootHidden: (id('rk877Root') || {}).hidden },
      picker: { open: S877.picker.open, kind: S877.picker.kind, candidates: CANDIDATES.map(function (x) { return { id: x.id, name: x.name, tag: x.tag, region: x.region, regNo: x.regNo, addr: x.addr, email: x.email, phone: x.phone }; }) },
      zoom: clone(S877.zoom),
      counts: clone(S877.counts), toast: clone(S877.toast), lastAct: S877.lastAct ? clone(S877.lastAct) : null,
      histState: (function () { try { return history.state; } catch (e3) { return null; } })()
    };
  }

  function setPhotoType(t) {
    if (!S877.curCaseId || !TYPE_LABEL[t]) return null;
    var rec = caseRec(S877.curCaseId);
    rec.type = t; rec.manual = true; S877.type = t;
    applyTypeUi(rec, true); setAct('type-api', { type: t });
    return state();
  }
  function resetPhotoType() {
    if (!S877.curCaseId) return null;
    var rec = caseRec(S877.curCaseId);
    rec.manual = false; rec.type = rec.autoType; S877.type = rec.type;
    applyTypeUi(rec, true);
    return state();
  }

  window.__rk877 = {
    version: VERSION, ANNEX_NOTICE: ANNEX_NOTICE, TYPE_LABEL: TYPE_LABEL,
    MAIN_CHIPS: MAIN_CHIPS, NEUTRAL_CHIPS: NEUTRAL_CHIPS, NEUTRAL_ANSWERS: NEUTRAL_ANSWERS,
    PRESETS: PRESETS, CANDIDATES: CANDIDATES, MOCK_RECIPIENT: MOCK_RECIPIENT, BIZ_LABELS: BIZ_LABELS,
    state: state,
    openAnnex: openAnnex, openInvoice: openInvoice, genAnnex: genAnnex, genInvoice: openInvoice,
    setPreset: setPreset, addRow: addRow, delRow: delRow, setRow: setRow,
    setPhotoType: setPhotoType, resetPhotoType: resetPhotoType,
    openPicker: openPicker, closePicker: closePicker, pickCandidate: pickCandidate,
    back: requestOvBack,
    setNeutral: neutralClick, askNeutral: neutralAsk, askGeneral: generalAsk
  };

  /* ── 10. 시작 ─────────────────────────────────────────────────────────────── */
  function bindEvents() {
    var top = id('rk877Top');
    if (top) { top.addEventListener('click', onTopClick); top.addEventListener('input', onTopInput); }
    var cb = id('rk877ConsentBar');
    if (cb) cb.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk877ConsentAnnex')) { e.preventDefault(); openAnnex(); }
      else if (t.closest('#rk877ConsentInvoice')) { e.preventDefault(); openInvoice(); }
    });
    /* rk876 의 change 핸들러가 곧바로 input.value='' 로 files 를 비우므로 캡처 단계에서 파일명을 먼저 읽는다 */
    document.addEventListener('change', function (e) {
      var up = e && e.target;
      if (!up || up.id !== 'rk876AlbumUpload') return;
      var fs = up.files ? Array.prototype.slice.call(up.files) : [];
      for (var i = 0; i < fs.length; i++) S877.uploadQueue.push({ name: String(fs[i].name || '') });
    }, true);
  }

  function init() {
    if (S877.built) return;
    if (!window.__rk876 || typeof window.__rk876.buildDom !== 'function') { setTimeout(init, 60); return; }
    try { window.__rk876.buildDom(); } catch (e0) {}
    var scroll = id('rk876AlbumScroll');
    if (!scroll) { setTimeout(init, 60); return; }
    S877.built = true;
    var top = document.createElement('div');
    top.id = 'rk877Top'; top.className = 'rk877-top'; top.innerHTML = topHtml();
    scroll.insertBefore(top, scroll.firstChild);
    /* 81번 AI 판독 초안(사고 전용 폼)은 일반/정상/서류 유형에서 숨김 처리 */
    Array.prototype.slice.call(scroll.children).forEach(function (el) {
      if (el === top || el.id === 'rk876AlbumGrid') return;
      if (el.classList && (el.classList.contains('rk876-ai-note') || el.classList.contains('rk876-form') || (el.classList.contains('rk876-sec-hd') && el.querySelector('#rk876AiBadge')))) el.classList.add('rk877-aidraft');
    });
    var cs = id('rk876ConsentScroll');
    if (cs) {
      var bar = document.createElement('div');
      bar.id = 'rk877ConsentBar'; bar.className = 'rk877-consentbar';
      bar.innerHTML = '<button type="button" class="rk877-qbtn" id="rk877ConsentAnnex">별첨 내역표 PNG</button><button type="button" class="rk877-qbtn" id="rk877ConsentInvoice">정식 견적서·청구서 PNG</button>';
      cs.insertBefore(bar, cs.firstChild);
    }
    buildOverlay();
    bindEvents();
    tick();
    setInterval(tick, 260);
    setAct('init');
  }

  if (document.readyState === 'complete' || document.readyState === 'interactive') init();
  else { document.addEventListener('DOMContentLoaded', init); setTimeout(init, 0); }
})();
