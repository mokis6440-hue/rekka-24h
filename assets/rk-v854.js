/* ══════════════════════════════════════════════════════════════════════════════
   rk-v854.js — v854 로컬 미리보기 (커밋·푸시·배포 금지 · worker.js 무수정)
   외부 전송 호출 0 — 기존 앱 기능만 조율한다.

   [1] 대화방 1줄 입력 바 — [+ | 글로 적어도 됩니다 | 🎤] · ＋ 4칸 슬림 팝업
   [2] 하늘색 동심원 글로우 마이크 상태(대기·듣기·말하기) 반영
   [3] 대화방에서 연 전체 화면 — 하단 입력 바 상시 노출 (viewbar)
   [4] 우상단 미니 창 — 카메라·유튜브·네이버·문서·지도 (42%×34% · 유튜브 16:9 · 탭=100% · 키보드=숨김)
   [5] 내 현장 사진첩 — IndexedDB 자동 저장 · 갤러리 자동 저장 토글 · 재분석/계산서/저장/삭제
   [6] 유튜브 — 392px 충돌 무력화(rect 패치 + wrap 100%) · «꺼내» 오인식 수정 · 헛검색 방지 되묻기
   [7] 표준요금 계산서 — 말로/채팅 전 항목 자동 입력 (피견인차·견인차·견인일자·출발/도착/거리·작업인원·견인운임)
   [8] 도로 CCTV — 6곳(2×3) 페이지 + HLS 복구(v853 cctv release 의 v.load() 가 blob MSE 를 리셋하지 않게)

   검증 API: window.__rk854.state() · bar() · mini() · album() · yt() · invoice() · cctv() · dispatch()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk854) return;
  var V = '854';
  var H = document.documentElement;
  H.setAttribute('data-rk854', V);

  var S = {
    ticks: 0, chat: false, inChat: false, lastChatAt: 0,
    mini: '', miniKb: false, expanded: {}, expandedAt: 0, miniLeaves: 0,
    plusOpen: false, plusOpens: 0,
    mic: 'idle', micChanges: 0,
    viewbar: false, viewbarView: '',
    album: { saved: 0, autoSaved: 0, auto: false, open: false, count: 0, reana: 0, invoiceN: 0, deleted: 0, errors: [] },
    seen: {}, albumItems: [], wasAnalyzing: false, reanaWait: null, analyzingSeen: false, lastAnaAt: 0, pendingAna: null,
    yt: { rectPatch: 0, widthFix: 0, interceptOpen: 0, interceptSearch: 0, interceptAsk: 0, expanded: 0, lastText: '' },
    invoice: { fills: 0, last: null },
    hlsGuard: 0, hlsReattach: 0,
    cctvPage: { hw: 0, rd: 0 }, cctvTab: '', cctvCards: 0,
    log: {}
  };
  window.__rk854_log = S.log;
  function log(k, v) { try { S.log[k] = v; } catch (e) {} }
  function now() { return Date.now(); }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function txt(e) { return e ? String(e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function vis(e) { if (!e) return false; var r = e.getBoundingClientRect(); var c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.display !== 'none' && c.visibility !== 'hidden'; }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function viewNow() { return String(talkState().view || ''); }
  function setImp(el, prop, val) { try { if (el && el.style.getPropertyValue(prop) !== val) el.style.setProperty(prop, val, 'important'); } catch (e) {} }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function stampNow(d) {
    d = d || new Date();
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function timeStr(ms) {
    var d = new Date(ms || now());
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  /* v889(112c번 #218619) — 자동 저장 다운로드 파일명: 분 단위(YYYYMMDDHHMM)라 1분 내 2장 촬영 시
     크롬 «파일을 다시 다운로드하시겠습니까?» 팝업이 떠서 → 초 + 순번(_YYYYMMDD_HHMMSS_NN)으로 변경(중복 0건).
     같은 «초»에 여러 장이 오면 그 초의 순번을 01·02·03… 으로 올린다. */
  var _galStampSeq = {};
  function fileStamp(rec) {
    var at = (rec && rec.at) || now();
    var d = new Date(at);
    var sec = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '_' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds());
    var n = (_galStampSeq[sec] || 0) + 1;
    _galStampSeq[sec] = n;
    var nn = n < 10 ? ('0' + n) : String(n);
    return sec + '_' + nn;
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  /* ══════════════════════════════════════════════════════════════════════════
     [0] 대화방 감지 · 통화/말하기 상태 · 화면 하단 바(viewbar)
     ══════════════════════════════════════════════════════════════════════════ */
  function chatNow() {
    if (H.getAttribute('data-rk850-chat') === '1') return true;
    var cp = id('chatPane'); if (!cp) return false;
    var c = getComputedStyle(cp); if (c.display === 'none' || c.visibility === 'hidden') return false;
    var r = cp.getBoundingClientRect();
    return r.height >= innerHeight * 0.6 && r.top <= 70;
  }
  function micState() {
    var st = talkState();
    return st.rec ? 'listen' : ((st.speaking || st.thinking || st.busy) ? 'speak' : 'idle');
  }
  function barTick() {
    var chat = chatNow();
    var view = viewNow();
    if (chat) { S.inChat = true; S.lastChatAt = now(); }
    else if (view === 'home' && !camOpenNow()) { S.inChat = false; }   /* 카메라 오버레이만 열린 상태는 대화방 유지 */
    if (chat !== S.chat) {
      S.chat = chat;
      H.setAttribute('data-rk854-chat', chat ? '1' : '0');
      if (!chat) closePlus();
    } else if (H.getAttribute('data-rk854-chat') !== (chat ? '1' : '0')) H.setAttribute('data-rk854-chat', chat ? '1' : '0');

    /* 글로우 마이크 상태 */
    var ms = micState();
    if (ms !== S.mic) { S.mic = ms; S.micChanges++; log('Mic', { st: ms, at: now() }); }
    var vb = id('rk816sVoiceBtn');
    if (vb && vb.getAttribute('data-rk854-mic') !== ms) vb.setAttribute('data-rk854-mic', ms);
    if (vb) {
      var al = '마이크 — 말로 하기';
      if (vb.getAttribute('aria-label') !== al) { vb.setAttribute('aria-label', al); vb.removeAttribute('title'); }
    }

    /* 전체 화면 하단 입력 바 상시 노출 (대화방에서 연 화면만) */
    var full = view && view !== 'home';
    var ib = id('inputBar'); var ibr = ib ? ib.getBoundingClientRect() : null;
    var inputBarOn = !!(ibr && ibr.height > 20 && ibr.width > 50);
    var vbOn = !!(full && S.inChat && !inputBarOn && S.mini !== view);
    if (vbOn !== S.viewbar) { S.viewbar = vbOn; log('ViewBar', { on: vbOn, view: view, at: now() }); }
    S.viewbarView = vbOn ? view : '';
    if (H.getAttribute('data-rk854-viewbar') !== (vbOn ? '1' : '0')) H.setAttribute('data-rk854-viewbar', vbOn ? '1' : '0');
    /* 하단 입력 바 좌우 4px 대칭 — 대화방 또는 대화방에서 연 화면의 반반(youtube chat) 입력 바 */
    var bar4 = chat || (full && S.inChat && inputBarOn);
    if (H.getAttribute('data-rk854-bar4') !== (bar4 ? '1' : '0')) H.setAttribute('data-rk854-bar4', bar4 ? '1' : '0');
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [1] ＋ 4칸 슬림 팝업 — 카메라 · 손글씨 · 갤러리 · 타건음
     ══════════════════════════════════════════════════════════════════════════ */
  function ensurePlusPop() {
    var pop = id('rk854PlusPop');
    if (pop) return pop;
    pop = document.createElement('div');
    pop.id = 'rk854PlusPop'; pop.hidden = true;
    pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '더보기 — 카메라 · 손글씨 · 갤러리 · 타건음');
    pop.innerHTML = '<button type="button" class="rk854-pp" data-rk854-pp="camera" aria-label="카메라 — 만능 카메라 열기"><b aria-hidden="true">📷</b>카메라</button>'
      + '<button type="button" class="rk854-pp" data-rk854-pp="pad" aria-label="손글씨 — 손가락으로 써서 글자로"><b aria-hidden="true">✏️</b>손글씨</button>'
      + '<button type="button" class="rk854-pp" data-rk854-pp="gallery" aria-label="갤러리 — 앨범에서 사진 고르기"><b aria-hidden="true">🖼️</b>갤러리</button>'
      + '<button type="button" class="rk854-pp" data-rk854-pp="sound" aria-label="타건음 켜기·끄기"><b aria-hidden="true">🔊</b>타건음</button>';
    (document.body || H).appendChild(pop);
    pop.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-rk854-pp]') : null; if (!b) return;
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      var k = b.getAttribute('data-rk854-pp');
      closePlus();
      plusAct(k);
    });
    return pop;
  }
  function plusAct(k) {
    log('PlusAct', { k: k, at: now() });
    try {
      if (k === 'camera') { var c = id('rk816sCamBtn'); if (c) c.click(); else { var pb = id('photoBtn'); if (pb) pb.click(); } return true; }
      if (k === 'pad') { var p = id('rk818cPadBtn'); if (p) p.click(); return true; }
      if (k === 'gallery') { var g = id('typeGalBtn'); if (g) g.click(); return true; }
      if (k === 'sound') { var s = id('typeSndBtn'); if (s) s.click(); return true; }
    } catch (e) { log('PlusActErr', String(e)); }
    return false;
  }
  function openPlus() {
    var pop = ensurePlusPop();
    var ib = id('inputBar');
    var top = ib ? Math.round(ib.getBoundingClientRect().top) : (innerHeight - 160);
    pop.style.bottom = Math.max(8, Math.round(innerHeight - top + 8)) + 'px';
    pop.hidden = false;
    S.plusOpen = true; S.plusOpens++;
    log('PlusOpen', { n: S.plusOpens, at: now() });
    try { var pb = id('rk816sPlusBtn'); if (pb) pb.setAttribute('aria-expanded', 'true'); } catch (e) {}
  }
  function closePlus() {
    var pop = id('rk854PlusPop');
    if (pop && !pop.hidden) pop.hidden = true;
    if (S.plusOpen) log('PlusClose', { at: now() });
    S.plusOpen = false;
    try { var pb = id('rk816sPlusBtn'); if (pb) pb.setAttribute('aria-expanded', 'false'); } catch (e) {}
  }
  function togglePlus() { if (S.plusOpen) closePlus(); else openPlus(); }

  /* ══════════════════════════════════════════════════════════════════════════
     [4] 우상단 미니 창 — 카메라 · 유튜브 · 네이버 · 문서 · 지도
     ══════════════════════════════════════════════════════════════════════════ */
  var MINI_VIEWS = { youtube: 1, naver: 1, docset: 1 };   /* v860 2차 (#189702) — 경로 지도는 처음부터 100% 큰 화면(미니 창 제외) */
  function camOpenNow() { try { return !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()); } catch (e) { return false; } }
  /* v942 — «카메라 미니 창» 코드 삭제: miniEl('camera') → id('ctCam') 분기 삭제(카메라는 미니 창 대상이 아니다) */
  function miniEl(key) {
    return q('#talkRoot .tr-view-' + key + '.is-on') || q('#talkRoot .tr-view-' + key);
  }
  function miniClearClasses() {
    qa('.rk854-mini').forEach(function (e) { e.classList.remove('rk854-mini'); });
  }
  function miniTick() {
    var view = viewNow();
    var cam = camOpenNow();
    if (view === 'home' && !cam) { S.expanded = {}; }
    var want = '';
    /* v942 — «카메라를 rk854-mini(오른쪽 위 작은 창 · z 970)로 줄이던» 분기를 삭제했다.
       (전에는 톡방에서 카메라를 열면 여기서 rk854-mini 를 붙였고, rk-v860 camGuardTick 이 180ms 마다 도로 펐다
        → 카메라 ⇄ 톡방이 번쩍였다. 카메라는 항상 100% 전체 화면 1겹) */
    if (!cam && view && view !== 'home' && S.inChat && MINI_VIEWS[view] && !S.expanded[view]) want = view;

    if (want !== S.mini) {
      miniClearClasses();
      S.mini = want;
      if (want) {
        H.setAttribute('data-rk854-mini', want);
        var el = miniEl(want);
        if (el) el.classList.add('rk854-mini');
        log('Mini', { k: want, at: now() });
      } else {
        H.removeAttribute('data-rk854-mini');
      }
    } else if (want) {
      var el2 = miniEl(want);
      if (el2 && !el2.classList.contains('rk854-mini')) el2.classList.add('rk854-mini');
    }

    /* 키보드 올라오면 미니 창 자동 숨김 */
    var kb = H.getAttribute('data-rk850-kb') === '1' || document.documentElement.classList.contains('rk841-kbhome')
      || (window.visualViewport && (innerHeight - window.visualViewport.height) > 120);
    if (!!kb !== S.miniKb) {
      S.miniKb = !!kb;
      if (kb) H.setAttribute('data-rk854-minikb', '1'); else H.removeAttribute('data-rk854-minikb');
      log('MiniKb', { kb: !!kb, at: now() });
    }
  }
  function miniExpand() {
    var key = H.getAttribute('data-rk854-mini'); if (!key) return false;
    S.expanded[key] = true; S.expandedAt = now(); S.miniLeaves++;
    miniClearClasses();
    S.mini = ''; H.removeAttribute('data-rk854-mini');
    log('MiniExpand', { k: key, n: S.miniLeaves, at: now() });
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [5] 내 현장 사진첩 — IndexedDB (서버 0원)
     ══════════════════════════════════════════════════════════════════════════ */
  var DB_NAME = 'rk854_album', DB_VER = 1, STORE = 'photos', GAL_KEY = 'rk854_galauto_v1';
  function idbOpen() {
    return new Promise(function (res, rej) {
      try {
        var rq = indexedDB.open(DB_NAME, DB_VER);
        rq.onupgradeneeded = function () { var db = rq.result; if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'id' }); };
        rq.onsuccess = function () { res(rq.result); };
        rq.onerror = function () { rej(rq.error); };
      } catch (e) { rej(e); }
    });
  }
  function idbPut(rec) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        try { var tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(rec); tx.oncomplete = function () { res(true); }; tx.onerror = function () { rej(tx.error); }; } catch (e) { rej(e); }
      });
    });
  }
  function idbAll() {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        try {
          var out = []; var tx = db.transaction(STORE, 'readonly'); var rq = tx.objectStore(STORE).openCursor();
          rq.onsuccess = function () { var c = rq.result; if (c) { out.push(c.value); c.continue(); } else res(out); };
          rq.onerror = function () { rej(rq.error); };
        } catch (e) { rej(e); }
      });
    });
  }
  function idbDel(key) {
    return idbOpen().then(function (db) {
      return new Promise(function (res, rej) {
        try { var tx = db.transaction(STORE, 'readwrite'); tx.objectStore(STORE).delete(key); tx.oncomplete = function () { res(true); }; tx.onerror = function () { rej(tx.error); }; } catch (e) { rej(e); }
      });
    });
  }
  var AUTO_OFF_MIG = 'rk899_autodl_off_v1';
  function galAutoLoad() {
    /* v896(101번) — 기본 OFF: 촬영본은 자체 보관함(rk101_vault)에 자동 저장되고 폰 갤러리 자동 다운로드(크롬 배너)는 사용자가 켤 때만
       v899(#222911·#222922) — «다운로드 안뜨게해» «모든 사용자 안뜨게해»: 모든 사용자 자동 다운로드 기본 OFF.
       이전 버전에서 ON('1')으로 저장돼 있던 값도 v899 최초 진입 1회 강제로 OFF('0')로 마이그레이션한다.
       이후 사용자가 «내 현장 사진첩» 설정에서 직접 다시 켜면(galAutoSave(true)) 그 선택은 존중한다. */
    try {
      if (!localStorage.getItem(AUTO_OFF_MIG)) {
        localStorage.setItem(GAL_KEY, '0');
        localStorage.setItem(AUTO_OFF_MIG, '1');
        try { window.__rk899AutoDlMig = { from: '1?', to: '0', at: now() }; } catch (eM0) {}
      }
    } catch (eM) {}
    try { var v = localStorage.getItem(GAL_KEY); if (v == null) return false; return v === '1'; } catch (e) { return false; }
  }
  function galAutoSave(on) {
    S.album.auto = !!on;
    try { localStorage.setItem(GAL_KEY, on ? '1' : '0'); } catch (e) {}
    log('GalAuto', { on: !!on, at: now() });
  }
  function albumLoad() {
    return idbAll().then(function (list) {
      list.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
      S.albumItems = list; S.album.count = list.length;
      for (var i = 0; i < list.length; i++) S.seen[list[i].id] = 1;
      if (S.album.open) renderAlbum();
      return list;
    }, function (e) { S.album.errors.push(String(e)); return []; });
  }
  function triggerGallerySave(rec) {
    try {
      var a = document.createElement('a');
      a.href = rec.dataUrl; a.download = '렉카연대_현장_' + fileStamp(rec) + '.jpg';
      a.style.display = 'none';
      (document.body || H).appendChild(a);
      a.click();
      setTimeout(function () { try { a.remove(); } catch (e) {} }, 400);
      S.album.autoSaved++;
      log('GalSave', { id: rec.id, n: S.album.autoSaved, at: now() });
      return true;
    } catch (e) { S.album.errors.push('gal:' + String(e)); return false; }
  }
  function albToast(msg, withBtn) {
    var t = id('rk854AlbToast');
    if (!t) {
      t = document.createElement('div'); t.id = 'rk854AlbToast'; t.setAttribute('role', 'status');
      t.innerHTML = '<span id="rk854AlbToastTx"></span><button type="button" id="rk854AlbToastBtn">갤러리 저장</button><button type="button" id="rk854AlbToastOpen">사진첩</button>';
      (document.body || H).appendChild(t);
      t.addEventListener('click', function (e) {
        var bt = e.target && e.target.closest ? e.target : null; if (!bt) return;
        e.preventDefault(); e.stopPropagation();
        if (bt.id === 'rk854AlbToastBtn') { var it = S.albumItems[0]; if (it) triggerGallerySave(it); toastHide(); }
        else if (bt.id === 'rk854AlbToastOpen') { toastHide(); openAlbum(); }
      });
    }
    id('rk854AlbToastTx').textContent = String(msg || '');
    var btn = id('rk854AlbToastBtn');
    if (btn) btn.hidden = !withBtn;
    t.classList.add('is-on');
    clearTimeout(albToast._t); albToast._t = setTimeout(toastHide, 5200);
  }
  function toastHide() { var t = id('rk854AlbToast'); if (t) t.classList.remove('is-on'); }

  function albumSaveShot(shot) {
    var T = window.__talkCam;
    var memo = ''; try { memo = (T && T.getPhotoMemo && T.getPhotoMemo()) || ''; } catch (e) {}
    var rec = {
      id: String(shot.id || ('a' + shot.at)), at: shot.at || now(), time: timeStr(shot.at),
      loc: String(shot.loc || ''), geo: shot.geo || null, dataUrl: shot.dataUrl,
      memo: memo, analysis: '', vision: null, origin: 'camera', savedAt: now()
    };
    if (!rec.analysis && S.pendingAna && now() - S.pendingAna.at < 20000) {
      rec.analysis = S.pendingAna.text; rec.vision = S.pendingAna.res; S.pendingAna = null;
    }
    S.albumItems.unshift(rec); S.album.count = S.albumItems.length;
    idbPut(rec).then(function () { S.album.saved++; log('AlbumSave', { id: rec.id, n: S.album.saved, at: now() }); }, function (e) { S.album.errors.push('put:' + String(e)); });
    /* v899 — 자동 다운로드 기본 OFF: 조용히 자체 보관함(IndexedDB)에만 저장.
       사용자가 «내 현장 사진첩»에서 «찍을 때 갤러리 자동 저장»을 직접 켠 경우에만 다운로드(허용된 선택).
       기본 상태에서는 [갤러리 저장] 버튼을 직접 누를 때만 내려받는다. */
    if (S.album.auto) {
      var ok = triggerGallerySave(rec);
      albToast('자동 저장됨' + (ok ? ' · 갤러리 자동 저장 시도' : ''), !ok);
    } else {
      albToast('자체 보관함에 자동 저장됨', true);
    }
    if (S.album.open) renderAlbum();
  }
  function albumTick() {
    var T = window.__talkCam; if (!T || !T.getShots) return;
    try {
      var shots = T.getShots() || [];
      for (var i = 0; i < shots.length; i++) {
        var sh = shots[i]; if (!sh || !sh.dataUrl) continue;
        var key = String(sh.id || ('a' + sh.at));
        if (S.seen[key]) continue;
        S.seen[key] = 1;
        /* 같은 사진이 짧은 간격으로 두 번 잡힐 때(자동 분석컷 중복) 사진첩에는 한 장만 */
        var dup = false;
        for (var dq = 0; dq < S.albumItems.length; dq++) { if (S.albumItems[dq].dataUrl === sh.dataUrl && (now() - (S.albumItems[dq].at || 0)) < 30000) { dup = true; break; } }
        if (dup) continue;
        albumSaveShot(sh);
      }
    } catch (e) { S.album.errors.push('scan:' + String(e)); }
    /* AI 분석 결과 훅 — analyzeShot 이 결과를 받는 순간 window.__talkCamOnResult(res) 를 부른다 */
    if (window.__talkCamOnResult !== rk854OnResult) {
      S.prevOnResult = window.__talkCamOnResult;
      window.__talkCamOnResult = rk854OnResult;
    }
    /* analyzeShot(dataUrl) 랩핑 — 어느 사진을 분석한 것인지(anaUrl) 기록해 분석 결과를 그 레코드에 붙인다 */
    if (T.analyzeShot && !T.analyzeShot.__rk854) {
      var oa = T.analyzeShot;
      var wa = function (url) { try { S.anaUrl = String(url || ''); } catch (eA) {} return oa.apply(this, arguments); };
      wa.__rk854 = 1;
      try { T.analyzeShot = wa; } catch (eB) {}
    }
  }
  function rk854OnResult(res) {
    try {
      var T = window.__talkCam;
      var text = ''; try { text = (res && T && T.formatVision) ? String(T.formatVision(res) || '') : ''; } catch (e0) {}
      if (res || text) {
        S.lastAnaAt = now();
        if (S.reanaWait) {
          var rw = S.reanaWait; S.reanaWait = null; S.album.reana++;
          var it2 = albumFind(rw.id);
          if (it2) { it2.analysis = text; it2.vision = res; it2.reanalyzedAt = now(); idbPut(it2); log('ReAnaDone', { id: rw.id, n: S.album.reana, at: now() }); if (S.album.open) renderAlbum(); }
        } else {
          var assigned = false;
          var pick = function (it) { it.analysis = text; it.vision = res; idbPut(it); log('AlbumAna', { id: it.id, at: now() }); if (S.album.open) renderAlbum(); assigned = true; };
          if (S.anaUrl) {
            for (var j = 0; j < S.albumItems.length; j++) {
              if (S.albumItems[j].dataUrl === S.anaUrl && !S.albumItems[j].analysis) { pick(S.albumItems[j]); break; }
            }
          }
          if (!assigned) {
            for (var k = 0; k < S.albumItems.length; k++) {
              if (!S.albumItems[k].analysis) { pick(S.albumItems[k]); break; }
            }
          }
          if (!assigned) S.pendingAna = { res: res, text: text, at: now() };   /* 레코드 생성 전에 분석이 끝난 경우 — 다음 저장에 붙인다 */
        }
      }
      if (typeof S.prevOnResult === 'function') { try { S.prevOnResult(res); } catch (e1) {} }
    } catch (e) { S.album.errors.push('res:' + String(e)); }
  }
  function albumFind(key) { for (var i = 0; i < S.albumItems.length; i++) if (String(S.albumItems[i].id) === String(key)) return S.albumItems[i]; return null; }

  function albumEnsure() {
    var a = id('rk854Album'); if (a) return a;
    a = document.createElement('div'); a.id = 'rk854Album'; a.hidden = true;
    a.setAttribute('role', 'dialog'); a.setAttribute('aria-modal', 'true'); a.setAttribute('aria-label', '내 현장 사진첩');
    a.innerHTML = '<div class="rk854-alb-card">'
      + '<div class="rk854-alb-hd"><b>내 현장 사진첩</b><span id="rk854AlbN">0장</span><button type="button" id="rk854AlbX" aria-label="사진첩 닫기">✕</button></div>'
      + '<label class="rk854-alb-tog"><span>찍을 때 갤러리 자동 저장</span><input type="checkbox" id="rk854AlbAuto"></label>'
      + '<p class="rk854-alb-note">이 사진첩은 이 폰(IndexedDB)에만 저장돼요 — 서버비 0원 · 브라우저 캐시·데이터를 전체 삭제하면 사진첩도 같이 지워져요.</p>'
      + '<div class="rk854-alb-list" id="rk854AlbList"></div></div>';
    (document.body || H).appendChild(a);
    a.addEventListener('click', function (e) {
      if (e.target === a) { closeAlbum(); return; }
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      if (t.closest('#rk854AlbX')) { e.preventDefault(); closeAlbum(); return; }
      var b = t.closest('[data-rk854-albact]'); if (!b) return;
      e.preventDefault(); e.stopPropagation();
      albumAct(b.getAttribute('data-rk854-albact'), b.getAttribute('data-id'));
    });
    var ck = id('rk854AlbAuto');
    if (ck) ck.addEventListener('change', function () { galAutoSave(!!ck.checked); });
    return a;
  }
  function albumAct(act, key) {
    var it = albumFind(key); if (!it) return;
    if (act === 'reana') {
      var T = window.__talkCam;
      if (!T || !T.analyzeShot) return;
      S.reanaWait = { id: it.id, at: now() }; S.analyzingSeen = false;
      closeAlbum();
      try { T.analyzeShot(it.dataUrl, true); log('ReAna', { id: it.id, at: now() }); } catch (e) { S.reanaWait = null; }
    } else if (act === 'invoice') {
      try {
        var ds = window.__talk && window.__talk.dsState;
        if (ds) {
          if (!Array.isArray(ds.photos)) ds.photos = [];
          if (ds.photos.indexOf(it.dataUrl) < 0) ds.photos.push(it.dataUrl);
          try { window.__talk.dsSync(); } catch (e1) {}
        }
        S.album.invoiceN++;
        closeAlbum();
        try { window.__talk.openView('docset', { dsPage: 'invoice' }); } catch (e2) {}
        try { window.__talk.dsSync(); } catch (e3) {}
        albToast('표준요금 계산서에 사진을 첨부했어요', false);
        log('AlbumToInvoice', { id: it.id, n: S.album.invoiceN, at: now() });
      } catch (e) { S.album.errors.push('inv:' + String(e)); }
    } else if (act === 'save') {
      triggerGallerySave(it);
      albToast('갤러리로 저장했어요', false);
    } else if (act === 'del') {
      idbDel(it.id).then(function () { S.album.deleted++; log('AlbumDel', { id: it.id, at: now() }); }, function () {});
      S.albumItems = S.albumItems.filter(function (x) { return String(x.id) !== String(it.id); });
      S.album.count = S.albumItems.length;
      try { delete S.seen[String(it.id)]; } catch (e) {}
      renderAlbum();
    }
  }
  function renderAlbum() {
    var list = id('rk854AlbList'); if (!list) return;
    id('rk854AlbN').textContent = S.albumItems.length + '장';
    var ck = id('rk854AlbAuto'); if (ck) ck.checked = !!S.album.auto;
    if (!S.albumItems.length) { list.innerHTML = '<div class="rk854-alb-empty">아직 저장된 현장 사진이 없어요.<br>만능 카메라로 찍으면 바로 여기 자동 저장돼요.</div>'; return; }
    list.innerHTML = S.albumItems.map(function (it) {
      return '<div class="rk854-alb-item" data-id="' + esc(it.id) + '">'
        + '<img src="' + esc(it.dataUrl) + '" alt="현장 사진 ' + esc(it.time) + '">'
        + '<div class="rk854-alb-mid">'
        + '<div class="rk854-alb-meta">' + esc(it.time || timeStr(it.at)) + (it.loc ? (' · ' + esc(it.loc)) : '') + '</div>'
        + (it.memo ? '<div class="rk854-alb-memo">📝 ' + esc(it.memo) + '</div>' : '')
        + '<div class="rk854-alb-ana">' + esc(it.analysis || '분석 결과 없음') + '</div>'
        + '<div class="rk854-alb-acts">'
        + '<button type="button" data-rk854-albact="reana" data-id="' + esc(it.id) + '">재분석</button>'
        + '<button type="button" data-rk854-albact="invoice" data-id="' + esc(it.id) + '">계산서로</button>'
        + '<button type="button" data-rk854-albact="save" data-id="' + esc(it.id) + '">다른 곳 저장</button>'
        + '<button type="button" data-rk854-albact="del" data-id="' + esc(it.id) + '">삭제</button>'
        + '</div></div></div>';
    }).join('');
  }
  function openAlbum() {
    var a = albumEnsure();
    S.album.auto = galAutoLoad(); S.album.open = true;
    a.hidden = false; renderAlbum();
    albumLoad();
    log('AlbumOpen', { n: S.albumItems.length, at: now() });
  }
  function closeAlbum() { var a = id('rk854Album'); if (a) a.hidden = true; S.album.open = false; }
  function camAlbumBtn() {
    if (!camOpenNow()) return;
    var extra = id('rkOExtra'); if (!extra) return;
    var b = id('rk854CamAlbum');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'rk854CamAlbum';
      b.setAttribute('aria-label', '내 현장 사진첩 열기');
      b.innerHTML = '사진첩<b id="rk854CamAlbumN">0</b>';
      extra.insertBefore(b, extra.firstChild);
      b.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} openAlbum(); });
    }
    var n = id('rk854CamAlbumN'); if (n && n.textContent !== String(S.albumItems.length)) n.textContent = String(S.albumItems.length);
    if (b.getAttribute('data-rk854-for') !== '1') b.setAttribute('data-rk854-for', '1');
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [6] 유튜브 — 392px 충돌 무력화 (rect 패치 + wrap 100% 가드)
     ══════════════════════════════════════════════════════════════════════════ */
  function ytSplit() { var m = H.getAttribute('data-rk848-yt'); return m === 'banban' || m === 'chat'; }
  function ytNeedFull() { return ytSplit() || H.getAttribute('data-rk854-mini') === 'youtube'; }
  function forceFullW(el) {
    if (!el) return;
    setImp(el, 'width', '100%'); setImp(el, 'max-width', '100%'); setImp(el, 'min-width', '0');
    setImp(el, 'left', '0'); setImp(el, 'right', '0'); setImp(el, 'margin-left', '0'); setImp(el, 'margin-right', '0');
  }
  function ytPatchRect() {
    var view = q('.tr-view-youtube'); if (!view) return;
    if (view.__rk854Rect) return;
    var orig = view.getBoundingClientRect.bind(view);
    view.getBoundingClientRect = function () {
      var r = orig();
      if (ytNeedFull()) {
        /* rk-v852/v839 의 ytMeasure·ytFit 은 vr.width - 20 로 392px 을 계산한다.
           여기서 +20 을 돌려주면 W = 실제 화면 폭(412·미니 173) → 오른쪽 20px 틈 0 */
        return { x: r.x, y: r.y, left: r.left, top: r.top, right: r.right + 20, bottom: r.bottom, width: r.width + 20, height: r.height, toJSON: function () { return this; } };
      }
      return r;
    };
    view.__rk854Rect = 1; S.yt.rectPatch++;
    log('YtRectPatch', { at: now() });
  }
  function ytTick() {
    var wrap = id('ytPlayerWrap'); if (!wrap) return;
    ytPatchRect();
    var view = q('.tr-view-youtube');
    if (view && !view.__rk854Rect) ytPatchRect();
    if (!ytNeedFull()) return;
    setImp(wrap, 'width', '100%'); setImp(wrap, 'max-width', '100%'); setImp(wrap, 'min-width', '0');
    setImp(wrap, 'left', '0'); setImp(wrap, 'right', '0'); setImp(wrap, 'margin-left', '0'); setImp(wrap, 'margin-right', '0');
    qa('iframe', wrap).forEach(forceFullW);
    qa('.rk852-panefb', wrap).forEach(forceFullW);
    qa('#ytFrame, #ytFrame2, #ytFrame3', wrap).forEach(function (fr) {
      /* rk-v852 ytApply 가 392 기준 left 를 다시 쓰면 즉시 0 으로 (같은 important 덮어쓰기) */
      if (fr.style.getPropertyValue('left') && fr.style.getPropertyValue('left') !== '0px') setImp(fr, 'left', '0px');
      setImp(fr, 'width', '100%'); setImp(fr, 'max-width', '100%');
    });
    var app = id('appPane');
    if (app && getComputedStyle(app).display !== 'flex') { setImp(app, 'display', 'flex'); setImp(app, 'visibility', 'visible'); setImp(app, 'opacity', '1'); }
    S.yt.widthFix++;
    if (!wrap.__rk854Obs) {
      wrap.__rk854Obs = 1;
      try {
        new MutationObserver(function () {
          if (!ytNeedFull()) return;
          if (wrap.style.getPropertyValue('width') !== '100%') {
            setImp(wrap, 'width', '100%'); setImp(wrap, 'max-width', '100%'); setImp(wrap, 'left', '0'); setImp(wrap, 'right', '0');
            setImp(wrap, 'margin-left', '0'); setImp(wrap, 'margin-right', '0');
          }
        }).observe(wrap, { attributes: true, attributeFilter: ['style'] });
      } catch (e) {}
    }
  }

  /* ── 발화 라우터 보정: «꺼내/열어/띄워» = 무조건 유튜브 열기 · 헛검색 방지 ── */
  var YT_STRIP_WORDS = /(?:유튜브|유투브|youtube|화면|좀|제발|빨리|어서|한번|한\s*번|다시|지금|당장|그냥|살짝|꺼내봐|꺼내\s*줘|꺼내줘|꺼내달라|꺼내|열어봐|열어\s*줘|열어줘|열어|띄워봐|띄워\s*줘|띄워줘|띄워|보여줘|보여\s*줘|틀어줘|틀어\s*줘|틀어봐|틀어|재생해줘|재생해|재생|켜줘|켜|검색해\s*줘|검색해줘|검색|찾아줘|찾아|에서|으로|를|을|은|는|에|로|좀|티비|tv|영상|노래|음악)/gi;
  function ytCleanQuery(s) {
    var t = String(s || '').replace(/^(레키야|레키|렉키야|렉키)[,]?\s*/, '');
    t = t.replace(YT_STRIP_WORDS, ' ');
    t = t.replace(/[,.!?~…·]+/g, ' ').replace(/\s+/g, ' ').trim();
    return t;
  }
  function ytLooksLikeSentence(q) {
    if (!q) return false;
    var t = q.replace(/\s+/g, '');
    if (/(니까|니깐|면은|하면|하는데|는데|거든|잖아|습니다|어요$|아요$|해요$|네요$|래요$|할게|하려고|는가$|은가$|을까|까\?|지\?|다$|요$|와요$|워요$|해야|하는지|떠나|였어|했어)/.test(t)) return true;
    return false;
  }
  function ytPreHandle(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!/(유튜브|유투브|youtube)/i.test(s)) return null;
    var body = s.replace(/^(레키야|레키|렉키야|렉키)[,]?\s*/, '');
    var hasOpen = /(꺼내|열어|띄워)/.test(body);
    var isStopOnly = !hasOpen && /(꺼|꺼줘|끄|꺼버려|멈춰|멈춤|정지|스톱|중지|그만)/.test(body) && !/(틀어|재생|켜|검색|찾아|들려)/.test(body);
    if (isStopOnly) return null;                 /* «유튜브 꺼줘» → 기존 정지 경로 그대로 */
    if (!hasOpen) {
      /* 꺼내/열어/띄워 없이 «유튜브를 떠나니까 하면은» 처럼 문장만 남은 발화 → 헛검색 금지 */
      var q0 = ytCleanQuery(body);
      if (q0 && ytLooksLikeSentence(q0) && !/(틀어|재생|켜|검색|찾아|들려|노래|곡|가수|영상)/.test(body)) return { kind: 'ask' };
      if (!q0 && /(틀어|재생|켜|검색|찾아|들려)/.test(body)) return { kind: 'open' };
      return null;                               /* «유튜브에서 임영웅 틀어줘» 등은 기존 경로 */
    }
    var q = ytCleanQuery(body);
    if (!q) return { kind: 'open' };
    if (ytLooksLikeSentence(q)) return { kind: 'ask' };
    return { kind: 'search', q: q };
  }
  function rkReply(text, reply, kind) {
    var T = window.__talk; if (!T) return;
    var st = T.state;
    try { if (st.rec && T.stopRec) T.stopRec('cancel'); } catch (e0) {}
    try { if (st.speaking && T.stopSpeak) T.stopSpeak(false); } catch (e1) {}
    st.contSilent = 0; st.busy = true; st.thinking = true; st.turns = (st.turns || 0) + 1;
    try { T.noteActivity && T.noteActivity(); } catch (e2) {}
    try { T.updateAuto && T.updateAuto(); } catch (e3) {}
    try { T.updateRekki && T.updateRekki(); } catch (e4) {}
    try { T.addBubble('user', text); } catch (e5) {}
    try { st.history.push({ role: 'user', content: text }); } catch (e6) {}
    st.lastUserText = text;
    try { T.hideTyping && T.hideTyping(); } catch (e7) {}
    st.thinking = false; st.busy = false;
    try { T.addBubble('ai', reply); } catch (e8) {}
    try { st.history.push({ role: 'assistant', content: reply }); } catch (e9) {}
    try {
      if (T.speak) T.speak(reply, { onDone: function () { try { T.finishTurn && T.finishTurn(); } catch (e10) {} } });
    } catch (e11) {}
    log('Reply', { kind: kind || '', at: now() });
  }
  function ytDoIntent(r, text) {
    var T = window.__talk;
    S.yt.lastText = text;
    if (r.kind === 'open') {
      S.yt.interceptOpen++;
      try { T.openView('youtube'); } catch (e) { try { T.openView('youtube', { query: '' }); } catch (e2) {} }
      rkReply(text, '네! 유튜브 열었어요. 어떤 노래나 영상을 틀어 드릴까요?', 'yt-open');
      log('YtOpen', { n: S.yt.interceptOpen, at: now() });
      return;
    }
    if (r.kind === 'search') {
      S.yt.interceptSearch++;
      try { T.openView('youtube', { query: '유튜브 ' + r.q, raw: r.q }); } catch (e) {}
      rkReply(text, '네! 유튜브에서 「' + r.q + '」 찾아 틀어 드릴게요.', 'yt-search');
      log('YtSearch', { q: r.q, n: S.yt.interceptSearch, at: now() });
      return;
    }
    /* ask — 유튜브 화면만 열고 검색은 하지 않은 채 되묻기 */
    S.yt.interceptAsk++;
    try { T.openView('youtube'); } catch (e1) {}
    rkReply(text, '어떤 노래나 영상을 틀어 드릴까요?', 'yt-ask');
    log('YtAsk', { n: S.yt.interceptAsk, at: now() });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [7] 표준요금 계산서 — 말로/채팅 전 항목 자동 입력
     ══════════════════════════════════════════════════════════════════════════ */
  var INV_LABELS = [
    ['own', /(?:피\s*견인\s*차|피견인\s*차량|피견인)/g],
    ['truck', /(?:견인차|구난차|견인\s*차량)/g],
    ['date', /(?:견인\s*일[자시]|견인\s*일시)/g],
    ['from', /(?:출발지?|출발\s*위치)/g],
    ['to', /(?:도착지?|도착\s*위치)/g],
    ['worker', /(?:작업\s*(?:인원|자|팀)|작업자\s*이름)/g],
    ['fare', /(?:견인\s*운임)/g]
  ];
  function plateIn(s) { var m = String(s || '').match(/(\d{2,3})\s*([가-힣])\s*(\d{4})/); return m ? (m[1] + m[2] + m[3]) : ''; }
  function segOfTon(ton) { var n = Number(ton) || 0; if (!n) return -1; if (n < 2.5) return 0; if (n < 4) return 1; if (n < 8) return 2; if (n < 12) return 3; return 4; }
  function parseDateKo(chunk) {
    var s = String(chunk || '').trim(); if (!s) return '';
    var y = new Date().getFullYear(), mo = 0, d = 0, hh = -1, mm = 0;
    var m1 = s.match(/(\d{4})\s*[.\-]\s*(\d{1,2})\s*[.\-]\s*(\d{1,2})(?:\s*(\d{1,2})\s*[:시]\s*(\d{1,2})?)?/);
    if (m1) { y = +m1[1]; mo = +m1[2]; d = +m1[3]; if (m1[4] != null) hh = +m1[4]; if (m1[5] != null) mm = +m1[5]; }
    else {
      var m2 = s.match(/(?:(\d{4})\s*년\s*)?(\d{1,2})\s*월\s*(\d{1,2})\s*일(?:\s*(오전|오후)?\s*(\d{1,2})\s*시(?:\s*(\d{1,2})\s*분)?)?/);
      if (!m2) return '';
      if (m2[1]) y = +m2[1]; mo = +m2[2]; d = +m2[3];
      if (m2[5] != null) { hh = +m2[5]; if (m2[4] === '오후' && hh < 12) hh += 12; if (m2[4] === '오전' && hh === 12) hh = 0; }
      if (m2[6] != null) mm = +m2[6];
    }
    if (!mo || !d) return '';
    if (hh < 0) { var nd = new Date(); hh = nd.getHours(); mm = nd.getMinutes(); }
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    return y + '.' + p2(mo) + '.' + p2(d) + ' ' + p2(hh) + ':' + p2(mm);
  }
  function parseInvoiceText(s0) {
    var s = String(s0 || '').replace(/\s+/g, ' ').trim(); if (!s) return null;
    var hits = [];
    for (var li = 0; li < INV_LABELS.length; li++) {
      var L = INV_LABELS[li], re = L[1]; re.lastIndex = 0; var m;
      while ((m = re.exec(s))) {
        if (L[0] === 'truck' && /피\s*$/.test(s.slice(Math.max(0, m.index - 3), m.index))) continue;
        if (L[0] === 'own' && /트럭|견인차량/.test(m[0])) continue;
        hits.push({ k: L[0], i: m.index, e: m.index + m[0].length });
        if (!m[0].length) re.lastIndex++;
      }
    }
    hits.sort(function (a, b) { return a.i - b.i; });
    var ch = {};
    for (var h = 0; h < hits.length; h++) {
      var cur = hits[h], nxt = hits[h + 1] ? hits[h + 1].i : s.length;
      ch[cur.k] = s.slice(cur.e, nxt).replace(/^[\s:：=]+/, '').trim();
    }
    var o = {}, n = 0;
    if (ch.own) {
      var own = ch.own.replace(/(?:까지|에서)$/g, '');
      var pl = plateIn(own); if (pl) { o.carNo = pl; own = own.replace(/(\d{2,3})\s*([가-힣])\s*(\d{4})/, ' '); n++; }
      var tm = own.match(/(\d+(?:\.\d+)?)\s*톤\s*([가-힣A-Za-z]{0,6})?/);
      if (tm) { o.ton = Number(tm[1]); o.carType = (tm[1] + '톤' + (tm[2] ? ' ' + tm[2] : '')).trim(); n++; }
      else { var ow = own.replace(/[\s,]+/g, ' ').trim(); if (ow) { o.carType = ow; n++; } }
    }
    if (ch.truck) {
      var tr = ch.truck; var tp = plateIn(tr);
      if (tp) { o.truck = tp; n++; }
      else { var tv = tr.replace(/(?:까지|에서)$/g, '').trim(); if (tv && tv.length <= 18) { o.truck = tv; n++; } }
    }
    if (ch.date) { var dt = parseDateKo(ch.date); if (dt) { o.towDate = dt; n++; } }
    if (ch.from) { var fr = ch.from.replace(/(?:에서|부터|까지)$/g, '').replace(/\s.*$/, '').replace(/^[,，·\-~\s]+|[,，·\-~\s]+$/g, '').trim(); if (fr) { o.towFrom = fr; n++; } }
    if (ch.to) {
      var to = ch.to.replace(/^.*?에서\s*/, '').replace(/\s*(?:까지)?\s*\d+(?:\.\d+)?\s*(?:km|킬로|키로|킬로미터).*$/i, '').replace(/까지$/, '').replace(/^[,，·\-~\s]+|[,，·\-~\s]+$/g, '').trim();
      if (to) { o.towTo = to; n++; }
    }
    if (!o.towFrom || !o.towTo) {
      var mf = s.match(/([가-힣A-Za-z0-9]+(?:시청|구청|역|동|IC|TG|공장|터미널|병원|대학|교차로)?)에서\s*([가-힣A-Za-z0-9]+(?:시청|구청|역|동|IC|TG|공장|터미널|병원|대학|교차로)?)\s*까지/);
      if (mf) { if (!o.towFrom) { o.towFrom = mf[1]; n++; } if (!o.towTo) { o.towTo = mf[2]; n++; } }
    }
    var mk = s.match(/(\d+(?:\.\d+)?)\s*(?:km|킬로미터|킬로|키로)/i);
    if (mk) { o.km = Math.round(Number(mk[1])); if (o.km > 0) n++; }
    var ms = s.match(/(\d)\s*구간/); if (ms) { o.seg = Math.max(0, Math.min(4, Number(ms[1]) - 1)); n++; }
    if (o.seg == null && o.ton > 0) { var sg = segOfTon(o.ton); if (sg >= 0) o.seg = sg; }
    if (ch.worker) {
      var wk = ch.worker;
      var wc = wk.match(/(\d+)\s*명/);
      if (wc) { o.workerCount = Number(wc[1]); n++; }
      var rest = wk.replace(/(\d+)\s*명/, ' ').replace(/(?:견인\s*운임|계산서|채워|입력|자동|표준\s*요금).*$/, ' ');
      var names = rest.split(/[,\s·/]+/).map(function (x) { return x.trim(); }).filter(function (x) { return x.length >= 2 && x.length <= 5 && /^[가-힣]+$/.test(x) && !/(명|원|까지|에서|계산서|견인|운임|작업)/.test(x); });
      if (names.length) { o.workerNames = names.slice(0, 8); if (!o.workerCount) o.workerCount = o.workerNames.length; n++; }
    }
    if (ch.fare) {
      var fa = ch.fare.match(/([\d,]+(?:\.\d+)?)\s*(만)?\s*원?/);
      if (fa) { var amt = Math.round(Number(String(fa[1]).replace(/,/g, '')) * (fa[2] ? 10000 : 1)); if (amt > 0) { o.amount = amt; n++; } }
    }
    o._n = n;
    return n > 0 ? o : null;
  }
  function invoiceVisible() { var e = id('r819OwnName'); return !!(e && e.offsetParent !== null); }
  function invoiceApply(o, text) {
    var T = window.__talk, ds = T && T.dsState; if (!ds) return null;
    var filled = [];
    if (o.carType) { ds.carType = o.carType; filled.push('피견인차 ' + o.carType); }
    if (o.carNo) { ds.carNo = o.carNo; if (o.carType) filled[filled.length - 1] += ' ' + o.carNo; else filled.push('피견인차 ' + o.carNo); }
    if (o.truck) { ds.truck = o.truck; filled.push('견인차 ' + o.truck); }
    if (o.towDate) { ds.towDate = o.towDate; filled.push('견인일자 ' + o.towDate); }
    if (o.towFrom) { ds.towFrom = o.towFrom; filled.push('출발 ' + o.towFrom); }
    if (o.towTo) { ds.towTo = o.towTo; filled.push('도착 ' + o.towTo); }
    if (o.km > 0) { ds.km = o.km; ds.towOn = true; filled.push('거리 ' + o.km + 'km'); }
    if (o.seg >= 0) ds.seg = o.seg;
    else if (o.ton > 0) { var sg = segOfTon(o.ton); if (sg >= 0) ds.seg = sg; }
    if (o.seg >= 0 || o.ton > 0) { var sn = (ds.seg + 1) + '구간'; filled.push(sn); }
    if (o.workerNames && o.workerNames.length) { ds.workerNames = o.workerNames.slice(); ds.worker = o.workerNames[0]; }
    else if (o.workerCount > 0) {
      var arr = []; for (var i = 0; i < Math.min(10, o.workerCount); i++) arr.push('작업자 ' + (i + 1));
      ds.workerNames = arr; ds.worker = arr[0];
    }
    if (o.workerNames || o.workerCount > 0) filled.push('작업인원 ' + ((ds.workerNames && ds.workerNames.length) || 0) + '명' + (o.workerNames && o.workerNames.length ? (' (' + o.workerNames.join(', ') + ')') : ''));
    if (!ds.towDate) { var dv = id('r819OwnDate'); if (dv && dv.value) ds.towDate = dv.value; }
    try { T.dsClearAmtManual && T.dsClearAmtManual(true); } catch (e0) {}
    if (o.amount > 0) {
      if (!ds.towOn || !Number(ds.km)) { ds.km = Number(ds.km) || 10; ds.towOn = true; }
      ds.amtManualVal = o.amount; ds.amtManual = true;
    }
    try { T.dsSync(); } catch (e1) {}
    /* v853 견인일자 자동값이 포커스를 잡고 있으면 r819 setVal 이 건너뛰므로 직접 반영 */
    try {
      [['r819OwnDate', ds.towDate], ['r819OwnName', ds.carType], ['r819OwnNo', ds.carNo], ['r819TrkNo', ds.truck], ['r819From', ds.towFrom], ['r819To', ds.towTo]].forEach(function (kv) {
        var el = id(kv[0]); if (!el) return;
        var v = kv[1] == null ? '' : String(kv[1]);
        if (el.value !== v) { try { el.blur(); } catch (eB) {} el.value = v; }
      });
    } catch (eD) {}
    var c = null; try { c = T.dsCalc(); } catch (e2) {}
    var towAmt = c && c.tow ? (Number(c.tow.amount) || 0) : 0;
    if (towAmt > 0) filled.push('견인운임 ' + towAmt.toLocaleString('ko-KR') + '원' + (ds.amtManual ? ' (직접입력)' : ' 자동계산'));
    S.invoice.fills++; S.invoice.last = { at: now(), text: String(text).slice(0, 120), o: o, towAmt: towAmt, total: c ? c.total : 0, filled: filled };
    log('InvoiceFill', { n: S.invoice.fills, fields: filled.length, total: c ? c.total : 0, at: now() });
    return { filled: filled, total: c ? c.total : 0, towAmt: towAmt };
  }
  function invoicePreHandle(text) {
    var T = window.__talk; if (!T || !T.dsState) return null;
    var s = String(text || '');
    var o = parseInvoiceText(s); if (!o) return null;
    var visInv = invoiceVisible();
    var strong = /(피\s*견인\s*차|견인\s*운임|표준\s*요금\s*계산서|계산서\s*(?:채|입력|넣|작성|로)|견인\s*일[자시])/.test(s);
    if (!visInv && !(strong && o._n >= 2)) return null;
    if (!visInv && strong) {
      try { T.openView('docset', { dsPage: 'invoice' }); } catch (e0) {}
    }
    var r = invoiceApply(o, text);
    if (!r) return null;
    var msg = '네! 표준요금 계산서에 말씀하신 값 채워 넣었어요 — ' + r.filled.join(' · ') + (r.total ? (' · 청구 합계 ' + Number(r.total).toLocaleString('ko-KR') + '원') : '') + '.';
    rkReply(text, msg, 'invoice');
    return true;
  }
  function invoiceTick() {
    /* v853 견인일자 DOM 자동값 → ds.towDate 로 백필(다른 dsSync 가 날짜를 지우지 않게) */
    try {
      if (!invoiceVisible()) return;
      var T = window.__talk, ds = T && T.dsState; if (!ds) return;
      var dv = id('r819OwnDate'); if (dv && dv.value && !ds.towDate) ds.towDate = dv.value;
    } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [8] 도로 CCTV — 6곳(2×3) 페이지 · HLS 보호
     ══════════════════════════════════════════════════════════════════════════ */
  function hlsGuardInstall() {
    try {
      var MP = window.HTMLMediaElement && window.HTMLMediaElement.prototype;
      if (!MP || !MP.load || MP.load.__rk854) return;
      var orig = MP.load;
      var patched = function () {
        try {
          var src = this && this.src ? String(this.src) : '';
          if (src.indexOf('blob:') === 0) { S.hlsGuard++; log('HlsLoadGuard', { n: S.hlsGuard, at: now() }); return; }
        } catch (e) {}
        return orig.apply(this, arguments);
      };
      patched.__rk854 = 1;
      MP.load = patched;
      log('HlsGuard', { at: now() });
    } catch (e) {}
  }
  function hlsReattach(card) {
    try {
      if (!card || !card.isConnected) return;
      var it = card._rk847It || {}; if (it.kind !== 'hls') return;
      if (card._rk847Hls) return;
      if (card.classList.contains('rk853-wait')) return;
      var v = q('video', card); if (!v) return;
      var src = v.src || v.getAttribute('src') || '';
      if (src.indexOf('blob:') === 0) return;
      if (!window.Hls || !window.Hls.isSupported()) return;
      var h = new window.Hls({ capLevelToPlayerSize: true });
      h.loadSource(it.stream); h.attachMedia(v); card._rk847Hls = h;
      S.hlsReattach++; log('HlsReattach', { n: S.hlsReattach, at: now() });
      try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e1) {}
    } catch (e) {}
  }
  function cctvPagerBuild(host) {
    if (!host) return;
    if (!id('rk854CctvPrev')) {
      var pv = document.createElement('button'); pv.type = 'button'; pv.id = 'rk854CctvPrev'; pv.setAttribute('aria-label', '이전 CCTV 지점 — 6곳 앞으로'); pv.innerHTML = '‹';
      var nx = document.createElement('button'); nx.type = 'button'; nx.id = 'rk854CctvNext'; nx.setAttribute('aria-label', '다음 CCTV 지점 — 6곳 뒤로'); nx.innerHTML = '›';
      var pg = document.createElement('span'); pg.id = 'rk854CctvPage'; pg.setAttribute('aria-live', 'polite');
      host.appendChild(pv); host.appendChild(nx); host.appendChild(pg);
      pv.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} cctvPageStep(-1); });
      nx.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} cctvPageStep(1); });
    }
  }
  function cctvTabNow() { var g = id('cctvGrid'); return g ? (g.getAttribute('data-rk847-tab') || 'hw') : 'hw'; }
  function cctvPageStep(dir) {
    var tab = cctvTabNow();
    var cards = qa('#cctvGrid .tr-cctv-card');
    var pages = Math.max(1, Math.ceil(cards.length / 6));
    var p = (S.cctvPage[tab] || 0) + (dir > 0 ? 1 : -1);
    if (p < 0) p = pages - 1; if (p >= pages) p = 0;
    S.cctvPage[tab] = p;
    log('CctvPage', { tab: tab, p: p, pages: pages, at: now() });
    cctvTick(true);
  }
  function cctvTick(force) {
    var view = viewNow();
    if (view !== 'cctv') { if (S.cctvTab) { S.cctvTab = ''; } return; }
    var host = q('.tr-view-cctv'); var grid = id('cctvGrid'); if (!grid || !host) return;
    cctvPagerBuild(host);
    var tab = cctvTabNow();
    var cards = qa('#cctvGrid .tr-cctv-card'); if (!cards.length) return;
    S.cctvCards = cards.length;
    var pages = Math.max(1, Math.ceil(cards.length / 6));
    var page = Math.min(pages - 1, Math.max(0, S.cctvPage[tab] || 0));
    var start = page * 6, end = start + 6;
    for (var i = 0; i < cards.length; i++) {
      var c = cards[i];
      var off = (i < start || i >= end);
      if (c.classList.contains('rk854-off') !== off) c.classList.toggle('rk854-off', off);
      if (!off) {
        hlsReattach(c);
        var v = q('video', c);
        if (v && v.paused) {
          var h = c._rk847Hls; if (h && h.startLoad) { try { h.startLoad(); } catch (e0) {} }
          if (c.classList.contains('is-ready')) { try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e1) {} }
        }
      } else if (force || true) {
        var v2 = q('video', c);
        if (v2 && !v2.paused) { try { v2.pause(); } catch (e2) {} }
        var h2 = c._rk847Hls; if (h2 && h2.stopLoad) { try { h2.stopLoad(); } catch (e3) {} }
      }
    }
    var pg = id('rk854CctvPage');
    if (pg) { var t = (page + 1) + ' / ' + pages; if (pg.textContent !== t) pg.textContent = t; }
    if (grid.getAttribute('data-rk854-page') !== String(page)) grid.setAttribute('data-rk854-page', String(page));
    var pv = id('rk854CctvPrev'), nx = id('rk854CctvNext');
    if (pv) pv.disabled = pages <= 1;
    if (nx) nx.disabled = pages <= 1;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     발화 래퍼 — handleUserText 앞단에서 유튜브/계산서 규칙 처리
     ══════════════════════════════════════════════════════════════════════════ */
  function preHandle(text) {
    try {
      if (!text) return false;
      var y = ytPreHandle(text);
      if (y) { ytDoIntent(y, text); return true; }
      if (invoicePreHandle(text)) return true;
    } catch (e) { log('PreErr', String(e)); }
    return false;
  }
  function wrapHandleUserText() {
    var T = window.__talk; if (!T || !T.handleUserText || T.handleUserText.__rk854) return false;
    var orig = T.handleUserText;
    var wrapped = function (text, opts) {
      try { if (preHandle(String(text || ''))) return; } catch (e) {}
      return orig.apply(this, arguments);
    };
    wrapped.__rk854 = 1;
    try {
      if (Object.prototype.hasOwnProperty.call(T, 'handleUserText') && Object.getOwnPropertyDescriptor(T, 'handleUserText').writable === false) {
        Object.defineProperty(T, 'handleUserText', { value: wrapped, configurable: true, writable: true });
      } else { T.handleUserText = wrapped; }
    } catch (e) { try { T.handleUserText = wrapped; } catch (e2) { return false; } }
    log('WrapHandle', { at: now() });
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     이벤트 — 캡처 단계(미니 창 확대 · ＋ 팝업 가로채기 · 바깥 탭 닫기)
     ══════════════════════════════════════════════════════════════════════════ */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    /* ① ＋ 버튼 가로채기 (rk816s 큰 더보기 대신 4칸 슬림 팝업) */
    if (H.getAttribute('data-rk854-chat') === '1' && t.closest('#rk816sPlusBtn')) {
      try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e0) {}
      togglePlus();
      return;
    }
    /* ② 미니 창 — 어디를 눌러도 100% 확대 */
    if (H.hasAttribute('data-rk854-mini')) {
      var key = H.getAttribute('data-rk854-mini');
      var el = miniEl(key);
      if (el && el.contains(t)) {
        try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e1) {}
        miniExpand();
        return;
      }
    }
    /* ③ ＋ 팝업 바깥 탭 → 닫기 */
    if (S.plusOpen && !t.closest('#rk854PlusPop') && !t.closest('#rk816sPlusBtn')) closePlus();
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.plusOpen) closePlus(); }, true);

  /* ══════════════════════════════════════════════════════════════════════════
     tick · 시작
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { miniTick(); } catch (e1) { log('Err1', String(e1)); }
    try { barTick(); } catch (e0) { log('Err0', String(e0)); }
    try { camAlbumBtn(); } catch (e2) { log('Err2', String(e2)); }
    try { albumTick(); } catch (e3) { log('Err3', String(e3)); }
    try { invoiceTick(); } catch (e4) { log('Err4', String(e4)); }
    try { cctvTick(); } catch (e5) { log('Err5', String(e5)); }
  }
  function ytFastTick() { try { ytTick(); } catch (e) { log('ErrYt', String(e)); } }

  S.album.auto = galAutoLoad();
  hlsGuardInstall();
  try { albumEnsure(); } catch (e) {}
  try { albumLoad(); } catch (e) {}
  try { ensurePlusPop(); } catch (e) {}

  window.__rk854 = {
    ver: V, tick: tick,
    state: function () {
      return { ver: V, ticks: S.ticks, chat: S.chat, inChat: S.inChat, view: viewNow(), mic: S.mic, micChanges: S.micChanges,
        plusOpen: S.plusOpen, plusOpens: S.plusOpens, mini: S.mini, miniKb: S.miniKb, expanded: JSON.parse(JSON.stringify(S.expanded)), miniLeaves: S.miniLeaves,
        viewbar: S.viewbar, viewbarView: S.viewbarView, hlsGuard: S.hlsGuard, hlsReattach: S.hlsReattach, log: S.log };
    },
    bar: function () {
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(r.right)]; };
      var cs = function (e) { return e ? getComputedStyle(e) : null; };
      var visId = function (x) { var e = id(x); if (!e) return null; var c = cs(e); var r = e.getBoundingClientRect(); return c.display !== 'none' && r.width > 0 && r.height > 0; };
      var vb = id('rk816sVoiceBtn');
      var pop = id('rk854PlusPop');
      return {
        chat: H.getAttribute('data-rk854-chat'), galShown: visId('typeGalBtn'), padShown: visId('rk818cPadBtn'), camShown: visId('rk816sCamBtn'),
        plusShown: visId('rk816sPlusBtn'), plusR: R(id('rk816sPlusBtn')),
        photoBtnShown: visId('photoBtn'), contBtnShown: visId('contBtn'), barBtnsShown: (function () { var b = q('#inputBar .tr-bar-btns'); return b ? cs(b).display !== 'none' && b.getBoundingClientRect().height > 0 : null; })(),
        micShown: visId('rk816sVoiceBtn'), micR: R(vb), micState: vb ? vb.getAttribute('data-rk854-mic') : '',
        micText: vb ? String(vb.textContent || '').replace(/\s+/g, '') : '',
        micBg: vb ? cs(vb).backgroundImage.slice(0, 160) : '', micLabel: vb ? (vb.getAttribute('aria-label') || '') : '',
        sendShown: visId('sendBtn'), sendDisplay: (function () { var s = id('sendBtn'); return s ? cs(s).display : ''; })(),
        inputShown: visId('textInput'), inputR: R(id('textInput')), inputBarR: R(id('inputBar')),
        plusPopOpen: !!(pop && !pop.hidden), plusPopR: R(pop), plusPopIds: pop ? qa('[data-rk854-pp]', pop).map(function (b) { return b.getAttribute('data-rk854-pp'); }) : [],
        oldPlusMenuShown: (function () { var m = id('rk816sPlusMenu'); return m ? cs(m).display !== 'none' : false; })(),
        tokMicTextVisible: (function () { var n = 0; qa('body *').forEach(function (e) { if (e.children.length === 0 && /톡\s*마이크/.test(e.textContent || '') && vis(e)) n++; }); return n; })(),
        iw: innerWidth
      };
    },
    plus: togglePlus,
    plusAct: plusAct,
    miniExpand: miniExpand,
    album: function () {
      return { count: S.albumItems.length, saved: S.album.saved, autoSaved: S.album.autoSaved, auto: S.album.auto, open: S.album.open,
        reana: S.album.reana, invoiceN: S.album.invoiceN, deleted: S.album.deleted, errors: S.album.errors.slice(0, 5),
        items: S.albumItems.map(function (x) { return { id: x.id, time: x.time, loc: x.loc, memo: x.memo, analysis: String(x.analysis || '').slice(0, 200), reanalyzedAt: x.reanalyzedAt || 0, len: (x.dataUrl || '').length }; }) };
    },
    albumOpen: openAlbum, albumClose: closeAlbum, albumAct: albumAct, setGalAuto: galAutoSave,
    yt: function () {
      var wrap = id('ytPlayerWrap'); var fr = wrap ? q('iframe', wrap) : null;
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(r.right)]; };
      return { mode: H.getAttribute('data-rk848-yt'), mini: H.getAttribute('data-rk854-mini') || '',
        wrapR: R(wrap), frameR: R(id('ytFrame')), iframeR: R(fr), viewR: R(q('.tr-view-youtube')),
        rectPatch: S.yt.rectPatch, widthFix: S.yt.widthFix, open: S.yt.interceptOpen, search: S.yt.interceptSearch, ask: S.yt.interceptAsk, lastText: S.yt.lastText,
        widthSet: wrap ? wrap.style.getPropertyValue('width') : '' };
    },
    invoice: function () {
      var ds = window.__talk && window.__talk.dsState; var c = null; try { c = window.__talk.dsCalc(); } catch (e) {}
      var g = function (x) { var e = id(x); return e ? String(e.value || '') : ''; };
      return { fills: S.invoice.fills, last: S.invoice.last ? { filled: S.invoice.last.filled, towAmt: S.invoice.last.towAmt, total: S.invoice.last.total } : null,
        dom: { ownName: g('r819OwnName'), ownNo: g('r819OwnNo'), ownDate: g('r819OwnDate'), truck: g('r819TrkNo'), from: g('r819From'), to: g('r819To'), km: g('r819Km') },
        ds: ds ? { carType: ds.carType, carNo: ds.carNo, truck: ds.truck, towDate: ds.towDate, towFrom: ds.towFrom, towTo: ds.towTo, km: ds.km, seg: ds.seg, towOn: !!ds.towOn, workers: (ds.workerNames || []).slice(), amtManual: !!ds.amtManual, amtManualVal: ds.amtManualVal || 0, photos: (ds.photos || []).length } : null,
        calc: c ? { towAmt: c.tow ? c.tow.amount : 0, total: c.total, seg: c.seg } : null,
        segOn: qa('#r819SegChips [data-r819seg]').filter(function (b) { return b.classList.contains('on'); }).map(function (b) { return b.getAttribute('data-r819seg'); }),
        workerChips: qa('#r819WorkerNames .nmchip').map(function (b) { return String(b.textContent || '').replace('×', '').trim(); }),
        invVisible: invoiceVisible(),
        towAmtTxt: (function () { var e = id('r819FTowAmt'); return e ? String(e.textContent || '').trim() : ''; })(),
        totalTxt: (function () { var e = id('r819FTotal'); return e ? String(e.textContent || '').trim() : ''; })()
      };
    },
    cctv: function () {
      var grid = id('cctvGrid'); var cards = qa('#cctvGrid .tr-cctv-card');
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(r.right)]; };
      var shown = cards.filter(function (c) { var csx = getComputedStyle(c); var rr = c.getBoundingClientRect(); return (!c.classList.contains('rk854-off')) && csx.display !== 'none' && rr.width > 0; });
      return { view: viewNow(), tab: cctvTabNow(), total: cards.length, shown: shown.length,
        pages: Math.max(1, Math.ceil(cards.length / 6)), page: (S.cctvPage[cctvTabNow()] || 0), pageTxt: (id('rk854CctvPage') || {}).textContent || '',
        grid: R(grid), gridCols: grid ? getComputedStyle(grid).gridTemplateColumns : '',
        shownRects: shown.map(function (c) { return R(c); }),
        released: cards.filter(function (c) { return !c.classList.contains('rk853-wait'); }).length,
        visibleReleased: shown.filter(function (c) { return !c.classList.contains('rk853-wait'); }).length,
        radar: qa('#cctvGrid .rk853-radar').length, radarVisible: qa('#cctvGrid .rk853-radar').filter(vis).length,
        prev: !!id('rk854CctvPrev'), next: !!id('rk854CctvNext'), prevR: R(id('rk854CctvPrev')), nextR: R(id('rk854CctvNext')),
        barR: R(id('rk853CctvBar')), headHidden: !vis(q('.tr-view-cctv .tr-view-head')),
        isReady: cards.filter(function (c) { return c.classList.contains('is-ready'); }).length,
        hlsCards: cards.filter(function (c) { var it = c._rk847It || {}; return it.kind === 'hls'; }).length,
        hlsAlive: cards.filter(function (c) { return !!c._rk847Hls; }).length,
        blobVideos: cards.filter(function (c) { var v = q('video', c); return !!(v && String(v.src || '').indexOf('blob:') === 0); }).length,
        hlsGuard: S.hlsGuard, hlsReattach: S.hlsReattach
      };
    },
    cctvPageStep: cctvPageStep,
    dispatch: function () {
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(r.right)]; };
      var tx = id('dvRadarTx'), st = id('dvRadarStatus'), nat = id('rk840Nation'), ibx = id('rk816fInboxBtn'), top = id('rk845GnTop'), sat = id('rk834SatGo');
      return { top: R(top), nat: R(nat), rs: R(st), tx: R(tx), txSw: tx ? tx.scrollWidth : 0, txCw: tx ? tx.clientWidth : 0,
        txText: tx ? String(tx.textContent || '') : '', txFs: tx ? getComputedStyle(tx).fontSize : '',
        inboxShown: !!(ibx && vis(ibx)), sat: R(sat), iw: innerWidth,
        clipped: !!(tx && tx.scrollWidth > tx.clientWidth + 1) };
    },
    preHandle: preHandle,
    parseInvoice: parseInvoiceText,
    fileStamp: fileStamp
  };

  wrapHandleUserText();
  tick();
  ytFastTick();
  try { setInterval(tick, 300); } catch (e) {}
  try { setInterval(ytFastTick, 110); } catch (e2) {}
  try { setInterval(function () { try { wrapHandleUserText(); } catch (e) {} }, 1500); } catch (e3) {}
})();
