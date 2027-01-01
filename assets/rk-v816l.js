/* ══════════════════════════════════════════════════════════════════════════════
   v816l — 32차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시·worker.js 배포 금지)
     ① 말로 다 한다 → 전면 레키 1:1 음성방 (#rk816lRoom)
        · 자유 이동 무대(center/bottom/left/right/hidden · transform 60fps)
        · 작은 유리 미리보기 카드(약 40%) → [크게 보기] 100% / [줄이기] / ×
     ② 말로 카메라 자동 열기 · 닫기 (레키 멘트 + 우측 자막)
        · "이거 뭔지 모르겠어 / 여기 봐 줘 / 부품·고장·타이어·서류 보여 줄게" → "카메라 열어 드릴게요 — 보여만 주세요!"
        · 사진 분석 완료 → 우측 자막 + "다 봤어요! 카메라 창 답답하니까 닫아 드릴게요~" → 카메라 닫고 무대 복귀
     ③ 만능 카메라 AR 개선: ① 메모 100% 폭 · 타임마크 분리(겹침 0px) ② 일반 사물도 우측 세로 자막
        ③ [자막 포함 전송] / [원본만 전송] 토글(실제 Canvas 저장·공유 데이터 반영)
     ④ 상단 ↻ 새로고침 → 캡슐 «↻ 새로고침»
     ⑤ 카메라·마이크·위치 권한 친절 안내 팝업 + 사용 설명서 권한 카드
     ⑥ 말로 제어: 큰글씨·스마트·다크·라이트·CCTV·실시간 뉴스·노래방·가입하기·견인요금계산기·
        만능 카메라·자동인식 카메라·권한 안내·사용설명서·피드백·전면 음성방 (worker command 수신 + 사용자 말 감지)
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816l) return;

  function $(s) { try { return document.querySelector(s); } catch (e) { return null; } }
  function $$(s) { try { return Array.prototype.slice.call(document.querySelectorAll(s)); } catch (e) { return []; } }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function rootEl() { return document.getElementById('talkRoot'); }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function log(key, val) { try { window['__rk816l' + key] = val; } catch (e) {} }

  /* ★ 사용자 말에서 읽는 '말로 제어' 액션 표 — worker(rk816lUiActionAsk) 와 같은 이름 */
  var UI_ACTIONS = [
    ['voice_room',  /(전면\s*음성방|음성방|말로\s*다\s*한다|1대1\s*음성|레키랑\s*말로|레키와\s*음성)/],
    ['bigfont',     /(큰글씨\s*모드|큰글씨로|큰글씨\s*(?:켜|바꿔|전환|해줘|보여)|가\+\s*큰글씨|큰\s*글씨\s*모드)/],
    ['smartmode',   /(스마트\s*모드|스마트로|일반\s*글씨|기본\s*글씨\s*모드)/],
    ['darkmode',    /(다크\s*모드|어두운\s*모드|다크로|밤\s*모드|어둡게)/],
    ['lightmode',   /(라이트\s*모드|밝은\s*모드|라이트로|화이트\s*모드|밝게\s*바꿔)/],
    ['cctv',        /(cctv|씨씨티비|씨씨티브이|도로\s*영상|고속도로\s*카메라)/i],
    ['livenews',    /(실시간\s*뉴스|뉴스\s*보여|kbs\s*뉴스|ytn|연합뉴스|티비\s*뉴스|tv\s*뉴스|실시간\s*티비)/i],
    ['karaoke',     /(노래방)/],
    ['signup',      /(가입하기|회원\s*가입|가입\s*화면|가입\s*열어|가입할래|등록하기)/],
    ['fee',         /(견인\s*요금\s*계산기|요금\s*계산기|계산기\s*(?:열어|켜|보여|틀어)|표준\s*요금\s*계산기)/],
    ['camera',      /(만능\s*카메라|만능\s*켜|만능\s*열어|카메라\s*열어|카메라\s*켜)/],
    ['docscan',     /(자동인식\s*카메라|자동\s*인식\s*카메라|문서\s*스캔\s*카메라)/],
    ['permission',  /(권한\s*안내|권한\s*팝업|권한\s*알려|권한\s*설정|마이크\s*권한|카메라\s*권한|위치\s*권한)/],
    ['manual',      /(사용\s*설명서|설명서|이용\s*설명서|앱\s*사용법|사용법\s*알려)/],
    ['feedback',    /(피드백|개선\s*문의|건의사항|불편\s*신고)/]
  ];
  function matchUiAction(text) {
    var s = clean(text).toLowerCase();
    if (!s) return '';
    for (var i = 0; i < UI_ACTIONS.length; i++) {
      if (UI_ACTIONS[i][1].test(s)) return UI_ACTIONS[i][0];
    }
    return '';
  }
  function matchWorkerCommand(cmd) {
    var c = clean(cmd);
    if (!c) return '';
    var table = { '큰글씨 모드': 'bigfont', '스마트 모드': 'smartmode', '다크 모드': 'darkmode', '라이트 모드': 'lightmode',
      'CCTV': 'cctv', '실시간 뉴스': 'livenews', '노래방': 'karaoke', '가입하기': 'signup', '견인요금계산기': 'fee',
      '만능 카메라': 'camera', '자동인식 카메라': 'docscan', '권한 안내': 'permission', '사용설명서': 'manual',
      '피드백': 'feedback', '전면 음성방': 'voice_room' };
    if (table[c]) return table[c];
    return matchUiAction(c);
  }
  var UI_REPLY = {
    bigfont: '네! 큰글씨 모드로 바꿨어요 — 글씨와 버튼을 크게 키웠어요.',
    smartmode: '네! 스마트 모드로 바꿨어요 — 기본 크기로 돌아왔어요.',
    darkmode: '네! 다크 모드로 바꿨어요 — 어두운 곳에서 눈이 편해요.',
    lightmode: '네! 밝은 라이트 모드로 바꿨어요.',
    cctv: '네! 도로 CCTV 화면을 열게요.',
    livenews: '네! 실시간 뉴스를 틀어 드릴게요.',
    karaoke: '네! 레키 노래방 무대를 열게요.',
    signup: '네! 가입하기 화면을 열게요.',
    fee: '네! 견인요금 계산기를 열게요.',
    camera: '네! 만능 카메라를 열게요 — 보여만 주세요!',
    docscan: '네! 자동인식 카메라를 열게요.',
    permission: '이 앱에 필요한 카메라·마이크·위치 권한을 안내해 드릴게요.',
    manual: '네! 사용 설명서를 열게요.',
    feedback: '네! 피드백·개선 문의 화면을 열게요.',
    voice_room: '네! 레키 1:1 음성방으로 들어갈게요.'
  };

  /* ══ ④ 상단 ↻ 새로고침 캡슐 «↻ 새로고침» ═══════════════════════════════════ */
  function syncRefreshBtn() {
    try {
      var b = document.getElementById('refreshBtn');
      if (!b) return;
      if (b.classList.contains('is-arm')) {
        /* talk-mode.js 가 «확인» 상태로 바꾼 것은 그대로 존중 */
        if (clean(b.textContent) !== '확인') b.textContent = '확인';
        return;
      }
      var tx = b.querySelector('.rk816l-rf-tx');
      if (!tx) {
        b.innerHTML = '<span class="rk816l-rf-ico" aria-hidden="true">↻</span><span class="rk816l-rf-tx">새로고침</span>';
        b.setAttribute('aria-label', '새로고침 — 최신 버전으로 다시 불러오기');
        b.setAttribute('title', '새로고침');
      }
    } catch (e) {}
  }

  /* ══ ① 전면 레키 1:1 음성방 ═══════════════════════════════════════════════ */
  var ROOM = null, EQBARS = [];
  var roomState = { open: false, pos: 'center', card: '', cardFull: false, cap: '', listening: false, autoSync: false, awayGraceUntil: 0 };
  var CARD_DEF = {
    map:   { ic: '🗺️', title: '경로 지도', art: 'assets/shorts/map.jpg', pos: 'bottom',
             tx: ['출발지 → 도착지 실시간 경로', '내 위치 기준 최단 경로 · 교통 반영', '지도를 크게 보시려면 [크게 보기]를 눌러 주세요'] },
    cctv:  { ic: '📹', title: '도로 CCTV', art: 'assets/shorts/road.jpg', pos: 'bottom',
             tx: ['● LIVE 고속도로 실시간 영상', '죽전·동탄·안산 방면 · 6분할', 'CCTV를 크게 보시려면 [크게 보기]'] },
    doc:   { ic: '📄', title: '구난동의서', art: 'assets/shorts/docs.jpg', pos: 'right',
             tx: ['현장 동의 녹음 · 서명 · 차량·금액 자동 기입', '표준요금표 세트 3장 중 1장', '문서를 크게 보시려면 [크게 보기]'] },
    quote: { ic: '🧾', title: '견인요금 견적', art: 'assets/shorts/fee.jpg', pos: 'left',
             tx: ['1구간 기본요금 · 12km 기준 견적', '부가세 포함 · 야간/휴일 자동 할증', '견적 전체 내역은 [크게 보기]'] }
  };
  function mixColor(a, b, t) {
    var r = Math.round(a[0] + (b[0] - a[0]) * t), g = Math.round(a[1] + (b[1] - a[1]) * t), bl = Math.round(a[2] + (b[2] - a[2]) * t);
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  function buildRoom() {
    if (ROOM && ROOM.parentNode) return ROOM;
    var d = document.createElement('div');
    d.id = 'rk816lRoom'; d.className = 'rk816l-room'; d.setAttribute('data-pos', 'center'); d.setAttribute('data-card', 'none');
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '레키 1:1 음성방');
    var bars = '', N = 33;
    for (var i = 0; i < N; i++) {
      var t = i / (N - 1);
      var c1, c2;
      if (t < 0.34) { c1 = mixColor([59, 130, 246], [56, 189, 248], t / 0.34); c2 = mixColor([37, 99, 235], [14, 165, 233], t / 0.34); }
      else if (t < 0.62) { c1 = mixColor([56, 189, 248], [147, 197, 253], (t - 0.34) / 0.28); c2 = mixColor([14, 165, 233], [96, 165, 250], (t - 0.34) / 0.28); }
      else { c1 = mixColor([147, 197, 253], [251, 191, 36], (t - 0.62) / 0.38); c2 = mixColor([96, 165, 250], [245, 158, 11], (t - 0.62) / 0.38); }
      var dd = (1.25 + ((i * 7) % 11) * 0.12).toFixed(2) + 's';
      var dl = (-(i * 0.09 + ((i * 5) % 9) * 0.11)).toFixed(2) + 's';
      var h0 = (0.22 + (i % 5) * 0.05).toFixed(2), h1 = (0.72 + ((i * 3) % 7) * 0.05).toFixed(2);
      bars += '<i style="--d:' + dd + ';--dl:' + dl + ';--h0:' + h0 + ';--h1:' + h1 + ';background:linear-gradient(180deg,' + c1 + ' 0%,' + c2 + ' 100%)"></i>';
    }
    d.innerHTML = ''
      + '<div class="rk816l-sky" aria-hidden="true"><i></i><i></i><i></i></div>'
      + '<div class="rk816l-card" id="rk816lCard" hidden>'
      +   '<div class="rk816l-card-hd"><span class="rk816l-card-ic" id="rk816lCardIc" aria-hidden="true">🗺️</span>'
      +     '<b id="rk816lCardTitle">경로 지도</b>'
      +     '<span class="rk816l-card-ctl">'
      +       '<button type="button" class="rk816l-cbtn" id="rk816lCardBig">⤢ 크게 보기</button>'
      +       '<button type="button" class="rk816l-cbtn is-off" id="rk816lCardSmall">⤡ 줄이기</button>'
      +       '<button type="button" class="rk816l-cx" id="rk816lCardX" aria-label="카드 닫기">✕</button>'
      +     '</span></div>'
      +   '<div class="rk816l-card-body">'
      +     '<div class="rk816l-card-art" id="rk816lCardArt" role="img" aria-label="미리보기"></div>'
      +     '<div class="rk816l-card-tx" id="rk816lCardTx"></div>'
      +   '</div>'
      + '</div>'
      + '<div class="rk816l-stage" id="rk816lStage">'
      +   '<div class="rk816l-rekki"><span class="rk816l-glow" aria-hidden="true"></span>'
      +     '<img id="rk816lRekkiImg" src="assets/rekki-mascot/rekki_hair_official.webp" alt="레키" draggable="false" decoding="async"></div>'
      +   '<div class="rk816l-eq" id="rk816lEq" aria-hidden="true">' + bars + '</div>'
      + '</div>'
      + '<div class="rk816l-cap" id="rk816lCap" role="status" aria-live="polite" hidden></div>'
      + '<button type="button" class="rk816l-end" id="rk816lRoomEnd" aria-label="음성방 종료 — 말로 다 한다 끄기">'
      +   '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
      +     '<path fill="#fff" d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08c-.18-.17-.29-.42-.29-.7 0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85-.33-.16-.56-.5-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z"/>'
      +   '</svg>'
      + '</button>';
    document.body.appendChild(d);
    ROOM = d;
    EQBARS = $$('#rk816lEq i');
    var endB = document.getElementById('rk816lRoomEnd');
    if (endB) endB.addEventListener('click', function (e) { e.preventDefault(); roomEnd(); });
    var bigB = document.getElementById('rk816lCardBig');
    if (bigB) bigB.addEventListener('click', function (e) { e.preventDefault(); rk816lCardBig(); });
    var smB = document.getElementById('rk816lCardSmall');
    if (smB) smB.addEventListener('click', function (e) { e.preventDefault(); rk816lCardSmall(); });
    var xB = document.getElementById('rk816lCardX');
    if (xB) xB.addEventListener('click', function (e) { e.preventDefault(); rk816lCardClose(); });
    return ROOM;
  }
  function roomSetPos(pos) {
    if (!ROOM) return;
    roomState.pos = pos;
    ROOM.setAttribute('data-pos', pos);
  }
  function setRoomCap(title, lines, opts) {
    opts = opts || {};
    if (!ROOM) buildRoom();
    var cap = document.getElementById('rk816lCap');
    if (!cap) return;
    var arr = (lines || []).map(clean).filter(Boolean);
    if (!arr.length && !title) { cap.hidden = true; cap.innerHTML = ''; roomState.cap = ''; return; }
    var h = '<b><i aria-hidden="true"></i>' + escapeHtml(title || '레키') + '</b>';
    h += arr.map(function (x) { return '<span>' + escapeHtml(x) + '</span>'; }).join('');
    cap.innerHTML = h;
    cap.hidden = false;
    cap.classList.remove('is-on'); void cap.offsetWidth; cap.classList.add('is-on');
    roomState.cap = clean((title || '') + ' ' + arr.join(' '));
    log('Cap', { title: title || '레키', lines: arr.slice(), at: now() });
  }
  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; });
  }
  function roomOpen(reason) {
    buildRoom();
    if (!ROOM) return false;
    roomState.open = true;
    roomState.autoSync = (reason === 'continuous' || reason === 'button');
    ROOM.classList.add('is-on');
    ROOM.classList.remove('is-away');
    roomSetPos('center');
    roomState.card = ''; roomState.cardFull = false;
    ROOM.setAttribute('data-card', 'none');
    var card = document.getElementById('rk816lCard'); if (card) { card.hidden = true; card.classList.remove('is-full'); }
    log('RoomState', { open: true, reason: reason || '', at: now() });
    return true;
  }
  function roomClose() {
    if (!ROOM) return false;
    roomState.open = false; roomState.card = ''; roomState.cardFull = false;
    ROOM.classList.remove('is-on', 'is-away', 'is-speaking', 'is-listening');
    log('RoomState', { open: false, at: now() });
    return true;
  }
  function roomSetAway(on) { if (ROOM) ROOM.classList.toggle('is-away', !!on); }
  function roomEnd() {
    try { var t = T(); if (t && typeof t.stopRec === 'function') t.stopRec('cancel'); } catch (e0) {}
    try { var t2 = T(); if (t2 && typeof t2.setContinuous === 'function') t2.setContinuous(false); } catch (e1) {}
    try { var t3 = T(); if (t3 && t3.state) t3.state.continuous = false; } catch (e2) {}
    try { var cb = document.getElementById('contBtn'); if (cb) { cb.classList.remove('on'); cb.setAttribute('aria-pressed', 'false'); var cl = document.getElementById('contLabel'); if (cl) cl.textContent = '말로 다 한다'; } } catch (e3) {}
    roomClose();
    log('RoomEnd', { at: now() });
    return true;
  }
  function rk816lCardShow(kind) {
    kind = (kind || '').toLowerCase();
    if (!CARD_DEF[kind]) return false;
    buildRoom();
    var def = CARD_DEF[kind];
    roomState.card = kind; roomState.cardFull = false;
    ROOM.setAttribute('data-card', kind);
    var card = document.getElementById('rk816lCard');
    if (!card) return false;
    card.hidden = false; card.classList.remove('is-full');
    var ic = document.getElementById('rk816lCardIc'); if (ic) ic.textContent = def.ic;
    var tt = document.getElementById('rk816lCardTitle'); if (tt) tt.textContent = def.title;
    var art = document.getElementById('rk816lCardArt');
    if (art) { art.style.backgroundImage = 'url("' + def.art + '")'; art.setAttribute('aria-label', def.title + ' 미리보기'); }
    var tx = document.getElementById('rk816lCardTx');
    if (tx) tx.innerHTML = def.tx.map(function (x) { return '<span>' + escapeHtml(x) + '</span>'; }).join('');
    var big = document.getElementById('rk816lCardBig'); if (big) big.classList.remove('is-off');
    var sm = document.getElementById('rk816lCardSmall'); if (sm) sm.classList.add('is-off');
    roomSetPos(def.pos);
    log('Card', { kind: kind, full: false, pos: def.pos, ratio: 'small', at: now() });
    return true;
  }
  function rk816lCardBig() {
    if (!ROOM || !roomState.card) return false;
    var card = document.getElementById('rk816lCard');
    if (!card) return false;
    card.classList.add('is-full');
    roomState.cardFull = true;
    roomSetPos('hidden');
    var big = document.getElementById('rk816lCardBig'); if (big) big.classList.add('is-off');
    var sm = document.getElementById('rk816lCardSmall'); if (sm) sm.classList.remove('is-off');
    log('Card', { kind: roomState.card, full: true, pos: 'hidden', ratio: 'full', at: now() });
    return true;
  }
  function rk816lCardSmall() {
    if (!ROOM || !roomState.card) return false;
    var card = document.getElementById('rk816lCard');
    if (!card) return false;
    card.classList.remove('is-full');
    roomState.cardFull = false;
    var def = CARD_DEF[roomState.card];
    roomSetPos(def ? def.pos : 'center');
    var big = document.getElementById('rk816lCardBig'); if (big) big.classList.remove('is-off');
    var sm = document.getElementById('rk816lCardSmall'); if (sm) sm.classList.add('is-off');
    log('Card', { kind: roomState.card, full: false, pos: roomState.pos, ratio: 'small', at: now() });
    return true;
  }
  function rk816lCardClose() {
    if (!ROOM) return false;
    var card = document.getElementById('rk816lCard');
    if (card) { card.hidden = true; card.classList.remove('is-full'); }
    roomState.card = ''; roomState.cardFull = false;
    ROOM.setAttribute('data-card', 'none');
    roomSetPos('center');
    log('Card', { kind: '', full: false, pos: 'center', ratio: 'none', at: now() });
    return true;
  }

  /* ══ ② 말로 카메라 자동 열기 · 닫기 ═══════════════════════════════════════ */
  var CAM_OPEN_MSG = '카메라 열어 드릴게요 — 보여만 주세요!';
  var CAM_CLOSE_MSG = '다 봤어요! 카메라 창 답답하니까 닫아 드릴게요~';
  var camAuto = { openAt: 0, closeAt: 0, openMsg: '', closeMsg: '', analysisShown: false, lines: [] };
  function speakLine(text, lines) {
    try { log('Speech', { text: text, at: now() }); } catch (e0) {}
    try {
      var t = T();
      if (t && typeof t.speak === 'function') t.speak(text, { noSub: true });
    } catch (e1) {}
    setRoomCap('레키', lines && lines.length ? lines : [text]);
    try {
      if (ROOM && ROOM.classList.contains('is-on')) {
        ROOM.classList.add('is-speaking');
        setTimeout(function () { try { ROOM.classList.remove('is-speaking'); } catch (e2) {} }, Math.min(4200, 900 + text.length * 62));
      }
    } catch (e3) {}
  }
  function matchCamTrigger(text) {
    var s = clean(text).replace(/[.!?~ㅋㅎ]+$/g, '');
    if (!s || s.length > 140) return false;
    if (/(카메라|만능|사진\s*분석|사진\s*판독)/.test(s)) return false;   /* 명시적 카메라 명령은 기존 경로 */
    if (/(이거\s*뭔지|이게\s*뭐지|이게\s*뭐야|이거\s*뭐야|뭔지\s*모르겠|뭐지\s*이게|여기\s*봐\s*줘|여기\s*좀\s*봐|이거\s*좀\s*봐\s*줘|이거\s*봐\s*줘)/.test(s)) return true;
    if (/(부품|고장|타이어|펑크|배터리|밧데리|번호판|차종|서류|문서|경고등|엔진|오일|누유|찍찍|흠집|스크래치)/.test(s)
        && /(보여\s*줄게|보여줄게|보여\s*줘|보여줘|찍어\s*봐|봐\s*줘|봐줘|좀\s*봐|확인해\s*줘|확인해줘|이상해|같애|같아|인가|맞나|맞아|터졌|나갔|새고|떨어졌|어때)/.test(s)) return true;
    if (/(보여만\s*주세요|보여만\s*줘|사진으로\s*봐\s*줘|사진으로\s*보여)/.test(s)) return true;
    return false;
  }
  function cameraAutoOpen(reason) {
    try {
      if (window.__talkCam && typeof window.__talkCam.isOpen === 'function' && window.__talkCam.isOpen()) return false;
    } catch (e0) {}
    camAuto.openAt = now(); camAuto.openMsg = CAM_OPEN_MSG; camAuto.analysisShown = false; camAuto.lines = [];
    roomState.awayGraceUntil = now() + 1600;
    speakLine(CAM_OPEN_MSG, ['카메라 열어 드릴게요 —', '보여만 주세요!']);
    log('CamAuto', Object.assign({}, camAuto, { phase: 'opening', reason: reason || '' }));
    setTimeout(function () {
      try {
        if (window.__talkCam && typeof window.__talkCam.open === 'function') {
          window.__talkCam.open('보여만 주세요 — 무엇인지 레키가 바로 봐 드릴게요');
          /* 카메라가 실제로 열린 뒤에 레키 무대를 카메라 뒤로 숨긴다(멘트 자막이 보일 틈을 준다) */
          if (roomState.open) roomSetAway(true);
          log('CamAuto', Object.assign({}, camAuto, { phase: 'opened', open: !!(window.__talkCam.isOpen && window.__talkCam.isOpen()) }));
        }
      } catch (e1) {}
    }, 420);
    return true;
  }
  function photoLayoutMemo() {
    try {
      var el = document.getElementById('photoAr');
      if (!el) return null;
      var img = document.getElementById('photoArImg');
      var stg = el.querySelector('.tr-par-stage');
      var nw = (img && img.naturalWidth) || 0, nh = (img && img.naturalHeight) || 0;
      var sr = stg ? stg.getBoundingClientRect() : null;
      var vw = (sr && sr.width) || el.clientWidth || window.innerWidth, vh = (sr && sr.height) || 300;
      var stampDisp = 56;
      if (nw > 0 && nh > 0) {
        var f1 = Math.max(15, Math.round(nw * 0.027)), f2 = Math.max(12, Math.round(nw * 0.020));
        var pad = Math.round(nw * 0.022), gap = Math.round(f1 * 0.3);
        var panelH = Math.round(f1 + f2 + gap + pad * 1.5) + pad;   /* burnStamp 와 같은 식(패널 + 아래 여백) */
        var sc = Math.max(vw / nw, vh / nh);
        stampDisp = Math.ceil(panelH * sc) + 2;
      }
      el.style.setProperty('--rk816l-stamp-h', stampDisp + 'px');
      var memo = el.querySelector('#photoArMemoWrap');
      var mr = memo ? memo.getBoundingClientRect() : null;
      var stgBottom = sr ? sr.bottom : 0;
      var memoBottomToStage = mr ? (stgBottom - mr.bottom) : null;
      var out = {
        stampH: stampDisp, stageBottom: Math.round(stgBottom),
        memoTop: mr ? Math.round(mr.top) : null, memoBottom: mr ? Math.round(mr.bottom) : null,
        memoL: mr ? Math.round(mr.left) : null, memoR: mr ? Math.round(mr.right) : null,
        memoTouchStage: memoBottomToStage == null ? null : Math.round(memoBottomToStage),
        overlapPx: memoBottomToStage == null ? null : Math.max(0, Math.round(stampDisp - memoBottomToStage)),
        widthPct: mr && vw ? Math.round((mr.width / vw) * 1000) / 10 : null, stageW: Math.round(vw), at: now()
      };
      log('PhotoMemo', out);
      return out;
    } catch (e) { return null; }
  }
  function showRightCaption() {
    try {
      var el = document.getElementById('photoAr');
      if (!el) return false;
      var cap = el.querySelector('#photoArCap');
      if (!cap) return false;
      el.classList.add('rk816l-rdone');
      cap.hidden = false; cap.classList.remove('is-off');
      try { var t = T(); if (t && typeof t.photoArLayout === 'function') t.photoArLayout(); } catch (e0) {}
      setTimeout(function () {
        try {
          var el2 = document.getElementById('photoAr'); var c2 = el2 ? el2.querySelector('#photoArCap') : null;
          if (c2 && el2.classList.contains('rk816l-rdone') && !window.__rk816lCapUserOff) {
            c2.hidden = false; c2.classList.remove('is-off');
            var t2 = T(); if (t2 && typeof t2.photoArLayout === 'function') t2.photoArLayout();
          }
        } catch (e1) {}
      }, 140);
      photoLayoutMemo();
      return true;
    } catch (e) { return false; }
  }
  function ensureSendToggle() {
    try {
      var el = document.getElementById('photoAr');
      if (!el || document.getElementById('rk816lSendToggle')) return;
      var box = document.createElement('div');
      box.id = 'rk816lSendToggle'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '전송 · 저장 방식 선택');
      box.innerHTML = '<button type="button" id="rk816lSendCap" class="is-on" aria-pressed="true">자막 포함 전송</button>'
        + '<button type="button" id="rk816lSendOrig" aria-pressed="false">원본만 전송</button>';
      el.appendChild(box);
      box.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('button') : null;
        if (!b) return;
        e.preventDefault();
        sendModeSet(b.id === 'rk816lSendOrig' ? 'orig' : 'caption', true);
      });
    } catch (e) {}
  }
  var sendMode = 'caption';   /* default: 자막 포함 전송 */
  function sendModeSet(mode, byUser) {
    sendMode = (mode === 'orig') ? 'orig' : 'caption';
    try { localStorage.setItem('rk816l_send_mode_v1', sendMode); } catch (e0) {}
    var bc = document.getElementById('rk816lSendCap'), bo = document.getElementById('rk816lSendOrig');
    if (bc) { bc.classList.toggle('is-on', sendMode === 'caption'); bc.setAttribute('aria-pressed', sendMode === 'caption' ? 'true' : 'false'); }
    if (bo) { bo.classList.toggle('is-on', sendMode === 'orig'); bo.setAttribute('aria-pressed', sendMode === 'orig' ? 'true' : 'false'); }
    log('SendMode', { mode: sendMode, byUser: !!byUser, at: now() });
    return sendMode;
  }
  function currentPaMode() { try { return (window.__photoAr && window.__photoAr.paMode) || 'orig'; } catch (e) { return 'orig'; } }
  function clickPaMode(m) {
    try {
      var b = document.querySelector('#photoAr [data-pa-mode="' + m + '"]');
      if (b && !b.classList.contains('is-on')) b.click();
    } catch (e) {}
  }
  function onPhotoArCaptureClick(e) {
    try {
      var t = e.target;
      if (!t || !t.closest) return;
      var isSave = !!t.closest('#photoArSave'), isShare = !!t.closest('#photoArShare');
      if (isSave || isShare) {
        /* 실제 Canvas 저장/공유 데이터에 선택 반영: 자막 포함 = 전체 요약(자막) 모드 · 원본만 = orig 모드 */
        var want = sendMode === 'caption' ? 'summary' : 'orig';
        if (currentPaMode() !== want) clickPaMode(want);
        log('SendPrepare', { mode: sendMode, paMode: want, kind: isShare ? 'share' : 'save', at: now() });
        /* 저장/공유 직후 화면은 원래 우측 자막 보기로 되돌린다(데이터는 이미 선택 반영 완료) */
        setTimeout(function () {
          try {
            if (currentPaMode() !== 'orig') clickPaMode('orig');
            var el = document.getElementById('photoAr');
            if (el && el.classList.contains('rk816l-rdone')) { window.__rk816lCapUserOff = false; showRightCaption(); }
          } catch (e2) {}
        }, 900);
        return;
      }
      if (t.closest('#photoArAnaTab')) {
        /* 사용자가 분석 탭으로 직접 숨긴 경우엔 강제로 다시 띄우지 않는다 */
        var cap = document.querySelector('#photoArCap');
        setTimeout(function () { window.__rk816lCapUserOff = !!(cap && cap.hidden); }, 40);
        return;
      }
      if (t.closest('[data-pa-mode]')) {
        /* 사용자가 모드를 직접 고르면 우측 세로 자막은 유지(원본만 제외) */
        setTimeout(function () {
          var el = document.getElementById('photoAr');
          if (!el) return;
          var m = currentPaMode();
          if (m !== 'orig') { window.__rk816lCapUserOff = true; }   /* 오버레이가 자막 역할 */
          else if (el.classList.contains('rk816l-rdone')) { window.__rk816lCapUserOff = false; showRightCaption(); }
        }, 60);
      }
    } catch (e) {}
  }
  function photoArAfterAnalysis(res) {
    try {
      var el = document.getElementById('photoAr');
      if (!el) return;
      camAuto.analysisShown = true;
      window.__rk816lCapUserOff = false;
      ensureSendToggle();
      var lines = [];
      try { var t = T(); if (t && typeof t.photoArLines === 'function') lines = t.photoArLines(res) || []; } catch (e0) {}
      lines = lines.map(function (x) { return clean(x); }).filter(Boolean);
      if (!lines.length && res) {
        var sum = clean(res.summary || res.headline || '');
        if (sum) lines = [sum.slice(0, 120)];
      }
      if (!lines.length) lines = ['사진을 다 봤어요. 특별한 이상은 보이지 않아요.'];
      camAuto.lines = lines.slice(0, 6);
      showRightCaption();
      var head = lines[0].slice(0, 90);
      speakLine(head + ' — ' + CAM_CLOSE_MSG, lines.slice(0, 4).concat([CAM_CLOSE_MSG]));
      log('CamAuto', Object.assign({}, camAuto, { phase: 'analyzed', lines: camAuto.lines.slice() }));
      /* 닫는 멘트 뒤 카메라 창을 부드럽게 닫고 레키 무대로 복귀 */
      var closeMs = (Number(window.__rk816lAutoCloseMs) > 0) ? Number(window.__rk816lAutoCloseMs) : 2600;
      clearTimeout(photoArAfterAnalysis._t);
      photoArAfterAnalysis._t = setTimeout(function () { cameraAutoClose('analyzed'); }, closeMs);
    } catch (e) {}
  }
  function cameraAutoClose(reason) {
    try {
      camAuto.closeAt = now(); camAuto.closeMsg = CAM_CLOSE_MSG;
      var t = T();
      try { if (t && typeof t.closePhotoAr === 'function') t.closePhotoAr(false); } catch (e0) {}
      try { if (window.__talkCam && typeof window.__talkCam.close === 'function') window.__talkCam.close(); } catch (e1) {}
      /* 레키 무대로 복귀 */
      if (roomState.open) {
        roomSetAway(false); roomSetPos('center');
        setRoomCap('레키', ['다 봤어요!', '카메라 창 답답하니까 닫아 드릴게요~']);
      }
      log('CamAuto', Object.assign({}, camAuto, { phase: 'closed', reason: reason || '', camOpen: !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()), photoOpen: !!document.getElementById('photoAr') && !document.getElementById('photoAr').hidden }));
    } catch (e) {}
  }

  /* ══ ⑤ 권한 친절 안내 팝업 (카메라 · 마이크 · 위치) ═══════════════════════ */
  /* v930(256번) — 권한 팝업 이모지(🎙️ 🔒 →) 제거: 밝은 라인 SVG 아이콘으로 */
  var PERM_SVG = {
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.4 8.9A2.5 2.5 0 0 1 5.9 6.4h2.2l1.2-1.9h5.4l1.2 1.9h2.2a2.5 2.5 0 0 1 2.5 2.5v8A2.5 2.5 0 0 1 18.1 19.4H5.9a2.5 2.5 0 0 1-2.5-2.5z"/><circle cx="12" cy="12.7" r="3.4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0"/><path d="M12 18v3M8.5 21h7"/></svg>',
    location: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5 5 6.3v5.2c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6.3z"/><path d="m9 12 2.2 2.2L15.2 10"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.6"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5"/></svg>'
  };
  var PERM = {
    camera: { ico: 'camera', title: '카메라 권한이 필요해요', sub: '사진 판독 · 차량 촬영 · 현장 기록에 써요',
      why: '레키가 <b>사진 판독</b>(번호판·부품·서류)을 찍어서 바로 읽어 드리기 위해 폰 카메라를 써요. 사진은 요청할 때만 찍고, 찍은 사진은 내 폰 안에만 있어요.',
      kinds: ['camera'] },
    mic: { ico: 'mic', title: '마이크 권한이 필요해요', sub: '레키가 말을 들으려면 마이크만 허용해 주세요.\n카메라와 위치는 필요할 때 따로 여쭤볼게요.',
      why: '말로 레키에게 <b>질문하고 앱을 조종</b>하려면 마이크가 필요해요. 듣는 동안에만 마이크를 쓰고, 레키가 대답할 때는 꺼져요.',
      kinds: ['mic'] },
    location: { ico: 'location', title: '위치를 허용할까요?', sub: '내 주변 CCTV 보기 · 출발지 넣고 요금 보기에 써요',
      why: '위치는 <b>내 주변 CCTV를 찾고, 지금 계신 곳을 출발지로 넣어 가는 길·거리·요금을 볼 때</b>만 확인해요. <b>거부해도 괜찮아요.</b> 출발지 주소를 직접 넣으면 요금과 가는 길을 그대로 볼 수 있고, CCTV는 지역 이름으로 찾을 수 있어요.',
      kinds: ['location'] },
    all: { ico: 'shield', title: '렉카연대 24시에 필요한 권한', sub: '카메라 · 마이크 · 위치 3가지만 허용하면 다 돼요',
      why: '이 앱은 <b>사진 판독(카메라)</b> · <b>말로 대화(마이크)</b> · <b>내 주변 CCTV·경로(위치)</b>를 쓰기 위해 이 3가지 권한만 사용해요. 나머지 권한은 쓰지 않아요.',
      kinds: ['camera', 'mic', 'location'] }
  };
  async function permState(name) {
    try {
      if (name === 'camera' && navigator.permissions && navigator.permissions.query) {
        try { var r = await navigator.permissions.query({ name: 'camera' }); return r.state; } catch (e0) {}
      }
      if (name === 'mic' && navigator.permissions && navigator.permissions.query) {
        try { var r2 = await navigator.permissions.query({ name: 'microphone' }); return r2.state; } catch (e1) {}
      }
      if (name === 'location' && navigator.permissions && navigator.permissions.query) {
        try { var r3 = await navigator.permissions.query({ name: 'geolocation' }); return r3.state; } catch (e2) {}
      }
    } catch (e) {}
    return 'prompt';
  }
  var permEl = null;
  function buildPerm() {
    if (permEl && permEl.parentNode) return permEl;
    var d = document.createElement('div');
    d.id = 'rk816lPerm'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '권한 안내');
    d.innerHTML = '<div class="rkp-veil" data-rkp-close="1"></div>'
      + '<div class="rkp-card">'
      +   '<div class="rkp-ico" id="rkpIco" aria-hidden="true"></div>'
      +   '<h2 id="rkpTitle">카메라 권한이 필요해요</h2>'
      +   '<p class="rkp-sub" id="rkpSub"></p>'
      +   '<p class="rkp-why" id="rkpWhy"></p>'
      +   '<div class="rkp-kinds" id="rkpKinds"></div>'
      +   '<ol>'
      +     '<li>크롬 주소창 왼쪽 <b><i class="rkp-lockic" aria-hidden="true">' + PERM_SVG.lock + '</i>자물쇠</b>(또는 ⓘ)를 눌러 주세요.</li>'
      +     '<li id="rkpStep2"><b>[권한]</b>에서 카메라 · 마이크 · 위치를 <b>[허용]</b>으로 바꿔 주세요.</li>'
      +     '<li>아래 <b>[지금 허용하기]</b>를 누르면 한 번에 확인해 드려요.</li>'
      +   '</ol>'
      +   '<div class="rkp-btns"><button type="button" class="rkp-go" id="rk816lPermGo">지금 허용하기</button>'
      +   '<button type="button" class="rkp-later" id="rk816lPermLater">나중에</button></div>'
      +   '<p class="rkp-note" id="rkpNote">한 번 허용하면 다음부터는 묻지 않고 바로 열려요 · 거부했다면 주소창 자물쇠 › 권한 › 허용</p>'
      + '</div>';
    document.body.appendChild(d);
    permEl = d;
    d.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('[data-rkp-close]') || t.closest('#rk816lPermLater')) { e.preventDefault(); if (t.closest('#rk816lPermLater')) markPermLater(permKind); hidePerm(); return; }
      if (t.closest('#rk816lPermGo')) { e.preventDefault(); permRequest(); return; }
    });
    return d;
  }
  var permKind = 'all';
  function showPerm(kind, opts) {
    opts = opts || {};
    kind = PERM[kind] ? kind : 'all';
    permKind = kind;
    buildPerm();
    var P = PERM[kind];
    var set = function (id, txt) { var e = document.getElementById(id); if (e) e.textContent = txt; };
    var _icoEl = document.getElementById('rkpIco'); if (_icoEl) _icoEl.innerHTML = PERM_SVG[P.ico] || PERM_SVG.mic;
    set('rkpTitle', P.title); set('rkpSub', P.sub);
    /* v860 2b — 마이크 팝업 2번 줄도 «마이크만» 일관(카메라·위치 문구 잔존 0) */
    try {
      var _st2 = document.getElementById('rkpStep2');
      if (_st2) {
        var _one = { camera: '카메라만', mic: '마이크만', location: '위치만' };
        _st2.innerHTML = (kind === 'all') ? '<b>[권한]</b>에서 카메라 · 마이크 · 위치를 <b>[허용]</b>으로 바꿔 주세요.' : ('<b>[권한]</b>에서 <b>' + _one[kind] + '</b> <b>[허용]</b>으로 바꿔 주세요.');
      }
    } catch (eSt2) {}
    try { var _subEl = document.getElementById('rkpSub'); if (_subEl) _subEl.style.whiteSpace = (kind === 'mic') ? 'pre-line' : ''; } catch (eSub0) {}
    var why = document.getElementById('rkpWhy'); if (why) why.innerHTML = P.why;
    var kinds = document.getElementById('rkpKinds');
    if (kinds) {
      var lab = { camera: '<i class="rkp-kic" aria-hidden="true">' + PERM_SVG.camera + '</i>카메라', mic: '<i class="rkp-kic" aria-hidden="true">' + PERM_SVG.mic + '</i>마이크', location: '<i class="rkp-kic" aria-hidden="true">' + PERM_SVG.location + '</i>위치' };
      var _ks = (kind === 'all') ? ['camera', 'mic', 'location'] : P.kinds;
      kinds.innerHTML = _ks.map(function (k) {
        var need = P.kinds.indexOf(k) >= 0;
        return '<span class="rkp-kind ' + (need ? 'is-need' : '') + '">' + lab[k] + '</span>';
      }).join('');
    }
    var note = document.getElementById('rkpNote');
    if (note) note.textContent = kind === 'location' ? '거부해도 주소 직접 입력으로 계속할 수 있어요 · 나중에 허용하려면 주소창 자물쇠 › 권한 › 위치 허용' : '한 번 허용하면 다음부터는 묻지 않고 바로 열려요 · 거부했다면 주소창 자물쇠 › 권한 › 허용';
    var laterBtn = document.getElementById('rk816lPermLater'); if (laterBtn) laterBtn.textContent = kind === 'location' ? '주소 직접 넣을게요' : '나중에';
    permEl.classList.add('is-on');
    log('Perm', { kind: kind, shown: true, reason: opts.reason || '', at: now() });
    return true;
  }
  function hidePerm() {
    if (permEl) permEl.classList.remove('is-on');
    log('PermShown', { kind: permKind, shown: false, at: now() });
  }
  /* ── v922 (168⑤) — 음성방 마이크 안내에서 «나중에» 를 누르면 그 뒤로는 같은 안내를 다시 띄우지 않는다 ──
     · mic(또는 전체 권한 안내)에서 «나중에» → localStorage rk816l_perm_later_v1 { mic:1 } 저장
     · 마이크 권한이 «허용됨» 으로 바뀌면 저장값을 지워 다음에 다시 필요할 때 안내할 수 있게 한다. */
  var PERM_LATER_KEY = 'rk816l_perm_later_v1';
  function readPermLater() {
    try { var v = JSON.parse(localStorage.getItem(PERM_LATER_KEY) || '{}'); return (v && typeof v === 'object') ? v : {}; } catch (e) { return {}; }
  }
  function markPermLater(kind) {
    try {
      var o = readPermLater();
      if (kind === 'mic' || kind === 'all') o.mic = 1;
      if (kind === 'camera') o.camera = 1;
      if (kind === 'location') o.location = 1;
      localStorage.setItem(PERM_LATER_KEY, JSON.stringify(o));
      log('PermLater', { kind: kind, at: now() });
    } catch (e) {}
  }
  function permLaterSkip(kind) {
    if (kind !== 'mic') return false;
    return !!readPermLater().mic;
  }
  function permIsOpen() { return !!(permEl && permEl.classList.contains('is-on')); }
  function permRequest() {
    var need = PERM[permKind] ? PERM[permKind].kinds : ['camera', 'mic', 'location'];
    var note = document.getElementById('rpNote') || document.getElementById('rkpNote');
    var tasks = [];
    if (need.indexOf('camera') >= 0) {
      tasks.push(new Promise(function (res) {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return res(false);
        navigator.mediaDevices.getUserMedia({ video: true }).then(function (st) { try { st.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} res(true); }).catch(function () { res(false); });
      }));
    }
    if (need.indexOf('mic') >= 0) {
      tasks.push(new Promise(function (res) {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return res(false);
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (st) { try { st.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} res(true); }).catch(function () { res(false); });
      }));
    }
    if (need.indexOf('location') >= 0) {
      tasks.push(new Promise(function (res) {
        if (!navigator.geolocation) return res(false);
        navigator.geolocation.getCurrentPosition(function () { res(true); }, function () { res(false); }, { enableHighAccuracy: true, timeout: 6000 });
      }));
    }
    Promise.all(tasks).then(function (arr) {
      var ok = arr.some(Boolean);
      log('PermResult', { kind: permKind, results: arr, ok: ok, at: now() });
      refreshPermCache();
      if (ok) hidePerm();
      if (note) note.textContent = ok ? '✓ 허용됐어요! 이제 바로 쓸 수 있어요.' : '아직 막혀 있어요 — 주소창 왼쪽 🔒 자물쇠 → 권한 → 허용으로 바꿔 주세요.';
    });
  }
  /* 권한이 없으면 기능 진입을 막고 친절 팝업 */
  function guardClickCapture(e) {
    try {
      var t = e.target;
      if (!t || !t.closest) return;
      var b = t.closest('#photoBtn, #micBtn, #contBtn, #rk816lPermGo, .tr-galbtn, [data-rk-perm-loc]');
      if (!b) {
        /* 글자로 위치 요청 버튼 감지(내 위치 / 현 위치) */
        var el = t.closest('button, a, [role="button"]');
        if (el) {
          var tx = clean(el.textContent || '') + ' ' + clean(el.getAttribute && el.getAttribute('aria-label') || '');
          if (/(내\s*위치|현\s*위치|현위치).*(켜|찾|보여|가|새로|전송)|^(내\s*위치|현\s*위치|현위치)$/.test(tx) && !/(전송|문자|공유|보내)/.test(tx)) {
            b = el;
            checkPermAndBlock(e, 'location', el);
            return;
          }
        }
        return;
      }
      if (b.id === 'photoBtn' || b.classList.contains('tr-galbtn')) checkPermAndBlock(e, 'camera', b);
      else if (b.id === 'micBtn' || b.id === 'contBtn') checkPermAndBlock(e, 'mic', b);
    } catch (err) {}
  }
  var permChecking = false;
  function checkPermAndBlock(e, kind, el) {
    /* Playwright 등에서 강제 설정 가능: window.__rk816lPermForce = 'granted' | 'denied' | 'prompt' */
    var forced = window.__rk816lPermForce;
    if (forced === 'granted') return false;
    if (!forced) {
      /* 권한 상태는 비동기지만, 같은 틱에서 판단하기 위해 캐시 값을 쓴다 */
      var st = permCache[kind] || 'prompt';
      if (st === 'granted') return false;
      /* v922 168⑤ — «나중에» 를 고른 마이크 안내는 다시 띄우지 않는다(누른 동작은 그대로 진행) */
      if (permLaterSkip(kind)) return false;
    } else if (forced !== 'denied' && permLaterSkip(kind) && permCache[kind] !== 'granted') {
      return false;
    }
    e.preventDefault(); e.stopPropagation();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    showPerm(kind, { reason: 'enter:' + (el && (el.id || kind)) });
    return true;
  }
  var permCache = { camera: 'prompt', mic: 'prompt', location: 'prompt' };
  function refreshPermCache() {
    permState('camera').then(function (s) { permCache.camera = s; if (s === 'granted') clearPermLater('camera'); });
    permState('mic').then(function (s) { permCache.mic = s; if (s === 'granted') clearPermLater('mic'); });
    permState('location').then(function (s) { permCache.location = s; if (s === 'granted') clearPermLater('location'); });
  }
  function clearPermLater(kind) {
    try { var o = readPermLater(); if (o[kind]) { delete o[kind]; localStorage.setItem(PERM_LATER_KEY, JSON.stringify(o)); } } catch (e) {}
  }

  /* ══ ⑥ 말로 제어 액션 실행 ═══════════════════════════════════════════════ */
  function applyUiAction(action, opts) {
    opts = opts || {};
    var t = T();
    var reply = UI_REPLY[action] || '';
    log('UiAction', { action: action, from: opts.from || '', reply: reply, at: now() });
    try {
      switch (action) {
        case 'bigfont': if (t && t.applyUiMode) t.applyUiMode('big', true); else document.documentElement.classList.add('rk-big'); break;
        case 'smartmode': if (t && t.applyUiMode) t.applyUiMode('smart', true); else document.documentElement.classList.remove('rk-big'); break;
        case 'darkmode': setTheme('dark', true); break;
        case 'lightmode': setTheme('light', true); break;
        case 'cctv': if (t && t.openView) t.openView('cctv', { raw: '' }); break;
        case 'livenews': if (t && t.openView) t.openView('youtube', { raw: 'KBS 실시간 뉴스', live: 'kbs' }); break;
        case 'karaoke': if (t && t.openTalkBundle) t.openTalkBundle('karaoke', ''); break;
        case 'signup': if (t && t.signupOpen) t.signupOpen(); break;
        case 'fee': if (t && t.openDocSet) t.openDocSet('fee'); break;
        case 'camera': if (window.__talkCam && window.__talkCam.open) window.__talkCam.open('무엇이든 찍어 주세요'); break;
        case 'docscan': if (t && t.openDocScanView) t.openDocScanView('note'); break;
        case 'permission': showPerm('all', { reason: 'voice' }); break;
        case 'manual': if (t && t.openGuide) t.openGuide(); break;
        case 'feedback': if (t && t.openFeedback) t.openFeedback(); break;
        case 'voice_room': roomOpen('voice'); try { if (t && t.state && !t.state.continuous && t.setContinuous) t.setContinuous(true); } catch (ev0) {} break;
      }
    } catch (e) { log('UiActionErr', { action: action, err: String(e && e.message || e).slice(0, 120) }); }
    /* 사용자 말로 바로 실행된 경우 즉시 확인 말풍선(중복 방지) */
    if (opts.from === 'text' && reply && t && typeof t.addBubble === 'function') {
      setTimeout(function () {
        try {
          var last = document.querySelector('#bubbles .tr-msg.ai:last-child .tr-bub span');
          if (last && clean(last.textContent) === reply) return;
          t.addBubble('ai', reply);
        } catch (eB) {}
      }, 120);
    }
    return { kind: 'ui', action: action, reply: reply };
  }

  /* ══ ⑥ 테마: 말로 다크/라이트 ═══════════════════════════════════════════════ */
  var darkStyleEl = null, removedDark = [];
  function scopeDarkCss(txt) {
    try {
      var i = txt.indexOf('{'); if (i < 0) return '';
      var sel = txt.slice(0, i).trim(), body = txt.slice(i);
      var parts = sel.split(',').map(function (s) {
        s = s.trim();
        if (!s) return '';
        if (s === ':root') return 'html.rk816l-dark';
        if (s === 'html') return 'html.rk816l-dark';
        if (s === 'body') return 'html.rk816l-dark body';
        return 'html.rk816l-dark ' + s;
      }).filter(Boolean);
      return parts.join(',') + body;
    } catch (e) { return ''; }
  }
  function collectDarkCss() {
    var out = [];
    try {
      for (var si = 0; si < document.styleSheets.length; si++) {
        var sh = document.styleSheets[si], rs;
        try { rs = sh.cssRules; } catch (e0) { continue; }
        if (!rs) continue;
        for (var ri = 0; ri < rs.length; ri++) {
          var r = rs[ri];
          if (r && r.type === 4 && /prefers-color-scheme:\s*dark/.test(r.conditionText || r.media.mediaText || '')) {
            for (var k = 0; k < r.cssRules.length; k++) {
              var inner = r.cssRules[k];
              if (!inner || !inner.cssText) continue;
              if (inner.cssText.slice(0, 12).indexOf('@keyframes') === 0) { out.push(inner.cssText); continue; }
              var sc = scopeDarkCss(inner.cssText);
              if (sc) out.push(sc);
            }
          }
        }
      }
    } catch (e1) {}
    return out.join('\n');
  }
  function applyDarkScoped() {
    if (!darkStyleEl) {
      darkStyleEl = document.createElement('style'); darkStyleEl.id = 'rk816lDarkCss';
      document.head.appendChild(darkStyleEl);
    }
    darkStyleEl.textContent = collectDarkCss();
    log('DarkCss', { len: darkStyleEl.textContent.length, rules: (darkStyleEl.textContent.match(/\{/g) || []).length, at: now() });
  }
  function disableDarkMedia() {
    if (removedDark.length) return;
    try {
      for (var si = 0; si < document.styleSheets.length; si++) {
        var sh = document.styleSheets[si], rs;
        try { rs = sh.cssRules; } catch (e0) { continue; }
        if (!rs) continue;
        for (var ri = rs.length - 1; ri >= 0; ri--) {
          var r = rs[ri];
          if (r && r.type === 4 && /prefers-color-scheme:\s*dark/.test(r.conditionText || r.media.mediaText || '')) {
            try { removedDark.push({ sheet: sh, css: r.cssText }); sh.deleteRule(ri); } catch (e1) {}
          }
        }
      }
    } catch (e2) {}
    log('DarkMediaOff', { n: removedDark.length, at: now() });
  }
  function enableDarkMedia() {
    if (!removedDark.length) return;
    for (var i = removedDark.length - 1; i >= 0; i--) {
      try { removedDark[i].sheet.insertRule(removedDark[i].css, 0); } catch (e0) {}
    }
    removedDark = [];
    log('DarkMediaOn', { at: now() });
  }
  function setTheme(mode, save) {
    var html = document.documentElement;
    if (mode === 'dark') {
      html.classList.add('rk816l-dark'); html.classList.remove('rk816l-light');
      enableDarkMedia(); applyDarkScoped();
    } else if (mode === 'light') {
      html.classList.remove('rk816l-dark'); html.classList.add('rk816l-light');
      if (darkStyleEl) darkStyleEl.textContent = '';
      disableDarkMedia();
    } else {
      html.classList.remove('rk816l-dark', 'rk816l-light');
      if (darkStyleEl) darkStyleEl.textContent = '';
      enableDarkMedia();
      mode = 'auto';
    }
    if (save) { try { localStorage.setItem('rk816l_theme_v1', mode); } catch (e1) {} }
    log('Theme', { mode: mode, dark: html.classList.contains('rk816l-dark'), light: html.classList.contains('rk816l-light'), at: now() });
    return mode;
  }
  function loadTheme() {
    try {
      var sv = localStorage.getItem('rk816l_theme_v1');
      if (sv === 'dark' || sv === 'light') setTheme(sv, false);
    } catch (e) {}
  }

  /* ══ 사용자 말 감지 — 채팅 말풍선 MutationObserver ═══════════════════════ */
  var seenNodes = typeof WeakSet !== 'undefined' ? new WeakSet() : null;
  function onUserBubbleText(text) {
    var s = clean(text);
    if (!s) return;
    /* v904 — 70~74번 통합 음성 허브(window.__rk904Hub)가 맡은 한 줄은 여기서 또 열지 않는다
       («CCTV 10개 틀어» → 허브 CCTV 그리드와 동시에 옛 4+1 CCTV 화면이 겹쳐 열리던 중복 0) */
    try { if (window.__rk904Hub && typeof window.__rk904Hub.ownsText === 'function' && window.__rk904Hub.ownsText(s)) return; } catch (e904g) {}
    /* v913 — 121번 음성 출동접수·간단 관제·TV 생방송 말귀는 rk-v913 이 맡는다(«KBS TV 틀어줘»를 옛 실시간 뉴스가 또 열지 않게) */
    try { if (window.__rk913 && typeof window.__rk913.ownsText === 'function' && window.__rk913.ownsText(s)) return; } catch (e913g) {}
    log('UserSaid', { text: s.slice(0, 120), at: now() });
    /* ① 음성방 안에서의 말 */
    if (roomState.open) {
      var t0 = s.replace(/\s+/g, '');
      if (/^(그만|종료|끝|그만해|음성꺼|음성꺼줘|말로그만|나가기)$/.test(t0)) { roomEnd(); return; }
      if (/(카드)?닫아|닫아줘|치워|치워줘/.test(t0)) {
        if (roomState.card) { rk816lCardClose(); setRoomCap('레키', ['카드를 닫았어요. 이어서 말씀해 주세요.']); return; }
        if (/^닫아$|^닫아줘$|^치워$|^치워줘$/.test(t0)) { roomEnd(); return; }
      }
      if (/(크게보여|크게보여줘|확대해줘|확대해|전체화면|전체로|크게틀어|빅)/.test(t0) && roomState.card) { rk816lCardBig(); setRoomCap('레키', ['크게 보여 드릴게요!']); return; }
      if (/(줄여줘|줄여|작게보여|작게보여줘|원래크기|원래대로|작게)/.test(t0) && roomState.card) { rk816lCardSmall(); setRoomCap('레키', ['다시 작게 보여 드릴게요!']); return; }
      var kind = '';
      if (/(cctv|씨씨티비|씨씨티브이|도로영상)/i.test(s)) kind = 'cctv';
      else if (/(지도|경로|길안내|길찾기)/.test(s)) kind = 'map';
      else if (/(견적|요금|비용|얼마)/.test(s)) kind = 'quote';
      else if (/(서류|동의서|계산서|문서|견적서)/.test(s)) kind = 'doc';
      if (kind) {
        rk816lCardShow(kind);
        setRoomCap('레키', [CARD_DEF[kind].title + '를 작게 띄웠어요.', '크게 보시려면 "크게 보여 줘"라고 말해 주세요.']);
        return;
      }
    }
    /* ② 말로 제어 액션 (음성방 밖에서도) */
    if (s.length <= 60) {
      var key = s.slice(0, 30);
      var act = matchUiAction(key);
      if (act === 'cctv' && /(설치|지역|어디|핀|구역|분포)/.test(s)) act = '';
      if (act === 'fee' && /(견적|km|키로|얼마|요금.*알려)/.test(s) && !/계산기/.test(s)) act = '';
      if (act) { applyUiAction(act, { from: 'text' }); return; }
    }
    /* ③ 카메라 자동 열기 */
    if (matchCamTrigger(s)) { cameraAutoOpen('voice'); return; }
  }
  function watchBubbles() {
    var box = document.getElementById('bubbles');
    if (!box) return false;
    function scan() {
      try {
        var rows = box.querySelectorAll('.tr-msg.user .tr-bub');
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          if (seenNodes && seenNodes.has(r)) continue;
          if (seenNodes) seenNodes.add(r);
          if (r.hasAttribute('data-rk816l-seen')) continue;
          r.setAttribute('data-rk816l-seen', '1');
          /* 사진 말풍선(사진 찍었어요)은 말이 아니라 사진이라 건너뜀 */
          if (r.classList && r.classList.contains('tr-bub-photo')) continue;
          var sp = r.querySelector('span');
          var tx = sp ? sp.textContent : r.textContent;
          onUserBubbleText(tx);
        }
      } catch (e) {}
    }
    if (watchBubbles._mo) { try { watchBubbles._mo.disconnect(); } catch (e0) {} }
    /* 부팅 시 이미 있던 지난 대화는 처리하지 않는다 */
    try {
      var olds = box.querySelectorAll('.tr-msg.user .tr-bub');
      for (var oi = 0; oi < olds.length; oi++) { if (seenNodes) seenNodes.add(olds[oi]); olds[oi].setAttribute('data-rk816l-seen', '1'); }
    } catch (eOld) {}
    try {
      watchBubbles._mo = new MutationObserver(function () { setTimeout(scan, 40); });
      watchBubbles._mo.observe(box, { childList: true, subtree: true });
    } catch (e1) {}
    return true;
  }

  /* ══ 사용 설명서에 권한 안내 카드 추가 (#153808) ═══════════════════════════ */
  function ensureGuidePermCard() {
    try {
      var t = T();
      if (!t || !t.GUIDE_CARDS || !t.GUIDE_CARDS.length) return false;
      for (var i = 0; i < t.GUIDE_CARDS.length; i++) if (t.GUIDE_CARDS[i].key === 'perm') return true;
      t.GUIDE_CARDS.push({ key: 'perm', ico: 'i-bell', title: '앱에 필요한 권한 (카메라 · 마이크 · 위치)',
        desc: '카메라는 사진 보기, 마이크는 말로 대화하기, 위치는 내 주변 CCTV와 출발지 요금 보기에 써요. 위치를 거부해도 주소를 직접 넣으면 계속할 수 있어요.',
        tip: '위치를 나중에 허용하려면 주소창 🔒 자물쇠 → 권한 → 위치 허용', act: 'perm' });
      try { if (t.renderGuide) t.renderGuide(); } catch (e0) {}
      log('GuidePermCard', { added: true, at: now() });
      return true;
    } catch (e) { return false; }
  }

  /* ══ worker / API 명령 수신 — fetch 응답 검사 (command: '큰글씨 모드' 등) ═══ */
  var origFetch = null;
  function installFetchTap() {
    if (origFetch || typeof window.fetch !== 'function') return;
    origFetch = window.fetch;
    window.fetch = function (input, init) {
      var url = '';
      try { url = (typeof input === 'string') ? input : (input && input.url) || ''; } catch (e0) {}
      var p = origFetch.apply(this, arguments);
      try {
        if (/rekka-ai-proxy\.mokis6440\.workers\.dev/.test(url) && !/\/api\/tts/.test(url)) {
          p.then(function (res) {
            try {
              var ct = (res.headers && res.headers.get('content-type')) || '';
              if (ct.indexOf('json') < 0) return;
              res.clone().json().then(function (j) {
                try {
                  if (!j) return;
                  var cmd = j.command || j.action || '';
                  var act = matchWorkerCommand(cmd);
                  if (act) applyUiAction(act, { from: 'worker', command: cmd });
                } catch (e1) {}
              }).catch(function () {});
            } catch (e2) {}
          }).catch(function () {});
        }
      } catch (e3) {}
      return p;
    };
  }

  /* ══ talk-mode.js 함수 후킹 (window.__talk 객체 프로퍼티) ═══════════════════ */
  function installTalkHooks() {
    var t = T();
    if (!t || t.__rk816lHooked) return !!t;
    try {
      /* updatePhotoAr — 사진 분석 완료 감지 */
      if (typeof t.updatePhotoAr === 'function') {
        var origUp = t.updatePhotoAr;
        t.updatePhotoAr = function (res) {
          var r = origUp.apply(this, arguments);
          try { photoArAfterAnalysis(res); } catch (e0) {}
          return r;
        };
      }
      if (typeof t.openPhotoAr === 'function') {
        var origOpen = t.openPhotoAr;
        t.openPhotoAr = function () {
          window.__rk816lCapUserOff = false;
          var r = origOpen.apply(this, arguments);
          try {
            ensureSendToggle();
            setTimeout(function () { ensureSendToggle(); try { sendModeSet(sendMode, false); } catch (e1) {} photoLayoutMemo(); }, 120);
            setTimeout(photoLayoutMemo, 420);
          } catch (e2) {}
          return r;
        };
      }
      if (typeof t.closePhotoAr === 'function') {
        var origClose = t.closePhotoAr;
        t.closePhotoAr = function () {
          var el = document.getElementById('photoAr');
          if (el) el.classList.remove('rk816l-rdone');
          return origClose.apply(this, arguments);
        };
      }
      t.__rk816lHooked = 1;
      log('Hooks', { at: now() });
      return true;
    } catch (e) { return false; }
  }

  /* ══ 부팅 ══════════════════════════════════════════════════════════════════ */
  function init() {
    try { var r = rootEl(); if (r) r.setAttribute('data-rk816l', '1'); } catch (e0) {}
    window.__rk816l = {
      version: '816l', at: now(),
      features: ['voice-room-free-stage', 'small-card-first', 'cam-auto-open-close', 'ar-memo-100-stamp-sep', 'ar-right-caption', 'send-toggle', 'refresh-capsule', 'perm-guide', 'ui-actions', 'dark-light-voice'],
      UI_ACTIONS: UI_ACTIONS,
      applyUiAction: applyUiAction, matchUiAction: matchUiAction, matchWorkerCommand: matchWorkerCommand,
      showPerm: showPerm, hidePerm: hidePerm, permIsOpen: permIsOpen,
      permLater: readPermLater, checkPermAndBlock: checkPermAndBlock,
      setTheme: setTheme, syncRefreshBtn: syncRefreshBtn,
      photoLayoutMemo: photoLayoutMemo, ensureSendToggle: ensureSendToggle, sendModeSet: sendModeSet,
      onUserBubbleText: onUserBubbleText, cameraAutoClose: cameraAutoClose
    };
    window.__rk816lRoom = {
      open: roomOpen, close: roomClose, end: roomEnd,
      show: rk816lCardShow, big: rk816lCardBig, small: rk816lCardSmall, closeCard: rk816lCardClose,
      cap: setRoomCap, state: function () { return Object.assign({}, roomState, { optPos: (ROOM ? ROOM.getAttribute('data-pos') : ''), optCard: (ROOM ? ROOM.getAttribute('data-card') : '') }); }
    };
    syncRefreshBtn();
    refreshPermCache();
    loadTheme();
    try { sendModeSet((function () { try { return localStorage.getItem('rk816l_send_mode_v1') || 'caption'; } catch (e) { return 'caption'; } })(), false); } catch (e1) {}
    try {
      document.addEventListener('click', guardClickCapture, true);
      document.addEventListener('click', function (e) {
        var tt = e.target;
        if (tt && tt.closest && tt.closest('#photoAr')) onPhotoArCaptureClick(e);
      }, true);
      document.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        var gd = t.closest('#talkGuideList [data-gd="perm"]');
        if (gd) setTimeout(function () { showPerm('all', { reason: 'guide' }); }, 160);
      }, true);
    } catch (e2) {}
    installFetchTap();
    /* refreshBtn 캡슐 유지 · talk-mode.js 가 innerHTML 을 되돌릴 때 재적용 */
    try {
      var rb = document.getElementById('refreshBtn');
      if (rb && window.MutationObserver) new MutationObserver(function () { setTimeout(syncRefreshBtn, 0); }).observe(rb, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    } catch (e3) {}
    try { setInterval(syncRefreshBtn, 500); } catch (e4) {}
    /* 연속 대화 상태 ↔ 음성방 동기 */
    try {
      if (RM_SYNC) clearInterval(RM_SYNC);
      RM_SYNC = setInterval(function () {
        try {
          var t = T(); var on = !!(t && t.state && t.state.continuous);
          if (on && !roomState.open) roomOpen('continuous');
          else if (!on && roomState.open && roomState.autoSync) { roomState.open = false; if (ROOM) { ROOM.classList.remove('is-on', 'is-away'); } log('RoomState', { open: false, at: now() }); }
          if (roomState.open && ROOM && ROOM.classList.contains('is-away') && now() > (roomState.awayGraceUntil || 0)) {
            var camOn = !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen());
            var paEl = document.getElementById('photoAr'); var paOn = !!(paEl && !paEl.hidden);
            if (!camOn && !paOn) { roomSetAway(false); roomSetPos('center'); }
          }
        } catch (e5) {}
      }, 260);
    } catch (e6) {}
    try {
      var cb = document.getElementById('contBtn');
      if (cb) cb.addEventListener('click', function () { setTimeout(function () { var t = T(); if (t && t.state && t.state.continuous) roomOpen('button'); else if (roomState.open) roomClose(); }, 40); });
    } catch (e7) {}
    ensureGuidePermCard();
    watchBubbles();
    try { setInterval(function () { if (!document.querySelector('#bubbles [data-rk816l-seen]')) watchBubbles(); installTalkHooks(); ensureGuidePermCard(); var p = document.getElementById('photoAr'); if (p && !p.hidden) { ensureSendToggle(); photoLayoutMemo(); } }, 600); } catch (e8) {}
    installTalkHooks();
    try { window.addEventListener('load', function () { installTalkHooks(); ensureGuidePermCard(); syncRefreshBtn(); }); } catch (e9) {}
  }
  var RM_SYNC = 0;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
