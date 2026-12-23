/* ══════════════════════════════════════════════════════════════════════════════
   v816y — 44차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시·배포 금지)
     ① «말로 다 한다» 상단 자막(#rk816sSub) — 연한 반투명 유리 박스(rk-v816y.css)
     ② 의미별 자동 줄바꿈 포맷터 — «·» «—» 문장 끝(. ! ?) 항목 머리말(비용:/구간:/거리:/할증:/참고:) 마다
        항목을 딱딱 아래 줄(블록)로 분리 렌더링 («견인·구난» 합성어·«3.5톤»·«12. 23» 날짜는 안 쪼갬)
     ③ 레키 원형 톡마이크 겹침 0 — 유리 박스 max-height 를 «레키» 원 위까지로 실측 제한
     ④ 내부 부드러운 터치 스크롤 + 넘칠 때만 하단 페이드·«↓ 더 보기» 힌트
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816y) return;
  var V = '816y';
  var $ = function (s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } };
  var id = function (x) { try { return document.getElementById(x); } catch (e) { return null; } };
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  var Y = { attached: false, lines: 0, maxh: 0, inner: 0, more: false, overflow: false, gap: 14, renders: 0, layouts: 0, scheds: 0, obs: 0 };

  /* ══ ② 의미별 자동 줄바꿈 포맷터 ═══════════════════════════════════════════════ */

  /* 항목 머리말(«비용:» «구간:» «거리:» «할증:» «참고:» …)이 문장 가운데 이어 붙을 때 그 앞에서 새 줄로 */
  function labelSplit(sen) {
    var out = [], start = 0, seen = false, m;
    var re = /([가-힣]{1,6}:)(?=\s)/g;
    while ((m = re.exec(sen))) {
      var idx = m.index;
      var before = sen.slice(start, idx).trim();
      /* 첫 머리말은 «견인·구난 비용:» «3.5톤 윙바디 비용:»처럼 수식어와 한 묶음으로 둔다.
         앞말이 충분히 길거나(10자+) 이미 머리말을 지난 뒤(6자+)면 그 앞에서 새 줄. */
      if (idx > start && (before.length >= 10 || (seen && before.length >= 6))) {
        out.push(before);
        start = idx;
      }
      seen = true;
    }
    var tail = sen.slice(start).trim();
    if (tail) out.push(tail);
    return out;
  }

  function trimLine(s) {
    return String(s || '').replace(/^[\s·•—–]+/, '').replace(/[\s·•—–]+$/, '').trim();
  }

  function splitLines(raw) {
    var s = String(raw == null ? '' : raw).replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim();
    if (!s) return [];
    var lines = [];
    s.split(/\n+/).forEach(function (para) {
      para = para.trim();
      if (!para) return;
      /* «·» «—» «–» 구분자(앞뒤 공백이 있는 «·»만 — «견인·구난» 합성어는 보존) */
      var parts = para.split(/\s+[·•]\s+|\s+[—–]\s+/);
      parts.forEach(function (q) {
        q = q.trim();
        if (!q) return;
        /* 문장 끝(. ! ?) + 공백 → 다음 문장은 새 줄 (단 «12. 23» 날짜·숫자 뒤는 보존) */
        var sents = [], cur = '';
        for (var i = 0; i < q.length; i++) {
          var ch = q.charAt(i);
          cur += ch;
          if (ch === '.' || ch === '!' || ch === '?') {
            var n1 = q.charAt(i + 1), n2 = q.charAt(i + 2);
            if (n1 === ' ' && n2 && !/[0-9]/.test(n2) && !/[.!?]/.test(n2)) {
              sents.push(cur.trim()); cur = ''; i++;
            }
          }
        }
        if (cur.trim()) sents.push(cur.trim());
        sents.forEach(function (sen) {
          labelSplit(sen).forEach(function (ln) {
            ln = trimLine(ln);
            if (ln) lines.push(ln);
          });
        });
      });
    });
    return lines;
  }

  /* 한 줄 노드 — 문장이 «견인·구난 비용:» 같은 머리말로 시작하면 머리말만 살짝 밝게 */
  function lineNode(text) {
    var sp = document.createElement('span');
    sp.className = 'rk816y-ln';
    var m = /^([^\d:]{1,18}:)\s+(.+)$/.exec(text);
    if (m) {
      var b = document.createElement('b');
      b.className = 'rk816y-k';
      b.textContent = m[1] + ' ';
      sp.appendChild(b);
      sp.appendChild(document.createTextNode(m[2]));
    } else {
      sp.textContent = text;
    }
    return sp;
  }

  function render(el, raw) {
    if (!el) return 0;
    var txt = String(raw == null ? '' : raw);
    var lines = splitLines(txt);
    try {
      while (el.firstChild) el.removeChild(el.firstChild);
      var frag = document.createDocumentFragment();
      for (var i = 0; i < lines.length; i++) frag.appendChild(lineNode(lines[i]));
      el.appendChild(frag);
      el.setAttribute('data-rk816y-raw', txt);
      el.setAttribute('data-rk816y-out', el.textContent || '');
      el.setAttribute('data-rk816y-lines', String(lines.length));
    } catch (e) { return 0; }
    Y.lines = lines.length;
    Y.renders++;
    return lines.length;
  }

  /* ══ ③ 레키 원 위까지 안전 제한 · ④ 넘침 힌트 ═══════════════════════════════════ */
  /* classList.remove/add 는 이미 같은 값이어도 속성 변경 이벤트를 쏘므로 «실제로 다를 때만» 바꾼다
     (sub 의 class 를 지켜보는 옵저버 → scheduleLayout → layout → updateMore 무한 루프 차단) */
  function setCls(el, name, on) {
    if (!el) return;
    var has = el.classList.contains(name);
    if (on && !has) el.classList.add(name);
    else if (!on && has) el.classList.remove(name);
  }
  function updateMore() {
    var sub = id('rk816sSub'), sc = id('rk816yScroll');
    if (!sub || !sc) return;
    var overflow = sc.scrollHeight > sc.clientHeight + 2;
    var atBottom = (sc.scrollTop + sc.clientHeight) >= (sc.scrollHeight - 4);
    var more = overflow && !atBottom;
    setCls(sub, 'rk816y-overflow', overflow);
    setCls(sub, 'rk816y-more', more);
    Y.overflow = overflow; Y.more = more;
  }

  function layout() {
    Y.layouts++;
    var sub = id('rk816sSub'), mic = id('rk816uMic'), sc = id('rk816yScroll');
    if (!sub || !sc) return;
    if (sub.hidden) { setCls(sub, 'rk816y-more', false); setCls(sub, 'rk816y-overflow', false); Y.more = false; Y.overflow = false; return; }
    var sr = sub.getBoundingClientRect();
    if (!sr.width && !sr.height) return;
    var mr = mic ? mic.getBoundingClientRect() : null;
    var maxh;
    if (mr && mr.height > 0 && mr.top > sr.top + 48) {
      maxh = Math.floor(mr.top - sr.top - Y.gap);          /* «레키» 원 위 14px 여유 — 겹침 0 */
    } else {
      maxh = Math.floor(window.innerHeight * 0.5 - 96);
    }
    if (!(maxh > 96)) maxh = 96;
    sub.style.setProperty('--rk816y-maxh', maxh + 'px');
    var cs = window.getComputedStyle(sub);
    var chrome = (parseFloat(cs.paddingTop) || 0) + (parseFloat(cs.paddingBottom) || 0)
      + (parseFloat(cs.borderTopWidth) || 0) + (parseFloat(cs.borderBottomWidth) || 0);
    var inner = Math.max(60, maxh - chrome);
    sc.style.maxHeight = inner + 'px';
    Y.maxh = maxh; Y.inner = inner;
    updateMore();
    return { maxh: maxh, inner: inner };
  }

  function scheduleLayout() {
    Y.scheds++;
    try {
      window.requestAnimationFrame(function () {
        layout();
        window.requestAnimationFrame(layout);
      });
    } catch (e) { layout(); }
  }

  /* ══ 텍스트 관찰 — rk816s 가 textContent 로 넣은 자막을 의미별 줄로 다시 그린다 ══════ */
  function watchText(el) {
    if (!el || el.__rk816yW) return;
    el.__rk816yW = 1;
    try {
      var mo = new MutationObserver(function () {
        Y.obs++;
        var cur = el.textContent || '';
        if (cur === (el.getAttribute('data-rk816y-out') || '')) return;   /* 이미 우리가 그린 줄들 */
        render(el, cur);
        var sc = id('rk816yScroll'); if (sc) { try { sc.scrollTop = 0; } catch (e0) {} }
        scheduleLayout();
      });
      mo.observe(el, { childList: true, characterData: true, subtree: true });
    } catch (e1) {}
    /* 이미 들어 있던 글도 바로 정리 */
    var first = el.textContent || '';
    if (first && first !== (el.getAttribute('data-rk816y-out') || '')) render(el, first);
  }

  function attach() {
    var sub = id('rk816sSub');
    if (!sub) return false;
    var U = id('rk816sSubU'), A = id('rk816sSubA');
    if (!U || !A) return false;
    if (!id('rk816yScroll')) {
      var sc = document.createElement('div');
      sc.className = 'rk816y-scroll'; sc.id = 'rk816yScroll';
      sub.appendChild(sc);
      sc.appendChild(U); sc.appendChild(A);
      var fade = document.createElement('div'); fade.className = 'rk816y-fade'; fade.id = 'rk816yFade';
      fade.setAttribute('aria-hidden', 'true');
      var down = document.createElement('span'); down.className = 'rk816y-down'; down.id = 'rk816yDown';
      down.setAttribute('aria-hidden', 'true'); down.textContent = '↓ 더 보기';
      sub.appendChild(fade); sub.appendChild(down);
      try { sc.addEventListener('scroll', updateMore, { passive: true }); } catch (e0) {}
      try {
        var smo = new MutationObserver(function () { scheduleLayout(); });
        smo.observe(sub, { attributes: true, attributeFilter: ['hidden', 'class'] });
      } catch (e1) {}
    }
    watchText(id('rk816sSubATx'));
    watchText(id('rk816sSubUTx'));
    Y.attached = true;
    scheduleLayout();
    return true;
  }

  /* ══ ② 공지사항 TV — 빈 상태 카드(긴급공지·기상·특보 없음)면 큰 빈 유리 패널을 내용만큼만 ══ */
  function tvMark() {
    var p = id('tvPanel');
    if (!p) return;
    var empty = !!p.querySelector('.tv-empty-card, .tv-empty');
    setCls(p, 'rk816y-tv-empty', empty);
  }
  function hookTv() {
    var p = id('tvPanel');
    if (!p || p.__rk816yTv) return;
    p.__rk816yTv = 1;
    try { new MutationObserver(function () { tvMark(); }).observe(p, { childList: true, subtree: true }); } catch (e0) {}
    tvMark();
  }

  var tries = 0;
  function boot() {
    try { hookTv(); } catch (e0) {}
    if (attach()) return;
    if (tries++ < 240) setTimeout(boot, 400);
  }
  setInterval(function () { try { hookTv(); } catch (e0) {} }, 1500);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  window.addEventListener('resize', function () { scheduleLayout(); });

  window.__rk816y = {
    version: V,
    format: splitLines,
    render: render,
    layout: layout,
    updateMore: updateMore,
    state: function () {
      var sub = id('rk816sSub'), sc = id('rk816yScroll'), A = id('rk816sSubATx');
      return {
        attached: Y.attached, lines: Y.lines, renders: Y.renders, maxh: Y.maxh, inner: Y.inner, layouts: Y.layouts, scheds: Y.scheds, obs: Y.obs,
        tvEmpty: (function () { var p = id('tvPanel'); return p ? p.classList.contains('rk816y-tv-empty') : null; })(),
        more: Y.more, overflow: Y.overflow,
        aiLines: A ? A.querySelectorAll('.rk816y-ln').length : 0,
        scrollTop: sc ? Math.round(sc.scrollTop) : 0,
        scrollHeight: sc ? sc.scrollHeight : 0, clientHeight: sc ? sc.clientHeight : 0,
        at: now()
      };
    }
  };
})();
