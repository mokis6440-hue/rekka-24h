/*! rk-voice104.js — 104번 «말로 다 한다» 하이브리드 8:2 라이브 음성 무대
    (로컬 미리보기 전용 · 커밋·푸시·배포 전 아님 · sw.js/Worker/KV/DB 무수정)

    · 위 80%  Live Stage : 슬림 상단바(← · 상태/엔진 · 톡 기록) + 살아있는 레키 + 2줄 자막
              도구 모드(data-stage="tool") : 레키 34px 축소 + 견적 패널 + «← 레키 무대»
    · 아래 20% Voice Dock : 실시간 파형 · 타이머 · [카메라][음소거][종료] 큰 3버튼

    원래 버튼·핸들러만 눌러 준다(엔진 로직 복제 0):
      · 카메라  → #photoBtn.click()          (v883 LIVE · 만능 카메라)
      · 음소거  → #volMute.click()           (기존 음소거 상태 state.muted)
      · 톡 기록 → __talk.setContinuous(false) + 채팅방(레키톡) 그대로 열기
      · 종료/← → __talk.setContinuous(false) + #homeBtn.click()  (v884 홈)
    · 말로 다 한다(#talkRoot.is-cont)일 때만 켜진다.
    검증용: window.__rk104 = { ver, state(), openTool(kind), closeTool(), showHistory(), end() } */
