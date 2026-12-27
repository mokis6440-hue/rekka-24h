/* ══════════════════════════════════════════════════════════════════════════════
   rk-v860q.js — v860q 로컬 미리보기 보조 (커밋·배포 전용 아님 · worker.js 무수정)
     · ③ 실시간: 지도 위 칩(#dvTrackCode · #dvStageChip)을 «균등 3분할 사각 탭»
       (#rk860qLiveTabs) 안으로 옮기고, 3번째 칸은 «상황실 · 관제 연결» 버튼(#rk860qCtrlTab)으로
       만든다(누르면 원래 #dvCtrlSw 를 그대로 클릭 — 상태는 aria-pressed 동기).
     · «상황실 4984» 전화번호 표기 삭제 — 숨겨 둔 원래 #dvCtrlSw 라벨도 «상황실 · 관제 연결» 로.
     · #goNow[data-rk860q-live="1"] = ③ 실시간 + 접수 진행 중(#dvEta 표시) → CSS 가
       «원터치 출동 접수» 카드를 숨기고 하단 여백을 줄여 지도를 키운다.
   검증 API: window.__rk860q.state()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk860q) return;
  try { document.documentElement.setAttribute('data-rk860q', '1'); } catch (eH) {}

  var S = { ticks: 0, tabsBuilt: 0, ctrlClicks: 0, pressedSync: 0, labelFix: 0, vbSet: 0 };

  function $(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function gnEl() { return $('goNow'); }
  function stepNow() { var g = gnEl(); return g ? Number(g.getAttribute('data-dvstep')) || 0 : 0; }

  /* ── 3분할 사각 탭 구성 ─────────────────────────────────────────────────── */
  function ensureTabs() {
    var p3 = $('dvP3'); if (!p3) return;
    var pin = p3.querySelector('.dv-pane-in'); if (!pin) return;
    var box = $('rk860qLiveTabs');
    if (!box) {
      box = document.createElement('div');
      box.id = 'rk860qLiveTabs';
      box.setAttribute('role', 'group');
      box.setAttribute('aria-label', '실시간 관제 상태 — 접수코드 · 기사 배정 · 상황실 관제');
      pin.insertBefore(box, pin.firstChild);
      S.tabsBuilt++;
    }
    if (pin.firstChild !== box) pin.insertBefore(box, pin.firstChild);

    var code = $('dvTrackCode'), chip = $('dvStageChip');
    if (code && code.parentNode !== box) box.appendChild(code);
    if (chip && chip.parentNode !== box) box.appendChild(chip);

    var ctrl = $('rk860qCtrlTab');
    if (!ctrl) {
      ctrl = document.createElement('button');
      ctrl.type = 'button';
      ctrl.id = 'rk860qCtrlTab';
      ctrl.className = 'rk860q-ctrl-tab';
      ctrl.setAttribute('aria-pressed', 'false');
      ctrl.setAttribute('aria-label', '상황실 · 관제 연결 — 전체 대기·출동 건 목록과 지역 섹터 표시');
      ctrl.innerHTML = '<i aria-hidden="true"></i><span>상황실 · 관제 연결</span>';
      ctrl.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        S.ctrlClicks++;
        var orig = $('dvCtrlSw');
        if (orig) { try { orig.click(); } catch (e1) {} }
        setTimeout(syncCtrl, 40); setTimeout(syncCtrl, 220);
      });
      box.appendChild(ctrl);
    } else if (ctrl.parentNode !== box) {
      box.appendChild(ctrl);
    }
    /* 순서 고정: 접수코드 → 기사배정 → 상황실 */
    if (code && code.parentNode === box && box.children[0] !== code) box.insertBefore(code, box.children[0] || null);
    if (chip && chip.parentNode === box && box.children[1] !== chip) box.insertBefore(chip, box.children[1] || null);
    if (box.children[2] !== ctrl) box.appendChild(ctrl);
  }

  /* ── 상황실 버튼 상태·라벨 동기 (원래 #dvCtrlSw → 탭 클론) ───────────────── */
  function syncCtrl() {
    var orig = $('dvCtrlSw'), ctrl = $('rk860qCtrlTab');
    if (orig && ctrl) {
      var on = orig.getAttribute('aria-pressed') === 'true' ? 'true' : 'false';
      if (ctrl.getAttribute('aria-pressed') !== on) { ctrl.setAttribute('aria-pressed', on); S.pressedSync++; }
    }
    if (orig) {
      var tx = String(orig.textContent || '');
      if (tx.indexOf('4984') >= 0) {
        var want = '상황실 · 관제 연결', done = false;
        try {
          var ns = orig.childNodes;
          for (var i = 0; i < ns.length; i++) {
            if (ns[i].nodeType === 3 && String(ns[i].nodeValue || '').indexOf('4984') >= 0) { ns[i].nodeValue = want; done = true; }
          }
        } catch (e0) {}
        if (!done) orig.innerHTML = '<i></i>' + want;
        S.labelFix++;
      }
      var al = orig.getAttribute('aria-label');
      if (al && al.indexOf('4984') >= 0) orig.setAttribute('aria-label', '상황실 · 관제 연결 모드 — 전체 대기·출동 건 목록');
    }
  }

  /* ── 진행 중(접수 있음) 여부 → data-rk860q-live ─────────────────────────── */
  function syncLive() {
    var gn = gnEl(); if (!gn) return;
    var eta = $('dvEta');
    var live = (stepNow() === 3) && !!eta && !eta.hidden;
    var v = live ? '1' : '0';
    if (gn.getAttribute('data-rk860q-live') !== v) gn.setAttribute('data-rk860q-live', v);
  }

  /* 지도 비율 — 지도를 키우면 rk-v816b 의 «slice» 가 좌우를 잘라 «레키 기사님» 이름이 잘림
     → 보존(preserveAspectRatio 는 그대로 slice · rk-v816b 가 1.2초마다 되돌리므로 건드리지 않음)
       대신 컨테이너 비율에 맞춘 viewBox 를 계산해 핀·경로·레이더가 온전히 보이게. */
  function syncTrackView() {
    var svg = $('dvTrackSvg'), tr = $('dvTrack'); if (!svg || !tr) return;
    var cw = tr.clientWidth, ch = tr.clientHeight; if (cw < 60 || ch < 80) return;
    var a = cw / ch, x0 = 40, x1 = 300, y0 = 40, y1 = 235;
    var w = x1 - x0, h = y1 - y0;
    if (w / h > a) h = w / a; else w = h * a;
    var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    var vb = (cx - w / 2).toFixed(1) + ' ' + (cy - h / 2).toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1);
    if (svg.getAttribute('viewBox') !== vb) { svg.setAttribute('viewBox', vb); S.vbSet++; }
  }

  function tick() {
    S.ticks++;
    try { syncTrackView(); } catch (e0) {}
    try { ensureTabs(); } catch (e1) {}
    try { syncCtrl(); } catch (e2) {}
    try { syncLive(); } catch (e3) {}
  }
  try { setInterval(tick, 120); } catch (eI) {}
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick);
    tick();
  } catch (eD) {}

  window.__rk860q = {
    ver: '860q',
    tick: tick,
    state: function () {
      var gn = gnEl(), box = $('rk860qLiveTabs'), ctrl = $('rk860qCtrlTab'), orig = $('dvCtrlSw');
      return {
        ver: '860q', ticks: S.ticks, tabsBuilt: S.tabsBuilt, ctrlClicks: S.ctrlClicks,
        pressedSync: S.pressedSync, labelFix: S.labelFix,
        step: stepNow(),
        live: gn ? gn.getAttribute('data-rk860q-live') : null,
        tabs: !!box,
        kids: box ? Array.prototype.map.call(box.children, function (c) { return c.id || c.tagName; }) : [],
        ctrlPressed: ctrl ? ctrl.getAttribute('aria-pressed') : null,
        ctrlLabel: ctrl ? String(ctrl.textContent || '').trim() : null,
        origCtrlLabel: orig ? String(orig.textContent || '').trim() : null
      };
    }
  };
})();
