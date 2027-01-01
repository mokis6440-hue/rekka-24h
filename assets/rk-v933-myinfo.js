/*! rk-v933-myinfo.js — v933 (268번) «내 정보» 상단 신분증 카드 고정 + 하단 독립 스크롤 + 중복 정리 (로컬 전용 · 푸시·배포 없음)
   ──────────────────────────────────────────────────────────────────────────────
   ① 상단 고정: 헤더(.rk101-hd) 바로 아래에 #rk933TopFix 를 만들고 파란 디지털 신분증 카드(#rk931IdCard)를 옮긴다.
      → 카드는 flex-shrink:0 으로 화면 위에 붙어 있고, 그 아래 #rkHubHubBody(.rk101-pbody)만 독립 세로 스크롤.
      → 맨 아래 «프로필 아바타»에서 다른 아바타를 눌러도 위 카드 아바타가 바로 바뀐다(paintIdCard 즉시 호출).
   ② 중복 정리(기능 손실 0):
      · «연락처 · 내 기록» 아코디언을 펼쳐도 똑같은 제목이 두 번 나오지 않는다(접힘 머리줄 1개만).
      · «보유 차량 · 사업자»(rk916VehCard) 안으로 «내 차량 · 내 사업자»(rk910-join)의 요약·[가입/수정] 버튼을 옮겨 1칸으로 통합.
      · «피드백 · 불편사항»(rk916FbCard)은 일반 고객 화면에서 숨김(헤더 [불편사항] 알약과 중복 0), 관리자 모드에서는 «접수된 민원함»만.
   ③ 3단계 가입 흐름(html.rk101-hubflow)일 때는 고정 카드를 숨긴다.
   검증 API: window.__rk933 = { ver, state(), tick(), el() }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk933 && window.__rk933.ver === '933') return;

  var VER = '933';
  var S = { ticks: 0, moved: 0, merged: 0, fb: '', wasOpen: '', errors: [], avObs: false };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 80)); if (S.errors.length > 8) S.errors.shift(); } catch (e0) {} }

  /* ══ ① 상단 고정 영역 + 신분증 카드 이동 ═════════════════════════════════ */
  function ensureTopFix() {
    var sheet = q('#rk101Profile .rk101-sheet'); if (!sheet) return false;
    var hd = q('#rk101Profile .rk101-hd');
    var fix = id('rk933TopFix');
    if (!fix) {
      fix = document.createElement('div');
      fix.id = 'rk933TopFix'; fix.className = 'rk933-topfix';
      fix.setAttribute('aria-label', '고정 신분증 카드');
      if (hd && hd.parentNode === sheet) sheet.insertBefore(fix, hd.nextSibling);
      else sheet.insertBefore(fix, sheet.firstChild);
    }
    var card = id('rk931IdCard');
    if (card && card.parentNode !== fix) {
      fix.appendChild(card);
      S.moved++;
      try { if (window.__rk931 && typeof window.__rk931.refresh === 'function') window.__rk931.refresh(); } catch (e0) {}
    }
    return true;
  }

  /* ══ ②-1 보유 차량 · 사업자 1칸 통합 (rk910-join 의 요약·버튼을 rk916VehCard 안으로) ══ */
  function mergeVehicles() {
    var veh = id('rk916VehCard');
    var btn = id('rkHubOpenJoin'), sum = id('rkHubSummary');
    if (!veh || !btn || !sum) return false;
    if (veh.contains(btn)) { if (S.merged === 0) S.merged = 1; return true; }
    var join = null;
    try { join = sum.closest ? sum.closest('.rk101-pcard') : null; } catch (e0) { join = null; }
    var wrap = id('rk933JoinInVeh');
    if (!wrap) {
      wrap = document.createElement('div');
      wrap.id = 'rk933JoinInVeh'; wrap.className = 'rk933-joinwrap';
      var lbl = document.createElement('div');
      lbl.className = 'rk933-joinlbl';
      lbl.innerHTML = '<b>서류·사진으로 한 번에 등록</b><em>가입 · 사업자등록증 · 차량등록증</em>';
      wrap.appendChild(lbl);
    }
    var row = q('.rk933-joinrow', wrap);
    if (!row) {
      row = document.createElement('div'); row.className = 'rk933-joinrow';
      wrap.appendChild(row);
    }
    /* 노드를 «옮긴다» — 원래 붙어 있던 클릭 핸들러(#rkHubOpenJoin → 가입 3단계·#rkHubSummary 렌더) 그대로 살아 있음 */
    if (sum.parentNode !== wrap) wrap.insertBefore(sum, row);
    if (btn.parentNode !== row) row.appendChild(btn);
    if (veh.lastElementChild !== wrap) veh.appendChild(wrap);
    if (join && join !== veh) { join.classList.add('rk933-join-merged'); }
    S.merged = 1;
    return true;
  }

  /* ══ ②-2 피드백 · 불편사항 — 일반 고객 0 / 관리자는 «접수된 민원함»만 ═══════ */
  function fbMode() {
    var card = id('rk916FbCard'); if (!card) return;
    var adm = false;
    try { adm = !!(window.__rk909Admin && window.__rk909Admin.state && window.__rk909Admin.state().admin); } catch (e0) { adm = false; }
    if (!adm) {
      if (!card.classList.contains('rk933-fb-off')) card.classList.add('rk933-fb-off');
      if (card.classList.contains('rk933-fb-adm')) card.classList.remove('rk933-fb-adm');
      if (S.fb !== 'off') S.fb = 'off';
      return;
    }
    if (card.classList.contains('rk933-fb-off')) card.classList.remove('rk933-fb-off');
    if (!card.classList.contains('rk933-fb-adm')) card.classList.add('rk933-fb-adm');
    /* 접힘 머리줄 제목을 «접수된 민원함» 으로 (안쪽 제목·글쓰기 칸은 CSS 로 숨김) */
    var hd = null, kids = card.children || [];
    for (var i = 0; i < kids.length; i++) if (kids[i].classList && kids[i].classList.contains('rk916-foldhd')) { hd = kids[i]; break; }
    var b = hd ? hd.querySelector('b') : null;
    if (b && b.textContent !== '접수된 민원함') b.textContent = '접수된 민원함';
    if (S.fb !== 'adm') S.fb = 'adm';
  }

  /* ══ ②-3 아바타를 고르면 위 고정 카드 아바타도 바로 바뀐다 ═════════════════ */
  function hookAvatar() {
    if (S.avObs) return;
    var av = id('rk101PfAv');
    if (!av || !window.MutationObserver) return;
    S.avObs = true;
    try {
      new MutationObserver(function () {
        try { if (window.__rk931 && typeof window.__rk931.refresh === 'function') window.__rk931.refresh(); } catch (e0) {}
      }).observe(av, { childList: true, subtree: true, attributes: true, attributeFilter: ['src', 'style', 'class'] });
    } catch (e1) { logErr('avObs', e1); }
  }

  /* ══ ②-4 「내 정보」를 열 때: 스크롤 맨 위 + 「권한 허용 1 마이크」 시작 ══════ */
  function onOpen() {
    var body = id('rkHubHubBody');
    if (body) { try { body.scrollTop = 0; } catch (e0) {} }
    if (window.__rk931 && typeof window.__rk931.refresh === 'function') { try { window.__rk931.refresh(); } catch (e1) {} }
    var tr = id('rk931PermTrack'); if (tr) { try { tr.scrollLeft = 0; } catch (e2) {} }
  }

  function tick() {
    S.ticks++;
    var pf = id('rk101Profile');
    if (!pf) return;
    var open = !pf.hidden;
    if (open !== S.wasOpen) {
      S.wasOpen = open;
      if (open) onOpen();
    }
    try {
      ensureTopFix();
      if (open) {
        mergeVehicles();
        fbMode();
        hookAvatar();
      }
    } catch (e0) { logErr('tick', e0); }
  }

  function init() {
    tick();
    [120, 400, 900, 1800, 3200].forEach(function (ms) { setTimeout(tick, ms); });
    try { setInterval(tick, 350); } catch (e0) {}
    try {
      var pf = id('rk101Profile');
      if (pf && window.MutationObserver) {
        new MutationObserver(function () { try { tick(); } catch (e1) {} }).observe(pf, { attributes: true, attributeFilter: ['hidden'] });
      }
      var body = id('rkHubHubBody');
      if (body && window.MutationObserver) {
        /* 카드가 뒤늦게(body 안) 생기면 즉시 위 고정 영역으로 옮긴다 */
        new MutationObserver(function () { try { if (id('rk931IdCard') && id('rk931IdCard').parentNode === id('rkHubHubBody')) ensureTopFix(); } catch (e2) {} })
          .observe(body, { childList: true });
      }
    } catch (e3) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  /* ══ 검증 API ═══════════════════════════════════════════════════════════ */
  function stateOf() {
    var fix = id('rk933TopFix'), card = id('rk931IdCard'), body = id('rkHubHubBody'), pf = id('rk101Profile');
    var tr = id('rk931PermTrack');
    var r = function (el) { if (!el) return null; var b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), b: Math.round(b.bottom) }; };
    var header = q('#rk101Profile .rk101-hd');
    var fb = id('rk916FbCard'), join = q('#rkHubHubBody .rk933-join-merged');
    return {
      ver: VER, ticks: S.ticks, moved: S.moved, merged: S.merged, fb: S.fb, errors: S.errors.slice(),
      profileOpen: !!(pf && !pf.hidden),
      topFix: !!fix, cardInTopFix: !!(fix && card && card.parentNode === fix),
      rect: { header: r(header), fix: r(fix), card: r(card), body: r(body) },
      body: body ? { scrollTop: Math.round(body.scrollTop), scrollHeight: body.scrollHeight, clientHeight: body.clientHeight, overflowY: getComputedStyle(body).overflowY } : null,
      cardFlexShrink: card ? getComputedStyle(card).flexShrink : '', cardPos: card ? getComputedStyle(card).position : '',
      track: tr ? { scrollLeft: Math.round(tr.scrollLeft), scrollWidth: tr.scrollWidth, clientWidth: tr.clientWidth } : null,
      fbCard: fb ? { hidden: getComputedStyle(fb).display === 'none', cls: fb.className, foldTitle: (q('.rk916-foldhd b', fb) || {}).textContent || '' } : null,
      joinMerged: !!join, joinBtnInVeh: !!(id('rk916VehCard') && id('rk916VehCard').contains(id('rkHubOpenJoin'))),
      joinHidden: join ? getComputedStyle(join).display === 'none' : false,
      contactsInnerHdHidden: (function () { var c = q('#rkHubHubBody .rk910-contacts'); if (!c) return null; var h = q(':scope > .rk101-pcard-hd', c); return h ? getComputedStyle(h).display === 'none' : null; })()
    };
  }
  window.__rk933 = {
    ver: VER, state: stateOf, tick: tick,
    el: function () { return { fix: id('rk933TopFix'), card: id('rk931IdCard'), body: id('rkHubHubBody') }; }
  };
})();
