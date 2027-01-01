/*! rk-v924-bench203.js — v924 «경쟁사 장점 6종(203번)» 독자 구현
   로컬 미리보기 전용 · 푸시·배포 없음 · 실발송/실과금/외부 서버 호출 0 (시뮬레이션)

   ① 결재함 한 방 승인 (rk924_approvals_v1) — AI가 준비한 문자·광고·견적·세금계산서 초안을 대기로 모아
      [승인] → 승인됨 (대기열 적재 · 실발송 0) / [보류] → 보류됨 / [삭제] 2회 확인 · 미승인 빨간 숫자 배지
      진입: 내 정보 아코디언 «📬 결재함» + ≡ 전체 타일 «📬 결재함»
   ② 부재중 전화 자동 안내 문자 설정 — ON/OFF · 야간 차단 21:00~08:00 · 같은 번호 1일 1회 · 문구 편집 · 미리보기
      «설정 저장됨 · 고정 IP 연동 후 자동 발송» (솔라피 고정 IP 연동 전 · 실제 발송 0)
   ③ 안심 보안 신뢰 한눈 그림 (190번 연동) — ① 폰 안 보관 ② AI 전달 ③ AI 미전송
   ④ 아침 6시 자동 점검 설정 & 결과 카드 — ON/OFF · 점검 3종 · [지금 모의 점검] → 결과 카드 + 일시 (미리보기)
   ⑤ 말 한마디 1줄 체인 (견적 → 문자 초안 → 세금계산서 초안 → 결재함) — window.__rkV924.runChain(text)
      톡방/음성 handleUserText 훅 연결 · 금액/거래처/받는 사람 자동 파싱 · 실발송·실발행 0 (승인 후 진행)
   ⑥ 월 요금 기준표 (관리자 참고 메모) — 내 정보 아코디언 안 작은 참고 줄

   검증 API: window.__rkV924 = { ver, state(), openApprovals, closeApprovals, openAcc, runChain, parseChain,
              approve, hold, remove, addDraft, settings, saveSettings, runMorningCheck, toggleAcc }
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkV924 && window.__rkV924.ver === '924') return;

  var VER = '924';
  var K_APP = 'rk924_approvals_v1';
  var K_SET = 'rk924_settings_v1';
  var STACK_KEY = 'v924approvals';
  var DEFAULT_MSG = '[렉카연대] 지금 운전 중이라 전화를 못 받았어요. 급한 일은 문자로 남겨 주세요. 곧 연락드릴게요.';
  var TYPE_LB = { sms: '문자', ad: '광고', quote: '견적', tax: '세금계산서' };
  var TYPE_COLOR = { sms: '#0369a1', ad: '#c2410c', quote: '#5b21b6', tax: '#047857' };
  var TYPE_BG = { sms: '#e0f2fe', ad: '#ffedd5', quote: '#ede9fe', tax: '#d1fae5' };
  var ACCS = ['approvals', 'missed', 'security', 'morning'];
  var DEL_ARM_MS = 4000;

  /* ── 0. 작은 도구 ─────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmtWon(n) { try { return Number(n || 0).toLocaleString('ko-KR') + '원'; } catch (e) { return String(n || 0) + '원'; } }
  function fmtWhen(ts) {
    try {
      var d = new Date(ts || now());
      var hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
      return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + hh + ':' + mm;
    } catch (e) { return ''; }
  }
  function mkId(p) { return (p || 'x') + now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); }
  function logErr(where, e) {
    try { S.errors.push(String(where) + ': ' + String(e && e.message ? e.message : e)); if (S.errors.length > 20) S.errors.shift(); } catch (e0) {}
  }
  function pulse(ms) { try { if (navigator && navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} }

  /* ── 1. 둥근 컬러 SVG 아이콘 (최신형 · 옛 이모지 대신) ────────────────── */
  function svg(inner) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var IC = {
    back: svg('<path d="M14.6 5.1 7.7 12l6.9 6.9" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'),
    inbox: svg('<rect x="3" y="3.4" width="18" height="17.2" rx="5.2" fill="#0ea5e9"/><path d="M3.6 13.4h4.4l1.5 2.2h5l1.5-2.2h4.4" fill="none" stroke="#fff" stroke-width="1.9" stroke-linejoin="round"/><path d="m9.3 8.4 2 2 3.6-3.6" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>'),
    phone: svg('<rect x="3" y="3" width="18" height="18" rx="5.4" fill="#22c55e"/><path d="M8.3 7.2h2l.9 2.5-1.3 1a9 9 0 0 0 3.8 3.8l1-1.3 2.5.9v2a1.6 1.6 0 0 1-1.7 1.6A11.5 11.5 0 0 1 6.7 8.9a1.6 1.6 0 0 1 1.6-1.7Z" fill="#fff"/>'),
    shield: svg('<path d="M12 2.8 19.4 5.5v5.9c0 4.7-3 8.1-7.4 9.7-4.4-1.6-7.4-5-7.4-9.7V5.5Z" fill="#7c3aed"/><path d="m8.7 12 2.2 2.2 4.4-4.4" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'),
    sunrise: svg('<circle cx="12" cy="14" r="4" fill="#f59e0b"/><path d="M12 4.4v2.4M5.4 7.8l1.7 1.7M18.6 7.8l-1.7 1.7M3.2 18.8h17.6" fill="none" stroke="#f59e0b" stroke-width="2.2" stroke-linecap="round"/>')
  };

  /* ── 2. 상태 · 저장 ───────────────────────────────────────────────────── */
  var S = {
    built: false, apprBuilt: false, apprOpen: false, acc: {},
    items: [], seeded: false, set: null,
    lastChain: null, lastCheck: null, lastToast: '', toastT: 0,
    miniSig: '', clicks: {}, delArm: {}, errors: [], hooked: false, hookedUsed: 0, ticks: 0
  };

  function defaultSet() {
    return { missedOn: false, nightBlock: true, oncePerDay: true, msg: DEFAULT_MSG, morningOn: false, lastCheck: 0 };
  }
  function loadStore() {
    try {
      var raw = localStorage.getItem(K_APP);
      if (raw) {
        var v = JSON.parse(raw);
        if (v && Array.isArray(v.items)) { S.items = v.items; S.seeded = !!v.seeded; return; }
      }
    } catch (e) { logErr('load', e); }
    S.items = []; S.seeded = false;
  }
  function saveStore() {
    try {
      localStorage.setItem(K_APP, JSON.stringify({ v: 1, seeded: true, items: S.items, updatedAt: now() }));
      S.seeded = true; return true;
    } catch (e) { logErr('save', e); return false; }
  }
  function loadSettings() {
    S.set = defaultSet();
    try {
      var raw = localStorage.getItem(K_SET);
      if (raw) {
        var v = JSON.parse(raw);
        if (v && typeof v === 'object') {
          if (typeof v.missedOn === 'boolean') S.set.missedOn = v.missedOn;
          if (typeof v.nightBlock === 'boolean') S.set.nightBlock = v.nightBlock;
          if (typeof v.oncePerDay === 'boolean') S.set.oncePerDay = v.oncePerDay;
          if (typeof v.msg === 'string' && v.msg.trim()) S.set.msg = v.msg.slice(0, 120);
          if (typeof v.morningOn === 'boolean') S.set.morningOn = v.morningOn;
          if (typeof v.lastCheck === 'number') S.set.lastCheck = v.lastCheck;
        }
      }
    } catch (e) { logErr('loadSet', e); }
  }
  function saveSettings() {
    try { localStorage.setItem(K_SET, JSON.stringify(S.set)); return true; }
    catch (e) { logErr('saveSet', e); return false; }
  }

  function seedSamples() {
    if (S.seeded) return;
    S.items = [
      { id: 'sm1', type: 'sms', title: '문자 초안 · 박기사님 도착 안내', to: '박기사님', client: '', amount: 0,
        body: '[렉카연대] 87더9902 견인차가 10분 뒤 도착할 예정이에요.', status: 'pending', sample: true, source: 'sample', ts: now() - 300000, updatedAt: now() - 300000 },
      { id: 'sm2', type: 'quote', title: '견적서 초안 · 한빛건설', client: '한빛건설', recipient: '김대리', amount: 800000,
        body: '공급가액 800,000원 (부가세 별도) · 견인 10km + 심야 할증.', status: 'pending', sample: true, source: 'sample', ts: now() - 200000, updatedAt: now() - 200000 },
      { id: 'sm3', type: 'tax', title: '세금계산서 초안 · 한빛건설', client: '한빛건설', amount: 800000,
        body: '공급받는자 한빛건설 · 공급가액 800,000원 · 세액 별도 · 발행은 승인 후 홈택스에서 확인해요.', status: 'pending', sample: true, source: 'sample', ts: now() - 100000, updatedAt: now() - 100000 }
    ];
    saveStore();
  }

  /* ── 3. 토스트 ────────────────────────────────────────────────────────── */
  function toast(msg) {
    S.lastToast = String(msg || '');
    var t = id('rkV924Toast');
    if (!t) {
      t = document.createElement('div'); t.id = 'rkV924Toast'; t.className = 'rk924-toast';
      t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = S.lastToast;
    t.classList.add('is-on');
    clearTimeout(S.toastT);
    S.toastT = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e) {} }, 2400);
  }

  /* ── 4. 내 정보 아코디언 그룹 ─────────────────────────────────────────── */
  function accHtml(key, ico, title, sub, inner, badgeId) {
    return ''
      + '<div class="rk924-acc" data-rk924-acc="' + key + '">'
      +   '<button type="button" class="rk924-acchd" data-rk924-toggle="' + key + '" aria-expanded="false" aria-controls="rkV924Acc-' + key + '">'
      +     '<span class="rk924-ico rk924-ico-' + key + '" aria-hidden="true">' + ico + '</span>'
      +     '<span class="rk924-ttl"><b>' + title + '</b><em>' + sub + '</em></span>'
      +     (badgeId ? '<span class="rk924-pbadge" id="' + badgeId + '" hidden>0</span>' : '')
      +     '<span class="rk924-ar" aria-hidden="true">펼치기</span>'
      +   '</button>'
      +   '<div class="rk924-accbody" id="rkV924Acc-' + key + '" hidden>' + inner + '</div>'
      + '</div>';
  }

  function swHtml(attr, on) {
    return '<button type="button" class="rk924-sw' + (on ? ' is-on' : '') + '" ' + attr + ' aria-pressed="' + (on ? 'true' : 'false') + '">'
      + '<i aria-hidden="true"></i><span>' + (on ? '켜짐' : '꺼짐') + '</span></button>';
  }

  function buildGroup() {
    if (S.built && id('rkV924Group')) return true;
    var body = id('rkHubHubBody');
    if (!body) return false;
    if (id('rkV924Group')) { S.built = true; return true; }
    if (!S.set) loadSettings();

    var approvalsInner = ''
      + '<div class="rk924-stat">대기 <b id="rkV924PendN">0</b>건 · 승인 전에는 아무것도 보내거나 발행하지 않아요.</div>'
      + '<div class="rk924-mini" id="rkV924ApprMini"></div>'
      + '<button type="button" class="rk924-btn is-primary is-wide" id="rkV924OpenAppr">결재함 열기 · 한 방 승인</button>'
      + '<p class="rk924-honest">실제 발송·발행은 승인 후에만 진행 · 지금은 로컬 미리보기(외부 전송 0)</p>';

    var missedInner = ''
      + '<div class="rk924-row">'
      +   '<span class="rk924-rowlb"><b>부재중 자동 안내 문자</b><em>전화를 못 받으면 자동으로 문자를 보내요</em></span>'
      +   swHtml('data-rk924-toggle-missed="1"', !!S.set.missedOn)
      + '</div>'
      + '<div class="rk924-row is-sub">'
      +   '<span class="rk924-rowlb"><b>야간 차단 21:00~08:00</b><em>밤에는 자동 문자를 보내지 않아요</em></span>'
      +   swHtml('data-rk924-toggle-night="1"', !!S.set.nightBlock)
      + '</div>'
      + '<div class="rk924-row is-sub">'
      +   '<span class="rk924-rowlb"><b>같은 번호 1일 1회</b><em>같은 번호에는 하루 한 번만 보내요</em></span>'
      +   swHtml('data-rk924-toggle-once="1"', !!S.set.oncePerDay)
      + '</div>'
      + '<label class="rk924-lbl" for="rkV924MissedMsg">안내 문구 (고쳐 쓸 수 있어요)</label>'
      + '<textarea class="rk924-ta" id="rkV924MissedMsg" rows="3" maxlength="120" aria-label="부재중 안내 문자 문구">' + esc(S.set.msg) + '</textarea>'
      + '<div class="rk924-btnrow"><button type="button" class="rk924-btn is-primary" id="rkV924MissedSave">문구 저장</button></div>'
      + '<div class="rk924-prev">'
      +   '<div class="rk924-prev-hd"><span class="rk924-pill-mini">미리보기</span><span>010-****-4982 님께 보내는 문자</span></div>'
      +   '<div class="rk924-bubble" id="rkV924MissedPrev">' + esc(S.set.msg) + '</div>'
      + '</div>'
      + '<p class="rk924-honest" id="rkV924MissedNote">설정 저장됨 · 고정 IP 연동 후 자동 발송</p>';

    var securityInner = ''
      + '<div class="rk924-shield" role="list" aria-label="내 정보 보안 방패 한눈 그림">'
      +   '<div class="rk924-sh" role="listitem"><span class="rk924-sh-n">①</span><b>폰 안 보관</b><em>인증서 · 연락처 · 비밀번호</em><p>이 폰 밖으로 나가지 않아요</p></div>'
      +   '<div class="rk924-sh-ar" aria-hidden="true">→</div>'
      +   '<div class="rk924-sh is-mid" role="listitem"><span class="rk924-sh-n">②</span><b>인공지능 전달</b><em>말한 문장 · 필요한 사진만</em><p>레키가 일할 때 필요한 만큼만 보내요</p></div>'
      +   '<div class="rk924-sh-ar" aria-hidden="true">→</div>'
      +   '<div class="rk924-sh is-safe" role="listitem"><span class="rk924-sh-n">③</span><b>인공지능 미전송</b><em>거래처 목록 · 사업자번호 · 전체 연락처</em><p>절대 보내지 않아요</p></div>'
      + '</div>'
      + '<p class="rk924-honest">190번 안심 보안과 같은 약속 · 비밀번호·인증서는 금고에만 저장해요</p>';

    var morningInner = ''
      + '<div class="rk924-row">'
      +   '<span class="rk924-rowlb"><b>아침 6시 자동 점검</b><em>매일 아침 6시에 내 가게를 점검해요</em></span>'
      +   swHtml('data-rk924-toggle-morning="1"', !!S.set.morningOn)
      + '</div>'
      + '<ul class="rk924-checks">'
      +   '<li><i aria-hidden="true"><svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.2" fill="#22c55e"/><path d="m7.6 12.4 3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i><span>내 가게 앱 열림</span></li>'
      +   '<li><i aria-hidden="true"><svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.2" fill="#22c55e"/><path d="m7.6 12.4 3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i><span>검색 노출</span></li>'
      +   '<li><i aria-hidden="true"><svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.2" fill="#22c55e"/><path d="m7.6 12.4 3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i><span>미답변 문의</span></li>'
      + '</ul>'
      + '<div class="rk924-btnrow"><button type="button" class="rk924-btn is-primary" id="rkV924MorningRun">지금 모의 점검</button></div>'
      + '<div class="rk924-mresult" id="rkV924MorningResult" hidden></div>'
      + '<p class="rk924-honest">미리보기 · 실제 외부 서버 호출 0 · 자동 실행은 서버 예약 연동 후</p>';

    var html = ''
      + accHtml('approvals', IC.inbox, '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#0ea5e9"/><path d="M4.4 7.2A2.4 2.4 0 0 1 6.8 4.8h10.4a2.4 2.4 0 0 1 2.4 2.4v9.6a2.4 2.4 0 0 1-2.4 2.4H6.8a2.4 2.4 0 0 1-2.4-2.4z" fill="#fff"/><path d="M4.6 13.4h4l1.2 1.8h4.4l1.2-1.8h4" fill="none" stroke="#0284c7" stroke-width="1.7" stroke-linejoin="round"/></svg> 결재함', '인공지능이 준비한 초안 · 한 방 승인', approvalsInner, 'rkV924PendBadge')
      + accHtml('missed', IC.phone, '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#22c55e"/><path d="M8.3 7.2h2l.9 2.5-1.3 1a9 9 0 0 0 3.8 3.8l1-1.3 2.5.9v2a1.6 1.6 0 0 1-1.7 1.6A11.5 11.5 0 0 1 6.7 8.9a1.6 1.6 0 0 1 1.6-1.7z" fill="#fff"/></svg> 부재중 자동 문자', '못 받은 전화에 안내 문자를 자동으로', missedInner)
      + accHtml('security', IC.shield, '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#7c3aed"/><path d="M12 3.2l7.2 2.6v5.8c0 4.5-2.9 7.9-7.2 9.4-4.3-1.5-7.2-4.9-7.2-9.4V5.8z" fill="#fff"/><path d="m8.7 12 2.2 2.2 4.4-4.4" fill="none" stroke="#7c3aed" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg> 내 정보 보안 방패', '무엇이 폰에 남고 무엇이 인공지능으로 가는지', securityInner)
      + accHtml('morning', IC.sunrise, '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#f59e0b"/><circle cx="12" cy="13.6" r="3.9" fill="#fff"/><path d="M12 4.6v2.2M5.8 8.2l1.6 1.6M18.2 8.2l-1.6 1.6M3.6 18h16.8" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg> 아침 6시 자동 점검', '내 가게 상태를 매일 아침 확인', morningInner)
      + '<p class="rk924-priceline"><svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#60a5fa"/><rect x="4" y="6.4" width="16" height="11.2" rx="2.6" fill="#fff"/><rect x="4" y="9.4" width="16" height="2.2" fill="#1d4ed8"/><rect x="6.4" y="14" width="5.4" height="1.8" rx=".9" fill="#1d4ed8"/></svg> 요금 기준 · 초기 무료 유치 · 향후 월 29,000~49,000원대 검토 (타사 국내 53,900원 / 해외 14만 원+ 기준)</p>';

    var sec = document.createElement('section');
    sec.id = 'rkV924Group';
    sec.className = 'rk101-pcard rk924-group';
    sec.setAttribute('aria-label', 'v924 경쟁사 장점 6종 — 결재함 · 부재중 자동 문자 · 보안 방패 · 아침 6시 점검');
    sec.innerHTML = html;
    body.appendChild(sec);

    sec.addEventListener('click', onGroupClick);
    sec.addEventListener('input', onGroupInput);
    S.built = true;
    ACCS.forEach(function (k) { S.acc[k] = false; });
    paintBadges();
    paintSwitches();
    return true;
  }

  function onGroupClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var el;
    if ((el = t.closest('[data-rk924-toggle]'))) { e.preventDefault(); toggleAcc(el.getAttribute('data-rk924-toggle')); return; }
    if ((el = t.closest('[data-rk924-toggle-missed]'))) { e.preventDefault(); S.set.missedOn = !S.set.missedOn; saveSettings(); paintSwitches(); S.clicks['missedOn'] = (S.clicks['missedOn'] || 0) + 1; toast(S.set.missedOn ? '부재중 자동 문자를 켰어요 · 고정 IP 연동 후 자동 발송' : '부재중 자동 문자를 껐어요'); pulse(8); return; }
    if ((el = t.closest('[data-rk924-toggle-night]'))) { e.preventDefault(); S.set.nightBlock = !S.set.nightBlock; saveSettings(); paintSwitches(); S.clicks['night'] = (S.clicks['night'] || 0) + 1; toast(S.set.nightBlock ? '야간 차단 21:00~08:00 켜짐' : '야간 차단 꺼짐'); return; }
    if ((el = t.closest('[data-rk924-toggle-once]'))) { e.preventDefault(); S.set.oncePerDay = !S.set.oncePerDay; saveSettings(); paintSwitches(); S.clicks['once'] = (S.clicks['once'] || 0) + 1; toast(S.set.oncePerDay ? '같은 번호 1일 1회 켜짐' : '같은 번호 1일 1회 꺼짐'); return; }
    if ((el = t.closest('[data-rk924-toggle-morning]'))) { e.preventDefault(); S.set.morningOn = !S.set.morningOn; saveSettings(); paintSwitches(); S.clicks['morningOn'] = (S.clicks['morningOn'] || 0) + 1; toast(S.set.morningOn ? '아침 6시 자동 점검을 켰어요 · 실제 자동 실행은 서버 예약 연동 후' : '아침 6시 자동 점검을 껐어요'); return; }
    if ((el = t.closest('#rkV924OpenAppr'))) { e.preventDefault(); openApprovals(); return; }
    if ((el = t.closest('#rkV924MissedSave'))) { e.preventDefault(); saveMissedMsg(); return; }
    if ((el = t.closest('#rkV924MorningRun'))) { e.preventDefault(); runMorningCheck(); return; }
  }

  function onGroupInput(e) {
    var t = e.target; if (!t) return;
    if (t.id === 'rkV924MissedMsg') {
      var pv = id('rkV924MissedPrev'); if (pv) pv.textContent = String(t.value || '') || DEFAULT_MSG;
    }
  }

  function saveMissedMsg() {
    var ta = id('rkV924MissedMsg');
    var v = clean(ta ? ta.value : '');
    if (!v) v = DEFAULT_MSG;
    S.set.msg = v.slice(0, 120);
    if (ta) { try { ta.value = S.set.msg; } catch (e0) {} }
    saveSettings();
    var pv = id('rkV924MissedPrev'); if (pv) pv.textContent = S.set.msg;
    var note = id('rkV924MissedNote'); if (note) note.textContent = '설정 저장됨 · 고정 IP 연동 후 자동 발송';
    S.clicks['missedSave'] = (S.clicks['missedSave'] || 0) + 1;
    toast('부재중 자동 문자 설정을 저장했어요 · 고정 IP 연동 후 자동 발송');
    pulse(8);
    return true;
  }

  function paintSwitches() {
    var map = [
      ['[data-rk924-toggle-missed]', S.set.missedOn],
      ['[data-rk924-toggle-night]', S.set.nightBlock],
      ['[data-rk924-toggle-once]', S.set.oncePerDay],
      ['[data-rk924-toggle-morning]', S.set.morningOn]
    ];
    map.forEach(function (m) {
      var b = q('#rkV924Group ' + m[0]); if (!b) return;
      var on = !!m[1];
      if (b.classList.contains('is-on') !== on) b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var sp = b.querySelector('span'); if (sp) sp.textContent = on ? '켜짐' : '꺼짐';
    });
  }

  function toggleAcc(key, force) {
    if (!key) return false;
    var acc = q('#rkV924Group .rk924-acc[data-rk924-acc="' + key + '"]'); if (!acc) return false;
    var open = (force == null) ? !S.acc[key] : !!force;
    S.acc[key] = open;
    acc.classList.toggle('is-open', open);
    var bd = acc.querySelector('.rk924-accbody'); if (bd) bd.hidden = !open;
    var btn = acc.querySelector('.rk924-acchd'); if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    var ar = acc.querySelector('.rk924-ar'); if (ar) ar.textContent = open ? '접기' : '펼치기';
    S.clicks['acc_' + key] = (S.clicks['acc_' + key] || 0) + 1;
    pulse(8);
    return true;
  }

  function openAcc(key) { return toggleAcc(key, true); }

  /* ── 5. 결재함 (승인 · 보류 · 2회 삭제 · 배지) ────────────────────────── */
  function pendingList() { return S.items.filter(function (x) { return x.status === 'pending'; }); }
  function pendingCount() { return pendingList().length; }
  function findItem(x) { for (var i = 0; i < S.items.length; i++) if (S.items[i].id === x) return S.items[i]; return null; }
  function sortItems(a, b) {
    var pa = a.status === 'pending' ? 0 : 1, pb = b.status === 'pending' ? 0 : 1;
    if (pa !== pb) return pa - pb;
    return (b.updatedAt || b.ts || 0) - (a.updatedAt || a.ts || 0);
  }

  function renderMini() {
    var mini = id('rkV924ApprMini'); if (!mini) return;
    var pend = pendingList();
    var sig = pend.map(function (x) { return x.id + ':' + (x.title || ''); }).join('|');
    if (sig === S.miniSig && mini.getAttribute('data-sig') === sig) return;
    S.miniSig = sig; mini.setAttribute('data-sig', sig);
    if (!pend.length) {
      mini.innerHTML = '<div class="rk924-empty">대기 중인 초안이 없어요 — 말로 만들면 여기로 모여요.</div>';
      return;
    }
    mini.innerHTML = pend.slice(0, 3).map(function (x) {
      return '<div class="rk924-mrow">'
        + '<span class="rk924-typec" style="color:' + (TYPE_COLOR[x.type] || '#0369a1') + ';background:' + (TYPE_BG[x.type] || '#e0f2fe') + '">' + esc(TYPE_LB[x.type] || '초안') + '</span>'
        + '<b>' + esc(x.title || '') + '</b>'
        + (x.sample ? '<i class="rk924-sample">샘플</i>' : '')
        + '<em>대기</em></div>';
    }).join('') + (pend.length > 3 ? '<div class="rk924-more">+ ' + (pend.length - 3) + '건 더 있어요</div>' : '');
  }

  function paintBadges() {
    var pend = pendingCount();
    var b = id('rkV924PendBadge'); if (b) { b.textContent = String(pend); b.hidden = pend <= 0; }
    var n = id('rkV924PendN'); if (n) n.textContent = String(pend);
    var ob = id('rkV924OpenAppr'); if (ob) ob.textContent = pend > 0 ? ('결재함 열기 · 대기 ' + pend + '건 한 방 승인') : '결재함 열기';
    renderMini();
    /* ≡ 전체 메뉴 타일 빨간 숫자 배지 */
    var ts = qa('#rk823All .rk823-tile');
    for (var i = 0; i < ts.length; i++) {
      if (!/결재함/.test(ts[i].textContent || '')) continue;
      var bd = ts[i].querySelector('.rk924-tcount');
      if (pend > 0) {
        if (!bd) { bd = document.createElement('i'); bd.className = 'rk924-tcount'; try { ts[i].appendChild(bd); } catch (e0) {} }
        if (bd) bd.textContent = String(pend);
      } else if (bd && bd.parentNode) bd.parentNode.removeChild(bd);
    }
  }

  function buildAppr() {
    if (S.apprBuilt && id('rkV924Appr')) return true;
    if (id('rkV924Appr')) { S.apprBuilt = true; return true; }
    var el = document.createElement('div');
    el.id = 'rkV924Appr'; el.className = 'rk924-app'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '결재함 — AI가 준비한 초안을 한 방에 승인');
    el.innerHTML = ''
      + '<div class="rk924-wrap">'
      +   '<header class="rk924-hd">'
      +     '<button type="button" class="rk924-icbtn" id="rkV924ApprBack" aria-label="뒤로 — 결재함 닫기">' + IC.back + '</button>'
      +     '<div class="rk924-hd-tx"><b><svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#0ea5e9"/><path d="M4.4 7.2A2.4 2.4 0 0 1 6.8 4.8h10.4a2.4 2.4 0 0 1 2.4 2.4v9.6a2.4 2.4 0 0 1-2.4 2.4H6.8a2.4 2.4 0 0 1-2.4-2.4z" fill="#fff"/><path d="M4.6 13.4h4l1.2 1.8h4.4l1.2-1.8h4" fill="none" stroke="#0284c7" stroke-width="1.7" stroke-linejoin="round"/></svg> 결재함</b><span>AI가 준비한 초안 · 승인해야만 발송·발행</span></div>'
      +   '</header>'
      +   '<div class="rk924-sum" id="rkV924ApprSum"></div>'
      +   '<main class="rk924-body" id="rkV924ApprBody"></main>'
      + '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', onApprClick);
    S.apprBuilt = true;
    return true;
  }

  function itemHtml(x) {
    var st = x.status || 'pending';
    var stLb = st === 'approved' ? '승인됨' : (st === 'hold' ? '보류됨' : '대기');
    var res = x.result || (st === 'approved' ? '승인됨 (대기열 적재 · 실발송 0)' : (st === 'hold' ? '보류됨' : ''));
    var meta = [];
    if (x.to) meta.push('받는 사람 · ' + x.to);
    if (x.client) meta.push('거래처 · ' + x.client);
    if (x.amount) meta.push('금액 · ' + fmtWon(x.amount));
    return ''
      + '<article class="rk924-item is-' + esc(st) + '" data-rk924-item="' + esc(x.id) + '" data-type="' + esc(x.type || '') + '" data-status="' + esc(st) + '">'
      +   '<div class="rk924-item-hd">'
      +     '<span class="rk924-typec" style="color:' + (TYPE_COLOR[x.type] || '#0369a1') + ';background:' + (TYPE_BG[x.type] || '#e0f2fe') + '">' + esc(TYPE_LB[x.type] || '초안') + '</span>'
      +     (x.sample ? '<span class="rk924-sample is-on">샘플</span>' : '')
      +     '<span class="rk924-st is-' + esc(st) + '">' + esc(stLb) + '</span>'
      +   '</div>'
      +   '<b class="rk924-item-ttl">' + esc(x.title || '') + '</b>'
      +   '<p class="rk924-item-body">' + esc(x.body || '') + '</p>'
      +   (meta.length ? '<div class="rk924-item-meta">' + esc(meta.join(' · ')) + '</div>' : '')
      +   '<div class="rk924-item-acts">'
      +     '<button type="button" class="rk924-act is-ok" data-rk924-act="approve" data-rk924-id="' + esc(x.id) + '">승인</button>'
      +     '<button type="button" class="rk924-act is-hold" data-rk924-act="hold" data-rk924-id="' + esc(x.id) + '">보류</button>'
      +     '<button type="button" class="rk924-act is-del" data-rk924-act="del" data-rk924-id="' + esc(x.id) + '">삭제</button>'
      +   '</div>'
      +   (res ? '<div class="rk924-item-result">' + esc(res) + '</div>' : '')
      + '</article>';
  }

  function renderAppr() {
    if (!S.apprBuilt) return;
    var body = id('rkV924ApprBody'); if (!body) return;
    var sum = id('rkV924ApprSum');
    var pend = pendingCount();
    var appr = S.items.filter(function (x) { return x.status === 'approved'; }).length;
    var hold = S.items.filter(function (x) { return x.status === 'hold'; }).length;
    if (sum) {
      sum.innerHTML = '<span class="rk924-schip is-p">대기 <b>' + pend + '</b></span>'
        + '<span class="rk924-schip is-a">승인 <b>' + appr + '</b></span>'
        + '<span class="rk924-schip is-h">보류 <b>' + hold + '</b></span>'
        + '<em>승인해도 실제 발송·발행은 0 (대기열 적재)</em>';
    }
    var list = S.items.slice().sort(sortItems);
    if (!list.length) {
      body.innerHTML = '<div class="rk924-empty is-big">결재함이 비었어요.<br>톡방에 «한빛건설 150만원 견적서 만들어서 김대리한테 보내고 계산서 준비해 줘»라고 말해 보세요.</div>';
      return;
    }
    body.innerHTML = list.map(itemHtml).join('');
  }

  function onApprClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rkV924ApprBack')) { e.preventDefault(); closeApprovals(false); return; }
    var btn = t.closest('[data-rk924-act]'); if (!btn) return;
    e.preventDefault();
    var act = btn.getAttribute('data-rk924-act'), iid = btn.getAttribute('data-rk924-id');
    if (act === 'approve') { approve(iid); return; }
    if (act === 'hold') { hold(iid); return; }
    if (act === 'del') { delClick(iid, btn); return; }
  }

  function approve(iid) {
    var it = findItem(iid); if (!it) return false;
    it.status = 'approved'; it.result = '승인됨 (대기열 적재 · 실발송 0)'; it.updatedAt = now();
    saveStore(); S.clicks.approve = (S.clicks.approve || 0) + 1;
    toast('승인했어요 — 대기열에 넣었어요 (실발송 0)');
    renderAppr(); paintBadges(); pulse(10);
    return true;
  }
  function hold(iid) {
    var it = findItem(iid); if (!it) return false;
    it.status = 'hold'; it.result = '보류됨'; it.updatedAt = now();
    saveStore(); S.clicks.hold = (S.clicks.hold || 0) + 1;
    toast('보류했어요 — 나중에 다시 결정할 수 있어요');
    renderAppr(); paintBadges(); pulse(10);
    return true;
  }
  function removeItem(iid) {
    var i = -1; for (var k = 0; k < S.items.length; k++) if (S.items[k].id === iid) { i = k; break; }
    if (i < 0) return false;
    S.items.splice(i, 1);
    delete S.delArm[iid];
    saveStore(); S.clicks.del = (S.clicks.del || 0) + 1;
    toast('삭제했어요');
    renderAppr(); paintBadges();
    return true;
  }
  function delClick(iid, btn) {
    var armed = S.delArm[iid];
    if (armed && (now() - armed) <= DEL_ARM_MS) { removeItem(iid); return; }
    S.delArm[iid] = now();
    S.clicks.delArm = (S.clicks.delArm || 0) + 1;
    if (btn) {
      btn.classList.add('is-armed');
      btn.textContent = '정말 삭제?';
    }
    toast('한 번 더 누르면 삭제돼요 (4초 안에)');
    setTimeout(function () {
      var a = S.delArm[iid];
      if (a && (now() - a) >= DEL_ARM_MS - 50) {
        delete S.delArm[iid];
        var b2 = q('#rkV924Appr [data-rk924-act="del"][data-rk924-id="' + iid + '"]');
        if (b2) { b2.classList.remove('is-armed'); b2.textContent = '삭제'; }
      }
    }, DEL_ARM_MS);
  }

  /* ── 6. LIFO 스택 (talk-mode rkStack 공용 · v923 과 같은 형식) ─────────── */
  function rkStackArr() { try { var s = window.__talk && window.__talk.rkStack; return (s && s.push) ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = rkStackArr(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkPush(key, closeFn) {
    var st = rkStackArr(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e) {}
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

  function openApprovals() {
    buildAppr();
    if (!S.apprOpen) {
      S.apprOpen = true;
      var el = id('rkV924Appr'); if (el) el.hidden = false;
      try { document.documentElement.classList.add('rk924-aopen'); } catch (e0) {}
      stkPush(STACK_KEY, function () { closeApprovals(true); });
      S.clicks.openAppr = (S.clicks.openAppr || 0) + 1;
    }
    renderAppr();
    var body = id('rkV924ApprBody'); if (body) { try { body.scrollTop = 0; } catch (e1) {} }
    try { if (window.__talk && typeof window.__talk.syncHistory === 'function') window.__talk.syncHistory(); } catch (e2) {}
    return true;
  }
  function closeApprovals(fromHist) {
    if (!S.apprOpen) return false;
    S.apprOpen = false;
    var el = id('rkV924Appr'); if (el) el.hidden = true;
    try { document.documentElement.classList.remove('rk924-aopen'); } catch (e0) {}
    if (!fromHist) stkRemove(STACK_KEY);
    S.clicks.closeAppr = (S.clicks.closeAppr || 0) + 1;
    return true;
  }

  /* ── 7. 말 한마디 1줄 체인 — 견적 → 문자 → 세금계산서 → 결재함 ─────────── */
  function parseAmount(t) {
    var m = t.match(/(\d[\d,]*(?:\.\d+)?)\s*(억|만)\s*(?:원)?/);
    if (m) {
      var n = parseFloat(m[1].replace(/,/g, '')) * (m[2] === '억' ? 100000000 : 10000);
      if (n > 0) return { amount: Math.round(n), raw: m[0], index: m.index };
    }
    m = t.match(/(\d[\d,]{2,})\s*원/);
    if (m) { var n2 = parseInt(m[1].replace(/,/g, ''), 10); if (n2 > 0) return { amount: n2, raw: m[0], index: m.index }; }
    return null;
  }
  var STOPW = /^(레키야|레키|렉키야|렉키|오늘|내일|이번|그리고|그럼|좀|이거|그거|저거|내|우리|새|새로|다시|빨리|바로)$/;
  function parseClient(t, am) {
    if (!am) return '';
    var before = t.slice(0, am.index);
    before = before.replace(/^(레키야|레키|렉키야|렉키)[,\s]*/, '').trim();
    var toks = before.split(/\s+/).filter(Boolean);
    for (var i = 0; i < toks.length; i++) {
      var w = toks[i].replace(/(한테|에게|에서|께|으로|로|에|의|님|이|가|은|는|을|를|와|과|랑)$/, '').replace(/[(),]/g, '');
      if (!w || STOPW.test(w)) continue;
      if (/(견적|견적서|세금계산서|계산서|문자|보내|발송|만들|준비|해줘|줘)$/.test(w)) continue;
      return w.slice(0, 20);
    }
    return '';
  }
  function parseRecipient(t) {
    var m = t.match(/([가-힣]{1,3})(대리|부장|과장|차장|팀장|사장|실장|소장|주임|이사|매니저|담당|원장|점장|선생님)(?=[한에께,.\s]|$)/);
    if (m) return m[1] + m[2];
    m = t.match(/([가-힣]{2,5})(?:한테|에게|께)/);
    if (m && !/(거래처|고객|회사|업체)$/.test(m[1])) return m[1];
    return '';
  }
  function parseChain(text) {
    var t = clean(text || '');
    if (!t) return { ok: false };
    t = t.replace(/^(레키야|레키|렉키야|렉키)[,]?\s*/, '');
    if (!/견적/.test(t)) return { ok: false };
    if (!/(세금\s*계산서|계산서|청구서|문자|보내|발송|전달|준비)/.test(t)) return { ok: false };
    var am = parseAmount(t);
    if (!am) return { ok: false };
    var client = parseClient(t, am) || '거래처';
    var recipient = parseRecipient(t) || (client + ' 담당자');
    return { ok: true, text: t, client: client, recipient: recipient, amount: am.amount, amountRaw: am.raw };
  }
  function buildChainItems(pc) {
    var ts = now(), won = fmtWon(pc.amount);
    return [
      { id: mkId('q'), type: 'quote', title: '견적서 초안 · ' + pc.client, client: pc.client, recipient: pc.recipient, amount: pc.amount,
        body: '공급가액 ' + won + ' (부가세 별도) · 품목·수량은 내 서류함 견적서에서 채워요.', status: 'pending', sample: false, source: 'chain', ts: ts, updatedAt: ts },
      { id: mkId('s'), type: 'sms', title: '문자 초안 · ' + pc.recipient, to: pc.recipient, client: pc.client, amount: pc.amount,
        body: '[렉카연대] ' + pc.client + ' 견적서 초안을 보내드려요. 금액 ' + won + '(부가세 별도)입니다. 확인 부탁드려요.', status: 'pending', sample: false, source: 'chain', ts: ts + 1, updatedAt: ts + 1 },
      { id: mkId('t'), type: 'tax', title: '세금계산서 초안 · ' + pc.client, client: pc.client, amount: pc.amount,
        body: '공급받는자 ' + pc.client + ' · 공급가액 ' + won + ' · 세액 별도 · 발행은 승인 후 홈택스에서 확인해요.', status: 'pending', sample: false, source: 'chain', ts: ts + 2, updatedAt: ts + 2 }
    ];
  }
  function runChain(text) {
    var pc = parseChain(text);
    if (!pc.ok) return { ok: false, reason: '견적 + 금액(예: 150만원) + 보내기/계산서가 들어간 한 줄이어야 해요' };
    var items = buildChainItems(pc);
    for (var i = 0; i < items.length; i++) S.items.push(items[i]);
    saveStore();
    S.lastChain = { text: clean(text), client: pc.client, recipient: pc.recipient, amount: pc.amount, ids: items.map(function (x) { return x.id; }), at: now() };
    var reply = pc.client + ' · ' + pc.recipient + ' 앞으로 초안 3장을 만들었어요. ① 견적서 ' + fmtWon(pc.amount) + ' ② 문자 초안 ③ 세금계산서 초안 → 결재함에 대기로 넣었어요. 승인 전에는 발송·발행되지 않아요.';
    S.clicks.chain = (S.clicks.chain || 0) + 1;
    toast('결재함에 초안 3장을 넣었어요 (승인 전 발송 0)');
    paintBadges();
    if (S.apprBuilt && S.apprOpen) renderAppr();
    return { ok: true, client: pc.client, recipient: pc.recipient, amount: pc.amount, ids: items.map(function (x) { return x.id; }), count: items.length, reply: reply };
  }
  function tryHandle(text) {
    var t = clean(text); if (!t) return false;
    var pc = parseChain(t);
    if (!pc.ok) return false;
    var res = runChain(t);
    if (!res || !res.ok) return false;
    S.hookedUsed++;
    try {
      if (window.__talk && typeof window.__talk.addBubble === 'function') {
        window.__talk.addBubble('user', t);
        window.__talk.addBubble('ai', res.reply);
      }
    } catch (e) { logErr('bubble', e); }
    return true;
  }

  /* ── 8. 아침 6시 모의 점검 결과 ───────────────────────────────────────── */
  function runMorningCheck() {
    var ts = now();
    S.set.lastCheck = ts; saveSettings();
    S.lastCheck = ts;
    S.clicks.morningRun = (S.clicks.morningRun || 0) + 1;
    var box = id('rkV924MorningResult');
    if (box) {
      box.hidden = false;
      box.innerHTML = ''
        + '<div class="rk924-mres-hd"><b>점검 결과</b><span class="rk924-pill-mini">미리보기</span><em>' + esc(fmtWhen(ts)) + ' 기준</em></div>'
        + '<div class="rk924-mres-row is-ok"><i><svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.2" fill="#22c55e"/><path d="m7.6 12.4 3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i><span>내 가게 앱 열림</span><b>정상</b></div>'
        + '<div class="rk924-mres-row is-warn"><i>!</i><span>검색 노출</span><b>확인 필요</b></div>'
        + '<div class="rk924-mres-row is-ok"><i><svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9.2" fill="#22c55e"/><path d="m7.6 12.4 3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i><span>미답변 문의</span><b>0건</b></div>'
        + '<p class="rk924-honest">미리보기 결과예요 · 실제 외부 서버 호출 0</p>';
    }
    toast('모의 점검을 마쳤어요 · 미리보기 결과 (외부 서버 호출 0)');
    return { ok: true, at: ts, label: fmtWhen(ts), items: [ { k: 'app', lb: '내 가게 앱 열림', st: 'ok', v: '정상' }, { k: 'search', lb: '검색 노출', st: 'warn', v: '확인 필요' }, { k: 'inquiry', lb: '미답변 문의', st: 'ok', v: '0건' } ] };
  }

  /* ── 9. 음성/톡방 훅 (window.__talk.handleUserText 감싸기) ─────────────── */
  function hookTalk() {
    if (S.hooked) return;
    var T = window.__talk;
    if (!T || typeof T.handleUserText !== 'function') return;
    var orig = T.handleUserText;
    if (orig.__rkV924) { S.hooked = true; return; }
    var wrapped = function (text, opts) {
      try { if (tryHandle(text)) return Promise.resolve(true); } catch (e) { logErr('tryHandle', e); }
      return orig.apply(this, arguments);
    };
    wrapped.__rkV924 = 1;
    T.handleUserText = wrapped;
    S.hooked = true;
  }

  /* ── 10. tick ─────────────────────────────────────────────────────────── */
  function tick() {
    S.ticks++;
    try {
      buildGroup();
      paintBadges();
      if (!S.hooked) hookTalk();
    } catch (e) { logErr('tick', e); }
  }

  function init() {
    try { loadStore(); loadSettings(); seedSamples(); } catch (e) { logErr('initData', e); }
    try { buildGroup(); } catch (e0) { logErr('initBuild', e0); }
    try { hookTalk(); } catch (e1) { logErr('initHook', e1); }
    tick();
    setTimeout(tick, 300); setTimeout(tick, 900); setTimeout(tick, 1800); setTimeout(tick, 3200);
    setInterval(tick, 400);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  /* ── 11. 검증용 상태 · 공개 API ───────────────────────────────────────── */
  function stateOf() {
    var st = null;
    try { st = (window.__talk && window.__talk.rkStack) ? window.__talk.rkStack.map(function (x) { return x && x.key; }) : []; } catch (e) { st = []; }
    return {
      ver: VER, built: S.built, approvalsOpen: S.apprOpen, pending: pendingCount(),
      counts: { all: S.items.length, pending: pendingCount(), approved: S.items.filter(function (x) { return x.status === 'approved'; }).length, hold: S.items.filter(function (x) { return x.status === 'hold'; }).length },
      items: S.items.map(function (x) { return { id: x.id, type: x.type, title: x.title, status: x.status, sample: !!x.sample, source: x.source || '', amount: x.amount || 0, result: x.result || '' }; }),
      settings: JSON.parse(JSON.stringify(S.set)),
      acc: JSON.parse(JSON.stringify(S.acc)),
      lastChain: S.lastChain ? JSON.parse(JSON.stringify(S.lastChain)) : null,
      lastCheck: S.lastCheck, lastToast: S.lastToast,
      stack: st, hooked: S.hooked, hookedUsed: S.hookedUsed,
      clicks: JSON.parse(JSON.stringify(S.clicks)), errors: S.errors.slice(),
      geom: (function () { var a = id('rkV924Appr'); if (!a) return null; var r = a.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), hidden: !!a.hidden }; })()
    };
  }
  function settingsOf() { return JSON.parse(JSON.stringify(S.set)); }
  function setSetting(k, v) { if (k in S.set) { S.set[k] = v; saveSettings(); paintSwitches(); } return settingsOf(); }

  window.__rkV924 = {
    ver: VER, state: stateOf,
    openApprovals: openApprovals, closeApprovals: closeApprovals,
    isApprovalsOpen: function () { return S.apprOpen; },
    openAcc: openAcc, toggleAcc: toggleAcc,
    runChain: runChain, parseChain: parseChain,
    approve: approve, hold: hold, remove: removeItem, delClick: delClick,
    addDraft: function (d) {
      if (!d || typeof d !== 'object') return null;
      var x = { id: d.id || mkId('d'), type: d.type || 'sms', title: d.title || '초안', body: d.body || '', to: d.to || '', client: d.client || '', amount: Number(d.amount) || 0,
        status: 'pending', sample: !!d.sample, source: d.source || 'api', ts: now(), updatedAt: now() };
      S.items.push(x); saveStore(); paintBadges(); if (S.apprBuilt && S.apprOpen) renderAppr();
      return x.id;
    },
    settings: settingsOf, saveSettings: function () { saveSettings(); return true; }, setSetting: setSetting,
    saveMissedMsg: saveMissedMsg, runMorningCheck: runMorningCheck,
    list: function () { return JSON.parse(JSON.stringify(S.items)); }
  };
})();
