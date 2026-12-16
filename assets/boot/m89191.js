/* m89191 — index.html L89191 에서 분리 (v621) */
(function () {
  /* ── ④ 상태가 바뀔 때마다 3D 배지를 탄성 팝업으로 다시 띄운다 ───────────── */
  var box = document.getElementById('rk-vs');
  var q = document.getElementById('vs-hero-q');
  if (box && q) {
    var last = null;
    function pop() {
      var st = box.getAttribute('data-st') || 'idle';
      if (st === last) return;
      last = st;
      q.classList.remove('vs-pop');
      void q.offsetWidth;                       /* 애니메이션 재시작 */
      q.classList.add('vs-pop');
      q.setAttribute('data-sym', (st === 'think') ? 'dots' : ((st === 'answer' || st === 'speak') ? 'bang' : 'q'));
    }
    try {
      new MutationObserver(pop).observe(box, { attributes: true, attributeFilter: ['data-st'] });
    } catch (e0) {}
    pop();
  }

  /* ── ② 모드 안내 박스 접기(기본 접힘) — 표준 칩 ────────────────────────── */
  (function () {
    var box2 = document.getElementById('rk-vs');
    var host = document.getElementById('vs-hifold');
    if (!box2 || !host) return;
    var LS = 'rk_vs_hi_fold';
    function isFold() { return box2.classList.contains('rk-hi-fold'); }
    function setFold(off) {
      box2.classList.toggle('rk-hi-fold', !!off);
      try { localStorage.setItem(LS, off ? '1' : '0'); } catch (e) {}
      try {
        /* 접으면 자막 카드가 남는 세로를 다시 채운다 */
        var ans = document.getElementById('vs-ans');
        if (ans) void ans.offsetHeight;
      } catch (e1) {}
    }
    var folded = true;                           /* 기본은 접어서 자막이 넓게 */
    try { var v = localStorage.getItem(LS); if (v === '0' || v === '1') folded = (v === '1'); } catch (e2) {}
    box2.classList.toggle('rk-hi-fold', folded);
    function build() {
      if (host.childElementCount) return;
      if (typeof window.rkMakeFoldChip !== 'function') return;
      try {
        /* v591(#85498) — 문구에서 '레키' 를 빼고 [● 안내 펼치기] ↔ [▲ 안내 접기] 로 바꿨다
           (오른쪽 [레키] 배지와 나란히 있어 '레키 안내' 는 같은 말이 두 번 보였다) */
        window.rkMakeFoldChip('안내', isFold, setFold, host);
        /* 대화방 안에서는 안내 문장이 자리를 차지하지 않게 뺀다 */
        var g = document.getElementById('rk-foldguide');
        if (g && g.parentNode && host.parentNode && host.parentNode.contains(g)) g.parentNode.removeChild(g);
      } catch (e3) {}
    }
    build();
    try { window.rkVsFoldBuild = build; } catch (eFB) {}
    setTimeout(build, 1500);
    try { document.addEventListener('DOMContentLoaded', build); } catch (e4) {}
  })();

  /* ── ⑤ "카메라 실행"·"카메라 켜"·"카메라 열어" → 만능 카메라 ───────────── */
  (function () {
    var prev = window.rkVsSub;
    if (typeof prev !== 'function') return;
    function camMode(txt) {
      var s = String(txt || '');
      try {
        if (typeof window.rkCamIntent === 'function') {
          var m = window.rkCamIntent(s);
          if (m) return m;
        }
      } catch (e0) {}
      if (/(카메라|캠)\s*(를|좀|을)?\s*(실행|켜|열어|열|띄워|시작)/.test(s)) return 'photo';
      if (/(사진|동영상)\s*(찍|촬영)/.test(s)) return /동영상|영상/.test(s) ? 'video' : 'photo';
      return '';
    }
    window.rkVsSub = function (txt) {
      var s = String(txt == null ? '' : txt);
      var r;
      if (/^\s*\[me\]/.test(s)) {
        var body = s.replace(/^\s*\[me\]\s*/, '');
        r = prev.apply(this, arguments);        /* 내가 한 말은 말풍선에 그대로 보인다 */
        var mode = camMode(body);
        if (mode) {
          try { if (typeof window.rkCamOpen === 'function') window.rkCamOpen(mode); } catch (e1) {}
          try {
            if (typeof window.rkVsPaintAns === 'function') {
              window.rkVsPaintAns(mode === 'video'
                ? '만능 카메라를 동영상으로 열었어요 — “찍어”라고 말하면 바로 녹화합니다.'
                : '만능 카메라를 열었어요 — 비추고 “찍어”라고 말하면 바로 찍습니다.');
            }
            if (typeof window.rkVsSet === 'function') window.rkVsSet('answer');
            var hi = document.getElementById('vs-hi');
            if (hi) box.classList.add('vs-hi-off');
          } catch (e2) {}
        }
        return r;
      }
      return prev.apply(this, arguments);
    };
  })();
})();
(function () {
  /* ① 배지 자리 — 확대 버튼 실제 폭 */
  function placeSlotNo() {
    [['cctv-slot1', 'cctv-zoomin'], ['cctv-slot2', 'cctv-zoomin2']].forEach(function (p) {
      var slot = document.getElementById(p[0]);
      var z = document.getElementById(p[1]);
      if (!slot || !z) return;
      var w = z.offsetWidth;
      if (w > 10) slot.style.setProperty('--rk-znw', w + 'px');
    });
  }
  window.rkCctvPlaceSlotNo = placeSlotNo;
  /* ② 탭 줄 더보기 */
  function ensure(box) {
    var more = null, pop = null, i;
    for (i = 0; i < box.children.length; i++) {
      var c = box.children[i];
      if (c.classList.contains('rk-more')) more = c;
      if (c.classList.contains('rk-more-pop')) pop = c;
    }
    if (!more) {
      more = document.createElement('button');
      more.type = 'button';
      more.className = 'rk-more';
      more.setAttribute('aria-haspopup', 'true');
      more.setAttribute('aria-expanded', 'false');
      more.innerHTML = '더보기<i aria-hidden="true">▾</i>';
      box.appendChild(more);
    }
    if (!pop) {
      pop = document.createElement('div');
      pop.className = 'rk-more-pop';
      pop.hidden = true;
      box.appendChild(pop);
    }
    if (!more.__rkBound) {
      more.__rkBound = 1;
      more.addEventListener('click', function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (e0) {}
        var open = pop.hidden;
        pop.hidden = !open;
        more.setAttribute('aria-expanded', open ? 'true' : 'false');
        try { rkCctvFitTabs(box); } catch (e1) {}
        return false;
      });
      document.addEventListener('click', function (ev) {
        if (!box.contains(ev.target)) { pop.hidden = true; more.setAttribute('aria-expanded', 'false'); }
      }, true);
    }
    return { more: more, pop: pop };
  }
  function rkCctvFitTabs(box) {
    box = box || document.getElementById('cctv-tabs');
    if (!box) return;
    var tabs = [], i;
    var sel = box.__rkItem || '.cctv-tab';
    for (i = 0; i < box.children.length; i++) if (box.children[i].matches && box.children[i].matches(sel)) tabs.push(box.children[i]);
    if (!tabs.length) return;
    var refs = ensure(box), more = refs.more, pop = refs.pop;
    more.style.display = 'none';
    var avail = box.clientWidth;
    var total = 0;
    /* 줄어든 폭이 아니라 '글자 그대로의 폭'으로 재야 잘림을 잡아낸다 */
    tabs.forEach(function (t) {
      t.style.removeProperty('display');
      t.style.setProperty('flex', '0 0 auto', 'important');
      t.style.setProperty('max-width', 'none', 'important');
      t.style.setProperty('white-space', 'nowrap');
      total += t.offsetWidth;
    });
    total += 6 * Math.max(0, tabs.length - 1);
    if (total <= avail || avail < 60) {
      pop.hidden = true;
      more.setAttribute('aria-expanded', 'false');
      box.classList.remove('rk-fit');
      tabs.forEach(function (t) {
        t.style.removeProperty('flex');
        t.style.removeProperty('max-width');
        t.style.removeProperty('white-space');
      });
      return;
    }
    /* 넘친다 → 지금 보고 있는 탭만 남기고 나머지는 [더보기] 안으로 */
    var active = tabs.filter(function (t) { return t.classList.contains('on') || t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
    var hidden = [];
    tabs.forEach(function (t) {
      if (t === active) return;
      t.style.setProperty('display', 'none', 'important');
      hidden.push(t);
    });
    more.style.display = '';
    box.classList.add('rk-fit');
    var mw = more.offsetWidth + 6;
    if (active.offsetWidth + mw > avail) active.style.maxWidth = Math.max(64, avail - mw - 4) + 'px';
    pop.innerHTML = '';
    hidden.forEach(function (t) {
      var b = document.createElement('button');
      b.type = 'button';
      var ico = t.querySelector('svg');
      b.innerHTML = (ico ? ico.outerHTML : '') + '<span>' + (t.getAttribute('data-short') || t.textContent.replace(/\d+$/, '').trim()) + '</span>';
      b.addEventListener('click', function (ev) {
        try { ev.preventDefault(); ev.stopPropagation(); } catch (e0) {}
        pop.hidden = true;
        more.setAttribute('aria-expanded', 'false');
        try { t.click(); } catch (e1) {}
        setTimeout(function () { try { rkCctvFitTabs(box); } catch (e2) {} }, 120);
      });
      pop.appendChild(b);
    });
  }
  window.rkCctvFitTabs = rkCctvFitTabs;
  window.rkFitRow = function (box, sel) {
    if (!box) return;
    box.__rkItem = sel || '.cctv-tab';
    try { rkCctvFitTabs(box); } catch (e) {}
  };
  function fitAll() {
    try { placeSlotNo(); } catch (e0) {}
    try { rkCctvFitTabs(); } catch (e1) {}
    try { window.rkFitRow(document.getElementById('cam-modes'), '.cam-mode'); } catch (e1b) {}
  }
  window.addEventListener('resize', fitAll);
  window.addEventListener('orientationchange', function () { setTimeout(fitAll, 220); });
  document.addEventListener('click', function () { setTimeout(fitAll, 90); }, true);
  ['rkCctvOpen', 'rkCctvFull', 'rkCctvFull2', 'rkArchTab', 'rkCctvDuoSet', 'rkCctvFsBack', 'rkCamOpen'].forEach(function (fn) {
    var f = window[fn];
    if (typeof f !== 'function' || f.__rkFitWrap) return;
    var w = function () {
      var r = f.apply(this, arguments);
      setTimeout(fitAll, 60);
      setTimeout(fitAll, 420);
      return r;
    };
    w.__rkFitWrap = 1;
    try { window[fn] = w; } catch (e) {}
  });
  try {
    new MutationObserver(function () { setTimeout(fitAll, 40); })
      .observe(document.getElementById('cctv-player') || document.body,
               { attributes: true, attributeFilter: ['class', 'hidden'] });
  } catch (e2) {}
  setTimeout(fitAll, 900);
  setTimeout(fitAll, 2500);
})();