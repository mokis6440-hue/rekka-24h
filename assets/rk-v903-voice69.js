/*! rk-v903-voice69.js — v903 69번 「말로 출동접수 → 3/3 [접수하기] 직행 → 3초 자동 접수(취소 가능) → 실시간 관제 자동 연결」
   ──────────────────────────────────────────────────────────────────────────────
   사용자 지시 (#227247 · #227259 · #227280 · #227285 · #227296):
     "배터리 방전됐어 출동 접수해 줘" · "타이어 펑크 났어 견인 불러 줘" · "기름 떨어졌어" · "사고 났어"
     → 증상 자동 매칭(9종: 사고 · 고장·정비 · 배터리 · 타이어 펑크 · 잠김·키 · 연료·급유 · 전복·구난 · 견인 · 기타)
     → 현재 GPS + 내 정보(rk101_profile_v1 전화번호·차량번호·차종) 자동 채움
     → 1/3·2/3 건너뛰고 곧바로 3/3 «접수 확인» 화면
     → 큰 3초 자동 접수 카운트다운 ([취소] 로 오인식 즉시 중단 가능)
     → 3초 뒤 사람 손 없이 자동 접수 → 접수 즉시 «③ 실시간 관제» 화면 자동 오픈(접수 번호 · 관제 지도)
   · 기존 수동 1/3 → 2/3 → 3/3 흐름 · LIFO 뒤로가기 · 내부 단가/정산 0% 노출은 그대로(무손상)
   · 검증 API: window.__rk903v = { version, match(text), open({code,label,text}), cancel(), state() }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk903v && window.__rk903v.version === '903v69') return;
  var V = '903v69';
  var H = document.documentElement;
  var PF_KEY = 'rk101_profile_v1';
  var CD_SEC = 3;
  var CD_MS = CD_SEC * 1000;
  var SYM_LB = {
    '사고': '사고', '정비': '고장·정비', '방전': '배터리', '빵구': '타이어 펑크', '잠금해제': '잠김·키',
    '비상급유': '연료·급유', '구난': '전복·구난', '견인': '견인', '기타': '기타'
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }
  function digits(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
  function fmtTel(s) {
    var d = digits(s).slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }

  var S = {
    phase: 'idle',              /* idle · opening · countdown · cancelled · wait · done · control */
    job: null,                  /* { code, label, text, at } */
    code: '', label: '', text: '',
    cd: { on: false, left: CD_SEC, timer: 0, endAt: 0, startedAt: 0 },
    submitted: null,            /* { reason: 'timer'|'manual', at } */
    autoSubmitted: 0, cancelPressed: 0, cancels: 0, opens: 0,
    doneAt: 0, closingAt: 0, controlAt: 0, step: 0, ticks: 0,
    lastErr: '', seq: 0, opened: false
  };

  function st67() { try { return (window.__rk67 && window.__rk67.state) ? window.__rk67.state() : null; } catch (e) { return null; } }
  function st815() { try { return (window.__rk815t && window.__rk815t.state) ? window.__rk815t.state() : null; } catch (e) { return null; } }

  /* ══════════════════════════════════════════════════════════════════════════
     ① 말귀 — 증상 + 출동/접수 의도 → 9종 증상 코드
     ══════════════════════════════════════════════════════════════════════════ */
  var NONVEH = /(냉장고|세탁기|에어컨|보일러|휴대폰|핸드폰|스마트폰|컴퓨터|노트북|전자레인지|정수기|청소기|건조기|식기세척기|밥솥|선풍기|제습기|가습기|티비|tv|인터폰|변기|수도꼭지|전등|조명|공유기|와이파이|프린터|복합기|cctv|모니터|태블릿|충전기|드라이기|헤어드라이어|로봇청소기)/i;
  var VEHCTX = /(차량|자동차|트럭|화물|렉카|견인|구난|오토바이|이륜|픽업|승용|특장|윙바디|탱크로리|냉동탑|덤프|크레인|차에어컨|차시동|차배터리|차문|차키|타이어|바퀴|엔진|브레이크|라이트)/;

  function match(text) {
    try {
      var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
      if (!s || s.length > 80) return null;
      if (/(유튜브|유투브|youtube|노래|음악|틀어|들려|재생)/i.test(s)) return null;
      /* 다른 정품 직통(원링크 상황실 · 기사 관제 · 전국 관제 · 메신저 · 모임방)은 그대로 양보 */
      if (/(원링크|출동\s*상황실|출동\s*상황|온링크|고객\s*출동|기사\s*관제|기사관제|전국\s*관제|관제\s*지도|관제\s*화면|메신저|가족\s*모임|모임방|단톡방)/.test(s)) return null;
      var t = s.replace(/\s+/g, '').replace(/^(레키야|레키|렉키야|렉키)[,]?/, '');
      if (!t) return null;
      if (/(취소|닫아|꺼|중단|그만|멈춰|정지|숨겨|지워)/.test(t) && !/(접수|출동|불러|요청|긴급)/.test(t)) return null;
      if (/\d{3}[- ]?\d{3,4}[- ]?\d{4}/.test(s)) return null;              /* 전화번호 언급은 위치·문자 흐름 */
      if (/(위치|좌표|지도).{0,4}(전송|보내|발송|공유|문자)/.test(t)) return null;
      /* 요금·견적·서류·업체 질문은 양보 */
      if (/(요금|견적|비용|얼마|단가|운임|할증|시세|요금표|계산서|동의서|서류|정비소|공업사|업체|보험사|보험료|자차|기름값)/.test(t)) return null;
      /* 비차량 가전·기기 고장은 일상 대화 */
      if (NONVEH.test(t) && !VEHCTX.test(t)) return null;
      /* 구난 장비 분리 안내 등은 출동 요청이 아니다 */
      if (/(구난장비|장비분리|장비구분|장비떼|장비빼|장비해체)/.test(t) && !/(출동|불러|요청|접수|보내)/.test(t)) return null;

      var hasVerb = /(접수|출동|불러|요청|긴급|보내|도와|구해|와줘|와\s*줘|와주세요)/.test(t);
      /* 질문·잡담이면 양보(단, 접수/출동 같은 실행 말이 있으면 진행) */
      if (!hasVerb && /(뭐야|뭐지|뭔가요|뭐예요|왜|어떻게|어떤|원인|방법|알려|안내|궁금|차이|의미|뜻|언제|어디서|어디야|어디예요|되나요|되냐|할까|싶어|싶다)/.test(t)) return null;

      var code = '', label = '';
      var accidentOk = /사고|추돌|접촉|부딪|충돌|들이받/.test(t) && !/(사고싶|사고팔|사고사|사고삼|사고남|사고가\s*아니)/.test(t);
      if (/(배터리|밧데리|방전|시동이안|시동안걸|시동이안걸|시동안|시동이걸|시동을걸|점프)/.test(t)) { code = '방전'; label = SYM_LB[code]; }
      else if (/(타이어|펑크|빵구|빵꾸|바람이빠|바람빠|바람이빠졌|바람빠졌)/.test(t)) { code = '빵구'; label = SYM_LB[code]; }
      else if (/(기름|연료|급유|주유|휘발유|경유|디젤|가솔린|lpg)/i.test(t)) { code = '비상급유'; label = SYM_LB[code]; }
      else if (/(잠김|잠겼|차키|열쇠|스마트키|키를|키가|문이안열|시동키)/.test(t)) { code = '잠금해제'; label = SYM_LB[code]; }
      else if (/(전복|구난|수렁|고립|끼었|끼어|빠졌|빠져|진흙|도랑|논두렁|개천)/.test(t)) { code = '구난'; label = SYM_LB[code]; }
      else if (accidentOk) { code = '사고'; label = SYM_LB[code]; }
      else if (/(고장|정비|수리|점검|경고등|누유|누수|오일|엔진|브레이크|변속|클러치|부품이|작동안|먹통)/.test(t)) { code = '정비'; label = SYM_LB[code]; }
      else if (/(견인|긴출|끌어|끌고|옮겨|옮기)/.test(t)) { code = '견인'; label = SYM_LB[code]; }
      else if (hasVerb && /(출동|접수|불러|긴급)/.test(t)) { code = '기타'; label = SYM_LB[code]; }
      if (!code) return null;
      /* 증상만 말했어도 «났어·됐어·터졌어·떨어졌어» 같은 발생 표현이면 접수 직행(말로 다 한다) */
      if (!hasVerb && !/(났|났어|났어요|났습니다|됐|됐어|됐어요|됐습니다|터졌|떨어졌|방전|펑크|걸려|걸렸|잠겼|끼었|빠졌|먹통|사고야|사고예요|사고입니다|고장났|고장나|고장이야|고장이에요)/.test(t)) return null;
      return { code: code, label: label };
    } catch (eM) { return null; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② 내 정보(rk101_profile_v1) — 전화번호 · 이름 · 차종·번호판
     ══════════════════════════════════════════════════════════════════════════ */
  function readProfile() {
    var out = { phone: '', name: '', car: '', model: '', plate: '' };
    try {
      var p = JSON.parse(localStorage.getItem(PF_KEY) || 'null') || {};
      var v = (p.vehicle && typeof p.vehicle === 'object') ? p.vehicle : {};
      var c = (p.car && typeof p.car === 'object') ? p.car : {};
      out.phone = clean(p.phone || p.tel || '');
      out.name = clean(p.name || p.nick || '');
      out.model = clean(v.model || c.model || '');
      out.plate = clean(v.plate || c.plate || '');
      var ton = clean(v.ton || c.ton || '');
      out.car = [out.model, (ton && !/톤$/.test(out.model) ? (ton + '톤') : ''), out.plate].filter(Boolean).join(' · ');
      if (!out.phone) {   /* 옛 저장본 폴백 */
        try {
          var o = JSON.parse(localStorage.getItem('rk853_profile_v1') || 'null') || {};
          out.phone = clean(o.phone || '');
        } catch (e0) {}
      }
      if (!out.car) {
        try {
          var cc = JSON.parse(localStorage.getItem('rk_cust_car_v1') || 'null') || {};
          out.car = clean([cc.model || cc.car || '', cc.plate || cc.number || ''].filter(Boolean).join(' · '));
        } catch (e1) {}
      }
    } catch (e) {}
    return out;
  }

  /* 내 정보(rk101) → 옛 출동접수 저장본(rk853·rk_cust_car)에 빈 칸만 메워 둔다 —
     rk859·rk866 이 «저장된 차량 정보가 없어요» 토스트를 띄우거나 회원 모드를 비회원으로 되돌리지 않게 */
  function syncLegacyProfile(prof) {
    if (!prof || digits(prof.phone).length < 10) return false;
    var did = false;
    try {
      var cur = JSON.parse(localStorage.getItem('rk853_profile_v1') || 'null') || {};
      var ch = false;
      if (digits(cur.phone || '').length < 10) { cur.phone = fmtTel(prof.phone); ch = true; }
      if (!clean(cur.car || '') && prof.car) { cur.car = prof.car; ch = true; }
      if (!clean(cur.name || '') && prof.name) { cur.name = prof.name; ch = true; }
      if (ch) { localStorage.setItem('rk853_profile_v1', JSON.stringify(cur)); did = true; }
    } catch (e0) {}
    try {
      var cc = JSON.parse(localStorage.getItem('rk_cust_car_v1') || 'null') || {};
      var ch2 = false;
      if (!clean(cc.model || cc.car || '') && prof.model) { cc.model = prof.model; ch2 = true; }
      if (!clean(cc.plate || '') && prof.plate) { cc.plate = prof.plate; ch2 = true; }
      if (!clean(cc.tel || cc.phone || '')) { cc.tel = fmtTel(prof.phone); ch2 = true; }
      if (!clean(cc.name || '') && prof.name) { cc.name = prof.name; ch2 = true; }
      if (ch2) { localStorage.setItem('rk_cust_car_v1', JSON.stringify(cc)); did = true; }
    } catch (e1) {}
    return did;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ③ 3/3 자동 접수 카운트다운 바 (#rk903Cd)
     ══════════════════════════════════════════════════════════════════════════ */
  function cdHtml() {
    return '<span class="rk903cd-ring" aria-hidden="true">'
      + '<svg viewBox="0 0 42 42"><circle class="rk903cd-bg" cx="21" cy="21" r="18"></circle>'
      + '<circle class="rk903cd-fg" cx="21" cy="21" r="18"></circle></svg>'
      + '<span class="rk903cd-num" id="rk903CdNum">' + CD_SEC + '</span></span>'
      + '<span class="rk903cd-tx"><b id="rk903CdTtl">' + CD_SEC + '초 뒤 자동 접수</b><span id="rk903CdSub">잘못 들었으면 [취소]로 멈춰요</span></span>'
      + '<button type="button" class="rk903cd-cancel" id="rk903CdCancel" aria-label="자동 접수 취소 — 직접 접수하기로 바꿔요">취소</button>';
  }
  function removeCd() {
    var el = id('rk903Cd'); if (el && el.parentNode) el.parentNode.removeChild(el);
  }
  function ensureCd() {
    var st = st67(); if (!st || !st.open || st.stage !== 2) { removeCd(); if (H.getAttribute('data-rk903cd') === '1') H.removeAttribute('data-rk903cd'); return null; }
    if (H.getAttribute('data-rk903cd') !== '1') H.setAttribute('data-rk903cd', '1');
    var body = id('rk67Body'); if (!body) return null;
    var el = id('rk903Cd');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rk903Cd'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-label', CD_SEC + '초 뒤 자동 접수 — 취소 가능');
      el.innerHTML = cdHtml();
      var note = id('rk866ModeNotice');
      var sum = id('rk67Sum');
      var anchor = note || (sum && sum.nextSibling) || id('rk67Fields') || null;
      try { if (anchor && anchor.parentNode === body) body.insertBefore(el, anchor); else body.appendChild(el); } catch (e0) { body.appendChild(el); }
    }
    return el;
  }
  function paintCd() {
    var el = id('rk903Cd'); if (!el) return;
    var num = id('rk903CdNum'), ttl = id('rk903CdTtl'), sub = id('rk903CdSub');
    if (S.cd.on) {
      el.classList.remove('is-cancel');
      el.classList.add('is-run');
      if (num) num.textContent = String(Math.max(1, S.cd.left));
      if (ttl) ttl.textContent = CD_SEC + '초 뒤 자동 접수';
      if (sub) sub.textContent = (S.cd.left > 1 ? (S.cd.left + '초 남았어요 · ') : '곧 접수돼요 · ') + '취소는 여기';
      el.setAttribute('aria-label', S.cd.left + '초 뒤 자동 접수 — 취소 가능');
    } else if (S.phase === 'cancelled') {
      el.classList.remove('is-run'); el.classList.add('is-cancel');
      if (ttl) ttl.textContent = '자동 접수 취소 — [접수하기]를 눌러야 접수돼요';
      if (sub) sub.textContent = '화면 그대로 두고 다시 확인할 수 있어요';
      el.setAttribute('aria-label', '자동 접수 취소됨 — 접수하기를 누르면 접수돼요');
    }
  }
  function clearCdTimers() {
    if (S.cd.timer) { try { clearInterval(S.cd.timer); } catch (e0) {} S.cd.timer = 0; }
    S.cd.on = false;
  }
  function startCountdown() {
    clearCdTimers();
    var el = ensureCd(); if (!el) return false;
    /* v913 — 다시 접수할 때(2번째 이후) 이전 접수의 submitted·controlAt 이 남아 새 카운트다운을 막지 않게 초기화 */
    S.submitted = null; S.code = ''; S.doneAt = 0; S.closingAt = 0; S.controlAt = 0;
    S.cd.on = true; S.cd.left = CD_SEC; S.cd.startedAt = now(); S.cd.endAt = S.cd.startedAt + CD_MS;
    S.phase = 'countdown';
    paintCd();
    /* 링 애니메이션 재시작 */
    (function () { var e = id('rk903Cd'); if (!e) return; e.classList.remove('is-run'); void e.offsetWidth; e.classList.add('is-run'); })();
    S.cd.timer = setInterval(function () {
      if (!S.cd.on) return;
      var st = st67();
      if (!st || !st.open || st.stage !== 2) { clearCdTimers(); return; }
      var remain = S.cd.endAt - now();
      var left = Math.max(1, Math.ceil(remain / 1000));
      if (left !== S.cd.left) { S.cd.left = left; paintCd(); }
      if (remain <= 0) { clearCdTimers(); submitNow('timer'); }
    }, 80);
    return true;
  }
  function cancelByUser(src) {
    if (S.phase !== 'countdown' && !S.cd.on) return false;
    clearCdTimers();
    S.cancelPressed = (src === 'user') ? (S.cancelPressed + 1) : S.cancelPressed;
    S.cancels++;
    S.phase = 'cancelled';
    ensureCd(); paintCd();
    try { window.__rk903vCancel = { at: now(), src: src || 'user', left: S.cd.left }; } catch (e0) {}
    return true;
  }

  function setInput(el, val) {
    if (!el) return false;
    try { var d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); if (d && d.set) d.set.call(el, val); else el.value = val; } catch (e0) { try { el.value = val; } catch (e1) {} }
    try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e2) {}
    try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (e3) {}
    return true;
  }
  function fill67() {
    var prof = readProfile();
    var mode = S.job && S.job.mode ? S.job.mode : 'member';
    var filled = { phone: false, car: false, consent: false, mode: mode };
    var phEl = id('rk67Phone');
    if (phEl && prof.phone) { setInput(phEl, fmtTel(prof.phone)); filled.phone = clean(phEl.value); }
    if (mode === 'member') {
      var carEl = id('rk67Car');
      if (carEl) { if (prof.car) setInput(carEl, prof.car); filled.car = clean(carEl.value); }
    } else {
      var nmEl = id('rk67Name');
      if (nmEl && prof.name) setInput(nmEl, prof.name);
      filled.car = prof.car;
    }
    var ck = id('rk67Consent');
    if (ck && !ck.checked) {
      try { ck.checked = true; ck.dispatchEvent(new Event('change', { bubbles: true })); } catch (e4) { try { ck.checked = true; } catch (e5) {} }
    }
    filled.consent = !!(ck && ck.checked);
    try { window.__rk903vFill = filled; } catch (e6) {}
    return filled;
  }

  function submitNow(reason) {
    var st = st67();
    if (!st || !st.open || st.stage !== 2) return false;
    clearCdTimers();
    S.submitted = { reason: reason || 'timer', at: now() };
    if (reason === 'timer') S.autoSubmitted++;
    S.phase = 'wait';
    try { window.__rk903vSubmit = { reason: S.submitted.reason, at: S.submitted.at }; } catch (e0) {}
    /* 실제 [접수하기] 버튼을 눌러 기존 접수 흐름·rk867(접수 시작 시각)·rk866 제출 훅을 그대로 통과한다 */
    try {
      var sb = id('rk67Submit');
      if (sb && typeof sb.click === 'function') sb.click();
      else window.__rk67.submit();
    } catch (e1) { S.lastErr = 'submit:' + String(e1); return false; }
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ④ 음성 직행 진입 — openWip → 3/3 → 자동 채움 → 3초 카운트다운
     ══════════════════════════════════════════════════════════════════════════ */
  function openVoiceDispatch(o) {
    o = o || {};
    try {
      if (!window.__rk67 || !window.__rk867 || typeof window.__rk867.openWip !== 'function') return { ok: false, reply: '' };
      var code = SYM_LB[o.code] ? o.code : '기타';
      var label = SYM_LB[code];
      clearCdTimers();
      removeCd();
      try { H.removeAttribute('data-rk903cd'); } catch (e0) {}
      S.seq++;
      S.phase = 'opening'; S.opened = false; S.code = ''; S.doneAt = 0; S.closingAt = 0; S.controlAt = 0; S.step = 0;
      S.submitted = null; S.autoSubmitted = 0; S.cancelled = false;
      S.job = { code: code, label: label, text: String(o.text || ''), at: now(), mode: 'member' };
      S.opens++;
      /* 내 정보에 전화번호가 없으면 비회원(번호 직접 입력) 3/3 — 카운트다운은 번호가 채워졌을 때만 */
      var prof = readProfile();
      var hasPhone = digits(prof.phone).length >= 10;
      S.job.mode = hasPhone ? 'member' : 'guest';
      S.job.prof = prof;
      try { if (hasPhone) syncLegacyProfile(prof); } catch (eS) {}
      try { window.__rk903vOpen = { code: code, label: label, text: S.job.text, at: S.job.at, mode: S.job.mode, seq: S.seq }; } catch (e1) {}
      try { window.__rk867.openWip(); } catch (e2) { try { window.__talk.openGoNow({}); } catch (e3) {} }
      var seq = S.seq;
      var t0 = now();
      var step = 0;   /* v913 121번 — 새 순서: 0 대기 → 1 증상(1단계) → 2 회원/게스트(2단계) → 3 확인·카운트다운 */
      var finishOpen = function () {
        clearInterval(iv);
        S.opened = true;
        /* 3/3 렌더 직후 — 폰트/레이아웃 한 프레임 뒤에 채움 + 카운트다운 */
        setTimeout(function () {
          if (seq !== S.seq) return;
          var s2 = st67(); if (!s2 || !s2.open || s2.stage !== 2) return;
          fill67();
          var okPhone = digits((id('rk67Phone') || {}).value || '').length >= 10;
          if (okPhone) startCountdown();
          else { ensureCd(); S.phase = 'manual'; paintCd(); }
        }, 90);
      };
      var iv = setInterval(function () {
        if (seq !== S.seq) { clearInterval(iv); return; }
        var st = st67();
        if (!st || !st.open) { if (now() - t0 > 2500) { clearInterval(iv); S.phase = 'idle'; S.lastErr = 'open_timeout'; } return; }
        if (step === 0 && st.stage === 0) {
          /* 위치 한글 주소가 잡힐 때까지 잠깐(최대 1.2초) 기다려 3/3 위치 칩을 바로 채운다 */
          var loc = clean(st.loc || '');
          var locOk = loc && loc.indexOf('확인 중') < 0 && loc.length > 3;
          if (!locOk && now() - t0 < 1200) return;
          step = 1;
          try { window.__rk67.pickSym(code); } catch (eP) { S.lastErr = 'pickSym:' + String(eP); }
          return;
        }
        if (step === 1) {
          if (st.stage === 1) {
            /* 등록 안 된 분만 오는 2단계 — 회원/비회원 선택 */
            step = 2;
            try { window.__rk67.pickMode(S.job.mode === 'member' ? 'member' : 'guest'); } catch (eM) { S.lastErr = 'pickMode:' + String(eM); }
            return;
          }
          if (st.stage === 2) { step = 3; finishOpen(); return; }   /* 등록 회원: 2단계 없이 바로 확인 */
        }
        if (step === 2) {
          if (st.stage === 2) { step = 3; finishOpen(); return; }
          /* 비회원 가입 등록 칸(2단계)에서 사람이 번호를 넣고 [등록하고 다음] 누를 차례 — 자동 카운트다운 없음 */
          if (st.stage === 1 && now() - t0 > 600) { clearInterval(iv); S.opened = true; S.phase = 'manual'; return; }
        }
        if (st.stage !== 0 && st.stage !== 1 && st.stage !== 2) { clearInterval(iv); }
        if (now() - t0 > 6000) { clearInterval(iv); if (S.phase === 'opening') S.phase = 'idle'; }
      }, 40);
      var reply = '네! ' + label + ' 접수 화면으로 바로 갑니다 — 전화번호·차량·위치는 내 정보로 채웠어요. '
        + (hasPhone ? (CD_SEC + '초 뒤 자동으로 접수되고, 잘못 들었으면 [취소]를 누르면 멈춰요.') : '연락처를 넣고 [접수하기]를 눌러 주세요.');
      return { ok: true, reply: reply };
    } catch (eO) { S.lastErr = 'open:' + String(eO); S.phase = 'idle'; return { ok: false, reply: '' }; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ⑤ 지켜보기 — 3/3 유지 · 접수 완료(stage 4) → 실시간 관제 화면 자동 오픈
     ══════════════════════════════════════════════════════════════════════════ */
  function beginClose() {
    /* 접수 완료 카드 → 자동으로 내림(사용자 손 0) — 기존 [관제 PIP] 흐름과 같은 정리 */
    try { if (window.__rk67 && window.__rk67.close) window.__rk67.close(); } catch (e0) {}
    try { if (window.__rk815t && window.__rk815t.closeSheet) window.__rk815t.closeSheet(true); } catch (e1) {}
    try { if (window.__rk815t && window.__rk815t.setStep) window.__rk815t.setStep(3); } catch (e2) {}
    S.phase = 'closing'; S.closingAt = now();
  }
  function finishToControl() {
    /* 기존 «관제 PIP 탭» 과 같은 길 — 홈 PIP 를 거두고 ③ 실시간 관제 화면(접수 번호·관제 지도)을 바로 연다 */
    try { if (window.__rk866 && window.__rk866.hidePip) window.__rk866.hidePip(); } catch (e0) {}
    try { window.__talk.openGoNow({}); } catch (e1) {}
    try { if (window.__rk67 && window.__rk67.state && window.__rk67.state().open) window.__rk67.close(); } catch (e2) {}
    try { if (window.__rk815t && window.__rk815t.closeSheet) window.__rk815t.closeSheet(true); } catch (e3) {}
    try { if (window.__rk815t && window.__rk815t.setStep) window.__rk815t.setStep(3); } catch (e4) {}
    try { if (window.__rk866 && window.__rk866.hidePip) window.__rk866.hidePip(); } catch (e5) {}
    S.controlAt = now();
    S.phase = 'control';
    try { window.__rk903vControl = { code: S.code, at: S.controlAt, seq: S.seq }; } catch (e6) {}
  }
  function tick() {
    S.ticks++;
    var st = st67();
    if (!st) return;
    if ((S.phase === 'countdown' || S.phase === 'cancelled' || S.phase === 'manual')) {
      if (!st.open || st.stage !== 2) {
        /* 사용자가 뒤로가기·닫기로 3/3 을 벗어남 → 카운트다운 중단 */
        clearCdTimers();
        removeCd();
        try { H.removeAttribute('data-rk903cd'); } catch (e0) {}
        if (S.phase === 'countdown') { S.cancels++; try { window.__rk903vCancel = { at: now(), src: 'left' }; } catch (e1) {} }
        S.phase = (st.open && (st.stage === 3 || st.stage === 4)) ? 'wait' : 'idle';
        return;
      }
      ensureCd();
      return;
    }
    if (S.phase === 'closing') {
      var pipOn = false; try { pipOn = !!(window.__rk866Pip && window.__rk866Pip.on); } catch (e2) {}
      if (pipOn || (now() - (S.closingAt || 0)) >= 520) finishToControl();
      return;
    }
    if (S.phase === 'control') {
      /* 관제 화면을 여는 순간 옛 마법사가 잠시 다시 떠오르면 즉시 닫는다(1.5초 내) */
      if (st.open && (now() - (S.controlAt || 0)) < 1500) { try { window.__rk67.close(); } catch (e3) {} }
      return;
    }
    if (S.phase === 'done' || S.phase === 'wait') {
      if (S.phase !== 'done') { if (!st.open && !(window.__rk866Pip && window.__rk866Pip.on)) { S.phase = 'idle'; return; } }
      if (st.open && st.stage === 4) {
        if (S.phase !== 'done') { S.phase = 'done'; S.code = clean(st.code || ''); S.doneAt = now(); removeCd(); try { H.removeAttribute('data-rk903cd'); } catch (e3) {} }
        if (!S.closingAt && now() - S.doneAt >= 480) beginClose();
      } else if (!st.open && S.phase === 'wait') {
        S.phase = 'idle';
      }
    }
  }

  /* [접수하기] 직접 탭 · [취소] 탭 */
  try {
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk903CdCancel')) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        cancelByUser('user');
        try { if (typeof keyClickSound === 'function') keyClickSound(); } catch (e1) {}
        return;
      }
      if (t.closest('#rk67Submit')) {
        if (S.cd.on || S.phase === 'countdown' || S.phase === 'cancelled' || S.phase === 'manual') {
          clearCdTimers();
          if (!S.submitted) S.submitted = { reason: 'manual', at: now() };
          S.phase = 'wait'; removeCd();
          try { H.removeAttribute('data-rk903cd'); } catch (e2) {}
        }
        return;
      }
    }, true);
  } catch (eC) {}

  function init() {
    try { tick(); } catch (e0) {}
    try { setInterval(tick, 120); } catch (e1) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk903v = {
    version: V,
    match: match,
    open: openVoiceDispatch,
    cancel: function () { return cancelByUser('api'); },
    submitNow: function (r) { return submitNow(r || 'manual'); },
    startCd: function () { return startCountdown(); },
    fillNow: function () { return fill67(); },
    state: function () {
      var st = st67() || {};
      var s8 = st815() || {};
      var cd = id('rk903Cd');
      return {
        version: V, phase: S.phase, open: S.opened, job: S.job ? { code: S.job.code, label: S.job.label, text: S.job.text, mode: S.job.mode, at: S.job.at } : null,
        code: S.code, label: S.job ? S.job.label : '', text: S.job ? S.job.text : '',
        countdown: { on: !!S.cd.on, left: S.cd.left, endAt: S.cd.endAt, startedAt: S.cd.startedAt },
        submitted: S.submitted, autoSubmitted: S.autoSubmitted, cancelPressed: S.cancelPressed, cancels: S.cancels, opens: S.opens,
        doneAt: S.doneAt, controlAt: S.controlAt,
        cdEl: cd ? { shown: !!cd.offsetParent || cd.getClientRects().length > 0, cls: cd.className, txt: clean(cd.textContent), num: clean((id('rk903CdNum') || {}).textContent || '') } : null,
        rk67: { open: !!st.open, stage: st.stage, mode: st.mode || '', symptom: st.symptom || '', symptomLabel: st.symptomLabel || '', code: st.code || '', loc: st.loc || '' },
        form: { phone: clean((id('rk67Phone') || {}).value || ''), car: clean((id('rk67Car') || {}).value || ''), name: clean((id('rk67Name') || {}).value || ''), consent: !!((id('rk67Consent') || {}).checked) },
        goNow: { open: !!(window.__goNow && window.__goNow.open) }, rk815t: { step: s8.step || 0, sheet: !!s8.sheet, code: s8.code || '', status: s8.status || '' },
        ticks: S.ticks, lastErr: S.lastErr
      };
    }
  };
})();
