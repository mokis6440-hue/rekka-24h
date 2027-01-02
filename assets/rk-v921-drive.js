/*! rk-v921-drive.js — v921 77번 «드라이브 모드» + «하이 레키 / 레키야» 호출어 + 말로 모든 기능 직행(164번)
   ──────────────────────────────────────────────────────────────────────────────
   로컬 미리보기 전용 · 푸시·배포 없음 · 유료 생성 0 (기존 공식 레키 WebM/WebP 재사용)

   [77번] 드라이브 모드
     · 전체 화면 밝은 HUD. 가로(≥720px): 좌측 지도·CCTV 미리보기 카드 + 우측 레키 상태
       + 초대형 버튼 4개(말하기 · 출동접수 · CCTV · 1599-4984)
     · 세로(<720px): 위쪽 레키 상태·호출어 배지 + 중앙 큰 «말하기» + 하단 2×2(출동접수·CCTV·지도·종료)
     · 진입: 홈 «🚗 드라이브» 알약 · 음성방 «🚗 드라이브 모드» 알약 (1탭)
     · LIFO: __talk.rkStack 1겹('v921drive') → 뒤로가기 1번에 HUD만 닫힘

   [77번-2] 화면 꺼짐 방지 = Screen Wake Lock API
     · 드라이브 모드 ON → navigator.wakeLock.request('screen') · visibilitychange 시 자동 재요청
     · 미지원/거부 환경은 안전 폴백 + 머리줄 상태 배지(☀)로 정직하게 표시

   [77번-3] 차량 핸들 버튼 / 블루투스 = Media Session API
     · navigator.mediaSession.metadata + play/pause/previoustrack/nexttrack 핸들러
     · play = 음성 듣기 시작 · pause = 듣기 멈춤 · next/prev = 다음/이전 안내 문구

   [77번-4] 상시 호출어 «하이 레키 / 레키야» (앱이 켜져 있는 동안)
     · SpeechRecognition / webkitSpeechRecognition 연속 감지 토글 ON/OFF
     · 감지 → window.__rkV921.onWakeWord(문구) → 진동 + 공식 레키 미니팝업 인사(163번)
     · 화면이 꺼지거나 다른 앱 위에서는 불가(웹앱 보안 한계) → UI 안내 1줄에 솔직히 명시

   [163번] 호출어 미니팝업
     · 밝은 카드 + 공식 레키 01_wave_greet.webm(투명) → 10_wink.webm 눈짓 + «네! 여기 있어요!»
     · 팝업 탭 = 음성 듣기로 전환 · 닫기 ✕ 또는 뒤로가기 1번(LIFO 'v921wake')으로 닫힘
     · 드라이브 모드 안팎 모두 동작

   [164번] 말로 모든 기능 직행 + 미지원 → 피드백 창 자동 오픈(미리 채움 · 자동 전송 금지)
     · routeVoice(text): 카메라 · TV · 제작소(__rkV920 있으면) · 출동접수 · CCTV · 지도
     · 그 밖에 앱이 아직 못 하는 명령 → 레키 «아, 그건 개선 사항에 반영해서 진행할 수 있도록 도와드릴게요!»
       + 기존 피드백 창(#talkFb)을 말한 내용으로 미리 채워 자동으로 연다

   검증 API: window.__rkV921 = { ver, open(), close(), status(), onWakeWord(), routeVoice(), wakeSet(),
     wakeToggle(), voiceToggle(), startVoice(), stopVoice(), nextGuide(), prevGuide(), mediaAction(),
     simulateWake(), hooks }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rkV921 && window.__rkV921.ver === '921') return;

  var V = '921';
  var STACK_KEY = 'v921drive';
  var WAKE_STACK_KEY = 'v921wake';
  var FB_STACK_KEY = 'v921fb';
  var REKKI_WAVE_WEBM = 'assets/rekki-mascot/01_wave_greet.webm';
  var REKKI_WAVE_WEBP = 'assets/rekki-mascot/01_wave_greet.webp';
  var REKKI_WINK_WEBM = 'assets/rekki-mascot/10_wink.webm';
  var TEL_HREF = 'tel:15994984';
  var FEEDBACK_LINE = '아, 그건 개선 사항에 반영해서 진행할 수 있도록 도와드릴게요!';
  var WAKE_RE = /((하이|헤이)\s*[레렉][키끼기]|[레렉][키끼기]\s*야)/;
  var WAKE_DEDUP_MS = 2500;
  var GUIDE = [
    '«하이 레키»라고 말하면 레키가 대답해요.',
    '출동접수는 버튼 한 번이면 돼요.',
    '길 안내는 지도 버튼, 도로 영상은 CCTV 버튼이에요.',
    '긴급 전화는 1599-4984예요.',
    '운전 중에는 화면을 오래 보지 마세요. 레키가 말로 알려 드려요.'
  ];
  var CAP_DEFAULT = '«하이 레키»라고 말하거나 말하기 버튼을 누르세요';

  var S = {
    open: false, state: 'standby', stateLabel: '', listening: false, voiceOwned: false,
    cap: '', lastGuide: '', guideIdx: -1, lastSaid: null, hooked: false, built: false,
    popup: { on: false, phrase: '', shows: 0, taps: 0, vidErr: 0, phase: 0 },
    wake: { supported: false, on: false, rec: null, active: false, starts: 0, restarts: 0, errors: 0,
      consecErr: 0, hits: 0, lastPhrase: '', lastHeard: '', lastHitAt: 0, autoStopped: '', note: '' },
    wl: { supported: false, on: false, sentinel: null, errors: 0, reReq: 0, releases: 0, lastError: '' },
    ms: { supported: false, handlers: [], lastAction: '', actions: [], errors: 0, metadata: false },
    lastRoute: null, lastUnsupported: '',
    fb: { opened: 0, prefilled: '', autoSent: false, fallback: 0 },
    entries: { homeOn: false, roomOn: false },
    stats: { opens: 0, closes: 0, voiceStarts: 0, voiceStops: 0, wakes: 0, routes: 0, unsupported: 0, vib: 0 },
    errors: [], ticks: 0, lastCapBub: '', openedAt: 0
  };
  var HOOKS = {};
  var SR = (typeof window !== 'undefined') ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;

  /* ── 작은 도우미 ─────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(x) { try { return document.querySelector(x); } catch (e) { return null; } }
  function nowMs() { return Date.now(); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function copy(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return null; } }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ': ' + String(e && e.message || e)); if (S.errors.length > 30) S.errors.shift(); } catch (e0) {} }
  function absUrl(p) { try { return new URL(p, location.href).href; } catch (e) { return p; } }
  function later(fn, ms) { return setTimeout(function () { try { fn(); } catch (e) { logErr('later', e); } }, ms == null ? 150 : ms); }

  /* ── 공용 LIFO 스택( __talk.rkStack ) — v920 방식과 동일 ─────────────── */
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
  function stackKeys() {
    try { return (window.__talk && window.__talk.rkStack || []).map(function (x) { return x && x.key; }); } catch (e) { return []; }
  }

  /* ── DOM 만들기 ───────────────────────────────────────────────────────── */
  function build() {
    if (S.built) return true;
    S.built = true;
    try {
      /* ① 홈 «🚗 드라이브» 알약 — «≡ 전체» 칩 바로 왼쪽(위치·보임은 tick 에서 동기) */
      if (!id('rkV921HomeBtn')) {
        var hb = document.createElement('button');
        hb.type = 'button'; hb.id = 'rkV921HomeBtn'; hb.className = 'rk921-entry';
        hb.setAttribute('aria-label', '드라이브 모드 열기 — 운전 중 큰 버튼·음성 레키');
        hb.innerHTML = '<span class="rk921-eb-em" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" style="width:15px;height:15px;display:block" aria-hidden="true" focusable="false"><path d="M3.6 13.2l1.9-4.9A2.2 2.2 0 0 1 7.6 7h8.8a2.2 2.2 0 0 1 2.1 1.3l1.9 4.9" fill="#2563eb"/><rect x="2.8" y="12.6" width="18.4" height="5.2" rx="2" fill="#1d4ed8"/><circle cx="7.2" cy="17.8" r="1.9" fill="#0f172a"/><circle cx="16.8" cy="17.8" r="1.9" fill="#0f172a"/><circle cx="7.2" cy="17.8" r=".8" fill="#cbd5e1"/><circle cx="16.8" cy="17.8" r=".8" fill="#cbd5e1"/></svg></span><span>드라이브</span>';
        hb.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} open('entry-home'); });
        document.body.appendChild(hb);
      }
      /* ② 음성방 «🚗 드라이브 모드» 알약 */
      if (!id('rkV921RoomBtn')) {
        var rb = document.createElement('button');
        rb.type = 'button'; rb.id = 'rkV921RoomBtn'; rb.className = 'rk921-entry';
        rb.setAttribute('aria-label', '드라이브 모드 열기 — 운전 중 큰 버튼·음성 레키');
        rb.innerHTML = '<span class="rk921-eb-em" aria-hidden="true"><svg viewBox="0 0 24 24" width="15" height="15" style="width:15px;height:15px;display:block" aria-hidden="true" focusable="false"><path d="M3.6 13.2l1.9-4.9A2.2 2.2 0 0 1 7.6 7h8.8a2.2 2.2 0 0 1 2.1 1.3l1.9 4.9" fill="#2563eb"/><rect x="2.8" y="12.6" width="18.4" height="5.2" rx="2" fill="#1d4ed8"/><circle cx="7.2" cy="17.8" r="1.9" fill="#0f172a"/><circle cx="16.8" cy="17.8" r="1.9" fill="#0f172a"/><circle cx="7.2" cy="17.8" r=".8" fill="#cbd5e1"/><circle cx="16.8" cy="17.8" r=".8" fill="#cbd5e1"/></svg></span><span>드라이브 모드</span>';
        rb.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} open('entry-room'); });
        document.body.appendChild(rb);
      }
      /* ③ 호출어 미니팝업 (163번) */
      if (!id('rkV921Wake')) {
        var wk = document.createElement('div');
        wk.id = 'rkV921Wake'; wk.hidden = true;
        wk.innerHTML = ''
          + '<div class="rk921-wake-card" role="dialog" aria-live="assertive" aria-label="레키 호출 — 네! 여기 있어요!">'
          +   '<button type="button" class="rk921-wake-tap" id="rkV921WakeTap" aria-label="레키와 말하기 — 눌러서 바로 듣기 시작">'
          +     '<span class="rk921-wake-art" id="rkV921WakeArt">'
          +       '<img class="rk921-wake-img" id="rkV921WakeImg" src="' + REKKI_WAVE_WEBP + '" alt="레키가 손을 들며 인사해요">'
          +       '<video class="rk921-wake-vid" id="rkV921WakeVid" muted playsinline preload="auto" poster="' + REKKI_WAVE_WEBP + '" src="' + REKKI_WAVE_WEBM + '"></video>'
          +     '</span>'
          +     '<span class="rk921-wake-tx">'
          +       '<span class="rk921-wake-bubble" id="rkV921WakeBubble">네! 여기 있어요!</span>'
          +       '<span class="rk921-wake-sub" id="rkV921WakeSub">눌러서 말하면 <b>레키가 바로 들어요</b></span>'
          +     '</span>'
          +   '</button>'
          +   '<button type="button" class="rk921-wake-x" id="rkV921WakeX" aria-label="레키 호출 팝업 닫기">✕</button>'
          + '</div>';
        wk.addEventListener('click', onWakeClick);
        document.body.appendChild(wk);
        var wv = id('rkV921WakeVid');
        if (wv) {
          wv.addEventListener('playing', function () { var a = id('rkV921WakeArt'); if (a) a.classList.add('is-vok'); });
          wv.addEventListener('ended', function () {
            try {
              if (S.popup.phase === 0) {   /* 인사(손 들기) 다음 → 눈짓(윙크) 반복 */
                S.popup.phase = 1;
                wv.loop = true;
                wv.src = REKKI_WINK_WEBM;
                try { wv.currentTime = 0; } catch (e0) {}
                var p = wv.play(); if (p && p.catch) p.catch(function () {});
              }
            } catch (e1) { logErr('wake.ended', e1); }
          });
          wv.addEventListener('error', function () { S.popup.vidErr++; var a = id('rkV921WakeArt'); if (a) a.classList.remove('is-vok'); });
        }
      }
      /* ④ 드라이브 모드 HUD (77번) */
      if (!id('rkV921App')) {
        var app = document.createElement('div');
        app.id = 'rkV921App'; app.hidden = true;
        app.setAttribute('role', 'dialog'); app.setAttribute('aria-modal', 'true'); app.setAttribute('aria-label', '드라이브 모드');
        app.innerHTML = ''
          + '<div class="rk921-wrap">'
          +   '<header class="rk921-hd">'
          +     '<div class="rk921-brand"><span class="rk921-brand-em" aria-hidden="true">🚗</span><b>드라이브 모드</b></div>'
          +     '<div class="rk921-badges">'
          +       '<span class="rk921-badge" id="rkV921WlBadge" role="status">☀ 화면 유지</span>'
          +       '<span class="rk921-badge" id="rkV921MsBadge" role="status">🎛 핸들 버튼</span>'
          +     '</div>'
          +     '<button type="button" class="rk921-x" id="rkV921Close" aria-label="드라이브 모드 닫기">✕</button>'
          +   '</header>'
          +   '<div class="rk921-body">'
          +     '<section class="rk921-preview" aria-label="지도·CCTV 미리보기">'
          +       '<button type="button" class="rk921-prev" id="rkV921PrevMap" aria-label="지도 열기 — 레키로드뷰">'
          +         '<span class="rk921-prev-hd"><b>🗺 지도 · 레키로드뷰</b><em>눌러서 열기</em></span>'
          +         '<span class="rk921-mapart" aria-hidden="true">'
          +           '<span class="rk921-clock" id="rkV921Clock">--:--</span>'
          +           '<span class="rk921-clock-sub" id="rkV921ClockSub">오늘</span>'
          +           '<span class="rk921-rd rk921-rd1"></span><span class="rk921-rd rk921-rd2"></span><span class="rk921-rd rk921-rd3"></span>'
          +           '<span class="rk921-mpin"><i>📍</i>내 위치</span>'
          +         '</span>'
          +         '<span class="rk921-prev-sub">경로 지도 · 내 위치 · 로드뷰</span>'
          +       '</button>'
          +       '<button type="button" class="rk921-prev" id="rkV921PrevCctv" aria-label="도로 CCTV 열기">'
          +         '<span class="rk921-prev-hd"><b>📹 도로 CCTV</b><em>눌러서 열기</em></span>'
          +         '<span class="rk921-cctvart" aria-hidden="true"><i></i><i></i><i></i></span>'
          +         '<span class="rk921-prev-sub">실시간 도로 영상 · 내 주변 카메라</span>'
          +       '</button>'
          +     '</section>'
          +     '<div class="rk921-right">'
          +       '<section class="rk921-voice" aria-label="레키 상태">'
          +         '<div class="rk921-orbwrap" id="rkV921OrbWrap">'
          +           '<video class="rk921-orb-vid" id="rkV921OrbVid" muted playsinline loop autoplay preload="auto" poster="' + REKKI_WAVE_WEBP + '" src="' + REKKI_WAVE_WEBM + '"></video>'
          +           '<img class="rk921-orb-img" id="rkV921OrbImg" src="' + REKKI_WAVE_WEBP + '" alt="레키">'
          +         '</div>'
          +         '<div class="rk921-vtxt">'
          +           '<div class="rk921-state" id="rkV921StateTx" role="status" aria-live="polite">호출 대기</div>'
          +           '<div class="rk921-cap" id="rkV921Cap" aria-live="polite">' + esc(CAP_DEFAULT) + '</div>'
          +           '<button type="button" class="rk921-chip" id="rkV921WakeBtn" aria-pressed="false">🔔 호출어 대기 켜기</button>'
          +           '<p class="rk921-note" id="rkV921WakeNote">화면이 꺼지거나 다른 앱 위에서는 호출어가 안 돼요 — Play 스토어 앱에서 지원 예정</p>'
          +         '</div>'
          +       '</section>'
          +       '<section class="rk921-actions" aria-label="원터치 버튼">'
          +         '<button type="button" class="rk921-talk" id="rkV921Talk" aria-pressed="false">'
          +           '<span class="rk921-talk-ico" aria-hidden="true">🎤</span>'
          +           '<span class="rk921-talk-tx"><b id="rkV921TalkLb">말하기</b><small id="rkV921TalkSub">눌러서 말하면 레키가 들어요</small></span>'
          +         '</button>'
          +         '<div class="rk921-grid">'
          +           '<button type="button" class="rk921-btn rk921-btn-dispatch" id="rkV921Dispatch">🚨 출동접수</button>'
          +           '<button type="button" class="rk921-btn rk921-btn-cctv" id="rkV921Cctv">📹 CCTV</button>'
          +           '<button type="button" class="rk921-btn rk921-btn-map rk921-only-port" id="rkV921Map">🗺 지도</button>'
          +           '<button type="button" class="rk921-btn rk921-btn-end rk921-only-port" id="rkV921End">✕ 종료</button>'
          +           '<a class="rk921-btn rk921-btn-tel rk921-only-land" id="rkV921Tel" href="' + TEL_HREF + '" aria-label="렉카연대 1599-4984 전화 걸기">📞 1599-4984</a>'
          +         '</div>'
          +       '</section>'
          +     '</div>'
          +   '</div>'
          + '</div>';
        app.addEventListener('click', onHudClick);
        document.body.appendChild(app);

        var ov = id('rkV921OrbVid');
        if (ov) {
          ov.addEventListener('playing', function () { var w = id('rkV921OrbWrap'); if (w) w.classList.remove('is-img'); });
          ov.addEventListener('error', function () { var w = id('rkV921OrbWrap'); if (w) w.classList.add('is-img'); });
        }
      }
      S.wl.supported = !!(typeof navigator !== 'undefined' && navigator.wakeLock && typeof navigator.wakeLock.request === 'function');
      S.ms.supported = !!(typeof navigator !== 'undefined' && navigator.mediaSession && typeof navigator.mediaSession.setActionHandler === 'function');
      S.wake.supported = !!SR;
    } catch (e) { logErr('build', e); }
    return true;
  }

  /* ── 상태 글자 그리기 ─────────────────────────────────────────────────── */
  function paint() {
    var app = id('rkV921App'); if (!app) return;
    var label = S.state === 'listening' ? '듣는 중' : (S.state === 'running' ? '실행 중' : '호출 대기');
    S.stateLabel = label;
    var st = id('rkV921StateTx');
    if (st) {
      if (st.textContent !== label) st.textContent = label;
      var cls = 'rk921-state' + (S.state === 'listening' ? ' is-listening' : '') + (S.state === 'running' ? ' is-running' : '');
      if (st.className !== cls) st.className = cls;
    }
    var orb = id('rkV921OrbWrap');
    if (orb) {
      orb.classList.toggle('is-listening', S.state === 'listening');
      orb.classList.toggle('is-running', S.state === 'running');
    }
    var cap = id('rkV921Cap');
    if (cap) { var ct = S.cap || CAP_DEFAULT; if (cap.textContent !== ct) cap.textContent = ct; }
    var tb = id('rkV921Talk');
    if (tb) tb.setAttribute('aria-pressed', S.listening ? 'true' : 'false');
    var tlb = id('rkV921TalkLb'); if (tlb) { var lt = S.listening ? '듣고 있어요' : '말하기'; if (tlb.textContent !== lt) tlb.textContent = lt; }
    var tsb = id('rkV921TalkSub'); if (tsb) { var stx = S.listening ? '말씀하세요 — 다시 누르면 멈춰요' : '눌러서 말하면 레키가 들어요'; if (tsb.textContent !== stx) tsb.textContent = stx; }

    var wb = id('rkV921WlBadge');
    if (wb) {
      var wt, wc;
      if (!S.wl.supported) { wt = '☀ 화면 유지 미지원'; wc = 'rk921-badge is-off'; }
      else if (S.wl.on) { wt = '☀ 화면 켜짐 유지 ON'; wc = 'rk921-badge is-on'; }
      else if (S.wl.errors > 0) { wt = '☀ 화면 유지 꺼짐'; wc = 'rk921-badge is-off'; }
      else { wt = '☀ 화면 유지 연결 중'; wc = 'rk921-badge'; }
      if (wb.textContent !== wt) wb.textContent = wt;
      if (wb.className !== wc) wb.className = wc;
      wb.setAttribute('data-wl', S.wl.supported ? (S.wl.on ? 'on' : 'off') : 'unsupported');
    }
    var mb = id('rkV921MsBadge');
    if (mb) {
      var mt = S.ms.supported ? '🎛 핸들 버튼 연결됨' : '🎛 핸들 버튼 미지원';
      var mc = S.ms.supported ? 'rk921-badge is-on' : 'rk921-badge is-off';
      if (mb.textContent !== mt) mb.textContent = mt;
      if (mb.className !== mc) mb.className = mc;
      mb.setAttribute('data-ms', S.ms.supported ? 'on' : 'unsupported');
    }
    var wbtn = id('rkV921WakeBtn');
    if (wbtn) {
      wbtn.setAttribute('aria-pressed', S.wake.on ? 'true' : 'false');
      wbtn.disabled = !S.wake.supported;
      var bt = !S.wake.supported ? '🔔 호출어 대기 미지원' : (S.wake.on ? '🔔 호출어 대기 끄기' : '🔔 호출어 대기 켜기');
      if (wbtn.textContent !== bt) wbtn.textContent = bt;
    }
  }

  function updateEntries() {
    try {
      var hb = id('rkV921HomeBtn'), rb = id('rkV921RoomBtn');
      var homeAll = id('rk914HomeAll');
      /* v921.1 — 피드백 시트(#talkFb)가 열려 있는 동안 홈 상단 고정 알약(🚗 드라이브 · ≡ 전체)을 숨겨
         피드백 카드 머리줄(가+ · ↻)을 덮지 않게 한다 · 닫히면 원상 복구 */
      var fbSheet = id('talkFb');
      var fbOn = !!(fbSheet && !fbSheet.hidden && fbSheet.classList.contains('is-on'));
      try {
        var deEl = document.documentElement;
        if (fbOn !== deEl.classList.contains('rk921-fbon')) deEl.classList.toggle('rk921-fbon', fbOn);
      } catch (eF0) {}
      var showH = false;
      if (hb && !S.open && !S.popup.on && homeAll && !fbOn) {
        var cs = getComputedStyle(homeAll);
        var r = homeAll.getBoundingClientRect();
        var okVis = cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05 && r.width > 10 && r.height > 8;
        var allMenu = id('rk823All');
        var allOpen = !!(allMenu && !allMenu.hidden);
        if (okVis && !allOpen) {
          showH = true;
          hb.style.top = Math.round(r.top) + 'px';
          hb.style.height = Math.round(r.height) + 'px';
          hb.style.right = Math.round(window.innerWidth - r.left + 6) + 'px';
        }
      }
      if (hb) { hb.classList.toggle('is-on', showH); }
      if (S.entries.homeOn !== showH) { S.entries.homeOn = showH; }

      var showR = false;   /* 옛 음성방(#rk816lRoom) 제거 — 그 방 전용 버튼이므로 항상 숨김 */
      if (rb) rb.classList.toggle('is-on', showR);
      if (S.entries.roomOn !== showR) { S.entries.roomOn = showR; }
    } catch (e) { logErr('entries', e); }
  }

  /* ══ 77번-2. 화면 꺼짐 방지 (Screen Wake Lock) ═════════════════════════ */
  function wlAcquire() {
    if (!S.wl.supported) { paint(); return false; }
    try {
      if (document.visibilityState && document.visibilityState !== 'visible') return false;
      var p = navigator.wakeLock.request('screen');
      if (p && typeof p.then === 'function') {
        p.then(function (sent) {
          S.wl.sentinel = sent; S.wl.on = true; S.wl.errors = 0; S.wl.lastError = '';
          try { sent.addEventListener('release', function () { S.wl.on = false; S.wl.releases++; paint(); }); } catch (e0) {}
          paint();
        })['catch'](function (err) {
          S.wl.errors++; S.wl.on = false; S.wl.lastError = String((err && err.message) || err || '');
          paint();
        });
        return true;
      }
    } catch (e) { S.wl.errors++; S.wl.lastError = String(e); }
    paint();
    return false;
  }
  function wlRelease() {
    try { if (S.wl.sentinel && typeof S.wl.sentinel.release === 'function') { var p = S.wl.sentinel.release(); if (p && p['catch']) p['catch'](function () {}); } } catch (e) {}
    S.wl.sentinel = null; S.wl.on = false;
  }
  try {
    document.addEventListener('visibilitychange', function () {
      try {
        if (document.visibilityState !== 'visible') return;
        if (S.open && S.wl.supported && !S.wl.on) { S.wl.reReq++; wlAcquire(); paint(); }
      } catch (e) { logErr('vis', e); }
    });
  } catch (eVis) {}

  /* ══ 77번-3. 차량 핸들 버튼 (Media Session) ═══════════════════════════ */
  function mediaSetup() {
    S.ms.supported = !!(typeof navigator !== 'undefined' && navigator.mediaSession && typeof navigator.mediaSession.setActionHandler === 'function');
    if (!S.ms.supported) { paint(); return false; }
    try {
      if (typeof window.MediaMetadata === 'function') {
        try {
          navigator.mediaSession.metadata = new window.MediaMetadata({
            title: '렉카연대 레키 — 드라이브 모드', artist: '렉카연대 1599-4984', album: '드라이브 모드',
            artwork: [{ src: absUrl(REKKI_WAVE_WEBP), sizes: '512x512', type: 'image/webp' }]
          });
          S.ms.metadata = true;
        } catch (eM) { S.ms.errors++; logErr('ms.meta', eM); }
      }
      var H = {
        play: function () { mediaAction('play'); },
        pause: function () { mediaAction('pause'); },
        previoustrack: function () { mediaAction('previoustrack'); },
        nexttrack: function () { mediaAction('nexttrack'); }
      };
      if (S.ms.handlers.length !== 4) {
        S.ms.handlers = [];
        Object.keys(H).forEach(function (k) {
          try { navigator.mediaSession.setActionHandler(k, H[k]); S.ms.handlers.push(k); }
          catch (eH) { S.ms.errors++; logErr('ms.handler:' + k, eH); }
        });
      }
      try { if (navigator.mediaSession.playbackState !== undefined) navigator.mediaSession.playbackState = S.listening ? 'playing' : 'paused'; } catch (eP) {}
    } catch (e) { S.ms.errors++; logErr('ms.setup', e); return false; }
    return true;
  }
  function mediaAction(a) {
    S.ms.lastAction = a; S.ms.actions.push(a); if (S.ms.actions.length > 24) S.ms.actions.shift();
    var out = { action: a, ok: true, guide: '' };
    try {
      if (a === 'play') { if (!S.listening) startVoice(); }
      else if (a === 'pause') { if (S.listening) stopVoice(); }
      else if (a === 'nexttrack') { out.guide = nextGuide(); }
      else if (a === 'previoustrack') { out.guide = prevGuide(); }
    } catch (e) { out.ok = false; logErr('mediaAction', e); }
    try { if (navigator.mediaSession && navigator.mediaSession.playbackState !== undefined) navigator.mediaSession.playbackState = S.listening ? 'playing' : 'paused'; } catch (e2) {}
    paint();
    return out;
  }
  function nextGuide() { S.guideIdx = (S.guideIdx + 1) % GUIDE.length; S.lastGuide = GUIDE[S.guideIdx]; S.cap = S.lastGuide; S.lastCapBub = S.lastGuide; paint(); return S.lastGuide; }
  function prevGuide() { S.guideIdx = (S.guideIdx - 1 + GUIDE.length) % GUIDE.length; S.lastGuide = GUIDE[S.guideIdx]; S.cap = S.lastGuide; S.lastCapBub = S.lastGuide; paint(); return S.lastGuide; }

  /* ══ 음성 듣기 시작/멈춤 ══════════════════════════════════════════════ */
  function startVoice() {
    build();
    var T = window.__talk;
    var wasCont = false;
    try { wasCont = !!(T && T.state && T.state.continuous); } catch (e) {}
    S.listening = true; S.state = 'listening'; S.stats.voiceStarts++;
    S.voiceTouched = true; S.histFixWait = 0; S.lastVoiceAt = nowMs(); S.startingAt = nowMs();
    if (!wasCont) S.voiceOwned = true;
    try { if (navigator.vibrate) { S.stats.vib++; navigator.vibrate(25); } } catch (e2) {}
    try { if (typeof HOOKS.onListen === 'function') HOOKS.onListen(); } catch (e3) {}
    paint();
    voiceStartWhenClean(0);
    return true;
  }
  /* 음성 무대가 겹 2개를 쌓고 끌 때 히스토리 깊이가 1칸 남으면, 뒤로가기 1번이 빈 칸을 먹는다.
     → 시작 전에 히스토리 깊이가 rkStack 과 같아질 때까지 조용히 맞춘 뒤 연속 대화를 켠다. */
  function voiceStartWhenClean(n) {
    if (!S.listening) return false;
    try {
      if (historyAhead()) {
        if (n > 14) return false;
        histFixLoop(0);
        setTimeout(function () { try { voiceStartWhenClean(n + 1); } catch (e0) {} }, 170);
        return false;
      }
    } catch (e1) {}
    try {
      var T = window.__talk;
      if (T && T.state && T.state.continuous) return true;
      if (T && typeof T.setContinuous === 'function') T.setContinuous(true);
      else { var cb = id('contBtn'); if (cb) cb.click(); }
    } catch (e2) { logErr('startVoice', e2); }
    paint();
    return true;
  }
  function stopVoice() {
    S.listening = false; if (S.state === 'listening') S.state = 'standby'; S.stats.voiceStops++;
    S.voiceTouched = true; S.histFixWait = 0; S.lastVoiceAt = nowMs(); S.startingAt = 0;
    try {
      var T = window.__talk;
      if (T && typeof T.setContinuous === 'function' && T.state && T.state.continuous) T.setContinuous(false);
    } catch (e) { logErr('stopVoice', e); }
    try {
      if (document.documentElement.classList.contains('rk104-on')) {
        try { var rt = window.__talk; if (rt && typeof rt.setContinuous === 'function') rt.setContinuous(false); } catch (eRs0) {}
      }
    } catch (e1) {}
    S.voiceOwned = false;
    try { if (typeof HOOKS.onStop === 'function') HOOKS.onStop(); } catch (e2) {}
    paint();
    setTimeout(function () { try { histFixLoop(0); } catch (e3) {} }, 130);
    return true;
  }
  function voiceToggle() {
    if (S.popup.on) {
      closeWakePopup(false);
      later(function () { if (!S.listening) startVoice(); }, 150);
      return true;
    }
    if (S.listening) return stopVoice();
    return startVoice();
  }

  /* ══ 163번. 호출어 미니팝업 ════════════════════════════════════════════ */
  function wakeVideoStart() {
    var art = id('rkV921WakeArt'), v = id('rkV921WakeVid');
    if (!v) return;
    S.popup.phase = 0;
    if (art) art.classList.remove('is-vok');
    try { v.pause(); } catch (e0) {}
    try {
      v.loop = false; v.muted = true;
      if (v.getAttribute('data-phase') !== 'wave' || !/01_wave_greet\.webm/.test(v.src || '')) {
        v.setAttribute('data-phase', 'wave');
        v.src = REKKI_WAVE_WEBM;
        try { v.load(); } catch (eL) {}
      }
      v.currentTime = 0;
    } catch (e1) {}
    try { var p = v.play(); if (p && p['catch']) p['catch'](function () {}); } catch (e2) {}
  }
  function showWakePopup(phrase) {
    build();
    var el = id('rkV921Wake'); if (!el) return false;
    var wasOn = S.popup.on;
    S.popup.on = true; S.popup.phrase = phrase || '하이 레키'; S.popup.shows++;
    el.hidden = false; el.classList.add('is-on');
    var b = id('rkV921WakeBubble'); if (b) b.textContent = '네! 여기 있어요!';
    wakeVideoStart();
    if (!wasOn) stkPush(WAKE_STACK_KEY, function () { closeWakePopup(true); });
    paint();
    return true;
  }
  function closeWakePopup(fromHist) {
    if (!S.popup.on) return false;
    S.popup.on = false;
    var el = id('rkV921Wake'); if (el) { el.classList.remove('is-on'); el.hidden = true; }
    var v = id('rkV921WakeVid'); if (v) { try { v.pause(); } catch (e) {} }
    if (!fromHist) stkRemove(WAKE_STACK_KEY);
    paint();
    return true;
  }
  function onWakeClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var el;
    if ((el = t.closest('#rkV921WakeX'))) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} closeWakePopup(false); return; }
    if ((el = t.closest('#rkV921WakeTap'))) { try { e.preventDefault(); e.stopPropagation(); } catch (e1) {} wakePopupTap(); return; }
  }
  function wakePopupTap() {
    S.popup.taps++;
    closeWakePopup(false);                       /* LIFO 겹 제거(필요하면 history.back) */
    later(function () { startVoice(); }, 150);   /* 탭 → 음성 듣기로 전환 */
    return true;
  }

  /* ══ 77번-4. 상시 호출어 «하이 레키 / 레키야» ═══════════════════════════ */
  function wakeSet(on) {
    build();
    on = !!on;
    if (on) {
      if (!S.wake.supported) { S.wake.on = false; S.wake.note = '이 브라우저는 호출어 인식을 지원하지 않아요 — 말하기 버튼을 눌러 주세요'; paint(); return false; }
      if (S.wake.on) return true;
      S.wake.on = true; S.wake.consecErr = 0; S.wake.autoStopped = ''; S.wake.note = '';
      wakeStartRec();
    } else {
      S.wake.on = false; wakeStopRec();
    }
    paint();
    return S.wake.on;
  }
  function wakeToggle() { return wakeSet(!S.wake.on); }
  function wakeStartRec() {
    if (!S.wake.on || !S.wake.supported) return false;
    try {
      if (S.wake.rec) {
        try { S.wake.rec.onresult = null; S.wake.rec.onerror = null; S.wake.rec.onend = null; S.wake.rec.stop(); } catch (e0) {}
        S.wake.rec = null;
      }
      var r = new SR();
      r.lang = 'ko-KR'; r.continuous = true; r.interimResults = true; r.maxAlternatives = 1;
      r.onresult = function (ev) { wakeOnResult(ev); };
      r.onerror = function (ev) { wakeOnError(ev); };
      r.onend = function () { wakeOnEnd(); };
      S.wake.rec = r; S.wake.active = true; S.wake.starts++;
      r.start();
      return true;
    } catch (e) { S.wake.errors++; S.wake.lastError = String(e && e.message || e); S.wake.active = false; S.wake.rec = null; return false; }
  }
  function wakeStopRec() {
    S.wake.active = false;
    try {
      if (S.wake.rec) { S.wake.rec.onend = null; S.wake.rec.onerror = null; S.wake.rec.onresult = null; S.wake.rec.stop(); }
    } catch (e) {}
    S.wake.rec = null;
  }
  function wakeOnResult(ev) {
    try {
      var res = ev && ev.results; if (!res) return;
      var tx = '';
      for (var i = (ev.resultIndex || 0); i < res.length; i++) {
        var r = res[i]; if (!r) continue;
        var a = r[0]; if (a && a.transcript) tx += a.transcript + ' ';
      }
      tx = tx.replace(/\s+/g, ' ').trim(); if (!tx) return;
      S.wake.lastHeard = tx; S.wake.consecErr = 0;
      var m = tx.match(WAKE_RE);
      if (m) wakeHeard(tx, (m[1] || m[0]).replace(/\s+/g, ' ').trim());
    } catch (e) { S.wake.errors++; logErr('wake.result', e); }
  }
  function wakeHeard(heard, phrase) {
    var t = nowMs();
    if (t - S.wake.lastHitAt < WAKE_DEDUP_MS) return false;
    S.wake.lastHitAt = t; S.wake.hits++;
    return onWakeWord(phrase || '하이 레키', heard);
  }
  function wakeOnError(ev) {
    var err = (ev && ev.error) || 'error';
    S.wake.errors++; S.wake.lastError = err;
    if (err === 'not-allowed' || err === 'service-not-allowed') {
      S.wake.autoStopped = err; S.wake.on = false; S.wake.active = false;
      S.cap = '마이크 권한이 없어 호출어 대기를 멈췄어요 — 말하기 버튼을 눌러 주세요';
    } else {
      S.wake.consecErr++;
      if (S.wake.consecErr >= 3) {
        S.wake.on = false; S.wake.autoStopped = err; S.wake.active = false;
        S.cap = '음성 인식 서버 연결이 안 돼 호출어 대기를 잠시 멈췄어요';
      }
    }
    paint();
  }
  function wakeOnEnd() {
    S.wake.active = false;
    if (!S.wake.on) return;
    if (S.wake.restarts > 240) { S.wake.on = false; paint(); return; }
    S.wake.restarts++;
    setTimeout(function () { try { if (S.wake.on && !S.wake.active) wakeStartRec(); } catch (e) {} }, 450);
  }

  /* 호출어 감지 = 진동 + 미니팝업 + 훅 (163번) */
  function onWakeWord(phrase, heard) {
    build();
    S.stats.wakes++;
    phrase = String(phrase || '하이 레키').replace(/\s+/g, ' ').trim() || '하이 레키';
    S.wake.lastPhrase = phrase;
    S.wake.lastHitAt = nowMs();
    try { if (navigator.vibrate) { S.stats.vib++; navigator.vibrate([40, 60, 120]); } } catch (e0) {}
    showWakePopup(phrase);
    try { if (typeof HOOKS.onWake === 'function') HOOKS.onWake(phrase, heard || ''); } catch (e1) { logErr('hook.onWake', e1); }
    return true;
  }

  /* ══ 164번. 말로 모든 기능 직행 + 미지원 → 피드백 창 자동 오픈 ═══════════ */
  var RULES = [
    { id: 'dispatch', lb: '출동접수', reply: '네! 출동 접수 화면 열게요.',
      test: function (c) {
        if (/(접수됐|접수되었|접수현황|접수목록|접수취소|접수어디|접수몇)/.test(c)) return false;
        return /(출동접수|긴급출동|견인접수|렉카불러|렉카접수|출동불러|바로출동|접수해줘|접수해요|접수시작|접수열어|접수할래|접수화면|접수창)/.test(c) || /^접수(해|해줘|해요|좀|시작|열어|할래)?$/.test(c);
      } },
    { id: 'camera', lb: '카메라', reply: '네! 카메라 열게요.',
      test: function (c) {
        if (/(사진보내|사진첨부|사진올려|사진지워|사진삭제|사진찾아|사진보관|사진열어|찍었|찍은|찍는|촬영했|촬영한|촬영중)/.test(c)) return false;
        return /(사진찍|사진을찍|사진좀찍|카메라열|카메라켜|카메라찍|카메라보여|카메라띄|만능카메라|셀카|촬영해줘|촬영시작|사진촬영|카메라시작)/.test(c);
      } },
    { id: 'tv', lb: 'TV', reply: '네! 공지사항 TV 틀어 드릴게요.',
      test: function (c) {
        if (/유튜브|유투브|youtube/i.test(c)) return false;
        var c2 = c.replace(/cctv|씨씨티브이|씨씨티비|시씨티비|시티비|씨티비/ig, '');
        return /(tv|티비|티브이|텔레비전)/i.test(c2) && /(틀어|켜|보고싶|보여|열어|재생|봐|틀)/.test(c2);
      } },
    { id: 'studio', lb: '제작소', reply: '네! 통합 제작소 열게요.',
      test: function (c) {
        return /(제작소|스튜디오)/.test(c) || /(영상|이미지|아바타|문서)(을|좀|하나|한장)?(만들|생성|제작)/.test(c);
      } },
    { id: 'cctv', lb: 'CCTV', reply: '네! 도로 CCTV 열게요.',
      test: function (c) {
        /* v943b (345 P0#1) — 'cctv' 한 글자만으로 가로채지 않는다.
           «보여/틀어/켜/열어/분할…» 영상 요청 동사가 있을 때만. 질문·상태·교통 문의
           («어제 CCTV…막혀?» · «부곡동 CCTV 상태»)는 절대 가로채지 않고 talk-mode(matchCctvDirectCmd) / Worker 로 넘긴다. */
        if (!/(cctv|씨씨티브이|씨씨티비|시씨티비|시티비|씨티비|도로영상|도로카메라)/i.test(c)) return false;
        if (/(상태|막혀|막히|막힘|정체|소통|어때|알려|뭐|무슨|왜|어디|궁금|확인|어제|그제|날씨|교통|상황|사고|통제|우회|있어|있나|돼|되나|될까|인가|할까)/.test(c)) return false;
        return /(보여|틀어|켜|열어|띄|분할|깔|펼)/.test(c);
      } },
    { id: 'map', lb: '지도', reply: '네! 지도 열게요.',
      test: function (c) {
        if (/(카메라지도|단속카메라|cctv지도)/i.test(c)) return false;
        if (/^(지도|로드뷰|내비|내비게이션|길안내|경로지도|레키로드뷰)$/.test(c)) return true;
        return /(지도|로드뷰|내비|내비게이션|길안내|경로지도)/.test(c) && /(열어|켜|보여|띄워|띄|보고싶|보자|봐|시작|가자|틀어|보여줘)/.test(c);
      } }
  ];
  var FEATURE_VERB = /(열어|열기|켜줘|틀어|띄워|띄워줘|보여줘|찍어|촬영|녹화|녹음|만들어|만들|생성|제작|예약|주문|결제|송금|실행|연결|설정|검색해|찾아줘|안내해|불러)/;
  var APP_KNOWN = /(유튜브|유투브|youtube|네이버|날씨|음악|노래|노래방|전화|문자|통화|요금|견적|청구|동의서|계산서|서류|가입|관제|상황실|사고|제보|위치공유|뉴스|유가|주유|정비|업체|공업사|용품점|검사소|보험|견인|타이어|배터리|방전|빵구|잠금|번호판|차량|날짜|일정|알림|리마인더|번역|외국인|확대|크게|작게|글씨|소리|볼륨|음소거|종료|닫아|취소|이전|뒤로|인사|고마워|사랑해|심심해|배고파|재밌|농담)/i;

  function isUnsupportedCmd(c, t) {
    if (!c || c.length < 2) return false;
    if (APP_KNOWN.test(c)) return false;
    if (!FEATURE_VERB.test(c)) return false;
    return true;
  }

  function doIntent(intent, res) {
    try {
      var T = window.__talk || {};
      if (intent === 'camera') { return !!(typeof T.openTalkCam === 'function' && T.openTalkCam()); }
      if (intent === 'tv') { if (typeof T.openReelAd === 'function') { T.openReelAd(); return !!(T.state && T.state.view === 'reel'); } return false; }
      /* v922 (169) — 옛 «출동» 멀티 세트(옛 24시 접수 구성) 삭제 → 현행 출동접수 3:7 직행 */
      if (intent === 'dispatch') { try { if (window.__rk867 && typeof window.__rk867.openWip === 'function') { var okw = !!window.__rk867.openWip(); if (okw) return true; } } catch (eW67) {} return !!(typeof T.openGoNow === 'function' && T.openGoNow({})); }
      if (intent === 'cctv') {
        /* v943b (345 P0#1) — 말한 위치(«부곡동»)를 그대로 보존해 CCTV 를 연다(talk-mode matchCctvDirectCmd 결과 사용) */
        if (res && res.cctvCmd && typeof T.applyCctvDirectCmd === 'function') {
          try { T.applyCctvDirectCmd(res.cctvCmd); return !!(T.state && T.state.view === 'cctv'); } catch (eCv) { logErr('doIntent:cctv', eCv); }
        }
        if (typeof T.openView === 'function') { T.openView('cctv', { raw: (res && res.text) || '', place: (res && res.place) || '', kw: (res && res.place) || '' }); return !!(T.state && T.state.view === 'cctv'); }
        return false;
      }
      if (intent === 'map') {
        if (window.__rk872 && typeof window.__rk872.open === 'function') { window.__rk872.open(); return true; }
        if (typeof T.openView === 'function') { T.openView('route', { raw: '' }); return !!(T.state && T.state.view === 'route'); }
        return false;
      }
      if (intent === 'studio') {
        if (window.__rkV920 && typeof window.__rkV920.open === 'function') { try { return window.__rkV920.open('video') !== false; } catch (eS) { return false; } }
        return false;
      }
    } catch (e) { logErr('doIntent:' + intent, e); }
    return false;
  }

  function say(text) {
    if (!text) return;
    try { if (window.__talk && typeof window.__talk.addBubble === 'function') window.__talk.addBubble('ai', text); } catch (e) { logErr('say', e); }
    S.lastSaid = { text: text, at: nowMs() };
    S.cap = text; S.lastCapBub = text;
    paint();
  }

  /* 피드백 창이 열려 있는 동안 떠다니는 레키 구슬(#rkOrb)이 «보내기» 버튼을 가리므로 잠시 숨긴다 */
  function hideOrbForFeedback(hide) {
    try {
      var orb = id('rkOrb'); if (!orb) return;
      if (hide) {
        if (orb.getAttribute('data-rk921-hid') !== '1') {
          orb.setAttribute('data-rk921-hid', '1');
          orb.style.setProperty('display', 'none', 'important');
          S.orbHid = true;
        }
      } else if (orb.getAttribute('data-rk921-hid') === '1') {
        orb.removeAttribute('data-rk921-hid');
        orb.style.removeProperty('display');
        S.orbHid = false;
      }
    } catch (e) {}
  }

  /* 기존 피드백 창(#talkFb)을 말한 내용으로 미리 채워 연다 — 자동 전송 절대 금지 */
  function openFeedbackPrefill(text) {
    var out = { opened: false, prefilled: '', autoSent: false, fallback: false };
    var T = window.__talk;
    try {
      if (T && typeof T.openFeedback === 'function') T.openFeedback();
      var fbEl = id('talkFb');
      out.opened = !!(fbEl && !fbEl.hidden);
    } catch (e) { logErr('fb.open', e); }
    try {
      var ta = id('talkFbText');
      if (ta) {
        ta.value = text;
        try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e0) {}
        out.prefilled = ta.value;
      }
    } catch (e1) { logErr('fb.prefill', e1); }
    if (!out.opened) {
      out.opened = fbFallbackModal(text);
      out.fallback = true; out.prefilled = text;
      S.fb.fallback++;
    }
    S.fb.opened++; S.fb.prefilled = out.prefilled; S.fb.autoSent = false;
    S.lastUnsupported = text;
    if (out.opened) { hideOrbForFeedback(true); try { document.documentElement.classList.add('rk921-fbon'); updateEntries(); } catch (eF1) {} }
    try { window.dispatchEvent(new CustomEvent('rkV921-feedback-prefill', { detail: copy(out) })); } catch (e2) {}
    return out;
  }
  function fbFallbackModal(text) {
    try {
      var modal = id('rkV921Fb');
      if (!modal) {
        modal = document.createElement('div');
        modal.id = 'rkV921Fb';
        modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true'); modal.setAttribute('aria-label', '개선 사항 보내기');
        modal.style.cssText = 'position:fixed;inset:0;z-index:2147482750;display:flex;align-items:center;justify-content:center;background:rgba(4,32,64,.42);padding:14px;box-sizing:border-box;font-family:"RK Pretendard",Pretendard,"Noto Sans KR",sans-serif';
        modal.innerHTML = '<div style="width:min(460px,100%);background:#fff;border:2px solid #7dd3fc;border-radius:22px;padding:14px;box-sizing:border-box;color:#0b4a7a">'
          + '<b style="font-size:19px;font-weight:900">개선 사항에 남겨 주세요</b>'
          + '<p style="margin:8px 0;font-size:14px;font-weight:700;color:#3b6b8c">아직 앱에 없는 기능이에요. 아래 내용을 확인하고 직접 보내 주세요(자동 전송 안 함).</p>'
          + '<textarea id="rkV921FbText" rows="4" style="width:100%;box-sizing:border-box;font-size:16px;font-weight:700;padding:10px;border-radius:14px;border:1.5px solid #bae6fd"></textarea>'
          + '<div style="display:flex;justify-content:flex-end;margin-top:10px"><button type="button" id="rkV921FbClose" style="min-height:52px;padding:0 18px;border-radius:16px;border:1.5px solid #bae6fd;background:#fff;color:#075985;font-size:16px;font-weight:900">닫기</button></div>'
          + '</div>';
        modal.addEventListener('click', function (e) { var t = e.target; if (t && t.closest && t.closest('#rkV921FbClose')) { modal.hidden = true; stkRemove(FB_STACK_KEY); } });
        document.body.appendChild(modal);
      }
      modal.hidden = false;
      var tx = id('rkV921FbText'); if (tx) tx.value = text;
      stkPush(FB_STACK_KEY, function () { var m = id('rkV921Fb'); if (m) m.hidden = true; });
      return true;
    } catch (e) { logErr('fb.fallback', e); return false; }
  }

  /* 경로 실행: HUD 가 열려 있으면 먼저 닫고(뒤로가기 정리 끝난 뒤) 해당 화면을 연다 */
  function executeRoute(kind, res, opts) {
    opts = opts || {};
    res.ran = true;
    S.state = 'running'; paint();
    later(function () {
      if (S.open) close(false, 'route');
      later(function () {
        var ok = doIntent(kind, res);
        res.ok = !!ok;
        if (!ok && kind === 'studio') {   /* v920 통합 제작소 없음 → 미지원 안내 + 피드백 창 */
          runUnsupported(res.text || '제작소 열어줘', res, opts);
          return;
        }
        if (res.reply) say(res.reply);
        try { if (typeof HOOKS.onRoute === 'function') HOOKS.onRoute(res); } catch (e) {}
        if (S.state === 'running') S.state = 'standby';
        paint();
      }, 160);
    }, S.open ? 90 : 0);
  }
  function runUnsupported(rawText, res, opts) {
    S.stats.unsupported++;
    S.state = 'running'; paint();
    later(function () { if (S.open) close(false, 'route'); }, S.open ? 90 : 0);
    later(function () {
      if (S.listening) stopVoice();
      say(FEEDBACK_LINE);
      var pre = '말로 요청한 기능: ' + rawText + '\n→ 아직 앱에 없는 기능이에요. 개선 사항에 반영해 주세요.';
      var fr = openFeedbackPrefill(pre);
      res.prefilled = fr.prefilled; res.ok = fr.opened; res.reply = FEEDBACK_LINE;
      if (S.state === 'running') S.state = 'standby';
      paint();
    }, S.open ? 420 : 220);
    return res;
  }

  function routeVoice(text, opts) {
    build();
    opts = opts || {};
    var raw = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!raw) return { handled: false, text: '' };
    var t = raw.replace(/^((하이|헤이)\s*[레렉][키끼기](\s*야)?|[레렉][키끼기]\s*야)\s*[,!.]?\s*/, '').trim();
    if (!t) t = raw;
    var c = t.replace(/\s+/g, '').replace(/[.!?~,]+$/, '');
    S.stats.routes++;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], hit = false;
      try { hit = r.test(c, t); } catch (e) { logErr('rule:' + r.id, e); }
      if (hit) {
        var res = { handled: true, intent: r.id, label: r.lb, reply: r.reply, ok: false, ran: false, text: raw, prefilled: '' };
        /* v943b (345 P0#1) — CCTV 는 말한 위치를 보존(matchCctvDirectCmd 로 place 추출) */
        if (r.id === 'cctv') {
          try {
            var T2 = window.__talk || {};
            var ccd = (typeof T2.matchCctvDirectCmd === 'function') ? T2.matchCctvDirectCmd(raw) : null;
            if (ccd) { res.place = ccd.place || ''; res.cctvCmd = ccd; if (ccd.place) res.reply = '네! ' + ccd.place + ' 주변 도로 CCTV 열게요.'; }
          } catch (eCcd) { logErr('cctv.place', eCcd); }
        }
        S.lastRoute = res;
        if (opts.run === false) return res;
        executeRoute(r.id, res, opts);
        return res;
      }
    }
    /* v943b (345 P0#1) — CCTV 를 말했지만 영상 요청이 아닌 질문·상태·교통 문의는 가로채지 않는다:
       talk-mode(matchCctvDirectCmd) / Worker 로 그대로 넘긴다(«어제 CCTV…막혀?» · «부곡동 CCTV 상태») */
    if (/(cctv|씨씨티브이|씨씨티비|시씨티비|시티비|씨티비|도로영상|도로카메라)/i.test(c)) {
      S.lastRoute = { handled: false, intent: 'passthrough', label: 'CCTV 문의', reply: '', ok: false, ran: false, text: raw, prefilled: '' };
      return { handled: false, passthrough: true, text: raw };
    }
    if (isUnsupportedCmd(c, t)) {
      var u = { handled: true, intent: 'unsupported', label: '미지원', reply: FEEDBACK_LINE, ok: false, ran: false, text: raw, prefilled: '' };
      S.lastRoute = u;
      if (opts.run === false) return u;
      runUnsupported(raw, u, opts);
      return u;
    }
    return { handled: false, passthrough: true, text: raw };
  }

  /* 대화 흐름 가로채기 — 앱 자체 처리보다 먼저 우리 라우터가 받는다 */
  function hookTalk() {
    var T = window.__talk;
    if (!T || typeof T.handleUserText !== 'function') return false;
    if (T.handleUserText.__rkV921) { S.hooked = true; return true; }
    var orig = T.handleUserText;
    var wrapped = function (text, opts) {
      try {
        var r = routeVoice(text, { via: (opts && opts.via) || 'voice', fromHook: true });
        if (r && r.handled) return Promise.resolve(true);
      } catch (e) { logErr('hook', e); }
      return orig.apply(this, arguments);
    };
    wrapped.__rkV921 = 1;
    T.handleUserText = wrapped;
    S.hooked = true;
    return true;
  }

  /* ══ 열기 / 닫기 ═══════════════════════════════════════════════════════ */
  function open(reason) {
    build();
    if (S.open) return true;
    S.open = true; S.state = 'standby'; S.listening = false; S.voiceOwned = false; S.openedAt = nowMs();
    var app = id('rkV921App'); app.hidden = false; app.classList.add('is-on');
    try { document.documentElement.classList.add('rk921-on'); } catch (e0) {}
    S.stats.opens++;
    stkPush(STACK_KEY, function () { close(true); });
    updateClock();
    paint();
    wlAcquire();
    mediaSetup();
    try { var ov = id('rkV921OrbVid'); if (ov) { var p = ov.play(); if (p && p['catch']) p['catch'](function () {}); } } catch (e1) {}
    try { hookTalk(); } catch (e2) {}
    S.reason = reason || '';
    return true;
  }
  function close(fromHist, reason) {
    if (!S.open) return false;
    if (S.popup.on) closeWakePopup(false);          /* 팝업 겹 먼저 제거(LIFO) */
    if (S.listening && S.voiceOwned) {
      try { if (window.__rk104 && typeof window.__rk104.end === 'function') window.__rk104.end(); } catch (e0) {}
      stopVoice();
    }
    wlRelease();
    S.open = false;
    var app = id('rkV921App'); if (app) { app.hidden = true; app.classList.remove('is-on'); }
    try { document.documentElement.classList.remove('rk921-on'); } catch (e1) {}
    try { var ov = id('rkV921OrbVid'); if (ov) ov.pause(); } catch (e2) {}
    /* 호출어 대기(상시)는 드라이브 모드를 닫아도 유지 — 사용자가 토글로 끌 때만 꺼진다 */
    if (!fromHist) stkRemove(STACK_KEY);
    S.stats.closes++;
    paint();
    updateEntries();
    return true;
  }

  /* ══ HUD 버튼 ══════════════════════════════════════════════════════════ */
  function ruleOf(intent) { for (var i = 0; i < RULES.length; i++) if (RULES[i].id === intent) return RULES[i]; return null; }
  function hudAction(intent) {
    var r = ruleOf(intent);
    S.stats.routes++;
    var res = { handled: true, intent: intent, label: r ? r.lb : intent, reply: r ? r.reply : '', ok: false, ran: true, text: '버튼', prefilled: '' };
    S.lastRoute = res;
    S.state = 'running'; paint();
    later(function () {
      if (S.open) close(false, 'btn');
      later(function () {
        var ok = doIntent(intent);
        res.ok = !!ok;
        if (res.reply && ok) { try { if (window.__talk && typeof window.__talk.addBubble === 'function') window.__talk.addBubble('ai', res.reply); } catch (e0) {} }
        try { if (typeof HOOKS.onRoute === 'function') HOOKS.onRoute(res); } catch (e1) {}
        S.state = 'standby'; paint();
      }, 170);
    }, 60);
    return res;
  }
  function onHudClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var el;
    if ((el = t.closest('#rkV921Close'))) { e.preventDefault(); close(false); return; }
    if ((el = t.closest('#rkV921End'))) { e.preventDefault(); close(false); return; }
    if ((el = t.closest('#rkV921Talk'))) { e.preventDefault(); voiceToggle(); return; }
    if ((el = t.closest('#rkV921WakeBtn'))) { e.preventDefault(); wakeToggle(); return; }
    if ((el = t.closest('#rkV921Dispatch'))) { e.preventDefault(); hudAction('dispatch'); return; }
    if ((el = t.closest('#rkV921Cctv'))) { e.preventDefault(); hudAction('cctv'); return; }
    if ((el = t.closest('#rkV921PrevCctv'))) { e.preventDefault(); hudAction('cctv'); return; }
    if ((el = t.closest('#rkV921Map')) || (el = t.closest('#rkV921PrevMap'))) { e.preventDefault(); hudAction('map'); return; }
    if ((el = t.closest('#rkV921Tel'))) { return; }   /* 전화 링크는 기본 동작 */
  }

  /* ══ 시계 · 캡션 따라가기 ═════════════════════════════════════════════ */
  function updateClock() {
    var c = id('rkV921Clock'); if (!c) return;
    try {
      var d = new Date();
      var hh = ('0' + d.getHours()).slice(-2), mm = ('0' + d.getMinutes()).slice(-2);
      var tx = hh + ':' + mm;
      if (c.textContent !== tx) c.textContent = tx;
      var cs = id('rkV921ClockSub');
      if (cs) { var sub = (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + ['일', '월', '화', '수', '목', '금', '토'][d.getDay()] + '요일'; if (cs.textContent !== sub) cs.textContent = sub; }
    } catch (e) {}
  }
  function readLastAiBubble() {
    try {
      var rows = document.querySelectorAll('#bubbles .tr-msg.ai:not(.sys) .tr-bub');
      if (!rows.length) return '';
      var b = rows[rows.length - 1];
      return String(b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70);
    } catch (e) { return ''; }
  }
  function syncListeningFromApp() {
    try {
      if (!S.open) return;
      var T = window.__talk;
      if (!T || !T.state) return;
      var cont = !!T.state.continuous;
      if (S.listening && !cont && (nowMs() - (S.startingAt || 0) < 2500)) return;   /* 시작 준비 중에는 잠시 유지 */
      if (cont !== S.listening) {
        S.listening = cont;
        if (cont) { S.state = 'listening'; }
        else { if (S.state === 'listening') S.state = 'standby'; S.voiceOwned = false; }
        paint();
      }
      if (S.listening) {
        var tx = readLastAiBubble();
        if (tx && ('레키: ' + tx) !== S.lastCapBub) { S.lastCapBub = '레키: ' + tx; S.cap = '레키: ' + tx; paint(); }
      }
    } catch (e) { logErr('syncListening', e); }
  }

  /* ══ 틱 ═══════════════════════════════════════════════════════════════ */
  /* 음성 듣기 켠/끔 뒤 브라우저 히스토리 깊이가 rkStack 보다 앞서 남는 경우를 조용히 맞춘다
     (음성 무대가 겹 2개를 쌓고 끌 때 1칸만 되돌아가면, 뒤로가기 1번이 빈 칸을 먹는다) */
  function histFixLoop(n) {
    n = n || 0;
    if (n > 3) return 0;
    try {
      if (S.listening) return 0;
      var st = rkStackArr(); if (!st) return 0;
      var hs = history.state;
      if (!hs || !hs.rkTalk) return 0;
      if ((hs.d | 0) > st.length) {
        S.histFixes = (S.histFixes || 0) + 1;
        history.back();
        setTimeout(function () { try { histFixLoop(n + 1); } catch (e) {} }, 150);
        return 1;
      }
    } catch (e) {}
    return 0;
  }
  function historyAhead() {
    try {
      var st = rkStackArr(); if (!st) return false;
      var hs = history.state;
      if (!hs || !hs.rkTalk) return false;
      return ((hs.d | 0) > st.length);
    } catch (e) { return false; }
  }
  function tick() {
    S.ticks++;
    try { if (!S.built) build(); } catch (e0) {}
    try { updateEntries(); } catch (e1) {}
    try { if (S.open) { updateClock(); syncListeningFromApp(); } } catch (e2) {}
    try { if (!S.hooked) hookTalk(); } catch (e3) {}
    try {
      if (S.orbHid) {
        var fbEl = id('talkFb'), fbOpen = !!(fbEl && !fbEl.hidden);
        var fb2 = id('rkV921Fb'), fb2Open = !!(fb2 && !fb2.hidden);
        if (!fbOpen && !fb2Open) hideOrbForFeedback(false);
      }
    } catch (e5) {}
    try {
      var quiet = !S.listening && (nowMs() - (S.lastVoiceAt || 0) > 900);
      if (S.voiceTouched && quiet && historyAhead()) {
        S.histFixWait = (S.histFixWait || 0) + 1;
        if (S.histFixWait >= 2 && (S.histFixes || 0) < 10) { S.histFixWait = 0; histFixLoop(0); }
      } else { S.histFixWait = 0; if (S.voiceTouched && !historyAhead()) S.voiceTouched = false; }
    } catch (e4) {}
  }
  function init() {
    try { build(); } catch (e0) { logErr('init.build', e0); }
    try { mediaSetup(); } catch (e1) {}
    try { hookTalk(); } catch (e2) {}
    try { var app = id('rkV921App'); if (app) app.hidden = true; } catch (e3) {}
    try { var wk = id('rkV921Wake'); if (wk) wk.hidden = true; } catch (e4) {}
    tick();
    try { setInterval(tick, 400); } catch (e5) {}
    try { window.addEventListener('load', tick); } catch (e6) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  /* talk-mode 가 늦게 준비되는 경우를 위해 한 번 더 */
  try { window.addEventListener('load', function () { try { hookTalk(); mediaSetup(); } catch (e) {} }); } catch (eL) {}

  /* ══ 검증 API ═════════════════════════════════════════════════════════ */
  function status() {
    var wv = id('rkV921WakeVid'), wi = id('rkV921WakeImg');
    return {
      ver: V, open: S.open, state: S.state, stateLabel: S.stateLabel, listening: S.listening, voiceOwned: S.voiceOwned,
      caption: S.cap || CAP_DEFAULT, lastGuide: S.lastGuide, guideIdx: S.guideIdx, hooked: S.hooked,
      popup: {
        on: S.popup.on, phrase: S.popup.phrase, shows: S.popup.shows, taps: S.popup.taps, vidErr: S.popup.vidErr,
        vidOk: !!(id('rkV921WakeArt') && id('rkV921WakeArt').classList.contains('is-vok')),
        vidReady: wv ? wv.readyState : -1, vidW: wv ? wv.videoWidth : 0, vidSrc: wv ? String(wv.currentSrc || wv.src || '') : '',
        imgOk: !!(wi && wi.complete && wi.naturalWidth > 0), text: (id('rkV921WakeBubble') || {}).textContent || ''
      },
      wake: {
        supported: S.wake.supported, on: S.wake.on, active: S.wake.active, starts: S.wake.starts, restarts: S.wake.restarts,
        errors: S.wake.errors, hits: S.wake.hits, lastPhrase: S.wake.lastPhrase, lastHeard: S.wake.lastHeard,
        autoStopped: S.wake.autoStopped || '', lastError: S.wake.lastError || ''
      },
      wakeLock: { supported: S.wl.supported, on: S.wl.on, errors: S.wl.errors, reReq: S.wl.reReq, releases: S.wl.releases, lastError: S.wl.lastError || '' },
      media: { supported: S.ms.supported, handlers: S.ms.handlers.slice(), lastAction: S.ms.lastAction, actions: S.ms.actions.slice(), metadata: S.ms.metadata, errors: S.ms.errors },
      lastRoute: S.lastRoute ? { intent: S.lastRoute.intent, text: S.lastRoute.text, handled: !!S.lastRoute.handled, ok: !!S.lastRoute.ok, reply: S.lastRoute.reply, prefilled: S.lastRoute.prefilled || '' } : null,
      lastUnsupported: S.lastUnsupported, lastSaid: S.lastSaid ? copy(S.lastSaid) : null,
      fb: { opened: S.fb.opened, prefilled: S.fb.prefilled, autoSent: S.fb.autoSent, fallback: S.fb.fallback },
      entries: {
        home: !!id('rkV921HomeBtn'), room: !!id('rkV921RoomBtn'),
        homeOn: !!(id('rkV921HomeBtn') && id('rkV921HomeBtn').classList.contains('is-on')),
        roomOn: !!(id('rkV921RoomBtn') && id('rkV921RoomBtn').classList.contains('is-on')),
        fbon: document.documentElement.classList.contains('rk921-fbon')
      },
      stats: copy(S.stats), stack: stackKeys(), errors: S.errors.slice(-5), ticks: S.ticks
    };
  }

  window.__rkV921 = {
    ver: V,
    open: open, close: close, status: status, state: status,
    onWakeWord: onWakeWord,
    routeVoice: routeVoice,
    wakeSet: wakeSet, wakeToggle: wakeToggle,
    voiceToggle: voiceToggle, startVoice: startVoice, stopVoice: stopVoice,
    nextGuide: nextGuide, prevGuide: prevGuide, mediaAction: mediaAction,
    simulateWake: function (phrase) { return wakeHeard(String(phrase || '하이 레키'), 'simulate'); },
    feedbackPrefill: openFeedbackPrefill,
    hooks: HOOKS
  };
})();
