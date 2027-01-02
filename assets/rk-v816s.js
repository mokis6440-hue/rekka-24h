/* ══════════════════════════════════════════════════════════════════════════════
   v816s — 39차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋/푸시/배포 금지)
     ① 삼성 메시지형 «1줄» 슬림 입력창
        · 평소 [🖼️ 갤러리] [📷 카메라] [+] [ 넓은 입력창 ] [🎙️ 음성]
        · [● 투명] · [🔊/🔇 타건음] · [⋯ 화면 높이 설정] 은 [+] 더보기 메뉴 안으로 이동
        · 글 쓸 때(focus/입력) 왼쪽 도구가 «>» 로 접혀 입력창 최대 폭 → «>» 탭하면 다시 펼침
        · 하단 [만능 카메라 · 톡으로 말하기 · 말로 다 한다] 3버튼은 그대로
     ② 신비로운 오로라 «말로 다 한다» 전면 대화방
        · 깊은 밤하늘 + 오로라 리본 + 별빛 (GPU CSS) · 투명 2D 레키(rekki-mascot/rekki_hair_official.webp · 흰 네모 0)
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

  /* ══ ④ 홈 시작화면 캡슐 자리(빈 껍데기) ═══════════════════════════════════════
     v922 (169) — 옛 «● 24시 접수 | 1599-4984» 2분할 캡슐(버튼 #rk816sCallGo/#rk816sCall)을
     실제로 삭제했다. 지금 그 자리에는 v848/rk914 의 홈 «렉카연대 1599-4984» 막대(.rk848-bar)만
     이 껍데기 안에 들어간다. 옛 버튼이 열던 «출동» 멀티 세트(옛 접수 구성)도 함께 제거. */
  function buildCallCap() {
    if ($id('rk816sCallWrap')) return true;
    var pf = $('.tr-view[data-view="home"] .tr-pf');
    if (!pf) return false;
    var w = document.createElement('div');
    w.id = 'rk816sCallWrap'; w.className = 'rk816s-callwrap';
    w.innerHTML = '';
    pf.appendChild(w);
    placeCallCap();
    log('CallCap', { built: true, at: now(), v922: 'old-24h-button-removed' });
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
    try { watchCardTitles(); } catch (e3) {}
    try { if (TICK_N % 4 === 0) fixCardTitles(); } catch (e4) {}
  }

  function init() {
    buildInputBar();
    buildCallCap();
    watchCardTitles();
    tick();
    setInterval(tick, 240);
    window.addEventListener('resize', function () { try { placeCallCap(); } catch (e0) {} });
    window.addEventListener('load', function () { tick(); });
    log('Init', { at: now() });
  }

  window.__rk816s = {
    version: V,
    buildInputBar: buildInputBar,
    buildCallCap: buildCallCap,
    placeCallCap: placeCallCap,
    fixCardTitles: fixCardTitles,
    syncInputState: syncInputState,
    openPlus: openPlus, closePlus: closePlus,
    openLiveNews: openLiveNews, isNewsCmd: isNewsCmd,
    state: function () {
      var bar = $id('inputBar');
      return { typing: IB.typing, expanded: IB.expanded, plusOpen: IB.plusOpen, cls: bar ? bar.className : '' };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
