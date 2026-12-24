/* ══════════════════════════════════════════════════════════════════════════════
   rk-v816p.js — 36차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시 금지)
     ① 홈 11/11 «외국인 대화» — 양방향 실시간 통역 오버레이 (#rkTr816p)
        · 모드① 1폰 마주보기: 아래 큰 말풍선 = 나(한국어) · 위 큰 말풍선 = 상대(180° 뒤집기 기본 ON,
          [180° 끄기] 1탭 토글) · 각자 🎤 말하기 / 직접 입력 → 자동 번역 + 큰 글씨 + 즉시 TTS + [🔊 다시 듣기]
        · 지원 8개 언어: en · zh · ja · vi · th · ru · uz · id
        · 현장 필수 1탭 문구 칩 5종 (안전지대로 이동하세요 · 보험 부르셨나요? · 어디서 고장 나셨나요? ·
          어디로 견인할까요? · 잠시만 기다려 주세요)
        · 모드② [각자 폰으로 열기]: 방 코드 · 공유 링크 · QR 팝업 (?tr=방코드&role=guest&lang=…)
          → 로컬 미리보기는 BroadcastChannel 모의 릴레이로 양방향 동기화(내 폰=한국어 / 상대 폰=상대 모국어)
          → 실서버 Worker 방 릴레이 초안 /api/tr · /api/tr/room · /api/tr/room/msg (worker.js 초안 · 배포 금지)
        · 번역 엔진: 내장 현장 문구 사전(오프라인 즉시) → 미연결/미등록 문장은 /api/tr(OpenAI 프록시) → 실패 시 폴백 안내
     ② QR 코드: 외부 라이브러리 0 — 순수 JS QR 인코더(바이트 모드 · ECC L · 버전 1~10 · 마스크 자동 선택)
     ③ LIFO 뒤로가기: rkHistPushFn('rktr') · QR 팝업은 'rktrqr' 1겹 (뒤로가기 1번 = 팝업만 닫힘)
     ④ 검증용: window.__rk816p.state() / send() / setLang() / setFlip() / openQr() / qrMatrix() / apiTranslate()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816p) return;
  var VERSION = '816p';
  var W = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var html = document.documentElement;

  /* ── 8개 언어 ─────────────────────────────────────────────────────────────── */
  var LANGS = [
    { c: 'en', name: 'English',          flag: '🇺🇸', speech: 'en-US' },
    { c: 'zh', name: '中文',              flag: '🇨🇳', speech: 'zh-CN' },
    { c: 'ja', name: '日本語',            flag: '🇯🇵', speech: 'ja-JP' },
    { c: 'vi', name: 'Tiếng Việt',        flag: '🇻🇳', speech: 'vi-VN' },
    { c: 'th', name: 'ไทย',               flag: '🇹🇭', speech: 'th-TH' },
    { c: 'ru', name: 'Русский',           flag: '🇷🇺', speech: 'ru-RU' },
    { c: 'uz', name: "Oʻzbekcha",         flag: '🇺🇿', speech: 'uz-UZ' },
    { c: 'id', name: 'Bahasa Indonesia',  flag: '🇮🇩', speech: 'id-ID' }
  ];
  var LANG = {}; LANGS.forEach(function (l) { LANG[l.c] = l; });
  function normLang(c) { c = String(c || '').toLowerCase(); if (c === 'ko' || c === 'ko-kr') return 'ko'; return LANG[c] ? c : 'vi'; }
  function langLabel(c) { if (c === 'ko') return '🇰🇷 한국어'; var l = LANG[c] || LANG.vi; return l.flag + ' ' + l.name; }
  function speechCode(c) { if (c === 'ko') return 'ko-KR'; return (LANG[c] || LANG.vi).speech; }

  /* ── 현장 필수 1탭 문구 + 내장 사전 (오프라인 폴백) ──────────────────────────── */
  var PHRASES = [
    { ko: '안전지대로 이동하세요',
      en: 'Please move to a safe area.', zh: '请移动到安全区域。', ja: '安全な場所へ移動してください。',
      vi: 'Hãy di chuyển đến nơi an toàn.', th: 'กรุณาเคลื่อนย้ายไปยังพื้นที่ปลอดภัย', ru: 'Пожалуйста, перейдите в безопасное место.',
      uz: 'Iltimos, xavfsiz joyga o‘ting.', id: 'Silakan pindah ke area yang aman.' },
    { ko: '보험 부르셨나요?',
      en: 'Did you call your insurance company?', zh: '您叫保险公司了吗？', ja: '保険会社を呼びましたか？',
      vi: 'Bạn đã gọi công ty bảo hiểm chưa?', th: 'คุณเรียกบริษัทประกันแล้วหรือยัง', ru: 'Вы вызвали страховую компанию?',
      uz: 'Sug‘urta kompaniyangizni chaqirdingizmi?', id: 'Apakah Anda sudah menghubungi perusahaan asuransi?' },
    { ko: '어디서 고장 나셨나요?',
      en: 'Where did your car break down?', zh: '您的车在哪里出故障了？', ja: 'どこで故障しましたか？',
      vi: 'Xe của bạn bị hỏng ở đâu?', th: 'รถเสียที่ไหนครับ/คะ', ru: 'Где у вас сломалась машина?',
      uz: 'Mashinangiz qayerda buzildi?', id: 'Di mana mobil Anda mogok?' },
    { ko: '어디로 견인할까요?',
      en: 'Where should I tow your car?', zh: '要把车拖到哪里？', ja: 'どこまで牽引しますか？',
      vi: 'Tôi sẽ kéo xe đến đâu?', th: 'จะให้ลากรถไปที่ไหน', ru: 'Куда отбуксировать машину?',
      uz: 'Mashinani qayerga evakuatsiya qilamiz?', id: 'Mau diderek ke mana?' },
    { ko: '잠시만 기다려 주세요',
      en: 'Please wait a moment.', zh: '请稍等一下。', ja: '少しお待ちください。',
      vi: 'Xin vui lòng đợi một chút.', th: 'กรุณารอสักครู่', ru: 'Пожалуйста, подождите немного.',
      uz: 'Iltimos, biroz kuting.', id: 'Mohon tunggu sebentar.' },
    /* 추가 대화 문구(사전 보강) */
    { ko: '안녕하세요', en: 'Hello', zh: '您好', ja: 'こんにちは', vi: 'Xin chào', th: 'สวัสดีครับ/ค่ะ', ru: 'Здравствуйте', uz: 'Assalomu alaykum', id: 'Halo' },
    { ko: '감사합니다', en: 'Thank you.', zh: '谢谢。', ja: 'ありがとうございます。', vi: 'Cảm ơn bạn.', th: 'ขอบคุณครับ/ค่ะ', ru: 'Спасибо.', uz: 'Rahmat.', id: 'Terima kasih.' },
    { ko: '도와드릴게요', en: 'I will help you.', zh: '我来帮您。', ja: 'お手伝いします。', vi: 'Tôi sẽ giúp bạn.', th: 'จะช่วยคุณนะ', ru: 'Я вам помогу.', uz: 'Men sizga yordam beraman.', id: 'Saya akan membantu Anda.' },
    { ko: '견인차 부를까요?', en: 'Should I call a tow truck?', zh: '要我叫拖车吗？', ja: 'レッカーを呼びましょうか？', vi: 'Tôi gọi xe kéo nhé?', th: 'ให้เรียกช่างลากไหม', ru: 'Вызвать эвакуатор?', uz: 'Evakuator chaqiraylikmi?', id: 'Perlu saya panggil derek?' },
    { ko: '조심하세요', en: 'Be careful.', zh: '请小心。', ja: 'お気をつけください。', vi: 'Hãy cẩn thận.', th: 'ระวังนะ', ru: 'Будьте осторожны.', uz: 'Ehtiyot bo‘ling.', id: 'Hati-hati.' }
  ];
  function normKey(s) { return String(s || '').toLowerCase().replace(/[’‘`]/g, "'").replace(/[\s.,!?~"'“”‘’()\-–—:;]+/g, ' ').trim(); }
  var DICT = { ko: {}, en: {}, zh: {}, ja: {}, vi: {}, th: {}, ru: {}, uz: {}, id: {} };
  PHRASES.forEach(function (p) {
    Object.keys(DICT).forEach(function (lc) { if (p[lc]) DICT[lc][normKey(p[lc])] = p; });
  });
  function dictLookup(text, from, to) {
    var k = normKey(text);
    var tbl = DICT[from]; if (!tbl) return '';
    var p = tbl[k]; if (!p) return '';
    if (to === 'ko') return p.ko || '';
    return p[to] || '';
  }

  /* ── 상태 ─────────────────────────────────────────────────────────────────── */
  var trState = {
    open: false, lang: 'vi', flip: true,
    room: '', role: '', myLang: 'ko',
    meText: '', themText: '', meSub: '', themSub: '', roomText: '', roomSub: '',
    lastEngine: '', offline: false, apiBurst: 0,
    qrOpen: false, qrCode: '', qrLink: '',
    logs: [], lastSpoken: null, rec: null, recSide: '', bc: null,
    useApi: !/^(127\.|localhost$|0\.0\.0\.0$)/.test(location.hostname) || /[?&]tr_api=1/.test(location.search),
    histWanted: null
  };
  var el, els = {};
  function q(id) { return document.getElementById(id); }
  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg || '';
    els.toast.classList.add('is-on');
    try { clearTimeout(toast._t); } catch (e0) {}
    toast._t = setTimeout(function () { try { els.toast.classList.remove('is-on'); } catch (e1) {} }, 2600);
  }
  function logAct(o) {
    try {
      o.at = Date.now();
      trState.logs.push(o);
      if (trState.logs.length > 24) trState.logs = trState.logs.slice(-24);
    } catch (eL) {}
  }

  /* ── DOM 만들기 ───────────────────────────────────────────────────────────── */
  function buildUi() {
    el = document.createElement('div');
    el.id = 'rkTr816p';
    el.className = 'rkt';
    el.hidden = true;
    el.setAttribute('role', 'region');
    el.setAttribute('aria-label', '외국인 대화 — 양방향 실시간 통역');
    var langHtml = LANGS.map(function (l) {
      return '<button type="button" class="rkt-lang" role="tab" data-lang="' + l.c + '" aria-selected="false" aria-label="상대 언어 ' + l.name + ' 선택">' + l.flag + ' ' + l.name + '</button>';
    }).join('');
    el.innerHTML = ''
      + '<div class="rkt-langs" id="rktLangs" role="tablist" aria-label="상대 언어 선택 — 8개국어">' + langHtml + '</div>'
      /* 모드① 1폰 마주보기 분할 */
      + '<div class="rkt-stage" id="rktStage">'
      +   '<section class="rkt-side rkt-them" id="rktThem" aria-label="상대방 말풍선 — 상대 언어">'
      +     '<div class="rkt-sidehd"><span class="rkt-who" id="rktThemLang">🇻🇳 Tiếng Việt</span><span class="rkt-badge">상대방</span></div>'
      +     '<div class="rkt-bubble" id="rktThemBubble" aria-live="polite"><span class="rkt-live" aria-hidden="true"><span class="rkt-lamp rkt-lamp-listen"><i></i>듣기</span><span class="rkt-lamp rkt-lamp-speak"><i></i>말하기</span></span><span class="rkt-ph is-empty" id="rktThemText"></span></div>'
      +     '<div class="rkt-sub" id="rktThemSub"></div>'
      +     '<div class="rkt-row">'
      +       '<button type="button" class="rkt-mic" id="rktThemMic" aria-label="상대방 말하기 — 누르고 상대 언어로 말하면 한국어로 통역">🎤 상대방 말하기</button>'
      +       '<button type="button" class="rkt-say" id="rktThemSay" aria-label="상대방 말풍선 다시 듣기">🔊 다시 듣기</button>'
      +     '</div>'
      +     '<div class="rkt-type"><input type="text" id="rktThemInput" autocomplete="off" enterkeyhint="send" aria-label="상대방 언어로 직접 입력"><button type="button" id="rktThemSend">보내기</button></div>'
      +   '</section>'
      +   '<div class="rkt-mid" id="rktMid">'
      +     '<button type="button" id="rktFlip" class="rkt-btn" aria-pressed="true" aria-label="상대방 말풍선 180도 뒤집기 켜기·끄기 — 옆에 앉을 때 끄기">↻ 180° 끄기</button>'
      +     '<button type="button" id="rktShare" class="rkt-btn main" aria-label="각자 폰으로 열기 — 방 코드·공유 링크·QR 코드">📱 각자 폰으로 열기</button>'
      +     '<button type="button" id="rktClear" class="rkt-btn" aria-label="외국인 대화 문장 지우기">🧹 비우기</button>'
      +   '</div>'
      +   '<section class="rkt-side rkt-me" id="rktMe" aria-label="내 말풍선 — 한국어">'
      +     '<div class="rkt-sidehd"><span class="rkt-who">🇰🇷 한국어 · 나</span><span class="rkt-badge">나</span></div>'
      +     '<div class="rkt-bubble" id="rktMeBubble" aria-live="polite"><span class="rkt-live" aria-hidden="true"><span class="rkt-lamp rkt-lamp-listen"><i></i>듣기</span><span class="rkt-lamp rkt-lamp-speak"><i></i>말하기</span></span><span class="rkt-ph is-empty" id="rktMeText"></span></div>'
      +     '<div class="rkt-sub" id="rktMeSub"></div>'
      +     '<div class="rkt-row">'
      +       '<button type="button" class="rkt-mic" id="rktMeMic" aria-label="내 말하기 — 누르고 한국어로 말하면 상대 언어로 통역">🎤 내 말하기</button>'
      +       '<button type="button" class="rkt-say" id="rktMeSay" aria-label="내 말풍선 다시 듣기">🔊 다시 듣기</button>'
      +     '</div>'
      +     '<div class="rkt-type"><input type="text" id="rktMeInput" autocomplete="off" enterkeyhint="send" aria-label="한국어로 직접 입력"><button type="button" id="rktMeSend">보내기</button></div>'
      +   '</section>'
      + '</div>'
      /* 모드② 각자 폰(QR/링크 2폰) 연동 — 각자 폰에 자기 모국어 큰 글씨+음성 */
      + '<div class="rkt-room" id="rktRoom">'
      +   '<div class="rkt-room-hd"><span class="rkt-room-pill" id="rktRoomStat">📱 2폰 연동 중</span>'
      +     '<button type="button" class="rkt-room-btn" id="rktRoomQr">QR·링크</button>'
      +     '<button type="button" class="rkt-room-btn" id="rktRoomSingle">1폰 모드</button></div>'
      +   '<div class="rkt-room-bub" id="rktRoomBub" aria-live="polite"><span class="rkt-live" aria-hidden="true"><span class="rkt-lamp rkt-lamp-listen"><i></i>듣기</span><span class="rkt-lamp rkt-lamp-speak"><i></i>말하기</span></span><span class="rkt-ph is-empty" id="rktRoomText"></span></div>'
      +   '<div class="rkt-sub" id="rktRoomSub"></div>'
      +   '<div class="rkt-row">'
      +     '<button type="button" class="rkt-mic" id="rktRoomMic" aria-label="내 말하기 — 누르고 내 언어로 말하면 상대 폰에 상대 언어로 통역">🎤 내 말하기</button>'
      +     '<button type="button" class="rkt-say" id="rktRoomSay" aria-label="내 말풍선 다시 듣기">🔊 다시 듣기</button>'
      +   '</div>'
      +   '<div class="rkt-type"><input type="text" id="rktRoomInput" autocomplete="off" enterkeyhint="send" aria-label="내 언어로 직접 입력"><button type="button" id="rktRoomSend">보내기</button></div>'
      + '</div>'
      /* 현장 필수 1탭 문구 칩 */
      + '<div class="rkt-chips" id="rktChips" role="group" aria-label="현장 필수 1탭 문구"></div>'
      /* QR·공유 링크 팝업 */
      + '<div class="rkt-qr" id="rktQr" hidden role="dialog" aria-modal="true" aria-label="각자 폰으로 열기 — 방 코드·공유 링크·QR 코드">'
      +   '<div class="rkt-qr-card">'
      +     '<div class="rkt-qr-hd"><b>📱 각자 폰으로 열기</b><button type="button" class="rkt-qr-x" id="rktQrX" aria-label="QR 팝업 닫기">✕</button></div>'
      +     '<div class="rkt-qr-code" id="rktQrCode">TR-•••••</div>'
      +     '<canvas class="rkt-qr-canvas" id="rktQrCanvas" width="480" height="480" aria-label="상대 폰으로 여는 QR 코드"></canvas>'
      +     '<input type="text" class="rkt-qr-link" id="rktQrLink" readonly aria-label="공유 링크">'
      +     '<div class="rkt-qr-row"><button type="button" id="rktQrCopy">🔗 링크 복사</button><button type="button" id="rktQrClose">닫기</button></div>'
      +     '<div class="rkt-qr-note">상대방 폰 카메라로 QR을 찍거나 링크를 열면, 내가 말한 한국어가 <b>상대 모국어 큰 글씨+음성</b>으로, 상대가 말한 외국어가 <b>내 폰에 한국어 큰 글씨+음성</b>으로 바로 나와요.</div>'
      +   '</div>'
      + '</div>'
      + '<div class="rkt-toast" id="rktToast" role="status" aria-live="polite"></div>';
    document.body.appendChild(el);

    els.langs = q('rktLangs'); els.stage = q('rktStage'); els.room = q('rktRoom');
    els.them = q('rktThem'); els.me = q('rktMe');
    els.themLang = q('rktThemLang'); els.themText = q('rktThemText'); els.themSub = q('rktThemSub');
    els.meText = q('rktMeText'); els.meSub = q('rktMeSub');
    els.themMic = q('rktThemMic'); els.meMic = q('rktMeMic'); els.roomMic = q('rktRoomMic');
    els.themSay = q('rktThemSay'); els.meSay = q('rktMeSay'); els.roomSay = q('rktRoomSay');
    els.themInput = q('rktThemInput'); els.meInput = q('rktMeInput'); els.roomInput = q('rktRoomInput');
    els.themSend = q('rktThemSend'); els.meSend = q('rktMeSend'); els.roomSend = q('rktRoomSend');
    els.flip = q('rktFlip'); els.share = q('rktShare'); els.clear = q('rktClear');
    els.chips = q('rktChips');
    els.qr = q('rktQr'); els.qrCode = q('rktQrCode'); els.qrCanvas = q('rktQrCanvas'); els.qrLink = q('rktQrLink');
    els.qrX = q('rktQrX'); els.qrCopy = q('rktQrCopy'); els.qrClose = q('rktQrClose');
    els.qrClose2 = q('rktQrClose');
    els.roomStat = q('rktRoomStat'); els.roomText = q('rktRoomText'); els.roomSub = q('rktRoomSub'); els.roomBub = q('rktRoomBub');
    els.roomQr = q('rktRoomQr'); els.roomSingle = q('rktRoomSingle');
    els.toast = q('rktToast');

    /* 언어 칩 */
    Array.prototype.forEach.call(els.langs.querySelectorAll('.rkt-lang'), function (b) {
      b.addEventListener('click', function (e) { e.preventDefault(); setLang(b.getAttribute('data-lang')); });
    });
    /* 180° 토글 */
    els.flip.addEventListener('click', function (e) { e.preventDefault(); setFlip(!trState.flip); });
    /* 각자 폰으로 열기 → QR */
    els.share.addEventListener('click', function (e) { e.preventDefault(); openQr(); });
    els.roomQr.addEventListener('click', function (e) { e.preventDefault(); openQr(); });
    els.roomSingle.addEventListener('click', function (e) {
      e.preventDefault();
      trState.room = ''; trState.role = ''; trState.myLang = 'ko';
      try { if (trState.bc) { trState.bc.close(); trState.bc = null; } } catch (e0) {}
      applyMode(); renderChips();
    });
    /* 비우기 */
    els.clear.addEventListener('click', function (e) {
      e.preventDefault();
      trState.meText = ''; trState.themText = ''; trState.meSub = ''; trState.themSub = '';
      trState.roomText = ''; trState.roomSub = '';
      paintBubbles();
      toast('문장을 비웠어요');
    });
    /* 말하기/보내기/다시 듣기 */
    els.meSend.addEventListener('click', function (e) { e.preventDefault(); submitFrom('me'); });
    els.themSend.addEventListener('click', function (e) { e.preventDefault(); submitFrom('them'); });
    els.roomSend.addEventListener('click', function (e) { e.preventDefault(); submitFrom('room'); });
    els.meInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submitFrom('me'); } });
    els.themInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submitFrom('them'); } });
    els.roomInput.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submitFrom('room'); } });
    els.meMic.addEventListener('click', function (e) { e.preventDefault(); toggleRec('me'); });
    els.themMic.addEventListener('click', function (e) { e.preventDefault(); toggleRec('them'); });
    els.roomMic.addEventListener('click', function (e) { e.preventDefault(); toggleRec('room'); });
    els.meSay.addEventListener('click', function (e) { e.preventDefault(); replay('me'); });
    els.themSay.addEventListener('click', function (e) { e.preventDefault(); replay('them'); });
    els.roomSay.addEventListener('click', function (e) { e.preventDefault(); replay('room'); });
    /* QR 팝업 */
    els.qrX.addEventListener('click', function (e) { e.preventDefault(); closeQr(); });
    els.qrClose.addEventListener('click', function (e) { e.preventDefault(); closeQr(); });
    els.qrCopy.addEventListener('click', function (e) {
      e.preventDefault();
      var v = trState.qrLink || els.qrLink.value || '';
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(v).then(function () { toast('공유 링크를 복사했어요'); }, function () { copyFallback(v); });
        } else copyFallback(v);
      } catch (eC) { copyFallback(v); }
    });
  }
  function copyFallback(v) {
    try {
      els.qrLink.removeAttribute('readonly'); els.qrLink.select(); els.qrLink.setSelectionRange(0, 999);
      var ok = document.execCommand && document.execCommand('copy');
      els.qrLink.setAttribute('readonly', 'readonly');
      toast(ok ? '공유 링크를 복사했어요' : '링크를 길게 눌러 복사해 주세요');
    } catch (e0) { toast('링크를 길게 눌러 복사해 주세요'); }
  }

  /* ── 상태를 화면에 그리기 ─────────────────────────────────────────────────── */
  /* ── v832 — 큰 박스는 번역 글씨 전용 TV 모니터: 빈 화면 안내는 «말하기» 버튼처럼 보이지 않게 중립 문구 ── */
  function placeholderFor(side) {
    return '통역 문장이 여기에 표시돼요';
  }
  function setPh(node, text, empty) {
    if (!node) return;
    node.textContent = text;
    node.classList.toggle('is-empty', !!empty);
  }
  function paintBubbles() {
    setPh(els.themText, trState.themText || placeholderFor('them'), !trState.themText);
    setPh(els.meText, trState.meText || placeholderFor('me'), !trState.meText);
    els.themSub.textContent = trState.themSub || '';
    els.meSub.textContent = trState.meSub || '';
    if (els.roomText) setPh(els.roomText, trState.roomText || placeholderFor('room'), !trState.roomText);
    if (els.roomSub) els.roomSub.textContent = trState.roomSub || '';
    els.themLang.textContent = langLabel(trState.lang);
  }
  function setBubble(side, main, sub) {
    if (side === 'them') { trState.themText = main || ''; trState.themSub = sub || ''; }
    else if (side === 'me') { trState.meText = main || ''; trState.meSub = sub || ''; }
    else if (side === 'room') { trState.roomText = main || ''; trState.roomSub = sub || ''; }
    paintBubbles();
  }
  function setSub(side, sub) {
    if (side === 'them') trState.themSub = sub || '';
    else if (side === 'me') trState.meSub = sub || '';
    else trState.roomSub = sub || '';
    paintBubbles();
  }
  function setLang(c) {
    trState.lang = normLang(c);
    try { Array.prototype.forEach.call(els.langs.querySelectorAll('.rkt-lang'), function (b) { var on = b.getAttribute('data-lang') === trState.lang; b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); }); } catch (e0) {}
    renderChips();
    paintBubbles();
    paintRoomHeader();
  }
  function setFlip(on) {
    trState.flip = !!on;
    el.classList.toggle('is-flip', trState.flip);
    els.flip.textContent = trState.flip ? '↻ 180° 끄기' : '↻ 180° 켜기';
    els.flip.setAttribute('aria-pressed', trState.flip ? 'true' : 'false');
  }
  function renderChips() {
    if (!els.chips) return;
    var guest = trState.role === 'guest';
    var arr = PHRASES.slice(0, 5);
    els.chips.innerHTML = arr.map(function (p, i) {
      var label = guest ? (p[trState.lang] || p.en) : p.ko;
      return '<button type="button" class="rkt-chip" data-ph="' + i + '" aria-label="현장 문구: ' + label + '">' + label + '</button>';
    }).join('');
    Array.prototype.forEach.call(els.chips.querySelectorAll('.rkt-chip'), function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        var i = Number(b.getAttribute('data-ph')) | 0;
        var p = arr[i]; if (!p) return;
        if (isRoomMode()) sendRoom(guest ? (p[trState.lang] || p.en) : p.ko);
        else sendSingle(guest ? 'them' : 'me', guest ? (p[trState.lang] || p.en) : p.ko);
      });
    });
  }
  function isRoomMode() { return !!(trState.room && trState.role); }
  function applyMode() {
    el.classList.toggle('is-room', isRoomMode());
    el.classList.toggle('is-guest', trState.role === 'guest');
    el.classList.toggle('is-flip', trState.flip);
    try { els.stage.setAttribute('aria-hidden', isRoomMode() ? 'true' : 'false'); } catch (e0) {}
    paintRoomHeader();
    paintBubbles();
  }
  function paintRoomHeader() {
    if (!els.roomStat) return;
    var my = langLabel(trState.myLang);
    var other = trState.myLang === 'ko' ? langLabel(trState.lang) : '🇰🇷 한국어';
    if (trState.role === 'guest') els.roomStat.textContent = '📱 2폰 연동 · 방 ' + (trState.room || '—') + ' · 내 언어 ' + my + ' · 상대 ' + other;
    else els.roomStat.textContent = '📱 2폰 연동 중 · 방 ' + (trState.room || '—') + ' · 내 언어 한국어 · 상대 ' + other;
  }

  /* ── TTS ─────────────────────────────────────────────────────────────────── */
  function speakTTS(text, lang, side) {
    text = String(text || ''); if (!text) return;
    trState.lastSpoken = { text: text, lang: lang, side: side || '', at: Date.now(), count: (trState.lastSpoken ? trState.lastSpoken.count : 0) + 1 };
    /* v832 — 말하기(TTS) 2상태 점등: 말하는 동안 data-speak-side → 초록/민트 펄스 */
    try {
      el.setAttribute('data-speak-side', side || '');
      clearTimeout(speakTTS._t);
      var _dur = Math.max(1600, Math.min(12000, text.length * 190));
      speakTTS._t = setTimeout(function () { try { if (el.getAttribute('data-speak-side') === (side || '')) el.removeAttribute('data-speak-side'); } catch (eT1) {} }, _dur);
    } catch (eSp0) {}
    try {
      var syn = window.speechSynthesis;
      if (!syn || typeof SpeechSynthesisUtterance === 'undefined') return;
      try { syn.cancel(); } catch (e0) {}
      var u = new SpeechSynthesisUtterance(text);
      u.lang = speechCode(lang); u.rate = 0.95; u.pitch = 1;
      u.onend = function () { try { if (el.getAttribute('data-speak-side') === (side || '')) el.removeAttribute('data-speak-side'); } catch (eE1) {} };
      syn.speak(u);
    } catch (e1) {}
  }
  function replay(side) {
    if (side === 'them') { if (trState.themText) speakTTS(trState.themText, trState.lang, 'them'); else toast('읽어 줄 문장이 아직 없어요'); }
    else if (side === 'me') { if (trState.meText) speakTTS(trState.meText, 'ko', 'me'); else toast('읽어 줄 문장이 아직 없어요'); }
    else { if (trState.roomText) speakTTS(trState.roomText, trState.myLang, 'room'); else toast('읽어 줄 문장이 아직 없어요'); }
  }

  /* ── 번역 엔진: 내장 사전 → /api/tr → 오프라인 폴백 ─────────────────────────── */
  function apiTranslate(text, from, to) {
    return new Promise(function (resolve) {
      var done = false;
      function fin(r) { if (!done) { done = true; resolve(r); } }
      try {
        var ctl = (typeof AbortController === 'function') ? new AbortController() : null;
        var tm = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e0) {} }, 4500) : null;
        fetch(W + '/api/tr', {
          method: 'POST', mode: 'cors', cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: text, from: from, to: to }),
          signal: ctl ? ctl.signal : undefined
        }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
          if (tm) clearTimeout(tm);
          if (j && j.ok !== false && typeof j.translated === 'string' && j.translated.trim()) fin({ ok: true, out: j.translated.trim(), engine: 'api-816p' });
          else fin({ ok: false, out: '', engine: 'api-fail' });
        })['catch'](function () { if (tm) clearTimeout(tm); fin({ ok: false, out: '', engine: 'api-fail' }); });
      } catch (e1) { fin({ ok: false, out: '', engine: 'api-fail' }); }
    });
  }
  function translate(text, from, to) {
    text = String(text || '').trim();
    if (!text) return Promise.resolve({ ok: false, out: '', engine: 'empty' });
    if (from === to) return Promise.resolve({ ok: true, out: text, engine: 'same' });
    var d = dictLookup(text, from, to);
    if (d) return Promise.resolve({ ok: true, out: d, engine: 'dict' });
    if (!trState.useApi || trState.offline) return Promise.resolve({ ok: false, out: '', engine: 'offline' });
    return apiTranslate(text, from, to).then(function (r) {
      if (!r.ok) trState.offline = true;   /* 한 번 실패하면 이번 세션은 내장 사전으로 즉시 폴백 */
      return r;
    });
  }
  var OFFLINE_NOTE = '⚠ 오프라인 — 번역 서버에 연결되지 않아 내장 현장 문구로만 통역돼요. 아래 1탭 문구 칩을 눌러 주세요.';

  /* ── 모드① 1폰 마주보기 — 보내기 ──────────────────────────────────────────── */
  var sendSeq = 0;
  function sendSingle(side, text) {
    text = String(text || '').trim(); if (!text) return Promise.resolve();
    var seq = ++sendSeq;
    var lang = trState.lang;
    if (side === 'me') {
      setBubble('me', text, '');
      return translate(text, 'ko', lang).then(function (r) {
        if (seq !== sendSeq) return;
        if (r.ok) {
          setBubble('them', r.out, text); trState.lastEngine = r.engine;
          speakTTS(r.out, lang, 'them');
        } else {
          setSub('me', OFFLINE_NOTE); toast(OFFLINE_NOTE); trState.lastEngine = 'offline';
        }
        logAct({ side: 'me', src: text, out: r.out || '', from: 'ko', to: lang, ok: !!r.ok, engine: r.engine });
      });
    }
    setBubble('them', text, '');
    return translate(text, lang, 'ko').then(function (r2) {
      if (seq !== sendSeq) return;
      if (r2.ok) {
        setBubble('me', r2.out, text); trState.lastEngine = r2.engine;
        speakTTS(r2.out, 'ko', 'me');
      } else {
        setSub('them', OFFLINE_NOTE); toast(OFFLINE_NOTE); trState.lastEngine = 'offline';
      }
      logAct({ side: 'them', src: text, out: r2.out || '', from: lang, to: 'ko', ok: !!r2.ok, engine: r2.engine });
    });
  }

  /* ── 모드② 각자 폰(QR/링크 2폰) — 방 코드·BroadcastChannel + /api/tr/room 초안 ── */
  function localCode() {
    var abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
    for (var i = 0; i < 5; i++) s += abc.charAt(Math.floor(Math.random() * abc.length));
    return 'TR-' + s;
  }
  var tmpSeq = 0;
  function openChannel(code) {
    try { if (trState.bc) { trState.bc.close(); trState.bc = null; } } catch (e0) {}
    if (!code || typeof BroadcastChannel === 'undefined') return;
    try {
      var bc = new BroadcastChannel('rk-tr-' + code);
      bc.onmessage = function (ev) { try { handleRemote(ev.data || {}); } catch (e1) {} };
      trState.bc = bc;
    } catch (e2) { trState.bc = null; }
  }
  function postTr(path, payload) {
    if (!trState.useApi) return Promise.resolve(null);
    try {
      var ctl = (typeof AbortController === 'function') ? new AbortController() : null;
      var tm = ctl ? setTimeout(function () { try { ctl.abort(); } catch (e0) {} }, 3500) : null;
      return fetch(W + path, { method: 'POST', mode: 'cors', cache: 'no-store', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (tm) clearTimeout(tm); return j; })['catch'](function () { if (tm) clearTimeout(tm); return null; });
    } catch (e1) { return Promise.resolve(null); }
  }
  function ensureRoom() {
    if (trState.room) return Promise.resolve(trState.room);
    return postTr('/api/tr/room', { lang: trState.lang, role: 'host' }).then(function (j) {
      var code = (j && j.ok && j.code && /^[A-Z0-9-]{5,12}$/.test(String(j.code))) ? String(j.code) : localCode();
      trState.room = code; trState.role = 'host'; trState.myLang = 'ko';
      openChannel(code);
      applyMode(); renderChips();
      return code;
    });
  }
  function buildLink(code) {
    return location.origin + location.pathname + '?tr=' + encodeURIComponent(code) + '&role=guest&lang=' + encodeURIComponent(trState.lang);
  }
  function sendRoom(text) {
    text = String(text || '').trim(); if (!text) return Promise.resolve();
    if (!isRoomMode()) { return sendSingle('me', text); }
    var meLang = trState.myLang;
    var otherLang = meLang === 'ko' ? trState.lang : 'ko';
    setBubble('room', text, '');
    return translate(text, meLang, otherLang).then(function (r) {
      var out = r.ok ? r.out : '';
      setSub('room', r.ok ? out : OFFLINE_NOTE);
      if (!r.ok) toast(OFFLINE_NOTE);
      trState.lastEngine = r.engine;
      var msg = { kind: 'tr-msg', code: trState.room, from: trState.role, srcLang: meLang, tgtLang: otherLang, src: text, out: out, ok: !!r.ok, ts: Date.now(), seq: ++tmpSeq };
      try { if (trState.bc) trState.bc.postMessage(msg); } catch (e0) {}
      /* 실서버 Worker 방 릴레이 초안 — 미연결(로컬)이면 조용히 무시 */
      postTr('/api/tr/room/msg', { code: trState.room, role: trState.role, lang: meLang, text: text, out: out, ok: !!r.ok });
      logAct({ side: 'room-send', src: text, out: out, from: meLang, to: otherLang, ok: !!r.ok, engine: r.engine });
    });
  }
  function handleRemote(msg) {
    if (!msg || msg.kind !== 'tr-msg') return;
    if (!trState.room || (msg.code && msg.code !== trState.room)) return;
    if (msg.from === trState.role) return;
    var show = msg.ok && msg.out ? msg.out : msg.src;
    setBubble('room', show, msg.ok ? msg.src : '⚠ 상대 문장 번역 실패(오프라인)');
    if (msg.ok && msg.out) speakTTS(msg.out, trState.myLang, 'room');
    trState.lastEngine = msg.ok ? 'room-relay' : 'offline';
    logAct({ side: 'room-recv', src: msg.src, out: msg.out || '', from: msg.srcLang, to: msg.tgtLang, ok: !!msg.ok });
  }

  /* ── QR 팝업 ──────────────────────────────────────────────────────────────── */
  function openQr() {
    if (!els || !el) return Promise.resolve('');
    return ensureRoom().then(function (code) {
      var link = buildLink(code);
      trState.qrCode = code; trState.qrLink = link; trState.qrOpen = true;
      els.qrCode.textContent = code;
      els.qrLink.value = link;
      try { drawQr(els.qrCanvas, link); } catch (e0) {}
      els.qr.hidden = false;
      paintRoomHeader();
      return code;
    });
  }
  function closeQr() {
    if (!els || !els.qr) return;
    trState.qrOpen = false;
    els.qr.hidden = true;
  }

  /* ── 마이크(SpeechRecognition) ────────────────────────────────────────────── */
  function recSupported() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); }
  function stopRec() {
    try { if (trState.rec) { trState.rec.onend = null; trState.rec.onresult = null; trState.rec.onerror = null; trState.rec.stop(); } } catch (e0) {}
    trState.rec = null; trState.recSide = '';
    try { els.meMic.classList.remove('is-rec'); els.themMic.classList.remove('is-rec'); els.roomMic.classList.remove('is-rec'); } catch (e1) {}
    try { el.removeAttribute('data-rec-side'); } catch (e2) {}
  }
  function toggleRec(side) {
    if (trState.recSide === side && trState.rec) { stopRec(); toast('듣기를 멈췄어요'); return; }
    stopRec();
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast('이 브라우저는 음성 인식을 지원하지 않아요 — 아래 입력칸에 직접 적어 주세요');
      var inp = side === 'them' ? els.themInput : (side === 'room' ? els.roomInput : els.meInput);
      try { inp.focus(); } catch (eF) {}
      return;
    }
    try {
      var rec = new SR();
      rec.lang = side === 'them' ? speechCode(trState.lang) : (side === 'room' ? speechCode(trState.myLang) : 'ko-KR');
      rec.interimResults = false; rec.maxAlternatives = 1; rec.continuous = false;
      rec.onresult = function (ev) {
        var txt = '';
        try { txt = String(ev.results[0][0].transcript || '').trim(); } catch (e0) {}
        if (txt) {
          if (side === 'room') sendRoom(txt); else sendSingle(side, txt);
        }
      };
      rec.onerror = function (ev) { try { toast('음성 인식 실패(' + (ev && ev.error || 'error') + ') — 아래 칸에 직접 입력해 주세요'); } catch (e1) {} stopRec(); };
      rec.onend = function () { stopRec(); };
      trState.rec = rec; trState.recSide = side;
      var btn = side === 'them' ? els.themMic : (side === 'room' ? els.roomMic : els.meMic);
      if (btn) btn.classList.add('is-rec');
      try { el.setAttribute('data-rec-side', side); } catch (eR0) {}
      rec.start();
      toast('듣고 있어요 — 말해 주세요');
    } catch (e2) { toast('마이크를 시작하지 못했어요 — 아래 칸에 직접 입력해 주세요'); stopRec(); }
  }
  function submitFrom(side) {
    var inp = side === 'them' ? els.themInput : (side === 'room' ? els.roomInput : els.meInput);
    var v = inp ? String(inp.value || '').trim() : '';
    if (!v) { toast('말하거나 입력칸에 적어 주세요'); return; }
    if (inp) inp.value = '';
    if (side === 'room') sendRoom(v); else sendSingle(side, v);
  }

  /* ── 열기 / 닫기 / LIFO ───────────────────────────────────────────────────── */
  function isTrOpen() { return !!(el && !el.hidden && trState.open); }
  function stackHas(id) {
    try {
      var st = (window.__talk && window.__talk.rkStack) || [];
      var key = 'x:' + id;
      for (var i = 0; i < st.length; i++) if (st[i].key === key) return true;
    } catch (e0) {}
    return false;
  }
  function lifoPush(id, fn) { try { if (typeof window.rkHistPushFn === 'function') window.rkHistPushFn(id, fn); } catch (e0) {} }
  function lifoWithdraw(id) { try { if (typeof window.rkHistWithdraw === 'function') window.rkHistWithdraw(id); } catch (e0) {} }

  var histTick = 0;
  function syncTrHist() {
    if (!el) return;
    var open = isTrOpen(), qr = !!trState.qrOpen;
    if (open && !stackHas('rktr')) { lifoPush('rktr', function () { closeTr(); }); return; }
    if (qr && !stackHas('rktrqr')) { lifoPush('rktrqr', function () { closeQr(); }); return; }
    if (!qr && stackHas('rktrqr')) { lifoWithdraw('rktrqr'); return; }
    if (!open && stackHas('rktr')) { lifoWithdraw('rktr'); return; }
  }

  function openTr(opts) {
    if (!el) buildUi();
    opts = opts || {};
    if (opts.room) {
      trState.room = String(opts.room); trState.role = (opts.role === 'host') ? 'host' : 'guest';
      if (opts.lang) trState.lang = normLang(opts.lang);
      trState.myLang = (trState.role === 'guest') ? trState.lang : 'ko';
      trState.flip = (trState.role === 'host') ? trState.flip : true;
      openChannel(trState.room);
    } else if (opts.single !== false) {
      if (!trState.room) { trState.role = ''; trState.myLang = 'ko'; }
    }
    trState.open = true;
    el.hidden = false;
    applyMode(); renderChips(); setLang(trState.lang); setFlip(trState.flip);
    syncTrHist();
    return true;
  }
  function closeTr() {
    if (!el) return;
    trState.open = false;
    el.hidden = true;
    if (trState.qrOpen) closeQr();
    stopRec();
    try { if (trState.bc) { trState.bc.close(); trState.bc = null; } } catch (e0) {}
    trState.room = ''; trState.role = ''; trState.myLang = 'ko';
    try { if (stackHas('rktrqr')) lifoWithdraw('rktrqr'); } catch (e1) {}
    try { if (stackHas('rktr')) lifoWithdraw('rktr'); } catch (e2) {}
    applyMode();
  }

  /* ══ 순수 JS QR 인코더 (바이트 모드 · ECC L · 버전 1~10 · 마스크 자동) ══════════ */
  var QR_CAP = [17, 32, 53, 78, 106, 134, 154, 192, 230, 271];          /* 바이트 모드 최대 글자수 (ECC L) */
  var QR_DATA = [19, 34, 55, 80, 108, 136, 156, 194, 232, 274];         /* 데이터 코드워드 합 */
  var QR_EC = [7, 10, 15, 20, 26, 18, 20, 24, 30, 18];                  /* 블록당 EC 코드워드 */
  var QR_BLOCKS = [ [[1, 19]], [[1, 34]], [[1, 55]], [[1, 80]], [[1, 108]], [[2, 68]], [[2, 78]], [[2, 97]], [[2, 116]], [[2, 68], [2, 69]] ];
  var QR_ALIGN = { 1: [], 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };
  var QR_EXP = [], QR_LOG = [];
  (function () {
    var x = 1;
    for (var i = 0; i < 255; i++) { QR_EXP[i] = x; QR_LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d; }
    for (var j = 255; j < 512; j++) QR_EXP[j] = QR_EXP[j - 255];
  })();
  function qrMul(a, b) { if (!a || !b) return 0; return QR_EXP[QR_LOG[a] + QR_LOG[b]]; }
  function qrGen(n) {
    var g = [1];
    for (var i = 0; i < n; i++) {
      var ng = new Array(g.length + 1); for (var z = 0; z < ng.length; z++) ng[z] = 0;
      for (var j = 0; j < g.length; j++) { ng[j] ^= qrMul(g[j], 1); ng[j + 1] ^= qrMul(g[j], QR_EXP[i]); }
      g = ng;
    }
    return g;
  }
  function qrRs(data, ecLen) {
    var gen = qrGen(ecLen);
    var res = data.slice(); for (var i = 0; i < ecLen; i++) res.push(0);
    for (var a = 0; a < data.length; a++) {
      var f = res[a]; if (!f) continue;
      for (var b = 0; b < gen.length; b++) res[a + b] ^= qrMul(gen[b], f);
    }
    return res.slice(data.length);
  }
  function qrBchTypeInfo(data) {   /* 15-bit format info */
    var d = data << 10;
    while (qrBitLen(d) - qrBitLen(0x537) >= 0) d ^= (0x537 << (qrBitLen(d) - qrBitLen(0x537)));
    return ((data << 10) | d) ^ 0x5412;
  }
  function qrBchTypeNumber(data) { /* 18-bit version info */
    var d = data << 12;
    while (qrBitLen(d) - qrBitLen(0x1f25) >= 0) d ^= (0x1f25 << (qrBitLen(d) - qrBitLen(0x1f25)));
    return (data << 12) | d;
  }
  function qrBitLen(v) { var n = 0; while (v) { n++; v >>>= 1; } return n; }
  function qrMaskFn(m, r, c) {
    switch (m) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return (r * c) % 2 + (r * c) % 3 === 0;
      case 6: return ((r * c) % 2 + (r * c) % 3) % 2 === 0;
      default: return ((r + c) % 2 + (r * c) % 3) % 2 === 0;
    }
  }
  function rkQrMatrix(text) {
    var bytes = [];
    var s = String(text || '');
    for (var i = 0; i < s.length; i++) {
      var cc = s.charCodeAt(i);
      if (cc < 0x80) bytes.push(cc);
      else if (cc < 0x800) { bytes.push(0xc0 | (cc >> 6), 0x80 | (cc & 63)); }
      else { bytes.push(0xe0 | (cc >> 12), 0x80 | ((cc >> 6) & 63), 0x80 | (cc & 63)); }
    }
    var v = 1; while (v <= 10 && bytes.length > QR_CAP[v - 1]) v++;
    if (v > 10) return null;
    var size = 21 + 4 * (v - 1);
    var totalData = QR_DATA[v - 1], ecLen = QR_EC[v - 1];
    /* 1) 비트 스트림 */
    var bits = [];
    function put(val, len) { for (var k = len - 1; k >= 0; k--) bits.push((val >>> k) & 1); }
    put(4, 4);
    put(bytes.length, v >= 10 ? 16 : 8);
    for (var i2 = 0; i2 < bytes.length; i2++) put(bytes[i2], 8);
    var capBits = totalData * 8;
    var term = Math.min(4, Math.max(0, capBits - bits.length));
    for (var t2 = 0; t2 < term; t2++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);
    var dataCw = [];
    for (var i3 = 0; i3 < bits.length; i3 += 8) {
      var b8 = 0; for (var k2 = 0; k2 < 8; k2++) b8 = (b8 << 1) | bits[i3 + k2];
      dataCw.push(b8);
    }
    var pads = [0xec, 0x11], pi = 0;
    while (dataCw.length < totalData) { dataCw.push(pads[pi & 1]); pi++; }
    /* 2) 블록 분할 + RS + 인터리브 */
    var groups = QR_BLOCKS[v - 1], blocks = [], off = 0;
    for (var g2 = 0; g2 < groups.length; g2++) {
      for (var nb = 0; nb < groups[g2][0]; nb++) {
        var len = groups[g2][1];
        var d = dataCw.slice(off, off + len); off += len;
        blocks.push({ d: d, e: qrRs(d, ecLen) });
      }
    }
    var out = [], maxD = 0;
    blocks.forEach(function (b) { if (b.d.length > maxD) maxD = b.d.length; });
    for (var c2 = 0; c2 < maxD; c2++) blocks.forEach(function (b) { if (c2 < b.d.length) out.push(b.d[c2]); });
    for (var c3 = 0; c3 < ecLen; c3++) blocks.forEach(function (b) { out.push(b.e[c3]); });
    /* 3) 매트릭스 (null=데이터 자리, 0/1=기능 모듈) */
    var M = [], F = [];
    for (var r = 0; r < size; r++) { M.push(new Array(size)); F.push(new Array(size)); for (var c = 0; c < size; c++) { M[r][c] = 0; F[r][c] = false; } }
    function setF(r, c, val) { if (r < 0 || c < 0 || r >= size || c >= size) return; M[r][c] = val ? 1 : 0; F[r][c] = true; }
    function finder(r0, c0) {
      for (var dr = -1; dr <= 7; dr++) for (var dc = -1; dc <= 7; dc++) {
        var rr = r0 + dr, ccc = c0 + dc; if (rr < 0 || ccc < 0 || rr >= size || ccc >= size) continue;
        var inner = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        var dark = inner && ((dr === 0 || dr === 6 || dc === 0 || dc === 6) || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setF(rr, ccc, dark);
      }
    }
    finder(0, 0); finder(0, size - 7); finder(size - 7, 0);
    /* 타이밍 */
    for (var i4 = 8; i4 <= size - 9; i4++) { setF(6, i4, i4 % 2 === 0); setF(i4, 6, i4 % 2 === 0); }
    /* 정렬 패턴 */
    var al = QR_ALIGN[v];
    for (var ai = 0; ai < al.length; ai++) for (var aj = 0; aj < al.length; aj++) {
      var ar = al[ai], ac = al[aj];
      if ((ar === 6 && ac === 6) || (ar === 6 && ac === size - 7) || (ar === size - 7 && ac === 6)) continue;
      for (var dr2 = -2; dr2 <= 2; dr2++) for (var dc2 = -2; dc2 <= 2; dc2++) {
        var dark2 = Math.max(Math.abs(dr2), Math.abs(dc2)) !== 1;
        setF(ar + dr2, ac + dc2, dark2);
      }
    }
    /* 포맷·버전 영역 예약 */
    for (var i5 = 0; i5 < 9; i5++) { if (i5 !== 6) { F[i5][8] = true; F[8][i5] = true; } }
    for (var i6 = 0; i6 < 8; i6++) { F[8][size - 1 - i6] = true; F[size - 1 - i6][8] = true; }
    F[size - 8][8] = true; M[size - 8][8] = 1;
    if (v >= 7) {
      for (var i7 = 0; i7 < 18; i7++) {
        F[Math.floor(i7 / 3)][i7 % 3 + size - 8 - 3] = true;
        F[i7 % 3 + size - 8 - 3][Math.floor(i7 / 3)] = true;
      }
    }
    /* 데이터 배치 + 마스크 (8가지 중 페널티 최소) */
    function build(mask) {
      var G = []; for (var r2 = 0; r2 < size; r2++) { G.push(M[r2].map(function (x) { return x; })); }
      var inc = -1, row = size - 1, bi = 7, by = 0;
      for (var col = size - 1; col > 0; col -= 2) {
        if (col === 6) col--;
        while (true) {
          for (var c4 = 0; c4 < 2; c4++) {
            var cc2 = col - c4;
            if (!F[row][cc2]) {
              var dark3 = false;
              if (by < out.length) dark3 = (((out[by] >>> bi) & 1) === 1);
              if (qrMaskFn(mask, row, cc2)) dark3 = !dark3;
              G[row][cc2] = dark3 ? 1 : 0;
              bi--; if (bi === -1) { by++; bi = 7; }
            }
          }
          row += inc;
          if (row < 0 || row >= size) { row -= inc; inc = -inc; break; }
        }
      }
      /* 포맷 정보 (ECC L = 01) */
      var fmt = qrBchTypeInfo((0x01 << 3) | mask);
      for (var i8 = 0; i8 < 15; i8++) {
        var mod = ((fmt >> i8) & 1) === 1;
        if (i8 < 6) G[i8][8] = mod ? 1 : 0;
        else if (i8 < 8) G[i8 + 1][8] = mod ? 1 : 0;
        else G[size - 15 + i8][8] = mod ? 1 : 0;
        if (i8 < 8) G[8][size - i8 - 1] = mod ? 1 : 0;
        else if (i8 < 9) G[8][15 - i8 - 1 + 1] = mod ? 1 : 0;
        else G[8][15 - i8 - 1] = mod ? 1 : 0;
      }
      G[size - 8][8] = 1;
      if (v >= 7) {
        var vbits = qrBchTypeNumber(v);
        for (var i9 = 0; i9 < 18; i9++) {
          var vmod = ((vbits >> i9) & 1) === 1 ? 1 : 0;
          G[Math.floor(i9 / 3)][i9 % 3 + size - 8 - 3] = vmod;
          G[i9 % 3 + size - 8 - 3][Math.floor(i9 / 3)] = vmod;
        }
      }
      return G;
    }
    function penalty(G) {
      var p = 0, r3, c5;
      for (r3 = 0; r3 < size; r3++) {
        var run = 1, prev = G[r3][0];
        for (c5 = 1; c5 < size; c5++) { if (G[r3][c5] === prev) run++; else { if (run >= 5) p += 3 + (run - 5); prev = G[r3][c5]; run = 1; } }
        if (run >= 5) p += 3 + (run - 5);
      }
      for (c5 = 0; c5 < size; c5++) {
        var run2 = 1, prev2 = G[0][c5];
        for (r3 = 1; r3 < size; r3++) { if (G[r3][c5] === prev2) run2++; else { if (run2 >= 5) p += 3 + (run2 - 5); prev2 = G[r3][c5]; run2 = 1; } }
        if (run2 >= 5) p += 3 + (run2 - 5);
      }
      for (r3 = 0; r3 < size - 1; r3++) for (c5 = 0; c5 < size - 1; c5++) {
        var v0 = G[r3][c5]; if (v0 === G[r3][c5 + 1] && v0 === G[r3 + 1][c5] && v0 === G[r3 + 1][c5 + 1]) p += 3;
      }
      var darkCnt = 0;
      for (r3 = 0; r3 < size; r3++) for (c5 = 0; c5 < size; c5++) darkCnt += G[r3][c5];
      p += Math.floor(Math.abs(darkCnt * 100 / (size * size) - 50) / 5) * 10;
      return p;
    }
    var best = null, bestP = 1e9;
    for (var mk = 0; mk < 8; mk++) {
      var G2 = build(mk), p2 = penalty(G2);
      if (p2 < bestP) { bestP = p2; best = G2; }
    }
    return best;
  }
  function drawQr(canvas, text) {
    var m = rkQrMatrix(text); if (!m) return false;
    var n = m.length, quiet = 4, total = n + quiet * 2;
    var px = Math.floor(canvas.width / total), off = Math.floor((canvas.width - px * total) / 2);
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#06203a';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (m[r][c]) ctx.fillRect(off + (c + quiet) * px, off + (r + quiet) * px, px, px);
    try { canvas.setAttribute('data-qr-len', String(text.length)); canvas.setAttribute('data-qr-size', String(n)); } catch (e0) {}
    return true;
  }

  /* ── 초기화 · URL(?tr=방코드&role=guest&lang=…) 자동 진입 ──────────────────── */
  function startUrlJoin() {
    var qs;
    try { qs = new URLSearchParams(location.search); } catch (e0) { return; }
    var code = qs.get('tr');
    if (!code) return;
    var role = qs.get('role') === 'host' ? 'host' : 'guest';
    var lang = normLang(qs.get('lang') || 'vi');
    var tries = 0;
    function go() {
      tries++;
      var ready = !!(window.__talk && window.__talk.openView && document.getElementById('talkRoot'));
      if (ready || tries > 60) {
        openTr({ room: code, role: role, lang: lang });
      } else setTimeout(go, 200);
    }
    go();
  }

  window.rk816pTrOpen = function (opts) { return openTr(opts || {}); };
  window.__rk816pTrOpen = window.rk816pTrOpen;   /* 검증·보조 별칭 */
  window.__rk816pTrClose = closeTr;
  window.__rk816p = {
    version: VERSION,
    open: openTr, close: closeTr,
    state: function () {
      return {
        version: VERSION, open: isTrOpen(), room: trState.room, role: trState.role, lang: trState.lang, myLang: trState.myLang,
        flip: trState.flip, meText: trState.meText, themText: trState.themText, meSub: trState.meSub, themSub: trState.themSub,
        roomText: trState.roomText, roomSub: trState.roomSub,
        qrOpen: !!trState.qrOpen, qrCode: trState.qrCode, qrLink: trState.qrLink,
        roomMode: isRoomMode(), engine: trState.lastEngine, offline: trState.offline, useApi: trState.useApi,
        recSupported: recSupported(), logs: trState.logs.slice(-8), lastSpoken: trState.lastSpoken,
        lifo: (window.__talk && window.__talk.rkStack ? window.__talk.rkStack.map(function (x) { return x.key; }) : []),
        langs: LANGS.map(function (l) { return l.c; }),
        chips: Array.prototype.map.call(document.querySelectorAll('#rktChips .rkt-chip'), function (b) { return b.textContent; })
      };
    },
    send: function (side, text) { return side === 'room' ? sendRoom(text) : sendSingle(side, text); },
    sendRoom: sendRoom,
    setLang: setLang, setFlip: setFlip, openQr: openQr, closeQr: closeQr,
    translate: function (text, from, to) { return translate(text, from, to); },
    apiTranslate: apiTranslate,
    qrMatrix: rkQrMatrix,
    drawQr: drawQr,
    _dictLookup: dictLookup
  };

  function init() {
    buildUi();
    setLang(trState.lang); setFlip(true); renderChips(); paintBubbles();
    setInterval(syncTrHist, 150);
    startUrlJoin();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
