/* ══════════════════════════════════════════════════════════════════════════════
   rk-v847.js — v847 로컬 미리보기(커밋·푸시·서버 배포 금지 · worker.js 무수정)
     [0] 라이트 고정 — 폰 자체 prefers-color-scheme: dark 반전 차단(@media 다크 규칙 런타임 제거)
         · 채팅방(레키와 대화) 안에서만 v846 밤(딥 네이비) 테마 · 밖으로 나가면 즉시 밝은 낮
     [1] 홈 «레키 한마디» 칩 → 1599-4984 캡슐 위 독립 빈 줄(▦ 전체 겹침 0)
     [2] 채팅 글씨 크기 작게/보통/크게 3단계 — 말풍선(내 글·레키 답변) 글씨만 · html.rk-big 전역 제거
     [3] 만능 카메라 — ①분석 칩 여백 · 48px 사진 스택 + 장수 배지 · 편집 바 전체폭 · T 텍스트 가로 막대 ·
         좌측 회색 손잡이 숨김 · 맨 아래 황금 투톤 빛 띠(톡 → 말하기 바)
     [4] 전 화면 공통 하단 황금 투톤 빛 띠 → [🎤 | 레키에게 말하기 | 보내기] 바 열기/닫기 (점불빛 통합)
     [5] 도로 CCTV — 고속도로 10곳 / 국도 10곳(2×5) · 상단 헤더 세그 · 영상 아래 제목 · 1탭 녹화·캡처·저장 ·
         2탭 100% 전체화면(핀치 1~4× · 꺼치기/원본) · 화면 밖/비활성 칸 일시정지
     [6] 경로 지도 · 전국 관제 — 이웃 카드 모서리 숨김 · 하단 5버튼(고속·국도·내위치·전국·영상) ·
         영상 추가 3선택지(검색·말하기·지도 위치) · 상단 슬라이드 업 영상 패널
     [7] 공식채널·제보영상 — 댓글 상하 스크롤 · 댓글 확대(썸네일 접고 같은 화면 확장 · LIFO 복귀)
   검증용 API: window.__rk847.state() · cycleTxt() · setTxt(v) · cctvTab(t) · cctvActive() · cctvSetZoom(v) ·
              routeVideoByName(q) · routePickAt(x,y) · offZoom(on) · openVidSheet() · goldClick()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk847) return;
  var V = '847';
  var W = 'https://rekka-ai-proxy.mokis6440.workers.dev';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function log(k, v) { try { window['__rk847_' + k] = v; } catch (e) {} }
  function svg(inner, sw) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 1.9) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var IC = {
    road: svg('<path d="M7 3.5 4 20.5M17 3.5l3 17M12 4v3M12 10.5v3M12 17v3"/>'),
    rd: svg('<path d="M4 19.5 9 4.5h6l5 15"/><path d="M8.4 12.6h7.2"/>'),
    me: svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3"/><circle cx="12" cy="12" r="7.6"/>'),
    nw: svg('<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.6 2.5 3.8 5.4 3.8 8.6s-1.2 6.1-3.8 8.6c-2.6-2.5-3.8-5.4-3.8-8.6S9.4 5.9 12 3.4Z"/>'),
    vid: svg('<rect x="3" y="6.4" width="12.2" height="11.2" rx="2.4"/><path d="m15.4 10.6 5.4-3.2v9.2l-5.4-3.2z"/>'),
    zoom: svg('<path d="M4 9.5V4h5.5M20 9.5V4h-5.5M4 14.5V20h5.5M20 14.5V20h-5.5"/>'),
    search: svg('<circle cx="11" cy="11" r="6.2"/><path d="m15.6 15.6 4.4 4.4"/>'),
    mic: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>'),
    pin: svg('<path d="M12 21s6.5-5.6 6.5-11A6.5 6.5 0 1 0 5.5 10c0 5.4 6.5 11 6.5 11Z"/><circle cx="12" cy="10" r="2.2"/>'),
    up: svg('<path d="M7 14.5 12 9.5l5 5"/>')
  };

  var K_TXT = 'rk847_txtsize_v1';
  var S = {
    txt: 'lg', mode: 'auto', chat: false, chatNight: false, cam: false, view: '',
    goldOn: false, goldTrig: false, darkMediaRemoved: 0, darkMediaRuns: 0,
    theme: { attr: 'day', mode: 'auto', night: false, chat: false },
    camSt: { shots: 0, memo: false, stepsGap: 0, stack: null },
    cctv: { tab: 'hw', items: { hw: null, rd: null }, fetching: 0, gen: 0, cards: 0, active: -1, rec: null, sig: '',
            zoom: 1, fit: 'contain', pan: { x: 0, y: 0 }, fsTile: false, fetchErr: '' },
    route: { sheet: false, pick: false, top: null, reqs: 0 },
    off: { zoom: false, h: 0 },
    say: null
  };
  function saveLog(k, v) { try { (window.__rk847_log = window.__rk847_log || {})[k] = v; } catch (e) {} }

  /* ═══════════════════════════════════════════════════════════════════════════
     [0] 폰 자체 다크 반전 차단 — 모든 스타일시트의 @media (prefers-color-scheme: dark) 규칙 제거
     ══════════════════════════════════════════════════════════════════════════ */
  function killDarkMedia() {
    var n = 0;
    try {
      for (var si = 0; si < document.styleSheets.length; si++) {
        var sh = document.styleSheets[si], rs;
        try { rs = sh.cssRules; } catch (e0) { continue; }
        if (!rs) continue;
        for (var ri = rs.length - 1; ri >= 0; ri--) {
          var r = rs[ri];
          if (r && r.type === 4 && /prefers-color-scheme:\s*dark/i.test(r.conditionText || (r.media && r.media.mediaText) || '')) {
            try { sh.deleteRule(ri); n++; } catch (e1) {}
          }
        }
      }
    } catch (e2) {}
    if (n) { S.darkMediaRemoved += n; log('DarkMediaOff', { n: n, total: S.darkMediaRemoved, at: now() }); }
    S.darkMediaRuns++;
    return n;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [0] 채팅방에서만 밤 테마 — 밖(홈·계산서·CCTV·유튜브·위치전송…)은 항상 밝은 낮 고정
     ══════════════════════════════════════════════════════════════════════════ */
  function chatVisible() {
    var h = document.documentElement;
    if (h.getAttribute('data-rko') !== 'home') return false;
    var cp = id('chatPane');
    if (cp) {
      var r = cp.getBoundingClientRect();
      if (r.height >= innerHeight * 0.55 && r.top <= 90) return true;
    }
    return h.classList.contains('rk816t-chat90') && !h.classList.contains('rko-home-full');
  }
  function themeModeNow() {
    var m = document.documentElement.getAttribute('data-rk846-mode');
    return (m === 'day' || m === 'night' || m === 'auto') ? m : 'auto';
  }
  function gateTheme() {
    var h = document.documentElement;
    var mode = themeModeNow();
    var chat = chatVisible();
    var hr = new Date().getHours();
    /* v896(101번) — 자동 야간은 18:30~06:00 12~15% 소프트 딤(rk101Dim)이 담당 → 자동에선 딥 네이비 0 (수동 «밤» 고정만 night) */
    var night = (mode === 'night');
    /* v892 — «밤» 모드면 메인 화면도 진짜 밤 테마(뒷배경·하단 독·카드 제목 띠까지 짙은 네이비).
       (예전엔 채팅방에서만 밤을 허용 → 토글이 «밤»인데 홈은 흰 바탕이었다) */
    var want = night ? 'night' : 'day';
    if (h.getAttribute('data-rk846-theme') !== want) { try { h.setAttribute('data-rk846-theme', want); } catch (e) {} }
    var cn = (chat && night) ? '1' : '0';
    if (h.getAttribute('data-rk847-chatnight') !== cn) h.setAttribute('data-rk847-chatnight', cn);
    S.mode = mode; S.chat = chat; S.chatNight = (chat && night);
    S.theme = { attr: want, mode: mode, night: night, chat: chat };
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [2] 글씨 크기 작게/보통/크게 — 채팅 말풍선 글씨만 · html.rk-big 전역 금지
     ══════════════════════════════════════════════════════════════════════════ */
  var TXT_ORDER = ['sm', 'md', 'lg'];
  var TXT_LB = { sm: '가 작게', md: '가 보통', lg: '가 크게' };
  function loadTxt() {
    try { var v = localStorage.getItem(K_TXT); if (TXT_ORDER.indexOf(v) >= 0) return v; } catch (e) {}
    return 'lg';
  }
  function applyTxt() {
    document.documentElement.setAttribute('data-rk847-txt', S.txt);
    paintTxtBtn();
  }
  function paintTxtBtn() {
    var b = id('uiModeBtn'); if (!b) return;
    var lb = TXT_LB[S.txt];
    if (b.textContent !== lb) b.textContent = lb;
    var nxt = TXT_LB[TXT_ORDER[(TXT_ORDER.indexOf(S.txt) + 1) % TXT_ORDER.length]];
    var ar = '채팅 글씨 크기 — 지금 ' + S.txt + ' (' + lb + ') · 누르면 ' + nxt;
    if (b.getAttribute('aria-label') !== ar) { b.setAttribute('aria-label', ar); b.setAttribute('title', ar); }
    b.setAttribute('data-rk847-txt', S.txt);
  }
  function setTxt(v) {
    if (TXT_ORDER.indexOf(v) < 0) return S.txt;
    S.txt = v;
    try { localStorage.setItem(K_TXT, v); localStorage.setItem('rk_ui_mode_v1', v === 'lg' ? 'big' : 'smart'); } catch (e) {}
    applyTxt();
    return S.txt;
  }
  function cycleTxt() { return setTxt(TXT_ORDER[(TXT_ORDER.indexOf(S.txt) + 1) % TXT_ORDER.length]); }
  function stripBig() {
    var h = document.documentElement;
    if (h.classList.contains('rk-big')) { try { h.classList.remove('rk-big'); } catch (e) {} }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [4] 전 화면 공통 하단 황금 투톤 빛 띠 (점불빛 통합 트리거)
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureGold() {
    var b = id('rk847Gold');
    if (b) return b;
    b = document.createElement('button');
    b.type = 'button'; b.id = 'rk847Gold'; b.className = '';
    b.setAttribute('aria-label', '레키에게 말하기 바 열기 — 화면 아래 황금 빛 띠');
    b.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      if (!S.goldTrig) return;
      toggleTalkPanel('gold');
    });
    (document.body || document.documentElement).appendChild(b);
    return b;
  }
  function talkPanelEl() { return id('rk827Talk'); }
  function talkPanelOpen() { var t = talkPanelEl(); return !!(t && t.classList.contains('is-open')); }
  function toggleTalkPanel(src) {
    var t = talkPanelEl(); if (!t) return false;
    if (S.cam) {
      var inp = id('rk827ChatIn');
      if (S.camPanel) {
        S.camPanel = false; t.classList.remove('rk847-camopen');
        try { if (window.__rk827 && window.__rk827.collapse) window.__rk827.collapse('gold'); } catch (e0) {}
        try { if (inp) inp.blur(); } catch (e1) {}
        return false;
      }
      S.camPanel = true; t.classList.add('rk847-camopen');
      try { if (window.__rk827 && window.__rk827.expand) window.__rk827.expand(src || 'gold'); } catch (e2) { t.classList.add('is-open'); }
      return true;
    }
    if (talkPanelOpen()) {
      try { window.__rk827 && window.__rk827.collapse && window.__rk827.collapse(src || 'gold'); } catch (e3) {}
      t.classList.remove('is-open');
      return false;
    }
    try { window.__rk827 && window.__rk827.expand && window.__rk827.expand(src || 'gold'); } catch (e4) { t.classList.add('is-open'); }
    t.classList.remove('hidden'); t.hidden = false;
    if (!t.classList.contains('is-open')) t.classList.add('is-open');
    return true;
  }
  function goldTick() {
    var g = ensureGold();
    var cam = isCamOpen();
    var chat = chatVisible();
    var view = String(talkState().view || 'home');
    var rko = document.documentElement.getAttribute('data-rko') || '';
    var overlay = cam || (view !== 'home' && view !== 'daily' && view !== '') || rko === 'youtube' || rko === 'cctv' || rko === 'route';
    if (!overlay && chat) overlay = true;       /* 채팅방 하단도 같은 황금 빛 디자인 (표시 전용) */
    var on = overlay;
    var trig = (cam || (view !== 'home' && view !== 'daily' && view !== ''));
    if (S.goldOn !== on) { g.classList.toggle('is-on', on); S.goldOn = on; }
    var hideMemo = !!(S.camSt.memo && cam);
    if (g.classList.contains('rk847-memo-hide') !== hideMemo) g.classList.toggle('rk847-memo-hide', hideMemo);
    if (S.goldTrig !== trig) {
      S.goldTrig = trig;
      if (trig) g.removeAttribute('aria-disabled'); else g.setAttribute('aria-disabled', 'true');
      g.setAttribute('data-rk847-trig', trig ? '1' : '0');
    }
    g.style.pointerEvents = trig ? 'auto' : 'none';
    /* 채팅방: 회색 홈 인디케이터 숨김 · 카메라: 톡바 손잡이 숨김 */
    var hd = id('rk840Handle');
    if (hd) {
      if (chat) hd.style.setProperty('display', 'none', 'important');
      else hd.style.removeProperty('display');
    }
    /* 카메라 안 톡바 상태 동기화 */
    var t = talkPanelEl();
    if (t) {
      if (cam && S.camPanel && !t.classList.contains('is-open')) { S.camPanel = false; t.classList.remove('rk847-camopen'); }
      if (!cam && S.camPanel) { S.camPanel = false; t.classList.remove('rk847-camopen'); }
    }
    S.view = view;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [3] 만능 카메라 — 단계 칩 여백 · 48px 사진 스택 · 가로 막대 메모
     ══════════════════════════════════════════════════════════════════════════ */
  function isCamOpen() {
    var ct = id('ctCam');
    if (ct && !ct.hidden) return true;
    try { return !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()); } catch (e) { return false; }
  }
  function shotsArr() {
    try { if (window.__talkCam && window.__talkCam.getShots) return window.__talkCam.getShots() || []; } catch (e) {}
    return [];
  }
  function ensureStack() {
    var s = id('rk847Stack');
    if (s) return s;
    s = document.createElement('div'); s.id = 'rk847Stack'; s.className = 'rk847-stack';
    s.setAttribute('role', 'img'); s.setAttribute('aria-label', '촬영한 사진 스택');
    s.innerHTML = '<i class="rk847-badge" aria-hidden="true">0</i>';
    (id('ctCamFrame') || id('ctCam')).appendChild(s);
    return s;
  }
  function camStackTick() {
    var ct = id('ctCam'); if (!ct) return;
    var shots = shotsArr(); var n = shots.length;
    S.camSt.shots = n;
    var stk = ensureStack();
    var k = Math.min(3, n);
    var last = shots[n - 1]; var lastSig = last ? String(last.id || last.at || (last.dataUrl || '').length) : '';
    var sig = n + '|' + k + '|' + lastSig;
    if (stk.getAttribute('data-sig') !== sig) {
      stk.setAttribute('data-sig', sig);
      var h = '';
      for (var i = 0; i < k; i++) {
        var sh = shots[n - 1 - i];
        if (!sh || !sh.dataUrl) continue;
        var off = i * 4;
        h += '<img class="rk847-stk-i" src="' + sh.dataUrl + '" alt="" draggable="false" style="z-index:' + (k - i) + ';transform:translate(' + off + 'px,' + (-off) + 'px);">';
      }
      h += '<i class="rk847-badge" aria-hidden="true">' + n + '</i>';
      stk.innerHTML = h;
      stk.setAttribute('data-count', String(n));
    }
    var eb = q('#rk845CamEase .rk845-editbar');
    if (eb) {
      var r = eb.getBoundingClientRect();
      var top = Math.round(r.top - 4 - 52), left = Math.round(r.left + 2);
      if (stk.__top !== top) { stk.style.top = top + 'px'; stk.__top = top; }
      if (stk.__left !== left) { stk.style.left = left + 'px'; stk.__left = left; }
      S.camSt.stack = { top: top, left: left, size: 52 };
    }
  }
  function ensureMemoBar() {
    var bar = id('rk847MemoBar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'rk847MemoBar'; bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', '사진 메모 한 줄 — 입력 후 완료');
      bar.innerHTML = '<button type="button" id="rk847MemoDone">완료</button>';
      (id('ctCamFrame') || id('ctCam')).appendChild(bar);
      var b = id('rk847MemoDone');
      if (b) b.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        memoDone();
      });
    }
    return bar;
  }
  function memoDone() {
    var inp = id('rk845CamTextInput');
    var v = inp ? String(inp.value || '') : '';
    try { if (window.__talkCam && window.__talkCam.setPhotoMemo) window.__talkCam.setPhotoMemo(v); } catch (e) {}
    camToast('사진 메모를 저장했어요');
    if (inp) { try { inp.blur(); inp.remove(); } catch (e1) {} }
    var ct = id('ctCam'); if (ct) ct.classList.remove('rk847-memo');
    S.camSt.memo = false;
    log('MemoDone', { v: v, at: now() });
  }
  function camToast(msg, ms) {
    var el = id('rk845Toast');
    if (!el) { el = document.createElement('div'); el.id = 'rk845Toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
    el.textContent = String(msg || '');
    el.classList.add('is-on');
    clearTimeout(camToast._t);
    camToast._t = setTimeout(function () { try { el.classList.remove('is-on'); } catch (e) {} }, ms || 2200);
  }
  function camTick() {
    var ct = id('ctCam');
    var open = !!(ct && !ct.hidden);
    S.cam = open;
    if (!open) { S.camSt.memo = false; return; }
    /* ① 분석 칩 — 스탬프 아래 8~10px */
    var stamp = q('#ctCam .ct-stamp');
    var stp = id('rk844Steps');
    if (stamp && stp && !stp.hidden) {
      var sb = stamp.getBoundingClientRect().bottom;
      if (sb > 0) {
        var t = Math.round(sb + 9);
        if (stp.__t847 !== t) {
          stp.style.setProperty('top', t + 'px', 'important');
          stp.style.setProperty('left', '50%', 'important');
          stp.style.setProperty('transform', 'translateX(-50%)', 'important');
          stp.__t847 = t;
        }
        S.camSt.stepsGap = Math.round(stp.getBoundingClientRect().top - sb);
      }
    }
    if (ct.classList.contains('rk845-has-shot')) camStackTick();
    /* T 텍스트 메모 모드 */
    var inp = id('rk845CamTextInput');
    if (inp) {
      var bar = ensureMemoBar();
      if (inp.parentNode !== bar) { bar.insertBefore(inp, bar.firstChild); }
      if (!ct.classList.contains('rk847-memo')) ct.classList.add('rk847-memo');
      S.camSt.memo = true;
    } else {
      if (ct.classList.contains('rk847-memo')) ct.classList.remove('rk847-memo');
      S.camSt.memo = false;
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [5] 도로 CCTV — 고속도로 10곳 / 국도 10곳 (2×5) · 1탭 녹화·캡처·저장 · 2탭 전체화면
     ══════════════════════════════════════════════════════════════════════════ */
  function curPos() {
    var p = null;
    try { p = window.__talkCctvPos || null; } catch (e0) {}
    if (!p || !isFinite(p.lat)) { try { p = (window.__rk829 && window.__rk829.pos) || null; } catch (e1) {} }
    if (!p || !isFinite(p.lat)) { try { p = talkState().mapPos || window.__talkMapCoord || null; } catch (e2) {} }
    if (p && isFinite(p.lat) && isFinite(p.lng)) return { lat: Number(p.lat), lng: Number(p.lng), name: p.name || '' };
    return { lat: 37.3345, lng: 126.8636, name: '' };
  }
  function regionShort() {
    var cands = [];
    try { if (window.__rk829 && window.__rk829.region) cands.push(window.__rk829.region); } catch (e0) {}
    try { cands.push(regionShort._nm || ''); } catch (e1) {}
    try { var mp = talkState().mapPos; if (mp && mp.name) cands.push(mp.name); } catch (e2) {}
    try { if (window.__talkMapCoord && window.__talkMapCoord.name) cands.push(window.__talkMapCoord.name); } catch (e3) {}
    for (var i = 0; i < cands.length; i++) {
      var nm = String(cands[i] || '').trim(); if (!nm) continue;
      if (/^(현위치|내 위치|현재 위치|위치 확인.*|—)$/.test(nm)) continue;
      var parts = nm.split(/\s+/);
      for (var j = 0; j < parts.length; j++) {
        var w = parts[j];
        if (/(시|군|구)$/.test(w) && w.length >= 2 && w.length <= 5 && !/(특별시|광역시|특별자치)/.test(w)) {
          return w.replace(/(시|군|구)$/, '');
        }
      }
    }
    return '내 주변';
  }
  function ensureCctvHead(host) {
    var hd = id('rk847CctvHead');
    if (!hd) {
      hd = document.createElement('div'); hd.id = 'rk847CctvHead';
      hd.innerHTML = '<span class="rk847-cctv-ttl">도로 CCTV</span>'
        + '<span class="rk847-seg" role="tablist" aria-label="고속도로 · 국도 CCTV 10곳">'
        + '<button type="button" role="tab" data-rk847-tab="hw">고속도로 · 안산 인근 10곳</button>'
        + '<button type="button" role="tab" data-rk847-tab="rd">국도 · 안산 인근 10곳</button>'
        + '</span>';
      host.insertBefore(hd, host.firstChild);
      hd.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk847-tab]') : null;
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        setCctvTab(b.getAttribute('data-rk847-tab'), true);
      });
    }
    var reg = regionShort();
    qa('[data-rk847-tab]', hd).forEach(function (b) {
      var k = b.getAttribute('data-rk847-tab');
      var tx = (k === 'hw' ? '고속도로' : '국도') + ' · ' + reg + ' 인근 10곳';
      if (b.textContent !== tx) b.textContent = tx;
      var on = (k === S.cctv.tab);
      if (b.classList.contains('is-on') !== on) b.classList.toggle('is-on', on);
      if (b.getAttribute('aria-selected') !== (on ? 'true' : 'false')) b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    return hd;
  }
  function cctvFetch(tab, force) {
    var p = curPos();
    var url = W + '/api/cctv?lat=' + Number(p.lat).toFixed(5) + '&lng=' + Number(p.lng).toFixed(5) + '&radiusKm=45&limit=24&road=' + tab;
    S.cctv.fetching |= (tab === 'hw' ? 1 : 2);
    S.cctv.fetchErr = '';
    fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) {
      var items = (j && j.items) ? j.items.slice(0, 10) : [];
      if (!force && S.cctv.items[tab] && S.cctv.items[tab].length && !items.length) items = S.cctv.items[tab];
      S.cctv.items[tab] = items;
      S.cctv.gen++;
      log('CctvFetch', { tab: tab, n: items.length, at: now() });
    }).catch(function (e) {
      S.cctv.fetchErr = String(e || 'fetch');
      S.cctv.items[tab] = S.cctv.items[tab] || [];
      S.cctv.gen++;
    }).then(function () { S.cctv.fetching &= ~(tab === 'hw' ? 1 : 2); });
  }
  function setCctvTab(tab, refetch) {
    if (tab !== 'hw' && tab !== 'rd') return S.cctv.tab;
    S.cctv.tab = tab; S.cctv.active = -1;
    if (refetch || !S.cctv.items[tab]) cctvFetch(tab, false);
    S.cctv.gen++;
    var g = id('cctvGrid'); if (g) g.removeAttribute('data-rk847');
    return tab;
  }
  function startPlay(card) {
    var v = q('video', card); if (!v) return;
    try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e) {}
  }
  function pauseCard(card) {
    var v = q('video', card);
    if (v) { try { v.pause(); } catch (e) {} }
  }
  function cctvPlayback() {
    var cards = qa('#cctvGrid .tr-cctv-card[data-rk847-card]');
    var act = S.cctv.active;
    cards.forEach(function (c) {
      var idx = Number(c.getAttribute('data-idx'));
      if (act >= 0) { if (idx === act) startPlay(c); else pauseCard(c); }
      else if (c.getAttribute('data-rk847-vis') === '1') startPlay(c);
      else pauseCard(c);
    });
  }
  var cctvIO = null;
  function bindCctvObserver() {
    try { if (cctvIO) { cctvIO.disconnect(); cctvIO = null; } } catch (e0) {}
    if (!('IntersectionObserver' in window)) return;
    cctvIO = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) {
        var c = en.target;
        c.setAttribute('data-rk847-vis', en.isIntersecting ? '1' : '0');
        if (!en.isIntersecting || S.cctv.active >= 0) pauseCard(c);
        else if (S.cctv.active < 0 && en.isIntersecting) startPlay(c);
      });
      log('CctvIO', { n: ents.length, at: now(), vis: qa('#cctvGrid .tr-cctv-card[data-rk847-card][data-rk847-vis="1"]').length });
    }, { root: null, threshold: 0.45 });
    qa('#cctvGrid .tr-cctv-card[data-rk847-card]').forEach(function (c) { try { cctvIO.observe(c); } catch (e1) {} });
  }
  function cctvRender(grid, items, sig) {
    /* 이전 카드 정리 */
    try { if (cctvIO) cctvIO.disconnect(); } catch (e0) {}
    stopCctvRec(true);
    grid.innerHTML = '';
    S.cctv.cards = Math.min(10, items.length);
    S.cctv.active = -1; S.cctv.rec = null;
    items.slice(0, 10).forEach(function (it, i) {
      var card = document.createElement('button');
      card.type = 'button'; card.className = 'tr-cctv-card is-loading'; card.setAttribute('data-idx', i);
      card.setAttribute('data-rk847-card', '1');
      card.setAttribute('aria-label', (it.name || '도로 CCTV') + ' — 톡 하면 녹화·캡처·저장, 한 번 더 톡 하면 전체화면');
      var media = document.createElement('span'); media.className = 'tr-cctv-media';
      if (it.kind === 'img') {
        var im = document.createElement('img'); im.alt = it.name || 'CCTV';
        im.onload = function () { card.classList.add('is-ready'); card.classList.remove('is-loading'); };
        im.onerror = function () { card.classList.add('is-dead'); var lx = q('.tr-cctv-loadtx', card); if (lx) lx.textContent = '연결 지연'; };
        im.src = it.stream; media.appendChild(im);
      } else {
        var v = document.createElement('video'); v.muted = true; v.defaultMuted = true; v.setAttribute('muted', ''); v.playsInline = true; v.setAttribute('playsinline', '');
        v.autoplay = true; v.preload = 'metadata'; v.setAttribute('aria-label', it.name || 'CCTV');
        v.addEventListener('loadeddata', function () { card.classList.add('is-ready'); card.classList.remove('is-loading'); }, { once: true });
        v.addEventListener('playing', function () { card.classList.add('is-ready'); card.classList.remove('is-loading'); }, { once: true });
        v.addEventListener('error', function () { card.classList.add('is-dead'); var lx = q('.tr-cctv-loadtx', card); if (lx) lx.textContent = '연결 지연'; }, { once: true });
        if (it.kind === 'hls' && window.Hls && window.Hls.isSupported()) {
          try { var h = new window.Hls({ capLevelToPlayerSize: true }); h.loadSource(it.stream); h.attachMedia(v); card._rk847Hls = h; }
          catch (eH) { try { v.src = it.stream; } catch (eH2) {} }
        } else { try { v.src = it.stream; } catch (eV) {} }
        media.appendChild(v);
      }
      var ld = document.createElement('span'); ld.className = 'tr-cctv-load';
      ld.innerHTML = '<span class="tr-cctv-loadtx">불러오는 중...</span>'; media.appendChild(ld);
      var act = document.createElement('span'); act.className = 'rk847-act'; act.setAttribute('role', 'group'); act.setAttribute('aria-label', '녹화 · 캡처 · 저장');
      act.innerHTML = '<button type="button" data-rk847-act="rec" aria-label="녹화"><i aria-hidden="true">●</i>녹화</button>'
        + '<button type="button" data-rk847-act="shot" aria-label="캡처">캡처</button>'
        + '<button type="button" data-rk847-act="save" aria-label="저장">저장</button>';
      media.appendChild(act);
      var rd = document.createElement('span'); rd.className = 'rk847-recdot'; rd.innerHTML = '<i aria-hidden="true"></i><span>REC 00:00</span>'; media.appendChild(rd);
      var cap = document.createElement('span'); cap.className = 'tr-cctv-cap';
      var nm = document.createElement('span'); nm.className = 'tr-cctv-name'; nm.textContent = it.name || '도로 CCTV';
      var dd = document.createElement('span'); dd.className = 'tr-cctv-d'; dd.textContent = (it.distKm != null && isFinite(Number(it.distKm)) && it.distKm !== '' ? it.distKm + 'km' : '');
      cap.appendChild(nm); cap.appendChild(dd);
      card.appendChild(media); card.appendChild(cap);
      card._rk847It = it;
      grid.appendChild(card);
    });
    grid.setAttribute('data-rk847', sig);
    grid.setAttribute('data-rk847-tab', S.cctv.tab);
    try { grid.style.setProperty('--cctv-rows', '5'); } catch (eR) {}
    bindCctvObserver();
    setTimeout(cctvPlayback, 60);
    log('CctvRender', { tab: S.cctv.tab, n: S.cctv.cards, at: now() });
  }
  function cctvSetActive(idx) {
    var cards = qa('#cctvGrid .tr-cctv-card[data-rk847-card]');
    if (S.cctv.active === idx) idx = -1;
    S.cctv.active = idx;
    cards.forEach(function (c) {
      var i = Number(c.getAttribute('data-idx'));
      c.classList.toggle('rk847-active', i === idx);
      c.setAttribute('aria-pressed', i === idx ? 'true' : 'false');
    });
    cctvPlayback();
    log('CctvActive', { idx: idx, at: now() });
    return idx;
  }
  function dlFile(name, href) {
    try {
      var a = document.createElement('a'); a.href = href; a.download = name; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { a.remove(); } catch (e) {} }, 500);
      return true;
    } catch (e) { return false; }
  }
  function tsName(prefix, ext) {
    var d = new Date(); function p2(n) { return (n < 10 ? '0' : '') + n; }
    return '렉카연대_CCTV_' + prefix + '_' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '_' + p2(d.getHours()) + p2(d.getMinutes()) + p2(d.getSeconds()) + '.' + (ext || 'jpg');
  }
  function cctvFrameDataUrl(card) {
    var v = q('video', card) || q('img', card);
    if (!v) return '';
    try {
      var w = v.videoWidth || v.naturalWidth || 640, h = v.videoHeight || v.naturalHeight || 360;
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      var g = cv.getContext('2d'); g.drawImage(v, 0, 0, w, h);
      return cv.toDataURL('image/jpeg', 0.9);
    } catch (e) { return ''; }
  }
  function cctvCapture(card, kind) {
    var url = cctvFrameDataUrl(card);
    if (!url) { camToast('지금은 캡처할 화면이 없어요'); return false; }
    var name = tsName(kind === 'save' ? '저장' : '캡처');
    var ok = false;
    try { if (window.__rk844 && window.__rk844.gallerySaveOrShare) { window.__rk844.gallerySaveOrShare(url, name, false); ok = true; } } catch (e0) {}
    if (!ok) ok = dlFile(name, url);
    saveLog('saved', (window.__rk847_log && window.__rk847_log.saved) || []);
    try { (window.__rk847_log = window.__rk847_log || {}).saved = ((window.__rk847_log || {}).saved || []).concat([{ kind: kind, name: name, at: now() }]); } catch (e1) {}
    camToast(kind === 'save' ? 'CCTV 화면을 저장했어요' : 'CCTV 화면을 캡처했어요');
    log('Capture', { kind: kind, name: name, at: now() });
    return true;
  }
  function cctvStartRec(card) {
    var v = q('video', card);
    if (!v) return false;
    try {
      if (typeof MediaRecorder === 'undefined' || !v.captureStream) throw new Error('no-media-recorder');
      var st = v.captureStream();
      var mr = new MediaRecorder(st);
      var chunks = [];
      mr.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
      var rec = { card: card, mr: mr, chunks: chunks, t0: now(), timer: 0 };
      mr.onstop = function () {
        try {
          var blob = new Blob(chunks, { type: mr.mimeType || 'video/webm' });
          var u = URL.createObjectURL(blob); var nm = tsName('녹화', 'webm'); dlFile(nm, u);
          try { setTimeout(function () { URL.revokeObjectURL(u); }, 4000); } catch (e0) {}
          try { (window.__rk847_log = window.__rk847_log || {}).saved = ((window.__rk847_log || {}).saved || []).concat([{ kind: 'rec', name: nm, bytes: blob.size, at: now() }]); } catch (e1) {}
          camToast('CCTV 녹화를 저장했어요');
        } catch (e2) {}
      };
      mr.start(1000);
      rec.timer = setInterval(function () {
        var s = Math.floor((now() - rec.t0) / 1000);
        var tx = q('.rk847-recdot span', card);
        if (tx) tx.textContent = 'REC ' + (s < 10 ? '0' + s : s) + '초';
      }, 500);
      card.classList.add('is-rec');
      S.cctv.rec = rec;
      log('Rec', { on: true, at: now() });
      return true;
    } catch (e) {
      camToast('이 브라우저에서는 녹화를 시작할 수 없어요');
      log('RecErr', String(e));
      return false;
    }
  }
  function stopCctvRec(silent) {
    var r = S.cctv.rec; if (!r) return false;
    S.cctv.rec = null;
    try { clearInterval(r.timer); } catch (e0) {}
    try { if (r.mr && r.mr.state !== 'inactive') r.mr.stop(); } catch (e1) {}
    try { r.card.classList.remove('is-rec'); var tx = q('.rk847-recdot span', r.card); if (tx) tx.textContent = 'REC 00:00'; } catch (e2) {}
    log('Rec', { on: false, silent: !!silent, at: now() });
    return true;
  }
  function cctvCardClick(card, target) {
    var actBtn = target && target.closest ? target.closest('[data-rk847-act]') : null;
    if (actBtn) {
      var k = actBtn.getAttribute('data-rk847-act');
      if (k === 'rec') { if (card.classList.contains('is-rec')) stopCctvRec(); else cctvStartRec(card); }
      else if (k === 'shot') cctvCapture(card, 'shot');
      else if (k === 'save') cctvCapture(card, 'save');
      return;
    }
    var idx = Number(card.getAttribute('data-idx'));
    if (S.cctv.active !== idx) { cctvSetActive(idx); return; }
    /* 2번째 탭 → 100% 전체화면 */
    var ok = false;
    try { ok = !!(window.__rk826 && window.__rk826.openTile && window.__rk826.openTile(idx)); } catch (e0) {}
    if (ok) { S.cctv.fsTile = false; log('FsOpen', { idx: idx, at: now() }); }
  }
  /* ── 100% 전체화면 핀치 줌 1.0~4.0× · 꽉 채우기/원본 ── */
  function ensureFsUI() {
    if (!id('rk847FsZoom')) {
      var z = document.createElement('div'); z.id = 'rk847FsZoom'; z.className = 'rk846-zoom-num is-wide';
      z.setAttribute('aria-live', 'polite'); z.textContent = '1.0×';
      document.body.appendChild(z);
    }
    if (!id('rk847FsBadge')) {
      var b = document.createElement('div'); b.id = 'rk847FsBadge'; b.setAttribute('role', 'status'); b.textContent = '';
      document.body.appendChild(b);
    }
  }
  function fsTileNow() {
    var fs = id('rk826Fs'); if (!fs || fs.hidden) return null;
    return q('#rk826Fs .rk826-fs-top > .tr-cctv-card.rk826-fs-tile');
  }
  function applyFs() {
    var tile = fsTileNow(); if (!tile) return;
    var media = q('.tr-cctv-media', tile);
    if (media) { try { media.style.transformOrigin = '50% 50%'; media.style.transform = 'translate(' + S.cctv.pan.x + 'px,' + S.cctv.pan.y + 'px) scale(' + S.cctv.zoom.toFixed(2) + ')'; } catch (e0) {} }
    tile.classList.toggle('rk847-cover', S.cctv.fit === 'cover');
    var zl = id('rk847FsZoom');
    if (zl) {
      zl.textContent = S.cctv.zoom.toFixed(1) + '×';
      zl.className = 'rk846-zoom-num ' + (S.cctv.zoom < 1.5 ? 'is-wide' : (S.cctv.zoom < 3 ? 'is-mid' : 'is-high')) + ' is-on';
    }
  }
  function cctvSetZoom(v) {
    S.cctv.zoom = clamp(Math.round((Number(v) || 1) * 10) / 10, 1, 4);
    if (S.cctv.zoom <= 1.01) S.cctv.pan = { x: 0, y: 0 };
    applyFs();
    return S.cctv.zoom;
  }
  function cctvToggleFit() {
    S.cctv.fit = (S.cctv.fit === 'cover') ? 'contain' : 'cover';
    applyFs();
    var b = id('rk847FsBadge');
    if (b) { b.textContent = (S.cctv.fit === 'cover') ? '꽉 채우기' : '원본 비율'; b.classList.add('is-on'); clearTimeout(cctvToggleFit._t); cctvToggleFit._t = setTimeout(function () { try { b.classList.remove('is-on'); } catch (e) {} }, 1200); }
    log('Fit', { fit: S.cctv.fit, at: now() });
    return S.cctv.fit;
  }
  function bindFsEvents() {
    var fs = id('rk826Fs'); if (!fs || fs.__rk847fs) return; fs.__rk847fs = 1;
    var G = { z0: 1, d0: 0, x0: 0, y0: 0, px0: 0, py0: 0, pinch: false, moved: false, t0: 0, sx: 0, sy: 0 };
    function dist(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
    fs.addEventListener('touchstart', function (e) {
      if (!fsTileNow()) return;
      var t = e.touches || [];
      if (t.length === 2) { G.pinch = true; G.d0 = Math.max(1, dist(t)); G.z0 = S.cctv.zoom; G.moved = true; }
      else if (t.length === 1) { G.pinch = false; G.moved = false; G.t0 = now(); G.sx = t[0].clientX; G.sy = t[0].clientY; G.x0 = t[0].clientX; G.y0 = t[0].clientY; G.px0 = S.cctv.pan.x; G.py0 = S.cctv.pan.y; }
    }, { passive: true });
    fs.addEventListener('touchmove', function (e) {
      if (!fsTileNow()) return;
      var t = e.touches || [];
      if (t.length === 2 && G.pinch) {
        var ratio = dist(t) / G.d0;
        cctvSetZoom(G.z0 * ratio);
        try { e.preventDefault(); } catch (e0) {}
      } else if (t.length === 1 && S.cctv.zoom > 1.01) {
        var dx = t[0].clientX - G.x0, dy = t[0].clientY - G.y0;
        if (Math.abs(dx) + Math.abs(dy) > 8) G.moved = true;
        S.cctv.pan = { x: G.px0 + dx, y: G.py0 + dy };
        applyFs();
        try { e.preventDefault(); } catch (e1) {}
      }
    }, { passive: false });
    fs.addEventListener('touchend', function (e) {
      if (!fsTileNow()) return;
      var t = e.touches || [];
      if (t.length < 2) G.pinch = false;
      if (t.length === 0 && !G.moved && (now() - G.t0) < 420 && S.cctv.zoom <= 1.01) {
        var el = document.elementFromPoint(G.sx, G.sy);
        if (el && el.closest && el.closest('.tr-cctv-card.rk826-fs-tile') && !el.closest('.rk826-fs-bar')) cctvToggleFit();
      }
    });
  }
  function fsTick() {
    ensureFsUI();
    var tile = fsTileNow();
    if (tile) {
      if (!S.cctv.fsTile) {
        S.cctv.fsTile = true; S.cctv.zoom = 1; S.cctv.fit = 'contain'; S.cctv.pan = { x: 0, y: 0 };
        bindFsEvents();
      }
      applyFs();
    } else {
      if (S.cctv.fsTile) { S.cctv.fsTile = false; }
      var zl = id('rk847FsZoom'); if (zl && !zl.classList.contains('is-on') === false) zl.classList.remove('is-on');
      var bd = id('rk847FsBadge'); if (bd) bd.classList.remove('is-on');
    }
  }
  function cctvTick() {
    var view = String(talkState().view || '');
    if (view !== 'cctv') { if (S.cctv.playing !== false) { qa('#cctvGrid .tr-cctv-card video').forEach(function (v) { try { v.pause(); } catch (e) {} }); S.cctv.playing = false; } return; }
    S.cctv.playing = true;
    var host = q('.tr-view-cctv'); if (!host) return;
    ensureCctvHead(host);
    if (!S.cctv.items[S.cctv.tab] && !(S.cctv.fetching & (S.cctv.tab === 'hw' ? 1 : 2))) cctvFetch(S.cctv.tab, false);
    var items = S.cctv.items[S.cctv.tab];
    var grid = id('cctvGrid');
    if (!grid) return;
    /* 다른 렌더(기본 6칸 렌더)가 덮어썼으면 다시 우리 10칸으로 */
    if (items && items.length) {
      var sig = S.cctv.tab + ':' + items.length + ':' + S.cctv.gen;
      if (grid.getAttribute('data-rk847') !== sig) cctvRender(grid, items, sig);
    } else if (items && !items.length && grid.getAttribute('data-rk847') !== ('empty:' + S.cctv.tab)) {
      grid.setAttribute('data-rk847', 'empty:' + S.cctv.tab);
      grid.innerHTML = '<div class="tr-cctv-empty" style="grid-column:1/-1">' + (S.cctv.fetchErr ? 'CCTV 목록을 불러오지 못했어요 — 잠시 뒤 다시 시도해 주세요.' : '이 지역 CCTV 목록을 불러오는 중이에요…') + '</div>';
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [6] 경로 지도 · 전국 관제 — 5버튼 · 영상 추가 · 상단 슬라이드 업 패널
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureRouteBar() {
    var host = q('.tr-view-route'); if (!host) return null;
    var bar = id('rk847RouteBar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'rk847RouteBar'; bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', '지도 아래 5버튼 — 고속 · 국도 · 내위치 · 전국 · 영상');
      var defs = [['hw', '고속', IC.road], ['rd', '국도', IC.rd], ['me', '내위치', IC.me], ['nw', '전국', IC.nw], ['vid', '영상', IC.vid]];
      bar.innerHTML = defs.map(function (d) { return '<button type="button" data-rk847-rb="' + d[0] + '" aria-label="' + d[1] + '">' + d[2] + '<span>' + d[1] + '</span></button>'; }).join('');
      host.appendChild(bar);
      bar.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk847-rb]') : null;
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        routeBarAct(b.getAttribute('data-rk847-rb'));
      });
    }
    var nwOn = !!talkState().nationwide;
    qa('button', bar).forEach(function (b) {
      var k = b.getAttribute('data-rk847-rb');
      var on = (k === 'nw' && nwOn);
      if (b.classList.contains('is-on') !== on) b.classList.toggle('is-on', on);
    });
    return bar;
  }
  function routeBarAct(k) {
    if (k === 'hw' || k === 'rd') { setCctvTab(k, true); try { window.__talk.openView('cctv'); } catch (e0) {} return; }
    if (k === 'nw') { var ob = id('routeBarObs'); if (ob) { try { ob.click(); } catch (e1) {} } return; }
    if (k === 'me') {
      var p = curPos();
      try { if (window.__talk && window.__talk.openView) window.__talk.openView('route'); } catch (e2) {}
      try { if (window.__talk && window.__talk.updateMapCoord) window.__talk.updateMapCoord(p.lat, p.lng, p.name || ''); } catch (e3) {}
      var sub = id('routeSub'); if (sub) sub.textContent = '내 위치 주변 지도';
      return;
    }
    if (k === 'vid') { openVidSheet(); return; }
  }
  function ensureVidSheet() {
    var sh = id('rk847VidSheet');
    if (sh) return sh;
    sh = document.createElement('div'); sh.id = 'rk847VidSheet'; sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-label', '영상 추가 — 검색 · 말하기 · 카메라 위치 선택');
    sh.innerHTML = '<div class="rk847-vs-card">'
      + '<div class="rk847-vs-hd"><b>영상 추가</b><span>실제 도로 CCTV를 지도 위에 띄워요</span><button type="button" class="rk847-vs-x" id="rk847VsX" aria-label="닫기">✕</button></div>'
      + '<button type="button" class="rk847-vs-opt" data-rk847-vs="search"><span class="ic">' + IC.search + '</span><span class="tx"><b>검색</b><i>노선 · 터널 · 지역명을 직접 입력</i></span></button>'
      + '<div class="rk847-vs-search"><input id="rk847VsIn" type="text" placeholder="예: 조남분기점 · 서해안" aria-label="CCTV 검색어"><button type="button" id="rk847VsGo">찾기</button></div>'
      + '<button type="button" class="rk847-vs-opt" data-rk847-vs="voice"><span class="ic">' + IC.mic + '</span><span class="tx"><b>말하기</b><i>지역 · IC · 도로명을 말하면 자동 매칭</i></span></button>'
      + '<button type="button" class="rk847-vs-opt" data-rk847-vs="pick"><span class="ic">' + IC.pin + '</span><span class="tx"><b>카메라 위치 선택</b><i>지도 위 원하는 곳을 톡 → 가장 가까운 CCTV</i></span></button>'
      + '<div class="rk847-vs-msg" id="rk847VsMsg"></div>'
      + '</div>';
    document.body.appendChild(sh);
    sh.addEventListener('click', function (e) {
      if (e.target === sh) { closeVidSheet(); return; }
      var x = e.target.closest && e.target.closest('#rk847VsX'); if (x) { closeVidSheet(); return; }
      var go = e.target.closest && e.target.closest('#rk847VsGo'); if (go) { vidSearchGo(); return; }
      var op = e.target.closest && e.target.closest('[data-rk847-vs]'); if (!op) return;
      var k = op.getAttribute('data-rk847-vs');
      if (k === 'search') { sh.classList.add('is-search'); var i = id('rk847VsIn'); if (i) { try { i.focus(); } catch (e0) {} } return; }
      if (k === 'voice') {
        closeVidSheet();
        try { if (window.__talk && window.__talk.startRec) window.__talk.startRec(); } catch (e1) {}
        vidMsg('말씀하세요 — 예: “조남분기점 영상 보여줘”');
        return;
      }
      if (k === 'pick') { closeVidSheet(); startPick(); return; }
    });
    var inp = id('rk847VsIn');
    if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); vidSearchGo(); } });
    return sh;
  }
  function vidMsg(t) { var m = id('rk847VsMsg'); if (m) m.textContent = t || ''; }
  function openVidSheet() {
    var sh = ensureVidSheet(); sh.classList.add('is-on'); sh.classList.remove('is-search');
    vidMsg('');
    S.route.sheet = true;
    return true;
  }
  function closeVidSheet() {
    var sh = id('rk847VidSheet'); if (sh) { sh.classList.remove('is-on'); sh.classList.remove('is-search'); }
    S.route.sheet = false;
  }
  function vidSearchGo() {
    var i = id('rk847VsIn'); var qv = i ? String(i.value || '').trim() : '';
    if (!qv) { vidMsg('노선·터널·지역명을 적어 주세요 — 예: 조남분기점'); return; }
    vidMsg('찾는 중…');
    routeVideoByName(qv).then(function (it) {
      if (it) { closeVidSheet(); showTopVideo(it, '검색: ' + qv); }
      else vidMsg('“' + qv + '”에 맞는 CCTV를 찾지 못했어요. 다른 이름으로 해 보세요.');
    });
  }
  function fetchRouteLists(lat, lng) {
    var urls = ['hw', 'rd'].map(function (k) {
      return fetch(W + '/api/cctv?lat=' + Number(lat).toFixed(5) + '&lng=' + Number(lng).toFixed(5) + '&radiusKm=70&limit=24&road=' + k, { cache: 'no-store' })
        .then(function (r) { return r.json(); }).then(function (j) { return (j && j.items) || []; }).catch(function () { return []; });
    });
    S.route.reqs++;
    return Promise.all(urls).then(function (arr) { return arr[0].concat(arr[1]); });
  }
  function normQ(s) { return String(s || '').replace(/\s+/g, '').replace(/(아이씨|나들목)$/i, 'IC').toLowerCase(); }
  function routeVideoByName(qv) {
    var core = normQ(qv).replace(/(ic|jc|tg)$/, '');
    var p = curPos();
    return fetchRouteLists(p.lat, p.lng).then(function (list) {
      var hit = null, best = -1;
      list.forEach(function (it) {
        var nm = normQ(it.name);
        var sc = nm.indexOf(core) >= 0 ? (100 - nm.indexOf(core)) : (core && nm.indexOf(core.slice(0, 2)) >= 0 ? 20 : -1);
        if (sc > best) { best = sc; hit = it; }
      });
      if (best < 0) return null;
      log('RouteMatch', { q: qv, hit: hit.name, at: now() });
      return hit;
    });
  }
  function haversine(a1, o1, a2, o2) {
    var R = 6371, dLat = (a2 - a1) * Math.PI / 180, dLng = (o2 - o1) * Math.PI / 180;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a1 * Math.PI / 180) * Math.cos(a2 * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
  }
  function mercX(lng, world) { return (lng + 180) / 360 * world; }
  function mercY(lat, world) { var s = Math.sin(lat * Math.PI / 180); s = Math.max(-0.9999, Math.min(0.9999, s)); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * world; }
  function mapLatLngAt(clientX, clientY) {
    var s = talkState(); var map = id('routeMap'); if (!map) return null;
    var r = map.getBoundingClientRect(); var z, c;
    if (s.nationwide) { z = 7; c = s.nwCenter || { lat: 36.35, lng: 127.8 }; }
    else if (s.route) { var rv = s.routeView || s.routeFit; if (!rv) return null; z = rv.z || 11; c = { lat: rv.lat, lng: rv.lng }; }
    else { var bm = s.baseMap || s.mapPos; if (!bm) return null; z = bm.z || 11; c = { lat: bm.lat, lng: bm.lng }; }
    var world = 256 * Math.pow(2, z);
    var cx = mercX(c.lng, world) + (clientX - (r.left + r.width / 2));
    var cy = mercY(c.lat, world) + (clientY - (r.top + r.height / 2));
    var lng = cx / world * 360 - 180;
    var sn = Math.PI - 2 * Math.PI * cy / world;
    var lat = Math.atan(Math.sinh(sn)) * 180 / Math.PI;
    return { lat: lat, lng: lng };
  }
  function startPick() {
    S.route.pick = true;
    document.documentElement.setAttribute('data-rk847-pick', '1');
    var host = q('.tr-view-route'); if (host) {
      host.classList.add('rk847-picking');
      if (!id('rk847PickTip')) { var t = document.createElement('div'); t.id = 'rk847PickTip'; t.textContent = '지도에서 카메라를 찾을 곳을 톡 하세요'; host.appendChild(t); }
    }
    log('PickStart', { at: now() });
  }
  function stopPick() {
    S.route.pick = false;
    document.documentElement.removeAttribute('data-rk847-pick');
    var host = q('.tr-view-route'); if (host) host.classList.remove('rk847-picking');
  }
  function routePickAt(x, y) {
    var ll = mapLatLngAt(x, y); if (!ll) { stopPick(); return Promise.resolve(null); }
    stopPick();
    vidMsg('가장 가까운 CCTV를 찾는 중…');
    return fetchRouteLists(ll.lat, ll.lng).then(function (list) {
      if (!list.length) { camToast('이 위치 근처 CCTV를 찾지 못했어요'); return null; }
      var best = null, bd = 1e9;
      list.forEach(function (it) {
        if (!isFinite(it.lat) || !isFinite(it.lng)) return;
        var d = haversine(ll.lat, ll.lng, Number(it.lat), Number(it.lng));
        if (d < bd) { bd = d; best = it; }
      });
      if (!best) return null;
      best = Object.assign({}, best, { distKm: Math.round(bd * 10) / 10 });
      showTopVideo(best, '지도에서 고른 위치 기준 가장 가까운 CCTV');
      log('PickHit', { lat: ll.lat, lng: ll.lng, name: best.name, distKm: best.distKm, at: now() });
      return best;
    });
  }
  function hideTopVideo() {
    var tv = id('rk847TopVid'); if (tv) tv.classList.remove('is-on');
    try { if (S.route.hls) { S.route.hls.destroy(); S.route.hls = null; } } catch (e0) {}
    var v = q('#rk847TopVid video'); if (v) { try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e1) {} }
    S.route.top = null;
    log('TopVid', { on: false, at: now() });
  }
  function showTopVideo(it, why) {
    if (!it) return false;
    var host = q('.tr-view-route'); if (!host) return false;
    var tv = id('rk847TopVid');
    if (!tv) {
      tv = document.createElement('div'); tv.id = 'rk847TopVid'; tv.setAttribute('role', 'region'); tv.setAttribute('aria-label', '추가한 CCTV 영상 — 아래 지도는 그대로');
      tv.innerHTML = '<div class="rk847-tv-hd"><b id="rk847TvName"></b><span class="live"><i aria-hidden="true"></i>LIVE</span><button type="button" class="rk847-tv-x" id="rk847TvX" aria-label="영상 닫기">✕</button></div>'
        + '<div class="rk847-tv-media" id="rk847TvMedia"></div>'
        + '<div class="rk847-tv-msg" id="rk847TvMsg"></div>';
      host.appendChild(tv);
      var x = id('rk847TvX'); if (x) x.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); hideTopVideo(); });
    }
    var nm = id('rk847TvName'); if (nm) nm.textContent = (it.name || '도로 CCTV') + (it.distKm != null ? ' · ' + it.distKm + 'km' : '');
    var msg = id('rk847TvMsg'); if (msg) { msg.textContent = why || '추가한 CCTV 영상'; msg.hidden = false; }
    var media = id('rk847TvMedia'); media.innerHTML = '';
    try { if (S.route.hls) { S.route.hls.destroy(); S.route.hls = null; } } catch (e0) {}
    if (it.kind === 'img' || /\.(jpg|jpeg|png)(\?|$)/i.test(String(it.url || ''))) {
      var im = document.createElement('img'); im.alt = it.name || 'CCTV'; im.src = it.stream || it.url; media.appendChild(im);
    } else {
      var v = document.createElement('video'); v.muted = true; v.setAttribute('muted', ''); v.playsInline = true; v.setAttribute('playsinline', ''); v.autoplay = true; v.controls = false;
      if (it.kind === 'hls' && window.Hls && window.Hls.isSupported()) {
        try { var h = new window.Hls({ capLevelToPlayerSize: true }); h.loadSource(it.stream); h.attachMedia(v); S.route.hls = h; } catch (eH) { try { v.src = it.stream; } catch (eH2) {} }
      } else { try { v.src = it.stream; } catch (eV) {} }
      v.addEventListener('error', function () { var mm = id('rk847TvMsg'); if (mm) { mm.textContent = '영상 연결이 지연돼요 — 다른 CCTV를 골라 보세요'; mm.hidden = false; } });
      media.appendChild(v);
      try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (eP) {}
    }
    tv.classList.add('is-on');
    S.route.top = it;
    log('TopVid', { on: true, name: it.name, why: why, at: now() });
    return true;
  }
  function routeTick() {
    var view = String(talkState().view || '');
    if (view !== 'route') { return; }
    ensureRouteBar();
    var s = talkState();
    var b = q('.tr-view-route > .tr-view-head b'), sub = id('routeSub');
    var wantB = s.nationwide ? '전국 관제' : '경로 지도';
    var wantSub = s.nationwide ? '전국을 한눈에' : null;
    if (b && b.textContent !== wantB) b.textContent = wantB;
    if (sub) {
      if (wantSub && sub.textContent !== wantSub) sub.textContent = wantSub;
      if (!wantSub && /전국 관제 지도/.test(sub.textContent)) sub.textContent = '내 위치 주변 지도';
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     [7] 공식채널 · 제보영상 — 댓글 상하 스크롤 · 확대
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureCmZoomBtn() {
    var hd = q('#rkOffCm .tr-off-cm-hd'); if (!hd) return null;
    var b = id('rk847CmZoom');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'rk847CmZoom'; b.className = 'rk847-cmzoom';
      b.setAttribute('aria-pressed', 'false');
      hd.appendChild(b);
      b.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        offZoom(!S.off.zoom);
      });
    }
    var on = S.off.zoom;
    b.innerHTML = IC.zoom + '<span>' + (on ? '축소' : '크게') + '</span>';
    b.setAttribute('aria-label', on ? '댓글 창 축소 — 원래 화면으로' : '댓글 창 크게 보기 — 위 썸네일 접고 댓글 확대');
    b.setAttribute('aria-pressed', on ? 'true' : 'false');
    return b;
  }
  function offZoom(on) {
    var sh = id('rkOffSheet'); if (!sh) return false;
    var want = !!on;
    if (want === S.off.zoom && sh.classList.contains('rk847-cmzoom-on') === want) return want;
    S.off.zoom = want;
    sh.classList.toggle('rk847-cmzoom-on', want);
    if (want) {
      try { if (window.rkHistPushFn) window.rkHistPushFn('rk847-cmzoom', function () { offZoom(false); }); } catch (e0) {}
    } else {
      try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk847-cmzoom'); } catch (e1) {}
    }
    ensureCmZoomBtn();
    var list = q('#rkOffCm .tr-off-cm-list');
    S.off.h = list ? Math.round(list.getBoundingClientRect().height) : 0;
    log('OffZoom', { on: want, listH: S.off.h, at: now() });
    return want;
  }
  function offTick() {
    var sh = id('rkOffSheet');
    if (sh && !sh.hidden) { ensureCmZoomBtn(); }
    else if (S.off.zoom) { S.off.zoom = false; if (sh) sh.classList.remove('rk847-cmzoom-on'); try { window.rkHistWithdraw && window.rkHistWithdraw('rk847-cmzoom'); } catch (e0) {} }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     클릭 가로채기 — window 캡처(문서 캡처 rk826 보다 먼저)
     ══════════════════════════════════════════════════════════════════════════ */
  window.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    /* 글씨 크기 버튼 — 채팅 전용 3단계 */
    if (t.closest('#uiModeBtn')) {
      try { e.preventDefault(); e.stopImmediatePropagation(); } catch (e0) {}
      cycleTxt(); stripBig();
      return;
    }
    /* 도로 CCTV 카드 — 1탭 활성(녹화·캡처·저장) / 2탭 전체화면 */
    var card = t.closest('#cctvGrid .tr-cctv-card');
    if (card && !t.closest('#rk826Fs')) {
      try { e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation(); } catch (e1) {}
      cctvCardClick(card, t);
      return;
    }
    /* 지도 위치 선택 모드 — 지도 위 아무 곳이나 톡 */
    if (S.route.pick && t.closest('#routeMap')) {
      try { e.preventDefault(); e.stopImmediatePropagation(); e.stopPropagation(); } catch (e2) {}
      routePickAt(e.clientX, e.clientY);
      return;
    }
    /* 100% 전체화면 영상 — 한 번 더 톡 하면 꽉 채우기 ↔ 원본 비율 (마우스 클릭) */
    if (t.closest('.tr-cctv-card.rk826-fs-tile') && !t.closest('.rk826-fs-bar') && !t.closest('.rk847-act')) {
      cctvToggleFit();
      return;
    }
  }, true);

  /* ═══════════════════════════════════════════════════════════════════════════
     주기 틱 · 옵저버 · 초기화
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    try {
      stripBig();
      gateTheme();
      paintTxtBtn();
      camTick();
      goldTick();
      cctvTick();
      fsTick();
      routeTick();
      offTick();
    } catch (e) { log('TickErr', String(e)); }
  }
  function init() {
    S.txt = loadTxt();
    applyTxt();
    stripBig();
    killDarkMedia();
    gateTheme();
    /* html 속성 변화(테마·화면) 감시 → 채팅 밖 밤 테마 즉시 낮으로 */
    try {
      var mo = new MutationObserver(function () {
        try {
          if (document.documentElement.classList.contains('rk-big')) stripBig();
          gateTheme();
        } catch (e0) {}
      });
      mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-rk846-theme', 'data-rk846-mode', 'data-rko', 'class'] });
    } catch (e1) {}
    tick();
    var delays = [80, 300, 800, 1600, 3000];
    delays.forEach(function (d) { setTimeout(function () { try { killDarkMedia(); tick(); } catch (e) {} }, d); });
    setInterval(tick, 320);
    setInterval(function () { if (S.darkMediaRuns < 400) killDarkMedia(); }, 2500);
    log('Init', { v: V, at: now() });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* 검증용 API */
  window.__rk847 = {
    ver: V,
    state: function () {
      var g = id('rk847Gold');
      return {
        txt: S.txt, theme: S.theme, chat: S.chat, chatNight: S.chatNight, cam: S.cam, view: S.view,
        gold: { on: S.goldOn, trig: S.goldTrig, has: !!g, cls: g ? g.className : '' },
        darkMediaRemoved: S.darkMediaRemoved, darkMediaRuns: S.darkMediaRuns,
        camSt: S.camSt, cctv: { tab: S.cctv.tab, cards: S.cctv.cards, active: S.cctv.active, rec: !!S.cctv.rec, zoom: S.cctv.zoom, fit: S.cctv.fit, gen: S.cctv.gen, fsTile: S.cctv.fsTile },
        route: { sheet: S.route.sheet, pick: S.route.pick, top: S.route.top ? S.route.top.name : null, reqs: S.route.reqs },
        off: { zoom: S.off.zoom, listH: S.off.h }, say: S.say, log: window.__rk847_log || {}
      };
    },
    cycleTxt: cycleTxt, setTxt: setTxt,
    cctvTab: function (t) { return setCctvTab(t, true); }, cctvActive: cctvSetActive, cctvSetZoom: cctvSetZoom, cctvToggleFit: cctvToggleFit,
    goldClick: function () { return toggleTalkPanel('gold'); },
    openVidSheet: openVidSheet, closeVidSheet: closeVidSheet, routeVideoByName: routeVideoByName,
    routePickStart: startPick, routePickAt: routePickAt, stopPick: stopPick, showTopVideo: showTopVideo, hideTopVideo: hideTopVideo,
    offZoom: offZoom, killDarkMedia: killDarkMedia, gateTheme: gateTheme, chatVisible: chatVisible,
    cctvPauseAll: function () { qa('#cctvGrid .tr-cctv-card').forEach(pauseCard); },
    mapLatLngAt: mapLatLngAt
  };
})();
