/*! rk-v909-adminmove.js — v909 (#234512 «관리자 페이지 모두 내정보로 옮기고 기존껀 삭제»)
   ──────────────────────────────────────────────────────────────────────────────
   · 홈 캐러셀에 있던 관리자/작업중 전용 카드 전부를 «내 정보» 안으로 옮긴다:
       - wipcost83   [작업중] 비용·결제 라인   (관리자 전용 · 배지 «관리자 · 작업중») → __rk878.open()
       - wipscene81  [작업중] 현장 원스톱      (배지 «NEW · 작업중»)                → __rk876.open({from:'myinfo'})
       - wipchat     [작업중] 대화방           (배지 «NEW · 작업중» · 홈 숨김)      → __rk871.open()
       - wiproadview [작업중] 레키로드뷰       (배지 «NEW · 작업중» · 홈 숨김)      → __rk872.open()
     홈 캐러셀에서는 4장 모두 완전히 숨김(PF_HIDDEN_KEYS + PF_VISIBLE_ORDER 제외 · CSS display:none)
     → 일반 고객 홈 청결 100% · 관리자도 홈엔 일반 서비스 카드만.
   · 관리자 «내 정보»(#rk101Profile · #rkHubHubBody)의 «지금 돌아가는 상황»·«관리 도구»(#rk907SitCard)
     바로 아래에 «관리자 전용 메뉴»(#rk909AdminMenu) 섹션을 끼워 넣는다(관리자 4984 에게만).
     버튼을 누르면 내 정보를 닫고 기존과 똑같이 그 화면/기능을 연다.
   검증 API: window.__rk909Admin = { ver, KEYS, state(), enforceHome(), build(), open(key) }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk909Admin && window.__rk909Admin.ver === '909') return;

  var VER = '909';
  var PIN = '4984';
  var KEYS = ['wipcost83', 'wipscene81', 'wipchat', 'wiproadview'];
  var ITEMS = [
    /* v929 (245번) — 작업관리실: 레키 + 방장단 단체 작업방 (관리자 뜻 최우선) */
    { key: 'workroom', wip: '', ic: '🛠️', lb: '작업관리실', sub: '레키 + 방장단 단체 작업방 · 관리자 뜻 최우선' },
    { key: 'cost83', wip: 'wipcost83', ic: '💳', lb: '비용·결제 라인', sub: '관리자 전용 · 7곳 현황' },
    { key: 'scene81', wip: 'wipscene81', ic: '📸', lb: '[작업중] 현장 원스톱', sub: '연속 촬영 · 요금표 · 구난동의서' },
    { key: 'chat', wip: 'wipchat', ic: '💬', lb: '[작업중] 대화방', sub: '당기기 답장 · 롱프레스 · 파형 · 3단계 통화' },
    { key: 'roadview', wip: 'wiproadview', ic: '📹', lb: '[작업중] 레키로드뷰', sub: '실시간 앞길 CCTV · 내비 연동' }
  ];
  var S = { built: 0, ticks: 0, hideRuns: 0, hiddenFix: 0, clicks: {}, opens: {}, lastKey: '', errs: [] };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(sel, r) { try { return (r || document).querySelector(sel); } catch (e) { return null; } }
  function qa(sel, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function isAdmin() {
    try { if (localStorage.getItem('rk_admin_key_v1') === PIN) return true; } catch (e0) {}
    try { var st = window.__talk && window.__talk.state; if (st && st.adminUnlocked) return true; } catch (e1) {}
    return false;
  }
  function logErr(tag, e) { try { S.errs.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 60)); if (S.errs.length > 6) S.errs.shift(); } catch (e0) {} }

  /* ══ ① 홈 캐러셀에서 관리자/작업중 카드 4장 완전히 숨김 ══════════════════════
     · PF_HIDDEN_KEYS[key]=1 + PF_VISIBLE_ORDER 에서 제거 + 점 인디케이터 재구성 + renderPf
     · 각 wip 모듈(876·878 등)의 ensure 루프가 다시 보이게 되돌리면 주기적으로 재적용 */
  function enforceHome() {
    var T = window.__talk;
    if (!T || !T.PF_DECK_ORDER || !T.PF_VISIBLE_ORDER || !T.PF_HIDDEN_KEYS) return false;
    var ord = T.PF_DECK_ORDER, vis = T.PF_VISIBLE_ORDER, hk = T.PF_HIDDEN_KEYS;
    var changed = false, i, j;
    for (i = 0; i < KEYS.length; i++) {
      var k = KEYS[i];
      if (!hk[k]) { hk[k] = 1; changed = true; }
      j = vis.indexOf(k);
      while (j >= 0) { vis.splice(j, 1); changed = true; j = vis.indexOf(k); }
    }
    var dots = id('pfDots');
    var dotsBad = false;
    if (dots) {
      if (dots.children.length !== ord.length) dotsBad = true;
      else {
        for (i = 0; i < ord.length; i++) {
          if (dots.children[i].classList.contains('is-hidden') !== !!hk[ord[i]]) { dotsBad = true; break; }
        }
      }
    }
    if (changed || dotsBad) {
      S.hiddenFix++;
      if (dots && dotsBad) dots.innerHTML = ord.map(function (kk) { return '<i' + (hk[kk] ? ' class="is-hidden"' : '') + '></i>'; }).join('');
      try {
        var cur = T.state ? T.state.pfIdx : -1;
        if (cur >= 0 && hk[ord[cur]]) {
          var ai = ord.indexOf('ai');
          if (ai >= 0 && typeof T.setPfIdx === 'function') T.setPfIdx(ai);
          else if (typeof T.renderPf === 'function') T.renderPf();
        } else if (typeof T.renderPf === 'function') T.renderPf();
        /* 카운터(«N / 9»)가 극복하게 한 번 더 — renderPf 가 갱신한다 */
      } catch (e0) { logErr('render', e0); }
    }
    return changed;
  }

  /* ══ ② 관리자 «내 정보» 안 «관리자 전용 메뉴» 섹션 ═══════════════════════════ */
  function cardHtml() {
    var h = '<div class="rk909-adm-hd"><b>🔐 관리자 전용 메뉴</b><span>작업관리실 · 관리자 페이지</span></div><div class="rk909-adm-list">';
    for (var i = 0; i < ITEMS.length; i++) {
      var it = ITEMS[i];
      h += '<button type="button" class="rk909-adm-btn" data-rk909-adm="' + it.key + '" aria-label="' + it.lb + ' — ' + it.sub + ' 열기">'
        + '<span class="ic" aria-hidden="true">' + it.ic + '</span>'
        + '<span class="tx"><b>' + it.lb + '</b><i>' + it.sub + '</i></span>'
        + '<span class="go" aria-hidden="true">›</span></button>';
    }
    return h + '</div>';
  }
  function build() {
    var pf = id('rk101Profile');
    var body = id('rkHubHubBody');
    if (!body) return false;
    var card = id('rk909AdminMenu');
    if (!isAdmin()) { if (card && card.parentNode) card.parentNode.removeChild(card); return false; }
    if (!card) {
      card = document.createElement('section');
      card.id = 'rk909AdminMenu'; card.className = 'rk101-pcard rk909-adm';
      card.setAttribute('aria-label', '관리자 전용 메뉴');
      card.setAttribute('data-rk909-admin', '1');
    }
    if (card.getAttribute('data-sig') !== VER) { card.innerHTML = cardHtml(); card.setAttribute('data-sig', VER); }
    /* «지금 돌아가는 상황»·«관리 도구»(#rk907SitCard) 바로 아래 */
    var sit = id('rk907SitCard');
    var anchor = (sit && sit.parentNode === body) ? sit : null;
    if (anchor) {
      if (card.parentNode !== body || card.previousElementSibling !== anchor) body.insertBefore(card, anchor.nextSibling);
    } else {
      if (card.parentNode !== body || card !== body.firstChild) body.insertBefore(card, body.firstChild);
    }
    if (!S.built) { S.built++; }
    return true;
  }

  function open(key) {
    if (!isAdmin()) return false;
    var found = false;
    for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].key === key) { found = true; break; }
    if (!found) return false;
    S.clicks[key] = (S.clicks[key] || 0) + 1; S.lastKey = key;
    /* v929 (245번) — 작업관리실은 내 정보를 닫지 않고 그 위에 연다(뒤로 1번 = 작업관리실 닫고 내 정보 복귀) */
    if (key === 'workroom') { try { if (window.__rkV929Work && typeof window.__rkV929Work.open === 'function') window.__rkV929Work.open('myinfo'); } catch (eWk) {} return true; }
    try { if (window.__rk101 && typeof window.__rk101.close === 'function') window.__rk101.close(); } catch (e0) {}
    setTimeout(function () {
      var ok = false;
      try {
        if (key === 'cost83' && window.__rk878) { window.__rk878.open(); ok = true; }
        else if (key === 'scene81' && window.__rk876) { window.__rk876.open({ from: 'myinfo' }); ok = true; }
        else if (key === 'chat' && window.__rk871) { window.__rk871.open(); ok = true; }
        else if (key === 'roadview' && window.__rk872) { window.__rk872.open(); ok = true; }
      } catch (e1) { logErr('open:' + key, e1); }
      S.opens[key] = (S.opens[key] || 0) + (ok ? 1 : 0);
    }, 180);
    return true;
  }

  function onClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest('#rk909AdminMenu [data-rk909-adm]');
    if (!b) return;
    try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
    open(b.getAttribute('data-rk909-adm'));
  }

  function tick() {
    S.ticks++;
    try { enforceHome(); S.hideRuns++; } catch (e0) { logErr('hide', e0); }
    try {
      var pf = id('rk101Profile');
      if (pf && !pf.hidden) build();
      else { var c = id('rk909AdminMenu'); if (c && c.parentNode && !isAdmin()) c.parentNode.removeChild(c); }
    } catch (e1) { logErr('build', e1); }
  }

  function init() {
    try { document.addEventListener('click', onClick, true); } catch (e0) {}
    try {
      var pf = id('rk101Profile');
      if (pf && window.MutationObserver) { try { new MutationObserver(function () { tick(); }).observe(pf, { attributes: true, attributeFilter: ['hidden'] }); } catch (eM) {} }
    } catch (e1) {}
    tick();
    setTimeout(tick, 400); setTimeout(tick, 1200); setTimeout(tick, 2600);
    setInterval(tick, 600);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.__rk909Admin = {
    ver: VER, KEYS: KEYS, ITEMS: ITEMS.map(function (x) { return { key: x.key, wip: x.wip, lb: x.lb }; }),
    enforceHome: enforceHome, build: build, open: open,
    state: function () {
      var T = window.__talk || {};
      var card = id('rk909AdminMenu');
      var pf = id('rk101Profile');
      var btns = card ? qa('#rk909AdminMenu [data-rk909-adm]').map(function (b) {
        var r = b.getBoundingClientRect();
        return { key: b.getAttribute('data-rk909-adm'), txt: (b.innerText || '').replace(/\s+/g, ' ').trim(), w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top) };
      }) : [];
      var hk = T.PF_HIDDEN_KEYS || {}, vis = T.PF_VISIBLE_ORDER || [];
      var hid = {}; KEYS.forEach(function (k) { hid[k] = !!hk[k] && vis.indexOf(k) < 0; });
      return {
        ver: VER, admin: isAdmin(), profileOpen: !!(pf && !pf.hidden),
        card: !!card, cardInBody: !!(card && card.parentNode === id('rkHubHubBody')),
        afterSit: !!(card && id('rk907SitCard') && card.previousElementSibling === id('rk907SitCard')),
        buttons: btns, hidden: hid, visibleOrder: vis.slice(), hiddenFix: S.hiddenFix, ticks: S.ticks,
        clicks: JSON.parse(JSON.stringify(S.clicks)), opens: JSON.parse(JSON.stringify(S.opens)), errs: S.errs.slice()
      };
    }
  };
})();
