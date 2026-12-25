/* ══════════════════════════════════════════════════════════════════════════════
   v816s — 39차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋/푸시/배포 금지)
     ① 삼성 메시지형 «1줄» 슬림 입력창
        · 평소 [🖼️ 갤러리] [📷 카메라] [+] [ 넓은 입력창 ] [🎙️ 음성]
        · [● 투명] · [🔊/🔇 타건음] · [⋯ 화면 높이 설정] 은 [+] 더보기 메뉴 안으로 이동
        · 글 쓸 때(focus/입력) 왼쪽 도구가 «>» 로 접혀 입력창 최대 폭 → «>» 탭하면 다시 펼침
        · 하단 [만능 카메라 · 톡으로 말하기 · 말로 다 한다] 3버튼은 그대로
     ② 신비로운 오로라 «말로 다 한다» 전면 대화방
        · 깊은 밤하늘 + 오로라 리본 + 별빛 (GPU CSS) · 투명 2D 레키(rekki-3d-body.png · 흰 네모 0)
          눈 깜빡임 · 타이어 손 흔들기 · 바운스 · 립싱크 · 호흡 광채
        · 인사·출동·감정 반응 3D/모션 컷 2D↔3D 전환 (오늘의 레키 모션 · 3D 행복/출동 · 오늘의 3D 컷)
        · 유리 상태 배지 · 맑은 유리 실시간 자막 말풍선 · 힌트 칩 3개 · 홈과 같은 EL-LED 분할 칸 이퀄 · [통화 종료] (레키 78% 아담 크기)
        · 오늘의 레키(12/23) 배지 + 오늘의 레키 카드(모션 영상 · 패밀리 에피소드)
     ③ «뉴스 틀어봐/뉴스 틀어줘/뉴스/실시간 뉴스» → 실시간 뉴스(KBS·YTN·연합뉴스TV 라이브) 즉시 실행
        · 음성방 안이면 방을 닫고 실시간 뉴스 화면을 바로 연다 (worker #728~#729 수정과 함께 2중)
     ④ 홈 시작화면 전화 캡슐 «📞 1599-4984 · 24시» (1탭 바로 전화 · 맑은 반투명 유리)
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816s) return;
  var V = '816s';
  function $(s) { try { return document.querySelector(s); } catch (e) { return null; } }
  function $id(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function log(k, v) { try { window['__rk816s' + k] = v; } catch (e) {} }

  /* ══ ① 삼성 메시지형 «1줄» 슬림 입력창 ═══════════════════════════════════════ */
  var IB = { built: false, typing: false, expanded: false, plusOpen: false, wasTyping: false };

  function buildInputBar() {
    if (IB.built) return true;
    var bar = $id('inputBar');
    if (!bar) return false;
    var top = bar.querySelector('.tr-bar-top');
    var wrap = bar.querySelector('#typeWrap');
    if (!top || !wrap) return false;

    var tools = document.createElement('div');
    tools.className = 'rk816s-tools'; tools.id = 'rk816sTools';
    tools.innerHTML =
      '<button type="button" class="rk816s-tool" id="rk816sCamBtn" aria-label="카메라 — 사진 찍어 레키에게 보내기" title="카메라">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 8.5h3l1.6-2.3h6.8L17 8.5h3v10.2H4z"/><circle cx="12" cy="13.2" r="3.2"/></svg></button>'
      + '<button type="button" class="rk816s-tool rk816s-plus" id="rk816sPlusBtn" aria-haspopup="dialog" aria-expanded="false" aria-controls="rk816sPlusMenu" aria-label="더보기 — 투명 모드 · 타건음 · 화면 높이 설정" title="더보기">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 5.2v13.6M5.2 12h13.6"/></svg></button>'
      + '<button type="button" class="rk816s-tool rk816s-collapse" id="rk816sCollapse" aria-label="입력 도구 펼치기 — 갤러리 · 카메라 · 더보기" aria-expanded="false" title="도구 펼치기">'
      + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 5.2l6.8 6.8L9 18.8"/></svg></button>';
    top.insertBefore(tools, wrap);

    /* 기존 갤러리 버튼(label for=chatGalleryInput)을 도구 묶음 맨 앞으로 이동 */
    var gal = $id('typeGalBtn');
    if (gal) {
      gal.classList.add('rk816s-tool', 'rk816s-gal');
      tools.insertBefore(gal, tools.firstChild);
    }

    /* 오른쪽 [🎙️ 음성] 원형 버튼 — [톡으로 말하기]와 같은 동작 */
    var voice = document.createElement('button');
    voice.type = 'button'; voice.id = 'rk816sVoiceBtn'; voice.className = 'rk816s-voice';
    voice.setAttribute('aria-label', '음성 — 톡으로 말하기'); voice.title = '음성 — 톡으로 말하기';
    voice.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
    var send = $id('sendBtn');
    if (send && send.parentNode === top) top.insertBefore(voice, send.nextSibling); else top.appendChild(voice);

    /* [+] 더보기 메뉴 — [● 투명] · [🔊/🔇 타건음] · [⋯ 화면 높이 설정] 을 그대로 담는다 */
    var menu = document.createElement('div');
    menu.id = 'rk816sPlusMenu'; menu.className = 'rk816s-plusmenu';
    menu.setAttribute('role', 'dialog'); menu.setAttribute('aria-label', '더보기 — 투명 모드 · 타건음 · 화면 높이 설정');
    menu.innerHTML = '<div class="rk816s-pm-hd"><b>더보기</b><button type="button" class="rk816s-pm-x" id="rk816sPmX" aria-label="닫기">✕</button></div><div class="rk816s-pm-rows"></div>';
    var rows = menu.querySelector('.rk816s-pm-rows');
    [['chatTransBtn', '채팅창 투명 모드'], ['typeSndBtn', '타건음'], ['chatMoreBtn', '화면 높이 설정 · 대화 지우기']].forEach(function (it) {
      var el = $id(it[0]);
      if (el) { el.classList.add('rk816s-pmrow'); el.setAttribute('data-rk816s-lb', it[1]); rows.appendChild(el); }
    });
    bar.appendChild(menu);
    IB.menu = menu;

    /* 이벤트 */
    var camB = $id('rk816sCamBtn');
    if (camB) camB.addEventListener('click', function (e) {
      e.preventDefault(); closePlus();
      var pb = $id('photoBtn'); if (pb) { try { pb.click(); } catch (e0) {} }
      log('CamTap', { at: now() });
    });
    var plusB = $id('rk816sPlusBtn');
    if (plusB) plusB.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (IB.plusOpen) closePlus(); else openPlus();
    });
    var colB = $id('rk816sCollapse');
    if (colB) colB.addEventListener('click', function (e) {
      /* v830 — 실폰 버그: 키보드 올라온 상태에서 왼쪽 «>» 를 누르면 화면이 튕겨나가던 문제.
         현재 화면(요금표·CCTV·유튜브·채팅방 등)은 그대로 두고, 톡바만 옅은 막대로 접고 키보드만 내린다.
         history·뷰 전환·포커스 이동을 절대 건드리지 않는다. */
      try { e.preventDefault(); e.stopPropagation(); } catch (eP0) {}
      var _ti = $id('textInput');
      var _before = { view: (window.__talk && window.__talk.state && window.__talk.state.view) || '', hist: history.length, stack: ((window.__talk && window.__talk.rkStack) || []).map(function (x) { return x && x.key; }) };
      try { if (_ti && document.activeElement === _ti) _ti.blur(); } catch (eB0) {}
      try { var _ae = document.activeElement; if (_ae && _ae !== document.body && typeof _ae.blur === 'function') _ae.blur(); } catch (eB1) {}
      try { var root = $id('talkRoot'); if (root) root.classList.remove('gkb-open', 'gkb-focus'); } catch (eB2) {}
      IB.expanded = false; IB.typing = false;
      try { closePlus(); } catch (eC0) {}
      /* 전면 톡바(rk827)가 펼쳐져 있으면 옅은 막대로만 접는다(숨기지 않음 · 뷰·히스토리 무관) */
      try { if (window.__rk827 && typeof window.__rk827.collapse === 'function') window.__rk827.collapse('collapseBtn'); } catch (eK0) {}
      try { syncInputState(true); } catch (eS0) {}
      setTimeout(function () { try { syncInputState(true); } catch (eS1) {} }, 70);
      log('Collapse', { at: now() });
      try { window.__rk816sCollapseTap = { at: now(), before: _before, view: (window.__talk && window.__talk.state && window.__talk.state.view) || '', hist: history.length, blurred: document.activeElement !== _ti, expanded: IB.expanded, typing: IB.typing }; } catch (eL0) {}
    });
    var pmX = $id('rk816sPmX');
    if (pmX) pmX.addEventListener('click', function (e) { e.preventDefault(); closePlus(); });
    if (voice) voice.addEventListener('click', function (e) {
      e.preventDefault();
      var mb = $id('micBtn'); if (mb) { try { mb.click(); } catch (e0) {} }
      log('VoiceTap', { at: now() });
    });
    var cm = $id('chatMoreBtn');
    if (cm) cm.addEventListener('click', function () { setTimeout(function () { closePlus(); }, 40); });
    document.addEventListener('pointerdown', function (e) {
      var t = e.target;
      if (IB.plusOpen) {
        if (!(t && t.closest && (t.closest('#rk816sPlusMenu') || t.closest('#rk816sPlusBtn')))) closePlus();
      }
      /* «>» 로 펼친 상태에서 입력바 바깥을 누르면 다시 접힘 (입력칸을 누르면 ti pointerdown 이 접음) */
      if (IB.expanded && !(t && t.closest && t.closest('#inputBar'))) { IB.expanded = false; syncInputState(true); }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (!e) return;
      if (e.key === 'Escape' && IB.plusOpen) closePlus();
      if (e.key === 'Escape' && IB.expanded) { IB.expanded = false; syncInputState(true); }
    });
    window.addEventListener('resize', function () { if (IB.plusOpen) placePlusMenu(); });
    window.addEventListener('scroll', function () { if (IB.plusOpen) placePlusMenu(); }, true);

    var ti = $id('textInput');
    if (ti) {
      ti.addEventListener('focus', function () { IB.expanded = false; syncInputState(true); });
      ti.addEventListener('pointerdown', function () { if (IB.expanded) { IB.expanded = false; syncInputState(true); } });
      ti.addEventListener('input', function () { syncInputState(); });
    }
    bar.addEventListener('focusin', function () { setTimeout(function () { syncInputState(); }, 0); });
    bar.addEventListener('focusout', function () { setTimeout(function () { syncInputState(); }, 0); });

    bar.classList.add('rk816s-slim');
    IB.built = true;
    syncInputState(true);
    log('InputBar', { built: true, at: now() });
    return true;
  }

  function placePlusMenu() {
    var bar = $id('inputBar'), menu = $id('rk816sPlusMenu');
    if (!bar || !menu) return;
    var r = bar.getBoundingClientRect();
    menu.style.bottom = Math.max(8, Math.round(window.innerHeight - r.top + 6)) + 'px';
  }
  function openPlus() {
    var bar = $id('inputBar'), menu = $id('rk816sPlusMenu'), plus = $id('rk816sPlusBtn');
    if (!bar || !menu) return;
    IB.plusOpen = true;
    bar.classList.add('rk816s-plusopen');
    if (plus) plus.setAttribute('aria-expanded', 'true');
    placePlusMenu();
    IB.expanded = false; syncInputState(true);
    log('PlusMenu', { open: true, at: now() });
  }
  function closePlus() {
    var bar = $id('inputBar'), plus = $id('rk816sPlusBtn');
    if (!IB.plusOpen) return;
    IB.plusOpen = false;
    if (bar) bar.classList.remove('rk816s-plusopen');
    if (plus) plus.setAttribute('aria-expanded', 'false');
    log('PlusMenu', { open: false, at: now() });
  }

  function isTypingNow() {
    var ti = $id('textInput'), root = $id('talkRoot');
    if (!ti) return false;
    var focused = false;
    try { focused = document.activeElement === ti; } catch (e) {}
    var gkb = !!(root && root.classList.contains('gkb-open'));
    return focused || gkb || String(ti.value || '').trim().length > 0;
  }
  function syncInputState(force) {
    var bar = $id('inputBar'); if (!bar) return;
    var typing = isTypingNow();
    /* «>» 로 펼친 상태 — 입력칸을 다시 탭하거나 입력바 바깥을 누를 때까지 유지(터치에서는 버튼에 포커스가 안 남기 때문) */
    var typingView = typing || IB.expanded;
    if (typingView !== IB.typing || force) {
      IB.typing = typingView;
      bar.classList.toggle('rk816s-typing', typingView);
      var cb = $id('rk816sCollapse');
      if (cb) cb.setAttribute('aria-expanded', (typingView && IB.expanded) ? 'true' : 'false');
    }
    bar.classList.toggle('rk816s-expand', !!(typingView && IB.expanded));
    if (typing && !IB.wasTyping && IB.plusOpen) closePlus();
    IB.wasTyping = typing;
    var vb = $id('rk816sVoiceBtn'), mic = $id('micBtn');
    if (vb && mic) vb.classList.toggle('is-rec', mic.classList.contains('rec'));
  }

  /* ══ ③ 뉴스 틀어봐 → 실시간 뉴스 (프론트 빠른 연결 · worker #728~#729 와 2중) ══ */
  var NEWS_RE = /^(?:레키야?\s*)?(?:실시간\s*)?(?:뉴스|티비\s*뉴스|tv\s*뉴스)\s*(?:를|은|이|좀|한\s*번|한번)?\s*(?:틀어|틀어줘|틀어주세요|틀어봐|보여|보여줘|켜|켜줘|봐|봐줘|보자|시작|재생|해줘|줘)?[.!?~]*$|^(?:레키야?\s*)?(?:kbs\s*뉴스|ytn|ytn\s*뉴스|연합뉴스\s*tv|실시간\s*(?:tv|티비|뉴스))\s*(?:를|좀)?\s*(?:틀어|틀어줘|틀어주세요|틀어봐|보여|보여줘|켜|켜줘|봐)?[.!?~]*$/i;
  function isNewsCmd(s) {
    var t = clean(s);
    if (!t || t.length > 24) return false;
    if (/(유튜브|유투브|youtube)/i.test(t)) return false;
    if (/(검색|찾아|기사|써줘|알려|어때|뭐\s*있)/.test(t)) return false;
    return NEWS_RE.test(t);
  }
  try { window.__rk816sNewsCmd = isNewsCmd; } catch (eNc0) {}   /* talk-mode.js «#728~#729» 직통 가드가 호출 */
  function openLiveNews() {
    var t = T();
    /* v836 fix — 음성방에서 «뉴스 틀어봐»: 방을 강제 종료(방 종료 버튼 클릭)하지 않고
       다른 화면(유튜브·서류 등)처럼 화면 겹만 올린다 → 뒤로가기 1번 = 뉴스 닫고 음성방 복귀(LIFO)
       (예전엔 방을 먼저 끝내 버려 뒤로가기가 음성방이 아니라 홈/밖으로 튕겼다) */
    try { if (t && t.openView) t.openView('youtube', { raw: 'KBS 실시간 뉴스', live: 'kbs' }); } catch (e1) {}
    log('LiveNews', { at: now() });
    return true;
  }

  /* ══ ② 신비로운 오로라 «말로 다 한다» 전면 대화방 ══════════════════════════ */
  var RM = { on: false, cutKind: '', cutTimer: 0, seen: null, mo: null, lastUser: '', lastAi: '', lastSt: '', daily: null, dailyLoaded: false };

  var DAILY_FALL = {
    date: '2026-12-23', weekday: '수', weekdayKo: '수요일',
    title: '크리스마스 양말·유자차 겨울 아침 레키', badge: '12/23 수 · D-2',
    caption: '크리스마스 이틀 전 아침, 유자차 한 잔으로 따뜻하게 출동 준비!',
    features: ['빨간 크리스마스 양말 · 캔디케인', '김이 오르는 유자차 머그컵', '눈 덮인 창가 겨울 아침', '크리스마스 D-2 따뜻한 출동 준비'],
    image: 'assets/rk816s/daily-20261223.webp', motion: 'assets/rekki-daily-motion.mp4?v=816s'
  };

  function buildStars(el) {
    if (!el || el.getAttribute('data-built') === '1') return;
    el.setAttribute('data-built', '1');
    var html = '';
    for (var i = 0; i < 34; i++) {
      var x = (i * 37 + 11) % 100, y = (i * 53 + 7) % 82;
      var s = (i % 5 === 0) ? 2.4 : (i % 3 === 0 ? 1.8 : 1.2);
      var d = (2.6 + (i % 7) * 0.55).toFixed(2), dl = (-(i % 9) * 0.7).toFixed(2);
      html += '<i style="left:' + x + '%;top:' + y + '%;width:' + s + 'px;height:' + s + 'px;--d:' + d + 's;--dl:' + dl + 's"></i>';
    }
    el.innerHTML = html;
  }

  /* ── 말로 다 한다 EL-LED 이퀄라이저 — 홈(#rkOEq)과 동일한 납작한 분할 칸 ─────
     파랑(c1)→민트(c2)→노랑(c3)→핑크(c4) · 16열 × 4칸 · 듣기/말하기/생각/대기에 반응 */
  var LED = { cols: null, t0: 0, raf: 0, st: '', lv: [] };
  function buildRoomLed() {
    var eq = $id('rk816lEq');
    if (!eq) return false;
    if (LED.cols && LED.cols.length && eq.getAttribute('data-rk816s-led') === '1') return true;
    var h = '';
    for (var c = 0; c < 16; c++) {
      h += '<i class="rk816s-led" data-c="' + c + '"><b class="c1"></b><b class="c2"></b><b class="c3"></b><b class="c4"></b></i>';
    }
    eq.innerHTML = h;
    eq.classList.add('rk816s-ledbox');
    eq.setAttribute('data-rk816s-led', '1');
    LED.cols = Array.prototype.slice.call(eq.querySelectorAll('.rk816s-led'));
    LED.t0 = performance.now();
    if (!LED.raf) LED.raf = requestAnimationFrame(ledTick);
    return true;
  }
  function paintRoomLed(levels) {
    if (!LED.cols) return;
    LED.lv = levels;
    for (var c = 0; c < LED.cols.length; c++) {
      var kids = LED.cols[c].children, lv = levels[c] | 0;
      for (var k = 0; k < 4; k++) kids[k].classList.toggle('on', k < lv);
    }
  }
  function ledLevels(st, t) {
    /* v816t — EL-LED 파장 차분하게: 최대 3칸 · 느린 주기 · 낮은 진폭 (테두리 0 유지) */
    var out = [];
    for (var c = 0; c < 16; c++) {
      var v;
      if (st === 'listening') {
        v = Math.abs(0.5 + 0.5 * Math.sin(t * 4.6 + c * 0.9) * Math.sin(t * 2.1 + c * 0.41)) * 3.0 + ((c % 4 === 1) ? 0.6 : 0.12);
        v = Math.max(1, Math.min(4, Math.round(v)));
      } else if (st === 'speaking') {
        v = Math.abs(0.5 + 0.5 * Math.sin(t * 5.0 + c * 0.72) * Math.cos(t * 2.4 - c * 0.33)) * 3.1 + ((c % 4 === 2) ? 0.64 : 0.16);
        v = Math.max(1, Math.min(4, Math.round(v)));
      } else if (st === 'thinking') {
        v = 0.5 + 0.5 * Math.sin(t * 2.6 + c * 0.6);
        v = Math.max(1, Math.min(2, Math.round(v * 1.4 + 0.3)));
      } else {
        v = 0.5 + 0.5 * Math.sin(t * 0.9 + c * 0.55);
        v = Math.max(1, Math.min(2, Math.floor(v * 1.2) + 1));
      }
      out.push(v);
    }
    return out;
  }
  function ledTick(ts) {
    try {
      var room = $id('rk816lRoom');
      if (room && room.classList.contains('is-on') && LED.cols && LED.cols.length) {
        var st = statusOf();
        if (LED.st !== st) { LED.st = st; log('LedState', { st: st, at: now() }); }
        paintRoomLed(ledLevels(st, (ts - LED.t0) / 1000));
      }
    } catch (e0) {}
    LED.raf = requestAnimationFrame(ledTick);
  }

  function ensureRoomLayers() {
    var room = $id('rk816lRoom');
    if (!room) return false;
    if (room.getAttribute('data-rk816s') === '1') return true;
    var end = $id('rk816lRoomEnd');

    /* 1) 2D 레키 — 흰 네모 아바타 → 투명 배경 원조 2D (rekki-3d-body.png) */
    var img = $id('rk816lRekkiImg');
    if (img) {
      try { img.src = 'assets/rekki-3d-body.png?v=' + V; img.alt = '레키'; img.setAttribute('decoding', 'async'); } catch (e0) {}
    }
    var rekki = room.querySelector('.rk816l-rekki');
    if (rekki && img) {
      var twoD = document.createElement('div'); twoD.className = 'rk816s-2d'; twoD.id = 'rk816s2d';
      var frame = document.createElement('div'); frame.className = 'rk816s-frame';
      frame.appendChild(img);   /* 기존 img 를 그대로 옮겨 온다(이벤트·관찰 유지) */
      frame.insertAdjacentHTML('beforeend',
        '<i class="rk816s-lid l" aria-hidden="true"></i><i class="rk816s-lid r" aria-hidden="true"></i>'
        + '<span class="rk816s-mouth" aria-hidden="true"></span>'
        + '<span class="rk816s-tirehand" aria-hidden="true"></span>');
      twoD.appendChild(frame);
      rekki.appendChild(twoD);
    }
    /* 2) 3D/모션 컷 레이어 */
    if (rekki) {
      var cut = document.createElement('div'); cut.className = 'rk816s-cut'; cut.id = 'rk816sCut'; cut.setAttribute('aria-hidden', 'true');
      cut.innerHTML = '<video id="rk816sCutVid" muted playsinline loop preload="none"></video><img id="rk816sCutImg" alt="">'
        + '<i class="rk816s-cut-ring"></i><span class="rk816s-cut-cap" id="rk816sCutCap"></span>';
      rekki.appendChild(cut);
      var cv = $id('rk816sCutVid');
      if (cv) cv.addEventListener('error', onCutVideoErr);
    }

    /* 3) 상태 배지 — 레키 아래 (무대 흐름 안) */
    var stage = $id('rk816lStage');
    if (stage && !$id('rk816sStatus')) {
      var stt = document.createElement('div');
      stt.className = 'rk816s-status'; stt.id = 'rk816sStatus';
      stt.setAttribute('role', 'status'); stt.setAttribute('aria-live', 'polite'); stt.setAttribute('data-st', 'idle');
      stt.innerHTML = '<i aria-hidden="true"></i><b>✨ 말 걸어 보세요</b>';
      stage.appendChild(stt);
    }

    /* 4) 오로라 · 별빛 · 상단 배지 · 자막 · 힌트 · 오늘의 레키 카드 (종료 버튼 앞) */
    var aurora = document.createElement('div'); aurora.className = 'rk816s-aurora'; aurora.setAttribute('aria-hidden', 'true');
    aurora.innerHTML = '<i class="au1"></i><i class="au2"></i><i class="au3"></i><i class="au4"></i><i class="au5"></i>';
    var stars = document.createElement('div'); stars.className = 'rk816s-stars'; stars.id = 'rk816sStars'; stars.setAttribute('aria-hidden', 'true');
    buildStars(stars);

    var top = document.createElement('div'); top.className = 'rk816s-top';
    top.innerHTML = '<button type="button" class="rk816s-daily" id="rk816sDaily" aria-label="오늘의 레키 — 크리스마스 양말·유자차 겨울 아침 레키 · 톡하면 오늘의 레키를 봅니다">'
      + '<span class="rk816s-dbadge"><img src="assets/rk816s/badge-xmas-sock.webp" alt="" aria-hidden="true"></span>'
      + '<span class="rk816s-dthumb"><img id="rk816sDthumb" src="assets/rk816s/daily-20261223.webp" alt="" aria-hidden="true"></span>'
      + '<span class="rk816s-dtx"><b>오늘의 레키</b><span id="rk816sDtx">크리스마스 양말·유자차 겨울 아침 레키</span></span></button>'
      + '<span class="rk816s-title">✨ 말로 다 한다</span>';

    var sub = document.createElement('div'); sub.className = 'rk816s-sub'; sub.id = 'rk816sSub'; sub.hidden = true;
    sub.setAttribute('role', 'status'); sub.setAttribute('aria-live', 'polite');
    sub.innerHTML = '<div class="rk816s-sub-row rk816s-sub-u" id="rk816sSubU" hidden><i class="rk816s-sub-k">나</i><span id="rk816sSubUTx"></span></div>'
      + '<div class="rk816s-sub-row rk816s-sub-a" id="rk816sSubA" hidden><i class="rk816s-sub-k">레키</i><span id="rk816sSubATx"></span></div>';

    var hints = document.createElement('div'); hints.className = 'rk816s-hints'; hints.id = 'rk816sHints';
    hints.setAttribute('role', 'group'); hints.setAttribute('aria-label', '말하기 힌트');
    hints.innerHTML = '<button type="button" data-rk816s-hint="뉴스 틀어줘"><i aria-hidden="true">📺</i>뉴스 틀어줘</button>'
      + '<button type="button" data-rk816s-hint="견인 요금"><i aria-hidden="true">🧾</i>견인 요금</button>'
      + '<button type="button" data-rk816s-hint="근처 CCTV"><i aria-hidden="true">📹</i>근처 CCTV</button>';

    var dpop = document.createElement('div'); dpop.className = 'rk816s-dpop'; dpop.id = 'rk816sDailyPop'; dpop.hidden = true;
    dpop.setAttribute('role', 'dialog'); dpop.setAttribute('aria-label', '오늘의 레키');
    dpop.innerHTML = '<div class="rk816s-dpop-hd"><img src="assets/rk816s/badge-xmas-sock.webp" alt="">'
      + '<div><b id="rk816sDpopTtl">크리스마스 양말·유자차 겨울 아침 레키</b><span id="rk816sDpopSub">12/23 수 · D-2</span></div>'
      + '<button type="button" class="rk816s-dpop-x" id="rk816sDpopX" aria-label="닫기">✕</button></div>'
      + '<div class="rk816s-dpop-media"><video id="rk816sDpopVid" muted loop playsinline preload="none" poster="assets/rk816s/daily-20261223.webp">'
      + '<source src="assets/rekki-daily-motion.mp4?v=' + V + '" type="video/mp4"><source src="assets/rk816s/daily-motion.webm" type="video/webm"></video></div>'
      + '<div class="rk816s-dpop-cap" id="rk816sDpopCap">크리스마스 이틀 전 아침, 유자차 한 잔으로 따뜻하게 출동 준비!</div>'
      + '<div class="rk816s-dpop-ft" id="rk816sDpopFt"></div>'
      + '<div class="rk816s-dpop-fam"><img src="assets/rk816s/rekki-cut-family.webp" alt="">'
      + '<span><b>레키 패밀리 · 크리스마스 이브 전야</b>벽난로 거실에서 딸기 케이크와 촛불을 가운데 두고 가족이 함께 캐럴을 부르는 따뜻한 저녁!</span></div>';

    [aurora, stars, top, sub, hints, dpop].forEach(function (el) {
      if (end && end.parentNode === room) room.insertBefore(el, end); else room.appendChild(el);
    });

    /* 5) 종료 버튼 — 빨간 [통화 종료] 라벨 */
    if (end) {
      if (!end.querySelector('.rk816l-end-tx')) {
        var tx = document.createElement('span'); tx.className = 'rk816l-end-tx'; tx.textContent = '통화 종료';
        end.appendChild(tx);
      }
      end.setAttribute('aria-label', '통화 종료 — 말로 다 한다 끄기');
      end.setAttribute('title', '통화 종료');
    }

    /* 6) 이퀄라이저 — 홈과 동일한 EL-LED 분할 칸 (파랑→민트→노랑→핑크) */
    buildRoomLed();

    /* 7) 이벤트 */
    var dailyB = $id('rk816sDaily');
    if (dailyB) dailyB.addEventListener('click', function (e) { e.preventDefault(); toggleDailyPop(); });
    var dpopX = $id('rk816sDpopX');
    if (dpopX) dpopX.addEventListener('click', function (e) { e.preventDefault(); toggleDailyPop(false); });
    var hbox = $id('rk816sHints');
    if (hbox) hbox.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-rk816s-hint]') : null;
      if (!b) return;
      e.preventDefault();
      var tx2 = b.getAttribute('data-rk816s-hint');
      log('HintTap', { text: tx2, at: now() });
      var t = T();
      if (t && t.handleUserText) { try { t.handleUserText(tx2, { via: 'text' }); } catch (e0) {} }
    });
    document.addEventListener('keydown', function (e) {
      if (e && e.key === 'Escape') { var p = $id('rk816sDailyPop'); if (p && !p.hidden) toggleDailyPop(false); }
    });

    room.setAttribute('data-rk816s', '1');
    loadDaily();
    log('RoomLayers', { built: true, at: now() });
    return true;
  }

  var CUTS = {
    greet:    { mp4: 'assets/rekki-daily-motion.mp4?v=' + V, webm: 'assets/rk816s/daily-motion.webm', img: 'assets/rk816s/daily-20261223.webp', cap: '오늘의 레키 · 크리스마스 양말·유자차 겨울 아침' },
    happy:    { mp4: 'assets/rekki-3d-happy.mp4', webm: 'assets/rekki-3d-happy.webm', img: 'assets/rk816s/rekki-cut-carol.webp', cap: '레키가 반가워요!' },
    dispatch: { mp4: 'assets/rekki-dispatch-tow.mp4', webm: 'assets/rekki-dispatch-tow.webm', img: 'assets/rk816s/rekki-cut-safety.webp', cap: '출동 준비 완료!' },
    carol:    { img: 'assets/rk816s/rekki-cut-carol.webp', cap: '오늘의 레키 · 캐럴 노래하기' },
    wake:     { img: 'assets/rk816s/rekki-cut-wake.webp', cap: '오늘의 레키 · 겨울 아침 기지개' },
    wish:     { img: 'assets/rk816s/rekki-cut-wish.webp', cap: '오늘의 레키 · 촛불 소원 빌기' },
    safety:   { img: 'assets/rk816s/rekki-cut-safety.webp', cap: '오늘의 레키 · 눈길 안전삼각대' }
  };

  function onCutVideoErr() {
    var vid = $id('rk816sCutVid'), room = $id('rk816lRoom');
    if (!vid || !room) return;
    var fb = vid.getAttribute('data-fallback'), cur = vid.getAttribute('data-src');
    if (fb && cur !== fb) {
      vid.setAttribute('data-src', fb);
      try { vid.src = fb; vid.load(); var p = vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {}
      return;
    }
    var im = vid.getAttribute('data-imgfb');
    if (im) {
      var i = $id('rk816sCutImg');
      if (i) i.src = im;
      room.classList.add('rk816s-cut-img');
    }
  }

  function playCut(kind, ms) {
    var room = $id('rk816lRoom');
    if (!room) return false;
    ensureRoomLayers();
    if (!room.classList.contains('is-on')) return false;
    var def = CUTS[kind]; if (!def) return false;
    RM.cutKind = kind;
    var img = $id('rk816sCutImg'), vid = $id('rk816sCutVid'), cap = $id('rk816sCutCap');
    if (cap) cap.textContent = def.cap || '';
    if (def.mp4 || def.webm) {
      room.classList.remove('rk816s-cut-img');
      if (img && def.img) { try { img.src = def.img; } catch (e0) {} }
      if (vid) {
        var src = def.mp4 || def.webm;
        try {
          vid.pause();
          vid.setAttribute('data-src', src);
          vid.setAttribute('data-fallback', def.webm && def.webm !== src ? def.webm : '');
          vid.setAttribute('data-imgfb', def.img || '');
          vid.src = src; vid.load(); vid.currentTime = 0;
          var p = vid.play(); if (p && p.catch) p.catch(function () {});
        } catch (e1) {}
      }
    } else if (def.img) {
      room.classList.add('rk816s-cut-img');
      if (vid) { try { vid.pause(); } catch (e2) {} }
      if (img) img.src = def.img;
    }
    room.classList.add('rk816s-cut-on');
    if (kind === 'greet' || kind === 'happy') room.classList.add('rk816s-wave');
    log('Cut', { kind: kind, cap: def.cap || '', at: now() });
    try { clearTimeout(RM.cutTimer); } catch (e3) {}
    RM.cutTimer = setTimeout(function () { stopCut(); }, ms || 2400);
    return true;
  }
  function stopCut() {
    var room = $id('rk816lRoom');
    if (room) room.classList.remove('rk816s-cut-on');
    try { clearTimeout(RM.cutTimer); } catch (e0) {}
    RM.cutKind = '';
    var vid = $id('rk816sCutVid'); if (vid) { try { vid.pause(); } catch (e1) {} }
    log('CutEnd', { at: now() });
  }

  function renderSub() {
    var room = $id('rk816lRoom'), sub = $id('rk816sSub');
    if (!sub) return;
    var U = $id('rk816sSubU'), A = $id('rk816sSubA'), ut = $id('rk816sSubUTx'), at = $id('rk816sSubATx');
    if (!RM.lastUser && !RM.lastAi) {
      sub.hidden = true;
      if (room) room.classList.remove('rk816s-has-sub');
      return;
    }
    sub.hidden = false;
    if (room) room.classList.add('rk816s-has-sub');
    if (U && ut) { if (RM.lastUser) { U.hidden = false; ut.textContent = RM.lastUser; } else U.hidden = true; }
    if (A && at) {
      if (RM.lastAi) { A.hidden = false; A.classList.remove('is-wait'); at.textContent = RM.lastAi; }
      else if (RM.lastUser) { A.hidden = false; A.classList.add('is-wait'); at.textContent = '레키가 답하는 중…'; }
      else A.hidden = true;
    }
    try { sub.classList.remove('is-flash'); void sub.offsetWidth; sub.classList.add('is-flash'); } catch (e) {}
  }
  function setSub(user, ai) {
    if (user !== undefined && user !== null) RM.lastUser = clean(user).slice(0, 240);   /* v816t — 자막 글씨 상단 배치·긴 답변 안 잘리게(최대 900자·스크롤) */
    if (ai !== undefined && ai !== null) RM.lastAi = clean(ai).slice(0, 900);
    renderSub();
    log('Sub', { user: RM.lastUser, ai: RM.lastAi, at: now() });
  }
  function clearSub() {
    RM.lastUser = ''; RM.lastAi = '';
    renderSub();
  }

  function loadDaily() {
    if (RM.dailyLoaded) return;
    RM.dailyLoaded = true;
    var apply = function (d) {
      if (!d || !d.title) return;
      RM.daily = d;
      var tx = $id('rk816sDtx'); if (tx) tx.textContent = d.title;
      var db = $id('rk816sDaily');
      if (db) {
        db.setAttribute('aria-label', '오늘의 레키 — ' + d.title + ' · 톡하면 오늘의 레키를 봅니다');
        db.title = '오늘의 레키 · ' + d.title;
      }
      var ttl = $id('rk816sDpopTtl'); if (ttl) ttl.textContent = d.title;
      var sb = $id('rk816sDpopSub'); if (sb) sb.textContent = d.badge || ((d.date || '') + (d.weekday ? ' ' + d.weekday : ''));
      var cp = $id('rk816sDpopCap'); if (cp) cp.textContent = d.caption || '';
      var ft = $id('rk816sDpopFt');
      if (ft && d.features && d.features.length) ft.innerHTML = d.features.map(function (x) { return '<span>' + String(x).replace(/[<>&]/g, '') + '</span>'; }).join('');
      log('Daily', { date: d.date, title: d.title, at: now() });
    };
    apply(DAILY_FALL);
    try {
      fetch('assets/rekki-daily.json?v=' + V + '&t=' + now(), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) { if (j && j.date) apply(j); })
        ['catch'](function () {});
    } catch (e0) {}
  }

  function toggleDailyPop(force) {
    var pop = $id('rk816sDailyPop');
    if (!pop) return;
    var show = (force === true) ? true : (force === false ? false : pop.hidden);
    pop.hidden = !show;
    var vid = $id('rk816sDpopVid');
    if (vid) {
      try {
        if (show) { vid.currentTime = 0; var p = vid.play(); if (p && p.catch) p.catch(function () {}); }
        else vid.pause();
      } catch (e) {}
    }
    log('DailyPop', { show: show, at: now() });
  }

  function statusOf() {
    var t = T(); var s = (t && t.state) || {};
    if (s.rec) return 'listening';
    if (s.thinking || s.busy) return 'thinking';
    if (s.speaking) return 'speaking';
    return 'idle';
  }
  var ST_TXT = { idle: '✨ 말 걸어 보세요', listening: '👂 듣고 있어요…', speaking: '💬 말하는 중…', thinking: '✨ 생각 중…' };

  function syncRoom() {
    var room = $id('rk816lRoom');
    if (!room) return;
    ensureRoomLayers();
    var on = room.classList.contains('is-on');
    if (on && !RM.on) {
      RM.on = true;
      clearSub();
      room.classList.remove('rk816s-cut-on', 'rk816s-cut-img');
      try { clearTimeout(RM.cutTimer); } catch (e0) {}
      RM.cutKind = '';
      log('RoomOpen', { at: now() });
      setTimeout(function () { if (RM.on) playCut('greet', 2500); }, 460);
    } else if (!on && RM.on) {
      RM.on = false;
      stopCut();
      room.classList.remove('rk816s-wave');
      log('RoomClose', { at: now() });
    }
    if (!on) return;
    var st = statusOf();
    if (st !== RM.lastSt) {
      RM.lastSt = st;
      var el = $id('rk816sStatus');
      if (el) {
        el.setAttribute('data-st', st);
        var b = el.querySelector('b'); if (b) b.textContent = ST_TXT[st] || ST_TXT.idle;
      }
      room.classList.toggle('rk816s-speaking', st === 'speaking');
      log('Status', { st: st, at: now() });
    }
    if (!RM.cutKind) room.classList.toggle('rk816s-wave', st === 'idle' || st === 'listening');
  }

  /* ══ 말풍선 관찰 — 실시간 자막 · 감정 컷 · 뉴스 연결 ══════════════════════════ */
  var HAPPY_RE = /(고마워|고맙|감사|최고|잘했어|반가워|반갑|안녕|사랑|축하|생일|메리\s*크리스마스|크리스마스|캐럴|기뻐|좋아|신나)/;
  var DISPATCH_RE = /(출동|구난|사고\s*(났|나|난|접수|현장)|고장|펑크|빵구|방전|타이어\s*(터|펑)|잠겼)/;
  var DISPATCH_TOW_RE = /(견인|렉카|견인차)/;

  function onUserSaid(txt) {
    var s = clean(txt);
    if (!s) return;
    log('UserSaid', { text: s.slice(0, 100), at: now() });
    if (RM.on) {
      RM.lastUser = s.slice(0, 240); RM.lastAi = '';
      renderSub();
    }
    if (isNewsCmd(s)) { openLiveNews(); return; }
    if (RM.on) {
      if (/(크리스마스|캐럴|메리)/.test(s)) playCut('carol', 2600);
      else if (HAPPY_RE.test(s)) playCut('happy', 2400);
      else if (DISPATCH_RE.test(s) || (DISPATCH_TOW_RE.test(s) && !/(요금|견적|비용|얼마|계산)/.test(s))) playCut('dispatch', 2400);
    }
  }
  function onAiSaid(txt) {
    var s = clean(txt);
    if (!s) return;
    if (RM.on) {
      RM.lastAi = s.slice(0, 900);
      renderSub();
    }
  }

  function bubbleTextOf(r) {
    try {
      if (!r) return '';
      if (r.classList && r.classList.contains('tr-bub-photo')) return '';
      var pv = r.querySelector('.tr-type-tx');
      var tx = '';
      if (pv) tx = clean(pv.textContent);
      else {
        var sps = r.querySelectorAll('span');
        for (var i = 0; i < sps.length; i++) {
          var sp = sps[i];
          if (sp.classList.contains('tr-dots') || sp.classList.contains('tr-type-tx') || sp.classList.contains('tr-utype-tx')) continue;
          var t2 = clean(sp.textContent);
          if (t2) { tx = t2; break; }
        }
        if (!tx) tx = clean(r.textContent);
      }
      if (/^레키가 생각 중$|^레키가 답하는 중…$|^레키가 답하는 중$/.test(tx)) tx = '';
      return tx.slice(0, 900);
    } catch (e) { return ''; }
  }
  /* v830 — 마지막 버블 텍스트 갱신(characterData 포함)·스트리밍 문장을 매번 다시 읽어 자막(#rk816sSub)에 실시간 반영 */
  function scanBubbles() {
    var box = $id('bubbles'); if (!box) return;
    try {
      if (!RM.bl) RM.bl = { user: '', ai: '' };
      var uRows = box.querySelectorAll('.tr-msg.user .tr-bub');
      var u = '';
      for (var i = uRows.length - 1; i >= 0; i--) { var tu = bubbleTextOf(uRows[i]); if (tu) { u = tu.slice(0, 240); break; } }
      if (u && u !== RM.bl.user) {
        RM.bl.user = u;
        if (RM.on) { RM.lastUser = u; RM.lastAi = ''; renderSub(); log('SubLiveUser', { text: u.slice(0, 80), at: now() }); }
      }
      var aRows = box.querySelectorAll('.tr-msg.ai .tr-bub');
      var a = '', pendingAi = false;
      /* v830 — 실시간 음성 트랜스크립트(delta)가 방금 들어왔으면 그 문장을 우선 표시(앞 버블로 덮이지 않게) */
      if (RM.liveAt && RM.liveText && (now() - RM.liveAt) < 4000) {
        var _la = { user: RM.bl.user, ai: RM.liveText };
        RM.bl.ai = RM.liveText;
        if (RM.on && RM.lastAi !== RM.liveText) { RM.lastAi = RM.liveText.slice(0, 900); renderSub(); }
        return;
      }
      for (var j = aRows.length - 1; j >= 0; j--) {
        var row = aRows[j]; if (row.classList.contains('tr-bub-photo')) continue;
        var tr = row.closest ? row.closest('.tr-msg') : null;
        if (tr && tr.classList.contains('pending')) {
          var stv = ''; try { stv = clean(window.__talkStreamShownText || ''); } catch (eS0) {}
          var tv = bubbleTextOf(row);
          a = stv || tv; pendingAi = true;
          if (a) break;
          continue;
        }
        var ta = bubbleTextOf(row);
        if (ta) { a = ta; break; }
      }
      if (a && (pendingAi || a !== RM.bl.ai)) {
        RM.bl.ai = a;
        if (RM.on) { RM.lastAi = a.slice(0, 900); renderSub(); if (!pendingAi) log('SubLiveAi', { text: a.slice(0, 80), at: now() }); }
      }
    } catch (e1) {}
  }
  /* v830 — 실시간 음성 트랜스크립트(response.output_audio_transcript.delta/done)도 같은 자막으로 즉시 */
  function liveSubAi(text, done) {
    var t = clean(text).slice(0, 900);
    if (!t) return false;
    if (!RM.bl) RM.bl = { user: '', ai: '' };
    RM.liveText = t; RM.liveAt = now();
    RM.bl.ai = t;
    if (RM.on) { RM.lastAi = t; renderSub(); }
    log('SubRt', { done: !!done, len: t.length, at: now() });
    try { window.__rk816sSubLive = { who: 'ai', text: t, done: !!done, at: now() }; } catch (e0) {}
    return true;
  }
  function liveSubUser(text) {
    var t = clean(text).slice(0, 240);
    if (!t) return false;
    if (!RM.bl) RM.bl = { user: '', ai: '' };
    RM.liveAt = 0; RM.liveText = '';
    RM.bl.user = t;
    if (RM.on) { RM.lastUser = t; RM.lastAi = ''; renderSub(); }
    return true;
  }
  function installBubbleWatch() {
    var box = $id('bubbles');
    if (!box) return false;
    if (RM.mo) { try { RM.mo.disconnect(); } catch (e0) {} }
    RM.seen = (typeof WeakSet !== 'undefined') ? new WeakSet() : null;
    RM.bl = { user: '', ai: '' };
    function scan() {
      try {
        var rows = box.querySelectorAll('.tr-msg.user .tr-bub, .tr-msg.ai .tr-bub');
        for (var i = 0; i < rows.length; i++) {
          var r = rows[i];
          if (r.hasAttribute('data-rk816s-seen')) continue;
          if (RM.seen) RM.seen.add(r);
          r.setAttribute('data-rk816s-seen', '1');
          if (r.classList && r.classList.contains('tr-bub-photo')) continue;
          var tx = bubbleTextOf(r);
          if (!tx) continue;
          var isUser = !!(r.closest && r.closest('.tr-msg.user'));
          RM.liveAt = 0; RM.liveText = '';
          if (isUser) onUserSaid(tx); else onAiSaid(tx);
        }
      } catch (e1) {}
      scanBubbles();
    }
    try {
      RM.mo = new MutationObserver(function () { setTimeout(scan, 40); });
      RM.mo.observe(box, { childList: true, subtree: true, characterData: true });
    } catch (e2) {}
    log('BubbleWatch', { at: now(), v830: 'characterData' });
    return true;
  }

  /* ══ ④ 홈 시작화면 2분할 캡슐 «● 📞 1599-4984 | 접수 ›» ══════════════════ */
  function buildCallCap() {
    if ($id('rk816sCallWrap')) return true;
    var pf = $('.tr-view[data-view="home"] .tr-pf');
    if (!pf) return false;
    var w = document.createElement('div');
    w.id = 'rk816sCallWrap'; w.className = 'rk816s-callwrap';
    w.setAttribute('role', 'group'); w.setAttribute('aria-label', '렉카연대 24시 — 전화 1599-4984 · 바로출동 접수');
    w.innerHTML = '<a class="rk816s-call-tel" id="rk816sCall" href="tel:15994984" aria-label="전화 1599-4984 — 눌러서 바로 전화 걸기" title="전화 1599-4984 — 바로 전화">'
      + '<span class="rk816s-call-ic" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5.5 3.5h3.2l1.6 4-2 1.5a12.5 12.5 0 0 0 6.2 6.2l1.5-2 4 1.6v3.2a1.8 1.8 0 0 1-2 1.8C10.6 19.2 4.8 13.4 3.7 5.5a1.8 1.8 0 0 1 1.8-2z"/></svg></span>'
      + '<span class="rk816s-call-num">1599-4984</span>'
      + '<span class="rk816s-call-24"><i aria-hidden="true"></i>24시</span></a>'
      + '<span class="rk816s-call-sep" aria-hidden="true"></span>'
      + '<button type="button" class="rk816s-call-go" id="rk816sCallGo" aria-label="바로출동 접수 화면으로 이동">접수 <b aria-hidden="true">›</b></button>';
    pf.appendChild(w);
    var go = $id('rk816sCallGo');
    if (go) go.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var ok = false, t = T();
      try { if (t && typeof t.runHomeSet === 'function') ok = !!t.runHomeSet('dispatch'); } catch (e0) {}
      if (!ok) { try { if (t && typeof t.openGoNow === 'function') { t.openGoNow({}); ok = true; } } catch (e1) {} }
      log('CallGo', { ok: ok, at: now() });
    });
    var tel = $id('rk816sCall');
    if (tel) tel.addEventListener('click', function () { log('CallTel', { at: now() }); });
    placeCallCap();
    log('CallCap', { built: true, at: now() });
    return true;
  }

  function placeCallCap() {
    var w = $id('rk816sCallWrap');
    if (!w) return;
    var view = $('.tr-view[data-view="home"]');
    if (!view || !view.classList.contains('is-on')) return;
    var pf = w.parentNode; if (!pf) return;
    var deck = pf.querySelector('.tr-pf-deck');
    var card = pf.querySelector('#pfDeck .tr-pf-card.is-c');
    if (!deck) return;
    var pr = pf.getBoundingClientRect(), dr = deck.getBoundingClientRect();
    var cr = card ? card.getBoundingClientRect() : null;
    var bandTop = dr.top, bandBottom = (cr && cr.top > dr.top) ? cr.top : dr.top + 44;
    var h = w.offsetHeight || 34;
    var gap = bandBottom - bandTop;
    /* v842 — 캡슐 아래·카드 윗테두리 사이 숨통 +12px: 덱 위쪽 여유를 최대 16px까지 써서 캡슐을 살짝 올린다(겹침 0 유지)
     · top 은 «실제 offsetParent» 기준 (pfStage) → 뷰포트 좌표로 계산한 뒤 offsetParent.top 을 뺀다 */
    var EXTRA = 13;
    var op = w.offsetParent || pf;
    var opTop = (op && op.getBoundingClientRect) ? op.getBoundingClientRect().top : pr.top;
    var upMax = Math.min(16, Math.max(0, bandTop - pr.top - 2));
    var topBound = bandTop - upMax;
    /* v842 — 상단 «렉카연대 · 24시» 칩과 가로로 겹치는 자리면 칩 아래로: 캡슐이 칩을 덮지 않게 */
    try {
      var chipEl = pf.querySelector('.tr-pf-top .tr-pf-chip');
      if (chipEl && chipEl.offsetParent !== null) {
        var cpr = chipEl.getBoundingClientRect(), wpr = w.getBoundingClientRect();
        if (cpr.width > 1 && cpr.bottom > pr.top && cpr.right > wpr.left - 4 && cpr.left < wpr.right + 4) topBound = Math.max(topBound, cpr.bottom + 1);
      }
    } catch (eCh) {}
    var gap2 = bandBottom - topBound;
    var wantVp = (gap2 >= h + EXTRA) ? (topBound + (gap2 - h - EXTRA) / 2)
      : (topBound + Math.max(0, gap2 - h - 13));
    if (wantVp < pr.top + 2) wantVp = pr.top + 2;
    var top = wantVp - opTop;
    if (top < 2) top = 2;
    /* rk-v840.css 의 `top:24px !important` 를 이기려면 인라인 !important 로 넣어야 실제로 움직인다 (v842) */
    try { w.style.setProperty('top', Math.round(top) + 'px', 'important'); } catch (eSI) { w.style.top = Math.round(top) + 'px'; }
    try {
      var _wr = w.getBoundingClientRect();
      window.__rk816sCallPos = { top: Math.round(top), h: h, gap: Math.round(gap), bandTop: Math.round(bandTop), bandBottom: Math.round(bandBottom),
        cardTop: cr ? Math.round(cr.top) : null, overlapCard: cr ? Math.max(0, Math.round(_wr.bottom - cr.top)) : 0,
        bottomGap: cr ? Math.round(cr.top - _wr.bottom) : null, topGap: Math.round(_wr.top - pr.top) };
    } catch (e0) {}
  }

  /* 카드 제목 글씨 크기 1개 고정 — v816i/j/k 의 카드별 자동 축소(인라인 font-size) 를 지워 CSS 통일 크기 적용 */
  function fixCardTitles() {
    try {
      var els = document.querySelectorAll('#pfDeck .tr-pf-card .tr-pf-lb b');
      for (var i = 0; i < els.length; i++) {
        var st = els[i].style;
        if (st && st.getPropertyValue('font-size')) st.removeProperty('font-size');
      }
    } catch (e0) {}
  }
  var titleMO = null, titleDeck = null;
  function watchCardTitles() {
    fixCardTitles();
    if (!window.MutationObserver) return;
    try {
      var d = $id('pfDeck');
      if (d === titleDeck && titleMO) return;
      if (titleMO) { try { titleMO.disconnect(); } catch (e0) {} titleMO = null; }
      titleDeck = d;
      if (d) {
        titleMO = new MutationObserver(function () { fixCardTitles(); placeCallCap(); });
        titleMO.observe(d, { subtree: true, attributes: true, attributeFilter: ['style', 'class'] });
      }
    } catch (e1) {}
  }

  /* ══ 부팅 ══════════════════════════════════════════════════════════════════ */
  var TICK_N = 0;
  function tick() {
    TICK_N++;
    try { if (!IB.built) buildInputBar(); } catch (e0) {}
    try { syncInputState(); } catch (e1) {}
    try { if (!$id('rk816sCallWrap')) buildCallCap(); else placeCallCap(); } catch (e2) {}
    try { syncRoom(); } catch (e3) {}
    try { if (!RM.seen) installBubbleWatch(); else if (RM.on) scanBubbles(); } catch (e4) {}
    try { watchCardTitles(); } catch (e5) {}
    try { if (TICK_N % 4 === 0) fixCardTitles(); } catch (e6) {}
  }

  function init() {
    buildInputBar();
    buildCallCap();
    installBubbleWatch();
    ensureRoomLayers();
    watchCardTitles();
    tick();
    setInterval(tick, 240);
    window.addEventListener('resize', function () { try { placeCallCap(); } catch (e0) {} });
    window.addEventListener('load', function () { tick(); });
    log('Init', { at: now() });
  }

  try { window.__rk816sLiveAi = function (t, done) { return liveSubAi(t, done); }; window.__rk816sLiveUser = function (t) { return liveSubUser(t); }; } catch (eLive0) {}
  window.__rk816s = {
    version: V,
    buildInputBar: buildInputBar,
    buildCallCap: buildCallCap,
    placeCallCap: placeCallCap,
    fixCardTitles: fixCardTitles,
    ensureRoomLayers: ensureRoomLayers,
    syncInputState: syncInputState,
    syncRoom: syncRoom,
    openPlus: openPlus, closePlus: closePlus,
    playCut: playCut, stopCut: stopCut,
    setSub: setSub, clearSub: clearSub, scanBubbles: scanBubbles, liveSubAi: liveSubAi, liveSubUser: liveSubUser,
    openLiveNews: openLiveNews, isNewsCmd: isNewsCmd,
    toggleDailyPop: toggleDailyPop,
    state: function () {
      var bar = $id('inputBar'), room = $id('rk816lRoom');
      return {
        typing: IB.typing, expanded: IB.expanded, plusOpen: IB.plusOpen,
        roomOn: !!(room && room.classList.contains('is-on')), cutKind: RM.cutKind,
        lastUser: RM.lastUser, lastAi: RM.lastAi, lastSt: RM.lastSt,
        ledCols: LED.cols ? LED.cols.length : 0, ledSt: LED.st || '', ledLv: LED.lv.slice(),
        cls: bar ? bar.className : ''
      };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
