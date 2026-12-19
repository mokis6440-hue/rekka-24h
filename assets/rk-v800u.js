/* ══════════════════════════════════════════════════════════════════════════
   v800u — 24시 앱 UI 8건 + 간편 모드 대문 승격 (head 에서 가장 먼저 도는 모듈)
     ① 터치: 칸 한 번 톡 = 1분할(rk-v792·rk-v797 이 그대로) · 필요 모듈 즉시 마중
     ② 진입 무음 잠금 — 첫 사용자 손짓 전에는 어떤 영상·음악·TTS 도 소리를 내지 않는다.
        손짓 뒤에도 «소리는 하나» — 가장 최근 재생 하나만 남기고 나머지는 음소거.
     ③ 첫 진입 안정 — 첫 10초 자동 돌발 배너·설치 줄이 화면을 흔들지 않게.
     ⑧ 「오늘의 레키」 숨김은 CSS(rk-v800u.css).
     ⑨ 간편 모드 대문(#rk800-gate) — simple.html 시안. 메뉴를 누르면 그 기능에 필요한
        모듈부터 받아 바로 열고, 무거운 모니터 모듈(data-rklazy)은 누른 뒤에 차례로 받는다.
        음성 모듈(rkb-eager·realtime 등)의 로딩 방식은 건드리지 않는다.
        v801f: 셋째 카드 «레키 톡방으로 말하기»(talk.html?v=801f) · 셋째 칩 «구난 동의서 서명».
        v801g: talk.html 링크 ?v=801g (하단 입력바·첫 말풍선 잘림 수정).
        v801i: 대문 가운데 레키를 3D 살아 움직이는 영상(rekki-3d-idle-listen)으로 — 톡 건드리면
               인사 말풍선이 바뀌고 톡 튀어 오름 · 앙증맞게 축소(412 190px · 360 160px).
        v801h: talk.html 링크 ?v=801h (유튜브 말하면 위 화면에 바로 열기 · 톡방 마이크 감도·꼬리 녹음).
        v801k: talk.html 링크 ?v=801k (상단 소개 카드 레키 동생 살아 움직이는 모션 영상).
        v801m: talk.html 링크 ?v=801m (연속 대화 핸즈프리 모드 · 말로 위 화면 크기 조절).
        v801n: talk.html 링크 ?v=801n (말로·[지우기] 버튼으로 채팅방 글 지우기).
        v801n2: talk.html 링크 ?v=801n2 (STT 프롬프트 환각 필터 · 무음 과다 전송 방지).
        v801n3: talk.html 링크 ?v=801n3 ("지워줘"·"삭제해줘"·"없애"처럼 짧게만 말해도 채팅방 지우기).
        v801p: talk.html 링크 ?v=801p (3칸 구조 좌 사용법·중 메인·우 연관 + 투명 탭 + 스와이프 + 말로 좌우 칸 장전 + 전체 메뉴 4분야 서랍).
        v801q: talk.html 링크 ?v=801q (포개기 스택 ×닫기·메인으로 끌어오기 + 좌우 끝 0.35초 꾹 넘기기·말로 넘기기 + 붉은 테두리 전체 메뉴 마퀴 + 우측 볼륨 바 + 🤫 쉿 자막 모드 + 전화/문자 tel:/sms: 연결).
        v801r: 첫째 빨간 버튼 «말로 바로 물어보기»(voice) → 예전 통화방 대신 talk.html?v=801r&auto=1 직통(톡방 자동 연속 대화·마이크 시작) · 셋째 «레키 톡방으로 말하기» = talk.html?v=801r.
        v801s: talk.html 링크 ?v=801s (채팅방 두 손가락 핀치 글씨 크기 0.8~1.5 + 유튜브 가로 1줄 카드 목록).
        v801z: 첫 화면을 TV CF 시네마틱 슬로건 인트로(index.html 인라인 #rk-cf-splash)가 대신 맡는다 —
               1.4초 뒤 ./talk.html?v=801z 직통 · ?app=1/?mode=full/?open=…/?gate=off/#해시/iframe 은 스플래시 없이 본 앱 직행.
               이 모듈의 옛 3버튼 대문(#rk800-gate)은 __rkCfSplash 가 있으면 뜨지 않는다.
     ✎ 자가점검: 탭 라벨 말줄임 래퍼(.rk800u-lb) 적용.
   ══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.__rkV800u) return;
  global.__rkV800u = 1;

  var V = '800u';
  var GATE_ID = 'rk800-gate';

  /* ══ ② 진입 무음 잠금 ═════════════════════════════════════════════════ */
  var GESTURE = false;
  var LOOSE = false;          /* 테스트용 ?snd=1 이면 잠금 해제 */
  try { if (/[?&]snd=1\b/.test(location.search)) LOOSE = true; } catch (e) {}
  try {
    /* 대문 소리 기본값 = 꺼짐 */
    if (!LOOSE) localStorage.setItem('rk_gate_snd_v604', '0');
  } catch (e0) {}

  function markGesture() {
    if (GESTURE) return;
    GESTURE = true;
    try { document.documentElement.setAttribute('data-rk800-gesture', '1'); } catch (e) {}
  }
  try {
    ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(function (t) {
      global.addEventListener(t, markGesture, { capture: true, passive: true });
    });
  } catch (e1) {}

  var AUD = { attempts: [], blocked: 0, last: null, play: null };
  global.__rk800Audio = AUD;
  try {
    var _play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      try {
        AUD.attempts.push({ t: Math.round(performance.now()), tag: this.tagName, id: this.id || '', src: String(this.currentSrc || this.src || '').slice(-60), muted: !!this.muted, gesture: GESTURE });
        if (AUD.attempts.length > 200) AUD.attempts.shift();
        if (!GESTURE && !LOOSE) {
          this.muted = true; this.defaultMuted = true;
          try { this.setAttribute('muted', ''); } catch (eM) {}
          AUD.blocked++;
        }
        AUD.last = this;
      } catch (e2) {}
      return _play.apply(this, arguments);
    };
  } catch (e3) {}

  /* TTS — 첫 손짓 전에는 말하지 않는다 */
  try {
    if (global.speechSynthesis && typeof global.speechSynthesis.speak === 'function') {
      var _speak = global.speechSynthesis.speak.bind(global.speechSynthesis);
      global.speechSynthesis.speak = function (u) {
        try { if (!GESTURE && !LOOSE) { try { global.speechSynthesis.cancel(); } catch (eC) {} return; } } catch (e0) {}
        return _speak(u);
      };
    }
  } catch (e4) {}

  function audibleNow() {
    var out = [];
    try {
      var ms = document.querySelectorAll('video,audio');
      for (var i = 0; i < ms.length; i++) {
        var m = ms[i];
        try {
          if (m.paused || m.ended) continue;
          if (m.muted || m.volume === 0) continue;
          if (m.id === 'rk-rt-audio' || m.hasAttribute('data-rk-rt')) continue;   /* 레키 실시간 음성은 별도 */
          if (m.tagName === 'VIDEO' && !m.videoWidth) continue;
          out.push(m);
        } catch (e) {}
      }
    } catch (e1) {}
    return out;
  }
  global.__rk800Audible = audibleNow;

  function sweep() {
    try {
      if (!GESTURE && !LOOSE) {
        var all = document.querySelectorAll('video,audio');
        for (var i = 0; i < all.length; i++) {
          var m = all[i];
          try {
            if (!m.muted) m.muted = true;
            if (m.tagName === 'AUDIO' && !m.paused) m.pause();
          } catch (e) {}
        }
        return;
      }
      /* 손짓 뒤 — 여러 소리가 겹치면 하나만 남긴다 */
      var au = audibleNow();
      if (au.length > 1) {
        var keep = AUD.last;
        if (!keep || au.indexOf(keep) < 0) keep = au[au.length - 1];
        for (var k = 0; k < au.length; k++) {
          if (au[k] === keep) continue;
          try { au[k].muted = true; } catch (eK) {}
        }
      }
    } catch (e2) {}
  }
  try { setInterval(sweep, 260); } catch (e5) {}
  try { document.addEventListener('DOMContentLoaded', function () { sweep(); setTimeout(sweep, 300); setTimeout(sweep, 1200); }); } catch (e6) {}

  /* 도로 CCTV 메인 모니터 — 레키 마스코트가 «포스터»로 박혀 다시 연결 중에 크게 비치던 것 제거 */
  function cleanCctvPoster() {
    try {
      var vs = document.querySelectorAll('#cctv-sheet video[poster]');
      for (var i = 0; i < vs.length; i++) {
        var p = String(vs[i].getAttribute('poster') || '');
        if (/rekki|mascot|logo/i.test(p)) { try { vs[i].removeAttribute('poster'); } catch (e0) {} }
      }
    } catch (e1) {}
  }
  try { setInterval(cleanCctvPoster, 500); } catch (e7) {}
  try { document.addEventListener('DOMContentLoaded', function () { setTimeout(cleanCctvPoster, 600); setTimeout(cleanCctvPoster, 1800); }); } catch (e8) {}

  /* ══ ③ 첫 진입 안정 ═══════════════════════════════════════════════════ */
  function quietOn() {
    try { document.body.classList.add('rk800u-quiet'); } catch (e) {}
    setTimeout(function () { try { document.body.classList.remove('rk800u-quiet'); } catch (e) {} }, 10000);
  }

  /* ══ 자가점검: 탭 라벨 말줄임 래퍼 ══════════════════════════════════════ */
  function wrapTabLabels() {
    try {
      var tabs = document.querySelectorAll('#rk-dock .rkdb-tab');
      for (var i = 0; i < tabs.length; i++) {
        var b = tabs[i];
        if (b.querySelector('.rk800u-lb')) continue;
        var tn = null;
        for (var n = b.firstChild; n; n = n.nextSibling) {
          if (n.nodeType === 3 && String(n.nodeValue || '').trim()) { tn = n; break; }
        }
        if (!tn) continue;
        var sp = document.createElement('span');
        sp.className = 'rk800u-lb';
        sp.textContent = String(tn.nodeValue || '').trim();
        b.insertBefore(sp, tn);
        b.removeChild(tn);
      }
    } catch (e) {}
  }

  /* ══ 모듈 마중 — 이름에 해당하는 boot 모듈을 먼저 받는다 ═══════════════ */
  function modIdFor(fnName) {
    try { return (global.RKBOOT && RKBOOT.name2id) ? RKBOOT.name2id[fnName] : null; } catch (e) { return null; }
  }
  function warmMod(fnName) {
    try { var id = modIdFor(fnName); if (id && RKBOOT && RKBOOT.exec) return RKBOOT.exec(id); } catch (e) {}
    return null;
  }
  function waitFor(test, ms) {
    return new Promise(function (resolve) {
      var t0 = Date.now();
      (function tick() {
        var v = false;
        try { v = !!test(); } catch (e) {}
        if (v) { resolve(true); return; }
        if (Date.now() - t0 > (ms || 15000)) { resolve(false); return; }
        setTimeout(tick, 110);
      })();
    });
  }

  /* ══ 1:1 대화방 «어서 오세요» 리본 — 레키 경광등을 덮지 않게 레키 그림 아래에 붙인다 ══ */
  function placeRibbon() {
    try {
      if (!document.body || !document.body.classList.contains('vs-open')) return;
      var rb = document.getElementById('rk791-stage-ribbon');
      var fam = document.querySelector('#rk-vs .rkfam794');
      if (!rb || !fam) return;
      var r = fam.getBoundingClientRect();
      if (r.height < 40) return;
      /* 레키 이름표(«아들 레키가 응대 중») 바로 아래, 이퀄라이저 박스 위에 단다 */
      var nm = fam.querySelector('b');
      var nb = nm ? nm.getBoundingClientRect() : null;
      var eq = document.getElementById('vs-eq');
      var eqr = eq ? eq.getBoundingClientRect() : null;
      /* 이름표 바로 «위» — 트럭 아래 반사 그림자 자리에 걸쳐 경광등·이름표 어느 쪽도 가리지 않는다 */
      var rbH = rb.getBoundingClientRect().height || 20;
      var top = nb && nb.height > 4 ? Math.round(nb.top - rbH - 3) : Math.round(r.bottom - rbH);
      if (eqr && eqr.top > 100) top = Math.min(top, Math.round(eqr.top - rbH - 2));
      top = Math.max(top, Math.round(r.top + 18));
      rb.style.setProperty('top', top + 'px', 'important');
    } catch (e) {}
  }
  try { setInterval(placeRibbon, 600); } catch (eRb) {}
  try { document.addEventListener('DOMContentLoaded', function () { setTimeout(placeRibbon, 400); setTimeout(placeRibbon, 1500); }); } catch (eRb2) {}

  /* ══ ⑨ 간편 모드 대문 ══════════════════════════════════════════════════ */
  var G = { on: 0, el: null, busy: 0, pendingPrefetch: 0, lazyLoaded: 0, action: null };

  /* 대문 레키 영상은 «무음 장식 영상» — 레거시 TV 모듈(rkb-eager)의 일괄 정지 가드에서 예외로 지킨다.
     (defer 스크립트보다 먼저 이 리스너를 걸어야 가드보다 먼저 받는다) */
  try {
    document.addEventListener('play', function (ev) {
      try {
        var t = ev.target;
        if (t && t.classList && t.classList.contains('g-rk') && G.on) ev.stopImmediatePropagation();
      } catch (eS) {}
    }, true);
  } catch (ePL) {}

  var SVG = {
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M21.6 16.8v2.6a2 2 0 0 1-2.2 2 19.4 19.4 0 0 1-8.5-3 19.1 19.1 0 0 1-5.9-5.9 19.4 19.4 0 0 1-3-8.6 2 2 0 0 1 2-2.2h2.6a2 2 0 0 1 2 1.7c.1.9.3 1.7.6 2.5a2 2 0 0 1-.5 2.1l-1.1 1.1a15.4 15.4 0 0 0 5.9 5.9l1.1-1.1a2 2 0 0 1 2.1-.5c.8.3 1.6.5 2.5.6a2 2 0 0 1 1.7 2Z" fill="currentColor" fill-opacity=".14"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.7a3 3 0 0 0-3 3v6.9a3 3 0 0 0 6 0V5.7a3 3 0 0 0-3-3Z" fill="currentColor" fill-opacity=".22"/><path d="M18.6 10.7V12a6.6 6.6 0 0 1-13.2 0v-1.3"/><path d="M12 18.6v2.7M9.4 21.3h5.2"/></svg>',
    cam: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.6 8.4h2.7l1.3-2.1h6.8l1.3 2.1h2.7c.8 0 1.4.6 1.4 1.4v7.2c0 .8-.6 1.4-1.4 1.4H3.6c-.8 0-1.4-.6-1.4-1.4V9.8c0-.8.6-1.4 1.4-1.4z" fill="currentColor" fill-opacity=".18"/><circle cx="12" cy="13.1" r="3.2"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.4 5.2h15.2c1 0 1.8.8 1.8 1.8v7.8c0 1-.8 1.8-1.8 1.8h-8.3l-4.3 3.4v-3.4H4.4c-1 0-1.8-.8-1.8-1.8V7c0-1 .8-1.8 1.8-1.8Z" fill="currentColor" fill-opacity=".22"/><path d="M7.4 9.4h9.2M7.4 12.6h6"/></svg>',
    chev: '<svg class="g-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.4 5.4 16 12l-6.6 6.6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21.2s6.7-6.6 6.7-10.9a6.7 6.7 0 1 0-13.4 0c0 4.3 6.7 10.9 6.7 10.9Z" fill="currentColor" fill-opacity=".18"/><circle cx="12" cy="10.2" r="2.5"/></svg>',
    tv: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="2.8" y="7.4" width="18.4" height="12.4" rx="2.6" fill="currentColor" fill-opacity=".14"/><path d="M8 3.6 12 7.4 16 3.6"/></svg>',
    grid: '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="3.6" y="3.6" width="7.2" height="7.2" rx="2" fill="currentColor" fill-opacity=".18"/><rect x="13.2" y="3.6" width="7.2" height="7.2" rx="2"/><rect x="3.6" y="13.2" width="7.2" height="7.2" rx="2"/><rect x="13.2" y="13.2" width="7.2" height="7.2" rx="2" fill="currentColor" fill-opacity=".18"/></svg>'
  };

  function gateHtml() {
    return ''
      + '<div class="g-sky" aria-hidden="true"><i class="g-cloud c1"></i><i class="g-cloud c2"></i><i class="g-cloud c3"></i></div>'
      + '<header class="g-top">'
      + '  <div class="g-brand">'
      + '    <span class="g-logo"><img src="assets/logo-orb.png?v=800u" alt="렉카연대 로고" width="44" height="44"></span>'
      + '    <div><strong class="g-name">렉카연대</strong><p class="g-slogan"><span>미래를 보다, 현실을 산다.</span> <span>편리함을 내 손에.</span></p></div>'
      + '  </div>'
      + '  <a class="g-call" href="tel:1599-4984" aria-label="대표번호 1599-4984로 바로 전화">' + SVG.phone + '<span>1599-4984</span></a>'
      + '</header>'
      + '<main class="g-stage">'
      + '  <section class="g-hero" aria-label="레키 인사">'
      + '    <div class="g-rkstage">'
      + '      <span class="g-halo" aria-hidden="true"></span><span class="g-ring r1" aria-hidden="true"></span><span class="g-ring r2" aria-hidden="true"></span><span class="g-shadow" aria-hidden="true"></span>'
      + '      <video class="g-rk" autoplay loop muted playsinline preload="auto" poster="assets/rekki-3d-base.png?v=800u" width="512" height="380" aria-label="렉카연대 캐릭터 레키" tabindex="-1">'
      + '        <source src="assets/rekki-3d-idle-listen.webm?v=801e" type="video/webm">'
      + '        <source src="assets/rekki-3d-idle-listen.mp4?v=801e" type="video/mp4">'
      + '      </video>'
      + '    </div>'
      + '    <p class="g-hello"><b>안녕하세요, 레키예요.</b> 말로 물어보거나 사진을 찍어 주세요.</p>'
      + '  </section>'
      + '  <section class="g-actions" aria-label="바로 시작">'
      + '    <button type="button" class="g-main voice" data-rk800a="voice" aria-label="말로 바로 물어보기 — 레키와 바로 대화하기 (톡방에서 마이크 자동 시작)">'
      + '      <span class="g-orb onair" aria-hidden="true">' + SVG.mic + '</span>'
      + '      <span class="g-btn-tx"><strong>말로 바로 물어보기</strong><em>누르고 말하면 레키가 바로 답해요</em></span>' + SVG.chev
      + '    </button>'
      + '    <button type="button" class="g-main camera" data-rk800a="camera" aria-label="찍어서 바로 분석하기 — 만능 카메라 열기">'
      + '      <span class="g-orb cam" aria-hidden="true">' + SVG.cam + '</span>'
      + '      <span class="g-btn-tx"><strong>찍어서 바로 분석하기</strong><em>차량·서류를 찍으면 AI가 판독해요</em></span>' + SVG.chev
      + '    </button>'
      + '    <button type="button" class="g-main talk" data-rk800a="talk" aria-label="레키 톡방으로 말하기 — 레키 톡방 화면 열기">'
      + '      <span class="g-orb talk" aria-hidden="true">' + SVG.chat + '</span>'
      + '      <span class="g-btn-tx"><strong>레키 톡방으로 말하기</strong><em>위 화면 보며 톡·마이크로 바로 시켜요</em></span>' + SVG.chev
      + '    </button>'
      + '    <div class="g-chips" role="group" aria-label="한 번에 물어보기 예시">'
      + '      <button type="button" class="g-chip" data-rk800a="fee">“견인 요금 얼마야?”</button>'
      + '      <button type="button" class="g-chip" data-rk800a="cctv">“가까운 도로 CCTV”</button>'
      + '      <button type="button" class="g-chip" data-rk800a="consent">“구난 동의서 서명”</button>'
      + '    </div>'
      + '  </section>'
      + '</main>'
      + '<nav class="g-dockwrap" aria-label="바로 가기"><div class="g-dock">'
      + '  <button type="button" class="g-dockb" data-rk800a="cctv" aria-label="내 위치와 가까운 도로 CCTV 열기">' + SVG.pin + '<span>내 위치 · CCTV</span></button>'
      + '  <button type="button" class="g-dockb" data-rk800a="tv" aria-label="레키 TV 화면 열기">' + SVG.tv + '<span>레키 TV</span></button>'
      + '  <button type="button" class="g-dockb" data-rk800a="all" aria-label="전체 기능 열기">' + SVG.grid + '<span>전체 기능</span></button>'
      + '</div></nav>'
      + '<div class="g-load" id="rk800-gload" role="status" aria-live="polite" hidden>'
      + '  <img src="assets/rekki-3d-base.png?v=800u" alt="" width="86" height="64">'
      + '  <p id="rk800-gload-tx">레키를 깨우고 있어요…</p><span class="g-bar"><i></i></span>'
      + '</div>';
  }

  function gateWanted() {
    try {
      /* v801z — TV CF 스플래시(index.html) 또는 ?app=1 직행이 첫 화면을 맡으면 옛 3버튼 대문은 뜨지 않는다 */
      if (global.__rkCfSplash) return false;
      if (global.top !== global.self) return false;               /* simple.html 프레임 안 */
      if (/[?&](skipgate=1|open=|nogate=1)\b/.test(location.search)) return false;
      var d = document.documentElement;
      if (d.getAttribute('data-rk800-gate') === 'off') return false;
    } catch (e) { return false; }
    return true;
  }

  /* ── 대문 레키 3D 살아 움직이는 영상 (v801i) ─────────────────────────── */
  function gateVideo() {
    try { return G.el ? G.el.querySelector('video.g-rk') : null; } catch (e) { return null; }
  }
  function playGateVideo() {
    var v = gateVideo();
    if (!v || !G.on) return;
    try {
      v.muted = true;
      var p = v.play();
      if (p && typeof p.catch === 'function') p.catch(function () {});
    } catch (e) {}
  }
  function pauseGateVideo() {
    var v = gateVideo();
    if (!v) return;
    try { v.pause(); } catch (e) {}
  }
  /* mp4 폴백(투명 채널 없는 h264)은 밝은 바탕이 상자처럼 보이지 않게 blend 클래스를 단다 */
  function markGateVideoMode(v) {
    try {
      if (!v) return;
      if (/\.mp4(\?|$)/i.test(String(v.currentSrc || ''))) v.classList.add('g-rk-mp4');
      else v.classList.remove('g-rk-mp4');
    } catch (e) {}
  }
  function watchGateVideo() {
    try {
      var v = gateVideo();
      if (!v || v.__rk800vWatch) return;
      v.__rk800vWatch = 1;
      v.addEventListener('loadedmetadata', function () { markGateVideoMode(v); });
      v.addEventListener('loadeddata', function () { markGateVideoMode(v); });
      v.addEventListener('play', function () { markGateVideoMode(v); });
      v.addEventListener('canplay', function () { if (G.on) playGateVideo(); });
      /* 레거시 TV 모듈이 document 전체 영상을 잠시 멈춰도, 대문이 떠 있는 동안에는 바로 이어서 재생 */
      v.addEventListener('pause', function () {
        if (!G.on || document.hidden) return;
        setTimeout(function () { if (G.on && v.paused && !document.hidden) playGateVideo(); }, 30);
      });
      if (G.el && !G.el.__rk800vMo) {
        G.el.__rk800vMo = 1;
        try {
          var mo = new MutationObserver(function () {
            if (G.el.hidden) pauseGateVideo();
            else { markGateVideoMode(gateVideo()); playGateVideo(); }
          });
          mo.observe(G.el, { attributes: true, attributeFilter: ['hidden'] });
        } catch (eMo) {}
        try {
          document.addEventListener('visibilitychange', function () {
            if (document.hidden) pauseGateVideo();
            else if (G.on) playGateVideo();
          });
        } catch (eV) {}
      }
    } catch (e) {}
  }

  /* 대문 레키를 톡 건드리면 — 인사 말풍선이 바뀌고 살짝 튀어 오른다 */
  var HELLO_TAPS = [
    '<b>히히, 간지러워요!</b> 말로 물어보거나 사진을 찍어 주세요.',
    '<b>저 여기 있어요!</b> 견인 요금·CCTV·서류까지 척척 도와드려요.',
    '<b>콕 건드려 주셨네요!</b> 무엇이든 말로 편하게 물어보세요.',
    '<b>출동 준비 완료!</b> 렉카연대 레키가 언제든 달려갈게요.'
  ];
  var helloTapIdx = -1, helloTapT = 0;
  function gateTap(st) {
    try {
      var hl = G.el ? G.el.querySelector('.g-hello') : null;
      if (hl) { helloTapIdx = (helloTapIdx + 1) % HELLO_TAPS.length; hl.innerHTML = HELLO_TAPS[helloTapIdx]; }
      if (st) {
        st.classList.remove('is-tap');
        void st.offsetWidth;
        st.classList.add('is-tap');
        clearTimeout(helloTapT);
        helloTapT = setTimeout(function () { try { st.classList.remove('is-tap'); } catch (e) {} }, 660);
      }
      playGateVideo();
    } catch (e) {}
  }

  function buildGate() {
    if (G.el) return G.el;
    var d = document.createElement('div');
    d.id = GATE_ID; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', '렉카연대 24시 간편 대문');
    d.innerHTML = gateHtml();
    document.body.appendChild(d);
    G.el = d;
    d.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-rk800a]') : null;
      if (!b) return;
      ev.preventDefault(); ev.stopPropagation();
      gateAction(b.getAttribute('data-rk800a'));
    }, true);
    var st = d.querySelector('.g-rkstage');
    if (st) {
      st.addEventListener('click', function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (eP) {}
        gateTap(st);
      });
    }
    watchGateVideo();
    return d;
  }

  function loadLabel(tx) {
    var l = document.getElementById('rk800-gload'); var t = document.getElementById('rk800-gload-tx');
    if (t && tx) t.textContent = tx;
    if (l) l.hidden = false;
  }
  function hideLoad() { var l = document.getElementById('rk800-gload'); if (l) l.hidden = true; }

  /* 무거운 모니터 모듈 — 대문에서 메뉴를 누른 뒤에 원래 순서대로 받는다 */
  function loadLazyScripts() {
    if (G.lazyLoaded) return Promise.resolve();
    G.lazyLoaded = 1;
    var els = Array.prototype.slice.call(document.querySelectorAll('script[data-rklazy][data-src]'));
    var chain = Promise.resolve();
    els.forEach(function (old) {
      chain = chain.then(function () {
        return new Promise(function (res) {
          var s = document.createElement('script');
          s.src = old.getAttribute('data-src');
          s.async = false;
          if (old.getAttribute('data-rkasync') === '0') s.async = false;
          s.onload = s.onerror = function () { res(); };
          document.head.appendChild(s);
          setTimeout(res, 4000);
        });
      });
    });
    return chain;
  }

  function resumeBoot() {
    try {
      if (G.pendingPrefetch) { G.pendingPrefetch = 0; resumeBoot.prefetch && resumeBoot.prefetch(); } else { resumeBoot.prefetch && resumeBoot.prefetch(); }
    } catch (e) {}
    /* 자가점검 라벨 래퍼 — 부팅 뒤 한 번 더 */
    setTimeout(wrapTabLabels, 800); setTimeout(wrapTabLabels, 2400);
  }
  var origPrefetch = null;

  function dismissGate(withLoad) {
    if (!G.el || !G.on) return;
    G.on = 0;
    pauseGateVideo();               /* 본 앱으로 들어가면 대문 영상은 쉬게 둔다 */
    G.el.hidden = true;
    try { document.body.classList.remove('rk800u-gate-on'); } catch (e) {}
    if (withLoad) loadLabel('불러오는 중…');
    loadLazyScripts();
    setTimeout(function () { hideLoad(); }, withLoad ? 900 : 0);
    resumeBoot();
    try { global.dispatchEvent(new CustomEvent('rk800u:gate-closed', {})); } catch (e2) {}
  }

  var ACT_LABEL = {
    voice: '레키 대화방', camera: '만능 카메라', talk: '레키 톡방', fee: '표준요금 계산',
    cctv: '도로 CCTV', consent: '구난 동의서', tv: '레키 TV', all: '전체 기능'
  };

  function gateAction(a) {
    if (!a || G.busy) return;
    G.busy = 1;
    loadLabel((ACT_LABEL[a] || '레키') + ' 여는 중이에요…');

    if (a === 'talk') {
      /* 레키 톡방 — 위 화면(레키·CCTV) 보며 톡·마이크로 바로 시키는 전용 화면 */
      setTimeout(function () { try { location.href = './talk.html?v=802s2'; } catch (eT) {} }, 50);
      return;
    }

    if (a === 'voice') {
      /* v801r — «말로 바로 물어보기»: 예전 1:1 실시간 통화방 대신 톡방 직통 + auto=1(연속 대화·마이크 자동 시작) */
      setTimeout(function () { try { location.href = './talk.html?v=802s2&auto=1'; } catch (eT) {} }, 50);
      return;
    }

    if (a === 'consent') {
      /* 구난동의서(분할 동의서) — 원래 있던 구난동의서 화면(openConsent) 그대로 연다 */
      warmMod('openConsent');
      openConsentExisting();
      return;
    }

    if (a === 'voice') warmMod('rkVsOpen');
    if (a === 'camera') warmMod('rkCamOpen');
    if (a === 'fee') warmMod('openCalculator');
    if (a === 'cctv') warmMod('rkCctvOpen');

    /* 무거운 모니터 모듈은 이제부터 차례로 받는다(대문이 떠 있는 동안에는 안 받았다) */
    var lazyP = loadLazyScripts();

    if (a === 'all') {
      G.busy = 0;
      dismissGate(true);
      var l = document.getElementById('rk800-gload');
      if (l) { l.hidden = false; }
      lazyP.then(function () { setTimeout(hideLoad, 260); });
      setTimeout(hideLoad, 5000);
      return;
    }

    var ready;
    if (a === 'voice') ready = waitFor(function () { return typeof global.rkVsOpen === 'function'; }, 18000);
    else if (a === 'camera') ready = waitFor(function () { return typeof global.rkCamOpen === 'function'; }, 15000);
    else if (a === 'fee') ready = waitFor(function () { return typeof global.openCalculator === 'function'; }, 15000);
    else if (a === 'cctv') ready = waitFor(function () { return typeof global.rkCctvOpen === 'function' || typeof global.rkDirectOpen === 'function'; }, 15000);
    else if (a === 'tv') ready = Promise.all([waitFor(function () { return typeof global.rklaRunApp === 'function' || (global.rklaLive && global.rklaLive.solo); }, 12000), lazyP]);
    else ready = Promise.resolve(true);

    ready.then(function (ok) {
      G.busy = 0;
      dismissGate(false);
      setTimeout(function () {
        try {
          if (a === 'voice') { if (typeof global.rkVsOpen === 'function') global.rkVsOpen(); else if (typeof global.openVoice === 'function') global.openVoice(); }
          else if (a === 'camera') { if (typeof global.rkCamOpen === 'function') global.rkCamOpen('photo'); }
          else if (a === 'fee') { if (typeof global.openCalculator === 'function') global.openCalculator(0); else if (typeof global.openCalc === 'function') global.openCalc(); }
          else if (a === 'cctv') { if (typeof global.rkCctvOpen === 'function') global.rkCctvOpen({}); else if (typeof global.rkDirectOpen === 'function') global.rkDirectOpen('cctv'); }
          else if (a === 'tv') {
            var done = false;
            try { if (global.rklaLive && global.rklaLive.state && global.rklaLive.state().mounted && global.rklaLive.solo) done =!!global.rklaLive.solo('tv'); } catch (e1) {}
            if (!done) { try { if (typeof global.rklaSetStyle === 'function') done = !!global.rklaSetStyle('fan'); } catch (e2) {} }
            if (!done) { try { if (global.rklaLive && global.rklaLive.pick) done = !!global.rklaLive.pick('tv'); } catch (e3) {} }
          }
        } catch (eA) {}
        setTimeout(hideLoad, 120);
      }, 220);
      if (!ok) { setTimeout(hideLoad, 400); }
    });
  }

  /* ══ open_doc — 구난동의서(분할 동의서)는 원래 있던 구난동의서 화면 그대로 ══
     · 새 양식/새 오버레이를 만들지 않는다. 앱의 기존 openConsent() 입력·서명·저장 흐름을 그대로 쓴다.
     · 음성 파이프라인의 rk800DocOpen(문장)이 분할·구난·동의서·서명이면 여기서 openConsent 로 보낸다. */
  var CONSENT_RE = /분할|구난|동의서|서명|사인|양식/;
  function openConsentExisting() {
    /* 대문이 떠 있으면 먼저 내리고 — 원래 구난동의서 화면(openConsent)을 연다.
       모듈이 막 받아지기 시작한 순간에는 openConsent 가 «임시 빈 함수»라서,
       진짜 함수가 되어 구난동의서 상자가 열릴 때까지 몇 번 불러 준다. */
    if (G.on) dismissGate(false);
    var t0 = Date.now();
    (function tick() {
      try {
        var box = document.getElementById('consent-box');
        if (box && box.getBoundingClientRect().height > 100) { hideLoad(); G.busy = 0; return; }
        var fn = global.openConsent;
        if (typeof fn === 'function' && String(fn).indexOf('rkPointAt') < 0) {
          try { fn(); } catch (e) {}
        }
      } catch (e2) {}
      if (Date.now() - t0 < 12000) setTimeout(tick, 350);
      else { hideLoad(); G.busy = 0; }
    })();
    return true;
  }
  function onOpenDocEv(ev) {
    var det = ev && ev.detail;
    var txt = typeof det === 'string' ? det : (det && typeof det === 'object' ? (det.title || det.doc || det.text || det.name || '') : '');
    if (CONSENT_RE.test(String(txt || ''))) { try { ev.preventDefault && ev.preventDefault(); } catch (e0) {} openConsentExisting(); return; }
    /* 다른 서류는 원래 서류함 뷰어(rk800DocOpen)가 맡는다 — 여기서는 손대지 않는다 */
  }
  function hookDocOpen() {
    try {
      global.addEventListener('open_doc', onOpenDocEv);
      document.addEventListener('open_doc', onOpenDocEv);
      global.addEventListener('rk800:open_doc', onOpenDocEv);
      global.addEventListener('rk800:doc-open', onOpenDocEv);
      global.addEventListener('rk800u:doc-open', onOpenDocEv);
    } catch (e) {}
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      if (typeof global.rk800DocOpen === 'function' && !global.rk800DocOpen.__rk800u) {
        var orig = global.rk800DocOpen;
        var w = function (text) {
          if (CONSENT_RE.test(String(text || ''))) { openConsentExisting(); return true; }
          return orig.apply(this, arguments);
        };
        w.__rk800u = 1;
        global.rk800DocOpen = w;
        clearInterval(iv);
      } else if (tries > 400) clearInterval(iv);
    }, 400);
  }
  hookDocOpen();

  /* ── 부팅 ────────────────────────────────────────────────────────────── */
  function bootGate() {
    quietOn();
    /* RKBOOT prefetch 를 대문이 열려 있는 동안 멈춰 둔다 */
    try {
      if (global.RKBOOT && !origPrefetch) {
        origPrefetch = RKBOOT.prefetch;
        resumeBoot.prefetch = origPrefetch;
        RKBOOT.prefetch = function () {
          if (G.on) { G.pendingPrefetch = 1; return; }
          return origPrefetch.apply(RKBOOT, arguments);
        };
      }
    } catch (e0) {}

    var want = gateWanted();
    if (want) {
      /* 가림막(rk-boot-veil)을 바로 걷고 대문을 띄운다 — 첫 화면 한 번에 */
      try { if (typeof global.rkBootReveal === 'function') global.rkBootReveal(); } catch (e1) {}
      try { var bv = document.getElementById('rk-boot-veil'); if (bv) bv.style.display = 'none'; document.body.classList.remove('booting'); } catch (e2) {}
      buildGate();
      G.el.hidden = false;
      G.on = 1;
      try { document.body.classList.add('rk800u-gate-on'); } catch (e3) {}
      playGateVideo();
      setTimeout(playGateVideo, 160);
      setTimeout(function () { markGateVideoMode(gateVideo()); }, 600);
      /* 대문이 떠 있는 동안은 무거운 모니터 모듈을 받지 않는다 */
      try { if (global.RKBOOT) RKBOOT.prefetch = function () { G.pendingPrefetch = 1; }; } catch (e4) {}
      wrapTabLabels();
    } else if (global.__rkCfSplash === 'play') {
      /* v801z — TV CF 시네마틱 스플래시(index.html #rk-cf-splash)가 첫 화면을 맡는다:
         가림막만 바로 걷고, 무거운 모니터 모듈·prefetch 는 받지 않는다(약 1.4초 뒤 talk.html 로 이동) */
      try { if (typeof global.rkBootReveal === 'function') global.rkBootReveal(); } catch (e1) {}
      try { var bvc = document.getElementById('rk-boot-veil'); if (bvc) bvc.style.display = 'none'; document.body.classList.remove('booting'); } catch (e2) {}
      try { if (global.RKBOOT) RKBOOT.prefetch = function () {}; } catch (e4) {}
      wrapTabLabels();
    } else {
      wrapTabLabels();
      /* 대문을 건너뛰는 경우(?app=1 · ?skipgate=1 · iframe 등) — 무거운 모니터 모듈도 원래대로 바로 받는다 */
      try { loadLazyScripts(); } catch (eL) {}
      try { if (global.RKBOOT && origPrefetch) RKBOOT.prefetch = origPrefetch; } catch (eP) {}
    }
    /* 필요 모듈 마중 — 대문이 없을 때도 터치가 바로 먹게 핵심 boot 모듈을 미리 받아 둔다 (TV CF 스플래시 중에는 받지 않음) */
    if (global.__rkCfSplash !== 'play') setTimeout(function () {
      try {
        if (typeof global.rkVsOpen !== 'function') warmMod('rkVsOpen');
        if (typeof global.rkCamOpen !== 'function') warmMod('rkCamOpen');
        if (typeof global.openCalculator !== 'function') warmMod('openCalculator');
      } catch (e5) {}
    }, want ? 900 : 400);
  }

  if (document.readyState === 'loading') {
    try { document.addEventListener('DOMContentLoaded', bootGate); } catch (e) {}
  } else { setTimeout(bootGate, 0); }

  /* 탭 라벨 래퍼 — 도크가 늦게 그려져도 */
  try { setInterval(function () { if (!G.on) wrapTabLabels(); }, 1500); } catch (e9) {}

  global.rkV800u = {
    v: V,
    gateOpen: function () { return !!G.on; },
    dismissGate: function () { dismissGate(false); },
    quiet: function () { try { document.body.classList.remove('rk800u-quiet'); } catch (e) {} },
    audio: function () { return { gesture: GESTURE, blocked: AUD.blocked, attempts: AUD.attempts.slice(-20), audible: audibleNow().map(function (m) { return (m.id || m.tagName) + ':' + String(m.currentSrc || m.src || '').slice(-40); }) }; }
  };
})(window);
