/* ══════════════════════════════════════════════════════════════════════════════
   v817b — 47차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시 금지)
     ① 만능 카메라 사진 분석 «분석 탭» 카드 가림 0px²
        · 우상단에 떠 있던 #rk816lSendToggle([자막 포함 전송][원본만 전송])을
          하단 «저장·전송» 바(#rk817bSaveBar)의 «전송» 줄 안으로 편입 (플로팅 해제)
     ② 저장·전송 정리
        · [원본만 저장]      → 사진만 깨끗하게 (talk.photoArSaveAs('orig'))
        · [분석글 포함 저장] → 사진 + 분석 탭 전체 글 (talk.photoArSaveAs('ana'))
        · [전체 요약 저장]   → 사진 + 전체 요약 자막  (talk.photoArSaveAs('summary'))
        · «전송» 줄: 기존 [자막 포함 전송][원본만 전송] 토글 그대로(기능 유지) + [공유]
     ③ 만능 카메라 촬영 화면 [📷 사진] [🎥 영상] [📄 문서] 3탭
        · 활성 모드를 탭 색으로 크게 구분 (#rk817bCamTabs)
        · 영상: 셔터로 녹화 시작/정지(MediaRecorder) → webm 자동 저장
        · 문서: 문서 스캔(자동인식 카메라) 화면으로 전환
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk817b) return;

  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function nowMs() { return Date.now(); }
  function log(k, v) { try { window['__rk817b' + k] = v; } catch (e) {} }

  function camToast(msg) {
    try {
      var el = document.getElementById('ctCamToast');
      if (el) { el.textContent = String(msg || ''); el.classList.add('is-on'); clearTimeout(camToast._t); camToast._t = setTimeout(function () { try { el.classList.remove('is-on'); } catch (e0) {} }, 2800); }
      window.__rk817bToast = String(msg || '');
    } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ③ 만능 카메라 3탭 [📷 사진] [🎥 영상] [📄 문서]
     ══════════════════════════════════════════════════════════════════════════ */
  var CAM = { mode: 'photo', mr: null, chunks: [], startedAt: 0, timer: 0, lastRec: null };

  function camEl() { return document.getElementById('ctCam'); }
  function camOpen() { try { return !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()); } catch (e) { return false; } }

  function ensureCamTabs() {
    var cam = camEl();
    if (!cam || cam.hidden) return;
    if (!camOpen()) return;
    var tabs = document.getElementById('rk817bCamTabs');
    if (!tabs) {
      tabs = document.createElement('div');
      tabs.id = 'rk817bCamTabs'; tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', '촬영 모드 — 사진 · 영상 · 문서');
      tabs.innerHTML =
        '<button type="button" class="rk817b-camtab is-on" role="tab" data-rk817b-cam="photo" aria-selected="true">📷 사진</button>'
        + '<button type="button" class="rk817b-camtab" role="tab" data-rk817b-cam="video" aria-selected="false">🎥 영상</button>'
        + '<button type="button" class="rk817b-camtab" role="tab" data-rk817b-cam="doc" aria-selected="false">📄 문서</button>';
      tabs.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk817b-cam]') : null;
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        camTabTap(b.getAttribute('data-rk817b-cam'));
      }, true);
    }
    if (tabs.parentNode !== cam) cam.appendChild(tabs);
    var rec = document.getElementById('rk817bRec');
    if (!rec) {
      rec = document.createElement('span'); rec.id = 'rk817bRec'; rec.hidden = true; rec.setAttribute('role', 'status'); rec.setAttribute('aria-live', 'polite');
      rec.innerHTML = '<i aria-hidden="true"></i><span id="rk817bRecTx">REC 00:00</span>';
    }
    if (rec.parentNode !== cam) cam.appendChild(rec);
    syncCamTabs();
  }

  function syncCamTabs() {
    var cam = camEl(); if (!cam) return;
    /* v858 — 문서 스캔 모드(rk839 data-rk839-doc=1) 동안에는 아래 탭도 «문서» 가 켜져 보이게 */
    var eff = CAM.mode;
    try { if (cam.getAttribute && cam.getAttribute('data-rk839-doc') === '1') eff = 'doc'; } catch (eM858) {}
    cam.setAttribute('data-rk817b-cam', eff);
    var list = document.querySelectorAll('#rk817bCamTabs [data-rk817b-cam]');
    Array.prototype.forEach.call(list, function (b) {
      var on = b.getAttribute('data-rk817b-cam') === eff;
      b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var rec = document.getElementById('rk817bRec');
    if (rec) rec.hidden = !CAM.mr;
    cam.classList.toggle('is-rec', !!CAM.mr);
    try {
      var lb = document.querySelector('#ctCamShutter .ct-shutter-lb');
      if (lb && !lb.__rk817bBase) lb.__rk817bBase = lb.textContent || '촬영';
      if (lb) lb.textContent = CAM.mr ? '정지' : (CAM.mode === 'video' ? '녹화' : (lb.__rk817bBase || '촬영'));
    } catch (e) {}
    log('CamState', { mode: CAM.mode, rec: !!CAM.mr, at: nowMs() });
  }

  function camTabTap(mode) {
    if (mode === 'doc') {
      /* 문서 탭 → 문서 스캔(자동인식 카메라) 화면으로 전환 */
      try { if (CAM.mr) stopRec(true); } catch (e0) {}
      try { if (window.__talkCam && window.__talkCam.close) window.__talkCam.close(); } catch (e1) {}
      var opened = false;
      try {
        if (window.__talk && typeof window.__talk.openTalkBundle === 'function') opened = !!window.__talk.openTalkBundle('docscan', 'note');
        else if (window.__talk && typeof window.__talk.openDocScanView === 'function') opened = !!window.__talk.openDocScanView('note');
      } catch (e2) {}
      /* 번들이 느리게 로드되면 열린 뒤 «문서» 탭으로 복귀할 수 있게 상태만 알려 둔다 */
      try { window.__rk817bDocOpenAt = nowMs(); } catch (e3) {}
      log('DocTab', { opened: opened, at: nowMs() });
      return opened;
    }
    if (mode === 'video' && CAM.mode === 'video') return true;
    if (CAM.mr) { try { stopRec(true); } catch (e3) {} }
    CAM.mode = (mode === 'video') ? 'video' : 'photo';
    syncCamTabs();
    camToast(CAM.mode === 'video' ? '영상 모드 — 셔터를 누르면 녹화를 시작해요 (한 번 더 누르면 정지·저장)' : '사진 모드 — 셔터를 누르면 사진을 찍어요');
    return true;
  }

  function pickMime() {
    try {
      var MR = window.MediaRecorder;
      if (!MR) return '';
      var cands = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'];
      for (var i = 0; i < cands.length; i++) { if (MR.isTypeSupported && MR.isTypeSupported(cands[i])) return cands[i]; }
    } catch (e) {}
    return '';
  }

  function recTick() {
    var t = Math.max(0, Math.round((nowMs() - CAM.startedAt) / 1000));
    var mm = Math.floor(t / 60), ss = t % 60;
    var tx = document.getElementById('rk817bRecTx'); if (tx) tx.textContent = 'REC ' + pad2(mm) + ':' + pad2(ss);
    var el = document.getElementById('rk817bRec'); if (el) el.setAttribute('data-sec', String(t));
  }

  function startRec() {
    var cam = window.__talkCam; if (!cam) return false;
    var st = null; try { st = cam.state && cam.state.stream; } catch (e0) {}
    if (!st) { camToast('카메라가 아직 준비 중이에요 · 잠시 뒤 다시 눌러 주세요'); return false; }
    if (!window.MediaRecorder) { camToast('이 브라우저는 영상 녹화를 지원하지 않아요'); return false; }
    try {
      var mime = pickMime();
      CAM.mr = mime ? new MediaRecorder(st, { mimeType: mime }) : new MediaRecorder(st);
      CAM.chunks = []; CAM.startedAt = nowMs();
      CAM.mr.ondataavailable = function (e) { if (e.data && e.data.size) CAM.chunks.push(e.data); };
      CAM.mr.onstop = function () { finishRec(); };
      CAM.mr.start(250);
      CAM.timer = setInterval(recTick, 250);
      recTick(); syncCamTabs();
      log('RecStart', { mime: mime || (CAM.mr.mimeType || ''), at: CAM.startedAt });
      return true;
    } catch (e1) {
      CAM.mr = null; CAM.chunks = [];
      camToast('녹화를 시작하지 못했어요 — 다시 시도해 주세요');
      syncCamTabs();
      return false;
    }
  }

  function stopRec(silent) {
    try { if (CAM.timer) { clearInterval(CAM.timer); CAM.timer = 0; } } catch (e0) {}
    try { if (CAM.mr && CAM.mr.state !== 'inactive') { CAM.mr.stop(); return true; } } catch (e1) {}
    CAM.mr = null; syncCamTabs();
    return false;
  }

  function finishRec() {
    try { if (CAM.timer) { clearInterval(CAM.timer); CAM.timer = 0; } } catch (e0) {}
    var ms = Math.max(0, nowMs() - CAM.startedAt);
    var chunks = CAM.chunks.slice(); var mime = (CAM.mr && CAM.mr.mimeType) || pickMime() || 'video/webm';
    CAM.mr = null; CAM.chunks = [];
    syncCamTabs();
    try {
      var blob = new Blob(chunks, { type: mime || 'video/webm' });
      var ext = /mp4/.test(mime) ? 'mp4' : 'webm';
      var d = new Date(), p = pad2;
      var name = '렉카연대_영상촬영_' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + '.' + ext;
      var url = URL.createObjectURL(blob);
      /* v899(#222911·#222922) — 녹화 정지 시 자동 <a download> 다운로드(크롬 배너) OFF.
         기본은 자체 보관함(IndexedDB · 영상)에 조용히 저장. 내려받기는 사용자가 보관함에서 [폰에 저장]을 누를 때만. */
      var vaultRec = null;
      try { if (window.__rk101 && typeof window.__rk101.addVideoBlob === 'function') vaultRec = window.__rk101.addVideoBlob('현장 영상 촬영', blob, ms, name); } catch (eV) {}
      CAM.lastRec = { ok: true, name: name, bytes: blob.size, ms: ms, mime: mime, url: url, at: nowMs(), vault: !!vaultRec, autoDownload: false };
      log('RecDone', CAM.lastRec);
      camToast((vaultRec ? '영상 저장 완료 · 자체 보관함에 저장했어요 · ' : '영상 저장 완료 · ') + (Math.round(ms / 100) / 10) + '초 (' + Math.max(1, Math.round(blob.size / 1024)) + 'KB)');
    } catch (e1) {
      CAM.lastRec = { ok: false, ms: ms, err: String(e1) };
      log('RecDone', CAM.lastRec);
      camToast('영상 저장에 실패했어요');
    }
  }

  /* 셔터 가로채기(캡처 단계) — 영상 모드에서만 녹화 시작/정지 */
  function camCaptureClick(e) {
    try {
      var t = e.target;
      if (!t || !t.closest) return;
      if (CAM.mode === 'video' && t.closest('#ctCamShutter')) {
        e.preventDefault(); e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        if (CAM.mr) stopRec(false); else startRec();
      }
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ①·② 사진 분석 화면 — «저장·전송» 바 정리 + 플로팅 토글 편입
     ══════════════════════════════════════════════════════════════════════════ */
  var SAVE_NAME = {
    orig: '원본만 저장',
    caption: '분석글 포함 저장',
    summary: '전체 요약 저장'
  };
  var SAVE_MODE_TO_SAVEAS = { orig: 'orig', caption: 'ana', summary: 'summary' };

  function ensureSaveBar() {
    var pa = document.getElementById('photoAr');
    if (!pa || pa.hidden) return;
    var bar = document.getElementById('rk817bSaveBar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'rk817bSaveBar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '저장 · 전송');
      bar.innerHTML =
        '<div class="rk817b-row" role="group" aria-label="저장 방식">'
        + '<span class="rk817b-lb">저장</span>'
        + '<button type="button" class="rk817b-sbtn" data-rk817b-save="orig" aria-label="원본만 저장 — 사진만 깨끗하게">원본만 저장</button>'
        + '<button type="button" class="rk817b-sbtn" data-rk817b-save="caption" aria-label="분석글 포함 저장 — 사진에 분석 글 합성">분석글 포함 저장</button>'
        + '<button type="button" class="rk817b-sbtn" data-rk817b-save="summary" aria-label="전체 요약 저장 — 사진에 전체 요약 자막 합성">전체 요약 저장</button>'
        + '</div>'
        + '<div class="rk817b-row" id="rk817bSendRow" role="group" aria-label="전송 · 공유">'
        + '<span class="rk817b-lb">전송</span>'
        + '<button type="button" class="rk817b-sbtn rk817b-share" data-rk817b-share="1" aria-label="지금 전송 방식으로 공유">공유</button>'
        + '</div>';
      bar.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        var sb = t.closest('[data-rk817b-save]');
        if (sb) {
          e.preventDefault(); e.stopPropagation();
          savePreset(sb.getAttribute('data-rk817b-save'), sb);
          return;
        }
        var sh = t.closest('[data-rk817b-share]');
        if (sh) {
          e.preventDefault(); e.stopPropagation();
          shareSend();
        }
      });
      pa.appendChild(bar);
    }
    /* rk816l 이 토글을 #photoAr 에 막 붙인 순간(같은 틱) 바로 «전송» 줄로 옮긴다 → 우상단 플로팅 0프레임 */
    if (!pa.__rk817bObs && window.MutationObserver) {
      try {
        pa.__rk817bObs = new MutationObserver(function () { if (!pa.__rk817bBusy) { pa.__rk817bBusy = 1; try { ensureSaveBar(); } finally { pa.__rk817bBusy = 0; } } });
        pa.__rk817bObs.observe(pa, { childList: true });
      } catch (eObs) {}
    }
    /* 기존 [자막 포함 전송][원본만 전송] 토글을 «전송» 줄로 편입 (플로팅 해제) */
    var tg = document.getElementById('rk816lSendToggle');
    var row = document.getElementById('rk817bSendRow');
    if (tg && row) {
      if (!tg.classList.contains('rk817b-inbar')) tg.classList.add('rk817b-inbar');
      if (tg.parentNode !== row) row.insertBefore(tg, row.querySelector('[data-rk817b-share]'));
    }
  }

  function savePreset(kind, btn) {
    var mode = SAVE_MODE_TO_SAVEAS[kind] || 'orig';
    var t = window.__talk;
    if (!t || typeof t.photoArSaveAs !== 'function') { try { window.__talkCam && window.__talkCam.addPhotoNote && null; } catch (e0) {} return false; }
    t.photoArSaveAs(mode);
    try {
      if (btn) { btn.classList.add('is-done'); setTimeout(function () { try { btn.classList.remove('is-done'); } catch (e0) {} }, 900); }
    } catch (e1) {}
    log('SavePreset', { kind: kind, mode: mode, at: nowMs() });
    return true;
  }

  function shareSend() {
    var sm = 'caption';
    try { sm = localStorage.getItem('rk816l_send_mode_v1') || 'caption'; } catch (e0) {}
    var mode = (sm === 'orig') ? 'orig' : 'summary';
    var t = window.__talk;
    if (t && typeof t.photoArShareAs === 'function') { t.photoArShareAs(mode); log('Share', { mode: mode, at: nowMs() }); return true; }
    return false;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     주기 동기화 (사진 분석 화면·카메라 화면이 열려 있을 때만)
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    try { ensureSaveBar(); } catch (e0) {}
    try {
      var wasOpen = CAM._wasOpen;
      var o = camOpen();
      if (o) ensureCamTabs();
      else if (wasOpen) { if (CAM.mr) stopRec(true); CAM.mode = 'photo'; CAM.mr = null; log('CamClosed', { at: nowMs() }); }
      CAM._wasOpen = o;
    } catch (e1) {}
  }

  function init() {
    try {
      var cam = camEl();
      if (cam) cam.addEventListener('click', camCaptureClick, true);
      else {
        var mo = new MutationObserver(function () { var c = camEl(); if (c && !c.__rk817bCap) { c.__rk817bCap = 1; c.addEventListener('click', camCaptureClick, true); } });
        if (document.body) mo.observe(document.body, { childList: true, subtree: true });
      }
    } catch (e1) {}
    tick();
    try { setInterval(tick, 150); } catch (e2) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.__rk817b = {
    camState: function () { return { mode: CAM.mode, rec: !!CAM.mr, ms: CAM.mr ? (nowMs() - CAM.startedAt) : 0, last: CAM.lastRec }; },
    camTab: camTabTap, startRec: startRec, stopRec: stopRec,
    savePreset: savePreset, shareSend: shareSend,
    ensure: tick
  };
})();