(function () {
  'use strict';
  if (window.__rk104 && window.__rk104.ver === '104') return;
  var VER = '104';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function reduced() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} }
  function won(n) { try { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); } catch (e) { return String(Math.round(Number(n) || 0)); } }
  function stopE(e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} }

  var S = {
    on: false, stage: 'voice', tool: 'quote', startedAt: 0,
    back: 0, ends: 0, hist: 0, cams: 0, mutes: 0, toolOpens: 0, toolCloses: 0, notes: 0,
    vok: false, vokTries: 0, lastU: '', lastA: '', lastUTs: '', lastATs: '', lastFit: '', lastState: '', lastEngine: '', lastTheme: '',
    lastTool: '', autoKey: '', rafOn: false, ticks: 0,
    heroClip: '', heroClipKey: '', heroSwitches: 0, heroFails: 0, heroVokAt: 0
  };

  /* v902 — 음성 무대 중앙 캐릭터: 예전 트럭 레키 → 공식 파란 앞머리 로봇 레키 투명 VP9 알파 모션(assets/rekki-mascot/)
     · 듣는 중 01_wave_greet / 생각 중 05_typing_laptop / 답변 중 04_cheer_beacon
     · 폴백 = 01_wave_greet.webp (투명) · 추가 대용량 자산 생성 0
     v945 (349번) — 옛 트럭 등장 차단(음성방 listen 순환에서 로봇→트럭 변신 제거) + 캐시 주소 ?v=945 갱신 */
  var HERO_BASE = 'assets/rekki-mascot/';
  var HERO_FB = HERO_BASE + '01_wave_greet.webp?v=945';
  var HERO_CLIPS = {
    listen: HERO_BASE + '01_wave_greet.webm?v=945',
    think:  HERO_BASE + '05_typing_laptop.webm?v=945',
    speak:  HERO_BASE + '04_cheer_beacon.webm?v=945'
  };
  var HERO_MINI = 'assets/rekki-avatars/r01_official_blue.webp?v=945';

  var R = {};       /* root elements */
  var BARS = [];
  var SUR = { sp: true, hwy: true, night: false };
  var TOW = 347200; /* 5톤 윙바디(3구간 4~8톤) · 64.4km → 65km 5km 올림 · 국토교통부 표준요금 */

  var SVG = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14.6 5.2 7.8 12l6.8 6.8"/></svg>',
    list: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8.4 6.6h11.2M8.4 12h11.2M8.4 17.4h11.2"/><path d="M4.2 6.6h.1M4.2 12h.1M4.2 17.4h.1"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3.4 8.9A2.5 2.5 0 0 1 5.9 6.4h2.2l1.2-1.9h5.4l1.2 1.9h2.2a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 18.1 19.4H5.9a2.5 2.5 0 0 1-2.5-2.5z"/><circle cx="12" cy="12.7" r="3.4"/></svg>',
    spkOn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9.6h3.2L12 5.6v12.8L7.2 14.4H4z"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.2 7.2 0 0 1 0 10.4"/></svg>',
    spkOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9.6h3.2L12 5.6v12.8L7.2 14.4H4z"/><path d="m15.6 9.6 4.8 4.8M20.4 9.6l-4.8 4.8"/></svg>',
    end: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3.6 14.4c4.6-4.3 12.2-4.3 16.8 0l-1.8 2.6-3.6-1.1-.2-1.9a9.6 9.6 0 0 0-5.6 0l-.2 1.9-3.6 1.1z"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20.4 3.6 3.6 10.4l6.2 2.6 2.6 6.2z"/><path d="M9.8 13 20.4 3.6"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 3.4h7.6L19 7.8v12.8H7z"/><path d="M14.4 3.6v4.4H19M10 12h6M10 15.6h6"/></svg>',
    chevL: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14.6 5.6 8.2 12l6.4 6.4"/></svg>'
  };

  /* ═══════════════════════════════════════════════════════════════════════════
     DOM 만들기 — 한 번만
     ═════════════════════════════════════════════════════════════════════════ */
  function build() {
    if (id('rk104Root')) { collect(); return; }
    var host = document.body || document.documentElement;
    var wrap = document.createElement('div');
    wrap.id = 'rk104Root';
    wrap.hidden = true;
    wrap.setAttribute('aria-hidden', 'true');
    wrap.setAttribute('data-stage', 'voice');
    wrap.setAttribute('data-state', 'listen');
    wrap.setAttribute('data-theme', 'day');
    wrap.setAttribute('data-engine', 'fast');
    wrap.setAttribute('data-muted', '0');

    var stars = '';
    var starSeed = [7, 16, 24, 33, 41, 52, 61, 70, 78, 86, 93, 12, 28, 47, 66, 82, 96, 58];
    for (var si = 0; si < starSeed.length; si++) {
      var sx = starSeed[si] + ((si * 13) % 5) - 2;
      var sy = 6 + ((si * 37) % 58);
      var ss = 2 + (si % 3);
      stars += '<i class="rk104-star" style="left:' + sx + '%;top:' + sy + '%;width:' + ss + 'px;height:' + ss + 'px;animation-delay:' + ((si % 7) * 0.37).toFixed(2) + 's"></i>';
    }

    wrap.innerHTML = ''
      + '<section class="rk104-stage" id="rk104Stage" aria-label="레키 라이브 음성 무대">'
      +   '<div class="rk104-bg" aria-hidden="true"><i class="g1"></i><i class="g2"></i><i class="g3"></i>' + stars + '</div>'
      +   '<header class="rk104-top" id="rk104Top">'
      +     '<button type="button" class="rk104-iconbtn" id="rk104Back" aria-label="홈으로 돌아가기 — 말로 다 한다 끝내기">' + SVG.back + '</button>'
      +     '<div class="rk104-top-center">'
      +       '<span class="rk104-mini" id="rk104Mini" aria-hidden="true"><img src="' + HERO_MINI + '" alt="" draggable="false"></span>'
      +       '<div class="rk104-status" id="rk104Status" role="status" aria-live="polite" aria-label="레키 상태: 듣는 중 · 고속">'
      +         '<i class="rk104-sdot" aria-hidden="true"></i>'
      +         '<span class="rk104-status-tx" id="rk104StatusTx">듣는 중</span>'
      +         '<i class="rk104-sep" aria-hidden="true"></i>'
      +         '<span class="rk104-eng" id="rk104Eng"><i aria-hidden="true"></i><b id="rk104EngTx">고속</b></span>'
      +       '</div>'
      +     '</div>'
      +     '<button type="button" class="rk104-histbtn" id="rk104HistoryBtn" aria-label="톡으로 — 레키톡 대화방 열기">' + SVG.list + '<span>톡으로</span></button>'
      +   '</header>'
      +   '<div class="rk104-voice" id="rk104Voice">'
      +     '<div class="rk104-hero" id="rk104Hero" aria-hidden="true">'
      +       '<span class="rk104-halo"><i class="ring r1"></i><i class="ring r2"></i><i class="arc"></i></span>'
      +       '<img class="rk104-hero-fb" id="rk104HeroFb" src="' + HERO_FB + '" alt="" draggable="false">'
      +       '<video class="rk104-hero-vid" id="rk104HeroVid" src="' + HERO_CLIPS.listen + '" muted loop playsinline autoplay preload="auto" disablepictureinpicture tabindex="-1" aria-hidden="true"></video>'
      +       '<span class="rk104-hero-floor"></span>'
      +     '</div>'
      /* v912 (115번 확정 도면) — 상태 바에서 «레키» 글씨 삭제(듣는중·생각중·실행중만) → 하단 이퀄라이저 자리로 이동 */
      +     '<div class="rk104-ledbar" id="rk104LedBar" role="status" aria-live="polite" aria-label="레키 상태: 듣는 중">'
      +       '<span class="rk104-led" data-led="listen"><i aria-hidden="true"></i>듣는중</span>'
      +       '<span class="rk104-led" data-led="think"><i aria-hidden="true"></i>생각중</span>'
      +       '<span class="rk104-led" data-led="speak"><i aria-hidden="true"></i>답변중</span>'
      /* v912 — 고속엔진 단계 라이트 불빛: 2단계 = 파랑 · 3단계 = 빨강 */
      +       '<i class="rk104-englight" id="rk104EngLight" data-lv="2" aria-hidden="true" title="고속엔진 2단계 — 고속"></i>'
      +     '</div>'
      +     '<div class="rk104-caps" id="rk104Caps" aria-live="polite">'
      +       '<div class="rk104-cap1" id="rk104Cap1" hidden></div>'
      +       '<div class="rk104-cap2" id="rk104Cap2">듣고 있어요 · 편하게 말씀해 주세요</div>'
      +     '</div>'
      +   '</div>'
      +   '<div class="rk104-panel" id="rk104Panel" role="region" aria-label="견인요금 견적 패널" aria-hidden="true">'
      +     '<div class="rk104-p-head">'
      +       '<div class="rk104-p-ttl"><b>견인요금 견적</b><span>5톤 윙바디 · 3구간(4~8톤) · 국토교통부 표준요금</span></div>'
      +       '<span class="rk104-p-badge">표준요금</span>'
      +     '</div>'
      +     '<div class="rk104-route">'
      +       '<div class="rk104-rt-row"><span class="rk104-rt-ic from">출발</span><div class="rk104-rt-tx"><b>시흥 목감동</b><i>출발지</i></div></div>'
      +       '<div class="rk104-rt-row"><span class="rk104-rt-ic via">경유</span><div class="rk104-rt-tx"><b>청북IC</b><i>평택제천고속도로</i></div><span class="rk104-rt-km">44.1 km</span></div>'
      +       '<div class="rk104-rt-row"><span class="rk104-rt-ic to">도착</span><div class="rk104-rt-tx"><b>당진IC</b><i>서해안고속도로</i></div><span class="rk104-rt-km">20.3 km</span></div>'
      +     '</div>'
      +     '<div class="rk104-fee">'
      +       '<div class="rk104-fee-row"><span class="lbl">견인운임 <em>3구간 · 64.4km → 65km 기준</em></span><b>347,200원</b></div>'
      +       '<div class="rk104-fee-row"><span class="lbl">할증 <em id="rk104SurTx">특수용도형 + 고속도로 · 40%</em></span><b id="rk104SurVal">+138,880원</b></div>'
      +       '<div class="rk104-fee-row sum"><span>합계</span><b><span id="rk104Total">486,100</span><small>원</small></b></div>'
      +       '<span class="rk104-vat">VAT 별도 · 실제 거리·현장 조건에 따라 달라질 수 있어요</span>'
      +     '</div>'
      +     '<div class="rk104-chips" id="rk104Chips" role="group" aria-label="할증 조건">'
      +       '<span>할증</span>'
      +       '<button type="button" class="rk104-chip is-on" data-sur="sp" aria-pressed="true">특수용도형 30%</button>'
      +       '<button type="button" class="rk104-chip is-on" data-sur="hwy" aria-pressed="true">고속도로 10%</button>'
      +       '<button type="button" class="rk104-chip" data-sur="night" aria-pressed="false">야간 30%</button>'
      +     '</div>'
      +     '<div class="rk104-p-acts">'
      +       '<button type="button" class="rk104-act primary" id="rk104ActSend">' + SVG.send + '<span>문자로 견적 보내기</span></button>'
      +       '<button type="button" class="rk104-act ghost" id="rk104ActDoc">' + SVG.doc + '<span>동의서 보기</span></button>'
      +     '</div>'
      +     '<div class="rk104-note" id="rk104Note" aria-live="polite"></div>'
      +     '<button type="button" class="rk104-to-voice" id="rk104ToVoice">' + SVG.chevL + '<span>레키 무대</span></button>'
      +   '</div>'
      + '</section>'
      + '<footer class="rk104-dock" id="rk104Dock" aria-label="음성 조작 — 카메라 · 음소거 · 종료">'
      +   '<div class="rk104-strip">'
      /* v912 — 하단 파형(이퀄라이저) 삭제 · 그 자리에 «레키» 글씨 이동 */
      +     '<b class="rk104-strip-k" id="rk104StripK" aria-hidden="true">레키</b>'
      +     '<div class="rk104-wave" id="rk104Wave" aria-hidden="true"></div>'
      +     '<span class="rk104-timer" id="rk104Timer" aria-label="통화 시간">0:00</span>'
      +   '</div>'
      +   '<div class="rk104-dock-main">'
      +     '<button type="button" class="rk104-db" id="rk104Cam" aria-label="카메라 — 만능 카메라 열기"><span class="circ">' + SVG.cam + '</span><span class="lb">카메라</span></button>'
      +     '<button type="button" class="rk104-db rk104-mute" id="rk104Mute" aria-label="음소거" aria-pressed="false"><span class="circ" id="rk104MuteCirc">' + SVG.spkOn + '</span><span class="lb" id="rk104MuteLb">음소거</span></button>'
      +     '<button type="button" class="rk104-db rk104-end" id="rk104End" aria-label="종료 — 말로 다 한다 끝내고 홈으로"><span class="circ">' + SVG.end + '</span><span class="lb">종료</span></button>'
      +   '</div>'
      + '</footer>';

    host.appendChild(wrap);
    collect();
    for (var i = 0; i < 25; i++) { var b = document.createElement('i'); R.wave.appendChild(b); BARS.push(b); }
    bind();
    videoInit();
    recalcFee();
  }

  function collect() {
    R.root = id('rk104Root'); R.stage = id('rk104Stage'); R.top = id('rk104Top'); R.voice = id('rk104Voice');
    R.back = id('rk104Back'); R.status = id('rk104Status'); R.statusTx = id('rk104StatusTx'); R.eng = id('rk104Eng'); R.engTx = id('rk104EngTx');
    R.hist = id('rk104HistoryBtn'); R.mini = id('rk104Mini'); R.hero = id('rk104Hero'); R.heroVid = id('rk104HeroVid'); R.heroFb = id('rk104HeroFb');
    R.caps = id('rk104Caps'); R.cap1 = id('rk104Cap1'); R.cap2 = id('rk104Cap2'); R.ledbar = id('rk104LedBar');
    R.stripK = id('rk104StripK'); R.engLight = id('rk104EngLight');
    /* v915 (158번) — 상단 «고속» 배지를 아래 상태 줄(«레키» 자리)로 이동 */
    try {
      if (R.stripK && R.eng && R.eng.parentNode !== R.stripK.parentNode) {
        R.stripK.parentNode.insertBefore(R.eng, R.stripK.nextSibling);
      }
    } catch (eEngMove) {}
    R.panel = id('rk104Panel'); R.toVoice = id('rk104ToVoice'); R.chips = id('rk104Chips');
    R.surTx = id('rk104SurTx'); R.surVal = id('rk104SurVal'); R.total = id('rk104Total'); R.note = id('rk104Note');
    R.actSend = id('rk104ActSend'); R.actDoc = id('rk104ActDoc');
    R.dock = id('rk104Dock'); R.wave = id('rk104Wave'); R.timer = id('rk104Timer');
    R.cam = id('rk104Cam'); R.mute = id('rk104Mute'); R.muteCirc = id('rk104MuteCirc'); R.muteLb = id('rk104MuteLb'); R.end = id('rk104End');
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     버튼 — 기존 버튼·훅에만 연결
     ═════════════════════════════════════════════════════════════════════════ */
  function bind() {
    var on = function (el, fn) { if (el) el.addEventListener('click', fn); };
    on(R.back, function (e) { stopE(e); buzz(8); S.back++; endToHome('back'); });
    on(R.end, function (e) { stopE(e); buzz(14); S.ends++; endToHome('end'); });
    on(R.hist, function (e) { stopE(e); buzz(8); S.hist++; showHistory(); });
    on(R.cam, function (e) { stopE(e); buzz(8); S.cams++; try { var pb = id('photoBtn'); if (pb) pb.click(); } catch (e0) {} });
    on(R.mute, function (e) { stopE(e); buzz(8); S.mutes++; toggleMute(); });
    on(R.toVoice, function (e) { stopE(e); buzz(8); S.toolCloses++; setStage('voice'); });

    if (R.chips) {
      qa('.rk104-chip', R.chips).forEach(function (c) {
        c.addEventListener('click', function (e) {
          stopE(e); buzz(8);
          var k = c.getAttribute('data-sur');
          SUR[k] = !SUR[k];
          c.classList.toggle('is-on', !!SUR[k]);
          c.setAttribute('aria-pressed', SUR[k] ? 'true' : 'false');
          recalcFee();
        });
      });
    }
    on(R.actSend, function (e) { stopE(e); buzz(8); S.notes++; showNote('미리보기예요 · 실제 문자는 발송되지 않아요'); });
    on(R.actDoc, function (e) { stopE(e); buzz(8); S.notes++; showNote('미리보기예요 · 실제 동의서는 작성되지 않아요'); });
  }

  var noteTimer = 0;
  function showNote(txt) {
    if (!R.note) return;
    R.note.textContent = txt;
    R.note.classList.add('is-on');
    clearTimeout(noteTimer);
    noteTimer = setTimeout(function () { if (R.note) R.note.classList.remove('is-on'); }, 2600);
  }

  function recalcFee() {
    var pct = (SUR.sp ? 30 : 0) + (SUR.hwy ? 10 : 0) + (SUR.night ? 30 : 0);
    var sur = Math.round(TOW * pct / 100);
    var total = Math.round((TOW + sur) / 100) * 100;
    var names = [];
    if (SUR.sp) names.push('특수용도형');
    if (SUR.hwy) names.push('고속도로');
    if (SUR.night) names.push('야간');
    if (R.surTx) R.surTx.textContent = (names.length ? names.join(' + ') + ' · ' : '없음 · ') + pct + '%';
    if (R.surVal) R.surVal.textContent = '+' + won(sur) + '원';
    if (R.total) R.total.textContent = won(total);
  }

  function toggleMute() {
    var vm = id('volMute');
    if (vm) { try { vm.click(); } catch (e) {} }
    else { /* 폴백: 기존 talk API */ }
    syncMute();
  }
  function syncMute() {
    var st = talkState();
    var m = !!st.muted;
    if (R.root) R.root.setAttribute('data-muted', m ? '1' : '0');
    if (R.mute) {
      R.mute.classList.toggle('is-muted', m);
      R.mute.setAttribute('aria-pressed', m ? 'true' : 'false');
      R.mute.setAttribute('aria-label', m ? '음소거 해제 — 소리 다시 켜기' : '음소거 — 레키 목소리 끄기');
    }
    if (R.muteLb) R.muteLb.textContent = m ? '음소거 해제' : '음소거';
    if (R.muteCirc) R.muteCirc.innerHTML = m ? SVG.spkOff : SVG.spkOn;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     동작 — 톡 기록 / 종료·뒤로
     ═════════════════════════════════════════════════════════════════════════ */
  function stopContinuous() {
    /* ★ 원래 «말로 다 한다» 토글(#contBtn)을 직접 눌러 끈다 — rk-v853 자동 재개 가드도
       «사용자가 껐다»(wanted=false)로 알아듣는다. 직접 setContinuous(false)만 하면 800ms 뒤
       rk-v853 voiceTick 이 다시 켜 버린다. */
    try {
      if (talkState().continuous) {
        var cb = id('contBtn');
        if (cb) cb.click();
      }
    } catch (e) {}
    try {
      if (talkState().continuous && window.__talk && typeof window.__talk.setContinuous === 'function') window.__talk.setContinuous(false);
    } catch (e2) {}
  }
  function showHistory() {
    stopContinuous();               /* 연속 대화 끄기 → 일반 레키톡 대화방(말풍선 전체) */
    try { if (window.__rk816o && typeof window.__rk816o.openChat === 'function') window.__rk816o.openChat(); } catch (e) {}
    /* rk-v868 대화방(전체 화면 rk71-min)은 «대화방 안 터치»를 한 번 봐야 열린다 —
       톡 기록을 눌렀으니 대화방에 들어간 것으로 알려 준다(키보드·포커스는 건드리지 않음) */
    try {
      var cp = id('chatPane');
      if (cp) {
        var ev;
        try { ev = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' }); }
        catch (e0) { ev = document.createEvent('Event'); ev.initEvent('pointerdown', true, true); }
        cp.dispatchEvent(ev);
      }
    } catch (e1) {}
    try { var ti = id('textInput'); if (ti && document.activeElement === ti) ti.blur(); } catch (e2) {}
  }
  function endToHome(why) {
    stopContinuous();
    try { var hb = id('homeBtn'); if (hb) hb.click(); } catch (e) {}
    try { if (window.__talk && typeof window.__talk.openView === 'function') window.__talk.openView('home'); } catch (e2) {}
    /* 방금까지 말하느라 «자동 말림»(collapsed) 상태가 남아 홈이 반만 펴지는 것을
       기존 updateAuto 로 즉시 펴 준다(최근 활동 시각만 식힘 — 엔진·대화 내용은 그대로) */
    try { if (window.__talk && window.__talk.state) window.__talk.state.lastActivity = 0; } catch (e3) {}
    try { if (window.__talk && typeof window.__talk.updateAuto === 'function') window.__talk.updateAuto(); } catch (e4) {}
    try { window.__rk104End = { why: why || '', at: now(), count: (window.__rk104End && window.__rk104End.count ? window.__rk104End.count + 1 : 1) }; } catch (e5) {}
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     무대 상태 — voice ↔ tool (견적 패널)
     ═════════════════════════════════════════════════════════════════════════ */
  function setStage(st) {
    S.stage = (st === 'tool') ? 'tool' : 'voice';
    if (R.root) R.root.setAttribute('data-stage', S.stage);
    if (R.panel) R.panel.setAttribute('aria-hidden', S.stage === 'tool' ? 'false' : 'true');
    S.lastTool = '';
    try { window.__rk104LastStage = { stage: S.stage, at: now() }; } catch (e) {}
  }
  function openTool(kind) {
    if (!S.on) return false;
    S.tool = kind || 'quote';
    S.toolOpens++;
    setStage('tool');
    return true;
  }
  function closeTool() {
    if (!S.on) return false;
    setStage('voice');
    S.toolCloses++;
    return true;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     레키 비디오 — VP9 알파 검사(집 103번과 같은 방식) 통과 시만 영상, 아니면 PNG
     ═════════════════════════════════════════════════════════════════════════ */
  function alphaOk(v) {
    try {
      var vw = v.videoWidth | 0, vh = v.videoHeight | 0;
      if (!vw || !vh) return false;
      var c = document.createElement('canvas'); c.width = 24; c.height = 24;
      var x = c.getContext('2d', { willReadFrequently: true });
      if (!x) return false;
      x.clearRect(0, 0, 24, 24);
      x.drawImage(v, 0, 0, 24, 24);
      var d = x.getImageData(0, 0, 1, 1).data, d2 = x.getImageData(23, 23, 1, 1).data,
          d3 = x.getImageData(23, 0, 1, 1).data, d4 = x.getImageData(0, 23, 1, 1).data;
      return Math.max(d[3], d2[3], d3[3], d4[3]) <= 16;
    } catch (e) { return false; }
  }
  function tryPlay(v) { try { if (v && v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } } catch (e) {} }

  /* v902 — 상태별 공식 마스코트 클립 전환 (듣는 중 ↔ 생각 중 ↔ 말하는 중) */
  function setHeroClip(vs) {
    var v = R.heroVid; if (!v) return;
    var key = HERO_CLIPS[vs] ? vs : 'listen';
    if (S.heroClipKey === key) return;
    S.heroClipKey = key;
    var want = HERO_CLIPS[key];
    S.heroClip = want;
    try {
      if (String(v.getAttribute('src') || '') !== want) {
        v.setAttribute('data-clip', key);
        v.setAttribute('src', want);
        try { v.load(); } catch (eLd) {}
        S.heroSwitches++;
      }
      if (R.hero) R.hero.classList.remove('is-vok');
      S.vok = false;
      tryPlay(v);
    } catch (e0) {}
  }

  function videoInit() {
    var v = R.heroVid; if (!v) return;
    function check() {
      if (!S.on) return;
      if (reduced()) { R.hero.classList.remove('is-vok'); S.vok = false; return; }
      if (R.hero.classList.contains('is-vok')) return;
      if (v.readyState < 2) return;
      S.vokTries++;
      if (alphaOk(v)) { R.hero.classList.add('is-vok'); S.vok = true; S.heroVokAt = now(); tryPlay(v); }
    }
    v.addEventListener('loadeddata', check);
    v.addEventListener('playing', check);
    v.addEventListener('canplay', check);
    v.addEventListener('error', function () { R.hero.classList.remove('is-vok'); S.vok = false; }, true);
    tryPlay(v);
    setInterval(function () {
      if (!S.on) return;
      check();
      if (R.hero.classList.contains('is-vok') && v.paused) tryPlay(v);
    }, 450);
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     상태·자막·타이머·파형
     ═════════════════════════════════════════════════════════════════════════ */
  function curVoiceState() {
    var st = talkState();
    if (st.speaking) return 'speak';
    if (st.thinking || st.busy) return 'think';
    return 'listen';
  }
  var ST_TX = { listen: '듣는 중', speak: '답변 중', think: '생각 중' };

  function cleanTx(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  /* v912 (#235810) — 자막용 «줄바꿈 보존» 정리: 가로 공백만 접고 문단 줄바꿈은 그대로 둔다(pre-line) */
  function cleanTxLines(s) {
    return String(s == null ? '' : s).replace(/\r/g, '')
      .replace(/[ \t\f\v\u00a0]+/g, ' ')
      .replace(/ *\n[ \t]*/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }

  /* v912 — 말풍선 «본문 글»만 읽는다: 미니 지도·업체 카드·버튼(🟢 네이버 지도 · 📍 구글 지도 · 고장 부위 비춰 보기) 글씨가
     자막에 섞여 «🟢 네이버 지도 📍 구글 지도주변 실제 업체…» 처럼 잘리던 버그 수리 */
  var SKIP_CAPS_CLS = /(^|\s)(tr-bub-eq|tr-faultcam|rk-partner-cards|rk-partner-card|rk-partner-links|rk912-mm|rk-faultcam|tr-guide)(\s|$)/;
  function bubbleTextOnly(tb) {
    if (!tb) return '';
    try {
      var kids = tb.children || [];
      if (!kids.length) return cleanTxLines(tb.textContent);
      var out = '';
      for (var i = 0; i < kids.length; i++) {
        var k = kids[i];
        var cl = typeof k.className === 'string' ? k.className : '';
        if (SKIP_CAPS_CLS.test(cl)) continue;
        if (cl.indexOf('rk912') >= 0) continue;
        /* v945 (349번) — 초 단위 시각(rk918-ts)은 본문에서 빼고 «작은 회색 우하단»으로 따로 표시 */
        if (cl.indexOf('rk918-ts') >= 0) continue;
        if (k.getAttribute && (k.getAttribute('data-partner-cards') === '1' || k.getAttribute('data-rk912-mm') === '1')) continue;
        var tn = k.tagName ? String(k.tagName).toUpperCase() : '';
        if (tn === 'A' || tn === 'BUTTON' || tn === 'IMG' || tn === 'VIDEO' || tn === 'SVG') continue;
        var t = cleanTxLines(k.textContent || '');
        if (t) out += (out ? '\n' : '') + t;
      }
      return cleanTxLines(out);
    } catch (e) { return cleanTxLines(tb.textContent); }
  }

  function readCaps() {
    var live = '';
    var lp = id('livePrev');
    if (lp && !lp.hidden) { var lpt = id('livePrevText'); live = lpt ? cleanTx(lpt.textContent) : ''; }
    var lastU = '', lastA = '', uTs = '', aTs = '';
    var box = id('bubbles');
    if (box) {
      var rows = box.querySelectorAll(':scope > .tr-msg');
      for (var i = rows.length - 1; i >= 0; i--) {
        var r = rows[i];
        var isU = r.classList.contains('user'), isA = r.classList.contains('ai');
        if (!isU && !isA) continue;
        var tb = r.querySelector('.tr-bub:not(.tr-bub-photo)');
        var tx = tb ? bubbleTextOnly(tb) : '';
        if (!tx) continue;
        var tse = tb ? tb.querySelector('.rk918-ts') : null;
        var tst = tse ? cleanTx(tse.textContent) : '';
        if (isA && !lastA) { lastA = tx; aTs = tst; }
        else if (isU && !lastU) { lastU = tx; uTs = (live ? '' : tst); }
        if (lastA && lastU) break;
      }
    }
    var u = live || lastU;
    var a = lastA;
    if (u.length > 140) u = u.slice(0, 139) + '…';
    if (a.length > 360) a = a.slice(0, 359) + '…';
    return { u: u, a: a, uTs: uTs, aTs: aTs };
  }

  /* v945 (349번) — 자막 한 덩어리: 본문 + 초 단위 시각(작은 회색 우하단 · 11px #64748B)을 «분리»해 그린다 */
  function setCapContent(el, text, ts) {
    if (!el) return;
    var sig = String(text || '') + '\u0001' + String(ts || '');
    if (el.__rk945Sig === sig) return;
    el.__rk945Sig = sig;
    el.textContent = '';
    if (text) el.appendChild(document.createTextNode(text));
    if (ts) {
      var s = document.createElement('span');
      s.className = 'rk104-ts'; s.setAttribute('data-rk104-ts', '1'); s.textContent = ts;
      el.appendChild(s);
    }
  }

  /* v912 — 자막은 여러 줄 줄바꿈(nowrap 해제) → 글씨를 줄여 맞추지 않고 «톡방 기준» 크기 × 핀치 줌 배율 */
  var CAP_ZOOM = 1;
  function fitCap(el, maxPx) {
    if (!el) return;
    var z = (CAP_ZOOM && CAP_ZOOM >= 1) ? CAP_ZOOM : 1;
    el.style.setProperty('font-size', (Math.round(maxPx * z * 100) / 100) + 'px', 'important');
  }
  function fitCaps() {
    var narrow = (window.innerWidth || 412) <= 380;
    fitCap(R.cap1, narrow ? 13 : 13.5);
    fitCap(R.cap2, 16);   /* 톡방 말풍선 글씨 기준 16px */
  }
  function setCapZoom(z) {
    var n = Number(z) || 1;
    if (n < 1) n = 1; if (n > 2.6) n = 2.6;
    n = Math.round(n * 100) / 100;
    if (n === CAP_ZOOM) return CAP_ZOOM;
    CAP_ZOOM = n;
    S.lastFit = '';
    try { if (R.root) { R.root.style.setProperty('--rk912-cap-zoom', String(n)); R.root.classList.toggle('rk912-zoom', n > 1.12); } } catch (e0) {}
    try { applyCaps(); } catch (e1) {}
    return CAP_ZOOM;
  }
  function getCapZoom() { return CAP_ZOOM; }

  function applyCaps() {
    var c = readCaps();
    /* v899 — 기본 «나 말씀해 주세요» 빈 자막 제거: 실제 내가 한 말이 있을 때만 cap1 표시 */
    var u = c.u || '';
    var a = c.a || '듣고 있어요 · 편하게 말씀해 주세요';
    var uTs = c.uTs || '', aTs = c.aTs || '';
    if (u !== S.lastU || uTs !== S.lastUTs) {
      S.lastU = u; S.lastUTs = uTs;
      if (R.cap1) {
        setCapContent(R.cap1, u, uTs);
        R.cap1.hidden = !u;
      }
    }
    if (a !== S.lastA || aTs !== S.lastATs) {
      S.lastA = a; S.lastATs = aTs;
      setCapContent(R.cap2, a, aTs);
    }
    var sig = u.length + '|' + a.length + '|' + (window.innerWidth | 0);
    if (sig !== S.lastFit) { S.lastFit = sig; fitCaps(); }
  }

  function readEngine() {
    var mode = '';
    var ee = id('rk871Engine');
    if (ee) mode = ee.getAttribute('data-mode') || '';
    if (!mode) { try { if (window.__rk882Engine && window.__rk882Engine.mode) mode = window.__rk882Engine.mode; } catch (e) {} }
    if (!mode) {
      try {
        var j = JSON.parse(localStorage.getItem('rk882_engine_v1') || 'null');
        if (j && j.mode && j.at && (now() - j.at) < 10 * 60 * 1000) mode = j.mode;
      } catch (e2) {}
    }
    return mode === 'basic' ? 'basic' : 'fast';
  }

  function readTheme() {
    /* v941 (291 #260567) — 음성대화방은 «밤» 고정 테마에서도 항상 밝은 낮 화면 하나만 (검은 화면 0) */
    try { if (document.documentElement.classList.contains('rk941-on')) return 'day'; } catch (e941) {}
    var t = '';
    try { t = document.documentElement.getAttribute('data-rk846-theme') || ''; } catch (e) {}
    if (t !== 'day' && t !== 'night') {
      var h = new Date().getHours();
      t = (h >= 6 && h < 18) ? 'day' : 'night';
    }
    return t;
  }

  function work() {
    if (!S.on || !R.root) return;
    S.ticks++;
    var st = talkState();
    var vs = curVoiceState();
    if (vs !== S.lastState) {
      S.lastState = vs; R.root.setAttribute('data-state', vs);
      if (R.statusTx) R.statusTx.textContent = ST_TX[vs];
      if (R.ledbar) R.ledbar.setAttribute('aria-label', '레키 상태: ' + (vs === 'think' ? '생각 중' : (vs === 'speak' ? '답변 중' : '듣는 중')));
    }
    setHeroClip(vs);
    var eng = readEngine();
    if (eng !== S.lastEngine) {
      S.lastEngine = eng; R.root.setAttribute('data-engine', eng);
      if (R.engTx) R.engTx.textContent = eng === 'basic' ? '기본' : '고속';
    }
    var th = readTheme();
    if (th !== S.lastTheme) { S.lastTheme = th; R.root.setAttribute('data-theme', th); }

    /* v912 — 고속엔진 단계 라이트 불빛: 2단계(고속)=파랑 · 3단계(정밀 승격 data-rk856-tier="3")=빨강 */
    var tl = '2';
    try { if (String(document.documentElement.getAttribute('data-rk856-tier') || '') === '3') tl = '3'; } catch (eTl) {}
    if (R.engLight && R.engLight.getAttribute('data-lv') !== tl) {
      R.engLight.setAttribute('data-lv', tl);
      R.engLight.setAttribute('title', tl === '3' ? '고속엔진 3단계 — 정밀' : '고속엔진 2단계 — 고속');
    }

    syncMute();
    applyCaps();

    /* 타이머 */
    var el = Math.max(0, Math.floor((now() - S.startedAt) / 1000));
    var mm = Math.floor(el / 60), ss = el % 60;
    var tt = mm + ':' + (ss < 10 ? '0' : '') + ss;
    if (R.timer && R.timer.textContent !== tt) R.timer.textContent = tt;

    /* 자동 도구 모드 — 새 레키 답에 견적 금액이 오면 견적 패널로 (미리보기 훅) */
    if (S.stage === 'voice' && R.cap2) {
      var a = S.lastA || '';
      if (/(견인운임|총\s*견적|합계|요금은).{0,24}[\d,]+\s*원/.test(a) && S.autoKey !== a) {
        S.autoKey = a;
        openTool('quote');
      }
    }
  }

  function frame(ts) {
    if (!S.on) { S.rafOn = false; return; }
    S.rafOn = true;
    var t = ts / 1000;
    var vs = S.lastState || 'listen';
    var muted = R.root && R.root.getAttribute('data-muted') === '1';
    var amp = 0;
    if (vs === 'listen') {
      try {
        var rs = window.__talk && window.__talk.recState;
        if (rs && typeof rs === 'object' && typeof rs.level === 'number') amp = Math.min(1, Math.max(0, rs.level * 24));
      } catch (e) {}
    }
    var n = BARS.length, half = (n - 1) / 2;
    for (var i = 0; i < n; i++) {
      var f;
      if (vs === 'speak') f = 0.46 + 0.32 * Math.abs(Math.sin(t * 6.2 + i * 0.72)) + 0.22 * Math.abs(Math.sin(t * 9.7 + i * 1.31));
      else if (vs === 'think') f = 0.32 + 0.18 * Math.abs(Math.sin(t * 2.2 + i * 0.45));
      else f = 0.32 + 0.22 * Math.sin(t * 2.7 + i * 0.58) + 0.12 * Math.sin(t * 5.4 + i * 1.21) + amp * (0.5 + 0.4 * Math.sin(t * 11 + i * 0.9));
      var cw = 1 - Math.abs(i - half) / half * 0.38;
      f = Math.max(0.1, Math.min(1, f * cw + 0.05));
      if (muted) f = Math.min(f, 0.2);
      BARS[i].style.setProperty('transform', 'scaleY(' + f.toFixed(3) + ')', 'important');
    }
    requestAnimationFrame(frame);
  }
  function startLoop() {
    S.lastState = ''; S.lastEngine = ''; S.lastTheme = '';
    work();
    if (!S.rafOn) { S.rafOn = true; requestAnimationFrame(frame); }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     켜기/끄기 — #talkRoot.is-cont 일 때만 무대 표시
     ═════════════════════════════════════════════════════════════════════════ */
  function activeNow() {
    var tr = id('talkRoot');
    return !!(tr && tr.classList.contains('is-cont'));
  }
  function showStage() {
    if (S.on) return;
    S.on = true;
    S.startedAt = now();
    S.autoKey = '';
    S.lastU = ''; S.lastA = ''; S.lastUTs = ''; S.lastATs = ''; S.lastFit = '';
    document.documentElement.classList.add('rk104-on');
    R.root.hidden = false;
    R.root.setAttribute('aria-hidden', 'false');
    setStage('voice');
    startLoop();
    tryPlay(R.heroVid);
    /* v900 — 음성 무대 LIFO 1겹 등록: 하드웨어/브라우저 Back 1번 = 음성 화면 닫고 홈으로 */
    try {
      if (window.__talk && typeof window.__talk.voiceStackPush === 'function') {
        window.__talk.voiceStackPush(function () { try { endToHome('back'); } catch (eVs0) {} });
      }
    } catch (eVs1) {}
    try { window.__rk104Shown = { at: now(), n: (window.__rk104Shown && window.__rk104Shown.n ? window.__rk104Shown.n + 1 : 1) }; } catch (e) {}
  }
  function hideStage() {
    if (!S.on) return;
    S.on = false;
    document.documentElement.classList.remove('rk104-on');
    R.root.hidden = true;
    R.root.setAttribute('aria-hidden', 'true');
    S.stage = 'voice';
    R.root.setAttribute('data-stage', 'voice');
    if (R.panel) R.panel.setAttribute('aria-hidden', 'true');
    try { if (R.note) R.note.classList.remove('is-on'); } catch (e) {}
    try { if (S.heroVid || R.heroVid) { /* 영상은 계속 대기 */ } } catch (e2) {}
    /* v900 — 음성 무대 닫힘 = LIFO 1겹 철회 */
    try { if (window.__talk && typeof window.__talk.voiceStackRemove === 'function') window.__talk.voiceStackRemove(); } catch (eVs2) {}
  }
  function syncActive() {
    if (!R.root) return;
    var a = activeNow();
    if (a && !S.on) showStage();
    else if (!a && S.on) hideStage();
    if (a && S.on && !R.rafOn) startLoop();
  }

  function init() {
    build();
    /* #talkRoot class 변화 즉시 감지 */
    try {
      var tr = id('talkRoot');
      if (tr && typeof MutationObserver !== 'undefined' && !window.__rk104MO) {
        window.__rk104MO = new MutationObserver(function () { syncActive(); });
        window.__rk104MO.observe(tr, { attributes: true, attributeFilter: ['class'] });
      }
    } catch (e) {}
    setInterval(syncActive, 320);
    window.addEventListener('resize', function () {
      S.lastFit = '';
      if (S.on) { applyCaps(); }
    });
    syncActive();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ═══════════════════════════════════════════════════════════════════════════
     검증 API
     ═════════════════════════════════════════════════════════════════════════ */
  function RC(e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; }
  window.__rk104 = {
    ver: VER,
    openTool: openTool,
    closeTool: closeTool,
    showHistory: showHistory,
    setCapZoom: setCapZoom,
    capZoom: getCapZoom,
    bubbleTextOnly: bubbleTextOnly,
    end: function () { S.ends++; endToHome('api'); },
    state: function () {
      var root = R.root, st = talkState();
      var v = R.heroVid;
      var ih = window.innerHeight || 1;
      var dockH = R.dock ? R.dock.getBoundingClientRect().height : 0;
      var stageH = R.stage ? R.stage.getBoundingClientRect().height : 0;
      return {
        ver: VER, on: S.on, stage: S.stage, voice: S.lastState, engine: S.lastEngine, theme: S.lastTheme,
        muted: !!st.muted, continuous: !!st.continuous, rec: !!st.rec, speaking: !!st.speaking, thinking: !!st.thinking,
        timer: R.timer ? R.timer.textContent : '', cap1: R.cap1 ? R.cap1.textContent : '', cap2: R.cap2 ? R.cap2.textContent : '',
        capTs: { u: (R.cap1 && R.cap1.querySelector('.rk104-ts')) ? R.cap1.querySelector('.rk104-ts').textContent : '', a: (R.cap2 && R.cap2.querySelector('.rk104-ts')) ? R.cap2.querySelector('.rk104-ts').textContent : '' },
        cap1Font: R.cap1 ? getComputedStyle(R.cap1).fontSize : '', cap2Font: R.cap2 ? getComputedStyle(R.cap2).fontSize : '',
        capZoom: CAP_ZOOM, engLight: R.engLight ? R.engLight.getAttribute('data-lv') : '',
        topHidden: R.top ? (getComputedStyle(R.top).display === 'none') : null,
        stripK: R.stripK ? { text: R.stripK.textContent, disp: getComputedStyle(R.stripK).display, rect: RC(R.stripK) } : null,
        waveShown: R.wave ? (getComputedStyle(R.wave).display !== 'none') : null,
        vok: !!(R.hero && R.hero.classList.contains('is-vok')), vokTries: S.vokTries,
        heroClip: S.heroClip, heroClipKey: S.heroClipKey, heroSwitches: S.heroSwitches,
        video: v ? { ready: v.readyState, paused: v.paused, w: v.videoWidth, h: v.videoHeight, src: String(v.currentSrc || v.src || '').split('/').pop().split('?')[0], clip: v.getAttribute('data-clip') || '' } : null,
        heroFb: R.heroFb ? { src: String(R.heroFb.getAttribute('src') || ''), cur: String(R.heroFb.currentSrc || '').split('/').pop().split('?')[0], w: R.heroFb.naturalWidth } : null,
        heroMini: (function () { var mi = R.mini ? R.mini.querySelector('img') : null; return mi ? { src: String(mi.getAttribute('src') || ''), w: mi.naturalWidth } : null; })(),
        counts: { back: S.back, ends: S.ends, hist: S.hist, cams: S.cams, mutes: S.mutes, toolOpens: S.toolOpens, toolCloses: S.toolCloses, notes: S.notes, ticks: S.ticks },
        ih: ih, dockH: Math.round(dockH * 10) / 10, stageH: Math.round(stageH * 10) / 10,
        dockRatio: Math.round(dockH / ih * 1000) / 1000, stageRatio: Math.round(stageH / ih * 1000) / 1000,
        rects: {
          root: RC(root), stage: RC(R.stage), dock: RC(R.dock), top: RC(R.top), back: RC(R.back), status: RC(R.status),
          hist: RC(R.hist), mini: RC(R.mini), hero: RC(R.hero), halo: R.hero ? RC(R.hero.querySelector('.rk104-halo')) : null,
          cap1: RC(R.cap1), cap2: RC(R.cap2), panel: RC(R.panel), toVoice: RC(R.toVoice), wave: RC(R.wave), timerEl: RC(R.timer),
          cam: RC(R.cam), mute: RC(R.mute), end: RC(R.end), voice: RC(R.voice)
        },
        htmlOn: document.documentElement.classList.contains('rk104-on')
      };
    }
  };
})();
