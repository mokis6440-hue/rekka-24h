/* ══ 🔒 사전판 임시 잠금 (v802 lock) — 12월 26일 정식 오픈 전까지 외부인 진입 차단 ══
   · index.html · talk.html <head> 맨 앞에서 동기 실행 (defer 금지 — 앱 화면이 단 1프레임도 그려지기 전에 잠근다)
   · 통과 조건: localStorage.getItem('rk_prelaunch_ok') === '4984'  (또는 같은 값의 쿠키 · 같은 오리진 부모 통과)
       1) URL 에 ?dev=4984 · ?ok=4984 · ?tester=4984 · ?tester=rekka · ?source=pwa · ?twa=1 → 즉시 저장 + 주소창 토큰 제거 + 잠금 없이 정상 진입
       2) 이미 저장돼 있으면 잠금 없이 통과 (단 1프레임도 잠금 화면 없음)
       3) talk.html 안 iframe(./index.html?app=1) 이고 부모가 이미 통과 상태면 중복 잠금 없음
       4) Play 스토어 비공개 테스터 앱(kr.rekka24h.app TWA) 자동 통과 — document.referrer 가 android-app://kr.rekka24h.app 로 시작
       5) 설치된 단독 창(TWA · 홈 화면에 설치한 PWA) 자동 통과 — display-mode: standalone 또는 navigator.standalone === true
          (4 · 5 는 즉시 통과 + localStorage·쿠키 저장 → 다음 진입부터는 조건 없이 바로 열린다)
       6) 그 밖의 외부 웹 방문자(일반 브라우저 탭 · 리퍼러 없음/검색·틱톡 등)는 1~5 에 해당하지 않아 그대로 잠금 화면만
   · 미통과 외부인: <head> 에서 document.write(잠금 화면) + <plaintext> —
       뒤따르는 앱 HTML 전체가 글자로만 소비되어 앱 스크립트·오디오·마이크·대화가 전혀 실행되지 않는다
       · 딥 네이비 배경 + logo-orb.png + 「앱은 아직 다듬는 중입니다」 + 📞 1599-4984 바로 전화하기
       · 화면 맨 아래 아주 작고 은은한 「사장님 테스트 입장」 → 4자리 PIN 4984 → 저장 후 바로 정상 앱/톡방 열림
   · terms.html · privacy.html · robots.txt · sitemap.xml · .well-known/assetlinks.json 은 이 스크립트를 넣지 않는다(잠그지 않음) */
