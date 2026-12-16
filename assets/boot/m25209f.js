/* m25209f — index.html L25209 에서 분리 (v621) */
var ASK_HINTS = [
  /* v503 — 시작 문구는 '글로문의)'로 고정, 뒤에 우리 앱의 실제 기능 15가지가 계속 돌아간다 */
  '글로문의) 네이버',
  '글로문의) 내 위치',
  '글로문의) 타지역 대리 출동',
  '글로문의) 회의 장소에서',
  '글로문의) 편의점·병원·카센터',
  '글로문의) 대형차 견인 요금',
  '글로문의) 서류·부품 사진',
  '글로문의) 사업자등록증',
  '글로문의) 고속도로 정체',
  '글로문의) 기사님 실시간 위치',
  '글로문의) 유튜브',
  '글로문의) 영어·중국어',
  '글로문의) 날씨·미세먼지',
  '글로문의) 구난동의서',
  '글로문의) 법인·물류 차량',
  /* v518 — 신규 기능(외국인 통역 · 물류 관제 · 정비업체 차량 전송 · 이용/출동 기록 · 경유지 지도) */
  '글로문의) 외국인 통역',
  '글로문의) 물류 관제',
  '글로문의) 정비업체 차량 전송',
  '글로문의) 내 이용 기록',
  '글로문의) 내 출동 기록',
  '글로문의) 매송 경유 청북 거리',
  /* v520 — 가족·모임 안심 위치 · ERP 연동 */
  '글로문의) 가족 위치',
  '글로문의) 모임 안심 위치',
  '글로문의) 약속 장소 도착',
  '글로문의) ERP 위치 연동',
  /* v557 — 24시간 도로 CCTV 지역 검색 예시 */
  '글로문의) 매송 부근 CCTV',
  '글로문의) 수원역 주변 CCTV',
  '글로문의) 주변 도로 CCTV',
  /* v579 — CCTV 지도 · 교통정보 · 위성지도 예시 */
  '글로문의) 매송 CCTV 지도',
  '글로문의) 수원역 교통정보',
  '글로문의) 강릉 위성지도 CCTV'
];
var ASK_HINT_WORDS = [
  [' 열어줘', ' 검색해줘'],
  [' 알려줘', ' 보여줘'],
  [' 접수해줘', ' 문의해줘'],
  [' 물어보기', ' 물어보세요'],
  [' 찾아줘', ' 알려줘'],
  [' 계산해줘', ' 알려줘'],
  [' 분석해줘', ' 판독해줘'],
  [' 등록해줘', ' 촬영해줘'],
  [' 알려줘', ' 보여줘'],
  [' 보여줘', ' 알려줘'],
  [' 실행해줘', ' 열어줘'],
  [' 번역해줘', ' 통역해줘'],
  [' 알려줘', ' 확인해줘'],
  [' 작성해줘', ' 만들어줘'],
  [' 관리해줘', ' 등록해줘'],
  /* v518 — 신규 기능 끝말 */
  [' 열어줘', ' 통역해줘'],
  [' 보여줘', ' 열어줘'],
  [' 보내줘', ' 전송해줘'],
  [' 보여줘', ' 알려줘'],
  [' 보여줘', ' 확인해줘'],
  [' 알려줘', ' 보여줘'],
  /* v557 — CCTV 예시 끝말 */
  [' 열어줘', ' 보여줘'],
  [' 열어줘', ' 찾아줘'],
  [' 열어줘', ' 보여줘'],
  /* v579 — CCTV 지도 · 교통정보 · 위성지도 예시 끝말 */
  [' 열어줘', ' 보여줘'],
  [' 켜줘', ' 열어줘'],
  [' 보여줘', ' 열어줘']
];
(function () {
  var hint = document.getElementById('ask-hint');
  var txt = document.getElementById('ask-hint-txt');
  var tpt = document.getElementById('ask-hint-type');
  var caret = document.getElementById('ask-hint-caret');
  if (!hint || !txt || !caret) return;
  if (!tpt) return;   /* v503 — 타자 자막 칸이 없으면(예전 캐시 화면) 손대지 않는다 */
  var idx = 0;        /* 지금 도는 예시 문구 */
  var wi = 0;         /* 그 문구에 붙는 끝말 순서 */
  var ci = 0;         /* 끝말에서 지금까지 쓴 글자 수 */
  var phase = 'rest'; /* rest → typing → hold → erasing → gap */
  var wordsDone = 0;  /* 이번 예시에서 다 쓴 끝말 수 — 두 개를 마치면 다음 예시로 */
  var on = true;      /* 커서 보임 여부 */
  var timer = null;
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  if (reduce) { caret.style.display = 'none'; return; } /* 움직임 최소화 사용자는 커서 없이 고정 */
  function busy() {
    var inp = document.getElementById('v-input');
    if (!inp || document.hidden) return true;
    /* 입력을 시작했거나 포커스가 들어오면 즉시 멈춘다 */
    if (inp.value || document.activeElement === inp) return true;
    if (hint.classList.contains('out')) return true;      /* 문구가 바뀌는 사이 */
    var ask = hint.parentNode;
    if (ask && ask.classList && ask.classList.contains('live')) return true; /* 음성 인식 중 */
    return false;
  }
  function words(i) {
    var w = ASK_HINT_WORDS[i];
    return (w && w.length) ? w : [' 알려줘', ' 찾아줘', ' 문의'];
  }
  function longest(i) {
    var a = words(i), m = '';
    for (var k = 0; k < a.length; k++) if (a[k].length > m.length) m = a[k];
    return m;
  }
  /* 긴 예시 + 끝말까지 한 줄에 다 들어오도록 12 → 10px로 줄인다(끝말이 잘리지 않게) */
  function fit(i) {
    txt.style.fontSize = '';
    tpt.style.fontSize = '';
    var size = 12;
    var base = ASK_HINTS[i];
    txt.textContent = base + longest(i);
    tpt.textContent = '';
    if (!txt.clientWidth) { txt.textContent = base; return; }
    while (txt.scrollWidth > txt.clientWidth + 1 && size > 10) {
      size -= 1;
      txt.style.fontSize = size + 'px';
      tpt.style.fontSize = size + 'px';
    }
    txt.textContent = base;
  }
  function blink(v) {
    on = v;
    caret.style.opacity = v ? '1' : '0';
  }
  function schedule(ms) {
    if (timer) clearTimeout(timer);
    timer = setTimeout(tick, ms);
  }
  /* 입력 중엔 멈추고, 끝말만 지운 뒤 깜박이는 커서만 남긴다(입력이 끝나면 다시 시작) */
  function pauseClean() {
    if (timer) { clearTimeout(timer); timer = null; }
    tpt.textContent = '';
    ci = 0;
    phase = 'rest';
    blink(true);
  }
  function rotate() {
    hint.classList.add('out');
    setTimeout(function () {
      showHint((idx + 1) % ASK_HINTS.length);
      hint.classList.remove('out');
    }, 280);
  }
  function showHint(i) {
    idx = i;
    wi = 0;
    ci = 0;
    wordsDone = 0;
    phase = 'rest';
    txt.textContent = ASK_HINTS[i];
    tpt.textContent = '';
    fit(i);
    blink(true);
    schedule(700);
  }
  function tick() {
    timer = null;
    if (busy()) { pauseClean(); return; }
    var list = words(idx);
    var w = list[wi % list.length];
    if (phase === 'rest') {
      phase = 'typing';
      ci = 0;
      blink(true);
      schedule(620 + Math.random() * 260);
    } else if (phase === 'typing') {
      ci += 1;
      tpt.textContent = w.slice(0, ci);
      blink(true);
      if (ci < w.length) schedule(88 + Math.random() * 92);       /* 한 글자씩, 사람 타자 속도 */
      else { phase = 'hold'; schedule(1150 + Math.random() * 420); } /* 다 쓴 뒤 잠깐 머뭇 */
    } else if (phase === 'hold') {
      phase = 'erasing';
      schedule(120);
    } else if (phase === 'erasing') {
      ci -= 1;
      tpt.textContent = ci > 0 ? w.slice(0, ci) : '';
      blink(true);
      if (ci > 0) schedule(42 + Math.random() * 34);               /* 지우는 건 더 빠르게 */
      else { phase = 'gap'; schedule(340 + Math.random() * 180); }
    } else {                                                       /* gap — 다음 끝말로 */
      wordsDone += 1;
      if (wordsDone >= 2) { rotate(); return; }                     /* 한 예시에 끝말 두 개면 다음 예시 */
      wi = (wi + 1) % list.length;
      phase = 'typing';
      ci = 0;
      schedule(320);
    }
  }
  showHint(0); /* 첫 화면부터 커서가 깜박이며 타자 시작 */
  /* 타자 치는 동안엔 커서 고정, 다 쓴 뒤·쉬는 동안엔 약 530ms로 깜박임 */
  setInterval(function () {
    if (busy()) return;
    if (phase === 'typing' || phase === 'erasing') return;
    blink(!on);
  }, 530);
  /* 입력이 끝나거나(값이 비워지거나) 포커스가 빠지면 이어서 다시 친다 */
  var vin = document.getElementById('v-input');
  function resumeSoon() {
    if (!vin || vin.value || timer) return;
    if (hint.classList.contains('out')) return;
    if (document.activeElement === vin) return;
    schedule(520);
  }
  if (vin) {
    vin.addEventListener('input', resumeSoon);
    vin.addEventListener('blur', resumeSoon);
  }
  document.addEventListener('visibilitychange', resumeSoon);
  /* 예시 문구 교체는 tick 안에서 — 끝말 두 개를 다 쓴 뒤 다음 예시로 넘어간다 */
})();
updateReportPreview();
(function () {
  window.rkClearAllHistory = function () {
    try { localStorage.removeItem(RK_HIST_KEY); } catch (e) {}
    try { rkClearFormDrafts(); } catch (e2) {}
    try {
      var log = document.getElementById('v-log');
      if (log) {
        log.querySelectorAll('.bub:not(.hello)').forEach(function (b) {
          if (b && b.parentNode) b.parentNode.removeChild(b);
        });
      }
    } catch (e3) {}
    try { if (typeof rkAiHist !== 'undefined' && Array.isArray(rkAiHist)) rkAiHist.length = 0; } catch (e4) {}
    try { if (typeof rkVehMem !== 'undefined') rkVehMem = {}; } catch (e5) {}
    try { window._rkLastRoute = null; window._lastQuoteCtx = null; window._rkSceneShots = []; localStorage.removeItem('rk-vision-ctx-v1'); var cnEl = document.getElementById('cam-note-input'); if (cnEl) cnEl.value = ''; } catch (e6) {}
  };

  /* v196 — 별도 삭제 명령 전까지 사진 판독 문맥 복원 */
  try {
    var vRaw = localStorage.getItem('rk-vision-ctx-v1');
    if (vRaw) {
      var vObj = JSON.parse(vRaw);
      if (vObj && vObj.tier >= 1 && vObj.tier <= 5 && typeof qctx === 'function') {
        var vc = qctx();
        if (!vc.tier) { vc.tier = vObj.tier; vc.km = vc.km || 10; vc.hb = !!vObj.under; vc.hbN = vObj.under ? 1 : 0; }
        if (typeof rkVehSaid !== 'undefined' && !rkVehSaid.car && vObj.carType) {
          rkVehSaid.car = vObj.carType + (vObj.under ? ' 하체작업 1건' : '');
          rkVehSaid.at = vObj.at || Date.now();
        }
      }
    }
  } catch (eV) {}

  window.rkHardRefresh = async function () {
    try { if (typeof setToast === 'function') setToast(' 최신 버전으로 새로고침 중…'); } catch (e) {}
    try {
      if ('caches' in window) {
        var keys = await caches.keys();
        await Promise.all(keys.map(function (k) { return caches.delete(k); }));
      }
    } catch (e1) {}
    try {
      if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
        var regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map(function (r) { return r.update(); }));
      }
    } catch (e2) {}
    try {
      var u = new URL(location.href);
      u.searchParams.set('v', String(Date.now()));
      location.replace(u.toString());
    } catch (e3) {
      location.reload();
    }
  };
  var RK_HIST_KEY = 'rk-chat-hist-v1';
  var RK_HIST_TTL = 24 * 60 * 60 * 1000;
  var RK_IDLE_HOME_MS = 90000;
  var rkIdleTimer = 0;

  function rkSaveChatHist() {
    try {
      var log = document.getElementById('v-log');
      if (!log) return;
      var items = [];
      var bubs = log.querySelectorAll('.bub');
      for (var i = 0; i < bubs.length; i++) {
        var b = bubs[i];
        if (b.classList.contains('hello')) continue;
        var kind = b.classList.contains('me') ? 'me' : (b.classList.contains('ai') ? 'ai' : '');
        if (!kind) continue;
        var txt = '';
        if (kind === 'me') {
          var clone = b.cloneNode(true);
          var xbtn = clone.querySelector('.bub-x'); if (xbtn) xbtn.remove();
          var tsEl = clone.querySelector('.bub-ts'); if (tsEl) tsEl.remove();
          txt = String(clone.textContent || '').trim();
        } else {
          txt = String(b._fullText || b.innerText || b.textContent || '').trim();
        }
        if (!txt || (typeof rkIsLoadingText === 'function' && rkIsLoadingText(txt))) continue;
        /* v548 — v546 까지 저장된 말풍선의 그림문자(이모지)는 저장 단계에서 정리 */
        if (typeof rkEmojiStrip === 'function') txt = rkEmojiStrip(txt).trim();
        if (!txt) continue;
        items.push({ k: kind, t: txt.slice(0, 1200), ts: b._ts || '' });
      }
      if (items.length > 30) items = items.slice(items.length - 30);
      localStorage.setItem(RK_HIST_KEY, JSON.stringify({ at: Date.now(), items: items }));
    } catch (e) {}
  }

  function rkRestoreChatHist() {
    try {
      var raw = localStorage.getItem(RK_HIST_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.items) || !parsed.items.length) return;
      if (parsed.at && (Date.now() - parsed.at > RK_HIST_TTL)) return;
      var log = document.getElementById('v-log');
      if (!log) return;
      for (var i = 0; i < parsed.items.length; i++) {
        var it = parsed.items[i];
        if (!it || !it.t) continue;
        /* v548 — 이전 버전이 저장해 둔 말풍선의 이모지도 화면에 복원될 때 정리한다 */
        if (typeof rkEmojiStrip === 'function') it.t = rkEmojiStrip(it.t).trim();
        if (!it.t) continue;
        var d = document.createElement('div');
        d.className = 'bub ' + (it.k === 'me' ? 'me' : 'ai') + ' rk-restored';
        if (it.ts) d._ts = it.ts;
        if (it.k === 'me') {
          d.textContent = it.t;
          if (typeof rkVehRememberText === 'function') rkVehRememberText(it.t);
          if (typeof rkAiHistPush === 'function') rkAiHistPush('user', it.t);
        } else {
          d._fullText = it.t;
          d.textContent = it.t;
          if (typeof rkAiHistPush === 'function') rkAiHistPush('assistant', it.t);
        }
        try { if (typeof appendBubX === 'function') appendBubX(d); } catch (eBx) {}
        if (it.k !== 'me' && String(it.t).indexOf('서로 대화할까요?') !== -1) {
          d.style.cursor = 'pointer';
          d.addEventListener('click', function (ev) {
            if (ev && ev.target && ev.target.closest && ev.target.closest('.bub-x, button, a')) return;
            try { if (typeof rkChatAskYes === 'function') rkChatAskYes(); else if (typeof rkRtStart === 'function') rkRtStart(); } catch (eV) {}
          });
        }
        log.appendChild(d);
      }
    } catch (e) {}
  }

  var logEl = document.getElementById('v-log');
  if (logEl && typeof MutationObserver !== 'undefined') {
    var saveT = 0;
    new MutationObserver(function () {
      if (saveT) clearTimeout(saveT);
      saveT = setTimeout(rkSaveChatHist, 400);
    }).observe(logEl, { childList: true, subtree: true, characterData: true });
  }
  setTimeout(rkRestoreChatHist, 120);

  var RK_DRAFT_KEY = 'rk-form-draft-v1';
  var RK_DRAFT_TTL = 3 * 60 * 1000; /* v167 — 3분 무반응 시 문서 임시저장 내용까지 완전 초기화 */
  var RK_DRAFT_SHEETS = ['consent-sheet', 'customer-reg-sheet', 'partner-reg-sheet', 'rk-fleet-sheet', 'rk-fb-sheet'];
  var rkDraftExpireTimer = 0;

  function rkClearFormDrafts() {
    try { localStorage.removeItem(RK_DRAFT_KEY); } catch (e) {}
    try {
      for (var i = 0; i < RK_DRAFT_SHEETS.length; i++) {
        var box = document.getElementById(RK_DRAFT_SHEETS[i]);
        if (!box) continue;
        var fields = box.querySelectorAll('input[id], textarea[id], select[id]');
        for (var j = 0; j < fields.length; j++) {
          var f = fields[j];
          var tp = String(f.type || '').toLowerCase();
          if (tp === 'file' || tp === 'password' || tp === 'hidden') continue;
          if (tp === 'checkbox' || tp === 'radio') f.checked = false;
          else f.value = '';
        }
      }
    } catch (e2) {}
  }

  function rkBumpDraftExpire() {
    if (rkDraftExpireTimer) clearTimeout(rkDraftExpireTimer);
    rkDraftExpireTimer = setTimeout(rkClearFormDrafts, RK_DRAFT_TTL);
  }

  function rkSaveFormDrafts() {
    try {
      var out = {};
      for (var i = 0; i < RK_DRAFT_SHEETS.length; i++) {
        var box = document.getElementById(RK_DRAFT_SHEETS[i]);
        if (!box) continue;
        var fields = box.querySelectorAll('input[id], textarea[id], select[id]');
        for (var j = 0; j < fields.length; j++) {
          var f = fields[j];
          var tp = String(f.type || '').toLowerCase();
          if (tp === 'file' || tp === 'password' || tp === 'hidden') continue;
          if (tp === 'checkbox' || tp === 'radio') out[f.id] = !!f.checked;
          else if (String(f.value || '').length > 0) out[f.id] = String(f.value);
        }
      }
      localStorage.setItem(RK_DRAFT_KEY, JSON.stringify({ at: Date.now(), data: out }));
      rkBumpDraftExpire();
    } catch (e) {}
  }

  function rkRestoreFormDrafts() {
    try {
      var raw = localStorage.getItem(RK_DRAFT_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.data) return;
      if (parsed.at && (Date.now() - parsed.at > RK_DRAFT_TTL)) {
        rkClearFormDrafts();
        return;
      }
      var d = parsed.data;
      Object.keys(d).forEach(function (id) {
        var el = document.getElementById(id);
        if (!el) return;
        var tp = String(el.type || '').toLowerCase();
        if (tp === 'file' || tp === 'password' || tp === 'hidden') return;
        if (tp === 'checkbox' || tp === 'radio') el.checked = !!d[id];
        else if (!String(el.value || '').trim()) el.value = String(d[id]);
      });
      var left = parsed.at ? Math.max(1000, RK_DRAFT_TTL - (Date.now() - parsed.at)) : RK_DRAFT_TTL;
      if (rkDraftExpireTimer) clearTimeout(rkDraftExpireTimer);
      rkDraftExpireTimer = setTimeout(rkClearFormDrafts, left);
    } catch (e) {}
  }

  document.addEventListener('input', function (ev) {
    var t = ev && ev.target;
    if (t && t.closest && t.closest('#consent-sheet, #customer-reg-sheet, #partner-reg-sheet, #rk-fleet-sheet, #rk-fb-sheet')) {
      rkSaveFormDrafts();
    }
  }, { passive: true, capture: true });
  document.addEventListener('change', function (ev) {
    var t = ev && ev.target;
    if (t && t.closest && t.closest('#consent-sheet, #customer-reg-sheet, #partner-reg-sheet, #rk-fleet-sheet, #rk-fb-sheet')) {
      rkSaveFormDrafts();
    }
  }, { passive: true, capture: true });
  setTimeout(rkRestoreFormDrafts, 180);

  function rkIdleLimitMs() {
    try {
      /* v556 — CCTV·상황실 멀티뷰는 '보고만 있는' 화면이다 — 손대지 않아도 스스로 닫지 않는다 */
      var cctvEl = document.getElementById('cctv-sheet'), mvEl = document.getElementById('cctv-mv');
      if ((cctvEl && !cctvEl.hidden) || (mvEl && !mvEl.hidden)) return 24 * 3600 * 1000;
      var vsEl = document.getElementById('vision-sheet');
      if (vsEl && !vsEl.hidden) return 300000;      /* v535 — 사진 판독창은 5분 그대로 */
      /* v514 — 등록증을 읽어 채운 확인·수정 화면은 창이 스스로 닫히면 사장님이 입력한 것이 날아간다.
         사진 인식은 기다리는 시간이 길어서 60초로는 부족하다 — 5분을 준다. */
      var regEl = document.getElementById('partner-reg-sheet'), crel = document.getElementById('customer-reg-sheet');
      if ((regEl && !regEl.hidden) || (crel && !crel.hidden)) return 300000;
      var longIds = ['cam-sheet', 'sign-sheet', 'doc-pick-sheet', 'customer-reg-sheet', 'partner-reg-sheet', 'rk-fleet-sheet', 'admin-sheet', 'rk-fb-sheet', 'guide-sheet', 'qimg-sheet', 'loc-sheet', 'dsp-sheet', 'doc-img-sheet', 'bf-guide-sheet', 'rk-now-sheet', 'cctv-sheet'];      /* v535 — 안내·서류 창은 2분 */
      for (var i = 0; i < longIds.length; i++) {
        var el = document.getElementById(longIds[i]);
        if (el && !el.hidden) return 120000;
      }
      var consentEl = document.getElementById('consent-sheet');
      if (consentEl && !consentEl.hidden) return 120000;
    } catch (e) {}
    return 30000;                                   /* v535 — 15초 → 30초 */
  }

  function rkResetIdleHome() {
    if (rkIdleTimer) clearTimeout(rkIdleTimer);
    var ms = rkIdleLimitMs();
    rkIdleTimer = setTimeout(function () {
      try {
        var inChat = (typeof rkView !== 'undefined' && rkView === 'chat') || document.body.classList.contains('chatting');
        var hasSheet = !!document.querySelector('[role="dialog"]:not([hidden]), .call-ask:not([hidden])');
        var menuOpen = document.body.classList.contains('bf-panel-open');      /* v535 — 메뉴판도 한 단계 */
        var secOpen = (typeof rkView !== 'undefined' && (rkView === 'panel' || rkView === 'map'));
        if (!inChat && !hasSheet && !menuOpen && !secOpen) return;
        var busyTts = (typeof rkTts !== 'undefined' && rkTts && rkTts.on);
        var busyMic = (typeof rkRtActive !== 'undefined' && rkRtActive) || (typeof rkRtInAction !== 'undefined' && rkRtInAction) || (typeof window._rkRtPending !== 'undefined' && window._rkRtPending > 0) || (typeof listening !== 'undefined' && listening) || (typeof rkChatAskWait !== 'undefined' && rkChatAskWait) || (typeof fbHold !== 'undefined' && fbHold);   /* v478 — 피드백 음성 입력 중에는 창을 닫지 않는다 */
        var ae = document.activeElement;
        var typing = ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName) && String(ae.value || '').trim().length > 0;
        if (busyTts || busyMic || typing) {
          rkResetIdleHome();
          return;
        }
        rkSaveChatHist();
        rkSaveFormDrafts();
        try { if (typeof stopSpeaking === 'function') stopSpeaking(); } catch (e0) {}
        /* v535 — 한 번에 첫 화면으로 가지 않고 **한 단계만** 물러난다 (3 → 2 → 1).
           창·메뉴판·섹션이 아직 남아 있으면 다음 대기 시간 뒤에 또 한 칸 닫는다. */
        var moved = false;
        try { if (typeof rkMapFullExit === 'function' && rkMapFullExit()) moved = true; } catch (eM0) {}
        if (!moved) {
          try { if (typeof rkCloseTopOverlay === 'function' && rkCloseTopOverlay()) moved = true; } catch (eM1) {}
        }
        if (!moved) {
          try {
            if (typeof rkView !== 'undefined' && (rkView === 'panel' || rkView === 'map')) {
              try { if (typeof rkBack === 'function') rkBack(); else rkApplyView('home'); } catch (eM2) {}
              moved = true;
            }
          } catch (eM3) {}
        }
        if (!moved) {
          try {
            if (document.body.classList.contains('bf-panel-open')) {
              try { toggleBelowFold(false, true); } catch (eM4) {}
              moved = true;
            }
          } catch (eM5) {}
        }
        if (moved) { rkResetIdleHome(); return; }          /* 다음 단계는 다음 대기 시간 뒤에 */
        /* ═ v538(#66678) — 대화 화면은 스스로 닫지 않는다(사장님이 ← 이전으로· 닫기· 를 누를 때만 닫힌다).
           다른 팝업·지도·메뉴판은 그대로 자동으로 닫히고, 대화만 그자리에 남겼다가 다시 시계를 재운다. ═ */
        if (inChat) { rkResetIdleHome(); return; }
        /* 남은 것이 대화뿐이면 첫 화면으로 */
        try { if (typeof rkDropChat === 'function') rkDropChat(); } catch (e2) {}
        try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e3) { window.scrollTo(0, 0); }
      } catch (eAll) {}
    }, ms);
  }
  ['pointerdown', 'touchstart', 'keydown', 'input', 'scroll'].forEach(function (ev) {
    try { document.addEventListener(ev, rkResetIdleHome, { passive: true, capture: true }); } catch (e) {}
  });
  rkResetIdleHome();
  /* v514 — 등록증 읽기·저장처럼 사람이 기다리는 일이 끝나면 유효 시계를 다시 시작한다 */
  try { window.__rkIdleReset = rkResetIdleHome; } catch (e) {}
})();