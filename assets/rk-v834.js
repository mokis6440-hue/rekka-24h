/*! rk-v834.js — v834 미리보기 (로컬 전용 · 커밋·푸시·실서버 배포 없음 · worker.js 무수정 · HEAD 8f7cca2 유지)
   (추가 지시분은 다른 파일에서 처리) ③ 톡방 파도 제거 = rk-v832.css/js · ④ 차량 지나가는 음성방 배경 클립 제외 = rk-v831.js ·
   ⑤ 다크모드 «레키와 대화» ↻ 새로고침 · «말로 다 한다» 글씨 시인성 = rk-v834.css
   ① ▦ 전체 메뉴 › «홈 위젯 · 메뉴 바꾸기» (본인만의 선택)
      · ▦ 전체 메뉴 첫 묶음(홈 11장 카드 · 유리 폴더)에 타일 1개 추가 — rk-v823.js 무수정(공개 API groups() 만 사용)
      · 홈 카드 22종을 체크(ON/OFF) · 순서 ↑↓ · [기본값으로 되돌리기] · 최소 1개 항목 ON 유지(0개 비활성 방지)
      · 바꾸는 즉시 홈 캐러셀(#pfDeck)에 반영 · localStorage 'rk834_home_widgets_v1' 개인 설정
      · 설정을 건드리지 않은 기존 사용자 = 현재 홈 카드 기본 구성(11장) 그대로
   ② 바로출동 지도 · 도로 CCTV 지도 — 투명 [일반 | 위성] 전환 버튼
      · 경로 지도(v827)와 같은 Esri World Imagery 위성 타일 전환(osmToEsri / esriToOsm)
      · 대상: 바로출동 지도(#gnMap .gn-tile) · 바로출동 ③ 실시간 관제 지도(#dvTrackMap .dv-tile) ·
              도로 CCTV 지도(#cctv-map — 기존 rkCmapSetLayer('sat') Esri World Imagery 레이어 재사용) ·
              멀티 모니터 지도(.tr-mm-map img)
      · 버튼 .rk834-mapsat — blur 0 · 배경 알파 .10~.20 · 얇은 테두리 · 라이트/다크 대비 확보
   검증용 API: window.__rk834.state() · openHomeWidget() · closeHomeWidget() · resetHomeWidget() · setSat(bool) · sync()
*/
(function () {
  'use strict';
  if (window.__rk834 && window.__rk834.ver === '834') return;
  var VER = '834';
  var HW_KEY = 'rk834_home_widgets_v1';
  var SAT_KEY = 'rk834_map_sat_v1';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function escH(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ══ 뒤로가기 LIFO 스택 (rk-v823/rk-v825 와 같은 형식 · window.__talk.rkStack 공용) ══ */
  function stackPath() { try { return T().rkStack.map(function (x) { return x.key; }); } catch (e0) { return []; } }
  function stackPush(key, closeFn) {
    var t = T(); if (!t || !t.rkStack) return -1;
    var st = t.rkStack; var i = -1;
    for (var k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i >= 0) { if (typeof closeFn === 'function') st[i].closeFn = closeFn; return i; }
    st.push({ key: key, closeFn: (typeof closeFn === 'function') ? closeFn : function () {} });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    try { window.__talkNavDepth = st.length; window.__talkNavPath = stackPath(); } catch (e1) {}
    return st.length - 1;
  }
  function stackRemove(key) {
    var t = T(); if (!t || !t.rkStack) return false;
    var st = t.rkStack; var i = -1;
    for (var k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    try { window.__talkNavDepth = st.length; window.__talkNavPath = stackPath(); } catch (e1) {}
    if (wasTop) { try { history.back(); } catch (e2) {} }
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     ① 홈 위젯 · 메뉴 바꾸기 — 본인만의 선택 (localStorage 개인 설정)
     ══════════════════════════════════════════════════════════════════════════════ */
  var DEF = { order: [], hidden: {}, ready: false };
  var HW = { open: false, on: [], applied: 0, lastAt: 0, lastWhy: '', warn: '' };

  function initDeckDefaults() {
    if (DEF.ready) return true;
    var t = T();
    if (!t || !t.PF_DECK_ORDER || !t.PF_DECK_ITEMS) return false;
    DEF.order = t.PF_DECK_ORDER.slice();
    DEF.hidden = {};
    var hk = t.PF_HIDDEN_KEYS || {};
    DEF.order.forEach(function (k) { if (hk[k]) DEF.hidden[k] = 1; });
    DEF.ready = true;
    return true;
  }
  function defaultOnKeys() { return DEF.order.filter(function (k) { return !DEF.hidden[k]; }); }

  function loadHW() {
    try {
      var raw = localStorage.getItem(HW_KEY);
      if (!raw) return null;
      var j = JSON.parse(raw);
      if (!j || !Array.isArray(j.on)) return null;
      var keys = j.on.filter(function (k) { return DEF.order.indexOf(k) >= 0; });
      keys = keys.filter(function (k, i) { return keys.indexOf(k) === i; });
      if (!keys.length) return null;
      return keys;
    } catch (e) { return null; }
  }
  function saveHW() { try { localStorage.setItem(HW_KEY, JSON.stringify({ v: 1, on: HW.on.slice(), at: now() })); } catch (e) {} }
  function clearHW() { try { localStorage.removeItem(HW_KEY); } catch (e) {} }
  function isDefaultSel() {
    var d = defaultOnKeys();
    if (d.length !== HW.on.length) return false;
    for (var i = 0; i < d.length; i++) if (d[i] !== HW.on[i]) return false;
    return true;
  }

  function deckDomOk() {
    var t = T(); if (!t || !DEF.ready) return true;
    var deck = id('pfDeck'); if (!deck) return true;
    var cards = qa('.tr-pf-card', deck); if (!cards.length) return false;
    var ord = t.PF_DECK_ORDER || [], hk = t.PF_HIDDEN_KEYS || {};
    if (cards.length !== ord.length) return false;
    for (var i = 0; i < ord.length; i++) {
      if (cards[i].getAttribute('data-pf') !== ord[i]) return false;
      if (cards[i].classList.contains('is-hidden') !== !!hk[ord[i]]) return false;
    }
    var dots = id('pfDots');
    if (dots) {
      if (dots.children.length !== ord.length) return false;
      for (var j = 0; j < ord.length; j++) {
        if (dots.children[j].classList.contains('is-hidden') !== !!hk[ord[j]]) return false;
      }
    }
    return true;
  }

  function syncDeckDom() {
    var t = T(); if (!t || !DEF.ready) return false;
    var ord = t.PF_DECK_ORDER || [], hk = t.PF_HIDDEN_KEYS || {};
    var deck = id('pfDeck'); if (!deck) return false;
    var cards = qa('.tr-pf-card', deck);
    if (!cards.length) return false;
    var byKey = {}; cards.forEach(function (c) { byKey[c.getAttribute('data-pf')] = c; });
    var curKeys = cards.map(function (c) { return c.getAttribute('data-pf'); }).join('|');
    if (curKeys !== ord.join('|')) {
      for (var i = 0; i < ord.length; i++) { var c = byKey[ord[i]]; if (c) deck.appendChild(c); }
    }
    for (var j = 0; j < ord.length; j++) {
      var cc = byKey[ord[j]]; if (!cc) continue;
      var hid = !!hk[ord[j]];
      if (cc.classList.contains('is-hidden') !== hid) cc.classList.toggle('is-hidden', hid);
    }
    var dots = id('pfDots');
    if (dots) {
      var dotsBad = dots.children.length !== ord.length;
      if (!dotsBad) {
        for (var d = 0; d < ord.length; d++) {
          if (dots.children[d].classList.contains('is-hidden') !== !!hk[ord[d]]) { dotsBad = true; break; }
        }
      }
      if (dotsBad) dots.innerHTML = ord.map(function (k) { return '<i' + (hk[k] ? ' class="is-hidden"' : '') + '></i>'; }).join('');
    }
    return true;
  }

  /* 개인 설정 적용 — PF_DECK_ORDER · PF_VISIBLE_ORDER · PF_HIDDEN_KEYS 를 제자리에서 갱신(DOM·점·중앙 카드 동기) */
  function applyDeck(visKeys, why) {
    var t = T(); if (!t || !DEF.ready) return false;
    var ord = t.PF_DECK_ORDER || [];
    var prevKey = (t.state && ord[t.state.pfIdx]) || '';
    var keys = (visKeys || []).filter(function (k) { return DEF.order.indexOf(k) >= 0; });
    keys = keys.filter(function (k, i) { return keys.indexOf(k) === i; });
    if (!keys.length) keys = defaultOnKeys();
    var keyset = {}; keys.forEach(function (k) { keyset[k] = 1; });
    var hidden = DEF.order.filter(function (k) { return !keyset[k]; });
    var newOrder = keys.concat(hidden);
    ord.splice.apply(ord, [0, ord.length].concat(newOrder));
    var vis = t.PF_VISIBLE_ORDER;
    if (vis) vis.splice.apply(vis, [0, vis.length].concat(keys));
    var hk = t.PF_HIDDEN_KEYS;
    if (hk) {
      DEF.order.forEach(function (k) {
        if (keyset[k]) { if (hk[k]) { try { delete hk[k]; } catch (e0) { hk[k] = 0; } } }
        else hk[k] = 1;
      });
    }
    HW.on = keys.slice();
    HW.applied++;
    HW.lastAt = now();
    HW.lastWhy = why || '';
    syncDeckDom();
    try {
      var idx = keys.indexOf(prevKey);
      if (idx < 0) idx = keys.indexOf('ai');
      if (idx < 0) idx = 0;
      var target = ord.indexOf(keys[idx]);
      if (typeof t.setPfIdx === 'function') t.setPfIdx(target); else if (typeof t.renderPf === 'function') t.renderPf();
    } catch (e1) { try { t.renderPf(); } catch (e2) {} }
    try { window.__rk834HomeApply = { on: keys.slice(), hidden: hidden.slice(), why: HW.lastWhy, at: now() }; } catch (e3) {}
    return true;
  }

  function initHomeWidgets() {
    if (!initDeckDefaults()) return false;
    var saved = loadHW();
    if (saved) { HW.on = saved.slice(); applyDeck(saved, 'boot'); }
    else HW.on = defaultOnKeys();
    return true;
  }

  /* ── 설정 시트 (#rk834Hw) ── */
  function hwRowHtml(key, on) {
    var t = T();
    var it = (t && t.PF_DECK_INDEX && t.PF_DECK_INDEX[key]) || {};
    var lb = it.label || key, sub = it.sub || '';
    var art = it.emoji ? ('<span class="rk834-hw-emoji" aria-hidden="true">' + it.emoji + '</span>')
      : ('<svg class="rk834-hw-svg" aria-hidden="true"><use href="#' + escH(it.ico || 'i-book') + '"></use></svg>');
    var pos = HW.on.indexOf(key);
    var mv = '';
    if (on) {
      mv = '<span class="rk834-hw-mv">'
        + '<button type="button" class="rk834-hw-mvbtn" data-rk834up="' + escH(key) + '" aria-label="' + escH(lb) + ' 위로"' + (pos <= 0 ? ' disabled' : '') + '>↑</button>'
        + '<button type="button" class="rk834-hw-mvbtn" data-rk834dn="' + escH(key) + '" aria-label="' + escH(lb) + ' 아래로"' + (pos >= HW.on.length - 1 ? ' disabled' : '') + '>↓</button>'
        + '</span>';
    }
    return '<li class="rk834-hw-row' + (on ? ' is-on' : '') + '" data-rk834key="' + escH(key) + '">'
      + '<span class="rk834-hw-no" aria-hidden="true">' + (on ? String(pos + 1) : '–') + '</span>'
      + '<span class="rk834-hw-ico" style="background:' + escH(it.grad || '#60a5fa') + '">' + art + '</span>'
      + '<span class="rk834-hw-lb"><b>' + escH(lb) + '</b><i>' + escH(sub) + '</i></span>'
      + mv
      + '<button type="button" class="rk834-hw-tg" data-rk834tg="' + escH(key) + '" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" aria-label="' + escH(lb) + ' — 홈에 ' + (on ? '표시' : '숨김') + '">'
      + '<span class="rk834-hw-tgtx" aria-hidden="true">' + (on ? 'ON' : 'OFF') + '</span><i aria-hidden="true"></i></button>'
      + '</li>';
  }

  function renderSheet() {
    var el = id('rk834Hw'); if (!el) return false;
    var list = id('rk834HwList'); if (!list) return false;
    var onSet = {}; HW.on.forEach(function (k) { onSet[k] = 1; });
    var off = DEF.order.filter(function (k) { return !onSet[k]; });
    var all = HW.on.concat(off);
    list.innerHTML = all.map(function (k) { return hwRowHtml(k, !!onSet[k]); }).join('');
    var sum = id('rk834HwSum');
    if (sum) sum.innerHTML = '홈 카드 <b>' + HW.on.length + '</b> / ' + DEF.order.length + '장 표시 중 <em>' + (isDefaultSel() ? '기본 구성' : '내가 고른 구성') + '</em>';
    var w = id('rk834HwWarn');
    if (w) { w.textContent = HW.warn || ''; w.classList.toggle('is-on', !!HW.warn); }
    try { window.__rk834HWRender = { on: HW.on.slice(), total: DEF.order.length, at: now() }; } catch (e0) {}
    return true;
  }

  function buildSheet() {
    var el = id('rk834Hw');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rk834Hw'; el.className = 'rk834-hw'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '홈 위젯 · 메뉴 바꾸기 — 본인만의 선택');
    el.setAttribute('data-rk823-noswipe', '1');
    el.innerHTML = ''
      + '<div class="rk834-hw-hd">'
      + '  <button type="button" class="rk834-hw-back" id="rk834HwBack" aria-label="홈 위젯 설정 닫기 — 홈으로 돌아가기"><span class="chev" aria-hidden="true">‹</span>뒤로</button>'
      + '  <div class="rk834-hw-ttl"><b>홈 위젯 · 메뉴 바꾸기</b><span>본인만의 선택 — 켠 카드만 홈에 보여요 · 순서는 ↑ ↓</span></div>'
      + '</div>'
      + '<div class="rk834-hw-body" id="rk834HwBody">'
      + '  <div class="rk834-hw-warn" id="rk834HwWarn" role="status" aria-live="polite"></div>'
      + '  <div class="rk834-hw-sum" id="rk834HwSum"></div>'
      + '  <ul class="rk834-hw-list" id="rk834HwList"></ul>'
      + '</div>'
      + '<div class="rk834-hw-foot">'
      + '  <button type="button" class="rk834-hw-reset" id="rk834HwReset">기본값으로 되돌리기</button>'
      + '  <span class="rk834-hw-note">바꾸는 즉시 홈에 적용 · 이 폰에만 저장되는 개인 설정</span>'
      + '</div>';
    el.addEventListener('click', onSheetClick, true);
    (document.body || document.documentElement).appendChild(el);
    renderSheet();
    return el;
  }

  function onSheetClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk834HwBack')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} closeHomeWidget(false); return; }
    var tg = t.closest('[data-rk834tg]');
    if (tg) { try { e.preventDefault(); e.stopPropagation(); } catch (e1) {} toggleKey(tg.getAttribute('data-rk834tg')); return; }
    var up = t.closest('[data-rk834up]');
    if (up) { try { e.preventDefault(); e.stopPropagation(); } catch (e2) {} moveKey(up.getAttribute('data-rk834up'), -1); return; }
    var dn = t.closest('[data-rk834dn]');
    if (dn) { try { e.preventDefault(); e.stopPropagation(); } catch (e3) {} moveKey(dn.getAttribute('data-rk834dn'), 1); return; }
    if (t.closest('#rk834HwReset')) { try { e.preventDefault(); e.stopPropagation(); } catch (e4) {} resetHomeWidget(); return; }
  }

  function toggleKey(k) {
    if (!DEF.ready || DEF.order.indexOf(k) < 0) return false;
    var i = HW.on.indexOf(k);
    if (i >= 0) {
      if (HW.on.length <= 1) {
        HW.warn = '최소 1개 카드는 켜 둬야 홈이 비지 않아요';
        renderSheet();
        try { window.__rk834HWBlocked = { key: k, at: now() }; } catch (e0) {}
        return false;
      }
      HW.on.splice(i, 1);
    } else {
      HW.on.push(k);
    }
    HW.warn = '';
    applyDeck(HW.on, 'sheet:' + (i >= 0 ? 'off' : 'on'));
    saveHW();
    renderSheet();
    try { window.__rk834HWToggle = { key: k, on: i < 0, onCount: HW.on.length, at: now() }; } catch (e1) {}
    return true;
  }
  function moveKey(k, dir) {
    var i = HW.on.indexOf(k); if (i < 0) return false;
    var j = i + dir; if (j < 0 || j >= HW.on.length) return false;
    var a = HW.on[i]; HW.on[i] = HW.on[j]; HW.on[j] = a;
    HW.warn = '';
    applyDeck(HW.on, 'sheet:move');
    saveHW();
    renderSheet();
    try { window.__rk834HWMove = { key: k, dir: dir, at: now() }; } catch (e0) {}
    return true;
  }
  function resetHomeWidget() {
    if (!DEF.ready) initDeckDefaults();
    clearHW();
    HW.warn = '';
    HW.on = defaultOnKeys();
    applyDeck(HW.on, 'reset');
    renderSheet();
    try { window.__rk834LastReset = { at: now(), on: HW.on.slice() }; } catch (e0) {}
    return true;
  }

  function openHomeWidget() {
    if (!DEF.ready) initHomeWidgets();
    var el = buildSheet(); if (!el) return false;
    if (!el.hidden) return true;
    HW.warn = '';
    el.hidden = false; HW.open = true;
    renderSheet();
    try { var bd = id('rk834HwBody'); if (bd) bd.scrollTop = 0; } catch (e0) {}
    stackPush('rk834hw', function () { closeHomeWidget(true); });
    try { window.__rk834HWOpen = { at: now(), on: HW.on.slice() }; } catch (e1) {}
    return true;
  }
  function closeHomeWidget(byBack) {
    var el = id('rk834Hw'); if (!el || el.hidden) return false;
    el.hidden = true; HW.open = false;
    if (!byBack) stackRemove('rk834hw');
    try { window.__rk834HWClose = { byBack: !!byBack, at: now() }; } catch (e0) {}
    return true;
  }

  /* ── ▦ 전체 메뉴에 타일 1개 추가 (rk-v823 공개 API groups() 만 사용 · 재빌드로 인한 클릭 리스너 중복 0) ── */
  var tileAdded = false;
  function ensureAllMenuTile() {
    var r = window.__rk823;
    if (!r || typeof r.groups !== 'function') return false;
    var groups = r.groups();
    if (!groups || !groups[0] || !groups[0].items) return false;
    var items = groups[0].items;
    var idx = -1;
    for (var i = 0; i < items.length; i++) if (items[i] && items[i].rk834) { idx = i; break; }
    if (idx >= 0) {
      var sh0 = id('rk823All');
      if (!sh0 || sh0.querySelector('[data-rk834tile="1"]')) return true;   /* 이미 반영됨 */
    }
    if (idx < 0) {
      idx = items.length;
      items.push({ rk834: 1, ic: '🧩', lb: '홈 위젯 · 메뉴 바꾸기', sub: '본인만의 선택', run: function () { openHomeWidget(); } });
    }
    var sheet = id('rk823All');
    if (sheet) {
      var have = sheet.querySelector('.rk823-tile[data-rk823g="0"][data-rk823i="' + idx + '"]');
      if (have) {
        /* rk-v823 buildSheet 가 GROUPS 에서 그린 타일 — 표식만 붙인다(새 타일을 따로 만들지 않는다) */
        if (!have.hasAttribute('data-rk834tile')) have.setAttribute('data-rk834tile', '1');
      } else {
        /* 시트가 이미 만들어진 뒤에 추가된 경우: 같은 형식의 타일을 덧붙인다(재빌드 금지 — 클릭 리스너 중복) */
        var grp = sheet.querySelector('.rk823-grp[data-rk823grp="0"]');
        var grid = grp ? grp.querySelector('.rk823-grid') : null;
        if (grid) {
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'rk823-tile'; b.setAttribute('data-rk834tile', '1');
          b.setAttribute('data-rk823g', '0'); b.setAttribute('data-rk823i', String(idx)); b.setAttribute('data-rk823kind', 'run');
          b.setAttribute('aria-label', '홈 위젯 · 메뉴 바꾸기 — 본인만의 선택');
          b.innerHTML = '<i class="ic" aria-hidden="true">🧩</i><span class="lb">홈 위젯 · 메뉴 바꾸기</span><span class="sub">본인만의 선택</span>';
          grid.appendChild(b);
          var em = grp.querySelector('.rk823-grphd em'); if (em) em.textContent = items.length + '개';
        }
      }
    }
    tileAdded = true;
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     ② 투명 [일반 | 위성] — 바로출동 지도 · 도로 CCTV 지도
     ══════════════════════════════════════════════════════════════════════════════ */
  var SAT = { sat: false, toggles: 0, rewrites: 0, last: null };
  try { SAT.sat = (localStorage.getItem(SAT_KEY) === '1'); } catch (e0) {}
  function persistSat() { try { localStorage.setItem(SAT_KEY, SAT.sat ? '1' : '0'); } catch (e0) {} }

  function osmToEsri(src) {
    var m = String(src || '').match(/^https?:\/\/tile\.openstreetmap\.org\/(\d+)\/(\d+)\/(\d+)\.png/);
    if (!m) return null;
    return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + m[1] + '/' + m[3] + '/' + m[2];
  }
  function esriToOsm(src) {
    var m = String(src || '').match(/World_Imagery\/MapServer\/tile\/(\d+)\/(\d+)\/(\d+)/);
    if (!m) return null;
    return 'https://tile.openstreetmap.org/' + m[1] + '/' + m[3] + '/' + m[2] + '.png';
  }
  function swapImg(im) {
    var s = im.getAttribute('src') || '';
    if (SAT.sat) {
      if (s.indexOf('tile.openstreetmap.org') >= 0) { var u = osmToEsri(s); if (u) { im.setAttribute('src', u); return 1; } }
    } else if (s.indexOf('arcgisonline.com') >= 0) {
      var u2 = esriToOsm(s); if (u2) { im.setAttribute('src', u2); return 1; }
    }
    return 0;
  }
  function applyTiles(host, sel) {
    if (!host) return 0;
    var imgs = qa(sel, host), n = 0;
    for (var i = 0; i < imgs.length; i++) n += swapImg(imgs[i]);
    if (n) { SAT.rewrites += n; try { window.__rk834TileRewrites = SAT.rewrites; } catch (e1) {} }
    return n;
  }
  function applyMmTiles() {
    var n = 0;
    qa('.tr-mm-map img').forEach(function (im) { n += swapImg(im); });
    if (n) { SAT.rewrites += n; try { window.__rk834TileRewrites = SAT.rewrites; } catch (e1) {} }
    return n;
  }

  /* 도로 CCTV 지도 — 기존 Leaflet 레이어(rkCmapSetLayer · Esri World Imagery) 재사용 */
  var cctvCm = null, cctvSeen = '';
  function applyCctv() {
    var cm = window.rkCmap;
    if (!cm || !cm.map || typeof window.rkCmapSetLayer !== 'function') return false;
    var lay = cm.layer || 'normal';
    var want = SAT.sat ? 'sat' : 'normal';
    if (lay === want) { cctvSeen = want; return false; }
    if (!SAT.sat && lay !== 'sat') return false;   /* 지형·교통정보는 건드리지 않는다 */
    try { window.rkCmapSetLayer(want); } catch (e0) { return false; }
    cctvSeen = want;
    return true;
  }
  function syncCctv() {
    var cm = window.rkCmap;
    if (!cm) { cctvCm = null; cctvSeen = ''; return; }
    if (cm !== cctvCm) { cctvCm = cm; cctvSeen = ''; }
    if (!cm.map) { cctvSeen = ''; return; }
    var lay = cm.layer || 'normal';
    if (cctvSeen === '') {
      /* 지도가 처음 만들어졌을 때: 저장된 위성 설정을 적용 */
      if (SAT.sat && lay !== 'sat') { try { window.rkCmapSetLayer('sat'); } catch (e0) {} cctvSeen = 'sat'; }
      else cctvSeen = lay;
      return;
    }
    if (lay !== cctvSeen) {
      /* 트레이의 지도 종류 탭(일반/위성/지형/교통정보)으로 바뀐 경우 → 공용 상태에 반영 */
      if (lay === 'sat') { SAT.sat = true; persistSat(); SAT.toggles++; applyAll(); }
      else if (cctvSeen === 'sat') { SAT.sat = false; persistSat(); SAT.toggles++; applyAll(); }
      cctvSeen = lay;
    }
  }

  function applyAll() {
    var gn = id('gnMap'), tr = id('dvTrackMap');
    if (gn) applyTiles(gn, 'img.gn-tile');
    if (tr) applyTiles(tr, 'img.dv-tile');
    applyMmTiles();
    applyCctv();
    syncAttr();
    syncSatButtons();
  }
  function syncAttr() {
    qa('#goNow .gn-map-attr').forEach(function (el) {
      if (!el.getAttribute('data-rk834-osm')) el.setAttribute('data-rk834-osm', el.textContent || '© OpenStreetMap');
      var want = SAT.sat ? '© Esri · Maxar · Earthstar Geographics' : (el.getAttribute('data-rk834-osm') || '© OpenStreetMap');
      if (el.textContent !== want) el.textContent = want;
    });
  }
  function setSat(on, src) {
    SAT.sat = !!on; SAT.toggles++;
    SAT.last = { sat: SAT.sat, src: src || '', at: now() };
    persistSat();
    applyAll();
    try { window.__rk834LastSat = SAT.last; } catch (e0) {}
    return SAT.sat;
  }

  function syncSatButtons() {
    var cm = window.rkCmap;
    var cctvSat = (cm && cm.map) ? (cm.layer === 'sat') : SAT.sat;
    var rows = [['rk834SatGo', SAT.sat], ['rk834SatTrack', SAT.sat], ['rk834SatCctv', cctvSat]];
    for (var i = 0; i < rows.length; i++) {
      var box = id(rows[i][0]); if (!box) continue;
      var on = !!rows[i][1];
      if (box.classList.contains('is-sat') !== on) box.classList.toggle('is-sat', on);
      var btns = qa('[data-rk834-layer]', box);
      for (var j = 0; j < btns.length; j++) {
        var w = btns[j].getAttribute('data-rk834-layer') === (on ? 'sat' : 'normal');
        if (btns[j].classList.contains('is-on') !== w) btns[j].classList.toggle('is-on', w);
        if (btns[j].getAttribute('aria-pressed') !== (w ? 'true' : 'false')) btns[j].setAttribute('aria-pressed', w ? 'true' : 'false');
      }
    }
  }

  function makeToggle(idName, aria) {
    var b = id(idName); if (b) return b;
    b = document.createElement('div');
    b.id = idName; b.className = 'rk834-mapsat';
    b.setAttribute('role', 'group'); b.setAttribute('aria-label', aria || '지도 보기 전환 — 일반 · 위성');
    b.setAttribute('data-rk834', 'mapsat');
    b.innerHTML = '<button type="button" data-rk834-layer="normal" aria-pressed="false" aria-label="일반 지도로 보기">일반</button>'
      + '<button type="button" data-rk834-layer="sat" aria-pressed="false" aria-label="위성 지도로 보기">위성</button>';
    var stop = function (e) { try { e.stopPropagation(); } catch (e0) {} };
    ['pointerdown', 'mousedown', 'touchstart'].forEach(function (ev) { b.addEventListener(ev, stop, true); });
    b.addEventListener('click', function (e) {
      var bt = e.target && e.target.closest ? e.target.closest('[data-rk834-layer]') : null;
      if (!bt) { stop(e); return; }
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      setSat(bt.getAttribute('data-rk834-layer') === 'sat', 'btn:' + idName);
    }, true);
    return b;
  }

  function ensureSatButtons() {
    var go = id('goNow'), gn = id('gnMap');
    if (go && gn) {
      var b1 = makeToggle('rk834SatGo', '바로출동 지도 보기 전환 — 일반 · 위성');
      if (b1.parentNode !== go) go.appendChild(b1);
      var step = 0;
      try { step = (window.__rk815t && window.__rk815t.state) ? window.__rk815t.state().step : 0; } catch (e0) {}
      var trk = id('dvTrack');
      var trkVis = !!(trk && trk.offsetWidth > 20 && trk.offsetHeight > 20 && getComputedStyle(trk).display !== 'none');
      var show = (step === 1) && !trkVis;
      if (b1.hidden !== !show) b1.hidden = !show;
    }
    var track = id('dvTrack');
    if (track) {
      var b2 = makeToggle('rk834SatTrack', '바로출동 실시간 관제 지도 보기 전환 — 일반 · 위성');
      if (b2.parentNode !== track) track.appendChild(b2);
    }
    var cmap = id('cctv-map');
    if (cmap) {
      var b3 = makeToggle('rk834SatCctv', '도로 CCTV 지도 보기 전환 — 일반 · 위성');
      if (b3.parentNode !== cmap) cmap.appendChild(b3);
    }
  }

  /* ══ 틱 · 동기화 ══ */
  var ticks = 0, moPending = false;
  function onMut() {
    if (moPending) return;
    moPending = true;
    setTimeout(function () {
      moPending = false;
      try { ensureSatButtons(); } catch (e0) {}
      try {
        if (SAT.sat) {
          var gn = id('gnMap'), tr = id('dvTrackMap');
          if (gn) applyTiles(gn, 'img.gn-tile');
          if (tr) applyTiles(tr, 'img.dv-tile');
          applyMmTiles();
        }
        syncCctv();
        syncSatButtons();
      } catch (e1) {}
    }, 60);
  }

  function sync() {
    ticks++;
    try { if (DEF.ready && HW.applied && !deckDomOk()) { syncDeckDom(); try { T().renderPf(); } catch (e0) {} } } catch (e1) {}
    try { ensureAllMenuTile(); } catch (e2) {}
    try { ensureSatButtons(); } catch (e3) {}
    try {
      if (SAT.sat) {
        var gn = id('gnMap'), tr = id('dvTrackMap');
        if (gn) applyTiles(gn, 'img.gn-tile');
        if (tr) applyTiles(tr, 'img.dv-tile');
        applyMmTiles();
      }
      syncCctv();
      syncAttr();
      syncSatButtons();
      var g = id('goNow');
      if (g && g.classList.contains('rk834-sat') !== !!SAT.sat) g.classList.toggle('rk834-sat', !!SAT.sat);
    } catch (e4) {}
  }

  function init() {
    try { initHomeWidgets(); } catch (e0) {}
    try { ensureAllMenuTile(); } catch (e1) {}
    try { ensureSatButtons(); } catch (e2) {}
    try { if (SAT.sat) applyAll(); } catch (e3) {}
    try { setInterval(sync, 300); } catch (e4) {}
    try {
      if (window.MutationObserver) {
        var mo = new MutationObserver(onMut);
        mo.observe(document.body || document.documentElement, { childList: true, subtree: true });
      }
    } catch (e5) {}
    try { window.addEventListener('resize', function () { try { ensureSatButtons(); syncSatButtons(); } catch (e0) {} }); } catch (e6) {}
    try { window.__rkVersion = '834'; } catch (e7) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk834 = {
    ver: VER, HW_KEY: HW_KEY, SAT_KEY: SAT_KEY,
    openHomeWidget: openHomeWidget, closeHomeWidget: closeHomeWidget, resetHomeWidget: resetHomeWidget,
    toggleKey: toggleKey, moveKey: moveKey, applyDeck: applyDeck, defaultOn: defaultOnKeys,
    setSat: setSat, toggleSat: function () { return setSat(!SAT.sat, 'api'); },
    sync: sync,
    state: function () {
      var t = T();
      var deck = id('pfDeck');
      var cards = qa('.tr-pf-card', deck);
      var visCards = cards.filter(function (c) { return !c.classList.contains('is-hidden'); });
      var center = '';
      cards.forEach(function (c) { if (c.classList.contains('is-c')) center = c.getAttribute('data-pf'); });
      var saved = null; try { saved = localStorage.getItem(HW_KEY); } catch (e0) {}
      var satSaved = null; try { satSaved = localStorage.getItem(SAT_KEY); } catch (e1) {}
      var cm = id('cctv-map');
      var lt = qa('img.leaflet-tile', cm);
      var esri = 0; lt.forEach(function (x) { if ((x.getAttribute('src') || '').indexOf('arcgisonline.com') >= 0) esri++; });
      var gnt = qa('img.gn-tile', id('gnMap'));
      var dvt = qa('img.dv-tile', id('dvTrackMap'));
      var cntEsri = function (arr) { var n = 0; arr.forEach(function (x) { if ((x.getAttribute('src') || '').indexOf('arcgisonline.com') >= 0) n++; }); return n; };
      return {
        ver: VER, ticks: ticks,
        hwOpen: !!(id('rk834Hw') && !id('rk834Hw').hidden), hwBuilt: !!id('rk834Hw'),
        on: HW.on.slice(), onCount: HW.on.length, total: DEF.order.length,
        defaultOn: defaultOnKeys(), isDefault: isDefaultSel(),
        order: (t && t.PF_DECK_ORDER) ? t.PF_DECK_ORDER.slice() : [],
        visible: (t && t.PF_VISIBLE_ORDER) ? t.PF_VISIBLE_ORDER.slice() : [],
        hidden: (t && t.PF_HIDDEN_KEYS) ? Object.keys(t.PF_HIDDEN_KEYS).filter(function (k) { return t.PF_HIDDEN_KEYS[k]; }) : [],
        domOrder: cards.map(function (c) { return c.getAttribute('data-pf'); }),
        domVisible: visCards.length, domHidden: cards.length - visCards.length,
        center: center, pfIdx: (t && t.state) ? t.state.pfIdx : -1,
        saved: saved || '', applied: HW.applied, lastWhy: HW.lastWhy,
        allTiles: qa('#rk823All .rk823-tile').length,
        allHasHw: !!q('#rk823All [data-rk834tile="1"]'),
        sat: !!SAT.sat, satSaved: satSaved, toggles: SAT.toggles, rewrites: SAT.rewrites, lastSat: SAT.last,
        maps: {
          go: !!q('#rk834SatGo'), track: !!q('#rk834SatTrack'), cctv: !!q('#rk834SatCctv'),
          goHidden: !!(id('rk834SatGo') && id('rk834SatGo').hidden),
          cctvLayer: (window.rkCmap && window.rkCmap.layer) || '',
          gnTiles: { total: gnt.length, esri: cntEsri(gnt) },
          dvTiles: { total: dvt.length, esri: cntEsri(dvt) },
          cctvTiles: { total: lt.length, esri: esri }
        }
      };
    }
  };
})();
