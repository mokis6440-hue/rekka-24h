/* v816a — 21차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋/푸시 안 함)
   ① 톡방 입력칸 왼쪽 [사진(갤러리)] 버튼(<label for="chatGalleryInput">) →
      고른 사진(1장 또는 여러 장)을 기존 레키 «사진 판독» 파이프라인으로 연결
      (썸네일 미리보기 → analyzeShot 단건 / analyzeBundle 묶음)
   ② 도로 CCTV 모든 탭·버튼 터치 즉시 반응(.rk-act) — 터치 지연 300ms 없이
      pointerdown 순간 scale(.95) + 밝기/배경 하이라이트(:active 와 같은 모양)
*/
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }

  /* ── ① 갤러리 사진 → 레키 사진 판독 파이프라인 ───────────────────────── */
  var gi = $('chatGalleryInput');
  function readOne(f) {
    return new Promise(function (resolve) {
      try {
        var fr = new FileReader();
        fr.onload = function () { resolve(String(fr.result || '')); };
        fr.onerror = function () { resolve(''); };
        fr.readAsDataURL(f);
      } catch (e) { resolve(''); }
    });
  }
  function hideAttachSoon() {
    try {
      var row = $('attachRow'); if (row) row.hidden = true;
      var st = window.__talk && window.__talk.state; if (st) st.pendingImage = null;
    } catch (e0) {}
  }
  var NONIMG_MSG = 'PDF는 [내 정보 → 내 서류함]에서 올려 주세요. 톡방은 사진(JPG/PNG)을 지원해요.';
  function fileIsImage(f) {
    var t = String((f && f.type) || '').toLowerCase();
    if (t) return t.indexOf('image/') === 0;
    return /\.(png|jpe?g|webp|gif|bmp|heic|heif|avif)$/i.test(String((f && f.name) || ''));
  }
  function urlIsImage(u) {
    var s = String(u || '');
    if (/^data:image\//i.test(s)) return true;
    if (/^blob:/i.test(s)) return true;
    return false;
  }
  /* v943 (308번) — 비이미지(PDF 등) 첨부: 판독 API로 보내지 않고 깔끔한 한글 안내만 띄운다 */
  function showNonImageNotice() {
    try { window.__talkNonImageBlock = { msg: NONIMG_MSG, at: Date.now(), n: ((window.__talkNonImageBlock && window.__talkNonImageBlock.n) || 0) + 1 }; } catch (e0) {}
    try {
      var t = window.__talk;
      if (t && typeof t.addBubble === 'function') {
        var row = t.addBubble('sys', NONIMG_MSG);
        if (row && row.classList) row.classList.add('rk943-nonimg');
      } else if (typeof window.setToast === 'function') {
        window.setToast(NONIMG_MSG);
      }
    } catch (e1) {}
    return true;
  }
  function onGalleryChange() {
    if (!gi) return;
    var files = Array.prototype.slice.call(gi.files || []);
    if (!files.length) return;
    try { gi.value = ''; } catch (e) {}
    var imgs = files.filter(fileIsImage);
    if (!imgs.length) { showNonImageNotice(); return; }
    Promise.all(imgs.slice(0, 10).map(readOne)).then(function (urls) {
      urls = urls.filter(function (u) { return !!u; });
      if (!urls.length) return;
      /* 1) 썸네일 미리보기 — 입력칸 위 첨부 줄에 고른 사진이 바로 보인다 */
      try {
        var row = $('attachRow'), th = $('attachThumb');
        if (row && th) { th.src = urls[0]; row.hidden = false; }
        var st = window.__talk && window.__talk.state;
        if (st) st.pendingImage = urls[0];
      } catch (e1) {}
      /* 2) 기존 사진 판독 파이프라인(만능 카메라 · 앨범 선택과 같은 길) */
      var cam = window.__talkCam;
      if (cam && typeof cam.pickGallery === 'function') {
        try { cam.pickGallery(urls); } catch (e2) {}
      } else if (cam && typeof cam.analyzeShot === 'function') {
        try { cam.analyzeShot(urls[0], false); } catch (e3) {}
      }
      /* 3) 첨부 줄은 판독 말풍선(사진 썸네일)이 대신하므로 잠시 뒤 정리 */
      setTimeout(hideAttachSoon, 320);
      try { window.__talkGalleryPick = { n: urls.length, at: Date.now() }; } catch (e5) {}
    });
  }
  if (gi) gi.addEventListener('change', onGalleryChange);
  try {
    window.__talkGallery = {
      input: function () { return gi; },
      label: function () { return $('typeGalBtn'); },
      pick: function (urls) {
        var list = (urls || []).filter(Boolean);
        if (!list.length) return false;
        var imgsOnly = list.filter(urlIsImage);
        if (!imgsOnly.length) { showNonImageNotice(); return false; }
        list = imgsOnly;
        var row = $('attachRow'), th = $('attachThumb');
        if (row && th) { th.src = list[0]; row.hidden = false; }
        setTimeout(hideAttachSoon, 320);
        try { window.__talkGalleryPick = { n: list.length, at: Date.now() }; } catch (e0) {}
        if (window.__talkCam && typeof window.__talkCam.pickGallery === 'function') return window.__talkCam.pickGallery(list);
        return false;
      }
    };
  } catch (eG) {}

  /* ── ② 도로 CCTV 탭·버튼 즉시 터치 반응(.rk-act) ─────────────────────── */
  var ACT_SEL = [
    '#cctv-sheet .rk782-tb', '#cctv-sheet .rk782-x', '#cctv-sheet .cctv-tab',
    '#cctv-sheet .cctv-favadd', '#cctv-sheet .cctv-mvbtn', '#cctv-sheet #cctv-duotoggle button',
    '#cctv-sheet .cctv-q-btn', '#cctv-sheet .cctv-mic', '#cctv-sheet #rk814-cctvtools .rk814-tbtn',
    '#cctv-sheet #cctv-bnav .cnvb', '#cctv-sheet #rk815hTools .rk815h-tg',
    '#cctv-sheet .cctv-mapbox > .cctv-more', '#cctv-sheet .cctv-mapbox > .rk815f-rb .rk815f-rb-search',
    '#cctv-sheet .rk815h-nation', '#cctv-sheet .cctv-chip', '#cctv-sheet [data-ctab]',
    '#typeWrap > .tr-galbtn'
  ].join(',');
  function actTarget(t) {
    try { return (t && t.closest) ? t.closest(ACT_SEL) : null; } catch (e) { return null; }
  }
  var actNow = null, actOffTimer = 0;
  function actClear() {
    clearTimeout(actOffTimer);
    actOffTimer = setTimeout(function () {
      if (actNow) { try { actNow.classList.remove('rk-act'); } catch (e) {} actNow = null; }
    }, 120);
  }
  document.addEventListener('pointerdown', function (e) {
    var el = actTarget(e.target);
    if (!el) return;
    if (actNow && actNow !== el) { try { actNow.classList.remove('rk-act'); } catch (e0) {} }
    clearTimeout(actOffTimer);
    actNow = el;
    try { el.classList.add('rk-act'); } catch (e1) {}
    try { window.__talkAct815 = { sel: el.id || el.className || '', at: Date.now() }; } catch (e2) {}
    /* 파일 선택 창이 뜨면 pointerup 이 오지 않을 수 있어 안전 해제 타이머 */
    setTimeout(function () { if (actNow === el && el.classList.contains('rk-act')) { try { el.classList.remove('rk-act'); } catch (e3) {} } }, 900);
  }, true);
  document.addEventListener('pointerup', actClear, true);
  document.addEventListener('pointercancel', actClear, true);
  window.addEventListener('blur', actClear);
  try {
    window.__talkActState = function () { return actNow ? { id: actNow.id || '', cls: String(actNow.className || ''), has: actNow.classList.contains('rk-act') } : null; };
  } catch (eS) {}
})();
