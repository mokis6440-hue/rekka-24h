/*! rk-v825.js — v825 미리보기 (로컬 전용 · 커밋·푸시·배포 없음 · worker.js 무수정 · HEAD f3e043f 유지)
   · rk-v819/rk-v820/rk-v823/rk-v824 무수정 — 덧씌우기 보조 레이어(rk-v825.css 와 함께)
   ① 문서 세트(1 동의서 · 2 계산서) 소분류 전체화면 시트 (#rk825Sheet)
       · 기본 화면은 v823 그대로 «접힘 카드 목록 + 하단 작성된 완료표»
       · 어느 소분류 카드든 탭하면(사고 차량·공급자 정보 / 피견인차 · 공급자 · 견인차 · 견인운임 · 할증적용 · 하체작업 ·
         구난장비 · 안전조치 · 추가장비사용료·시간당 사용시간 / 1 동의서 요금 세부 내역 5행) 인라인 아코디언 대신
         해당 입력 화면만 100% 전체화면 시트(0,0 · 100vw × 100dvh)로 연다.
       · 시트는 원래 입력 DOM 노드를 그대로 옮겨 온다(복제 아님 → 기존 이벤트·id·4갈래 입력(사진/갤러리/손글씨/문자)
         · 칩 · 스테퍼 · rk-v819 위임 핸들러 100% 그대로 동작). 닫으면 원래 카드 자리로 정확히 되돌린다.
       · 상단 바: ‹ 뒤로 + 큰 제목 + 입력 요약 1줄 (밝은 반투명 유리 · 시원한 스카이·시안 구분색)
       · 하단 고정 바: [저장하고 돌아가기] 큰 버튼 → 시트 닫힘 + 작성된 완료표(#rk820InvSheet) 실시간 갱신
       · LIFO: 시트가 열린 상태에서 뒤로가기/‹ 뒤로 → 정확히 직전 탭(1 동의서 또는 2 계산서)으로 복귀(문서 세트 안 닫힘)
       · rkStack key 'rk825sheet' 1겹 · 4갈래 입력 시트(#rk819Pick, z40)는 시트(z30) 위에 뜸
       · 좌우 스와이프 제외(data-rk823-noswipe) — 시트 안에서 스와이프해도 페이지 안 넘어감
   ② «말로 다 한다» 음성방(#rk816lRoom) 고품격 이퀄라이저 (#rk825EqCv canvas 60fps)
       · 좌우 대칭 슬림 라운드 바 44개 + 하단 유리 반사(미러 페이드) + 부드러운 그라데이션 네온 글로우
       · 뒤에 잔잔히 겹치는 멀티 레이어 실크 웨이브폼 3겹
       · 상태별: 대기 딥블루~시안 / 듣기 에메랄드~민트 / 말하기 코랄~마젠타~골드
       · 방 닫힘 · document.hidden → rAF 정지 · prefers-reduced-motion → 정지 정적 1프레임
   ③ 바로출동 → 내 위치 전송 → ② 렉카연대 접수 시트 — [지인 연락처] · [공유하기] 2열 빠른 버튼 (#166352)
       · [렉카연대 접수하기] 바로 위 · 1탭 즉시 실행(기존 #dvSubFriend / #dvSubShare 연동 · ‹ 3가지 선택으로 건너뜀)
       · 지인 연락처 → ① 친구·가족 패널(#dvSubFriend) 바로 이동 / 공유하기 → navigator.share 있으면 즉시 실행 · 없으면 #dvSubShare 패널 바로 이동
   ④ «말로 다 한다» 음성방 위로 화면이 열릴 때 방 가림 가드 (#166385)
       · 바로출동(#goNow)·CCTV 4+1·카메라·노래방 등 view 를 바꾸지 않고 위에 뜨는 화면 → 방 숨김(.rk825-away · data-pos='rk825-away')
         → 열린 화면이 전면 · v824 전면 플로팅 ● LIVE 톡/마이크가 그 위에 · 뒤로가기 1번 = 열린 화면만 닫힘 → 방 자동 복귀(LIFO)
   ⑤ 음성방 안에서만 레키 캐릭터 이미지 숨김 (#166397 · #166406) — 원형 안·밖 모두 · .rk825-nochar 클래스 토글(CFG.hideChar · ?hidechar=0 · __rk825.setHideChar)
       · 삭제 아님(복원 가능) · 다른 화면(홈·인트로·채팅) 레키는 절대 건드리지 않음 · 방엔 고품격 마이크 링 + 이퀄라이저 + 오로라·별똥별만
*/
(function () {
  'use strict';
  if (window.__rk825) return;
  var V = '825';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function view() { try { var t = T(); return (t && t.state && t.state.view) || ''; } catch (e) { return ''; } }
  function log(k, v) { try { window['__rk825' + k] = v; } catch (e) {} }
  function docsetOn() { try { return view() === 'docset'; } catch (e) { return false; } }
  function currentPage() {
    try {
      if (window.__rk819 && typeof window.__rk819.state === 'function') {
        var p = Number(window.__rk819.state().page) || 0;
        return p >= 1 ? 1 : 0;
      }
    } catch (e0) {}
    try { var w = id('dsWrap'); var p2 = Number(w && w.getAttribute('data-dspage')) || 0; return p2 >= 1 ? 1 : 0; } catch (e1) { return 0; }
  }

  /* ══ 뒤로가기 LIFO 스택 (rk-v823/rk-v819 와 같은 형식 · qtalk.rkStack 공용) ══ */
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
  /* 히스토리 이동 없이 조용히 그 겹만 제거(페이지 전환 · 문서 세트 이탈 시 정합 보정) */
  function stackDrop(key) {
    var t = T(); if (!t || !t.rkStack) return false;
    var st = t.rkStack; var i = -1;
    for (var k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i < 0) return false;
    st.splice(i, 1);
    var top = st.length ? st[st.length - 1] : null;
    try { history.replaceState({ rkTalk: 1, d: st.length, k: top ? top.key : '' }, '', location.href); } catch (e0) {}
    try { window.__talkNavDepth = st.length; window.__talkNavPath = stackPath(); } catch (e1) {}
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ① 문서 세트 소분류 — 100% 전체화면 입력 시트
     ══════════════════════════════════════════════════════════════════════════ */
  var SEC = {
    car:       { card: '.rk820-fold[data-rk820fold="car"]', body: '.rk820-fold-b', title: '사고 차량·공급자 정보', ic: '🚗', kind: 'car' },
    own:       { card: '.r819-big[data-r819big="own"]',    body: '.bb', title: '피견인차', ic: '🚛', kind: 'big' },
    sup:       { card: '.r819-big[data-r819big="sup"]',    body: '.bb', title: '공급자', ic: '🏢', kind: 'big' },
    trk:       { card: '.r819-big[data-r819big="trk"]',    body: '.bb', title: '견인차', ic: '🚚', kind: 'big' },
    'c-tow':   { card: '.r819-acc[data-r819acc="c-tow"]',  body: '.acc-b', title: '견인운임', ic: '🚛', kind: 'acc' },
    'c-crane': { card: '.r819-acc[data-r819acc="c-crane"]', body: '.acc-b', title: '구난장비', ic: '🏗️', kind: 'acc' },
    'c-body':  { card: '.r819-acc[data-r819acc="c-body"]', body: '.acc-b', title: '하체작업', ic: '🔧', kind: 'acc' },
    'c-sur':   { card: '.r819-acc[data-r819acc="c-sur"]',  body: '.acc-b', title: '할증', ic: '⚡', kind: 'acc' },
    'c-extra': { card: '.r819-acc[data-r819acc="c-extra"]', body: '.acc-b', title: '추가 실비', ic: '🧾', kind: 'acc' },
    'f-tow':   { card: '.r819-acc[data-r819acc="f-tow"]',  body: '.acc-b', title: '견인운임', ic: '🚛', kind: 'acc' },
    'f-sur':   { card: '.r819-acc[data-r819acc="f-sur"]',  body: '.acc-b', title: '할증적용', ic: '⚡', kind: 'acc' },
    'f-body':  { card: '.r819-acc[data-r819acc="f-body"]', body: '.acc-b', title: '하체작업', ic: '🔧', kind: 'acc' },
    'f-crane': { card: '.r819-acc[data-r819acc="f-crane"]', body: '.acc-b', title: '구난장비', ic: '🏗️', kind: 'acc' },
    'f-safety': { card: '.r819-acc[data-r819acc="f-safety"]', body: '.acc-b', title: '안전조치', ic: '🛡️', kind: 'acc' },
    amber:     { card: '#r819OtRow', body: '.acc-b', title: '추가장비사용료 · 시간당 사용시간', ic: '⏱', kind: 'amber' }
  };
  var SH = { open: false, key: '', title: '', card: null, body: null, ph: null, page: 0, built: false, opens: 0 };

  function ensureSheet() {
    if (SH.built && id('rk825Sheet')) return id('rk825Sheet');
    var wrap = id('dsWrap') || document.body;
    var el = id('rk825Sheet');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rk825Sheet'; el.className = 'rk825-sheet'; el.hidden = true;
      el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
      el.setAttribute('aria-labelledby', 'rk825ShTtl');
      el.setAttribute('data-rk823-noswipe', '1');
      el.innerHTML = ''
        + '<div class="rk825-sh-top">'
        + '  <button type="button" class="rk825-sh-back" id="rk825ShBack" aria-label="뒤로 — 직전 소분류 목록으로 돌아가기"><span class="chev" aria-hidden="true">‹</span>뒤로</button>'
        + '  <div class="rk825-sh-ttl">'
        + '    <div class="rk825-sh-ttlrow"><span class="rk825-sh-ic" id="rk825ShIc" aria-hidden="true">🏢</span><b id="rk825ShTtl">소분류</b><span class="rk825-sh-badge" id="rk825ShBadge">2 계산서</span></div>'
        + '    <span class="rk825-sh-sub" id="rk825ShSub"></span>'
        + '  </div>'
        + '</div>'
        + '<div class="rk825-sh-body" id="rk825ShBody"></div>'
        + '<div class="rk825-sh-foot"><button type="button" class="rk825-sh-save" id="rk825ShSave"><span aria-hidden="true">💾</span>저장하고 돌아가기</button></div>';
      wrap.appendChild(el);
    }
    SH.built = true;
    return el;
  }

  function isVisible(el) {
    if (!el) return false;
    try {
      if (el.hidden) return false;
      var r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return false;
      return el.offsetParent !== null;
    } catch (e) { return false; }
  }

  function sumOf(card) {
    if (!card) return '';
    if (card.id === 'r819OtRow' || card.classList.contains('amber')) {
      var q1 = id('r819OtQty'), q2 = id('r819OtAmt');
      var arr = [];
      if (q1 && String(q1.textContent || '').trim()) arr.push(String(q1.textContent).trim());
      if (q2 && String(q2.textContent || '').trim()) arr.push(String(q2.textContent).trim());
      return arr.join(' · ');
    }
    var parts = [];
    var s = card.querySelector('.rk820-fold-h .sum, .bh .sum, .acc-h .sub');
    if (s && String(s.textContent || '').trim()) parts.push(String(s.textContent).trim());
    var a = card.querySelector('.acc-h .amt, .acc-h .subtle');
    if (a && String(a.textContent || '').trim()) {
      var at = String(a.textContent).trim();
      if (parts.indexOf(at) < 0) parts.push(at);
    }
    return parts.join(' · ');
  }

  function refreshSheetHead() {
    if (!SH.open || !SH.card) return;
    var tEl = id('rk825ShTtl'); if (tEl && tEl.textContent !== SH.title) tEl.textContent = SH.title;
    var sEl = id('rk825ShSub');
    if (sEl) {
      var s = sumOf(SH.card);
      if (!s) s = '아직 입력 전 — 아래 칸을 채워 주세요';
      if (sEl.textContent !== s) sEl.textContent = s;
    }
    var b = id('rk825ShBadge');
    if (b) { var bt = (SH.page === 0 ? '1 동의서' : '2 계산서') + ' · 입력'; if (b.textContent !== bt) b.textContent = bt; }
  }

  function openSheet(key) {
    key = String(key || '');
    var sec = SEC[key]; if (!sec) return false;
    if (!docsetOn()) return false;
    var card = null;
    if (sec.card.charAt(0) === '#') card = id(sec.card.slice(1));
    else { var host = id('rk819Host'); card = host ? q(sec.card, host) : null; }
    if (!card) return false;
    if (!isVisible(card)) return false;
    var body = null;
    var kids = card.children;
    for (var i = 0; i < kids.length; i++) { if (kids[i].matches && kids[i].matches(sec.body)) { body = kids[i]; break; } }
    if (!body) return false;
    ensureSheet();
    if (SH.open) closeSheet(true);
    var page = currentPage();
    /* rk-v820 캡처 핸들러가 먼저 .open 을 토글했을 수 있으니 곧바로 되돌려 «목록은 접힘» 유지 */
    card.classList.remove('open');
    var hd = card.querySelector('.rk820-fold-h, .acc-h, .bh');
    if (hd) hd.setAttribute('aria-expanded', 'false');
    if (card.classList.contains('amber')) { var cv = card.querySelector('.cv'); if (cv) cv.textContent = '▸'; }
    /* 원래 자리 표시(comment) 후 실제 노드를 시트 본문으로 이동 — 복제 아님(위임 핸들러·id 그대로) */
    SH.ph = document.createComment('rk825:' + key);
    try { body.parentNode.insertBefore(SH.ph, body); } catch (e0) {}
    var bd = id('rk825ShBody');
    bd.innerHTML = '';
    bd.appendChild(body);
    var sheet = id('rk825Sheet');
    sheet.setAttribute('data-kind', sec.kind || 'acc');
    sheet.setAttribute('data-key', key);
    var ic = id('rk825ShIc'); if (ic) ic.textContent = sec.ic || '';
    SH.open = true; SH.key = key; SH.title = sec.title; SH.card = card; SH.body = body; SH.page = page; SH.opens++;
    refreshSheetHead();
    sheet.hidden = false;
    try { void sheet.offsetWidth; } catch (e1) {}
    sheet.classList.add('is-on');
    try { document.documentElement.classList.add('rk825-sheet-open'); } catch (e2) {}
    try { bd.scrollTop = 0; } catch (e3) {}
    stackPush('rk825sheet', function () { closeSheet(true); });
    log('SheetOpen', { key: key, page: page, at: now(), title: sec.title });
    return true;
  }

  function closeSheet(byBack) {
    if (!SH.open) return false;
    var key = SH.key;
    try {
      if (SH.ph && SH.ph.parentNode && SH.body) SH.ph.parentNode.insertBefore(SH.body, SH.ph);
      if (SH.ph && SH.ph.parentNode) SH.ph.parentNode.removeChild(SH.ph);
    } catch (e0) {}
    if (SH.card) {
      SH.card.classList.remove('open');
      var hd = SH.card.querySelector('.rk820-fold-h, .acc-h, .bh');
      if (hd) hd.setAttribute('aria-expanded', 'false');
      if (SH.card.classList.contains('amber')) { var cv = SH.card.querySelector('.cv'); if (cv) cv.textContent = '▸'; }
    }
    var sheet = id('rk825Sheet');
    if (sheet) { sheet.hidden = true; sheet.classList.remove('is-on'); sheet.removeAttribute('data-key'); }
    try { document.documentElement.classList.remove('rk825-sheet-open'); } catch (e1) {}
    SH.open = false; SH.key = ''; SH.title = ''; SH.card = null; SH.body = null; SH.ph = null;
    if (!byBack) stackRemove('rk825sheet');
    try { if (window.__rk819 && typeof window.__rk819.paint === 'function') window.__rk819.paint(); } catch (e2) {}
    log('SheetClose', { key: key, byBack: !!byBack, at: now() });
    return true;
  }

  /* 소분류 머리줄 클릭 가로채기 — 인라인 아코디언 대신 전체화면 시트 */
  var FOLD_H_SEL = '#rk819Host .rk820-fold > .rk820-fold-h, #rk819Host .r819-acc > .acc-h, #rk819Host .r819-big > .bh';
  function onDocClickCapture(e) {
    var t = e.target; if (!t || !t.closest) return;
    /* 바로출동 → 렉카연대 접수 시트 2열 빠른 버튼 (#166352) */
    if (t.closest('#dvRekkaFriend')) {
      e.preventDefault(); try { e.stopPropagation(); } catch (eQF0) {}
      try { if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (eQF1) {}
      quickFriend();
      return;
    }
    if (t.closest('#dvRekkaShare')) {
      e.preventDefault(); try { e.stopPropagation(); } catch (eQS0) {}
      try { if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (eQS1) {}
      quickShare();
      return;
    }
    if (t.closest && t.closest('#rk825ShBack')) {
      e.preventDefault();
      try { e.stopPropagation(); } catch (e0) {}
      closeSheet(false);
      return;
    }
    if (t.closest && t.closest('#rk825ShSave')) {
      e.preventDefault();
      try { e.stopPropagation(); } catch (e1) {}
      try { var tt = T(); if (tt && typeof tt.dsSync === 'function') tt.dsSync(); } catch (e2) {}
      closeSheet(false);
      log('SheetSave', { at: now() });
      return;
    }
    /* 시트 안 «요금표에서 수정 →» — 시트 닫고 해당 탭으로 이동(LIFO: dstab 겹이 위에 쌓임)
       · rk825sheet 겹 제거(history.back 1칸)가 끝난 뒤(dt) 탭 전환 겹을 쏼는다 → 뒤로가기 역순 그대로 */
    if (SH.open && t.closest('#rk825ShBody [data-r819goto]')) {
      var gb = t.closest('[data-r819goto]');
      var gp = Number(gb.getAttribute('data-r819goto')) || 0;
      e.preventDefault();
      try { e.stopPropagation(); } catch (e3) {}
      try { if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (e4) {}
      closeSheet(true);
      var didGo = false;
      var goPage = function () {
        if (didGo) return; didGo = true;
        try { var tg = T(); if (tg && typeof tg.dsSetPage === 'function') tg.dsSetPage(gp); } catch (e5) {}
      };
      try { window.addEventListener('popstate', function once() { window.removeEventListener('popstate', once); setTimeout(goPage, 40); }, { once: true }); } catch (e6) {}
      var removed = stackRemove('rk825sheet');
      if (!removed) goPage();
      else setTimeout(goPage, 260);
      log('SheetGoto', { to: gp, at: now(), removed: removed });
      return;
    }
    if (SH.open) {
      /* 시트가 열려 있는 동안 숨은 목록 머리줄 탭은 무시(시트가 화면을 덮음) */
      if (t.closest(FOLD_H_SEL)) { e.preventDefault(); try { e.stopPropagation(); } catch (e6) {} }
      return;
    }
    var h = t.closest(FOLD_H_SEL);
    if (!h) return;
    var card = h.closest('.rk820-fold, .r819-acc, .r819-big');
    if (!card) return;
    var key = card.getAttribute('data-rk820fold') || card.getAttribute('data-r819acc') || card.getAttribute('data-r819big') || (card.classList.contains('amber') ? 'amber' : '');
    if (!SEC[key]) return;
    e.preventDefault();
    try { e.stopPropagation(); } catch (e7) {}
    try { if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (e8) {}
    card.classList.remove('open');
    var hd = card.querySelector('.rk820-fold-h, .acc-h, .bh');
    if (hd) hd.setAttribute('aria-expanded', 'false');
    var ok = openSheet(key);
    log('FoldTapSheet', { key: key, opened: ok, at: now() });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ②-b «바로출동 → 내 위치 전송 → ② 렉카연대 접수» 시트 — [지인 연락처] · [공유하기] 2열 빠른 버튼 (#166352)
       · [렉카연대 접수하기] 바로 위에 나란히 · 1탭 즉시 실행(기존 #dvSubFriend / #dvSubShare 연동)
       · 지인 연락처 → ‹ 3가지 선택으로 거치지 않고 ① 친구·가족 패널(#dvSubFriend)로 바로 이동
       · 공유하기 → 폰 기본 공유 시트(navigator.share) 지원 시 즉시 실행(기존 #dvShareBtn 흐름) · 미지원 시 ③ 공유하기 패널(#dvSubShare)로 바로 이동
       · 기존 3가지 선택(#dvChoices) · 렉카연대 접수(#dvRekkaSubmit) 100% 그대로
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureRekkaQuick() {
    var sub = id('dvSubRekka'); if (!sub) return false;
    var box = id('rk825RekkaQuick');
    if (box && box.parentNode === sub && id('dvRekkaSubmit') && box.nextElementSibling === id('dvRekkaSubmit')) return true;
    if (!box) {
      box = document.createElement('div');
      box.id = 'rk825RekkaQuick'; box.className = 'rk825-rekka-quick';
      box.setAttribute('role', 'group'); box.setAttribute('aria-label', '빠른 전송 — 지인 연락처 · 공유하기');
      box.innerHTML = ''
        + '<button type="button" class="rk825-rq-btn rk825-rq-friend" id="dvRekkaFriend" aria-label="지인 연락처 — 친구·가족에게 내 위치 보내기 패널 바로 열기"><span class="ic" aria-hidden="true">👨‍👩‍👧</span><span class="lb">지인 연락처</span></button>'
        + '<button type="button" class="rk825-rq-btn rk825-rq-share" id="dvRekkaShare" aria-label="공유하기 — 내 위치 링크 바로 공유"><span class="ic" aria-hidden="true">📤</span><span class="lb">공유하기</span></button>';
    }
    var btn = id('dvRekkaSubmit');
    if (btn && btn.parentNode === sub) sub.insertBefore(box, btn); else sub.appendChild(box);
    return true;
  }
  function quickFriend() {
    /* 1탭 — 기존 #dvSubFriend 패널로 바로 이동 (3가지 선택 건너뜀) */
    try {
      if (window.__rk815t && typeof window.__rk815t.openSheet === 'function') { window.__rk815t.openSheet('friend'); log('QuickFriend', { ok: true, at: now() }); return true; }
    } catch (e0) {}
    var ch = q('#dvChoices [data-dvch="friend"]'); if (ch) { try { ch.click(); log('QuickFriend', { ok: true, fallback: 'choice', at: now() }); return true; } catch (e1) {} }
    return false;
  }
  function quickShare() {
    var hasShare = false;
    try { hasShare = (typeof navigator.share === 'function'); } catch (e0) {}
    if (hasShare) {
      /* 1탭 즉시 실행 — 기존 ③ 공유하기(#dvShareBtn) 와 같은 dvDoShare() 흐름 */
      var sb = id('dvShareBtn');
      if (sb) { try { sb.click(); log('QuickShare', { via: 'share', at: now() }); return true; } catch (e1) {} }
    }
    /* 공유 API 없는 브라우저(PC 등) → 기존 #dvSubShare 패널로 바로 이동(링크 박스·복사) */
    try {
      if (window.__rk815t && typeof window.__rk815t.openSheet === 'function') { window.__rk815t.openSheet('share'); log('QuickShare', { via: 'panel', at: now() }); return true; }
    } catch (e2) {}
    var ch = q('#dvChoices [data-dvch="share"]'); if (ch) { try { ch.click(); log('QuickShare', { via: 'choice', at: now() }); return true; } catch (e3) {} }
    return false;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ②-c «말로 다 한다» 음성방 위로 화면이 열릴 때 가드 (#166385)
       · 음성방에서 레키가 바로출동(#goNow)·CCTV 4+1·카메라·노래방·안내·전체메뉴·가입·피드백·원링크 등
         «view 를 바꾸지 않고 위에 뜨는 화면»을 열면, 방이 그 화면을 덮고 있었다.
       · 해결: 방을 시각적으로 숨김(.rk825-away · data-pos='rk825-away') — is-on·roomState.open·rko-room 스택겹은 그대로 보존
         → v824 전면 플로팅 ● LIVE 톡/마이크가 그 화면 위에 뜨고 · 뒤로가기(LIFO) 1번 = 열린 화면만 닫힘 → 방 자동 복귀
       · openView 화면(유튜브·동의서·계산서·CCTV뷰·멀티·경로 등)은 기존 talk-mode+v824 흐름 그대로(방 닫힘 → 복귀 시 복원)
     ══════════════════════════════════════════════════════════════════════════ */
  var SG = { hidden: false, prevPos: 'center', by: '', at: 0 };
  function stackKeys() { try { return T().rkStack.map(function (x) { return x.key; }); } catch (e) { return []; } }
  function coverNow() {
    var keys = stackKeys();
    var ri = keys.indexOf('x:rko-room');
    if (ri >= 0 && keys.length > ri + 1) return keys[keys.length - 1];       /* 방 위에 쌓인 화면 겹 */
    var g = id('goNow');
    if (g && !g.hidden && !g.classList.contains('rk816f-gn-away')) return 'goNow';
    try { if (window.__talkCam && typeof window.__talkCam.isOpen === 'function' && window.__talkCam.isOpen()) return 'cam'; } catch (e0) {}
    var pa = id('photoAr'); if (pa && !pa.hidden) return 'photoAr';
    var v = view(); if (v && v !== 'home') return 'view:' + v;
    return '';
  }
  function restoreRoom(room) {
    room = room || id('rk816lRoom'); if (!room) return;
    SG.hidden = false; SG.by = '';
    room.classList.remove('rk825-away');
    if (room.getAttribute('data-pos') === 'rk825-away') room.setAttribute('data-pos', SG.prevPos || 'center');
    log('CoverRestore', { at: now() });
  }
  function screenGuardTick() {
    var room = id('rk816lRoom'); if (!room) return;
    if (!room.classList.contains('is-on')) { if (SG.hidden) restoreRoom(room); return; }
    var cov = coverNow();
    if (cov) {
      if (!SG.hidden) {
        SG.hidden = true; SG.by = cov; SG.at = now();
        var pos = room.getAttribute('data-pos');
        SG.prevPos = (pos && pos !== 'center' && pos !== 'rk825-away') ? pos : 'center';
        room.classList.add('rk825-away');
        room.setAttribute('data-pos', 'rk825-away');
        log('CoverHide', { by: cov, at: now() });
      } else {
        SG.by = cov;
        if (!room.classList.contains('rk825-away')) room.classList.add('rk825-away');
        if (room.getAttribute('data-pos') !== 'rk825-away') room.setAttribute('data-pos', 'rk825-away');
      }
    } else if (SG.hidden) restoreRoom(room);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ②-d 음성방 안에서만 레키 캐릭터 이미지 숨김 (#166397 · #166406)
       · 원형 안(#rk816uAv) · 원형 밖(#rk824Actor) · 2D/컷 스테이지(.rk816l-rekki) 모두 숨김
       · 삭제 아님 — 방에 .rk825-nochar 클래스만 토글(플래그 CFG.hideChar). 나중에 실사/3D 완성 시 끄면 그대로 복원
       · 다른 화면(홈·인트로·채팅 등)의 레키는 건드리지 않음(선택자 #rk816lRoom.rk825-nochar 안에서만)
     ══════════════════════════════════════════════════════════════════════════ */
  var CFG = { hideChar: true };
  try { if (/[?&]hidechar=0\b/.test(location.search)) CFG.hideChar = false; } catch (eHC0) {}
  function roomCharTick() {
    var room = id('rk816lRoom'); if (!room) return;
    var want = !!CFG.hideChar;
    if (room.classList.contains('rk825-nochar') !== want) room.classList.toggle('rk825-nochar', want);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② «말로 다 한다» 음성방 고품격 이퀄라이저 (canvas 60fps)
     ══════════════════════════════════════════════════════════════════════════ */
  var EQP = {
    idle:   { stops: ['#1e3a8a', '#2563eb', '#06b6d4', '#67e8f9'], glow: 'rgba(34,211,238,.92)', line: 'rgba(125,211,252,.85)',
              waves: ['rgba(56,189,248,.22)', 'rgba(37,99,235,.16)', 'rgba(165,243,252,.13)'] },
    listen: { stops: ['#065f46', '#059669', '#10b981', '#6ee7b7'], glow: 'rgba(52,211,153,.92)', line: 'rgba(110,231,183,.85)',
              waves: ['rgba(52,211,153,.22)', 'rgba(16,185,129,.16)', 'rgba(167,243,208,.13)'] },
    speak:  { stops: ['#fb7185', '#e879f9', '#f472b6', '#fbbf24'], glow: 'rgba(244,114,182,.92)', line: 'rgba(251,191,36,.85)',
              waves: ['rgba(244,114,182,.22)', 'rgba(232,121,249,.16)', 'rgba(251,146,60,.14)'] }
  };
  var EQ = { cv: null, raf: 0, running: false, want: false, reduced: false, staticDrawn: false, staticSt: '', state: 'idle', drawn: '',
             frames: 0, bars: 44, lastTs: 0, w: 0, h: 0, errors: 0 };

  function mediaReduced() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }
  function currentEqState() {
    var st = 'idle';
    try {
      var room = id('rk816lRoom');
      var mic = id('rk816uMic');
      var a = room ? String(room.getAttribute('data-rk824-st') || '') : '';
      var b = mic ? String(mic.getAttribute('data-st') || '') : '';
      var s = b || a;
      if (s === 'listen' || s === 'rec' || (room && room.classList.contains('is-listening'))) st = 'listen';
      else if (s === 'speak' || s === 'thinking' || (room && room.classList.contains('is-speaking'))) st = 'speak';
      else st = 'idle';
    } catch (e0) {}
    return st;
  }
  function ensureEqCanvas(eq) {
    if (!eq) return false;
    eq.classList.add('rk825-eqbox');
    eq.setAttribute('data-rk825-eq', '1');
    eq.setAttribute('data-rk816s-led', '1');   /* rk-v816s 가 innerHTML 을 다시 그리지 않게 */
    var cv = id('rk825EqCv');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.id = 'rk825EqCv'; cv.className = 'rk825-eqcv';
      cv.setAttribute('aria-hidden', 'true');
    }
    if (cv.parentNode !== eq) eq.appendChild(cv);
    EQ.cv = cv;
    return true;
  }

  function rrPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function drawEq(ts) {
    var cv = EQ.cv; if (!cv || !cv.parentNode) return false;
    var ctx = null; try { ctx = cv.getContext('2d'); } catch (e0) {}
    if (!ctx) return false;
    var host = cv.parentNode;
    var cw = host.clientWidth || 320, ch = host.clientHeight || 64;
    if (cw < 20 || ch < 10) return false;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = Math.round(cw * dpr), H = Math.round(ch * dpr);
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    EQ.w = W; EQ.h = H;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cw, ch);

    var st = currentEqState();
    EQ.state = st; EQ.drawn = st;
    var pal = EQP[st] || EQP.idle;
    var t = (ts || 0) / 1000;
    var N = EQ.bars;
    var half = (N - 1) / 2;
    var padX = Math.max(2, cw * 0.012);
    var usable = cw - padX * 2;
    var pitch = usable / N;
    var bw = Math.max(1.6, Math.min(pitch * 0.52, 7));
    var baseY = ch * 0.63;
    var maxH = ch * 0.54;
    var spd = st === 'speak' ? 1.9 : (st === 'listen' ? 1.35 : 0.62);
    var energy = st === 'speak' ? 1.0 : (st === 'listen' ? 0.84 : 0.56);

    var lv = [];
    for (var i = 0; i < N; i++) {
      var x = Math.abs(i - half) / half;                       /* 0 가운데 → 1 가장자리(좌우 대칭) */
      var env = 0.3 + 0.7 * Math.pow(1 - x, 0.8);
      var w1 = Math.sin(t * spd * 2.35 + x * 5.6);
      var w2 = Math.sin(t * spd * 3.9 - x * 9.8 + 1.2);
      var w3 = Math.sin(t * spd * 5.3 + x * 14.2 + 0.6);
      var v = 0.5 + 0.35 * w1 + 0.24 * w2 + 0.13 * w3;
      v = Math.max(0.03, Math.min(1, v));
      var floor = st === 'idle' ? 0.12 : 0.1;
      lv.push(Math.max(floor, Math.min(1, floor + Math.pow(v, 1.22) * env * energy * 1.28)));
    }

    /* ① 뒤에 잔잔히 겹치는 실크 웨이브폼 3겹 */
    ctx.save();
    for (var l = 0; l < 3; l++) {
      var amp = maxH * (0.26 + 0.1 * l) * (st === 'speak' ? 1.15 : st === 'listen' ? 0.9 : 0.6);
      var ph = t * spd * (1.1 + l * 0.33) + l * 1.7;
      ctx.beginPath();
      ctx.moveTo(0, baseY);
      var steps = 30;
      for (var s = 0; s <= steps; s++) {
        var u = s / steps;
        var px = u * cw;
        var envW = Math.sin(u * Math.PI);
        var py = baseY - maxH * 0.14 - amp * envW * (0.55 + 0.45 * Math.sin(ph + u * 5.2 + l * 0.9));
        ctx.lineTo(px, py);
      }
      ctx.lineTo(cw, baseY);
      ctx.closePath();
      ctx.fillStyle = pal.waves[l];
      ctx.fill();
    }
    ctx.restore();

    /* 바 그라데이션(아래→위) */
    var grad = ctx.createLinearGradient(0, baseY, 0, baseY - maxH);
    grad.addColorStop(0, pal.stops[0]);
    grad.addColorStop(0.42, pal.stops[1]);
    grad.addColorStop(0.8, pal.stops[2]);
    grad.addColorStop(1, pal.stops[3]);

    function barsPath() {
      ctx.beginPath();
      for (var k = 0; k < N; k++) {
        var bx = padX + k * pitch + (pitch - bw) / 2;
        var bh = Math.max(2.5, maxH * lv[k]);
        rrPath(ctx, bx, baseY - bh, bw, bh, bw / 2);
      }
    }

    /* ② 하단 유리 반사(미러) — 아래로 갈수록 투명하게(79) 페이드 */
    ctx.save();
    ctx.beginPath(); ctx.rect(0, baseY, cw, ch - baseY); ctx.clip();
    ctx.translate(0, baseY * 2); ctx.scale(1, -1);
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = grad;
    barsPath();
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    var fade = ctx.createLinearGradient(0, baseY, 0, ch);
    fade.addColorStop(0, 'rgba(0,0,0,0)');
    fade.addColorStop(0.55, 'rgba(0,0,0,0.5)');
    fade.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, baseY, cw, ch - baseY);
    ctx.restore();

    /* ③ 슬림 라운드 바 44개 + 네온 글로우 */
    ctx.save();
    barsPath();
    ctx.fillStyle = grad;
    ctx.shadowColor = pal.glow;
    ctx.shadowBlur = Math.max(8, ch * 0.16);
    ctx.fill();
    ctx.restore();

    /* ④ 바닥 유리 라인 — 가운데 밝은 하이라이트 */
    var lineG = ctx.createLinearGradient(0, 0, cw, 0);
    lineG.addColorStop(0, 'rgba(255,255,255,0)');
    lineG.addColorStop(0.16, pal.line);
    lineG.addColorStop(0.5, 'rgba(255,255,255,.92)');
    lineG.addColorStop(0.84, pal.line);
    lineG.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = lineG;
    ctx.fillRect(padX, baseY - 0.75, usable, 1.5);
    ctx.restore();
    return true;
  }

  function eqLoop(ts) {
    EQ.raf = 0;
    if (!EQ.want) return;
    try {
      if (drawEq(ts)) { EQ.frames++; EQ.lastTs = ts; }
    } catch (e0) { EQ.errors++; }
    if (EQ.want) EQ.raf = requestAnimationFrame(eqLoop);
  }
  function eqStart() {
    if (!EQ.cv) return false;
    EQ.reduced = false; EQ.staticDrawn = false; EQ.staticSt = '';
    if (EQ.running) return true;
    EQ.want = true; EQ.running = true;
    if (!EQ.raf) EQ.raf = requestAnimationFrame(eqLoop);
    return true;
  }
  function eqStop() {
    EQ.want = false;
    if (EQ.raf) { try { cancelAnimationFrame(EQ.raf); } catch (e0) {} EQ.raf = 0; }
    EQ.running = false;
    return true;
  }
  function eqTick() {
    try {
      var room = id('rk816lRoom'); var eq = id('rk816lEq');
      if (!room || !eq) return;
      ensureEqCanvas(eq);
      var on = room.classList.contains('is-on') && !room.classList.contains('rk825-away') && !document.hidden;
      if (!on) { EQ.staticDrawn = false; EQ.staticSt = ''; if (EQ.want) eqStop(); return; }
      if (mediaReduced()) {
        EQ.reduced = true;
        if (EQ.want) eqStop();
        var st0 = currentEqState();
        if (!EQ.staticDrawn || EQ.staticSt !== st0) {
          EQ.staticSt = st0;
          try { if (drawEq(0)) { if (!EQ.staticDrawn) { EQ.staticDrawn = true; EQ.frames++; } } } catch (e1) {}
        }
        return;
      }
      EQ.reduced = false;
      if (!EQ.want) eqStart();
    } catch (e2) { EQ.errors++; }
  }
  function eqState() {
    var room = id('rk816lRoom'), eq = id('rk816lEq'), cv = id('rk825EqCv');
    var oldLed = eq ? eq.querySelector('.rk816s-led') : null;
    return {
      present: !!cv, canvasId: cv ? cv.id : '', w: cv ? cv.width : 0, h: cv ? cv.height : 0,
      cssW: eq ? Math.round(eq.getBoundingClientRect().width) : 0, cssH: eq ? Math.round(eq.getBoundingClientRect().height) : 0,
      bars: EQ.bars, running: EQ.running, want: EQ.want, reduced: EQ.reduced, state: currentEqState(), drawn: EQ.drawn,
      frames: EQ.frames, errors: EQ.errors, roomOn: !!(room && room.classList.contains('is-on')),
      eqClass: eq ? String(eq.className) : '',
      oldLedCount: eq ? eq.querySelectorAll('.rk816s-led').length : 0,
      oldLedHidden: oldLed ? (getComputedStyle(oldLed).display === 'none') : null
    };
  }

  /* ══════════════════════════════════════════════════════════════════════════
     틱 · 초기화
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    eqTick();
    try { ensureRekkaQuick(); } catch (eQ0) {}
    try { screenGuardTick(); } catch (eG0) {}
    try { roomCharTick(); } catch (eC0) {}
    try {
      if (SH.open) {
        var on = docsetOn();
        var pg = currentPage();
        if (!on || pg !== SH.page) {
          closeSheet(true);
          stackDrop('rk825sheet');
          log('SheetAutoClose', { on: on, page: pg, at: now() });
          return;
        }
        if (SH.card && SH.card.classList.contains('open')) SH.card.classList.remove('open');
        refreshSheetHead();
      }
    } catch (e0) {}
  }

  function init() {
    document.addEventListener('click', onDocClickCapture, true);
    try { document.addEventListener('visibilitychange', function () { if (document.hidden && EQ.want) eqStop(); else eqTick(); }); } catch (e0) {}
    tick();
    try { setInterval(tick, 160); } catch (e1) {}
    try { window.addEventListener('load', tick); } catch (e2) {}
    try { window.addEventListener('resize', function () { if (EQ.running) { /* 다음 프레임에서 크기 재측정 */ } else if (EQ.staticDrawn) { drawEq(0); } }, { passive: true }); } catch (e3) {}
    log('Ready', { at: now(), ver: V });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk825 = {
    ver: V,
    sections: function () { return Object.keys(SEC); },
    openSheet: openSheet, closeSheet: closeSheet,
    state: function () {
      var sheet = id('rk825Sheet');
      var rc = sheet ? sheet.getBoundingClientRect() : null;
      var subst = '';
      try { var l = q('#r819SupName'); if (l && l.value) subst = l.value; } catch (e0) {}
      return {
        ver: V, open: SH.open, key: SH.key, title: SH.title, page: SH.page, opens: SH.opens,
        sheet: rc ? { l: Math.round(rc.left), t: Math.round(rc.top), r: Math.round(rc.right), b: Math.round(rc.bottom), w: Math.round(rc.width), h: Math.round(rc.height),
          hidden: !!sheet.hidden, cls: String(sheet.className), kind: sheet.getAttribute('data-kind') || '',
          z: getComputedStyle(sheet).zIndex } : null,
        bodyChild: SH.body ? (SH.body.className || SH.body.id || SH.body.tagName) : '',
        bodyKids: SH.body ? SH.body.querySelectorAll('input,button,canvas').length : 0,
        stack: stackPath(),
        eq: eqState()
      };
    },
    eqState: eqState, eqPalette: function (st) { return EQP[st] || EQP.idle; },
    eqRedraw: function () { EQ.staticDrawn = false; EQ.staticSt = ''; try { drawEq(0); EQ.frames++; } catch (e0) {} return true; },
    /* v825 추가 지시 검증용 */
    quickState: function () {
      var box = id('rk825RekkaQuick'), btn = id('dvRekkaSubmit'), fb = id('dvRekkaFriend'), fs = id('dvRekkaShare');
      var r = box ? box.getBoundingClientRect() : null;
      return { box: !!box, friend: !!fb, share: !!fs, beforeSubmit: !!(box && btn && box.nextElementSibling === btn && box.parentNode === btn.parentNode),
               cols: box ? getComputedStyle(box).gridTemplateColumns : '', w: r ? Math.round(r.width) : 0, h: r ? Math.round(r.height) : 0,
               sub: (window.__rk815tSheet && window.__rk815tSheet.sub) || '', sheetOpen: !!(window.__rk815tSheet && window.__rk815tSheet.open) };
    },
    guardState: function () {
      var room = id('rk816lRoom'), fab = id('rk824Fab'); var keys = stackKeys();
      return { roomOn: !!(room && room.classList.contains('is-on')), hidden: SG.hidden, by: SG.by, awayCls: !!(room && room.classList.contains('rk825-away')),
               pos: room ? room.getAttribute('data-pos') : '', cover: coverNow(), fabOn: !!(fab && fab.getAttribute('data-on') === '1'),
               fabSt: fab ? fab.getAttribute('data-st') : '', fabDisp: fab ? getComputedStyle(fab).display : '', fabTop: (function () { try { var b = fab.getBoundingClientRect(); var e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return !!(e && (e === fab || fab.contains(e))); } catch (e0) { return false; } })(),
               stack: keys, view: view(), topEl: (function () { try { var e = document.elementFromPoint(Math.round(innerWidth / 2), Math.round(innerHeight / 2)); return e ? (e.id || String(e.className).slice(0, 40) || e.tagName) : ''; } catch (e1) { return ''; } })() };
    },
    charState: function () {
      var room = id('rk816lRoom');
      var d = function (s) { var e = q(s); if (!e) return null; var cs = getComputedStyle(e); return { disp: cs.display, op: cs.opacity, vis: cs.visibility }; };
      return { flag: !!CFG.hideChar, cls: !!(room && room.classList.contains('rk825-nochar')),
               inImg: d('#rk816lRoom .rk816u-av img'), actor: d('#rk816lRoom #rk824Actor'), rekk2d: d('#rk816lRoom .rk816l-rekki'),
               micSvg: room ? getComputedStyle(q('#rk816lRoom .rk816u-av'), '::after').content : '' };
    },
    setHideChar: function (on) { CFG.hideChar = !!on; roomCharTick(); return CFG.hideChar; }
  };
  log('Ready2', { at: now(), ver: V });
})();
