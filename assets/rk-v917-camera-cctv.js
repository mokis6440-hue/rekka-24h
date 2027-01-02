/*! rk-v917-camera-cctv.js — v917 카메라·CCTV·대화방 통합 (120 · 122 · 141 · 142 · 143)
   로컬 미리보기 전용 · 푸시·배포 없음.

   120 — 유튜브·네이버 TV 열기 기본 전체화면(가로/세로 꽉 채우기 · 뒤로가기 1번 LIFO) + 만능 카메라 하단 정중앙 레키 셔터
         (우측 중복 구슬 #rkOrb 숨김) + applyConstraints/setPhotoOptions 안전 방어(미지원 제약 제거 + try/catch)
   122 — 말로 카메라: CCTV 1개 가로 전체화면 / 2개 가로 회전 2분할 / 3개 3분할(여백 0 · 빈 칸 0)
         현재 화면 녹화(MediaRecorder · 미지원 시 명확 안내 + 시뮬레이션 표시) · 저장된 녹화 영상 재재생
         시간대 사진 검색(«오전 11시에 사진 찍은 것» → 보관함 타임스탬프 필터)
   141 — 도로 CCTV(#rk869Root): 도로 3탭(고속도로·전용도로·시내도로) 아래 녹화·캡처·설정(톱니) 3버튼
         재생·일시정지는 녹화를 실행했을 때만 노출(메인 화면 가운데) · 2·3·4·5번 채널 탭 = 메인 상승 · 메인 탭 = 세로 전체화면 · 뒤로가기 LIFO
         메인·전체화면 핀치줌(1×~3×) · 캡처 = 현재 프레임 저장 + 레키톡 전송 · 설정 시트 4줄(도로·분할·알림 시각·보관 기간)
   142 — 카메라 하나로 통합(현장 촬영 | CCTV 모드 전환) · 촬영 직후 상단 꼭대기 «분석 모드» 칩만 · 무응답 시 자동 저장 → 보관함·상단 스택 누적
   143 — 대화방·음성방 안에서 카메라·CCTV·지도를 화면 전환 없이 전체화면으로 열고 뒤로가기 1번 복귀(LIFO) · 대화방 글씨 핀치줌(두 손가락, 두 번 탭 = 100% 복귀)

   검증 API: window.__rk917 = { ver, state(), setRoad(i), recToggle(), simRecStart(), simRecStop(), pauseToggle(),
              captureMain(), openSheet(), closeSheet(), setSplit(v), openFull(), closeFull(), setZoom(kind,z),
              searchTime(text), openTimeSearch(), replayLastVideo(), openInRoom(kind), closeInRoom(), inRoom(),
              camSwitch(mode), chipAnalyze(), autoSaveNow(), filterConstraints(track,c), chatReset() }
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk917 && window.__rk917.ver === '917') return;

  var V = '917';
  var H = document.documentElement;
  /* v940 (275번) — 전국 CCTV에 「일반국도」 탭 추가 (고속도로 / 일반국도 구분) */
  var ROADS = ['고속도로', '일반국도', '전용도로', '시내도로'];
  var ROAD_KEYS = ['hw', 'rd', 'ex', 'city'];
  var PREF_KEY = 'rk917_cctv_prefs_v1';
  var AUTO_MS = 3000;            /* 촬영 후 무응답 자동 저장까지 */
  var FS_KEY = 'rk917cctvfs';
  var SHEET_KEY = 'rk917cctvsheet';
  var ROOMCCTV_KEY = 'rk917roomcctv';
  var TIME_KEY = 'rk917timesheet';
  var REPLAY_KEY = 'rk917replay';

  var S = {
    ticks: 0, err: '',
    cctv: { on: false, fs: false, fsPushed: false, splits: 0, caps: 0, toasts: 0, recClicks: 0, captures: [], lastCapAt: 0, mainName: '' },
    simRec: { on: false, startAt: 0, timer: 0, sec: 'hw' },
    paused: false,
    zoom: { main: 1, fs: 1 }, zoomAt: 0, ignoreClickUntil: 0,
    /* 252 — 핀치줌 이동(팬) · 전체 세로 화면 비율(꽉 채움 fill ↔ 화면 맞춤 fit) */
    pan: { main: { x: 0, y: 0 }, fs: { x: 0, y: 0 } },
    fsFit: 'fill', fsUi: 0, fsFitToggles: 0,
    prefs: { split: '6', alert: '20', keep: '30' },
    sheetOpen: false,
    cam: { open: false, modesBuilt: 0, shotAt: 0, autoAt: 0, saved: 0, lastSaveAt: 0, lastAutoN: 0, chipUntil: 0, chipMode: '', chipN: 0, analyses: 0 },
    room: { ctx: '', cctv: false, cam: false, map: false },
    yt: { on: false, view: '', prev: '', backBtn: 0 },
    mv: { prev: '', closeBtn: 0 },
    timeSheet: { open: false, lastQuery: '', lastLabel: '', lastIds: [], lastCount: 0 },
    replay: { open: false, id: '', url: '' },
    consErr: 0, consFiltered: 0,
    chat: { lastTapAt: 0, lastTapX: 0, lastTapY: 0, resets: 0 },
    voice: { hits: 0, last: '' }
  };

  /* ── 0. 작은 도구 ─────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function clamp(v, a, b) { v = Number(v); if (!isFinite(v)) v = a; return Math.max(a, Math.min(b, v)); }
  function clock(secs) { var s = Math.max(0, Math.floor(secs || 0)); return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); }
  function hhmm(ts) { try { var d = new Date(Number(ts) || now()); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); } catch (e) { return ''; } }
  function stamp() { var d = new Date(); return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '_' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds()); }
  function vis(el) {
    if (!el) return false;
    try {
      if (el.hidden) return false;
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return false;
      var r = el.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    } catch (e) { return false; }
  }
  function dataUrlToBlob(u) {
    try {
      var p = String(u || '').split(',');
      var mime = (p[0].match(/:(.*?);/) || [])[1] || 'image/jpeg';
      var bin = atob(p[1] || '');
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new Blob([arr], { type: mime });
    } catch (e) { return null; }
  }
  function toast(msg) {
    try { if (window.__rk101 && typeof window.__rk101.toast === 'function') { window.__rk101.toast(msg); return; } } catch (e0) {}
    try { if (window.__rk71Chat && typeof window.__rk71Chat.toast === 'function') { window.__rk71Chat.toast(msg); return; } } catch (e1) {}
    try {
      var t = id('rk917Toast');
      if (!t) { t = document.createElement('div'); t.id = 'rk917Toast'; t.className = 'rk917-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
      t.textContent = msg; t.classList.add('is-on');
      clearTimeout(S._tt); S._tt = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e) {} }, 2200);
    } catch (e2) {}
    S.cctv.toasts++;
  }
  function pulse() { try { if (navigator && navigator.vibrate) navigator.vibrate(8); } catch (e) {} }

  /* ── LIFO 스택 (talk-mode rkStack 배열과 같은 규칙) ─────────────────────── */
  function rkStackArr() { try { var s = window.__talk && window.__talk.rkStack; return (s && s.push) ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = rkStackArr(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkHas(key) { return stkIdx(key) >= 0; }
  function stkPush(key, closeFn) {
    var st = rkStackArr(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e) {}
    return true;
  }
  function stkDropQuiet(key) { var st = rkStackArr(); if (!st) return false; var i = stkIdx(key); if (i < 0) return false; st.splice(i, 1); return true; }
  function stkRemove(key) {
    var st = rkStackArr(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    if (wasTop) { try { history.back(); } catch (e) {} }
    return true;
  }
  /* 252 — 화면에서 직접 닫은 겹(전체화면 탭·✕ 닫기)을 «히스토리와 함께» 걷어낸다.
     예전처럼 stkDropQuiet 으로 조용히 빼면 히스토리 d 값이 남아 다음 뒤로가기가 먹통이 됐다. */
  function stkRemoveQuietSync(key) { return stkRemove(key); }

  /* ── 환경 감지 ─────────────────────────────────────────────────────────── */
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function rk869() { try { return window.__rk869 || null; } catch (e) { return null; } }
  function cctvActive() { var r = id('rk869Root'); return !!(r && !r.hidden); }
  function camOpen() { try { return !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen() && !(id('ctCam') && id('ctCam').hidden)); } catch (e) { return false; } }
  function inRoom() {
    try { if (window.__rk104 && window.__rk104.state && window.__rk104.state().on) return 'voice'; } catch (e0) {}
    if (H.classList.contains('rk104-on')) return 'voice';
    if (H.classList.contains('rk816t-chat90')) return 'chat';
    try { var cp = id('chatPane'); if (cp && vis(cp) && !(id('ctCam') && !id('ctCam').hidden)) return 'chat'; } catch (e1) {}
    return '';
  }

  /* ══════════════════════════════════════════════════════════════════════════
     1. 안전 방어 — applyConstraints / setPhotoOptions (미지원 제약 제거 + try/catch)
     ══════════════════════════════════════════════════════════════════════════ */
  function filterConstraints(track, c) {
    try {
      if (!c || typeof c !== 'object') return {};
      if (!c.advanced || !c.advanced.length) return c;
      var sup = {};
      try { sup = (navigator.mediaDevices && navigator.mediaDevices.getSupportedConstraints && navigator.mediaDevices.getSupportedConstraints()) || {}; } catch (e0) {}
      var caps = {};
      try { caps = (track && track.getCapabilities && track.getCapabilities()) || {}; } catch (e1) {}
      var capKeys = Object.keys(caps);
      var adv = [];
      c.advanced.forEach(function (a) {
        if (!a || typeof a !== 'object') return;
        var o = {};
        Object.keys(a).forEach(function (k) {
          if (sup[k] === false) return;
          if (capKeys.length && !(k in caps)) return;
          o[k] = a[k];
        });
        if (Object.keys(o).length) adv.push(o); else S.consFiltered++;
      });
      var out = {};
      Object.keys(c).forEach(function (k) { if (k !== 'advanced') out[k] = c[k]; });
      if (adv.length) out.advanced = adv;
      return out;
    } catch (e) { return c; }
  }
  function patchTrack(track) {
    try {
      if (!track || track.__rk917safe) return;
      track.__rk917safe = 1;
    } catch (e0) { return; }
    try { track.getSettings && track.getSettings(); } catch (e1) {}
  }
  function installConstraintGuard() {
    try {
      if (window.MediaStreamTrack && MediaStreamTrack.prototype && MediaStreamTrack.prototype.applyConstraints && !MediaStreamTrack.prototype.applyConstraints.__rk917) {
        var orig = MediaStreamTrack.prototype.applyConstraints;
        var wrapped = function (c) {
          var safe;
          try { safe = filterConstraints(this, c); } catch (e0) { safe = c; }
          try {
            var p = orig.call(this, safe);
            if (p && typeof p.catch === 'function') return p.catch(function (err) { S.consErr++; try { window.__rk917LastConsErr = String((err && err.name) || err); } catch (e1) {} return undefined; });
            return p;
          } catch (e2) {
            S.consErr++;
            try { window.__rk917LastConsErr = String((e2 && e2.name) || e2); } catch (e3) {}
            return Promise.resolve(undefined);
          }
        };
        wrapped.__rk917 = 1;
        MediaStreamTrack.prototype.applyConstraints = wrapped;
      }
    } catch (e4) {}
    try {
      if (window.ImageCapture && ImageCapture.prototype && ImageCapture.prototype.setPhotoOptions && !ImageCapture.prototype.setPhotoOptions.__rk917) {
        var sp = ImageCapture.prototype.setPhotoOptions;
        var sw = function (o) { try { return sp.apply(this, arguments); } catch (e0) { S.consErr++; return Promise.resolve(false); } };
        sw.__rk917 = 1; ImageCapture.prototype.setPhotoOptions = sw;
      }
      if (window.ImageCapture && ImageCapture.prototype && ImageCapture.prototype.takePhoto && !ImageCapture.prototype.takePhoto.__rk917) {
        var tp = ImageCapture.prototype.takePhoto;
        var tw = function () {
          try { var r = tp.apply(this, arguments); if (r && typeof r.catch === 'function') return r.catch(function (e0) { S.consErr++; return null; }); return r; }
          catch (e1) { S.consErr++; return Promise.resolve(null); }
        };
        tw.__rk917 = 1; ImageCapture.prototype.takePhoto = tw;
      }
    } catch (e5) {}
    try {
      var md = navigator.mediaDevices;
      if (md && md.getUserMedia && !md.getUserMedia.__rk917) {
        var og = md.getUserMedia.bind(md);
        var wg = function (c) {
          return og(c).then(function (st) { try { if (st && st.getVideoTracks) st.getVideoTracks().forEach(patchTrack); } catch (e0) {} return st; });
        };
        wg.__rk917 = 1; md.getUserMedia = wg;
      }
    } catch (e6) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     2. 141 — 도로 CCTV(#rk869Root) 3탭 + 녹화·캡처·설정 + 핀치줌 + 전체화면 LIFO
     ══════════════════════════════════════════════════════════════════════════ */
  function loadPrefs() {
    try {
      var j = JSON.parse(localStorage.getItem(PREF_KEY) || 'null');
      if (j && typeof j === 'object') {
        if (j.split) S.prefs.split = String(j.split);
        if (j.alert) S.prefs.alert = String(j.alert);
        if (j.keep) S.prefs.keep = String(j.keep);
      }
    } catch (e) {}
  }
  function savePrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify(S.prefs)); } catch (e) {} }

  function curSecOf() {
    var C = rk869(); try { return C && C.state ? C.state().sec : ''; } catch (e) { return ''; }
  }
  function mainTile() {
    var r = id('rk869Root'); if (!r) return null;
    var sec = curSecOf() || 'hw';
    return q('.rk869-sec[data-rk869-sec="' + sec + '"] .rk869-tile[data-rk869-slot="0"]', r);
  }

  function ensureCctvChrome() {
    var root = id('rk869Root'); if (!root) return;
    if (!root.__rk917) {
      root.__rk917 = 1;
      root.classList.add('rk917-chrome');
      var tw = q('.rk869-titlewrap', root);
      if (tw && !id('rk917RoadTabs')) {
        var tabs = document.createElement('div');
        tabs.id = 'rk917RoadTabs'; tabs.className = 'rk917-roadtabs';
        tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', '도로 구간');
        tabs.innerHTML = ROADS.map(function (nm, i) {
          return '<button type="button" class="rk917-rtab" role="tab" data-rk917-road="' + i + '" aria-selected="' + (i === 0 ? 'true' : 'false') + '">' + esc(nm) + '</button>';
        }).join('');
        tw.insertBefore(tabs, tw.firstChild);
      }
      var head = q('.rk869-head', root);
      if (head && !id('rk917CctvBar')) {
        var bar = document.createElement('div');
        bar.id = 'rk917CctvBar'; bar.className = 'rk917-cctvbar'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'CCTV 조작');
        bar.innerHTML =
          '<button type="button" class="rk917-cbtn is-rec" id="rk917RecBtn" aria-pressed="false" aria-label="녹화"><i class="rk917-rec-dot" aria-hidden="true"></i><b id="rk917RecTx">녹화</b></button>' +
          '<button type="button" class="rk917-cbtn" id="rk917CapBtn" aria-label="캡처 — 현재 화면 저장하고 레키톡으로 보내기"><span class="rk917-cico" aria-hidden="true">◎</span><b>캡처</b></button>' +
          '<button type="button" class="rk917-cbtn" id="rk917GearBtn" aria-label="CCTV 설정" aria-haspopup="dialog"><span class="rk917-cico" aria-hidden="true">⚙</span><b>설정</b></button>';
        head.parentNode.insertBefore(bar, head.nextSibling);
      }
      if (!id('rk917PauseBtn')) {
        var pb = document.createElement('button');
        pb.type = 'button'; pb.id = 'rk917PauseBtn'; pb.hidden = true;
        pb.setAttribute('aria-label', '재생 · 일시정지');
        pb.innerHTML = '<span aria-hidden="true">⏸</span>';
        root.appendChild(pb);
      }
      if (!id('rk917ZoomBadge')) {
        var zb = document.createElement('div'); zb.id = 'rk917ZoomBadge'; zb.hidden = true; zb.setAttribute('role', 'status');
        /* 252 — 전체 세로 화면(z 100010) 위에도 보이도록 body 에 붙인다(예전엔 root 안이라 가려졌다) */
        (document.body || root).appendChild(zb);
      }
      root.addEventListener('click', onCctvClickCapture, true);
      attachCctvPinch(root);
    }
    var fs = id('rk869Fs');
    if (fs && !fs.__rk917) { fs.__rk917 = 1; attachFsPinch(fs); }
    if (fs) ensureFsUi(fs);
    applySplitClass();
    syncCctvChrome();
  }

  function applySplitClass() {
    var root = id('rk869Root'); if (!root) return;
    ['2', '4', '6'].forEach(function (v) {
      var want = (S.prefs.split === v);
      if (root.classList.contains('rk917-split-' + v) !== want) root.classList.toggle('rk917-split-' + v, want);
    });
  }

  function syncCctvChrome() {
    var root = id('rk869Root'); if (!root) return;
    var C = rk869();
    var secNow = root.getAttribute('data-rk869-sec') || 'hw';
    var idx = ROAD_KEYS.indexOf(secNow); if (idx < 0) idx = 0;
    qa('.rk917-rtab', root).forEach(function (b, i) {
      var sel = (i === idx) ? 'true' : 'false';
      if (b.getAttribute('aria-selected') !== sel) b.setAttribute('aria-selected', sel);
    });
    var st = null; try { st = C && C.state ? C.state() : null; } catch (e0) {}
    var recMain = !!(st && st.recs && st.recs.some(function (r) { return r.sec === secNow && r.slot === 0; }));
    var recInfo = recMain ? st.recs.filter(function (r) { return r.sec === secNow && r.slot === 0; })[0] : null;
    var simOn = S.simRec.on && S.simRec.sec === secNow;
    var recBtn = id('rk917RecBtn'), recTx = id('rk917RecTx');
    if (recBtn) {
      var recOn = !!(recMain || simOn);
      if (recBtn.classList.contains('is-on') !== recOn) recBtn.classList.toggle('is-on', recOn);
      var simCls = !!(simOn || (st && st.recs && st.recs.length && recInfo && recInfo.timerOnly));
      if (recBtn.classList.contains('is-sim') !== simCls) recBtn.classList.toggle('is-sim', simCls);
      var ap = recOn ? 'true' : 'false';
      if (recBtn.getAttribute('aria-pressed') !== ap) recBtn.setAttribute('aria-pressed', ap);
      if (recTx) {
        var txt = recOn ? ('정지 ' + clock(simOn ? (now() - S.simRec.startAt) / 1000 : (recInfo ? recInfo.secs : 0))) : '녹화';
        if (recTx.textContent !== txt) recTx.textContent = txt;
      }
    }
    var pb = id('rk917PauseBtn');
    if (pb) {
      if (recMain || simOn) {
        var t = mainTile();
        if (t) {
          var r = t.getBoundingClientRect();
          var lx = Math.round(r.left + r.width / 2) + 'px', ly = Math.round(r.top + r.height / 2) + 'px';
          if (pb.style.left !== lx) pb.style.left = lx;
          if (pb.style.top !== ly) pb.style.top = ly;
        }
        var v = t ? q('video', t) : null;
        var ic = (v && v.paused) ? '▶' : '⏸';
        var sp = pb.firstChild;
        if (sp && sp.textContent !== ic) sp.textContent = ic;
        var al = (v && v.paused) ? '재생' : '일시정지';
        if (pb.getAttribute('aria-label') !== al) pb.setAttribute('aria-label', al);
        if (pb.hidden) pb.hidden = false;
      } else if (!pb.hidden) pb.hidden = true;
    }
    /* 252 — 작은 창 → 메인 승격으로 메인 주인이 바뀜 → 그 타일에 묻어 있던 확대/이동 초기화 */
    var mn = ''; try { var mt0 = mainTile(); mn = mt0 ? ((mt0.__item && mt0.__item.name) || '') : ''; } catch (eMn0) {}
    if (mn !== S.cctv.mainName) { S.cctv.mainName = mn; S.zoom.main = 1; S.pan.main.x = 0; S.pan.main.y = 0; }
    /* 메인 타일 핀치줌 반영(로테이션 후에도 유지) */
    applyZoom('main');
    /* 전체화면 LIFO 동기화 */
    var fsOpen = !!(st && st.fs && st.fs.open);
    if (fsOpen && !S.cctv.fs) {
      S.cctv.fs = true; S.zoom.fs = 1; S.pan.fs.x = 0; S.pan.fs.y = 0;
      syncFsFitUi();
      if (!stkHas(FS_KEY)) {
        S.cctv.fsPushed = true;
        stkPush(FS_KEY, function () { S.cctv.fsPushed = false; try { C.closeFs(); } catch (e1) {} S.cctv.fs = false; S.zoom.fs = 1; S.pan.fs.x = 0; S.pan.fs.y = 0; });
      }
    } else if (!fsOpen && S.cctv.fs) {
      /* 252 — 탭·✕ 로 닫힌 경우: 스택 겹을 «히스토리와 함께» 걷어낸다(예전엔 조용히 빼서 뒤로가기가 먹통) */
      S.cctv.fs = false; S.zoom.fs = 1; S.pan.fs.x = 0; S.pan.fs.y = 0;
      if (S.cctv.fsPushed) { stkRemoveQuietSync(FS_KEY); S.cctv.fsPushed = false; }
      applyZoom('fs');
    }
    if (fsOpen) applyZoom('fs');
  }

  function setRoad(i) {
    var idx = clamp(i, 0, ROADS.length - 1);
    var C = rk869(); if (!C) return false;
    try { C.gotoSection(idx); } catch (e) {}
    S.zoom.main = 1; applyZoom('main');
    return true;
  }

  function onCctvClickCapture(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (now() < S.ignoreClickUntil) { e.preventDefault(); e.stopPropagation(); return; }
    var rb = t.closest('[data-rk917-road]');
    if (rb) { e.preventDefault(); e.stopPropagation(); setRoad(Number(rb.getAttribute('data-rk917-road'))); return; }
    if (t.closest('#rk917RecBtn')) { e.preventDefault(); e.stopPropagation(); recToggle(); return; }
    if (t.closest('#rk917CapBtn')) { e.preventDefault(); e.stopPropagation(); captureMain(); return; }
    if (t.closest('#rk917GearBtn')) { e.preventDefault(); e.stopPropagation(); openSheet(); return; }
    if (t.closest('#rk917PauseBtn')) { e.preventDefault(); e.stopPropagation(); pauseToggle(); return; }
    if (t.closest('[data-rk869-recbtn],[data-rk869-expand],[data-rk869-vretry],#rk869Back,#rk869Retry,.rk869-dot')) return;
    var tile = t.closest('.rk869-tile');
    if (tile) {
      var sec = tile.closest('.rk869-sec');
      if (!sec || sec.getAttribute('data-rk869-sec') !== curSecOf()) return;
      var slot = Number(tile.getAttribute('data-rk869-slot'));
      if (slot === 0 && tile.getAttribute('data-empty') !== '1' && tile.getAttribute('data-dead') !== '1') {
        e.preventDefault(); e.stopPropagation();
        openFull();
      }
      /* slot>0 = rk869 자체 로테이션(작은 칸 1탭 → 메인 상승) 그대로 */
    }
  }

  function openFull() {
    var C = rk869(); if (!C) return false;
    var sec = curSecOf();
    S.zoom.fs = 1; S.pan.fs.x = 0; S.pan.fs.y = 0;
    var ok = false; try { ok = C.openFs(sec, 0); } catch (e) {}
    if (ok) { syncFsFitUi(); applyZoom('fs'); }
    return !!ok;
  }
  function closeFull() {
    var C = rk869(); if (!C) return false;
    var ok = false; try { ok = C.closeFs(); } catch (e) {}
    if (S.cctv.fsPushed) { stkRemoveQuietSync(FS_KEY); S.cctv.fsPushed = false; }
    S.cctv.fs = false; S.zoom.fs = 1; S.pan.fs.x = 0; S.pan.fs.y = 0; applyZoom('fs');
    return !!ok;
  }

  /* ── 녹화 / 시뮬레이션 ──────────────────────────────────────────────────── */
  function recSupported() { try { return !!(window.MediaRecorder && window.HTMLCanvasElement && HTMLCanvasElement.prototype && HTMLCanvasElement.prototype.captureStream); } catch (e) { return false; } }
  function recToggle() {
    S.cctv.recClicks++;
    var C = rk869(); if (!C || !cctvActive()) return 'off';
    var st = C.state(); var sec = st.sec;
    var mainRec = st.recs && st.recs.some(function (r) { return r.sec === sec && r.slot === 0; });
    if (S.simRec.on && S.simRec.sec === sec) { simRecStop(); return 'sim-stopped'; }
    if (!recSupported()) {
      if (mainRec) { try { C.toggleRec(sec, 0); } catch (e) {} return 'stopped'; }
      simRecStart(sec);
      return 'sim-started';
    }
    var res = ''; try { res = C.toggleRec(sec, 0); } catch (e1) { res = 'failed'; }
    if (res === 'started') { S.paused = false; toast('녹화 시작 · 정지·재생 버튼이 나타났어요'); pulse(); }
    else if (res === 'stopped') toast('녹화를 멈췄어요 — 자체 보관함에 저장돼요');
    else if (res === 'blocked') { /* rk869 가 토스트 */ }
    else if (res === 'failed') toast('녹화를 시작할 수 없어요 — 영상이 나온 뒤 다시 눌러 주세요');
    return res;
  }
  function simRecStart(sec) {
    if (S.simRec.timer) clearInterval(S.simRec.timer);
    S.simRec.on = true; S.simRec.startAt = now(); S.simRec.sec = sec || curSecOf() || 'hw';
    S.simRec.timer = setInterval(function () { try { syncCctvChrome(); } catch (e) {} }, 500);
    var rb = id('rk917RecBtn'); if (rb) rb.classList.add('is-sim');
    toast('이 기기는 화면 녹화(MediaRecorder)를 지원하지 않아 시뮬레이션으로 표시해요');
    pulse();
    return true;
  }
  function simRecStop() {
    if (!S.simRec.on) return false;
    var dur = Math.max(1, Math.round((now() - S.simRec.startAt) / 1000));
    if (S.simRec.timer) clearInterval(S.simRec.timer);
    S.simRec.timer = 0; S.simRec.on = false;
    toast('녹화 시뮬레이션 종료 · ' + clock(dur) + ' (실제 영상은 저장되지 않았어요)');
    return true;
  }

  /* ── 재생 / 일시정지(녹화 중에만 노출) ──────────────────────────────────── */
  function pauseToggle() {
    var t = mainTile(); if (!t) return null;
    var v = q('video', t); if (!v) return null;
    try {
      if (v.paused) { var p = v.play(); if (p && p.catch) p.catch(function () {}); S.paused = false; }
      else { v.pause(); S.paused = true; }
      try { window.__rk917PauseToggles = (window.__rk917PauseToggles || 0) + 1; } catch (e0) {}
      return S.paused ? 'paused' : 'playing';
    } catch (e1) { return null; }
  }

  /* ── 캡처: 현재 프레임 → 보관함 저장 + 레키톡 전송 ─────────────────────── */
  /* 라이브 타일 영상은 CORS 없이 붙어 있어 캔버스가 «오염(tainted)» 될 수 있다.
     그래서 ① 타일에서 바로 그려 보고 ② SecurityError 면 crossOrigin='anonymous' 임시 video 로
     같은 스트림을 한 번 받아 그 프레임을 그린다(타일은 건드리지 않음 — 재로딩·크래시 0). */
  function finishCapture(dataUrl, name) {
    var ts = now();
    var nm = '도로CCTV 캡처 · ' + String(name).replace(/^\[[^\]]*\]\s*/, '').slice(0, 30);
    var blob = dataUrlToBlob(dataUrl);
    try { if (window.__rk101 && window.__rk101.addPhotoBlob) window.__rk101.addPhotoBlob(nm, blob, ts, '도로CCTV 캡처 → 레키톡'); } catch (e1) {}
    var pushed = null;
    try { if (window.__rk126 && typeof window.__rk126.pushPhoto === 'function') pushed = window.__rk126.pushPhoto(dataUrl, { name: nm, src: 'cctv' }); } catch (e2) {}
    S.cctv.caps++; S.cctv.lastCapAt = ts;
    S.cctv.captures.push({ at: ts, name: nm, bytes: blob ? blob.size : 0, toStack: !!pushed });
    if (S.cctv.captures.length > 20) S.cctv.captures.shift();
    try { window.__rk917LastCap = { at: ts, name: nm, pushed: !!pushed }; } catch (e3) {}
    toast('캡처 저장 · 레키톡으로 보냄');
    pulse();
    return { at: ts, name: nm, pushed: !!pushed };
  }
  function drawToJpeg(srcEl, w, h) {
    try {
      var cv = document.createElement('canvas');
      var ww = Math.min(1280, w || srcEl.videoWidth || srcEl.naturalWidth || 0);
      var hh = Math.round(ww * (h || srcEl.videoHeight || srcEl.naturalHeight || 0) / Math.max(1, (w || srcEl.videoWidth || srcEl.naturalWidth || 1)));
      if (!(ww > 0 && hh > 0)) return '';
      cv.width = ww; cv.height = hh;
      cv.getContext('2d').drawImage(srcEl, 0, 0, ww, hh);
      return cv.toDataURL('image/jpeg', 0.82);
    } catch (e) { return ''; }
  }
  function captureMain() {
    if (!cctvActive()) return Promise.resolve(null);
    var t = mainTile(); if (!t) return Promise.resolve(null);
    var v = q('video', t), im = q('img', t);
    var it = t.__item || {};
    var name = it.name || '도로 CCTV';
    var dataUrl = '';
    if (v && v.videoWidth > 0) dataUrl = drawToJpeg(v);
    if ((!dataUrl || dataUrl.length < 120) && im && im.naturalWidth > 0) dataUrl = drawToJpeg(im);
    if (dataUrl && dataUrl.length >= 120) return Promise.resolve(finishCapture(dataUrl, name));
    /* 대체: crossOrigin 임시 video 로 같은 스트림을 한 번 받아 캡처 */
    var stream = it.stream || (v && (v.currentSrc || v.getAttribute('src'))) || '';
    if (!stream) { toast('캡처할 영상이 아직 없어요 — 영상이 나온 뒤 다시 눌러 주세요'); return Promise.resolve(null); }
    return new Promise(function (res) {
      var tv = document.createElement('video');
      tv.muted = true; tv.playsInline = true; tv.preload = 'auto'; tv.crossOrigin = 'anonymous';
      tv.style.cssText = 'position:fixed;left:-9999px;top:-9999px;width:2px;height:2px;opacity:0;pointer-events:none';
      var hls = null, done = false, tm = 0;
      function clean() {
        clearTimeout(tm);
        try { if (hls) hls.destroy(); } catch (e0) {}
        try { tv.pause(); tv.removeAttribute('src'); tv.load(); } catch (e1) {}
        try { if (tv.parentNode) tv.parentNode.removeChild(tv); } catch (e2) {}
      }
      function fin(ok) {
        if (done) return; done = true;
        var url = ok ? drawToJpeg(tv) : '';
        clean();
        if (url && url.length >= 120) res(finishCapture(url, name));
        else { toast('캡처할 영상이 아직 없어요 — 영상이 나온 뒤 다시 눌러 주세요'); res(null); }
      }
      tm = setTimeout(function () { fin(false); }, 4500);
      tv.addEventListener('loadeddata', function () { setTimeout(function () { try { var p = tv.play(); if (p && p.catch) p.catch(function () {}); } catch (e) {} setTimeout(function () { fin(true); }, 220); }, 60); }, { once: true });
      tv.addEventListener('error', function () { fin(false); }, { once: true });
      document.body.appendChild(tv);
      try {
        if (it.kind === 'hls' && window.Hls && window.Hls.isSupported && window.Hls.isSupported()) {
          hls = new window.Hls({ capLevelToPlayerSize: true });
          hls.loadSource(stream); hls.attachMedia(tv);
        } else { tv.src = stream; }
      } catch (e3) { fin(false); }
    });
  }

  /* ── 핀치줌(1×~3×) + 이동(팬) — 메인 타일 · 전체 세로 화면 ────────────────
     252 — ① 두 손가락 확대/축소  ② 한 손가락 끌어 이동(넘친 쪽만, 끝에서 멈춤)
           ③ 전체 세로 화면 기본 «꽉 채움(cover)» · [화면 맞춤] 토글 = contain   */
  function curZoom(kind) { return kind === 'fs' ? S.zoom.fs : S.zoom.main; }
  function curPan(kind) { return kind === 'fs' ? S.pan.fs : S.pan.main; }
  function resetPan(kind) { var p = curPan(kind); p.x = 0; p.y = 0; }
  function setZoom(kind, z) {
    z = clamp(z, 1, 3);
    if (Math.abs(z - 1) < 0.03) z = 1;
    S.zoom[kind === 'fs' ? 'fs' : 'main'] = z;
    if (z === 1) resetPan(kind);
    S.zoomAt = now();
    applyZoom(kind);
    showZoomBadge(z);
    return z;
  }
  function resetZoom(kind) {
    S.zoom[kind === 'fs' ? 'fs' : 'main'] = 1; resetPan(kind); applyZoom(kind);
  }
  /* 영상 원본 크기(동영상 videoWidth · 정지컷 naturalWidth) */
  function mediaDimsOf(v, im) {
    try {
      if (v && !v.hidden && v.videoWidth > 0 && v.videoHeight > 0) return { w: v.videoWidth, h: v.videoHeight };
      if (im && !im.hidden && im.naturalWidth > 0 && im.naturalHeight > 0) return { w: im.naturalWidth, h: im.naturalHeight };
    } catch (e0) {}
    return null;
  }
  function fsDims() { return mediaDimsOf(id('rk869FsVid'), id('rk869FsImg')); }
  function mainDims() { var t = mainTile(); if (!t) return null; return mediaDimsOf(q('video', t), q('img', t)); }
  /* 이동 한계(px) — 영상이 화면 밖으로 빈 곳을 남기지 않는 선까지 */
  function panBounds(kind) {
    var W = 0, H = 0, d = null;
    if (kind === 'fs') {
      W = window.innerWidth || 0; H = window.innerHeight || 0; d = fsDims();
    } else {
      var t = mainTile(); if (!t) return { x: 0, y: 0 };
      var m = q('.rk869-media', t); if (!m) return { x: 0, y: 0 };
      var r = m.getBoundingClientRect(); W = r.width; H = r.height; d = mainDims();
    }
    if (!d || !W || !H) return { x: 0, y: 0 };
    var z = curZoom(kind);
    var sx = W / d.w, sy = H / d.h;
    var base = (kind === 'fs' && S.fsFit !== 'fit') ? Math.max(sx, sy) : Math.min(sx, sy);
    var cw = d.w * base * z, ch = d.h * base * z;
    return { x: Math.max(0, (cw - W) / 2), y: Math.max(0, (ch - H) / 2) };
  }
  function applyZoom(kind) {
    var z = curZoom(kind);
    var p = curPan(kind);
    var b = panBounds(kind);
    p.x = clamp(p.x, -b.x, b.x); p.y = clamp(p.y, -b.y, b.y);
    var moved = (Math.abs(p.x) > 0.5 || Math.abs(p.y) > 0.5);
    if (!moved) { p.x = 0; p.y = 0; }
    var tf = '';
    if (z !== 1 || moved) tf = 'translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)' + (z !== 1 ? (' scale(' + z + ')') : '');
    if (kind === 'fs') {
      [id('rk869FsVid'), id('rk869FsImg')].forEach(function (el) { if (el && el.style.transform !== tf) el.style.transform = tf; });
    } else {
      var t = mainTile(); if (!t) return;
      var m = q('.rk869-media', t);
      if (m && m.style.transform !== tf) m.style.transform = tf;
    }
  }
  function showZoomBadge(z) {
    var b = id('rk917ZoomBadge'); if (!b) return;
    b.textContent = (Math.round(z * 100) / 100).toFixed(z === 1 ? 0 : 1).replace(/\.0$/, '') + '×';
    b.hidden = false;
    clearTimeout(S._zbt);
    S._zbt = setTimeout(function () { try { b.hidden = true; } catch (e) {} }, 1100);
  }
  function tdist(t) { try { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy); } catch (e) { return 0; } }

  /* ── 전체 세로 화면 UI(252): [화면 맞춤 ↔ 꽉 채움] 토글 + 안내 ───────────── */
  function ensureFsUi(fs) {
    if (!fs) return;
    if (!id('rk917FsBar')) {
      var bar = document.createElement('div');
      bar.id = 'rk917FsBar'; bar.className = 'rk917-fsbar';
      bar.innerHTML = '<span class="rk917-fshint" id="rk917FsHint">두 손가락 확대 · 끌어서 이동</span>'
        + '<button type="button" class="rk917-fsfit" id="rk917FsFit" aria-pressed="false" aria-label="영상을 원본 비율로 전체 보기">화면 맞춤</button>';
      fs.appendChild(bar);
      S.fsUi = 1;
    }
    var btn = id('rk917FsFit');
    if (btn && !btn.__rk917) {
      btn.__rk917 = 1;
      btn.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        setFsFit(S.fsFit === 'fit' ? 'fill' : 'fit', true);
      });
    }
    syncFsFitUi();
  }
  function syncFsFitUi() {
    var fs = id('rk869Fs'); if (!fs) return;
    var fit = (S.fsFit === 'fit');
    if (fs.classList.contains('rk917-fit') !== fit) fs.classList.toggle('rk917-fit', fit);
    var btn = id('rk917FsFit');
    if (btn) {
      var tx = fit ? '꽉 채움' : '화면 맞춤';
      if (btn.textContent !== tx) btn.textContent = tx;
      var ap = fit ? 'true' : 'false';
      if (btn.getAttribute('aria-pressed') !== ap) btn.setAttribute('aria-pressed', ap);
      var al = fit ? '영상을 화면에 꽉 채우기' : '영상을 원본 비율로 전체 보기';
      if (btn.getAttribute('aria-label') !== al) btn.setAttribute('aria-label', al);
    }
  }
  function setFsFit(mode, tell) {
    S.fsFit = (mode === 'fit') ? 'fit' : 'fill';
    S.fsFitToggles++;
    S.zoom.fs = 1; resetPan('fs');
    syncFsFitUi();
    applyZoom('fs');
    if (tell) toast(S.fsFit === 'fit' ? '영상 전체가 보이게 맞췄어요 — 위아래 여백은 남아요' : '화면을 꽉 채웠어요 — 두 손가락으로 확대하고 끌어서 옮겨 보세요');
    return S.fsFit;
  }

  function attachCctvPinch(root) {
    var st = { on: false, d0: 0, z0: 1, pinched: false, pan: false, x0: 0, y0: 0, px0: 0, py0: 0, moved: 0 };
    function mainTileOf(e) {
      var t = e.target && e.target.closest ? e.target.closest('.rk869-tile') : null;
      if (!t || Number(t.getAttribute('data-rk869-slot')) !== 0) return null;
      return t;
    }
    root.addEventListener('touchstart', function (e) {
      if (!e.touches) return;
      if (e.touches.length === 2) {
        if (!mainTileOf(e)) return;
        st.on = true; st.pinched = false; st.d0 = tdist(e.touches); st.z0 = curZoom('main'); st.pan = false;
      } else if (e.touches.length === 1) {
        if (!mainTileOf(e)) { st.pan = false; return; }
        st.pan = true; st.moved = 0;
        st.x0 = e.touches[0].clientX; st.y0 = e.touches[0].clientY;
        st.px0 = S.pan.main.x; st.py0 = S.pan.main.y;
      }
    }, { passive: true });
    root.addEventListener('touchmove', function (e) {
      if (!e.touches) return;
      if (st.on && e.touches.length === 2) {
        var d = tdist(e.touches);
        if (st.d0 > 0 && d > 0) { st.pinched = true; setZoom('main', st.z0 * d / st.d0); S.ignoreClickUntil = now() + 450; }
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (st.pan && e.touches.length === 1) {
        var dx = e.touches[0].clientX - st.x0, dy = e.touches[0].clientY - st.y0;
        st.moved = Math.max(st.moved, Math.abs(dx) + Math.abs(dy));
        if (st.moved > 8) {
          var b = panBounds('main');
          if (b.x > 0.5 || b.y > 0.5) { S.pan.main.x = st.px0 + dx; S.pan.main.y = st.py0 + dy; applyZoom('main'); }
          S.ignoreClickUntil = now() + 450;
          if (e.cancelable) e.preventDefault();
        }
      }
    }, { passive: false });
    var end = function (e) {
      var left = e.touches ? e.touches.length : 0;
      /* 252 — 진짜 «핀치·끌기» 였을 때만 뒤따르는 click 을 막는다(보통 한 번 탭은 그대로 통과 → 메인 탭=전체화면) */
      if (st.on && left < 2) { st.on = false; if (st.pinched) { S.ignoreClickUntil = now() + 450; st.pinched = false; } }
      if (st.pan && left === 0) { st.pan = false; if (st.moved > 8) { S.ignoreClickUntil = now() + 450; st.moved = 0; } }
    };
    root.addEventListener('touchend', end, { passive: true });
    root.addEventListener('touchcancel', end, { passive: true });
    /* PC 마우스: 메인 창을 확대한 상태에서 끌면 이동 */
    var ms = null;
    root.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      if (!mainTileOf(e)) return;
      ms = { x: e.clientX, y: e.clientY, px: S.pan.main.x, py: S.pan.main.y, moved: 0 };
    });
    root.addEventListener('mousemove', function (e) {
      if (!ms) return;
      var dx = e.clientX - ms.x, dy = e.clientY - ms.y;
      ms.moved = Math.max(ms.moved, Math.abs(dx) + Math.abs(dy));
      if (ms.moved > 8) {
        var b = panBounds('main');
        if (b.x > 0.5 || b.y > 0.5) { S.pan.main.x = ms.px + dx; S.pan.main.y = ms.py + dy; applyZoom('main'); }
        S.ignoreClickUntil = now() + 450;
      }
    });
    window.addEventListener('mouseup', function () { if (ms && ms.moved > 8) S.ignoreClickUntil = now() + 450; ms = null; });
  }
  /* 핀치·끌기 직후 400ms 동안은 «탭=닫기»를 막는다(rk869 전체화면 클릭 핸들러도 이 값을 본다) */
  function fsGestureAt() { S._fsPinchEnd = now(); try { window.__rk917FsIgnoreUntil = now() + 400; } catch (e0) {} }
  function attachFsPinch(fs) {
    var st = { on: false, d0: 0, z0: 1, pinched: false, pan: false, x0: 0, y0: 0, px0: 0, py0: 0, moved: 0 };
    fs.addEventListener('touchstart', function (e) {
      if (!e.touches) return;
      if (e.touches.length === 2) {
        st.on = true; st.pinched = false; st.d0 = tdist(e.touches); st.z0 = curZoom('fs'); st.pan = false;
      } else if (e.touches.length === 1) {
        st.pan = true; st.moved = 0;
        st.x0 = e.touches[0].clientX; st.y0 = e.touches[0].clientY;
        st.px0 = S.pan.fs.x; st.py0 = S.pan.fs.y;
      }
    }, { passive: true });
    fs.addEventListener('touchmove', function (e) {
      if (!e.touches) return;
      if (st.on && e.touches.length === 2) {
        var d = tdist(e.touches);
        if (st.d0 > 0 && d > 0) { st.pinched = true; setZoom('fs', st.z0 * d / st.d0); fsGestureAt(); }
        if (e.cancelable) e.preventDefault();
        return;
      }
      if (st.pan && e.touches.length === 1) {
        var dx = e.touches[0].clientX - st.x0, dy = e.touches[0].clientY - st.y0;
        st.moved = Math.max(st.moved, Math.abs(dx) + Math.abs(dy));
        if (st.moved > 8) {
          S.pan.fs.x = st.px0 + dx; S.pan.fs.y = st.py0 + dy;
          applyZoom('fs');
          fsGestureAt();
          if (e.cancelable) e.preventDefault();
        }
      }
    }, { passive: false });
    var end = function (e) {
      var left = e.touches ? e.touches.length : 0;
      if (st.on && left < 2) { st.on = false; if (st.pinched) { fsGestureAt(); st.pinched = false; } }
      if (st.pan && left === 0) { st.pan = false; if (st.moved > 8) { fsGestureAt(); st.moved = 0; } }
    };
    fs.addEventListener('touchend', end, { passive: true });
    fs.addEventListener('touchcancel', end, { passive: true });
    /* PC 마우스 끌기 = 이동 */
    var ms = null;
    fs.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('#rk917FsBar,#rk869FsClose')) return;
      ms = { x: e.clientX, y: e.clientY, px: S.pan.fs.x, py: S.pan.fs.y, moved: 0 };
    });
    fs.addEventListener('mousemove', function (e) {
      if (!ms) return;
      var dx = e.clientX - ms.x, dy = e.clientY - ms.y;
      ms.moved = Math.max(ms.moved, Math.abs(dx) + Math.abs(dy));
      if (ms.moved > 8) { S.pan.fs.x = ms.px + dx; S.pan.fs.y = ms.py + dy; applyZoom('fs'); fsGestureAt(); }
    });
    window.addEventListener('mouseup', function () { if (ms && ms.moved > 8) fsGestureAt(); ms = null; });
    /* 핀치·끌기 직후의 탭 = 전체화면 닫힘 오작동 방지 (보통 탭은 그대로 → 닫힘) */
    fs.addEventListener('click', function (e) {
      if (now() - (S._fsPinchEnd || 0) < 400) { e.preventDefault(); e.stopPropagation(); }
    }, true);
  }

  /* ── 설정 시트(4줄: 도로 · 분할 · 알림 시각 · 보관 기간) ────────────────── */
  function ensureSheet() {
    if (id('rk917CctvSheet')) return id('rk917CctvSheet');
    var d = document.createElement('div');
    d.id = 'rk917CctvSheet'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'CCTV 설정');
    var alerts = [['08', '아침 8시'], ['20', '저녁 8시'], ['off', '알림 끄기']];
    var keeps = [['7', '7일'], ['30', '30일'], ['90', '90일']];
    var splits = [['2', '2분할'], ['4', '4분할'], ['6', '6분할']];
    function chips(attr, arr, cur) {
      return arr.map(function (x) { return '<button type="button" class="rk917-chip" data-rk917-set="' + attr + '" data-rk917-val="' + x[0] + '" aria-pressed="' + (cur === x[0] ? 'true' : 'false') + '">' + esc(x[1]) + '</button>'; }).join('');
    }
    d.innerHTML =
      '<div class="rk917-sheet-bg" data-rk917-sheet-close="1"></div>' +
      '<div class="rk917-sheet-panel">' +
        '<div class="rk917-sheet-hd"><b>CCTV 설정</b><button type="button" class="rk917-sheet-x" id="rk917SheetX" aria-label="설정 닫기">✕</button></div>' +
        '<div class="rk917-setrow" data-row="road"><b>도로</b><div class="rk917-chips">' + chips('road', [['0', '고속도로'], ['1', '전용도로'], ['2', '시내도로']], '0') + '</div></div>' +
        '<div class="rk917-setrow" data-row="split"><b>분할</b><div class="rk917-chips">' + chips('split', splits, S.prefs.split) + '</div></div>' +
        '<div class="rk917-setrow" data-row="alert"><b>알림 시각</b><div class="rk917-chips">' + chips('alert', alerts, S.prefs.alert) + '</div></div>' +
        '<div class="rk917-setrow" data-row="keep"><b>보관 기간</b><div class="rk917-chips">' + chips('keep', keeps, S.prefs.keep) + '</div></div>' +
        '<p class="rk917-sheet-note">도로를 고르면 그 구간 CCTV 로 바로 이동해요. 분할은 2 · 4 · 6(현재 5채널 전부) 중에 고르고, 알림 시각·보관 기간은 이 기기에 저장돼요.</p>' +
      '</div>';
    d.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-rk917-sheet-close]') || t.closest('#rk917SheetX')) { e.preventDefault(); closeSheet(); return; }
      var ch = t.closest('[data-rk917-set]');
      if (ch) {
        e.preventDefault();
        var k = ch.getAttribute('data-rk917-set'), v = ch.getAttribute('data-rk917-val');
        if (k === 'road') { setRoad(Number(v)); syncSheet(); return; }
        if (k === 'split') setSplit(v);
        else if (k === 'alert') { S.prefs.alert = v; savePrefs(); }
        else if (k === 'keep') { S.prefs.keep = v; savePrefs(); }
        syncSheet();
        pulse();
      }
    });
    document.body.appendChild(d);
    return d;
  }
  function syncSheet() {
    var d = id('rk917CctvSheet'); if (!d) return;
    var idx = ROAD_KEYS.indexOf(curSecOf()); if (idx < 0) idx = 0;
    qa('[data-rk917-set]', d).forEach(function (b) {
      var k = b.getAttribute('data-rk917-set'), v = b.getAttribute('data-rk917-val');
      var cur = k === 'road' ? String(idx) : S.prefs[k];
      var sel = (cur === v) ? 'true' : 'false';
      if (b.getAttribute('aria-pressed') !== sel) b.setAttribute('aria-pressed', sel);
    });
  }
  function setSplit(v) {
    v = (v === '2' || v === '4') ? v : '6';
    S.prefs.split = v; savePrefs(); applySplitClass();
    toast(v === '6' ? '분할 6 — 5채널 모두 보기' : ('분할 ' + v + '로 바꿨어요'));
    return v;
  }
  function openSheet() {
    if (!cctvActive()) return false;
    var d = ensureSheet();
    d.hidden = false; S.sheetOpen = true; syncSheet();
    if (!stkHas(SHEET_KEY)) stkPush(SHEET_KEY, function () { closeSheet(true); });
    return true;
  }
  function closeSheet(fromPop) {
    var d = id('rk917CctvSheet'); if (!d || d.hidden) { S.sheetOpen = false; return false; }
    d.hidden = true; S.sheetOpen = false;
    if (!fromPop) stkRemove(SHEET_KEY);
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     3. 122 — CCTV N분할(1개 가로 전체화면 · 2개 가로 회전 2분할 · 3개 3분할)
     ══════════════════════════════════════════════════════════════════════════ */
  function syncMultiView() {
    var el = id('rk904Cctv');
    var onNow = !!(el && !el.hidden);
    if (!onNow) {
      if (S.mv.prev) { try { el.removeAttribute('data-rk917-mv'); } catch (e0) {} S.mv.prev = ''; }
      var cb0 = id('rk917MvClose'); if (cb0) cb0.hidden = true;
      return;
    }
    var tiles = qa('.rk904cv-tile', el);
    var n = tiles.length;
    var mv = (n >= 1 && n <= 3) ? String(n) : '';
    var key = mv + '|' + (el.classList.contains('is-fs') ? 'fs' : 'on');
    if (S.mv.prev !== key) {
      S.mv.prev = key;
      if (mv) el.setAttribute('data-rk917-mv', mv); else el.removeAttribute('data-rk917-mv');
    }
    if (!id('rk917MvClose')) {
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'rk917MvClose'; b.hidden = true; b.setAttribute('aria-label', 'CCTV 닫기 — 뒤로');
      b.innerHTML = '‹';
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        try { var bk = id('rk904CvBack'); if (bk) bk.click(); } catch (e0) {}
      });
      document.body.appendChild(b);
    }
    var cb = id('rk917MvClose');
    if (cb) cb.hidden = !(mv && !el.classList.contains('is-fs'));
  }

  /* ══════════════════════════════════════════════════════════════════════════
     4. 142 · 120 — 카메라 하나로 통합(현장 촬영 | CCTV) + 분석 모드 칩 + 무응답 자동 저장
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureCamChrome() {
    var frame = id('ctCamFrame') || id('ctCam'); if (!frame) return;
    if (!frame.__rk917) {
      frame.__rk917 = 1;
      var modes = document.createElement('div');
      modes.id = 'rk917CamModes'; modes.className = 'rk917-cammodes';
      modes.setAttribute('role', 'tablist'); modes.setAttribute('aria-label', '카메라 모드');
      modes.innerHTML =
        '<button type="button" role="tab" data-rk917-cmode="field" aria-selected="true">현장 촬영</button>' +
        '<button type="button" role="tab" data-rk917-cmode="cctv" aria-selected="false">CCTV</button>';
      frame.appendChild(modes);
      var chip = document.createElement('button');
      chip.type = 'button'; chip.id = 'rk917AnaChip'; chip.className = 'rk917-anachip'; chip.hidden = true;
      chip.setAttribute('aria-label', '분석 모드 — 누르면 지금 분석');
      chip.innerHTML = '<i aria-hidden="true"></i><b>분석 모드</b><span id="rk917AnaSub"></span>';
      frame.appendChild(chip);
      frame.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        var mb = t.closest('[data-rk917-cmode]');
        if (mb) { e.preventDefault(); e.stopPropagation(); camSwitch(mb.getAttribute('data-rk917-cmode')); return; }
        if (t.closest('#rk917AnaChip')) { e.preventDefault(); e.stopPropagation(); chipAnalyze(); return; }
      }, true);
      S.cam.modesBuilt = 1;
    }
  }
  function showAnaChip(mode, sub, until) {
    var chip = id('rk917AnaChip'); if (!chip) return;
    var txtB = q('b', chip), sp = id('rk917AnaSub');
    if (txtB) txtB.textContent = mode || '분석 모드';
    if (sp) sp.textContent = sub || '';
    chip.classList.toggle('is-saved', mode === '자동 저장됨');
    chip.hidden = false;
    H.setAttribute('data-rk917-ana', '1');
    S.cam.chipMode = mode || '분석 모드'; S.cam.chipN = sub || '';
    S.cam.chipUntil = until || 0;
  }
  function hideAnaChip() {
    var chip = id('rk917AnaChip'); if (chip) chip.hidden = true;
    H.removeAttribute('data-rk917-ana');
    S.cam.chipUntil = 0;
  }
  function camSwitch(mode) {
    var mb = qa('#rk917CamModes [data-rk917-cmode]');
    if (mode === 'cctv') {
      try { if (window.__talkCam && window.__talkCam.close) window.__talkCam.close(); } catch (e0) {}
      S.cam.autoAt = 0; hideAnaChip();
      if (inRoom()) openInRoom('cctv');
      else { try { window.__talk.openView('cctv', { raw: '' }); } catch (e1) {} }
      mb.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-rk917-cmode') === 'cctv' ? 'true' : 'false'); });
      try { window.__rk917CamSwitch = { mode: 'cctv', at: now() }; } catch (e2) {}
      return 'cctv';
    }
    mb.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-rk917-cmode') === 'field' ? 'true' : 'false'); });
    try { window.__rk917CamSwitch = { mode: 'field', at: now() }; } catch (e3) {}
    return 'field';
  }
  function chipAnalyze() {
    if (!camOpen()) return false;
    var n = 0; try { n = window.__talkCam.getShotCount(); } catch (e) {}
    if (!n) { hideAnaChip(); return false; }
    S.cam.analyses++; S.cam.autoAt = 0;
    try { S.cam.shotAt = (window.__talkCamLastShot && window.__talkCamLastShot.at) || S.cam.shotAt; } catch (e0b) {}
    hideAnaChip();
    try { window.__talkCam.saveAnalyze(); } catch (e1) {}
    toast('분석을 시작해요');
    return true;
  }
  function autoSaveShots() {
    if (!camOpen()) { S.cam.autoAt = 0; return 0; }
    var shots = []; try { shots = window.__talkCam.getShots() || []; } catch (e0) { shots = []; }
    if (!shots.length) { S.cam.autoAt = 0; return 0; }
    var n = 0, t0 = shots[0].at || now();
    shots.forEach(function (sh, i) {
      try {
        var blob = dataUrlToBlob(sh.dataUrl);
        var nm = '카메라 촬영 ' + hhmm(sh.at || now());
        if (window.__rk101 && window.__rk101.addPhotoBlob) window.__rk101.addPhotoBlob(nm, blob, sh.at || now(), '무응답 자동 저장' + (sh.loc ? ' · ' + sh.loc : ''));
        if (window.__rk126 && typeof window.__rk126.pushPhoto === 'function') window.__rk126.pushPhoto(sh.dataUrl, { name: nm, src: 'camera' });
        n++;
      } catch (e1) {}
    });
    try { window.__talkCam.clearShots(); } catch (e2) {}
    try { if (window.__talkCam.reshoot && window.__talkCam.isOpen()) window.__talkCam.reshoot(); } catch (e2b) {}
    /* 자동 저장 후 = 다시 촬영할 수 있는 라이브 카메라 → 하단 정중앙 레키 셔터 줄을 되살린다 */
    try { var bar = id('rk860zBar'); if (bar) bar.style.setProperty('display', 'block', 'important'); } catch (e2c) {}
    S.cam.saved += n; S.cam.lastSaveAt = now(); S.cam.lastAutoN = n; S.cam.autoAt = 0; S.cam.shotAt = 0;
    showAnaChip('분석 모드', n + '장 저장됨', now() + 4500);
    toast('무응답 자동 저장 · 보관함 ' + n + '장');
    try { window.__rk917AutoSave = { at: now(), n: n, firstAt: t0 }; } catch (e3) {}
    return n;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     5. 143 — 대화방·음성방 안에서 열기(방 유지 · 뒤로가기 1번 복귀)
     ══════════════════════════════════════════════════════════════════════════ */
  function openInRoom(kind) {
    var ctx = inRoom();
    if (!ctx) {
      if (kind === 'cctv') { try { window.__talk.openView('cctv', { raw: '' }); } catch (e0) {} }
      else if (kind === 'cam') { try { window.__talkCam.open(); } catch (e1) {} }
      else if (kind === 'map') { try { if (window.__rk872 && window.__rk872.open) window.__rk872.open(); } catch (e2) {} }
      return 'view';
    }
    if (kind === 'cam') {
      H.classList.add('rk917-room-cam'); S.room.cam = true;
      try { window.__talkCam.open(); } catch (e3) {}
      /* talk-mode 의 ctCam 감시가 'cam' 1겹을 자동 등록한다(중복 0) */
      try { window.__rk917RoomOpen = { kind: 'cam', ctx: ctx, at: now() }; } catch (e4) {}
      return ctx;
    }
    if (kind === 'cctv') {
      var C = rk869();
      if (!C || !C.setRoomHold) return 'unavailable';
      C.setRoomHold(true); C.activate();
      S.room.cctv = true;
      stkPush(ROOMCCTV_KEY, function () { S.room.cctv = false; try { C.setRoomHold(false); C.deactivate(); } catch (e5) {} });
      try { window.__rk917RoomOpen = { kind: 'cctv', ctx: ctx, at: now() }; } catch (e6) {}
      return ctx;
    }
    if (kind === 'map') {
      try { if (window.__rk872 && window.__rk872.open) window.__rk872.open(); } catch (e7) {}
      S.room.map = true;
      try { window.__rk917RoomOpen = { kind: 'map', ctx: ctx, at: now() }; } catch (e8) {}
      return ctx;
    }
    return '';
  }
  function closeInRoom() {
    if (S.room.cctv) { var C = rk869(); S.room.cctv = false; try { C.setRoomHold(false); C.deactivate(); } catch (e0) {} if (stkHas(ROOMCCTV_KEY)) stkDropQuiet(ROOMCCTV_KEY); }
    if (S.room.cam) { S.room.cam = false; H.classList.remove('rk917-room-cam'); try { window.__talkCam.close(); } catch (e1) {} }
    if (S.room.map) { S.room.map = false; try { window.__rk872.close(); } catch (e2) {} }
    return true;
  }
  function syncRoom() {
    if (S.room.cam && !camOpen()) { S.room.cam = false; H.classList.remove('rk917-room-cam'); }
    if (S.room.cctv && !cctvActive()) { S.room.cctv = false; if (stkHas(ROOMCCTV_KEY)) stkDropQuiet(ROOMCCTV_KEY); }
    if (S.room.map) { var m = id('rk872Root'); if (!m || m.hidden) S.room.map = false; }
  }
  /* 대화방 글씨 핀치줌(기존 talk-mode 핀치) + 두 번 탭 = 100% 복귀 */
  var chatBound = 0;
  function bindChatPinch() {
    var b = id('bubbles'); if (!b || chatBound) return;
    chatBound = 1;
    b.addEventListener('touchend', function (e) {
      try {
        if (!e.changedTouches || e.changedTouches.length !== 1) return;
        var t = e.changedTouches[0]; var tn = now();
        if (tn - S.chat.lastTapAt < 330 && Math.abs(t.clientX - S.chat.lastTapX) < 36 && Math.abs(t.clientY - S.chat.lastTapY) < 36) {
          chatReset(); S.chat.lastTapAt = 0;
        } else { S.chat.lastTapAt = tn; S.chat.lastTapX = t.clientX; S.chat.lastTapY = t.clientY; }
      } catch (e0) {}
    }, { passive: true });
  }
  function chatReset() {
    try { if (window.__talk && window.__talk.applyChatScale) window.__talk.applyChatScale(1, true); } catch (e0) {}
    S.chat.resets++;
    try { var fb = id('fontBadge'); if (fb) { fb.textContent = '글씨 100%'; fb.hidden = false; clearTimeout(S._fbt); S._fbt = setTimeout(function () { try { fb.hidden = true; } catch (e) {} }, 1100); } } catch (e1) {}
    return chatScale();
  }
  function chatScale() { var st = talkState(); return Number(st.chatScale) || 1; }

  /* ══════════════════════════════════════════════════════════════════════════
     6. 120 — 유튜브 · 네이버 TV 열기 기본 전체화면(가로/세로 꽉 채우기 · 뒤로가기 1번)
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureYtBack() {
    if (id('rk917YtBack')) return id('rk917YtBack');
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'rk917YtBack'; b.hidden = true; b.setAttribute('aria-label', '뒤로 — 이전 화면으로');
    b.innerHTML = '‹';
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      try {
        var st = rkStackArr();
        if (st && st.length) { history.back(); }
        else { window.__talk.openView('home', { raw: '' }); }
      } catch (e0) {}
    });
    document.body.appendChild(b);
    S.yt.backBtn = 1;
    return b;
  }
  function ytViewEl(view) {
    return q('.tr-view[data-view="' + (view === 'naver' ? 'naver' : 'youtube') + '"]');
  }
  function setImp(el, props) {
    if (!el) return;
    Object.keys(props).forEach(function (k) { try { el.style.setProperty(k, props[k], 'important'); } catch (e) {} });
  }
  function clearImp(el, props) {
    if (!el) return;
    props.forEach(function (k) { try { el.style.removeProperty(k); } catch (e) {} });
  }
  var YT_PROPS = ['position', 'inset', 'left', 'top', 'right', 'bottom', 'width', 'height', 'max-width', 'max-height', 'min-height', 'margin', 'border-radius', 'z-index', 'background', 'display', 'flex-direction', 'overflow'];
  var YT_LIST_PROPS = ['display'];
  function enterYt(view) {
    S.yt.on = true; S.yt.view = view;
    H.setAttribute('data-rk917-yt', '1');
    ensureYtBack();
    var b = id('rk917YtBack'); if (b) b.hidden = false;
    try { window.__rk917YtEnter = { view: view, at: now() }; } catch (e) {}
  }
  function exitYt() {
    var v = S.yt.view;
    S.yt.on = false; S.yt.view = '';
    H.removeAttribute('data-rk917-yt');
    var b = id('rk917YtBack'); if (b) b.hidden = true;
    ['youtube', 'naver'].forEach(function (vv) {
      var el = ytViewEl(vv);
      if (!el) return;
      clearImp(el, YT_PROPS);
      qa('.tr-view-head, #ytList, #ytMore, #ytPlayerWrap, #ytFrame', el).forEach(function (x) { clearImp(x, YT_PROPS.concat(YT_LIST_PROPS)); });
    });
  }
  function applyYtFull(view) {
    var el = ytViewEl(view); if (!el) return;
    setImp(el, { position: 'fixed', inset: '0', left: '0', top: '0', right: '0', bottom: '0', width: '100vw', height: '100dvh', 'max-width': 'none', 'max-height': 'none', 'min-height': '0', margin: '0', 'border-radius': '0', 'z-index': '100040', background: view === 'naver' ? '#eef7ff' : '#000', display: 'flex', 'flex-direction': 'column', overflow: 'hidden' });
    var head = q('.tr-view-head', el);
    if (head) setImp(head, { display: 'none' });
    if (view === 'youtube') {
      var wrap = id('ytPlayerWrap');
      if (wrap) setImp(wrap, { position: 'relative', width: '100%', height: '100%', 'max-height': 'none', 'min-height': '0', margin: '0', 'border-radius': '0', background: '#000' });
      var fr = id('ytFrame');
      if (fr && !fr.hidden) setImp(fr, { position: 'absolute', inset: '0', left: '0', top: '0', width: '100%', height: '100%', 'border-radius': '0' });
      ['ytList', 'ytMore'].forEach(function (x) { var e = id(x); if (e) setImp(e, { display: 'none' }); });
    } else {
      var body = q('.tr-naver-body', el);
      if (body) setImp(body, { width: '100%', height: '100%' });
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     7. 122 — 시간대 사진 검색 + 저장된 녹화 영상 재재생
     ══════════════════════════════════════════════════════════════════════════ */
  function vaultItems() {
    try { var st = window.__rk101 && window.__rk101.state ? window.__rk101.state() : null; return (st && st.vault && st.vault.items) ? st.vault.items : []; } catch (e) { return []; }
  }
  function parseTimeText(t) {
    t = String(t == null ? '' : t);
    var nd = new Date();
    var base = new Date(nd.getFullYear(), nd.getMonth(), nd.getDate(), 0, 0, 0, 0);
    if (/어제/.test(t)) base.setDate(base.getDate() - 1);
    var m = t.match(/(오전|오후|아침|점심|저녁|밤|새벽)?\s*(\d{1,2})\s*(?:시|:00)/);
    var out = { from: 0, to: 0, label: '', hour: -1 };
    if (m) {
      var per = m[1] || '';
      var h0 = parseInt(m[2], 10);
      if (!(h0 >= 0 && h0 <= 24)) h0 = 0;
      var h = h0;
      if (per === '오후' || per === '저녁' || per === '밤') { if (h < 12) h += 12; }
      else if (per === '오전' || per === '아침' || per === '새벽') { if (h === 12) h = 0; }
      out.hour = h;
      out.from = new Date(base.getFullYear(), base.getMonth(), base.getDate(), h, 0, 0, 0).getTime();
      out.to = out.from + 3600 * 1000;
      out.label = (per ? per + ' ' : '') + h0 + '시';
    } else if (/방금|지금|아까|최근/.test(t)) {
      out.from = now() - 3600 * 1000; out.to = now() + 60000; out.label = '최근 1시간';
    } else {
      out.from = base.getTime(); out.to = base.getTime() + 86400000;
      out.label = /어제/.test(t) ? '어제' : '오늘';
    }
    return out;
  }
  function ensureTimeSheet() {
    if (id('rk917TimeSheet')) return id('rk917TimeSheet');
    var d = document.createElement('div');
    d.id = 'rk917TimeSheet'; d.hidden = true;
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '시간대 사진 검색');
    d.innerHTML =
      '<div class="rk917-sheet-bg" data-rk917-tsclose="1"></div>' +
      '<div class="rk917-ts-panel">' +
        '<div class="rk917-sheet-hd"><b>시간대 사진 찾기</b><button type="button" class="rk917-sheet-x" id="rk917TsX" aria-label="닫기">✕</button></div>' +
        '<div class="rk917-ts-search"><input id="rk917TsInput" type="text" inputmode="text" placeholder="예: 오전 11시에 사진 찍은 것" aria-label="시간대 입력"><button type="button" id="rk917TsGo">찾기</button></div>' +
        '<p class="rk917-ts-sub" id="rk917TsSub">보관함에 저장된 사진을 촬영 시각으로 찾아요.</p>' +
        '<div class="rk917-ts-grid" id="rk917TsGrid"></div>' +
      '</div>';
    d.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-rk917-tsclose]') || t.closest('#rk917TsX')) { e.preventDefault(); closeTimeSheet(); return; }
      if (t.closest('#rk917TsGo')) {
        e.preventDefault();
        var inp = id('rk917TsInput'); searchTime(inp ? inp.value : '');
        return;
      }
      var card = t.closest('[data-rk917-tsid]');
      if (card) {
        e.preventDefault();
        var vid = card.getAttribute('data-rk917-tsid');
        try { if (window.__rk101 && window.__rk101.openDetail) window.__rk101.openDetail(vid); } catch (e0) {}
        pulse();
      }
    });
    document.body.appendChild(d);
    return d;
  }
  function searchTime(text) {
    var qy = String(text == null ? '' : text);
    var rng = parseTimeText(qy);
    var wantVideo = /(영상|동영상|녹화)/.test(qy) && !/사진/.test(qy);
    var items = vaultItems().filter(function (it) {
      if (!it || it.kind !== (wantVideo ? 'video' : 'photo')) return false;
      var ts = Number(it.ts) || 0;
      return ts >= rng.from && ts < rng.to;
    });
    items.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    S.timeSheet.lastQuery = qy; S.timeSheet.lastLabel = rng.label;
    S.timeSheet.lastIds = items.map(function (x) { return x.id; });
    S.timeSheet.lastCount = items.length;
    var d = ensureTimeSheet();
    d.hidden = false; S.timeSheet.open = true;
    var inp = id('rk917TsInput'); if (inp && qy) { try { inp.value = qy; } catch (e0) {} }
    var sub = id('rk917TsSub');
    if (sub) sub.textContent = rng.label + '에 찍은 ' + (wantVideo ? '영상' : '사진') + ' ' + items.length + '개' + (items.length ? ' — 누르면 크게 봐요' : ' — 그 시간대에 찍은 것이 없어요');
    var grid = id('rk917TsGrid');
    if (grid) {
      if (!items.length) grid.innerHTML = '<div class="rk917-ts-empty">' + esc(rng.label + '에 찍은 ' + (wantVideo ? '영상' : '사진') + '이 없어요.<br>다른 시간(예: 오후 3시)으로 다시 찾아보세요.') + '</div>';
      else {
        grid.innerHTML = items.map(function (it) {
          var th = '';
          try { var full = window.__rk101.getItem ? window.__rk101.getItem(it.id) : null; th = (full && full.thumb) || ''; } catch (e1) {}
          return '<button type="button" class="rk917-ts-card" data-rk917-tsid="' + esc(it.id) + '">' +
            (th ? '<img src="' + th + '" alt="">' : '<img alt="">') +
            '<b>' + esc(String(it.name || '사진')) + '</b><em>' + esc(hhmm(it.ts)) + '</em></button>';
        }).join('');
      }
    }
    if (!stkHas(TIME_KEY)) stkPush(TIME_KEY, function () { closeTimeSheet(true); });
    try { window.__rk917TimeSearch = { query: qy, label: rng.label, count: items.length, ids: S.timeSheet.lastIds.slice(), at: now() }; } catch (e2) {}
    return { label: rng.label, count: items.length, ids: S.timeSheet.lastIds.slice(), from: rng.from, to: rng.to };
  }
  function openTimeSearch() {
    var d = ensureTimeSheet(); d.hidden = false; S.timeSheet.open = true;
    if (!stkHas(TIME_KEY)) stkPush(TIME_KEY, function () { closeTimeSheet(true); });
    searchTime(S.timeSheet.lastQuery || '오늘');
    return true;
  }
  function closeTimeSheet(fromPop) {
    var d = id('rk917TimeSheet'); if (!d || d.hidden) { S.timeSheet.open = false; return false; }
    d.hidden = true; S.timeSheet.open = false;
    if (!fromPop) stkRemove(TIME_KEY);
    return true;
  }
  function replayLastVideo() {
    var vids = vaultItems().filter(function (it) { return it && it.kind === 'video'; });
    vids.sort(function (a, b) { return (Number(b.ts) || 0) - (Number(a.ts) || 0); });
    var v = vids[0]; if (!v) { toast('다시 볼 저장된 녹화 영상이 없어요'); return null; }
    var full = null; try { full = window.__rk101.getItem(v.id); } catch (e0) {}
    if (!full || !full.blob) { toast('이 녹화는 영상 파일이 없어 다시 틀 수 없어요'); return null; }
    var d = id('rk917Replay');
    if (!d) {
      d = document.createElement('div'); d.id = 'rk917Replay'; d.hidden = true;
      d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '녹화 영상 다시 보기');
      d.innerHTML = '<div class="rk917-sheet-bg" data-rk917-rpclose="1"></div><div class="rk917-rp-panel">' +
        '<div class="rk917-sheet-hd"><b style="color:#eaf4ff">녹화 영상 다시 보기</b><button type="button" class="rk917-sheet-x" id="rk917RpX" aria-label="닫기">✕</button></div>' +
        '<video id="rk917RpVid" controls playsinline preload="metadata"></video>' +
        '<div class="rk917-rp-name" id="rk917RpName"></div></div>';
      d.addEventListener('click', function (e) { var t = e.target; if (t && t.closest && (t.closest('[data-rk917-rpclose]') || t.closest('#rk917RpX'))) { e.preventDefault(); closeReplay(); } });
      document.body.appendChild(d);
    }
    try { if (S.replay.url) URL.revokeObjectURL(S.replay.url); } catch (e1) {}
    S.replay.url = URL.createObjectURL(full.blob); S.replay.id = v.id;
    var vid = id('rk917RpVid'); if (vid) { vid.src = S.replay.url; try { var p = vid.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {} }
    var nm = id('rk917RpName'); if (nm) nm.textContent = (full.name || v.name || '녹화 영상') + ' · ' + hhmm(v.ts) + (full.dur ? ' · ' + full.dur + '초' : '');
    d.hidden = false; S.replay.open = true;
    if (!stkHas(REPLAY_KEY)) stkPush(REPLAY_KEY, function () { closeReplay(true); });
    try { window.__rk917Replay = { id: v.id, name: full.name || v.name || '', at: now() }; } catch (e3) {}
    return v.id;
  }
  function closeReplay(fromPop) {
    var d = id('rk917Replay'); if (!d || d.hidden) { S.replay.open = false; return false; }
    var vid = id('rk917RpVid'); if (vid) { try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (e0) {} }
    d.hidden = true; S.replay.open = false;
    if (!fromPop) stkRemove(REPLAY_KEY);
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     8. 말로 카메라 — handleUserText 최상단 훅(별칭: tryHandle)
     ══════════════════════════════════════════════════════════════════════════ */
  function tryHandle(text) {
    var raw = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!raw) return false;
    var t = raw.replace(/^(레키야|레키|렉키야|렉키)[,]?\s*/, '');
    /* ① 시간대 사진 검색 */
    if (/(사진|영상|것|거)/.test(t) && /(오전|오후|아침|점심|저녁|밤|새벽)?\s*\d{1,2}\s*시/.test(t) && /(찍|찾|꺼내|보여|열어|검색)/.test(t)) {
      var r = searchTime(t);
      toast(r.label + ' 사진 ' + r.count + '개를 찾았어요');
      S.voice.hits++; S.voice.last = 'timesearch';
      return true;
    }
    /* ② 저장된 녹화 영상 재재생 */
    if (/(녹화|녹음|찍은|아까).{0,8}(영상|화면|동영상)?.{0,6}(다시|재)?(틀어|보여|재생|열어|꺼내)/.test(t) && /(녹화|녹음|다시|아까)/.test(t)) {
      if (replayLastVideo()) { S.voice.hits++; S.voice.last = 'replay'; return true; }
    }
    /* ③ 방 안에서 카메라·CCTV·지도 열기(방 유지) */
    if (inRoom()) {
      /* v943b (345 P0#1 뒤쪽 CCTV 가로채기 3곳) — cctv 언급만으로 열지 않는다: 영상 요청 동사 동반 + 질문·상태·과거·교통 배제 */
      if (/(cctv|씨씨티브이|씨씨티비|시씨티비|도로\s*카메라)/i.test(t) && /(보여|틀어|켜|열어|띄|분할|깔|펼)/.test(t)
          && !/(꺼|닫|끄|그만|상태|막혀|정체|어때|알려|어제|교통|상황|어디|몇|있어|되나|가능|확인)/.test(t)) {
        openInRoom('cctv'); S.voice.hits++; S.voice.last = 'room:cctv'; return true;
      }
      if (/(지도|로드뷰|길\s*찾)/.test(t) && /(열어|보여|띄|켜|찾아)/.test(t) && !/(꺼|닫|끄|그만)/.test(t)) {
        openInRoom('map'); S.voice.hits++; S.voice.last = 'room:map'; return true;
      }
      if (/(카메라|사진\s*찍|찍어\s*줘)/.test(t) && /(열어|켜|찍어|틀어)/.test(t) && !/(꺼|닫|끄|그만)/.test(t)) {
        openInRoom('cam'); S.voice.hits++; S.voice.last = 'room:cam'; return true;
      }
    }
    return false;
  }
  /* ══════════════════════════════════════════════════════════════════════════
     8b. 142 — rk853 «찍는 순간 자동 AI 분석» 차단 → «분석 모드» 칩만(사장님 20:15)
         · 자동 호출(auto=true, bg 아님)은 즉시 판독하지 않고 넘긴다.
         · 사용자가 칩을 누르거나(saveAnalyze→bg:true) 나중에 «분석해 줘» 하면 그때 돌린다.
     ══════════════════════════════════════════════════════════════════════════ */
  function installAnalyzeGuard() {
    try {
      var c = window.__talkCam;
      if (!c || typeof c.analyzeShot !== 'function' || c.analyzeShot.__rk917) return;
      var orig = c.analyzeShot;
      var wrapped = function (dataUrl, auto, opts) {
        try {
          if (auto === true && !(opts && opts.bg) && !S.cam.allowAuto) {
            S.cam.autoSuppressed = (S.cam.autoSuppressed || 0) + 1;
            var ls = 0; try { ls = (window.__talkCamLastShot && window.__talkCamLastShot.at) || 0; } catch (e0) {}
            if (ls && ls !== S.cam.shotAt) { S.cam.shotAt = ls; S.cam.autoAt = now() + AUTO_MS; }
            showAnaChip('분석 모드', (function () { try { return window.__talkCam.getShotCount(); } catch (e1) { return 1; } })() + '장');
            return true;
          }
        } catch (e2) {}
        return orig.apply(this, arguments);
      };
      wrapped.__rk917 = 1;
      c.analyzeShot = wrapped;
      window.__rk917AnalyzeGuard = true;
    } catch (e) {}
  }
  function hookTalk() {
    try {
      var T = window.__talk;
      if (!T || !T.handleUserText || T.handleUserText.__rk917) return;
      var orig = T.handleUserText;
      var wrapped = function (text, opts) {
        try { if (tryHandle(text)) return Promise.resolve(true); } catch (e0) { S.err = String(e0); }
        return orig.apply(this, arguments);
      };
      wrapped.__rk917 = 1;
      T.handleUserText = wrapped;
      window.__rk917HandleWrapped = true;
    } catch (e) {}
  }

  /* 142 — 기존 rk860z «촬영 시 분석 결과 시트 자동 펼침(autoOpen)»을 꾼다.
     142번: 촬영 직후에는 상단 «분석 모드» 칩만 → 무응답 자동 저장, 판독은 나중에 «분석해 줘»(칩 탭) 때만. */
  function disableOldAutoSheet() {
    try {
      if (window.__rk917AutoOff) return;
      var z = window.__rk860z;
      if (!z || !z.state) return;
      var st = null; try { st = z.state(); } catch (e0) {}
      if (st && st.cam && st.cam.autoOpen) { try { z.toggleAuto(); } catch (e1) {} }
      try { localStorage.setItem('rk860z_camauto_v1', '0'); } catch (e2) {}
      window.__rk917AutoOff = 1;
    } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     9. 틱 — 화면 상태 동기화(120ms)
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try {
      disableOldAutoSheet();
      var view = talkState().view || '';
      /* CCTV(도로 5분할) */
      var cOn = cctvActive();
      if (cOn !== S.cctv.on) { S.cctv.on = cOn; if (cOn) { S.zoom.main = 1; S.zoom.fs = 1; } }
      if (cOn) { ensureCctvChrome(); }
      else if (S.sheetOpen) closeSheet(true);
      /* CCTV N분할(rk904) */
      syncMultiView();
      /* 카메라 */
      var co = camOpen();
      if (co !== S.cam.open) {
        S.cam.open = co;
        if (co) { H.setAttribute('data-rk917-cam', '1'); S.cam.shotAt = 0; S.cam.autoAt = 0; }
        else { H.removeAttribute('data-rk917-cam'); S.cam.autoAt = 0; hideAnaChip(); try { var bar0 = id('rk860zBar'); if (bar0) bar0.style.removeProperty('display'); } catch (e2e) {} }
        var mb = qa('#rk917CamModes [data-rk917-cmode]');
        mb.forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-rk917-cmode') === 'field' ? 'true' : 'false'); });
      }
      if (co) {
        ensureCamChrome();
        var shots = 0, lastAt = 0;
        try { shots = window.__talkCam.getShotCount(); } catch (e0) {}
        try { lastAt = (window.__talkCamLastShot && window.__talkCamLastShot.at) || 0; } catch (e1) {}
        if (shots > 0 && lastAt && lastAt !== S.cam.shotAt) {
          S.cam.shotAt = lastAt; S.cam.autoAt = now() + AUTO_MS;
          try { var bar1 = id('rk860zBar'); if (bar1) bar1.style.removeProperty('display'); } catch (e2d) {}
          showAnaChip('분석 모드', shots + '장');
        }
        if (S.cam.autoAt && now() >= S.cam.autoAt && shots > 0) { autoSaveShots(); }
        if (S.cam.chipUntil && now() >= S.cam.chipUntil) hideAnaChip();
        if (shots <= 0 && S.cam.autoAt) S.cam.autoAt = 0;
      } else if (S.cam.chipUntil && now() >= S.cam.chipUntil) hideAnaChip();
      /* 방 안 열기 정리 */
      syncRoom();
      /* 대화방 글씨 핀치 복귀 */
      bindChatPinch();
      /* 유튜브·네이버 TV 전체화면 */
      var wantYt = (view === 'youtube' || view === 'naver');
      if (wantYt && (!S.yt.on || S.yt.view !== view)) { if (S.yt.on) exitYt(); enterYt(view); }
      else if (!wantYt && S.yt.on) exitYt();
      if (S.yt.on && view === S.yt.view) applyYtFull(view);
      /* 채팅방/음성방 상태 기록 */
      S.room.ctx = inRoom();
    } catch (e) { S.err = String((e && e.message) || e); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     10. 상태 API · 부트
     ══════════════════════════════════════════════════════════════════════════ */
  function state() {
    var C = rk869(); var st = null; try { st = C && C.state ? C.state() : null; } catch (e0) {}
    var root = id('rk869Root');
    var g = function (x) { var el = id(x); if (!el) return null; var r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), hidden: !!el.hidden, text: String(el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) }; };
    var fsEl2 = id('rk869Fs');
    var fv = id('rk869FsVid');
    return {
      ver: V, ticks: S.ticks, err: S.err, view: talkState().view || '',
      cctv: {
        on: S.cctv.on, sec: st ? st.sec : '', tabs: qa('#rk917RoadTabs .rk917-rtab').map(function (b) { return { t: b.textContent, sel: b.getAttribute('aria-selected') === 'true' }; }),
        bar: ['rk917RecBtn', 'rk917CapBtn', 'rk917GearBtn'].map(function (x) { var el = id(x); return el ? { id: x, w: Math.round(el.getBoundingClientRect().width), text: el.textContent.replace(/\s+/g, ' ').trim() } : null; }),
        rec: { btnOn: !!(id('rk917RecBtn') && id('rk917RecBtn').classList.contains('is-on')), text: (id('rk917RecTx') || {}).textContent || '', count: st ? st.recCount : 0, sim: S.simRec.on },
        pause: g('rk917PauseBtn'), paused: S.paused,
        zoom: { main: S.zoom.main, fs: S.zoom.fs }, badge: g('rk917ZoomBadge'),
        pan: { main: { x: Math.round(S.pan.main.x), y: Math.round(S.pan.main.y) }, fs: { x: Math.round(S.pan.fs.x), y: Math.round(S.pan.fs.y) } },
        fsFit: S.fsFit, fsFitToggles: S.fsFitToggles, fsFitBtn: g('rk917FsFit'), fsFitCls: !!(fsEl2 && fsEl2.classList.contains('rk917-fit')),
        fs: { open: !!(st && st.fs && st.fs.open), rect: fsEl2 && !fsEl2.hidden ? (function () { var r = fsEl2.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })() : null, vidTf: fv ? (fv.style.transform || '') : '' },
        fsPushed: S.cctv.fsPushed, stack: (function () { try { return (window.__talkRkStack ? window.__talkRkStack().keys : []); } catch (e) { return []; } })(),
        caps: S.cctv.caps, captures: S.cctv.captures.slice(-3), sheet: S.sheetOpen, prefs: JSON.parse(JSON.stringify(S.prefs)),
        splitCls: root ? ['2', '4', '6'].filter(function (v) { return root.classList.contains('rk917-split-' + v); }) : [],
        activeTiles: qa('#rk869Snap .rk869-sec[data-rk869-sec="' + (st ? st.sec : 'hw') + '"] .rk869-tile').filter(function (t) { return getComputedStyle(t).display !== 'none'; }).length,
        mainTf: (function () { var t = mainTile(); var m = t ? q('.rk869-media', t) : null; return m ? (m.style.transform || '') : ''; })(),
        barRect: (function () { var b = id('rk917CctvBar'); if (!b) return null; var r = b.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })()
      },
      mv: { attr: (id('rk904Cctv') || {}).getAttribute ? (id('rk904Cctv').getAttribute('data-rk917-mv') || '') : '', close: g('rk917MvClose') },
      cam: {
        open: S.cam.open, modes: qa('#rk917CamModes [data-rk917-cmode]').map(function (b) { return { m: b.getAttribute('data-rk917-cmode'), sel: b.getAttribute('aria-selected') === 'true' }; }),
        chip: g('rk917AnaChip'), chipHidden: !!(id('rk917AnaChip') && id('rk917AnaChip').hidden), chipText: (id('rk917AnaChip') || {}).textContent || '',
        shots: (function () { try { return window.__talkCam.getShotCount(); } catch (e) { return -1; } })(),
        saved: S.cam.saved, lastAutoN: S.cam.lastAutoN, lastSaveAt: S.cam.lastSaveAt, autoAt: S.cam.autoAt, analyses: S.cam.analyses,
        orb: (function () { var o = id('rkOrb'); if (!o) return null; var cs = getComputedStyle(o); return { disp: cs.display, vis: cs.visibility }; })(),
        shutter: (function () { var s = id('rk860zShoot'); if (!s) return null; var r = s.getBoundingClientRect(); return { cx: Math.round(r.left + r.width / 2), cy: Math.round(r.top + r.height / 2), w: Math.round(r.width), h: Math.round(r.height), vw: window.innerWidth, vh: window.innerHeight, bottomGap: Math.round(window.innerHeight - r.bottom) }; })(),
        camZ: (function () { var c = id('ctCam'); return c ? getComputedStyle(c).zIndex : null; })()
      },
      room: { ctx: S.room.ctx, cctv: S.room.cctv, cam: S.room.cam, map: S.room.map, stack: (function () { try { return window.__talkRkStack ? window.__talkRkStack().keys : []; } catch (e) { return []; } })() },
      yt: { on: S.yt.on, view: S.yt.view, attr: H.getAttribute('data-rk917-yt') || '', back: g('rk917YtBack'), rect: (function () { var el = ytViewEl(S.yt.view || 'youtube'); if (!el) return null; var r = el.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })(), wrap: (function () { var w = id('ytPlayerWrap'); if (!w) return null; var r = w.getBoundingClientRect(); return { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; })() },
      timeSheet: { open: S.timeSheet.open, query: S.timeSheet.lastQuery, label: S.timeSheet.lastLabel, count: S.timeSheet.lastCount, ids: S.timeSheet.lastIds.slice(), cards: qa('#rk917TsGrid .rk917-ts-card').length, sub: (id('rk917TsSub') || {}).textContent || '' },
      replay: { open: S.replay.open, id: S.replay.id, hasSrc: !!(id('rk917RpVid') && id('rk917RpVid').getAttribute('src')) },
      chat: { scale: chatScale(), resets: S.chat.resets },
      cons: { err: S.consErr, filtered: S.consFiltered },
      voice: { hits: S.voice.hits, last: S.voice.last, wrapped: !!window.__rk917HandleWrapped }
    };
  }

  window.__rk917 = {
    ver: V, state: state, tryHandle: tryHandle,
    setRoad: setRoad, recToggle: recToggle, simRecStart: simRecStart, simRecStop: simRecStop, pauseToggle: pauseToggle,
    captureMain: captureMain, openSheet: openSheet, closeSheet: closeSheet, setSplit: setSplit,
    openFull: openFull, closeFull: closeFull, setZoom: setZoom, resetZoom: resetZoom, setFsFit: setFsFit,
    searchTime: searchTime, openTimeSearch: openTimeSearch, closeTimeSheet: closeTimeSheet, replayLastVideo: replayLastVideo, closeReplay: closeReplay,
    openInRoom: openInRoom, closeInRoom: closeInRoom, inRoom: inRoom,
    camSwitch: camSwitch, chipAnalyze: chipAnalyze, autoSaveNow: autoSaveShots,
    filterConstraints: filterConstraints, chatReset: chatReset, chatScale: chatScale
  };

  function boot() {
    loadPrefs();
    installConstraintGuard();
    installAnalyzeGuard();
    try { hookTalk(); } catch (e0) {}
    try { setInterval(tick, 120); } catch (e1) {}
    try { document.addEventListener('keydown', function (e) { if (e && e.key === 'Escape') { try { closeSheet(); closeTimeSheet(); closeReplay(); } catch (e2) {} } }); } catch (e3) {}
    try { window.addEventListener('resize', function () { try { if (S.yt.on) applyYtFull(S.yt.view); } catch (e4) {} }); } catch (e5) {}
    try { tick(); } catch (e6) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
