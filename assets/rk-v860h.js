/*! rk-v860h.js — v860h 7c 로컬 미리보기 보조 레이어 (커밋·배포 전용 아님 · HEAD 8f5a562 + 로컬만)
   ① CCTV 2화면 상단 4칸 «사각 박스» 통일
        · 1화면(바로출동 · CCTV 시트): #cctv-tabs 안에 .rk860h-roadrow(4칸) + .rk860h-subrow(실시간·녹화·관심·상황실 작은 보조 줄)로 재배치
        · 2화면(도로 CCTV 6분할): 같은 4칸 .rk860h-roadrow2 추가 — 클릭은 rk-v860.setCctvFilter 로 기존 로직 그대로
   ② 표준 요금표 → ② 요금표: 기타 신고요금 5개 칩 1줄 쉬운 설명 · 2020.10.1 근거 조항/보관료/증빙 4종 접힘 안내 주입
   ③ 검증용: window.__rk860h.state() · roadClick(code) · lawGuideOpen(bool) */
(function () {
  'use strict';
  if (window.__rk860h) return;
  var V = '860h';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function viewNow() { try { return (window.__talk && window.__talk.state && window.__talk.state.view) || ''; } catch (e) { return ''; } }

  var S = { ticks: 0, sheetBuilds: 0, subBuilds: 0, viewRowBuilds: 0, etcBuilds: 0, lawBuilds: 0, roadClicks: 0, lastRoad: '', err: '' };
  var CCTVS = [['hw', '고속도로'], ['rd', '일반국도'], ['ex', '전용도로'], ['city', '시내도로']];

  /* ══════════════════════════════════════════════════════════════════════════
     ①-A  1화면(바로출동 · CCTV 시트) — #cctv-tabs 재배치
     ══════════════════════════════════════════════════════════════════════════ */
  var ROAD_IDS = ['rk853CctvHw', 'rk853CctvRd', 'rk860CctvEx', 'rk860CctvCity'];
  function ensureSheetTabs() {
    var tabs = id('cctv-tabs'); if (!tabs) return;
    if (!tabs.classList.contains('rk860h-tabs')) tabs.classList.add('rk860h-tabs');
    var row = id('rk860hRoadRow');
    if (!row || row.parentNode !== tabs) {
      row = document.createElement('div');
      row.id = 'rk860hRoadRow'; row.className = 'rk860h-roadrow';
      row.setAttribute('role', 'tablist'); row.setAttribute('aria-label', '도로 CCTV 구분 — 고속도로 · 일반국도 · 전용도로 · 시내도로');
      tabs.insertBefore(row, tabs.firstChild);
      S.sheetBuilds++;
    }
    /* 4구분 버튼은 반드시 row 안으로 (rk-v853 이 늦게 만들어 subrow/tabs 에 붙여도 되돌림) */
    var want = [];
    ROAD_IDS.forEach(function (bid) {
      var b = id(bid); if (!b) return;
      want.push(b);
      if (b.parentNode !== row) row.appendChild(b);
      if (!b.classList.contains('rk860h-roadbox')) b.classList.add('rk860h-roadbox');
    });
    if (want.length === 4) {
      var cur = qa('.rk860h-roadbox', row);
      var same = cur.length === 4 && cur.every(function (b, i) { return b === want[i]; });
      if (!same) want.forEach(function (b) { row.appendChild(b); });
    }
    /* 실시간 · 녹화 검색 · 관심 · 상황실 → 작은 보조 줄(subrow) */
    var sub = id('rk860hSubRow');
    if (!sub || sub.parentNode !== tabs) {
      sub = document.createElement('div');
      sub.id = 'rk860hSubRow'; sub.className = 'rk860h-subrow';
      sub.setAttribute('role', 'group'); sub.setAttribute('aria-label', 'CCTV 보기 — 실시간 · 녹화 검색 · 관심 CCTV · 상황실');
      if (row.nextSibling) tabs.insertBefore(sub, row.nextSibling); else tabs.appendChild(sub);
      S.subBuilds++;
    }
    var keep = [id('cctv-tab-live'), id('cctv-tab-arch'), id('cctv-favacts')].filter(Boolean);
    var cur2 = Array.prototype.slice.call(sub.children);
    var same2 = cur2.length === keep.length && cur2.every(function (b, i) { return b === keep[i]; });
    if (!same2 && keep.length) keep.forEach(function (b) { sub.appendChild(b); });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ①-B  2화면(도로 CCTV 6분할) — 같은 4칸 사각 박스 1줄 추가
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureViewRoadRow() {
    if (viewNow() !== 'cctv') return;
    var view = q('.tr-view-cctv'); if (!view) return;
    var row = id('rk860hRoadRow2');
    if (!row) {
      row = document.createElement('div');
      row.id = 'rk860hRoadRow2'; row.className = 'rk860h-roadrow rk860h-roadrow2';
      row.setAttribute('role', 'tablist'); row.setAttribute('aria-label', '도로 CCTV 구분 — 고속도로 · 일반국도 · 전용도로 · 시내도로');
      row.innerHTML = CCTVS.map(function (c) {
        return '<button type="button" role="tab" class="rk860h-roadbox" data-rk860h-road="' + c[0] + '" aria-selected="false">' + c[1] + '</button>';
      }).join('');
      row.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk860h-road]') : null; if (!b) return;
        e.preventDefault(); e.stopPropagation();
        roadClick(b.getAttribute('data-rk860h-road'));
      });
      S.viewRowBuilds++;
    }
    var bar = id('rk860CctvBar'), grid = id('cctvGrid');
    if (bar) { if (row.nextSibling !== bar) view.insertBefore(row, bar); }
    else if (grid) { if (row.nextSibling !== grid) view.insertBefore(row, grid); }
    else if (row.parentNode !== view) view.appendChild(row);
    syncViewRoad();
  }
  function roadClick(code) {
    if (!code) return false;
    S.roadClicks++; S.lastRoad = code;
    try {
      var r = window.__rk860;
      if (r && r.cctvState) { r.cctvState.place = ''; r.cctvState.nearDenied = false; r.cctvState.focusSearchDone = false; }
      if (r && typeof r.setCctvFilter === 'function') r.setCctvFilter(code);
      else if (r && r.cctvState) r.cctvState.road = code;
    } catch (e0) { S.err = String(e0); }
    return true;
  }
  function syncViewRoad() {
    var row = id('rk860hRoadRow2'); if (!row) return;
    var cs = (window.__rk860 && window.__rk860.cctvState) || { road: 'hw', quick: '' };
    var road = cs.road || 'hw', quick = cs.quick || '';
    var roadOn = (quick === '' || quick === 'jam');
    qa('[data-rk860h-road]', row).forEach(function (b) {
      var on = roadOn && b.getAttribute('data-rk860h-road') === road;
      if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     ② 표준 요금표 → ② 요금표 (#r819Sc1)
        (a) 기타 신고요금 5개 칩 1줄 쉬운 설명
        (b) 2020.10.1 근거 조항 · 보관료 · 증빙 4종 접힘 안내
     ══════════════════════════════════════════════════════════════════════════ */
  var ETC_DESC = [
    ['대기료', '기다린 시간만큼 내요', '(별도 협의)'],
    ['도선료', '배 타고 건널 때 내요', '(실제 영수증 실비)'],
    ['통행료', '톨게이트 지난 값이에요', '(실제 영수증·하이패스 실비)'],
    ['특수장비', '크레인 등 장비 값이에요', '(장비·시간별 사전 협의)'],
    ['실비', '현장에서 실제로 쓴 돈이에요', '(증빙 영수증 실비)']
  ];
  function ensureEtcDesc() {
    var quick = id('r819EtcQuick'); if (!quick) return;
    if (!id('rk860hEtcDesc')) {
      var d = document.createElement('div');
      d.id = 'rk860hEtcDesc'; d.className = 'rk860h-etcdesc';
      d.setAttribute('role', 'note'); d.setAttribute('aria-label', '기타 신고요금 5개 항목 쉬운 설명');
      d.innerHTML = ETC_DESC.map(function (x) {
        return '<div class="rk860h-etcd" data-rk860h-etc="' + x[0] + '"><b>' + x[0] + '</b><span>' + x[1] + ' <i>' + x[2] + '</i></span></div>';
      }).join('');
      if (quick.nextSibling) quick.parentNode.insertBefore(d, quick.nextSibling); else quick.parentNode.appendChild(d);
      S.etcBuilds++;
    }
    syncEtcDesc();
  }
  function syncEtcDesc() {
    var desc = id('rk860hEtcDesc'); if (!desc) return;
    var on = {};
    qa('#r819EtcRows .etcn').forEach(function (inp) { var v = String(inp.value || '').trim(); if (v) on[v] = 1; });
    qa('.rk860h-etcd', desc).forEach(function (r) {
      var nm = r.getAttribute('data-rk860h-etc'); var isOn = !!on[nm];
      if (r.classList.contains('on') !== isOn) r.classList.toggle('on', isOn);
    });
    qa('#r819EtcQuick .r819-chip').forEach(function (c) {
      var nm = String(c.getAttribute('data-r819etc') || ''); var isOn = !!on[nm];
      if (c.classList.contains('on') !== isOn) c.classList.toggle('on', isOn);
    });
  }

  var LAW_BODY = ''
    + '<div class="rk860h-lawbody">'
    + '  <h5>1. 현행 기준 — 2020.10.1 시행 국토교통부 신고운임·요금표(5구간)</h5>'
    + '  <p>현행은 <b>2020.10.1 시행 국토교통부 신고운임·요금표(5구간)</b> 최신 기준입니다. <b>2012.1.2 구형 표</b>의 대기료(8,200 / 9,200 / 12,800원)·구난작업료 고정 조항은 현행 표에 <b>없습니다</b> — 옛 표 금액을 지어내지 않습니다.</p>'
    + '  <p><b>적용기준</b> — “본 운임·요금에서 정하지 않은 사항은 법령을 위반하지 않는 범위 내 당사자 간 합의 원칙”</p>'
    + '  <h5>2. 타. 보관료 — 입고 후 72시간 무료 · 1회 총액 상한 500,000원</h5>'
    + '  <p>입고 후 <b>72시간 무료</b> · 1회 총액 상한 <b>500,000원</b> (1구간 41,600 ~ 5구간 124,800원/일).</p>'
    + '  <p><b>보관료 이관·상한 대응</b> — 72시간·50만 원 도달 전 차주·보험사에 사전 통보 후 <b>정식 보관업체 또는 차고지 넓은 타 구난형 운송사업자</b>로 정식 인계(인계 확인서·일시·주행거리·외관 사진)하면 새 사업자의 새 입고 건으로 별도 관리됩니다. 단, <b>정비공업사</b> 입고는 정비업소 보관 기준(별도 영역)이고, <b>같은 사업자 차고지 A→B 단순 이동</b>·상한 회피용 형식 이동으로 보이면 부당요금 다툼 위험이 큽니다.</p>'
    + '  <ol>'
    + '    <li>72시간·50만 원 도달 전 차주·보험사에 이동 예정일·새 보관 장소·추가 비용(이동 견인운임·새 보관 기준)을 문자/내용증명으로 사전 통보</li>'
    + '    <li>이동 전 <b>만능 카메라</b>로 타임마크 외관 4면·계기판·번호판 촬영</li>'
    + '    <li>이동 시 별도 <b>구난동의서</b>(또는 기존 동의·인계 합의) 및 <b>이동 견인 표준계산서</b> 작성</li>'
    + '    <li>인수지(타 업체 또는 허가난 대형주차장·정식 보관업체)에서 사업자·입고 일시·인수자 서명·입고 사진이 담긴 <b>인계 확인서</b> 수령·보관</li>'
    + '    <li>주의 — 허가 없는 공터·같은 사업자 차고지 A→B 단순 이동·사전 통보 없는 임의 이동은 분쟁·부당요금·파손 책임 위험이 큽니다</li>'
    + '  </ol>'
    + '  <h5>3. 증빙 4종 + 고액 구난 4단계 앱 실행 안내</h5>'
    + '  <p><span class="rk860h-lawpill">① 만능 카메라</span> 타임마크 사진(착수 전·작업 중·완료 후)·화물송장/계량증명서</p>'
    + '  <p><span class="rk860h-lawpill">② ① 동의서</span> 작업 전 범위·장비·협의 항목 서명</p>'
    + '  <p><span class="rk860h-lawpill">③ ② 요금표</span> 항목별 분리 산출(견인운임·하체·구난장비 4시간/초과·윈치 40%·할증·기타 신고요금)</p>'
    + '  <p><span class="rk860h-lawpill">④ ③ 계산서</span> 표준계산서 + 허가증 + 사진 + 영수증 원본 묶음</p>'
    + '  <h5>4. 현장 실무 균형 안내</h5>'
    + '  <p>시청은 서명이 있어도 <b>국토교통부 신고운임표 항목만 인정</b>하는 경우가 많습니다. 국토부 공식 항목을 빠짐없이 산출하고, 극한 현장 추가비는 외부 장비 실비(세금계산서)·연속 타임마크 영상·경찰/소방 기록으로 별도 증빙하세요.</p>'
    + '</div>';
  function ensureLawGuide() {
    var sc = id('r819Sc1'); if (!sc) return;
    if (id('rk860hLawGuide')) return;
    var d = document.createElement('details');
    d.id = 'rk860hLawGuide'; d.className = 'rk860h-lawguide';
    d.innerHTML = '<summary>📘 참고 안내 — 2020.10.1 국토교통부 신고운임·요금표 근거 조항 · 보관료 · 증빙 4종</summary>' + LAW_BODY;
    sc.appendChild(d);
    S.lawBuilds++;
  }
  function lawGuideOpen(on) {
    var d = id('rk860hLawGuide'); if (!d) return false;
    d.open = !!on;
    try { d.scrollIntoView({ block: 'start' }); } catch (e0) {}
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     «요금표» 탭 직행 착지 — 스크롤 잠금을 풀자 rk-v820 collapseSync 가 첫 진입에 scrollTop=0 으로
     되돌려(49ms 뒤) 요금 항목이 화면 밑으로 밀렸다. 진입 0.42초 뒤 «한 번만» 요금 항목(#rk820FeeHead)
     위치로 내려 준다(사용자가 이미 내려갔으면 건드리지 않음 · 화면 이탈 시 초기화).
     ══════════════════════════════════════════════════════════════════════════ */
  var landT = 0, land = { at: 0, tries: 0 };
  function bindFeeUserScroll() {
    var sc = id('r819Sc1'); if (!sc || sc.__rk860hBound) return; sc.__rk860hBound = 1;
    ['touchstart', 'pointerdown', 'wheel', 'keydown'].forEach(function (ev) {
      sc.addEventListener(ev, function () { window.__rk860hUserScroll = true; }, { passive: true });
    });
  }
  function tickFeeLand() {
    if (viewNow() !== 'docset') {
      if (landT) { try { clearTimeout(landT); } catch (e0) {} landT = 0; }
      window.__rk860hFeeLanded = false; window.__rk860hUserScroll = false; land.at = 0; land.tries = 0;
      return;
    }
    bindFeeUserScroll();
    var sc = id('r819Sc1');
    if (!window.__rk860hFeeLanded) {
      if (window.__rk860bFeeTab !== true) { window.__rk860hFeeLanded = true; return; }
      if (landT) return;
      landT = setTimeout(function () {
        landT = 0;
        try {
          if (viewNow() !== 'docset' || window.__rk860bFeeTab !== true || window.__rk860hFeeLanded) return;
          var s1 = id('r819Sc1'), fh = id('rk820FeeHead');
          if (!s1 || !fh || fh.offsetTop <= 0 || !(s1.offsetHeight > 0)) return;
          if (s1.scrollTop > 20) { window.__rk860hFeeLanded = true; return; }
          s1.scrollTop = Math.max(0, fh.offsetTop - 8);
          window.__rk860hFeeLanded = true; land.at = now(); land.tries = 1;
          window.__rk860hFeeLand = { top: Math.round(s1.scrollTop), at: now(), tries: 1 };
        } catch (e1) {}
      }, 1000);   /* 열자마자 talk-mode «입력칸 포커스 스크롤»(30/110/220/360/560ms) 이 먼저 끝난 뒤에 한 번 */
      return;
    }
    /* 착지 뒤에 talk-mode «입력칸 포커스 스크롤» 이 한 번 더 scrollTop 을 0 로 되돌리면(사용자 터치가 없을 때만) 다시 착지 */
    if (!sc || window.__rk860hUserScroll) return;
    if (land.tries >= 1 && land.tries < 4 && (now() - land.at) < 2500 && sc.scrollTop < 20) {
      var fh2 = id('rk820FeeHead');
      if (fh2 && fh2.offsetTop > 0) {
        sc.scrollTop = Math.max(0, fh2.offsetTop - 8);
        land.tries++; land.at = now();
        window.__rk860hFeeLand = { top: Math.round(sc.scrollTop), at: now(), tries: land.tries };
      }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     tick
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    try {
      S.ticks++;
      if (id('cctv-tabs')) ensureSheetTabs();
      ensureViewRoadRow();
      if (id('r819Sc1')) { ensureEtcDesc(); ensureLawGuide(); tickFeeLand(); }
    } catch (e) { S.err = String(e); }
  }
  try { document.documentElement.setAttribute('data-rk860h', V); } catch (eH) {}
  try { setInterval(tick, 220); } catch (eI) {}
  tick();

  window.__rk860h = {
    V: V,
    tick: tick,
    roadClick: roadClick,
    lawGuideOpen: lawGuideOpen,
    state: function () {
      var cs = (window.__rk860 && window.__rk860.cctvState) || {};
      var row1 = id('rk860hRoadRow'), row2 = id('rk860hRoadRow2');
      return {
        ticks: S.ticks, sheetBuilds: S.sheetBuilds, subBuilds: S.subBuilds, viewRowBuilds: S.viewRowBuilds,
        etcBuilds: S.etcBuilds, lawBuilds: S.lawBuilds, roadClicks: S.roadClicks, lastRoad: S.lastRoad, err: S.err,
        road: cs.road || '', quick: cs.quick || '',
        row1: row1 ? qa('.rk860h-roadbox', row1).map(function (b) { return b.textContent.trim(); }) : null,
        row2: row2 ? qa('.rk860h-roadbox', row2).map(function (b) { return b.textContent.trim(); }) : null,
        etcDesc: id('rk860hEtcDesc') ? qa('.rk860h-etcd', id('rk860hEtcDesc')).map(function (r) { return r.textContent.replace(/\s+/g, ' ').trim(); }) : null,
        lawGuide: !!id('rk860hLawGuide'), lawOpen: (id('rk860hLawGuide') || {}).open === true
      };
    }
  };
})();