(function () {
  'use strict';
  var KEY = 'rk_prelaunch_ok';
  var PIN = '4984';
  var root = document.documentElement;

  function lsGet() { try { return window.localStorage.getItem(KEY); } catch (e) { return null; } }
  function ckGet() { try { return ('; ' + document.cookie).indexOf('; ' + KEY + '=' + PIN) >= 0; } catch (e) { return false; } }
  function saveOk() {
    try { window.localStorage.setItem(KEY, PIN); } catch (e) {}
    try { document.cookie = KEY + '=' + PIN + '; path=/; max-age=2592000; SameSite=Lax'; } catch (e) {}
  }

  /* ── 1) 주소창 토큰 ?dev=4984 · ?ok=4984 · ?tester=4984|rekka · ?source=pwa · ?twa=1 — 즉시 저장하고 주소창에서 토큰만 지운다 ── */
  var qs = '';
  try { qs = location.search || ''; } catch (e) {}
  var qNames = [];
  if (/[?&](?:dev|ok)=4984(?:&|$)/.test(qs)) qNames.push('dev', 'ok');
  if (/[?&]tester=(?:4984|rekka)(?:&|$)/i.test(qs)) qNames.push('tester');
  if (/[?&]source=pwa(?:&|$)/i.test(qs)) qNames.push('source');
  if (/[?&]twa=1(?:&|$)/i.test(qs)) qNames.push('twa');
  if (qNames.length) {
    saveOk();
    /* v807h — ?dev=4984/?ok=4984 로 들어온 사장님 인증 표시(주소창 토큰은 지워지므로 세션에 남긴다) — talk.html «본 앱 열기» 관리자 가드용 */
    if (/[?&](?:dev|ok)=4984(?:&|$)/.test(qs)) { try { window.__rkOwnerDev = true; sessionStorage.setItem('rk_owner_dev_v1', '1'); } catch (e0d) {} }
    try {
      var u = new URL(location.href);
      for (var qi = 0; qi < qNames.length; qi++) u.searchParams.delete(qNames[qi]);
      history.replaceState(history.state, '', u.pathname + (u.search || '') + (u.hash || ''));
    } catch (e2) {}
  }

  /* ── 2) 이미 통과(사장님 기기) — 아무것도 그리지 않고 그대로 정상 진입 ── */
  var ok = (lsGet() === PIN) || ckGet();

  /* ── 2-b) Play 스토어 비공개 테스터(TWA 앱) · 설치된 단독 창(PWA) — 외부 웹 방문자와 구분해 자동 통과 + 저장 ── */
  if (!ok) {
    var auto = false;
    /* Play 스토어 앱 kr.rekka24h.app 이 띄운 탭의 리퍼러: android-app://kr.rekka24h.app/... */
    try { if (/^android-app:\/\/kr\.rekka24h\.app(?:[\/?#]|$)/i.test(String(document.referrer || ''))) auto = true; } catch (e11) {}
    /* 설치된 TWA · 홈 화면 PWA 의 단독 창(display-mode: standalone) */
    if (!auto) { try { if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) auto = true; } catch (e12) {} }
    /* iOS 홈 화면 앱(navigator.standalone) */
    if (!auto) { try { if (window.navigator && window.navigator.standalone === true) auto = true; } catch (e13) {} }
    if (auto) { saveOk(); ok = true; window.__rkPrelaunchVia = 'app'; }
  }

  /* ── 3) talk.html 내부 iframe(./index.html?app=1) — 부모가 통과 상태면 그대로 통과 ── */
  var inFrame = false;
  try { inFrame = window.self !== window.top; } catch (e3) { inFrame = true; }
  if (!ok && inFrame) {
    try { if (window.top.__rkPrelaunchOk === true) ok = true; } catch (e4) {}
    if (!ok) { try { if (window.top.localStorage.getItem(KEY) === PIN) ok = true; } catch (e5) {} }
    if (ok) saveOk();
  }

  if (ok) {
    window.__rkPrelaunchOk = true;
    try { if (root) root.setAttribute('data-rk-prelaunch', 'ok'); } catch (e6) {}
    return;
  }

  /* ── 미통과 외부인: 잠금 화면만 그리고, 뒤따르는 원래 문서(앱)는 <plaintext> 로 글자 처리해 실행하지 않는다 ── */
  var logoSrc = './assets/logo-orb.png';
  try {
    var sc = document.currentScript;
    if (sc && sc.src) logoSrc = sc.src.replace(/[?#].*$/, '').replace(/[^\/]*$/, '') + 'logo-orb.png';
  } catch (e7) {}

  var CSS = ''
    + '*,*::before,*::after{box-sizing:border-box;-webkit-tap-highlight-color:transparent}'
    + 'html,body{margin:0;height:100%;background:#050b1f;overflow:hidden}'
    + 'plaintext{display:none!important}'
    + 'body{color:#eaf3ff;font-family:"Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",Roboto,system-ui,-apple-system,"Segoe UI",Arial,sans-serif;'
    + 'letter-spacing:-.02em;word-break:keep-all;line-height:1.5;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}'
    + '[hidden]{display:none!important}'
    + '#rkpre{position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;'
    + 'overflow-x:hidden;overflow-y:auto;padding:calc(26px + env(safe-area-inset-top)) 20px calc(74px + env(safe-area-inset-bottom));'
    + 'background:radial-gradient(120% 60% at 50% -10%,rgba(56,189,248,.28) 0%,rgba(56,189,248,0) 62%),'
    + 'radial-gradient(90% 46% at 50% 112%,rgba(225,29,72,.17) 0%,rgba(225,29,72,0) 70%),'
    + 'linear-gradient(180deg,#050b1f 0%,#081431 48%,#040918 100%);opacity:1;transition:opacity .16s ease}'
    + '#rkpre.rkpre-out{opacity:0}'
    + '#rkpre::before{content:"";position:absolute;inset:0;pointer-events:none;'
    + 'background-image:radial-gradient(rgba(160,200,255,.11) 1px,transparent 1.4px);background-size:26px 26px;'
    + '-webkit-mask-image:radial-gradient(72% 60% at 50% 44%,#000 0%,transparent 100%);mask-image:radial-gradient(72% 60% at 50% 44%,#000 0%,transparent 100%)}'
    + '.rkpre-card{position:relative;z-index:1;width:100%;max-width:420px;display:flex;flex-direction:column;align-items:center;text-align:center;'
    + 'padding:34px 24px 26px;border-radius:30px;overflow:hidden;'
    + 'background:linear-gradient(165deg,rgba(19,40,88,.80) 0%,rgba(8,19,46,.86) 55%,rgba(5,12,32,.93) 100%);'
    + 'border:1px solid rgba(125,180,255,.22);'
    + 'box-shadow:0 30px 80px -28px rgba(0,0,0,.85),inset 0 1px 0 rgba(190,225,255,.18),0 0 0 1px rgba(0,0,0,.35);'
    + '-webkit-backdrop-filter:blur(18px) saturate(140%);backdrop-filter:blur(18px) saturate(140%)}'
    + '.rkpre-card::after{content:"";position:absolute;top:0;left:-70%;width:44%;height:100%;pointer-events:none;'
    + 'background:linear-gradient(100deg,transparent 0%,rgba(160,215,255,.10) 42%,rgba(160,215,255,.17) 50%,rgba(160,215,255,.10) 58%,transparent 100%);'
    + 'transform:skewX(-18deg);animation:rkpreSheen 5.8s ease-in-out infinite}'
    + '@keyframes rkpreSheen{0%,58%{left:-70%}88%,100%{left:130%}}'
    + '.rkpre-logo{position:relative;width:106px;height:106px;border-radius:50%;display:grid;place-items:center;margin:0 0 18px}'
    + '.rkpre-logo::before{content:"";position:absolute;inset:-13px;border-radius:50%;'
    + 'background:conic-gradient(from 0deg,rgba(56,189,248,0),rgba(56,189,248,.60),rgba(225,29,72,.55),rgba(56,189,248,.60),rgba(56,189,248,0));'
    + 'filter:blur(11px);opacity:.72;animation:rkpreSpin 9s linear infinite}'
    + '@keyframes rkpreSpin{to{transform:rotate(360deg)}}'
    + '.rkpre-logo img{position:relative;display:block;width:100%;height:100%;border-radius:50%;object-fit:cover;background:#0b1a3a;'
    + 'border:2px solid rgba(190,225,255,.42);box-shadow:0 14px 32px -8px rgba(56,189,248,.55)}'
    + '.rkpre-badge{display:inline-flex;align-items:center;gap:7px;margin:0 0 14px;padding:6px 13px;border-radius:999px;'
    + 'font-size:11.5px;font-weight:800;letter-spacing:.13em;color:#8fe4ff;border:1px solid rgba(56,189,248,.38);background:rgba(56,189,248,.10)}'
    + '.rkpre-badge i{display:block;width:6px;height:6px;border-radius:50%;background:#38bdf8;box-shadow:0 0 10px #38bdf8;animation:rkpreBlink 1.7s ease-in-out infinite}'
    + '@keyframes rkpreBlink{0%,100%{opacity:1}50%{opacity:.25}}'
    + '.rkpre-title{margin:0 0 10px;font-size:clamp(23px,6.8vw,29px);font-weight:900;line-height:1.28;letter-spacing:-.035em;color:#f6faff;text-shadow:0 2px 18px rgba(56,189,248,.22)}'
    + '.rkpre-nw{display:inline-block;white-space:nowrap}'
    + '.rkpre-desc{margin:0 0 24px;max-width:330px;font-size:15px;font-weight:600;line-height:1.64;color:#b9c9e6}'
    + '.rkpre-call{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;max-width:330px;min-height:58px;padding:14px 18px;'
    + 'border-radius:18px;background:linear-gradient(180deg,#f43f5e 0%,#be123c 100%);color:#fff!important;text-decoration:none;'
    + 'font-size:17.5px;font-weight:900;letter-spacing:-.02em;box-shadow:0 16px 34px -14px rgba(225,29,72,.85),inset 0 1px 0 rgba(255,255,255,.30);'
    + 'transition:transform .12s,filter .15s;animation:rkpreRing 2.6s ease-in-out infinite}'
    + '.rkpre-call:active{transform:scale(.985)}'
    + '@keyframes rkpreRing{0%,100%{box-shadow:0 16px 34px -14px rgba(225,29,72,.85),inset 0 1px 0 rgba(255,255,255,.30),0 0 0 0 rgba(244,63,94,.42)}'
    + '50%{box-shadow:0 16px 34px -14px rgba(225,29,72,.85),inset 0 1px 0 rgba(255,255,255,.30),0 0 0 10px rgba(244,63,94,0)}}'
    + '.rkpre-signup{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;max-width:330px;min-height:54px;margin-top:12px;padding:13px 18px;'
    + 'border-radius:18px;background:linear-gradient(180deg,#38bdf8,#0284c7);color:#fff;border:0;cursor:pointer;font-family:inherit;'
    + 'font-size:16.5px;font-weight:900;letter-spacing:-.02em;box-shadow:0 14px 30px -14px rgba(2,132,199,.8),inset 0 1px 0 rgba(255,255,255,.3)}'
    + '.rkpre-signup:active{transform:scale(.985)}'
    + '.rkpre-feat{margin:16px 0 0;max-width:330px;font-size:12.5px;font-weight:700;line-height:1.65;color:#9db2d6;text-align:left}'
    + '.rkpre-feat b{color:#cfe6ff}'
    + '.rkpre-signup-note{margin:10px 0 0;max-width:330px;font-size:12.5px;font-weight:800;line-height:1.55;color:#8fe4ff}'
    + '.rkpre-sig{margin:16px 0 0;font-size:12px;font-weight:800;letter-spacing:.04em;color:#7f93b8}'
    + '.rkpre-admin{position:fixed;left:50%;bottom:calc(12px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:3;'
    + 'appearance:none;-webkit-appearance:none;background:transparent;border:0;margin:0;padding:10px 16px;cursor:pointer;'
    + 'font-family:inherit;font-size:11px;font-weight:600;letter-spacing:.02em;color:rgba(150,172,208,.40);'
    + 'text-decoration:underline;text-decoration-color:rgba(150,172,208,.22);text-underline-offset:3px}'
    + '.rkpre-admin:active{color:rgba(190,210,240,.85)}'
    + '.rkpre-pin{position:fixed;inset:0;z-index:5;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(2,6,18,.66)}'
    + '.rkpre-pin-box{width:100%;max-width:320px;padding:24px 20px 20px;border-radius:24px;text-align:center;'
    + 'background:linear-gradient(170deg,rgba(20,42,92,.96),rgba(7,16,40,.98));border:1px solid rgba(125,180,255,.28);'
    + 'box-shadow:0 26px 70px -22px rgba(0,0,0,.9),inset 0 1px 0 rgba(190,225,255,.16)}'
    + '.rkpre-pin-box b{display:block;font-size:17px;font-weight:900;letter-spacing:-.02em;color:#f6faff}'
    + '.rkpre-pin-box p{margin:6px 0 16px;font-size:12.5px;font-weight:700;color:#9db2d6}'
    + '.rkpre-pin-in{display:block;width:100%;height:56px;padding:0 10px 0 22px;border-radius:16px;text-align:center;'
    + 'font-family:inherit;font-size:26px;font-weight:900;letter-spacing:.42em;color:#fff;caret-color:#38bdf8;'
    + 'background:rgba(4,12,30,.92);border:1.5px solid rgba(125,180,255,.36);outline:none}'
    + '.rkpre-pin-in:focus{border-color:#38bdf8;box-shadow:0 0 0 4px rgba(56,189,248,.20)}'
    + '.rkpre-pin-in::placeholder{color:rgba(150,172,208,.4);letter-spacing:.2em}'
    + '.rkpre-pin-err{display:block;min-height:18px;margin:8px 0 4px;font-style:normal;font-size:12px;font-weight:800;color:#fb7185}'
    + '.rkpre-pin-btns{display:flex;gap:10px;margin-top:8px}'
    + '.rkpre-pin-btns button{flex:1 1 0;min-height:50px;border-radius:15px;border:0;cursor:pointer;font-family:inherit;font-size:15px;font-weight:900;letter-spacing:-.01em}'
    + '#rkprePinCancel{background:rgba(125,180,255,.12);color:#b9c9e6;border:1px solid rgba(125,180,255,.22)}'
    + '#rkprePinGo{background:linear-gradient(180deg,#38bdf8,#0284c7);color:#fff;box-shadow:0 12px 26px -12px rgba(2,132,199,.8)}'
    + '.rkpre-shake{animation:rkpreShake .32s ease}'
    + '@keyframes rkpreShake{0%,100%{transform:translateX(0)}20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}'
    + '@media (prefers-reduced-motion:reduce){.rkpre-card::after,.rkpre-logo::before,.rkpre-badge i,.rkpre-call{animation:none}}'
    /* document.write 가 브라우저에 막혔을 때의 안전망 — 원래 본문은 숨기고 잠금 화면만 띄운다 */
    + 'html[data-rk-prelock] body > *:not(#rkpre){display:none!important}';

  var BODY_HTML = ''
    + '<div id="rkpre" role="dialog" aria-modal="true" aria-labelledby="rkpreTitle">'
    + '<div class="rkpre-card">'
    + '<div class="rkpre-logo"><img src="' + logoSrc + '" alt="렉카연대 로고" width="106" height="106"></div>'
    + '<span class="rkpre-badge"><i aria-hidden="true"></i>앱 다듬는 중</span>'
    + '<h1 class="rkpre-title" id="rkpreTitle"><span class="rkpre-nw">앱은 아직</span> <span class="rkpre-nw">다듬는 중입니다</span></h1>'
    + '<p class="rkpre-desc">지금은 앱 화면이 바로 열리지 않아요. 급한 출동·요금 상담은 전화로 바로 도와드릴게요.</p>'
    + '<a class="rkpre-call" id="rkpreCall" href="tel:1599-4984">📞 1599-4984 바로 전화하기</a>'
    + '<button type="button" class="rkpre-signup" id="rkpreSignup">가입하기 (오픈 준비 중)</button>'
    + '<p class="rkpre-signup-note" id="rkpreSignupNote" hidden>가입 화면은 오픈과 함께 바로 열립니다. 지금 가입·입점을 도와드리려면 1599-4984로 전화해 주세요.</p>'
    + '<p class="rkpre-feat"><b>사진 한 장 무료 입점</b> — 등록증을 찍으면 가입 정보가 자동으로 채워지고, <b>명함을 찍으면 연락처에 저장</b>되며, 가입하면 <b>표준요금표가 자동으로 실립니다</b>.</p>'
    + '<p class="rkpre-sig">렉카연대 · 레키와 함께</p>'
    + '</div>'
    + '<button type="button" class="rkpre-admin" id="rkpreAdmin">사장님 테스트 입장</button>'
    + '<div class="rkpre-pin" id="rkprePin" hidden>'
    + '<div class="rkpre-pin-box" role="dialog" aria-modal="true" aria-labelledby="rkprePinTitle">'
    + '<b id="rkprePinTitle">사장님 테스트 입장</b>'
    + '<p>4자리 PIN을 입력해 주세요</p>'
    + '<input class="rkpre-pin-in" id="rkprePinInput" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="••••" aria-label="4자리 PIN">'
    + '<em class="rkpre-pin-err" id="rkprePinErr" role="alert"></em>'
    + '<div class="rkpre-pin-btns">'
    + '<button type="button" id="rkprePinCancel">취소</button>'
    + '<button type="button" id="rkprePinGo">입장</button>'
    + '</div></div></div>'
    + '</div>';

  var HEAD_HTML = '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
    + '<meta name="theme-color" content="#050b1f">'
    + '<title>렉카연대 24시 — 앱 다듬는 중</title>'
    + '<style>' + CSS + '</style>';

  /* 여기서 document.write 한 번으로 잠금 화면을 그리고 <plaintext> 로 뒤따르는 앱 HTML 전체를 글자 처리 */
  try { document.write(HEAD_HTML + BODY_HTML + '<plaintext>'); } catch (e8) {}

  function fallback() {
    /* document.write 가 막힌 환경 — 원래 문서 위에 잠금 화면을 덧씌운다 */
    try {
      root.setAttribute('data-rk-prelock', '1');
      var st = document.createElement('style');
      st.textContent = CSS;
      (document.head || root).appendChild(st);
      var host = document.createElement('div');
      host.innerHTML = BODY_HTML;
      (document.body || root).appendChild(host.firstChild);
    } catch (e9) {}
  }

  /* ── 잠금 화면 동작: 사장님 테스트 입장 → PIN 4984 → 저장 → 바로 정상 앱/톡방 ── */
  function bind() {
    var pre = document.getElementById('rkpre');
    var admin = document.getElementById('rkpreAdmin');
    var pin = document.getElementById('rkprePin');
    var input = document.getElementById('rkprePinInput');
    var err = document.getElementById('rkprePinErr');
    var goBtn = document.getElementById('rkprePinGo');
    var cancelBtn = document.getElementById('rkprePinCancel');
    var box = pin ? pin.querySelector('.rkpre-pin-box') : null;
    if (!pre || !admin || !pin || !input || pre.__rkBound) return;
    pre.__rkBound = true;

    function showPin() {
      if (err) err.textContent = '';
      input.value = '';
      pin.hidden = false;
      try { setTimeout(function () { input.focus(); }, 30); } catch (e) {}
    }
    function hidePin() { pin.hidden = true; }

    admin.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} showPin(); });
    var signupBtn = document.getElementById('rkpreSignup');
    var signupNote = document.getElementById('rkpreSignupNote');
    if (signupBtn) signupBtn.addEventListener('click', function () { if (signupNote) signupNote.hidden = false; });
    cancelBtn && cancelBtn.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} hidePin(); });
    pin.addEventListener('click', function (e) { if (e.target === pin) hidePin(); });
    input.addEventListener('input', function () {
      input.value = String(input.value || '').replace(/[^0-9]/g, '').slice(0, 4);
      if (err && err.textContent) err.textContent = '';
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !pin.hidden) hidePin();
    });

    function submit() {
      var v = String(input.value || '').replace(/[^0-9]/g, '');
      if (v === PIN) {
        saveOk();
        try { window.__rkOwnerDev = true; sessionStorage.setItem('rk_owner_dev_v1', '1'); } catch (e0p) {}
        window.__rkPrelaunchOk = true;
        try { if (root) root.setAttribute('data-rk-prelaunch', 'ok'); } catch (e) {}
        try { pre.classList.add('rkpre-out'); } catch (e) {}
        setTimeout(function () { try { location.reload(); } catch (e) { try { location.href = location.pathname; } catch (e2) {} } }, 140);
        return;
      }
      if (err) err.textContent = v.length === 4 ? 'PIN이 맞지 않습니다' : '4자리 PIN을 입력해 주세요';
      if (box) {
        box.classList.remove('rkpre-shake');
        void box.offsetWidth;
        box.classList.add('rkpre-shake');
      }
      try { input.focus(); input.select(); } catch (e) {}
    }
    goBtn && goBtn.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} submit(); });
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
  }

  function start() {
    var pre = document.getElementById('rkpre');
    if (pre) { bind(); return; }
    fallback();
    bind();
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
    else start();
  } catch (e10) {}
})();
