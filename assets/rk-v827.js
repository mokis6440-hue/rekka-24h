/* ══════════════════════════════════════════════════════════════════════════════
   rk-v827.js — 54차 미리보기 보조 레이어 (로컬 전용 · 배포 보류 · 커밋/푸시 금지 · worker.js 무수정)
     ① 만능 카메라 하단 «통합 유리 독» (#rk827DockBox)
        · 아이콘/이모지 전부 제거(텍스트만) · 활성 시 불빛 점등(글로우 점/테두리)은 CSS(rk-v827.css)
        · [원본] 버튼도 옆 버튼과 같은 반투명 유리로 통일
        · 중간 줄 ↔ 셔터 줄 빈 세로 여백 0 (줄 높이를 실측해 bottom 을 맞물리게 재배치)
        · 3줄(모드 탭 · 보조 도구 · 초기화/촬영/저장·분석)을 하나의 반투명 유리 박스 + 얇은 유리 테두리로 묶음
     ② 경로 지도 [일반 | 위성] 1탭 전환 유리 버튼 (.rk827-map-layer · #rk827MapLayer)
        · 무료 타일 Esri World Imagery ↔ OpenStreetMap · 줌/핀/100% 확대/좌우 스와이프와 그대로 연동
        · 드래그·핀치로 지도가 다시 그려져도(MutationObserver) 현재 모드를 유지
     ③ [최우선] 최상위 전면 톡바 (#rk827Talk · z 2147483600)
        · 평소: 화면 왼쪽 가장자리 «투명도 약 15% 얇은 유리 막대» 하나만 (글씨 가림 0)
        · 톡 치면: 마이크(#rk827Mic) + 채팅 입력창(#rk827ChatIn · #rk827Send) 펼침 → 3초 뒤 다시 옅게 가라앉음
        · 유튜브 뷰 · CCTV 확대(#rk826Fs) · 지도 확대 · 카메라 · 문서스캔 · 브라우저 전체화면(fullscreenElement)
          어떤 화면이 전면을 덮어도 노출 · 전체화면 진입/종료 시 상태 복원 · LIFO 뒤로가기와 무관(히스토리 0겹)
        · v825 음성방 정면(방이 보일 때)은 숨김 · v824 플로팅 톡마이크와 위치가 겹치지 않음(왼쪽 가장자리)
     ④ 만능 카메라·문서스캔 말귀 보강 + 문서 표(테이블) 자동 인식·펴기
        · __talkCam.camContHandle / handleTalkText 를 감싸 짧은 말·구어체·오인식 보정
          (표 펴어줘 · 문서 펴 · 표 자동으로 펴 · 다시 찍 · 저장해 · 초기화 …)
        · 새로 찍은 사진이 «문서처럼 생겼으면» 버튼 없이 autoFlatten 자동 실행 → 원근 보정본으로 교체(원본 보존 · ↩ 되돌리기)
        · 표 격자선(가로·세로 긴 선) 자동 감지 → «표 자동 인식 · N행 × M열» 배지 + 상태 저장
        · 문서스캔(#rkd-scan) 안에 [말로 명령] 버튼 · 표 감지 안내 삽입
   검증용: window.__rk827.state() · dockState() · mapState() / setSat() / talkState() / expand() / collapse()
          / parseCmd() / flattenLast() / detectTable(url) / camToastMsg()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk827) return;
  var VERSION = '827';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function st() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function cs(el) { try { return el ? getComputedStyle(el) : null; } catch (e) { return null; } }
  function rect(el) { try { if (!el) return null; var r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; } catch (e) { return null; } }
  function camToastMsg(msg) {
    try {
      var el = id('ctCamToast');
      if (el) { el.textContent = String(msg || ''); el.classList.add('is-on'); clearTimeout(camToastMsg._t); camToastMsg._t = setTimeout(function () { try { el.classList.remove('is-on'); } catch (e0) {} }, 2600); }
      window.__rk827Toast = String(msg || '');
    } catch (e) {}
  }

  var F = {
    errors: 0, ticks: 0,
    flattenCmd: 0, flattenTries: 0, flattenFails: 0, autoFlat: 0,
    saveCmd: 0, reshootCmd: 0, clearCmd: 0, docFlatten: 0, docCmdHeard: 0,
    tableOk: 0, tableFails: 0, lastFlat: null, lastTable: null
  };

  /* ══════════════════════════════════════════════════════════════════════════════
     ① 만능 카메라 — 통합 유리 독
     ══════════════════════════════════════════════════════════════════════════════ */
  var DK = { sig: '', box: null, badge: null };

  function ensureDockBox() {
    var frame = id('ctCamFrame'); if (!frame) return null;
    var box = id('rk827DockBox');
    if (!box) {
      box = document.createElement('div'); box.id = 'rk827DockBox'; box.setAttribute('aria-hidden', 'true');
      try { frame.insertBefore(box, frame.firstChild); } catch (e0) { frame.appendChild(box); }
    } else if (box.parentNode !== frame) {
      try { frame.insertBefore(box, frame.firstChild); } catch (e1) {}
    }
    return box;
  }

  function ensureTableBadge() {
    var frame = id('ctCamFrame'); if (!frame) return null;
    var b = id('rk827TblBadge');
    if (!b) {
      b = document.createElement('div'); b.id = 'rk827TblBadge'; b.setAttribute('role', 'status'); b.setAttribute('aria-live', 'polite');
      frame.appendChild(b);
    } else if (b.parentNode !== frame) frame.appendChild(b);
    return b;
  }

  /* 이모지·아이콘은 CSS 로 숨기고, 텍스트로만 남는 글자(탭 이모지 · ↺)는 글자만 정리 */
  var TAB_LABEL = { photo: '사진', video: '영상', doc: '문서' };
  function cleanDockText() {
    var tabs = id('rk817bCamTabs');
    if (tabs) {
      qa('[data-rk817b-cam]', tabs).forEach(function (b) {
        var k = b.getAttribute('data-rk817b-cam'); var lb = TAB_LABEL[k];
        if (!lb) return;
        if (String(b.textContent || '').trim() !== lb) b.textContent = lb;
      });
    }
    var reset = id('ctCamReset');
    if (reset) {
      var tx = String(reset.textContent || '');
      if (/[↺↻⟲]/.test(tx) || tx.trim() !== '초기화') reset.textContent = '초기화';
    }
  }

  function setImp(el, prop, val) { try { el.style.setProperty(prop, val, 'important'); } catch (e) {} }

  /* 줄 높이를 실측해 빈 세로 여백 0 으로 맞물리게 쌓고, 3줄 전체를 감싸는 유리 박스를 배치 */
  function dockLayout() {
    var cam = id('ctCam'); if (!cam || cam.hidden) return;
    var frame = id('ctCamFrame'), bot = id('ctCamBot'), tools = id('ctCamTools'), tabs = id('rk817bCamTabs'), strip = id('ctShotStrip');
    if (!frame || !bot || !tools || !tabs) return;
    if (cam.getAttribute('data-mode') === 'pip') return;
    var botH = bot.offsetHeight, toolsH = tools.offsetHeight, tabsH = tabs.offsetHeight;
    if (botH < 20 || toolsH < 10 || tabsH < 10) return;
    var stripOn = !!(strip && !strip.hidden && strip.offsetHeight > 4);
    var stripH = stripOn ? strip.offsetHeight : 0;
    var BOT_B = 12;
    var toolsB = BOT_B + botH;
    var stripB = toolsB + toolsH;
    var tabsB = stripB + stripH;

    var sig = [botH, toolsH, tabsH, stripOn ? stripH : 0, frame.clientWidth, frame.clientHeight, innerWidth, innerHeight].join('|');
    if (sig !== DK.sig) {
      DK.sig = sig;
      setImp(bot, 'bottom', 'calc(env(safe-area-inset-bottom, 0px) + ' + BOT_B + 'px)');
      setImp(tools, 'bottom', 'calc(env(safe-area-inset-bottom, 0px) + ' + toolsB + 'px)');
      if (stripOn) setImp(strip, 'bottom', 'calc(env(safe-area-inset-bottom, 0px) + ' + stripB + 'px)');
      setImp(tabs, 'bottom', 'calc(env(safe-area-inset-bottom, 0px) + ' + tabsB + 'px)');
    }
    /* 박스 = 탭 줄 위 ~ 하단 독 아래 (6px 여유) */
    var box = ensureDockBox(); if (!box) return;
    var fr = frame.getBoundingClientRect(), tb = tabs.getBoundingClientRect(), bb = bot.getBoundingClientRect();
    var top = Math.round(tb.top - fr.top - 6), hgt = Math.round(bb.bottom - tb.top + 12);
    if (hgt < 40) return;
    if (box.style.top !== top + 'px' || box.style.height !== hgt + 'px') {
      box.style.bottom = 'auto'; box.style.top = top + 'px'; box.style.height = hgt + 'px';
    }
    var badge = ensureTableBadge();
    if (badge) {
      var bBot = Math.max(8, Math.round(fr.bottom - tb.top + 8));
      if (badge.style.bottom !== bBot + 'px') badge.style.bottom = bBot + 'px';
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     ② 경로 지도 — [일반 | 위성] 1탭 전환
     ══════════════════════════════════════════════════════════════════════════════ */
  var SAT_KEY = 'rk827_map_sat_v1';
  var MP = { sat: false, mo: null, moHost: null, toggles: 0, rewrites: 0 };
  try { MP.sat = (localStorage.getItem(SAT_KEY) === '1'); } catch (e0) {}

  function osmToEsri(src) {
    var m = String(src || '').match(/^https?:\/\/tile\.openstreetmap\.org\/(\d+)\/(\d+)\/(\d+)\.png/);
    if (!m) return src;
    return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + m[1] + '/' + m[3] + '/' + m[2];
  }
  function esriToOsm(src) {
    var m = String(src || '').match(/World_Imagery\/MapServer\/tile\/(\d+)\/(\d+)\/(\d+)/);
    if (!m) return src;
    return 'https://tile.openstreetmap.org/' + m[1] + '/' + m[3] + '/' + m[2] + '.png';
  }

  function syncLayerButtons() {
    qa('.rk827-map-layer [data-rk827-layer]').forEach(function (b) {
      var want = b.getAttribute('data-rk827-layer') === (MP.sat ? 'sat' : 'normal');
      b.classList.toggle('is-on', want);
      b.setAttribute('aria-pressed', want ? 'true' : 'false');
    });
    qa('.tr-view-route').forEach(function (rv) { rv.classList.toggle('rk827-sat', !!MP.sat); });
  }

  function applyTileMode(host) {
    var h = host || id('routeMap'); if (!h) return 0;
    var n = 0;
    qa('img.tr-tile', h).forEach(function (im) {
      var s = im.getAttribute('src') || '';
      if (MP.sat) {
        if (s.indexOf('tile.openstreetmap.org') >= 0) { im.setAttribute('src', osmToEsri(s)); n++; }
      } else {
        if (s.indexOf('arcgisonline.com') >= 0) { im.setAttribute('src', esriToOsm(s)); n++; }
      }
    });
    var at = q('.tr-map-attr', h);
    if (at) at.textContent = MP.sat ? '© Esri · Maxar · Earthstar Geographics' : '© OpenStreetMap';
    if (n) { MP.rewrites += n; try { window.__rk827TileRewrites = MP.rewrites; } catch (e0) {} }
    return n;
  }

  function ensureMapObserver() {
    var host = id('routeMap');
    if (!host) return;
    if (MP.moHost === host) return;
    if (MP.mo) { try { MP.mo.disconnect(); } catch (e0) {} MP.mo = null; }
    MP.moHost = host;
    try {
      MP.mo = new MutationObserver(function () {
        /* 지도가 다시 그려지면(줌·드래그·핀치·확대) 현재 모드 타일로 즉시 치환 */
        if (!MP.sat) { var at2 = q('.tr-map-attr', host); if (at2 && at2.textContent !== '© OpenStreetMap') at2.textContent = '© OpenStreetMap'; return; }
        setTimeout(function () { applyTileMode(host); }, 0);
      });
      MP.mo.observe(host, { childList: true, subtree: true });
    } catch (e1) {}
  }

  function ensureMapLayer() {
    var rv = q('#appViews > .tr-view-route') || q('.tr-view-route');
    if (!rv) return null;
    var box = id('rk827MapLayer');
    if (!box) {
      box = document.createElement('div'); box.id = 'rk827MapLayer'; box.className = 'rk827-map-layer';
      box.setAttribute('role', 'group'); box.setAttribute('aria-label', '지도 보기 전환 — 일반 · 위성');
      box.innerHTML = '<button type="button" data-rk827-layer="normal" aria-pressed="true">일반</button>'
        + '<button type="button" data-rk827-layer="sat" aria-pressed="false">위성</button>';
      box.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk827-layer]') : null;
        if (!b) return;
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        setSat(b.getAttribute('data-rk827-layer') === 'sat');
      }, true);
    }
    if (box.parentNode !== rv) rv.appendChild(box);
    /* 헤더(유리 바) 바로 아래에 붙인다 — 메인·옆 칸·100% 확대 어디서든 헤더·경로 요약과 겹침 0 */
    try {
      var hd = q(':scope > .tr-view-head', rv);
      if (hd) {
        var rr = rv.getBoundingClientRect(), hr = hd.getBoundingClientRect();
        var topPx = Math.max(6, Math.round(hr.bottom - rr.top + 6));
        var sm = q(':scope > #routeSum, :scope > .tr-route-sum', rv);
        if (sm && sm.offsetHeight > 4) {
          var sr = sm.getBoundingClientRect();
          if (topPx < sr.bottom - rr.top + 6 && (topPx + 42) > sr.top - rr.top) topPx = Math.round(sr.bottom - rr.top + 6);
        }
        if (box.style.top !== topPx + 'px' || box.getAttribute('data-top') !== String(topPx)) {
          box.style.top = topPx + 'px'; box.setAttribute('data-top', topPx);
        }
      }
    } catch (eHd) {}
    syncLayerButtons();
    return box;
  }

  function setSat(on) {
    MP.sat = !!on; MP.toggles++;
    try { localStorage.setItem(SAT_KEY, MP.sat ? '1' : '0'); } catch (e0) {}
    ensureMapLayer();
    syncLayerButtons();
    applyTileMode();
    try { window.__rk827LastSat = { sat: MP.sat, at: now(), tiles: qa('#routeMap img.tr-tile').length }; } catch (e1) {}
    return MP.sat;
  }
  function toggleSat() { return setSat(!MP.sat); }

  /* ══════════════════════════════════════════════════════════════════════════════
     ③ 최상위 전면 톡바 — 옅은 15% 유리 막대 → 톡 = 마이크 + 채팅 입력창 → 3초 뒤 가라앉음
     ══════════════════════════════════════════════════════════════════════════════ */
  var MIC_SVG = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>';
  var T = { el: null, open: false, deadline: 0, autoMs: 3000, taps: 0, expands: 0, collapses: 0, chats: 0, mics: 0, errors: 0, prevRoomFront: false, prevAuto: false };

  function ensureTalkBar() {
    if (T.el && T.el.isConnected) return T.el;
    var e = id('rk827Talk');
    if (!e) {
      e = document.createElement('div'); e.id = 'rk827Talk'; e.className = 'rk827-talk'; e.hidden = true;
      e.setAttribute('data-rk823-noswipe', '1');
      e.innerHTML = ''
        + '<button type="button" class="rk827-talk-faint" id="rk827TalkFaint" aria-label="톡 마이크 · 채팅 펼치기 — 톡 치면 마이크와 채팅 입력창이 열려요"></button>'
        + '<div class="rk827-talk-panel" role="group" aria-label="톡 마이크 · 채팅 입력">'
        + '  <button type="button" id="rk827Mic" aria-pressed="false" aria-label="톡으로 말하기">' + MIC_SVG + '</button>'
        + '  <input id="rk827ChatIn" type="text" placeholder="레키에게 말하기 · 글로 적어도 돼요" enterkeyhint="send" autocomplete="off" aria-label="레키에게 보낼 말 입력">'
        + '  <button type="button" id="rk827Send" aria-label="보내기">보내기</button>'
        + '</div>';
      (document.body || document.documentElement).appendChild(e);
      var fb = id('rk827TalkFaint');
      if (fb) fb.addEventListener('click', function (ev) { try { ev.preventDefault(); ev.stopPropagation(); } catch (e0) {} expandTalk('faint'); }, true);
      var mb = id('rk827Mic');
      if (mb) mb.addEventListener('click', function (ev) { try { ev.preventDefault(); ev.stopPropagation(); } catch (e0) {} toggleMic(); }, true);
      var sb = id('rk827Send');
      if (sb) sb.addEventListener('click', function (ev) { try { ev.preventDefault(); ev.stopPropagation(); } catch (e0) {} sendChat(); }, true);
      var ci = id('rk827ChatIn');
      if (ci) {
        ci.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { try { ev.preventDefault(); ev.stopPropagation(); } catch (e0) {} sendChat(); } });
        ci.addEventListener('input', function () { extendTalk(3000); });
      }
      var pn = q('.rk827-talk-panel', e);
      if (pn) pn.addEventListener('pointerdown', function () { extendTalk(3000); }, true);
    }
    T.el = e;
    return e;
  }

  function expandTalk(src) {
    var e = ensureTalkBar(); if (!e) return false;
    T.open = true; T.expands++; T.taps++;
    e.classList.add('is-open');
    extendTalk(T.autoMs);
    try { window.__rk827TalkLast = { src: src || 'tap', at: now(), autoMs: T.autoMs }; } catch (e0) {}
    return true;
  }

  function collapseTalk(reason) {
    var e = id('rk827Talk'); if (!e) return false;
    if (!T.open) return false;
    T.open = false; T.collapses++;
    e.classList.remove('is-open');
    try { var ci = id('rk827ChatIn'); if (ci && document.activeElement === ci) ci.blur(); } catch (e0) {}
    try { window.__rk827TalkCollapse = { reason: reason || 'timeout', at: now() }; } catch (e1) {}
    return true;
  }

  function extendTalk(ms) { T.deadline = now() + (ms || T.autoMs); }

  function toggleMic() {
    try {
      var t = window.__talk; if (!t) return false;
      var s = t.state || {};
      T.mics++; extendTalk(T.autoMs);
      if (s.rec) { try { t.stopRec('tap'); } catch (e0) {} return true; }
      var mb = id('micBtn');
      if (mb) { try { mb.click(); } catch (e1) {} }
      else if (typeof t.startRec === 'function') { try { t.startRec(); } catch (e2) {} }
      return true;
    } catch (e) { T.errors++; return false; }
  }

  function sendChat() {
    try {
      var inp = id('rk827ChatIn'); if (!inp) return false;
      var txt = String(inp.value || '').replace(/\s+/g, ' ').trim(); if (!txt) return false;
      inp.value = '';
      T.chats++; extendTalk(T.autoMs);
      try { window.__rk827LastChat = { text: txt, at: now() }; } catch (e0) {}
      var t = window.__talk;
      if (t && typeof t.handleUserText === 'function') { try { t.handleUserText(txt, { via: 'text' }); } catch (e1) {} return true; }
      return false;
    } catch (e) { T.errors++; return false; }
  }

  function roomFront() {
    try {
      var r = id('rk816lRoom');
      if (!r || !r.classList.contains('is-on')) return false;
      if (r.classList.contains('is-away')) return false;
      if (r.classList.contains('rk824-away')) return false;
      if (r.classList.contains('rk825-away')) return false;
      var pos = r.getAttribute('data-pos') || 'center';
      if (pos !== 'center') return false;
      /* v830 — 요금표·동의서·계산서·CCTV·유튜브·지도 등 다른 화면이 위에 열려 있으면 음성방이 남아 있어도 톡바를 최상단에 보여 준다 */
      try {
        if (document.fullscreenElement || document.webkitFullscreenElement) return false;
        if (coverActive()) return false;
        var g = id('goNow'); if (g && !g.hidden) return false;
        var fs = id('rk826Fs'); if (fs && !fs.hidden) return false;
        var pa = id('photoAr'); if (pa && !pa.hidden) return false;
      } catch (eCv) {}
      return true;
    } catch (e) { return false; }
  }

  function coverActive() {
    try {
      if (document.fullscreenElement || document.webkitFullscreenElement) return true;
      var fs = id('rk826Fs'); if (fs && !fs.hidden) return true;
      if (window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()) return true;
      var v = String(st().view || '');
      if (v && v !== 'home' && v !== 'daily') return true;
      var d = id('rkd-scan'); if (d && !d.hidden) return true;
      return false;
    } catch (e) { return false; }
  }

  function syncTalkBar(force) {
    try {
      var e = ensureTalkBar(); if (!e) return;
      var fs = document.fullscreenElement || document.webkitFullscreenElement || null;
      /* 브라우저 전체화면이면 그 안(요소가 div 등)으로 옮겨 전체화면 위에도 보이게 */
      if (fs && fs !== document.documentElement && fs.tagName !== 'IFRAME' && e.parentNode !== fs && fs.appendChild) {
        try { fs.appendChild(e); } catch (eF0) {}
      } else if ((!fs || fs.tagName === 'IFRAME') && e.parentNode !== (document.body || document.documentElement)) {
        try { (document.body || document.documentElement).appendChild(e); } catch (eF1) {}
      }
      var rf = roomFront();
      var ctxK = '';
      try {
        if (window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()) ctxK = 'cam';
        else { var dsc = id('rkd-scan'); if (dsc && !dsc.hidden) ctxK = 'doc'; }
      } catch (eCtx) {}
      if (e.getAttribute('data-ctx') !== ctxK) e.setAttribute('data-ctx', ctxK);
      var show = coverActive() && !rf;
      if (force || show !== T.prevAuto || rf !== T.prevRoomFront) {
        e.hidden = !show;
        T.prevAuto = show; T.prevRoomFront = rf;
        document.documentElement.classList.toggle('rk827-talk-on', show);
        if (!show) collapseTalk('hidden');
        try { window.__rk827TalkSync = { show: show, roomFront: rf, at: now() }; } catch (eS0) {}
      }
      /* 3초 뒤 가라앉음 — 녹음/응답 중이면 잠시 유지 */
      if (T.open) {
        var s = st() || {};
        var ci = id('rk827ChatIn');
        var typing = !!(ci && document.activeElement === ci);
        if (now() >= T.deadline && !s.rec && !s.busy && !s.thinking && !s.speaking && !typing) collapseTalk('timeout');
      }
      var mb = id('rk827Mic');
      if (mb) {
        var rec = !!(st() || {}).rec;
        var want = rec ? 'true' : 'false';
        if (mb.getAttribute('aria-pressed') !== want) mb.setAttribute('aria-pressed', want);
      }
    } catch (e) { T.errors++; }
  }

  try {
    document.addEventListener('fullscreenchange', function () { try { syncTalkBar(true); } catch (e0) {} });
    document.addEventListener('webkitfullscreenchange', function () { try { syncTalkBar(true); } catch (e1) {} });
  } catch (eFs) {}

  /* ══════════════════════════════════════════════════════════════════════════════
     ④ 말귀 보강 — 짧은 말·구어체·오인식 보정 명령 파서
     ══════════════════════════════════════════════════════════════════════════════ */
  var FLAT_VERB = /(펴|펼|폄|확펴|평평|반듯|바로잡|보정|스캔)/;
  var FLAT_OBJ = /(표|문서|서류|종이|테이블|탭블|테블|사진|이미지|글씨|ocr)/i;
  function normVoice(raw) {
    return String(raw == null ? '' : raw).replace(/\s+/g, '').replace(/[,.!?~·"'「」『』()\[\]]/g, '');
  }
  function parseCmd(raw) {
    var c = normVoice(raw); if (!c) return '';
    /* 다시 찍기 — «다시 찍», «재촬영», «한 장 더», «다시 찍어줘» */
    if (/(다시|한장더|또|새로|재)(찍|촬영)|재촬영|다시한장|다시찍|찍었던것다시/.test(c)) return 'reshoot';
    /* 표·문서 펴기 — «표 펴어줘», «문서 펴», «표 자동으로 펼쳐», «문서 보정해», «스캔해줘» */
    if (FLAT_VERB.test(c) && (FLAT_OBJ.test(c) || /^(펴|펴줘|펴어|펴어줘|펼쳐|펼쳐줘|펴라|펴게|보정해|보정해줘|평평하게|반듯하게)$/.test(c))) return 'flatten';
    if (/^(표|문서)?(스캔|스캔해|스캔해줘|스캔시작)$/.test(c)) return 'flatten';
    /* 저장 — «저장해», «저장», «저장 분석», «분석해», «판독해», «읽어줘» */
    if (/^(저장|저장해|저장해줘|저장해라|저장분석|저장하고분석|저장·분석|분석시작|분석해|분석해줘|분석해봐|판독해|판독해줘|판독해봐|읽어줘|글자읽어|글자읽어줘)$/.test(c)) return 'save';
    if (/(저장하고분석|저장분석|저장·분석)/.test(c)) return 'save';
    if (/^(초기화|비워|비워줘|모두삭제|다지워|지워|지워줘|리셋|싹지워)$/.test(c)) return 'clear';
    if (/(사진|촬영|찰칵|스냅)/.test(c) && /(찍|촬영|찰칵|스냅|해줘|해)/.test(c) && !/(분석|판독|뭐|무엇|어때)/.test(c)) return 'shoot';
    if (/^(찍어|찍어줘|찍어라|찍자|찰칵|사진|사진찍어|사진찍어줘)$/.test(c)) return 'shoot';
    if (/(작게|피팝|pip)/i.test(c) && /(보기|접어|작게)/.test(c)) return 'pip';
    if (/(크게|전체로|펼쳐)/.test(c) && /(보기|펼쳐|크게)/.test(c)) return 'full';
    if (/(플래시|후레쉬|손전등|라이트)/.test(c)) return 'flash';
    if (/(닫아|닫어|나가|종료|돌아가|꺼줘|꺼라)/.test(c)) return 'close';
    return '';
  }

  /* ── 카메라 음성 명령 처리 (새 명령만 가로채고 나머지는 기존 로직으로 넘긴다) ── */
  function camCmdHandle(raw) {
    var c = parseCmd(raw);
    var cam = null; try { cam = window.__talkCam || null; } catch (e0) {}
    if (!cam) return false;
    window.__rk827CamCmd = { raw: raw, cmd: c, at: now() };
    if (c === 'flatten') { F.flattenCmd++; flattenLast('voice'); return true; }
    if (c === 'reshoot') {
      F.reshootCmd++;
      try {
        if (cam.getMode && cam.getMode() === 'pip') { try { if (cam.state && cam.state.shotData && cam.state.stream && cam.hasLiveStream && cam.hasLiveStream()) { cam.shoot(); } else if (cam.reshoot) cam.reshoot(); } catch (eR0) {} }
        else if (cam.hasLiveStream && cam.hasLiveStream()) { if (cam.shoot) cam.shoot(); }
        else if (cam.reshoot) cam.reshoot();
      } catch (eR1) {}
      return true;
    }
    if (c === 'save') {
      F.saveCmd++;
      try {
        var n = (cam.state && cam.state.shots && cam.state.shots.length) || 0;
        if (n > 0) { if (cam.saveAnalyze) cam.saveAnalyze(); }
        else if (cam.state && cam.state.shotData) { if (cam.analyzeShot) cam.analyzeShot(cam.state.shotData); }
        else camToastMsg('먼저 사진을 찍어 주세요');
      } catch (eS1) {}
      return true;
    }
    if (c === 'clear') { F.clearCmd++; try { if (cam.clearShots) cam.clearShots(); } catch (eC1) {} return true; }
    if (c === 'shoot') { try { if (cam.shoot) cam.shoot(); } catch (eSh1) {} return true; }
    if (c === 'pip') { try { if (cam.toPip) cam.toPip(); } catch (eP1) {} return true; }
    if (c === 'full') { try { if (cam.toFull) cam.toFull(false); } catch (eF2) {} return true; }
    if (c === 'flash') return false;  /* 기존 3단계 순환 로직에 위임 */
    if (c === 'close') return false;  /* 기존 자연어 닫기 로직에 위임 */
    return false;
  }

  function wrapCam() {
    var cam = null; try { cam = window.__talkCam || null; } catch (e0) {}
    if (!cam || cam.__rk827Wrapped) return false;
    cam.__rk827Wrapped = true;
    ['camContHandle', 'handleTalkText'].forEach(function (fn) {
      var orig = cam[fn];
      if (typeof orig !== 'function') return;
      cam[fn] = function (text) {
        try { if (camCmdHandle(text)) return true; } catch (e0) { F.errors++; }
        return orig.apply(cam, arguments);
      };
    });
    return true;
  }

  /* ── 문서처럼 생겼는지(밝은 종이 비율) — 차량·부품 사진에 자동 펴기가 오작동하지 않게 ── */
  function loadImgUrl(url) {
    return new Promise(function (res, rej) {
      var im = new Image();
      im.onload = function () { res(im); };
      im.onerror = function () { rej(new Error('img')); };
      im.src = url;
    });
  }
  function looksLikeDoc(url) {
    return loadImgUrl(url).then(function (im) {
      var W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
      var sc = Math.min(1, 240 / Math.max(W, H));
      var w = Math.max(24, Math.round(W * sc)), h = Math.max(24, Math.round(H * sc));
      var c = document.createElement('canvas'); c.width = w; c.height = h;
      var x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
      var d;
      try { d = x.getImageData(0, 0, w, h).data; } catch (e0) { return false; }
      var bright = 0, tot = w * h, dark = 0;
      for (var i = 0, p = 0; i < tot; i++, p += 4) {
        var v = (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8;
        if (v >= 170) bright++; if (v < 90) dark++;
      }
      var bf = bright / tot;
      return bf >= 0.12 && bf <= 0.985;
    }).catch(function () { return false; });
  }

  /* ── 표(테이블) 자동 인식 — 긴 가로선·세로선 격자 감지 ── */
  function clusterLines(arr, gap) {
    var out = [], cur = [];
    for (var i = 0; i < arr.length; i++) {
      if (!cur.length || arr[i] - cur[cur.length - 1] <= gap) cur.push(arr[i]);
      else { out.push(Math.round(cur.reduce(function (a, b) { return a + b; }, 0) / cur.length)); cur = [arr[i]]; }
    }
    if (cur.length) out.push(Math.round(cur.reduce(function (a, b) { return a + b; }, 0) / cur.length));
    return out;
  }
  function detectTableFromImage(im) {
    var W = im.naturalWidth || im.width, H = im.naturalHeight || im.height;
    var sc = Math.min(1, 900 / Math.max(W, H));
    var w = Math.max(48, Math.round(W * sc)), h = Math.max(48, Math.round(H * sc));
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(im, 0, 0, w, h);
    var d;
    try { d = x.getImageData(0, 0, w, h).data; } catch (e0) { return { ok: false, why: 'canvas' }; }
    var lum = new Uint8Array(w * h), hist = new Array(256).fill(0);
    for (var i = 0, p = 0; i < w * h; i++, p += 4) { var v = (d[p] * 77 + d[p + 1] * 150 + d[p + 2] * 29) >> 8; lum[i] = v; hist[v]++; }
    var total = w * h, sum = 0;
    for (var t = 0; t < 256; t++) sum += t * hist[t];
    var sumB = 0, wB = 0, best = 0, thr = 128;
    for (var t2 = 0; t2 < 256; t2++) {
      wB += hist[t2]; if (!wB) continue; var wF = total - wB; if (!wF) break;
      sumB += t2 * hist[t2];
      var mB = sumB / wB, mF = (sum - sumB) / wF, bet = wB * wF * (mB - mF) * (mB - mF);
      if (bet > best) { best = bet; thr = t2; }
    }
    var dThr = Math.max(60, Math.min(190, thr));
    var hCand = [], vCand = [], y, xx, yy;
    for (y = 0; y < h; y++) {
      var run = 0, bestRun = 0, rowDark = 0, base = y * w;
      for (xx = 0; xx < w; xx++) { if (lum[base + xx] < dThr) { run++; rowDark++; if (run > bestRun) bestRun = run; } else run = 0; }
      if (bestRun >= w * 0.22 && rowDark >= w * 0.25) hCand.push(y);
    }
    for (xx = 0; xx < w; xx++) {
      var run2 = 0, bestRun2 = 0, colDark = 0;
      for (yy = 0; yy < h; yy++) { if (lum[yy * w + xx] < dThr) { run2++; colDark++; if (run2 > bestRun2) bestRun2 = run2; } else run2 = 0; }
      if (bestRun2 >= h * 0.14 && colDark >= h * 0.18) vCand.push(xx);
    }
    var hL = clusterLines(hCand, 4), vL = clusterLines(vCand, 4);
    var ok = hL.length >= 3 && vL.length >= 2 && hL.length <= 40 && vL.length <= 24;
    var res = { ok: ok, rows: ok ? hL.length - 1 : 0, cols: ok ? vL.length - 1 : 0, hLines: hL, vLines: vL, w: w, h: h, thr: dThr, at: now() };
    if (ok) F.tableOk++; else F.tableFails++;
    F.lastTable = res;
    try { window.__rk827Table = res; } catch (e1) {}
    return res;
  }
  function detectTable(url) {
    return loadImgUrl(url).then(detectTableFromImage).catch(function () { return { ok: false, why: 'img' }; });
  }

  function setTableBadge(t, url) {
    try {
      var b = id('rk827TblBadge'); if (!b) return;
      if (t && t.ok) { b.textContent = '표 자동 인식 · ' + t.rows + '행 × ' + t.cols + '열'; b.classList.add('is-on'); }
      else b.classList.remove('is-on');
      var flat = id('rk827DsFlat');
      if (flat) { flat.classList.toggle('is-on', !!(t && t.ok)); if (t && t.ok) flat.textContent = '표 자동 인식 · ' + t.rows + '행 × ' + t.cols + '열 — 행·열 구조를 살려 글자를 읽어요'; }
      try { window.__rk827TableBadge = { on: !!(t && t.ok), text: b.textContent, at: now(), urlLen: url ? url.length : 0 }; } catch (e0) {}
    } catch (e1) {}
  }

  function updateShotThumb(idx, url) {
    try {
      var img = document.querySelector('#ctShotStrip .ct-shot-thumb[data-shot-idx="' + idx + '"] img');
      if (img) img.src = url;
    } catch (e0) {}
  }

  /* 자동 원근 보정 결과를 촬영 목록/앨범 사진에 반영 (원본은 origDataUrl 에 보존 → ↩ 되돌리기) */
  function applyFlat(target, idx, origUrl, flatUrl, src) {
    var cam = null; try { cam = window.__talkCam || null; } catch (e0) {}
    if (!cam || !cam.state) return false;
    var replaced = 'none';
    if (target === 'shot') {
      var sh = cam.state.shots && cam.state.shots[idx];
      if (!sh) return false;
      if (sh.docFlat && sh.dataUrl === flatUrl) return true;
      sh.origDataUrl = sh.origDataUrl || origUrl;
      sh.dataUrl = flatUrl; sh.docFlat = true; sh.autoFlat = (src !== 'voice');
      sh.docAt = now();
      updateShotThumb(idx, flatUrl);
      if (cam.state.shotData === origUrl || cam.state.shotData === sh.origDataUrl) cam.state.shotData = flatUrl;
      var csEl = id('ctCamShot');
      if (csEl && !csEl.hidden && (csEl.src === origUrl || csEl.getAttribute('src') === origUrl)) csEl.src = flatUrl;
      replaced = 'shot';
    } else if (target === 'album') {
      if (cam.state.shotData === flatUrl) return true;
      cam.state.docOrigDataUrl = cam.state.docOrigDataUrl || origUrl;
      cam.state.shotData = flatUrl;
      var cs2 = id('ctCamShot'); if (cs2) { cs2.src = flatUrl; cs2.hidden = false; }
      replaced = 'album';
    }
    try { if (window.__rk816z && window.__rk816z.showDocUndo) window.__rk816z.showDocUndo(true); } catch (e1) {}
    F.autoFlat++;
    try {
      window.__rk827LastFlat = { ok: true, target: target, idx: idx, src: src || 'auto', replaced: replaced, at: now(), len: flatUrl.length };
      window.__rk816zDoc = window.__rk816zDoc || { state: 'applied', target: target, replaced: replaced, autoOk: true, at: now() };
    } catch (e2) {}
    camToastMsg('문서를 반듯하게 폈어요 · ↩ 원본 되돌리기');
    return true;
  }

  /* «표 펴어줘» · 자동 감지 공용 — 최신 사진(또는 앨범 사진)을 자동으로 펴고 표 격자까지 감지 */
  function flattenLast(src) {
    var cam = null; try { cam = window.__talkCam || null; } catch (e0) {}
    if (!cam || !cam.state) return false;
    var shots = cam.state.shots || [];
    var idx = -1, target = 'none', img = '';
    if (shots.length) { idx = shots.length - 1; img = shots[idx].dataUrl; target = 'shot'; }
    else if (cam.state.shotData) { img = cam.state.shotData; target = 'album'; }
    if (!img) { camToastMsg('먼저 문서를 사진으로 찍어 주세요'); return false; }
    var zf = null; try { zf = window.__rk816z || null; } catch (e1) {}
    if (!zf || typeof zf.autoFlatten !== 'function') { camToastMsg('문서 펴기 기능을 불러오지 못했어요'); return false; }
    F.flattenTries++;
    zf.autoFlatten(img).then(function (fr) {
      if (fr && fr.ok && fr.url) {
        applyFlat(target, idx, img, fr.url, src || 'voice');
        detectTable(fr.url).then(function (t) {
          setTableBadge(t, fr.url);
          if (src === 'voice') {
            var extra = (t && t.ok) ? (' · 표 ' + t.rows + '행 × ' + t.cols + '열 감지') : '';
            camToastMsg('문서를 반듯하게 폈어요' + extra);
          }
        });
        return;
      }
      F.flattenFails++;
      var why = (fr && fr.why) || 'none';
      if (why === 'flat') {
        /* 이미 반듯한 문서 — 펴기는 건너뛰고 표 감지만 */
        detectTable(img).then(function (t) { setTableBadge(t, img); if (src === 'voice') camToastMsg(t && t.ok ? ('이미 반듯한 문서예요 · 표 ' + t.rows + '행 × ' + t.cols + '열 감지') : '이미 반듯한 문서예요'); });
        return;
      }
      detectTable(img).then(function (t) { setTableBadge(t, img); });
      /* 음성으로 «표 펴어줘» 한 경우엔 4꼭짓점 수동 보정 오버레이를 띄워 직접 맞출 수 있게 */
      if (src === 'voice' && zf.docScan) {
        try { zf.docScan(img, { target: target === 'shot' ? 'shot' : 'album' }); camToastMsg('자동 감지가 어려워요 — 꼭짓점 4개를 문서 모서리에 맞춰 주세요'); } catch (e2) {}
      }
    }, function () { F.flattenFails++; });
    return true;
  }

  var SEEN = {};      /* 자동 펴기 시도한 촬영 id */
  function autoScanShots() {
    var cam = null; try { cam = window.__talkCam || null; } catch (e0) {}
    if (!cam || !cam.state) return;
    if (!(window.__talkCam.isOpen && window.__talkCam.isOpen())) return;
    var shots = cam.state.shots || [];
    for (var i = 0; i < shots.length; i++) {
      var sh = shots[i];
      if (!sh || !sh.id || SEEN[sh.id]) continue;
      SEEN[sh.id] = 1;
      if (sh.docFlat || sh.origDataUrl) continue;
      (function (idx, shRef) {
        var zf = null; try { zf = window.__rk816z || null; } catch (e1) {}
        if (!zf || typeof zf.autoFlatten !== 'function') return;
        looksLikeDoc(shRef.dataUrl).then(function (doc) {
          if (!doc) return;
          zf.autoFlatten(shRef.dataUrl).then(function (fr) {
            if (!fr || !fr.ok || !fr.url) return;
            if (shRef.docFlat) return;
            applyFlat('shot', idx, shRef.dataUrl, fr.url, 'auto');
            detectTable(fr.url).then(function (t) { setTableBadge(t, fr.url); });
          }, function () {});
        });
      })(i, sh);
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     ④-b 문서스캔(#rkd-scan) — 표 감지 안내 · [말로 명령] 버튼
     ══════════════════════════════════════════════════════════════════════════════ */
  var DS = { lastSrc: '', sr: null, on: false, heard: 0, ensured: false };

  function ensureDocscanUI(d) {
    if (q('.rkscan-btns', d) && !id('rk827DsVoice')) {
      var vb = document.createElement('button');
      vb.type = 'button'; vb.className = 'rkd-btn'; vb.id = 'rk827DsVoice';
      vb.setAttribute('aria-pressed', 'false'); vb.setAttribute('aria-label', '말로 명령 — 표 펴어줘 · 다시 찍 · 저장해');
      vb.textContent = '말로 명령';
      vb.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} toggleDocVoice(); });
      q('.rkscan-btns', d).appendChild(vb);
    }
    if (!id('rk827DsFlat')) {
      var fb = document.createElement('div');
      fb.id = 'rk827DsFlat'; fb.setAttribute('role', 'status'); fb.setAttribute('aria-live', 'polite');
      var prev = id('rkscan-state');
      if (prev && prev.parentNode) prev.parentNode.insertBefore(fb, prev);
      else q('.rkd-body', d) && q('.rkd-body', d).appendChild(fb);
    }
    DS.ensured = true;
  }

  function syncDocVoiceBtn() {
    var vb = id('rk827DsVoice'); if (!vb) return;
    vb.classList.toggle('is-live', !!DS.on);
    vb.setAttribute('aria-pressed', DS.on ? 'true' : 'false');
    vb.textContent = DS.on ? '● 말로 듣는 중' : '말로 명령';
  }

  function docCmdHandle(raw) {
    var c = parseCmd(raw);
    DS.heard++; F.docCmdHeard++;
    try { window.__rk827DocCmd = { raw: raw, cmd: c, at: now() }; } catch (e0) {}
    if (c === 'flatten') { docFlatten(); return true; }
    if (c === 'reshoot' || c === 'shoot') { var b = id('rkscan-cam'); if (b) b.click(); return true; }
    if (c === 'save') { var cp = id('rkscan-copy'); if (cp) cp.click(); camToastMsg('문서 스캔 결과를 저장했어요'); return true; }
    if (c === 'close') { var x = id('rkscan-x'); if (x) x.click(); return true; }
    return false;
  }

  function docFlatten() {
    var im = id('rkscan-img'); var src = im ? (im.src || '') : '';
    if (src.indexOf('data:image') !== 0) { camToastMsg('먼저 문서를 찍거나 골라 주세요'); return false; }
    var zf = null; try { zf = window.__rk816z || null; } catch (e0) {}
    if (!zf || typeof zf.autoFlatten !== 'function') return false;
    F.docFlatten++;
    zf.autoFlatten(src).then(function (fr) {
      if (fr && fr.ok && fr.url) {
        if (typeof window.__rkDocScanFlatApplied === 'function') window.__rkDocScanFlatApplied(fr.url);
        detectTable(fr.url).then(function (t) { setTableBadge(t, fr.url); });
        camToastMsg('표·문서를 반듯하게 폈어요');
      } else if (fr && fr.why === 'flat') {
        detectTable(src).then(function (t) { setTableBadge(t, src); camToastMsg(t && t.ok ? ('이미 반듯해요 · 표 ' + t.rows + '행 × ' + t.cols + '열') : '이미 반듯한 문서예요'); });
      } else {
        camToastMsg('테두리를 찾지 못했어요 — 4꼭짓점을 맞춰 주세요');
        try { if (zf.docScan) zf.docScan(src, { target: 'album' }); } catch (e2) {}
      }
    }, function () {});
    return true;
  }

  function startDocVoice() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { camToastMsg('이 브라우저에서는 말로 명령을 쓸 수 없어요'); return; }
    DS.on = true; syncDocVoiceBtn();
    function spawn() {
      if (!DS.on) return;
      var sr; try { sr = new SR(); } catch (e0) { DS.on = false; syncDocVoiceBtn(); return; }
      try { sr.lang = 'ko-KR'; sr.interimResults = false; sr.continuous = true; sr.maxAlternatives = 1; } catch (e1) {}
      DS.sr = sr;
      sr.onresult = function (ev) {
        if (DS.sr !== sr) return;
        var txt = '', res = (ev && ev.results) ? ev.results : [];
        var start = (ev && typeof ev.resultIndex === 'number') ? ev.resultIndex : 0;
        for (var i = start; i < res.length; i++) if (res[i] && res[i][0] && res[i][0].transcript) txt += res[i][0].transcript + ' ';
        txt = txt.replace(/\s+/g, ' ').trim();
        if (txt) docCmdHandle(txt);
      };
      sr.onerror = function () {};
      sr.onend = function () {
        if (DS.sr !== sr) return; DS.sr = null;
        if (DS.on) setTimeout(spawn, 240);
      };
      try { sr.start(); } catch (e2) { DS.sr = null; if (DS.on) setTimeout(spawn, 420); }
    }
    spawn();
  }
  function stopDocVoice() {
    DS.on = false;
    var sr = DS.sr; DS.sr = null;
    if (sr) { try { sr.onresult = null; sr.onerror = null; sr.onend = null; } catch (e0) {} try { sr.abort(); } catch (e1) { try { sr.stop(); } catch (e2) {} } }
    syncDocVoiceBtn();
  }
  function toggleDocVoice() { if (DS.on) { stopDocVoice(); camToastMsg('말로 명령을 껐어요'); } else { startDocVoice(); camToastMsg('● 말로 듣는 중 — "표 펴어줘", "다시 찍어", "저장해"'); } }

  function scanDocscan() {
    var d = id('rkd-scan');
    if (!d || d.hidden) { if (DS.on) stopDocVoice(); return; }
    try { ensureDocscanUI(d); } catch (e0) {}
    var im = id('rkscan-img');
    if (im && im.src && im.src !== DS.lastSrc && im.src.indexOf('data:image') === 0) {
      DS.lastSrc = im.src;
      detectTable(im.src).then(function (t) { setTableBadge(t, im.src); });
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     주기 점검
     ══════════════════════════════════════════════════════════════════════════════ */
  function tick() {
    try {
      F.ticks++;
      wrapCam();
      cleanDockText();
      dockLayout();
      ensureMapLayer();
      ensureMapObserver();
      if (MP.sat) { var host = id('routeMap'); if (host && qa('img.tr-tile', host).some(function (im) { return (im.getAttribute('src') || '').indexOf('tile.openstreetmap.org') >= 0; })) applyTileMode(host); }
      syncTalkBar(false);
      autoScanShots();
      scanDocscan();
    } catch (e) { F.errors++; }
  }

  function init() {
    tick();
    setInterval(tick, 150);
    try { window.addEventListener('load', tick); } catch (e0) {}
    try { window.addEventListener('resize', function () { DK.sig = ''; tick(); }); } catch (e1) {}
    try { document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); }); } catch (e2) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     검증용 API
     ══════════════════════════════════════════════════════════════════════════════ */
  function alphaOf(col) {
    var m = String(col || '').match(/rgba?\(([^)]+)\)/); if (!m) return null;
    var p = m[1].split(',').map(parseFloat); return p.length > 3 ? p[3] : 1;
  }
  function iconVisible(el) {
    if (!el) return false;
    var c = cs(el); var r = el.getBoundingClientRect();
    return !!(c && c.display !== 'none' && c.visibility !== 'hidden' && r.width > 0 && r.height > 0);
  }

  window.__rk827 = {
    ver: VERSION,
    /* ① 유리 독 */
    dockLayoutNow: function () { DK.sig = ''; dockLayout(); return true; },
    dockState: function () {
      var cam = id('ctCam'), box = id('rk827DockBox'), tabs = id('rk817bCamTabs'), tools = id('ctCamTools'), bot = id('ctCamBot'), strip = id('ctShotStrip');
      var c = cs(box);
      var btns = qa('#ctCam #rk817bCamTabs .rk817b-camtab, #ctCam .ct-cam-tools .ct-tool, #ctCam .ct-cam-bot .ct-act').map(function (b) {
        return { id: b.id || (b.getAttribute('data-rk817b-cam') || ''), txt: String(b.innerText || b.textContent || '').replace(/\s+/g, ' ').trim(), on: b.classList.contains('is-on') || b.getAttribute('aria-pressed') === 'true' || (b.id === 'ctDocScan' && b.classList.contains('is-ready')) || (b.id === 'ctCamSave' && b.getAttribute('data-live') === '1'), bg: cs(b).backgroundColor, bi: cs(b).backgroundImage, bf: cs(b).backdropFilter || cs(b).webkitBackdropFilter || '', bc: cs(b).borderTopColor, col: cs(b).color, r: rect(b) };
      });
      var icons = [];
      qa('#ctCam #ctCamVoice .ct-mic-wave, #ctCam #ctCamPipBtn > svg, #ctCam #ctDocScan > span, #ctCam #ctDocUndo > span, #ctCam #rk817bCamTabs svg, #ctCam #rk817bCamTabs img').forEach(function (e) { if (iconVisible(e)) icons.push(e.tagName + '.' + e.className); });
      var emo = [];
      qa('#ctCam #rk817bCamTabs .rk817b-camtab, #ctCam .ct-cam-tools .ct-tool, #ctCam .ct-cam-bot .ct-act, #ctCam .ct-cam-bot .ct-shutter').forEach(function (b) {
        var t = String(b.innerText || ''); if (/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u21A9\u21BA\u{2190}-\u{21FF}]/u.test(t)) emo.push(t.trim());
      });
      var tb = rect(tabs), tt = rect(tools), bb = rect(bot), br = rect(box), sr = (strip && !strip.hidden) ? rect(strip) : null;
      return {
        camOpen: !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()),
        mode: (window.__talkCam && window.__talkCam.getMode) ? window.__talkCam.getMode() : '',
        box: br ? { rect: br, bg: c.backgroundColor, bi: c.backgroundImage, bf: c.backdropFilter || c.webkitBackdropFilter || '', border: c.borderTopWidth + ' ' + c.borderTopStyle + ' ' + c.borderTopColor, radius: c.borderTopLeftRadius, z: c.zIndex, pos: c.position } : null,
        rows: { tabs: tb, tools: tt, bot: bb, strip: sr },
        gaps: { tabs_tools: tb && tt ? Math.round(tt.t - tb.b) : null, tools_bot: tt && bb ? Math.round(bb.t - tt.b) : null, strip_bot: sr && bb ? Math.round(bb.t - sr.b) : null },
        boxWrap: (br && tb && bb) ? { inside: (tb.t >= br.t && bb.b <= br.b + 1 && tb.l >= br.l && tb.r <= br.r), topPad: tb.t - br.t, botPad: br.b - bb.b, sidePad: tb.l - br.l } : null,
        btns: btns, iconsVisible: icons, emojiLeft: emo,
        badge: (function () { var b = id('rk827TblBadge'); return b ? { on: b.classList.contains('is-on'), text: b.textContent.trim(), disp: cs(b).display, r: rect(b) } : null; })(),
        errors: F.errors
      };
    },
    /* ② 위성 전환 */
    setSat: setSat, toggleSat: toggleSat,
    mapState: function () {
      var host = id('routeMap'); var rv = q('.tr-view-route'); var box = id('rk827MapLayer');
      var tiles = qa('#routeMap img.tr-tile');
      var osm = tiles.filter(function (i) { return String(i.getAttribute('src') || '').indexOf('tile.openstreetmap.org') >= 0; }).length;
      var esri = tiles.filter(function (i) { return String(i.getAttribute('src') || '').indexOf('arcgisonline.com') >= 0; }).length;
      return {
        sat: MP.sat, toggles: MP.toggles, rewrites: MP.rewrites,
        hasBtn: !!box, btn: rect(box), btnInView: !!(box && rv && rv.contains(box)),
        btnBg: box ? cs(box).backgroundColor : '', btnBf: box ? (cs(box).backdropFilter || cs(box).webkitBackdropFilter || '') : '',
        btnZ: box ? cs(box).zIndex : '', rvCls: rv ? rv.className : '',
        btns: qa('.rk827-map-layer [data-rk827-layer]').map(function (b) { return { k: b.getAttribute('data-rk827-layer'), on: b.classList.contains('is-on'), txt: b.textContent, r: rect(b), bg: cs(b).backgroundColor, bi: cs(b).backgroundImage }; }),
        tiles: tiles.length, osm: osm, esri: esri,
        firstTile: tiles[0] ? tiles[0].getAttribute('src') : '',
        attr: (function () { var a = q('#routeMap .tr-map-attr'); return a ? a.textContent : ''; })(),
        pins: qa('#routeMap .tr-map-pin').length, mapRect: rect(host), rvRect: rect(rv), sw: document.documentElement.scrollWidth, iw: innerWidth
      };
    },
    /* ③ 전면 톡바 */
    expand: expandTalk, collapse: collapseTalk,
    talkState: function () {
      var e = id('rk827Talk'), fb = id('rk827TalkFaint'), pn = e ? q('.rk827-talk-panel', e) : null, mic = id('rk827Mic'), ci = id('rk827ChatIn'), sb = id('rk827Send');
      var c = fb ? cs(fb) : null, r = fb ? rect(fb) : null;
      var top = null, topTag = '', topId = '';
      if (r && r.w > 0 && r.h > 0) {
        var cx = Math.round((r.l + r.r) / 2), cy = Math.round((r.t + r.b) / 2);
        var el = document.elementFromPoint(cx, cy);
        top = !!el; topTag = el ? el.tagName : ''; topId = el ? (el.id || el.className || '') : '';
      } else if (e && !e.hidden && pn) {
        var pr = pn.getBoundingClientRect(); var el2 = document.elementFromPoint(pr.left + pr.width / 2, pr.top + pr.height / 2);
        top = !!el2; topTag = el2 ? el2.tagName : ''; topId = el2 ? (el2.id || el2.className || '') : '';
      }
      return {
        hidden: !e || e.hidden, open: T.open, elOpenCls: e ? e.classList.contains('is-open') : false,
        z: e ? cs(e).zIndex : '', parent: e && e.parentNode ? (e.parentNode.id || e.parentNode.tagName) : '',
        cover: coverActive(), roomFront: roomFront(), autoMs: T.autoMs, deadlineIn: Math.max(0, T.deadline - now()),
        faint: fb ? { disp: c.display, w: r.w, h: r.h, rect: r, bg: c.backgroundColor, alpha: alphaOf(c.backgroundColor), bf: c.backdropFilter || c.webkitBackdropFilter || '', border: c.borderTopColor, left: r.l } : null,
        panel: pn ? { disp: cs(pn).display, rect: rect(pn), bg: cs(pn).backgroundColor } : null,
        mic: mic ? { pressed: mic.getAttribute('aria-pressed'), disp: cs(mic).display, rect: rect(mic) } : null,
        input: ci ? { disp: cs(ci).display, rect: rect(ci), value: ci.value } : null,
        send: sb ? { disp: cs(sb).display, rect: rect(sb) } : null,
        onTop: top, topTag: topTag, topId: String(topId).slice(0, 40),
        taps: T.taps, expands: T.expands, collapses: T.collapses, chats: T.chats, mics: T.mics, errors: T.errors,
        fsEl: document.fullscreenElement ? document.fullscreenElement.id || document.fullscreenElement.tagName : ''
      };
    },
    /* ④ 말귀 · 표 감지 */
    parseCmd: parseCmd,
    flattenLast: function () { return flattenLast('voice'); },
    feedCamText: function (t) { try { return !!(window.__talkCam && window.__talkCam.handleTalkText(t)); } catch (e) { return false; } },
    feedCamCont: function (t) { try { return !!(window.__talkCam && window.__talkCam.camContHandle(t)); } catch (e) { return false; } },
    feedDocText: function (t) { return docCmdHandle(t); },
    docFlatten: docFlatten,
    detectTable: detectTable,
    looksLikeDoc: looksLikeDoc,
    tableState: function () { return { last: F.lastTable, badge: (function () { var b = id('rk827TblBadge'); return b ? { on: b.classList.contains('is-on'), text: b.textContent } : null; })(), ds: (function () { var f = id('rk827DsFlat'); return f ? { on: f.classList.contains('is-on'), text: f.textContent } : null; })() }; },
    docVoiceState: function () {
      var vb = id('rk827DsVoice'), d = id('rkd-scan');
      return { sheetOpen: !!(d && !d.hidden), btn: !!vb, live: DS.on, label: vb ? vb.textContent : '', heard: DS.heard, lastCmd: window.__rk827DocCmd || null, flat: (function () { var f = id('rk827DsFlat'); return f ? { on: f.classList.contains('is-on'), text: f.textContent } : null; })() };
    },
    state: function () {
      return {
        ver: VERSION, errors: F.errors, ticks: F.ticks,
        flattenCmd: F.flattenCmd, flattenTries: F.flattenTries, flattenFails: F.flattenFails, autoFlat: F.autoFlat,
        saveCmd: F.saveCmd, reshootCmd: F.reshootCmd, clearCmd: F.clearCmd, docFlatten: F.docFlatten, docCmdHeard: F.docCmdHeard,
        tableOk: F.tableOk, tableFails: F.tableFails,
        lastFlat: window.__rk827LastFlat || null, lastTable: F.lastTable || null,
        camCmd: window.__rk827CamCmd || null, docCmd: window.__rk827DocCmd || null,
        toast: window.__rk827Toast || '', chat: window.__rk827LastChat || null,
        sat: MP.sat, satAt: window.__rk827LastSat || null
      };
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
