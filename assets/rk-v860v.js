/*! rk-v860v.js — v860v 「46번 + 47번」 로컬 미리보기 전용 (커밋·푸시·배포 금지)
     46④ 전 보험사·공제조합 긴급출동 번호 — 채팅 직답(rk-v860t.fast 래핑 · worker rk860vInsAsk 와 같은 문구)
     47  홈 대문 «글 |» 입력창 오른쪽 끝 원형 레키(손 흔드는 공식 greet 에셋) + 경광등 CSS 효과 → 탭 = 레키 톡대화 즉시 오픈
         · 빈 글 홈 대문(rko-home-full)에서 상시 표시 · 글자 입력/채팅 전환 시 숨겨 전송 버튼과 겹침 0
     검증용: window.__rk860v = { ver, state(), ins(), openTalk(), INS } */
(function () {
  'use strict';
  if (window.__rk860v) return;
  var V = '860v';
  var H = document.documentElement;
  var T = { clicks: 0, opens: 0, inserts: 0, lastOpen: null, typed: false, ticks: 0, lines: 1, lastVal: null, resizes: 0, lastH: 0, multi: false };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function setH(k, v) { try { if (v == null || v === '') H.removeAttribute(k); else H.setAttribute(k, v); } catch (e) {} }
  function now() { return Date.now(); }

  /* ═════════════════════════════════════════════════════════════════════════
     46④ 보험사·공제조합 긴급출동 번호 — rk-v860s.js RK860S_INS 와 같은 표 (공식 번호)
     ═════════════════════════════════════════════════════════════════════════ */
  var INS = [
    { name: '삼성화재', tel: '1588-5114', keys: ['삼성화재', '삼성화제', '삼성손해', '삼성'] },
    { name: '현대해상', tel: '1588-5656', keys: ['현대해상', '현대손해', '현대'] },
    { name: 'DB손해보험', tel: '1588-0100', keys: ['DB손해보험', 'DB손보', '디비손해', 'DB', '디비'] },
    { name: 'KB손해보험', tel: '1544-0114', keys: ['KB손해보험', 'KB손보', '케이비손해', 'KB'] },
    { name: '메리츠화재', tel: '1566-7711', keys: ['메리츠'] },
    { name: '한화손해보험', tel: '1566-8000', keys: ['한화손해', '한화'] },
    { name: '롯데손해보험', tel: '1588-3344', keys: ['롯데손해', '롯데'] },
    { name: '흥국화재', tel: '1688-1688', keys: ['흥국'] },
    { name: '하나손해보험', tel: '1566-3000', keys: ['하나손해', '하나'] },
    { name: 'AXA손해보험', tel: '1566-1566', keys: ['AXA', '악사'] },
    { name: '캐롯손해보험', tel: '1566-0300', keys: ['캐롯'] },
    { name: 'NH농협손해보험', tel: '1644-9000', keys: ['NH농협', '농협손해', '농협', 'NH'] },
    { name: '카카오페이손해보험', tel: '1600-2323', keys: ['카카오페이', '카카오'] },
    { name: '예별손해보험', tel: '1588-5959', keys: ['예별손해', '예별', 'MG손해', 'MG'] },
    { name: '신한EZ손해보험', tel: '1544-2580', keys: ['신한EZ', '신한이지', '신한'] },
    { name: 'AIG손해보험', tel: '1544-2792', keys: ['AIG', '에이아이지'] },
    { name: '라이나손해보험', tel: '1566-5800', keys: ['라이나'] },
    { name: '서울보증보험', tel: '1670-7000', keys: ['서울보증'] },
    { name: '화물공제조합', tel: '1577-8278', keys: ['화물공제'] },
    { name: '전세버스공제조합', tel: '1588-3080', keys: ['전세버스공제', '전세버스'] },
    { name: '버스공제조합', tel: '1899-6006', keys: ['버스공제'] },
    { name: '법인택시공제조합', tel: '1588-4499', keys: ['법인택시'] },
    { name: '개인택시공제조합', tel: '1899-8034', keys: ['개인택시'] },
    { name: '렌터카공제조합', tel: '1661-7977', keys: ['렌터카'] }
  ];
  var TEL_TAIL = '렉카연대 24시 1599-4984 — 견인·구난이 필요하면 바로 연결해 드려요.';

  function insReply(rows, head) {
    if (rows.length === 1 && !head) {
      return rows[0].name + ' 긴급출동 번호는 ' + rows[0].tel + ' 예요.\n' + TEL_TAIL;
    }
    var lines = [head || '보험사·공제조합 긴급출동 번호예요.'];
    for (var i = 0; i < rows.length; i += 3) {
      var seg = [];
      for (var j = i; j < Math.min(i + 3, rows.length); j++) seg.push(rows[j].name + ' ' + rows[j].tel);
      lines.push('· ' + seg.join(' · '));
    }
    lines.push(TEL_TAIL);
    return lines.join('\n');
  }
  function insFast(text) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!s || s.length > 140) return null;
    var t = s.replace(/^(?:레키야?|렉키야?|렉카야?|레카야?|레끼야?)[,]?\s*/, '').replace(/[?!.,~…。！？]+$/g, '').trim();
    if (!t) return null;
    var flat = t.replace(/\s+/g, '').toLowerCase();
    var hasQ = /(긴급출동|긴급견인|번호|전화|연락처|콜센터)/.test(flat);
    if (!hasQ) return null;
    if (/(견적|가입|청구|보험료|요율|할증|약관|계산서)/.test(flat) && !/긴급출동/.test(flat)) return null;
    var hits = [];
    for (var i = 0; i < INS.length; i++) {
      var e = INS[i], best = 0, bestK = '';
      for (var k = 0; k < e.keys.length; k++) {
        var kk = String(e.keys[k]).toLowerCase();
        if (flat.indexOf(kk) >= 0 && kk.length > best) { best = kk.length; bestK = kk; }
      }
      if (best) hits.push({ e: e, len: best, k: bestK });
    }
    /* '전세버스' 가 있으면 '버스공제조합' 은 같은 말을 잘못 잡은 것 → 제외 */
    if (hits.some(function (x) { return x.e.name === '전세버스공제조합'; })) {
      hits = hits.filter(function (x) { return x.e.name !== '버스공제조합'; });
    }
    var hasIns = /(보험|화재|해상|손해|공제|조합)/.test(flat);
    if (!hits.length && !hasIns) return null;
    var rows;
    if (hits.length) {
      hits.sort(function (a, b) { return b.len - a.len; });
      rows = hits.map(function (x) { return x.e; });
      var head = rows.length === 1 ? '' : '찾으신 보험사·공제조합 긴급출동 번호예요.';
      T.lastIns = { at: now(), q: t, n: rows.length };
      return { intent: 'chat', command: '보험사 긴급출동 번호', reply: insReply(rows, head), run: null };
    }
    T.lastIns = { at: now(), q: t, n: INS.length };
    return { intent: 'chat', command: '보험사 긴급출동 번호', reply: insReply(INS, ''), run: null };
  }
  function wrapFast() {
    try {
      var t = window.__rk860t;
      if (!t || typeof t.fast !== 'function' || t.fast.__rk860vWrap) return false;
      var orig = t.fast;
      var w = function (text) {
        var r = null;
        try { r = orig(text); } catch (e0) {}
        if (r) return r;
        try { return insFast(text); } catch (e1) { return null; }
      };
      w.__rk860vWrap = 1;
      t.fast = w;
      return true;
    } catch (e) { return false; }
  }

  /* ═════════════════════════════════════════════════════════════════════════
     47) 홈 대문 «글 |» 입력창 오른쪽 끝 원형 레키 버튼
     ═════════════════════════════════════════════════════════════════════════ */
  function onHomeFull() { return H.getAttribute('data-rko') === 'home' && H.classList.contains('rko-home-full'); }
  function openTalk() {
    T.clicks++;
    var done = false, via = '';
    try {
      if (window.__rk843 && typeof window.__rk843.homeToTalk === 'function') { done = !!window.__rk843.homeToTalk('rekki'); via = 'rk843'; }
    } catch (e0) {}
    if (!done) {
      try {
        if (window.__rk816o && typeof window.__rk816o.openChat === 'function') { window.__rk816o.openChat(); done = true; via = 'rk816o'; }
        H.classList.add('rko-hometalk');
      } catch (e1) {}
    }
    if (!done) { via = 'fallback'; }
    T.opens++; T.lastOpen = { at: now(), via: via, done: done };
    return done;
  }
  function ensureRekki() {
    if (id('rk860vRekki')) return id('rk860vRekki');
    var tw = id('typeWrap'); if (!tw) return null;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'rk860vRekki';
    b.setAttribute('aria-label', '레키 톡대화 — 레키와 대화 바로 열기');
    b.setAttribute('title', '레키 톡대화');
    b.innerHTML = '<span class="rk860v-rk-img" aria-hidden="true"><img src="assets/rekki-mascot/rekki_hair_official.webp?v=860v" alt="" draggable="false"></span>'
      + '<span class="rk860v-beacon" aria-hidden="true"></span><span class="rk860v-spark" aria-hidden="true"></span>';
    b.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      openTalk();
    });
    /* #textInput 바로 뒤에 넣어 입력칸 오른쪽 끝 원형 자리에 절대 배치 */
    var ti = id('textInput');
    if (ti && ti.parentNode === tw && ti.nextSibling) tw.insertBefore(b, ti.nextSibling);
    else tw.appendChild(b);
    T.inserts++;
    return b;
  }
  /* ═════════════════════════════════════════════════════════════════════════
     47 보완 — 채팅 입력창 <textarea> 여러 줄 자동 확장 (1줄 → 최대 5줄, 그 이상 내부 스크롤)
       · 데스크톱 PC(hover:hover + pointer:fine) Enter = 전송 · Shift+Enter = 줄바꿈
       · 터치폰(↵ 줄바꿈) Enter = 줄바꿈 · 전송은 우측 파란 ↑ 버튼
     ═════════════════════════════════════════════════════════════════════════ */
  function enterSends() {
    /* 데스크톱 PC = Enter 전송 / 터치폰(pointer: coarse · hover: none) = Enter 는 줄바꿈(전송은 ↑ 버튼) */
    try {
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return false;
      if (window.matchMedia && window.matchMedia('(hover: none)').matches) return false;
      return true;
    } catch (e) { return true; }
  }
  function resizeInput() {
    var ti = id('textInput');
    if (!ti || ti.tagName !== 'TEXTAREA') return;
    var cs = getComputedStyle(ti);
    var lh = parseFloat(cs.lineHeight) || 22;
    var pt = parseFloat(cs.paddingTop) || 0, pb = parseFloat(cs.paddingBottom) || 0;
    var bt = parseFloat(cs.borderTopWidth) || 0, bb = parseFloat(cs.borderBottomWidth) || 0;
    var minH = parseFloat(cs.minHeight) || 40;
    var maxLines = 5;
    var maxH = Math.round(lh * maxLines + pt + pb + bt + bb);
    ti.style.setProperty('height', 'auto', 'important');
    var sh = ti.scrollHeight;                         /* padding 포함·border 제외 */
    var fullH = sh + bt + bb;
    var h = Math.max(minH, Math.min(fullH, maxH));
    ti.style.setProperty('height', h + 'px', 'important');
    var scroll = fullH > maxH + 0.5;
    ti.style.setProperty('overflow-y', scroll ? 'auto' : 'hidden', 'important');
    var contentH = Math.max(0, sh - pt - pb);
    var lines = Math.max(1, Math.round(contentH / lh));
    T.lines = lines; T.lastH = Math.round(h); T.resizes++;
    var multi = lines > 1;
    if (multi !== T.multi || H.getAttribute('data-rk860v-multi') == null) {
      T.multi = multi;
      setH('data-rk860v-multi', multi ? '1' : '');
    }
    setH('data-rk860v-scroll', scroll ? '1' : '');
  }
  function syncTyped() {
    var ti = id('textInput');
    var v = ti ? String(ti.value || '').trim() : '';
    var raw = ti ? String(ti.value || '') : '';
    if (raw !== T.lastVal) { T.lastVal = raw; try { resizeInput(); } catch (eRs) {} }
    var typed = v.length > 0;
    if (typed !== T.typed || H.getAttribute('data-rk860v-typed') == null) {
      T.typed = typed;
      setH('data-rk860v-typed', typed ? '1' : '0');
    }
    var b = id('rk860vRekki');
    if (b) {
      var hide = typed || !onHomeFull();
      if (b.hidden !== hide) b.hidden = hide;
    }
  }
  function tick() {
    T.ticks++;
    try { ensureRekki(); } catch (e0) {}
    try { syncTyped(); } catch (e1) {}
    try { if (!wrapFast()) { /* rk-v860t 가 늦게 로드되면 다음 tick 에서 */ } } catch (e2) {}
  }

  function init() {
    setH('data-rk860v', V);
    setH('data-rk860v-typed', '0');
    try { wrapFast(); } catch (e0) {}
    try { ensureRekki(); } catch (e1) {}
    try { syncTyped(); } catch (e2) {}
    try {
      var ti = id('textInput');
      if (ti && !ti.__rk860vIn) {
        ti.__rk860vIn = 1;
        ['input', 'change', 'keyup', 'compositionend'].forEach(function (ev) {
          try { ti.addEventListener(ev, function () { try { resizeInput(); } catch (eR0) {} syncTyped(); }, true); } catch (e3) {}
        });
      }
    } catch (e4) {}
    try { if (!window.__rk860vRz) { window.__rk860vRz = 1; window.addEventListener('resize', function () { try { resizeInput(); } catch (eRw) {} }); } } catch (e5w) {}
    try {
      var tw = id('typeWrap');
      if (tw && typeof MutationObserver !== 'undefined' && !tw.__rk860vMO) {
        tw.__rk860vMO = new MutationObserver(function () { try { ensureRekki(); } catch (e5) {} });
        tw.__rk860vMO.observe(tw, { childList: true });
      }
    } catch (e6) {}
    try { setInterval(tick, 140); } catch (e7) {}
    try { setTimeout(tick, 60); } catch (e8) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk860v = {
    ver: V, INS: INS, ins: insFast, openTalk: openTalk, tick: tick, enterSends: enterSends, resizeInput: resizeInput,
    state: function () {
      var b = id('rk860vRekki'), ti = id('textInput'), tw = id('typeWrap');
      var img = b ? b.querySelector('img') : null;
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; };
      var cs = null;
      try { cs = b ? getComputedStyle(b) : null; } catch (e0) {}
      var beh = b ? b.querySelector('.rk860v-beacon') : null;
      return {
        ver: V, ticks: T.ticks, inserts: T.inserts, clicks: T.clicks, opens: T.opens, lastOpen: T.lastOpen,
        attr: H.getAttribute('data-rk860v') || '', typed: H.getAttribute('data-rk860v-typed') || '',
        home: H.getAttribute('data-rko') || '', homeFull: H.classList.contains('rko-home-full'),
        btn: !!b, btnHidden: b ? !!b.hidden : null, btnDisp: cs ? cs.display : null, btnRect: R(b), wrapRect: R(tw), inputRect: R(ti),
        imgSrc: img ? img.getAttribute('src') : null, imgLoaded: img ? (img.complete && img.naturalWidth > 0) : null,
        imgNatural: img ? (img.naturalWidth + 'x' + img.naturalHeight) : null,
        beaconAnim: beh ? getComputedStyle(beh).animationName : null,
        afterAnim: (cs && cs.animationName) ? cs.animationName : null,
        reducedMotion: (function () { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e1) { return null; } })(),
        lastIns: T.lastIns || null,
        tagName: ti ? ti.tagName : null, rows: ti ? ti.getAttribute('rows') : null, enterkeyhint: ti ? ti.getAttribute('enterkeyhint') : null,
        lines: T.lines, inputH: T.lastH, resizes: T.resizes, multi: T.multi, multiAttr: H.getAttribute('data-rk860v-multi') || '',
        scrollAttr: H.getAttribute('data-rk860v-scroll') || '', enterKeySends: enterSends(),
        inputTextH: ti ? Math.round(ti.getBoundingClientRect().height) : null
      };
    }
  };
})();
