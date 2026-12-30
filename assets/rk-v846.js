/* ══════════════════════════════════════════════════════════════════════════════
   rk-v846.js — v846 로컬 미리보기(커밋·푸시·서버 배포 금지 · worker.js 무수정)
     [1] 렉카연대만의 3대 시그니처 (홈)
         ① 살아있는 현장 카드 — 낮(06:00~17:59)/밤(18:00~05:59 · 시스템 다크) 자동 테마
            · 흐르는 다층 실크 물결(#rk840Eq 안 레이어) · 실제 앱 날씨(rain/snow)일 때만 카드 위 빗방울·눈송이
         ② 수동 테마 토글 — 상단 우측 ☀/🌙 (자동 → 낮 → 밤 · localStorage rk846_theme_v1)
         ③ 레키 한마디 미니 상태 칩 — 12자 이내 (위치 · 시간 · 날씨 · 가짜 수치 0)
         ④ 진짜 현장 신호등 띠 — 바로출동요청 경광등 호흡 림(.rk846-beacon)
            · 고속도로·국도 CCTV 카드는 실제 도로 소통 API 값(source 있는 값)이 있을 때만 초록/노랑/빨강
     [2] 공식채널 · 제보영상 (#rkOffSheet) 빨간펜 정리 5건
         · 썸네일 3장을 동작 버튼 아래로 내려 배치 + 하단 글씨 잘림 해소
         · 반복 파란 버튼 → 역할별 색·톤 (제보 로즈 · 댓글 스카이 · 나레이션 틸 · 올리기 바이올렛 · 공지TV 인디고)
         · 댓글 비었을 때 «첫 댓글을 남겨 보세요» 입력칸 바로 위 왼쪽 정렬 · 입력칸 정렬
         · 구형 이모지(📹·💬·📣) → 통일 라인 SVG · [영상 제보] ↔ 댓글 입력칸 역할 구분
     [3] 표준요금 계산서 9개 행 불빛 점 → 신호등 라이브 불빛
         빨강(#ef4444 미입력 · 호흡 pulse) · 주황(#f59e0b 작성 중/열림) · 초록(#10b981 완료 · 정적)
     [4] 만능 카메라 — 좌측 줌 바 삭제 · 위치안내 박스 우측 순수 줌 숫자(탭 순환 ✕ · pointer-events:none)
         1.0× #f8fafc · 1.1~2.9× #38bdf8 · 3.0×+ #fbbf24
     [5] 멀티 모니터 — 좁은 칸 머리줄 2행(제목 풀 글씨 · [고속도로|국도]) · 우측 손잡이 겹침 여백 · 영상 contain
     [6] 유튜브공식채널 다크모드 — 빈 박스 로딩 안내(.rk846-ytload)
   검증용 API: window.__rk846.state() · setTheme(mode) · cycleTheme() · setTraffic(level, source) · themeForHour(h)
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk846) return;
  var V = '846';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function htmlEl() { return document.documentElement; }
  function talk() { try { return window.__talk || null; } catch (e) { return null; } }
  function log(k, v) { try { window['__rk846_' + k] = v; } catch (e) {} }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  function svg(inner, sw) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.8) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var IC = {
    pin: svg('<path d="M12 21s-6.5-5.6-6.5-10.4A6.5 6.5 0 0 1 12 4a6.5 6.5 0 0 1 6.5 6.6C18.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10.5" r="2.2"/>', 2),
    bubble: svg('<path d="M4.4 6.2a2.6 2.6 0 0 1 2.6-2.6h10a2.6 2.6 0 0 1 2.6 2.6v7.6a2.6 2.6 0 0 1-2.6 2.6H10l-4.4 3.6v-3.6h-.6a.6.6 0 0 1-.6-.6z"/>', 1.9),
    chat: svg('<path d="M4.4 6.2a2.6 2.6 0 0 1 2.6-2.6h10a2.6 2.6 0 0 1 2.6 2.6v7.6a2.6 2.6 0 0 1-2.6 2.6H10l-4.4 3.6v-3.6h-.6a.6.6 0 0 1-.6-.6z"/>', 1.9),
    sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12h2.4M19 12h2.4M5.4 5.4l1.7 1.7M16.9 16.9l1.7 1.7M18.6 5.4l-1.7 1.7M7.1 16.9l-1.7 1.7"/>', 2),
    moon: svg('<path d="M19.6 14.2A7.8 7.8 0 0 1 9.8 4.4a7.8 7.8 0 1 0 9.8 9.8Z"/>', 2),
    play: svg('<path d="M8.2 5.4v13.2l10.6-6.6z"/>', 1.9),
    video: svg('<rect x="3.2" y="6.4" width="12.2" height="11.2" rx="2.4"/><path d="m15.4 10.6 5.4-3.2v9.2l-5.4-3.2z"/>', 1.8),
    volume: svg('<path d="M4 9.6h3.2L12 5.6v12.8L7.2 14.4H4z"/><path d="M15.4 9.2a4 4 0 0 1 0 5.6M17.8 6.8a7.2 7.2 0 0 1 0 10.4"/>', 1.8),
    stop: svg('<rect x="6.4" y="6.4" width="11.2" height="11.2" rx="1.8"/>', 1.9),
    send: svg('<path d="M20.4 3.6 3.6 10.4l6.2 2.6 2.6 6.2z"/><path d="M9.8 13 20.4 3.6"/>', 1.8),
    tv: svg('<rect x="3.4" y="5" width="17.2" height="11.6" rx="2.2"/><path d="M8.6 20.2h6.8M12 16.6v3.6"/><path d="m10.4 8.6 3.6 2.2-3.6 2.2z"/>', 1.8)
  };

  var K_MODE = 'rk846_theme_v1';
  var S = {
    ticks: 0, lastTick: 0,
    mode: 'auto', eff: 'day', hour: 0, prefDark: false, toggles: 0,
    say: { text: '', loc: '', hour: 0, w: '', fx: '', eff: 'day', part: '' },
    wx: { fx: '', src: '', n: 0 },
    traffic: { level: '', source: '', at: 0, on: false },
    off: { on: false, sig: '', vidsMoved: 0, svg: 0, emoji: 0, cmEmpty: false },
    dots: { red: 0, amber: 0, green: 0, at: 0 },
    cam: { z: 1, cls: 'is-wide', txt: '1.0×', on: false },
    multi: { tiles: 0, cap2: 0, hpad: 0, sides: 0 },
    yt: { empty: false, hint: false },
    silk: 0, cards: { beacon: 0, cctv: 0 }
  };

  /* ═══════════════════════════════════════════════════════════════════════════
     [1] ①② 테마 — 자동(시간 06:00~17:59 낮 · 18:00~05:59 밤 / 시스템 다크=밤) → 낮 → 밤
     ══════════════════════════════════════════════════════════════════════════ */
  function themeForHour(h) { h = Number(h); return (h >= 6 && h < 18) ? 'day' : 'night'; }
  function prefDark() { try { return !!(window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches); } catch (e) { return false; } }
  function loadMode() {
    var u = '';
    try { var m = String(location.search || '').match(/[?&]rk846theme=(auto|day|night)/); if (m) u = m[1]; } catch (e0) {}
    if (u) return u;
    try { var s = localStorage.getItem(K_MODE); if (s === 'day' || s === 'night' || s === 'auto') return s; } catch (e) {}
    return 'auto';
  }
  function saveMode(m) { try { localStorage.setItem(K_MODE, m); } catch (e) {} }
  function effTheme() {
    if (S.mode === 'day' || S.mode === 'night') return S.mode;
    S.hour = new Date().getHours();
    S.prefDark = prefDark();
    /* v896(101번) — «자동» 은 딥 네이비 밤 테마 대신 한국시간 18:30~06:00 에만 12~15% 소프트 딤(rk101Dim)으로.
       수동 «밤» 고정(S.mode==='night')은 기존 짙은 밤 테마 그대로. */
    return 'day';
  }
  function applyTheme() {
    S.hour = new Date().getHours();
    S.prefDark = prefDark();
    var eff = effTheme();
    if (eff !== S.eff) log('ThemeChange', { from: S.eff, to: eff, mode: S.mode, hour: S.hour, prefDark: S.prefDark, at: now() });
    S.eff = eff;
    var h = htmlEl();
    if (h.getAttribute('data-rk846-theme') !== eff) h.setAttribute('data-rk846-theme', eff);
    if (h.getAttribute('data-rk846-mode') !== S.mode) h.setAttribute('data-rk846-mode', S.mode);
    paintThemeBtn();
  }
  function ensureThemeBtn() {
    var ab = id('trAppbar'); if (!ab) return null;
    var b = id('rk846ThemeBtn');
    if (b) return b;
    b = document.createElement('button');
    b.type = 'button'; b.id = 'rk846ThemeBtn'; b.className = 'rk846-theme-btn';
    b.innerHTML = '<span class="rk846-tb-ic"></span><span class="rk846-tb-tx"></span>';
    b.addEventListener('click', function (e) { try { e.preventDefault(); } catch (e0) {} cycleTheme(); });
    ab.appendChild(b);
    return b;
  }
  function paintThemeBtn() {
    var b = id('rk846ThemeBtn'); if (!b) return;
    var lbl = S.mode === 'auto' ? '자동' : (S.mode === 'day' ? '낮' : '밤');
    var ic = S.eff === 'day' ? IC.sun : IC.moon;
    var icEl = b.querySelector('.rk846-tb-ic'), txEl = b.querySelector('.rk846-tb-tx');
    if (icEl && icEl.getAttribute('data-ic') !== S.eff) { icEl.innerHTML = ic; icEl.setAttribute('data-ic', S.eff); }
    if (txEl && txEl.textContent !== lbl) txEl.textContent = lbl;
    var next = S.mode === 'auto' ? '낮 고정' : (S.mode === 'day' ? '밤 고정' : '자동');
    var lab = '테마 ' + (S.mode === 'auto' ? ('자동(지금 ' + (S.eff === 'day' ? '낮' : '밤') + ')') : (S.mode === 'day' ? '낮 고정' : '밤 고정')) + ' — 누르면 ' + next;
    if (b.getAttribute('aria-label') !== lab) { b.setAttribute('aria-label', lab); b.setAttribute('title', lab); }
    if (b.getAttribute('data-rk846-mode') !== S.mode) b.setAttribute('data-rk846-mode', S.mode);
    if (b.getAttribute('data-rk846-eff') !== S.eff) b.setAttribute('data-rk846-eff', S.eff);
  }
  function setTheme(m) {
    if (['auto', 'day', 'night'].indexOf(m) < 0) return S.eff;
    S.mode = m; saveMode(m); applyTheme();
    log('ThemeSet', { mode: m, eff: S.eff, at: now() });
    return S.eff;
  }
  function cycleTheme() {
    var order = ['auto', 'day', 'night'];
    var i = order.indexOf(S.mode);
    S.toggles++;
    return setTheme(order[(i + 1) % order.length]);
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [1] ③ 레키 한마디 — 위치/시간/날씨 실값 · 12자 이내 · 가짜 수치 0
     ══════════════════════════════════════════════════════════════════════════ */
  function locShort() {
    var cands = [];
    try { if (window.__talkMapCoord && window.__talkMapCoord.name) cands.push(window.__talkMapCoord.name); } catch (e0) {}
    try { var mp = window.__talk && window.__talk.state && window.__talk.state.mapPos; if (mp && mp.name) cands.push(mp.name); } catch (e1) {}
    try { if (window.__rk829 && window.__rk829.region) cands.push(window.__rk829.region); } catch (e2) {}
    for (var i = 0; i < cands.length; i++) {
      var nm = String(cands[i] || '').trim();
      if (!nm) continue;
      if (/^(현위치|내 위치|현재 위치|위치 확인 필요|위치 확인 중.*|—)$/.test(nm)) continue;
      if (/^[0-9.,\s-]+$/.test(nm)) continue;
      nm = nm.replace(/^(서울|부산|대구|인천|광주|대전|울산|세종|경기|강원|충북|충남|전북|전남|경북|경남|제주)(특별시|광역시|특별자치시|특별자치도|도)?\s+/, '').trim();
      var parts = nm.split(/\s+/);
      var last = parts[parts.length - 1] || '';
      if (/[.]$/.test(last)) last = last.replace(/[.]+$/, '');
      if (last && last.length >= 1 && last.length <= 6) return last.length > 4 ? last.slice(-4) : last;
    }
    return '현장';
  }
  function weatherNow() {
    var fx = '';
    try { var w = id('talkWx'); if (w) fx = w.getAttribute('data-fx') || ''; } catch (e0) {}
    try { if (!fx && window.__talkBgFx && window.__talkBgFx.fx) fx = window.__talkBgFx.fx; } catch (e1) {}
    if (fx === 'rain' || fx === 'snow') return { fx: fx, label: (fx === 'rain' ? '비' : '눈'), src: 'bgfx' };
    var k = '';
    try { if (window.__talkDaily && window.__talkDaily.weather) k = window.__talkDaily.weather; } catch (e2) {}
    try { if (!k) { var ds = id('dailyStage'); if (ds) k = ds.getAttribute('data-weather') || ''; } } catch (e3) {}
    var map = { clear: '맑음', partly: '구름', cloudy: '흐림', fog: '안개', rain: '비', snow: '눈', wind: '바람' };
    if (map[k]) return { fx: (k === 'rain' || k === 'snow') ? k : '', label: map[k], src: 'daily' };
    return { fx: '', label: '대기', src: 'none' };
  }
  function sayText() {
    var loc = locShort(), h = new Date().getHours(), wn = weatherNow(), eff = S.eff;
    var t;
    if (eff === 'night') {
      var h12 = h % 12; if (h12 === 0) h12 = 12;
      t = loc + ' 밤' + h12 + '시·' + wn.label;
      // 12자 초과 시 — 공백을 넣을 수 있으면 넣어 읽기 좋게, 그래도 넘으면 자름
      if (t.length > 12) t = loc + ' 밤' + h12 + '시·' + wn.label.slice(0, 1);
    } else {
      var part = h < 12 ? '오전' : '오후';
      t = loc + ' ' + part + ' · ' + wn.label;
      if (t.length > 12) t = loc.slice(0, 3) + ' ' + part + ' · ' + wn.label;
    }
    if (t.length > 12) t = t.slice(0, 12);
    return { text: t, loc: loc, hour: h, w: wn.label, fx: wn.fx, eff: eff, part: (eff === 'night' ? '밤' : (h < 12 ? '오전' : '오후')) };
  }
  function ensureSay() {
    var stage = id('pfStage'); if (!stage) return;
    var el = id('rk846Say');
    if (!el) {
      el = document.createElement('div'); el.id = 'rk846Say'; el.className = 'rk846-say';
      el.setAttribute('role', 'status'); el.setAttribute('aria-label', '레키 한마디');
      el.innerHTML = '<span class="rk846-say-ic" aria-hidden="true">' + IC.pin + '</span><span class="rk846-say-tx"></span><span class="rk846-say-wx" aria-hidden="true"></span>';
      stage.appendChild(el);
    }
    var info = sayText();
    var tx = el.querySelector('.rk846-say-tx');
    if (tx && tx.textContent !== info.text) tx.textContent = info.text;
    var wxEl = el.querySelector('.rk846-say-wx');
    var wxIc = info.fx === 'rain' ? '☂' : (info.fx === 'snow' ? '❄' : (info.eff === 'night' ? '☾' : '☀'));
    if (wxEl && wxEl.textContent !== wxIc) wxEl.textContent = wxIc;
    if (el.getAttribute('data-rk846-text') !== info.text) el.setAttribute('data-rk846-text', info.text);
    if (el.getAttribute('data-rk846-eff') !== info.eff) el.setAttribute('data-rk846-eff', info.eff);
    S.say = info;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [1] ① 확장 ④ 날씨 경량 효과 — 실제 앱 날씨 상태(rain/snow)일 때만 카드 위 빗방울·눈송이
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureWx() {
    var stage = id('pfStage'); if (!stage) return;
    var wn = weatherNow();
    var fx = wn.fx;
    if (fx !== S.wx.fx) {
      stage.classList.toggle('rk846-wx-rain', fx === 'rain');
      stage.classList.toggle('rk846-wx-snow', fx === 'snow');
      htmlEl().setAttribute('data-rk846-wx', fx || '');
      S.wx.fx = fx; S.wx.src = wn.src;
      log('Wx', { fx: fx, label: wn.label, src: wn.src, at: now() });
    }
    var card = q('#pfDeck .tr-pf-card.is-c');
    var all = qa('.rk846-wx');
    if (!fx || !card) {
      for (var i = 0; i < all.length; i++) { try { all[i].parentNode.removeChild(all[i]); } catch (e0) {} }
      S.wx.n = 0; return;
    }
    for (var j = 0; j < all.length; j++) { if (all[j].parentNode !== card && all[j].parentNode) { try { all[j].parentNode.removeChild(all[j]); } catch (e1) {} } }
    var layer = null;
    var kids = card.children;
    for (var k = 0; k < kids.length; k++) { if (kids[k].classList && kids[k].classList.contains('rk846-wx')) { layer = kids[k]; break; } }
    if (!layer) {
      layer = document.createElement('div');
      layer.className = 'rk846-wx rk846-wx-' + fx;
      layer.setAttribute('aria-hidden', 'true');
      card.appendChild(layer);
    }
    if (layer.getAttribute('data-fx') !== fx || layer.children.length !== (fx === 'rain' ? 12 : 10)) {
      var h = '';
      if (fx === 'rain') {
        for (var r = 0; r < 12; r++) {
          var left = (r * 53 + 7) % 94 + 2;
          var dur = (0.78 + (r % 5) * 0.12).toFixed(2);
          var dl = (-(r % 7) * 0.17).toFixed(2);
          var hh = 12 + (r % 4) * 4;
          h += '<i style="left:' + left + '%;height:' + hh + 'px;animation-duration:' + dur + 's;animation-delay:' + dl + 's"></i>';
        }
      } else {
        for (var s = 0; s < 10; s++) {
          var sl = (s * 47 + 9) % 92 + 3;
          var sd = (6.2 + (s % 4) * 1.5).toFixed(1);
          var sdl = (-(s % 6) * 0.9).toFixed(1);
          var sz = 3 + (s % 3);
          h += '<i style="left:' + sl + '%;--s:' + sz + 'px;animation-duration:' + sd + 's;animation-delay:' + sdl + 's"></i>';
        }
      }
      layer.innerHTML = h;
      layer.className = 'rk846-wx rk846-wx-' + fx;
      layer.setAttribute('data-fx', fx);
    }
    var art = card.querySelector('.tr-pf-art');
    var hgt = Math.max(200, Math.round((art || card).clientHeight || 420));
    layer.style.setProperty('--fall', (hgt + 30) + 'px');
    S.wx.n = layer.children.length;
    S.wx.fx = fx;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [1] ④-B 진짜 현장 신호등 띠 — CCTV 카드는 실데이터(도로 소통) 있을 때만
     ══════════════════════════════════════════════════════════════════════════ */
  function setTraffic(level, source) {
    level = String(level || '').toLowerCase();
    source = String(source || '').trim();
    if (['good', 'slow', 'jam'].indexOf(level) < 0 || !source) {
      S.traffic = { level: '', source: '', at: 0, on: false };
    } else {
      S.traffic = { level: level, source: source.slice(0, 40), at: now(), on: true };
    }
    applyTraffic();
    log('Traffic', { level: S.traffic.level, source: S.traffic.source, on: !!S.traffic.on, at: S.traffic.at });
    return { level: S.traffic.level, source: S.traffic.source, on: !!S.traffic.on };
  }
  function trafficNow() {
    /* 실제 앱/API 가 실어 준 값이 있을 때만 — source 없는 값은 가짜로 보고 무시 */
    try {
      var j = window.__talkTraffic || window.__talkRoadTraffic || null;
      if (j && typeof j === 'object' && j.level && j.source) {
        var lv = String(j.level).toLowerCase(), sc = String(j.source).trim();
        if (['good', 'slow', 'jam'].indexOf(lv) >= 0 && sc) return { level: lv, source: sc, at: Number(j.at || 0) };
      }
    } catch (e0) {}
    if (S.traffic.on && S.traffic.level && S.traffic.source) return S.traffic;
    return null;
  }
  function applyTraffic() {
    var card = q('#pfDeck .tr-pf-card[data-pf="cctv"]'); if (!card) return;
    var t = trafficNow();
    var lv = t ? t.level : '';
    card.classList.toggle('rk846-tf-good', lv === 'good');
    card.classList.toggle('rk846-tf-slow', lv === 'slow');
    card.classList.toggle('rk846-tf-jam', lv === 'jam');
    card.classList.toggle('rk846-tf-none', !lv);
    var attr = lv || 'none';
    if (card.getAttribute('data-rk846-traffic') !== attr) card.setAttribute('data-rk846-traffic', attr);
    S.traffic.on = !!lv;
    if (lv && !S.traffic.level) { S.traffic.level = lv; S.traffic.source = t.source; }
  }
  function cardTick() {
    var d = q('#pfDeck .tr-pf-card[data-pf="set:dispatch"]');
    if (d) {
      if (!d.classList.contains('rk846-beacon')) { d.classList.add('rk846-beacon'); S.cards.beacon = 1; }
      if (d.getAttribute('data-rk846-beacon') !== '1') d.setAttribute('data-rk846-beacon', '1');
    }
    var c = q('#pfDeck .tr-pf-card[data-pf="cctv"]');
    if (c) { S.cards.cctv = 1; applyTraffic(); }
  }
  function ensureSilk() {
    var eq = id('rk840Eq'); if (!eq) return;
    if (eq.querySelector('.rk846-silk')) { S.silk = qa('.rk846-silk', eq).length; return; }
    var paths = [
      'M0 12 C 36 2, 72 22, 108 12 S 180 2, 216 12 S 288 22, 324 12 S 384 4, 400 12',
      'M0 11 C 48 20, 92 2, 140 11 S 228 20, 268 11 S 356 2, 400 11',
      'M0 10 C 30 4, 66 16, 96 10 S 156 4, 186 10 S 246 16, 276 10 S 368 4, 400 10'
    ];
    var cols = [['#38bdf8', '#a78bfa', '#fb7185', '#38bdf8'], ['#fb7185', '#38bdf8', '#a78bfa', '#fb7185'], ['#a78bfa', '#fb7185', '#38bdf8', '#a78bfa']];
    var n = 0;
    for (var i = 0; i < 3; i++) {
      var s = document.createElement('span');
      s.className = 'rk846-silk s' + (i + 1); s.setAttribute('aria-hidden', 'true');
      var gid = 'rk846Sg' + (i + 1);
      var sw = i === 0 ? 2.4 : (i === 1 ? 1.8 : 1.4);
      s.innerHTML = '<svg viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="1" y2="0">'
        + '<stop offset="0" stop-color="' + cols[i][0] + '" stop-opacity="0"/><stop offset=".18" stop-color="' + cols[i][0] + '" stop-opacity=".95"/>'
        + '<stop offset=".42" stop-color="' + cols[i][1] + '" stop-opacity=".92"/><stop offset=".64" stop-color="' + cols[i][2] + '" stop-opacity=".95"/>'
        + '<stop offset=".86" stop-color="' + cols[i][3] + '" stop-opacity=".88"/><stop offset="1" stop-color="' + cols[i][3] + '" stop-opacity="0"/></linearGradient></defs>'
        + '<path d="' + paths[i] + '" fill="none" stroke="url(#' + gid + ')" stroke-width="' + sw + '" stroke-linecap="round"/></svg>';
      eq.appendChild(s); n++;
    }
    S.silk = n;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [2] 공식채널 · 제보영상 (#rkOffSheet) 빨간펜 정리 5건
     ══════════════════════════════════════════════════════════════════════════ */
  var offObs = null, offObsTarget = null;
  function emojiCount(s) { try { var m = String(s || '').match(/[\u{1F000}-\u{1FAFF}]/gu); return m ? m.length : 0; } catch (e) { return 0; } }
  function enhanceOffSheet() {
    var sh = id('rkOffSheet'); if (!sh || sh.hidden) { S.off.on = false; return; }
    var card = sh.querySelector('.tr-off-card'); if (!card) return;
    var body = sh.querySelector('.tr-off-body'), acts = sh.querySelector('.tr-off-acts'), vids = sh.querySelector('.tr-off-vids');
    /* ① 썸네일 3장 → 동작 버튼 아래로 끌어내려 배치 (+ 작은 제목) */
    if (body && acts && vids) {
      var vidsAfter = !!(acts.compareDocumentPosition(vids) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (!vidsAfter) {
        body.insertBefore(vids, acts.nextSibling);
        S.off.vidsMoved++;
      }
      var hd = id('rk846VidsHd');
      if (!hd) { hd = document.createElement('div'); hd.id = 'rk846VidsHd'; hd.className = 'rk846-vids-hd'; hd.textContent = '공식채널 영상 3종 — 골라 보기'; }
      if (vids.previousElementSibling !== hd) body.insertBefore(hd, vids);
    }
    /* ②④⑤ 헤더·버튼 아이콘(라인 SVG) + 역할 라벨 */
    var hdB = sh.querySelector('.tr-off-hd b');
    if (hdB && !hdB.querySelector('svg')) hdB.innerHTML = IC.play + '<span class="rk846-hd-tx">공식채널 · 제보영상</span>';
    var rep = sh.querySelector('.tr-off-rep');
    if (rep && !rep.querySelector('svg')) rep.innerHTML = IC.video + '<span class="rk846-btn-tx"><b class="rk846-btn-lb">영상 제보</b><i class="rk846-btn-sub">내 현장 영상 올리기</i></span>';
    var cmBtn = sh.querySelector('.tr-off-acts .tr-off-cm');
    if (cmBtn && !cmBtn.querySelector('svg')) cmBtn.innerHTML = IC.chat + '<span class="rk846-btn-tx"><b class="rk846-btn-lb">댓글·소통</b><i class="rk846-btn-sub">댓글로 묻고 답하기</i></span>';
    var narr = id('rkOffNarr');
    if (narr && !narr.querySelector('svg')) {
      var on = narr.classList.contains('is-on');
      narr.innerHTML = (on ? IC.stop : IC.volume) + '<span>' + (on ? '나레이션 정지' : '나레이션 듣기') + '</span>';
    }
    var shorts = id('rkOffShorts');
    if (shorts && !shorts.querySelector('svg')) shorts.innerHTML = IC.play + '<span>레키 숏폼 전체 보기</span>';
    var cmHd = sh.querySelector('.tr-off-cm-hd');
    if (cmHd && !cmHd.querySelector('svg')) cmHd.innerHTML = IC.chat + '<span class="rk846-cm-hd-tx">댓글 쓰기</span><span class="rk846-cm-hd-sub">0.3초 욕설·스팸 검사</span>';
    var send = id('rkOffCmSend');
    if (send && !send.querySelector('svg')) send.innerHTML = IC.send + '<span>올리기</span>';
    var gotv = sh.querySelector('[data-off-gotv]');
    if (gotv && !gotv.querySelector('svg')) gotv.innerHTML = IC.tv + '<span>공지사항 TV 열기</span>';
    qa('.tr-off-v em', card).forEach(function (em) {
      if (!em.querySelector('svg') && /▶/.test(em.textContent || '')) em.innerHTML = IC.play + '<span>공식</span>';
    });
    /* ③ 댓글 비었을 때 — 안내를 입력칸 바로 위 왼쪽 정렬 */
    var cmBox = id('rkOffCm');
    if (cmBox) {
      var empty = cmBox.querySelector('.tr-off-cm-empty');
      cmBox.classList.toggle('rk846-cm-empty', !!empty);
      S.off.cmEmpty = !!empty;
      if (empty && !empty.querySelector('svg')) empty.innerHTML = IC.chat + '<span>첫 댓글을 남겨 보세요</span>';
    }
    var ti = id('rkOffCmText');
    if (ti && ti.placeholder !== '댓글을 적어 주세요') ti.placeholder = '댓글을 적어 주세요';
    /* 관찰자 연결 */
    if (offObsTarget !== sh.ab) {
      try { if (offObs) offObs.disconnect(); } catch (e0) {}
      offObs = new MutationObserver(function () { setTimeout(function () { try { enhanceOffSheet(); } catch (e) {} }, 0); });
      offObs.observe(sh, { childList: true, subtree: true });
      offObsTarget = sh.ab;
    }
    var em = emojiCount(sh.innerText || '');
    S.off.on = true; S.off.svg = qa('svg', card).length; S.off.emoji = em;
  }
  function ensureOffObs() {
    var sh = id('rkOffSheet');
    if (sh && !sh.hidden) { try { enhanceOffSheet(); } catch (e) {} }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [3] 표준요금 계산서 9행 — 신호등 라이브 불빛 (빨강 미입력 · 주황 작성 중 · 초록 완료)
     ══════════════════════════════════════════════════════════════════════════ */
  function dnum(s) { return Number(String(s || '').replace(/[^0-9]/g, '')) || 0; }
  function tval(sel, host) { var e = q(sel, host); return e ? String(e.value || '').trim() : ''; }
  function ttxt(sel, host) { var e = q(sel, host); return e ? String(e.textContent || '').trim() : ''; }
  function isRowOpen(card, key) {
    if (!card) return false;
    if (card.classList.contains('open')) return true;
    try {
      var st = window.__rk825 && typeof window.__rk825.state === 'function' ? window.__rk825.state() : null;
      if (st && st.open && st.key === key) return true;
    } catch (e0) {}
    return false;
  }
  function feeStates(host) {
    var out = {};
    /* 1 피견인차 — 차명 + 차량번호 */
    var cOwn = q('.r819-big.own', host);
    var ownName = tval('#r819OwnName', host), ownNo = tval('#r819OwnNo', host), ownTel = tval('#r819OwnTel', host), ownDate = tval('#r819OwnDate', host);
    out.own = (ownName && ownNo) ? 'green' : ((ownName || ownNo || ownTel || ownDate || isRowOpen(cOwn, 'own')) ? 'amber' : 'red');
    /* 2 공급자 — 상호 + 사업자등록번호 */
    var cSup = q('.r819-big.sup', host);
    var sReg = tval('#r819SupReg', host), sName = tval('#r819SupName', host), sCeo = tval('#r819SupCeo', host), sAddr = tval('#r819SupAddr', host);
    out.sup = (sReg && sName) ? 'green' : ((sReg || sName || sCeo || sAddr || isRowOpen(cSup, 'sup')) ? 'amber' : 'red');
    /* 3 견인차 — 차량번호 + 작업구분 */
    var cTrk = q('.r819-big.trk', host);
    var trkNo = tval('#r819TrkNo', host);
    var trip = '';
    try { var tp = q('#r819Trip [data-r819trip].on', host); trip = tp ? (tp.getAttribute('data-r819trip') || '') : ''; } catch (e1) {}
    var wk = qa('#r819WorkerNames .nmchip', host).length;
    out.trk = (trkNo && trip) ? 'green' : ((trkNo || trip || wk > 0 || isRowOpen(cTrk, 'trk')) ? 'amber' : 'red');
    /* 4 견인운임 — 금액 > 0 */
    var cTow = q('.r819-acc.tone-tow', host);
    var towAmt = dnum(ttxt('#r819FTowAmt', host));
    var towKm = tval('#r819Km', host);
    out.tow = towAmt > 0 ? 'green' : ((dnum(towKm) > 0 || isRowOpen(cTow, 'f-tow')) ? 'amber' : 'red');
    /* 5 할증적용 — 할증 금액 > 0 */
    var cSur = q('.r819-acc.tone-sur', host);
    var surAmt = dnum(ttxt('#r819FSurAmt', host));
    var surOn = qa('#r819SurChips [data-r819sur].on', host).length;
    var surSub = ttxt('#r819FSurSub', host);
    var surPart = surOn > 0 || (surSub && surSub !== '선택 없음') || isRowOpen(cSur, 'f-sur');
    out.sur = surAmt > 0 ? 'green' : (surPart ? 'amber' : 'red');
    /* 6 하체작업 — 금액 > 0 */
    var cBody = q('.r819-acc.tone-body', host);
    var bodyAmt = dnum(ttxt('#r819FBodyAmt', host));
    var bodyOn = qa('#r819BodyChips [data-r819body].on', host).length;
    var bodySub = ttxt('#r819FBodySub', host);
    var bodyPart = bodyOn > 0 || (bodySub && bodySub !== '없음') || isRowOpen(cBody, 'f-body');
    out.body = bodyAmt > 0 ? 'green' : (bodyPart ? 'amber' : 'red');
    /* 7 구난장비 — 금액 > 0 */
    var cCrane = q('.r819-acc.tone-crane', host);
    var craneAmt = dnum(ttxt('#r819FCraneAmt', host));
    var cQty = dnum(ttxt('#r819Q_crane', host)) + dnum(ttxt('#r819Q_winch', host)) + dnum(ttxt('#r819Q_dolly', host)) + dnum(ttxt('#r819Q_store', host));
    var craneSub = ttxt('#r819FCraneSub', host);
    var cranePart = cQty > 0 || (craneSub && craneSub !== '없음') || isRowOpen(cCrane, 'f-crane');
    out.crane = craneAmt > 0 ? 'green' : (cranePart ? 'amber' : 'red');
    /* 8 안전조치 — 금액 > 0 */
    var cSafe = q('.r819-acc.tone-safe', host);
    var safeAmt = dnum(ttxt('#r819FSafetyAmt', host));
    var safeOn = qa('#r819SafetyOn.on, #r819SafetyFlame.on', host).length;
    var safeSub = ttxt('#r819FSafetySub', host);
    var safePart = safeOn > 0 || (safeSub && safeSub !== '없음') || isRowOpen(cSafe, 'f-safety');
    out.safety = safeAmt > 0 ? 'green' : (safePart ? 'amber' : 'red');
    /* 9 기타 신고요금 — 금액 > 0 */
    var cEtc = q('.r819-acc.tone-etc', host);
    var etcAmt = dnum(ttxt('#r819FEtcAmt', host));
    var etcSub = ttxt('#r819FEtcSub', host);
    var etcIn = qa('#r819Host [data-r819etcf]', host).filter(function (i) { return String(i.value || '').trim() !== ''; }).length;
    var etcChk = qa('#r819Host [data-r819e7]:checked', host).length;
    var etcPart = etcIn > 0 || etcChk > 0 || (etcSub && etcSub !== '없음') || isRowOpen(cEtc, 'f-etc');
    out.etc = etcAmt > 0 ? 'green' : (etcPart ? 'amber' : 'red');
    return out;
  }
  var FEE_ROWS = [
    { k: 'own', sel: '.r819-big.own' },
    { k: 'sup', sel: '.r819-big.sup' },
    { k: 'trk', sel: '.r819-big.trk' },
    { k: 'tow', sel: '.r819-acc.tone-tow' },
    { k: 'sur', sel: '.r819-acc.tone-sur' },
    { k: 'body', sel: '.r819-acc.tone-body' },
    { k: 'crane', sel: '.r819-acc.tone-crane' },
    { k: 'safety', sel: '.r819-acc.tone-safe' },
    { k: 'etc', sel: '.r819-acc.tone-etc' }
  ];
  var LBL = { red: '미입력', amber: '작성 중', green: '입력 완료' };
  function feeLiveTick() {
    var tk = talk(); if (!tk || !tk.state || tk.state.view !== 'docset') return;
    var host = id('rk819Host'); if (!host) return;
    var st = feeStates(host);
    var cnt = { red: 0, amber: 0, green: 0 }, changed = false;
    for (var i = 0; i < FEE_ROWS.length; i++) {
      var r = FEE_ROWS[i]; var card = q(r.sel, host); if (!card) continue;
      var ic = card.querySelector('.rk845-glow-ic');
      if (!ic) continue;
      var s = st[r.k] || 'red';
      cnt[s]++;
      if (ic.getAttribute('data-rk846-live') !== s) {
        ic.setAttribute('data-rk846-live', s);
        ic.setAttribute('data-rk846-live-key', r.k);
        changed = true;
      }
      var stName = s === 'red' ? 'missing' : (s === 'amber' ? 'writing' : 'done');
      if (ic.getAttribute('data-rk846-state') !== stName) ic.setAttribute('data-rk846-state', stName);
      var lab = '신호등 — ' + LBL[s];
      if (ic.getAttribute('aria-label') !== lab) { ic.setAttribute('aria-label', lab); ic.setAttribute('title', lab); }
      if (card.getAttribute('data-rk846-live') !== s) card.setAttribute('data-rk846-live', s);
    }
    if (changed || S.dots.red !== cnt.red || S.dots.amber !== cnt.amber || S.dots.green !== cnt.green) {
      S.dots = { red: cnt.red, amber: cnt.amber, green: cnt.green, at: now() };
      log('Dots', { red: cnt.red, amber: cnt.amber, green: cnt.green, at: now() });
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [4] 만능 카메라 — 위치안내 박스 우측 순수 줌 숫자 (탭 순환 없음 · pointer-events:none)
     ══════════════════════════════════════════════════════════════════════════ */
  var camObs = null;
  function ensureZoomNum() {
    var ct = id('ctCam'); if (!ct) return null;
    var stamp = ct.querySelector('.ct-stamp'); if (!stamp) return null;
    var el = id('rk846ZoomNum');
    if (!el) {
      el = document.createElement('span'); el.id = 'rk846ZoomNum'; el.className = 'rk846-zoom-num is-wide';
      el.textContent = '1.0×'; el.setAttribute('aria-hidden', 'true');
      el.setAttribute('data-rk846-zoom', '1.0'); el.setAttribute('data-rk846-zoomc', 'is-wide');
      stamp.appendChild(el);
      log('ZoomNum', { created: true, at: now() });
    }
    return el;
  }
  function zoomClass(z) { return z < 1.05 ? 'is-wide' : (z < 3.0 ? 'is-mid' : 'is-high'); }
  function applyZoomNum(v) {
    var z = Number(v); if (!isFinite(z)) return;
    z = Math.round(clamp(z, 1, 5) * 10) / 10;
    var el = id('rk846ZoomNum') || ensureZoomNum(); if (!el) return;
    var txt = z.toFixed(1) + '×';
    if (el.textContent !== txt) el.textContent = txt;
    var cls = zoomClass(z);
    if (el.getAttribute('data-rk846-zoomc') !== cls) {
      el.classList.toggle('is-wide', cls === 'is-wide');
      el.classList.toggle('is-mid', cls === 'is-mid');
      el.classList.toggle('is-high', cls === 'is-high');
      el.setAttribute('data-rk846-zoomc', cls);
      log('ZoomColor', { z: z, cls: cls, at: now() });
    }
    el.setAttribute('data-rk846-zoom', z.toFixed(1));
    S.cam = { z: z, cls: cls, txt: txt, on: true };
  }
  function camTick() {
    var ct = id('ctCam');
    if (!ct || ct.hidden) { if (S.cam.on) S.cam.on = false; return; }
    ensureZoomNum();
    var z = 1;
    try { var st = (window.__rk845 && window.__rk845.state) ? window.__rk845.state().zoom : null; if (st && typeof st.v === 'number') z = st.v; } catch (e0) {}
    applyZoomNum(z);
    if (!camObs) {
      var lb = id('rk845ZoomLb');
      if (lb) {
        camObs = new MutationObserver(function () { try { applyZoomNum(parseFloat(lb.textContent) || 1); } catch (e) {} });
        camObs.observe(lb, { childList: true, characterData: true, subtree: true });
      }
    }
    var r5 = window.__rk845;
    if (r5 && !r5.__rk846ZoomWrap && typeof r5.camSetZoom === 'function') {
      var orig = r5.camSetZoom;
      r5.camSetZoom = function (v) { var zz = orig.apply(this, arguments); try { applyZoomNum(zz); } catch (e1) {} return zz; };
      r5.__rk846ZoomWrap = true;
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [5] 멀티 모니터 — 제목 잘림 0 · [고속도로|국도] 풀 단어 · 손잡이 겹침 여백
     ══════════════════════════════════════════════════════════════════════════ */
  function multiTick() {
    var tk = talk(); if (!tk || !tk.state || tk.state.view !== 'multi') { return; }
    var tiles = qa('#mmGrid .tr-mm-tile'); if (!tiles.length) return;
    var sides = qa('.rk840-side').filter(function (h) {
      try { var r = h.getBoundingClientRect(); var c = getComputedStyle(h); return r.width > 4 && r.height > 4 && c.display !== 'none' && parseFloat(c.opacity || '1') > 0.05; } catch (e) { return false; }
    });
    var n2 = 0, nh = 0;
    for (var i = 0; i < tiles.length; i++) {
      var t = tiles[i];
      var w = t.getBoundingClientRect().width;
      var seg = t.querySelector('.rk845-cctv-seg');
      var two = !!(seg && w > 0 && w < 300);
      if (t.classList.contains('rk846-cap2') !== two) t.classList.toggle('rk846-cap2', two);
      if (two) {
        n2++;
        qa('button', seg).forEach(function (b) {
          var rd = b.getAttribute('data-rk845-road') === 'rd';
          var want = rd ? '국도' : '고속도로';
          if (b.textContent !== want) b.textContent = want;
        });
      }
      var cap = t.querySelector('.tr-mm-cap'); var ov = false;
      if (cap && sides.length) {
        var cr = cap.getBoundingClientRect();
        for (var k = 0; k < sides.length; k++) {
          var sr = sides[k].getBoundingClientRect();
          if (!(cr.right <= sr.left || cr.left >= sr.right || cr.bottom <= sr.top || cr.top >= sr.bottom)) { ov = true; break; }
        }
      }
      if (t.classList.contains('rk846-hpad') !== ov) t.classList.toggle('rk846-hpad', ov);
      if (ov) nh++;
    }
    S.multi = { tiles: tiles.length, cap2: n2, hpad: nh, sides: sides.length };
  }
  function multiReset() {
    /* 멀티 밖(다른 화면·홈으로 복귀)에서는 좁은 칸용 2행 클래스 원복 → 홈 카드/다른 뷰 영향 0 */
    var tiles = qa('#mmGrid .tr-mm-tile.rk846-cap2');
    for (var i = 0; i < tiles.length; i++) tiles[i].classList.remove('rk846-cap2');
    var hp = qa('#mmGrid .tr-mm-tile.rk846-hpad');
    for (var j = 0; j < hp.length; j++) hp[j].classList.remove('rk846-hpad');
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [6] 유튜브공식채널 — 빈 영상 박스에 부드러운 «영상을 불러오는 중…» 안내
     ══════════════════════════════════════════════════════════════════════════ */
  function ytTick() {
    var tk = talk(); var on = !!(tk && tk.state && tk.state.view === 'youtube');
    var wrap = id('ytPlayerWrap'); if (!wrap) return;
    var emp = id('ytEmpty');
    var empty = wrap.classList.contains('is-empty') || !wrap.querySelector('iframe.tr-yt-frame, iframe');
    var hint = wrap.querySelector('.rk846-ytload');
    if (on && !wrap.hidden && empty) {
      if (!hint) {
        hint = document.createElement('div'); hint.className = 'rk846-ytload';
        hint.textContent = '영상을 불러오는 중… · 아래 주제를 누르거나 말로 요청해 주세요';
        if (emp) emp.insertBefore(hint, emp.firstChild); else wrap.appendChild(hint);
      }
      S.yt = { empty: true, hint: true };
    } else {
      if (hint && hint.parentNode) hint.parentNode.removeChild(hint);
      S.yt = { empty: empty, hint: false };
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     통합 틱 · 초기화
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { ensureThemeBtn(); } catch (e0) {}
    try { applyTheme(); } catch (e1) {}
    try { if (htmlEl().getAttribute('data-rko') === 'home') { ensureSay(); ensureWx(); cardTick(); ensureSilk(); } } catch (e2) {}
    try { ensureOffObs(); } catch (e3) {}
    try { feeLiveTick(); } catch (e4) {}
    try { camTick(); } catch (e5) {}
    try { multiTick(); } catch (e6) {}
    try { ytTick(); } catch (e7) {}
    S.lastTick = now();
  }
  var tickT = 0;
  function schedule() {
    if (tickT) return;
    tickT = setTimeout(function () { tickT = 0; try { tick(); } catch (e) { log('TickErr', String(e)); } }, 120);
  }
  var lastView = '';
  function viewWatch() {
    var tk = talk(); var v = (tk && tk.state && tk.state.view) || '';
    if (v !== lastView) {
      lastView = v;
      if (v !== 'multi') { try { multiReset(); } catch (e0) {} }
      schedule();
    }
  }
  function init() {
    S.mode = loadMode();
    applyTheme();
    ensureThemeBtn(); paintThemeBtn();
    try { if (window.matchMedia) { var mq = window.matchMedia('(prefers-color-scheme: dark)'); if (mq.addEventListener) mq.addEventListener('change', function () { schedule(); }); else if (mq.addListener) mq.addListener(function () { schedule(); }); } } catch (e0) {}
    tick();
    setInterval(function () { try { tick(); } catch (e) {} }, 420);
    setInterval(function () { try { viewWatch(); } catch (e) {} }, 300);
    try {
      var mo = new MutationObserver(function () { schedule(); });
      mo.observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch (e1) {}
    window.addEventListener('resize', function () { schedule(); });
    document.addEventListener('input', function (e) { if (e.target && e.target.closest && e.target.closest('#rk819Host')) schedule(); }, true);
    document.addEventListener('click', function (e) { if (e.target && e.target.closest && (e.target.closest('#rk819Host') || e.target.closest('#rkOffSheet') || e.target.closest('#rk845Zoom') || e.target.closest('.rk845-cctv-seg'))) schedule(); }, true);
    log('Ready', { at: now(), mode: S.mode, eff: S.eff });
  }

  /* ══ 검증 API ══════════════════════════════════════════════════════════════ */
  window.__rk846 = {
    version: V,
    setTheme: setTheme, cycleTheme: cycleTheme, themeForHour: themeForHour, effTheme: effTheme,
    setTraffic: setTraffic, applyTraffic: applyTraffic, trafficNow: trafficNow,
    sayText: sayText, locShort: locShort, weatherNow: weatherNow, feeStates: function () { var h = id('rk819Host'); return h ? feeStates(h) : null; },
    enhanceOffSheet: enhanceOffSheet, zoomClass: zoomClass, applyZoomNum: applyZoomNum,
    state: function () {
      var sh = id('rkOffSheet');
      return {
        version: V,
        theme: { mode: S.mode, eff: S.eff, hour: S.hour, prefDark: S.prefDark, attr: htmlEl().getAttribute('data-rk846-theme'), modeAttr: htmlEl().getAttribute('data-rk846-mode'), toggles: S.toggles, btn: !!id('rk846ThemeBtn'), btnMode: (id('rk846ThemeBtn') || {}).getAttribute ? (id('rk846ThemeBtn').getAttribute('data-rk846-mode')) : '' },
        say: S.say,
        chip: (function () { var e = id('rk846Say'); return e ? { exists: true, text: (e.innerText || '').trim(), len: (e.innerText || '').trim().length, aria: e.getAttribute('aria-label'), eff: e.getAttribute('data-rk846-eff') } : { exists: false }; })(),
        wx: { fx: S.wx.fx, src: S.wx.src, n: S.wx.n, stageCls: (id('pfStage') || {}).className || '' },
        traffic: { level: S.traffic.level, source: S.traffic.source, on: !!S.traffic.on, cardAttr: (q('#pfDeck .tr-pf-card[data-pf="cctv"]') || {}).getAttribute ? q('#pfDeck .tr-pf-card[data-pf="cctv"]').getAttribute('data-rk846-traffic') : '' },
        cards: { beacon: S.cards.beacon, cctv: S.cards.cctv },
        silk: S.silk,
        off: S.off,
        dots: S.dots,
        cam: S.cam,
        multi: S.multi,
        yt: S.yt
      };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
