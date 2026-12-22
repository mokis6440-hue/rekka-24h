/* ══════════════════════════════════════════════════════════════════════════════
   rk-cctv-v815h.js — 4+1 CCTV v815h 마감 (2026-12-21 · 미리보기 검수용)
     ① 지도 위 중복으로 떠 있던 반투명 칩(도로 필터 · 지도 종류 · ◎ 내 위치 · 탐색 반경 ·
        범례/키 · 지도 접기/출처)을 지도 밖 «[이 지역 CCTV 더 보기]» 묶음 안(트레이)으로 정리
        · [이 지역 CCTV 더 보기] 톡 = 더 불러오기(기존 rkCctvLoadMore 그대로) + 트레이 열고 닫기
        · 지도 전체화면(.full)에서도 같은 트레이를 지도 안 아래쪽 유리 시트로 유지
     ② 경로 줄 + [● 경로 검색] + [전국 관제 실행] 1줄 합체(세로 높이 ↓) → 지도가 커진다
        · [전국 관제 실행] 톡 → 기존 야간 배경 + 출동 기사 움직이는 라이브 «전국 관제»
          (뒤로가기 1번 = 4+1 CCTV 복귀 — talk.html LIFO 스택 그대로)
     ③ 전체 투명 유리 배경 + 핵심 버튼([경로 검색] · [전국 관제 실행] · [이 지역 CCTV 더 보기])에만
        은은한 포인트 테두리
   ★ 프론트 전용 · 새 모듈 — 기존 rkCctv·rkRoom·rkCmap·rk815f 위에 얹기만 한다.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCctv815h) return;
  window.__rkCctv815h = 1;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function sheetOn() {
    var sh = $('cctv-sheet'); if (!sh || sh.hidden) return false;
    try { if (getComputedStyle(sh).display === 'none') return false; var r = sh.getBoundingClientRect(); return r.width > 0 && r.height > 0; } catch (e) { return false; }
  }

  var TOOLS_ID = 'rk815hTools', TRAY_ID = 'rk815hTray', NATION_ID = 'rk815hNation';
  var S = { open: 0, inmap: 0, built: 0, trayBefore: 0 };

  /* ── ① [이 지역 CCTV 더 보기] 묶음(트레이) ─────────────────────────────── */
  function ensureTools() {
    var box = $('cctv-mapbox'), map = $('cctv-map');
    if (!box || !map) return null;
    var tools = $(TOOLS_ID);
    if (!tools) {
      tools = document.createElement('div');
      tools.id = TOOLS_ID; tools.className = 'rk815h-tools'; tools.setAttribute('data-open', '0');
      tools.innerHTML =
        '<div class="rk815h-bar" id="rk815hBar">'
        + '<span class="rk815h-sum" id="rk815hSum">이 지역 CCTV</span>'
        + '<button type="button" class="rk815h-tg" id="rk815hTg" aria-expanded="false" aria-controls="rk815hTray" aria-label="지도 도구 펼치기 — 도로 필터 · 지도 종류 · 탐색 반경"><i class="rk815h-caret" aria-hidden="true">▾</i></button>'
        + '</div>'
        + '<div class="rk815h-tray" id="rk815hTray" hidden role="group" aria-label="지도 도구 — 도로 필터 · 지도 종류 · 내 위치 · 탐색 반경 · 범례">'
        +   '<div class="rk815h-g"><b>도로</b><div class="rk815h-chips" id="rk815hRoadSlot"></div></div>'
        +   '<div class="rk815h-g"><b>지도</b><div class="rk815h-chips" id="rk815hMapSlot"></div></div>'
        +   '<div class="rk815h-g"><b>표시</b><div class="rk815h-chips" id="rk815hInfoSlot"></div></div>'
        + '</div>';
      tools.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('#rk815hTg')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} toggleTray(); return; }
        if (t.closest('#cctv-more')) {
          /* 기존 더 불러오기(onclick=rkCctvLoadMore)는 그대로 실행되고, 트레이도 함께 여닫는다 */
          setTimeout(function () { toggleTray(); }, 0);
          return;
        }
      });
      S.built = 1;
    }
    /* 지도 전체화면(.full)일 때는 지도 안으로, 평소엔 지도 바로 아래(더보기 줄)로 */
    var isFull = map.classList.contains('full');
    try {
      if (isFull) {
        if (tools.parentNode !== map) map.appendChild(tools);
        if (S.inmap !== 1) { S.inmap = 1; S.trayBefore = S.open; setTray(true); }
      } else {
        if (S.inmap !== 0) {
          S.inmap = 0;
          if (tools.parentNode === map) box.insertBefore(tools, map.nextSibling);
          setTray(!!S.trayBefore);   /* 전체화면에서 나오면 원래 트레이 상태로 복구(지도 높이 원복) */
          S.trayBefore = 0;
        }
        if (tools.parentNode !== box) box.insertBefore(tools, map.nextSibling);
      }
    } catch (e1) { try { if (!isFull && box && tools.parentNode !== box) box.appendChild(tools); } catch (e2) {} }
    /* [이 지역 CCTV 더 보기] 버튼을 이 묶음 머리로 */
    var more = $('cctv-more');
    if (more) {
      try {
        more.setAttribute('data-rkbelow', '815h');
        var bar = tools.querySelector('.rk815h-bar') || tools;
        if (more.parentNode !== bar) bar.insertBefore(more, bar.firstChild);
      } catch (e3) {}
    }
    moveChips();
    return tools;
  }

  function moveChips() {
    var road = $('rk815hRoadSlot'), mslot = $('rk815hMapSlot'), islot = $('rk815hInfoSlot');
    if (!road || !mslot || !islot) return;
    var rt = $('cctv-roadtabs');
    if (rt && rt.parentNode !== road) road.appendChild(rt);
    var mt = document.querySelector('#cctv-mapbox .cctv-maptabs, .cctv-maptabs');
    if (mt && mt.parentNode !== mslot) mslot.appendChild(mt);
    var ctl = document.querySelector('#cctv-mapbox .cctv-mapctl, .cctv-mapctl');
    if (ctl && ctl.parentNode !== mslot) mslot.appendChild(ctl);
    var rc = document.querySelector('#cctv-mapbox .cctv-ringcap, .cctv-ringcap');
    if (rc && rc.parentNode !== islot) islot.appendChild(rc);
    var kw = $('cctv-mapkey');
    if (kw && kw.parentNode !== islot) islot.appendChild(kw);
    var mf = document.querySelector('#cctv-mapbox .cctv-mapfoot, .cctv-mapfoot');
    if (mf && mf.parentNode !== islot) islot.appendChild(mf);
    var lg = $('cctv-maplegend');
    if (lg && lg.parentNode !== islot) islot.appendChild(lg);
  }

  function setTray(on) {
    var tools = $(TOOLS_ID), tray = $(TRAY_ID), tg = $('rk815hTg');
    if (!tools || !tray) return false;
    on = !!on;
    var was = S.open;
    S.open = on ? 1 : 0;
    tools.setAttribute('data-open', on ? '1' : '0');
    tray.hidden = !on;
    if (tg) { tg.setAttribute('aria-expanded', on ? 'true' : 'false'); tg.setAttribute('aria-label', on ? '지도 도구 접기' : '지도 도구 펼치기'); }
    try { if (was !== S.open) { if (window.rkCctvFitPage1) window.rkCctvFitPage1(); } } catch (e0) {}
    try { window.__rkCctv815hTray = { open: on, at: Date.now() }; } catch (e1) {}
    return on;
  }
  function toggleTray() { return setTray(!S.open); }

  /* ── ② [전국 관제 실행] ─────────────────────────────────────────────────── */
  function goNation() {
    /* v815h — 4+1 화면(state.view=cctv · cctv-sheet)은 그대로 둔 채 «전국 관제» 오버레이만 1겹(rkStack x:rkpb-root) 쌓는다
       → 뒤로가기 1번 = 오버레이만 닫혀 4+1 CCTV 그대로 복귀 (openPublicBoard 는 view 를 route 로 바꿔 4+1 이 숨으므로 쓰지 않는다) */
    try {
      if (window.__talk && typeof window.__talk.openTalkBundle === 'function') {
        window.__talk.openTalkBundle('pub', ''); return true;
      }
    } catch (e0) {}
    try { if (window.__talk && typeof window.__talk.openPublicBoard === 'function') { window.__talk.openPublicBoard(false); return true; } } catch (e1) {}
    try { if (window.__talk && typeof window.__talk.openTalkBundle === 'function') { window.__talk.openTalkBundle('pub', ''); return true; } } catch (e2) {}
    try { if (typeof window.rkPublicOpen === 'function') { window.rkPublicOpen({}); return true; } } catch (e3) {}
    try { if (window.setToast) window.setToast('전국 관제 화면을 열 수 없어요 — 잠시 뒤 다시 눌러 주세요.'); } catch (e4) {}
    return false;
  }
  function ensureNation() {
    var rb = $('rk815fRouteBar');
    if (!rb) return null;
    var row = rb.querySelector('.rk815f-rb-row') || rb;
    var b = $(NATION_ID);
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.id = NATION_ID; b.className = 'rk815h-nation';
      b.setAttribute('aria-label', '전국 관제 실행 — 야간 배경 라이브 전국 관제 화면으로 이동(뒤로가기 1번 = 4+1 CCTV 복귀)');
      b.innerHTML = '<i class="rk815h-ndot" aria-hidden="true"></i><span>전국 관제 실행</span>';
      b.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        goNation();
      });
    }
    if (b.parentNode !== row) { try { row.appendChild(b); } catch (e1) { return null; } }
    return b;
  }

  function paintSum() {
    var sm = $('rk815hSum'); if (!sm) return;
    var n = 0, rk = 15;
    try {
      var C = window.rkCctv || null; n = (C && C.items) ? C.items.length : 0;
      /* v815h — kb-open 미니 LIVE 썸네일용: 직전 활성 CCTV 기억(시트를 닫아도 쓴다) */
      if (C && C.sel && C.sel.stream) window.__rkCctvLastSel = { name: C.sel.name, kind: C.sel.kind, stream: C.sel.stream };
    } catch (e0) {}
    try { if (window.rkCmap && window.rkCmap.ringKm) rk = window.rkCmap.ringKm; } catch (e1) {}
    var t = 'CCTV ' + n + '곳 · 반경 ' + rk + 'km';
    /* v816k ④ — 0곳이면 «다시 찾는 중», 폴백 좌표면 «기본 위치 기준» 정직 표시 */
    if (n === 0) t = 'CCTV 목록 다시 찾는 중… · 반경 ' + rk + 'km';
    else {
      try { var Cp = window.rkCctv || {}; if (Cp.point && Cp.point.fallback) t += ' · 기본 위치 기준'; } catch (e1) {}
    }
    if (sm.textContent !== t) sm.textContent = t;
  }

  function tick() {
    try {
      if (!sheetOn()) return;
      ensureTools(); ensureNation(); paintSum();
    } catch (eAll) {}
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
    setInterval(tick, 450);
  } catch (eInit) {}

  window.__rkCctv815hapi = {
    toggle: toggleTray, open: function () { return setTray(true); }, close: function () { return setTray(false); },
    isOpen: function () { return !!S.open; },
    inMap: function () { return !!S.inmap; },
    goNation: goNation,
    nation: function () { var b = $(NATION_ID); return b ? (b.textContent || '').trim() : ''; },
    tools: function () { return $(TOOLS_ID); },
    trayChips: function () {
      try {
        return {
          road: document.querySelectorAll('#rk815hRoadSlot button').length,
          map: document.querySelectorAll('#rk815hMapSlot .cctv-maptab, #rk815hMapSlot button').length,
          info: document.querySelectorAll('#rk815hInfoSlot > *').length,
          more: !!document.querySelector('#rk815hTools #cctv-more')
        };
      } catch (e) { return null; }
    }
  };
})();
