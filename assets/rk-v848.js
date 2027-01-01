/* ══════════════════════════════════════════════════════════════════════════════
   rk-v848.js — v848 로컬 미리보기(커밋·푸시·서버 배포 금지 · worker.js 무수정)
     [1] 홈 위젯 카드 9장 공통 — 캡슐 → 카드 안 떠 있는 3칸 탭 바(C안: ● 24시 접수 | ☁ 1599-4984 | ≡ 전체 · 위 사각/아래 24px)
         · 레키 한마디 «안산 오전 · 맑음» 카드 좌상단(알약 없이) · ☆ 같은 톤 · 제목 박스 제거·30% 축소 · 안내문 삭제
         · 홈 중복 원형 마이크 삭제(입력칸 확장) · 독 좌우 여백 5px
     [2] 마이크 LED 3상태(대기 은빛 호흡 · 듣기 #10b981+흰링 · 실행 #f59e0b) — LED 점 · 아이콘 · «말로 다 한다» 파형
     [3] 홈 이퀄라이저 반응형 멀티 컬러 — 대기 잔잔 · 위젯 터치/스와이프 빨강 · 듣기 초록 · 실행 주황
     [4] 톡방 상단 한 줄 슬림 통화 카드 — 얼굴 28px(톡=파란 렉키 / 말=보라 이든 ㅇ) · 이름 · 타이머 · 스피커 · 빨간 통화 · 글씨 크기
         · «말로 다 한다» = 톡방 화면 그대로(별도 음성방 #rk816lRoom 숨김) · 얼굴 톡 = 그 얼굴만 크게
     [5] 톡방 — 말풍선 옆 얼굴 24px · 말로 온 답변엔 이든 얼굴 · 사진 왼쪽 작은 썸네일(+글과 분리) · 탭하면 그 사진만 확대
     [6] 유튜브 «3박자 반반» — 위 영상 고정 + 중간 대화 독립 스크롤 + 아래 입력 독 · [전체 | 반반] 토글
         · 영상 톡 = 100% 확장 · 채팅 톡 = 75~80% + 위 20~25% 미니 플레이어 · PIP(⏸/✕/드래그/톡=확장)
   검증용 API: window.__rk848.state() · setYtMode(m) · ytMode() · callStart() · callEnd() · faceBig(on) · setEq(id) · micState()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk848) return;
  var V = '848';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function log(k, v) { try { (window.__rk848_log = window.__rk848_log || {})[k] = v; } catch (e) {} }
  function svg(inner, sw) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  var IC = {
    phone: svg('<path d="M21.6 16.8v2.6a2 2 0 0 1-2.2 2 19.4 19.4 0 0 1-8.5-3 19.1 19.1 0 0 1-5.9-5.9 19.4 19.4 0 0 1-3-8.6 2 2 0 0 1 2-2.2h2.6a2 2 0 0 1 2 1.7c.1.9.3 1.7.6 2.5a2 2 0 0 1-.5 2.1l-1.1 1.1a15.4 15.4 0 0 0 5.9 5.9l1.1-1.1a2 2 0 0 1 2.1-.5c.8.3 1.6.5 2.5.6a2 2 0 0 1 1.7 2Z"/>'),
    handset: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M6.6 3.4c.9-.1 1.8.4 2.1 1.3l1.2 3.1c.3.8.1 1.7-.5 2.3L8.1 11.4c1.2 2.2 3.1 4.1 5.3 5.3l1.3-1.3c.6-.6 1.5-.8 2.3-.5l3.1 1.2c.9.3 1.4 1.2 1.3 2.1l-.3 2.4c-.1.9-.9 1.6-1.8 1.5C10.9 21.2 2.8 13.1 1.9 4.7c-.1-.9.6-1.7 1.5-1.8z"/></svg>',
    menu3: svg('<path d="M4.2 7h15.6M4.2 12h15.6M4.2 17h15.6"/>', 2.2),
    speaker: svg('<path d="M4 9.4h3.2l4.3-3.6v12.4L7.2 14.6H4z"/><path d="M15.2 9a4.2 4.2 0 0 1 0 6"/><path d="M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/>'),
    hang: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08c-.18-.17-.29-.42-.29-.7 0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85-.33-.16-.56-.5-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z" transform="rotate(135 12 12)"/></svg>',
    pause: svg('<path d="M8.2 5.5v13M15.8 5.5v13"/>', 2.6),
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5.2v13.6L19 12z"/></svg>',
    close: svg('<path d="M6 6l12 12M18 6 6 18"/>', 2.4),
    expand: svg('<path d="M4 9.5V4h5.5M20 9.5V4h-5.5M4 14.5V20h5.5M20 14.5V20h-5.5"/>', 2)
  };

  /* 보라 이든(ㅇ) 얼굴 — 48×48 인라인 SVG (id 없음 → 여러 곳 중복 안전) */
  var EDEN = ''
    + '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">'
    + '<circle cx="24" cy="24" r="23" fill="#b39cf9"/>'
    + '<circle cx="24" cy="24" r="23" fill="none" stroke="#8b5cf6" stroke-width="1.4" opacity=".6"/>'
    + '<ellipse cx="24" cy="27.5" rx="17.5" ry="15.5" fill="#8b5cf6"/>'
    + '<ellipse cx="24" cy="20" rx="13" ry="7" fill="#c4b5fd" opacity=".55"/>'
    + '<ellipse cx="17.2" cy="23.4" rx="4.4" ry="5.4" fill="#ffffff"/>'
    + '<ellipse cx="30.8" cy="23.4" rx="4.4" ry="5.4" fill="#ffffff"/>'
    + '<circle cx="18" cy="24.4" r="2.4" fill="#1e1b4b"/>'
    + '<circle cx="30" cy="24.4" r="2.4" fill="#1e1b4b"/>'
    + '<circle cx="17.2" cy="23.2" r="0.8" fill="#ffffff"/>'
    + '<circle cx="29.2" cy="23.2" r="0.8" fill="#ffffff"/>'
    + '<path d="M19.2 33.4c2.6 2.4 7 2.4 9.6 0" stroke="#2e1065" stroke-width="2.3" fill="none" stroke-linecap="round"/>'
    + '</svg>';

  var S = {
    home: { m: 30, moved: 0, barBuilt: 0, barCard: null },
    mic: '', eq: '', eqRed: 0,
    call: { on: false, t0: 0, big: false, spk: true },
    yt: { mode: '', lastView: '', lastRko: '', chatWas: false, paused: false, pipPos: null, drag: null, pending: false, fitAt: 0 },
    photo: 0, eav: 0
  };

  function setAttr(k, v) {
    var h = document.documentElement;
    if (h.getAttribute(k) !== v) { try { h.setAttribute(k, v); } catch (e) {} }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [1] 홈 — 캡슐을 활성 카드 안 떠 있는 3칸 탭 바(C안)로 · 한마디 칩·☆·제목
     ══════════════════════════════════════════════════════════════════════════ */
  function buildBar(w) {
    if (!w || q('.rk848-bar', w)) return;
    var bar = document.createElement('div');
    bar.className = 'rk848-bar rk914-bar';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', '렉카연대 24시 — 전화 1599-4984');
    /* v914 (사장님 19:45·19:51 / #238023) — 홈 출동접수 카드 하단 줄:
       «● 24시 접수» 삭제(카드 자체를 누르면 출동접수로 진입) · «≡ 전체» 는 홈 오른쪽 위 고정 버튼(#rk914HomeAll)으로 이동
       · 전화기 아이콘 삭제(글씨만 깔끔하게) · «렉카연대 1599-4984» + 공식 슬로건을 사각 박스 안에 2줄로 함께 (박스 밖 별도 줄 없음) */
    /* v915 (162번) «렉카연대 1599-4984 이것만 / 소글 삭제 / 전화기아이콘 신모델로» —
       슬로건 줄 삭제 · 최신형 둥근 SVG 전화 아이콘 + «렉카연대 1599-4984» 한 줄만 (tel:15994984 유지) */
    bar.innerHTML = ''
      + '<a class="rk848-cell rk848-c2 rk914-telwide" id="rk848CellTel" href="tel:15994984" aria-label="렉카연대 1599-4984 — 눌러서 바로 전화 걸기">'
      +   '<span class="rk914-tel-ic" aria-hidden="true">' + IC.phone + '</span>'
      +   '<b class="rk914-tel-line">렉카연대 1599-4984</b>'
      + '</a>';
    w.appendChild(bar);
    var tel = q('#rk848CellTel', bar);
    if (tel && !tel.__rkTelKeep) {
      /* v860z #203514 — 홈 카드 전화 링크: 부모 카드 클릭 가로채기 차단(e.preventDefault 금지 → tel:15994984 기본 동작 유지) */
      tel.__rkTelKeep = 1;
      ['pointerdown', 'mousedown', 'touchstart'].forEach(function (ev) {
        tel.addEventListener(ev, function (e) { try { e.stopPropagation(); } catch (e0) {} }, false);
      });
      tel.addEventListener('click', function (e) { try { e.stopPropagation(); } catch (e0) {} });
      tel.addEventListener('touchend', function (e) { try { e.stopPropagation(); } catch (e0) {} }, false);
    }
    S.home.barBuilt++;
  }

  /* v914 보정 — 홈 위젯 위로 오버레이/시트가 열렸으면 «≡ 전체» 숨김
     (접수 마법사 #rk67 → html[data-rk67="1"] · 자체 보관함 .rk101-screen · 전체 메뉴 #rk823All · 전국관제 #rkpb-root.on) */
  function homeOverlayOn() {
    try {
      if (document.documentElement.getAttribute('data-rk67') === '1') return true;
      var screens = document.querySelectorAll('.rk101-screen:not([hidden]), #rk101Detail:not([hidden]), #rk823All:not([hidden])');
      for (var i = 0; i < screens.length; i++) {
        var cs = getComputedStyle(screens[i]);
        if (cs.display !== 'none' && cs.visibility !== 'hidden') return true;
      }
      var pb = id('rkpb-root');
      if (pb && pb.classList.contains('on')) return true;
    } catch (e) {}
    return false;
  }

  /* v914 — 홈 화면 오른쪽 맨 위 고정 «≡ 전체» 버튼 (기존 전체 메뉴 열기 기능 그대로) */
  function ensureHomeAll() {
    var b = id('rk914HomeAll');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.id = 'rk914HomeAll'; b.className = 'rk914-homeall';
      b.setAttribute('aria-label', '전체 메뉴 — 앱의 모든 메뉴와 기능');
      b.innerHTML = '<span class="rk914-ha-ic" aria-hidden="true">' + IC.menu3 + '</span><span>전체</span>';
      b.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        /* v929 (248 P1-2) — 홈 [≡ 전체] 칩은 새 유리폴더 전체 메뉴(64타일 glassPop)를 연다.
           (옛 120칸 바둑판 #rk823All 로 가던 경로를 유리폴더 openAllMenu('all') 로 교체 · 실패 시에만 옛 경로) */
        var T92 = window.__talk;
        if (T92 && typeof T92.openAllMenu === 'function') { try { T92.openAllMenu('all'); return; } catch (e92a) {} }
        var p823 = window.__rk823;
        if (p823 && typeof p823.openAll === 'function') { try { p823.openAll(); return; } catch (e1) {} }
        var a = id('rk823AllBtn'); if (a) a.click();
      });
      (document.body || document.documentElement).appendChild(b);
    }
    var on = false;
    try { on = String(talkState().view || '') === 'home'; } catch (e1) {}
    try {
      var hide = !on || document.documentElement.classList.contains('rk71-min');
      if (!hide && homeOverlayOn()) hide = true;
      if (b.hidden !== hide) b.hidden = hide;
    } catch (e2) {}
    return b;
  }

  function homeTick() {
    var card = q('#pfDeck .tr-pf-card.is-c');
    if (!card) { try { ensureHomeAll(); } catch (eHA0) {} return; }
    try { ensureHomeAll(); } catch (eHA1) {}
    var w = id('rk816sCallWrap');
    if (w) {
      buildBar(w);
      if (w.parentNode !== card) {
        try { w.parentNode.removeChild(w); } catch (e0) {}
        card.appendChild(w);
        try { w.style.removeProperty('top'); } catch (e1) {}
        w.style.setProperty('top', 'auto', 'important');
        S.home.moved++;
        log('BarMove', { n: S.home.moved, at: now() });
      }
      var cr = card.getBoundingClientRect();
      if (cr.width > 40) {
        var m = Math.round(clamp(cr.width * 0.10, 16, 30));
        if (m !== S.home.m) { S.home.m = m; w.style.setProperty('--rk848-m', m + 'px'); }
        else if (!w.style.getPropertyValue('--rk848-m')) w.style.setProperty('--rk848-m', m + 'px');
      }
    }
    var say = id('rk846Say');
    if (say && say.parentNode !== card) {
      try { say.parentNode.removeChild(say); } catch (e2) {}
      card.appendChild(say);
    }
  }

  /* 이퀄라이저·마이크 상태 (대기/듣기/실행 · 위젯 터치 빨강) */
  function stateTick() {
    var st = talkState();
    var mic = st.rec ? 'listen' : ((st.thinking || st.speaking || st.busy) ? 'run' : 'idle');
    if (mic !== S.mic) { S.mic = mic; setAttr('data-rk848-mic', mic); }
    if (!document.documentElement.getAttribute('data-rk848-mic')) setAttr('data-rk848-mic', mic);

    var eq = 'idle';
    if (now() < S.eqRed) eq = 'red';
    else if (mic === 'listen') eq = 'green';
    else if (mic === 'run') eq = 'orange';
    if (eq !== S.eq) {
      S.eq = eq; setAttr('data-rk848-eq', eq);
      var e = id('rk840Eq'); if (e) e.setAttribute('data-rk848-eq', eq);
    } else {
      var e2 = id('rk840Eq'); if (e2 && e2.getAttribute('data-rk848-eq') !== eq) e2.setAttribute('data-rk848-eq', eq);
    }
  }
  function eqPoke() { S.eqRed = now() + 620; }

  /* ═══════════════════════════════════════════════════════════════════════════
     [4] 톡방 상단 한 줄 슬림 통화 카드
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureCall() {
    var pane = id('chatPane');
    if (!pane) return null;
    var d = id('rk848Call');
    if (d && d.parentNode === pane) return d;
    if (!d) {
      d = document.createElement('div');
      d.id = 'rk848Call'; d.className = 'rk848-call'; d.setAttribute('data-mode', 'talk');
      d.setAttribute('role', 'region'); d.setAttribute('aria-label', '톡방 상단 — 통화 카드');
      d.innerHTML = ''
        + '<button type="button" class="rk848-face" id="rk848FaceBtn" aria-label="얼굴만 크게 보기">'
        +   '<span class="rk848-fwrap"><img class="rk848-fimg" src="assets/rekki-mascot/rekki_hair_official.webp?v=802s4" alt="" aria-hidden="true"><span class="rk848-eden" aria-hidden="true">' + EDEN + '</span></span>'
        +   '<i class="rk848-fring" aria-hidden="true"></i>'
        + '</button>'
        + '<div class="rk848-meta"><b class="rk848-name" id="rk848Name">레키</b><span class="rk848-sub" id="rk848Sub">톡으로 대화 중</span><span class="rk848-timer" id="rk848Timer">0:00</span></div>'
        + '<div class="rk848-btns">'
        +   '<button type="button" class="rk848-b" id="rk848Spk" aria-label="스피커" aria-pressed="true">' + IC.speaker + '</button>'
        +   '<button type="button" class="rk848-b rk848-hang" id="rk848Hang" aria-label="통화 시작 — 말로 다 한다">' + IC.hang + '</button>'
        +   '<button type="button" class="rk848-b rk848-size" id="rk848Sz" aria-label="글씨 크게/작게">가</button>'
        + '</div>';
      var fb = q('#rk848FaceBtn', d); if (fb) fb.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} faceBig(!S.call.big); });
      var hg = q('#rk848Hang', d); if (hg) hg.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} if (S.call.on) callEnd(); else callStart(); });
      var sp = q('#rk848Spk', d); if (sp) sp.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} spkToggle(); });
      var sz = q('#rk848Sz', d); if (sz) sz.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} if (window.__rk847 && window.__rk847.cycleTxt) window.__rk847.cycleTxt(); });
    }
    var bub = id('bubbles');
    if (bub && bub.parentNode === pane) pane.insertBefore(d, bub);
    else pane.appendChild(d);
    return d;
  }
  function ensureFaceBig() {
    var d = id('rk848FaceBig');
    if (d) return d;
    d = document.createElement('div'); d.id = 'rk848FaceBig';
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', '얼굴 크게 보기');
    d.innerHTML = '<div class="rk848-fb-card"><div class="rk848-fb-face" id="rk848FbFace"></div><b class="rk848-fb-name" id="rk848FbName">이든</b><span class="rk848-fb-sub" id="rk848FbSub">통화 중</span><span class="rk848-fb-x">눌러서 닫기</span></div>';
    d.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} faceBig(false); });
    (document.body || document.documentElement).appendChild(d);
    return d;
  }
  function faceBig(on) {
    var d = ensureFaceBig();
    on = !!on;
    if (on === S.call.big) { d.classList.toggle('is-on', on); return on; }
    S.call.big = on;
    var ch = document.documentElement.getAttribute('data-rk848-call') === '1';
    var f = id('rk848FbFace');
    if (f) f.innerHTML = ch ? EDEN : '<img src="assets/rekki-mascot/rekki_hair_official.webp?v=802s4" alt="">';
    var nm = id('rk848FbName'); if (nm) nm.textContent = ch ? '이든' : '레키';
    var sb = id('rk848FbSub'); if (sb) sb.textContent = ch ? ('통화 중 ' + timerText()) : '톡으로 대화 중';
    d.classList.toggle('is-on', on);
    if (on) { try { window.rkHistPushFn && window.rkHistPushFn('rk848-facebig', function () { faceBig(false); }); } catch (e0) {} }
    else { try { window.rkHistWithdraw && window.rkHistWithdraw('rk848-facebig'); } catch (e1) {} }
    log('FaceBig', { on: on, at: now() });
    return on;
  }
  function timerText() {
    var s = S.call.t0 ? Math.max(0, Math.floor((now() - S.call.t0) / 1000)) : 0;
    var mm = Math.floor(s / 60), ss = s % 60;
    return mm + ':' + (ss < 10 ? '0' : '') + ss;
  }
  function callStart() {
    try {
      var cb = id('contBtn');
      if (cb) cb.click();
      else if (window.__talk && window.__talk.setContinuous) window.__talk.setContinuous(true);
    } catch (e) {}
    log('CallStart', { at: now() });
  }
  function callEnd() {
    try { var t = window.__talk; var st = talkState();
      if (t && st.continuous) t.setContinuous(false);
      if (t && st.rec && t.stopRec) t.stopRec('cancel');
      if (t && st.speaking && t.stopSpeak) t.stopSpeak(false);
    } catch (e) {}
    S.call.on = false; S.call.t0 = 0;
    log('CallEnd', { at: now() });
  }
  function spkToggle() {
    var st = talkState();
    st.muted = !st.muted; S.call.spk = !st.muted;
    var b = id('rk848Spk'); if (b) b.setAttribute('aria-pressed', S.call.spk ? 'true' : 'false');
    return S.call.spk;
  }

  function callTick() {
    var card = ensureCall();
    if (!card) return;
    var st = talkState();
    var voice = !!(st.rec || st.continuous);
    if (voice) { if (!S.call.on) { S.call.on = true; S.call.t0 = now(); log('CallOn', { at: now() }); } }
    else if (S.call.on && !st.thinking && !st.speaking && !st.busy) { S.call.on = false; S.call.t0 = 0; log('CallOff', { at: now() }); }
    var call = S.call.on;
    setAttr('data-rk848-call', call ? '1' : '0');
    setAttr('data-rk848-voice', voice ? '1' : '0');
    var mode = call ? 'call' : 'talk';
    if (card.getAttribute('data-mode') !== mode) card.setAttribute('data-mode', mode);
    if (card.getAttribute('data-rk848-talk') !== (st.rec ? '1' : '0')) card.setAttribute('data-rk848-talk', st.rec ? '1' : '0');
    if (card.getAttribute('data-rk848-think') !== ((st.thinking || st.speaking || st.busy) ? '1' : '0')) card.setAttribute('data-rk848-think', (st.thinking || st.speaking || st.busy) ? '1' : '0');
    var nm = id('rk848Name'); if (nm) { var w = call ? '이든' : '레키'; if (nm.textContent !== w) nm.textContent = w; }
    var sb = id('rk848Sub'); if (sb) { var s2 = call ? (st.rec ? '듣는 중' : (st.speaking ? '말하는 중' : (st.thinking || st.busy ? '생각 중' : '통화 중'))) : '톡으로 대화 중'; if (sb.textContent !== s2) sb.textContent = s2; }
    var tm = id('rk848Timer'); if (tm && call) { var tt = timerText(); if (tm.textContent !== tt) tm.textContent = tt; }
    var hg = id('rk848Hang'); if (hg) { var lab = call ? '통화 종료 — 말로 다 한다 끄기' : '통화 시작 — 말로 다 한다'; if (hg.getAttribute('aria-label') !== lab) hg.setAttribute('aria-label', lab); }
    var sp = id('rk848Spk'); if (sp && sp.getAttribute('aria-pressed') !== (st.muted ? 'false' : 'true')) sp.setAttribute('aria-pressed', st.muted ? 'false' : 'true');
    // 얼굴 크게 보기 — 열려 있으면 실시간 반영
    if (S.call.big) {
      var fb = id('rk848FbFace');
      if (fb && fb.getAttribute('data-call') !== (call ? '1' : '0')) { fb.setAttribute('data-call', call ? '1' : '0'); fb.innerHTML = call ? EDEN : '<img src="assets/rekki-mascot/rekki_hair_official.webp?v=802s4" alt="">'; }
      var fn = id('rk848FbName'); if (fn) fn.textContent = call ? '이든' : '레키';
      var fs = id('rk848FbSub'); if (fs) fs.textContent = call ? ('통화 중 ' + timerText()) : '톡으로 대화 중';
    }
  }

  /* 말풍선 옆 얼굴(이든) · 사진 왼쪽 썸네일 · 글/사진 분리 */
  function bubbleTick() {
    var box = id('bubbles'); if (!box) return;
    var rows = qa('.tr-msg.ai', box);
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (!q(':scope > .rk848-eav', r) && !q(':scope > .tr-av.rk848-eav', r)) {
        var bub = q(':scope > .tr-bub', r); if (!bub) continue;
        var e = document.createElement('span'); e.className = 'rk848-eav'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = EDEN;
        r.insertBefore(e, bub);
        S.eav++;
      }
    }
    var us = qa('.tr-msg.user', box);
    for (var j = 0; j < us.length; j++) {
      var u = us[j];
      var ph = q(':scope > .tr-bub.tr-bub-photo', u);
      if (!ph) continue;
      if (!u.classList.contains('rk848-photo')) { u.classList.add('rk848-photo'); S.photo++; }
      // 사진 말풍선 안에 글이 같이 있으면 글 말풍선을 따로 분리 (기본은 글과 사진이 따로따로)
      var sp = q(':scope > span', ph);
      if (sp && String(sp.textContent || '').trim().length > 0) {
        var tx = String(sp.textContent || '').trim();
        sp.parentNode.removeChild(sp);
        var nr = document.createElement('div'); nr.className = 'tr-msg user rk848-split';
        var nb = document.createElement('div'); nb.className = 'tr-bub';
        var ns = document.createElement('span'); ns.textContent = tx;
        nb.appendChild(ns); nr.appendChild(nb);
        try { u.parentNode.insertBefore(nr, u.nextSibling); } catch (e0) {}
        log('PhotoSplit', { n: (window.__rk848_log && window.__rk848_log.PhotoSplit ? window.__rk848_log.PhotoSplit.n : 0) + 1, at: now() });
      }
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [6] 유튜브 «3박자 반반» — 위 영상 고정 + 중간 대화 + 아래 입력 독 + PIP
     ══════════════════════════════════════════════════════════════════════════ */
  function ytPlaying() {
    var f = id('ytFrame'); if (!f || f.hidden) return false;
    return !!f.getAttribute('data-vid');
  }
  function ensureYtUI() {
    var wrap = id('ytPlayerWrap'); if (!wrap) return;
    if (!id('rk848YtTap')) {
      var tap = document.createElement('button'); tap.type = 'button'; tap.id = 'rk848YtTap';
      tap.setAttribute('aria-label', '영상 톡 — 100% 전체 화면으로 확장');
      tap.innerHTML = '<span class="rk848-yttap-hint">' + IC.expand + ' 전체</span>';
      tap.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} if (S.yt.mode === 'banban') ytSetMode('full'); else if (S.yt.mode === 'chat') ytSetMode('banban'); });
      wrap.appendChild(tap);
    }
    if (!id('rk848YtBack')) {
      var back = document.createElement('button'); back.type = 'button'; back.id = 'rk848YtBack';
      back.setAttribute('aria-label', '영상 100% 화면 닫고 반반으로');
      back.textContent = '⧉ 반반으로';
      back.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} ytSetMode('banban'); });
      wrap.appendChild(back);
    }
    if (!id('rk848PipCtl')) {
      var ctl = document.createElement('div'); ctl.id = 'rk848PipCtl';
      ctl.innerHTML = '<button type="button" id="rk848PipPause" aria-label="일시정지">' + IC.pause + '</button><button type="button" id="rk848PipX" aria-label="영상 닫기">' + IC.close + '</button>';
      wrap.appendChild(ctl);
      var pb = id('rk848PipPause'); if (pb) pb.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} pipPause(); });
      var xb = id('rk848PipX'); if (xb) xb.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} pipClose(); });
    }
    if (!id('rk848PipDrag')) {
      var dg = document.createElement('div'); dg.id = 'rk848PipDrag'; dg.setAttribute('aria-hidden', 'true');
      wrap.appendChild(dg);
      dg.addEventListener('pointerdown', pipDragStart);
    }
    if (!id('rk848PipTap')) {
      var pt = document.createElement('button'); pt.type = 'button'; pt.id = 'rk848PipTap';
      pt.setAttribute('aria-label', '미니 플레이어 — 톡 하면 다시 크게 보기');
      pt.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} if (S.yt.mode === 'pip') pipExpand(); });
      wrap.appendChild(pt);
    }
  }
  function ensureYtToggle() {
    var head = q('.tr-view-youtube .tr-view-head'); if (!head) return;
    if (id('rk848YtMode')) return;
    var g = document.createElement('div'); g.className = 'rk848-ytmode'; g.id = 'rk848YtMode';
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', '유튜브 화면 모드 — 전체 / 반반');
    g.innerHTML = '<button type="button" data-m="full" id="rk848YtFull" aria-pressed="false">전체</button><button type="button" data-m="banban" id="rk848YtBan" aria-pressed="false">반반</button>';
    head.appendChild(g);
    var b1 = id('rk848YtFull'), b2 = id('rk848YtBan');
    if (b1) b1.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} ytSetMode('full'); });
    if (b2) b2.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} ytSetMode(S.yt.mode === 'banban' || S.yt.mode === 'chat' ? 'full' : 'banban'); });
  }
  function ytPaintToggle() {
    var m = S.yt.mode;
    var full = id('rk848YtFull'), ban = id('rk848YtBan');
    var inBan = (m === 'banban' || m === 'chat');
    if (full) { full.classList.toggle('is-on', !inBan && m !== 'pip'); full.setAttribute('aria-pressed', (!inBan && m !== 'pip') ? 'true' : 'false'); }
    if (ban) { ban.classList.toggle('is-on', inBan); ban.setAttribute('aria-pressed', inBan ? 'true' : 'false'); }
  }
  function ytSetMode(m) {
    if (m !== 'banban' && m !== 'chat' && m !== 'full' && m !== 'pip' && m !== '') m = '';
    var prev = S.yt.mode;
    if (prev === m) { ytPaintToggle(); return m; }
    S.yt.mode = m;
    var h = document.documentElement;
    if (m === 'banban' || m === 'chat' || m === 'full' || m === 'pip') h.setAttribute('data-rk848-yt', m);
    else h.removeAttribute('data-rk848-yt');
    // 전체(100%) 확장은 LIFO 1겹 — 뒤로가기 = 반반 복귀
    if (m === 'full') { try { window.rkHistPushFn && window.rkHistPushFn('rk848-ytfull', function () { if (S.yt.mode === 'full') ytSetMode('banban'); }); } catch (e0) {} }
    else if (prev === 'full') { try { window.rkHistWithdraw && window.rkHistWithdraw('rk848-ytfull'); } catch (e1) {} }
    if (m === 'banban' || m === 'chat' || m === '') {
      try { var w = id('ytPlayerWrap'); if (w) { w.style.removeProperty('left'); w.style.removeProperty('top'); w.style.removeProperty('right'); w.style.removeProperty('bottom'); } } catch (e2) {}
      S.yt.pipPos = null;
    }
    if (m === 'pip') { S.yt.paused = false; var pp = id('rk848PipPause'); if (pp) pp.innerHTML = IC.pause; }
    S.yt.fitAt = 0;
    ytPaintToggle();
    log('YtMode', { mode: m, prev: prev, at: now() });
    return m;
  }
  function ytFramePost(fr, func, args) {
    try { if (fr && fr.contentWindow) fr.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*'); } catch (e) {}
  }
  function pipPause() {
    var f = id('ytFrame'); if (!f) return;
    S.yt.paused = !S.yt.paused;
    ytFramePost(f, S.yt.paused ? 'pauseVideo' : 'playVideo', []);
    var pb = id('rk848PipPause'); if (pb) pb.innerHTML = S.yt.paused ? IC.play : IC.pause;
    log('PipPause', { paused: S.yt.paused, at: now() });
  }
  function pipClose() {
    ytSetMode('');
    try { if (window.__talk && window.__talk.ytStopCurrent) window.__talk.ytStopCurrent('pip-close'); } catch (e0) {}
    try { if (talkState().view === 'youtube' && window.__talk && window.__talk.openView) window.__talk.openView('home'); } catch (e1) {}
    log('PipClose', { at: now() });
  }
  function pipExpand() {
    try { if (window.__talk && window.__talk.openView) window.__talk.openView('youtube'); } catch (e0) {}
    ytSetMode('banban');
  }
  function pipDragStart(e) {
    var w = id('ytPlayerWrap'); if (!w) return;
    try { e.preventDefault(); } catch (e0) {}
    var r = w.getBoundingClientRect();
    w.style.setProperty('left', Math.round(r.left) + 'px', 'important');
    w.style.setProperty('top', Math.round(r.top) + 'px', 'important');
    w.style.setProperty('right', 'auto', 'important');
    w.style.setProperty('bottom', 'auto', 'important');
    var sx = e.clientX, sy = e.clientY, sl = r.left, st = r.top, sw = innerWidth, sh = innerHeight, ww = r.width, wh = r.height;
    function mv(ev) {
      var x = clamp(sl + (ev.clientX - sx), 4, sw - ww - 4), y = clamp(st + (ev.clientY - sy), 4, sh - wh - 4);
      w.style.setProperty('left', Math.round(x) + 'px', 'important');
      w.style.setProperty('top', Math.round(y) + 'px', 'important');
    }
    function up() {
      window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true);
      var rr = w.getBoundingClientRect();
      S.yt.pipPos = { l: Math.round(rr.left), t: Math.round(rr.top) };
      log('PipDrag', { pos: S.yt.pipPos, at: now() });
    }
    window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true);
  }

  function ytTick() {
    ensureYtUI(); ensureYtToggle();
    var rko = document.documentElement.getAttribute('data-rko') || '';
    var view = String(talkState().view || '');
    var chatVis = false;
    try { chatVis = !!(window.__rk847 && window.__rk847.chatVisible && window.__rk847.chatVisible()); } catch (e0) {}
    var play = ytPlaying();
    var m = S.yt.mode;
    if (view === 'youtube') {
      // 채팅 중에 유튜브를 열어 영상이 뜨면 기본 = «반반»
      if (S.yt.lastView !== 'youtube') { S.yt.pending = !!S.yt.chatWas; S.yt.chatWas = false; }
      if (S.yt.pending && m === '' && play) { S.yt.pending = false; ytSetMode('banban'); }
      if (S.yt.pending && m === 'full') S.yt.pending = false;
    } else {
      // 다른 화면으로 이동 — 영상이 살아 있으면 PIP 로 따라다님
      if ((m === 'banban' || m === 'chat') && S.yt.lastView === 'youtube') {
        if (play) ytSetMode('pip'); else ytSetMode('');
      } else if (m === 'full' && S.yt.lastView === 'youtube') { ytSetMode(''); }
    }
    if (m === 'pip' && S.yt.pipPos) {
      var w = id('ytPlayerWrap');
      if (w) { w.style.setProperty('left', S.yt.pipPos.l + 'px', 'important'); w.style.setProperty('top', S.yt.pipPos.t + 'px', 'important'); w.style.setProperty('right', 'auto', 'important'); w.style.setProperty('bottom', 'auto', 'important'); }
    }
    if ((m === 'banban' || m === 'chat') && (!S.yt.fitAt || now() - S.yt.fitAt > 450)) {
      S.yt.fitAt = now();
      try { if (window.__rk839 && window.__rk839.ytFit) window.__rk839.ytFit(); } catch (e9) {}
    }
    if (S.yt.lastView !== 'youtube' && view === 'youtube') log('YtEnter', { fromChat: S.yt.chatWas, at: now() });
    S.yt.lastView = view; S.yt.lastRko = rko;
    if (view === 'home' || rko === 'home') S.yt.chatWas = chatVis;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     이벤트 훅 — 위젯 터치/스와이프 빨간 반응 · 채팅 중 유튜브 → 반반 · 채팅 톡 → 집중
     ══════════════════════════════════════════════════════════════════════════ */
  function wire() {
    try {
      var stage = id('pfStage');
      if (stage) {
        ['pointerdown', 'pointermove', 'touchstart', 'touchmove'].forEach(function (ev) {
          stage.addEventListener(ev, function (e) {
            if (S.mic === 'idle') eqPoke();
          }, { passive: true });
        });
      }
    } catch (e0) {}
    try {
      document.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        // 말로 다 한다 — 톡방 화면 그대로 사용 (연속 대화 켜짐 → 채팅 열림 유지)
        if (t.closest('#contBtn')) {
          setTimeout(function () {
            try { var st = talkState(); if (st.continuous && window.__rk816o && window.__rk816o.openChat) window.__rk816o.openChat(); } catch (e1) {}
          }, 40);
        }
        // 반반/채팅 집중 모드에서 채팅 영역 톡 → 채팅 75~80% 확장
        if (S.yt.mode === 'banban' && t.closest('#chatPane') && !t.closest('button,a,input,label,img,.tr-bub-photo,#inputBar')) {
          ytSetMode('chat');
        }
        // 반반 중 «분할» 버튼 → 전체 화면(1/2/3분할)으로 넘겨 연동
        if (t.closest('#ytSplitBtn') && (S.yt.mode === 'banban' || S.yt.mode === 'chat')) {
          ytSetMode('full');
        }
      }, true);
    } catch (e2) {}
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     틱 · 초기화
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    try { stateTick(); } catch (e0) { log('TickErr0', String(e0)); }
    try { homeTick(); } catch (e1) { log('TickErr1', String(e1)); }
    try { callTick(); } catch (e2) { log('TickErr2', String(e2)); }
    try { bubbleTick(); } catch (e3) { log('TickErr3', String(e3)); }
    try { ytTick(); } catch (e4) { log('TickErr4', String(e4)); }
  }
  function init() {
    wire();
    tick();
    [60, 220, 600, 1200, 2400].forEach(function (d) { setTimeout(function () { try { tick(); } catch (e) {} }, d); });
    setInterval(tick, 220);
    log('Init', { v: V, at: now() });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 검증용 API */
  window.__rk848 = {
    ver: V,
    state: function () {
      var w = id('rk816sCallWrap'), c = q('#pfDeck .tr-pf-card.is-c');
      return {
        ver: V, mic: S.mic, eq: S.eq, eqRed: S.eqRed > now(),
        call: { on: S.call.on, t0: S.call.t0, timer: timerText(), big: S.call.big, spk: S.call.spk, mode: (id('rk848Call') || {}).getAttribute ? id('rk848Call').getAttribute('data-mode') : '' },
        home: { m: S.home.m, moved: S.home.moved, barBuilt: S.home.barBuilt, inCard: !!(w && c && w.parentNode === c), sayInCard: !!(id('rk846Say') && c && id('rk846Say').parentNode === c) },
        yt: { mode: S.yt.mode, lastView: S.yt.lastView, paused: S.yt.paused, pipPos: S.yt.pipPos },
        eav: S.eav, photo: S.photo, log: window.__rk848_log || {}
      };
    },
    setYtMode: ytSetMode, ytMode: function () { return S.yt.mode; },
    callStart: callStart, callEnd: callEnd, faceBig: faceBig, spkToggle: spkToggle, eqPoke: eqPoke,
    micState: function () { return S.mic; },
    ytPlaying: ytPlaying, pipPause: pipPause, pipClose: pipClose, pipExpand: pipExpand,
    tick: tick
  };
})();
