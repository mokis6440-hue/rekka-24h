/* ══════════════════════════════════════════════════════════════════════════
   v793-b — 사장님 추가 지시 (2026-12-18 12:1x~12:2x)
     ① [구성] — 지금 보고 있는 화면의 목차·소분류·이용 방법을 맨 위에 안내하고
        바로 이어서 화면 구성(3방) · 관련 설정을 바꾼다.
        대상: 홈 3방(유리 폴더 · 레키 TV · 멀티 모니터) · 만능카메라 · 표준요금계산기 ·
              구난동의서 · CCTV 관제 — 어느 화면에서 눌러도 같은 방식.
     ② 돌발 소식 배너 — 카메라·대화방·통역방을 «여는 순간» 바로 내린다(0.4초 뒤에도 머리줄을 덮지 않게).
     ③ 메인 모니터 3분 속보 자막 — 칩 줄을 덮지 않게 모니터 «밖» 아래 한 줄로 내린다.
     ④ 생활·기상(18번) — 제목만 바뀌고 CCTV가 남던 것: 기상 판을 실제로 올린다(닫고 다시 열기·재시도).
   이모지 금지 — 그림문자 없이 도형과 SVG 만.
   ══════════════════════════════════════════════════════════════════════════ */
(function (global) {
  'use strict';
  if (global.__rkGuide793) return;
  global.__rkGuide793 = 1;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return [].slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function shown(el) {
    if (!el || el.hidden) return false;
    try { if (getComputedStyle(el).display === 'none') return false; } catch (e) {}
    var r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  }
  function toast(m) { try { if (global.setToast) global.setToast(m); } catch (e) {} }
  function room() {
    try { if (global.rkLauncher753 && global.rkLauncher753.state) return global.rkLauncher753.state().style || 'folders'; } catch (e) {}
    return 'folders';
  }

  /* ── 화면별 안내 (목차 · 소분류 · 이용 방법) ─────────────────────────── */
  var GUIDE = {
    folders: {
      t: '유리 폴더', sub: '첫 화면 · 내 바탕',
      items: [
        ['위', '얇은 3방 인디케이터 — 지금 방 표시(톡·좌우 밀기로 방 이동)'],
        ['가운데', '3D 레키 + 내 위치 모니터 · 거래·서류·관제 칩 줄'],
        ['아래', '내 바탕 6칸(편집으로 모으기·나누기) · 아래 독']
      ],
      use: '레키를 톡 하면 바로 1:1 대화, 폴더를 톡 하면 그 안의 앱이 열립니다.'
    },
    fan: {
      t: '레키 TV', sub: '포트폴리오 · 부채꼴',
      items: [
        ['위', '3방 인디케이터 · 레키 TV 머리줄(무음·소리)'],
        ['가운데', '메인 모니터(채널 줄에서 YTN·무비·홍보·유튜브·라디오·CCTV·날씨)'],
        ['아래', '포트폴리오 라이브 카드 · 부채꼴 독']
      ],
      use: '채널 칩을 톡 하면 모니터 안에서 바로 바뀌고, 두 번 톡 하면 가득 보기입니다.'
    },
    multi: {
      t: '멀티 모니터', sub: '전국 관제 · 상황실',
      items: [
        ['위', '3방 인디케이터 · 전국 관제 1:2 / 1:4'],
        ['가운데', '전국 관제 지도 + 내 주변 CCTV + 돌발 건수'],
        ['아래', '메인 모니터(실시간 영상·CCTV) · 오늘의 레키 · 플로팅 조종 알약']
      ],
      use: '지도·CCTV·돌발 칸을 톡 하면 그 창이 열리고, 1:2/1:4로 판을 바꿉니다.'
    },
    cam: {
      t: '만능카메라', sub: '사진·영상 · 판독',
      items: [
        ['머리줄', '사진/동영상 · 타임마크 ON · 닫기 (제목은 말줄임)'],
        ['뷰파인더', '무엇이든 찍으면 레키가 판독 · 타임마크는 오른쪽 위 미리보기'],
        ['아래', '특이사항 줄 → [사진 찍기] → 촬영 모드·서류 4단계 막대바'],
        ['특히', '[현장 4컷·ERP] = 계기판 4컷 · 차량·하체 4컷 · 크레인/윈치 · +추가 장면']
      ],
      use: '열자마자 0초에 셔터가 눌립니다. 예약 녹화는 아래 막대바 [예약 녹화]로만 펼쳐집니다.'
    },
    calc: {
      t: '표준요금계산기', sub: '국토부 표준 · 청구',
      items: [
        ['1', '차종·톤수(종별) · 편도 거리 · 할증 — 바로 계산'],
        ['2-1', '세부 옵션 · 손글씨 · 빠른 종별선택'],
        ['2-2', '국토부 표준요금표 · 사용설명서']
      ],
      use: '현장 세트에서 [표준요금 계산]을 누르면 차량번호·거리·하체작업이 저절로 들어갑니다.'
    },
    consent: {
      t: '구난동의서', sub: '현장 서명 · 저장',
      items: [
        ['위', '사업자 정보(내 업체) — 등록증을 찍으면 자동'],
        ['가운데', '차량번호 · 사고 장소 · 구난 일시 · 요금 내역'],
        ['아래', '차주 서명·음성 동의 · PNG 저장·공유']
      ],
      use: '현장 세트에서 [구난동의서]를 누르면 차량번호·작업 내역이 들어갑니다.'
    },
    cctv: {
      t: 'CCTV 관제', sub: '고속도로 · 내 주변',
      items: [
        ['1페이지', '검색줄 + 4분할 + 메인 1화면 + 지도(톡=전체화면)'],
        ['2-1', 'CCTV 목록 — 지역·노선으로 찾기'],
        ['2-2', '설명서 · 4+1 상황실 · 녹화']
      ],
      use: '지도를 톡 하면 전체화면, 칸을 톡 하면 그 CCTV가 메인으로 올라옵니다.'
    }
  };
  function screenNow() {
    if (shown($('cam-sheet'))) return 'cam';
    if (shown($('cctv-sheet'))) return 'cctv';
    try {
      if (shown($('consent-box'))) return 'consent';
      if (shown($('calc-box')) && (document.body.classList.contains('details-open') || q('#fv-body .calc-on'))) return 'calc';
    } catch (e) {}
    if (shown($('fk') ? null : null) && false) return 'calc';
    var r = room();
    return r === 'fan' ? 'fan' : (r === 'multi' ? 'multi' : 'folders');
  }

  /* ── [구성] 탭 — 주요 화면 어디서나 ─────────────────────────────────── */
  function fab() {
    var b = $('rk-fab793');
    if (b) return b;
    b = document.createElement('button');
    b.type = 'button';
    b.id = 'rk-fab793';
    b.setAttribute('aria-label', '구성 — 지금 화면의 목차·이용 방법과 화면 구성 바꾸기');
    b.innerHTML = '<span>구성</span>';
    b.hidden = true;
    b.addEventListener('click', function (ev) {
      if (ev) { ev.preventDefault(); ev.stopPropagation(); }
      open();
    }, true);
    (document.body || document.documentElement).appendChild(b);
    return b;
  }
  function fabPaint() {
    var b = fab();
    var major = ['cam', 'cctv', 'consent', 'calc'];
    var on = major.indexOf(screenNow()) >= 0;
    b.hidden = !on;
  }

  /* ── 안내 창 ────────────────────────────────────────────────────────── */
  function open() {
    var k = screenNow();
    var g = GUIDE[k] || GUIDE.folders;
    var d = $('rk-guide793');
    if (!d) {
      d = document.createElement('div');
      d.id = 'rk-guide793';
      d.hidden = true;
      d.setAttribute('role', 'dialog');
      d.setAttribute('aria-modal', 'true');
      d.addEventListener('click', function (ev) {
        if (ev.target === d) close();
      });
      (document.body || document.documentElement).appendChild(d);
    }
    var rows = g.items.map(function (x) {
      return '<div class="rkg-row"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>';
    }).join('');
    var rooms = [['folders', '유리 폴더'], ['fan', '레키 TV'], ['multi', '멀티 모니터']];
    var cur = room();
    var roomBtns = rooms.map(function (r) {
      return '<button type="button" class="rkg-room' + (r[0] === cur ? ' on' : '') + '" data-rkg-room="' + r[0] + '">' + r[1] + '</button>';
    }).join('');
    var extra = '';
    if (k === 'cam') extra = '<button type="button" class="rkg-act" data-rkg-act="sched">예약 녹화 펼치기</button>'
      + '<button type="button" class="rkg-act" data-rkg-act="field">현장 4컷·ERP 열기</button>';
    else if (k === 'calc') extra = '<button type="button" class="rkg-act" data-rkg-act="calc21">세부 옵션(2-1) 펼치기</button>';
    else if (k === 'consent') extra = '<button type="button" class="rkg-act" data-rkg-act="biz">사업자 정보 칸 보기</button>';
    else if (k === 'cctv') extra = '<button type="button" class="rkg-act" data-rkg-act="cctvlist">목록(2-1) 열기</button>';
    d.innerHTML = '<div class="rkg-card" role="document">'
      + '<div class="rkg-hd"><b>구성 — ' + g.t + '</b><span>' + g.sub + '</span>'
      + '<button type="button" class="rkg-x" data-rkg-act="close" aria-label="닫기">×</button></div>'
      + '<div class="rkg-sec"><h4>지금 화면 목차 · 이용 방법</h4>' + rows
      + '<p class="rkg-use">' + g.use + '</p></div>'
      + '<div class="rkg-sec"><h4>화면 구성 (3방)</h4><div class="rkg-rooms">' + roomBtns + '</div>'
      + '<p class="rkg-use">톡 하면 그 방으로 바뀝니다. 화면을 좌우로 밀어도 바뀝니다.</p></div>'
      + (extra ? '<div class="rkg-sec"><h4>이 화면 빠른 설정</h4><div class="rkg-acts">' + extra + '</div></div>' : '')
      + '<button type="button" class="rkg-close" data-rkg-act="close">닫기</button>'
      + '</div>';
    d.hidden = false;
    d.addEventListener('click', onClick, true);
    try { global.rkLaserPoint && global.rkLaserPoint(q('.rkg-card', d)); } catch (e) {}
    return true;
  }
  function close() { var d = $('rk-guide793'); if (d) d.hidden = true; }
  function onClick(ev) {
    var t = ev.target;
    if (!t || !t.closest) return;
    var rm = t.closest('[data-rkg-room]');
    if (rm) {
      ev.preventDefault(); ev.stopPropagation();
      var k = rm.getAttribute('data-rkg-room');
      try { if (global.rklaSetStyle) global.rklaSetStyle(k); } catch (e) {}
      close();
      return;
    }
    var a = t.closest('[data-rkg-act]');
    if (!a) return;
    ev.preventDefault(); ev.stopPropagation();
    var act = a.getAttribute('data-rkg-act');
    if (act === 'close') { close(); return; }
    if (act === 'sched') {
      var chip = q('#rkq-cam-bar [data-rkqcam="sched"]');
      if (chip) chip.click();
      close(); return;
    }
    if (act === 'field') { try { global.rkFieldOpen && global.rkFieldOpen(); } catch (e2) {} close(); return; }
    if (act === 'calc21') {
      close();
      try { var tb = q('#rk-calc-tabs [data-ctab="21"], #rk-calc-tabs .rkct-b:nth-child(2)'); if (tb) tb.click(); } catch (e3) {}
      return;
    }
    if (act === 'biz') {
      close();
      try { if (global.consentBizToggle) global.consentBizToggle(); } catch (e4) {}
      return;
    }
    if (act === 'cctvlist') {
      close();
      try { var b = q('#cctv-sheet [data-ctab="list"], #cctv-sheet .cctv-tab:nth-child(2)'); if (b) b.click(); } catch (e5) {}
      return;
    }
  }
  global.rkGuide793 = { open: open, close: close, screen: screenNow };

  /* 기존 [구성](#rkla-fab) 시트 맨 위에도 지금 화면 안내를 넣는다 */
  function prependToLauncherSheet() {
    var ss = $('rkla-stylesheet');
    if (!ss || ss.hidden) return;
    var card = q('.rkla-ss-card', ss);
    if (!card || card.querySelector('.rkg-ss-guide')) return;
    var k = screenNow();
    var g = GUIDE[k] || GUIDE.folders;
    var box = document.createElement('div');
    box.className = 'rkg-ss-guide';
    box.innerHTML = '<h4>' + g.t + ' · 지금 화면</h4>'
      + g.items.map(function (x) { return '<div class="rkg-row"><b>' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('')
      + '<p class="rkg-use">' + g.use + '</p>';
    var h3 = q('h3', card);
    if (h3 && h3.nextSibling) card.insertBefore(box, h3.nextSibling);
    else card.insertBefore(box, card.firstChild);
  }

  /* ── ② 돌발 배너 — 창을 여는 «즉시» 내린다 ─────────────────────────── */
  function hideBannerNow() {
    try { if (global.rkIncidentHide) { global.rkIncidentHide(); return; } } catch (e) {}
    var b = $('rk-inc-banner');
    if (b) { b.hidden = true; try { b.classList.remove('on'); } catch (e2) {} }
  }
  function wrapOpeners() {
    ['rkCamOpen', 'rkVsOpen', 'rkTrOpen', 'openVisionSheet', 'rkDocScan', 'rkCctvOpen'].forEach(function (n) {
      var fn = global[n];
      if (typeof fn !== 'function' || fn.__rkHideB793) return;
      var w = function () {
        hideBannerNow();
        return fn.apply(this, arguments);
      };
      w.__rkHideB793 = 1;
      try { global[n] = w; } catch (e) {}
    });
  }

  /* ── ③ 속보 자막 — 모니터 «밖» 아래 한 줄로 ────────────────────────── */
  function tickerFix() {
    var tk = $('rkt-tk');
    if (!tk) return;
    var big = q('#rk-tv611.big');
    var stage = tk.parentNode && tk.parentNode.classList && tk.parentNode.classList.contains('gt-stage');
    if (big) { tk.classList.remove('rk-tk-flow'); return; }
    if (stage) {
      var top = q('#rk-gate .gt-top');
      var st = q('#rk-gate .gt-stage');
      if (top && st && st.parentNode === top) {
        try { top.insertBefore(tk, st.nextSibling); } catch (e) {}
      }
    }
    if (!tk.classList.contains('rk-tk-flow')) tk.classList.add('rk-tk-flow');
  }

  /* ── ④ 생활·기상(18번) — 제목만 바뀌고 CCTV가 남는 것 ───────────────── */
  var TRY = 0;
  function mapChFix() {
    var now = $('rkt-now');
    if (!now) return;
    var t = String(now.textContent || '');
    var ch = /날씨|기상/.test(t) ? 'wx' : (/내 위치/.test(t) ? 'map' : (/주변|검색/.test(t) ? 'search' : ''));
    if (!ch) return;
    var pane = $('rk-mmap');
    var ok = pane && !pane.hidden && pane.getBoundingClientRect().height > 40;
    if (ok) return;
    if (Date.now() - TRY < 1500) return;
    TRY = Date.now();
    try { if (global.rkCctvCh && global.rkCctvCh.close) global.rkCctvCh.close(); } catch (e) {}
    try { if (global.rkTvxClose) global.rkTvxClose(); } catch (e2) {}
    try {
      if (global.rkMapCh && global.rkMapCh.open) {
        if (!global.rkMapCh.open(ch)) {
          setTimeout(function () {
            try { global.rkMapCh.open(ch); } catch (e3) {}
            var p2 = $('rk-mmap');
            if (!p2 || p2.hidden) toast('기상 화면을 여는 중입니다 — 잠시 뒤 다시 눌러 주세요.');
          }, 420);
        }
      }
    } catch (e4) {}
  }

  /* ── ⑤ 모니터 칸·카드 — 톡 하면 반드시 열린다(안 열리면 대신 연다) ──────── */
  var TAPPED = null;
  function anySheetOpen() {
    var ids = ['cctv-sheet', 'guide-sheet', 'rk-vs', 'rkyo', 'rkla-folder', 'rkla-panel', 'rkla-stylesheet',
      'doc-pick-sheet', 'calc-box', 'consent-box', 'admin-sheet', 'rk-mmap', 'rk-tv611'];
    for (var i = 0; i < ids.length; i++) {
      var e = $(ids[i]);
      if (e && !e.hidden && e.getBoundingClientRect().height > 10) return true;
    }
    var mm = $('rk-mmap');
    if (mm && !mm.hidden) return true;
    if (document.body.classList.contains('rk-tv-on') && $('#rk-tv611') && !$('#rk-tv611').hidden) return true;
    return false;
  }
  function openFor(k) {
    try {
      if (k === 'cctv' || k === 'inc') { if (global.rkCctvOpen) { global.rkCctvOpen(k === 'inc' ? { inc: 1 } : {}); return true; } }
      if (k === 'talk' || k === 'rk3d') { if (global.rkVsOpen) { global.rkVsOpen(); return true; } }
      if (k === 'fee') { if (global.openCalculator) { global.openCalculator(0); return true; } }
      if (k === 'docs') { if (global.openDocPick) { global.openDocPick(); return true; } }
      if (k === 'now' || k === 'map' || k === 'pub') {
        /* 내 위치·전국 관제 — 첫 화면 모니터로 */
        if (global.rklaSetStyle) { global.rklaSetStyle('folders'); }
        setTimeout(function () { try { if (global.rklaLive && global.rklaLive.pick) global.rklaLive.pick('now'); } catch (e) {} }, 500);
        return true;
      }
    } catch (e) {}
    return false;
  }
  function bindCellTap() {
    if (document.__rkCellTap793) return;
    document.__rkCellTap793 = 1;
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      var cell = t.closest('#rkux-multi .mx-cell[data-uxk], #rkux-grid .rkux-cell[data-uxk]');
      if (!cell) return;
      var k = cell.getAttribute('data-uxk');
      TAPPED = { k: k, at: Date.now() };
      setTimeout(function () {
        if (!TAPPED || TAPPED.k !== k || Date.now() - TAPPED.at < 700) return;
        if (anySheetOpen()) return;
        if (openFor(k)) toast('칸을 열었습니다 — ' + k);
      }, 800);
    }, true);
  }

  /* ── 시계 ───────────────────────────────────────────────────────────── */
  function tick() {
    try { fabPaint(); } catch (e0) {}
    try { wrapOpeners(); } catch (e1) {}
    try { prependToLauncherSheet(); } catch (e2) {}
    try { tickerFix(); } catch (e3) {}
    try { mapChFix(); } catch (e4) {}
    try { bindCellTap(); } catch (e5) {}
  }
  try {
    tick();
    setInterval(tick, 800);
    setTimeout(tick, 600); setTimeout(tick, 2000); setTimeout(tick, 5000);
    document.addEventListener('DOMContentLoaded', function () { setTimeout(tick, 400); });
  } catch (eB) {}
})(window);
