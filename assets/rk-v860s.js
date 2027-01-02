/* ══════════════════════════════════════════════════════════════════════════════
   rk-v860s.js — v860s 로컬 미리보기 보조 레이어 (커밋·배포 전용 아님 · sw.js/worker.js 무수정)
    ① v860r 잔여  — 내 위치 전송 시트(data-rk860r-gosheet="1") → 좌우 ‹ › 숨김은 CSS 담당
    ② 28번 ② CCTV — 원터치 카드 0 (CSS) · 영상 2칸 꽉 채움(CSS) · 이름 잘림 복구(전체 이름 줄바꿈)
                    · 영상 터치 → 전체화면(100dvh) + 핀치 줌·드래그 (rk-v860.js __rk860.zoom.attach 재사용)
    ③ 29번 ④ 사고·보험 — «문자전용 / 010-4949-1079» 2줄 · 파스텔 [보험사 전화 연결](CSS)
                    · ②·④ 상단 줄 [● 전국 관제] [N차 관제 중] 좌우 균등 꽉 채우기(.rk860s-topfill)
    ④ 32번 [위성]  — 레이더 파장·두꺼운 면·핀 링 파장 정지 → 얇은 동심원 링 고정 (CSS)
    ⑤ 35번  LED    — 교차(빨강↔녹색) · 단계별 투톤 발사 (CSS)
    ⑥ 33번 구난동의서 — [등록증] 탭 → 카메라/갤러리 선택 → 피견인차 등록증 OCR
                    (차량번호·차명·차종·소유자·총중량·공차중량·연식 추출, 사업자등록증/미상 오분류 차단)
                    · [피견인차] → 계산서 장 «피견인차» 전용 섹션으로 실제 전환
                    · [내 차]   → «내 차 정보» 패널(피견인차 / 가입하기 2방식 · 미등록 시 가입하기 즉시 전환)
                    · 가입하기 = 연락처 + 필수 개인정보 동의 체크만으로 초간편 가입
    ⑦ 34번  보험사 — 국내 손해보험사 전종 + 공제조합 전종(화물·버스·전세버스·법인택시·개인택시·렌터카)
                    + «물류회사 / 개인 회사 (직접 입력)» → #dvInsSel · #su-ins 공용
    ⑧ 36번  LED 점 — 선택된 탭에만 6px 글로우 LED (CSS)
   검증 API: window.__rk860s.state() · parseCarReg(text) · applyCarRegOcr(text) · openVfs/closeVfs
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk860s) return;
  try { document.documentElement.setAttribute('data-rk860s', '1'); } catch (eH) {}

  var SMS_TEL = '010-4949-1079';
  /* 국내 손해보험사 전종 + 공제조합 전종 — 기존 앱 코드(rk-life-v731 · talk-mode MMLIFE_INS · rk-v815u)의
     공식 번호는 그대로 유지, 새로 넣은 번호는 손해보험협회 소비자포털/조합 안내에서 확인된 것만. 확인 못 한 번호는 '' (지어내지 않음). */
  var RK860S_INS = [
    { name: '삼성화재', tel: '1588-5114' }, { name: '현대해상', tel: '1588-5656' }, { name: 'DB손해보험', tel: '1588-0100' },
    { name: 'KB손해보험', tel: '1544-0114' }, { name: '메리츠화재', tel: '1566-7711' }, { name: '한화손해보험', tel: '1566-8000' },
    { name: '롯데손해보험', tel: '1588-3344' }, { name: '흥국화재', tel: '1688-1688' }, { name: '하나손해보험', tel: '1566-3000' },
    { name: 'AXA손해보험', tel: '1566-1566' }, { name: '캐롯손해보험', tel: '1566-0300' }, { name: 'NH농협손해보험', tel: '1644-9000' },
    { name: '카카오페이손해보험', tel: '1600-2323' }, { name: '예별손해보험', tel: '1588-5959' }, { name: '신한EZ손해보험', tel: '1544-2580' },
    { name: 'AIG손해보험', tel: '1544-2792' }, { name: '라이나손해보험', tel: '1566-5800' }, { name: '서울보증보험', tel: '1670-7000' },
    { name: '화물공제조합', tel: '1577-8278' }, { name: '버스공제조합', tel: '1899-6006' }, { name: '전세버스공제조합', tel: '1588-3080' },
    { name: '법인택시공제조합', tel: '1588-4499' }, { name: '개인택시공제조합', tel: '1899-8034' }, { name: '렌터카공제조합', tel: '1661-7977' }
  ];
  var CUSTOM_VAL = '__rk860s_custom__';

  var S = {
    ticks: 0, topfill: 0,
    vfs: { open: false, opens: 0, closes: 0, z: 1, name: '', kind: '', mediaId: '' },
    cctv: { nameFix: 0, cards: 0 },
    sms: 0,
    ins: { enhanced: 0, list: 0, custom: 0, lastCustom: '' },
    doc: { opened: 0, role: '', sec: '', mycarOpen: false, mycarTab: '', joins: 0, picks: 0, lastWay: '', ocrRuns: 0, lastOcr: null },
    carReg: null, carRegLog: []
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  /* v929b (254번) — 옛 유니코드 이모지(🚛 · 📝) → 컬러 배지형 인라인 SVG 아이콘 */
  function rk929bBadge(id, c1, c2, glyph) {
    return '<svg class="rk929b-ico" viewBox="0 0 40 40" aria-hidden="true" focusable="false">'
      + '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + c1 + '"/><stop offset="1" stop-color="' + c2 + '"/></linearGradient></defs>'
      + '<rect x="0.5" y="0.5" width="39" height="39" rx="12" fill="url(#' + id + ')"/>' + glyph + '</svg>';
  }
  function rk929bIco(kind, id) {
    if (kind === 'note') {
      return rk929bBadge(id, '#34d399', '#10b981',
        '<path fill="#fff" d="M26.7 9.8a2.5 2.5 0 0 1 3.5 3.5l-1.8 1.8-3.5-3.5 1.8-1.8zM23.5 13l3.5 3.5-11.6 11.6-4.8 1.3 1.3-4.8L23.5 13z"/>');
    }
    /* v940 (#260311) — 옛 OS 이모지(카메라 · 갤러리) → 최신형 컬러 SVG 배지 */
    if (kind === 'cam') {
      return rk929bBadge(id, '#38bdf8', '#2563eb',
        '<rect x="7.5" y="13" width="25" height="18" rx="5" fill="#fff"/>'
        + '<path d="M14.6 13l2-3.4h6.8l2 3.4z" fill="#fff"/>'
        + '<circle cx="20" cy="22" r="5.6" fill="url(#' + id + ')"/>'
        + '<circle cx="20" cy="22" r="2.6" fill="#fff"/>');
    }
    if (kind === 'gal') {
      return rk929bBadge(id, '#fbbf24', '#f59e0b',
        '<rect x="7" y="10" width="26" height="21" rx="5" fill="#fff"/>'
        + '<circle cx="14" cy="16.4" r="2.6" fill="url(#' + id + ')"/>'
        + '<path d="M9 29.2l6.8-7.6a2.1 2.1 0 0 1 3.1 0l4.2 4.6 2.1-2.3a2.1 2.1 0 0 1 3.1 0l3.7 4.1" fill="none" stroke="url(#' + id + ')" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>');
    }
    return rk929bBadge(id, '#fbbf24', '#f59e0b',
      '<path fill="#fff" d="M7 15.2c0-.9.7-1.6 1.6-1.6h11.8c.9 0 1.6.7 1.6 1.6V21h3.9c.7 0 1.3.3 1.7.9l3 4.3c.3.4.4.9.4 1.4v1.9c0 .8-.6 1.4-1.4 1.4h-2.5a3.6 3.6 0 0 0-7.1 0h-7.5a3.6 3.6 0 0 0-7.1 0H8.4A1.4 1.4 0 0 1 7 29.5V15.2z"/>'
      + '<circle cx="13.4" cy="29.6" r="3.3" fill="#fff"/><circle cx="13.4" cy="29.6" r="1.4" fill="url(#' + id + ')"/>'
      + '<circle cx="27.3" cy="29.6" r="3.3" fill="#fff"/><circle cx="27.3" cy="29.6" r="1.4" fill="url(#' + id + ')"/>');
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function setVal(i, v) { var e = id(i); if (e && document.activeElement !== e && e.value !== v) e.value = v; }
  function viewNow() { try { return (window.__talk && window.__talk.state && window.__talk.state.view) || ''; } catch (e) { return ''; } }
  function toast(msg) { try { if (window.__rk815t && window.__rk815t.toast) window.__rk815t.toast(msg, 2400); } catch (e) {} }
  try { window.__rk860sToast = null; } catch (eT0) {}

  /* ══ 뒤로가기 LIFO 스택 (rk819 와 같은 형식 — window.__talk.rkStack) ══════════ */
  function stackPush(key, closeFn) {
    var t = window.__talk; if (!t || !t.rkStack) return -1;
    var st = t.rkStack; var i = -1;
    for (var k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i >= 0) { if (typeof closeFn === 'function') st[i].closeFn = closeFn; return i; }
    st.push({ key: key, closeFn: (typeof closeFn === 'function') ? closeFn : function () {} });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    try { window.__talkNavDepth = st.length; } catch (e1) {}
    return st.length - 1;
  }
  function stackRemove(key) {
    var t = window.__talk; if (!t || !t.rkStack) return false;
    var st = t.rkStack; var i = -1;
    for (var k = 0; k < st.length; k++) if (st[k].key === key) { i = k; break; }
    if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    try { window.__talkNavDepth = st.length; } catch (e0) {}
    if (wasTop) { try { history.back(); } catch (e1) {} }
    return true;
  }

  /* ══ ⑤ 35번 — LED 교차·발사용 전용 점 요소 보장 ══════════════════════════════
     기본 ::before / <i> 배경이 !important 라 키프레임이 묻혀서, 자식 점(.rk860s-sendled · .rk860s-fire)을 따로 둔다 */
  function syncLeds() {
    var sb = id('dvSendBtn');
    if (sb && !sb.querySelector('.rk860s-sendled')) {
      var led = document.createElement('i'); led.className = 'rk860s-sendled'; led.setAttribute('aria-hidden', 'true');
      sb.insertBefore(led, sb.firstChild);
    }
    var ls = id('rk832Lights');
    if (ls) {
      var dots = ls.querySelectorAll('i');
      for (var i = 0; i < dots.length; i++) {
        if (!dots[i].querySelector('.rk860s-fire')) {
          var f = document.createElement('b'); f.className = 'rk860s-fire'; f.setAttribute('aria-hidden', 'true');
          dots[i].appendChild(f);
        }
      }
    }
  }

  /* ══ ③ ②·④ 상단 줄 좌우 균등 꽉 채우기 ═════════════════════════════════════ */
  function syncTopFill() {
    var gn = id('goNow'); if (!gn || gn.hidden) return;
    var top = id('rk845GnTop'); if (!top) return;
    var step = Number(gn.getAttribute('data-dvstep')) || 1;
    var want = (step === 2 || step === 4);
    if (want) {
      if (!top.classList.contains('rk860s-topfill')) { top.classList.add('rk860s-topfill'); S.topfill++; }
      if (top.style.getPropertyValue('left') !== '4px') top.style.setProperty('left', '4px', 'important');
      if (top.style.getPropertyValue('right') !== '4px') top.style.setProperty('right', '4px', 'important');
    } else if (top.classList.contains('rk860s-topfill')) {
      top.classList.remove('rk860s-topfill');
    }
  }

  /* ══ ② ② CCTV — 이름 잘림 복구 + 전체화면 힌트 칩 ═══════════════════════════ */
  function syncCctv() {
    var main = id('dvCctvMain'); if (!main) return;
    var cards = qa('.gn-cctv-card', main);
    S.cctv.cards = cards.length;
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      if (!card.querySelector('.rk860s-fs')) {
        var fs = document.createElement('span'); fs.className = 'rk860s-fs'; fs.setAttribute('aria-hidden', 'true');
        fs.textContent = '⛶ 전체화면';
        card.appendChild(fs);
      }
      var nameEl = card.querySelector('.gn-cctv-name');
      var full = nameEl ? String(nameEl.textContent || '').trim() : '';
      var ph = card.querySelector('.gn-cctv-ph');
      if (ph && full) {
        var nodes = ph.childNodes;
        for (var j = 0; j < nodes.length; j++) {
          if (nodes[j].nodeType === 3) {
            var cur = String(nodes[j].nodeValue || '').trim();
            if (cur && cur !== full) { nodes[j].nodeValue = full; S.cctv.nameFix++; }
          }
        }
      }
    }
  }

  /* ══ ② 전체화면 뷰어 (100dvh + 핀치 줌·드래그 — rk-v860.js zoom.attach 재사용) ═══ */
  var VFS = { open: false, card: null, media: null, origParent: null, origNext: null, zoom: null };

  function buildVfs() {
    var ov = id('rk860sVfs');
    if (ov) return ov;
    ov = document.createElement('div');
    ov.id = 'rk860sVfs'; ov.hidden = true;
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', '도로 CCTV 전체화면 — 두 손가락 핀치 줌·드래그');
    ov.innerHTML = '<div class="rk860s-vfs-hd">'
      + '<b class="rk860s-vfs-ttl" id="rk860sVfsTtl">도로 CCTV</b>'
      + '<button type="button" class="rk860s-vfs-x" id="rk860sVfsX" aria-label="전체화면 닫기">✕ 닫기</button></div>'
      + '<div class="rk860s-vfs-stage" id="rk860sVfsStage">'
      + '<span class="rk860s-vfs-hint">두 손가락으로 벌려 확대 · 끌어서 이동 · 두 번 탭 = 1x</span></div>';
    document.body.appendChild(ov);
    ov.querySelector('#rk860sVfsX').addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation(); closeVfs();
    });
    return ov;
  }
  function syncVfsZ() { var z = VFS.zoom; if (z) S.vfs.z = Number(Number(z.z).toFixed(2)); }   /* 292① 정리: 떠다니는 배율 표시(#rk860sVfsZ) 제거 — 핀치 줌은 유지 */

  function openVfs(card) {
    if (!card) return false;
    var v = card.querySelector('video.gn-cctv-vid');
    var im = card.querySelector('img.gn-cctv-img');
    var med = v || im;
    if (!med) return false;
    var ov = buildVfs(); var stage = ov.querySelector('#rk860sVfsStage');
    var ttl = ov.querySelector('#rk860sVfsTtl');
    var nameEl = card.querySelector('.gn-cctv-name');
    ttl.textContent = nameEl ? String(nameEl.textContent || '').trim() : '도로 CCTV';
    VFS.origParent = med.parentNode; VFS.origNext = med.nextSibling;
    stage.insertBefore(med, stage.firstChild);
    ov.hidden = false;
    VFS.open = true; VFS.card = card; VFS.media = med; VFS.zoom = null;
    try {
      var z = med.__rk860Zoom || (window.__rk860 && window.__rk860.zoom && window.__rk860.zoom.attach(med, { kind: 'vfs', box: stage, min: 1, max: 3.5 }));
      if (z) { z.on = true; z.reset(); VFS.zoom = z; }
    } catch (eZ) {}
    try { if (v && v.play) { var pr = v.play(); if (pr && pr['catch']) pr['catch'](function () {}); } } catch (eP) {}
    S.vfs.open = true; S.vfs.opens++; S.vfs.name = ttl.textContent; S.vfs.kind = v ? 'video' : 'img'; S.vfs.mediaId = med.id || '';
    stackPush('rk860s_vfs', function () { closeVfs(true); });
    syncVfsZ();
    return true;
  }
  function closeVfs(byBack) {
    if (!VFS.open) return false;
    var ov = id('rk860sVfs');
    try { if (VFS.zoom) { VFS.zoom.on = false; VFS.zoom.reset(); } } catch (e0) {}
    if (VFS.media && VFS.origParent) {
      try {
        if (VFS.origNext && VFS.origNext.parentNode === VFS.origParent) VFS.origParent.insertBefore(VFS.media, VFS.origNext);
        else VFS.origParent.appendChild(VFS.media);
      } catch (e1) {}
    }
    if (ov) ov.hidden = true;
    VFS.open = false; S.vfs.open = false; S.vfs.closes++;
    if (!byBack) stackRemove('rk860s_vfs');
    return true;
  }
  /* ② 카메라 카드 터치 → 라이브 카드는 전체화면, 썸네일 카드는 기존 «탭 = 라이브» 유지 */
  document.addEventListener('click', function (e) {
    var gn = id('goNow'); if (!gn || gn.hidden) return;
    if ((Number(gn.getAttribute('data-dvstep')) || 0) !== 2) return;
    var card = e.target && e.target.closest ? e.target.closest('#gnCctv .gn-cctv-card') : null;
    if (!card) return;
    if (!card.classList.contains('is-live')) return;
    try { e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); } catch (e0) {}
    openVfs(card);
  }, true);

  /* ══ ③ ④ 사고·보험 — 문자전용 2줄 ═══════════════════════════════════════════ */
  function syncSms() {
    var b = id('dvAccSms'); if (!b) return;
    if (b.classList.contains('rk860s-sms') && b.querySelector('.rk860s-sms2')) return;
    b.innerHTML = '<span class="rk860s-sms1">문자전용</span><span class="rk860s-sms2">' + SMS_TEL + '</span>';
    b.classList.add('rk860s-sms');
    b.setAttribute('aria-label', '문자전용 ' + SMS_TEL + ' — 사고대응 요약 문자 보내기');
    S.sms++;
  }

  /* ══ ⑦ 34번 — 보험사 전종 + 직접 입력 ═══════════════════════════════════════ */
  function ensureInsShared() {
    try {
      var sh = window.RK_INSURERS_SHARED;
      if (!sh || !sh.length) return;
      for (var i = 0; i < RK860S_INS.length; i++) {
        var it = RK860S_INS[i], has = false;
        for (var j = 0; j < sh.length; j++) if (sh[j] && sh[j].name === it.name) { has = true; break; }
        if (!has) sh.push({ name: it.name, tel: it.tel });
      }
      /* 기존 번호가 비어 있게 바뀌지 않게: 앱 코드에 있던 공식 번호 복원 */
      for (var k = 0; k < sh.length; k++) {
        if (!sh[k]) continue;
        for (var m = 0; m < RK860S_INS.length; m++) if (sh[k].name === RK860S_INS[m].name && !sh[k].tel && RK860S_INS[m].tel) sh[k].tel = RK860S_INS[m].tel;
      }
      S.ins.list = RK860S_INS.length;
    } catch (e0) {}
  }
  function upsertSharedIns(nm) {
    try {
      var sh = window.RK_INSURERS_SHARED; if (!sh) return;
      for (var i = 0; i < sh.length; i++) if (sh[i] && sh[i].name === nm) return;
      sh.push({ name: nm, tel: '' });
    } catch (e0) {}
  }
  var customIns = { input: null, sel: null, name: '' };

  function enhanceInsSelect(sel) {
    if (!sel) return false;
    if (sel.getAttribute('data-rk860s-ins') === '1') return false;
    var cur = String(sel.value || '');
    var firstTxt = '';
    try { if (sel.options && sel.options.length && sel.options[0].value === '') firstTxt = sel.options[0].textContent; } catch (e0) {}
    var html = '';
    if (firstTxt) html += '<option value="">' + esc(firstTxt) + '</option>';
    for (var i = 0; i < RK860S_INS.length; i++) {
      var it = RK860S_INS[i];
      html += '<option value="' + esc(it.name) + '">' + esc(it.name) + (it.tel ? (' · ' + esc(it.tel)) : '') + '</option>';
    }
    html += '<option value="' + CUSTOM_VAL + '">물류회사 / 개인 회사 (직접 입력)</option>';
    html += '<option value="기타">기타 · 직접 입력</option>';
    sel.innerHTML = html;
    var found = false;
    for (var k = 0; k < sel.options.length; k++) if (sel.options[k].value === cur) { found = true; break; }
    sel.value = found ? cur : '';
    sel.setAttribute('data-rk860s-ins', '1');
    if (!sel.__rk860sInsBound) {
      sel.__rk860sInsBound = 1;
      sel.addEventListener('change', function () { onInsSelChange(sel); });
    }
    S.ins.enhanced++;
    return true;
  }
  function ensureInsCustomInput(sel) {
    var holderId = 'rk860sInsCustom_' + (sel.id || 'su');
    var inp = id(holderId);
    if (inp) return inp;
    inp = document.createElement('input');
    inp.type = 'text'; inp.id = holderId; inp.className = 'rk860s-insCustom';
    inp.setAttribute('placeholder', '물류회사 · 개인 회사 이름 (예: ○○물류)');
    inp.setAttribute('aria-label', '보험사 직접 입력 — 물류회사 또는 개인 회사 이름');
    inp.autocomplete = 'off';
    inp.hidden = true;
    var anchor = (sel.closest && sel.closest('.dv-fld')) || (sel.closest && sel.closest('.tr-su-f')) || sel;
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(inp, anchor.nextSibling);
    inp.addEventListener('input', function () {
      var nm = String(inp.value || '').trim();
      customIns.name = nm; customIns.sel = sel; customIns.input = inp;
      var dopt = null;
      for (var i = 0; i < sel.options.length; i++) if (sel.options[i].getAttribute('data-rk860s-dyn') === '1') { dopt = sel.options[i]; break; }
      if (!nm) {
        if (dopt && dopt.parentNode) dopt.parentNode.removeChild(dopt);
        sel.value = CUSTOM_VAL;
        return;
      }
      if (!dopt) { dopt = document.createElement('option'); dopt.setAttribute('data-rk860s-dyn', '1'); sel.appendChild(dopt); }
      dopt.value = nm; dopt.textContent = nm + ' (직접 입력)';
      sel.value = nm;
      upsertSharedIns(nm);
      S.ins.custom++; S.ins.lastCustom = nm;
      sel.__rk860sSkip = 1;
      try { sel.dispatchEvent(new Event('change', { bubbles: true })); } catch (e1) {}
      sel.__rk860sSkip = 0;
    });
    return inp;
  }
  function onInsSelChange(sel) {
    if (sel.__rk860sSkip) return;
    var inp = ensureInsCustomInput(sel);
    if (sel.value === CUSTOM_VAL) {
      inp.hidden = false;
      inp.value = customIns.name || '';
      try { inp.focus(); } catch (e0) {}
      return;
    }
    inp.hidden = true;
  }
  function syncInsSelects() {
    var a = id('dvInsSel'); if (a) enhanceInsSelect(a);
    var b = id('su-ins'); if (b) enhanceInsSelect(b);
  }

  /* ══ ⑥ 33번 — 구난동의서: 등록증 OCR · 피견인차 섹션 · 내 차 정보 ═════════════ */
  /* ── 자동차등록증 파서 (오분류 차단 포함) ── */
  function parseCarReg(text) {
    var raw = String(text == null ? '' : text).replace(/\r/g, '');
    var flat = raw.replace(/[ \t]+/g, ' ').replace(/\n+/g, '\n').trim();
    var oneline = flat.replace(/\n/g, ' ');
    var lines = flat.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
    var out = { doc: 'unknown', carScore: 0, bizScore: 0, carNo: '', carName: '', carTypeRaw: '', carType: '', owner: '',
      grossKg: 0, curbKg: 0, grossTon: 0, curbTon: 0, year: '', usable: false };

    var carScore = 0, bizScore = 0;
    if (/자동차\s*등록\s*증/.test(oneline)) carScore += 4;
    if (/자동차\s*등록\s*번호/.test(oneline)) carScore += 2;
    if (/차대\s*번호/.test(oneline)) carScore += 3;
    if (/차\s*명/.test(oneline)) carScore += 2;
    if (/차\s*종/.test(oneline)) carScore += 1;
    if (/제원\s*관리|사용\s*본\s*거지|사용\s*연료|승차\s*정원|최대\s*적재|총\s*중량|공차\s*중량|연\s*식/.test(oneline)) carScore += 2;
    if (/소\s*유\s*자/.test(oneline)) carScore += 1;
    if (/(?:[가-힣]{2}\s*)?\d{2,3}\s*[가-힣]\s*\d{4}/.test(oneline)) carScore += 1;

    if (/사업자\s*등록\s*증/.test(oneline)) bizScore += 4;
    if (/사업자\s*등록\s*번호/.test(oneline)) bizScore += 3;
    if (/업\s*태/.test(oneline)) bizScore += 2;
    if (/종\s*목/.test(oneline)) bizScore += 2;
    if (/법인\s*명|상\s*호|개업\s*일자|사업장\s*소재지|사업장\s*주소/.test(oneline)) bizScore += 2;
    if (/(?:^|\D)\d{3}\s*[-–—.]\s*\d{2}\s*[-–—.]\s*\d{5}(?:\D|$)/.test(oneline)) bizScore += 2;
    out.carScore = carScore; out.bizScore = bizScore;

    if (carScore >= 4 && carScore > bizScore) out.doc = 'car';
    else if (bizScore >= 4 && bizScore >= carScore) out.doc = 'biz';
    else out.doc = 'unknown';
    if (out.doc !== 'car') return out;   /* 사업자등록증·미분류 → 차량 칸을 절대 채우지 않는다 */

    function valueFor(labelRe) {
      for (var i = 0; i < lines.length; i++) {
        var ln = lines[i]; var m = ln.match(labelRe);
        if (!m) continue;
        var rest = ln.slice(m.index + m[0].length).trim().replace(/^[\/|:：·\-\s]+/, '');
        if (/^(?:차\s*종|상\s*호|소\s*유\s*자|성\s*명|차\s*명)$/.test(rest)) {
          if (i + 1 < lines.length) return lines[i + 1].trim();
          return '';
        }
        if (rest) return rest;
        if (i + 1 < lines.length) return lines[i + 1].trim();
      }
      return '';
    }

    /* 차량번호 */
    var plateNear = valueFor(/자동차\s*등록\s*번호|차량\s*번호|등록\s*번호|번호판/);
    var plateM = (plateNear.match(/(?:[가-힣]{2}\s*)?\d{2,3}\s*[가-힣]\s*\d{4}/) || oneline.match(/(?:[가-힣]{2}\s*)?\d{2,3}\s*[가-힣]\s*\d{4}/) || [])[0];
    if (plateM) out.carNo = plateM.replace(/\s+/g, '').slice(0, 12);

    /* 차명 · 차종 */
    var nameV = valueFor(/차\s*명/).replace(/[|!]+$/, '').trim();
    if (nameV.length > 30) nameV = nameV.slice(0, 30);
    var typeV = valueFor(/차\s*종/).replace(/[|!]+$/, '').trim();
    if (typeV.length > 20) typeV = typeV.slice(0, 20);
    if (/^(?:없음|-)$/.test(typeV)) typeV = '';
    out.carName = nameV; out.carTypeRaw = typeV;
    var combo = nameV;
    if (typeV && nameV.indexOf(typeV) < 0) combo = (nameV ? (nameV + ' ') : '') + typeV;
    out.carType = combo.trim();

    /* 소유자 */
    var ownV = valueFor(/소\s*유\s*자(?:\s*성\s*명)?|차\s*주/);
    ownV = ownV.replace(/^(?:성\s*명|이\s*름)\s*[:：]?\s*/, '').replace(/\d{6}\s*[-–]\s*\d{7}/, '').trim();
    var om = ownV.match(/[가-힣A-Za-z0-9()㈜\.]{2,24}/);
    if (om && !/^(?:성명|소유자|주소|자동차|등록증)$/.test(om[0])) out.owner = om[0];

    /* 총중량 · 공차중량 (kg) */
    function weightOf(re) {
      var m = oneline.match(re); if (!m) return 0;
      var num = Number(String(m[1]).replace(/,/g, ''));
      if (!isFinite(num) || num <= 0) return 0;
      var unit = String(m[2] || '').toLowerCase();
      var kg = num;
      if (unit === 't' || unit === '톤') kg = num * 1000;
      else if (!unit && num <= 100) kg = num * 1000;
      return Math.round(kg);
    }
    out.grossKg = weightOf(/총\s*중\s*량(?:\s*\([^)]*\))?\s*[:：|]?\s*([\d,]+(?:\.\d+)?)\s*(kg|t|톤)?/i);
    out.curbKg = weightOf(/(?:공\s*차\s*중\s*량|차\s*량\s*중\s*량)(?:\s*\([^)]*\))?\s*[:：|]?\s*([\d,]+(?:\.\d+)?)\s*(kg|t|톤)?/i);
    out.grossTon = out.grossKg ? Math.round(out.grossKg / 10) / 100 : 0;
    out.curbTon = out.curbKg ? Math.round(out.curbKg / 10) / 100 : 0;

    /* 연식 */
    var ym = oneline.match(/(20\d{2})\s*년\s*식/) || oneline.match(/연\s*식\s*[:：|]?\s*(20\d{2})/);
    out.year = ym ? ym[1] : '';

    out.usable = !!(out.carNo || out.carType || out.owner);
    return out;
  }

  function pushOcrLog(p) {
    S.carRegLog.push({ at: now(), doc: p.doc, carNo: p.carNo, carType: p.carType, owner: p.owner, grossKg: p.grossKg, curbKg: p.curbKg, year: p.year, usable: p.usable });
    if (S.carRegLog.length > 20) S.carRegLog.shift();
  }

  function applyCarRegOcr(text) {
    var p = parseCarReg(text);
    S.doc.ocrRuns++; S.doc.lastOcr = p; pushOcrLog(p);
    try { window.__rk860sCarReg = p; } catch (e0) {}
    if (p.doc === 'biz') {
      toast('사업자등록증으로 보여요 — 피견인차 등록증이 아니어서 차량 칸에 넣지 않았어요');
      return true;
    }
    if (p.doc !== 'car' || !p.usable) {
      toast('차량등록증 글자를 찾지 못했어요 — 칸을 직접 확인해 주세요');
      return true;
    }
    S.carReg = p;
    try {
      var t = window.__talk;
      if (t && t.dsState) {
        var d = t.dsState;
        if (p.carNo) d.carNo = p.carNo;
        if (p.carType) d.carType = p.carType;
        if (p.owner) d.owner = p.owner;
        if (p.curbTon) d.weight = String(p.curbTon);
        try { if (t.dsSync) t.dsSync(); } catch (e1) {}
      }
    } catch (e2) {}
    try {
      setVal('cn-car', p.carNo); setVal('cn-cartype', p.carType); setVal('cn-owner', p.owner);
      setVal('r819OwnNo', p.carNo); setVal('r819OwnName', p.carType);
    } catch (e3) {}
    syncTowedInfo(true);
    toast('등록증 인식 — ' + [p.carNo, p.carType, p.owner].filter(Boolean).join(' · '));
    return true;
  }

  function docExists() {
    try { var d = JSON.parse(localStorage.getItem('rk819_docs_v1') || '{}'); if (d && d.own && d.own.url) return true; } catch (e0) {}
    return !!(S.carReg && S.carReg.doc === 'car');
  }

  function ensureRoleBar() {
    var rb = id('rk860RoleBar'); if (!rb) return;
    var sp = rb.querySelector(':scope > span');
    if (sp) {
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('data-rk860s-doc', '1');
      b.setAttribute('aria-label', '등록증 — 피견인차 등록증 사진 찍기·갤러리에서 고르기');
      b.textContent = String(sp.textContent || '').trim() || '등록증';
      if (sp.parentNode) sp.parentNode.replaceChild(b, sp);
    }
    var docBtn = rb.querySelector('[data-rk860s-doc]');
    if (docBtn) {
      var on = docExists();
      if (docBtn.classList.contains('on') !== on) docBtn.classList.toggle('on', on);
      docBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
  }

  function syncDocTop() {
    var top = id('rk819Top'); if (!top) return;
    var hasBack = !!id('rk860bDsBack');
    if (top.classList.contains('rk860s-hasback') !== hasBack) top.classList.toggle('rk860s-hasback', hasBack);
    var ph = id('cnSignPh');
    if (ph && String(ph.textContent || '').trim() !== '탭하여 크게 서명') ph.textContent = '탭하여 크게 서명';
  }

  /* ── 피견인차 전용 정보 스트립 (#rk860sTowedInfo) ── */
  var towedSig = '';
  function syncTowedInfo(force) {
    var box = q('#rk819Host .r819-big[data-r819big="own"]');
    if (!box) return;
    var bb = q('.bb', box); if (!bb) return;
    var el = id('rk860sTowedInfo');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rk860sTowedInfo';
      bb.insertBefore(el, bb.firstChild);
      towedSig = '';
    }
    var p = S.carReg || {};
    var d = (window.__talk && window.__talk.dsState) || {};
    var docUrl = '';
    try { var docs = JSON.parse(localStorage.getItem('rk819_docs_v1') || '{}'); if (docs && docs.own && docs.own.url) docUrl = docs.own.url; } catch (e0) {}
    var sig = [p.carNo, p.carType, p.owner, p.grossKg, p.curbKg, p.year, d.carNo, d.carType, d.owner, d.weight, docUrl ? '1' : ''].join('|');
    if (!force && sig === towedSig) return;
    towedSig = sig;
    var rows = [
      ['차량번호', p.carNo || d.carNo || '—'],
      ['차명·차종', p.carType || d.carType || '—'],
      ['소유자', p.owner || d.owner || '—'],
      ['총중량', p.grossKg ? (p.grossKg.toLocaleString('ko-KR') + 'kg (' + p.grossTon + 't)') : '—'],
      ['공차중량', p.curbKg ? (p.curbKg.toLocaleString('ko-KR') + 'kg (' + p.curbTon + 't)') : (d.weight ? ('공차 ' + d.weight + 't') : '—')],
      ['연식', p.year ? (p.year + '년식') : '—']
    ];
    var h = '<div class="rk860s-ti-hd">' + rk929bIco('tow', 'rkV860sTowHdG') + ' 피견인차 정보' + (docUrl ? ' · <span style="font-weight:800;color:#0369a1">등록증 사진 등록됨</span>' : '') + '</div>';
    h += '<div class="rk860s-ti-grid">' + rows.map(function (r) {
      return '<div><span class="rk860s-ti-k">' + esc(r[0]) + '</span> <span class="rk860s-ti-v">' + esc(r[1]) + '</span></div>';
    }).join('') + '</div>';
    h += '<div class="rk860s-ti-btns">'
      + '<button type="button" data-rk860s-ti="doc"><span class="rk860s-ti-ic" aria-hidden="true">' + rk929bIco('cam', 'rkV860sCamTiG') + '</span>등록증 ' + (docUrl ? '다시 읽기' : '찍어서 읽기') + '</button>'
      + '<button type="button" class="own" data-rk860s-ti="mycar">내 차 정보</button></div>';
    el.innerHTML = h;
  }

  /* ── [등록증] 선택 시트 (카메라 / 갤러리) ── */
  function buildDocPick() {
    var sh = id('rk860sDocPick');
    if (sh) return sh;
    sh = document.createElement('div');
    sh.className = 'rk860s-sheet'; sh.id = 'rk860sDocPick'; sh.hidden = true;
    sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-label', '피견인차 등록증 — 카메라 또는 갤러리 선택');
    sh.innerHTML = '<div class="rk860s-card">'
      + '<div class="rk860s-hd"><b>피견인차 등록증</b><button type="button" class="rk860s-x" data-rk860s-dpclose="1" aria-label="닫기">✕</button></div>'
      + '<p class="rk860s-sub">등록증을 찍거나 사진을 고르면 차량번호·차명·차종·소유자·총중량·공차중량을 읽어 피견인차 칸에 채워요.</p>'
      + '<button type="button" class="rk860s-way" data-rk860s-way="cam" aria-label="카메라로 촬영 — 피견인차 등록증"><span class="ic" aria-hidden="true">' + rk929bIco('cam', 'rkV860sCamWayG') + '</span><span><b>카메라로 촬영</b><small>문서 4모서리 자동 보정 — 등록증을 비춰 주세요</small></span></button>'
      + '<button type="button" class="rk860s-way gal" data-rk860s-way="gal" aria-label="갤러리에서 고르기 — 피견인차 등록증"><span class="ic" aria-hidden="true">' + rk929bIco('gal', 'rkV860sGalWayG') + '</span><span><b>갤러리에서 고르기</b><small>이미 찍어 둔 등록증 사진 고르기</small></span></button>'
      + '</div>';
    document.body.appendChild(sh);
    return sh;
  }
  function openDocPick() {
    var sh = buildDocPick();
    sh.hidden = false;
    stackPush('rk860s_docpick', function () { closeDocPick(true); });
    S.doc.picks++;
    return true;
  }
  function closeDocPick(byBack) {
    var sh = id('rk860sDocPick'); if (!sh || sh.hidden) return;
    sh.hidden = true;
    if (!byBack) stackRemove('rk860s_docpick');
  }
  function triggerPick(way) {
    try { if (window.__rk819 && window.__rk819.openPick) window.__rk819.openPick('own'); } catch (e0) {}
    var inp = id(way === 'cam' ? 'r819PickCam' : 'r819PickGal');
    if (inp) { try { inp.value = ''; } catch (e1) {} try { inp.click(); } catch (e2) {} }
    S.doc.lastWay = way;
    try { window.__rk860sPick = { way: way, at: now() }; } catch (e3) {}
  }

  /* ── 전용 섹션 전환: [피견인차] → 계산서 장 «피견인차» 블록 열기 ── */
  function openTowedSection() {
    if (viewNow() !== 'docset') return false;
    try {
      var t = window.__talk;
      try { window.__rk860bFeeTab = false; } catch (e0) {}
      if (t && t.dsSetPage) t.dsSetPage(1);
      try { if (window.__rk819 && window.__rk819.openBig) window.__rk819.openBig('own', true); } catch (e1) {}
    } catch (e2) {}
    setTimeout(function () {
      try {
        var sc = id('r819Sc1'); var el = q('#rk819Host .r819-big[data-r819big="own"]');
        if (sc && el) sc.scrollTop = Math.max(0, el.offsetTop - 6);
        if (el) {
          el.classList.add('rk860s-focus');
          setTimeout(function () { try { el.classList.remove('rk860s-focus'); } catch (e3) {} }, 1600);
        }
        syncTowedInfo(true);
      } catch (e4) {}
    }, 70);
    S.doc.sec = 'towed'; S.doc.secAt = now();
    try { window.__rk860sSec = { sec: 'towed', at: now() }; } catch (e5) {}
    return true;
  }

  /* ── 내 차 정보 데이터 ── */
  function myCarData() {
    var keys = ['rk_cust_car_v1', 'rk_member_reg_v1', 'rk_driver_reg_v1'];
    for (var i = 0; i < keys.length; i++) {
      try {
        var j = JSON.parse(localStorage.getItem(keys[i]) || 'null'); if (!j || typeof j !== 'object') continue;
        var v = (j.vals && typeof j.vals === 'object') ? j.vals : j;
        var car = String(v.car || v.plate || v.carNo || '').trim();
        var model = String(v.model || v.carType || '').trim();
        var tel = String(v.tel || '').trim();
        var nm = String(v.name || '').trim();
        if (car || model || tel) return { name: nm, tel: tel, car: car, model: model, area: String(v.area || '').trim(), ins: String(v.ins || '').trim() };
      } catch (e0) {}
    }
    try {
      var pr = JSON.parse(localStorage.getItem('rk853_profile_v1') || 'null');
      if (pr && (pr.phone || pr.plate || pr.car)) return { name: String(pr.name || ''), tel: String(pr.phone || ''), car: String(pr.plate || ''), model: String(pr.car || ''), area: '', ins: '' };
    } catch (e1) {}
    return null;
  }
  function isRegistered() { var m = myCarData(); return !!(m && (m.tel || m.car || m.model)); }

  function fmtTel(s) {
    var d = String(s || '').replace(/\D/g, '').slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function stampNow() {
    var n = new Date(), p = function (x) { return (x < 10 ? '0' : '') + x; };
    return n.getFullYear() + '-' + p(n.getMonth() + 1) + '-' + p(n.getDate()) + ' ' + p(n.getHours()) + ':' + p(n.getMinutes());
  }

  /* ── 내 차 정보 패널 (피견인차 / 가입하기 2방식) ── */
  function buildMyCar() {
    var sh = id('rk860sMyCar');
    if (sh) return sh;
    sh = document.createElement('div');
    sh.className = 'rk860s-sheet'; sh.id = 'rk860sMyCar'; sh.hidden = true;
    sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-label', '가입하기 — 초간편 가입');
    sh.innerHTML = '<div class="rk860s-card">'
      + '<div class="rk860s-hd"><b>가입하기</b><button type="button" class="rk860s-x" data-rk860s-myclose="1" aria-label="닫기">✕</button></div>'
      + '<div class="rk860s-body" id="rk860sMyInfo" hidden></div>'
      + '<div class="rk860s-body" id="rk860sMyJoin" hidden>'
      + '  <p class="rk860s-sub" id="rk860sJoinSub">연락처와 필수 개인정보 동의만 하면 끝 — 초간편 가입</p>'
      + '  <label class="rk860s-fld"><span>연락처 <em>필수</em></span>'
      + '    <input id="rk860sJoinTel" type="tel" inputmode="numeric" maxlength="13" placeholder="010-0000-0000" autocomplete="tel" aria-label="연락처 필수"></label>'
      + '  <label class="rk860s-consent"><input type="checkbox" id="rk860sJoinConsent">'
      + '    <span><b>[필수]</b> 개인정보 이용 동의 — 연락처는 출동 연결·기사 배정에만 쓰고 외부에 공개하지 않아요.</span></label>'
      + '  <div class="rk860s-msg" id="rk860sJoinMsg" role="alert"></div>'
      + '  <button type="button" class="rk860s-go" id="rk860sJoinGo" disabled>가입하기</button>'
      + '</div></div>';
    document.body.appendChild(sh);
    var telInp = sh.querySelector('#rk860sJoinTel');
    var ck = sh.querySelector('#rk860sJoinConsent');
    var go = sh.querySelector('#rk860sJoinGo');
    function syncJoinBtn() {
      var dg = String(telInp.value || '').replace(/\D/g, '');
      go.disabled = !(dg.length >= 8 && ck.checked);
    }
    telInp.addEventListener('input', function () {
      var v = fmtTel(telInp.value);
      if (telInp.value !== v) telInp.value = v;
      var msg = sh.querySelector('#rk860sJoinMsg'); if (msg) { msg.textContent = ''; msg.classList.remove('ok'); }
      syncJoinBtn();
    });
    ck.addEventListener('change', function () { var msg = sh.querySelector('#rk860sJoinMsg'); if (msg) { msg.textContent = ''; msg.classList.remove('ok'); } syncJoinBtn(); });
    go.addEventListener('click', doJoin);
    return sh;
  }
  function renderMyCar(tab) {
    var sh = buildMyCar();
    var mine = myCarData();
    var info = sh.querySelector('#rk860sMyInfo');
    var join = sh.querySelector('#rk860sMyJoin');
    var telInp = sh.querySelector('#rk860sJoinTel');
    var ck = sh.querySelector('#rk860sJoinConsent');
    var go = sh.querySelector('#rk860sJoinGo');
    var msg = sh.querySelector('#rk860sJoinMsg');
    var sub = sh.querySelector('#rk860sJoinSub');
    tab = (tab === 'towed') ? 'towed' : 'join';
    if (!mine && tab !== 'towed') tab = 'join';
    S.doc.mycarTab = tab;
    qa('[data-rk860s-mytab]', sh).forEach(function (b) {
      var on = b.getAttribute('data-rk860s-mytab') === tab;
      b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    info.hidden = true;
    if (tab === 'join') {
      join.hidden = false;
      if (mine) {
        sub.textContent = '저장된 내 차 정보 — 연락처를 바꾸면 바로 갱신돼요';
        if (!telInp.value) telInp.value = fmtTel(mine.tel || '');
        var lines = [];
        if (mine.tel) lines.push('연락처 <b>' + esc(fmtTel(mine.tel)) + '</b>');
        if (mine.name) lines.push('성함 <b>' + esc(mine.name) + '</b>');
        if (mine.car || mine.model) lines.push('내 차 <b>' + esc([mine.model, mine.car].filter(Boolean).join(' · ')) + '</b>');
        if (mine.area) lines.push('지역 <b>' + esc(mine.area) + '</b>');
        if (mine.ins) lines.push('보험사 <b>' + esc(mine.ins) + '</b>');
        var old = sh.querySelector('.rk860s-sum');
        if (old) old.parentNode.removeChild(old);
        if (lines.length) {
          var sm = document.createElement('div'); sm.className = 'rk860s-sum'; sm.innerHTML = lines.join(' · ');
          join.insertBefore(sm, join.firstChild.nextSibling);
        }
        go.textContent = '가입 정보 저장하기';
      } else {
        sub.textContent = '연락처와 필수 개인정보 동의만 하면 끝 — 초간편 가입';
        telInp.value = ''; ck.checked = false;
        go.textContent = '가입하기';
      }
      if (msg) { msg.textContent = ''; msg.classList.remove('ok'); }
      go.disabled = !(String(telInp.value || '').replace(/\D/g, '').length >= 8 && ck.checked);
    } else {
      join.hidden = true;
    }
  }
  function openMyCar(tab) {
    /* v943 (305번) — «가입하기» 는 새 화면(#rk943Join: 내 정보·비회원 + 파란 신분증 + 필수 8개 허용 + 한 줄 자동 분류) 하나로 통일.
       옛 «내 차 정보 / 초간편 가입» 패널 대신 새 화면을 연다. */
    if (tab !== 'towed') {
      try { if (window.__rk943 && typeof window.__rk943.open === 'function') { window.__rk943.open('rk860s'); return { tab: 'join', registered: isRegistered() }; } } catch (eJ943) {}
    }
    var mine = isRegistered() ? myCarData() : null;
    /* 미등록 → «가입하기» 화면으로 즉시 전환 */
    var want = tab || (mine ? 'join' : 'join');
    if (!mine) want = 'join';
    if (tab === 'towed' && mine) { openTowedSection(); return; }
    var sh = buildMyCar();
    sh.hidden = false;
    renderMyCar(want);
    S.doc.mycarOpen = true; S.doc.mycarTab = want;
    stackPush('rk860s_mycar', function () { closeMyCar(true); });
    try { window.__rk860sMyCarState = { open: true, tab: want, registered: !!mine, mine: mine }; } catch (e0) {}
    return { tab: want, registered: !!mine };
  }
  function closeMyCar(byBack) {
    var sh = id('rk860sMyCar'); if (!sh || sh.hidden) return;
    sh.hidden = true;
    S.doc.mycarOpen = false;
    if (!byBack) stackRemove('rk860s_mycar');
  }
  function doJoin() {
    var sh = buildMyCar();
    var telInp = sh.querySelector('#rk860sJoinTel');
    var ck = sh.querySelector('#rk860sJoinConsent');
    var msg = sh.querySelector('#rk860sJoinMsg');
    var tel = fmtTel(telInp.value);
    var dg = String(tel).replace(/\D/g, '');
    var text = '';
    if (dg.length < 8) text = '연락처(전화번호)를 입력해 주세요 — 숫자 8자리 이상.';
    else if (!ck.checked) text = '개인정보 이용 동의에 체크해 주세요 — 동의해야 가입돼요.';
    if (text) { if (msg) { msg.textContent = text; msg.classList.remove('ok'); } try { if (!dg.length || dg.length < 8) telInp.focus(); } catch (e0) {} S.doc.joinBlocked = (S.doc.joinBlocked || 0) + 1; return false; }
    var prev = myCarData() || {};
    var st = stampNow();
    var obj = { memberType: 'personal', memberTypeLabel: '개인', memberTypeCustom: '', name: prev.name || '', tel: tel,
      car: prev.car || '', model: prev.model || '', area: prev.area || '', ins: prev.ins || '', savedAt: st,
      consent: { privacy: true, public: false, at: st, simple: true } };
    try { localStorage.setItem('rk_cust_car_v1', JSON.stringify(obj)); localStorage.setItem('rk_member_reg_v1', JSON.stringify(obj)); } catch (e1) {}
    try {
      var pj = JSON.parse(localStorage.getItem('rk853_profile_v1') || '{}') || {};
      pj.phone = tel; if (!pj.name && obj.name) pj.name = obj.name;
      localStorage.setItem('rk853_profile_v1', JSON.stringify(pj));
    } catch (e2) {}
    S.doc.joins++; S.doc.lastJoin = { tel: tel, at: now() };
    try { window.__rk860sJoin = { ok: true, tel: tel, at: now(), n: S.doc.joins }; } catch (e3) {}
    if (msg) { msg.textContent = '가입 완료 — 내 차 정보가 저장됐어요. 이제 출동 접수에 자동으로 채워져요.'; msg.classList.add('ok'); }
    var go = sh.querySelector('#rk860sJoinGo'); if (go) { go.disabled = true; go.textContent = '가입 완료 ✓'; }
    renderMyCarLate();
    return true;
  }
  function renderMyCarLate() {
    /* 저장된 요약을 가입하기 화면 위에 반영 */
    var sh = id('rk860sMyCar'); if (!sh) return;
    var join = sh.querySelector('#rk860sMyJoin'); if (!join) return;
    var mine = myCarData(); if (!mine) return;
    var old = sh.querySelector('.rk860s-sum'); if (old) old.parentNode.removeChild(old);
    var sm = document.createElement('div'); sm.className = 'rk860s-sum';
    sm.innerHTML = '연락처 <b>' + esc(mine.tel) + '</b>' + (mine.car || mine.model ? (' · 내 차 <b>' + esc([mine.model, mine.car].filter(Boolean).join(' · ')) + '</b>') : '') + ' · 개인정보 동의 <b>완료</b>';
    join.insertBefore(sm, join.firstChild.nextSibling);
    var sub = sh.querySelector('#rk860sJoinSub'); if (sub) sub.textContent = '저장된 내 차 정보 — 연락처를 바꾸면 바로 갱신돼요';
  }

  /* ── 문서 세트 클릭 위임 (역할 버튼·등록증·내 차 정보·시트 버튼·스트립 버튼) ── */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var z;
    if ((z = t.closest('#rk860RoleBar [data-rk860s-doc]'))) {
      e.preventDefault(); e.stopPropagation();
      openDocPick(); return;
    }
    if ((z = t.closest('#rk860RoleBar [data-rk860-role]'))) {
      var role = z.getAttribute('data-rk860-role');
      setTimeout(function () { try { if (role === 'own') openMyCar('join'); else openTowedSection(); } catch (e0) {} }, 0);
      return;
    }
    if ((z = t.closest('#rk860sDocPick [data-rk860s-way]'))) {
      e.preventDefault(); e.stopPropagation();
      var way = z.getAttribute('data-rk860s-way');
      closeDocPick();
      triggerPick(way); return;
    }
    if ((z = t.closest('#rk860sDocPick [data-rk860s-dpclose]'))) { e.preventDefault(); e.stopPropagation(); closeDocPick(); return; }
    if ((z = t.closest('#rk860sMyCar [data-rk860s-myclose]'))) { e.preventDefault(); e.stopPropagation(); closeMyCar(); return; }
    if ((z = t.closest('#rk860sMyCar [data-rk860s-mytab]'))) {
      e.preventDefault(); e.stopPropagation();
      var tb = z.getAttribute('data-rk860s-mytab');
      if (tb === 'towed') { closeMyCar(); openTowedSection(); } else renderMyCar('join');
      return;
    }
    if ((z = t.closest('#rk860sTowedInfo [data-rk860s-ti]'))) {
      e.preventDefault(); e.stopPropagation();
      var act = z.getAttribute('data-rk860s-ti');
      if (act === 'doc') openDocPick(); else if (act === 'mycar') openMyCar('join');
      return;
    }
  }, true);

  /* ══ 틱 ══════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { syncTopFill(); } catch (e0) {}
    try {
      var gn = id('goNow');
      if (gn && !gn.hidden && (Number(gn.getAttribute('data-dvstep')) || 0) === 2) { syncCctv(); if (VFS.open) syncVfsZ(); }
    } catch (e1) {}
    try { if (id('dvAccSms')) syncSms(); } catch (e2) {}
    try { if (id('dvSendBtn') || id('rk832Lights')) syncLeds(); } catch (e2b) {}
    try { syncInsSelects(); } catch (e3) {}
    try {
      if (viewNow() === 'docset' || (id('dsWrap') && !id('dsWrap').hidden)) {
        ensureRoleBar(); syncDocTop();
        if (S.carReg || docExists()) syncTowedInfo(false);
      }
    } catch (e4) {}
  }

  try { ensureInsShared(); } catch (eI0) {}
  try { document.addEventListener('DOMContentLoaded', tick); } catch (eD0) {}
  try { setInterval(tick, 220); } catch (eT1) {}
  try { tick(); } catch (eT2) {}

  window.__rk860s = {
    ver: '860s',
    tick: tick,
    parseCarReg: parseCarReg,
    applyCarRegOcr: applyCarRegOcr,
    openTowedSection: openTowedSection,
    openMyCar: openMyCar,
    closeMyCar: closeMyCar,
    openDocPick: openDocPick,
    closeDocPick: closeDocPick,
    openVfs: openVfs,
    closeVfs: closeVfs,
    INSURERS: RK860S_INS.slice(),
    state: function () {
      var gn = id('goNow'), top = id('rk845GnTop'), p2 = id('dvP2');
      var quick = id('rk853DvQuick'), toP3 = id('dvToP3'), dock = id('rk845GnDock');
      function rect(el) { if (!el) return null; var r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), disp: getComputedStyle(el).display }; }
      function ov(a, b) { if (!a || !b || !a.w || !b.w) return 0; return Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t)); }
      var qr = rect(quick), tr = rect(toP3), dr = rect(dock);
      return JSON.parse(JSON.stringify({
        ver: '860s', ticks: S.ticks, view: viewNow(), step: gn ? (Number(gn.getAttribute('data-dvstep')) || 0) : 0,
        topfill: top && top.classList.contains('rk860s-topfill'), topRect: rect(top),
        gosheet: document.documentElement.getAttribute('data-rk860r-gosheet'),
        cctv: { cards: S.cctv.cards, nameFix: S.cctv.nameFix, quickDisp: qr ? qr.disp : null, cctvMain: rect(id('dvCctvMain')), gnCctv: rect(id('gnCctv')), toP3: tr, dock: dr,
          ovQuickToP3: ov(qr, tr), ovToP3Dock: ov(tr, dr), ovQuickDock: ov(qr, dr) },
        vfs: { open: S.vfs.open, opens: S.vfs.opens, closes: S.vfs.closes, z: (VFS.zoom ? Number(VFS.zoom.z.toFixed(2)) : S.vfs.z), name: S.vfs.name, kind: S.vfs.kind },
        sms: { applied: S.sms, done: !!(id('dvAccSms') && id('dvAccSms').classList.contains('rk860s-sms')) },
        ins: { list: S.ins.list, enhanced: S.ins.enhanced, custom: S.ins.custom, lastCustom: S.ins.lastCustom,
          dvCount: id('dvInsSel') ? id('dvInsSel').options.length : 0, suCount: id('su-ins') ? id('su-ins').options.length : 0,
          dvVal: id('dvInsSel') ? id('dvInsSel').value : null },
        doc: { opened: S.doc.opened, sec: S.doc.sec, role: (function () { try { return window.__rk860Role || ''; } catch (e0) { return ''; } })(),
          mycarOpen: S.doc.mycarOpen, mycarTab: S.doc.mycarTab, joins: S.doc.joins, picks: S.doc.picks, lastWay: S.doc.lastWay,
          ocrRuns: S.doc.ocrRuns, lastOcr: S.doc.lastOcr, hasDoc: docExists(), registered: isRegistered(), page: (window.__talk && window.__talk.dsState) ? window.__talk.dsState.page : null },
        carReg: S.carReg, carRegLog: S.carRegLog.slice()
      }));
    }
  };
})();
