/*! rk-v940-ux.js — v940 통합 UX 동작 (로컬 전용 · 푸시/배포 없음)
   · 271 보정: 전 메뉴 전화번호 칸 010- 고정 (자동 타이핑은 rk-v939-ux.js 에서 고정 예시 + 1초 굵은 커서로 교체)
   · 276 강화: 톡방 상단 중앙 레키 = 공식 마스코트 영상(autoplay muted loop playsinline · 실패 시 포스터 폴백)
              + 헤드라이트 불빛 · 머리 위 경광등 · 숨쉬기/행동 모션 + 터치 반응(점프·번쩍)
   · 280: 톡방 · 음성방 줌 확대 버튼(＋/−) + 핀치 줌 허용
   · 281: 말풍선 꾹 누르기 / 좌우 밀기 액션(복사 · 답장 · 크게 · 삭제)
   · 282: 키보드 열림 상태에서 뒤로가기 1번 / 대화 빈 곳 톡 → 키보드 내리고 전체창 복귀
   · S3: 톡방 «+» 시트 — 핵심 6개 온전한 카드(카메라 · 사진 · 견적서 · 표준 요금 계산서 · 구난동의서 · 내 도장)
   · 9: 긴 대화창 ↓(맨 아래로) 버튼 · 유리 폴더 관리자 탭 부제 글씨 자동 맞춤
   검증 API: window.__rk940 = { ver, state(), head(), zoom(dir), acts(), openActs(i), swipe(dir), phoneFix(), plusItems() } */
