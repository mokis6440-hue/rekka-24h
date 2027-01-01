/* ══════════════════════════════════════════════════════════════════════════════
   rk-v849.js — v849 로컬 미리보기 (커밋·푸시·서버 배포 금지 · worker.js 무수정 · v848/v847 무회귀)
     [1] 실시간 날씨·시간대 자동 연동 경량 하늘 배경 #rk849Sky (0MB · CSS/SVG 만 · transform/opacity 애니)
         6모드 clear · cloudy · rain · snow · sunset(17~19) · night(19~05 · 별하늘 + 가끔 유성)
         · 앱 기상 데이터(__rekkiWeatherState → __rekkiWeather → __talkDaily → #dailyStage → __talkBgFx → #talkWx)
         · 상단 «일몰 · 만조» 정보 줄(.rk831Info) 1줄 자동 맞춤(fitInfo)
     [2] 말 모드(연속 음성) — 최신 질문·답변 1세트만 크고 또렷하게 + [기록] 유리 버튼 → 전체 대화 내역 스크롤 시트(LIFO)
     [3] 공지사항 TV(#reelWrap) — 영상 우상단 작은 스피커 아이콘 1개 · 터치 시 슬림 세로 볼륨 막대 · 3초 미조작 자동 접힘
     [4] 톡방 고객(나) 메시지의 사진 이미지만 제거 · 글 말풍선 유지 (레키 카드·공지 사진 무수정)
     [5] 말 모드(듣는 중) — 얼굴은 v848 그대로 보라 ㅇ 유지 · 이름 글씨만 «이든» → «레키» 통일
         · 상단 헤더 [↻] 새로고침 — 폰 폭에서 깔끔한 원형 아이콘 버튼(CSS)
     [6] 홈 — 4/9 아래 옛 4알약 버튼 줄(전화하기·레키 상담·표준요금·가입하기) 완전 숨김
         · 3칸 바 가운데 «1599-4984» 여백 · «공지사항 TV» 제목 15~16px 보정 (CSS)
         · 카드 날씨 칩 옆 «*» 장식 조각 정리
   검증용 API: window.__rk849.state() · setHour(h|null) · skyMode() · histOpen() · histClose()
               · tvVolOpen(on) · tvVolState() · tick()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk849) return;
  var V = '849';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function stop(e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function log(k, v) { try { (window.__rk849_log = window.__rk849_log || {})[k] = v; } catch (e) {} }
  function svg(inner, sw) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }

  var IC = {
    speaker: svg('<path d="M4 9.4h3.2l4.3-3.6v12.4L7.2 14.6H4z"/><path d="M15.2 9a4.2 4.2 0 0 1 0 6"/><path d="M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/>'),
    speakerX: svg('<path d="M4 9.4h3.2l4.3-3.6v12.4L7.2 14.6H4z"/><path d="m15.6 9.6 4.6 4.8M20.2 9.6l-4.6 4.8"/>'),
    mute: svg('<path d="M4 9.4h3.2l4.3-3.6v12.4L7.2 14.6H4z"/><path d="m15.6 9.6 4.6 4.8M20.2 9.6l-4.6 4.8"/>'),
    list: svg('<path d="M8.2 6.6h12M8.2 12h12M8.2 17.4h12"/><path d="M3.8 6.6h.1M3.8 12h.1M3.8 17.4h.1"/>', 2.4)
  };

  var S = {
    hour: null,
    sky: { mode: '', dark: null, wk: '', hour: -1 },
    live: '', lu: null, la: null,
    hist: { open: false, sig: '', n: 0 },
    tv: { open: false, hideT: 0, drag: false, pct: 100, eff: 100, muted: false },
    tvvh: 0,
    btnTop: -1,
    infoFs: 0,
    photoRows: 0
  };

  function setAttr(k, v) {
    var h = document.documentElement;
    if (h.getAttribute(k) !== v) { try { h.setAttribute(k, v); } catch (e) {} }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [1] 경량 하늘 배경 — 날씨·시간대 자동 6모드
     ══════════════════════════════════════════════════════════════════════════ */
  function prng(seed) {
    var s = seed >>> 0;
    return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  }

  function buildSky() {
    var pane = id('chatPane'); if (!pane) return null;
    var el = id('rk849Sky');
    if (el && el.parentNode === pane) return el;
    if (!el) {
      el = document.createElement('div');
      el.id = 'rk849Sky'; el.className = 'rk849-sky';
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('data-sky', 'clear'); el.setAttribute('data-dark', '0');
      var rnd = prng(849), h = '', i;
      h += '<i class="rk849-sky-grad"></i><i class="rk849-sky-sun"></i><i class="rk849-sky-moon"></i>';
      /* 별 26개 — 밤에만 반짝 */
      h += '<div class="rk849-sky-stars">';
      for (i = 0; i < 26; i++) {
        var sx = Math.round(4 + rnd() * 92), sy = Math.round(4 + rnd() * 78);
        var ss = (Math.round((1.4 + rnd() * 1.8) * 10) / 10);
        var sd = (2.4 + rnd() * 3.2).toFixed(2), sdl = (-rnd() * 4).toFixed(2);
        h += '<i style="--x:' + sx + '%;--y:' + sy + '%;--s:' + ss + 'px;--d:' + sd + 's;--dl:' + sdl + 's"></i>';
      }
      h += '</div>';
      /* 가끔 스치는 유성 2개 */
      h += '<i class="rk849-meteor m1" style="--x:66%;--y:8%;--w:92px;--d:19s;--dl:3s"></i>';
      h += '<i class="rk849-meteor m2" style="--x:82%;--y:20%;--w:72px;--d:27s;--dl:12s"></i>';
      /* 구름층 5개 — 천천히 흐름 */
      h += '<div class="rk849-sky-clouds"><i class="rk849-cloud c1"></i><i class="rk849-cloud c2"></i><i class="rk849-cloud c3"></i><i class="rk849-cloud c4"></i><i class="rk849-cloud c5"></i></div>';
      /* 멀리 지나가는 비행기 + 비행운 */
      h += '<div class="rk849-sky-plane" id="rk849SkyPlane"><i class="rk849-contrail"></i><i class="rk849-plane-body"></i></div>';
      /* 빗줄기 18개 */
      h += '<div class="rk849-sky-rain">';
      for (i = 0; i < 18; i++) {
        var rx = Math.round(2 + rnd() * 96), rh = Math.round(12 + rnd() * 12);
        var rd = (0.85 + rnd() * 0.5).toFixed(2), rdl = (-rnd() * 1.4).toFixed(2), ro = (0.55 + rnd() * 0.35).toFixed(2);
        h += '<i style="--x:' + rx + '%;--h:' + rh + 'px;--d:' + rd + 's;--dl:' + rdl + 's;--o:' + ro + '"></i>';
      }
      h += '</div>';
      /* 눈송이 18개 */
      h += '<div class="rk849-sky-snow">';
      for (i = 0; i < 18; i++) {
        var nx = Math.round(2 + rnd() * 96), ns = Math.round(4 + rnd() * 4);
        var nd = (6.5 + rnd() * 4.5).toFixed(2), ndl = (-rnd() * 8).toFixed(2), no = (0.6 + rnd() * 0.35).toFixed(2);
        h += '<i style="--x:' + nx + '%;--s:' + ns + 'px;--d:' + nd + 's;--dl:' + ndl + 's;--o:' + no + '"></i>';
      }
      h += '</div>';
      h += '<i class="rk849-sky-veil"></i>';
      el.innerHTML = h;
    }
    /* 첫 자식 — 기존 날씨 레이어(#talkWx · z0)보다 아래, 말풍선(.tr-bubbles z1)보다 아래 */
    var wx = id('talkWx');
    if (wx && wx.parentNode === pane) pane.insertBefore(el, wx);
    else pane.insertBefore(el, pane.firstChild);
    log('SkyBuilt', { at: now(), n: el.children.length });
    return el;
  }

  function codeKind(c) {
    c = Number(c);
    if (!isFinite(c)) return '';
    if (c === 0 || c === 1) return 'clear';
    if (c === 2) return 'partly';
    if (c === 3) return 'cloudy';
    if (c === 45 || c === 48) return 'cloudy';
    if ((c >= 51 && c <= 67) || (c >= 80 && c <= 82)) return 'rain';
    if ((c >= 71 && c <= 77) || (c >= 85 && c <= 86)) return 'snow';
    return '';
  }

  function wxKind() {
    var k = '';
    try {
      var st = window.__rekkiWeatherState;
      if (st && st.kind && st.source && st.source !== 'default') k = st.kind;
    } catch (e0) {}
    if (!k) {
      try {
        var rw = window.__rekkiWeather;
        if (typeof rw === 'string') k = rw;
        else if (rw && typeof rw === 'object') k = rw.kind || rw.weather || rw.fx || '';
      } catch (e1) {}
    }
    if (!k) { try { if (window.__talkDaily && window.__talkDaily.weather) k = window.__talkDaily.weather; } catch (e2) {} }
    if (!k) { try { var ds = id('dailyStage'); if (ds) k = ds.getAttribute('data-weather') || ''; } catch (e3) {} }
    if (!k) {
      try {
        var bx = window.__talkBgFx;
        if (bx) {
          if (bx.fx === 'rain' || bx.fx === 'snow') k = bx.fx;
          else if (bx.code != null) k = codeKind(bx.code);
        }
      } catch (e4) {}
    }
    if (!k) { try { var tw = id('talkWx'); if (tw) { var fx = tw.getAttribute('data-fx'); if (fx === 'rain' || fx === 'snow') k = fx; } } catch (e5) {} }
    k = String(k || '').toLowerCase();
    if (/sun|clear|맑/.test(k)) return 'clear';
    if (/partly|구름조금/.test(k)) return 'partly';
    if (/cloud|흐|overcast|fog|안개|mist|haze/.test(k)) return 'cloudy';
    if (/rain|비|shower|storm|thunder/.test(k)) return 'rain';
    if (/snow|눈|sleet/.test(k)) return 'snow';
    if (/wind|바람/.test(k)) return 'cloudy';
    return '';
  }

  function hourNow() {
    if (S.hour != null) return S.hour;
    var d = new Date();
    return Math.round((d.getHours() + d.getMinutes() / 60) * 100) / 100;
  }

  function decideSky() {
    var h = hourNow(), wk = wxKind();
    var night = (h >= 19 || h < 5), sunset = (h >= 17 && h < 19);
    var mode;
    if (wk === 'rain') mode = 'rain';
    else if (wk === 'snow') mode = 'snow';
    else if (wk === 'cloudy') mode = 'cloudy';
    else if (night) mode = 'night';
    else if (sunset) mode = 'sunset';
    else mode = 'clear';
    var dark = (mode === 'rain' || mode === 'snow' || mode === 'cloudy') && night;
    return { mode: mode, dark: dark, hour: h, wk: wk || 'clear', night: night, sunset: sunset };
  }

  function skyTick() {
    var pane = id('chatPane'); if (!pane) return;
    var el = buildSky(); if (!el) return;
    var d = decideSky();
    if (S.sky.mode !== d.mode || S.sky.dark !== d.dark || S.sky.wk !== d.wk || S.sky.hour !== d.hour) {
      S.sky = d;
      setAttr('data-rk849-sky', d.mode);
      el.setAttribute('data-sky', d.mode);
      el.setAttribute('data-dark', d.dark ? '1' : '0');
      log('Sky', { mode: d.mode, dark: d.dark, hour: d.hour, wk: d.wk, at: now() });
    }
  }

  /* 상단 «일몰 · 만조» 정보 줄 — 2줄로 꺾이지 않게 1줄 자동 맞춤 */
  function fitInfo() {
    var el = id('rk831Info'); if (!el || el.hidden) return;
    if (!el.getClientRects || el.getClientRects().length === 0) return;
    var base = 9.5, fs = base;
    el.style.setProperty('font-size', base + 'px', 'important');
    var sw = el.scrollWidth, cw = el.clientWidth, g = 0;
    while (sw > cw + 1 && fs > 6.8 && g++ < 14) {
      fs = Math.round((fs - 0.3) * 10) / 10;
      el.style.setProperty('font-size', fs + 'px', 'important');
      sw = el.scrollWidth; cw = el.clientWidth;
    }
    if (S.infoFs !== fs) { S.infoFs = fs; log('InfoFit', { fs: fs, sw: sw, cw: cw, at: now() }); }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [2] 말 모드(연속 음성) — 최신 질문·답변 1세트만 + [기록] → 전체 기록 시트
     ══════════════════════════════════════════════════════════════════════════ */
  function isLive() {
    var st = talkState();
    if (st.continuous || st.rec) return true;
    return document.documentElement.getAttribute('data-rk848-call') === '1';
  }

  function latestTick() {
    var box = id('bubbles'); if (!box) return;
    var live = isLive();
    var want = live ? '1' : '0';
    setAttr('data-rk849-live', want);
    if (S.live !== want) { S.live = want; log('Live', { on: live, at: now() }); }
    if (!live) {
      if (S.lu) { S.lu.classList.remove('rk849-lu'); S.lu = null; }
      if (S.la) { S.la.classList.remove('rk849-la'); S.la = null; }
      return;
    }
    /* 최신 «질문» = 글 말풍선이 있는 마지막 user 행 (사진 전용 행 제외) */
    var us = qa(':scope > .tr-msg.user', box), lu = null, i;
    for (i = us.length - 1; i >= 0; i--) {
      if (us[i].classList.contains('rk848-photo')) continue;
      if (q(':scope > .tr-bub:not(.tr-bub-photo)', us[i])) { lu = us[i]; break; }
    }
    var as = qa(':scope > .tr-msg.ai', box), la = as.length ? as[as.length - 1] : null;
    if (S.lu !== lu) { if (S.lu) S.lu.classList.remove('rk849-lu'); if (lu) lu.classList.add('rk849-lu'); S.lu = lu; }
    if (S.la !== la) { if (S.la) S.la.classList.remove('rk849-la'); if (la) la.classList.add('rk849-la'); S.la = la; }
  }

  /* [4] 고객(나) 사진 이미지만 제거 — user 행 전용(레키 카드·공지 사진 무수정) */
  function photoTick() {
    var box = id('bubbles'); if (!box) return;
    var us = qa(':scope > .tr-msg.user', box), i;
    for (i = 0; i < us.length; i++) {
      var row = us[i];
      var ph = q(':scope > .tr-bub.tr-bub-photo', row);
      if (!ph) continue;
      if (!row.classList.contains('rk849-nophoto')) { row.classList.add('rk849-nophoto'); S.photoRows++; log('PhotoRemoved', { n: S.photoRows, at: now() }); }
      var others = qa(':scope > .tr-bub:not(.tr-bub-photo)', row);
      if (!others.length) { if (!row.classList.contains('rk849-photorow')) row.classList.add('rk849-photorow'); }
      else if (row.classList.contains('rk849-photorow')) row.classList.remove('rk849-photorow');
    }
  }

  function ensureHistBtn() {
    var pane = id('chatPane'); if (!pane) return null;
    var b = id('rk849HistBtn');
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.id = 'rk849HistBtn'; b.className = 'rk849-histbtn';
      b.setAttribute('aria-label', '대화 기록 모아보기 — 전체 대화 내역');
      b.innerHTML = IC.list + '<span>기록</span>';
      b.addEventListener('click', function (e) { stop(e); histOpen(); });
    }
    if (b.parentNode !== pane) pane.appendChild(b);
    var c = id('rk848Call');
    if (c) {
      var pr = pane.getBoundingClientRect(), cr = c.getBoundingClientRect();
      var top = Math.round(cr.bottom - pr.top + 6);
      if (!isFinite(top) || top < 4) top = 6;
      if (S.btnTop !== top) { S.btnTop = top; b.style.setProperty('top', top + 'px'); }
    }
    return b;
  }

  function ensureHistSheet() {
    var d = id('rk849HistSheet');
    if (d) return d;
    d = document.createElement('div');
    d.id = 'rk849HistSheet'; d.className = 'rk849-hist';
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '대화 기록 모아보기 — 전체 대화 내역');
    d.innerHTML = ''
      + '<div class="rk849-hist-card">'
      +   '<div class="rk849-hist-hd"><b class="rk849-hist-title">대화 기록</b><span class="rk849-hist-n" id="rk849HistN">0개</span>'
      +     '<button type="button" class="rk849-hist-x" id="rk849HistX" aria-label="대화 기록 닫기">✕</button></div>'
      +   '<div class="rk849-hist-list" id="rk849HistList" tabindex="0"></div>'
      +   '<div class="rk849-hist-ft"><button type="button" class="rk849-hist-close" id="rk849HistClose">닫기</button></div>'
      + '</div>';
    (document.body || document.documentElement).appendChild(d);
    var x = id('rk849HistX'), cl = id('rk849HistClose');
    if (x) x.addEventListener('click', function (e) { stop(e); histClose(); });
    if (cl) cl.addEventListener('click', function (e) { stop(e); histClose(); });
    return d;
  }

  function histRender() {
    var list = id('rk849HistList'), box = id('bubbles');
    if (!list || !box) return;
    var rows = qa(':scope > .tr-msg', box);
    var txtLen = (box.textContent || '').length;
    var sig = rows.length + '|' + txtLen;
    if (sig === S.hist.sig) return;
    var first = !S.hist.sig;
    var atBottom = (list.scrollHeight - list.scrollTop - list.clientHeight) < 28;
    var st0 = list.scrollTop;
    S.hist.sig = sig;
    var frag = document.createDocumentFragment(), n = 0, i, k;
    for (i = 0; i < rows.length; i++) {
      var r = rows[i];
      if (r.classList.contains('rk849-photorow')) continue;
      /* 고객(나) 사진 행은 기록에서 뺀다(글 말풍선만 남김) — 레키 사진 카드는 사진만 빼고 글을 남긴다 */
      if (r.classList.contains('user') && q(':scope > .tr-bub.tr-bub-photo', r) && !q(':scope > .tr-bub:not(.tr-bub-photo)', r)) continue;
      var c = r.cloneNode(true);
      c.classList.remove('rk849-lu', 'rk849-la', 'rk849-photorow', 'rk849-nophoto', 'pending');
      var ids = c.querySelectorAll('[id]');
      for (k = 0; k < ids.length; k++) { try { ids[k].removeAttribute('id'); } catch (e0) {} }
      var strip = c.querySelectorAll('.rk848-eav, .rk842-avring, .tr-bub-eq, .tr-bub-img');
      for (k = 0; k < strip.length; k++) { try { strip[k].parentNode.removeChild(strip[k]); } catch (e1) {} }
      var avs = c.querySelectorAll('.tr-av');
      for (k = 0; k < avs.length; k++) { try { avs[k].parentNode.removeChild(avs[k]); } catch (e2) {} }
      var phs = c.querySelectorAll('.tr-bub-photo');
      for (k = 0; k < phs.length; k++) { try { phs[k].classList.remove('tr-bub-photo'); } catch (e3) {} }
      if (c.classList.contains('ai')) {
        var av = document.createElement('img');
        av.className = 'tr-av rk849-hist-av'; av.src = 'assets/rekki-mascot/rekki_hair_official.webp'; av.alt = ''; av.setAttribute('aria-hidden', 'true');
        c.insertBefore(av, c.firstChild);
      }
      frag.appendChild(c); n++;
    }
    list.innerHTML = '';
    list.appendChild(frag);
    var nn = id('rk849HistN'); if (nn) nn.textContent = n + '개';
    S.hist.n = n;
    if (first || atBottom) list.scrollTop = list.scrollHeight;
    else list.scrollTop = st0;
    log('HistRender', { n: n, at: now() });
  }

  function histOpen() {
    if (S.hist.open) return true;
    var d = ensureHistSheet();
    if (!d) return false;
    S.hist.open = true; S.hist.sig = ''; S.hist.n = 0;
    d.classList.add('is-on');
    setAttr('data-rk849-hist', '1');
    histRender();
    try { window.rkHistPushFn && window.rkHistPushFn('rk849-hist', function () { histClose(); }); } catch (e0) {}
    log('HistOpen', { at: now() });
    return true;
  }

  function histClose() {
    var d = id('rk849HistSheet');
    if (!S.hist.open && (!d || !d.classList.contains('is-on'))) return false;
    S.hist.open = false;
    if (d) d.classList.remove('is-on');
    setAttr('data-rk849-hist', '0');
    try { window.rkHistWithdraw && window.rkHistWithdraw('rk849-hist'); } catch (e0) {}
    log('HistClose', { at: now() });
    return true;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [3] 공지사항 TV — 작은 스피커 아이콘 1개 · 터치 시 슬림 세로 볼륨 막대 · 3초 자동 접힘
     ══════════════════════════════════════════════════════════════════════════ */
  var TVV_HIDE_MS = 3000;

  function tvVolNow() {
    try {
      var vs = window.__talkVolState;
      if (vs && typeof vs.eff === 'number' && typeof vs.pct === 'number') return { pct: vs.pct, eff: vs.eff, muted: !!vs.muted };
    } catch (e0) {}
    try {
      var v = window.__talkVol;
      if (v && typeof v.pct === 'number' && !v.action) return { pct: v.pct, eff: v.muted ? 0 : v.pct, muted: !!v.muted };
    } catch (e1) {}
    var st = talkState();
    var p = Math.round((typeof st.vol === 'number' ? st.vol : 1) * 100);
    return { pct: p, eff: st.muted ? 0 : p, muted: !!st.muted };
  }

  function ensureTvVol() {
    var wrap = id('reelWrap'); if (!wrap) return null;
    var d = id('rk849TvVol');
    if (d && d.parentNode === wrap) return d;
    if (!d) {
      d = document.createElement('div');
      d.id = 'rk849TvVol'; d.className = 'rk849-tvvol';
      d.innerHTML = ''
        + '<button type="button" class="rk849-tvv-btn" id="rk849TvVolBtn" aria-label="공지사항 TV 소리 — 톡 하면 볼륨 막대" aria-expanded="false" aria-controls="rk849TvVolPop">' + IC.speaker + '</button>'
        + '<div class="rk849-tvv-pop" id="rk849TvVolPop" role="group" aria-label="공지사항 TV 볼륨">'
        +   '<div class="rk849-tvv-track" id="rk849TvVolTrack" role="slider" aria-valuemin="0" aria-valuemax="100" aria-valuenow="100" aria-label="공지사항 TV 볼륨 — 위아래로 밀어 조절" tabindex="0">'
        +     '<i class="rk849-tvv-fill" id="rk849TvVolFill"></i><b class="rk849-tvv-knob" id="rk849TvVolKnob"></b></div>'
        +   '<button type="button" class="rk849-tvv-mute" id="rk849TvVolMute" aria-label="음소거" aria-pressed="false">' + IC.mute + '</button>'
        + '</div>';
      wrap.appendChild(d);
      var btn = q('#rk849TvVolBtn', d), trk = q('#rk849TvVolTrack', d), mute = q('#rk849TvVolMute', d);
      if (btn) btn.addEventListener('click', function (e) { stop(e); tvVolOpen(!S.tv.open); });
      if (mute) mute.addEventListener('click', function (e) {
        stop(e);
        var v = tvVolNow();
        try { if (window.__talk && window.__talk.setMuted) window.__talk.setMuted(!v.muted); } catch (e0) {}
        tvVolPaint(); tvVolPoke();
      });
      if (trk) {
        var fromY = function (cy) {
          var t = id('rk849TvVolTrack'); if (!t) return 0;
          var r = t.getBoundingClientRect();
          return clamp(1 - (cy - r.top) / Math.max(1, r.height), 0, 1);
        };
        var apply = function (cy) {
          try { if (window.__talk && window.__talk.setVol) window.__talk.setVol(fromY(cy)); } catch (e0) {}
          tvVolPaint(); tvVolPoke();
        };
        trk.addEventListener('pointerdown', function (e) { stop(e); S.tv.drag = true; try { trk.setPointerCapture(e.pointerId); } catch (e0) {} apply(e.clientY); });
        trk.addEventListener('pointermove', function (e) { if (!S.tv.drag) return; try { e.preventDefault(); } catch (e0) {} apply(e.clientY); });
        var end = function (e) { if (!S.tv.drag) return; S.tv.drag = false; try { trk.releasePointerCapture(e.pointerId); } catch (e0) {} tvVolPoke(); };
        trk.addEventListener('pointerup', end);
        trk.addEventListener('pointercancel', end);
        trk.addEventListener('keydown', function (e) {
          var st = talkState(), cur = typeof st.vol === 'number' ? st.vol : 1, next = null;
          if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = cur + 0.05;
          else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = cur - 0.05;
          else if (e.key === 'Home') next = 0;
          else if (e.key === 'End') next = 1;
          if (next !== null) { try { e.preventDefault(); } catch (e0) {} try { window.__talk.setVol(next); } catch (e1) {} tvVolPaint(); tvVolPoke(); }
        });
      }
    }
    if (d.parentNode !== wrap) wrap.appendChild(d);
    return d;
  }

  function tvVolPaint() {
    var v = tvVolNow();
    var fill = id('rk849TvVolFill'), knob = id('rk849TvVolKnob'), trk = id('rk849TvVolTrack'), mute = id('rk849TvVolMute'), btn = id('rk849TvVolBtn');
    var f = clamp(v.eff / 100, 0, 1);
    if (trk) trk.setAttribute('aria-valuenow', String(v.eff));
    if (fill) fill.style.height = 'calc((100% - 12px) * ' + f.toFixed(3) + ')';
    if (knob) knob.style.bottom = 'calc(6px + (100% - 12px) * ' + f.toFixed(3) + ' - 4.5px)';
    if (mute) { mute.setAttribute('aria-pressed', v.muted ? 'true' : 'false'); mute.setAttribute('aria-label', v.muted ? '음소거 해제' : '음소거'); }
    if (btn) {
      btn.setAttribute('aria-pressed', v.muted ? 'true' : 'false');
      var lb = v.muted ? '공지사항 TV 음소거됨 — 톡 하면 볼륨 막대' : ('공지사항 TV 소리 ' + v.pct + '% — 톡 하면 볼륨 막대');
      if (btn.getAttribute('aria-label') !== lb) btn.setAttribute('aria-label', lb);
      var ic = v.muted ? IC.speakerX : IC.speaker;
      if (btn.getAttribute('data-muted') !== (v.muted ? '1' : '0')) { btn.setAttribute('data-muted', v.muted ? '1' : '0'); btn.innerHTML = ic; }
    }
    S.tv.pct = v.pct; S.tv.eff = v.eff; S.tv.muted = v.muted;
  }

  function tvVolOpen(on) {
    on = !!on;
    var d = ensureTvVol();
    S.tv.open = on;
    if (d) d.classList.toggle('is-open', on);
    var b = id('rk849TvVolBtn'); if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
    setAttr('data-rk849-tvvol', on ? '1' : '0');
    clearTimeout(S.tv.hideT); S.tv.hideT = 0;
    if (on) S.tv.hideT = setTimeout(function () { S.tv.hideT = 0; if (!S.tv.drag) tvVolOpen(false); }, TVV_HIDE_MS);
    log('TvVolOpen', { open: on, at: now() });
    return on;
  }

  function tvVolPoke() {
    if (!S.tv.open) return;
    clearTimeout(S.tv.hideT); S.tv.hideT = 0;
    S.tv.hideT = setTimeout(function () { S.tv.hideT = 0; if (!S.tv.drag) tvVolOpen(false); }, TVV_HIDE_MS);
  }

  function tvVolTick() {
    var rko = document.documentElement.getAttribute('data-rko') || '';
    if (rko !== 'reel') { if (S.tv.open) tvVolOpen(false); if (S.tv.pct == null) S.tv.pct = 100; return; }
    var d = ensureTvVol(); if (!d) return;
    var wrap = id('reelWrap');
    if (wrap) {
      var hh = Math.round(clamp(wrap.clientHeight - 90, 44, 92));
      if (S.tvvh !== hh) { S.tvvh = hh; d.style.setProperty('--rk849-tvvh', hh + 'px'); }
    }
    tvVolPaint();
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [5] 말 모드(듣는 중) 이름 글씨 통일 — 얼굴은 보라 ㅇ 그대로, 이름만 «레키»
     ══════════════════════════════════════════════════════════════════════════ */
  function fixNames() {
    var nm = id('rk848Name'); if (nm && nm.textContent !== '레키') nm.textContent = '레키';
    var fn = id('rk848FbName'); if (fn && fn.textContent !== '레키') fn.textContent = '레키';
  }
  var _obsNodes = [];
  function watchNames() {
    if (typeof MutationObserver === 'undefined') return;
    var cand = [id('rk848Name'), id('rk848FbName')], i;
    for (i = 0; i < cand.length; i++) {
      var el = cand[i];
      if (!el || _obsNodes.indexOf(el) >= 0) continue;
      _obsNodes.push(el);
      try { (new MutationObserver(function () { fixNames(); })).observe(el, { childList: true, characterData: true, subtree: true }); } catch (e0) {}
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [6] 홈 (실폰 v848 캡처 빨간펜 #180867 · #180908)
         ① 4/9 페이저와 이퀄라이저 사이 옛 4알약 버튼 줄
            («전화하기» «레키 상담» «표준요금» «가입하기») 이 남아 있으면 통째로 숨김
            — 홈 페이저~이퀄라이저 사이 영역에 실제로 그려진 것만 대상
         ② 카드 날씨 칩 옆 «*» «✳» «❄» 장식 조각이 있으면 정리
     ══════════════════════════════════════════════════════════════════════════ */
  var LEGACY_PILL_RE = /^(?:📞\s*)?(?:전화하기|레키\s*상담|표준\s*요금|가입하기|견인\s*[· ]?\s*요금\s*계산기?)$/;
  var ASTRO_RE = /^(?:\*|✳|✳️|❄|❄️|✻|＊|⋆|✦)$/;
  function legacyRowTick() {
    if (window.__rk849GuardPause) return;   /* 검증용 «전» 재현 캡처 때만 잠시 정지 */
    if (document.documentElement.getAttribute('data-rko') !== 'home') return;
    var pf = id('pfStage'); if (!pf) return;
    var pfR = pf.getBoundingClientRect();
    if (pfR.height < 50) return;
    var eq = id('rk840Eq'), inp = id('inputBar');
    var eqR = eq ? eq.getBoundingClientRect() : null;
    var inpR = inp ? inp.getBoundingClientRect() : null;
    var lo = pfR.bottom - 8;
    var hi = eqR ? eqR.top + 6 : (inpR ? inpR.top : pfR.bottom + 180);
    var cands = qa('button, a, [role="button"]');
    for (var i = 0; i < cands.length; i++) {
      var e = cands[i];
      var t = (e.textContent || '').replace(/\s+/g, ' ').trim();
      if (!t || t.length > 14 || !LEGACY_PILL_RE.test(t)) continue;
      if (e.closest && (e.closest('#pfStage') || e.closest('#pfDeck') || e.closest('#bubbles') || e.closest('#inputBar') ||
          e.closest('#rk849HistSheet') || e.closest('#rk816lRoom') || e.closest('#rk848Call') || e.closest('#rk840Eq') ||
          e.closest('#grabber') || e.closest('.tr-dock'))) continue;
      var r = e.getBoundingClientRect();
      if (!(r.height > 6 && r.bottom > lo - 30 && r.top < hi + 30)) continue;
      var n = e, guard = 0;
      while (n && n.parentElement && guard++ < 10) {
        var p = n.parentElement;
        if (p === document.body || p.id === 'appPane' || p.id === 'talkRoot' ||
            (p.classList && (p.classList.contains('tr-view') || p.classList.contains('tr-home') || p.classList.contains('tr-chat')))) break;
        n = p;
      }
      if (!n || n === document.body || n.id === 'pfStage') continue;
      if (n.classList.contains('rk849-legacy-off')) return;
      n.classList.add('rk849-legacy-off');
      try { n.setAttribute('data-rk849-legacy', '1'); } catch (e1) {}
      S.legacy = (S.legacy || 0) + 1;
      log('LegacyRowOff', { n: S.legacy, txt: t, id: n.id || '', cls: String(n.className || '').slice(0, 70) });
      return;
    }
  }
  function chipAstroTick() {
    var chips = qa('#pfStage .tr-pf-chip');
    for (var i = 0; i < chips.length; i++) {
      var kids = chips[i].children;
      for (var k = 0; k < kids.length; k++) {
        var el = kids[k];
        if (el.tagName === 'I' && !el.attributes.length) continue;   /* 상태 점(i) 는 건드리지 않음 */
        var t = (el.textContent || '').trim();
        if (t && t.length <= 3 && ASTRO_RE.test(t) && !el.classList.contains('rk849-astro-off')) {
          el.classList.add('rk849-astro-off');
          log('ChipAstroOff', t);
        }
      }
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     이벤트 훅 · 틱 · 초기화
     ══════════════════════════════════════════════════════════════════════════ */
  function wire() {
    try {
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && S.hist.open) { try { e.preventDefault(); } catch (e0) {} histClose(); }
      }, true);
    } catch (e1) {}
  }

  function tick() {
    try { skyTick(); } catch (e0) { log('TickErr0', String(e0)); }
    try { fitInfo(); } catch (e1) { log('TickErr1', String(e1)); }
    try { latestTick(); } catch (e2) { log('TickErr2', String(e2)); }
    try { photoTick(); } catch (e3) { log('TickErr3', String(e3)); }
    try { ensureHistBtn(); } catch (e4) { log('TickErr4', String(e4)); }
    try { if (S.hist.open) histRender(); } catch (e5) { log('TickErr5', String(e5)); }
    try { tvVolTick(); } catch (e6) { log('TickErr6', String(e6)); }
    try { fixNames(); watchNames(); } catch (e7) { log('TickErr7', String(e7)); }
    try { legacyRowTick(); chipAstroTick(); } catch (e8) { log('TickErr8', String(e8)); }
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
  window.__rk849 = {
    ver: V,
    state: function () {
      var sk = id('rk849Sky');
      return {
        ver: V,
        sky: { mode: S.sky.mode, dark: !!S.sky.dark, hour: S.sky.hour, wk: S.sky.wk, built: !!sk, attr: document.documentElement.getAttribute('data-rk849-sky') },
        live: S.live, hist: { open: S.hist.open, n: S.hist.n },
        tvvol: { open: S.tv.open, pct: S.tv.pct, eff: S.tv.eff, muted: S.tv.muted, h: S.tvvh },
        photoRows: S.photoRows, infoFs: S.infoFs, legacy: S.legacy || 0, log: window.__rk849_log || {}
      };
    },
    setHour: function (h) { S.hour = (h == null || h === '') ? null : Number(h); try { tick(); } catch (e0) {} return S.hour; },
    skyMode: function () { return S.sky.mode; },
    decide: decideSky,
    histOpen: histOpen, histClose: histClose,
    tvVolOpen: tvVolOpen, tvVolState: function () { return { open: S.tv.open, pct: S.tv.pct, eff: S.tv.eff, muted: S.tv.muted }; },
    tick: tick
  };
})();
