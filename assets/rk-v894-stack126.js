/*! rk-v894-stack126.js — 3번(126번) 만능 카메라 → 레키톡 우상단 사진 스택 (로컬 미리보기 전용 · 커밋·푸시·배포 전)
   ───────────────────────────────────────────────────────────────────────────────
   · 만능 카메라(#ctCam)에서 사진을 찍고 «← 뒤로(닫기)» 또는 «톡방으로 연결» 을 누르면
     찍은 사진(경량 160px JPEG 썸네일)이 레키톡 대화방(#rk871Room) 우상단 사진 스택에 자동으로 쌓인다.
     (카메라 앨범 선택 · 대화방 [+] 사진 선택도 같은 스택으로 들어온다.)
   · #rk126Stack — 헤더 바로 아래 우상단, 최대 3겹 둥근 사각 카드 포갬 + 숫자 알약 배지(1~12).
     헤더(← · 레키 ● 온라인 · 📞 · 📁)와 입력줄을 가리지 않는다. 통화 단계(1·2)에서는 숨김.
   · 스택을 탭하면 #rk126Picker 유리 시트가 펼쳐져 사진을 고르고
     [이 사진으로 견적서] · [동의서 첨부] · [말풍선에 올리기] · [삭제] · [모두 비우기] 를 실행한다.
     · 견적서/동의서 = 말풍선 사진 카드 + 요청 문구를 입력칸에 채움 · 말풍선 = 사진 카드만 · 사용한 사진은 스택에서 소비
   · 닫기는 LIFO — 바깥 탭 / × / Esc / 하드웨어 뒤로가기(talk-mode rkStack 'rk126') 모두 시트만 닫고 대화방은 유지.
   · 저장은 localStorage(실패 시 sessionStorage) · 최대 12장 · 용량 초과 시 안전하게 오래된 것부터 정리(크래시 0).
   · 아는 것만 쓴다: v871 대화방 · v875 첨부 · talk-mode rkStack · __talkCam · __rk871 공개 API.
   검증 API: window.__rk126 = { version, state(), pushPhoto(), openPicker(), closePicker(), select(), act(),
             clearAll(), openBox(), closeBox(), flushCam(), toChat(), reset() }
   ─────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk126 && window.__rk126.version === '126') return;

  var VERSION = '126';
  var MAX = 12;
  var THUMB_DIM = 160;       /* 경량 썸네일 긴 변(px) */
  var THUMB_Q = 0.66;        /* JPEG 품질 */
  var KEY = 'rk126_stack_v1';
  var HIST_KEY = 'rk126';

  var S = {
    built: false, room: null, roomOpen: false,
    items: [], seq: 0, overlay: null, pickerOpen: false, boxOpen: false, selectedId: null,
    bubbles: {}, lastAct: null, bumpTimer: 0, toastTimer: 0,
    storageOk: '', bytes: 0, storageKey: KEY,
    cam: { open: false, shots: [], seen: {}, pushed: {}, seq: 0, scan: 0 },
    geom: { top: 66, right: 12 }
  };

  var stackEl, deckEl, laysEl, countEl, pickerEl, gridEl, pickN, pickX, estBtn, consentBtn, bubbleBtn, delBtn, clearBtn,
      boxEl, boxImg, boxCap, boxX;

  /* ── 아이콘 (미니멀 라인 SVG · 이모지 0) ─────────────────────────────────── */
  var IC = {
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.6l4.2 4.2L19 7.2"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7h15M9.5 7V4.8h5V7M6.8 7l.8 12.2a1.4 1.4 0 0 0 1.4 1.3h6a1.4 1.4 0 0 0 1.4-1.3L17.2 7M10 11v5.5M14 11v5.5"/></svg>',
    receipt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h12v17l-2.4-1.5-2.4 1.5-2.4-1.5L8.4 20.5 6 19V3.5z"/><path d="M9 8h6M9 11.5h6M9 15h3.6"/></svg>',
    consent: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2.4"/><path d="M9.2 4.2V3h5.6v1.2M8.8 11.2h6.4M8.8 15h3.6"/><path d="M14.4 16.2l1.7 1.7 3.1-3.3"/></svg>',
    bubble: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 6.2A2.2 2.2 0 0 1 6.7 4h10.6a2.2 2.2 0 0 1 2.2 2.2v8.4a2.2 2.2 0 0 1-2.2 2.2H10l-4.2 3.2a.6.6 0 0 1-.9-.5v-2.7H6.7a2.2 2.2 0 0 1-2.2-2.2V6.2z"/><path d="M8.2 8.8h7.6M8.2 12.2h4.8"/></svg>',
    photo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="14" rx="2.4"/><circle cx="8.8" cy="10" r="1.6"/><path d="M4.5 16.6l4.4-4.1 3 2.7 2.6-2.3 4.9 4.3"/></svg>',
    stack: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="7.5" y="3.5" width="13" height="13" rx="2.6"/><path d="M16.5 20.5h-9a3.5 3.5 0 0 1-3.5-3.5v-9"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 6.2A2.2 2.2 0 0 1 6.7 4h10.6a2.2 2.2 0 0 1 2.2 2.2v8.4a2.2 2.2 0 0 1-2.2 2.2H10l-4.2 3.2a.6.6 0 0 1-.9-.5v-2.7H6.7a2.2 2.2 0 0 1-2.2-2.2V6.2z"/></svg>',
    clear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 7h15M9.5 7V4.8h5V7M6.8 7l.8 12.2a1.4 1.4 0 0 0 1.4 1.3h6a1.4 1.4 0 0 0 1.4-1.3L17.2 7M10 11v5.5M14 11v5.5"/></svg>',
    reply: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 7.2 4.8 11.9l4.7 4.7"/><path d="M5.2 11.9h8.3a5.6 5.6 0 0 1 5.6 5.6v.8"/></svg>'
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function timeLabel(ts) {
    var d = new Date(ts || now()), h = d.getHours(), m = d.getMinutes();
    var ap = h < 12 ? '오전' : '오후', hh = h % 12; if (hh === 0) hh = 12;
    return ap + ' ' + hh + ':' + pad2(m);
  }
  function hhmm(ts) {
    var d = new Date(ts || now());
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function shortLabel(lb) {
    lb = String(lb || '사진');
    return lb === '갤러리' ? '갤' : lb;
  }
  function findItem(pid) {
    for (var i = 0; i < S.items.length; i++) if (S.items[i].id === pid) return S.items[i];
    return null;
  }
  function selectedItem() { return S.selectedId ? findItem(S.selectedId) : null; }
  function roomRef() { return id('rk871Room'); }

  /* ══════════════════════════════════════════════════════════════════════════
     저장 / 불러오기 (경량 썸네일 dataURL · 최대 12장 · 용량 초과 안전)
     ══════════════════════════════════════════════════════════════════════════ */
  function validItem(it) {
    return !!(it && typeof it.id === 'string' && it.id && typeof it.thumb === 'string' && it.thumb.indexOf('data:image') === 0);
  }
  function load() {
    var raw = '';
    try { raw = localStorage.getItem(KEY) || ''; } catch (e) {}
    if (!raw) { try { raw = sessionStorage.getItem(KEY) || ''; } catch (e2) {} }
    if (!raw) return;
    try {
      var arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        S.items = arr.filter(validItem).slice(-MAX).map(function (it) {
          return {
            id: it.id, thumb: it.thumb, ts: Number(it.ts) || now(),
            label: String(it.label || '사진'), type: String(it.type || 'photo')
          };
        });
      }
    } catch (e3) { S.items = []; }
  }
  function save() {
    var raw = '[]';
    try { raw = JSON.stringify(S.items); } catch (e) { raw = '[]'; }
    S.bytes = raw.length;
    var ok = false;
    try { localStorage.setItem(KEY, raw); S.storageOk = 'local'; S.storageKey = KEY; ok = true; } catch (e1) {}
    if (!ok) { try { sessionStorage.setItem(KEY, raw); S.storageOk = 'session'; S.storageKey = KEY; ok = true; } catch (e2) {} }
    if (!ok) {
      /* 용량 초과 안전망 — 오래된 것부터 줄여 재시도, 끝내 실패해도 크래시 없음 */
      while (!ok && S.items.length > 1) {
        try { S.items.splice(0, Math.max(1, Math.floor(S.items.length / 2))); } catch (e3) { break; }
        try { localStorage.setItem(KEY, JSON.stringify(S.items)); S.storageOk = 'local-trim'; ok = true; } catch (e4) {}
      }
      if (!ok) { try { localStorage.removeItem(KEY); } catch (e5) {} S.storageOk = 'none'; }
    }
    return ok;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     경량 썸네일(dataURL) 만들기
     ══════════════════════════════════════════════════════════════════════════ */
  function makeThumb(dataUrl, cb) {
    if (!dataUrl || typeof dataUrl !== 'string') { cb(''); return; }
    try {
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width || 0, h = img.naturalHeight || img.height || 0;
          if (!w || !h) { cb(dataUrl); return; }
          var sc = Math.min(1, THUMB_DIM / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * sc)), ch = Math.max(1, Math.round(h * sc));
          var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
          var g = cv.getContext('2d');
          g.drawImage(img, 0, 0, cw, ch);
          var out = cv.toDataURL('image/jpeg', THUMB_Q);
          cb(out && out.indexOf('data:image') === 0 ? out : dataUrl);
        } catch (e) { cb(dataUrl); }
      };
      img.onerror = function () { cb(dataUrl); };
      img.src = dataUrl;
    } catch (e0) { cb(dataUrl); }
  }
  function fileToDataUrl(file) {
    return new Promise(function (resolve) {
      try {
        var fr = new FileReader();
        fr.onload = function () { resolve(String(fr.result || '')); };
        fr.onerror = function () { resolve(''); };
        fr.readAsDataURL(file);
      } catch (e) { resolve(''); }
    });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     스택 적재 (순서 보장 체인)
     ══════════════════════════════════════════════════════════════════════════ */
  var pushChain = Promise.resolve();
  function enqueuePush(dataUrl, opts) {
    var p = pushChain.then(function () { return pushPhotoNow(dataUrl, opts); });
    pushChain = p.then(function () {}, function () {});
    return p;
  }
  function pushPhotoNow(dataUrl, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      if (!dataUrl || typeof dataUrl !== 'string' || dataUrl.length < 32) { resolve(null); return; }
      var pid = String(opts.id || ('p' + now().toString(36) + (++S.seq)));
      var exist = findItem(pid);
      if (exist) { resolve(exist); return; }
      makeThumb(dataUrl, function (thumb) {
        if (!thumb) { resolve(null); return; }
        var entry = {
          id: pid, thumb: thumb, ts: Number(opts.ts) || now(),
          label: String(opts.label || '사진'), type: String(opts.type || 'photo')
        };
        S.items.push(entry);
        var dropped = 0;
        while (S.items.length > MAX) { S.items.shift(); dropped++; }
        save();
        if (!S.selectedId || !findItem(S.selectedId)) S.selectedId = entry.id;
        renderStack(true);
        if (S.pickerOpen) renderPicker();
        S.lastAct = { type: 'push', id: pid, label: entry.label, n: S.items.length, dropped: dropped, at: now() };
        resolve(entry);
      });
    });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     스택 렌더 (최대 3겹 포갬 + 숫자 배지)
     ══════════════════════════════════════════════════════════════════════════ */
  function renderStack(bump) {
    if (!stackEl || !laysEl) return;
    var n = S.items.length;
    stackEl.setAttribute('data-n', String(n));
    if (n === 0) {
      if (countEl) { countEl.textContent = '0'; countEl.hidden = true; }
      laysEl.innerHTML = '';
      stackEl.hidden = true;
      if (deckEl) { deckEl.setAttribute('aria-label', '사진 스택 비어 있음'); deckEl.setAttribute('aria-expanded', 'false'); }
      return;
    }
    stackEl.hidden = false;
    var count = Math.min(n, 3);
    var html = '';
    for (var d = 0; d < count; d++) {          /* d=0 = 맨 앞 = 가장 최근 */
      var it = S.items[n - 1 - d];
      var cls = d === 0 ? 'is-front' : ('l' + (d + 1));
      html += '<span class="rk126-lay ' + cls + '" data-id="' + esc(it.id) + '"><img src="' + it.thumb + '" alt="" draggable="false"></span>';
    }
    /* 먼저 뒤(a3) → 앞(a1) 순으로 그려야 DOM/장식 순서가 자연스럽다 */
    laysEl.innerHTML = '';
    var tmp = document.createElement('div');
    tmp.innerHTML = html;
    for (var k = tmp.children.length - 1; k >= 0; k--) laysEl.appendChild(tmp.children[k]);
    if (countEl) { countEl.textContent = String(n); countEl.hidden = false; }
    if (deckEl) {
      deckEl.setAttribute('aria-label', '사진 스택 ' + n + '장 — 탭하면 펼치기');
      deckEl.setAttribute('aria-expanded', S.pickerOpen ? 'true' : 'false');
      if (bump) {
        deckEl.classList.remove('is-bump');
        try { void deckEl.offsetWidth; } catch (e) {}
        deckEl.classList.add('is-bump');
        clearTimeout(S.bumpTimer);
        S.bumpTimer = setTimeout(function () { try { deckEl.classList.remove('is-bump'); } catch (e2) {} }, 420);
      }
    }
    layout();
  }

  /* ══════════════════════════════════════════════════════════════════════════
     펼침 시트 렌더
     ══════════════════════════════════════════════════════════════════════════ */
  function renderPicker() {
    if (!pickerEl || !gridEl) return;
    var n = S.items.length;
    if (!n) { if (S.pickerOpen) closeOverlay(false); return; }
    if (!S.selectedId || !findItem(S.selectedId)) S.selectedId = S.items[n - 1].id;
    if (pickN) pickN.textContent = n + '장';
    var html = '';
    for (var i = n - 1; i >= 0; i--) {          /* 최신 사진이 왼쪽 위 */
      var it = S.items[i];
      var on = it.id === S.selectedId;
      html += '<button type="button" class="rk126-item' + (on ? ' is-sel' : '') + '" data-id="' + esc(it.id) + '" role="option" aria-selected="' + (on ? 'true' : 'false') + '" aria-label="' + esc((it.label || '사진') + ' · ' + timeLabel(it.ts)) + '">' +
        '<img src="' + it.thumb + '" alt="" draggable="false">' +
        '<span class="rk126-item-t">' + esc(shortLabel(it.label)) + ' ' + esc(hhmm(it.ts)) + '</span>' +
        '<span class="rk126-chk">' + IC.check + '</span>' +
        '</button>';
    }
    gridEl.innerHTML = html;
    var sel = !!selectedItem();
    [estBtn, consentBtn, bubbleBtn, delBtn].forEach(function (b) { if (b) b.disabled = !sel; });
  }

  function select(idv) {
    if (!findItem(idv)) return false;
    S.selectedId = idv;
    if (gridEl) {
      var nodes = gridEl.querySelectorAll('.rk126-item');
      for (var i = 0; i < nodes.length; i++) {
        var on = nodes[i].getAttribute('data-id') === idv;
        nodes[i].classList.toggle('is-sel', on);
        nodes[i].setAttribute('aria-selected', on ? 'true' : 'false');
      }
    }
    S.lastAct = { type: 'select', id: idv, at: now() };
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     LIFO 히스토리 (talk-mode rkStack 'rk126' 1겹) — 뒤로가기 = 시트만 닫기
     ══════════════════════════════════════════════════════════════════════════ */
  function rkSt() { try { return (window.__talk && window.__talk.rkStack) || null; } catch (e) { return null; } }
  function histPush() {
    try {
      var st = rkSt();
      if (!Array.isArray(st)) return;
      for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === HIST_KEY) return;
      st.push({ key: HIST_KEY, closeFn: function () { closeOverlay(true); } });
      try { history.pushState({ rkTalk: 1, d: st.length, k: HIST_KEY }, '', location.href); } catch (e0) {}
    } catch (e) {}
  }
  function histRemove(fromPop) {
    try {
      var st = rkSt();
      if (!Array.isArray(st)) return;
      var idx = -1;
      for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === HIST_KEY) idx = i;
      if (idx < 0) return;
      var wasTop = idx === st.length - 1;
      st.splice(idx, 1);
      if (!fromPop && wasTop) { try { history.back(); } catch (e0) {} }
    } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     열기 / 닫기
     ══════════════════════════════════════════════════════════════════════════ */
  function openPicker() {
    if (!pickerEl || !S.items.length) return false;
    if (!S.overlay) histPush();
    S.overlay = 'picker'; S.pickerOpen = true; S.boxOpen = false;
    if (boxEl) boxEl.hidden = true;
    pickerEl.hidden = false;
    S.selectedId = S.items[S.items.length - 1].id;
    renderPicker();
    layout();
    if (deckEl) { deckEl.setAttribute('aria-expanded', 'true'); deckEl.classList.add('is-open'); }
    S.lastAct = { type: 'picker-open', n: S.items.length, at: now() };
    return true;
  }
  function openBox(pid) {
    var it = S.bubbles[pid] || findItem(pid);
    if (!boxEl || !it) return false;
    if (!S.overlay) histPush();
    S.overlay = 'box'; S.boxOpen = true; S.pickerOpen = false;
    if (pickerEl) pickerEl.hidden = true;
    if (boxImg) boxImg.src = it.thumb;
    if (boxCap) boxCap.textContent = (it.label || '사진') + ' · ' + timeLabel(it.ts) + ' · 탭해서 닫기';
    boxEl.hidden = false;
    if (deckEl) deckEl.setAttribute('aria-expanded', 'false');
    S.lastAct = { type: 'box-open', id: pid, at: now() };
    return true;
  }
  function closeOverlay(fromPop) {
    if (!S.overlay) return false;
    var was = S.overlay;
    S.overlay = null; S.pickerOpen = false; S.boxOpen = false;
    if (pickerEl) pickerEl.hidden = true;
    if (boxEl) boxEl.hidden = true;
    if (deckEl) { deckEl.setAttribute('aria-expanded', 'false'); deckEl.classList.remove('is-open'); }
    histRemove(!!fromPop);
    S.lastAct = { type: 'overlay-close', was: was, fromPop: !!fromPop, at: now() };
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     사용 / 삭제 / 비우기
     ══════════════════════════════════════════════════════════════════════════ */
  function consumeItem(pid) {
    for (var i = 0; i < S.items.length; i++) {
      if (S.items[i].id === pid) {
        var it = S.items[i];
        S.items.splice(i, 1);
        if (S.selectedId === pid) S.selectedId = S.items.length ? S.items[S.items.length - 1].id : null;
        save();
        renderStack(false);
        if (!S.items.length) closeOverlay(false);
        else if (S.pickerOpen) renderPicker();
        return it;
      }
    }
    return null;
  }
  function removeItem(pid) {
    var it = consumeItem(pid);
    if (!it) return false;
    S.lastAct = { type: 'remove', id: pid, n: S.items.length, at: now() };
    if (!S.items.length) toast('사진 스택을 비웠어요');
    else if (!S.overlay) toast('사진 1장을 지웠어요');
    return true;
  }
  function clearAll() {
    var n = S.items.length;
    if (!n) return false;
    S.items = []; S.selectedId = null;
    save();
    closeOverlay(false);
    renderStack(false);
    toast('사진 스택을 모두 비웠어요');
    S.lastAct = { type: 'clear', n: n, at: now() };
    return true;
  }
  function runAction(act) {
    var it = selectedItem();
    if (!it) return false;
    if (act === 'est') {
      consumeItem(it.id);
      insertBubble(it, { tag: '견적서', prefill: '이 사진으로 견적서 산출해줘' });
      if (S.overlay) closeOverlay(false);
      toast('견적서용 사진을 말풍선에 올렸어요');
      return true;
    }
    if (act === 'consent') {
      consumeItem(it.id);
      insertBubble(it, { tag: '동의서 첨부', prefill: '이 사진을 구난동의서에 첨부해줘' });
      if (S.overlay) closeOverlay(false);
      toast('동의서 첨부 사진을 말풍선에 올렸어요');
      return true;
    }
    if (act === 'bubble') {
      consumeItem(it.id);
      insertBubble(it, { tag: '사진' });
      if (S.overlay) closeOverlay(false);
      toast('사진을 말풍선에 올렸어요');
      return true;
    }
    if (act === 'del') return removeItem(it.id);
    return false;
  }

  function insertBubble(entry, opts) {
    opts = opts || {};
    var b = id('rk871Bubbles');
    if (!b) return null;
    var tag = opts.tag || '사진';
    var ts = now();
    S.bubbles[entry.id] = entry;
    var row = document.createElement('div');
    row.className = 'rk871-row user rk126-bubrow';
    row.setAttribute('data-id', 'p_' + entry.id);
    row.setAttribute('data-role', 'user');
    row.setAttribute('data-text', tag + ' 사진');
    row.setAttribute('data-rk126', entry.id);
    row.innerHTML =
      '<div class="rk871-bwrap"><div class="rk871-line">' +
        '<button type="button" class="rk126-card" data-rk126-card="' + esc(entry.id) + '" aria-label="' + esc(tag + ' 사진 — 탭하면 크게 보기') + '">' +
          '<img class="rk126-card-img" src="' + entry.thumb + '" alt="' + esc(tag) + ' 사진" draggable="false">' +
          '<span class="rk126-card-ft">' + IC.photo + '<b>' + esc(tag) + '</b><em>' + esc(timeLabel(ts)) + '</em></span>' +
        '</button>' +
        '<span class="rk871-time">' + esc(timeLabel(ts)) + '</span>' +
      '</div><div class="rk871-reacts"></div></div>' +
      '<span class="rk871-swipeico" aria-hidden="true">' + IC.reply + '</span>';
    b.appendChild(row);
    try { b.scrollTop = b.scrollHeight; } catch (e0) {}
    if (opts.prefill) {
      var ta = id('rk871Ta');
      if (ta) {
        ta.value = opts.prefill;
        try { ta.dispatchEvent(new Event('input', { bubbles: true })); } catch (e2) {}
      }
    }
    S.lastAct = { type: 'bubble', id: entry.id, tag: tag, prefill: opts.prefill || '', at: now() };
    return row;
  }

  function toast(msg) {
    var t = id('rk871Toast');
    if (t) {
      t.textContent = msg;
      t.classList.add('is-on');
      clearTimeout(S.toastTimer);
      S.toastTimer = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e) {} }, 2200);
    }
    S.lastToast = msg;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     레이아웃 — 헤더 바로 아래 우상단 (겹침 0)
     ══════════════════════════════════════════════════════════════════════════ */
  function layout() {
    var r = roomRef(); if (!r) return;
    var rr = r.getBoundingClientRect();
    var top = id('rk871Top');
    var tr = top ? top.getBoundingClientRect() : null;
    var topPx = tr ? Math.round(tr.bottom - rr.top + 8) : 66;
    var rightPx = tr ? Math.round(rr.right - tr.right + 4) : 12;
    S.geom.top = topPx; S.geom.right = rightPx;
    if (stackEl) {
      stackEl.style.top = topPx + 'px';
      stackEl.style.right = rightPx + 'px';
    }
    if (S.pickerOpen && pickerEl && stackEl) {
      var sb = stackEl.getBoundingClientRect();
      pickerEl.style.top = Math.round(sb.bottom - rr.top + 8) + 'px';
      pickerEl.style.right = rightPx + 'px';
    }
    layoutCamPill();
  }

  /* ══════════════════════════════════════════════════════════════════════════
     만능 카메라 훅 — 촬영 스냅샷 → 뒤로(닫기) 자동 적재 · «톡방으로 연결»
     ══════════════════════════════════════════════════════════════════════════ */
  function camPillBuild() {
    var frame = id('ctCamFrame');
    if (!frame || id('rk126ToChat')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'rk126ToChat'; b.hidden = true;
    b.setAttribute('aria-label', '톡방으로 연결 — 찍은 사진을 레키톡 우상단 스택에 쌓고 대화방 열기');
    b.innerHTML = IC.chat + '<span>톡방으로 연결</span>';
    b.addEventListener('pointerdown', function (e) { try { e.stopPropagation(); } catch (e0) {} });
    b.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      toChat();
    });
    frame.appendChild(b);
  }
  function camPillShow() {
    var b = id('rk126ToChat'), camEl = id('ctCam');
    if (!b || !camEl) return false;
    var show = !camEl.hidden && camEl.getAttribute('data-mode') === 'full' && S.cam.shots.length > 0;
    b.hidden = !show;
    return show;
  }
  function layoutCamPill() {
    var b = id('rk126ToChat'), frame = id('ctCamFrame');
    if (!b || !frame) return;
    if (!camPillShow()) return;
    var fr = frame.getBoundingClientRect();
    var strip = id('ctShotStrip');
    var anchorEl = (strip && !strip.hidden) ? strip : (id('ctCamBot') || null);
    if (!anchorEl) { b.hidden = true; return; }
    var ar = anchorEl.getBoundingClientRect();
    var w = b.offsetWidth || 126, h = b.offsetHeight || 36;
    var topPx = Math.round(ar.top - fr.top - h - 8);
    var leftPx = Math.round(ar.right - fr.left - w - 8);
    if (topPx < 8) topPx = 8;
    b.style.top = topPx + 'px';
    b.style.left = Math.max(8, leftPx) + 'px';
    b.style.right = 'auto';
  }
  function camPillSoon() {
    try { requestAnimationFrame(function () { layoutCamPill(); }); } catch (e) { layoutCamPill(); }
    setTimeout(layoutCamPill, 60);
  }

  function scanCam() {
    var camEl = id('ctCam');
    camPillBuild();
    if (!camEl) return;
    S.cam.scan++;
    var open = !camEl.hidden;
    if (open !== S.cam.open) {
      if (open) {
        /* 새 카메라 세션 시작 */
        S.cam.open = true;
        S.cam.shots = []; S.cam.seen = {}; S.cam.pushed = {};
      } else {
        /* 카메라 닫힘(← 뒤로 · 닫기 · Esc · PiP × · 절전) → 찍은 사진 자동 적재 */
        S.cam.open = false;
        flushCam();
      }
    }
    if (open) {
      try {
        var api = window.__talkCam;
        var shots = (api && typeof api.getShots === 'function') ? (api.getShots() || []) : [];
        for (var i = 0; i < shots.length; i++) {
          var sh = shots[i];
          if (!sh || !sh.dataUrl) continue;
          var sid = String(sh.id || ('c' + (sh.at || now()) + '_' + i));
          if (S.cam.seen[sid]) continue;
          S.cam.seen[sid] = 1;
          S.cam.shots.push({ id: sid, dataUrl: sh.dataUrl, at: sh.at || now(), type: 'camera', label: '촬영' });
        }
      } catch (e0) {}
    }
    camPillSoon();
  }
  function flushCam() {
    var list = S.cam.shots.slice();
    for (var i = 0; i < list.length; i++) {
      var sh = list[i];
      if (!sh || !sh.dataUrl || S.cam.pushed[sh.id]) continue;
      S.cam.pushed[sh.id] = 1;
      enqueuePush(sh.dataUrl, { id: sh.id, label: sh.label || '촬영', type: sh.type || 'camera', ts: sh.at || now() });
    }
    camPillSoon();
  }
  function toChat() {
    flushCam();
    try { if (window.__talkCam && window.__talkCam.close) window.__talkCam.close(); } catch (e0) {}
    try { if (window.__rk871 && window.__rk871.open) window.__rk871.open(); } catch (e1) {}
    setTimeout(function () {
      layout(); renderStack(false);
      toast('사진을 레키톡 우상단 스택에 쌓았어요');
    }, 140);
    S.lastAct = { type: 'to-chat', camShots: S.cam.shots.length, at: now() };
  }

  /* 카메라 앨범(파일 선택) · 대화방 [+] 사진 선택 훅 */
  function ingestCamFile(f) {
    fileToDataUrl(f).then(function (u) {
      if (!u) return;
      var gid = 'g' + now().toString(36) + (++S.cam.seq);
      var sh = { id: gid, dataUrl: u, at: now(), type: 'gallery', label: '갤러리' };
      if (S.cam.open) {
        S.cam.shots.push(sh);
        camPillSoon();
      } else {
        S.cam.pushed[gid] = 1;
        enqueuePush(u, { id: gid, label: '갤러리', type: 'gallery', ts: sh.at });
      }
    });
  }
  function ingestChatFile(f, kind) {
    fileToDataUrl(f).then(function (u) {
      if (!u) return;
      enqueuePush(u, { label: kind === 'camera' ? '촬영' : '갤러리', type: kind === 'camera' ? 'camera' : 'gallery' });
    });
  }
  function isImageFile(f) {
    var ty = String(f && f.type || ''), nm = String(f && f.name || '');
    return /^image\//i.test(ty) || /\.(jpe?g|png|webp|gif|heic|bmp)$/i.test(nm);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     대화방(#rk871Room) 부착
     ══════════════════════════════════════════════════════════════════════════ */
  function enhanceRoom(r) {
    if (!r) return;
    S.room = r;

    if (!id('rk126Stack')) {
      var wrap = document.createElement('div');
      wrap.innerHTML =
        '<div id="rk126Stack" data-n="0" hidden>' +
          '<button type="button" id="rk126Deck" aria-expanded="false" aria-controls="rk126Picker" aria-label="사진 스택 — 탭하면 펼치기">' +
            '<span class="rk126-lays" id="rk126Lays"></span>' +
            '<span class="rk126-count" id="rk126Count" hidden>0</span>' +
          '</button>' +
        '</div>';
      stackEl = wrap.firstChild;
      r.appendChild(stackEl);
    }
    if (!id('rk126Picker')) {
      var pw = document.createElement('div');
      pw.innerHTML =
        '<div id="rk126Picker" role="dialog" aria-label="사진 스택 펼치기 — 사진을 고르고 사용하거나 지우기" hidden>' +
          '<div class="rk126-pk-hd">' +
            '<span class="rk126-hd-ic">' + IC.stack + '</span><b>사진 스택</b><span class="rk126-pk-n" id="rk126PickN">0장</span>' +
            '<button type="button" class="rk126-pk-x" id="rk126PickX" aria-label="사진 스택 닫기">' + IC.x + '</button>' +
          '</div>' +
          '<div class="rk126-grid" id="rk126Grid" role="listbox" aria-label="스택 사진 고르기"></div>' +
          '<div class="rk126-acts">' +
            '<button type="button" class="rk126-act is-est" id="rk126ActEst" data-act="est">' + IC.receipt + '<span>이 사진으로 견적서</span></button>' +
            '<button type="button" class="rk126-act is-consent" id="rk126ActConsent" data-act="consent">' + IC.consent + '<span>동의서 첨부</span></button>' +
            '<button type="button" class="rk126-act is-bubble" id="rk126ActBubble" data-act="bubble">' + IC.bubble + '<span>말풍선에 올리기</span></button>' +
            '<button type="button" class="rk126-act is-del" id="rk126ActDel" data-act="del">' + IC.trash + '<span>삭제</span></button>' +
          '</div>' +
          '<div class="rk126-pk-ft">' +
            '<span class="rk126-pk-hint">탭해서 고르고, 쓰고 싶은 곳에 바로</span>' +
            '<button type="button" class="rk126-clear" id="rk126Clear">' + IC.clear + '<span>모두 비우기</span></button>' +
          '</div>' +
        '</div>';
      pickerEl = pw.firstChild;
      r.appendChild(pickerEl);
    }
    if (!id('rk126Box')) {
      var bw = document.createElement('div');
      bw.innerHTML =
        '<div id="rk126Box" role="dialog" aria-modal="true" aria-label="사진 크게 보기" hidden>' +
          '<button type="button" class="rk126-box-x" id="rk126BoxX" aria-label="크게 보기 닫기">' + IC.x + '</button>' +
          '<img class="rk126-box-img" id="rk126BoxImg" alt="사진 크게 보기">' +
          '<div class="rk126-box-cap" id="rk126BoxCap"></div>' +
        '</div>';
      boxEl = bw.firstChild;
      r.appendChild(boxEl);
    }

    stackEl = id('rk126Stack'); deckEl = id('rk126Deck'); laysEl = id('rk126Lays'); countEl = id('rk126Count');
    pickerEl = id('rk126Picker'); gridEl = id('rk126Grid'); pickN = id('rk126PickN');
    estBtn = id('rk126ActEst'); consentBtn = id('rk126ActConsent'); bubbleBtn = id('rk126ActBubble'); delBtn = id('rk126ActDel');
    clearBtn = id('rk126Clear');
    boxEl = id('rk126Box'); boxImg = id('rk126BoxImg'); boxCap = id('rk126BoxCap'); boxX = id('rk126BoxX');

    if (!deckEl.__rk126Bound) {
      deckEl.__rk126Bound = 1;
      deckEl.addEventListener('click', function (e) {
        try { e.preventDefault(); } catch (e0) {}
        if (S.pickerOpen) closeOverlay(false);
        else openPicker();
      });
    }
    if (!pickerEl.__rk126Bound) {
      pickerEl.__rk126Bound = 1;
      pickerEl.addEventListener('click', function (e) {
        var t = e.target;
        if (!t || !t.closest) return;
        if (t.closest('#rk126PickX')) { e.preventDefault(); closeOverlay(false); return; }
        if (t.closest('#rk126Clear')) { e.preventDefault(); clearAll(); return; }
        var act = t.closest('[data-act]');
        if (act) { e.preventDefault(); runAction(act.getAttribute('data-act')); return; }
        var it = t.closest('.rk126-item');
        if (it) { e.preventDefault(); select(it.getAttribute('data-id')); return; }
      });
    }
    if (!boxEl.__rk126Bound) {
      boxEl.__rk126Bound = 1;
      boxEl.addEventListener('click', function (e) {
        var t = e.target;
        if (!t) return;
        if (t === boxEl || (t.closest && (t.closest('#rk126BoxX') || t.closest('.rk126-box-img') || t.closest('.rk126-box-cap')))) {
          e.preventDefault(); closeOverlay(false);
        }
      });
    }
    var bubbles = id('rk871Bubbles');
    if (bubbles && !bubbles.__rk126Bound) {
      bubbles.__rk126Bound = 1;
      bubbles.addEventListener('click', function (e) {
        var c = e.target && e.target.closest ? e.target.closest('[data-rk126-card]') : null;
        if (!c) return;
        e.preventDefault();
        openBox(c.getAttribute('data-rk126-card'));
      });
    }

    /* v900 — 새로고침 뒤 복원된 말풍선 사진 카드도 다시 «크게 보기» 가능하게 등록 */
    try {
      var rc = document.querySelectorAll('#rk871Bubbles .rk126-card[data-rk126-card]');
      for (var ci = 0; ci < rc.length; ci++) {
        var rpid = rc[ci].getAttribute('data-rk126-card');
        if (!rpid || S.bubbles[rpid]) continue;
        var rim = rc[ci].querySelector('img');
        if (!rim || !rim.src) continue;
        S.bubbles[rpid] = { id: rpid, thumb: rim.src, ts: now(), label: '사진', type: 'photo' };
      }
    } catch (eRh) {}

    S.built = true;
    renderStack(false);
    layout();
  }

  /* ══════════════════════════════════════════════════════════════════════════
     훅 · 옵저버 · 시작
     ══════════════════════════════════════════════════════════════════════════ */
  function hookRoom(r) {
    if (!r) return;
    if (!id('rk126Stack') || S.room !== r) enhanceRoom(r);
    if (!r.__rk126Obs) {
      r.__rk126Obs = 1;
      try {
        new MutationObserver(function () {
          if (r.hidden) {
            if (S.roomOpen) { S.roomOpen = false; if (S.overlay) closeOverlay(false); }
          } else if (!S.roomOpen) {
            S.roomOpen = true; layout();
          }
          if (r.getAttribute('data-stage') !== '3' && S.overlay) closeOverlay(false);
        }).observe(r, { attributes: true, attributeFilter: ['hidden', 'data-stage'] });
      } catch (e) {}
    }
    var open = !r.hidden;
    if (open !== S.roomOpen) {
      S.roomOpen = open;
      if (open) { layout(); setTimeout(layout, 60); }
      else if (S.overlay) closeOverlay(false);
    }
  }
  function observeCam() {
    var camEl = id('ctCam');
    if (camEl && !camEl.__rk126Obs) {
      camEl.__rk126Obs = 1;
      try {
        new MutationObserver(function () { scanCam(); })
          .observe(camEl, { attributes: true, attributeFilter: ['hidden', 'data-shots', 'data-mode', 'data-shot'] });
      } catch (e) {}
    }
    var stripEl = id('ctShotStrip');
    if (stripEl && !stripEl.__rk126Obs) {
      stripEl.__rk126Obs = 1;
      try {
        new MutationObserver(function () { layoutCamPill(); })
          .observe(stripEl, { attributes: true, attributeFilter: ['hidden'], childList: true });
      } catch (e) {}
    }
  }
  function hook() {
    hookRoom(roomRef());
    observeCam();
    scanCam();
  }

  function init() {
    load();
    try {
      new MutationObserver(function () { hookRoom(roomRef()); observeCam(); })
        .observe(document.body, { childList: true });
    } catch (e0) {}
    window.addEventListener('resize', function () { layout(); });
    try { if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { layout(); }); } catch (e1) {}

    /* 바깥 탭 → 펼침 시트만 LIFO 닫기 */
    document.addEventListener('pointerdown', function (e) {
      if (S.overlay !== 'picker') return;
      var t = e.target;
      if (t && t.closest && (t.closest('#rk126Picker') || t.closest('#rk126Stack'))) return;
      closeOverlay(false);
    }, true);

    /* Esc → 시트/크게 보기 닫기 (rk871 의 Esc 보다 먼저 가로챈다) */
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !S.overlay) return;
      try { e.preventDefault(); } catch (e0) {}
      try { e.stopPropagation(); } catch (e1) {}
      closeOverlay(false);
    }, true);

    /* 뒤로가기 안전망 — talk-mode rkOnPop 이 스택을 못 팝하는 stale history state
       (다른 모듈이 남긴 d 불일치)에서도 우리 시트만은 반드시 LIFO 로 닫는다 */
    window.addEventListener('popstate', function (e) {
      if (!S.overlay) return;
      var stt = e && e.state;
      if (stt && stt.rkTalk && stt.k === HIST_KEY) return;   /* 아직 우리 엔트리 */
      closeOverlay(true);
    });

    /* 파일 선택 훅 — 카메라 앨범 · 대화방 [+] 사진/카메라 */
    document.addEventListener('change', function (e) {
      var t = e.target;
      if (!t || !t.id || !t.files || !t.files.length) return;
      if (t.id === 'ctCamFile') { ingestCamFile(t.files[0]); return; }
      if (t.id === 'rk875InPhoto' || t.id === 'rk875InCamera') {
        var kind = t.id === 'rk875InCamera' ? 'camera' : 'gallery';
        var fs = Array.prototype.slice.call(t.files);
        for (var i = 0; i < fs.length; i++) if (isImageFile(fs[i])) ingestChatFile(fs[i], kind);
      }
    }, true);

    hook();
    setInterval(function () {
      if (!S.room || !id('rk126Stack')) hook();
      else { scanCam(); }
    }, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ══════════════════════════════════════════════════════════════════════════
     검증 API
     ══════════════════════════════════════════════════════════════════════════ */
  function R(el) {
    if (!el) return null;
    var b = el.getBoundingClientRect();
    return { l: Math.round(b.left), t: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), r: Math.round(b.right), b: Math.round(b.bottom) };
  }
  function inter(a, b) {
    if (!a || !b) return 0;
    var w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    return (w > 0 && h > 0) ? Math.round(w * h) : 0;
  }
  function state() {
    var r = roomRef();
    var st = R(stackEl), hd = R(id('rk871Top')), vb = R(id('rk871Badge')), ib = R(id('rk871InputBar'));
    var idn = r ? R(r.querySelector('.rk871-id')) : null;
    var idCall = R(id('rk871Call')), idArch = R(id('rk871ArchBtn')), idBack = R(id('rk871Back'));
    var cards = [];
    try {
      Array.prototype.slice.call(document.querySelectorAll('#rk871Bubbles .rk126-card')).forEach(function (c) {
        cards.push({
          id: c.getAttribute('data-rk126-card'), tag: (c.querySelector('.rk126-card-ft b') || {}).textContent || '',
          img: !!c.querySelector('img'), src: (c.querySelector('img') || {}).src ? 'set' : '', rect: R(c)
        });
      });
    } catch (e) {}
    var pill = id('rk126ToChat');
    var pn = pickerEl ? R(pickerEl) : null;
    return {
      version: VERSION, built: !!stackEl, max: MAX,
      roomOpen: !!(r && !r.hidden), roomHidden: r ? r.hidden : null,
      n: S.items.length,
      items: S.items.map(function (it) { return { id: it.id, label: it.label, type: it.type, ts: it.ts, thumbLen: (it.thumb || '').length }; }),
      layers: stackEl ? stackEl.querySelectorAll('.rk126-lay').length : 0,
      frontId: (stackEl && stackEl.querySelector('.rk126-lay.is-front')) ? stackEl.querySelector('.rk126-lay.is-front').getAttribute('data-id') : null,
      countText: countEl ? countEl.textContent : '', stackHidden: stackEl ? stackEl.hidden : null,
      stack: st, header: hd, voiceBadge: vb, input: ib,
      overlap: {
        header: inter(st, hd), logo: inter(st, idn), call: inter(st, idCall), arch: inter(st, idArch), back: inter(st, idBack),
        voiceBadge: inter(st, vb), input: inter(st, ib)
      },
      viewport: { w: window.innerWidth, h: window.innerHeight }, theme: document.documentElement.getAttribute('data-rk846-theme') || '',
      pickerOpen: S.pickerOpen, picker: pn, pickerInInput: inter(pn, ib), pickerInHeader: inter(pn, hd),
      pickerItems: gridEl ? gridEl.querySelectorAll('.rk126-item').length : 0,
      selectedId: S.selectedId, boxOpen: S.boxOpen, overlay: S.overlay,
      hist: (function () { var s = rkSt(); return s ? s.map(function (x) { return x.key; }) : []; })(),
      bubbles: document.querySelectorAll('#rk871Bubbles .rk126-bubrow').length,
      bubbleCards: cards,
      taValue: (id('rk871Ta') || {}).value || '',
      cam: {
        open: S.cam.open, shots: S.cam.shots.length, pushed: Object.keys(S.cam.pushed).length,
        pill: pill ? { hidden: pill.hidden, rect: R(pill) } : null
      },
      storage: { ok: S.storageOk, key: S.storageKey, bytes: S.bytes },
      lastToast: S.lastToast || '',
      lastAct: S.lastAct
    };
  }

  window.__rk126 = {
    version: VERSION, MAX: MAX, KEY: KEY,
    state: state,
    pushPhoto: function (dataUrl, opts) { return enqueuePush(dataUrl, opts); },
    openPicker: openPicker, closePicker: function () { return closeOverlay(false); },
    select: select, act: runAction, remove: removeItem, clearAll: clearAll,
    openBox: openBox, closeBox: function () { return closeOverlay(false); },
    flushCam: flushCam, toChat: toChat, scanCam: scanCam, layout: layout,
    reset: function () {
      S.items = []; S.selectedId = null; S.bubbles = {};
      try { localStorage.removeItem(KEY); } catch (e0) {}
      try { sessionStorage.removeItem(KEY); } catch (e1) {}
      if (S.overlay) closeOverlay(false);
      renderStack(false);
      return true;
    }
  };
})();