(function () {
  'use strict';
  if (window.__rk940 && window.__rk940.ver === '940') return;
  var V = '940';
  var H = document.documentElement;
  try { H.classList.add('rk940-on'); H.setAttribute('data-rk940', '1'); } catch (e0) {}

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function inChat() { try { return H.classList.contains('rk71-min'); } catch (e) { return false; } }
  function logErr(t, e) { try { S.errors.push(t + ':' + String((e && e.message) || e).slice(0, 80)); if (S.errors.length > 10) S.errors.shift(); } catch (e0) {} }

  var S = {
    errors: [], ticks: 0,
    phone: { focused: 0, fixed: 0 },
    head: { video: 0, playing: 0, fallback: 0, reacts: 0, lastReactAt: 0 },
    zoom: { chat: 1, voice: 1, dirs: 0 },
    bubble: { lp: 0, swipes: 0, actOpen: 0, acts: { copy: 0, reply: 0, big: 0, del: 0 }, lastAct: '' },
    kb: { armed: false, closing: false, opens: 0, closedByBack: 0, closedByTap: 0, closedByBlur: 0 },
    down: { shown: 0, clicks: 0 },
    plus: { rebuilt: 0, opens: 0, clicks: {} },
    glassFit: { shrunk: 0 }
  };

  /* ══════════════════════════════════════════════════════════════════════════
     271 보정 — 전 메뉴 전화번호 칸 010- 고정
     ══════════════════════════════════════════════════════════════════════════ */
  function isTelInput(el) {
    if (!el || el.tagName !== 'INPUT') return false;
    var i = String(el.id || '');
    if (/pin|pass|pw|admin/i.test(i)) return false;
    var t = String(el.getAttribute('type') || '').toLowerCase();
    if (t === 'tel') return true;
    if (String(el.getAttribute('inputmode') || '').toLowerCase() === 'tel') return true;
    if (/^010-/.test(String(el.getAttribute('placeholder') || ''))) return true;
    return false;
  }
  function fmtTel(d) {
    d = String(d || '').replace(/\D/g, '');
    if (!d) return '';
    d = d.slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function telFixed(v) {
    var d = String(v || '').replace(/\D/g, '');
    if (!d) return '010-';
    if (d.charAt(0) !== '0') d = '010' + d;
    d = d.slice(0, 11);
    return fmtTel(d);
  }
  try {
    document.addEventListener('focusin', function (e) {
      var el = e.target;
      if (!isTelInput(el)) return;
      S.phone.focused++;
      if (!String(el.value || '').trim()) { el.value = '010-'; S.phone.fixed++; try { el.setSelectionRange(4, 4); } catch (e0) {} }
    }, true);
    document.addEventListener('input', function (e) {
      var el = e.target;
      if (!isTelInput(el)) return;
      var cur = String(el.value || '');
      var out = cur ? telFixed(cur) : '010-';
      /* v816b 의 출동접수 정규화(bubbling)보다 먼저 잡아 010- 를 유지한다 */
      if (out !== cur) { el.value = out; try { el.setSelectionRange(out.length, out.length); } catch (e0) {} }
      S.phone.fixed++;
    }, true);
    document.addEventListener('blur', function (e) {
      var el = e.target;
      if (!isTelInput(el)) return;
      var v = clean(el.value || '');
      if (v === '010' || v === '010-') { el.value = '010-'; return; }   /* v816b 가 '010-'→'010' 으로 줄인 경우 복구 */
      if (v && telFixed(v) !== el.value) el.value = telFixed(v);
    }, true);
  } catch (eTel) {}

  /* ══════════════════════════════════════════════════════════════════════════
     276 강화 — 톡방 상단 중앙 레키: 공식 마스코트 영상 + 헤드라이트 · 경광등 · 터치 반응
     ══════════════════════════════════════════════════════════════════════════ */
  /* v941 (292② #260624) — 사장님이 보내 주신 «로봇 → 트럭» 변신 영상(640×640·6초)을 320×320 mp4/webm 으로 새로 최적화 */
  var HEAD_WEBM = 'assets/rekki-mascot/rk941_head.webm?v=941';
  var HEAD_MP4 = 'assets/rekki-mascot/rk941_head.mp4?v=941';
  var HEAD_POSTER = 'assets/rekki-mascot/rk941_head_poster.webp?v=941';
  function headReact() {
    var box = q('#chatPane .rk71-head .rk71-id'); if (!box) return false;
    box.classList.remove('rk940-react'); void box.offsetWidth; box.classList.add('rk940-react');
    S.head.reacts++; S.head.lastReactAt = now();
    try { var vid = q('.rk940-hvid', box); if (vid && vid.play) { try { vid.currentTime = 0; vid.play(); } catch (e1) {} } } catch (e0) {}
    setTimeout(function () { try { box.classList.remove('rk940-react'); } catch (e2) {} }, 720);
    return true;
  }
  function ensureHead() {
    if (!inChat()) return;
    var box = q('#chatPane .rk71-head .rk71-id'); if (!box) return;
    var img = box.querySelector('img');
    if (img && !img.classList.contains('rk940-faceimg')) img.classList.add('rk940-faceimg');
    if (!box.querySelector('.rk940-hvid') && img) {
      var v = document.createElement('video');
      v.className = 'rk940-hvid'; v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true;
      v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', '');
      v.setAttribute('autoplay', ''); v.setAttribute('preload', 'auto'); v.setAttribute('aria-hidden', 'true');
      v.setAttribute('tabindex', '-1'); v.poster = HEAD_POSTER;
      var s1 = document.createElement('source'); s1.src = HEAD_WEBM; s1.type = 'video/webm';
      var s2 = document.createElement('source'); s2.src = HEAD_MP4; s2.type = 'video/mp4';
      v.appendChild(s1); v.appendChild(s2);
      v.addEventListener('playing', function () { try { box.classList.add('rk940-von'); box.setAttribute('data-rk940-vid', 'playing'); S.head.playing++; } catch (e0) {} });
      v.addEventListener('error', function () { fallbackHead(); }, true);
      var lastS = v.querySelector('source:last-of-type');
      if (lastS) lastS.addEventListener('error', function () { fallbackHead(); });
      box.insertBefore(v, box.firstChild);
      S.head.video = 1;
    }
    if (!box.querySelector('.rk940-beacon')) {
      var bc = document.createElement('i'); bc.className = 'rk940-beacon'; bc.setAttribute('aria-hidden', 'true');
      var bl = document.createElement('i'); bl.className = 'rk940-beam l'; bl.setAttribute('aria-hidden', 'true');
      var br = document.createElement('i'); br.className = 'rk940-beam r'; br.setAttribute('aria-hidden', 'true');
      box.appendChild(bc); box.appendChild(bl); box.appendChild(br);
    }
    if (box.getAttribute('data-rk940-bind') !== '1') {
      box.setAttribute('data-rk940-bind', '1');
      box.setAttribute('role', 'button'); box.setAttribute('tabindex', '0');
      box.setAttribute('aria-label', '레키 — 누르면 반응해요');
      box.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} headReact(); }, true);
      box.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); headReact(); } });
    }
    var v2 = box.querySelector('.rk940-hvid');
    if (v2 && !box.classList.contains('rk940-von') && !box.classList.contains('rk940-fb')) {
      try {
        var pr = v2.play();
        if (pr && pr.then) {
          pr.then(function () { /* playing 이벤트가 클래스 처리 */ }, function () {
            /* 자동재생 실패 → 정지 포스터로 부드럽게 폴백 (잠시 뒤 1회만 재시도) */
            if (S.head.retryN == null) S.head.retryN = 0;
            if (S.head.retryN < 3) { S.head.retryN++; setTimeout(function () { try { if (!box.classList.contains('rk940-von')) { var p2 = v2.play(); if (p2 && p2.catch) p2.catch(function () {}); } } catch (e9) {} }, 400 * S.head.retryN); }
            else fallbackHead();
          });
        }
      } catch (e1) { fallbackHead(); }
    }
  }
  function fallbackHead() {
    var box = q('#chatPane .rk71-head .rk71-id'); if (!box) return;
    if (box.classList.contains('rk940-von')) return;
    box.classList.add('rk940-fb'); box.classList.remove('rk940-von');
    box.setAttribute('data-rk940-vid', 'fallback');
    S.head.fallback = 1;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     280 — 톡방 · 음성방 줌 확대 버튼
     ══════════════════════════════════════════════════════════════════════════ */
  function voiceRoomOpen() {
    try { return document.documentElement.classList.contains('rk104-on'); } catch (e) { return false; }
  }
  function chatScaleNow() {
    try { var t = window.__talk && window.__talk.state; return Number(t && t.chatScale) || S.zoom.chat || 1; } catch (e) { return S.zoom.chat || 1; }
  }
  function applyZoom(dir) {
    dir = dir > 0 ? 1 : -1;
    S.zoom.dirs++;
    if (voiceRoomOpen()) {
      var v = Math.max(1, Math.min(1.6, Math.round(((S.zoom.voice || 1) + dir * 0.1) * 10) / 10));
      S.zoom.voice = v;
      try { H.style.setProperty('--rk940-vzoom', String(v)); } catch (e0) {}
    } else {
      var cur = chatScaleNow();
      var n = Math.max(0.8, Math.min(1.5, Math.round((cur + dir * 0.1) * 10) / 10));
      try { if (window.__talk && typeof window.__talk.applyChatScale === 'function') window.__talk.applyChatScale(n, true); } catch (e1) {}
      S.zoom.chat = n;
      try { var bad = id('fontBadge'); if (bad) { bad.textContent = '글씨 ' + Math.round(n * 100) + '%'; bad.hidden = false; clearTimeout(applyZoom._t); applyZoom._t = setTimeout(function () { try { bad.hidden = true; } catch (e2) {} }, 1100); } } catch (e3) {}
    }
    paintZoom();
    return voiceRoomOpen() ? S.zoom.voice : chatScaleNow();
  }
  function paintZoom() {
    var box = id('rk940Zoom'); if (!box) return;
    var vr = voiceRoomOpen();
    box.classList.toggle('on-vr', vr);
    var lv = vr ? (S.zoom.voice || 1) : chatScaleNow();
    var el = box.querySelector('.rk940-zoom-lv');
    if (el) el.textContent = Math.round(lv * 100) + '%';
    box.setAttribute('aria-label', (vr ? '음성방' : '톡방') + ' 크게 보기 — 현재 ' + Math.round(lv * 100) + '%');
  }
  function ensureZoom() {
    /* v941 (292① #260613) — 톡방·음성방에 떠다니는 화면 크기 버튼(− 100% ＋) 완전 제거.
       버튼 상자는 만들지 않고, 남아 있으면 지운다. 손가락 핀치 줌(touch-action: pinch-zoom)만 조용히 유지. */
    var old = id('rk940Zoom');
    if (old && old.parentNode) { try { old.parentNode.removeChild(old); } catch (e0) {} }
    var old2 = q('.rk940-zoom');
    if (old2 && old2.parentNode) { try { old2.parentNode.removeChild(old2); } catch (e1) {} }
    return null;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     281 — 말풍선 꾹 누르기 / 좌우 밀기 액션
     ══════════════════════════════════════════════════════════════════════════ */
  var ACT = { row: null, open: false, lpT: 0, sx: 0, sy: 0, drag: null, moved: false, suppressClickUntil: 0 };
  function msgText(row) {
    try {
      /* v942g 318번 — 말풍선 안의 «힌트·⋯» UI 글자(data-rk318-ui)를 빼고 답글 원본 글자만(복사·미리보기·답장에 UI 글자 섞임 0) */
      if (window.__rkV942g && typeof window.__rkV942g.extractText === 'function') { var t0 = window.__rkV942g.extractText(row.querySelector('.tr-bub')); if (t0) return clean(t0); }
      var b = row.querySelector('.tr-bub'); return clean(b ? b.innerText : row.innerText);
    } catch (e) { return ''; }
  }
  function ensureActs() {
    var el = id('rk940Acts'); if (el) return el;
    el = document.createElement('div'); el.id = 'rk940Acts'; el.className = 'rk940-acts';
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '말풍선 빠른 메뉴');
    el.innerHTML = '<div class="rk940-acts-hd" id="rk940ActsHd"></div>'
      + '<button type="button" class="rk940-acts-imgbtn" data-rk940-act="img" data-rk318-ui="1"><span class="rk940-acts-imgic" aria-hidden="true">🖼️</span><b>이미지로 저장</b></button>'
      + '<div class="rk940-acts-row">'
      +   '<button type="button" data-rk940-act="copy"><b>복사</b></button>'
      +   '<button type="button" data-rk940-act="reply"><b>답장</b></button>'
      +   '<button type="button" data-rk940-act="big"><b>크게</b></button>'
      +   '<button type="button" data-rk940-act="del" class="is-del"><b>삭제</b></button>'
      + '</div>'
      + '<p class="rk940-acts-note" data-rk318-ui="1">기기 갤러리(다운로드) + 앱 보관함에 저장되며, 기기 변경·캐시 삭제 시 보관함이 초기화될 수 있어요.</p>'
      + '<button type="button" class="rk940-acts-x" id="rk940ActsX">닫기</button>';
    (document.body || H).appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      e.preventDefault(); e.stopPropagation();
      if (t.closest('#rk940ActsX')) { closeActs(); return; }
      var b = t.closest('[data-rk940-act]'); if (!b) return;
      doAct(b.getAttribute('data-rk940-act'));
    }, true);
    return el;
  }
  function closeActs() {
    var el = id('rk940Acts'); if (el) el.classList.remove('on');
    ACT.open = false;
    if (ACT.row) { try { ACT.row.classList.remove('rk940-sel'); } catch (e0) {} }
  }
  function openActs(row) {
    if (!row) return false;
    ensureActs();
    ACT.row = row; ACT.open = true; S.bubble.actOpen++;
    var hd = id('rk940ActsHd'); if (hd) hd.textContent = '말풍선 — ' + msgText(row).slice(0, 34);
    var el = id('rk940Acts'); el.classList.add('on');
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e1) {}
    return true;
  }
  function quietToast(m) { try { if (window.__rk71Chat && window.__rk71Chat.toast) window.__rk71Chat.toast(m); } catch (e) {} }
  function copyText(txt) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt)['catch'](function () {}); return true; }
    } catch (e0) {}
    try {
      var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.parentNode.removeChild(ta); return true;
    } catch (e1) { return false; }
  }
  function doAct(kind) {
    var row = ACT.row; if (!row) return false;
    var txt = msgText(row);
    S.bubble.lastAct = kind;
    if (kind === 'img') {   /* v942g 318번 — 꾹 누른 말풍선을 선명한 PNG(2x)로 저장 — 기기 다운로드 + 자체 보관함 + PNG 속 원본 글자(유료 AI 0) */
      S.bubble.acts.img = (S.bubble.acts.img || 0) + 1;
      closeActs();
      try { if (typeof window.rk318SaveBubbleAsImage === 'function') window.rk318SaveBubbleAsImage(row, { source: 'longpress' }); } catch (eImg) { logErr('img', eImg); }
      return true;
    }
    if (kind === 'copy') { copyText(txt); S.bubble.acts.copy++; quietToast('말풍선 글을 복사했어요'); }
    else if (kind === 'reply') {
      var inp = id('textInput');
      if (inp) {
        inp.value = '“' + txt.slice(0, 40) + '” ';
        try { inp.focus(); inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e0) {}
      }
      S.bubble.acts.reply++; quietToast('답장을 적어 보세요');
    } else if (kind === 'big') {
      var cur = chatScaleNow(); var n = Math.min(1.5, Math.round((cur + 0.15) * 10) / 10);
      try { if (window.__talk && window.__talk.applyChatScale) window.__talk.applyChatScale(n, true); } catch (e1) {}
      S.zoom.chat = n; S.bubble.acts.big++; quietToast('말풍선 글씨 ' + Math.round(n * 100) + '%');
    } else if (kind === 'del') {
      try { if (row.parentNode) row.parentNode.removeChild(row); } catch (e2) {}
      S.bubble.acts.del++; quietToast('말풍선을 지웠어요');
    }
    closeActs();
    return true;
  }
  function bubbleRowOf(t) {
    try { return t && t.closest ? t.closest('#bubbles .tr-msg') : null; } catch (e) { return null; }
  }
  function bindBubbles() {
    var bub = id('bubbles'); if (!bub || bub.__rk940) return;
    bub.__rk940 = 1;
    function start(x, y, tgt) {
      var row = bubbleRowOf(tgt); if (!row || row.classList.contains('sys') || row.classList.contains('pending')) { ACT.drag = null; return; }
      ACT.drag = { row: row, x: x, y: y, at: now(), locked: false, dir: 0 };
      ACT.moved = false;
      clearTimeout(ACT.lpT);
      ACT.lpT = setTimeout(function () {
        if (!ACT.drag || ACT.moved) return;
        ACT.drag.locked = true;
        S.bubble.lp = (S.bubble.lp || 0) + 1;
        openActs(ACT.drag.row);
      }, 450);   /* v942g 318번 — 꾹 누르기 450ms 로 맞춤(기존 520) */
    }
    function move(x, y, ev) {
      var d = ACT.drag; if (!d) return;
      var dx = x - d.x, dy = y - d.y;
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) { ACT.moved = true; if (!d.locked) clearTimeout(ACT.lpT); }
      if (d.locked) return;
      if (Math.abs(dx) > 26 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        var dir = dx < 0 ? -1 : 1;
        d.dir = dir;
        try { d.row.classList.add('rk940-drag'); d.row.classList.toggle('rk940-swl', dir < 0); d.row.classList.toggle('rk940-swr', dir > 0); } catch (e0) {}
        if (ev && ev.cancelable) { try { ev.preventDefault(); } catch (e1) {} }
      }
    }
    function end(x, y) {
      var d = ACT.drag; ACT.drag = null;
      clearTimeout(ACT.lpT);
      if (!d) return;
      if (d.locked) return;
      try { d.row.classList.remove('rk940-drag'); } catch (e0) {}
      if (d.dir) {
        var row = d.row;
        try { row.classList.remove('rk940-swl', 'rk940-swr'); } catch (e1) {}
        S.bubble.swipes++;
        ACT.row = row;
        /* 왼쪽으로 밀기 = 복사 · 오른쪽으로 밀기 = 답장 */
        doAct(d.dir < 0 ? 'copy' : 'reply');
        ACT.suppressClickUntil = now() + 300;
        return;
      }
      try { d.row.classList.remove('rk940-swl', 'rk940-swr', 'rk940-drag'); } catch (e2) {}
    }
    bub.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      if (ACT.open) { closeActs(); }
      var t = e.touches[0]; start(t.clientX, t.clientY, e.target);
    }, { passive: true });
    bub.addEventListener('touchmove', function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      var t = e.touches[0]; move(t.clientX, t.clientY, e);
    }, { passive: false });
    bub.addEventListener('touchend', function (e) {
      var t = (e.changedTouches && e.changedTouches[0]) || null;
      if (t) end(t.clientX, t.clientY);
    }, { passive: true });
    bub.addEventListener('touchcancel', function () { var d = ACT.drag; ACT.drag = null; clearTimeout(ACT.lpT); if (d) { try { d.row.classList.remove('rk940-swl', 'rk940-swr', 'rk940-drag'); } catch (e0) {} } }, { passive: true });
    /* 마우스(PC) — 꾹 누르기 + 좌우 드래그 */
    bub.addEventListener('mousedown', function (e) {
      if (e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('a,button,input')) return;
      start(e.clientX, e.clientY, e.target);
    });
    document.addEventListener('mousemove', function (e) { if (ACT.drag) move(e.clientX, e.clientY, e); });
    document.addEventListener('mouseup', function (e) { if (ACT.drag) end(e.clientX, e.clientY); });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     282 — 키보드 열림 상태에서 뒤로가기 1번 / 대화 빈 곳 톡 → 키보드 내리고 전체창 복귀
     ══════════════════════════════════════════════════════════════════════════ */
  function kbOpenNow() {
    try { var vv = window.visualViewport; if (!vv) return false; return ((window.innerHeight || 0) - vv.height) > 120; } catch (e) { return false; }
  }
  function focusInChatInput() {
    try { var ae = document.activeElement; return !!(ae && (ae.id === 'textInput' || (ae.closest && ae.closest('#chatPane #inputBar')))); } catch (e) { return false; }
  }
  function armKb() {
    if (S.kb.armed || !inChat()) return false;
    var depth = 0; try { depth = (window.__talkRkStack && window.__talkRkStack().depth) | 0; } catch (e0) {}
    S.kb.armed = true; S.kb.opens++;
    try { history.pushState({ rkTalk: 1, d: Math.max(1, depth), k: 'rk940kb' }, '', location.href); } catch (e1) { S.kb.armed = false; return false; }
    try { H.setAttribute('data-rk940-kb', '1'); } catch (e2) {}
    return true;
  }
  function blurChatInput() {
    try {
      var ae = document.activeElement;
      if (ae && ae.blur) ae.blur();
    } catch (e0) {}
    try { H.removeAttribute('data-rk940-kb'); } catch (e1) {}
    /* 전체창 복귀 — 입력칸이 접히며 대화 영역이 원래 크기로 돌아온다 */
    try { window.dispatchEvent(new Event('resize')); } catch (e2) {}
  }
  function kbCloseBy(by) {
    if (!S.kb.armed) return false;
    S.kb.armed = false;
    if (by === 'back') { S.kb.closedByBack++; blurChatInput(); return true; }
    if (by === 'tap') S.kb.closedByTap++;
    else S.kb.closedByBlur++;
    blurChatInput();
    S.kb.closing = true;
    try { history.back(); } catch (e0) { S.kb.closing = false; }
    return true;
  }
  try {
    window.addEventListener('popstate', function (e) {
      if (S.kb.closing) { S.kb.closing = false; return; }
      var s = e && e.state;
      if (S.kb.armed && !(s && s.k === 'rk940kb')) kbCloseBy('back');
    });
  } catch (ePop) {}
  function bindChatTap() {
    var bub = id('bubbles'); if (!bub || bub.__rk940Tap) return;
    bub.__rk940Tap = 1;
    bub.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) return;
      var t = e.target;
      if (t && t.closest && (t.closest('.tr-msg') || t.closest('a,button,input,textarea'))) return;   /* 말풍선·버튼 톡은 제외 */
      if (S.kb.armed || focusInChatInput() || kbOpenNow()) {
        if (ACT.open) closeActs();
        S.kb.tapAt = now();
        kbCloseBy('tap');
      }
    }, { passive: true, capture: true });
  }
  function kbTick() {
    if (!inChat()) { if (S.kb.armed) kbCloseBy('blur'); return; }
    var kbo = kbOpenNow();
    if (kbo && focusInChatInput()) { if (!S.kb.armed) armKb(); }
    else if (S.kb.armed && !kbo && !focusInChatInput()) kbCloseBy('blur');
    else if (S.kb.armed && !kbo && focusInChatInput()) {
      /* 포커스는 남아 있는데 키보드가 내려간 경우(뒤로가기·접기) — 한 번 더 내려가게 */
      try { var ae = document.activeElement; if (ae && ae.blur) ae.blur(); } catch (e0) {}
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     S3 — 톡방 «+» 시트: 핵심 6개 온전한 카드
     ══════════════════════════════════════════════════════════════════════════ */
  var R940_PG = {
    cam:     ['#38bdf8', '#2563eb', '<rect x="7.5" y="13" width="25" height="18" rx="5" fill="#fff"/><path d="M14.6 13l2-3.4h6.8l2 3.4z" fill="#fff"/><circle cx="20" cy="22" r="5.6" fill="url(#rk940PGcam)"/><circle cx="20" cy="22" r="2.6" fill="#fff"/>'],
    gal:     ['#fbbf24', '#f59e0b', '<rect x="7" y="10" width="26" height="21" rx="5" fill="#fff"/><circle cx="14" cy="16.4" r="2.6" fill="url(#rk940PGgal)"/><path d="M9 29.2l6.8-7.6a2.1 2.1 0 0 1 3.1 0l4.2 4.6 2.1-2.3a2.1 2.1 0 0 1 3.1 0l3.7 4.1" fill="none" stroke="url(#rk940PGgal)" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>'],
    est:     ['#818cf8', '#4f46e5', '<path d="M12 8.5h11l5 5v18a2.5 2.5 0 0 1-2.5 2.5h-13.5A2.5 2.5 0 0 1 9.5 31.5v-20A3 3 0 0 1 12 8.5z" fill="#fff"/><path d="M23 8.5v5h5z" fill="url(#rk940PGest)" opacity=".45"/><rect x="13.5" y="18" width="13" height="2.4" rx="1.2" fill="url(#rk940PGest)"/><rect x="13.5" y="23.2" width="10" height="2.4" rx="1.2" fill="url(#rk940PGest)" opacity=".7"/>'],
    fare:    ['#34d399', '#059669', '<rect x="9.5" y="7.5" width="21" height="25" rx="4.5" fill="#fff"/><rect x="13.5" y="11.5" width="13" height="5" rx="1.6" fill="url(#rk940PGfare)" opacity=".8"/><circle cx="14.5" cy="21.5" r="1.9" fill="url(#rk940PGfare)"/><circle cx="20" cy="21.5" r="1.9" fill="url(#rk940PGfare)"/><circle cx="25.5" cy="21.5" r="1.9" fill="url(#rk940PGfare)"/><circle cx="14.5" cy="27" r="1.9" fill="url(#rk940PGfare)"/><circle cx="20" cy="27" r="1.9" fill="url(#rk940PGfare)"/><circle cx="25.5" cy="27" r="1.9" fill="url(#rk940PGfare)"/>'],
    consent: ['#f472b6', '#db2777', '<path d="M14.5 24.8l1.4-4.6 10.6-10.6 3.2 3.2-10.6 10.6-4.6 1.4z" fill="#fff"/><path d="M27.2 8.9a2.3 2.3 0 0 1 3.2 3.2l-.9.9-3.2-3.2.9-.9z" fill="#fff"/><rect x="11" y="28.8" width="18" height="2.6" rx="1.3" fill="#fff"/>'],
    stamp:   ['#fb7185', '#be123c', '<rect x="10" y="27" width="20" height="6" rx="3" fill="#fff"/><rect x="16.5" y="16" width="7" height="12" rx="3.5" fill="#fff"/><circle cx="20" cy="16.5" r="7.5" fill="#fff"/><circle cx="20" cy="16.5" r="4.6" fill="url(#rk940PGstamp)"/><path d="M20 13.4l.9 1.9 2.1.3-1.5 1.5.4 2.1-1.9-1-1.9 1 .4-2.1-1.5-1.5 2.1-.3z" fill="#fff"/>']
  };
  function rk940PIc(k) {
    var g = R940_PG[k] || R940_PG.est;
    return '<svg class="rk929b-ico rk940-pico" viewBox="0 0 40 40" aria-hidden="true" focusable="false">'
      + '<defs><linearGradient id="rk940PG' + k + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + g[0] + '"/><stop offset="1" stop-color="' + g[1] + '"/></linearGradient></defs>'
      + '<rect x="0.5" y="0.5" width="39" height="39" rx="12" fill="url(#rk940PG' + k + ')"/>'
      + g[2] + '</svg>';
  }
  /* v940 (#260311) — 옛 OS 이모지(카메라·사진·서류·계산기·서명·도장) → 최신형 컬러 SVG 아이콘 */
  /* v944 (346번 · #267556) — «+» 빠른 서랍 업그레이드 (로컬 전용):
       · [카메라] → 휴대폰 기본 카메라 input[type=file][accept=image/*][capture=environment] 직결 → 고른 사진을 기존 톡방 사진 첨부 파이프라인(__talkGallery.pick)으로 전달
       · [사진]   → 휴대폰 기본 갤러리 input[type=file][accept=image/*] (capture 없음) 직결 → 같은 파이프라인
       · 헤더 [+ 추가] → 편집 화면: 자주 쓰는 기능(CCTV·로드뷰·내 위치·전화·견적서·세금계산서·구난동의서·내 도장 등)을 추가·삭제 → localStorage(rk944_plus_v1)
       · 기본 6개(cam·gal·est·fare·consent·stamp) 그대로 — 6/6 터치 · 불투명 배경 · «표준 요금표» 무회귀 */
  R940_PG.cctv  = ['#22d3ee', '#0e7490', '<rect x="8" y="13" width="17" height="11" rx="3.5" fill="#fff"/><path d="M25 18.5l7-4v11l-7-4z" fill="#fff"/><rect x="13.5" y="27" width="4.6" height="6" rx="2.2" fill="#fff"/>'];
  R940_PG.road  = ['#4ade80', '#16a34a', '<path d="M20 7.5c-5.8 0-9.6 4.3-9.6 9.6 0 6.8 9.6 15.2 9.6 15.2s9.6-8.4 9.6-15.2c0-5.3-3.8-9.6-9.6-9.6z" fill="#fff"/><circle cx="20" cy="17.4" r="3.9" fill="url(#rk940PGroad)"/>'];
  R940_PG.loc   = ['#60a5fa', '#1d4ed8', '<circle cx="20" cy="20" r="9.2" fill="none" stroke="#fff" stroke-width="2.6"/><circle cx="20" cy="20" r="3.3" fill="#fff"/><path d="M20 6.2v4.6M20 29.2v4.6M6.2 20h4.6M29.2 20h4.6" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>'];
  R940_PG.tel   = ['#a78bfa', '#6d28d9', '<path d="M13.2 8.4c1.7 0 4.1 4.1 4.1 5.5 0 1.6-2.5 2.5-2.5 3.7 0 2.6 5.9 8.5 8.5 8.5 1.2 0 2.1-2.5 3.7-2.5 1.4 0 5.5 2.4 5.5 4.1 0 2.1-3.1 4.1-5.1 4.1C18.6 31.8 9.4 22.6 9.4 13.9c0-2 2.1-5.5 3.8-5.5z" fill="#fff"/>'];
  R940_PG.tax   = ['#f59e0b', '#b45309', '<rect x="11" y="7" width="18" height="26" rx="3.4" fill="#fff"/><rect x="15" y="12.6" width="10" height="2.5" rx="1.25" fill="url(#rk940PGtax)"/><rect x="15" y="17.6" width="10" height="2.5" rx="1.25" fill="url(#rk940PGtax)" opacity=".72"/><rect x="15" y="22.6" width="6.4" height="2.5" rx="1.25" fill="url(#rk940PGtax)" opacity=".6"/>'];
  R940_PG.guide = ['#94a3b8', '#475569', '<path d="M10 9.6c4-1.6 7-1.6 10 .6 3-2.2 6-2.2 10-.6V29c-4-1.4-7-1.4-10 .9-3-2.3-6-2.3-10-.9z" fill="#fff"/><path d="M20 10.2v19.6" stroke="url(#rk940PGguide)" stroke-width="2.2" stroke-linecap="round"/>'];
  function rk940PIc(k) {
    var g = R940_PG[k] || R940_PG.est;
    return '<svg class="rk929b-ico rk940-pico" viewBox="0 0 40 40" aria-hidden="true" focusable="false">'
      + '<defs><linearGradient id="rk940PG' + k + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + g[0] + '"/><stop offset="1" stop-color="' + g[1] + '"/></linearGradient></defs>'
      + '<rect x="0.5" y="0.5" width="39" height="39" rx="12" fill="url(#rk940PG' + k + ')"/>'
      + g[2] + '</svg>';
  }
  /* 기본 6개(무회귀) — v944: 라벨·서브 문구만 «휴대폰 기본 카메라/갤러리» 로 */
  var PLUS_DEF = [
    { k: 'cam',     label: '카메라',          sub: '휴대폰 기본 카메라',   ico: rk940PIc('cam') },
    { k: 'gal',     label: '사진',            sub: '휴대폰 기본 갤러리',   ico: rk940PIc('gal') },
    { k: 'est',     label: '서류·견적',       sub: '견적서 3단계',         ico: rk940PIc('est') },
    { k: 'fare',    label: '표준 요금표',     sub: '국토부 표준 요금',     ico: rk940PIc('fare') },
    { k: 'consent', label: '구난동의서',      sub: '현장 전자 서명',       ico: rk940PIc('consent') },
    { k: 'stamp',   label: '내 도장',         sub: '직인·서명',            ico: rk940PIc('stamp') }
  ];
  /* v944 — «+ 추가» 로 넣고 뺄 수 있는 전체 기능 목록 */
  var PLUS_MORE = [
    { k: 'cctv',  label: 'CCTV',          sub: '도로 CCTV·모니터',      ico: rk940PIc('cctv') },
    { k: 'road',  label: '로드뷰',        sub: '레키로드뷰 지도·앞길',  ico: rk940PIc('road') },
    { k: 'loc',   label: '내 위치',       sub: '바로출동·위치 공유',    ico: rk940PIc('loc') },
    { k: 'tel',   label: '전화',          sub: '1599-4984 24시간',      ico: rk940PIc('tel') },
    { k: 'tax',   label: '세금계산서',    sub: '청구서·세금 서류',      ico: rk940PIc('tax') },
    { k: 'guide', label: '사용설명서',    sub: '5장 요약 안내',         ico: rk940PIc('guide') }
  ];
  var PLUS_CAT = PLUS_DEF.concat(PLUS_MORE);
  var PLUS_BY_K = {};
  PLUS_CAT.forEach(function (it) { PLUS_BY_K[it.k] = it; });
  var PLUS_DEFAULT_KEYS = PLUS_DEF.map(function (it) { return it.k; });
  var LS_PLUS = 'rk944_plus_v1';

  function plusKeys() {
    try {
      var raw = localStorage.getItem(LS_PLUS);
      if (raw) {
        var a = JSON.parse(raw);
        if (Array.isArray(a)) {
          var out = [];
          a.forEach(function (k) { if (PLUS_BY_K[k] && out.indexOf(k) < 0) out.push(k); });
          return out;
        }
      }
    } catch (e0) {}
    return PLUS_DEFAULT_KEYS.slice();
  }
  function plusSaveKeys(a) {
    try { localStorage.setItem(LS_PLUS, JSON.stringify(a || [])); S.plus.saved = (S.plus.saved || 0) + 1; return true; }
    catch (e0) { logErr('plussave', e0); return false; }
  }

  /* 숨은 파일 입력 2개 — 카메라(capture=environment) · 갤러리(capture 없음) */
  function ensurePlusInputs() {
    if (!id('rk944CamFile')) {
      var c = document.createElement('input');
      c.type = 'file'; c.id = 'rk944CamFile'; c.className = 'rk944-filein';
      c.accept = 'image/*'; c.setAttribute('capture', 'environment'); c.hidden = true;
      c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1;
      (id('chatPane') || document.body).appendChild(c);
      c.addEventListener('change', function () { onPlusFiles(c, 'cam'); });
    }
    if (!id('rk944GalFile')) {
      var g = document.createElement('input');
      g.type = 'file'; g.id = 'rk944GalFile'; g.className = 'rk944-filein';
      g.accept = 'image/*'; g.multiple = true; g.hidden = true;
      g.setAttribute('aria-hidden', 'true'); g.tabIndex = -1;
      (id('chatPane') || document.body).appendChild(g);
      g.addEventListener('change', function () { onPlusFiles(g, 'gal'); });
    }
  }
  function readPlusFile(f) {
    return new Promise(function (res) {
      try {
        var fr = new FileReader();
        fr.onload = function () { res(String(fr.result || '')); };
        fr.onerror = function () { res(''); };
        fr.readAsDataURL(f);
      } catch (e0) { res(''); }
    });
  }
  /* 고른 사진 → 기존 톡방 사진 첨부 파이프라인(__talkGallery.pick → __talkCam.pickGallery)으로 전달 */
  function onPlusFiles(inp, src) {
    var files = Array.prototype.slice.call((inp && inp.files) || []);
    if (!files.length) return;
    try { inp.value = ''; } catch (e0) {}
    var imgs = files.filter(function (f) { var t = String((f && f.type) || '').toLowerCase(); return !t || t.indexOf('image/') === 0; });
    if (!imgs.length) { quietToast('사진(JPG·PNG)만 첨부할 수 있어요'); return; }
    Promise.all(imgs.slice(0, 10).map(readPlusFile)).then(function (urls) {
      urls = urls.filter(function (u) { return !!u; });
      if (!urls.length) return;
      S.plus.lastPick = { src: src, n: urls.length, at: now(), ok: false };
      var ok = false;
      try { if (window.__talkGallery && typeof window.__talkGallery.pick === 'function') ok = !!window.__talkGallery.pick(urls); } catch (e1) {}
      if (!ok) {
        /* 폴백 — 기존 첨부 줄(썸네일 + state.pendingImage)로 전달 */
        try {
          var row = id('attachRow'), th = id('attachThumb');
          if (row && th) { th.src = urls[0]; row.hidden = false; }
          var st = window.__talk && window.__talk.state; if (st) st.pendingImage = urls[0];
        } catch (e2) {}
        try { if (window.__talkCam && typeof window.__talkCam.pickGallery === 'function') { window.__talkCam.pickGallery(urls); ok = true; } } catch (e3) {}
      }
      S.plus.lastPick.ok = !!ok;
      try { window.__rk944PlusPick = { src: src, n: urls.length, ok: !!ok, at: Date.now() }; } catch (e4) {}
    });
  }

  function plusItemHtml(it, i) {
    return '<button type="button" class="rk71-plus-item rk940-pitem" data-rk940-p="' + it.k + '" data-idx="' + i + '" aria-label="' + it.label + ' — ' + it.sub + '">'
      + '<span class="rk71-plus-ico"><span class="rk926-pem" aria-hidden="true">' + it.ico + '</span></span>'
      + '<span class="rk940-ptx"><b>' + it.label + '</b><small>' + it.sub + '</small></span></button>';
  }
  function plusCatHtml(keys) {
    var h = '';
    PLUS_CAT.forEach(function (it) {
      var on = keys.indexOf(it.k) >= 0;
      h += '<button type="button" class="rk944-pcat-item' + (on ? ' is-on' : '') + '" data-rk944-cat="' + it.k + '" aria-pressed="' + (on ? 'true' : 'false') + '" '
        + 'aria-label="' + it.label + ' — ' + (on ? '넣음 · 누르면 빼기' : '누르면 넣기') + '">'
        + '<span class="rk944-pcat-ico" aria-hidden="true">' + it.ico + '</span>'
        + '<span class="rk944-pcat-tx"><b>' + it.label + '</b><small>' + it.sub + '</small></span>'
        + '<span class="rk944-pcat-chk" aria-hidden="true">' + (on ? '✓' : '+') + '</span></button>';
    });
    return h;
  }
  function plusSig() { return (S.plus.edit ? 'E' : 'N') + '|' + plusKeys().join(','); }
  function renderPlus() {
    var pop = id('rk71PlusPop'); if (!pop) return false;
    var keys = plusKeys();
    var h;
    if (S.plus.edit) {
      h = '<div class="rk71-plus-hd rk944-phd"><span>자주 쓰는 것 편집 — 누르면 넣고 빼요</span>'
        + '<button type="button" class="rk944-pedit-done" id="rk944PEditDone">완료</button></div>'
        + '<div class="rk944-pcat" id="rk944PCat" role="group" aria-label="자주 쓰는 기능 고르기 — 누르면 넣고 빼기">' + plusCatHtml(keys) + '</div>';
    } else {
      h = '<div class="rk71-plus-hd rk944-phd"><span>자주 쓰는 것만 ' + keys.length + '개 — 1탭으로 열려요</span>'
        + '<button type="button" class="rk944-pedit" id="rk944PEdit" aria-label="자주 쓰는 것 추가 — 편집해서 넣고 빼기">+ 추가</button></div>'
        + '<div class="rk71-plus-grid">' + keys.map(function (k, i) { return plusItemHtml(PLUS_BY_K[k], i); }).join('') + '</div>'
        + (keys.length ? '' : '<p class="rk944-pempty">넣어 둔 기능이 없어요 — [+ 추가]로 골라 주세요</p>');
    }
    pop.innerHTML = h;
    pop.setAttribute('data-rk940', '1');
    pop.setAttribute('data-rk944-edit', S.plus.edit ? '1' : '0');
    pop.setAttribute('data-rk940-sig', plusSig());
    S.plus.rebuilt = 1;
    return true;
  }
  function rebuildPlus() {
    var pop = id('rk71PlusPop'); if (!pop) return false;
    if (!id('rk940PlusBd')) {
      var bd = document.createElement('div'); bd.id = 'rk940PlusBd';
      /* v943b (사장님 #267528) — 배경막을 body 가 아닌 #chatPane 안에 넣는다: body 의 z-index 59 는 고정 #chatPane(z 30) 스태킹 컨텍스트 안의 시트(z 60)를 덮어 6개 버튼 터치를 가로챘다 */
      (id('chatPane') || H).appendChild(bd);
      bd.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); closePlus940(); }, true);
    }
    if (pop.getAttribute('data-rk940-bind') !== '1') {
      pop.setAttribute('data-rk940-bind', '1');
      pop.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('#rk944PEdit')) {
          e.preventDefault(); e.stopPropagation();
          S.plus.edit = true; renderPlus(); return;
        }
        if (t.closest('#rk944PEditDone')) {
          e.preventDefault(); e.stopPropagation();
          S.plus.edit = false; renderPlus(); return;
        }
        var cat = t.closest('[data-rk944-cat]');
        if (cat) {
          e.preventDefault(); e.stopPropagation();
          var ck = cat.getAttribute('data-rk944-cat');
          var keys = plusKeys(); var ci = keys.indexOf(ck);
          if (ci >= 0) keys.splice(ci, 1); else keys.push(ck);
          plusSaveKeys(keys);
          S.plus.edits = (S.plus.edits || 0) + 1;
          try { if (navigator.vibrate) navigator.vibrate(6); } catch (e0) {}
          renderPlus(); return;
        }
        var it = t.closest('[data-rk940-p]'); if (!it) return;
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        plusRun(it.getAttribute('data-rk940-p'));
      }, true);
    }
    if (pop.getAttribute('data-rk940-sig') !== plusSig()) renderPlus();
    return true;
  }
  function closePlus940() {
    var pop = id('rk71PlusPop'); var btn = id('rk71PlusBtn');
    if (!pop || !pop.classList.contains('is-on')) return false;
    try { btn.click(); } catch (e0) { pop.classList.remove('is-on'); }
    var bd = id('rk940PlusBd'); if (bd) bd.classList.remove('on');
    return true;
  }
  function closePlusThen(fn) {
    var pop = id('rk71PlusPop');
    var wasOpen = !!(pop && pop.classList.contains('is-on'));
    if (!wasOpen) { try { fn(); } catch (e0) { logErr('plusfn', e0); } return; }
    var done = false;
    function once() {
      if (done) return; done = true;
      try { window.removeEventListener('popstate', once); } catch (e1) {}
      /* v944 — «+» 닫힘의 뒤로가기(popstate)가 한 박자 더 늦게 올 때도 있어(닫기 직후 여는 화면이 그 back 에 닫히던 문제)
         한 박자(300ms) 쉬었다가 연다 — 화면(CCTV·로드뷰 등)이 그대로 남는다 */
      setTimeout(function () { try { fn(); } catch (e2) { logErr('plusfn', e2); } }, 300);
    }
    try { window.addEventListener('popstate', once); } catch (e3) {}
    closePlus940();
    /* «+» 닫힘(history.back)이 끝난 다음에 연다 — 안 그러면 곧바로 back 이 방금 연 화면을 닫아 버린다 */
    setTimeout(once, 260);
  }
  function plusRun(k) {
    S.plus.clicks[k] = (S.plus.clicks[k] || 0) + 1;
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e0) {}
    closePlusThen(function () { plusDo(k); });
  }
  function plusDo(k) {
    /* v944 (346번) — [카메라] = 휴대폰 기본 카메라(capture=environment) · [사진] = 휴대폰 기본 갤러리(capture 없음) */
    if (k === 'cam') { ensurePlusInputs(); var ci = id('rk944CamFile'); if (ci) { try { ci.click(); } catch (e0) {} return true; } }
    if (k === 'gal') { ensurePlusInputs(); var gi = id('rk944GalFile'); if (gi) { try { gi.click(); } catch (e1) {} return true; } }
    if (k === 'est') { if (window.__rk903 && window.__rk903.open) { window.__rk903.open('estimate', { from: 'plus940' }); return true; } }
    /* v940 steering #259738 — 어느 진입이든 「1 동의서 / 2 요금표 / 3 계산서」 통합 화면(docset) 1개로 */
    if (k === 'fare') { try { if (window.__talk && window.__talk.openDocSet && window.__talk.openDocSet('invoice') !== false) return true; } catch (ePf0) {} if (window.__rk903 && window.__rk903.open) { window.__rk903.open('fare', { from: 'plus940' }); return true; } }
    if (k === 'consent') { try { if (window.__talk && window.__talk.openDocSet && window.__talk.openDocSet('consent') !== false) return true; } catch (ePc0) {} if (window.__rk122 && window.__rk122.open) { window.__rk122.open({ from: 'plus940' }); return true; } }
    if (k === 'stamp') { if (window.__rkV926 && window.__rkV926.openStamp) { window.__rkV926.openStamp(); return true; } }
    /* v944 — «+ 추가» 로 넣은 기능들 */
    if (k === 'cctv') { try { if (window.__talk && window.__talk.openDirectAction && window.__talk.openDirectAction('gate:cctv')) return true; } catch (eC1) {} try { if (window.__talk && window.__talk.openView) { window.__talk.openView('cctv', { raw: '' }); return true; } } catch (eC2) {} }
    if (k === 'road') { try { if (window.__rk872 && window.__rk872.open) { window.__rk872.open(); return true; } } catch (eR1) {} }
    if (k === 'loc') { try { if (window.__talk && window.__talk.openDirectAction && window.__talk.openDirectAction('gate:now')) return true; } catch (eL1) {} try { if (window.__talk && window.__talk.openGoNow) { window.__talk.openGoNow({}); return true; } } catch (eL2) {} }
    if (k === 'tel') { S.plus.tel = (S.plus.tel || 0) + 1; try { window.__rk944TelTap = { at: Date.now() }; } catch (eT1) {} try { window.location.href = 'tel:15994984'; } catch (eT2) {} return true; }
    if (k === 'tax') { try { if (typeof window.rkTaxOpen === 'function') { window.rkTaxOpen(null); return true; } } catch (eX1) {} try { if (window.__rk903 && window.__rk903.open) { window.__rk903.open('invoice', { from: 'plus944' }); return true; } } catch (eX2) {} }
    if (k === 'guide') { try { if (window.__talk && window.__talk.openGuide) { window.__talk.openGuide(); return true; } } catch (eG1) {} }
    return false;
  }
  function plusTick() {
    if (!inChat()) return;
    rebuildPlus();
    var pop = id('rk71PlusPop'); var bd = id('rk940PlusBd');
    if (pop && bd) {
      var on = pop.classList.contains('is-on');
      if (on && !bd.classList.contains('on')) { bd.classList.add('on'); S.plus.opens++; }
      else if (!on && bd.classList.contains('on')) bd.classList.remove('on');
      try { H.classList.toggle('rk940-plusopen', on); } catch (ePo) {}
      /* 시트가 닫히면 편집 화면도 닫아 둔다(다음에 열 때 기본 그리드부터) */
      if (!on && S.plus.edit) { S.plus.edit = false; }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     9 — 긴 대화창 하단 ↓(맨 아래로) 버튼 · 유리 폴더 관리자 탭 부제 맞춤
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureDown() {
    if (!inChat()) return;
    var pane = id('chatPane'); if (!pane) return;
    var b = id('rk940Down');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'rk940Down'; b.className = 'rk940-down';
      b.setAttribute('aria-label', '맨 아래로 — 새 메시지 보기');
      b.innerHTML = '<span aria-hidden="true">↓</span><b></b>';
      pane.appendChild(b);
      b.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        S.down.clicks++;
        var bub = id('bubbles');
        try { if (bub) { if (bub.scrollTo) bub.scrollTo({ top: bub.scrollHeight, behavior: 'smooth' }); else bub.scrollTop = bub.scrollHeight; } } catch (e1) {}
        b.classList.remove('on', 'has-new');
      }, true);
    }
  }
  function downTick() {
    if (!inChat()) return;
    var bub = id('bubbles'), b = id('rk940Down');
    if (!bub || !b) return;
    var gap = bub.scrollHeight - bub.clientHeight - bub.scrollTop;
    var show = gap > 140;
    if (show !== b.classList.contains('on')) { b.classList.toggle('on', show); if (show) S.down.shown++; }
    if (!show) b.classList.remove('has-new');
  }
  function fitGlassTabs() {
    try {
      var g = id('glassPop'); if (!g || g.hidden || getComputedStyle(g).display === 'none') return;
      qa('.tr-gtab small, .tr-gtab em, .tr-gtab .tr-gtab-sub', g).forEach(function (e) {
        if (e.__rk940Fit) return;
        if (e.scrollWidth <= e.clientWidth + 1) { e.__rk940Fit = 1; return; }
        var fs = parseFloat(getComputedStyle(e).fontSize) || 10;
        var n = 0;
        while (e.scrollWidth > e.clientWidth + 1 && fs > 7.5 && n < 10) { fs -= 0.5; e.style.setProperty('font-size', fs + 'px', 'important'); n++; }
        if (n) { S.glassFit.shrunk++; }
        e.__rk940Fit = 1;
      });
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     283 — 날짜 구분선(YYYY년 M월 D일 요일) 보신·정렬 — 말풍선 보낸 시각(.rk928-meta)은 그대로 두고 날짜 경계에만 회색 알약을 넣는다
     ══════════════════════════════════════════════════════════════════════════ */
  var DATE = { added: 0 };
  function dsDayKeyOf(ts) { var d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function dsDayLabelOf(ts) { var d = new Date(ts); return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + ['일', '월', '화', '수', '목', '금', '토'][d.getDay()] + '요일'; }
  function dateDividerTick() {
    if (!inChat()) return;
    var bub = id('bubbles'); if (!bub) return;
    var rows = qa(':scope > .tr-msg', bub).filter(function (r) { return !r.classList.contains('sys') && !r.classList.contains('rk850-promo'); });
    var prevKey = '';
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var ts = Number(r.getAttribute('data-rk71-ts')) || 0;
      if (!ts) { ts = now(); r.setAttribute('data-rk71-ts', String(ts)); }
      var k = dsDayKeyOf(ts);
      if (k !== prevKey) {
        var prev = r.previousElementSibling;
        if (!prev || !prev.classList.contains('rk71-date') || prev.getAttribute('data-day') !== k) {
          var dv = document.createElement('div'); dv.className = 'rk71-date'; dv.setAttribute('data-day', k); dv.textContent = dsDayLabelOf(ts);
          bub.insertBefore(dv, r); DATE.added++;
        }
        prevKey = k;
      }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     S7 — 초간편 가입 (rk-admin-44) — #259970 확정: 분류 버튼 목록 제거
       연락처(010- 고정) + 한 줄 글·말 입력 → 258번 분류 엔진 실시간 예상 분류·이동 경로 → [맞아요] [고치기]
       확정 → 디지털 신분증 카드·해당 업종 전용 메뉴 연결 · [고치기] 때만 8개 수동 선택 펼침
     ══════════════════════════════════════════════════════════════════════════ */
  var SU6 = { built: 0, classified: 0, confirmed: 0, fixes: 0, last: null, mic: 0 };
  var SU8 = [
    { k: '개인',     code: 'customer',  ind: 'personal',  route: '내 차 · 긴급출동 · 기본 비서' },
    { k: '화물차',   code: 'logistics', ind: 'cargo',     route: '화물 전용 · 운송료 · 정산' },
    { k: '견인업체', code: 'dispatch',  ind: 'tow',       route: '렉카 전용 · 출동 · 견적/청구' },
    { k: '물류회사', code: 'logistics', ind: 'logistics', route: '물류 전용 · 운송료 · 정산' },
    { k: '공업사',   code: 'bodyshop',  ind: 'bodyshop',  route: '공업사 전용 · 정비 · 부품' },
    { k: '출장정비', code: 'etc',       ind: 'etc',       route: '내 가게 · 메뉴 · 자체 검색 노출', custom: '출장정비' },
    { k: '출장빵구', code: 'etc',       ind: 'etc',       route: '내 가게 · 메뉴 · 자체 검색 노출', custom: '출장빵구' },
    { k: '기타업체', code: 'etc',       ind: 'etc',       route: '내 가게 · 메뉴 · 자체 검색 노출', custom: true }
  ];
  var SU_BY_IND = {
    tow: '견인업체', cargo: '화물차', personal: '개인', bodyshop: '공업사', logistics: '물류회사', taksong: '탁송',
    carwash: '기타업체', food: '기타업체', beauty: '기타업체', academy: '기타업체', interior: '기타업체', realty: '기타업체', medical: '기타업체', etc: '기타업체'
  };
  var SU_ROUTE = {
    tow: '렉카 전용 · 출동 · 견적/청구', cargo: '화물 전용 · 운송료 · 정산', personal: '내 차 · 긴급출동 · 기본 비서',
    bodyshop: '공업사 전용 · 정비 · 부품', logistics: '물류 전용 · 운송료 · 정산', taksong: '탁송 전용 · 대리운전 · 배차',
    carwash: '내 가게 · 메뉴 · 자체 검색 노출', food: '내 가게 · 메뉴 · 자체 검색 노출', beauty: '내 가게 · 메뉴 · 자체 검색 노출',
    academy: '내 가게 · 메뉴 · 자체 검색 노출', interior: '내 가게 · 메뉴 · 자체 검색 노출', realty: '내 가게 · 메뉴 · 자체 검색 노출',
    medical: '내 가게 · 메뉴 · 자체 검색 노출', etc: '내 가게 · 메뉴 · 자체 검색 노출'
  };
  var SU_LABEL = { tow: '견인·렉카', cargo: '화물차', personal: '개인', bodyshop: '공업사·정비', logistics: '물류회사', taksong: '탁송·대리',
    carwash: '세차·광택', food: '분식·음식점', beauty: '미용·네일', academy: '학원·헬스', interior: '인테리어·설비', realty: '부동산·숙박', medical: '병원·상담', etc: '기타 업종' };
  var SU_TXT_KEY = 'rk940_su_txt_v1';
  function suTxt() { try { return sessionStorage.getItem(SU_TXT_KEY) || ''; } catch (e) { return SU6._txt || ''; } }
  function suSetTxt(t) { SU6._txt = t; }
  function suBuild() {
    var tel = id('rk44su-tel'); if (!tel || tel.getAttribute('data-rk940su') === '1') return;
    var card = tel.closest('.rk44-card') || tel.closest('.rk44'); if (!card) return;
    tel.setAttribute('data-rk940su', '1');
    tel.setAttribute('placeholder', '');
    tel.setAttribute('data-rk940-phskip', '1');
    /* 옛 분류 그리드·라벨·동의 체크행·기타 입력칸 숨김 (수동 8선택은 고치기 때만) */
    var cats = card.querySelector('.rk44-cats'); if (cats) { cats.hidden = true; cats.style.display = 'none'; }
    if (cats && cats.parentNode) {
      var lb = cats.parentNode.querySelector('.rk44-lb'); if (lb) lb.style.display = 'none';
    }
    var etcw = id('rk44su-etcwrap'); if (etcw) etcw.hidden = true;
    var cons = card.querySelector('.rk44-consent'); if (cons) cons.style.display = 'none';
    var sub = card.querySelector('.rk44-sub'); if (sub && !/저장된 내 차 정보/.test(sub.textContent || '')) sub.textContent = '연락처와 업종만 적거나 말하면 끝나요';
    /* 한 줄 글·말 입력 칸 */
    var box = document.createElement('div'); box.id = 'rk940SuBox'; box.className = 'rk940-su';
    box.innerHTML = '<label class="rk940-su-lb" for="rk940SuTrade">업종 한 줄 — 글로 적거나 말로 하세요 <em>하나만</em></label>'
      + '<div class="rk940-su-row"><input id="rk940SuTrade" type="text" autocomplete="off" enterkeyhint="done" data-rk940-phskip="1" '
      +   'placeholder="예: 분식집, 김밥집, 화물차, 렉카, 세차장, 승용차 차주" aria-label="업종 한 줄 입력">'
      +   '<button type="button" id="rk940SuMic" class="rk940-su-mic" aria-label="말로 입력">말로</button></div>'
      + '<div id="rk940SuPrev" class="rk940-su-prev" hidden></div>'
      + '<div id="rk940SuAsk" class="rk940-su-ask" hidden></div>'
      + '<div id="rk940SuManual" class="rk940-su-man" hidden></div>'
      + '<div id="rk940SuCustomW" class="rk940-su-custw" hidden><input id="rk940SuCustom" type="text" autocomplete="off" placeholder="업체 이름 예: 우리출장정비"><button type="button" id="rk940SuCustomOk" class="rk940-su-ok">이 이름으로 확정</button></div>';
    var field = tel.closest('.rk44-field') || tel.parentNode;
    if (field && field.parentNode) field.parentNode.insertBefore(box, field.nextSibling); else card.appendChild(box);
    /* 수동 8개 (고치기 때만) */
    var man = box.querySelector('#rk940SuManual');
    var mh = '<div class="rk940-su-mhd">직접 골라 주세요 <small>8가지 중 하나</small></div><div class="rk940-su-mgrid">';
    SU8.forEach(function (o, i) { mh += '<button type="button" class="rk940-su-mopt" data-rk940su="' + i + '">' + o.k + '</button>'; });
    mh += '</div>';
    man.innerHTML = mh;
    SU6.built = 1;
    /* 입력 → 실시간 예상 분류 */
    var inp = box.querySelector('#rk940SuTrade');
    /* #260010 — 예시 글은 placeholder 로만, 실제 입력값은 빈칸으로 시작해 바로 입력·음성 입력 가능 */
    inp.value = '';
    inp.addEventListener('input', function () { suSetTxt(inp.value); suClassify(inp.value, false); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); suClassify(inp.value, true); } });
    box.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var o = t.closest('[data-rk940su]');
      if (o) { e.preventDefault(); e.stopPropagation(); suPickManual(Number(o.getAttribute('data-rk940su'))); return; }
      if (t.closest('#rk940SuMic')) { e.preventDefault(); e.stopPropagation(); suMic(); return; }
      if (t.closest('#rk940SuYes')) { e.preventDefault(); e.stopPropagation(); suApply(SU6.last, null, true); return; }
      if (t.closest('#rk940SuFix')) { e.preventDefault(); e.stopPropagation(); suOpenManual(); return; }
      if (t.closest('#rk940SuCustomOk')) { e.preventDefault(); e.stopPropagation(); suCustomOk(); return; }
    }, true);
    if (inp.value) suClassify(inp.value, false);
  }
  function suClassify(text, loud) {
    text = clean(text);
    var prev = id('rk940SuPrev'), ask = id('rk940SuAsk'); if (!prev) return false;
    if (!text) { prev.hidden = true; prev.innerHTML = ''; if (ask) ask.hidden = true; SU6.last = null; return false; }
    var res = null;
    try { if (window.__rk931 && window.__rk931.classify) res = window.__rk931.classify(text); } catch (e0) { res = null; }
    var indId = (res && res.id) || 'etc';
    var via = res ? (res.src || 'local') : 'none';
    var label = SU_LABEL[indId] || (res && res.label) || '기타 업종';
    var route = SU_ROUTE[indId] || '내 가게 · 메뉴 · 자체 검색 노출';
    var pick = SU_BY_IND[indId] || '기타업체';
    var askName = (pick === '기타업체' && label && label !== '기타 업종') ? label : pick;
    SU6.last = { text: text, ind: indId, label: label, route: route, via: via, pick: pick, askName: askName };
    SU6.classified++;
    prev.hidden = false;
    prev.innerHTML = '<b>자동 분류: ' + esc940(label) + '</b> · 이동 경로: ' + esc940(route);
    if (ask) {
      ask.hidden = false;
      ask.innerHTML = '<span class="rk940-su-q">‘<b>' + esc940(askName) + '</b>’' + josaRo940(askName) + ' 맞출까요?</span>'
        + '<span class="rk940-su-btns"><button type="button" id="rk940SuYes" class="rk940-su-yes">맞아요</button>'
        + '<button type="button" id="rk940SuFix" class="rk940-su-fix">고치기</button></span>';
    }
    try { window.__rk940SuPreview = SU6.last; } catch (e1) {}
    if (loud) { try { if (navigator.vibrate) navigator.vibrate(6); } catch (e2) {} }
    return true;
  }
  function esc940(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  /* v941 (292③) — 한국어 조사 «으로 / 로»: 받침 없음 → 로 · 받침 ㄹ → 로 · 그 외 받침 → 으로
     (화물차로 · 개인으로 · 분식·음식점으로 · 견인업체로 · 서울로) */
  function josaRo940(word) {
    var s = String(word == null ? '' : word).replace(/<[^>]*>/g, '').replace(/[\s'"\u2018\u2019\u201c\u201d()\[\]{}<>·・.,!?~\-]/g, '');
    if (!s) return '로';
    var c = s.charCodeAt(s.length - 1);
    if (c >= 0xAC00 && c <= 0xD7A3) {
      var jong = (c - 0xAC00) % 28;
      if (jong === 0) return '로';        /* 받침 없음 */
      if (jong === 8) return '로';        /* 받침 ㄹ */
      return '으로';
    }
    if (c >= 0x3131 && c <= 0x318E) {     /* 자모 낱자 */ return (c === 0x3139) ? '로' : '으로'; }
    if (c >= 0x30 && c <= 0x39) return '으로';   /* 숫자(0~9 받침) — 예: 5톤(톤)… 숫자 단독은 '으로' */
    return '로';
  }
  function suRk44Set(code, custom) {
    var card = id('rk44su-tel') ? id('rk44su-tel').closest('.rk44-card') || id('rk44su-tel').closest('.rk44') : null; if (!card) return false;
    var btn = card.querySelector('.rk44-cat[data-cat="' + code + '"]');
    if (btn) btn.click();
    if (code === 'etc') {
      var cu = id('rk44su-custom');
      if (cu) { cu.value = custom || ''; cu.dispatchEvent(new Event('input', { bubbles: true })); }
    }
    var ck = id('rk44su-consent');
    if (ck && !ck.checked) { ck.checked = true; ck.dispatchEvent(new Event('change', { bubbles: true })); }
    return true;
  }
  function suApply(pick, manualOpt, fromYes) {
    var card = id('rk44su-tel') ? (id('rk44su-tel').closest('.rk44-card') || id('rk44su-tel').closest('.rk44')) : null; if (!card) return false;
    var code = '', custom = '', indId = '', pickName = '';
    if (manualOpt) {
      code = manualOpt.code; custom = (manualOpt.custom === true) ? '' : (manualOpt.custom || ''); indId = manualOpt.ind; pickName = manualOpt.k;
      if (manualOpt.custom === true) { suOpenManual(true); var cw = id('rk940SuCustomW'); if (cw) { cw.hidden = false; try { id('rk940SuCustom').focus(); } catch (e0) {} } SU6.pendingOpt = manualOpt; return true; }
    } else {
      if (!pick) return false;
      pickName = pick.askName || pick.pick; indId = pick.ind;
      var o = null; for (var i = 0; i < SU8.length; i++) if (SU8[i].k === (pick.askName || pick.pick)) o = SU8[i];
      if (!o) { o = { k: '기타업체', code: 'etc', ind: 'etc', custom: pick.label }; }
      code = o.code; custom = (o.custom === true) ? pick.label : (o.custom || pick.label || '');
      if (code !== 'etc') custom = '';
      if (code === 'etc' && (pick.label === '기타 업종' || !pick.label)) custom = pick.text;
    }
    suRk44Set(code, custom);
    SU6.confirmed++; SU6.last = SU6.last || {}; SU6.last.confirmed = { pick: pickName, code: code, custom: custom, ind: indId, at: now() };
    try { if (window.__rk931) { if (indId && indId !== 'etc') window.__rk931.setInd(indId); else window.__rk931.resetInd(); } } catch (e1) {}
    try { window.__rk940Signup = { confirmed: SU6.last.confirmed, text: suTxt() }; } catch (e2) {}
    var ask = id('rk940SuAsk'); if (ask) ask.innerHTML = '<span class="rk940-su-done">확정: <b>' + esc940(pickName) + '</b> — 신분증 카드와 전용 메뉴로 연결됐어요</span><span class="rk940-su-btns"><button type="button" id="rk940SuFix" class="rk940-su-fix">바꾸기</button></span>';
    var man = id('rk940SuManual'); if (man) man.hidden = true;
    return true;
  }
  function suOpenManual(keepCustom) {
    var man = id('rk940SuManual'); if (!man) return;
    man.hidden = false; SU6.fixes++;
    var cw = id('rk940SuCustomW'); if (cw && !keepCustom) cw.hidden = true;
  }
  function suPickManual(i) {
    var o = SU8[i]; if (!o) return;
    suApply(null, o, false);
  }
  function suCustomOk() {
    var inp = id('rk940SuCustom'); if (!inp) return;
    var nm = clean(inp.value); if (!nm) { try { inp.focus(); } catch (e0) {} return; }
    suRk44Set('etc', nm);
    var ask = id('rk940SuAsk'); if (ask) ask.innerHTML = '<span class="rk940-su-done">확정: <b>' + esc940(nm) + '</b> — 신고된 업체 이름으로 연결됐어요</span><span class="rk940-su-btns"><button type="button" id="rk940SuFix" class="rk940-su-fix">바꾸기</button></span>';
    var cw = id('rk940SuCustomW'); if (cw) cw.hidden = true;
    try { window.__rk940Signup = { confirmed: { pick: '기타업체', code: 'etc', custom: nm, ind: 'etc', at: now() }, text: suTxt() }; } catch (e1) {}
  }
  function suMic() {
    SU6.mic++;
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var inp = id('rk940SuTrade');
    if (!SR || !inp) { try { inp && inp.focus(); } catch (e0) {} return false; }
    try {
      var r = new SR(); r.lang = 'ko-KR'; r.interimResults = true; r.continuous = false;
      r.onresult = function (ev) { var t = ''; for (var i = 0; i < ev.results.length; i++) t += ev.results[i][0].transcript; inp.value = t; suSetTxt(t); suClassify(t, false); };
      r.onend = function () { try { suClassify(inp.value, true); } catch (e1) {} };
      r.start();
      return true;
    } catch (e2) { return false; }
  }
  function signupFlow() { try { suBuild(); } catch (e0) { logErr('su', e0); } }
  var SU_PH = '예: ';
  var SU_PH_EX = '분식집, 김밥집, 화물차, 렉카, 세차장, 승용차 차주';
  var SU_PHT = { on: false, at: 0 };
  function suPhTick() {
    var i = id('rk940SuTrade'); if (!i) return;
    if (i.value || document.activeElement === i) return;
    var t = now();
    if (!SU_PHT.at) { SU_PHT.at = t; SU_PHT.on = true; }
    if (t - SU_PHT.at >= 1000) { SU_PHT.at = t; SU_PHT.on = !SU_PHT.on; }
    var txt = SU_PH + (SU_PHT.on ? '┃ ' : '  ') + SU_PH_EX;
    if (i.getAttribute('placeholder') !== txt) i.setAttribute('placeholder', txt);
  }

  /* 초간편 가입(rk-admin-44) 전화번호 칸: 잘린 타이핑 예시(010-0000-00…) 제거 → 010- 고정 + 1초 굵은 커서 */
  function signupTrim() {
    var t = id('rk44su-tel'); if (!t) return;
    if (t.getAttribute('placeholder')) t.setAttribute('placeholder', '');
    if (t.getAttribute('maxlength') !== '13') t.setAttribute('maxlength', '13');
    signupFlow();
  }

  /* ══════════════════════════════════════════════════════════════════════════
     S4 (내 정보) — 내부 사업 검토 메모(요금 기준…)를 일반 노출에서 숨기고 관리자 전용 접힘 카드 안으로 이동
     ══════════════════════════════════════════════════════════════════════════ */
  var MEMO = { moved: 0, hidden: 0 };
  function memoMove() {
    var pls = qa('.rk924-priceline');
    if (!pls.length) return false;
    var adm = id('rk909AdminMenu');
    for (var i = 0; i < pls.length; i++) {
      var pl = pls[i];
      if (!adm) {
        if (pl.style.display !== 'none') { pl.style.display = 'none'; MEMO.hidden++; }
        continue;
      }
      if (pl.getAttribute('data-rk940-moved') === '1' && pl.closest && pl.closest('#rk940AdminMemo')) continue;
      pl.setAttribute('data-rk940-moved', '1');
      pl.style.display = '';
      var box = id('rk940AdminMemo');
      if (!box || !box.parentNode || box.parentNode !== adm) {
        box = document.createElement('div'); box.id = 'rk940AdminMemo'; box.className = 'rk940-admemo';
        var cap = document.createElement('div'); cap.className = 'rk940-admemo-cap';
        cap.textContent = '관리자 참고 메모 — 사업 검토용 · 손님 화면 비공개';
        box.appendChild(cap); adm.appendChild(box);
      }
      box.appendChild(pl);
      MEMO.moved++;
    }
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     S5 (내 정보) — «세무 알림함 열기 · 부가세 신고 기간» 열기 ↔ 닫기 토글 (같은 버튼을 다시 누르면 닫힘)
     ══════════════════════════════════════════════════════════════════════════ */
  var TAXT = { opens: 0, closesByToggle: 0, labelN: 0 };
  function taxSheetOpen() { var sh = id('rk916TaxSheet'); return !!(sh && !sh.hidden); }
  function taxLabelSync() {
    var tx = id('rk916TaxOpenTx'); if (!tx) return;
    var open = taxSheetOpen();
    var want = open ? '세무 알림함 닫기' : (/^세무 알림함 닫기/.test(tx.textContent || '') ? '세무 알림함 열기' : tx.textContent);
    if (tx.textContent !== want) { tx.textContent = want; TAXT.labelN++; }
    var btn = id('rk916TaxOpen'); if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }
  try {
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var b = t.closest('#rk916TaxOpen'); if (!b) return;
      if (!taxSheetOpen()) { TAXT.opens++; setTimeout(taxLabelSync, 60); return; }   /* 열기 — 기존 열림 동작에 맡김 */
      e.preventDefault(); e.stopPropagation(); try { e.stopImmediatePropagation(); } catch (eSi) {}
      TAXT.closesByToggle++;
      var back = id('rk916TaxBack');
      if (back) { try { back.click(); } catch (e0) {} }
      else { var sh = id('rk916TaxSheet'); if (sh) sh.hidden = true; try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk916tax'); } catch (e1) {} }
      setTimeout(taxLabelSync, 60);
    }, true);
  } catch (eTax) {}

  /* ══════════════════════════════════════════════════════════════════════════
     S6 (통합 화면 docset · 275) — 위치·거리 기반 출발·도착 시각 자동 (사용자 수정 가능)
       · rk819 계산서 «견인 시작 · 도착 일시»(#r819Start · #r819End) 칸에 지금 시각 + 거리로 계산한 도착 시각을 자동으로 채운다
       · 사용자가 직접 고치면 그 값을 그대로 둔다(자동 덮어쓰기 0)
     ══════════════════════════════════════════════════════════════════════════ */
  var DS = { fills: 0, edits: 0, reauto: 0, lastFill: null, bound: 0 };
  function p2(n) { return ('0' + n).slice(-2); }
  function dsTimeFmt(d) { return d.getFullYear() + '.' + p2(d.getMonth() + 1) + '.' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()); }
  function dsTimeParse(s) {
    var m = /(\d{4})[.\-](\d{1,2})[.\-](\d{1,2})?\s*(\d{1,2}):(\d{2})/.exec(String(s || ''));
    if (m) { var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3] || 1), Number(m[4]), Number(m[5])); if (!isNaN(d.getTime())) return d; }
    var t = /(\d{1,2}):(\d{2})/.exec(String(s || ''));
    if (t) { var n = new Date(); n.setHours(Number(t[1]), Number(t[2]), 0, 0); return n; }
    return null;
  }
  function dsTravelMin(km) { km = Number(km) || 0; return km > 0 ? Math.max(15, Math.round(km / 40 * 60)) : 30; }
  function dsArrival(startStr, km) { var d = dsTimeParse(startStr); if (!d) return ''; d = new Date(d.getTime() + dsTravelMin(km) * 60000); return dsTimeFmt(d); }
  function dsField(k, v) { try { if (window.__talk && window.__talk.dsSetField) window.__talk.dsSetField(k, v); } catch (e0) {} }
  function dsBindTimes() {
    if (DS.bound) return; var host = id('rk819Host'); if (!host) return;
    DS.bound = 1;
    host.addEventListener('input', function (e) {
      var t = e.target; if (!t) return;
      if (t.id === 'r819Start') { DS.edits++; dsField('towStart', t.value); dsField('timesAuto', '0'); }
      else if (t.id === 'r819End') { DS.edits++; dsField('towEnd', t.value); dsField('timesAuto', '0'); }
    }, true);
  }
  function dsTick() {
    var view = ''; try { view = (window.__talk && window.__talk.state && window.__talk.state.view) || ''; } catch (e0) {}
    var on = (view === 'docset');
    if (on !== H.classList.contains('rk940-ds')) H.classList.toggle('rk940-ds', on);
    /* 레키 구술(#rkOrb)이 서류 제목·내용을 덮지 않게: 통합 서류 화면에서는 숨김(인라인 !important 로 확실히) */
    try {
      var orb = id('rkOrb');
      if (orb) {
        if (on) {
          if (orb.style.getPropertyValue('display') !== 'none') { orb.style.setProperty('display', 'none', 'important'); orb.style.setProperty('visibility', 'hidden', 'important'); orb.setAttribute('data-rk940-hid', '1'); }
        } else if (orb.getAttribute('data-rk940-hid') === '1') {
          orb.style.removeProperty('display'); orb.style.removeProperty('visibility'); orb.removeAttribute('data-rk940-hid');
        }
      }
    } catch (eOrb) {}
    if (!on) return;
    dsBindTimes();
    var st = {}; try { st = window.__talkDSState || {}; } catch (e1) {}
    var km = Number(st.km) || 0;
    if (!st.towStart) {
      var depT = dsTimeFmt(new Date()); var arrT = dsArrival(depT, km);
      dsField('towStart', depT); dsField('towEnd', arrT); dsField('timesAuto', '1');
      DS.fills++; DS.lastFill = { dep: depT, arr: arrT, km: km, at: now() };
      var si = id('r819Start'), ei = id('r819End'); if (si && !si.value) si.value = depT; if (ei && !ei.value) ei.value = arrT;
    } else if (String(st.timeAuto) === '1' && km > 0) {
      /* 자동 모드면 거리가 바뀔 때 도착 시각을 다시 맞춘다(사용자가 직접 고쳤으면 그대로) */
      var want = dsArrival(st.towStart, km);
      if (want && want !== st.towEnd) { dsField('towEnd', want); DS.reauto++; var ei2 = id('r819End'); if (ei2 && document.activeElement !== ei2) ei2.value = want; }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     시작 · 주기 tick
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { ensureHead(); } catch (e1) { logErr('head', e1); }
    try { ensureZoom(); } catch (e2) { logErr('zoom', e2); }
    try { bindBubbles(); bindChatTap(); } catch (e3) { logErr('bub', e3); }
    try { kbTick(); } catch (e4) { logErr('kb', e4); }
    try { plusTick(); } catch (e5) { logErr('plus', e5); }
    try { ensureDown(); downTick(); } catch (e6) { logErr('down', e6); }
    try { fitGlassTabs(); } catch (e7) { logErr('fit', e7); }
    try { memoMove(); } catch (e8) { logErr('memo', e8); }
    try { taxLabelSync(); } catch (e9) { logErr('tax', e9); }
    try { dsTick(); } catch (e10) { logErr('ds', e10); }
    try { dateDividerTick(); } catch (e11) { logErr('date', e11); }
    try { signupTrim(); suPhTick(); } catch (e12) { logErr('su', e12); }
    if (ACT.open && ACT.row && !ACT.row.isConnected) closeActs();
  }
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick(); } catch (eI) {}
  try { setInterval(tick, 180); } catch (eT) {}

  window.__rk940 = {
    ver: V,
    state: function () {
      return {
        ver: V, ticks: S.ticks, errors: S.errors.slice(-5), phone: { focused: S.phone.focused, fixed: S.phone.fixed },
        head: { video: S.head.video, playing: S.head.playing, fallback: S.head.fallback, reacts: S.head.reacts, lastReactAt: S.head.lastReactAt,
          inChat: inChat(), vidState: (function () { try { var b = q('#chatPane .rk71-head .rk71-id'); return b ? (b.getAttribute('data-rk940-vid') || (b.classList.contains('rk940-von') ? 'playing' : 'pending')) : ''; } catch (e) { return ''; } })(),
          height: (function () { try { var h = q('#chatPane .rk71-head'); return h ? Math.round(h.getBoundingClientRect().height) : 0; } catch (e) { return 0; } })() },
        zoom: { chat: chatScaleNow(), voice: S.zoom.voice, dirs: S.zoom.dirs, voiceRoom: voiceRoomOpen() },
        bubble: { actOpen: ACT.open, acts: S.bubble.acts, swipes: S.bubble.swipes, actOpenN: S.bubble.actOpen, lastAct: S.bubble.lastAct, rows: qa('#bubbles .tr-msg').length },
        kb: { armed: S.kb.armed, opens: S.kb.opens, closedByBack: S.kb.closedByBack, closedByTap: S.kb.closedByTap, closedByBlur: S.kb.closedByBlur, open: kbOpenNow() },
        down: { on: !!(id('rk940Down') && id('rk940Down').classList.contains('on')), shown: S.down.shown, clicks: S.down.clicks },
        plus: { rebuilt: S.plus.rebuilt, items: qa('#rk71PlusPop [data-rk940-p]').length, clicks: S.plus.clicks, open: !!(id('rk71PlusPop') && id('rk71PlusPop').classList.contains('is-on')),
          keys: plusKeys(), edit: !!S.plus.edit, cat: qa('#rk71PlusPop [data-rk944-cat]').length, saved: S.plus.saved || 0, edits: S.plus.edits || 0, lastPick: S.plus.lastPick || null, tel: S.plus.tel || 0,
          camInput: (function () { var c = id('rk944CamFile'); return c ? { accept: c.getAttribute('accept'), capture: c.getAttribute('capture'), type: c.type } : null; })(),
          galInput: (function () { var g = id('rk944GalFile'); return g ? { accept: g.getAttribute('accept'), capture: g.getAttribute('capture'), multiple: !!g.multiple, type: g.type } : null; })() },
        glassFit: { shrunk: S.glassFit.shrunk }, memo: { moved: MEMO.moved, hidden: MEMO.hidden },
        tax: { opens: TAXT.opens, closesByToggle: TAXT.closesByToggle, sheetOpen: taxSheetOpen(), label: (function () { try { return (id('rk916TaxOpenTx') || {}).textContent || ''; } catch (e) { return ''; } })() },
        ds: { on: H.classList.contains('rk940-ds'), fills: DS.fills, edits: DS.edits, reauto: DS.reauto, lastFill: DS.lastFill, timesBox: !!id('rk940Times'),
          towStart: (window.__talkDSState || {}).towStart || '', towEnd: (window.__talkDSState || {}).towEnd || '', insNo: (window.__talkDSState || {}).insNo || '', page: (window.__talkDSState || {}).page },
        date: { added: DATE.added, divs: qa('#bubbles .rk71-date').length, times: qa('#bubbles .rk928-meta').length },
        signup: { built: SU6.built, classified: SU6.classified, confirmed: SU6.confirmed, fixes: SU6.fixes, last: SU6.last, mic: SU6.mic, box: !!id('rk940SuBox') }
      };
    },
    memoMove: memoMove,
    suClassify: suClassify, suApply: suApply, suPickManual: suPickManual, suOpenManual: suOpenManual, josaRo: josaRo940,
    head: headReact,
    react: headReact,
    zoom: applyZoom,
    plusItems: function () { return qa('#rk71PlusPop [data-rk940-p]').map(function (e) { return { k: e.getAttribute('data-rk940-p'), tx: clean(e.innerText), r: (function () { var b = e.getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; })() }; }); },
    plusRun: plusRun,
    plusKeys: plusKeys,
    plusEdit: function (on) { S.plus.edit = !!on; var p = id('rk71PlusPop'); if (p) renderPlus(); return !!S.plus.edit; },
    plusSetKeys: function (arr) { var k = plusKeys(); k = Array.isArray(arr) ? arr.filter(function (x) { return !!PLUS_BY_K[x]; }) : k; plusSaveKeys(k); var p = id('rk71PlusPop'); if (p) renderPlus(); return k; },
    acts: function (i) { var rows = qa('#bubbles .tr-msg').filter(function (r) { return !r.classList.contains('sys'); }); var row = rows[Number(i)] || rows[rows.length - 1]; if (!row) return false; openActs(row); return true; },
    closeActs: closeActs,
    doAct: doAct,
    swipe: function (dir, i) { var rows = qa('#bubbles .tr-msg').filter(function (r) { return !r.classList.contains('sys'); }); var row = rows[Number(i)] || rows[rows.length - 1]; if (!row) return false; ACT.row = row; S.bubble.swipes++; return doAct(dir < 0 ? 'copy' : 'reply'); },
    kbClose: kbCloseBy,
    tick: tick
  };
  try { window.__rk940Ready = now(); } catch (eR) {}
})();
