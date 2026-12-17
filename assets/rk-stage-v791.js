/* ══════════════════════════════════════════════════════════════════════════
   v791 — 레키 1:1 대화방 무대 꾸미기 · 손님맞이 예시 칩 · 가족 나들이 컷
     (사장님 지시 2026-12-18)
      ① 1:1 대화방(#rk-vs) 무대를 아늑하고 살아 움직이는 톤으로(따뜻한 햇살·빛가루·
         숨쉬는 발밑 조명 — CSS rk-v791.css). 무대 위 «어서 오세요» 손님맞이 리본.
      ② 첫 진입 시 대화창 아래 손님맞이 예시 칩 4개:
           견인 요금 물어보기 · 고속도로 CCTV · 만능 카메라 · 가족 나들이 레키
         (톡 하면 그 질문을 그대로 레키에게 묻는다 — 첫 질문 전까지만 보인다)
      ③ 고객이 «가족 나들이 / 산책 / 우리 식구» 같은 말을 하면
         레키 패밀리 4인 가족 나들이 컷(assets/rekki-family-v3.png)을 반갑게 보여 준다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkStage791) return;
  window.__rkStage791 = 1;

  var FAMILY_IMG = 'assets/rekki-family-v3.png';
  var FAMILY_TX = '우리 레키 패밀리가 다 같이 나왔어요! 아빠 레키, 엄마 레키, 아들 레키, 막내 딸 레키 — 가족 나들이 가는 길도 렉카연대가 함께할게요.';

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  var CHIPS = [
    { q: '견인 요금 얼마야?', lb: '견인 요금 물어보기', hot: 0 },
    { q: '고속도로 CCTV 보여줘', lb: '고속도로 CCTV', hot: 0 },
    { q: '만능 카메라 실행해 줘', lb: '만능 카메라', hot: 0 },
    { q: '가족 나들이 레키 보여줘', lb: '가족 나들이 레키', hot: 1 }
  ];

  var SVG_SPARK = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 2.2l2.2 6.1 6.1 2.2-6.1 2.2L12 18.8l-2.2-6.1-6.1-2.2 6.1-2.2L12 2.2Z"/></svg>';
  var SVG_CHAT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 5h16v11H9l-5 4V5Z"/></svg>';
  var SVG_X = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>';

  /* ── ① 무대 위 손님맞이 리본 ───────────────────────────────────────────── */
  function ensureRibbon() {
    var vs = $('rk-vs');
    if (!vs) return;
    if ($('rk791-stage-ribbon')) return;
    var host = vs.querySelector('#vs-tv-main') || vs;
    if (!host) return;
    var d = document.createElement('div');
    d.id = 'rk791-stage-ribbon';
    d.setAttribute('data-rk-ignore', '1');
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<i></i>어서 오세요, 손님 — 오늘도 레키가 함께할게요';
    try { host.appendChild(d); } catch (e) {}
  }

  /* ── ② 손님맞이 예시 칩 ────────────────────────────────────────────────── */
  function ensureGreet() {
    var talk = document.querySelector('#rk-vs .vs-talk');
    if (!talk) return;
    if ($('rk791-greet')) return;
    var g = document.createElement('div');
    g.id = 'rk791-greet';
    g.setAttribute('data-rk-ignore', '1');
    g.setAttribute('aria-label', '손님맞이 예시 질문');
    var chips = '';
    for (var i = 0; i < CHIPS.length; i++) {
      chips += '<button type="button" class="r791g-chip' + (CHIPS[i].hot ? ' hot' : '')
        + '" data-q="' + esc(CHIPS[i].q) + '">' + SVG_CHAT + esc(CHIPS[i].lb) + '</button>';
    }
    g.innerHTML = '<span class="r791g-ttl">' + SVG_SPARK + '이렇게 물어보세요</span>'
      + '<div class="r791g-chips" role="group">' + chips + '</div>';
    var after = talk.querySelector('#vt-body');
    if (after && after.parentNode === talk) { try { talk.insertBefore(g, after.nextSibling); } catch (e1) { talk.appendChild(g); } }
    else talk.appendChild(g);
    g.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.r791g-chip') : null;
      if (!b) return;
      try { ev.preventDefault(); ev.stopPropagation(); } catch (e2) {}
      ask(b.getAttribute('data-q') || b.textContent.trim());
    }, true);
  }

  function ask(q) {
    q = String(q || '').trim();
    if (!q) return;
    try { var g = $('rk791-greet'); if (g) g.hidden = true; } catch (eG) {}
    try { if (window.rkVtPushMe) window.rkVtPushMe(q); } catch (e0) {}
    try {
      if (typeof window.respond === 'function') { window.respond(q); return; }
      if (typeof window.handleUser === 'function') { window.handleUser(q, false); return; }
    } catch (e1) {}
  }

  /* 첫 질문 전에만 보인다 — 내 말풍선이 하나라도 생기면 숨김 */
  function isFirstEntry() {
    var body = $('vt-body');
    if (!body) return true;
    if (body.querySelector('.vt-bub.me')) return false;
    var heard = $('vs-heard');
    if (heard && !heard.hidden) return false;
    var me = body.querySelectorAll('.vt-bub.me');
    if (me.length) return false;
    return true;
  }
  function syncGreet() {
    var g = $('rk791-greet');
    if (!g) return;
    var vs = $('rk-vs');
    var open = vs && !vs.hidden && vs.classList.contains('vs-split');
    var show = !!open && isFirstEntry();
    if (g.hidden !== !show) g.hidden = !show;
  }

  /* ── ③ 레키 패밀리 4인 가족 나들이 컷 ──────────────────────────────────── */
  function ensureFamily() {
    var d = $('rk791-family');
    if (d) return d;
    d = document.createElement('div');
    d.id = 'rk791-family';
    d.setAttribute('data-rk-ignore', '1');
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', '레키 패밀리 가족 나들이');
    d.innerHTML = '<div class="r791f-card">'
      + '<img src="' + FAMILY_IMG + '" alt="레키 패밀리 — 아빠·엄마·아들 레키·막내 딸 레키 가족 나들이" loading="lazy" decoding="async">'
      + '<button type="button" class="r791f-x" aria-label="가족 나들이 컷 닫기">' + SVG_X + '</button>'
      + '<div class="r791f-cap"><b>레키 패밀리 가족 나들이</b><span>아빠 · 엄마 · 아들 레키 · 막내 딸 레키</span></div>'
      + '<i class="r791f-bar" aria-hidden="true"></i>'
      + '</div>';
    (document.body || document.documentElement).appendChild(d);
    d.addEventListener('click', function (ev) {
      if (ev.target && ev.target.closest && ev.target.closest('.r791f-x')) { try { ev.stopPropagation(); } catch (e0) {} hideFamily(); return; }
      try { ev.stopPropagation(); } catch (e1) {}
    });
    return d;
  }
  var famT = 0;
  function hideFamily() {
    var d = $('rk791-family');
    if (!d) return;
    if (famT) { clearTimeout(famT); famT = 0; }
    d.classList.remove('on');
  }
  function showFamily(ms) {
    var d = ensureFamily();
    if (!d) return;
    /* 진행 막대 다시 시작 */
    var bar = d.querySelector('.r791f-bar');
    if (bar) { try { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; } catch (e0) {} }
    d.classList.remove('on');
    void d.offsetWidth;
    d.classList.add('on');
    if (famT) clearTimeout(famT);
    famT = setTimeout(function () { hideFamily(); }, ms || 14000);
  }

  function speak(txt) {
    try { if (window.rkSpeakLang) { window.rkSpeakLang(txt, 'ko-KR'); return; } } catch (e0) {}
    try {
      if (window.speechSynthesis) {
        var u = new SpeechSynthesisUtterance(txt); u.lang = 'ko-KR';
        window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
      }
    } catch (e1) {}
  }

  /* 가족 나들이 반갑게 응답 — 말 + 카드 + 대화 말풍선 */
  window.rkFamilyReply = function (opt) {
    opt = opt || {};
    var text = opt.text || FAMILY_TX;
    try { showFamily(opt.ms || 14000); } catch (e0) {}
    try { if (typeof window.rkVsPaintAns === 'function') window.rkVsPaintAns(text); } catch (e1) {}
    try { if (typeof window.addBub === 'function') window.addBub('ai', text); } catch (e2) {}
    speak(text);
    return text;
  };
  window.rkFamilyShow = showFamily;
  window.rkFamilyHide = hideFamily;

  /* 가족 나들이 / 산책 / 우리 식구 — 이 말이면 레키 패밀리 컷 */
  window.rkFamilyMatch = function (raw) {
    var t = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
    if (!t) return false;
    if (/(견인|출동|사고|고장|요금|견적|보험|청구|타이어|배터리|펑크|방전|구난)/.test(t)) return false;
    return /(가족\s*(나들이|산책|외출|여행)|나들이|우리\s*(식구|가족)|레키\s*(패밀리|가족|식구)|패밀리|가족\s*사진|온\s*가족|아빠\s*레키|엄마\s*레키)/.test(t);
  };

  function tick() {
    ensureRibbon();
    ensureGreet();
    syncGreet();
  }
  var iv = setInterval(tick, 900);
  function boot() { tick(); setTimeout(tick, 1200); setTimeout(tick, 3000); setTimeout(tick, 6000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('resize', function () { setTimeout(tick, 300); }, { passive: true });
  try {
    var mo = new MutationObserver(function () { setTimeout(syncGreet, 200); });
    var vs = $('rk-vs');
    if (vs) mo.observe(vs, { attributes: true, attributeFilter: ['class', 'hidden', 'data-st'] });
    var tb = $('vt-body');
    if (tb) mo.observe(tb, { childList: true, subtree: true, characterData: true });
  } catch (eM) {}
  window.rkStage791 = { tick: tick, ask: ask, showFamily: showFamily, hideFamily: hideFamily };
})();
