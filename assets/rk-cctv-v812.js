/* ══════════════════════════════════════════════════════════════════════════════
   rk-cctv-v812.js — CCTV 지도 상단 투명 필터 탭 [전체 · 고속도로 · 국도] ·
   컨트롤 바 옅게/선명(vivid) · 화면 비율에 맞춘 글씨·배지 자동 정렬(--rk-cctv-k)
   · 고속도로/국도 핀 구분은 m73327.js(rkCctvRoadKind812) 와 CSS(data-road) 가 맡는다.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCctv812) return;
  window.__rkCctv812 = 1;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }

  /* ── 1) 지도 상단 투명 1줄 필터 탭 [전체 · 고속도로 · 국도] ─────────────── */
  function roadKind(name) {
    try { if (typeof window.rkCctvRoadKind812 === 'function') return window.rkCctvRoadKind812(name); } catch (e0) {}
    var s = String(name || '');
    if (/국도/.test(s)) return 'natl';
    if (/선\]|고속도로|고속|IC|JC/.test(s)) return 'hi';
    return 'etc';
  }
  function pinCounts() {
    var items = (window.rkCctv && rkCctv.items) || [];
    var out = { all: 0, hi: 0, natl: 0 };
    for (var i = 0; i < items.length; i++) {
      if (!isFinite(Number(items[i].lat)) || !isFinite(Number(items[i].lng))) continue;
      out.all++;
      var rk = roadKind(items[i].name || '');
      if (rk === 'hi') out.hi++;
      else if (rk === 'natl') out.natl++;
    }
    return out;
  }
  function countPins(k) {
    var cnt = $('cctv-cam-n');
    var pc = pinCounts();
    if (cnt) cnt.textContent = String(pc[k === 'hi' ? 'hi' : (k === 'natl' ? 'natl' : 'all')]);
    /* v813 — 필터 탭 버튼 안 실시간 개수(카메라 아이콘 옆 숫자) 갱신 */
    var box = $('cctv-roadtabs');
    if (box) {
      var bs = box.querySelectorAll('button[data-road]');
      for (var j = 0; j < bs.length; j++) {
        var b = bs[j], rk2 = b.getAttribute('data-road') || 'all';
        var c = b.querySelector('.rt-cnt'); if (c) c.textContent = String(pc[rk2] || 0);
        b.setAttribute('aria-label', (rk2 === 'all' ? '전체' : (rk2 === 'hi' ? '고속도로' : '국도')) + ' CCTV 실시간 ' + (pc[rk2] || 0) + '곳');
      }
    }
  }
  function setRoadFilter(k) {
    k = (k === 'hi' || k === 'natl') ? k : 'all';
    var map = $('cctv-map');
    if (map) map.setAttribute('data-roadfilter', k);
    var box = $('cctv-roadtabs');
    if (box) {
      var bs = box.querySelectorAll('button[data-road]');
      for (var i = 0; i < bs.length; i++) {
        var on = bs[i].getAttribute('data-road') === k;
        bs[i].classList.toggle('on', on);
        bs[i].setAttribute('aria-selected', on ? 'true' : 'false');
      }
    }
    try { window.__rkRoadFilter = k; } catch (e2) {}
    countPins(k);
    try { if (window.setToast) setToast(k === 'hi' ? '고속도로 CCTV만 표시합니다.' : (k === 'natl' ? '국도 CCTV만 표시합니다.' : '모든 CCTV를 표시합니다.')); } catch (e3) {}
    return k;
  }
  function ensureRoadTabs() {
    var map = $('cctv-map');
    if (!map) return null;
    if (!map.getAttribute('data-roadfilter')) map.setAttribute('data-roadfilter', 'all');
    var box = $('cctv-roadtabs');
    /* v815h — [이 지역 CCTV 더 보기] 묶음 트레이(rk815hRoadSlot)로 옮겨 둔 도로 필터는 그대로 재사용(다시 만들지 않는다) */
    if (box && (box.parentNode === map || (box.closest && box.closest('#rk815hRoadSlot')))) return box;
    if (box && box.parentNode) { try { box.parentNode.removeChild(box); } catch (e0) {} }
    box = document.createElement('div');
    box.className = 'cctv-roadtabs'; box.id = 'cctv-roadtabs';
    box.setAttribute('role', 'tablist');
    box.setAttribute('aria-label', '카메라 위치 도로 필터 — 전체 · 고속도로 · 국도');
    var defs = [['all', '전체'], ['hi', '고속도로'], ['natl', '국도']];
    var cur = map.getAttribute('data-roadfilter') || 'all';
    var pc0 = pinCounts();
    box.innerHTML = defs.map(function (d) {
      return '<button type="button" data-road="' + d[0] + '" role="tab" aria-selected="' + (d[0] === cur ? 'true' : 'false') + '" class="' + (d[0] === cur ? 'on' : '') + '">'
        + '<svg class="rk-ico rt-ico" width="11" height="11" aria-hidden="true" focusable="false"><use href="#i-cctv"/></svg>'
        + '<span class="rt-lb">' + d[1] + '</span><b class="rt-cnt">' + (pc0[d[0]] || 0) + '</b></button>';
    }).join('');
    box.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('button[data-road]') : null;
      if (!b) return;
      try { ev.stopPropagation(); } catch (e0) {}
      try { ev.preventDefault(); } catch (e1) {}
      setRoadFilter(b.getAttribute('data-road'));
    });
    box.addEventListener('pointerdown', function (ev) { try { ev.stopPropagation(); } catch (e0) {} });
    map.appendChild(box);
    try { countPins(cur); } catch (eC2) {}
    return box;
  }

  /* ── 2) 컨트롤 아이콘 바 — 평소 옅게 · 영상 톡 시 선명(vivid, 4초 뒤 다시 옅게) ── */
  var vividT = 0;
  function setVivid(on, auto) {
    var p = $('cctv-player');
    if (!p) return false;
    p.classList.toggle('is-vivid', !!on);
    clearTimeout(vividT);
    if (on && auto !== false) {
      vividT = setTimeout(function () { var pp = $('cctv-player'); if (pp) pp.classList.remove('is-vivid'); }, 4000);
    }
    return !!on;
  }
  window.rkCctvVivid812 = function (force) {
    var p = $('cctv-player');
    if (!p) return false;
    if (force === false) return setVivid(false);
    return setVivid(true, true);   /* 톡 = 선명 노출(+4초 유지) */
  };

  /* ── 3) 화면 비율에 맞춘 글씨·배지 자동 정렬 (--rk-cctv-k) ── */
  function fitScale() {
    var sheet = $('cctv-sheet');
    if (!sheet) return 1;
    var card = sheet.querySelector('.rg-card.cctv-card') || sheet;
    var w = card.clientWidth || 0;
    if (!w) return 1;
    var k = Math.max(0.84, Math.min(1.06, w / 412));
    k = Math.round(k * 1000) / 1000;
    sheet.style.setProperty('--rk-cctv-k', String(k));
    try { window.__rkCctvK = k; } catch (e0) {}
    return k;
  }

  /* rkCmapPaint 가 핀·카운트를 다시 그리면 필터 카운트를 다시 맞춘다 */
  function wrapPaint() {
    try {
      var orig = window.rkCmapPaint;
      if (typeof orig !== 'function' || orig.__rk812w) return;
      var w = function () {
        var r = orig.apply(this, arguments);
        try { var m = $('cctv-map'); countPins(m ? m.getAttribute('data-roadfilter') : 'all'); } catch (e0) {}
        return r;
      };
      w.__rk812w = 1;
      window.rkCmapPaint = w;
    } catch (e1) {}
  }

  /* 좁은 폭(≤380)에서는 2-1/2-2 머리줄 안내를 짧게 — 말줄임 없이 한 줄에 꽉 차게 */
  function tuneNarrow() {
    var sheet = $('cctv-sheet'); if (!sheet) return;
    var card = sheet.querySelector('.rg-card.cctv-card') || sheet;
    var w = card.clientWidth || 0; if (!w) return;
    var narrow = w < 392;
    var p2q = document.querySelector('#cctv-pane2 .cctv-p2head span');
    if (p2q) { var w2 = narrow ? '관심 CCTV · 가까운 도로 CCTV — 밀면 설명서' : '관심 CCTV · 가까운 도로 CCTV — 오른쪽으로 밀면 설명서'; if (p2q.textContent !== w2) p2q.textContent = w2; }
    var p3q = document.querySelector('#cctv-pane3 .cctv-p3head span');
    if (p3q) { var w3 = narrow ? '녹화 설정 · 상세 사용 안내 — 밀면 목록' : '녹화 설정 · 상세 안내 — 왼쪽으로 밀면 목록으로 돌아갑니다'; if (p3q.textContent !== w3) p3q.textContent = w3; }
  }
  function tick() {
    try { ensureRoadTabs(); } catch (e0) {}
    try { fitScale(); } catch (e1) {}
    try { tuneNarrow(); } catch (e1b) {}
    try { wrapPaint(); } catch (e2) {}
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', tick); else tick();
    setInterval(tick, 700);
    window.addEventListener('resize', function () { try { fitScale(); } catch (e0) {} });
  } catch (eInit) {}

  /* 검증용 핸들 */
  window.__rkCctv812api = {
    setRoadFilter: setRoadFilter,
    filter: function () { var m = $('cctv-map'); return m ? (m.getAttribute('data-roadfilter') || 'all') : ''; },
    roadKind: roadKind,
    vivid: function () { var p = $('cctv-player'); return !!(p && p.classList.contains('is-vivid')); },
    setVivid: window.rkCctvVivid812,
    scale: function () { var s = $('cctv-sheet'); return s ? (s.style.getPropertyValue('--rk-cctv-k') || '') : ''; }
  };
})();
