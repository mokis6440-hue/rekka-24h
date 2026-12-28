/* ══════════════════════════════════════════════════════════════════════════════
   rk-v845.js — v845 로컬 미리보기(커밋·푸시·서버 배포 금지 · worker.js 무수정)
     1. «말로 다 한다» 음성방 — 레키 상단 우측 하늘(평상시) / 자막 박스 뜨면 자막 박스 안에 작게
        · 문서·요금표 요청 → 기존 투명 레키 서류 액션(rk836.towOpen doc) 연결
        · 마이크 거부 · 연속 무응답 · TTS 재생 실패 · 11초 침묵 → 안내 1줄 + «레키와 대화» 톡방 자동 전환
     2. «레키와 대화» 글쓰기 — 하단 3버튼 숨김 + 즉시 입력칸 포커스 + «아직 안 들렸어요» 큰 말풍선 중복 숨김
     3. 바로출동 — 상단 1묶음 바 · 하단 1개 통합 독 · 시트 열림 → 뒤 지도 캡슐 숨김 + 진한 다크 유리 · 이모지→라인 SVG
     4. 4분할 CCTV — playing/canplay 즉시 로딩 안내 숨김 · 고속도로/국도 분리 전환 · 파장 애니메이션 복구
     5. 표준요금 계산서 — 9개 행 왼쪽 아이콘 → 깔끔한 원형 불빛 점(11px · halo · 색 구분 #178160/#178165)
     6. 만능 카메라 — 핀치 줌 · 1×/2×/3× · 좌측 세로 줌 게이지(1.0~5.0×) · 썸네일 · 슬림 편집 바 · 문서 원근 보정 강화
     7. 쓰임 고르기 [다른 용도] → 직접 입력 칸(원하는 용도를 직접 적어 주세요 · 적용·저장 → 키워드 매칭 이동/저장)
   검증용 API: window.__rk845.state()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk845) return;
  var V = '845';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function htmlEl() { return document.documentElement; }
  function rootEl() { return id('talkRoot'); }
  function talk() { try { return window.__talk || null; } catch (e) { return null; } }
  function cam() { try { return window.__talkCam || null; } catch (e) { return null; } }
  function log(k, v) { try { window['__rk845_' + k] = v; } catch (e) {} }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function svg(inner, sw) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var IC = {
    /* #178076 «견인차는 후크만» → #178130 «굵고 묵직한 크레인 후크» — 위쪽 도르래(시브) 블록(둥근 사각 + 원형 축) + 짧은 샤프트 + 두꺼운 강철 후크 + 끝단 안전 래치(대각 막대) */
    hook: svg('<g transform="translate(-0.13 0.55) scale(1.08)"><rect x="5.4" y="1.4" width="13.2" height="5" rx="2.2" stroke-width="2.2"/><circle cx="12" cy="3.9" r="1.5" fill="currentColor" stroke="none"/><path d="M13 6.8v9.2a3.8 3.8 0 1 1-5.05-4.5" stroke-width="3.1"/><path d="M8.5 12.35 12.7 11.25" stroke-width="1.5"/></g>', 2.6),
    car: svg('<path d="M3.6 15.6l1.5-4.4A2 2 0 0 1 7 9.8h10a2 2 0 0 1 1.9 1.4l1.5 4.4v3H3.6z"/><circle cx="7.6" cy="18.2" r="1.5"/><circle cx="16.4" cy="18.2" r="1.5"/>', 1.8),
    building: svg('<rect x="5.2" y="3.6" width="13.6" height="16.8" rx="1.6"/><path d="M9 8h2M13 8h2M9 12h2M13 12h2M10.4 20.4v-3.6h3.2v3.6"/>', 1.7),
    wrench: svg('<path d="M14.7 3.4a5.3 5.3 0 0 0-4.9 7.3L3.1 17.4a2.2 2.2 0 0 0 3.1 3.1l6.7-6.7a5.3 5.3 0 0 0 7.3-4.9l-3 3-2.6-2.6z"/>', 1.7),
    crane: svg('<path d="M3.6 20.4h16.8"/><path d="M6.4 20.4V9.2l10.8-4.6"/><path d="M17.2 4.6v4.8"/><path d="M15.8 9.6a2 2 0 1 0 2.8 0"/><path d="M6.4 12.4h4.8v8"/><circle cx="6.4" cy="20.4" r="0.6" fill="currentColor"/>', 1.7),
    bolt: svg('<path d="M13.4 2.6 5.2 13.5h5.6l-1 7.9 8.2-11h-5.6l1-7.8z"/>', 1.7),
    receipt: svg('<path d="M6.4 3.6h11.2v17l-2.2-1.3-2.2 1.3-2.2-1.3-2.2 1.3-2.4-1.3z"/><path d="M9 8.4h6M9 12h6M9 15.6h3.6"/>', 1.7),
    doc: svg('<path d="M6.4 3.6h7.6l4.6 4.6v12.2H6.4z"/><path d="M14 3.6v4.6h4.6M9.2 12.4h6.2M9.2 15.6h6.2"/>', 1.7),
    camera: svg('<path d="M3.6 8.4h2.7l1.3-2.1h6.8l1.3 2.1h2.7c.8 0 1.4.6 1.4 1.4v7.2c0 .8-.6 1.4-1.4 1.4H3.6c-.8 0-1.4-.6-1.4-1.4V9.8c0-.8.6-1.4 1.4-1.4z"/><circle cx="12" cy="13.1" r="3.1"/>', 1.7),
    image: svg('<rect x="3.4" y="4.8" width="17.2" height="14.4" rx="2.6"/><circle cx="8.7" cy="9.6" r="1.6"/><path d="m4.4 17.6 4.6-4.6a2 2 0 0 1 2.8 0l4.4 4.4"/>', 1.7),
    shield: svg('<path d="M12 2.9 4.6 5.6v6c0 4.4 3 8.2 7.4 9.5 4.4-1.3 7.4-5.1 7.4-9.5v-6z"/><path d="M8.8 12l2.2 2.2 4.2-4.4"/>', 1.7),
    save: svg('<path d="M5 3.6h11l3 3v13.8H5z"/><path d="M8.4 3.6v4.8h6.4V3.6M8.4 20.4v-5.6h7.2v5.6"/>', 1.7),
    share: svg('<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', 1.7),
    print: svg('<path d="M7 8V3.6h10V8"/><rect x="3.6" y="8" width="16.8" height="8.4" rx="1.6"/><path d="M7 14h10v6.4H7z"/>', 1.7),
    clip: svg('<path d="M15.6 7.6 8.8 14.4a2.2 2.2 0 0 0 3.1 3.1l7.3-7.3a4 4 0 0 0-5.7-5.7L6 11.8a5.6 5.6 0 0 0 7.9 7.9l5.2-5.2"/>', 1.7),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>', 1.7),
    pen: svg('<path d="M15.6 3.9a2.2 2.2 0 0 1 3.1 3.1L8.4 17.3l-4.1 1 1-4.1Z"/><path d="M14.2 5.3 17.3 8.4"/>', 1.7),
    check: svg('<path d="M4.8 12.6 9.6 17.4 19.2 6.6"/>', 2),
    globe: svg('<circle cx="12" cy="12" r="8.3"/><path d="M3.7 12h16.6"/><path d="M12 3.7c2.2 2.2 3.4 5.1 3.4 8.3s-1.2 6.1-3.4 8.3c-2.2-2.2-3.4-5.1-3.4-8.3S9.8 5.9 12 3.7Z"/>', 1.7),
    users: svg('<circle cx="9.1" cy="8.2" r="3.1"/><path d="M3.5 19.7c0-3.1 2.5-5.5 5.6-5.5s5.6 2.4 5.6 5.5"/><path d="M15.9 5.4a3.1 3.1 0 0 1 0 5.6M17.6 14.7c1.9.6 3.1 2.5 3.1 5"/>', 1.7),
    phone: svg('<path d="M21.6 16.8v2.6a2 2 0 0 1-2.2 2 19.4 19.4 0 0 1-8.5-3 19.1 19.1 0 0 1-5.9-5.9 19.4 19.4 0 0 1-3-8.6 2 2 0 0 1 2-2.2h2.6a2 2 0 0 1 2 1.7c.1.9.3 1.7.6 2.5a2 2 0 0 1-.5 2.1l-1.1 1.1a15.4 15.4 0 0 0 5.9 5.9l1.1-1.1a2 2 0 0 1 2.1-.5c.8.3 1.6.5 2.5.6a2 2 0 0 1 1.7 2Z"/>', 1.7),
    pin: svg('<path d="M12 21.2s6.7-6.6 6.7-10.9a6.7 6.7 0 1 0-13.4 0c0 4.3 6.7 10.9 6.7 10.9Z"/><circle cx="12" cy="10.2" r="2.5"/>', 1.7),
    mail: svg('<rect x="3.2" y="5.6" width="17.6" height="12.8" rx="2.2"/><path d="m3.6 7.2 8.4 6 8.4-6"/>', 1.7),
    map: svg('<path d="M9.2 4.4 3.4 6.6v11.4l5.8-2.2 5.6 2.2 5.8-2.2V4.4l-5.8 2.2z"/><path d="M9.2 4.4v11.4M14.8 6.6v11.4"/>', 1.7),
    search: svg('<circle cx="10.7" cy="10.7" r="6.3"/><path d="m15.4 15.4 4.5 4.5"/>', 1.7),
    crop: svg('<path d="M6.4 3.2v13a2 2 0 0 0 2 2h12.4"/><path d="M3.2 6.4h13a2 2 0 0 1 2 2v12.4"/>', 1.8),
    rotate: svg('<path d="M4.2 12a7.8 7.8 0 0 1 13.2-5.6L20 9"/><path d="M20.2 3.6V9h-5.4"/><path d="M19.8 12a7.8 7.8 0 0 1-13.2 5.6L4 15"/><path d="M3.8 20.4V15h5.4"/>', 1.8),
    text: svg('<path d="M5 5.4h14M12 5.4v13.2M9 18.6h6"/>', 1.8),
    zoomIn: svg('<circle cx="10.7" cy="10.7" r="6.3"/><path d="m15.4 15.4 4.5 4.5M10.7 8v5.4M8 10.7h5.4"/>', 1.8),
    zoomOut: svg('<circle cx="10.7" cy="10.7" r="6.3"/><path d="m15.4 15.4 4.5 4.5M8 10.7h5.4"/>', 1.8)
  };
  var EMOJI_IC = {
    '🌐': 'globe', '📷': 'camera', '👪': 'users', '👥': 'users', '📤': 'share', '📞': 'phone',
    '🎙️': 'mic', '🎙': 'mic', '📍': 'pin', '📩': 'mail', '🗺️': 'map', '🗺': 'map',
    '🚚': 'hook', '🚛': 'hook', '🏢': 'building', '🚗': 'car', '🔧': 'wrench', '🏗️': 'crane', '🏗': 'crane',
    '⚡': 'bolt', '🧾': 'receipt', '🖼️': 'image', '🖼': 'image', '🛡️': 'shield', '🛡': 'shield',
    '💾': 'save', '🖨️': 'print', '🖨': 'print', '📎': 'clip', '✍️': 'pen', '✍': 'pen', '✅': 'check', '🔍': 'search', '🎤': 'mic'
  };
  var EMOJI_RE = new RegExp('(' + Object.keys(EMOJI_IC).sort(function (a, b) { return b.length - a.length; }).join('|') + ')', 'g');

  var S = {
    lastTick: 0, ticks: 0,
    voice: { on: false, lastAct: 0, lastSig: '', fallbackAt: 0, lastUserTx: '', docAt: 0, sub: { l: 0, t: 0, s: 0 } },
    dupHidden: 0, writing: false,
    gn: { top: false, dock: false, sheet: false, svg: 0 },
    cctv: { seg: 0, playing: 0, switches: 0 },
    zoom: { v: 1, hw: false, dragging: false, pinch: null },
    useCustom: { open: false, last: null },
    toasts: []
  };

  /* ── 공용 토스트 ───────────────────────────────────────────────────────── */
  var toastT = 0;
  function uiToast(msg, ms) {
    var el = id('rk845Toast');
    if (!el) { el = document.createElement('div'); el.id = 'rk845Toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.textContent = String(msg || '');
    el.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { try { el.classList.remove('is-on'); } catch (e) {} }, ms || 2600);
    try { (window.__rk845_toasts = window.__rk845_toasts || []).push(String(msg || '')); } catch (e) {}
    log('Toast', String(msg || ''));
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     7. 쓰임 고르기 — [다른 용도] → 직접 입력 칸 → [적용·저장] 키워드 매칭 이동/저장
     ══════════════════════════════════════════════════════════════════════════ */
  var USE_MEMO_KEY = 'rk845_use_memo_v1';
  var USE_RULES = [
    { k: 'fee', re: /(요금|견인|계산|요금표|견적\s*계산|견적서\s*계산|표준\s*요금)/ },
    { k: 'stamp', re: /(도장|직인)/ },
    { k: 'car', re: /(내\s*차|등록증|차량\s*등록|차량\s*정보|차대번호|보험증권)/ },
    { k: 'equip', re: /(장비|대수|크레인|사고|투입|중복)/ },
    { k: 'doc', re: /(명함|영수증|견적|문서|계산서|세금계산서|영수|증명서|통장|계약서)/ },
    { k: 'plate', re: /(번호판|차번|번호)/ },
    { k: 'dash', re: /(계기판|경고등)/ },
    { k: 'part', re: /(부품|고장)/ },
    { k: 'hand', re: /(손글씨|손\s*글씨|필기)/ }
  ];
  function useMemoLoad() { try { var a = JSON.parse(localStorage.getItem(USE_MEMO_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function useMemoSave(o) { try { var a = useMemoLoad(); a.push(o); if (a.length > 30) a = a.slice(-30); localStorage.setItem(USE_MEMO_KEY, JSON.stringify(a)); } catch (e) {} }

  function fixOtherLabel() {
    var b = id('rk844uOther'); if (!b) return;
    if (String(b.textContent || '').trim() !== '다른 용도') b.textContent = '다른 용도';
    b.setAttribute('aria-label', '다른 용도 — 직접 적어서 쓰임 고르기');
  }
  function ensureUseCustom() {
    if (id('rk845UseCustom')) return id('rk845UseCustom');
    var card = q('#rk844Use .rk844u-card'); if (!card) return null;
    var box = document.createElement('div'); box.id = 'rk845UseCustom'; box.className = 'rk844u-custom';
    box.innerHTML = '<input id="rk845UseInput" type="text" autocomplete="off" enterkeyhint="done" maxlength="60" placeholder="원하는 용도를 직접 적어 주세요" aria-label="원하는 용도를 직접 적어 주세요">'
      + '<div class="rk844u-crow"><button type="button" id="rk845UseApply" class="rk844u-apply">적용·저장</button><button type="button" id="rk845UseClose">닫기</button></div>'
      + '<span class="rk844u-hint">예: 요금 계산 · 내 차 등록 · 도장 · 장비 대수 · 명함 · 영수증</span>';
    var ft = q('#rk844Use .rk844u-ft');
    if (ft && ft.parentNode) ft.parentNode.insertBefore(box, ft); else card.appendChild(box);
    return box;
  }
  function openUseCustom() {
    fixOtherLabel();
    var box = ensureUseCustom(); if (!box) return false;
    var card = q('#rk844Use .rk844u-card');
    box.classList.add('is-on');
    S.useCustom.open = true;
    var inp = id('rk845UseInput');
    if (inp) { try { inp.value = ''; } catch (e) {} requestAnimationFrame(function () { try { inp.focus(); } catch (e1) {} }); }
    log('UseCustomOpen', { at: now() });
    return true;
  }
  function closeUseCustom() {
    var box = id('rk845UseCustom'); if (box) box.classList.remove('is-on');
    S.useCustom.open = false;
  }
  function useCustomApply() {
    var inp = id('rk845UseInput');
    var txt = String((inp && inp.value) || '').replace(/\s+/g, ' ').trim();
    if (!txt) { uiToast('원하는 용도를 적어 주세요'); try { if (inp) inp.focus(); } catch (e) {} return false; }
    var kind = '';
    for (var i = 0; i < USE_RULES.length; i++) { if (USE_RULES[i].re.test(txt)) { kind = USE_RULES[i].k; break; } }
    S.useCustom.last = { text: txt, kind: kind || 'custom', at: now() };
    log('UseCustom', S.useCustom.last);
    var rk844 = window.__rk844;
    closeUseCustom();
    if (kind && rk844 && typeof rk844.chooseUse === 'function') {
      uiToast('「' + txt + '」 용도로 이동해요');
      try { rk844.chooseUse({ k: kind, label: txt, sub: '직접 적은 용도', ic: 'doc' }); } catch (e0) { log('UseCustomErr', String(e0)); }
      return true;
    }
    /* 그 외 자유 입력 — 사진 + 사용자 메모로 대화방/로컬 저장 후 안내 */
    var car = cam(); var shots = (car && car.getShots) ? car.getShots() : [];
    var last = shots.length ? shots[shots.length - 1] : null;
    useMemoSave({ memo: txt, at: now(), name: last ? '렉카연대_촬영_메모.jpg' : '' });
    try { if (rk844 && rk844.closeUseCard) rk844.closeUseCard(); } catch (e1) {}
    try { if (car && car.analyzeShot && last) car.analyzeShot(last.dataUrl, false); } catch (e2) {}
    try { if (car && car.close) car.close(); } catch (e3) {}
    try { var tk = talk(); if (tk && typeof tk.handleUserText === 'function') tk.handleUserText(txt, { via: 'text' }); } catch (e4) {}
    uiToast('사진과 메모 「' + txt + '」 를 대화방·이 기기에 저장했어요');
    return true;
  }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk844uOther')) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      openUseCustom();
      return;
    }
    if (t.closest('#rk845UseApply')) { e.preventDefault(); e.stopPropagation(); useCustomApply(); return; }
    if (t.closest('#rk845UseClose')) { e.preventDefault(); e.stopPropagation(); closeUseCustom(); return; }
  }, true);

  /* ═══════════════════════════════════════════════════════════════════════════
     1. «말로 다 한다» 음성방 — 레키 자막 박스 안 배치 · 서류 연출 · 막힘/침묵 자동 전환
     ══════════════════════════════════════════════════════════════════════════ */
  var DOC_REQ_RE = /(요금표|표준\s*요금|동의서|계산서|견적서|서류|문서)/;
  var DOC_PAGE_RE = /(계산서|요금표)/;
  function voiceDocPull(txt) {
    if (S.voice.docAt && now() - S.voice.docAt < 4000) return;
    S.voice.docAt = now();
    var room = id('rk816lRoom');
    if (room) { room.classList.add('rk845-doc'); setTimeout(function () { try { room.classList.remove('rk845-doc'); } catch (e) {} }, 1700); }
    var tk = talk();
    var page = /계산서/.test(txt) ? 'invoice' : (/견적서/.test(txt) ? 'fee' : (/동의서/.test(txt) ? 'consent' : 'fee'));
    var go = function () {
      try { if (page === 'fee' && tk && tk.openSimpleFee) tk.openSimpleFee({}); else if (tk && tk.openDocSet) tk.openDocSet(page); } catch (e0) {}
    };
    var r836 = window.__rk836;
    if (r836 && typeof r836.towOpen === 'function') {
      try { r836.towOpen('doc', go, { title: page === 'invoice' ? '계산서' : (page === 'consent' ? '구난동의서' : '표준요금표') }); } catch (e1) { go(); }
    } else go();
    log('VoiceDocPull', { text: txt, page: page, at: now() });
  }
  function voiceToChat(why) {
    if (!S.voice.on) return false;
    if (S.voice.fallbackAt && now() - S.voice.fallbackAt < 60000) return false;
    S.voice.fallbackAt = now();
    log('VoiceFallback', { why: why, at: now() });
    uiToast('말하기 어려우시면 글로 편하게 적어 주세요!', 3400);
    try { if (window.__rk816lRoom && window.__rk816lRoom.end) window.__rk816lRoom.end(); } catch (e0) {}
    setTimeout(function () {
      try { var o = window.__rk816o; if (o && o.openChat) o.openChat(); } catch (e1) {}
      try { htmlEl().classList.add('rko-hometalk'); } catch (e2) {}
      setTimeout(function () {
        try { var ti = id('textInput'); if (ti) { ti.focus(); try { ti.setSelectionRange(ti.value.length, ti.value.length); } catch (e3) {} } } catch (e4) {}
      }, 220);
    }, 260);
    return true;
  }
  function voiceTick() {
    var room = id('rk816lRoom');
    var on = !!(room && room.classList.contains('is-on'));
    S.voice.on = on;
    if (!on) { S.voice.lastSig = ''; S.voice.lastAct = 0; return; }
    var tk = talk(); var st = (tk && tk.state) || {};
    var sub = id('rk816sSub');
    var al = id('rk835AlphaLayer');
    var hasSub = !!(sub && !sub.hidden && sub.offsetHeight > 2);
    var rk860zBig = !!window.__rk860z;   /* v860z 63 — 음성방에서 투명 레키를 자막칸 44px 로 줄이지 않고 방 중앙 하단에 크게 */
    if (hasSub && !rk860zBig) {
      if (al && al.parentNode !== sub) {
        try { sub.appendChild(al); } catch (eA0) {}
        /* DOM 이동으로 <video> 가 리셋되므로 다시 재생 */
        try { if (window.__rk835 && window.__rk835.sync) setTimeout(function () { try { window.__rk835.sync(); } catch (eS0) {} }, 50); } catch (eS1) {}
      }
      var sr = sub.getBoundingClientRect();
      var h = sr.height || 52;
      var size = Math.round(clamp(h - 16, 30, 46));
      var t = Math.round((h - size) / 2);
      S.voice.sub = { l: 8, t: t, s: size };
      room.style.setProperty('--rk845-sub-t', t + 'px');
      room.style.setProperty('--rk845-sub-s', size + 'px');
    } else if (al && al.parentNode !== room && (rk860zBig || !hasSub)) {
      try { room.insertBefore(al, id('rk816uCenter') || null); } catch (eA1) {}
      try { if (window.__rk835 && window.__rk835.sync) setTimeout(function () { try { window.__rk835.sync(); } catch (eS2) {} }, 50); } catch (eS3) {}
    }
    /* 사용자 발화 → 문서·요금표 요청 연출 */
    var ut = id('rk816sSubUTx');
    var utx = ut ? String(ut.textContent || '').trim() : '';
    if (utx && utx !== S.voice.lastUserTx) {
      S.voice.lastUserTx = utx;
      if (DOC_REQ_RE.test(utx)) voiceDocPull(utx);
    }
    /* 활동 감지(자막·듣기·말하기·생각·대화중) */
    var at = id('rk816sSubATx');
    var sig = utx + '|' + (at ? String(at.textContent || '') : '') + '|' + (st.rec ? 1 : 0) + (st.speaking ? 1 : 0) + (st.busy ? 1 : 0) + (st.thinking ? 1 : 0) + (st.continuous ? 1 : 0);
    if (sig !== S.voice.lastSig) { S.voice.lastSig = sig; S.voice.lastAct = now(); }
    if (S.voice.fallbackAt && now() - S.voice.fallbackAt < 8000) return;   /* 방금 전환함 */
    var me = window.__talkMicErr;
    if (me && me.at && now() - me.at < 2200) { voiceToChat('mic-denied'); return; }
    if (st.contSilent >= 2) { voiceToChat('no-response'); return; }
    var ttsErr = window.__rk845_ttsErrAt || 0;
    if (ttsErr && now() - ttsErr < 2200) { voiceToChat('tts-fail'); return; }
    if (!st.rec && !st.speaking && !st.busy && !st.thinking && S.voice.lastAct && (now() - S.voice.lastAct > 11500)) {
      voiceToChat('silent'); return;
    }
  }

  /* TTS 재생 실패 감지 — window.Audio 생성 + HTMLMediaElement.play() 거부 */
  function initAudioWatch() {
    try {
      var OA = window.Audio;
      if (OA && !OA.__rk845) {
        var WA = function (src) {
          var a = new OA(src);
          try { a.addEventListener('error', function () { window.__rk845_ttsErrAt = now(); log('TtsErr', { at: now() }); }); } catch (e0) {}
          return a;
        };
        WA.prototype = OA.prototype;
        try { WA.__rk845 = 1; } catch (e1) {}
        window.Audio = WA;
      }
      var mp = window.HTMLMediaElement && HTMLMediaElement.prototype && HTMLMediaElement.prototype.play;
      if (mp && !mp.__rk845) {
        var wp = function () {
          var p = mp.apply(this, arguments);
          if (p && p.catch) p.catch(function () { window.__rk845_ttsErrAt = now(); log('PlayErr', { at: now() }); });
          return p;
        };
        try { wp.__rk845 = 1; } catch (e2) {}
        if (window.HTMLMediaElement && HTMLMediaElement.prototype) HTMLMediaElement.prototype.play = wp;
      }
    } catch (e) {}
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     2. «레키와 대화» 글쓰기 + «아직 안 들렸어요» 중복 말풍선 숨김
     ══════════════════════════════════════════════════════════════════════════ */
  function focusTextInput() {
    var ti = id('textInput'); if (!ti) return false;
    try { ti.focus(); } catch (e0) {}
    try { var n = ti.value.length; ti.setSelectionRange(n, n); } catch (e1) {}
    return true;
  }
  document.addEventListener('pointerdown', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#textInput')) { htmlEl().classList.add('rk845-writing'); requestAnimationFrame(focusTextInput); return; }
    if (t.closest('#typeWrap') && !t.closest('button') && !t.closest('label') && !t.closest('input[type=file]')) {
      e.preventDefault(); htmlEl().classList.add('rk845-writing'); focusTextInput();
    }
  }, true);

  function hideDupUnheard() {
    var bub = id('bubbles'); if (!bub) return 0;
    var sysHas = false;
    var sysRows = qa('.tr-msg.sys .tr-bub', bub);
    for (var i = 0; i < sysRows.length; i++) {
      if (/마이크\s*버튼\s*누르고|아직\s*안\s*들렸어요/.test(String(sysRows[i].textContent || ''))) { sysHas = true; break; }
    }
    if (!sysHas) return 0;
    var n = 0;
    var aiRows = qa('.tr-msg.ai', bub);
    for (var j = 0; j < aiRows.length; j++) {
      var row = aiRows[j];
      if (row.classList.contains('rk845-hide-dup')) continue;
      var tx = String(row.textContent || '');
      if (/마이크\s*버튼\s*누르고\s*말씀해\s*주세요/.test(tx)) {
        row.classList.add('rk845-hide-dup'); row.setAttribute('aria-hidden', 'true'); n++; S.dupHidden++;
      }
    }
    if (n) log('DupUnheardHidden', { n: n, total: S.dupHidden });
    return n;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     3. 바로출동 — 상단 1묶음 바 · 하단 통합 독 · 시트 다크 유리 · 이모지→SVG
     ══════════════════════════════════════════════════════════════════════════ */
  function svgify(rootElm, count) {
    if (!rootElm) return 0;
    var walker = document.createTreeWalker(rootElm, NodeFilter.SHOW_TEXT, null, false);
    var list = [], nd;
    while ((nd = walker.nextNode())) {
      var p = nd.parentNode;
      if (!p || !p.tagName) continue;
      if (/^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(p.tagName)) continue;
      if (p.closest && p.closest('.rk845-svg-ic, svg')) continue;
      var v = nd.nodeValue || '';
      if (v.length > 200) continue;
      EMOJI_RE.lastIndex = 0;
      if (EMOJI_RE.test(v)) list.push(nd);
    }
    for (var i = 0; i < list.length; i++) {
      var node = list[i], text = node.nodeValue || '';
      var frag = document.createDocumentFragment(), last = 0, m;
      EMOJI_RE.lastIndex = 0;
      while ((m = EMOJI_RE.exec(text))) {
        if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
        var key = EMOJI_IC[m[1]];
        var sp = document.createElement('span'); sp.className = 'rk845-svg-ic'; sp.innerHTML = IC[key] || IC.doc;
        frag.appendChild(sp);
        last = m.index + m[1].length;
      }
      if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
      try { node.parentNode.replaceChild(frag, node); count = (count || 0) + 1; } catch (e0) {}
    }
    return count || 0;
  }

  function ensureGnLayout() {
    var gn = id('goNow'); if (!gn) return;
    var top = id('rk845GnTop');
    if (!top && gn.classList.contains('dv-on')) {
      top = document.createElement('div'); top.id = 'rk845GnTop'; top.setAttribute('role', 'group'); top.setAttribute('aria-label', '상단 상태 바 — 일반·위성 · 전국 관제 · 실시간 접수함 · 관제 반경');
      gn.appendChild(top);
    }
    if (top) {
      var nation = id('rk840Nation') || q('.rk840-nation', gn), inbox = id('rk816fInboxBtn'), rs = id('dvRadarStatus');
      if (nation && nation.parentNode !== top) top.appendChild(nation);
      if (inbox && inbox.parentNode !== top && inbox.parentNode) top.appendChild(inbox);
      if (rs && rs.parentNode !== top) top.appendChild(rs);
    }
    var dock = id('rk845GnDock');
    if (!dock && gn.classList.contains('dv-on')) {
      dock = document.createElement('div'); dock.id = 'rk845GnDock'; dock.setAttribute('role', 'group'); dock.setAttribute('aria-label', '바로출동 통합 독 — 위치전송·출동요청 · 지인 연락처 · 공유하기 · 내비 실행');
      gn.appendChild(dock);
    }
    if (dock) {
      var send = id('dvSendBtn'), acts = q('.dv-p1-actions', gn) || (id('dvNavBtn') ? id('dvNavBtn').parentNode : null);
      if (send && send.parentNode !== dock) dock.insertBefore(send, dock.firstChild);
      if (acts && acts.id !== 'rk845GnDock' && acts.parentNode !== dock) dock.appendChild(acts);
      S.gn.top = !!top; S.gn.dock = !!dock;
    }
    /* 시트 열림 → 뒤 지도 캡슐 자동 숨김 */
    var sheet = id('dvSheet'), navs = id('dvNavSheet');
    var open = !!(sheet && !sheet.hidden) || !!(navs && !navs.hidden);
    gn.classList.toggle('rk845-gnsheet', open);
    S.gn.sheet = open;
    /* 구형 이모지 → 라인 SVG */
    var n = svgify(gn, 0);
    if (n) { S.gn.svg += n; log('GnSvg', { n: n }); }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     4. 4분할 CCTV — 고속도로 | 국도 분리 전환 · playing 즉시 로딩 숨김
     ══════════════════════════════════════════════════════════════════════════ */
  function switchCctvRoad(tile, road) {
    var tk = talk(); if (!tk || !tk.mm || !tk.mm.layout) return false;
    var i = Number(tile.getAttribute('data-i'));
    if (!(i >= 0 && i < tk.mm.layout.length)) return false;
    var k = road === 'rd' ? 'rdcctv' : 'hwcctv';
    if (tk.mm.layout[i] === k) return true;
    tk.mm.layout[i] = k;
    S.cctv.switches++;
    log('CctvSwitch', { i: i, kind: k, at: now() });
    try { tk.mmRender(); } catch (e0) {}
    return true;
  }
  function ensureCctvTile(tile) {
    var kind = tile.getAttribute('data-kind') || '';
    if (kind !== 'cctv' && kind !== 'hwcctv' && kind !== 'rdcctv') return;
    var v = q('video', tile);
    var playing = false;
    try { playing = !!(v && (v.readyState >= 2 || (!v.paused && v.currentTime > 0))); } catch (e0) {}
    if (playing) {
      if (!tile.classList.contains('rk845-cctv-playing')) { tile.classList.add('rk845-cctv-playing'); S.cctv.playing++; }
      var ld = q('.tr-mm-cctv-load', tile); if (ld && ld.parentNode) { try { ld.parentNode.removeChild(ld); } catch (e1) {} }
    }
    var cap = q('.tr-mm-cap', tile); if (!cap) return;
    var seg = q('.rk845-cctv-seg', cap);
    var road = kind === 'rdcctv' ? 'rd' : 'hw';
    if (!seg) {
      seg = document.createElement('span'); seg.className = 'rk845-cctv-seg'; seg.setAttribute('role', 'group'); seg.setAttribute('aria-label', 'CCTV 도로 구분 — 고속도로 / 국도');
      seg.innerHTML = '<button type="button" data-rk845-road="hw" aria-pressed="false" aria-label="고속도로 CCTV">고속</button>'
        + '<button type="button" data-rk845-road="rd" aria-pressed="false" aria-label="국도 CCTV">국도</button>';
      seg.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('button[data-rk845-road]') : null;
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        var t2 = b.closest('.tr-mm-tile'); if (t2) switchCctvRoad(t2, b.getAttribute('data-rk845-road'));
      });
      var snd = q('.tr-mm-snd', cap);
      if (snd && snd.parentNode === cap) cap.insertBefore(seg, snd); else cap.appendChild(seg);
      S.cctv.seg++;
    }
    tile.setAttribute('data-rk845-cctv', road);
    qa('button[data-rk845-road]', seg).forEach(function (b) {
      var on = b.getAttribute('data-rk845-road') === road;
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var bEl = q('b', cap);
    if (bEl) {
      var want = road === 'rd' ? '국도 CCTV' : '고속도로 CCTV';
      if (kind === 'cctv') want = road === 'rd' ? '국도 CCTV' : '고속도로 CCTV';
      if (bEl.textContent !== want) bEl.textContent = want;
    }
  }
  function cctvTick() {
    var tk = talk(); if (!tk || !tk.state || tk.state.view !== 'multi') return;
    var tiles = qa('#mmGrid .tr-mm-tile');
    for (var i = 0; i < tiles.length; i++) { try { ensureCctvTile(tiles[i]); } catch (e) {} }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     5. 표준요금 계산서 — 행 왼쪽 작은 아이콘 → 깔끔한 원형 불빛 점(#178160 · #178165)
     ══════════════════════════════════════════════════════════════════════════ */
  function feeIconsTick() {
    var tk = talk(); if (!tk || !tk.state || tk.state.view !== 'docset') return;
    var host = id('rk819Host') || q('.tr-view-docset'); if (!host) return;
    /* ① 행 아이콘(피견인차·공급자·견인차·견인운임·할증적용·하체작업·구난장비·안전조치·기타 신고요금) — 원형 불빛 점 */
    qa('.r819-big .bh .ic, .r819-colhd .ic, .r819-acc .acc-h .ic', host).forEach(function (ic) {
      if (ic.getAttribute('data-rk845-ic')) return;
      var key = 'hook';
      if (ic.closest('.r819-big.own')) key = 'car';
      else if (ic.closest('.r819-big.sup') || ic.closest('.r819-colhd')) key = 'building';
      else if (ic.closest('.r819-big.trk') || ic.closest('.r819-acc.tow') || ic.closest('.r819-acc.tone-tow')) key = 'hook';
      else if (ic.closest('.r819-acc.crane') || ic.closest('.r819-acc.tone-crane')) key = 'crane';
      else if (ic.closest('.r819-acc.body') || ic.closest('.r819-acc.tone-body')) key = 'wrench';
      else if (ic.closest('.r819-acc.sur') || ic.closest('.r819-acc.tone-sur')) key = 'bolt';
      else if (ic.closest('.r819-acc.tone-safe')) key = 'shield';
      else if (ic.closest('.r819-acc.extra') || ic.closest('.r819-acc.tone-etc')) key = 'receipt';
      ic.classList.add('rk845-glow-ic');
      ic.innerHTML = '<span class="rk845-glow-dot" aria-hidden="true"></span>';
      ic.setAttribute('data-rk845-ic', key);
      ic.setAttribute('data-rk845-dot', key);
    });
    /* ② 계산서 안 나머지 구형 이모지 → 라인 SVG(하단 저장·공유·인쇄 버튼 포함) */
    var view = q('.tr-view-docset') || host;
    var n = svgify(view, 0);
    if (n) log('FeeSvg', { n: n });
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     6. 만능 카메라 — 핀치 줌 · 원터치 1×·2×·3× · 좌측 세로 줌 게이지 · 썸네일 · 편집 바
     ══════════════════════════════════════════════════════════════════════════ */
  function camZoomEls() {
    var ct = id('ctCam'); if (!ct) return null;
    var box = id('rk845Zoom');
    if (!box) {
      box = document.createElement('div'); box.id = 'rk845Zoom'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '줌 게이지 — 1.0배에서 5.0배');
      box.innerHTML = '<span class="rk845-z-lb" id="rk845ZoomLb">1.0×</span>'
        + '<div class="rk845-z-track" id="rk845ZoomTrack" role="slider" tabindex="0" aria-valuemin="1" aria-valuemax="5" aria-valuenow="1" aria-label="줌 배율"><span class="rk845-z-fill" id="rk845ZoomFill"></span><span class="rk845-z-thumb" id="rk845ZoomThumb"></span></div>'
        + '<div class="rk845-z-mini"><button type="button" class="rk845-z-btn" data-rk845-zoom="1">1×</button><button type="button" class="rk845-z-btn" data-rk845-zoom="2">2×</button><button type="button" class="rk845-z-btn" data-rk845-zoom="3">3×</button></div>';
      (id('ctCamFrame') || ct).appendChild(box);
      box.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('button[data-rk845-zoom]') : null;
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        camSetZoom(Number(b.getAttribute('data-rk845-zoom')));
      });
      var tr = id('rk845ZoomTrack');
      var dragFrom = function (ev) {
        var r = tr.getBoundingClientRect();
        var y = (ev.touches && ev.touches[0] ? ev.touches[0].clientY : ev.clientY);
        var frac = 1 - (y - r.top) / Math.max(1, r.height);
        camSetZoom(1 + clamp(frac, 0, 1) * 4);
      };
      var onDown = function (ev) { S.zoom.dragging = true; dragFrom(ev); ev.preventDefault(); ev.stopPropagation(); };
      var onMove = function (ev) { if (!S.zoom.dragging) return; dragFrom(ev); ev.preventDefault(); ev.stopPropagation(); };
      var onUp = function () { S.zoom.dragging = false; };
      tr.addEventListener('pointerdown', onDown);
      tr.addEventListener('pointermove', onMove);
      tr.addEventListener('pointerup', onUp);
      tr.addEventListener('pointercancel', onUp);
      tr.addEventListener('touchstart', onDown, { passive: false });
      tr.addEventListener('touchmove', onMove, { passive: false });
      tr.addEventListener('touchend', onUp);
    }
    return box;
  }
  function camEaseEls(ct) {
    var ease = id('rk845CamEase');
    if (!ease) {
      ease = document.createElement('div'); ease.id = 'rk845CamEase';
      ease.innerHTML = '<button type="button" class="rk845-thumb" id="rk845CamThumb" aria-label="방금 찍은 사진 미리보기"><img id="rk845CamThumbImg" alt=""></button>'
        + '<div class="rk845-editbar" role="group" aria-label="촬영 사진 한 손 편집 — 자르기 · 회전 · 텍스트 · 공유">'
        + '<button type="button" data-rk845-edit="crop" aria-label="자르기 — 문서 네 모서리 자동 보정">' + IC.crop + '자르기</button>'
        + '<button type="button" data-rk845-edit="rotate" aria-label="회전 — 90도 돌리기">' + IC.rotate + '회전</button>'
        + '<button type="button" data-rk845-edit="text" aria-label="텍스트 — 사진 메모 남기기">' + IC.text + '텍스트</button>'
        + '<button type="button" data-rk845-edit="share" aria-label="공유 — 저장하거나 공유 시트로 보내기">' + IC.share + '공유</button>'
        + '</div>';
      (id('ctCamFrame') || ct).appendChild(ease);
      ease.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('button[data-rk845-edit]') : null;
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        camEdit(b.getAttribute('data-rk845-edit'));
      });
    }
    return ease;
  }
  function camLastShot() {
    var car = cam(); if (!car) return null;
    var shots = car.getShots ? car.getShots() : [];
    return shots.length ? shots[shots.length - 1] : null;
  }
  function camThumbTick() {
    var ct = id('ctCam'); if (!ct) return;
    var car = cam(); var n = car && car.getShotCount ? car.getShotCount() : 0;
    ct.classList.toggle('rk845-has-shot', n > 0);
    var img = id('rk845CamThumbImg');
    var last = camLastShot();
    if (img && last && last.dataUrl) {
      if (img.getAttribute('data-sig') !== String(last.id || last.at || last.dataUrl.length)) {
        img.src = last.dataUrl; img.setAttribute('data-sig', String(last.id || last.at || last.dataUrl.length));
      }
    }
  }
  function camSetZoom(v) {
    var z = clamp(Number(v) || 1, 1, 5);
    z = Math.round(z * 10) / 10;
    S.zoom.v = z;
    var car = cam();
    var st = (car && car.state) || {};
    var track = st.track || null;
    var hw = false;
    try {
      if (track && typeof track.getCapabilities === 'function') {
        var caps = track.getCapabilities() || {};
        if (caps.zoom && typeof caps.zoom.max === 'number' && caps.zoom.max > 1) {
          var max = caps.zoom.max, min = caps.zoom.min || 1;
          var zz = clamp(min + (max - min) * ((z - 1) / 4), min, max);
          try { track.applyConstraints({ advanced: [{ zoom: zz }] }); hw = true; } catch (e0) { hw = false; }
        }
      }
    } catch (e1) { hw = false; }
    S.zoom.hw = hw;
    var video = id('ctCamVideo');
    if (video) {
      if (hw) { try { video.style.transform = ''; video.style.transformOrigin = ''; } catch (e2) {} }
      else { try { video.style.transformOrigin = '50% 50%'; video.style.transform = 'scale(' + z.toFixed(2) + ')'; } catch (e3) {} }
    }
    var lb = id('rk845ZoomLb'); if (lb) lb.textContent = z.toFixed(1) + '×';
    var fill = id('rk845ZoomFill'), thumb = id('rk845ZoomThumb'), trackEl = id('rk845ZoomTrack');
    var frac = (z - 1) / 4;
    if (fill) fill.style.height = Math.max(4, Math.round(frac * 100)) + '%';
    if (thumb) thumb.style.bottom = Math.round(frac * 100) + '%';
    if (trackEl) trackEl.setAttribute('aria-valuenow', String(z));
    qa('#rk845Zoom button[data-rk845-zoom]').forEach(function (b) { b.classList.toggle('is-on', Math.abs(Number(b.getAttribute('data-rk845-zoom')) - z) < 0.05); });
    log('Zoom', { v: z, hw: hw, at: now() });
    return z;
  }
  function camCropDataUrl(dataUrl, zoom) {
    return new Promise(function (resolve) {
      try {
        var im = new Image();
        im.onload = function () {
          try {
            var W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
            var cw = Math.round(W / zoom), ch = Math.round(H / zoom);
            var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
            var g = cv.getContext('2d');
            g.drawImage(im, Math.round((W - cw) / 2), Math.round((H - ch) / 2), cw, ch, 0, 0, cw, ch);
            resolve(cv.toDataURL('image/jpeg', 0.86));
          } catch (e0) { resolve(null); }
        };
        im.onerror = function () { resolve(null); };
        im.src = dataUrl;
      } catch (e1) { resolve(null); }
    });
  }
  function camRotateDataUrl(dataUrl) {
    return new Promise(function (resolve) {
      try {
        var im = new Image();
        im.onload = function () {
          try {
            var W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
            var cv = document.createElement('canvas'); cv.width = H; cv.height = W;
            var g = cv.getContext('2d'); g.translate(H, 0); g.rotate(Math.PI / 2); g.drawImage(im, 0, 0);
            resolve(cv.toDataURL('image/jpeg', 0.86));
          } catch (e0) { resolve(null); }
        };
        im.onerror = function () { resolve(null); };
        im.src = dataUrl;
      } catch (e1) { resolve(null); }
    });
  }
  function camReplaceLastShot(newUrl) {
    var car = cam(); if (!car || !car.state || !car.state.shots) return false;
    var arr = car.state.shots; if (!arr.length) return false;
    var sh = arr[arr.length - 1]; sh.dataUrl = newUrl;
    var img = id('rk845CamThumbImg'); if (img) { img.src = newUrl; img.setAttribute('data-sig', String(now())); }
    var strip = qa('.ct-shot-thumb img'); if (strip.length) { try { strip[strip.length - 1].src = newUrl; } catch (e0) {} }
    return true;
  }
  function camEdit(kind) {
    var last = camLastShot();
    if (!last || !last.dataUrl) { uiToast('먼저 사진을 찍어 주세요'); return; }
    if (kind === 'crop') {
      try {
        if (window.__rk816z && typeof window.__rk816z.docScanStart === 'function') { window.__rk816z.docScanStart(last.dataUrl, { target: 'shot' }); uiToast('네 모서리를 맞춰 문서를 반듯하게 펴요'); return; }
      } catch (e0) {}
      uiToast('자르기 — 네 모서리를 끌어 맞춰요');
      return;
    }
    if (kind === 'rotate') {
      camRotateDataUrl(last.dataUrl).then(function (u) { if (u) { camReplaceLastShot(u); uiToast('사진을 90° 돌렸어요'); } });
      return;
    }
    if (kind === 'text') {
      var memo = '';
      try { if (window.__talkCam && window.__talkCam.getPhotoMemo) memo = window.__talkCam.getPhotoMemo() || ''; } catch (e1) {}
      var inp = id('rk845CamTextInput');
      if (inp) { inp.remove(); }
      var wrap = id('rk845CamEase');
      inp = document.createElement('input'); inp.id = 'rk845CamTextInput'; inp.type = 'text'; inp.maxLength = 60; inp.value = memo; inp.placeholder = '사진 메모 한 줄 (예: 82가0291 견인)';
      inp.setAttribute('style', 'position:absolute;left:76px;right:10px;bottom:56px;height:36px;border-radius:12px;border:1.5px solid #7dd3fc;background:rgba(15,23,42,.88);color:#f8fafc;font:inherit;font-size:12px;font-weight:800;padding:0 10px;z-index:23;');
      inp.addEventListener('keydown', function (e) {
        if (e.key === 'Enter') {
          try { if (window.__talkCam && window.__talkCam.setPhotoMemo) window.__talkCam.setPhotoMemo(inp.value); } catch (e2) {}
          uiToast('사진 메모를 저장했어요'); inp.remove(); e.preventDefault();
        }
      });
      (id('ctCamFrame') || id('ctCam')).appendChild(inp);
      try { inp.focus(); } catch (e3) {}
      return;
    }
    if (kind === 'share') {
      try {
        if (window.__rk844 && window.__rk844.gallerySaveOrShare) { window.__rk844.gallerySaveOrShare(last.dataUrl, '렉카연대_촬영_공유.jpg', true); }
        else if (navigator.share) navigator.share({ title: '렉카연대 촬영', text: '렉카연대 촬영 사진' });
      } catch (e4) {}
      return;
    }
  }
  function initPinch() {
    var frame = id('ctCamFrame'); if (!frame || frame.getAttribute('data-rk845-pinch') === '1') return;
    frame.setAttribute('data-rk845-pinch', '1');
    var dist = function (t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); };
    frame.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 2) return;
      S.zoom.pinch = { d0: Math.max(1, dist(e.touches)), v0: S.zoom.v };
    }, { passive: true });
    frame.addEventListener('touchmove', function (e) {
      if (e.touches && e.touches.length === 2) {
        if (!S.zoom.pinch) S.zoom.pinch = { d0: Math.max(1, dist(e.touches)), v0: S.zoom.v };
        var ratio = dist(e.touches) / S.zoom.pinch.d0;
        camSetZoom(S.zoom.pinch.v0 * ratio);
        try { e.preventDefault(); } catch (e0) {}
      } else if (e.touches && e.touches.length === 1 && S.zoom.v > 1.01 && !S.zoom.pinch) {
        /* 한 손가락 = 기존 지도/스크롤 동작 유지 */
      }
    }, { passive: false });
    frame.addEventListener('touchend', function (e) {
      if (!e.touches || e.touches.length < 2) S.zoom.pinch = null;
    });
  }
  function camTick() {
    var ct = id('ctCam');
    var open = !!(ct && !ct.hidden);
    if (!open) { if (ct) ct.classList.remove('rk845-on', 'rk845-has-shot'); S.zoom.pinch = null; return; }
    ct.classList.add('rk845-on');
    camZoomEls(); camEaseEls(ct); initPinch();
    camThumbTick();
  }
  /* 촬영 래퍼 — 디지털 줌 중앙 크롭 폴백 + 문서 네 모서리 원근 보정 강화(비스듬한 문서) */
  function initCamWrap() {
    var car = cam(); if (!car || car.__rk845wrap) return;
    car.__rk845wrap = 1;
    ['doShoot', 'shoot'].forEach(function (fn) {
      if (typeof car[fn] !== 'function') return;
      var orig = car[fn];
      car[fn] = function () {
        var before = car.getShotCount ? car.getShotCount() : 0;
        var r = orig.apply(car, arguments);
        setTimeout(function () {
          try {
            var n = car.getShotCount ? car.getShotCount() : 0;
            if (n <= before) return;
            var shots = car.state && car.state.shots || [];
            var shot = shots[n - 1]; if (!shot) return;
            var z = S.zoom.v;
            var p = Promise.resolve(shot.dataUrl);
            if (!S.zoom.hw && z > 1.05) {
              p = p.then(function (u) { return camCropDataUrl(u, z).then(function (c) { return c || u; }); });
            }
            p = p.then(function (u) {
              var q4 = null; try { q4 = window.__rk844 && window.__rk844.state ? window.__rk844.state().quad.last : null; } catch (e0) {}
              if (q4 && window.__rk816z && typeof window.__rk816z.autoFlatten === 'function') {
                return window.__rk816z.autoFlatten(u).then(function (fr) { return (fr && fr.ok && fr.url) ? fr.url : u; }, function () { return u; });
              }
              return u;
            });
            p.then(function (u) {
              if (!u || u === shot.dataUrl) return;
              camReplaceLastShot(u);
              log('ShotAdjust', { zoom: z, hw: S.zoom.hw, at: now() });
            });
          } catch (e1) { log('ShotWrapErr', String(e1)); }
        }, 30);
        return r;
      };
    });
    log('CamWrap', { at: now() });
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     통합 틱 · 초기화
     ══════════════════════════════════════════════════════════════════════════ */
  function writingTick() {
    var ti = id('textInput'), bar = id('inputBar'), root = rootEl();
    var typing = !!(bar && bar.classList.contains('rk816s-typing'));
    var focused = !!(ti && document.activeElement === ti);
    var kbo = !!(root && root.classList.contains('kb-open'));
    var kbhome = htmlEl().classList.contains('rk841-kbhome');
    var w = !!(typing || focused || kbo || kbhome);
    if (w !== S.writing) {
      S.writing = w;
      htmlEl().classList.toggle('rk845-writing', w);
      log('Writing', { on: w, typing: typing, focused: focused, kb: kbo || kbhome, at: now() });
    } else if (w && !htmlEl().classList.contains('rk845-writing')) htmlEl().classList.add('rk845-writing');
  }

  var tickT = 0;
  function tick() {
    S.ticks++;
    try { fixOtherLabel(); } catch (e0) {}
    try { writingTick(); } catch (e1) {}
    try { voiceTick(); } catch (e2) {}
    try { hideDupUnheard(); } catch (e3) {}
    try { ensureGnLayout(); } catch (e4) {}
    try { cctvTick(); } catch (e5) {}
    try { feeIconsTick(); } catch (e6) {}
    try { camTick(); } catch (e7) {}
    S.lastTick = now();
  }
  function schedule() {
    if (tickT) return;
    tickT = setTimeout(function () { tickT = 0; try { tick(); } catch (e) { log('TickErr', String(e)); } }, 160);
  }

  /* 4분할 CCTV — 영상 playing/canplay 즉시 로딩 안내 숨김 (capture) */
  document.addEventListener('playing', function (e) {
    var v = e.target; if (!v || v.tagName !== 'VIDEO') return;
    var tile = v.closest && v.closest('.tr-mm-tile');
    if (!tile) return;
    tile.classList.add('rk845-cctv-playing');
    var ld = tile.querySelector('.tr-mm-cctv-load'); if (ld && ld.parentNode) ld.parentNode.removeChild(ld);
    S.cctv.playing++;
  }, true);
  document.addEventListener('canplay', function (e) {
    var v = e.target; if (!v || v.tagName !== 'VIDEO') return;
    var tile = v.closest && v.closest('.tr-mm-tile');
    if (tile) { tile.classList.add('rk845-cctv-playing'); var ld = tile.querySelector('.tr-mm-cctv-load'); if (ld && ld.parentNode) ld.parentNode.removeChild(ld); }
  }, true);

  function init() {
    initAudioWatch();
    try { initCamWrap(); } catch (e0) {}
    fixOtherLabel(); ensureUseCustom();
    tick();
    setInterval(function () { try { tick(); } catch (e) {} }, 420);
    try {
      var mo = new MutationObserver(function () { schedule(); });
      mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e1) {}
    window.addEventListener('resize', function () { schedule(); });
    log('Ready', { at: now() });
  }

  /* ══ 검증 API ══════════════════════════════════════════════════════════════ */
  window.__rk845 = {
    version: V,
    state: function () {
      var room = id('rk816lRoom');
      var gn = id('goNow');
      return {
        version: V,
        writing: S.writing,
        voiceOn: !!(room && room.classList.contains('is-on')),
        voiceSub: S.voice.sub,
        voiceFallbackAt: S.voice.fallbackAt,
        voiceFallbackWhy: (window.__rk845_VoiceFallback || {}).why || '',
        voiceLastUserTx: S.voice.lastUserTx,
        docAt: S.voice.docAt,
        dupHidden: S.dupHidden,
        gn: { top: !!id('rk845GnTop'), dock: !!id('rk845GnDock'), sheet: !!(gn && gn.classList.contains('rk845-gnsheet')), svg: S.gn.svg, emojiLeft: (function () { try { var t = gn ? String(gn.innerText || '') : ''; return t.match(/[\u{1F300}-\u{1FAFF}]/gu) || []; } catch (e) { return []; } })() },
        cctv: { seg: S.cctv.seg, playing: S.cctv.playing, switches: S.cctv.switches, layout: (window.__talk && window.__talk.mm) ? window.__talk.mm.layout.slice() : [] },
        zoom: { v: S.zoom.v, hw: S.zoom.hw },
        useCustom: { open: S.useCustom.open, last: S.useCustom.last, memo: useMemoLoad().length },
        toasts: (window.__rk845_toasts || []).slice(-6)
      };
    },
    fixOtherLabel: fixOtherLabel, openUseCustom: openUseCustom, useCustomApply: useCustomApply,
    voiceToChat: voiceToChat, camSetZoom: camSetZoom, camEdit: camEdit,
    hideDupUnheard: hideDupUnheard, svgify: svgify
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
