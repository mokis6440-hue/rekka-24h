/*! rk-v860l.js — v860l 「보안 저장 보강 · [위성] 다크 글래스 자동 전환 · 공지사항 TV 하단 슬림 톡/마이크」
    (로컬 미리보기 전용 · 커밋·배포 전용 아님 · 기존 JS 무수정 — 이 파일만 추가)

   ① [위성] 지도 전용 다크 글래스 자동 전환 (#9)
      · #rk834SatGo [data-rk834-layer="sat"].is-on 감지 → #goNow[data-rk860l-sat="1"] 토글
        (CSS rk-v860l.css 가 상단 일반|위성 · 전국 관제 · 1차 5km 관제 중 + 하단 원터치 카드 · 4버튼 ·
         내위치공유하기를 어두운 반투명 유리 + 흰 글씨로 전환. [일반] 은 밝은 파스텔 그대로)
   ② 보안 보강 (#11) — 개인번호 기본값(rk-v860g.js 1줄) 제거에 맞춰 «한 번 입력하면 저장» 유지
      · #rk860gMyPhone · #dvRekkaPhone 에 010-XXXX-XXXX 완성 입력 → localStorage rk_gonow_phone_v1 저장
      · 저장된 본인 번호가 있으면 다음에 열 때 rk-v860g / rk-v815t 가 그대로 자동 입력(기존 동작)
   ③ 공지사항 TV 하단 빈 공간 슬림 [💬 톡] · [🎙️ 마이크] (#13)
      · .tr-view-reel 의 flex 흐름 맨 아래(margin-top:auto) — 영상·탭·패널 절대 안 가림
      · [💬 톡] → 레키와 대화(채팅) 열기 · [🎙️ 마이크] → 듣기 시작/멈춤

   검증용: window.__rk860l.state() · syncSat() · ensureReelBar()
*/
(function () {
  'use strict';
  if (window.__rk860l) return;
  var VERSION = '860l';
  var S = { sat: false, satOn: 0, satOff: 0, phoneSaved: 0, reelBar: 0, talkTap: 0, micTap: 0, errors: 0 };

  function q(id) { return document.getElementById(id); }
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  function fmtTel(s) {
    var d = digits(s).slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }

  /* ══ ① [위성] 감지 → #goNow[data-rk860l-sat="1"] ═════════════════════════════ */
  function satActive() {
    var b = document.querySelector('#rk834SatGo button[data-rk834-layer="sat"]');
    return !!(b && b.classList.contains('is-on'));
  }
  function syncSat() {
    try {
      var gn = q('goNow'); if (!gn) return false;
      var on = satActive();
      var cur = gn.getAttribute('data-rk860l-sat') === '1';
      if (on !== cur) {
        if (on) gn.setAttribute('data-rk860l-sat', '1'); else gn.removeAttribute('data-rk860l-sat');
        if (on) S.satOn++; else S.satOff++;
      }
      S.sat = on;
      return on;
    } catch (e0) { S.errors++; return false; }
  }
  function watchSat() {
    var sg = q('rk834SatGo');
    if (sg && !sg.__rk860lObs) {
      sg.__rk860lObs = 1;
      try {
        new MutationObserver(function () { syncSat(); })
          .observe(sg, { attributes: true, subtree: true, attributeFilter: ['class', 'aria-pressed'] });
      } catch (e0) {}
    }
    syncSat();
  }

  /* ══ ② 보안 보강 — 내 번호 완성 입력 시 저장(개인번호 기본값 0) ═══════════════ */
  function onInput(e) {
    try {
      var t = e && e.target; if (!t || !t.id) return;
      if (t.id !== 'rk860gMyPhone' && t.id !== 'dvRekkaPhone') return;
      var d = digits(t.value);
      if (!/^010\d{8}$/.test(d)) return;
      var f = fmtTel(d);
      try {
        if (localStorage.getItem('rk_gonow_phone_v1') !== f) {
          localStorage.setItem('rk_gonow_phone_v1', f);
          S.phoneSaved++;
        }
      } catch (e1) {}
    } catch (e2) { S.errors++; }
  }

  /* ══ ③ 공지사항 TV 하단 빈 공간 — 슬림 [💬 톡] [🎙️ 마이크] ═══════════════════ */
  function openChat() {
    try { window.__talk.openView('home', { raw: '' }); } catch (e0) {}
    setTimeout(function () {
      try { if (window.__rk816o && typeof window.__rk816o.openChat === 'function') window.__rk816o.openChat(); } catch (e1) {}
      try { var ti = q('textInput'); if (ti) ti.focus(); } catch (e2) {}
    }, 90);
    return true;
  }
  function micTap() {
    try {
      var T = window.__talk || {};
      var st = T.state || {};
      if (st.rec) { try { if (typeof T.stopRec === 'function') T.stopRec('tap'); } catch (e0) {} return; }
      openChat();
      try {
        if (typeof T.startRec === 'function') T.startRec();
        else { var mb = q('micBtn'); if (mb) mb.click(); }
      } catch (e1) {}
    } catch (e2) { S.errors++; }
  }
  function onReelBar(e) {
    try {
      var t = e && e.target; var b = (t && t.closest) ? t.closest('button') : null; if (!b) return;
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      if (b.id === 'rk860lReelTalk') { S.talkTap++; openChat(); }
      else if (b.id === 'rk860lReelMic') { S.micTap++; micTap(); }
    } catch (e1) { S.errors++; }
  }
  function ensureReelBar() {
    try {
      var v = document.querySelector('.tr-view-reel'); if (!v) return null;
      var bar = q('rk860lReelBar');
      if (!bar) {
        bar = document.createElement('div');
        bar.id = 'rk860lReelBar'; bar.className = 'rk860l-reelbar';
        bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '공지사항 TV — 톡 · 마이크');
        bar.innerHTML = '<button type="button" id="rk860lReelTalk" aria-label="톡 — 레키와 글자 대화 열기"><span aria-hidden="true">💬</span> 톡</button>'
          + '<button type="button" id="rk860lReelMic" aria-label="마이크 — 눌러서 말하기"><span aria-hidden="true">🎙️</span> 마이크</button>';
        bar.addEventListener('click', onReelBar, true);
      }
      if (bar.parentNode !== v || v.lastChild !== bar) v.appendChild(bar);
      S.reelBar = 1;
      return bar;
    } catch (e3) { S.errors++; return null; }
  }

  /* ══ 부팅 · 관찰 ═══════════════════════════════════════════════════════════════ */
  function boot() {
    document.addEventListener('input', onInput, true);
    watchSat();
    ensureReelBar();
    /* 안전망 — [위성] 전환 · 뷰 재생성(공지 TV 진입 시 view-reel 재구성) 대비 */
    setInterval(function () {
      try { syncSat(); } catch (e0) {}
      try {
        var v = document.querySelector('.tr-view-reel');
        var bar = q('rk860lReelBar');
        if (v && (!bar || bar.parentNode !== v || v.lastChild !== bar)) ensureReelBar();
      } catch (e1) {}
    }, 700);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  window.__rk860l = {
    version: VERSION,
    syncSat: syncSat,
    ensureReelBar: ensureReelBar,
    state: function () {
      var gn = q('goNow');
      var bar = q('rk860lReelBar');
      return {
        version: VERSION, sat: S.sat, satAttr: gn ? (gn.getAttribute('data-rk860l-sat') || '') : '',
        satOn: S.satOn, satOff: S.satOff, phoneSaved: S.phoneSaved, reelBar: S.reelBar,
        talkTap: S.talkTap, micTap: S.micTap, errors: S.errors,
        barParent: bar && bar.parentNode ? (bar.parentNode.className || '') : '',
        myPhone: (function () { var i = q('rk860gMyPhone'); return i ? i.value : null; })()
      };
    }
  };
})();
