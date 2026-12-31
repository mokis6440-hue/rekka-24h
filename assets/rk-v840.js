/* ══════════════════════════════════════════════════════════════════════════════
   rk-v840.js — v840 로컬 미리보기 (커밋·푸시·실서버 배포 금지 · worker.js 무수정)
     ① 바로출동 + 멀티 모니터 2/3 단일 화면 통합
        · 홈 «바로출동요청» 등 원터치 → 멀티 2/3 자리에서 단독 «바로출동»(#goNow) 통합 화면이 바로 열린다(임베드)
        · 양옆 작은 ‹ › 버튼으로 멀티 모니터 1/3(CCTV 4칸) ↔ 2/3(통합 바로출동) ↔ 3/3(6분할 CCTV)
        · [일반|위성] 미니 토글 · ●○○ 3색 점등 관제 배지(항상 표시) · [● 전국 관제] · [● 위치전송·출동요청]
        · ① 위치·전송 | ② CCTV | ③ 실시간 | ④ 사고·보험 · 하단 지인 연락처 · 공유하기 · 내비 실행(얇은 라인 SVG)
        · 중복 «6분할 CCTV ›» 상단 버튼 · 중복 «바로출동 지도» 캡 · 멀티 자체 머리줄 → 삭제
     ② 고품격 홈 + 하단 유리 독 — 상단 [홈] · 홈 · [스마트] · [새로고침] · 캡슐 [접수 ›] 칩 통일 ·
        캐러셀 기본 10장(talk-mode) · 얇은 유리 파형 띠(#rk840Eq) · 떠 있는 유리 독(36px) · 홈 인디케이터
     ③ 도로 CCTV 6분할 — 16:9 카드(검은 레터박스 0) · 슬림 표기(안산 인근 6곳) · 중복 헤더/새로고침 삭제 ·
        하단 바 선명 · ‹ › 화살표 외곽(아래) · 카드 터치 100% 전체화면(rk-v826) + LIFO
     ④ 스마트 차량 연결 — 내 차 등록(12V 승용 / 24V 화물 · 비상 보호자 연락처 · localStorage) ·
        원터치 SOS(GPS + 보호자 sms:/tel:) · BLE OBD-II 시험 연결(지원 시 실연결 시도 · 미지원/자동 감지는 정직 안내) ·
        12V 승용 동글 → 24V 대형 화물차 장착 금지 경고 · ▦ 전체 메뉴 + 홈 위젯 ON/OFF 목록 타일
     ⑤ 마감 — 만능 카메라 토스트 1줄 · 음성방 일몰·물때 우측 상단 콤팩트(CSS)
   검증용: window.__rk840.state() · navGo(dir) · smartOpen/Close() · smartState() · sosTest()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk840) return;
  var V = '840';
  var SC_KEY = 'rk840_smartcar_v1';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function view() { try { var t = T(); return (t && t.state && t.state.view) || ''; } catch (e) { return ''; } }
  function rc() { try { return window.__rk817c || null; } catch (e) { return null; } }
  function mPage() { try { var r = rc(); return (r && typeof r.multiPage === 'function') ? r.multiPage() : -1; } catch (e) { return -1; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  function log(k, v) { try { window['__rk840' + k] = v; } catch (e) {} }

  var S = {
    ticks: 0, emb: false, embOpens: 0, embCloses: 0, sideClicks: 0, lastNav: null,
    suppressUntil: 0, eqBuilt: 0, handleBuilt: 0, smartOpen: false, smartSos: 0, smartTel: 0, smartBle: 0,
    tileAdded: 0, lastSub: '', hhmm: ''
  };

  /* ══════════════════════════════════════════════════════════════════════════
     ① 바로출동 + 멀티 2/3 통합 화면
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureGoNowUi() {
    var gn = id('goNow'); if (!gn) return;
    /* 양옆 작은 ‹ › — 멀티 모니터 전환 */
    if (!id('rk840NavPrev')) {
      var prev = document.createElement('button');
      prev.type = 'button'; prev.id = 'rk840NavPrev'; prev.className = 'rk840-side rk840-side-prev';
      prev.setAttribute('aria-label', '이전 화면 — 멀티 모니터 CCTV 4칸');
      prev.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
      gn.appendChild(prev);
      prev.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); navGo('prev'); });
      S.sideBtns = (S.sideBtns || 0) + 1;
    }
    if (!id('rk840NavNext')) {
      var next = document.createElement('button');
      next.type = 'button'; next.id = 'rk840NavNext'; next.className = 'rk840-side rk840-side-next';
      next.setAttribute('aria-label', '다음 화면 — 멀티 모니터 6분할 CCTV');
      next.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 5.5 16 12l-6.5 6.5"/></svg>';
      gn.appendChild(next);
      next.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); navGo('next'); });
    }
    /* [● 전국 관제] 미니 유리 알약 — [일반|위성] 바로 오른쪽 */
    if (!id('rk840Nation')) {
      var nb = document.createElement('button');
      nb.type = 'button'; nb.id = 'rk840Nation'; nb.className = 'rk840-pill rk840-nation';
      nb.setAttribute('aria-label', '전국 관제 — 전국 야간 관제 화면 열기');
      nb.innerHTML = '<i aria-hidden="true"></i><span>전국 관제</span>';
      gn.appendChild(nb);
      nb.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var ok = false;
        try { if (rc() && rc().openNation) { rc().openNation(); ok = true; } } catch (e0) {}
        if (!ok) { try { T().openTalkBundle('pub', ''); ok = true; } catch (e1) {} }
        log('NationTap', { ok: ok, at: now() });
      });
    }
    /* 3색 점등 관제 배지 — 항상 표시 (1차 5km 반경 이내 관제 중)
       v910 (#234718 4) — 위치 미연결(GPS 없음 · __goNowPos 없음)이면 «관제 중» 초록불·문구를 켜지 않는다(연결 후 표시) */
    var st = id('dvRadarStatus'), tx = id('dvRadarTx');
    var _noLoc840 = true;
    try { var _gp840 = window.__goNowPos; _noLoc840 = !(_gp840 && isFinite(_gp840.lat) && isFinite(_gp840.lng)); } catch (eNL840) {}
    try { var _gn840 = id('goNow'); if (_gn840) _gn840.classList.toggle('rk906-noloc', _noLoc840); } catch (eNL841) {}
    if (st && tx && !_noLoc840) {
      var cur = String(tx.textContent || '').replace(/\s+/g, ' ').trim();
      var cls = st.className || '';
      var lv = /is-l3/.test(cls) ? 3 : (/is-l2/.test(cls) ? 2 : 1);
      if (!cur || !/차\s/.test(cur)) {
        cur = '1차 5km 반경 이내 관제 중';
        if (tx.textContent !== cur) tx.textContent = cur;
      }
      if (/2차/.test(cur) && !/is-l2|is-l3/.test(cls)) { st.classList.remove('is-l1'); st.classList.add('is-l2'); lv = 2; }
      if (/3차/.test(cur) && !/is-l3/.test(cls)) { st.classList.remove('is-l1', 'is-l2'); st.classList.add('is-l3'); lv = 3; }
      if (!/is-l1|is-l2|is-l3/.test(st.className)) st.classList.add('is-l1');
      if (st.hidden) st.hidden = false;
      if (st.getAttribute('data-rk840-lv') !== String(lv)) st.setAttribute('data-rk840-lv', String(lv));
    }
    /* [● 위치전송·출동요청] — 메인 캡슐 점등 */
    var sb = id('dvSendBtn');
    if (sb && !sb.classList.contains('rk840-send')) sb.classList.add('rk840-send');
  }

  /* 멀티 2/3 자리에서 통합 화면(#goNow) 임베드 — 추가 뒤로가기 겹 0(LIFO 유지) */
  function openEmbedded() {
    var t = T(); if (!t || typeof t.openGoNow !== 'function') return false;
    var gn = id('goNow'); if (!gn) return false;
    if (gn.hidden) {
      try { t.openGoNow({}); } catch (e0) { return false; }
      /* openGoNow 가 쌓은 'gn' 겹을 제거하고 멀티 엔트리로 되돌린다 (popstate 는 d==len → 조용히 무시) */
      try {
        var st = t.rkStack || [];
        for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === 'gn') { st.splice(i, 1); break; }
        try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
        try { history.back(); } catch (e2) {}
      } catch (e3) {}
    }
    if (!S.emb) { S.emb = true; S.embOpens++; }
    try { document.documentElement.classList.add('rk840-emb'); } catch (e4) {}
    ensureGoNowUi();
    log('Emb', { open: true, at: now(), n: S.embOpens });
    return true;
  }
  function closeEmbedded() {
    if (!S.emb) return false;
    S.emb = false; S.embCloses++;
    try { document.documentElement.classList.remove('rk840-emb'); } catch (e0) {}
    try { var t = T(); if (t && t.closeGoNow) t.closeGoNow(true); } catch (e1) {}
    log('Emb', { open: false, at: now(), n: S.embCloses });
    return true;
  }

  function applyMulti(n) {
    try { if (rc() && rc().multiApply) rc().multiApply(n); } catch (e) {}
  }
  function navGo(dir) {
    var target = (dir === 'prev') ? 0 : 1;   /* v922 169 — 멀티 페이지 2장(CCTV 4칸·6분할) */
    S.sideClicks++;
    if (S.emb) {
      closeEmbedded();
      applyMulti(target);
      S.lastNav = { dir: dir, target: target, via: 'emb', at: now() };
    } else if (view() === 'multi') {
      /* 이미 멀티 안(1/3·3/3) — 페이지만 전환 */
      applyMulti(target);
      S.lastNav = { dir: dir, target: target, via: 'multi', at: now() };
    } else {
      /* 단독 바로출동 → 같은 통합 화면이 있는 멀티 모니터로 이어서 */
      var t = T();
      try { if (t && t.closeGoNow) t.closeGoNow(); } catch (e0) {}
      S.suppressUntil = now() + 1600;
      setTimeout(function () { try { t.runHomeSet('dispatch'); } catch (e1) {} }, 80);
      [380, 700, 1050].forEach(function (ms) { setTimeout(function () { applyMulti(target); }, ms); });
      S.lastNav = { dir: dir, target: target, via: 'standalone', at: now() };
    }
    log('Nav', S.lastNav);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ③ 도로 CCTV 6분할 — 슬림 표기 · 중복 정리
     ══════════════════════════════════════════════════════════════════════════ */
  function syncCctv() {
    if (view() !== 'cctv') return;
    var v = q('.tr-view-cctv'); if (v && !v.classList.contains('rk840-cctv')) v.classList.add('rk840-cctv');
    var sub = id('cctvSub');
    if (sub) {
      var t = String(sub.textContent || '');
      var m = t.match(/^(.*?)\s*인근.*?(\d+)\s*곳/);
      if (m) {
        var slim = (m[1].replace(/도로\s*CCTV.*$/, '').trim()) + ' 인근 ' + m[2] + '곳';
        if (sub.getAttribute('data-rk840-slim') !== slim) { sub.setAttribute('data-rk840-slim', slim); S.lastSub = slim; }
        if (!sub.classList.contains('rk840-slim')) sub.classList.add('rk840-slim');
      } else if (t) S.lastSub = t;
    }
    /* 멀티 페이지 0/2 의 상단 중복 [6분할 CCTV ›] 버튼 → 숨김(아래 스와이프 바에 1개만) */
    var add = id('mmAddPane');
    if (add) {
      var dup = /6분할\s*CCTV/.test(String(add.textContent || ''));
      if ((add.getAttribute('data-rk840dup') === '1') !== dup) add.setAttribute('data-rk840dup', dup ? '1' : '0');
    }
  }
  function syncMultiDup() {
    var add = id('mmAddPane');
    if (add) {
      var dup = /6분할\s*CCTV/.test(String(add.textContent || ''));
      if ((add.getAttribute('data-rk840dup') === '1') !== dup) add.setAttribute('data-rk840dup', dup ? '1' : '0');
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② 홈 — 얇은 유리 파형 띠 · 홈 인디케이터 · 유리 독
     ══════════════════════════════════════════════════════════════════════════ */
  var EQ_H = [3, 5, 8, 6, 10, 7, 12, 9, 5, 11, 8, 13, 10, 6, 9, 12, 8, 14, 9, 6, 10, 7, 11, 9, 13, 8, 5, 10, 7, 9, 12, 8, 6, 10, 7, 9, 5, 8, 4, 6];
  function ensureHomeEq() {
    var g = id('grabber'); if (!g) return;
    if (!id('rk840Eq')) {
      var el = document.createElement('div');
      el.id = 'rk840Eq'; el.setAttribute('aria-hidden', 'true');
      var h = '';
      for (var i = 0; i < 40; i++) {
        var hh = EQ_H[i % EQ_H.length];
        h += '<i style="height:' + hh + 'px;opacity:' + (0.42 + (hh / 14) * 0.34).toFixed(2)
          + ';animation-delay:-' + (i * 0.07).toFixed(2) + 's;animation-duration:' + (2.2 + (i % 5) * 0.25).toFixed(2) + 's"></i>';
      }
      el.innerHTML = h;
      g.appendChild(el);
      S.eqBuilt++;
    }
    if (!id('rk840Handle')) {
      var hd = document.createElement('div');
      hd.id = 'rk840Handle'; hd.setAttribute('aria-hidden', 'true');
      document.body.appendChild(hd);
      S.handleBuilt++;
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ④ 스마트 차량 연결
     ══════════════════════════════════════════════════════════════════════════ */
  function scLoad() {
    try {
      var j = JSON.parse(localStorage.getItem(SC_KEY) || 'null');
      if (j && typeof j === 'object') return { model: String(j.model || ''), voltage: (j.voltage === '24' ? '24' : '12'), guardian: String(j.guardian || '') };
    } catch (e) {}
    return { model: '', voltage: '12', guardian: '' };
  }
  function scSave(car) {
    try { localStorage.setItem(SC_KEY, JSON.stringify({ model: car.model || '', voltage: car.voltage === '24' ? '24' : '12', guardian: car.guardian || '', at: now() })); return true; } catch (e) { return false; }
  }
  function scState() { return { on: !!(id('rk840Smart') && !id('rk840Smart').hidden), car: scLoad(), opened: S.smartOpens || 0, saved: S.smartSaved || 0, sos: S.smartSos, tel: S.smartTel, ble: S.smartBle }; }

  function buildSmart() {
    var el = id('rk840Smart'); if (el) return el;
    el = document.createElement('div');
    el.id = 'rk840Smart'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '스마트 차량 연결 — 블루투스 · 진단 · 긴급 SOS');
    el.innerHTML = ''
      + '<div class="s-hd">'
      + '  <button type="button" class="s-back" id="rk840SmartBack" aria-label="스마트 차량 연결 닫기 — 이전 화면으로"><span class="chev" aria-hidden="true">‹</span>뒤로</button>'
      + '  <div class="s-ttl"><b>스마트 차량 연결</b><span>블루투스 · 진단 · 긴급 SOS</span></div>'
      + '</div>'
      + '<div class="s-body" id="rk840SmartBody">'
      /* ① 내 차 등록 */
      + '  <section class="s-card" aria-label="내 차 등록 — 차종 · 12V 승용 / 24V 화물 · 비상 보호자 연락처">'
      + '    <div class="s-card-hd"><span class="no">1</span><b>내 차 등록</b><small>이 폰에만 저장</small></div>'
      + '    <label class="s-fld"><span>차종</span><input id="rk840Model" type="text" autocomplete="off" placeholder="예: 5톤 메가트럭 · 24V 화물" aria-label="차종"></label>'
      + '    <div class="s-fld"><span>전원 구분</span>'
      + '      <div class="s-seg" role="group" aria-label="전원 구분 — 12V 승용 · 24V 화물">'
      + '        <button type="button" data-rk840v="12" id="rk840V12" aria-pressed="true">12V 승용</button>'
      + '        <button type="button" data-rk840v="24" id="rk840V24" aria-pressed="false">24V 화물</button>'
      + '      </div></div>'
      + '    <label class="s-fld"><span>비상 보호자 연락처</span><input id="rk840Guardian" type="tel" inputmode="numeric" maxlength="13" autocomplete="tel" placeholder="010-0000-0000" aria-label="비상 보호자 연락처"></label>'
      + '    <button type="button" class="s-go" id="rk840Save">내 차 정보 저장</button>'
      + '    <div class="s-status" id="rk840SaveSt" role="status" aria-live="polite"></div>'
      + '  </section>'
      /* ② 원터치 SOS */
      + '  <section class="s-card" aria-label="원터치 SOS — 현재 GPS 위치와 보호자 문자·전화 즉시 연결">'
      + '    <div class="s-card-hd"><span class="no">2</span><b>원터치 SOS</b><small>지금 GPS 위치를 함께 보내요</small></div>'
      + '    <button type="button" class="s-sos" id="rk840Sos" aria-label="원터치 SOS — 현재 위치를 보호자에게 문자로 즉시 보내기">'
      + '      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2 2.8 19.4a1.3 1.3 0 0 0 1.1 2h16.2a1.3 1.3 0 0 0 1.1-2Z"/><path d="M12 9.4v4.6M12 17v.1"/></svg>'
      + '      원터치 SOS — 보호자에게 위치 문자'
      + '    </button>'
      + '    <div class="s-row2">'
      + '      <button type="button" class="s-btn2" id="rk840CallGuardian" aria-label="비상 보호자에게 바로 전화">보호자에게 전화</button>'
      + '      <a class="s-btn2" id="rk840CallMain" href="tel:15994984" aria-label="렉카연대 1599-4984 바로 전화">1599-4984 전화</a>'
      + '    </div>'
      + '    <p class="s-note" id="rk840SosPreview">보낼 문구: [렉카연대 긴급 SOS] 차종 · 전원 구분 · 현재 위치 좌표 + 지도 링크</p>'
      + '    <div class="s-status" id="rk840SosSt" role="status" aria-live="polite"></div>'
      + '  </section>'
      /* ③ BLE OBD-II */
      + '  <section class="s-card" aria-label="블루투스 OBD-II 진단 — 시험 연결">'
      + '    <div class="s-card-hd"><span class="no">3</span><b>블루투스 OBD-II 진단</b><small>안드로이드 Chrome</small></div>'
      + '    <button type="button" class="s-go" id="rk840BleBtn" aria-label="BLE OBD-II 시험 연결 — 주변 블루투스 OBD-II 기기에 연결 시도">BLE OBD-II 시험 연결</button>'
      + '    <div class="s-status" id="rk840BleSt" role="status" aria-live="polite"></div>'
      + '    <p class="s-ble" id="rk840BleNote">BLE(Web Bluetooth)는 안드로이드 Chrome에서 연결을 시도할 수 있어요 · 클래식 블루투스 · 백그라운드 상시 자동 감지 · 주행 진단 자동 기록은 <b>정식 안드로이드 앱 단계 지원</b>입니다.</p>'
      + '  </section>'
      + '  <p class="s-warn" role="note">⚠ 12V 승용 동글 → 24V 대형 화물차 장착 금지 — 화물차는 24V 전용 동글만 사용하세요.</p>'
      + '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', onSmartClick, true);
    return el;
  }

  function scSyncUi() {
    var car = scLoad();
    var mi = id('rk840Model'), mg = id('rk840Guardian');
    if (mi && document.activeElement !== mi) mi.value = car.model || '';
    if (mg && document.activeElement !== mg) mg.value = car.guardian || '';
    [['12', 'rk840V12'], ['24', 'rk840V24']].forEach(function (p) {
      var b = id(p[1]); if (!b) return;
      var on = car.voltage === p[0];
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var pv = id('rk840SosPreview');
    if (pv) pv.textContent = '보낼 문구: ' + sosText(car, null, null);
  }
  function sosText(car, lat, lng) {
    var v = car.voltage === '24' ? '24V 화물' : '12V 승용';
    var pos = (lat != null && lng != null)
      ? ('위치 ' + Number(lat).toFixed(5) + ', ' + Number(lng).toFixed(5) + ' · 지도 https://maps.google.com/?q=' + Number(lat).toFixed(5) + ',' + Number(lng).toFixed(5))
      : '현재 위치 좌표 + 지도 링크 첨부';
    return '[렉카연대 긴급 SOS] ' + (car.model || '내 차') + ' (' + v + ') · ' + pos;
  }
  function curPos(cb) {
    var done = false;
    function fin(lat, lng, src) { if (done) return; done = true; cb(Number(lat), Number(lng), src); }
    function fb() {
      if (done) return;
      try { var gp = window.__goNowPos; if (gp && isFinite(gp.lat) && isFinite(gp.lng)) return fin(gp.lat, gp.lng, 'gonow'); } catch (e1) {}
      try { var gm = window.__goNowMap; if (gm && isFinite(gm.lat) && isFinite(gm.lng)) return fin(gm.lat, gm.lng, 'map'); } catch (e2) {}
      fin(37.3345, 126.8636, 'default');
    }
    try {
      if (navigator.geolocation && navigator.geolocation.getCurrentPosition) {
        navigator.geolocation.getCurrentPosition(
          function (p) { fin(p.coords.latitude, p.coords.longitude, 'gps'); },
          function () { fb(); },
          { enableHighAccuracy: true, timeout: 2200, maximumAge: 30000 }
        );
      } else fb();
    } catch (e0) { fb(); }
    setTimeout(fb, 2400);
  }

  function smartSos() {
    var st = id('rk840SosSt');
    var car = scLoad();
    var g = digits(car.guardian);
    S.smartSos++;
    if (!g || g.length < 9) {
      if (st) st.textContent = '먼저 ① 내 차 등록에서 비상 보호자 연락처를 저장해 주세요.';
      try { var gi = id('rk840Guardian'); if (gi) gi.focus(); } catch (e0) {}
      log('Sos', { ok: false, why: 'no-guardian', at: now() });
      return false;
    }
    if (st) st.textContent = '현재 위치 확인 중…';
    curPos(function (lat, lng, src) {
      var body = sosText(car, lat, lng);
      var href = 'sms:' + g + '?body=' + encodeURIComponent(body);
      var rec = { ok: true, at: now(), tel: g, lat: lat, lng: lng, src: src, body: body, href: href };
      S.sosRec = rec;
      log('Sos', rec);
      if (st) st.textContent = '보호자 ' + g + ' 에게 위치 문자를 준비했어요 — 문자 앱에서 [보내기]만 누르면 돼요.';
      try { var pv = id('rk840SosPreview'); if (pv) pv.textContent = '보낸 문구: ' + body; } catch (e1) {}
      try { location.href = href; } catch (e2) {}
    });
    return true;
  }
  function smartCallGuardian() {
    var car = scLoad(); var g = digits(car.guardian);
    S.smartTel++;
    if (!g || g.length < 9) { var st = id('rk840SosSt'); if (st) st.textContent = '먼저 ① 내 차 등록에서 비상 보호자 연락처를 저장해 주세요.'; return false; }
    log('Tel', { at: now(), tel: g });
    try { location.href = 'tel:' + g; } catch (e0) {}
    return true;
  }
  function smartBle() {
    var st = id('rk840BleSt');
    S.smartBle++;
    var bt = (typeof navigator !== 'undefined') ? navigator.bluetooth : null;
    if (!bt || typeof bt.requestDevice !== 'function') {
      if (st) st.textContent = '이 브라우저는 BLE(Web Bluetooth)를 지원하지 않아요 — 정식 안드로이드 앱 단계 지원.';
      log('Ble', { ok: false, why: 'unsupported', at: now() });
      return false;
    }
    if (st) st.textContent = '주변 BLE OBD-II 기기를 찾는 중… (기기 선택 창에서 OBD-II를 골라 주세요)';
    var rec = { ok: null, at: now() };
    try {
      bt.requestDevice({ acceptAllDevices: true, optionalServices: [0xfff0, 0x18f0, 0xffe0, 0x180f, 0x1812, '0000fff0-0000-1000-8000-00805f9b34fb', '000018f0-0000-1000-8000-00805f9b34fb'] })
        .then(function (dev) {
          rec.device = dev && (dev.name || dev.id || 'BLE OBD-II');
          if (st) st.textContent = '연결 시도 중… ' + rec.device;
          return dev.gatt && dev.gatt.connect ? dev.gatt.connect() : null;
        })
        .then(function (srv) {
          rec.ok = true; rec.services = srv ? 1 : 0;
          if (st) st.textContent = 'BLE OBD-II 연결됨 — 시험 연결이 열렸어요(진단 프로토콜 해석은 정식 안드로이드 앱 단계).';
          log('Ble', rec);
        })
        .catch(function (err) {
          rec.ok = false; rec.why = String((err && (err.message || err.name)) || err || '취소/지원 기기 없음');
          if (st) st.textContent = 'BLE 연결 안 됨 — ' + rec.why;
          log('Ble', rec);
        });
      log('BleTry', { at: now() });
      return true;
    } catch (e0) {
      rec.ok = false; rec.why = String(e0 && e0.message || e0);
      if (st) st.textContent = 'BLE 연결 안 됨 — ' + rec.why;
      log('Ble', rec);
      return false;
    }
  }
  function onSmartClick(e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (t.closest('#rk840SmartBack')) { e.preventDefault(); closeSmart(false); return; }
    var vb = t.closest('[data-rk840v]');
    if (vb) {
      e.preventDefault();
      var car = scLoad(); car.voltage = vb.getAttribute('data-rk840v') === '24' ? '24' : '12';
      /* 폼에 적힌 차종·연락처도 함께 저장 */
      var mi = id('rk840Model'), mg = id('rk840Guardian');
      if (mi) car.model = String(mi.value || '').trim();
      if (mg) car.guardian = String(mg.value || '').trim();
      scSave(car); scSyncUi(); return;
    }
    if (t.closest('#rk840Save')) {
      e.preventDefault();
      var c2 = { model: String((id('rk840Model') || {}).value || '').trim(), voltage: scLoad().voltage, guardian: String((id('rk840Guardian') || {}).value || '').trim() };
      scSave(c2); S.smartSaved = (S.smartSaved || 0) + 1;
      var st = id('rk840SaveSt'); if (st) st.textContent = '저장했어요 — 이 폰에만 저장됩니다(서버 전송 0).';
      scSyncUi(); log('Save', { car: c2, at: now() });
      return;
    }
    if (t.closest('#rk840Sos')) { e.preventDefault(); smartSos(); return; }
    if (t.closest('#rk840CallGuardian')) { e.preventDefault(); smartCallGuardian(); return; }
    if (t.closest('#rk840BleBtn')) { e.preventDefault(); smartBle(); return; }
  }

  function openSmart() {
    var el = buildSmart();
    if (!el.hidden) return true;
    el.hidden = false; S.smartOpen = true; S.smartOpens = (S.smartOpens || 0) + 1;
    scSyncUi();
    try { var b = id('rk840SmartBody'); if (b) b.scrollTop = 0; } catch (e0) {}
    try { if (window.rkHistPushFn) window.rkHistPushFn('rk840smart', function () { closeSmart(true); }); } catch (e1) {}
    log('Open', { at: now(), n: S.smartOpens });
    return true;
  }
  function closeSmart(byBack) {
    var el = id('rk840Smart'); if (!el || el.hidden) return false;
    el.hidden = true; S.smartOpen = false;
    if (!byBack) { try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk840smart'); } catch (e0) {} }
    log('Close', { byBack: !!byBack, at: now() });
    return true;
  }
  try { window.rk840SmartOpen = openSmart; window.rk840SmartClose = closeSmart; } catch (eS0) {}

  /* ▦ 전체 메뉴 + 홈 위젯 ON/OFF 목록 타일 */
  var TILE_SVG = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><use href="#i-smartcar"></use></svg>';
  function ensureMenuTile() {
    var r = window.__rk823;
    if (!r || typeof r.groups !== 'function') return false;
    var groups = r.groups();
    if (!groups || !groups[0] || !groups[0].items) return false;
    var items = groups[0].items;
    var idx = -1;
    for (var i = 0; i < items.length; i++) if (items[i] && items[i].rk840) { idx = i; break; }
    if (idx < 0) {
      idx = items.length;
      items.push({ rk840: 1, ic: TILE_SVG, lb: '스마트 차량 연결', sub: '블루투스 · 진단 · 긴급 SOS', run: function () { openSmart(); } });
      S.tileAdded++;
    }
    var sheet = id('rk823All');
    if (sheet) {
      var have = sheet.querySelector('.rk823-tile[data-rk840tile="1"]');
      if (!have) {
        var sel = '.rk823-tile[data-rk823g="0"][data-rk823i="' + idx + '"]';
        var ex = sheet.querySelector(sel);
        if (ex) ex.setAttribute('data-rk840tile', '1');
        else {
          var grid = sheet.querySelector('.rk823-grp[data-rk823grp="0"] .rk823-grid');
          if (grid) {
            var b = document.createElement('button');
            b.type = 'button'; b.className = 'rk823-tile rk840-tile';
            b.setAttribute('data-rk840tile', '1'); b.setAttribute('data-rk823g', '0'); b.setAttribute('data-rk823i', String(idx)); b.setAttribute('data-rk823kind', 'run');
            b.setAttribute('aria-label', '스마트 차량 연결 — 블루투스 · 진단 · 긴급 SOS');
            b.innerHTML = '<i class="ic" aria-hidden="true">' + TILE_SVG + '</i><span class="lb">스마트 차량 연결</span><span class="sub">블루투스 · 진단 · 긴급 SOS</span>';
            grid.appendChild(b);
            var em = sheet.querySelector('.rk823-grp[data-rk823grp="0"] .rk823-grphd em'); if (em) em.textContent = items.length + '개';
          }
        }
      }
    }
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     틱 — 통합 화면 임베드 · 중복 정리 · 홈 · CCTV
     ══════════════════════════════════════════════════════════════════════════ */
  var LAST = { view: '', emb: false };
  function tick() {
    S.ticks++;
    try {
      var v = view();
      var gn = id('goNow');
      var gnOpen = !!(gn && !gn.hidden);
      if (gnOpen) ensureGoNowUi();

      if (v === 'multi') {
        var pg = mPage();
        var wantEmb = (pg === 1) && !gnOpen && now() > S.suppressUntil;
        if (wantEmb) openEmbedded();
        else if (S.emb && pg !== 1 && !gnOpen) { S.emb = false; S.embCloses++; try { document.documentElement.classList.remove('rk840-emb'); } catch (e0) {} }
        if (S.emb && gnOpen) { try { document.documentElement.classList.add('rk840-emb'); } catch (e1) {} }
        syncMultiDup();
      } else {
        if (S.emb) {
          S.emb = false; S.embCloses++;
          try { document.documentElement.classList.remove('rk840-emb'); } catch (e2) {}
          try { if (gnOpen && T() && T().closeGoNow) T().closeGoNow(true); } catch (e3) {}
        }
      }

      if (v === 'cctv') syncCctv();
      else {
        var add = id('mmAddPane');
        if (add && add.getAttribute('data-rk840dup') === '1' && String(add.textContent || '').indexOf('6분할') < 0) add.removeAttribute('data-rk840dup');
      }

      if (v === 'home' || document.documentElement.getAttribute('data-rko') === 'home') ensureHomeEq();
      try { ensureMenuTile(); } catch (e4) {}

      LAST.view = v; LAST.emb = S.emb;
    } catch (e) { /* noop */ }
  }

  /* 통합 화면(임베드)에서 뒤로(←) 버튼 → 멀티 뷰 자체를 한 겹 뒤로 */
  document.addEventListener('click', function (e) {
    try {
      if (!S.emb) return;
      var t = e.target && e.target.closest ? e.target : null;
      if (t && t.closest('#gnBack')) {
        e.preventDefault(); e.stopPropagation();
        if (e.stopImmediatePropagation) e.stopImmediatePropagation();
        log('Back', { at: now() });
        try { history.back(); } catch (e0) {}
      }
    } catch (e1) {}
  }, true);

  function init() {
    try { ensureHomeEq(); } catch (e0) {}
    try { ensureMenuTile(); } catch (e1) {}
    try { tick(); } catch (e2) {}
    try { setInterval(tick, 160); } catch (e3) {}
    try { window.addEventListener('load', tick); } catch (e4) {}
    try { document.addEventListener('visibilitychange', tick); } catch (e5) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk840 = {
    ver: V,
    tick: tick,
    navGo: navGo,
    openEmbedded: openEmbedded,
    closeEmbedded: closeEmbedded,
    smartOpen: openSmart, smartClose: closeSmart, smartSos: smartSos, smartBle: smartBle, smartCallGuardian: smartCallGuardian,
    SC_KEY: SC_KEY,
    smartState: scState,
    isEmb: function () { return !!S.emb; },
    state: function () {
      var gn = id('goNow');
      var st = id('dvRadarStatus'), tx = id('dvRadarTx');
      var sb = id('dvSendBtn');
      var nv = id('rk840NavPrev'), nx = id('rk840NavNext'), nat = id('rk840Nation');
      var fr = id('rk830GnFriend'), sh = id('rk830GnShare'), nb = id('dvNavBtn');
      var add = id('mmAddPane');
      var grid = id('cctvGrid');
      var cards = qa('#cctvGrid .tr-cctv-card');
      function R(e) { if (!e) return null; var r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; }
      var eq = id('rk840Eq');
      return {
        ver: V, view: view(), page: mPage(), emb: !!S.emb, embOpens: S.embOpens, embCloses: S.embCloses,
        goNow: { open: !!(gn && !gn.hidden), hidden: !gn || gn.hidden, r: R(gn) },
        side: { prev: !!nv, next: !!nx, prevR: R(nv), nextR: R(nx), clicks: S.sideClicks },
        nation: { has: !!nat, r: R(nat), txt: nat ? String(nat.textContent || '').trim() : '' },
        radar: st ? { hidden: st.hidden, cls: st.className, lv: st.getAttribute('data-rk840-lv') || '', txt: tx ? tx.textContent : '', dots: qa('.rk832-lights i', st).length, r: R(st) } : null,
        send: sb ? { txt: String(sb.textContent || '').replace(/\s+/g, ' ').trim(), cls: sb.className, r: R(sb) } : null,
        quick: { friend: !!fr, share: !!sh, friendSvg: !!(fr && fr.querySelector('svg')), shareSvg: !!(sh && sh.querySelector('svg')), navSvg: !!(nb && nb.querySelector('svg')), friendTxt: fr ? String(fr.textContent || '').trim() : '', shareTxt: sh ? String(sh.textContent || '').trim() : '' },
        dup: { addPaneDup: !!(add && add.getAttribute('data-rk840dup') === '1'), addPaneDisp: add ? getComputedStyle(add).display : '', mmHeadDisp: (function () { var h = q('.tr-view-multi .tr-mm-head'); return h ? getComputedStyle(h).display : ''; })(), swipeDisp: (function () { var h = id('rk820Swipe'); return h ? getComputedStyle(h).display : ''; })() },
        cctv: grid ? {
          cls: grid.className, cards: cards.length,
          card: cards[0] ? R(cards[0]) : null,
          media: cards[0] ? R(cards[0].querySelector('.tr-cctv-media')) : null,
          cap: cards[0] ? R(cards[0].querySelector('.tr-cctv-cap')) : null,
          name: cards[0] && cards[0].querySelector('.tr-cctv-name') ? cards[0].querySelector('.tr-cctv-name').textContent : '',
          dist: cards[0] && cards[0].querySelector('.tr-cctv-d') ? cards[0].querySelector('.tr-cctv-d').textContent : '',
          sub: id('cctvSub') ? id('cctvSub').textContent : '',
          headB: (function () { var b = q('.tr-view-cctv .tr-view-head b'); return b ? getComputedStyle(b).display : ''; })(),
          refresh: (function () { var b = id('cctvRefresh'); return b ? getComputedStyle(b).display : ''; })(),
          edgeL: (function () { var e = id('edgeHoldL'); var b = e && e.querySelector('b'); return b ? R(b) : null; })()
        } : null,
        home: {
          eq: !!eq, eqBars: eq ? eq.children.length : 0, eqR: R(eq), eqOldDisp: (function () { var o = id('rkOEq'); return o ? getComputedStyle(o).display : ''; })(),
          handle: !!id('rk840Handle'),
          dock: R(id('inputBar')), dockRadius: (function () { var d = id('inputBar'); return d ? getComputedStyle(d).borderRadius : ''; })(),
          camBtnDisp: (function () { var b = id('rk816sCamBtn'); return b ? getComputedStyle(b).display : ''; })(),
          crumbTxt: (function () { var c = id('rkOCrumb'); return c ? String(c.textContent || '').replace(/\s+/g, ' ').trim() : ''; })(),
          crumbSmallDisp: (function () { var s = q('#rkOCrumb small'); return s ? getComputedStyle(s).display : ''; })(),
          ttlDisp: (function () { var t = q('#pfStage .tr-pf-ttl'); return t ? getComputedStyle(t).display : ''; })(),
          visCards: qa('#pfDeck .tr-pf-card').filter(function (c) { return !c.classList.contains('is-hidden'); }).length,
          count: (function () { var c = id('pfCount'); return c ? c.textContent : ''; })(),
          callGo: R(id('rk816sCallGo')), allBtn: R(id('rk823AllBtn')),
          callGoRadius: (function () { var b = id('rk816sCallGo'); return b ? getComputedStyle(b).borderRadius : ''; })(),
          callGoBg: (function () { var b = id('rk816sCallGo'); return b ? getComputedStyle(b).backgroundImage.slice(0, 80) : ''; })(),
          allBtnRadius: (function () { var b = id('rk823AllBtn'); return b ? getComputedStyle(b).borderRadius : ''; })()
        },
        smart: scState(),
        tile: { added: S.tileAdded, has: !!q('#rk823All [data-rk840tile="1"]'), allTiles: qa('#rk823All .rk823-tile').length },
        sub: S.lastSub, lastNav: S.lastNav, sosRec: S.sosRec || null,
        ble: window.__rk840Ble || null, ticks: S.ticks
      };
    }
  };
})();
