/*! rk-v122-consent.js — 122번 견인·구난 동의서 원터치 4단계 (86번 · v906 로컬 미리보기)
 *  ────────────────────────────────────────────────────────────────────────────
 *  v906 (86·85번) — 구난동의서 3계열 병존을 하나의 «1→2→3→4» 원터치로 통일:
 *   1/4 차량·현장·작업내역 (내 차량 1탭 자동 채움 · 차량번호 · 현장 위치 · 작업 유형 칩 · 작업 내역 메모)
 *   2/4 요금 — ㉠ 국토부 표준 요금(부가세 포함 고정 · 구간 5칩 · ±10km · 할증 칩 · 표준 요금 계산서 1탭 직행)
 *               ㉡ 협의 요금(금액 입력 · 부가세 포함/별도 토글 · 명확 표기)
 *   3/4 면책·약관 동의 (작업 중 파손 면책 · 105번 음성 녹음 동의 통합)
 *   4/4 손가락 서명 → 확인서·PNG 자동 완성(자체 보관함 저장) → 4종 세트(구난동의서 · 별첨 내역표 · 견적·청구서 · 표준 요금 계산서 → rk903 3단계 직행)
 *  · 단계 전환 = 큰 버튼 1탭 즉시 자동 넘김(중간 확인 팝업 0) · LIFO 뒤로가기(history) · 진입 시 100% 확장
 *  · 진입 동선 — 레키톡 «+» 서랍 «구난동의서» 1탭 / 출동접수 접수 완료(stage 4) «구난동의서 4단계 서명» / 음성 «동의서 보여줘·열어줘»(1/4) · «서명 띄워줘»(4/4)
 *  검증 API: window.__rk122 = { version, state(), open(), openSign(), close(), back(), next(), save(), setAmount(), setVat(), setFeeMode(), setTier(), addKm(), toggleSur(), fit() }
 *  ──────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk122 && window.__rk122.version === '906') return;

  var VERSION = '906';
  var H = document.documentElement;
  var WAIVER_TITLE = '작업 중 파손 면책 동의';
  var WAIVER_BODY = '구난·크레인 인양 작업 특성상 불가피하게 발생할 수 있는 피견인 차량 및 적재물의 추가 파손(외판·범퍼·하체·서스펜션·액슬·적재물 등)에 대하여 당사의 고의 또는 중대한 과실이 없는 한 책임을 지지 않으며, 이의를 제기하지 않음에 동의합니다.';

  /* 국토교통부 고시 표준 견인요금 (10km 기본 · 초과 10km마다) — 부가세 포함 금액 */
  var TIERS = [
    { k: 1, lb: '1구간', sub: '2.5톤 미만', base: 72200, per10: 23500 },
    { k: 2, lb: '2구간', sub: '2.5~4톤', base: 100300, per10: 33500 },
    { k: 3, lb: '3구간', sub: '4~8톤', base: 128000, per10: 39200 },
    { k: 4, lb: '4구간', sub: '8~12톤', base: 154400, per10: 50000 },
    { k: 5, lb: '5구간', sub: '12톤 이상', base: 174500, per10: 61500 }
  ];
  var SURCH = [
    { k: 'night', lb: '야간 30%', pct: 30 },
    { k: 'holiday', lb: '휴일 30%', pct: 30 },
    { k: 'weather', lb: '악천후 30%', pct: 30 },
    { k: 'special', lb: '특수차 30%', pct: 30 },
    { k: 'highway', lb: '고속도로 10%', pct: 10 }
  ];
  var WORK_KINDS = ['사고 구난', '크레인 인양', '전복 구출', '화물 적재', '하체 작업', '기타'];

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function digits(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }
  function money(n) { return (Number(n) || 0).toLocaleString('en-US'); }
  function won(n) { n = Math.round(Number(n) || 0); return n ? money(n) + '원' : '000원'; }
  function fmtDur(sec) { sec = Math.max(0, Math.round(Number(sec) || 0)); return Math.floor(sec / 60) + ':' + pad(sec % 60); }
  function fmtTs(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }
  function pulse(n) { try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(n || 8); } catch (e) {} }
  function blankVoice() { return { state: 'idle', elapsed: 0, dur: 0, blob: null, url: '', chunks: [], mr: null, stream: null, audio: null, timer: 0, startAt: 0, msg: '' }; }
  function blankSur() { return { night: false, holiday: false, weather: false, special: false, highway: false }; }

  var S = {
    open: false, step: 0, depth: 0, baseDepth: 0, zoom: false,
    feeMode: 'std', tier: 1, extraKm: 0, sur: blankSur(),
    amount: '', vat: 'in', plate: '', place: '', workKind: '', workMemo: '', name: '', phone: '', agree: false,
    autoModel: '', autoOk: false,
    hasStroke: false, cert: '', certMeta: null, fileName: '',
    voice: blankVoice(),
    counts: { opens: 0, closes: 0, nexts: 0, backs: 0, saves: 0, setClicks: 0, voiceStarts: 0, voiceStops: 0, voiceDeletes: 0, voicePlays: 0, certViews: 0, annexOpens: 0, invoiceOpens: 0, fareOpens: 0, fromDone: 0, godoneInjected: 0, closesByPop: 0, shrinks: 0 },
    lastAct: null, lastFit: null, ticks: 0, rzT: 0
  };

  function setAct(type, extra) {
    var o = { type: type, at: now() };
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k];
    S.lastAct = o;
  }
  function toast(msg) { try { if (window.__rk71Chat && window.__rk71Chat.toast) window.__rk71Chat.toast(msg); } catch (e) {} }

  /* ══════════════════════════════════════════════════════════════════════════
     요금 계산 — 국토부 표준(부가세 포함 고정) / 협의(토글)
     ══════════════════════════════════════════════════════════════════════════ */
  function tierOf() { for (var i = 0; i < TIERS.length; i++) if (TIERS[i].k === S.tier) return TIERS[i]; return TIERS[0]; }
  function surPct() {
    var v = 0;
    for (var i = 0; i < SURCH.length; i++) if (S.sur[SURCH[i].k]) v += SURCH[i].pct;
    if (S.sur.night && S.sur.holiday) { /* 야간+휴일 합산 최대 60% */ }
    return v;
  }
  function surLabels() {
    var out = [];
    for (var i = 0; i < SURCH.length; i++) if (S.sur[SURCH[i].k]) out.push(SURCH[i].lb.replace(' ', ''));
    return out.join(' · ');
  }
  function stdInfo() {
    var t = tierOf();
    var base = t.base + Math.round((S.extraKm / 10) * t.per10);
    var pct = surPct();
    var sur = Math.round(base * pct / 100);
    return { tier: t.k, tierLabel: t.lb, tierSub: t.sub, extraKm: S.extraKm, base: t.base, extra: Math.round((S.extraKm / 10) * t.per10), pct: pct, sur: sur, total: base + sur, vat: 'in' };
  }
  function stdTotal() { return stdInfo().total; }
  function recomputeStd() {
    if (S.feeMode === 'neg') return;
    S.vat = 'in';
    S.amount = String(stdTotal());
  }
  function isStd() { return S.feeMode !== 'neg'; }
  function vatDisp() {
    var n = Number(S.amount) || 0;
    if (isStd()) {
      if (!n) return '부가세 포함';
      var sp = Math.round(n / 1.1);
      return '부가세 포함 (공급가 ' + won(sp) + ' · 부가세 ' + won(n - sp) + ')';
    }
    if (!n) return S.vat === 'in' ? '부가세 포함' : '부가세 별도';
    if (S.vat === 'in') { var supply = Math.round(n / 1.1); return '부가세 포함 (공급가 ' + won(supply) + ' · 부가세 ' + won(n - supply) + ')'; }
    return '부가세 별도 (부가세 ' + won(Math.round(n * 0.1)) + ' · 포함 합계 ' + won(Math.round(n * 1.1)) + ')';
  }
  function feeBasisText() { return isStd() ? '국토부 표준 · 부가세 포함' : (S.vat === 'in' ? '협의 · 부가세 포함' : '협의 · 부가세 별도'); }

  /* 내 차량 1탭 자동 채움 */
  function pullAuto() {
    var got = false;
    try {
      if (window.__rk101 && typeof window.__rk101.getAutoFill === 'function') {
        var af = window.__rk101.getAutoFill();
        var v = (af && af.vehicle) || {};
        if (v.plate || v.model) {
          if (v.plate) S.plate = clean(v.plate);
          S.autoModel = clean([v.model || '', v.year ? (v.year + '년') : '', v.ton ? (v.ton + '톤') : ''].filter(Boolean).join(' · '));
          S.autoOk = true; got = true;
        }
      }
    } catch (e0) {}
    if (!got) {
      try {
        var p = JSON.parse(localStorage.getItem('rk101_profile_v1') || 'null');
        var vv = (p && (p.vehicle || p.car)) || null;
        if (vv && (vv.plate || vv.model)) {
          if (vv.plate) S.plate = clean(vv.plate);
          S.autoModel = clean([vv.model || '', vv.year ? (vv.year + '년') : '', vv.ton ? (vv.ton + '톤') : ''].filter(Boolean).join(' · '));
          S.autoOk = true;
        }
      } catch (e1) {}
    }
    return S.autoOk;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     DOM
     ══════════════════════════════════════════════════════════════════════════ */
  function buildDom() {
    if (id('rk122Root')) return;
    var d = document.createElement('div');
    d.id = 'rk122Root';
    d.hidden = true;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '구난·특수작업 동의서 원터치 4단계');
    d.innerHTML =
      '<div class="rk122-top">' +
        '<button type="button" class="rk122-topback" id="rk122TopBack" aria-label="뒤로 — 이전 단계로">←</button>' +
        '<div class="rk122-toptt"><b>구난·특수작업 동의서</b><span>전국렉카연대 · 현장 전자 서명</span></div>' +
        '<span class="rk122-prog" id="rk122Prog">1 / 4</span>' +
      '</div>' +
      '<div class="rk122-main"><div class="rk122-card" id="rk122Card"><div class="rk122-body" id="rk122Body"></div></div></div>' +
      '<div class="rk122-row" id="rk122Row"></div>' +
      '<div class="rk122-zoom" id="rk122Zoom" hidden role="dialog" aria-label="구난·특수작업 동의서 확인서 크게 보기">' +
        '<div class="rk122-zoom-in"><img id="rk122ZoomImg" alt="구난·특수작업 동의서 확인서"></div>' +
        '<div class="rk122-zoom-btns"><a id="rk122ZoomDl" download="구난특수작업동의서.png" href="#">PNG 내려받기</a><button type="button" id="rk122ZoomClose">닫기</button></div>' +
      '</div>';
    document.body.appendChild(d);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     단계별 본문
     ══════════════════════════════════════════════════════════════════════════ */

  /* 1/4 차량 · 현장 · 작업내역 */
  function bodyStep0() {
    var kinds = '';
    for (var i = 0; i < WORK_KINDS.length; i++) {
      kinds += '<button type="button" class="rk122-kind' + (S.workKind === WORK_KINDS[i] ? ' is-on' : '') + '" data-rk122-work="' + esc(WORK_KINDS[i]) + '" aria-pressed="' + (S.workKind === WORK_KINDS[i] ? 'true' : 'false') + '">' + esc(WORK_KINDS[i]) + '</button>';
    }
    var autoL = S.autoOk
      ? '<div class="rk122-af-l"><b>' + esc(S.plate || '내 차량') + '</b><span>' + esc(S.autoModel || '내 정보 차량') + '</span></div>'
      : '<div class="rk122-af-l is-empty"><b>내 차량 미등록</b><span>내 정보에서 차량을 등록하면 1탭 자동 채움</span></div>';
    return '<div class="rk122-step" data-step="0">' +
      '<div class="rk122-hd"><b class="rk122-ttl" id="rk122Ttl">차량 · 현장 · 작업내역</b><span class="rk122-hint">1탭으로 다음 단계</span></div>' +
      '<div class="rk122-grid2">' +
        '<div class="rk122-col rk122-col-hero">' +
          '<div class="rk122-auto" id="rk122Auto">' +
            '<div class="rk122-auto-hd"><b>내 차량 자동 채움</b><button type="button" class="rk122-mini" id="rk122Repull">다시 채우기</button></div>' +
            '<div class="rk122-auto-r"><span class="rk122-tag">차량</span>' + autoL + '</div>' +
          '</div>' +
          '<label class="rk122-field"><span>피견인 차량번호</span><input class="rk122-inp" id="rk122Plate" type="text" placeholder="예: 87더9902" autocomplete="off" value="' + esc(S.plate) + '"></label>' +
          '<label class="rk122-field"><span>현장 위치</span><input class="rk122-inp" id="rk122Place" type="text" placeholder="예: 서울시 강남구 도로변 · 고속도로 17km" autocomplete="off" value="' + esc(S.place) + '"></label>' +
        '</div>' +
        '<div class="rk122-col">' +
          '<div class="rk122-lb">작업 유형 — 1탭 선택</div>' +
          '<div class="rk122-kinds" role="group" aria-label="작업 유형">' + kinds + '</div>' +
          '<label class="rk122-field"><span>작업 내역 (선택)</span><input class="rk122-inp" id="rk122WorkMemo" type="text" placeholder="예: 가드레일 충돌 · 크레인 1대" autocomplete="off" value="' + esc(S.workMemo) + '"></label>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* 2/4 요금 — 국토부 표준 요금 계산서(부가세 포함 고정) / 협의(포함·별도 토글) */
  function bodyStep1() {
    var mode =
      '<div class="rk122-seg rk122-mode" role="group" aria-label="요금 방식">' +
        '<button type="button" id="rk122FeeStd" class="' + (isStd() ? 'is-on' : '') + '" aria-pressed="' + (isStd() ? 'true' : 'false') + '">국토부 표준 요금</button>' +
        '<button type="button" id="rk122FeeNeg" class="' + (!isStd() ? 'is-on' : '') + '" aria-pressed="' + (!isStd() ? 'true' : 'false') + '">협의 요금</button>' +
      '</div>';
    if (isStd()) {
      var info = stdInfo();
      var tiers = '';
      for (var i = 0; i < TIERS.length; i++) {
        var tt = TIERS[i];
        tiers += '<button type="button" class="rk122-tier' + (S.tier === tt.k ? ' is-on' : '') + '" data-rk122-tier="' + tt.k + '" aria-pressed="' + (S.tier === tt.k ? 'true' : 'false') + '" aria-label="' + tt.lb + ' ' + tt.sub + '">' +
          '<b>' + tt.lb + '</b><small>' + money(tt.base) + '</small></button>';
      }
      var surs = '';
      for (var j = 0; j < SURCH.length; j++) {
        var sc = SURCH[j];
        surs += '<button type="button" class="rk122-sur' + (S.sur[sc.k] ? ' is-on' : '') + '" data-rk122-sur="' + sc.k + '" aria-pressed="' + (S.sur[sc.k] ? 'true' : 'false') + '">' + sc.lb + '</button>';
      }
      var kmTx = S.extraKm > 0 ? ('기본 10km + 추가 ' + S.extraKm + 'km') : '기본 10km 포함';
      return '<div class="rk122-step" data-step="1">' +
        '<div class="rk122-hd"><b class="rk122-ttl" id="rk122Ttl">요금</b><span class="rk122-hint">국토부 표준 또는 협의 1탭</span></div>' +
        mode +
        '<div class="rk122-grid2 rk122-fee" data-mode="std">' +
          '<div class="rk122-col rk122-col-hero">' +
            '<div class="rk122-price rk122-price-sm">' +
              '<span class="lb">국토부 표준 요금 · 부가세 포함</span>' +
              '<b class="amt" id="rk122Amt">' + won(info.total) + '</b>' +
              '<span class="sub" id="rk122VatDisp">' + esc(vatDisp()) + '</span>' +
            '</div>' +
            '<div class="rk122-lb">차종 구간 — 1탭</div>' +
            '<div class="rk122-tiers" role="group" aria-label="국토부 표준 구간">' + tiers + '</div>' +
            '<div class="rk122-kmrow">' +
              '<button type="button" class="rk122-kmbtn" id="rk122KmMinus" aria-label="추가 거리 10km 빼기">− 10km</button>' +
              '<span class="rk122-kmlb" id="rk122KmLb">' + kmTx + '</span>' +
              '<button type="button" class="rk122-kmbtn" id="rk122KmPlus" aria-label="추가 거리 10km 더하기">+ 10km</button>' +
            '</div>' +
          '</div>' +
          '<div class="rk122-col">' +
            '<div class="rk122-lb">할증 — 여러 개 1탭 (' + (surPct() ? (surPct() + '% 적용') : '없음') + ')</div>' +
            '<div class="rk122-surs" role="group" aria-label="할증">' + surs + '</div>' +
            '<button type="button" class="rk122-farelink" id="rk122OpenFare">표준 요금 계산서로 자세히 →</button>' +
          '</div>' +
        '</div>' +
        '<div class="rk122-err" id="rk122Err" hidden role="alert"></div>' +
      '</div>';
    }
    var n = Number(S.amount) || 0;
    return '<div class="rk122-step" data-step="1">' +
      '<div class="rk122-hd"><b class="rk122-ttl" id="rk122Ttl">요금</b><span class="rk122-hint">협의 금액 1탭 입력</span></div>' +
      mode +
      '<div class="rk122-grid2 rk122-fee" data-mode="neg">' +
        '<div class="rk122-col rk122-col-hero">' +
          '<div class="rk122-price rk122-price-sm">' +
            '<span class="lb">사전 합의 총 작업 비용</span>' +
            '<b class="amt" id="rk122Amt">' + won(n) + '</b>' +
            '<span class="sub" id="rk122VatDisp">' + esc(vatDisp()) + '</span>' +
          '</div>' +
          '<div class="rk122-note">협의 요금은 상황에 따라 부가세 <b>포함</b> 또는 <b>별도</b>로 정해요.</div>' +
        '</div>' +
        '<div class="rk122-col">' +
          '<label class="rk122-lb" for="rk122Amount">총 작업 비용 (원) — 입력 전에는 000원</label>' +
          '<input class="rk122-inp rk122-amtinp" id="rk122Amount" type="text" inputmode="numeric" placeholder="예: 7500000" autocomplete="off" value="' + esc(S.amount) + '">' +
          '<div class="rk122-seg" role="group" aria-label="협의 금액 부가세 기준">' +
            '<button type="button" id="rk122VatEx" class="' + (S.vat !== 'in' ? 'is-on' : '') + '" aria-pressed="' + (S.vat !== 'in' ? 'true' : 'false') + '">부가세 별도</button>' +
            '<button type="button" id="rk122VatIn" class="' + (S.vat === 'in' ? 'is-on' : '') + '" aria-pressed="' + (S.vat === 'in' ? 'true' : 'false') + '">부가세 포함</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="rk122-err" id="rk122Err" hidden role="alert"></div>' +
    '</div>';
  }

  /* v926 (218번) — 연락처 010- 자동 입력 + 숫자만 입력해도 하이픈 자동 완성 */
  function rk926FmtPhone(v) {
    var d = String(v == null ? '' : v).replace(/[^0-9]/g, '');
    if (!d) return '';
    if (d.charAt(0) !== '0') d = '010' + d;            /* «010» 없이 숫자만 쳐도 010- 로 시작 */
    if (d.indexOf('010') === 0) d = d.slice(3);
    else if (d.charAt(0) === '0') d = d.replace(/^0+/, '');
    d = d.slice(0, 8);
    if (!d) return '010-';
    if (d.length <= 4) return '010-' + d;              /* 010-1234 */
    return '010-' + d.slice(0, 4) + '-' + d.slice(4, 8);                    /* 010-1234-5678 */
  }
  /* 3/4 면책 · 약관 동의 */
  function bodyStep2() {
    return '<div class="rk122-step" data-step="2">' +
      '<div class="rk122-hd"><b class="rk122-ttl" id="rk122Ttl">면책 · 약관 동의</b><span class="rk122-hint">체크 후 다음 1탭</span></div>' +
      '<div class="rk122-grid2">' +
        '<div class="rk122-col rk122-col-hero">' +
          /* v926 (218번) — 성명·연락처를 분홍 면책 박스 안 아래 빈 공간에 가로 긴 막대 2줄로 크게 배치 */
          '<div class="rk122-waiver" id="rk122Waiver"><b>' + esc(WAIVER_TITLE) + '</b><p>' + esc(WAIVER_BODY) + '</p>' +
            '<div class="rk122-2col rk926-cfields" id="rk122Fields">' +
              '<label class="rk122-field"><span>성명 (선택)</span><input class="rk122-inp" id="rk122Name" type="text" placeholder="예: 레키친구 (차주)" autocomplete="off" value="' + esc(S.name) + '"></label>' +
              '<label class="rk122-field"><span>연락처 (선택)</span><input class="rk122-inp" id="rk122Phone" type="tel" inputmode="tel" maxlength="13" placeholder="010-0000-0000" autocomplete="off" value="' + esc(S.phone) + '"></label>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="rk122-col">' +
          '<label class="rk122-chk" id="rk122AgreeLb"><input type="checkbox" id="rk122Agree"' + (S.agree ? ' checked' : '') + '><span>위 내용과 <b>작업 중 파손 면책</b>에 동의합니다</span></label>' +
          '<div class="rk122-voice" id="rk122Voice">' +
            /* v926 (218번) — 고객 화면 내부 번호 «(105)» 제거: «음성 녹음 동의»만 */
            '<button type="button" class="rk122-vbtn" id="rk122VoiceBtn" aria-pressed="false">🎙️ 음성 녹음 동의</button>' +
            '<div class="rk122-vdone" id="rk122VoiceDone" hidden><span class="rk122-vok" id="rk122VoiceAttach"><i></i>음성 동의 첨부됨</span><button type="button" class="rk122-vmini" id="rk122VoicePlay">▶ 다시 듣기</button><button type="button" class="rk122-vmini rk122-vdel" id="rk122VoiceDel">삭제</button></div>' +
            '<div class="rk122-vmsg" id="rk122VoiceMsg" hidden></div>' +
          '</div>' +
          '<div class="rk122-err" id="rk122Err" hidden role="alert"></div>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* 4/4 전자 서명 */
  function bodyStep3() {
    var n = Number(S.amount) || 0;
    var nm = S.name ? ('성명: ' + esc(S.name)) : '성명: —';
    var vr = voiceReady();
    var carTxt = [S.plate || '', S.workKind || ''].filter(Boolean).join(' · ');
    return '<div class="rk122-step" data-step="3">' +
      '<div class="rk122-hd"><b class="rk122-ttl" id="rk122Ttl">전자 서명</b><span class="rk122-hint">손가락으로 크게 서명</span></div>' +
      '<div class="rk122-sigmeta" id="rk122SigMeta">현장 확인자 / 차주 서명 · ' + (carTxt ? esc(carTxt) + ' · ' : '') + nm + ' · ' + won(n) + ' (' + feeBasisText() + ')</div>' +
      '<div class="rk122-sigwrap" id="rk122SigWrap"><canvas id="rk122Sig"></canvas><div class="rk122-sighint" id="rk122SigHint">여기에 손가락으로 서명하세요</div></div>' +
      '<div class="rk122-vnote" id="rk122VoiceNote"' + (vr ? '' : ' hidden') + '>🎙️ 음성 동의 첨부됨 · ' + (vr ? fmtDur(S.voice.dur) : '') + ' — 서명 없이도 완료할 수 있어요</div>' +
      '<div class="rk122-err" id="rk122Err" hidden role="alert"></div>' +
    '</div>';
  }

  /* 완료 — 확인서 + 4종 세트 */
  function bodyStep4() {
    var n = Number(S.amount) || 0;
    var amtTxt = won(n) + ' · ' + feeBasisText();
    return '<div class="rk122-step rk122-step-done" data-step="4">' +
      '<div class="rk122-hd"><b class="rk122-ttl" id="rk122Ttl">서명 완료</b><span class="rk122-hint">확인서가 만들어졌어요</span></div>' +
      '<div class="rk122-grid2">' +
        '<div class="rk122-col rk122-col-hero"><div class="rk122-cert-thumb"><img id="rk122CertImg" alt="구난·특수작업 동의서 확인서" src="' + esc(S.cert) + '"></div></div>' +
        '<div class="rk122-col"><div class="rk122-done-info">' +
          '<b>구난·특수작업 동의서</b>' +
          '<span class="amt" id="rk122DoneAmt">' + esc(amtTxt) + '</span>' +
          '<span class="ok" id="rk122SavedTx">자체 보관함(서류)에 저장 중…</span>' +
          '<a class="dl" id="rk122CertDl" download="' + esc(S.fileName || '구난특수작업동의서.png') + '" href="' + esc(S.cert) + '">PNG 내려받기</a>' +
        '</div></div>' +
      '</div>' +
      '<div class="rk122-set3-hd">이어서 만들기 — 같은 조건으로</div>' +
      '<div class="rk122-set4" role="group" aria-label="이어서 만들기 4종 세트">' +
        '<button type="button" class="rk122-set3-btn" data-rk122-set="consent"><i>①</i><b>구난동의서</b><small>완성본 크게 보기</small></button>' +
        '<button type="button" class="rk122-set3-btn" data-rk122-set="annex"><i>②</i><b>별첨 내역표</b><small>항목별 내역</small></button>' +
        '<button type="button" class="rk122-set3-btn" data-rk122-set="invoice"><i>③</i><b>견적·청구서</b><small>공급자·받는자</small></button>' +
        '<button type="button" class="rk122-set3-btn" data-rk122-set="fare"><i>④</i><b>표준 요금 계산서</b><small>국토부 표준 · 부가세 포함</small></button>' +
      '</div>' +
    '</div>';
  }

  function rowHtml() {
    if (S.step === 0) return '<button type="button" class="rk122-back" id="rk122Back" aria-label="뒤로 — 이전 단계로">← 뒤로</button><button type="button" class="rk122-pri" id="rk122Next" aria-label="다음 — 요금으로">다음 →</button>';
    if (S.step === 1) return '<button type="button" class="rk122-back" id="rk122Back" aria-label="뒤로 — 차량·현장으로">← 뒤로</button><button type="button" class="rk122-pri" id="rk122Next" aria-label="요금 확인 — 면책·약관 동의로">요금 확인 →</button>';
    if (S.step === 2) return '<button type="button" class="rk122-back" id="rk122Back" aria-label="뒤로 — 요금으로">← 뒤로</button><button type="button" class="rk122-pri" id="rk122Next" aria-label="동의하고 서명으로">동의하고 서명 →</button>';
    if (S.step === 3) return '<button type="button" class="rk122-back" id="rk122SigClear" aria-label="서명 지우기 — 다시 쓰기">다시 쓰기</button><button type="button" class="rk122-pri" id="rk122SigSave" aria-label="서명 완료 — 확인서 저장">서명 완료 · 확인서 저장</button>';
    return '<button type="button" class="rk122-back" id="rk122Back" aria-label="뒤로 — 전자 서명으로">← 뒤로</button><button type="button" class="rk122-pri" id="rk122CloseBtn" aria-label="닫기 — 이전 화면으로">닫기</button>';
  }

  function setErr(msg) {
    var e = id('rk122Err'); if (!e) return;
    if (msg) { e.hidden = false; e.textContent = msg; } else { e.hidden = true; e.textContent = ''; }
  }
  function paintAmt() {
    var n = Number(S.amount) || 0;
    var amt = id('rk122Amt'), vd = id('rk122VatDisp');
    if (amt) amt.textContent = won(n);
    if (vd) vd.textContent = vatDisp();
    var ex = id('rk122VatEx'), inc = id('rk122VatIn');
    if (ex) { ex.classList.toggle('is-on', S.vat !== 'in'); ex.setAttribute('aria-pressed', S.vat !== 'in' ? 'true' : 'false'); }
    if (inc) { inc.classList.toggle('is-on', S.vat === 'in'); inc.setAttribute('aria-pressed', S.vat === 'in' ? 'true' : 'false'); }
    var kl = id('rk122KmLb');
    if (kl) kl.textContent = S.extraKm > 0 ? ('기본 10km + 추가 ' + S.extraKm + 'km') : '기본 10km 포함';
  }

  function paint() {
    var prog = id('rk122Prog');
    if (prog) prog.textContent = (S.step === 4) ? '완료' : ((S.step + 1) + ' / 4');
    try { H.setAttribute('data-rk122-step', String(S.step)); } catch (eH) {}
    var body = id('rk122Body'); if (!body) return;
    body.innerHTML = (S.step === 0) ? bodyStep0() : (S.step === 1 ? bodyStep1() : (S.step === 2 ? bodyStep2() : (S.step === 3 ? bodyStep3() : bodyStep4())));
    var row = id('rk122Row'); if (row) row.innerHTML = rowHtml();
    if (S.step === 2) paintVoice();
    if (S.step === 3) { requestAnimationFrame(function () { initSig(); fit(); }); }
    requestAnimationFrame(function () { fit(); });
  }
  function showStep(n) {
    n = Math.max(0, Math.min(4, n | 0));
    S.step = n;
    paint();
  }

  /* ── 짧은 화면 자동 축소(스크롤 0) ────────────────────────────────────── */
  function fit() {
    try {
      var step = q('#rk122Body .rk122-step'); if (!step) return;
      step.style.zoom = ''; step.style.width = '';
      var body = id('rk122Body'); if (!body) return;
      var ch = body.clientHeight, sh = body.scrollHeight;
      if (sh > ch + 1 && sh > 0 && ch > 0) {
        var z = Math.max(0.68, (ch / sh) * 0.985);
        step.style.zoom = z.toFixed(3);
        step.style.width = (100 / z).toFixed(2) + '%';
        S.counts.shrinks++;
      }
      S.lastFit = { step: S.step, ch: ch, sh: sh, zoom: step.style.zoom || '1', w: Math.round(window.innerWidth), h: Math.round(window.innerHeight) };
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     history LIFO — 단계마다 1겹 · 뒤로가기 = 정확히 1단계
     ══════════════════════════════════════════════════════════════════════════ */
  function talkDepthNow() {
    try { var s = window.__talkRkStack && window.__talkRkStack(); if (s && typeof s.depth === 'number') return s.depth | 0; } catch (e0) {}
    try { var hs = history.state; if (hs && hs.rkTalk && typeof hs.d === 'number') return hs.d | 0; } catch (e1) {}
    return 0;
  }
  function histState(depth) { return { rkTalk: 1, d: S.baseDepth + depth, k: 'rk122', rk122: 1, rk122d: depth, vd: depth }; }
  function pushDepth() { S.depth++; try { history.pushState(histState(S.depth), '', location.href); } catch (e) {} }

  function onPop(e) {
    if (!S.open) return;
    var st = e && e.state;
    if (st && st.rk122 && (st.rk122d | 0) >= 1) {
      var d = st.rk122d | 0;
      if (d < S.depth) {
        S.depth = d;
        if (S.zoom) {
          S.zoom = false;
          var z = id('rk122Zoom'); if (z) z.hidden = true;
          showStep(Math.min(d - 1, 4));
          setAct('zoom-pop');
          return;
        }
        S.counts.backs++;
        showStep(Math.min(d - 1, 4));
        setAct('pop-back', { depth: d });
      }
      return;
    }
    /* 다른 겹(rk903 등)이 위에 떠 있으면 rk122 는 그대로 — 그 겹이 닫힌 뒤 자기 상태로 돌아온다 */
    if (st && st.rk903) return;
    S.depth = 0;
    hardClose('pop');
  }
  function requestBack() {
    if (!S.open) return;
    if (S.zoom) { closeZoom(); return; }
    var d0 = S.depth, st0 = S.step;
    try { history.back(); } catch (e) { manualBack(); return; }
    setTimeout(function () { if (S.open && S.depth === d0 && S.step === st0) manualBack(); }, 420);
  }
  function manualBack() {
    if (!S.open) return;
    if (S.depth > 1) { S.depth--; S.counts.backs++; showStep(S.depth - 1); setAct('manual-back', { depth: S.depth }); }
    else hardClose('ui');
  }

  /* ══════════════════════════════════════════════════════════════════════════
     열기 · 닫기
     ══════════════════════════════════════════════════════════════════════════ */
  function open(opts) {
    buildDom();
    if (S.open) return state();
    S.open = true; S.step = 0; S.depth = 0;
    S.feeMode = 'std'; S.tier = 1; S.extraKm = 0; S.sur = blankSur();
    S.amount = ''; S.vat = 'in'; S.plate = ''; S.place = ''; S.workKind = ''; S.workMemo = '';
    S.name = ''; S.phone = ''; S.agree = false; S.autoModel = ''; S.autoOk = false;
    S.hasStroke = false; S.cert = ''; S.certMeta = null; S.fileName = ''; S.zoom = false; S.lastFit = null;
    cancelVoice(); S.voice = blankVoice();
    pullAuto();
    recomputeStd();
    S.baseDepth = talkDepthNow();
    S.counts.opens++;
    if (opts && opts.from === 'dispatch') S.counts.fromDone++;
    var root = id('rk122Root'); if (root) root.hidden = false;
    try { H.setAttribute('data-rk122-open', '1'); } catch (e0) {}
    pushDepth();
    showStep(0);
    setAct('open', { from: (opts && opts.from) || 'api' });
    return state();
  }
  function hardClose(reason) {
    if (!S.open) return;
    S.open = false; S.depth = 0; S.zoom = false;
    cancelVoice();
    var z = id('rk122Zoom'); if (z) z.hidden = true;
    var root = id('rk122Root'); if (root) root.hidden = true;
    try { H.removeAttribute('data-rk122-open'); } catch (e0) {}
    S.counts.closes++;
    if (reason === 'pop') S.counts.closesByPop++;
    setAct('close', { reason: reason || '' });
  }
  function closeAll() {
    if (!S.open) return;
    var d = S.depth;
    S.depth = 0;
    hardClose('closeAll');
    try { if (d > 0) history.go(-d); } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     단계 진행 — 1탭 자동 넘김
     ══════════════════════════════════════════════════════════════════════════ */
  function advance(n) {
    S.step = n; S.counts.nexts++;
    pushDepth();
    showStep(n);
    setAct('next', { step: n });
  }
  function goNext() {
    if (!S.open) return false;
    if (S.step === 0) {
      var p = id('rk122Plate'); if (p) S.plate = clean(p.value);
      var pl = id('rk122Place'); if (pl) S.place = clean(pl.value);
      var wm = id('rk122WorkMemo'); if (wm) S.workMemo = clean(wm.value);
      advance(1);
      return true;
    }
    if (S.step === 1) {
      if (!isStd()) {
        var a = id('rk122Amount'); if (a) S.amount = digits(a.value);
        if (!Number(S.amount)) {
          setErr('총 작업 비용(금액)을 입력해 주세요. 국토부 표준 요금은 1탭으로 계산돼요.');
          setAct('amount-miss');
          return false;
        }
      } else recomputeStd();
      setErr('');
      advance(2);
      return true;
    }
    if (S.step === 2) {
      var ck = id('rk122Agree'); S.agree = !!(ck && ck.checked);
      var nm = id('rk122Name'); if (nm) S.name = clean(nm.value);
      var ph = id('rk122Phone'); if (ph) S.phone = clean(ph.value);
      if (!S.agree) {
        var lb = id('rk122AgreeLb'); if (lb) lb.classList.add('is-miss');
        setErr('위 내용과 작업 중 파손 면책에 동의해 주세요.');
        setAct('agree-miss');
        return false;
      }
      var lb2 = id('rk122AgreeLb'); if (lb2) lb2.classList.remove('is-miss');
      setErr('');
      advance(3);
      return true;
    }
    return false;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     4/4 전자 서명 캔버스
     ══════════════════════════════════════════════════════════════════════════ */
  function initSig() {
    var cv = id('rk122Sig'); if (!cv) return false;
    var wrap = cv.parentNode; if (!wrap) return false;
    var w = wrap.clientWidth, h = wrap.clientHeight;
    if (w < 40 || h < 40) return false;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b2a45';
    var drawing = false, last = null;
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (e0) {}
      drawing = true; last = pos(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(last.x + 0.01, last.y + 0.01); ctx.stroke();
      S.hasStroke = true;
      var hint = id('rk122SigHint'); if (hint) hint.style.display = 'none';
      setErr('');
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drawing) return; e.preventDefault();
      var p = pos(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p; S.hasStroke = true;
    });
    var end = function () { if (!drawing) return; drawing = false; last = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', end);
    S.hasStroke = false;
    return true;
  }
  function clearSig() {
    var cv = id('rk122Sig'); if (!cv) return;
    var ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
    S.hasStroke = false;
    var hint = id('rk122SigHint'); if (hint) hint.style.display = '';
    setErr('');
    setAct('sig-clear');
  }

  /* ══════════════════════════════════════════════════════════════════════════
     105번 — 음성 녹음 동의 (서명 대체 가능)
     ══════════════════════════════════════════════════════════════════════════ */
  function voiceReady() { return !!(S.voice.state === 'recorded' && S.voice.blob); }
  function paintVoicePlay() {
    var pl = id('rk122VoicePlay'); if (!pl) return;
    var on = !!(S.voice.audio && S.voice.audio.src && !S.voice.audio.paused);
    pl.textContent = on ? '■ 정지' : '▶ 다시 듣기';
  }
  function paintVoice() {
    var v = S.voice;
    var btn = id('rk122VoiceBtn'), done = id('rk122VoiceDone'), msg = id('rk122VoiceMsg'), att = id('rk122VoiceAttach');
    if (btn) {
      btn.hidden = (v.state === 'recorded');
      btn.classList.toggle('is-rec', v.state === 'recording');
      btn.setAttribute('aria-pressed', v.state === 'recording' ? 'true' : 'false');
      btn.textContent = v.state === 'recording' ? ('● 녹음 중 ' + fmtDur(v.elapsed) + ' · 중지') : '🎙️ 음성 녹음 동의';
    }
    if (done) done.hidden = (v.state !== 'recorded');
    if (att) att.innerHTML = '<i></i>' + (v.state === 'recorded' ? ('음성 동의 첨부됨 · ' + fmtDur(S.voice.dur)) : '음성 동의 첨부됨');
    if (msg) { if (v.msg) { msg.hidden = false; msg.textContent = v.msg; } else { msg.hidden = true; msg.textContent = ''; } }
    paintVoicePlay();
  }
  function paintVoiceTimer() {
    var v = S.voice; if (v.state !== 'recording') return;
    v.elapsed = Math.max(0, Math.floor((now() - v.startAt) / 1000));
    var btn = id('rk122VoiceBtn');
    if (btn) btn.textContent = '● 녹음 중 ' + fmtDur(v.elapsed) + ' · 중지';
  }
  function stopVoiceTracks() {
    var v = S.voice;
    clearInterval(v.timer); v.timer = 0;
    try { if (v.stream) v.stream.getTracks().forEach(function (tk) { try { tk.stop(); } catch (e0) {} }); } catch (e1) {}
    v.stream = null;
  }
  function startVoice() {
    var v = S.voice; if (v.state === 'recording') return false;
    v.msg = '';
    try {
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function' || typeof window.MediaRecorder === 'undefined') {
        v.msg = '이 기기·브라우저에서는 음성 녹음을 지원하지 않아요 — 위 서명란에 서명해 주세요';
        setAct('voice-unsupported'); paintVoice(); toast('이 기기에서는 음성 녹음을 지원하지 않아요'); return false;
      }
      setAct('voice-request'); paintVoice();
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (!S.open || S.step !== 2) { try { stream.getTracks().forEach(function (tk) { tk.stop(); }); } catch (e0) {} return; }
        var mr;
        try { mr = new MediaRecorder(stream); }
        catch (e1) {
          try { stream.getTracks().forEach(function (tk) { tk.stop(); }); } catch (e2) {}
          v.msg = '음성 녹음을 시작하지 못했어요 — 위 서명란에 서명해 주세요'; v.state = 'idle'; paintVoice(); toast('음성 녹음을 시작하지 못했어요'); return;
        }
        v.stream = stream; v.mr = mr; v.chunks = [];
        mr.ondataavailable = function (e) { if (e && e.data && e.data.size) v.chunks.push(e.data); };
        mr.onstop = function () {
          stopVoiceTracks();
          var blob = null;
          try { blob = new Blob(v.chunks, { type: (mr && mr.mimeType) || 'audio/webm' }); } catch (e3) { blob = null; }
          if (blob && blob.size > 0) {
            if (v.url) { try { URL.revokeObjectURL(v.url); } catch (e4) {} }
            v.blob = blob; v.url = URL.createObjectURL(blob);
            v.dur = Math.max(1, Math.round((now() - v.startAt) / 1000)); v.elapsed = v.dur;
            v.state = 'recorded'; v.msg = ''; v.audio = null;
            S.counts.voiceStops++;
            setAct('voice-recorded', { dur: v.dur, size: blob.size });
          } else {
            v.state = 'idle'; v.msg = '녹음된 소리가 없어요 — 다시 시도하거나 위 서명란에 서명해 주세요';
            setAct('voice-empty');
          }
          paintVoice();
        };
        try { mr.start(); } catch (e5) {
          stopVoiceTracks(); v.state = 'idle'; v.msg = '음성 녹음을 시작하지 못했어요 — 위 서명란에 서명해 주세요';
          paintVoice(); toast('음성 녹음을 시작하지 못했어요'); return;
        }
        v.state = 'recording'; v.startAt = now(); v.elapsed = 0; v.msg = '';
        S.counts.voiceStarts++;
        clearInterval(v.timer); v.timer = setInterval(paintVoiceTimer, 250);
        paintVoice(); setAct('voice-start');
      }).catch(function (err) {
        v.state = 'idle';
        v.msg = '마이크를 사용할 수 없어요 — 권한을 허용하거나 위 서명란에 서명해 주세요';
        setAct('voice-denied', { reason: (err && err.name) || 'error' });
        paintVoice(); toast('마이크를 사용할 수 없어요');
      });
    } catch (e6) {
      v.state = 'idle'; v.msg = '마이크를 사용할 수 없어요 — 위 서명란에 서명해 주세요';
      paintVoice(); toast('마이크를 사용할 수 없어요'); return false;
    }
    return true;
  }
  function stopVoice() {
    var v = S.voice; if (v.state !== 'recording') return false;
    clearInterval(v.timer); v.timer = 0;
    try { if (v.mr && v.mr.state !== 'inactive') { v.mr.stop(); return true; } } catch (e0) {}
    stopVoiceTracks(); v.state = 'idle'; v.msg = '녹음을 저장하지 못했어요 — 다시 시도해 주세요'; paintVoice();
    return false;
  }
  function onVoiceBtn() { if (S.voice.state === 'recording') return stopVoice(); return startVoice(); }
  function deleteVoice() {
    var v = S.voice;
    if (v.state === 'recording') { try { if (v.mr && v.mr.state !== 'inactive') { v.mr.onstop = null; v.mr.stop(); } } catch (e0) {} }
    stopVoiceTracks();
    try { if (v.audio) { v.audio.pause(); v.audio.src = ''; } } catch (e1) {}
    if (v.url) { try { URL.revokeObjectURL(v.url); } catch (e2) {} }
    v.state = 'idle'; v.blob = null; v.url = ''; v.dur = 0; v.elapsed = 0; v.chunks = []; v.mr = null; v.audio = null; v.msg = '';
    S.counts.voiceDeletes++;
    paintVoice(); setAct('voice-delete');
    return true;
  }
  function cancelVoice() {
    var v = S.voice;
    if (v.state === 'recording') { try { if (v.mr && v.mr.state !== 'inactive') { v.mr.onstop = null; v.mr.stop(); } } catch (e0) {} }
    stopVoiceTracks();
    try { if (v.audio) { v.audio.pause(); v.audio.src = ''; } } catch (e1) {}
    if (v.url) { try { URL.revokeObjectURL(v.url); } catch (e2) {} }
    v.state = 'idle'; v.blob = null; v.url = ''; v.dur = 0; v.elapsed = 0; v.chunks = []; v.mr = null; v.audio = null;
  }
  function playVoice() {
    var v = S.voice; if (v.state !== 'recorded' || !v.url) return false;
    try {
      if (!v.audio) { v.audio = new Audio(v.url); v.audio.onended = function () { paintVoicePlay(); }; }
      if (v.audio.paused) { try { v.audio.play().then(function () { paintVoicePlay(); }, function () {}); } catch (e1) {} } else { v.audio.pause(); }
      S.counts.voicePlays++;
      paintVoicePlay();
      return true;
    } catch (e2) { return false; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     확인서 PNG (900×1400 · 87더9902 골든 양식)
     ══════════════════════════════════════════════════════════════════════════ */
  var CERT_FONT = '"Noto Sans KR", Pretendard, -apple-system, sans-serif';
  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function wrapText(g, text, x, y, maxW, lh) {
    var words = String(text || '').split(' '); var line = '';
    for (var i = 0; i < words.length; i++) {
      var t = line + (line ? ' ' : '') + words[i];
      if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); line = words[i]; y += lh; }
      else line = t;
    }
    if (line) { g.fillText(line, x, y); y += lh; }
    return y;
  }
  function fitText(g, text, x, y, maxW, size, weight) {
    var s = size;
    while (s > 13) { g.font = (weight || 'bold') + ' ' + s + 'px ' + CERT_FONT; if (g.measureText(String(text)).width <= maxW) break; s--; }
    if (s < size) g.font = (weight || 'bold') + ' ' + s + 'px ' + CERT_FONT;
    g.fillText(String(text), x, y); return s;
  }

  function buildCert(sigData, ts, cb) {
    var W = 900, Hc = 1400;
    var oc = document.createElement('canvas'); oc.width = W; oc.height = Hc;
    var g = oc.getContext('2d');
    var n = Number(S.amount) || 0;
    var feeStd = isStd();
    var vatEx = !feeStd && S.vat !== 'in';
    var supply = vatEx ? n : Math.round(n / 1.1);
    var vatAmt = vatEx ? Math.round(n * 0.1) : (n - supply);
    var total = vatEx ? (n + vatAmt) : n;
    var plate = S.plate || '미입력';
    var placeTxt = S.place || '미입력';
    var workTxt = [S.workKind || '', S.workMemo || ''].filter(Boolean).join(' · ') || '미입력';
    var nameTxt = S.name || '—';
    var phoneTxt = S.phone || '—';
    var hasVoice = voiceReady();

    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, Hc);
    /* 머리띠 */
    var gr = g.createLinearGradient(0, 0, W, 150); gr.addColorStop(0, '#0b5fc4'); gr.addColorStop(1, '#1b84ff');
    g.fillStyle = gr; g.fillRect(0, 0, W, 150);
    g.fillStyle = '#ffffff'; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.font = 'bold 46px ' + CERT_FONT; g.fillText('구난·특수작업 동의서', 46, 76);
    g.font = 'bold 22px ' + CERT_FONT; g.fillStyle = 'rgba(255,255,255,.95)';
    g.fillText('전국렉카연대 · 현장 전자 서명 · ' + ts, 46, 118);

    /* 업체 정보 */
    var y = 170;
    g.fillStyle = '#eff6ff'; g.strokeStyle = '#bfdbfe'; g.lineWidth = 2; rr(g, 42, y, W - 84, 94, 16); g.fill(); g.stroke();
    g.fillStyle = '#0b2a45'; g.font = 'bold 21px ' + CERT_FONT;
    g.fillText('상호: 전국렉카연대  |  대표: 김태중  |  사업자: 427-69-00385', 66, y + 40);
    g.fillStyle = '#33597a'; g.font = 'bold 20px ' + CERT_FONT;
    g.fillText('연락처: 010-4400-4004  |  본 문서는 현장 전자 서명으로 생성됐습니다', 66, y + 74);

    /* 1/4 차량 · 현장 · 작업내역 */
    y = 276;
    g.fillStyle = '#f8fafc'; g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; rr(g, 42, y, W - 84, 258, 18); g.fill(); g.stroke();
    var rows = [
      ['피견인 차량', plate, 30, '#0b5fc4'],
      ['현장 위치', placeTxt, 22, '#0f172a'],
      ['작업 내역', workTxt, 22, '#0f172a'],
      ['현장 확인자', nameTxt + (S.phone ? ('  ·  ' + phoneTxt) : ''), 22, '#0f172a'],
      ['작업 일시', ts, 22, '#0f172a']
    ];
    var ry = y + 46;
    for (var i = 0; i < rows.length; i++) {
      g.fillStyle = '#475569'; g.font = 'bold 20px ' + CERT_FONT; g.fillText(rows[i][0], 66, ry);
      g.fillStyle = rows[i][3];
      g.textAlign = 'right'; fitText(g, rows[i][1], W - 66, ry, 540, rows[i][2], 'bold'); g.textAlign = 'left';
      ry += 42;
    }

    /* 2/4 사전 합의 총 작업 비용 (요금 기준) */
    y = 546;
    g.fillStyle = '#eef6ff'; g.strokeStyle = '#6094d8'; g.lineWidth = 2.5; rr(g, 42, y, W - 84, 148, 18); g.fill(); g.stroke();
    g.textAlign = 'center';
    g.fillStyle = '#334155'; g.font = 'bold 21px ' + CERT_FONT;
    g.fillText(feeStd ? '국토부 표준 요금 · 부가세 포함' : '사전 합의 총 작업 비용', W / 2, y + 38);
    g.fillStyle = '#0b3a5c'; g.font = 'bold 58px ' + CERT_FONT; g.fillText(won(n), W / 2, y + 100);
    g.fillStyle = '#48617e'; g.font = 'bold 19px ' + CERT_FONT;
    var subTx = vatEx
      ? ('협의 · 부가세 별도 (부가세 ' + money(vatAmt) + '원 포함 총액 ' + money(total) + '원)')
      : ((feeStd ? '부가세 포함' : '협의 · 부가세 포함') + ' (공급가 ' + money(supply) + '원 · 부가세 ' + money(vatAmt) + '원)');
    g.fillText(subTx, W / 2, y + 132);
    g.textAlign = 'left';

    /* 동의 본문 */
    g.fillStyle = '#0f172a'; g.font = 'bold 22px ' + CERT_FONT;
    var basisTxt = feeStd ? '국토부 표준 · 부가세 포함' : (vatEx ? '부가세 별도' : '부가세 포함');
    var agree = '본인은 위 차량(' + plate + ')의 현장 사고 구난·크레인·특수작업에 대한 작업 내용과 총 작업 비용 ' + won(n) + '(' + basisTxt + ')에 사전 설명을 듣고 동의하며, 작업 완료 후 위 비용 지급을 확약합니다.';
    y = wrapText(g, agree, 52, 726, W - 104, 34) + 8;

    /* 파손 면책 */
    var wy = y;
    g.fillStyle = '#fff1f2'; g.strokeStyle = '#fda4af'; g.lineWidth = 2; rr(g, 42, wy, W - 84, 186, 16); g.fill(); g.stroke();
    g.fillStyle = '#9f1239'; g.font = 'bold 22px ' + CERT_FONT; g.fillText('[' + WAIVER_TITLE + ']', 66, wy + 40);
    g.fillStyle = '#7f1d3a'; g.font = 'bold 21px ' + CERT_FONT;
    wrapText(g, WAIVER_BODY, 66, wy + 74, W - 132, 32);
    y = wy + 186 + 16;

    /* 4/4 현장 확인자 / 차주 서명 */
    var sy = y; var shh = 1320 - sy; if (shh < 240) shh = 240;
    g.fillStyle = '#ffffff'; g.strokeStyle = '#60a5fa'; g.lineWidth = 2.5; rr(g, 42, sy, W - 84, shh, 18); g.fill(); g.stroke();
    g.fillStyle = '#0b2a45'; g.font = 'bold 24px ' + CERT_FONT; g.fillText('현장 확인자 / 차주 서명', 66, sy + 42);
    g.fillStyle = '#1e3a5f'; g.font = 'bold 20px ' + CERT_FONT;
    g.fillText('성명: ' + nameTxt + '    연락처: ' + phoneTxt, 66, sy + 76);
    if (hasVoice) {
      g.fillStyle = '#047857'; g.font = 'bold 19px ' + CERT_FONT; g.textAlign = 'right';
      g.fillText('음성 녹음 동의 첨부 · ' + fmtDur(S.voice.dur) + ' (서명 대체)', W - 66, sy + 76);
      g.textAlign = 'left';
    }

    function finish(img) {
      try {
        if (img) {
          var maxW = W - 160, maxH = Math.max(110, shh - 120);
          var sc = Math.min(maxW / img.width, maxH / img.height);
          var dw = Math.round(img.width * sc), dh = Math.round(img.height * sc);
          var dx = Math.round((W - dw) / 2), dy = sy + 96 + Math.round((maxH - dh) / 2);
          g.drawImage(img, dx, dy, dw, dh);
        } else if (hasVoice) {
          g.fillStyle = '#047857'; g.font = 'bold 28px ' + CERT_FONT; g.textAlign = 'center';
          g.fillText('음성 녹음 동의로 서명을 대체 · ' + fmtDur(S.voice.dur), W / 2, sy + 96 + Math.round((shh - 120) / 2));
          g.textAlign = 'left';
        }
      } catch (e0) {}
      g.fillStyle = '#6b7280'; g.font = 'bold 17px ' + CERT_FONT; g.textAlign = 'center';
      g.fillText('전국렉카연대 · 대표 김태중 · 사업자 427-69-00385 · 010-4400-4004 · ' + ts, W / 2, Hc - 28);
      g.textAlign = 'left';
      var url = '';
      try { url = oc.toDataURL('image/png'); } catch (e1) { url = ''; }
      if (cb) cb(url, { amount: n, feeMode: S.feeMode, vat: S.vat, amountText: won(n), vatText: feeBasisText(), supply: supply, vatAmt: vatAmt, total: total, plate: plate, place: placeTxt, work: workTxt, name: nameTxt, phone: phoneTxt, hasSig: !!sigData, voice: hasVoice ? { dur: S.voice.dur, durText: fmtDur(S.voice.dur) } : null, ts: ts, w: W, h: Hc });
    }
    if (!sigData) { finish(null); return; }
    var img = new Image();
    img.onload = function () { finish(img); };
    img.onerror = function () { finish(null); };
    img.src = sigData;
  }

  function save() {
    if (!S.open || S.step !== 3) return false;
    var hasSig = S.hasStroke, hasVoice = voiceReady();
    if (!hasSig && !hasVoice) {
      setErr('아래 서명란에 손가락으로 서명하거나, 🎙️ 음성 녹음 동의로 음성을 남겨 주세요.');
      setAct('save-blocked');
      return false;
    }
    setErr('');
    var d = new Date();
    var ts = fmtTs(d);
    var sigData = null;
    if (hasSig) { var cv = id('rk122Sig'); if (cv) { try { sigData = cv.toDataURL('image/png'); } catch (e0) {} } }
    S.fileName = '구난특수작업동의서_' + (S.plate || '현장').replace(/\s+/g, '') + '_' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '_' + pad(d.getHours()) + pad(d.getMinutes()) + '.png';
    setAct('cert-building');
    buildCert(sigData, ts, function (url, meta) {
      if (!S.open) return;
      if (!url) { setErr('확인서 이미지를 만들지 못했어요. 다시 시도해 주세요.'); return; }
      S.cert = url; S.certMeta = meta; S.counts.saves++;
      saveCertToVault(url);
      S.step = 4; pushDepth(); showStep(4);
      setAct('saved', { len: url.length, voice: meta.voice ? meta.voice.dur : 0 });
    });
    return true;
  }

  function saveCertToVault(url) {
    try {
      if (window.__rk101 && typeof window.__rk101.addDocBlob === 'function') {
        var bin = atob(url.split(',')[1]); var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        var blob = new Blob([arr], { type: 'image/png' });
        var note = '현장 전자 서명' + (S.voice.dur ? (' · 음성 동의 ' + fmtDur(S.voice.dur)) : '') + ' · ' + feeBasisText();
        window.__rk101.addDocBlob('구난·특수작업 동의서 확인서', blob, note).then(function (r) {
          var tx = id('rk122SavedTx');
          if (tx) tx.textContent = r ? '자체 보관함(서류)에 저장했어요' : '보관함 저장 실패 — PNG 내려받기로 저장해 주세요';
        }, function () { var tx = id('rk122SavedTx'); if (tx) tx.textContent = 'PNG 내려받기로 저장해 주세요'; });
        return true;
      }
    } catch (e0) {}
    var tx2 = id('rk122SavedTx');
    if (tx2) tx2.textContent = '확인서를 만들었어요 — PNG 내려받기로 저장해 주세요';
    return false;
  }

  /* ── 이어서 만들기 4종 세트 동선 — 전부 rk903 3단계 직행 (옛 rk877 제거) ── */
  function openZoom() {
    if (!S.cert) return false;
    S.zoom = true; S.counts.certViews++;
    var z = id('rk122Zoom'), im = id('rk122ZoomImg'), dl = id('rk122ZoomDl');
    if (im) im.src = S.cert;
    if (dl) { dl.href = S.cert; dl.download = S.fileName || '구난특수작업동의서.png'; }
    if (z) z.hidden = false;
    pushDepth();
    setAct('cert-zoom');
    return true;
  }
  /* LIFO: 확인서 모달 1겹만 되돌림 — popstate(onPop)가 모달만 닫는다 */
  function closeZoom() {
    if (!S.zoom) return;
    var d0 = S.depth;
    try { history.back(); } catch (e) {
      S.zoom = false; var z = id('rk122Zoom'); if (z) z.hidden = true; if (S.depth > 1) S.depth--;
      return;
    }
    setTimeout(function () {
      if (S.open && S.zoom && S.depth === d0) { S.zoom = false; var z2 = id('rk122Zoom'); if (z2) z2.hidden = true; if (S.depth > 1) S.depth--; }
    }, 420);
  }
  function openFareDoc() {
    S.counts.fareOpens++;
    try {
      if (window.__rk903 && typeof window.__rk903.open === 'function') {
        window.__rk903.open('fare', { from: 'consent', prefill: { tier: S.tier, extraKm: S.extraKm, sur: clone(S.sur) } });
        setAct('open-fare');
        return true;
      }
    } catch (e0) {}
    toast('표준 요금 계산서를 찾지 못했어요');
    return false;
  }
  function onSet(kind) {
    S.counts.setClicks++;
    if (kind === 'consent') { openZoom(); return true; }
    if (kind === 'fare') return openFareDoc();
    if (kind === 'annex') {
      S.counts.annexOpens++;
      try { if (window.__rk903 && typeof window.__rk903.open === 'function') { window.__rk903.open('annex', { from: 'consent' }); setAct('set-annex'); return true; } } catch (e0) {}
      toast('별첨 내역표를 찾지 못했어요'); return false;
    }
    if (kind === 'invoice') {
      S.counts.invoiceOpens++;
      try { if (window.__rk903 && typeof window.__rk903.open === 'function') { window.__rk903.open('invoice', { from: 'consent' }); setAct('set-invoice'); return true; } } catch (e1) {}
      toast('견적·청구서를 찾지 못했어요'); return false;
    }
    return false;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     이벤트
     ══════════════════════════════════════════════════════════════════════════ */
  function onDocClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    /* ① 레키톡 «+» 서랍 «구난동의서» → 100% 확장 원터치 4단계 직행 (카드 추가 가로채기 차단) */
    if (t.closest('.rk71-plus-item[data-kind="consent"]')) {
      e.preventDefault(); e.stopPropagation();
      try { if (window.__rk71Chat && window.__rk71Chat.closePlus) window.__rk71Chat.closePlus(); } catch (e0) {}
      open({ from: 'drawer' });
      return;
    }
    /* ② 출동접수 접수 완료(stage 4) «구난동의서 4단계 서명» */
    if (t.closest('#rk122GoFromDone')) {
      e.preventDefault(); e.stopPropagation();
      open({ from: 'dispatch' });
      return;
    }
    if (!S.open) return;
    if (t.closest('#rk122TopBack') || t.closest('#rk122Back')) { e.preventDefault(); e.stopPropagation(); pulse(8); requestBack(); return; }
    if (t.closest('#rk122Next')) { e.preventDefault(); e.stopPropagation(); pulse(8); goNext(); return; }
    /* 1/4 */
    if (t.closest('#rk122Repull')) { e.preventDefault(); e.stopPropagation(); pulse(8); S.autoOk = false; pullAuto(); paint(); toast('내 정보에서 다시 채웠어요'); setAct('repull'); return; }
    var wk = t.closest('[data-rk122-work]');
    if (wk) { e.preventDefault(); e.stopPropagation(); pulse(8); S.workKind = wk.getAttribute('data-rk122-work'); paint(); setAct('work-kind', { k: S.workKind }); return; }
    /* 2/4 — 요금 방식 · 국토부 표준 · 협의 */
    if (t.closest('#rk122FeeStd')) { e.preventDefault(); e.stopPropagation(); pulse(8); if (S.feeMode !== 'std') { S.feeMode = 'std'; recomputeStd(); paint(); setAct('fee-mode', { mode: 'std' }); } return; }
    if (t.closest('#rk122FeeNeg')) { e.preventDefault(); e.stopPropagation(); pulse(8); if (S.feeMode !== 'neg') { S.feeMode = 'neg'; S.vat = 'in'; S.amount = String(stdTotal()); paint(); setAct('fee-mode', { mode: 'neg' }); } return; }
    var tr = t.closest('[data-rk122-tier]');
    if (tr) { e.preventDefault(); e.stopPropagation(); pulse(8); S.tier = Number(tr.getAttribute('data-rk122-tier')) || 1; recomputeStd(); paint(); setAct('tier', { tier: S.tier }); return; }
    if (t.closest('#rk122KmPlus')) { e.preventDefault(); e.stopPropagation(); pulse(8); S.extraKm = Math.min(200, (S.extraKm || 0) + 10); recomputeStd(); paint(); setAct('km', { extraKm: S.extraKm }); return; }
    if (t.closest('#rk122KmMinus')) { e.preventDefault(); e.stopPropagation(); pulse(8); S.extraKm = Math.max(0, (S.extraKm || 0) - 10); recomputeStd(); paint(); setAct('km', { extraKm: S.extraKm }); return; }
    var sr = t.closest('[data-rk122-sur]');
    if (sr) { e.preventDefault(); e.stopPropagation(); pulse(8); var sk = sr.getAttribute('data-rk122-sur'); S.sur[sk] = !S.sur[sk]; recomputeStd(); paint(); setAct('surcharge', { key: sk, on: S.sur[sk] }); return; }
    if (t.closest('#rk122OpenFare')) { e.preventDefault(); e.stopPropagation(); pulse(8); openFareDoc(); return; }
    if (t.closest('#rk122VatEx')) { e.preventDefault(); e.stopPropagation(); pulse(8); S.vat = 'ex'; paintAmt(); setAct('vat', { mode: S.vat }); return; }
    if (t.closest('#rk122VatIn')) { e.preventDefault(); e.stopPropagation(); pulse(8); S.vat = 'in'; paintAmt(); setAct('vat', { mode: S.vat }); return; }
    if (t.closest('#rk122SigClear')) { e.preventDefault(); e.stopPropagation(); clearSig(); return; }
    if (t.closest('#rk122SigSave')) { e.preventDefault(); e.stopPropagation(); save(); return; }
    if (t.closest('#rk122VoiceBtn')) { e.preventDefault(); e.stopPropagation(); onVoiceBtn(); return; }
    if (t.closest('#rk122VoicePlay')) { e.preventDefault(); e.stopPropagation(); playVoice(); return; }
    if (t.closest('#rk122VoiceDel')) { e.preventDefault(); e.stopPropagation(); deleteVoice(); return; }
    if (t.closest('#rk122CloseBtn')) { e.preventDefault(); e.stopPropagation(); closeAll(); return; }
    if (t.closest('#rk122ZoomClose')) { e.preventDefault(); e.stopPropagation(); closeZoom(); return; }
    var sb = t.closest('[data-rk122-set]');
    if (sb) { e.preventDefault(); e.stopPropagation(); pulse(8); onSet(sb.getAttribute('data-rk122-set')); return; }
  }
  function onDocInput(e) {
    var t = e.target; if (!t || !t.id || !S.open) return;
    if (t.id === 'rk122Amount') {
      var dg = digits(t.value);
      if (dg !== t.value) t.value = dg;
      S.amount = dg;
      var amt = id('rk122Amt'), vd = id('rk122VatDisp');
      if (amt) amt.textContent = won(Number(dg) || 0);
      if (vd) vd.textContent = vatDisp();
    } else if (t.id === 'rk122Name') { S.name = clean(t.value); }
    else if (t.id === 'rk122Phone') {
      /* v926 (218번) — «010-» 자동 입력 + 숫자만 쳐도 하이픈 자동 완성 (010-1234-5678) */
      var phv = rk926FmtPhone(t.value);
      if (phv !== t.value) { try { t.value = phv; } catch (eP0) {} }
      S.phone = phv;
    }
    else if (t.id === 'rk122Plate') { S.plate = clean(t.value); }
    else if (t.id === 'rk122Place') { S.place = clean(t.value); }
    else if (t.id === 'rk122WorkMemo') { S.workMemo = clean(t.value); }
  }
  function onDocChange(e) {
    var t = e.target; if (!t || !t.id || !S.open) return;
    if (t.id === 'rk122Agree') {
      S.agree = !!t.checked;
      if (t.checked) { var lb = id('rk122AgreeLb'); if (lb) lb.classList.remove('is-miss'); setErr(''); }
    }
  }
  function onDocKey(e) {
    if (!S.open) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (S.zoom) closeZoom(); else requestBack(); }
  }
  function onResize() {
    if (!S.open) return;
    clearTimeout(S.rzT);
    S.rzT = setTimeout(function () { fit(); if (S.step === 3) initSig(); }, 180);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     출동접수 접수 완료(stage 4) «구난동의서 4단계 서명» 버튼 주입
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try {
      var st = null;
      try { st = (window.__rk67 && window.__rk67.state) ? window.__rk67.state() : null; } catch (e0) {}
      var bar = id('rk866DoneBar');
      if (st && st.open && st.stage === 4 && bar) {
        if (!id('rk122GoFromDone')) {
          var b = document.createElement('button');
          b.type = 'button'; b.id = 'rk122GoFromDone';
          b.setAttribute('aria-label', '구난동의서 원터치 4단계 서명');
          b.innerHTML = '<i>📝</i><b>구난동의서 4단계 서명</b><small>차량·요금·면책·서명</small>';
          var body = id('rk67Body');
          if (body && bar.parentNode === body) body.insertBefore(b, bar);
          else if (bar.parentNode) bar.parentNode.insertBefore(b, bar);
          S.counts.godoneInjected++;
        }
        if (H.getAttribute('data-rk122-done') !== '1') { try { H.setAttribute('data-rk122-done', '1'); } catch (e1) {} }
      } else {
        if (H.getAttribute('data-rk122-done')) { try { H.removeAttribute('data-rk122-done'); } catch (e2) {} }
        if (!st || !st.open) { var g = id('rk122GoFromDone'); if (g && g.parentNode) g.parentNode.removeChild(g); }
      }
    } catch (e3) {}
  }

  function state() {
    var root = id('rk122Root');
    return {
      version: VERSION, open: S.open, step: S.step, depth: S.depth, baseDepth: S.baseDepth,
      rootHidden: root ? root.hidden : null,
      feeMode: S.feeMode, tier: S.tier, extraKm: S.extraKm, sur: clone(S.sur), surPct: surPct(), std: stdInfo(),
      amount: S.amount, vat: S.vat, plate: S.plate, place: S.place, workKind: S.workKind, workMemo: S.workMemo,
      name: S.name, phone: S.phone, agree: S.agree, autoOk: S.autoOk, autoModel: S.autoModel,
      hasStroke: S.hasStroke, cert: !!S.cert, certLen: (S.cert || '').length, fileName: S.fileName || '', zoom: S.zoom,
      voice: { state: S.voice.state, dur: S.voice.dur, elapsed: S.voice.elapsed, msg: S.voice.msg, hasBlob: !!(S.voice.blob && S.voice.blob.size) },
      counts: clone(S.counts), lastAct: S.lastAct ? clone(S.lastAct) : null, lastFit: S.lastFit ? clone(S.lastFit) : null, ticks: S.ticks
    };
  }

  function init() {
    buildDom();
    try { document.addEventListener('click', onDocClick, true); } catch (e0) {}
    try { document.addEventListener('input', onDocInput, true); } catch (e1) {}
    try { document.addEventListener('change', onDocChange, true); } catch (e2) {}
    try { document.addEventListener('keydown', onDocKey, true); } catch (e3) {}
    try { window.addEventListener('popstate', onPop); } catch (e4) {}
    try { window.addEventListener('resize', onResize); } catch (e5) {}
    tick();
    try { setInterval(tick, 140); } catch (e6) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk122 = {
    version: VERSION, WAIVER: { title: WAIVER_TITLE, body: WAIVER_BODY }, TIERS: TIERS,
    open: open, close: closeAll, back: requestBack, next: goNext, save: save, fit: fit,
    /* 음성 «동의서 싸인/서명 띄워 줘» — 4/4 전자서명란 직행. LIFO: 1/4→2/4→3/4→4/4 겹을 차례로 쌓아 뒤로가기 4/4→3/4→2/4→1/4→닫힘 */
    openSign: function (opts) {
      open(opts || { from: 'voice72' });
      if (S.step === 0) advance(1);
      if (S.step === 1) advance(2);
      if (S.step === 2) advance(3);
      return state();
    },
    setAmount: function (v) { S.amount = digits(v); var a = id('rk122Amount'); if (a) a.value = S.amount; paintAmt(); return S.amount; },
    setVat: function (m) { S.vat = (m === 'in') ? 'in' : 'ex'; paintAmt(); return S.vat; },
    setFeeMode: function (m) { S.feeMode = (m === 'neg') ? 'neg' : 'std'; recomputeStd(); paint(); return S.feeMode; },
    setTier: function (n) { S.tier = Math.max(1, Math.min(5, Number(n) || 1)); recomputeStd(); paint(); return S.tier; },
    addKm: function (n) { S.extraKm = Math.max(0, Math.min(200, (S.extraKm || 0) + (Number(n) || 0))); recomputeStd(); paint(); return S.extraKm; },
    toggleSur: function (k) { if (S.sur[k] != null) { S.sur[k] = !S.sur[k]; recomputeStd(); paint(); } return clone(S.sur); },
    openFare: openFareDoc,
    state: state
  };
})();
