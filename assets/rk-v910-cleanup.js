/*! rk-v910-cleanup.js — v910 정리(로컬 미리보기 전용 · 푸시·배포 없음)
   ───────────────────────────────────────────────────────────────────────────────
   A. 유튜브 화면 + 옛 떠다니는 버튼·찌꺼기 정리(CSS 동반)
   B. 척척이 12/31 오후 점검 7건 중 이 파일이 맡는 것
   D. 내 정보 정리
        · 홈 캐러셀에서 «가입하기(car) · 사용설명서(guide) · 피드백(feedback)» 카드 제거
        · 헤더 «내 정보 · 불편사항 알약 · ✕»
        · 본문 순서: 1 가입·내 차량·사업자  →  2 사용설명서(접힘, 큰 제목)  →  3 연락처·내 기록
                    →  화면 설정  →  [관리자 전용] 지금 돌아가는 상황 · 관리자 전용 메뉴
                    →  프로필 · 프로필 아바타  →  안내문
        · 관리자 영역 구분 배지/테두리 · 하단 «내 정보» 앞 점등(관리자 초록 · 새로고침 파랑)
   검증 API: window.__rk910 = { ver, state(), toggleGuide(on), layout(), enforceHome() }
   ─────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk910 && window.__rk910.ver === '910') return;

  var VER = '910';
  var PIN = '4984';
  var HIDE_KEYS = ['feedback', 'guide'];      /* 홈에서 내리는 카드 2장(피드백·사용설명서) → 내 정보로 이동 · v943(305번): «가입하기(car)» 는 홈 1번 카드로 복원 */
  var S = { ticks: 0, hideFix: 0, built: 0, layoutRuns: 0, guideOpen: false, clicks: {}, errs: [],
            firstDone: false, liveNotice: false, noticeId: '', ticker: '' };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function isAdmin() {
    try { if (localStorage.getItem('rk_admin_key_v1') === PIN) return true; } catch (e0) {}
    try { var st = window.__talk && window.__talk.state; if (st && st.adminUnlocked) return true; } catch (e1) {}
    return false;
  }
  function logErr(tag, e) { try { S.errs.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 60)); if (S.errs.length > 6) S.errs.shift(); } catch (e0) {} }

  /* 현대적 둥근 컬러 채움 아이콘 (24px, 이모지·얇은 선 금지) */
  var ICO = {
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#38bdf8" d="M4 5.2A3.2 3.2 0 0 1 7.2 2h9.6A3.2 3.2 0 0 1 20 5.2v7.6a3.2 3.2 0 0 1-3.2 3.2H10l-4.3 3.4c-.7.5-1.7 0-1.7-.9z"/><circle cx="8.6" cy="9" r="1.25" fill="#fff"/><circle cx="12" cy="9" r="1.25" fill="#fff"/><circle cx="15.4" cy="9" r="1.25" fill="#fff"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3.4" width="18" height="17.2" rx="4.2" fill="#f59e0b"/><path d="M7.4 8.2h9.2M7.4 12h9.2M7.4 15.8h5.6" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg>',
    open: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4.4" width="18" height="15.2" rx="3.8" fill="#0ea5e9"/><path d="M9 8.8 14.6 12 9 15.2z" fill="#fff"/></svg>',
    font: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.2" fill="#8b5cf6"/><path d="M8 16.6 12 7.6l4 9M9.4 13.8h5.2" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    theme: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#fbbf24"/><path d="M12 3a9 9 0 0 1 0 18z" fill="#1e3a8a"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#10b981"/><path d="M12 7.2a4.8 4.8 0 1 1-4.4 2.9" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none"/><path d="M7.1 6.7 7.4 10l3.2-.7" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    wx: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#60a5fa"/><path d="M7.6 14.4a3 3 0 0 1 .5-5.9 4.2 4.2 0 0 1 8 1 2.6 2.6 0 0 1-.4 4.9z" fill="#fff"/></svg>',
    person: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="#22c55e"/><circle cx="12" cy="9.4" r="3.1" fill="#fff"/><path d="M5.9 18.3a6.6 6.6 0 0 1 12.2 0z" fill="#fff"/></svg>'
  };

  /* ══ ① 홈 캐러셀에서 car · feedback · guide 카드 제거 (기능·데이터 보존) ═════════ */
  function enforceHome() {
    var T = window.__talk;
    if (!T || !T.PF_DECK_ORDER || !T.PF_VISIBLE_ORDER || !T.PF_HIDDEN_KEYS) return false;
    var ord = T.PF_DECK_ORDER, vis = T.PF_VISIBLE_ORDER, hk = T.PF_HIDDEN_KEYS;
    var changed = false, i, j;
    for (i = 0; i < HIDE_KEYS.length; i++) {
      var k = HIDE_KEYS[i];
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
      S.hideFix++;
      if (dots && dotsBad) dots.innerHTML = ord.map(function (kk) { return '<i' + (hk[kk] ? ' class="is-hidden"' : '') + '></i>'; }).join('');
      try {
        var cur = T.state ? T.state.pfIdx : -1;
        if (cur >= 0 && hk[ord[cur]]) {
          var ai = ord.indexOf('ai');
          if (ai >= 0 && typeof T.setPfIdx === 'function') T.setPfIdx(ai);
          else if (typeof T.renderPf === 'function') T.renderPf();
        } else if (typeof T.renderPf === 'function') T.renderPf();
      } catch (e0) { logErr('render', e0); }
    }
    return changed;
  }

  /* ══ ② 내 정보 헤더 — «불편사항» 알약 버튼 ═════════════════════════════════════ */
  function buildHeader() {
    var hd = q('#rk101Profile .rk101-hd'); if (!hd) return;
    if (id('rk910FbPill')) return;
    var x = id('rk101ProfileX'); if (!x) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'rk910FbPill'; b.className = 'rk910-fbpill';
    b.setAttribute('aria-label', '불편사항 — 불편한 점·개선 의견 보내기');
    b.innerHTML = ICO.chat + '<span>불편사항</span>';
    b.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      S.clicks.fb = (S.clicks.fb || 0) + 1;
      /* v929b (254번) — 관리자 모드 ON 이면 «불편사항» 은 글 쓰는 창이 아니라 접수된 민원·피드백 목록으로 이동 */
      var isAdm = false; try { isAdm = !!(window.__rk909Admin && window.__rk909Admin.state && window.__rk909Admin.state().admin); } catch (eA0) {}
      if (isAdm) {
        try { if (window.__rk916 && typeof window.__rk916.fbOpen === 'function') { window.__rk916.fbOpen(); return; } } catch (eA1) {}
      }
      try { if (window.__rk101 && typeof window.__rk101.close === 'function') window.__rk101.close(); } catch (e1) {}
      setTimeout(function () {
        try { if (window.__talk && typeof window.__talk.openFeedback === 'function') window.__talk.openFeedback(); } catch (e2) { logErr('fb', e2); }
      }, 160);
    });
    hd.insertBefore(b, x);
    S.built++;
  }

  /* ══ ③ 내 정보 본문 — 카드 순서 재배치 + 사용설명서 접기/펼치기 + 화면 설정 ═══════ */
  function cardOf(el) {
    while (el && el !== document.body) {
      if (el.parentNode && el.parentNode.id === 'rkHubHubBody') return el;
      el = el.parentNode;
    }
    return null;
  }
  function orderCards() {
    /* v916 — «내 정보» 카드 순서는 v916 레이어(rk-v916-myinfo.js)가 소유한다 (140번 순서 정돈) */
    if (window.__rk916Order) return true;
    var body = id('rkHubHubBody'); if (!body) return false;
    var children = qa(':scope > *', body);
    var join = null, guide = null, contacts = null, prof = null, avatar = null, note = null;
    var admin = [], rest = [];
    children.forEach(function (c) {
      if (c.tagName === 'P' && /rk101-pnote/.test(c.className)) { note = c; return; }
      if (c.id === 'rk907SitCard' || c.id === 'rk909AdminMenu' || c.id === 'rk91Card' || c.id === 'rk91Docs') { admin.push(c); return; }
      if (c.id === 'rk910Settings') return;   /* 화면 설정 — 아래 seq 에서 직접 자리 지정 */
      if (id('rkHubOpenJoin') && c.querySelector && c.querySelector('#rkHubOpenJoin')) { join = c; return; }
      if (/rkhub-use/.test(c.className) && c.querySelector && c.querySelector('.rkhub-use-list')) { guide = c; return; }
      if (c.querySelector && c.querySelector('#rk101PfVcfBk')) { contacts = c; return; }
      if (c.querySelector && c.querySelector('#rk101PfNick')) { prof = c; return; }
      if (c.querySelector && c.querySelector('#rk101PfModes')) { avatar = c; return; }
      rest.push(c);
    });
    var set = id('rk910Settings');
    var seq = [];
    if (join) seq.push(join);
    if (guide) seq.push(guide);
    if (contacts) seq.push(contacts);
    if (set) seq.push(set);
    admin.forEach(function (c) { seq.push(c); });
    if (prof) seq.push(prof);
    if (avatar) seq.push(avatar);
    rest.forEach(function (c) { seq.push(c); });
    if (note) seq.push(note);
    /* 현재 순서와 비교 */
    var same = seq.length === body.children.length;
    if (same) { for (var i = 0; i < seq.length; i++) { if (body.children[i] !== seq[i]) { same = false; break; } } }
    if (!same) {
      var frag = document.createDocumentFragment();
      seq.forEach(function (c) { frag.appendChild(c); });
      body.appendChild(frag);
      S.layoutRuns++;
    }
    /* 클래스 부착 */
    if (join && !join.classList.contains('rk910-join')) join.classList.add('rk910-join');
    if (guide && !guide.classList.contains('rk910-guide')) guide.classList.add('rk910-guide');
    if (contacts && !contacts.classList.contains('rk910-contacts')) contacts.classList.add('rk910-contacts');
    return true;
  }

  function buildGuide(guide) {
    if (!guide || guide.getAttribute('data-rk910-guide') === VER) return;
    var list = guide.querySelector('.rkhub-use-list'); if (!list) return;
    var hdOld = guide.querySelector('.rk101-pcard-hd');
    if (hdOld) hdOld.classList.add('rkhub-use-hd-old');
    var tg = guide.querySelector('#rk910GuideToggle');
    if (!tg) {
      tg = document.createElement('button');
      tg.type = 'button'; tg.id = 'rk910GuideToggle'; tg.className = 'rk910-gtoggle';
      tg.setAttribute('aria-expanded', 'false'); tg.setAttribute('aria-controls', 'rk910GuideBody');
      tg.innerHTML = '<span class="rk910-gico">' + ICO.book + '</span><b>사용설명서 보기</b><span class="rk910-gar">▸ 펼치기</span>';
      guide.insertBefore(tg, guide.firstChild);
      tg.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        toggleGuide(!S.guideOpen);
        S.clicks.guide = (S.clicks.guide || 0) + 1;
      });
    }
    var op = guide.querySelector('#rk910GuideOpen');
    if (!op) {
      op = document.createElement('button');
      op.type = 'button'; op.id = 'rk910GuideOpen'; op.className = 'rk910-gopen';
      op.innerHTML = ICO.open + '<span>전체 사용설명서 열기</span>';
      op.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        S.clicks.guideOpen = (S.clicks.guideOpen || 0) + 1;
        try { if (window.__rk101 && typeof window.__rk101.close === 'function') window.__rk101.close(); } catch (e1) {}
        setTimeout(function () {
          try { if (window.__talk && typeof window.__talk.openGuide === 'function') window.__talk.openGuide(); } catch (e2) { logErr('guideOpen', e2); }
        }, 160);
      });
      guide.appendChild(op);
    }
    list.id = 'rk910GuideBody';
    list.hidden = !S.guideOpen;
    if (op) op.hidden = !S.guideOpen;
    if (tg) {
      tg.setAttribute('aria-expanded', S.guideOpen ? 'true' : 'false');
      var ar = tg.querySelector('.rk910-gar'); if (ar) ar.textContent = S.guideOpen ? '▾ 접기' : '▸ 펼치기';
    }
    guide.setAttribute('data-rk910-guide', VER);
  }
  function toggleGuide(on) {
    S.guideOpen = !!on;
    var guide = q('#rkHubHubBody .rk910-guide');
    if (!guide) return S.guideOpen;
    var list = guide.querySelector('#rk910GuideBody'), op = guide.querySelector('#rk910GuideOpen'), tg = guide.querySelector('#rk910GuideToggle');
    if (list) list.hidden = !S.guideOpen;
    if (op) op.hidden = !S.guideOpen;
    if (tg) { tg.setAttribute('aria-expanded', S.guideOpen ? 'true' : 'false'); var ar = tg.querySelector('.rk910-gar'); if (ar) ar.textContent = S.guideOpen ? '▾ 접기' : '▸ 펼치기'; }
    return S.guideOpen;
  }

  /* «화면 설정» 섹션 — 상단 바에서 빼낸 설정(글씨 크기 · 화면 밝기 · 새로고침 · 날씨) */
  function buildSettings() {
    var body = id('rkHubHubBody'); if (!body) return;
    var card = id('rk910Settings');
    if (!card) {
      card = document.createElement('section');
      card.id = 'rk910Settings'; card.className = 'rk101-pcard rk910-settings';
      card.setAttribute('aria-label', '화면 설정');
      card.innerHTML = '<div class="rk101-pcard-hd rk910-sethd"><span class="rk910-shic" aria-hidden="true">' + ICO.theme + '</span><b>화면 설정</b><em>글씨 · 밝기 · 새로고침 · 날씨</em></div>'
        + '<div class="rk910-set-grid">'
        + '<button type="button" class="rk910-set-btn" data-rk910-set="font" id="rk910SetFont">' + ICO.font + '<span>글씨 크기</span><span class="rk910-sv" id="rk910SetFontV">—</span></button>'
        + '<button type="button" class="rk910-set-btn" data-rk910-set="theme" id="rk910SetTheme">' + ICO.theme + '<span>화면 밝기</span><span class="rk910-sv" id="rk910SetThemeV">—</span></button>'
        + '<button type="button" class="rk910-set-btn" data-rk910-set="refresh" id="rk910SetRefresh">' + ICO.refresh + '<span>새로고침</span><span class="rk910-sv">↻</span></button>'
        + '<button type="button" class="rk910-set-btn" data-rk910-set="wx" id="rk910SetWx">' + ICO.wx + '<span>날씨</span><span class="rk910-sv" id="rk910SetWxV">—</span></button>'
        + '</div>';
      card.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk910-set]') : null; if (!b) return;
        e.preventDefault(); e.stopPropagation();
        var k = b.getAttribute('data-rk910-set');
        S.clicks['set_' + k] = (S.clicks['set_' + k] || 0) + 1;
        try {
          if (k === 'font') { var u = id('uiModeBtn'); if (u) u.click(); }
          else if (k === 'theme') { var t = id('rk846ThemeBtn'); if (t) t.click(); }
          else if (k === 'refresh') { var r = id('refreshBtn'); if (r) r.click(); }
          else if (k === 'wx') { var w = id('rk860tWxBtn'); if (w) w.click(); }
        } catch (e1) { logErr('set:' + k, e1); }
        setTimeout(paintSettings, 220);
      });
      body.appendChild(card);
    }
    paintSettings();
  }
  function paintSettings() {
    try {
      var f = id('rk910SetFontV'), t = id('rk910SetThemeV'), w = id('rk910SetWxV');
      var ub = id('uiModeBtn'), tb = id('rk846ThemeBtn'), wb = id('rk860tWxBtn');
      if (f && ub) f.textContent = (ub.textContent || '').trim() || '가 보통';
      if (t && tb) t.textContent = (tb.textContent || '').trim() || '자동';
      if (w && wb) w.textContent = (wb.textContent || '').trim() || '날씨';
    } catch (e0) {}
  }

  /* 관리자 영역 표시 — 은은한 구분 배지·테두리 */
  function paintAdminZone() {
    var adm = isAdmin();
    var sit = id('rk907SitCard'), menu = id('rk909AdminMenu'), c1 = id('rk91Card'), d1 = id('rk91Docs');
    if (!adm) {
      /* 일반 고객: 관리자 카드(지금 돌아가는 상황·관리 도구·관리자 전용 메뉴) 0% */
      [sit, menu].forEach(function (c) { if (c) c.style.display = 'none'; });
      var bd = id('rk910AdmBadge'); if (bd && bd.parentNode) bd.parentNode.removeChild(bd);
      return;
    }
    [sit, menu, c1, d1].forEach(function (c) {
      if (!c) return;
      c.style.removeProperty('display');
      if (!c.classList.contains('rk910-admzone')) c.classList.add('rk910-admzone');
    });
    if (sit && !id('rk910AdmBadge')) {
      var b = document.createElement('span'); b.id = 'rk910AdmBadge'; b.innerHTML = '<svg class="rk931b" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><rect x="0.6" y="0.6" width="22.8" height="22.8" rx="6" fill="#1d4ed8"/><rect x="6.2" y="10.6" width="11.6" height="8.2" rx="2.4" fill="#fff"/><path d="M8.8 10.6V8.8a3.2 3.2 0 0 1 6.4 0v1.8" fill="none" stroke="#fff" stroke-width="1.9" stroke-linecap="round"/></svg> 관리자 전용';
      sit.appendChild(b);
    }
  }

  /* ══ ④ 하단 «내 정보» 글씨 앞 점등 — 관리자 실행(초록) · 새로고침 필요(파랑) 세로 2단 ══ */
  function buildDots() {
    var tb = q('#rk101Tab .rk101-tb[data-tab="profile"]'); if (!tb) return;
    var lb = tb.querySelector('.rk101-tb-lb'); if (!lb) return;
    var dots = tb.querySelector('.rk910-adots');
    if (!dots) {
      dots = document.createElement('span'); dots.className = 'rk910-adots'; dots.setAttribute('aria-hidden', 'true');
      dots.innerHTML = '<i class="rk910-d-admin" hidden></i><i class="rk910-d-new" hidden></i>';
      tb.insertBefore(dots, lb);
    }
    var ad = isAdmin();
    var nw = false; try { nw = !!window.__rk910NewVersion; } catch (e0) {}
    var da = dots.querySelector('.rk910-d-admin'), dn = dots.querySelector('.rk910-d-new');
    if (da) da.hidden = !ad;
    if (dn) dn.hidden = !nw;
    dots.hidden = !(ad || nw);
    var title = id('rk101PfTitle');
    if (title) title.classList.toggle('rk910-hasadm', ad);
  }

  /* ══ Ⓐ-2-1 유튜브 «전체» 모드 — 영상 iframe 이 플레이어 영역 전체를 꽉 채움 ═══════════
     rk839 자동맞춤이 프레임에 «inset·width·height !important» 를 인라인으로 박아 두어
     CSS !important 로는 못 이긴다 → 같은 !important 로 인라인을 덮어쓴다(전체·1분할일 때만). */
  function fitYtFull() {
    var h = document.documentElement;
    var wrap = id('ytPlayerWrap'), fr = id('ytFrame');
    if (!wrap || !fr) return;
    var on = (h.getAttribute('data-rk848-yt') === 'full') && (wrap.getAttribute('data-splitn') === '1') && !fr.hidden && !wrap.classList.contains('is-empty');
    if (on) {
      /* rk839 자동맞춤이 자주 다시 박으므로 매 tick 마다 같은 !important 로 덮어쓴다(멱등) */
      fr.style.setProperty('inset', '0', 'important');
      fr.style.setProperty('top', '0', 'important'); fr.style.setProperty('left', '0', 'important');
      fr.style.setProperty('right', '0', 'important'); fr.style.setProperty('bottom', '0', 'important');
      fr.style.setProperty('width', '100%', 'important'); fr.style.setProperty('height', '100%', 'important');
      fr.style.setProperty('border-radius', '0', 'important');
      S.ytFit = 'on';
    } else if (S.ytFit === 'on') {
      S.ytFit = 'off';
      ['inset', 'top', 'left', 'right', 'bottom', 'width', 'height'].forEach(function (pr) { try { fr.style.removeProperty(pr); } catch (e0) {} });
    }
  }

  /* ══ ⑤ 홈 첫 카드 «출동접수» 고정 · 긴급 공지 시 «공지사항 TV» 자동 전환(같은 공지 1회만) ══ */
  var SEEN_KEY = 'rk910_seen_notice_v1';
  function setActiveCard(key) {
    var T = window.__talk; if (!T || !T.PF_DECK_ORDER || typeof T.setPfIdx !== 'function') return false;
    var i = T.PF_DECK_ORDER.indexOf(key); if (i < 0) return false;
    try { T.setPfIdx(i); return true; } catch (e0) { return false; }
  }
  function activeCardKey() {
    try { var T = window.__talk; return T.PF_DECK_ORDER[T.state.pfIdx] || ''; } catch (e0) { return ''; }
  }
  /* 긴급 공지·큰 사고제보·공식채널 방송: on=true → «공지사항 TV»(ai) 로 전환.
     같은 공지 ID 는 기기당 딱 1회만 자동 전환(localStorage) · 이미 본 ID 면 «출동접수» 고정. */
  function setLiveNotice(on, noticeId, force) {
    S.liveNotice = !!on;
    if (!on) { S.noticeId = ''; setActiveCard('wipdispatch'); return 'off'; }
    var sid = String(noticeId || 'live').trim() || 'live';
    S.noticeId = sid;
    var seen = ''; try { seen = localStorage.getItem(SEEN_KEY) || ''; } catch (e0) {}
    if (!force && seen === sid) { setActiveCard('wipdispatch'); return 'seen'; }
    try { localStorage.setItem(SEEN_KEY, sid); } catch (e1) {}
    setActiveCard('ai');
    return 'switched';
  }
  function firstCardTick() {
    if (S.firstDone) return;
    if (document.documentElement.getAttribute('data-rko') !== 'home') return;
    var k = activeCardKey(); if (!k) return;
    var target = S.liveNotice ? 'ai' : 'wipdispatch';
    if (k !== target && (k === 'ai' || k === 'feedback' || k === '' || S.liveNotice)) {
      if (setActiveCard(target)) { S.firstDone = true; }
    } else if (k === target) S.firstDone = true;
    else S.firstDone = true;   /* 사용자가 다른 카드를 보고 있으면 그대로 둔다 */
  }
  /* 일반 뉴스·가벼운 안내 — 카드(출동접수 · 공지사항 TV) 제목 바로 밑 한 줄 스크롤 자막(2번만 흐르고 숨김) */
  function ensureTicker(card) {
    if (!card) return null;
    var lb = card.querySelector('.tr-pf-lb'); if (!lb) return null;
    var t = lb.querySelector('.rk910-ticker');
    if (!t) {
      t = document.createElement('span'); t.className = 'rk910-ticker'; t.hidden = true;
      t.innerHTML = '<i></i>';
      t.addEventListener('animationend', function () { t.classList.remove('is-run'); t.hidden = true; if (S.ticker) { t.querySelector('i').textContent = ''; } S.ticker = ''; S.clicks.tickerEnd = (S.clicks.tickerEnd || 0) + 1; });
      lb.appendChild(t);
    }
    return t;
  }
  function setNewsTicker(text) {
    var tx = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    S.ticker = tx;
    var cards = ['wipdispatch', 'ai'].map(function (k) { return q('#pfDeck .tr-pf-card[data-pf="' + k + '"]'); }).filter(Boolean);
    cards.forEach(function (c) {
      var t = ensureTicker(c); if (!t) return;
      if (!tx) { t.hidden = true; t.classList.remove('is-run'); var i0 = t.querySelector('i'); if (i0) i0.textContent = ''; return; }
      var it = t.querySelector('i');
      if (it.textContent !== tx) it.textContent = tx;
      t.hidden = false; t.classList.remove('is-done');
      if (!t.classList.contains('is-run')) { t.classList.add('is-run'); }
    });
    return tx;
  }
  function tickerTick() {
    if (!S.ticker) return;
    ['wipdispatch', 'ai'].forEach(function (k) {
      var c = q('#pfDeck .tr-pf-card[data-pf="' + k + '"]'); if (!c) return;
      var t = ensureTicker(c); if (!t) return;
      var it = t.querySelector('i');
      if (it && it.textContent !== S.ticker) it.textContent = S.ticker;
      if (t.hidden && !t.classList.contains('is-run')) { t.hidden = false; t.classList.add('is-run'); }
    });
  }

  /* ══ tick ═══════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { enforceHome(); } catch (e0) { logErr('home', e0); }
    try {
      var pf = id('rk101Profile');
      if (pf && !pf.hidden) {
        buildHeader();
        var body = id('rkHubHubBody');
        if (body) {
          buildSettings();
          orderCards();
          var g = body.querySelector('.rk910-guide'); if (g) buildGuide(g);
          paintAdminZone();
        }
      }
    } catch (e1) { logErr('profile', e1); }
    try { buildDots(); } catch (e2) { logErr('dots', e2); }
    try { firstCardTick(); } catch (e5) { logErr('first', e5); }
    try { tickerTick(); } catch (e6) { logErr('ticker', e6); }
    try { if (id('rk101Profile') && !id('rk101Profile').hidden) paintSettings(); } catch (e3) {}
  }

  function init() {
    tick();
    setTimeout(tick, 300); setTimeout(tick, 900); setTimeout(tick, 1800); setTimeout(tick, 3200);
    setInterval(tick, 600);
    /* 지금 돌아가는 상황 — «▸ 출동 진행 순서 보기» 접기/펼치기 */
    try {
      document.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('#rk907FlowToggle') : null;
        if (!t) return;
        e.preventDefault(); e.stopPropagation();
        var ol = id('rk907SitFlow'); if (!ol) return;
        var open = ol.hidden;
        ol.hidden = !open;
        t.setAttribute('aria-expanded', open ? 'true' : 'false');
        var sp = t.querySelector('span'); if (sp) sp.textContent = open ? '▾ 출동 진행 순서 접기' : '▸ 출동 진행 순서 보기';
        S.clicks.flow = (S.clicks.flow || 0) + 1;
      }, true);
    } catch (e0) {}
    try {
      var pf = id('rk101Profile');
      if (pf && window.MutationObserver) { try { new MutationObserver(function () { tick(); }).observe(pf, { attributes: true, attributeFilter: ['hidden'] }); } catch (eM) {} }
      if (window.MutationObserver) { try { new MutationObserver(function () { try { fitYtFull(); } catch (eY) {} }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-rk848-yt', 'data-rko'] }); } catch (eM2) {} }
    } catch (e1) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.rkSetLiveNotice = function (on, id, force) { return setLiveNotice(on, id, force); };
  window.rkSetNewsTicker = function (text) { return setNewsTicker(text); };
  window.__rk910 = {
    ver: VER, HIDE_KEYS: HIDE_KEYS, enforceHome: enforceHome, layout: orderCards, toggleGuide: toggleGuide,
    setLiveNotice: setLiveNotice, setNewsTicker: setNewsTicker, activeCard: activeCardKey,
    state: function () {
      var T = window.__talk || {};
      var hk = T.PF_HIDDEN_KEYS || {}, vis = T.PF_VISIBLE_ORDER || [];
      var hid = {}; HIDE_KEYS.forEach(function (k) { hid[k] = !!hk[k] && vis.indexOf(k) < 0; });
      var guide = q('#rkHubHubBody .rk910-guide');
      var list = guide ? guide.querySelector('#rk910GuideBody') : null;
      return {
        ver: VER, admin: isAdmin(), hidden: hid, visibleOrder: vis.slice(), hideFix: S.hideFix, ticks: S.ticks, layoutRuns: S.layoutRuns,
        headerPill: !!id('rk910FbPill'), guide: guide ? { open: S.guideOpen, listHidden: list ? list.hidden : null, toggle: !!guide.querySelector('#rk910GuideToggle'), open2: !!guide.querySelector('#rk910GuideOpen') } : null,
        settings: !!id('rk910Settings'), admBadge: !!id('rk910AdmBadge'), dots: !!q('#rk101Tab .rk910-adots'), ytFit: S.ytFit || '', firstDone: S.firstDone, liveNotice: S.liveNotice, noticeId: S.noticeId, ticker: S.ticker, activeCard: activeCardKey(),
        clicks: JSON.parse(JSON.stringify(S.clicks)), errs: S.errs.slice()
      };
    }
  };
})();
