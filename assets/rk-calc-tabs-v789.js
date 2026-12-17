/* ══════════════════════════════════════════════════════════════════════════
   v789 — 예상 견인요금 계산기 3장 넘김 (사장님 확정 2026-12-18)
     「이전에 전부 있던 거 줄이는 목적으로 우측에 옮기는 거잖아」
     · 위 탭: [계산기] [2-1 요금표] [2-2 설명서] — 손가락 좌우 밀기로도 넘긴다
     · 1장(계산기)   : 입력·빠른선택·구난·비고·합계·저장 단추만 — 순수 계산
     · 2-1(요금표)   : 국토교통부 표준요금표 안내
     · 2-2(설명서)   : 할증·유의 안내 글 + [불편사항·개선사항 피드백] 줄(맨 끝, 입력칸을 덮지 않는다)
     · 요소를 «옮기기만» 한다 — id·계산 로직·다른 모듈은 그대로 동작한다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCalcTabs789) return;
  window.__rkCalcTabs789 = 1;

  var TABS = [
    { k: 'calc', t: '1 계산기' },
    { k: 'opt', t: '2-1 종별·옵션' },
    { k: 'fee', t: '2-2 요금표·설명' }
  ];
  var S = { on: 0, page: 'calc', built: 0, x0: 0, y0: 0, dx: 0 };

  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return [].slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }

  function isFeeBlock(el) {
    if (!el || !el.textContent) return false;
    return el.tagName === 'DETAILS' && /요금 안내\s*\(국토교통부 표준요금표/.test(el.textContent);
  }
  function isFeedback(el) {
    return !!(el && (el.classList.contains('sheet-fb') || el.classList.contains('fv-fb')));
  }

  function place() {
    if (!S.built) return;
    var panel = $('#fold-view[data-panel="calc"]');
    if (!panel) return;
    var p2 = $('.rkc789-page[data-p="opt"]', panel);
    var p3 = $('.rkc789-page[data-p="fee"]', panel);
    var p1 = $('.rkc789-page[data-p="calc"]', panel);
    if (!p1 || !p2 || !p3) return;
    /* ① v790 (사장님 지시 2026-12-18) — 2-2 «맨 위»에 국토교통부 표준요금표를 «표 먼저,
       설명 다음» 으로. 예전엔 안쪽 «요금 안내» 상자만 2-1 로 떼어 가서 요금표가 2-1 에
       있고 2-2 의 #fee 는 빈 껍데기로 남았다. 이제 #fee 를 «통째로» 2-2 맨 앞에 둔다. */
    var fee = document.getElementById('fee');
    if (fee) {
      try {
        fee.classList.add('rkc789-fee-in');
        try { fee.setAttribute('data-rk3skip', '1'); } catch (eSk) {}
        var fd = fee.querySelector('details');
        if (fd) { fd.open = true; fd.classList.add('rkc789-feeopen'); }
      } catch (e0) {}
      if (p3.firstChild !== fee) { try { p3.insertBefore(fee, p3.firstChild); } catch (e1) {} }
    }
    /* ② 2-1 = 추가 기능·세부 설정(빠른 종별선택 · 손글씨 · 세부 옵션) */
    var OPT_WORDS = ['빠른 선택', '적재 · 구난 설정', '적재·구난 설정', '할증 · 구난 · 장비', '사업자 정보'];
    var opt = $('.rkc789-page[data-p="opt"]', panel);
    if (opt) {
      qa('details', panel).forEach(function (d) {
        var sm = d.querySelector('summary');
        var t = sm ? String(sm.textContent || '') : '';
        for (var k = 0; k < OPT_WORDS.length; k++) {
          if (t.indexOf(OPT_WORDS[k]) >= 0) {
            if (d.parentNode !== opt) { try { opt.appendChild(d); } catch (eO) {} }
            break;
          }
        }
      });
      /* 손글씨·서명 단추가 든 줄도 2-1 로 (기능은 그대로, 자리만) */
      qa('[onclick*="openSignPad"], [onclick*="signSetup"], .calc-sign, .sign-row', panel).forEach(function (b) {
        var host = b.closest('.calc-etc-line, .calc-f, label') || b;
        if (host && host.parentNode !== opt && !opt.contains(host)) { try { opt.appendChild(host); } catch (eS) {} }
      });
    }
    /* ③ 할증·유의 안내 글 + 늦게 붙는 피드백 줄 — 2-2 맨 끝 */
    qa('.calc-hint', panel).forEach(function (h) {
      if (h.parentNode !== p3) { try { p3.appendChild(h); } catch (e1) {} }
    });
    qa('.sheet-fb, .fv-fb', panel).forEach(function (f) {
      if (f.parentNode !== p3) { try { p3.appendChild(f); } catch (e2) {} }
    });
    /* ④ v791 (사장님 실기기 캡처 2026-12-18 08:48) — 2-2 정리
       · 겹겹이 싸인 «꺼내기» 상자(.rk3-dk)·중복 안내(.rkc789-lead)를 풀어 본문이 가로를 꽉 쓰게
       · 사용탭 전체 매뉴얼(.block 등)이 2-2 에 섞여 들어온 것은 아래 안내(#below-fold)로 돌려보내거나 숨김
         → 2-2 에는 «요금표(#fee) + 할증·구간·계산 안내 + 피드백»만 남는다 */
    try {
      qa('.rk3-dk', p3).forEach(function (dk) {
        var inner = dk.querySelector('.rk3-dk-b');
        if (inner && inner.parentNode) {
          while (inner.firstChild) { try { p3.insertBefore(inner.firstChild, dk); } catch (eU) { break; } }
        }
        try { if (dk.parentNode) dk.parentNode.removeChild(dk); } catch (eR) {}
      });
      var leads = qa('.rkc789-lead', p3);
      for (var li = 1; li < leads.length; li++) { try { leads[li].parentNode.removeChild(leads[li]); } catch (eL) {} }
      qa(':scope > *', p3).forEach(function (el) {
        if (el.id === 'fee') return;
        if (el.classList.contains('rkc789-lead') || el.classList.contains('calc-hint') || el.classList.contains('sheet-fb') || el.classList.contains('fv-fb')) return;
        try {
          if (el.classList.contains('block') || el.tagName === 'SECTION') {
            var home = document.querySelector('#below-fold') || null;
            if (home && !home.contains(el)) { home.appendChild(el); return; }
          }
          el.hidden = true; el.classList.add('rkc789-parked');
        } catch (eP) {}
      });
    } catch (eClean) {}
  }

  function build() {
    if (S.built) return true;
    var panel = $('#fold-view[data-panel="calc"]');
    if (!panel) return false;
    var body = $('.fold-body', panel) || panel;
    var kids = [].slice.call(body.children);
    if (!kids.length) return false;

    var bar = document.createElement('div');
    bar.className = 'rkc789-tabs';
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', '예상 견인요금 계산기 — 계산기 · 요금표 · 설명서');
    var html = '';
    for (var i = 0; i < TABS.length; i++) {
      html += '<button type="button" role="tab" data-p="' + TABS[i].k + '"'
        + ' class="rkc789-tab' + (TABS[i].k === 'calc' ? ' on' : '') + '"'
        + ' aria-selected="' + (TABS[i].k === 'calc' ? 'true' : 'false') + '">' + TABS[i].t + '</button>';
    }
    bar.innerHTML = html;

    var wrap = document.createElement('div');
    wrap.className = 'rkc789-wrap';
    var p1 = document.createElement('div'); p1.className = 'rkc789-page on'; p1.setAttribute('data-p', 'calc');
    var p2 = document.createElement('div'); p2.className = 'rkc789-page'; p2.setAttribute('data-p', 'opt');
    var p3 = document.createElement('div'); p3.className = 'rkc789-page'; p3.setAttribute('data-p', 'fee');
    wrap.appendChild(p1); wrap.appendChild(p2); wrap.appendChild(p3);

    body.insertBefore(bar, body.firstChild);
    body.insertBefore(wrap, bar.nextSibling);

    /* 1장(계산기)에는 fold-body 의 나머지를 그대로 담는다 */
    for (var j = 0; j < kids.length; j++) { p1.appendChild(kids[j]); }
    place();                       /* 2-1·2-2 로 옮길 것(깊이 상관없이 찾아 옮긴다) */
    /* 설명서 장 맨 위 안내 문구 */
    var lead = document.createElement('p');
    lead.className = 'rkc789-lead';
    lead.innerHTML = '<b>요금·할증 기준 안내</b><span>국토교통부 고시 「구난형 특수자동차 운임·요금표」(2020.10.1 시행, 부가세 포함) 기준입니다. 화면에 안내된 금액은 예상 금액이며, 현장 확인 후 협의로 확정됩니다.</span>';
    p3.insertBefore(lead, p3.firstChild);

    var lead2 = document.createElement('p');
    lead2.className = 'rkc789-lead';
    lead2.innerHTML = '<b>2-1 종별 선택 · 세부 옵션</b><span>톤수·차종·적재·출동 유형을 톡으로 고르고, 할증·구난장비·사업자 정보를 여기서 마저 정합니다.</span>';
    p2.insertBefore(lead2, p2.firstChild);
    var lead3 = document.createElement('p');
    lead3.className = 'rkc789-lead';
    lead3.innerHTML = '<b>2-2 요금표 · 사용설명서</b><span>국토교통부 표준요금표와 할증·유의 기준, 불편사항 피드백이 이 장에 있습니다.</span>';
    if (p3.firstChild) p3.insertBefore(lead3, p3.firstChild); else p3.appendChild(lead3);

    bar.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.rkc789-tab') : null;
      if (!b) return;
      ev.preventDefault();
      go(b.getAttribute('data-p'));
    }, true);

    /* 좌우 밀기 */
    var tx = 0, ty = 0, swiping = 0;
    wrap.addEventListener('touchstart', function (ev) {
      var t = ev.touches && ev.touches[0]; if (!t) return;
      tx = t.clientX; ty = t.clientY; swiping = 1;
    }, { passive: true });
    wrap.addEventListener('touchend', function (ev) {
      if (!swiping) return; swiping = 0;
      var t = (ev.changedTouches && ev.changedTouches[0]) || null; if (!t) return;
      var dx = t.clientX - tx, dy = t.clientY - ty;
      if (Math.abs(dx) < 46 || Math.abs(dx) < Math.abs(dy) * 1.3) return;   /* 세로 스크롤은 건드리지 않는다 */
      var order = ['calc', 'opt', 'fee'];
      var i = order.indexOf(S.page);
      if (dx < 0 && i < order.length - 1) go(order[i + 1]);
      else if (dx > 0 && i > 0) go(order[i - 1]);
    }, { passive: true });

    S.built = 1;
    return true;
  }

  function go(p) {
    if (!S.built || !p) return;
    S.page = p;
    var panel = $('#fold-view[data-panel="calc"]');
    if (!panel) return;
    qa('.rkc789-tab', panel).forEach(function (b) {
      var on = b.getAttribute('data-p') === p;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    qa('.rkc789-page', panel).forEach(function (pg) {
      var on = pg.getAttribute('data-p') === p;
      pg.classList.toggle('on', on);
      if (on) { try { pg.scrollTop = 0; } catch (e0) {} }
    });
    try {
      var sc = panel.closest('.rg-scroll, .fold-scroll, .rg-card') || panel;
      if (p !== 'calc') sc.scrollTop = 0;
    } catch (e1) {}
  }

  function tick() {
    if (build()) { place(); try { clearInterval(iv); } catch (e0) {} }
  }
  var iv = setInterval(tick, 400);
  function boot() { tick(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.rkCalcTab = function (p) { build(); go(p); return S.page; };
  window.rkCalcTabNow = function () { return S.page; };
})();
