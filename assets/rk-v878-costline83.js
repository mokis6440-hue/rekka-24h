/*! rk-v878-costline83.js — 83번 관리자 전용 [비용·결제 라인] 통합 현황표 (실서버 배포 v878 · 관리자 전용)
   ──────────────────────────────────────────────────────────────────────────
   · 관리자 세션에서만 동작(철벽 분리): isAdmin() = localStorage rk_admin_key_v1='4984'
     또는 __talk.state.adminUnlocked 또는 rk_admin_device_v1(기기 토큰).
     비관리자 세션에서는 ① 홈 위젯 카드 0 ② ▦ 전체 관리자 타일 0 ③ 오버레이 DOM 미생성 · open() 차단.
   · 홈 캐러셀 «[작업중] 비용·결제 라인» 위젯 1탭 → 오버레이 #rk878Root
     ├ 상단 요약 KPI 3칸: 고정 월 비용 0원 · 현재 충전 잔액(솔라피 10,255원 / OpenAI 월 예산 $5.995 / $10.00 (59.95%)) · 자동결제 상태 0건 ON
     ├ 세무 중복 공제 주의 1줄 배너(고정): 솔라피는 카드전표가 아닌 익월 5일 월합계 세금계산서로 공제
     ├ 필터 칩 4종: 전체 / 무료 / 선불 수동 / 월 고정
     ├ 업체별 세로 카드 8곳(시드): Anthropic Claude API(직접 충전 버튼) · OpenAI API · 솔라피 (SOLAPI) · Cloudflare (Workers · KV · DP_KV) ·
     │   GitHub Pages · Open-Meteo · ITS · 경찰청 UTIC · Google Play Console · AI 운영 도구
     ├ [＋ 업체 추가] 간이 로컬 폼(업체명·용도·결제방식·금액·자동결제 여부·알림 기준·증빙 메모) → localStorage rk_costline83_v1
     │   (민감정보 안내 문구 · 10자리 이상 숫자/키 패턴 입력 거부)
     └ [← 뒤로] LIFO: 추가 폼 ← 목록 ← 닫힘 (history.pushState/popstate)
   · 수치 출처: 2026-12-29 16:43 기준 수동 확인값을 초기 시드로 넣고 화면에 «수동 기준표 · 2026-12-29» 배지로 정직 표시.
     실서버 자동 조회·API 키·카드번호·계좌번호·개인번호는 0건.
   · rk-v871 ~ rk-v877 파일은 무수정. 이 파일은 talk.html 뒤에 얹는 독립 레이어입니다.
   · 검증 API: window.__rk878 = { version, state(), open(), close(), back(), goto(v), setFilter(f),
       addCompany(item), removeCustom(id), kpis(), companies(), ensureWidget(), ensureTile(), isAdmin() }
   ────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk878 && window.__rk878.version === '878') return;

  var VERSION = '878';
  var WIP_KEY = 'wipcost83';
  var STORE_KEY = 'rk_costline83_v1';
  var SNAP_DATE = '2026-12-29';
  var SNAP_BADGE = '수동 기준표 · 2026-12-29';
  var TAX_BANNER = '솔라피는 카드전표가 아닌 익월 5일 월합계 세금계산서로 공제';
  var PAY_LABEL = { free: '무료', prepaid: '선불 수동', monthly: '월 고정' };
  var FILTERS = [
    { key: 'all', label: '전체' },
    { key: 'free', label: '무료' },
    { key: 'prepaid', label: '선불 수동' },
    { key: 'monthly', label: '월 고정' }
  ];

  /* ── 0. 초기 시드 8곳 (2026-12-29 실영수증 확인값 · 결제수단: 끝자리/수단만 · 전체 카드번호 0건) ── */
  var SEED = [
    /* v942e (310번) — Anthropic Claude 직접 충전: 공식 결제 페이지 직링크(새 창 · noopener noreferrer) */
    { id: 'anthropic', name: 'Anthropic Claude API', purpose: 'AI 개발·긴 문서 담당', payType: 'prepaid', auto: false,
      pay: '수동 직접 충전 (자동 결제 OFF)',
      plan: 'Claude API 선불 크레딧', extra: '필요할 때 직접 충전',
      rows: [['알림', '크레딧 부족 메일 오면 바로 알림'], ['증빙', '해외 인보이스(종소세 경비)']],
      direct: { label: 'Anthropic Claude 직접 충전', href: 'https://platform.claude.com/spending/billing',
        note: '자동 충전 꺼짐 확인 · 1년 만료 · 환불 불가' } },
    { id: 'openai', name: 'OpenAI API', purpose: 'AI 두뇌·음성·판독', payType: 'prepaid', auto: false,
      pay: 'mastercard 5320 (선불 수동)',
      plan: 'gpt-6-luna / gpt-6.1-terra / gpt-realtime-2.1-mini', extra: '월 예산 $5.995 / $10.00 (59.95%)', budgetPct: 59.95,
      rows: [['메모', '12-09 $33.00 충전'], ['알림', '10분 소진 감시 · 80%($8.00)'], ['증빙', '해외 인보이스(종소세 경비)'], ['주의', 'TTS 롤백 2027-01-06 종료', 'warn']],
      link: 'https://platform.openai.com/usage' },
    { id: 'solapi', name: '솔라피 (SOLAPI)', purpose: '문자·알림톡 발송', payType: 'prepaid', auto: false,
      pay: '롯데카드 9024 (일시불)',
      plan: '10,255원', extra: '(12-29 10,000원 충전)',
      rows: [['알림', '소진 전 사전 보고'], ['증빙', '익월 5일 월합계 세금계산서(중복 공제 금지)']],
      link: 'https://console.solapi.com' },
    { id: 'cloudflare', name: 'Cloudflare (Workers · KV · DP_KV)', purpose: '서버·저장소', payType: 'free', auto: false,
      pay: '미연결 (무료 0원)',
      plan: '무료 0원', extra: '초과 시 월 $5 정액',
      rows: [['알림', '70~80% 메일 감시'], ['증빙', '해외 인보이스(전환 시)']],
      link: 'https://dash.cloudflare.com' },
    { id: 'github', name: 'GitHub Pages', purpose: '앱 프런트 배포', payType: 'free', auto: false,
      pay: '미연결 (무료 0원)',
      plan: '무료 0원', extra: '',
      rows: [['증빙', '—']],
      link: 'https://github.com/settings/billing' },
    { id: 'openapi', name: 'Open-Meteo · ITS · 경찰청 UTIC', purpose: '날씨·고속도로/시내도로 CCTV', payType: 'free', auto: false,
      pay: '미연결 (무료 공공/공개 API)',
      plan: '무료 공공/공개 API 0원', extra: '',
      rows: [['증빙', '—'], ['비고', 'UTIC 고정 IP 연동 대기']],
      link: 'https://open-meteo.com' },
    { id: 'playconsole', name: 'Google Play Console', purpose: '안드로이드 앱 배포', payType: 'prepaid', auto: false,
      pay: '개발자 등록 기결제 (끝자리 미확인)',
      plan: '개발자 등록(기결제)', extra: '',
      rows: [['증빙', '—'], ['상태', '프로덕션 신청 대기', 'good']],
      link: 'https://play.google.com/console' },
    { id: 'aitools', name: 'AI 운영 도구', purpose: '피클(무료) · 뮤즈(Muse Tokens)', payType: 'prepaid', auto: false,
      pay: 'Google Play → Toss: 목인*',
      plan: '12-29 38,000원 (VAT 포함)', extra: 'Muse Tokens 15,000원 + 피클 일일 한도 초기화 티켓 5장 23,000원 = 총 38,000원 (VAT 포함)',
      rows: [['증빙', '종소세 경비 구분(부가세 별도 확인)']],
      link: 'https://play.google.com/store/account/subscriptions' }
  ];

  /* ── 1. 도우미 ──────────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function qs(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qsa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function clone(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }
  function money(n) { return (Number(n) || 0).toLocaleString('en-US'); }
  function numOf(v) { var d = String(v == null ? '' : v).replace(/[^0-9]/g, ''); return d ? Number(d) : 0; }
  function pulse() { try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(8); } catch (e0) {} }
  function now() { return Date.now(); }
  function lsAdminKey() { try { return String(localStorage.getItem('rk_admin_key_v1') || ''); } catch (e) { return ''; } }
  function lsDevice() { try { return String(localStorage.getItem('rk_admin_device_v1') || ''); } catch (e) { return ''; } }

  /* 관리자 세션 판정 — rk-v823 전체메뉴 isAdmin 과 동일 기준 */
  function isAdmin() {
    try { if (lsAdminKey() === '4984') return true; } catch (e0) {}
    try { var T = window.__talk; if (T && T.state && T.state.adminUnlocked) return true; } catch (e1) {}
    try { var dt = lsDevice(); if (dt && dt.length >= 8) return true; } catch (e2) {}
    return false;
  }

  /* ── 2. 상태 ───────────────────────────────────────────────────────────── */
  var S = {
    built: false, loaded: false, open: false, opens: 0, closes: 0, blocked: 0,
    view: 'list', nav: ['list'], filter: 'all',
    custom: [], seq: 0, pendingNew: '',
    tile: { added: false, rebuilds: 0 },
    widget: { added: false },
    toast: { text: '', hidden: true, at: 0 }, toastTimer: 0,
    counts: { opens: 0, closes: 0, filterClicks: 0, adds: 0, deletes: 0, deletesRejected: 0, histBacks: 0, widgetOpens: 0, tileOpens: 0, invalidSaves: 0, sensitiveBlocked: 0 },
    lastAct: null
  };
  function setAct(k, d) { S.lastAct = { k: k, at: now(), d: d || null }; }
  function toast(text) {
    var t = id('rk878Toast'); if (!t) return;
    t.textContent = text; t.hidden = false;
    S.toast = { text: text, hidden: false, at: now() };
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () { var e = id('rk878Toast'); if (e) e.hidden = true; S.toast.hidden = true; }, 2400);
  }

  /* ── 3. 데이터 (시드 + 로컬 추가분) ─────────────────────────────────────── */
  function loadCustom() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return [];
      var arr = JSON.parse(raw);
      if (!Object.prototype.toString.call(arr).includes('Array')) return [];
      var out = [];
      for (var i = 0; i < arr.length; i++) {
        var x = arr[i];
        if (!x || !x.name) continue;
        out.push(normalizeCustom(x));
      }
      return out;
    } catch (e) { return []; }
  }
  function normalizeCustom(x) {
    var pt = (x.payType === 'free' || x.payType === 'prepaid' || x.payType === 'monthly') ? x.payType : 'prepaid';
    var c = {
      id: String(x.id || ('c' + Math.random().toString(36).slice(2, 8))),
      custom: true,
      name: String(x.name || '').slice(0, 60),
      purpose: String(x.purpose || '').slice(0, 80),
      payType: pt,
      auto: !!x.auto,
      amount: String(x.amount || '').slice(0, 40),
      pay: String(x.pay || '').slice(0, 60),
      plan: String(x.plan || x.amount || (pt === 'free' ? '무료 0원' : '—')).slice(0, 80),
      extra: String(x.extra || '직접 추가 · 이 기기에 저장').slice(0, 80),
      rows: [],
      link: ''
    };
    var alert = String(x.alert || '').slice(0, 120);
    var tax = String(x.tax || '').slice(0, 120);
    if (alert) c.rows.push(['알림', alert]);
    if (tax) c.rows.push(['증빙', tax]);
    return c;
  }
  function saveCustom() { try { localStorage.setItem(STORE_KEY, JSON.stringify(S.custom)); } catch (e) {} }
  function readStoreRaw() { try { return localStorage.getItem(STORE_KEY) || ''; } catch (e) { return ''; } }
  function companies() { return SEED.concat(S.custom); }
  function seedById(k) { for (var i = 0; i < SEED.length; i++) if (SEED[i].id === k) return SEED[i]; return null; }
  function visibleCompanies() {
    var all = companies();
    if (S.filter === 'all') return all;
    return all.filter(function (c) { return c.payType === S.filter; });
  }
  function kpis() {
    var monthly = 0;
    for (var i = 0; i < S.custom.length; i++) { var c = S.custom[i]; if (c.payType === 'monthly') monthly += numOf(c.amount); }
    for (var j = 0; j < SEED.length; j++) { if (SEED[j].payType === 'monthly') monthly += numOf(SEED[j].amount); }
    var all = companies(), autoOn = 0;
    for (var k = 0; k < all.length; k++) if (all[k].auto) autoOn++;
    var sol = seedById('solapi'), oa = seedById('openai');
    return {
      fixedMonthly: monthly, fixedMonthlyText: money(monthly) + '원',
      solapiBalance: sol ? sol.plan : '10,255원',
      openaiBudget: oa ? oa.extra : '월 예산 $5.995 / $10.00 (59.95%)',
      autoOn: autoOn, autoText: autoOn + '건 ON',
      autoSub: autoOn === 0 ? '전원 수동/무료' : ('자동결제 켜진 업체 ' + autoOn + '곳')
    };
  }

  /* ── 4. 렌더 ────────────────────────────────────────────────────────────── */
  function renderKpis() {
    var k = kpis();
    var v1 = id('rk878Kpi1V'), s1 = id('rk878Kpi1S'), v2 = id('rk878Kpi2V'), s2 = id('rk878Kpi2S'), v3 = id('rk878Kpi3V'), s3 = id('rk878Kpi3S');
    if (v1) v1.textContent = k.fixedMonthlyText;
    if (s1) s1.textContent = k.fixedMonthly > 0 ? '월 고정 항목 합계' : '현재 무료 플랜 기준 · 전환 예정 별도';
    if (v2) v2.textContent = '솔라피 ' + k.solapiBalance;
    if (s2) s2.textContent = 'OpenAI ' + k.openaiBudget;
    if (v3) v3.textContent = k.autoText;
    if (s3) s3.textContent = k.autoSub;
  }
  function renderChips() {
    var el = id('rk878Chips'); if (!el) return;
    var all = companies(), cnt = { all: all.length, free: 0, prepaid: 0, monthly: 0 };
    for (var i = 0; i < all.length; i++) if (cnt[all[i].payType] != null) cnt[all[i].payType]++;
    var h = '';
    for (var f = 0; f < FILTERS.length; f++) {
      var ft = FILTERS[f], on = S.filter === ft.key;
      h += '<button type="button" class="rk878-chip' + (on ? ' is-on' : '') + '" data-f="' + ft.key + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '">'
        + esc(ft.label) + ' <em>' + cnt[ft.key] + '</em></button>';
    }
    el.innerHTML = h;
  }
  function cardHtml(c) {
    var pay = (c.payType === 'free' || c.payType === 'prepaid' || c.payType === 'monthly') ? c.payType : 'free';
    var rows = '';
    if (c.pay) rows += '<div class="rk878-payrow"><dt>결제수단</dt><dd>' + esc(c.pay) + '</dd></div>';
    var ra = c.rows || [];
    for (var i = 0; i < ra.length; i++) {
      var r = ra[i];
      rows += '<div><dt>' + esc(r[0]) + '</dt><dd' + (r[2] ? ' class="rk878-' + esc(r[2]) + '"' : '') + '>' + esc(r[1]) + '</dd></div>';
    }
    var pct = (typeof c.budgetPct === 'number') ? Math.max(0, Math.min(100, c.budgetPct)) : null;
    var direct = '';
    if (c.direct && c.direct.href) {
      direct = '<div class="rk878-direct">'
        + '<a class="rk878-charge" href="' + esc(c.direct.href) + '" target="_blank" rel="noopener noreferrer">'
        + '<svg class="rk878-charge-ic" width="19" height="19" aria-hidden="true" focusable="false"><use href="#i-money"/></svg>'
        + '<span class="rk878-charge-tx">' + esc(c.direct.label || '직접 충전') + '</span>'
        + '<svg class="rk878-charge-go" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 17 17 7"/><path d="M9 7h8v8"/></svg>'
        + '</a>'
        + (c.direct.note ? '<p class="rk878-charge-note">' + esc(c.direct.note) + '</p>' : '')
        + '</div>';
    }
    return '<article class="rk878-card" data-id="' + esc(c.id) + '" data-pay="' + pay + '">'
      + '<div class="rk878-chd"><h3 class="rk878-cname">' + esc(c.name) + '</h3>'
      + (c.custom ? '<button type="button" class="rk878-cdel" data-id="' + esc(c.id) + '" aria-label="' + esc(c.name) + ' 삭제">삭제</button>' : '')
      + (c.link ? '<a class="rk878-link" href="' + esc(c.link) + '" target="_blank" rel="noopener noreferrer">관리 링크 ↗</a>' : '')
      + '</div>'
      + '<div class="rk878-cmeta"><span class="rk878-purpose">' + esc(c.purpose || '') + '</span>'
      + '<span class="rk878-badge rk878-pay rk878-pay-' + pay + '">' + esc(PAY_LABEL[pay]) + '</span>'
      + '<span class="rk878-badge rk878-auto ' + (c.auto ? 'is-on' : 'is-off') + '">' + (c.auto ? '자동결제 ON' : '자동결제 OFF') + '</span>'
      + '</div>'
      + '<div class="rk878-plan"><span class="rk878-plan-lb">현재 잔액·플랜</span>'
      + '<b class="rk878-plan-val">' + esc(c.plan || '—') + '</b>'
      + (c.extra ? '<span class="rk878-plan-extra">' + esc(c.extra) + '</span>' : '')
      + (pct != null ? '<div class="rk878-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></div>' : '')
      + '</div>'
      + direct
      + (rows ? '<dl class="rk878-rows">' + rows + '</dl>' : '')
      + '</article>';
  }
  function renderList() {
    var el = id('rk878List'); if (!el) return;
    var list = visibleCompanies(), h = '';
    for (var i = 0; i < list.length; i++) h += cardHtml(list[i]);
    el.innerHTML = h;
    var empty = id('rk878Empty');
    if (empty) {
      if (list.length === 0) {
        var lb = PAY_LABEL[S.filter] || '';
        if (S.filter === 'monthly') {
          empty.innerHTML = '<b>월 고정 업체 0곳 · 고정 월 비용 0원</b><p>전환 예정: Cloudflare 무료 한도 초과 시 월 $5 정액 · OpenAI 월 예산 상한 $10.00</p>';
        } else {
          empty.innerHTML = '<b>' + esc(lb) + ' 업체 0곳</b><p>이 결제방식으로 등록된 업체가 없어요. [＋ 업체 추가]로 직접 넣을 수 있어요.</p>';
        }
        empty.hidden = false;
      } else {
        empty.hidden = true; empty.innerHTML = '';
      }
    }
  }
  function render() { renderKpis(); renderChips(); renderList(); }

  /* ── 5. DOM ─────────────────────────────────────────────────────────────── */
  var SVG_BACK = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5.5 8.5 12 15 18.5"/></svg>';

  var ROOT_HTML = ''
    + '<header class="rk-shell-topbar rk878-top" id="rk878Top">'
    +   '<button type="button" class="rk-shell-backbtn" id="rk878TopBack" aria-label="뒤로 — 비용·결제 라인">' + SVG_BACK + '</button>'
    +   '<div class="rk878-id"><b class="rk878-tit">비용·결제 라인</b><span class="rk878-sub" id="rk878Sub">관리자 전용</span></div>'
    +   '<span class="rk878-snap" id="rk878SnapBadge">' + SNAP_BADGE + '</span>'
    + '</header>'
    + '<div class="rk878-taxbar" id="rk878TaxBar" role="note"><b>세무 주의</b><span id="rk878TaxTxt">' + TAX_BANNER + '</span></div>'
    + '<div class="rk878-stage" id="rk878Stage">'
    +   '<section class="rk878-view rk878-view-list" data-view="list">'
    +     '<div class="rk878-scroll" id="rk878Scroll">'
    +       '<p class="rk878-discl" id="rk878Discl">실서버 자동 조회 아님 · ' + SNAP_DATE + ' 16:43 수동 확인값을 초기 시드로 표시</p>'
    +       '<div class="rk878-kpis" id="rk878Kpis">'
    +         '<div class="rk878-kpi" data-kpi="1"><span class="rk878-kpi-t">고정 월 비용</span><b class="rk878-kpi-v" id="rk878Kpi1V">0원</b><span class="rk878-kpi-s" id="rk878Kpi1S">현재 무료 플랜 기준 · 전환 예정 별도</span></div>'
    +         '<div class="rk878-kpi" data-kpi="2"><span class="rk878-kpi-t">현재 충전 잔액</span><b class="rk878-kpi-v" id="rk878Kpi2V">솔라피 10,255원</b><span class="rk878-kpi-s" id="rk878Kpi2S">OpenAI 월 예산 $5.995 / $10.00 (59.95%)</span></div>'
    +         '<div class="rk878-kpi" data-kpi="3"><span class="rk878-kpi-t">자동결제 상태</span><b class="rk878-kpi-v" id="rk878Kpi3V">0건 ON</b><span class="rk878-kpi-s" id="rk878Kpi3S">전원 수동/무료</span></div>'
    +       '</div>'
    +       '<p class="rk878-kpinote" id="rk878KpiNote">전환 예정 — Cloudflare 무료 한도 초과 시 월 $5 정액 · OpenAI 월 예산 상한 $10.00</p>'
    +       '<div class="rk878-chips" id="rk878Chips" role="tablist" aria-label="결제방식 필터"></div>'
    +       '<div class="rk878-list" id="rk878List"></div>'
    +       '<div class="rk878-empty" id="rk878Empty" hidden></div>'
    +       '<button type="button" class="rk878-addbtn" id="rk878AddBtn">+ 업체 추가</button>'
    +       '<p class="rk878-note">입력한 내용은 이 기기의 브라우저(localStorage)에만 저장돼요. API 키·카드번호·계좌번호·전화번호 같은 민감정보는 적지 마세요.</p>'
    +     '</div>'
    +   '</section>'
    +   '<section class="rk878-view rk878-view-add" data-view="add" hidden>'
    +     '<div class="rk878-scroll" id="rk878AddScroll">'
    +       '<div class="rk878-addhd"><b>업체 추가</b><span>로컬 메모 · 이 기기 저장</span></div>'
    +       '<div class="rk878-privacy" id="rk878Privacy"><b>민감정보 안내</b> API 키·카드번호·계좌번호·비밀번호·전화번호는 적지 마세요. 업체명·용도·결제방식·금액 같은 관리 메모만 저장해요.</div>'
    +       '<label class="rk878-fld" for="rk878FName"><span>업체명 *</span><input id="rk878FName" type="text" autocomplete="off" placeholder="예: 네이버 클라우드"></label>'
    +       '<label class="rk878-fld" for="rk878FPurpose"><span>용도</span><input id="rk878FPurpose" type="text" autocomplete="off" placeholder="예: 문자 발송 · 저장소"></label>'
    +       '<label class="rk878-fld" for="rk878FPay"><span>결제방식</span><select id="rk878FPay"><option value="free">무료</option><option value="prepaid" selected>선불 수동</option><option value="monthly">월 고정</option></select></label>'
    +       '<label class="rk878-fld" for="rk878FAmount"><span>금액</span><input id="rk878FAmount" type="text" autocomplete="off" placeholder="예: 10,000원 · $5"></label>'
    +       '<label class="rk878-check" for="rk878FAuto"><input id="rk878FAuto" type="checkbox"><span>자동결제 여부 (체크하면 자동결제 ON)</span></label>'
    +       '<label class="rk878-fld" for="rk878FAlert"><span>알림 기준</span><input id="rk878FAlert" type="text" autocomplete="off" placeholder="예: 잔액 2,000원 이하 사전 보고"></label>'
    +       '<label class="rk878-fld" for="rk878FTax"><span>증빙 메모</span><input id="rk878FTax" type="text" autocomplete="off" placeholder="예: 익월 5일 세금계산서 · 종소세 경비"></label>'
    +       '<div class="rk878-err" id="rk878AddErr"></div>'
    +       '<div class="rk878-addrow"><button type="button" class="rk878-a" id="rk878AddCancel">취소</button><button type="button" class="rk878-a rk878-a-pri" id="rk878AddSave">저장</button></div>'
    +     '</div>'
    +   '</section>'
    + '</div>'
    + '<footer class="rk878-foot rk-shell-foot"><button type="button" class="rk-shell-back" id="rk878Back">← 뒤로</button></footer>'
    + '<div class="rk878-toast" id="rk878Toast" role="status" aria-live="polite" hidden></div>';

  function buildDom() {
    if (S.built) return;
    var root = id('rk878Root') || document.createElement('div');
    root.id = 'rk878Root';
    root.className = 'rk-shell rk-shell-light rk878-root';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '비용·결제 라인 — 관리자 전용 통합 현황표');
    root.innerHTML = ROOT_HTML;
    if (!root.parentNode) document.body.appendChild(root);
    S.built = true;

    var tb = id('rk878TopBack'), bb = id('rk878Back');
    if (tb) tb.addEventListener('click', function (e) { e.preventDefault(); requestBack(); });
    if (bb) bb.addEventListener('click', function (e) { e.preventDefault(); requestBack(); });

    var chips = id('rk878Chips');
    if (chips) chips.addEventListener('click', function (e) {
      var c = e.target && e.target.closest ? e.target.closest('.rk878-chip') : null;
      if (!c) return;
      e.preventDefault();
      setFilter(c.getAttribute('data-f') || 'all');
    });

    var list = id('rk878List');
    if (list) list.addEventListener('click', function (e) {
      var d = e.target && e.target.closest ? e.target.closest('.rk878-cdel') : null;
      if (!d) return;
      e.preventDefault(); e.stopPropagation();
      removeCustom(d.getAttribute('data-id') || '');
    });

    var ab = id('rk878AddBtn');
    if (ab) ab.addEventListener('click', function (e) { e.preventDefault(); resetAddForm(); goto('add'); });
    var sv = id('rk878AddSave');
    if (sv) sv.addEventListener('click', function (e) { e.preventDefault(); saveAdd(); });
    var cc = id('rk878AddCancel');
    if (cc) cc.addEventListener('click', function (e) { e.preventDefault(); if (S.view === 'add') requestBack(); });
  }

  /* ── 6. 필터 · 추가 · 삭제 ──────────────────────────────────────────────── */
  function setFilter(f) {
    if (f !== 'all' && f !== 'free' && f !== 'prepaid' && f !== 'monthly') f = 'all';
    S.filter = f; S.counts.filterClicks++;
    renderChips(); renderList();
    setAct('filter', { f: f, n: visibleCompanies().length });
    pulse();
    return true;
  }
  function resetAddForm() {
    ['rk878FName', 'rk878FPurpose', 'rk878FAmount', 'rk878FAlert', 'rk878FTax'].forEach(function (k) { var e = id(k); if (e) e.value = ''; });
    var pay = id('rk878FPay'); if (pay) pay.value = 'prepaid';
    var au = id('rk878FAuto'); if (au) au.checked = false;
    var er = id('rk878AddErr'); if (er) er.textContent = '';
  }
  /* 민감정보 차단 — 카드/계좌/전화(10자리 이상 숫자), API 키 패턴 */
  function seemsSensitive(v) {
    var s = String(v || '');
    if (/(?:[0-9][ -]?){10,}/.test(s)) return true;
    if (/sk-[A-Za-z0-9_-]{8,}/.test(s)) return true;
    if (/AIza[0-9A-Za-z_-]{10,}/.test(s)) return true;
    if (/Bearer\s+[A-Za-z0-9._-]{10,}/i.test(s)) return true;
    return false;
  }
  function saveAdd() {
    var err = id('rk878AddErr');
    var name = String((id('rk878FName') || {}).value || '').trim();
    var purpose = String((id('rk878FPurpose') || {}).value || '').trim();
    var payType = String((id('rk878FPay') || {}).value || 'prepaid');
    var amount = String((id('rk878FAmount') || {}).value || '').trim();
    var auto = !!(id('rk878FAuto') && id('rk878FAuto').checked);
    var alert = String((id('rk878FAlert') || {}).value || '').trim();
    var tax = String((id('rk878FTax') || {}).value || '').trim();
    if (!name) { if (err) err.textContent = '업체명을 입력해 주세요.'; toast('업체명을 입력해 주세요'); S.counts.invalidSaves++; setAct('add-invalid', { why: 'name' }); return false; }
    var joined = [name, purpose, amount, alert, tax].join(' ');
    if (seemsSensitive(joined)) {
      if (err) err.textContent = '카드번호·계좌번호·전화번호·API 키처럼 보이는 숫자/키는 저장하지 않아요.';
      toast('민감정보로 보여 저장하지 않았어요');
      S.counts.sensitiveBlocked++; setAct('add-blocked-sensitive'); return false;
    }
    if (err) err.textContent = '';
    S.seq++;
    var item = normalizeCustom({
      id: 'c' + now().toString(36) + S.seq, name: name, purpose: purpose, payType: payType, auto: auto,
      amount: amount, plan: amount || (payType === 'free' ? '무료 0원' : '—'), extra: '직접 추가 · 이 기기에 저장',
      alert: alert, tax: tax
    });
    S.custom.push(item); saveCustom();
    S.counts.adds++; S.filter = 'all'; S.pendingNew = item.id;
    resetAddForm();
    toast('「' + item.name + '」 추가됨 · 이 기기에 저장했어요');
    setAct('add', { id: item.id, name: item.name, n: S.custom.length });
    pulse();
    requestBack();   /* 추가 폼 → 목록(LIFO) */
    return true;
  }
  function addCompany(raw) {
    if (!isAdmin()) return false;
    var item = normalizeCustom(raw || {});
    if (!item.name) return false;
    S.seq++;
    item.id = 'c' + now().toString(36) + S.seq;
    S.custom.push(item); saveCustom();
    S.counts.adds++; S.filter = 'all';
    if (S.open) { renderChips(); renderList(); renderKpis(); }
    return item.id;
  }
  function removeCustom(cid) {
    var out = [], hit = null;
    for (var i = 0; i < S.custom.length; i++) { if (S.custom[i].id === cid) hit = S.custom[i]; else out.push(S.custom[i]); }
    if (!hit) { S.counts.deletesRejected++; return false; }
    S.custom = out; saveCustom(); S.counts.deletes++;
    renderKpis(); renderChips(); renderList();
    toast('「' + hit.name + '」 삭제됨 · 이 기기에서만 지워졌어요');
    setAct('delete', { id: cid, name: hit.name, n: S.custom.length });
    pulse();
    return true;
  }

  /* ── 7. 히스토리(LIFO) · 열기 / 닫기 ───────────────────────────────────── */
  function histPush() {
    try { history.pushState({ rkTalk: 1, d: S.nav.length, k: 'rk878', rk878: 1, vd: S.nav.length }, '', location.href); } catch (e0) {}
  }
  function onPop(e) {
    if (!S.open) return;
    var st = e && e.state;
    if (st && st.rk878 && (st.vd | 0) >= 1) {
      var d = st.vd | 0;
      if (d < S.nav.length) S.nav = S.nav.slice(0, d);
      S.counts.histBacks++;
      showView(S.nav[S.nav.length - 1]);
      setAct('view-back', { view: S.view, vd: d });
      return;
    }
    if (S.nav.length > 1) {
      S.nav = ['list']; S.counts.histBacks++;
      showView('list'); histPush();
      setAct('view-back-guard', { view: 'list' });
      return;
    }
    hardClose('pop');
  }
  function requestBack() {
    if (!S.open) return;
    if (S.view !== S.nav[S.nav.length - 1]) showView(S.nav[S.nav.length - 1]);
    var was = S.open, v0 = S.view, n0 = S.nav.length;
    try { history.back(); } catch (e0) { hardClose('ui'); return; }
    setTimeout(function () { if (was && S.open && S.view === v0 && S.nav.length === n0) hardClose('fallback'); }, 420);
  }
  function goto(v) {
    if (!S.open || !v) return false;
    if (v === S.view) return false;
    S.nav.push(v); histPush(); showView(v);
    return true;
  }
  function showView(v) {
    S.view = v;
    qsa('.rk878-view').forEach(function (el) { el.hidden = el.getAttribute('data-view') !== v; });
    var sub = id('rk878Sub');
    if (sub) sub.textContent = v === 'add' ? '업체 추가' : '관리자 전용';
    if (v === 'list') {
      render();
      if (S.pendingNew) {
        var pid = S.pendingNew; S.pendingNew = '';
        var el = qs('.rk878-card[data-id="' + pid + '"]');
        if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'center' }); } catch (e0) {} }
      }
    }
  }
  function open(opts) {
    if (!isAdmin()) { S.blocked++; setAct('blocked'); return false; }
    if (!S.loaded) { S.custom = loadCustom(); S.loaded = true; }
    buildDom();
    if (S.open) return true;
    S.open = true; S.opens++; S.counts.opens++;
    S.nav = ['list']; S.view = 'list'; S.filter = 'all';
    var root = id('rk878Root'); if (root) root.hidden = false;
    try { document.documentElement.classList.add('rk878-on'); } catch (e0) {}
    histPush();
    showView('list');
    var sc = id('rk878Scroll'); if (sc) sc.scrollTop = 0;
    pulse();
    setAct('open', { from: (opts && opts.from) || 'api' });
    return true;
  }
  function hardClose(reason) {
    if (!S.open) return;
    S.open = false; S.closes++; S.counts.closes++;
    S.nav = ['list'];
    var root = id('rk878Root'); if (root) root.hidden = true;
    try { document.documentElement.classList.remove('rk878-on'); } catch (e0) {}
    setAct('close', { reason: reason || '' });
  }
  function close() { requestBack(); }

  function onKey(e) { if (e && e.key === 'Escape' && S.open) requestBack(); }

  /* ── 8. 홈 캐러셀 위젯 (관리자 전용) ─────────────────────────────────────── */
  var WIP_ITEM = { key: WIP_KEY, label: '[작업중] 비용·결제 라인', sub: '관리자 전용 · 8곳 현황', tag: '작업중', emoji: '💳', ico: 'i-card', grad: 'linear-gradient(160deg,#6366f1 0%,#2563eb 48%,#0f3d8c 100%)', act: '' };
  function wipCardHtml() {
    return '<div class="tr-pf-card is-wip" role="button" tabindex="-1" data-pf="' + WIP_KEY + '" aria-label="작업중 비용·결제 라인 — 톡 하면 관리자 비용·결제 라인 열기">'
      + '<span class="tr-pf-art" style="background:linear-gradient(160deg,#6366f1 0%,#2563eb 48%,#0f3d8c 100%)">'
      + '<span class="rk878-wip-emoji" aria-hidden="true">💳</span>'
      + '<span class="rk878-wip-tag" aria-hidden="true">관리자 · 작업중</span>'
      + '</span>'
      + '<span class="tr-pf-lb"><b>[작업중] 비용·결제 라인</b></span>'
      + '<button type="button" class="tr-pf-fav" data-pf="' + WIP_KEY + '" aria-pressed="false" aria-label="[작업중] 비용·결제 라인 즐겨찾기">☆</button>'
      + '</div>';
  }
  function insertPos(arr) {
    var s81 = -1, g = -1;
    for (var i = 0; i < arr.length; i++) {
      var v = (arr[i] && typeof arr[i] === 'object') ? arr[i].key : arr[i];
      if (v === 'wipscene81') s81 = i;
      if (v === 'guide') g = i;
    }
    if (s81 >= 0) return s81 + 1;
    if (g >= 0) return g;
    return arr.length;
  }
  function ensureWidget() {
    try {
      if (!isAdmin()) { S.widget.added = false; return false; }
      var T = window.__talk;
      if (!T || !T.PF_DECK_ORDER || !T.PF_DECK_ITEMS || !T.PF_VISIBLE_ORDER || !T.PF_DECK_INDEX || !T.PF_INDEX) return false;
      var deck = id('pfDeck'); if (!deck) return false;
      var ord = T.PF_DECK_ORDER, items = T.PF_DECK_ITEMS, vis = T.PF_VISIBLE_ORDER;
      if (!T.PF_DECK_INDEX[WIP_KEY]) T.PF_DECK_INDEX[WIP_KEY] = WIP_ITEM;
      if (!T.PF_INDEX[WIP_KEY]) T.PF_INDEX[WIP_KEY] = WIP_ITEM;
      var changed = false, at = ord.indexOf(WIP_KEY);
      if (at < 0) { at = insertPos(ord); ord.splice(at, 0, WIP_KEY); changed = true; }
      var hasItem = false;
      for (var i = 0; i < items.length; i++) if (items[i] && items[i].key === WIP_KEY) { hasItem = true; break; }
      if (!hasItem) { items.splice(insertPos(items), 0, WIP_ITEM); changed = true; }
      if (vis.indexOf(WIP_KEY) < 0) { vis.splice(insertPos(vis), 0, WIP_KEY); changed = true; }
      var card = deck.querySelector('.tr-pf-card[data-pf="' + WIP_KEY + '"]');
      if (!card) {
        var wrap = document.createElement('div');
        wrap.innerHTML = wipCardHtml();
        card = wrap.firstChild;
        var anchor = deck.querySelector('.tr-pf-card[data-pf="wipscene81"]');
        if (anchor && anchor.parentNode === deck) deck.insertBefore(card, anchor.nextSibling);
        else {
          var gc = deck.querySelector('.tr-pf-card[data-pf="guide"]');
          if (gc && gc.parentNode === deck) deck.insertBefore(card, gc); else deck.appendChild(card);
        }
        changed = true;
      }
      if (card.classList.contains('is-hidden')) { card.classList.remove('is-hidden'); changed = true; }
      var dots = id('pfDots');
      if (dots) {
        var di = null; for (var k = 0; k < dots.children.length; k++) { if (dots.children[k].__rk878) { di = dots.children[k]; break; } }
        if (!di && dots.children.length < ord.length) {
          di = document.createElement('i'); di.__rk878 = true;
          dots.insertBefore(di, dots.children[at] || null); changed = true;
        }
      }
      if (changed && typeof T.renderPf === 'function') { try { T.renderPf(); } catch (eR) {} }
      S.widget.added = !!deck.querySelector('.tr-pf-card[data-pf="' + WIP_KEY + '"]');
      return changed;
    } catch (e0) { return false; }
  }
  function onDocClickCapture(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var wc = t.closest('#pfDeck .tr-pf-card[data-pf="' + WIP_KEY + '"]');
    if (!wc) return;
    if (t.closest('.tr-pf-fav')) return;
    if (t.closest('#rk816sCallWrap') || t.closest('.rk848-bar')) return;
    if (!isAdmin()) return;
    try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e2) {}
    if (!wc.classList.contains('is-c')) {
      try { window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf(WIP_KEY)); } catch (e3) {}
      return;
    }
    S.counts.widgetOpens++;
    open({ from: 'widget' });
  }

  /* ── 9. ▦ 전체 메뉴 관리자 섹션 타일 (관리자만) ──────────────────────────── */
  function ensureTile() {
    try {
      if (!isAdmin()) return false;
      var R = window.__rk823;
      if (!R || typeof R.groups !== 'function') return false;
      var gs = R.groups(), adm = null;
      for (var i = 0; i < gs.length; i++) if (gs[i] && gs[i].adm) { adm = gs[i]; break; }
      if (!adm) return false;
      for (var j = 0; j < adm.items.length; j++) if (adm.items[j] && adm.items[j].rk878) { S.tile.added = true; return false; }
      adm.items.push({
        ic: '💳', lb: '비용·결제 라인', sub: '관리자 전용', rk878: true,
        run: function () { S.counts.tileOpens++; open({ from: 'allmenu' }); }
      });
      try { if (typeof R.rebuild === 'function') { R.rebuild(); S.tile.rebuilds++; } } catch (e0) {}
      S.tile.added = true;
      return true;
    } catch (e1) { return false; }
  }
  function tileInGroups() {
    try {
      var R = window.__rk823; if (!R || !R.groups) return false;
      var gs = R.groups();
      for (var i = 0; i < gs.length; i++) if (gs[i] && gs[i].adm) {
        for (var j = 0; j < gs[i].items.length; j++) if (gs[i].items[j] && gs[i].items[j].rk878) return true;
      }
    } catch (e) {}
    return false;
  }

  /* ── 10. 검증 API ───────────────────────────────────────────────────────── */
  function state() {
    var admin = isAdmin();
    var root = id('rk878Root');
    var wc = null; try { wc = document.querySelector('#pfDeck .tr-pf-card[data-pf="' + WIP_KEY + '"]'); } catch (e0) {}
    var T = window.__talk || {};
    var cs = admin ? companies() : [];
    return {
      version: VERSION, admin: admin, open: S.open, opens: S.opens, closes: S.closes, blocked: S.blocked,
      built: S.built, rootExists: !!root, rootHidden: root ? root.hidden : null,
      view: S.view, nav: S.nav.slice(), filter: S.filter,
      widget: {
        added: !!wc, inOrder: (T.PF_DECK_ORDER || []).indexOf(WIP_KEY), inVis: (T.PF_VISIBLE_ORDER || []).indexOf(WIP_KEY),
        centered: !!(wc && wc.classList.contains('is-c')),
        dots: document.querySelectorAll('#pfDots i').length, ordLen: (T.PF_DECK_ORDER || []).length
      },
      tile: { added: S.tile.added, inGroups: tileInGroups(), rebuilds: S.tile.rebuilds },
      kpis: admin ? kpis() : null,
      companies: cs.map(function (c) { return { id: c.id, name: c.name, purpose: c.purpose, payType: c.payType, auto: !!c.auto, pay: c.pay || '', plan: c.plan, extra: c.extra, rows: clone(c.rows || []), link: c.link || '', direct: clone(c.direct || null), custom: !!c.custom, amount: c.amount || '' }; }),
      visibleCount: admin ? visibleCompanies().length : 0,
      custom: admin ? S.custom.map(function (c) { return { id: c.id, name: c.name, payType: c.payType, auto: c.auto, amount: c.amount }; }) : [],
      storeRaw: admin ? readStoreRaw() : '',
      counts: clone(S.counts), toast: clone(S.toast),
      lastAct: S.lastAct ? clone(S.lastAct) : null,
      histState: (function () { try { return history.state; } catch (e3) { return null; } })()
    };
  }

  window.__rk878 = {
    version: VERSION, WIP_KEY: WIP_KEY, STORE_KEY: STORE_KEY, SNAP_BADGE: SNAP_BADGE, TAX_BANNER: TAX_BANNER,
    PAY_LABEL: PAY_LABEL, FILTERS: FILTERS, SEED: SEED,
    state: state, kpis: kpis, companies: companies, isAdmin: isAdmin,
    open: open, close: close, back: requestBack, goto: goto,
    setFilter: setFilter, addCompany: addCompany, removeCustom: removeCustom,
    ensureWidget: ensureWidget, ensureTile: ensureTile, buildDom: buildDom
  };

  /* ── 11. 시작 ───────────────────────────────────────────────────────────── */
  function init() {
    try { document.addEventListener('click', onDocClickCapture, true); } catch (e0) {}
    try { window.addEventListener('popstate', onPop); } catch (e1) {}
    try { document.addEventListener('keydown', onKey); } catch (e2) {}
    if (isAdmin()) { S.custom = loadCustom(); S.loaded = true; }
    ensureWidget(); ensureTile();
    setTimeout(function () { ensureWidget(); ensureTile(); }, 350);
    setTimeout(function () { ensureWidget(); ensureTile(); }, 1100);
    setInterval(function () {
      if (!isAdmin()) return;
      if (!S.widget.added) ensureWidget();
      if (!S.tile.added) ensureTile();
    }, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
