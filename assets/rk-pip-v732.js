/* ══════════════════════════════════════════════════════════════════════════
   v732 — 「미니 떠있는 창(PIP)」

   사장님 확정 지시 (#106861 → #106866)
     "지금 보던 채널을 작은 떠있는 창으로 띄워 둔 채로 다른 메뉴를 쓰자"

   · [⧉ 미니창] — 1번 메인 모니터 머리줄 · 아래 통화면 머리줄 · 대문 2×2 머리줄 ·
     위 2분할 오른쪽 칸 머리줄에 작은 단추로 붙는다.
   · 지금 보던 채널(고속도로 CCTV · 내 주변 CCTV · YTN·연합뉴스TV·KBS · 무료영화 ·
     홍보영상 · 광고영상 등)을 화면 구석의 작은 창(폰 164×108 · PC 280×180)에 옮겨 담는다.
     채널 화면은 «그 요소 그대로» 옮겨 담으므로(v613 [크게] 포털과 같은 방식) 재생이 끊기지 않는다.
   · 그 상태로 다른 메뉴(표준요금계산기 · 세금계산서 · 모임방 · 레키 상담)를 화면 전체로 써도
     미니창은 맨 위에 떠서 계속 보인다(대문이 내려가도 창은 살아 있다).
   · 손가락·마우스로 끌어 네 구석 어디로든 옮긴다(화면 밖으로 나가지 않게 잡아 준다).
     옮긴 자리와 크기는 그 폰에 기억해 둔다.
   · 우상단 : [작게/중간] 크기 2단 · [크게] 원래 메인 화면으로 복귀 · [닫기] 채널 끄기.
   · 말로도 된다 — "미니창으로 띄워 / 작게 띄워 / 미니창 닫아 / 미니창 크게".
   · 통화면에 메뉴 화면이 떠 있으면 그 화면도 작게 담아 «지켜보기» 할 수 있다.

   이모지 금지 — 그림문자 없이 SVG/도형만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkPip732) return;
  window.__rkPip732 = 1;

  var HD = 20;                 /* 머리줄 높이(px) */
  var RATIO = 9 / 16;          /* 화면 가로:세로 */
  var MARGIN = 10;             /* 화면 가장자리 여백 */
  var KEY_POS = 'rkpip-pos-v1';
  var KEY_SIZE = 'rkpip-size-v1';

  var P = {
    on: 0, kind: '', el: null, home: null, style: null, cls: '', name: '',
    size: 's', freeTop: 0, pcPopup: 0, pos: null, drag: null
  };

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function toast(m) { try { if (typeof window.setToast === 'function') window.setToast(m); } catch (e) {} }
  function vw() { return window.innerWidth || document.documentElement.clientWidth || 393; }
  function vh() { return window.innerHeight || document.documentElement.clientHeight || 852; }
  function rectOf(el) { try { return el ? el.getBoundingClientRect() : null; } catch (e) { return null; } }
  function gate() { return $('rk-gate'); }
  function isWide() { var g = gate(); return !!(g && g.classList.contains('rkl-wide')); }

  var SVG = {
    pip: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="2.8" y="4.4" width="13.6" height="15.2" rx="2.4"/><rect x="14.6" y="12.6" width="6.6" height="7" rx="1.8" fill="currentColor" fill-opacity=".22"/></svg>',
    big: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9"/><path d="M20 15v3.4A1.6 1.6 0 0 1 18.4 20H15"/><path d="M20 9V5.6A1.6 1.6 0 0 0 18.4 4H15"/><path d="M4 15v3.4A1.6 1.6 0 0 0 5.6 20H9"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  /* ══ ① 창 만들기 ═══════════════════════════════════════════════════════ */
  function ensure() {
    if ($('rkpip')) return true;
    var box = document.createElement('section');
    box.id = 'rkpip';
    box.hidden = true;
    box.setAttribute('role', 'region');
    box.setAttribute('aria-label', '미니창 — 작게 띄운 화면');
    box.innerHTML =
      '<div class="rkpip-hd" id="rkpip-hd">'
      + '<span class="rkpip-lb"><i></i><b id="rkpip-nm">미니창</b><em id="rkpip-mk"></em></span>'
      + '<button type="button" class="rkpip-b" id="rkpip-size" aria-label="미니창 크기 바꾸기 — 작게와 중간">작게</button>'
      + '<button type="button" class="rkpip-b" id="rkpip-big" aria-label="크게 — 원래 화면으로 되돌리기" title="크게(원래 화면)">' + SVG.big + '</button>'
      + '<button type="button" class="rkpip-b" id="rkpip-x" aria-label="미니창 닫기" title="닫기">' + SVG.x + '</button>'
      + '</div>'
      + '<div class="rkpip-vp" id="rkpip-vp"></div>';
    document.body.appendChild(box);

    var sz = '';
    try { sz = localStorage.getItem(KEY_SIZE) || ''; } catch (e0) {}
    if (sz === 'm' || sz === 's') P.size = sz;
    try {
      var pj = JSON.parse(localStorage.getItem(KEY_POS) || 'null');
      if (pj && typeof pj.x === 'number' && typeof pj.y === 'number') P.pos = pj;
    } catch (e1) {}

    box.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('#rkpip-size')) { ev.preventDefault(); ev.stopPropagation(); setSize(P.size === 's' ? 'm' : 's'); return; }
      if (t.closest('#rkpip-big')) { ev.preventDefault(); ev.stopPropagation(); restore(true); return; }
      if (t.closest('#rkpip-x')) { ev.preventDefault(); ev.stopPropagation(); restore(false); return; }
    }, true);

    box.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move, { capture: true, passive: false });
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    window.addEventListener('resize', function () { if (P.on) { place(false); if (P.kind === 'sheet') fitSheet(); } }, { passive: true });
    window.addEventListener('orientationchange', function () { setTimeout(function () { if (P.on) { place(false); if (P.kind === 'sheet') fitSheet(); } }, 220); });
    return true;
  }

  /* ══ ② 크기·자리 ═══════════════════════════════════════════════════════ */
  function baseW() { return vw() < 720 ? 164 : 280; }
  function baseH() { return vw() < 720 ? 108 : 180; }
  function sizeNow() {
    var w = baseW() * (P.size === 'm' ? 1.45 : 1);
    var h = baseH() * (P.size === 'm' ? 1.45 : 1);
    w = Math.min(w, vw() - 16);
    h = Math.min(h, vh() - 16);
    return { w: Math.round(w), h: Math.round(h) };
  }
  function clamp(x, y, w, h) {
    var maxX = Math.max(0, vw() - w), maxY = Math.max(0, vh() - h);
    return { x: Math.round(Math.max(0, Math.min(maxX, x))), y: Math.round(Math.max(0, Math.min(maxY, y))) };
  }
  function dockOffset() {
    /* 폰 대문의 하단 독([4채널][플랫폼 홈][뒤로가기])을 가리지 않게 그 위에 띄운다 */
    try {
      var g = gate();
      if (!g || g.hidden) return 0;
      var b = g.querySelector('.gt-bar');
      var r = rectOf(b);
      if (!r || r.height < 10 || r.top > vh() - 4) return 0;
      return Math.round(vh() - r.top) + 4;
    } catch (e) { return 0; }
  }
  function place(useSaved) {
    var box = $('rkpip'); if (!box) return;
    var s = sizeNow();
    box.style.width = s.w + 'px';
    box.style.height = s.h + 'px';
    var x, y;
    if (useSaved && P.pos) { x = P.pos.x; y = P.pos.y; }
    else if (!useSaved && P.pos) { x = P.pos.x; y = P.pos.y; }
    else { x = vw() - s.w - MARGIN; y = vh() - s.h - MARGIN - dockOffset(); }
    var c = clamp(x, y, s.w, s.h);
    box.style.left = c.x + 'px';
    box.style.top = c.y + 'px';
  }
  function setSize(sz) {
    P.size = (sz === 'm' ? 'm' : 's');
    try { localStorage.setItem(KEY_SIZE, P.size); } catch (e0) {}
    var b = $('rkpip-size');
    if (b) { b.textContent = P.size === 'm' ? '중간' : '작게'; b.setAttribute('aria-label', P.size === 'm' ? '미니창을 작게 줄이기' : '미니창을 중간 크기로 키우기'); }
    place(false);
    if (P.kind === 'sheet') fitSheet();
    toast(P.size === 'm' ? '미니창을 중간 크기로 키웠습니다.' : '미니창을 작게 줄였습니다.');
  }

  /* ══ ③ 끌어서 옮기기(경계 잡아 두기) ══════════════════════════════════ */
  function down(ev) {
    if (!P.on) return;
    var t = ev.target;
    if (t && t.closest && t.closest('button')) return;      /* 단추는 누르기만 */
    if (ev.pointerType === 'mouse' && ev.button !== 0) return;
    var box = $('rkpip'); if (!box) return;
    var r = rectOf(box); if (!r) return;
    P.drag = { id: ev.pointerId, dx: ev.clientX - r.left, dy: ev.clientY - r.top, moved: 0, w: r.width, h: r.height };
    box.classList.add('rkpip-drag');
    try { box.setPointerCapture(ev.pointerId); } catch (e0) {}
    if (ev.cancelable) ev.preventDefault();
  }
  function move(ev) {
    if (!P.drag || !P.on) return;
    if (P.drag.id !== null && ev.pointerId !== P.drag.id) return;
    var box = $('rkpip'); if (!box) return;
    var s = sizeNow();
    var c = clamp(ev.clientX - P.drag.dx, ev.clientY - P.drag.dy, s.w, s.h);
    P.drag.moved = 1;
    box.style.left = c.x + 'px';
    box.style.top = c.y + 'px';
    P.pos = c;
    if (ev.cancelable) ev.preventDefault();
  }
  function up(ev) {
    if (!P.drag) return;
    if (P.drag.id !== null && ev.pointerId !== undefined && ev.pointerId !== P.drag.id) return;
    var box = $('rkpip');
    if (box) box.classList.remove('rkpip-drag');
    if (P.drag.moved && P.pos) { try { localStorage.setItem(KEY_POS, JSON.stringify(P.pos)); } catch (e0) {} }
    P.drag = null;
  }

  /* ══ ④ 채널을 담기 ═════════════════════════════════════════════════════ */
  function tvState() {
    try { return (window.rkTV611 && window.rkTV611.state) ? window.rkTV611.state() : null; } catch (e) { return null; }
  }
  function tvName(st) {
    var n = '';
    try {
      var cn = $('rkc-name');
      var cctvOn = $('rk-cctv');
      if (cn && cctvOn && !cctvOn.hidden && st && st.ch === 'cctv') n = cn.textContent || '';
    } catch (e0) {}
    if (!n) { try { var now = $('rkt-now'); n = now ? (now.textContent || '') : ''; } catch (e1) {} }
    n = String(n || '').replace(/^홍보\s*·\s*/, '홍보영상 “').replace(/^광고\s*·\s*/, '광고영상 “');
    if (/^홍보영상 “/.test(n) || /^광고영상 “/.test(n)) n = n + '”';
    return n || '1번 모니터';
  }
  function tvLabel(st) {
    var ch = (st && st.ch) || '';
    if (ch === 'cctv') return 'CCTV';
    if (ch === 'radio') return '라디오';
    if (ch === 'yt') return '유튜브';
    if (ch === 'movie') return '영화';
    if (ch === 'promo') return '홍보';
    if (ch === 'ad') return '광고';
    return 'LIVE';
  }

  function popTv() {
    var st = tvState();
    var box = $('rk-tv611');
    if (!box || !st || !st.open || box.hidden) {
      toast('먼저 채널을 틀어 주세요 — 아래 카드를 한 번 터치하면 1번 메인 모니터에 뜹니다.');
      return false;
    }
    if (P.on) unpin();
    ensure();
    P.el = box; P.kind = 'tv';
    P.home = box.__home || box.parentNode;          /* v613 [크게] 가 쓰던 원래 자리 */
    P.style = box.getAttribute('style');
    P.cls = box.getAttribute('class');
    P.name = tvName(st);
    var vp = $('rkpip-vp');
    try { vp.appendChild(box); } catch (e0) { return false; }
    P.on = 1;
    setSizeLabel();
    paintName(P.name, tvLabel(st));
    $('rkpip').hidden = false;
    $('rkpip').classList.remove('rkpip-in');
    void $('rkpip').offsetWidth;
    $('rkpip').classList.add('rkpip-in');
    place(true);
    var g = gate();
    if (g && !isWide()) { stageHint(true); }
    /* PC·와이드 — 가운데 팝업으로 떠 있던 모니터 판을 닫아 화면을 비운다(채널은 창에서 계속) */
    if (g && isWide()) {
      try {
        if (g.classList.contains('rkl-tvopen')) { g.classList.remove('rkl-tvopen', 'rkl-tvon'); P.pcPopup = 1; }
        var back = $('rkl-tvback'); if (back) back.hidden = true;
      } catch (e1) {}
    }
    toast('「' + P.name + '」을 미니창으로 띄웠습니다 — 끌어서 옮기고, 다른 메뉴를 그대로 쓰세요.');
    return true;
  }

  /* 채널이 빠진 1번 모니터 자리 — 검은 구멍 대신 «미니창에서 보는 중» 안내 판 */
  function ensureStageHint() {
    if ($('rkpip-stage')) return true;
    var stage = document.querySelector('#rk-gate .gt-stage');
    if (!stage) return false;
    var d = document.createElement('div');
    d.id = 'rkpip-stage';
    d.innerHTML = '<span class="rkpip-st-tag"><i></i>미니창에서 보는 중</span>'
      + '<b id="rkpip-st-nm">채널</b>'
      + '<em>다른 메뉴를 그대로 쓰실 수 있어요 · 구석으로 끌어 옮기세요</em>'
      + '<button type="button" id="rkpip-st-back">' + SVG.big + '<span>원래 화면으로</span></button>';
    stage.appendChild(d);
    var b = d.querySelector('#rkpip-st-back');
    if (b) b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); restore(true); });
    return true;
  }
  function stageHint(on) {
    var g = gate();
    if (on) {
      ensureStageHint();
      var nm = $('rkpip-st-nm'); if (nm) nm.textContent = P.name || '채널';
      if (g) g.classList.add('rkpip-tvaway');
    } else if (g) {
      g.classList.remove('rkpip-tvaway');
    }
  }

  /* 통화면(또는 화면 위)의 메뉴 시트를 작게 담기 */
  function sheetNow() {
    try {
      var hosted = document.querySelector('.rkmv-host[data-rkmv-cell="bot"]')
        || document.querySelector('.rkmv-host[data-rkmv-cell="topR"]');
      if (hosted) return hosted;
    } catch (e0) {}
    /* 통화면에 담긴 것이 없으면 — 지금 화면에 떠 있는 메뉴 창 중 가장 위 */
    try {
      var list = document.body.children, best = null, bestZ = -1;
      var vw0 = vw(), vh0 = vh();
      for (var i = 0; i < list.length; i++) {
        var e = list[i];
        if (!e || !e.tagName || e.id === 'rk-gate' || e.id === 'rkpip' || e.id === 'rk-vs') continue;
        if (e.id === 'rk-toast' || e.id === 'rk-perm' || e.id === 'rkt-tk') continue;
        if (e.id && e.id.indexOf('rkmv-') === 0) continue;
        if (e.hidden) continue;
        var cs; try { cs = getComputedStyle(e); } catch (e1) { continue; }
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        var r = rectOf(e); if (!r || r.width * r.height < vw0 * vh0 * 0.18) continue;
        var z = parseInt(cs.zIndex, 10) || 0;
        if (z >= bestZ) { bestZ = z; best = e; }
      }
      return best;
    } catch (e2) { return null; }
  }
  function sheetName(el) {
    if (!el) return '메뉴';
    try {
      var st = window.rkMV723 && window.rkMV723.state ? window.rkMV723.state() : null;
      var k = st && st.key ? (st.key.bot || st.key.topR || '') : '';
      if (k) {
        var lst = window.RK_MENU610 || [];
        for (var j = 0; j < lst.length; j++) if (lst[j].k === k) return lst[j].t || k;
      }
    } catch (e0) {}
    try {
      var t = el.querySelector('h1,h2,.hd b,.rk-hd b,.cam-ttl b,.cctv-ttl b,b');
      var v = t ? (t.textContent || '').trim() : '';
      if (v) return v.slice(0, 22);
    } catch (e) {}
    try {
      var list = window.RK_MENU610 || [], k = P.key || '';
      for (var i = 0; i < list.length; i++) if (list[i].k === k) return list[i].t || '메뉴';
    } catch (e2) {}
    return '메뉴 화면';
  }

  function popSheet(el) {
    if (!el) return false;
    if (P.on) unpin();
    ensure();
    var r = rectOf(el);
    P.natW = (r && Math.round(r.width)) || vw();
    P.natH = (r && Math.round(r.height)) || vh();
    P.el = el; P.kind = 'sheet';
    P.home = el.parentNode;
    P.style = el.getAttribute('style');
    P.cls = el.getAttribute('class');
    P.name = sheetName(el);
    try { el.classList.add('rkpip-sheet'); } catch (e0) {}
    var vp = $('rkpip-vp');
    try { vp.appendChild(el); } catch (e1) { return false; }
    P.on = 1;
    setSizeLabel();
    paintName(P.name, '메뉴');
    /* 통화면에서 메뉴를 꺼내 갔으면 — 그 칸은 잠시 비워 둔다.
       (칸이 살아 있으면 대문 멀티비전이 0.48초마다 메뉴를 제자리로 다시 붙여 미니창과 다툰다) */
    if (el.classList && el.classList.contains('rkmv-host')) {
      var cell = el.getAttribute('data-rkmv-cell') === 'topR' ? $('rkmv-t2') : $('rkmv-bot');
      if (cell && !cell.hidden) { cell.hidden = true; P.fromCell = cell.id; }
    }
    if (P.fitT) { try { clearInterval(P.fitT); } catch (eF0) {} }
    P.fitT = setInterval(function () { if (P.on && P.kind === 'sheet') fitSheet(); }, 120);
    $('rkpip').hidden = false;
    place(true);
    fitSheet();
    toast('「' + P.name + '」을 미니창에 담았습니다 — [크게]를 누르면 원래 크기로 돌아옵니다.');
    return true;
  }
  function fitSheet() {
    if (P.kind !== 'sheet' || !P.el) return;
    var vp = $('rkpip-vp'); if (!vp) return;
    var cw = vp.clientWidth || 1, ch = vp.clientHeight || 1;
    var w = P.natW || vw(), h = P.natH || vh();
    var k = Math.min(cw / w, ch / h);
    var s = P.el.style;
    /* 대문 멀티비전은 0.48초마다 통화면 자리로 다시 붙인다 — 그 위를 덮어 창 안에 붙잡아 둔다 */
    s.setProperty('position', 'absolute', 'important');
    s.setProperty('left', Math.max(0, Math.round((cw - w * k) / 2)) + 'px', 'important');
    s.setProperty('top', Math.max(0, Math.round((ch - h * k) / 2)) + 'px', 'important');
    s.setProperty('right', 'auto', 'important');
    s.setProperty('bottom', 'auto', 'important');
    s.setProperty('margin', '0', 'important');
    s.setProperty('max-height', 'none', 'important');
    s.setProperty('width', Math.round(w) + 'px', 'important');
    s.setProperty('height', Math.round(h) + 'px', 'important');
    s.setProperty('transform', 'scale(' + k.toFixed(4) + ')', 'important');
    s.setProperty('transform-origin', '0 0', 'important');
  }

  function paintName(nm, mark) {
    var b = $('rkpip-nm'); if (b) b.textContent = nm || '미니창';
    var m = $('rkpip-mk'); if (m) m.textContent = mark || '';
    var box = $('rkpip');
    if (box) box.setAttribute('aria-label', '미니창 — ' + (nm || '') + ' 를 작게 띄워 두고 있습니다');
  }
  function setSizeLabel() {
    var b = $('rkpip-size');
    if (b) { b.textContent = P.size === 'm' ? '중간' : '작게'; }
  }

  /* ══ ⑤ 되돌리기 ════════════════════════════════════════════════════════ */
  function unpin() {
    /* 창에 담은 화면을 원래 자리로 돌려놓는다(닫지 않는다) */
    var el = P.el;
    if (el) {
      try {
        if (P.kind === 'sheet') el.classList.remove('rkpip-sheet');
        if (P.kind === 'tv') { try { el.classList.remove('rkpip-tvhost'); } catch (eT) {} }
        /* 우리가 만진 인라인 스타일은 원래대로 */
        if (P.kind === 'sheet') {
          try { if (P.style == null) el.removeAttribute('style'); else el.setAttribute('style', P.style); } catch (e0) {}
        }
        try { if (P.cls == null) el.removeAttribute('class'); else el.setAttribute('class', P.cls); } catch (e1) {}
        var home = P.home || document.body;
        if (home && home.appendChild) home.appendChild(el);
      } catch (e2) {}
    }
    var box = $('rkpip');
    if (box) { box.hidden = true; box.classList.remove('rkpip-in'); }
    if (P.fromCell) { var cc = $(P.fromCell); if (cc) cc.hidden = false; P.fromCell = 0; }
    var g = gate();
    if (g) g.classList.remove('rkpip-tvaway');
    P.freeTop = 0;
    if (P.fitT) { try { clearInterval(P.fitT); } catch (eF1) {} P.fitT = 0; }
    P.el = null; P.home = null; P.style = null; P.cls = null;
    P.on = 0; P.kind = '';
    P.natW = 0; P.natH = 0;
    return el;
  }

  /* [크게] — 원래 메인 화면(또는 전체 화면)으로 복귀 */
  function restore(keepOpen) {
    if (!P.on) return false;
    var kind = P.kind, el = P.el;
    var st = tvState();
    var g = gate();
    unpin();
    if (kind === 'tv') {
      /* 위에서 메뉴를 쓰고 있었으면 대문으로 되돌아와 원래 모니터 자리에 다시 띄운다 */
      try {
        if (g && g.hidden) {
          closeTopSheet();
          if (typeof window.rkGateShow === 'function') window.rkGateShow();
        }
        if (g && isWide() && keepOpen) { g.classList.add('rkl-tvopen'); var back = $('rkl-tvback'); if (back) back.hidden = false; }
        /* [닫기] — 가운데 팝업 판과 어두운 배경도 함께 걷는다(대문이 그대로 눌리게) */
        if (g && isWide() && !keepOpen) {
          g.classList.remove('rkl-tvopen', 'rkl-tvon');
          var back2 = $('rkl-tvback'); if (back2) back2.hidden = true;
        }
      } catch (e0) {}
      try { if (el) el.classList.add('on'); } catch (e1) {}
      if (keepOpen) {
        try { if (window.rkTV611 && st && st.ch) window.rkTV611.play(st.ch); } catch (e2) {}
        toast('미니창을 원래 1번 메인 모니터로 되돌렸습니다.');
      } else {
        /* [닫기] — 미니창을 없애고 그 채널도 끈다 */
        try { if (window.rkTV611 && window.rkTV611.close) window.rkTV611.close(true); } catch (e3) {}
        toast('미니창을 닫았습니다.');
      }
      return true;
    }
    /* 메뉴 화면 — 원래 창 크기(전체화면)로 되돌린다 */
    try { if (el) el.hidden = false; } catch (e3) {}
    toast(keepOpen ? '메뉴 화면을 원래 크기로 되돌렸습니다.' : '메뉴 화면을 닫았습니다.');
    if (!keepOpen) closeTopSheet();
    return true;
  }
  function closeTopSheet() {
    /* 앱이 스스로 닫는 문 — 열려 있는 메뉴 창 중 맨 위 하나를 닫는다 */
    try {
      var list = [], kids = document.body.children;
      for (var i = 0; i < kids.length; i++) {
        var e = kids[i];
        if (!e || !e.id || e.hidden) continue;
        if (e.id === 'rk-gate' || e.id === 'rkpip' || e.id === 'rk-vs' || e.id === 'rk-perm' || e.id === 'rk-toast') continue;
        if (e.id.indexOf('rkmv-') === 0) continue;
        var cs; try { cs = getComputedStyle(e); } catch (e1) { continue; }
        if (cs.display === 'none') continue;
        var r = rectOf(e); if (!r || r.width * r.height < vw() * vh() * 0.18) continue;
        list.push({ el: e, z: parseInt(cs.zIndex, 10) || 0 });
      }
      list.sort(function (a, b) { return b.z - a.z; });
      if (list.length && typeof window.rkLayersClose === 'function') window.rkLayersClose('#' + list[0].el.id);
    } catch (e) {}
  }

  /* ══ ⑥ 대문·통화면에 [미니창] 단추 붙이기 ══════════════════════════════ */
  function mkBtn(cls, label, fn, iconOnly) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'rkpip-btn' + (iconOnly ? ' rkpip-btn-ic' : '');
    b.setAttribute('aria-label', label);
    b.title = label;
    b.innerHTML = SVG.pip + (iconOnly ? '' : '<span>미니창</span>');
    b.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); fn(); });
    return b;
  }
  function mountButtons() {
    /* ① 1번 메인 모니터 머리줄 */
    var tv = $('rk-tv611');
    if (tv) {
      var hd = tv.querySelector('.rkt-hd');
      if (hd && !hd.querySelector('#rkt-pip')) {
        var b1 = mkBtn('', '미니창으로 띄우기 — 작은 창에 띄워 두고 다른 메뉴를 씁니다', function () { popTv(); }, true);
        b1.id = 'rkt-pip';
        var anchor = hd.querySelector('#rkt-big');
        if (anchor && anchor.parentNode === hd) hd.insertBefore(b1, anchor); else hd.appendChild(b1);
      }
    }
    /* ② 아래 통화면 머리줄 */
    var hb = $('rkmv-hd-b');
    if (hb && !hb.querySelector('.rkpip-btn')) {
      var b2 = mkBtn('', '통화면에 띄운 메뉴를 미니창에 담기', function () {
        var hosted = document.querySelector('.rkmv-host[data-rkmv-cell="bot"]');
        if (hosted) { popSheet(hosted); return; }
        if (!popTv()) toast('이 칸에 메뉴가 떠 있지 않습니다 — 카드를 두 번 터치해 메뉴를 띄운 뒤 눌러 주세요.');
      }, true);
      b2.id = 'rkmv-pip';
      var sp = hb.querySelector('.rkmv-sp');
      if (sp && sp.parentNode === hb) hb.insertBefore(b2, sp.nextSibling); else hb.appendChild(b2);
    }
    /* ③ 대문 2×2 머리줄 — 지금 대문은 «상황별 멀티 모니터» 줄(.rkl-whd)이 그 자리다 */
    var wh = document.querySelector('#rk-gate .rkl-whd') || document.querySelector('#rk-gate .gt-wall .gt-wall-hd');
    if (wh && !wh.querySelector('.rkpip-btn')) {
      var b3 = mkBtn('', '지금 1번 모니터에 띄운 채널을 미니창으로', function () {
        if (!popTv()) toast('지금 1번 모니터에 뜬 채널이 없습니다 — 카드를 한 번 터치해 채널을 틀어 주세요.');
      }, true);
      b3.id = 'gtw-pip';
      var sp2 = wh.querySelector('.gt-sp');
      if (sp2 && sp2.parentNode === wh) wh.insertBefore(b3, sp2); else wh.appendChild(b3);
    }
    /* ④ 위 2분할 오른쪽 칸 머리줄 */
    var ht = $('rkmv-hd-t');
    if (ht && !ht.querySelector('.rkpip-btn')) {
      var b4 = mkBtn('', '위 오른쪽 칸의 화면을 미니창에 담기', function () {
        var hosted = document.querySelector('.rkmv-host[data-rkmv-cell="topR"]');
        if (hosted) { popSheet(hosted); return; }
        popTv();
      }, true);
      b4.id = 'rkmv-pip-t';
      var te = $('rkmv-nm-t');
      if (te && te.parentNode === ht) ht.insertBefore(b4, te.nextSibling); else ht.appendChild(b4);
    }
  }

  /* ══ ⑦ 말로 시키기 ═════════════════════════════════════════════════════ */
  function sayCmd(raw) {
    var s = String(raw == null ? '' : raw).toLowerCase().replace(/[\s.,!?~"'“”‘’()\[\]·…\-_\/]+/g, '');
    if (!s || s.length > 40) return false;
    var mini = /(미니창|작은창|작은화면|미니화면|떠있는창|띄워놓|작게띄|작게보여|pip)/.test(s);
    if (!mini) return false;
    if (/(닫|꺼|없애|치워|내려)/.test(s)) { if (P.on) { restore(false); return true; } return false; }
    if (/(크게|원래|복귀|되돌|펴|풀)/.test(s)) { if (P.on) { restore(true); return true; } return false; }
    if (/(작게|작은|중간|키워|줄여|바꿔)/.test(s)) { if (P.on) { setSize(/중간|키워|크게/.test(s) ? 'm' : 's'); return true; } }
    if (/(띄|보여|열|담|옮)/.test(s) || mini) {
      if (popTv()) return true;
      var sh = sheetNow();
      if (sh && popSheet(sh)) return true;
      toast('지금 미니창으로 띄울 채널이 없습니다 — 카드를 한 번 터치해 채널을 틀어 주세요.');
      return true;
    }
    return false;
  }
  function wrapSay() {
    var prev = window.rkGateSay;
    if (typeof prev !== 'function' || prev.__rkpipW) return;
    var w = function (raw) {
      try { if (sayCmd(raw)) return true; } catch (e0) {}
      return prev.apply(this, arguments);
    };
    w.__rkpipW = 1;
    window.rkGateSay = w;
  }

  /* ══ ⑧ 시작 ════════════════════════════════════════════════════════════ */
  function boot() {
    ensure();
    wrapSay();
    setInterval(function () { wrapSay(); mountButtons(); }, 900);
    mountButtons();
    /* 창에 담은 채널이 스스로 꺼지면(대문에서 [TV 끄기] 등) 미니창도 함께 정리한다 */
    setInterval(function () {
      if (!P.on || P.kind !== 'tv') return;
      var st = tvState();
      if (!st || !st.open) { unpin(); toast('채널이 꺼져 미니창을 정리했습니다.'); }
    }, 700);
  }

  window.rkPip = {
    pop: popTv, popTv: popTv, popSheet: function () { var e = sheetNow(); return popSheet(e); },
    restore: restore, close: function () { return restore(false); },
    size: setSize, state: function () {
      var b = $('rkpip'), r = rectOf(b);
      return { on: !!P.on, kind: P.kind, name: P.name, size: P.size,
        box: r ? [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)] : null };
    }
  };
  /* 대문 TV 모듈이 «미니창에 떠 있는 동안은 대문이 내려가도 채널을 끄지 않게» 물어보는 손잡이 */
  window.rkPipOn = function () { return !!(P.on && P.kind === 'tv'); };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
