/* ══════════════════════════════════════════════════════════════════════════
   v678 — 레키 대화방(#rk-vs) 분할 말 명령 정리 (사장님 제보 #103224·#103227·
          #103243·#103264·#103333·#103354·#103365·#103376·#103392·#103403)
     · "카메라만 / 카메라 빼고 다 지워 / 카메라만 실행해" → 그 칸 하나만 남기고
       나머지 칸은 전부 닫은 뒤 상단 1화면(3분할: 위=요청 화면 / 아래=좌 레키·우 나)
     · "크게 / 확대 / 전체화면 / 화면 크게 / 하면 크게(=화면 크게) / 꽉 채워" →
       그 칸 1채널 확대, "전체화면·풀스크린"은 대화창까지 접고 진짜 전체화면
     · "싹 지워 / 다 지워 / 둘만 얘기하자" → 전부 닫고 2분할(위 레키·아래 나)
     · "4채널 / 4분할 / 여러 개 띄워"만 4채널 — 화면 1개 요청에 4채널을 자동으로 띄우지 않는다
     · "글로 읽어 줘 / 이거 읽어 줘 / 뭐라고 써 있어" → 지금 화면 글을 소리로 읽어 준다
     · "빠진 거 없어?" → 비어 있는 필수 칸을 찾아 음성으로 짚어 준다
     · 권한이 꺼져 막힐 때(카메라·위치·마이크) 레키가 말풍선 + 음성으로 안내
     · 카메라 권한이 꺼져도 현장 카메라 칸에 [폰 카메라로 바로 찍기] 큰 단추
   이모지 금지 — SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkRoom678) return;
  window.__rkRoom678 = 1;

  function $(id) { return document.getElementById(id); }
  function vsRoom() {
    var v = $('rk-vs');
    return (v && !v.hidden && v.classList.contains('on')) ? v : null;
  }
  function norm(t) { return String(t == null ? '' : t).toLowerCase().replace(/\s+/g, '').replace(/[.,!?~"'“”‘’()\[\]]/g, ''); }

  /* 음성 인식이 자주 비트는 말 보정 (#103333) */
  function fixStt(s) {
    var t = String(s == null ? '' : s);
    t = t.replace(/하면(?=\s*(크게|확대|커|키워|전체|꽉))/g, '화면');
    t = t.replace(/(래키|렉키|리키|레끼|렉끼|네키|내키|백희|백기|배기|레카)(?=\s*(야|아)?(\s|$|[,.!?]))/g, '레키');
    t = t.replace(/계산표/g, '계산서');
    t = t.replace(/씨\s*씨\s*티\s*비|씨시티비|시시티비/g, 'CCTV');
    t = t.replace(/유투브/g, '유튜브').replace(/네이바|내이버/g, '네이버');
    return t;
  }

  function sayBub(text) {
    try { if (window.rkVsSub) window.rkVsSub('[ai] ' + text); } catch (e0) {}
    try { if (window.rkSpeakMark) window.rkSpeakMark(9000); } catch (e1) {}
    try { if (typeof window.addBub === 'function') window.addBub('ai', text); } catch (e2) {}
  }
  function speakNow(text) {
    try {
      if (typeof rkRtActive !== 'undefined' && rkRtActive) { if (typeof window.say === 'function') { window.say(text); return; } }
      window._rkSpeakForceAt = Date.now() + 6000;
      if (typeof window.speak === 'function') window.speak(text, 'ko-KR');
      else if (typeof window.say === 'function') window.say(text);
    } catch (e) {}
  }
  function tell(text) { sayBub(text); speakNow(text); try { if (window.setToast) window.setToast(text); } catch (e) {} }

  function contentApps() {
    var w = $('vs-wall'), out = [];
    if (!w) return out;
    var list = w.children;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      if (!el || !el.classList || !el.classList.contains('vs-tv')) continue;
      if (el.classList.contains('rk-extra')) continue;
      if (el.getAttribute('data-app') === 'main') continue;
      if (el.hidden) continue;
      try { var cs = getComputedStyle(el); if (cs.display === 'none') continue; } catch (e) {}
      out.push(el.getAttribute('data-app'));
    }
    return out;
  }
  function st() { try { return window.rkTvState ? (window.rkTvState() || {}) : {}; } catch (e) { return {}; } }
  function lay() { var v = $('rk-vs'); return v ? (v.getAttribute('data-rklay') || '') : ''; }
  function isFull() { var v = $('rk-vs'); return !!(v && v.getAttribute('data-rkfull') === '1'); }

  /* 대상 화면 찾기 — 카메라·위치·지도·요금·계산서·CCTV·유튜브·네이버 … */
  var TARGETS = [
    ['cam',     /카메라|캠|사진|촬영/],
    ['map',     /위치|지도|내비|주소|어디/],
    ['doc',     /요금|계산서|표준|동의서|세금|명함|문서|서류|견적|청구표/],
    ['cctv',    /cctv|도로|교통상황|정체/],
    ['naver',   /네이버/],
    ['youtube', /유튜브|영상|유투브|노래|뮤직/],
    ['radio',   /라디오|음악방송/],
    ['wx',      /날씨|기상/],
    ['meet',    /관제|배차/],
    ['bill',    /청구|정산|라이드|쿠팡/],
    ['trans',   /통역|번역/],
    ['guide',   /설명서|안내서|사용법|이용안내|매뉴얼/],
    ['traffic', /교통정보|교통/],
    ['ads',     /광고/]
  ];
  function targetApp(t) {
    for (var i = 0; i < TARGETS.length; i++) if (TARGETS[i][1].test(t)) return TARGETS[i][0];
    return '';
  }
  var NAMES = { cam: '현장 카메라', map: '실시간 위치', doc: '요금·서류', cctv: 'CCTV', naver: '네이버 검색',
    youtube: '유튜브', radio: '라디오', wx: '날씨', meet: '물류 관제', bill: '청구·정산', trans: '통역',
    guide: '설명서', traffic: '교통정보', ads: '광고' };

  function closeAllExcept(keep) {
    var c = contentApps();
    for (var i = 0; i < c.length; i++) {
      if (c[i] === keep) continue;
      try { window.rkTvClose(c[i]); } catch (e) {}
    }
  }
  function ensureOpen(app) {
    if (contentApps().indexOf(app) >= 0) return;
    try { if (window.rkTvOpenSlot) { if (window.rkTvOpenSlot(app, {})) return; } } catch (e0) {}
    try { if (window.rkTvOpen) window.rkTvOpen(app, {}); } catch (e1) {}
  }

  /* 한 화면만 남기기 — mode: 'one'(상단 1화면+아래 레키|나 3분할) / 'solo'(1채널 확대) / 'full'(전체화면) */
  function onlyScreen(app, mode) {
    if (!app) return false;
    closeAllExcept(app);
    ensureOpen(app);
    closeAllExcept(app);          /* 새로 연 뒤 한 번 더 정리(열면서 딸려 온 칸) */
    setTimeout(function () {
      try {
        if (mode === 'full' || mode === 'solo') {
          if (typeof window.rkSplitSolo === 'function') window.rkSplitSolo(app);
          var s = st();
          if (mode === 'full') {
            if (s.solo === app && !isFull()) { try { window.rkSplitSolo(app); } catch (e0) {} }
            setTimeout(function () { if (!isFull() && typeof window.rkSplitSolo === 'function' && st().solo === app) { try { window.rkSplitSolo(app); } catch (e1) {} } }, 220);
          }
        } else {
          try { if (window.rkSplit && window.rkSplit.one) window.rkSplit.one(app); } catch (e2) {}
        }
      } catch (e) {}
    }, 60);
    setTimeout(function () { closeAllExcept(app); }, 480);
    return true;
  }

  function backToTwoRoom() {
    try { if (typeof window.rkBackToTwo === 'function') { window.rkBackToTwo(); return true; } } catch (e) {}
    closeAllExcept('');
    try { if (window.rkSplit && window.rkSplit.two) window.rkSplit.two(); } catch (e2) {}
    return true;
  }

  /* ── 읽어 주기 (#103392) ─────────────────────────────────────────────── */
  function activeBox() {
    var v = vsRoom();
    if (!v) return null;
    var f = v.querySelector('#vs-wall > .vs-tv.rk-focus:not(.rk-extra):not([data-app="main"])');
    if (f && !f.hidden) return f;
    var apps = contentApps();
    if (apps.length) {
      var p = v.querySelector('#vs-wall > .vs-tv[data-app="' + apps[apps.length - 1] + '"]');
      if (p) return p;
    }
    var open = null;
    var all = document.querySelectorAll('[role="dialog"], .sheet, [id$="-sheet"], [class*="-sheet"]');
    for (var i = 0; i < all.length; i++) {
      var e = all[i];
      if (e.hidden) continue;
      try { var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue; var r = e.getBoundingClientRect(); if (r.width > 120 && r.height > 120) open = e; } catch (x) {}
    }
    return open || v.querySelector('.vs-talk') || v;
  }
  function readAloud() {
    var box = activeBox();
    var txt = box ? String(box.innerText || box.textContent || '') : '';
    txt = txt.replace(/\s+/g, ' ').trim();
    if (!txt) { tell('지금 화면에는 읽어 드릴 글이 없어요.'); return; }
    if (txt.length > 360) txt = txt.slice(0, 360) + '…';
    sayBub('화면 글을 읽어 드릴게요. ' + txt);
    speakNow('화면 글을 읽어 드릴게요. ' + txt);
  }

  /* ── 빠진 칸 점검 (#103403) ──────────────────────────────────────────── */
  function checkMissing() {
    var box = activeBox();
    if (!box) { tell('지금 화면에서 점검할 서류를 찾지 못했어요. 문서를 먼저 열어 주세요.'); return; }
    var fs = box.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]), textarea, select');
    var miss = [], n = 0;
    for (var i = 0; i < fs.length; i++) {
      var f = fs[i];
      try {
        var r = f.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) continue;
        if (f.disabled || f.readOnly) continue;
      } catch (e0) { continue; }
      n++;
      if (String(f.value || '').trim()) continue;
      var lab = '';
      try {
        var lb = f.closest('label');
        if (lb) { var sp = lb.querySelector('span,b'); if (sp) lab = sp.textContent; }
        if (!lab) lab = f.getAttribute('aria-label') || f.getAttribute('placeholder') || '';
      } catch (e1) {}
      lab = String(lab || '').replace(/\s+/g, ' ').trim();
      if (lab && lab.length > 16) lab = lab.slice(0, 16);
      if (lab && miss.indexOf(lab) < 0) miss.push(lab);
    }
    if (!n) { tell('지금 화면에서 점검할 입력칸을 찾지 못했어요. 서류를 연 뒤 다시 물어봐 주세요.'); return; }
    if (!miss.length) { tell('지금 화면에 비어 있는 칸은 없어요. 빠진 것 없이 다 채워져 있어요.'); return; }
    tell(miss.slice(0, 6).join(', ') + ' 부분이 빠진 것 같아요! 그 부분을 체크해 주세요.');
  }

  /* ── 명령 해석 ───────────────────────────────────────────────────────── */
  function roomCmd(raw) {
    if (!vsRoom()) return null;
    var s = norm(fixStt(raw));
    if (!s) return null;

    /* ① 읽어 줘 */
    if (/(읽어|낭독|소리로읽)/.test(s) && /(글로|글|이거|화면|내용|문서|카드|결과|뭐라고|뭐라|적혀|써있|읽어)/.test(s)) { readAloud(); return true; }

    /* ② 빠진 거 없어? */
    if (/(빠진거|빠진것|빠진부분|빠졌|빠뜨|누락|빈칸|비어있|비었|제대로됐|다채웠|다썼)/.test(s) && !/(크게|지워|닫아)/.test(s)) {
      if (/(없|있|확인|체크|봐|줘|됐|썼|채웠|빠|물어)/.test(s)) { checkMissing(); return true; }
    }

    /* ③ 4채널은 명시했을 때만 */
    if (/(4채널|사채널|네채널|4분할|사분할|여러개띄워|여러개보여|여러개열어|채널네개|네개띄워|4개띄워)/.test(s)
      && !/(빼고|말고|만남겨|만보여|만켜)/.test(s)) {
      try { if (window.rkSplit && window.rkSplit.ch4) window.rkSplit.ch4(); } catch (e) {}
      tell('네, 4채널로 펼쳐 드릴게요.');
      return true;
    }

    var app = targetApp(s);
    var verbOnly = /(빼고|말고|제외하고|만남겨|만남기|만보여|만실행|만켜|만열어|만틀어|만띄워|하나만|이것만|요것만|이거만|요거만|그것만|그거만|저거만|따로|단독)/.test(s);
    var bigW = /(크게|확대|전체화면|풀스크린|꽉채|꽉차|꽉찬|화면꽉|전면|한화면|일화면|1화면|커지게|키워)/.test(s);
    var openW = /(보여|켜|열어|띄워|틀어|실행|볼래|보자|하자|남겨|꺼내)/.test(s);
    var clearAll = /(싹|모두|전부|다)(지워|지워줘|지워버려|닫아|닫아줘|꺼|꺼줘|치워|치워줘|없애|빼)|(화면|창|이것들|요것들|전부|싹)(다|싹|모두|전부)?(지워|닫아|꺼|치워)|둘만(얘기|이야기|대화)|우리둘만|그만볼래/;

    /* ④ 특정 화면 지정: "OO 빼고 다 지워 / OO만 남겨 / OO 크게" */
    if (app && (verbOnly || bigW)) {
      var mode = bigW ? (/전체화면|풀스크린|꽉채|꽉차|꽉찬|화면꽉/.test(s) ? 'full' : 'solo') : 'one';
      onlyScreen(app, mode);
      if (mode === 'full') tell(NAMES[app] + '만 크게 — 전체화면으로 펼쳐 드릴게요.');
      else if (mode === 'solo') tell(NAMES[app] + '만 크게 펼쳐 드릴게요.');
      else tell(NAMES[app] + '만 남기고 나머지는 닫았어요.');
      return true;
    }

    /* ⑤ 대상 없는 전체 지움 — 싹 지워 → 둘만 얘기(2분할) */
    if (clearAll && !app) {
      backToTwoRoom();
      tell('네, 다 지우고 우리 둘만 얘기해요.');
      return true;
    }
    /* "딴 거 다 치워 / 나머지 다 꺼" → 지금 보고 있는 화면 하나만 남긴다 */
    if (/(딴거|다른거|나머지|나머지들|요거빼고|이거빼고)(다|모두|전부)?(치워|꺼|닫아|지워|빼)/.test(s)) {
      var fo = document.querySelector('#vs-wall > .vs-tv.rk-focus:not(.rk-extra):not([data-app="main"])');
      var keep = fo ? fo.getAttribute('data-app') : (contentApps().slice(-1)[0] || '');
      if (keep) { onlyScreen(keep, 'one'); tell(NAMES[keep] || keep + ' 화면만 남겼어요.'); }
      else { backToTwoRoom(); tell('다 지우고 우리 둘만 얘기해요.'); }
      return true;
    }

    /* ⑥ 대상 없는 크게/전체화면 — 지금 보고 있는 화면 */
    if (bigW && !app && !/(글씨|소리|목소리|볼륨)/.test(s)) {
      var fo2 = document.querySelector('#vs-wall > .vs-tv.rk-focus:not(.rk-extra):not([data-app="main"])');
      var tgt = fo2 ? fo2.getAttribute('data-app') : (contentApps().slice(-1)[0] || '');
      if (tgt) {
        var full = /전체화면|풀스크린|꽉채|꽉차|꽉찬|화면꽉/.test(s) || bigW && /(전체|풀|꽉)/.test(s);
        var alreadySolo = (st().solo === tgt);
        onlyScreen(tgt, (full || alreadySolo) ? 'full' : 'solo');
        tell((NAMES[tgt] || '화면') + (full || alreadySolo ? ' 전체화면으로 펼쳐 드릴게요.' : ' 크게 펼쳐 드릴게요.'));
        return true;
      }
    }

    /* ⑦ 화면 1개 요청 (보여 줘/켜 줘/열어 줘…) — 4채널 자동 전환 금지, 그 칸 하나만 위에(3분할) */
    if (app && openW && !/(4채널|사채널|네채널|4분할)/.test(s)) {
      onlyScreen(app, 'one');
      tell(NAMES[app] + ' 화면을 위에 한 칸으로 펼쳐 드릴게요.');
      return true;
    }

    /* ⑧ 글씨 키우기 — 1화면 확대 안내 */
    if (/(글씨|글자).*(키워|크게|커)|안보여.*크게|글씨작/.test(s)) {
      var fo3 = document.querySelector('#vs-wall > .vs-tv.rk-focus:not(.rk-extra):not([data-app="main"])');
      var tgt3 = fo3 ? fo3.getAttribute('data-app') : (contentApps().slice(-1)[0] || '');
      if (tgt3) { onlyScreen(tgt3, 'solo'); tell('글씨가 잘 보이게 화면을 크게 펼쳐 드릴게요.'); return true; }
    }
    return null;
  }

  /* ── rkSmartCmd 앞에 끼우기 ──────────────────────────────────────────── */
  function wrap() {
    var f = window.rkSmartCmd;
    if (typeof f !== 'function' || f.__rkRoom678) return;
    var w = function (raw, from) {
      try { var r = roomCmd(raw); if (r === true) return true; } catch (e) {}
      return f.apply(this, arguments);
    };
    w.__rkRoom678 = 1;
    window.rkSmartCmd = w;
  }
  wrap();
  setInterval(wrap, 700);

  /* ── 권한이 꺼져 막힐 때 — 레키가 말로 안내 (#103243) ─────────────────── */
  var PERM = {
    cam: '카메라 권한이 꺼져 있어서 화면이 안 열려요! 오른쪽 위 메뉴에서 카메라를 허용하시거나, 화면의 폰 카메라 버튼을 눌러 주세요.',
    mic: '마이크 권한이 꺼져 있어요! 아래 글 입력칸이나 메뉴에서 마이크를 허용해 주세요.',
    geo: '위치 권한이 꺼져 있어서 현재 위치를 못 가져오고 있어요! 브라우저에서 위치 권한을 허용해 주세요.'
  };
  function permTell(kind) {
    var now = Date.now();
    PERM._t = PERM._t || {};
    var last = PERM._t[kind] || 0;
    if (now - last < 8000) return;          /* 같은 안내가 8초 안에 겹쳐 나가지 않게 */
    PERM._t[kind] = now;
    var tx = PERM[kind];
    if (!vsRoom()) { try { if (window.setToast) window.setToast(tx); } catch (e) {} }
    tell(tx);
  }
  try {
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      var g0 = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = function (c) {
        return g0(c).catch(function (err) {
          try {
            var nm = (err && (err.name || '')) || '';
            if (/NotAllowed|Permission/i.test(nm)) {
              var wantAudio = !!(c && c.audio), wantVideo = !!(c && c.video);
              if (wantVideo) permTell('cam');
              else if (wantAudio) permTell('mic');
            }
          } catch (e0) {}
          throw err;
        });
      };
    }
  } catch (eG) {}
  try {
    if (navigator.geolocation && navigator.geolocation.getCurrentPosition) {
      var g1 = navigator.geolocation.getCurrentPosition.bind(navigator.geolocation);
      navigator.geolocation.getCurrentPosition = function (ok, no, o) {
        return g1(ok, function (err) {
          try { if (err && (err.code === 1 || err.PERMISSION_DENIED === 1)) permTell('geo'); } catch (e0) {}
          if (typeof no === 'function') no(err);
        }, o);
      };
    }
  } catch (eG2) {}

  /* ── 현장 카메라 칸: 권한이 꺼져도 [폰 카메라로 바로 찍기] (#103224) ────── */
  var CSS = '.rkl-camfile{margin:6px 0 0;padding:0;display:none}'
    + '.rkl-camfile.on{display:block}'
    + '.rkl-camfile label{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;width:100%;min-height:54px;padding:8px 10px;border-radius:14px;background:linear-gradient(160deg,#38BDF8,#0284C7);color:#fff;font-size:14px;font-weight:800;box-shadow:0 8px 18px rgba(2,132,199,.32);cursor:pointer;text-align:center}'
    + '.rkl-camfile input{position:absolute;width:1px;height:1px;opacity:0;pointer-events:none}'
    + '.rkl-camfile small{display:block;margin-top:4px;font-size:10.5px;font-weight:700;color:#2B6E9C;text-align:center}';
  function addCss() {
    if ($('rkl-room-css')) return;
    var stl = document.createElement('style'); stl.id = 'rkl-room-css'; stl.textContent = CSS;
    (document.head || document.documentElement).appendChild(stl);
  }
  function camFallback() {
    var res = $('vt-cam-res'), retry = $('vt-cam-retry');
    if (!res) return;
    var pane = res.closest ? res.closest('.vs-tv') : null;
    if (!pane) return;
    var wrapEl = pane.querySelector('.rkl-camfile');
    var need = (!res.hidden && /권한|허용|열지 못|안 나옵/.test(res.textContent || '')) || (retry && !retry.hidden);
    if (!wrapEl) {
      if (!need) return;
      wrapEl = document.createElement('div');
      wrapEl.className = 'rkl-camfile on';
      wrapEl.innerHTML = '<label><input type="file" accept="image/*" capture="environment" aria-label="폰 카메라로 바로 찍기"><span>폰 카메라로 바로 찍기</span></label>'
        + '<small>권한이 꺼져 있어도 이 단추를 누르면 폰 기본 카메라가 바로 열립니다.</small>';
      var inp = wrapEl.querySelector('input');
      inp.addEventListener('change', function () {
        try {
          if (!inp.files || !inp.files.length) return;
          var f = $('vt-file');
          if (f) {
            try { var dt = new DataTransfer(); for (var i = 0; i < inp.files.length; i++) dt.items.add(inp.files[i]); f.files = dt.files; } catch (e0) {}
            if (window.rkVtOnFile) window.rkVtOnFile(f);
            else f.dispatchEvent(new Event('change', { bubbles: true }));
          }
        } catch (e) {}
      });
      try { res.parentNode.insertBefore(wrapEl, res.nextSibling); } catch (e1) { pane.appendChild(wrapEl); }
    }
    wrapEl.classList.toggle('on', !!need);
  }
  addCss();
  setInterval(camFallback, 800);
  try {
    var mo = new MutationObserver(function () { camFallback(); });
    var watch = setInterval(function () {
      var r = $('vt-cam-res');
      if (r && !r.__rklObs) { r.__rklObs = 1; try { mo.observe(r, { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true }); } catch (e) {} }
    }, 900);
    setTimeout(function () { clearInterval(watch); }, 60000);
  } catch (eMO) {}

  window.rkRoom678 = { read: readAloud, missing: checkMissing, only: onlyScreen, clear: backToTwoRoom, target: targetApp };
})();
