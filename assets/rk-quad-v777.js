/* ══════════════════════════════════════════════════════════════════════════
   v777 (사장님 지시 2026-12-17) — «화면은 꽉 차게 · 조작은 유리 안쪽 · 메뉴는 아래 막대바»
   나머지 4대 화면을 한 규칙으로 맞춘다.

     ① 만능 카메라 — 뷰파인더가 화면을 꽉 채우고, 촬영·플래시·전후면·타임마크는
        화면 안쪽 반투명 유리 단추. 촬영 모드는 맨 아래 가로 막대바에서 바로 전환
        (만능 판독 · 사고판독 · 부품/고장코드 · 사업자등록증 · 생활만능 · 타임스탬프 · 번역 카메라)
     ② 문서 4종 세트 — 같은 막대바에서 만능 판독 → 표준요금계산서 → 견인·구난 동의서
        → 청구·세금계산서(사업자등록증 OCR)가 원터치로 이어진다.
     ③ 레키 노래방 — 무대(유튜브 MR·가사·레키)가 화면을 꽉 채우고, 마이크 게인·에코·반주는
        무대 안쪽 오른쪽 세로 유리 막대. 효과음은 무대 안쪽 유리 칩.
        장르 칩·곡 검색은 맨 아래 가로 막대바(키보드가 떠도 가리지 않게 위로 올라간다).
     ④ 5개국어 양방향 통역 — 한국어/외국어 대화 칸을 크게, 언어 선택은 맨 아래 고정 가로
        막대바, 카메라 번역·듣기·위치 전송·현장말은 화면 안쪽 투명 칩.
     ⑤ 4채널 멀티뷰 — 칸 밖 흰 머리줄·여백을 걷어내고 4등분 칸을 넓게, 머리줄은 칸 안쪽
        유리 바로, 칸 모서리에 확대·교체·닫기 유리 단추. 영상은 잘림 없이 칸을 채운다.
   이모지 금지 — 그림문자 대신 SVG 와 도형만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkQuad777) return;
  window.__rkQuad777 = 1;

  function $(id) { return document.getElementById(id); }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function el(tag, cls, html) {
    var d = document.createElement(tag);
    if (cls) d.className = cls;
    if (html != null) d.innerHTML = html;
    return d;
  }
  function toast(t) { try { if (window.setToast) window.setToast(t); } catch (e) {} }
  function ico(id, n) {
    return '<svg class="rkq-ico" width="' + (n || 14) + '" height="' + (n || 14) + '" aria-hidden="true" focusable="false"><use href="#' + id + '"/></svg>';
  }
  function vis(node) {
    if (!node || node.hidden) return false;
    var cs = getComputedStyle(node);
    if (cs.display === 'none' || cs.visibility === 'hidden') return false;
    var r = node.getBoundingClientRect();
    return r.width > 4 && r.height > 4;
  }
  /* 화면이 바뀌면 한 번만 손보게 — 0.4초마다 「보임/꺼짐 · class · 배치」 서명만 비교한다.
     (MutationObserver 는 앱 자체가 같은 값을 다시 쓰는 경우에도 계속 불려
      화면이 멈출 수 있어 쓰지 않는다) */
  var TICK = [];
  function watch(node, fn) {
    if (!node || node.__rkqWatch) return;
    var sig = null;
    var calc = function () {
      var s = (node.hidden ? 'h' : '-') + '|' + (node.className || '') + '|' + (node.getAttribute('data-rklay') || '');
      if (s === sig) return;
      sig = s;
      try { fn(); } catch (e) {}
    };
    node.__rkqWatch = calc;
    TICK.push(calc);
    calc();
  }
  function startWatch() {
    if (startWatch.on) return;
    startWatch.on = 1;
    setInterval(function () {
      /* 노래방(#rkyo)·4채널(#rk-vs)은 처음 열 때 만들어지므로 그때마다 새로 붙인다 */
      watch($('cam-sheet'), camInit);
      watch($('rkyo'), kInit);
      watch($('tr-sheet'), trInit);
      watch($('rk-vs'), ch4Init);
      for (var i = 0; i < TICK.length; i++) { try { TICK[i](); } catch (e) {} }
    }, 400);
  }

  /* ══════════════════════════════════════════════════════════════════════
     ① 만능 카메라 — 아래 가로 막대바 + 문서 4종 세트
     ══════════════════════════════════════════════════════════════════════ */
  var CAM_MODES = [
    { k: '', t: '만능 판독', s: '무엇이든', i: 'i-sparkle' },
    { k: 'accident', t: '사고판독', s: '사고차·렉카', i: 'i-car' },
    { k: 'object', t: '부품·고장코드', s: '계기판·부품', i: 'i-shop' },
    { k: 'doc', t: '사업자등록증', s: '서류·등록증', i: 'i-doc' },
    { k: 'life', t: '생활만능', s: '명함·영수증', i: 'i-book' },
    { k: 'wm', t: '타임스탬프', s: '날짜·위치 새김', i: 'i-clock' },
    { k: 'trans', t: '번역 카메라', s: '간판·메뉴판', i: 'i-globe' }
  ];
  /* 만능 판독 → 거리계산 지도 → 표준요금계산서 → 견인·구난 동의서 → 청구·세금계산서(사업자등록증 OCR)
     사장님 확정 순서 그대로 — 막대바에서 한 번씩만 누르면 그 문서가 바로 열린다. */
  var DOC_SET = [
    { k: 'dist', n: '1', t: '거리계산 지도', i: 'i-pin' },
    { k: 'calc', n: '2', t: '표준요금계산서', i: 'i-doc' },
    { k: 'consent', n: '3', t: '견인·구난 동의서', i: 'i-pen' },
    { k: 'tax', n: '4', t: '청구·세금계산서', i: 'i-money' },
    { k: 'ocr', n: '', t: '사업자등록증 OCR', i: 'i-camera' }
  ];

  function camBar() {
    var bar = $('rkq-cam-bar');
    if (bar) return bar;
    var sheet = $('cam-sheet');
    if (!sheet) return null;
    bar = el('div', 'rkq-cambar');
    bar.id = 'rkq-cam-bar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', '촬영 모드와 서류 4종 세트 — 좌우로 밀어 고르세요');
    var h = '<div class="rkq-cb-row" role="group" aria-label="촬영 모드">';
    for (var i = 0; i < CAM_MODES.length; i++) {
      var m = CAM_MODES[i];
      h += '<button type="button" class="rkq-chip' + (m.k === '' ? ' on' : '') + '" data-rkqcam="' + m.k + '" aria-pressed="' + (m.k === '' ? 'true' : 'false') + '">'
        + ico(m.i, 13) + '<b>' + m.t + '</b><i>' + m.s + '</i></button>';
    }
    h += '</div><div class="rkq-cb-sep" aria-hidden="true"></div><div class="rkq-cb-row docset" role="group" aria-label="서류·요금 세트 — 만능 판독에서 거리계산 지도 → 표준요금계산서 → 견인·구난 동의서 → 청구·세금계산서 순서로 이어집니다">'
      + '<span class="rkq-cb-lb">서류·요금<br>4단계</span>';
    for (var j = 0; j < DOC_SET.length; j++) {
      var d = DOC_SET[j];
      h += '<button type="button" class="rkq-chip doc' + (d.n ? '' : ' mini') + '" data-rkqdoc="' + d.k + '">' + ico(d.i, 12)
        + '<b>' + (d.n ? '<em>' + d.n + '</em>' : '') + d.t + '</b></button>';
    }
    h += '</div>';
    bar.innerHTML = h;
    sheet.appendChild(bar);
    bar.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-rkqcam],[data-rkqdoc]') : null;
      if (!b) return;
      ev.preventDefault();
      ev.stopPropagation();
      var mk = b.getAttribute('data-rkqcam');
      if (mk !== null) { camPick(mk); return; }
      camDoc(b.getAttribute('data-rkqdoc'));
    });
    return bar;
  }

  function camSync() {
    var bar = $('rkq-cam-bar');
    if (!bar) return;
    var on = '';
    var cur = q('#cam-modes .cam-mode.on');
    if (cur) on = cur.getAttribute('data-p') || '';
    var wmOn = !!(q('#cam-wm-btn') && q('#cam-wm-btn').classList.contains('on'));
    qa('[data-rkqcam]', bar).forEach(function (b) {
      var k = b.getAttribute('data-rkqcam');
      var active = (k === 'wm') ? wmOn : (k === on && k !== 'wm');
      b.classList.toggle('on', active);
      b.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
  }

  function camPick(k) {
    try {
      if (k === 'wm') { if (typeof window.wmToggle === 'function') window.wmToggle(); camSync(); return; }
      if (k === 'life') {
        if (typeof window.rkLifeOpen === 'function') { window.rkLifeOpen({}); toast('생활만능 — 명함·영수증·간판·안내문을 찍어 바로 쓰세요.'); }
        return;
      }
      if (typeof window.rkCamSetPurpose === 'function') window.rkCamSetPurpose(k);
      camSync();
    } catch (e) {}
  }

  function camDoc(k) {
    var close = function () { try { if (typeof window.rkCamClose === 'function') window.rkCamClose(); } catch (e) {} };
    if (k === 'dist') {
      /* 견인차 거리계산 지도 — 요금계산기 안의 「견인거리 산정」 칸을 바로 펼쳐 놓는다 */
      close();
      setTimeout(function () {
        try { if (typeof window.openCalculator === 'function') window.openCalculator(0); } catch (e) {}
        setTimeout(function () {
          try {
            var box = document.getElementById('calc-dist-box');
            if (box) {
              box.open = true;
              var host = document.getElementById('fv-body') || box.parentNode;
              try { box.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e1) { try { box.scrollIntoView(); } catch (e2) {} }
              if (host && host.scrollTop !== undefined) { try { host.scrollTop = Math.max(0, box.offsetTop - host.offsetTop - 6); } catch (e3) {} }
            }
            var to = document.getElementById('cd-to');
            if (to) to.focus();
          } catch (e4) {}
        }, 620);
      }, 160);
      return;
    }
    if (k === 'calc') {
      close();
      setTimeout(function () { try { if (typeof window.openCalculator === 'function') window.openCalculator(0); } catch (e) {} }, 160);
      return;
    }
    if (k === 'consent') {
      close();
      setTimeout(function () { try { if (typeof window.openConsent === 'function') window.openConsent(); } catch (e) {} }, 160);
      return;
    }
    if (k === 'tax') {
      close();
      setTimeout(function () { try { if (typeof window.rkTaxOpen === 'function') window.rkTaxOpen(null); } catch (e) {} }, 160);
      return;
    }
    if (k === 'ocr') {
      close();
      setTimeout(function () { try { if (typeof window.rkDocScan === 'function') window.rkDocScan('doc'); } catch (e) {} }, 160);
    }
  }

  function camInit() {
    var sheet = $('cam-sheet');
    if (!sheet) return;
    if (vis(sheet)) {
      sheet.classList.add('rkq');
      camBar();
      camSync();
    } else {
      sheet.classList.remove('rkq');
    }
  }
  watch($('cam-sheet'), camInit);
  /* 용도 칩을 눌러도 막대바 표시가 따라오게 */
  document.addEventListener('click', function (ev) {
    if (!ev.target || !ev.target.closest) return;
    if (ev.target.closest('#cam-modes .cam-mode') || ev.target.closest('#cam-wm-btn')) setTimeout(camSync, 60);
  }, true);

  /* ══════════════════════════════════════════════════════════════════════
     ② 레키 노래방 — 무대 꽉 차게 · 오른쪽 세로 유리 막대 · 아래 가로 막대바
     ══════════════════════════════════════════════════════════════════════ */
  var KBAR_DEF = [
    { id: 'mic', t: '마이크 게인', src: 'rkk-mic-vol', min: 20, max: 200, step: 10, fmt: function (v) { return v + '%'; } },
    { id: 'mr', t: '반주', src: 'rkk-mr-vol', min: 0, max: 100, step: 5, fmt: function (v) { return v + '%'; } },
    { id: 'echo', t: '에코', src: 'rkk-echo-range', min: 0, max: 3, step: 1, fmt: function (v) { return ['끄기', '약', '중', '강'][v] || ''; } }
  ];

  function kBar() {
    var bar = $('rkq-kbar');
    if (bar) return bar;
    var stage = q('#rkyo .rkyo-stage');
    if (!stage) return null;
    bar = el('div', 'rkq-kbar');
    bar.id = 'rkq-kbar';
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', '무대 오른쪽 — 마이크 게인 · 반주 · 에코를 위아래로 끌어 조절');
    var h = '';
    for (var i = 0; i < KBAR_DEF.length; i++) {
      var d = KBAR_DEF[i];
      h += '<div class="rkq-vwrap" data-vk="' + d.id + '">'
        + '<b class="rkq-vnow" data-vnow="' + d.id + '">–</b>'
        + '<div class="rkq-vtrack" role="slider" tabindex="0" aria-label="' + d.t + '" aria-valuemin="' + d.min + '" aria-valuemax="' + d.max + '">'
        + '<i class="rkq-vfill" data-vfill="' + d.id + '"></i><span class="rkq-vknob" data-vknob="' + d.id + '"></span></div>'
        + '<span class="rkq-vlb">' + d.t + '</span></div>';
    }
    bar.innerHTML = h;
    stage.appendChild(bar);
    bindBarDrag(bar);
    return bar;
  }

  function kbSrc(id) {
    var d = null;
    for (var i = 0; i < KBAR_DEF.length; i++) if (KBAR_DEF[i].id === id) d = KBAR_DEF[i];
    return d ? $(d.src) : null;
  }

  function kbPaint() {
    var bar = $('rkq-kbar');
    if (!bar) return;
    for (var i = 0; i < KBAR_DEF.length; i++) {
      var d = KBAR_DEF[i];
      var inp = $(d.src);
      var wrap = q('[data-vk="' + d.id + '"]', bar);
      if (!inp || !wrap) continue;
      var v = Number(inp.value || 0);
      var pct = Math.max(0, Math.min(100, ((v - d.min) / Math.max(1, d.max - d.min)) * 100));
      var fill = q('[data-vfill="' + d.id + '"]', bar);
      var knob = q('[data-vknob="' + d.id + '"]', bar);
      var now = q('[data-vnow="' + d.id + '"]', bar);
      var track = q('.rkq-vtrack', wrap);
      if (fill) fill.style.height = pct + '%';
      if (knob) knob.style.bottom = 'calc(' + pct + '% - 7px)';
      if (now) now.textContent = d.fmt(v);
      if (track) {
        track.setAttribute('aria-valuenow', String(v));
        track.setAttribute('aria-valuetext', d.fmt(v));
      }
    }
  }

  function bindBarDrag(bar) {
    var drag = null;
    function setFrom(ev, wrap) {
      var d = null;
      var k = wrap.getAttribute('data-vk');
      for (var i = 0; i < KBAR_DEF.length; i++) if (KBAR_DEF[i].id === k) d = KBAR_DEF[i];
      if (!d) return;
      var inp = $(d.src);
      var track = q('.rkq-vtrack', wrap);
      if (!inp || !track) return;
      var r = track.getBoundingClientRect();
      var p = 1 - (ev.clientY - r.top) / Math.max(1, r.height);
      p = Math.max(0, Math.min(1, p));
      var step = d.step || 1;
      var raw = d.min + p * (d.max - d.min);
      var v = Math.round(raw / step) * step;
      v = Math.max(d.min, Math.min(d.max, v));
      if (String(inp.value) !== String(v)) {
        inp.value = String(v);
        try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
        try { inp.dispatchEvent(new Event('change', { bubbles: true })); } catch (e2) {}
      }
      kbPaint();
    }
    bar.addEventListener('pointerdown', function (ev) {
      var wrap = ev.target && ev.target.closest ? ev.target.closest('.rkq-vwrap') : null;
      if (!wrap) return;
      ev.preventDefault();
      ev.stopPropagation();
      drag = wrap;
      try { wrap.setPointerCapture(ev.pointerId); } catch (e) {}
      setFrom(ev, wrap);
    });
    bar.addEventListener('pointermove', function (ev) {
      if (!drag) return;
      ev.preventDefault();
      setFrom(ev, drag);
    });
    var end = function () { drag = null; };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
    bar.addEventListener('keydown', function (ev) {
      var wrap = ev.target && ev.target.closest ? ev.target.closest('.rkq-vwrap') : null;
      if (!wrap) return;
      var k = wrap.getAttribute('data-vk');
      var d = null;
      for (var i = 0; i < KBAR_DEF.length; i++) if (KBAR_DEF[i].id === k) d = KBAR_DEF[i];
      if (!d) return;
      var inp = $(d.src);
      if (!inp) return;
      var sv = Number(inp.value || 0);
      if (ev.key === 'ArrowUp' || ev.key === 'ArrowRight') sv += d.step;
      else if (ev.key === 'ArrowDown' || ev.key === 'ArrowLeft') sv -= d.step;
      else return;
      ev.preventDefault();
      sv = Math.max(d.min, Math.min(d.max, sv));
      inp.value = String(sv);
      try { inp.dispatchEvent(new Event('input', { bubbles: true })); } catch (e) {}
      kbPaint();
    });
    ['input', 'change'].forEach(function (evn) {
      document.addEventListener(evn, function (ev) {
        var id = ev.target && ev.target.id;
        if (id === 'rkk-mic-vol' || id === 'rkk-mr-vol' || id === 'rkk-echo-range') kbPaint();
      }, true);
    });
  }

  function kBottom() {
    var bar = $('rkq-kbottom');
    if (bar) return bar;
    var rkyo = $('rkyo');
    if (!rkyo) return null;
    bar = el('div', 'rkq-kbottom');
    bar.id = 'rkq-kbottom';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', '노래방 — 장르 칩 · 곡 검색 · 효과음 · 마이크');

    var quick = $('rkk-quick');
    var fx = $('rkk-fx');
    var row1 = el('div', 'rkq-kb-row genre');
    var row2 = el('div', 'rkq-kb-row fx');
    if (quick) row1.appendChild(quick);
    if (fx) row2.appendChild(fx);
    else row2.appendChild(el('span', 'rkq-kb-empty', ''));

    var acts = el('div', 'rkq-kb-acts');
    acts.innerHTML =
      '<button type="button" class="rkq-kact" data-rkk="mic" aria-label="마이크 켜기·끄기">' + ico('i-mic', 13) + '<span>마이크</span></button>'
      + '<button type="button" class="rkq-kact" data-rkk="score" aria-label="노래 끝 · 점수 보기">' + ico('i-star', 13) + '<span>점수</span></button>'
      + '<button type="button" class="rkq-kact" data-rkk="rec" aria-label="노래 녹음">' + ico('i-sound', 13) + '<span>녹음</span></button>'
      + '<button type="button" class="rkq-kact" data-rkk="mon" aria-label="스피커 모니터링">' + ico('i-sound', 13) + '<span>모니터</span></button>';
    row2.appendChild(acts);

    bar.appendChild(row1);
    bar.appendChild(row2);
    rkyo.appendChild(bar);

    bar.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-rkk]') : null;
      if (!b) return;
      ev.preventDefault();
      ev.stopPropagation();
      var k = b.getAttribute('data-rkk');
      var src = k === 'mic' ? $('rkk-mic') : k === 'score' ? $('rkk-score-btn') : k === 'rec' ? $('rkk-rec-btn') : $('rkk-mon');
      if (src) { try { src.click(); } catch (e) {} }
      setTimeout(kSyncActs, 120);
    });
    return bar;
  }

  function kSyncActs() {
    var bar = $('rkq-kbottom');
    if (!bar) return;
    var pairs = [['mic', 'rkk-mic'], ['mon', 'rkk-mon'], ['rec', 'rkk-rec-btn']];
    pairs.forEach(function (p) {
      var b = q('[data-rkk="' + p[0] + '"]', bar);
      var s = $(p[1]);
      if (b) b.classList.toggle('on', !!(s && s.classList.contains('on')));
    });
    var mt = $('rkk-mic-tx');
    var mb = q('[data-rkk="mic"] span', bar);
    if (mt && mb) mb.textContent = /끄기/.test(mt.textContent) ? '마이크 끄기' : '마이크';
  }

  /* 키보드가 올라오면 아래 막대바가 가려지지 않게 들어 올린다 */
  function kKbLift() {
    var bar = $('rkq-kbottom');
    if (!bar) return;
    var lift = 0;
    try {
      var vv = window.visualViewport;
      if (vv) lift = Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
    } catch (e) {}
    bar.style.transform = lift > 40 ? 'translateY(-' + lift + 'px)' : '';
    bar.classList.toggle('kb', lift > 40);
  }

  function kInit() {
    var rkyo = $('rkyo');
    if (!rkyo) return;
    var on = rkyo.classList.contains('rkk-on') && !rkyo.hidden;
    if (!on) {
      rkyo.classList.remove('rkq-kara');
      var kb0 = $('rkq-kbottom');
      if (kb0) kb0.hidden = true;
      var st0 = q('#rkyo .rkyo-stage');
      var rbar0 = $('rkk-bar');
      if (st0 && rbar0 && rbar0.parentNode === st0) { /* 노래방이 꺼지면 원래 자리로 */ try { var ctl = q('#rkyo .rkyo-ctl'); if (ctl && ctl.parentNode) ctl.parentNode.insertBefore(rbar0, ctl.nextSibling); } catch (e0) {} }
      return;
    }
    rkyo.classList.add('rkq-kara');
    /* 노래방 막대는 무대 «안쪽» 으로 — 그래야 무대 위에 겹쳐 놓을 수 있다 */
    var stage = q('#rkyo .rkyo-stage');
    var rbar = $('rkk-bar');
    if (stage && rbar && rbar.parentNode !== stage) stage.appendChild(rbar);
    var vctl = q('#rkyo .rkyo-ctl');
    if (stage && vctl && vctl.parentNode !== stage) stage.appendChild(vctl);
    kBar();
    var bar = kBottom();
    if (bar) bar.hidden = false;
    kbPaint();
    kSyncActs();
    kKbLift();
  }

  watch($('rkyo'), kInit);
  try {
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', kKbLift);
      window.visualViewport.addEventListener('scroll', kKbLift);
    }
    var qs = $('rkk-song-q');
    if (qs) { qs.addEventListener('focus', function () { setTimeout(kKbLift, 120); }); qs.addEventListener('blur', function () { setTimeout(kKbLift, 120); }); }
  } catch (e) {}

  /* ══════════════════════════════════════════════════════════════════════
     ③ 5개국어 양방향 통역 — 언어는 아래 고정 막대바 · 도구는 화면 안쪽 칩
     ══════════════════════════════════════════════════════════════════════ */
  var TR_LANGS = [
    { k: 'en', t: 'English', s: '영어' },
    { k: 'zh', t: '中文', s: '중국어' },
    { k: 'ja', t: '日本語', s: '일본어' },
    { k: 'vi', t: 'Tiếng Việt', s: '베트남어' }
  ];

  function trBar() {
    var bar = $('rkq-tr-bar');
    if (bar) return bar;
    var sheet = $('tr-sheet');
    if (!sheet) return null;
    bar = el('div', 'rkq-trbar');
    bar.id = 'rkq-tr-bar';
    bar.setAttribute('role', 'tablist');
    bar.setAttribute('aria-label', '상대방 언어 — 영 · 중 · 일 · 베트남');
    var h = '<span class="rkq-tr-lb">' + ico('i-globe', 12) + '상대방 언어</span>';
    for (var i = 0; i < TR_LANGS.length; i++) {
      var L = TR_LANGS[i];
      h += '<button type="button" class="rkq-tr-lang" role="tab" data-rkqtr="' + L.k + '" aria-selected="false">'
        + '<b>' + L.t + '</b><i>' + L.s + '</i></button>';
    }
    bar.innerHTML = h;
    sheet.appendChild(bar);
    bar.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-rkqtr]') : null;
      if (!b) return;
      ev.preventDefault();
      ev.stopPropagation();
      trPick(b.getAttribute('data-rkqtr'));
    });
    return bar;
  }

  function trPick(k) {
    var sel = $('tr-lang');
    try {
      if (sel) sel.value = k;
      if (typeof window.rkTrLangSet === 'function') window.rkTrLangSet(k);
      else if (sel) sel.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (e) {}
    setTimeout(trSync, 80);
  }

  function trSync() {
    var bar = $('rkq-tr-bar');
    if (!bar) return;
    var sel = $('tr-lang');
    var cur = sel ? sel.value : 'en';
    qa('[data-rkqtr]', bar).forEach(function (b) {
      var on = b.getAttribute('data-rkqtr') === cur;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var ttl = $('tr-fore-ttl');
    var lb = q('.rkq-tr-lb', bar);
    if (lb && ttl) lb.innerHTML = ico('i-globe', 12) + '상대방 언어 · ' + String(ttl.textContent || '').replace(/\s+/g, ' ').trim().split('(')[0];
  }

  function trInit() {
    var sheet = $('tr-sheet');
    if (!sheet) return;
    if (vis(sheet)) {
      sheet.classList.add('rkq');
      trBar();
      trSync();
      /* 도구 줄을 화면 안쪽 칩으로 — 한국어 칸 아래에 붙인다 */
      var tools = q('.tr-tools', sheet);
      var ko = q('#tr-pane-ko', sheet);
      var card = q('.tr-card', sheet);
      if (tools && ko && tools.parentNode !== ko) {
        if (!tools.__rkqHome) tools.__rkqHome = tools.parentNode;
        ko.appendChild(tools);
      }
      if (card) card.__rkqCard = 1;
    } else {
      sheet.classList.remove('rkq');
      var bar = $('rkq-tr-bar');
      if (bar) bar.hidden = true;
      var tl = q('#tr-sheet .tr-tools');
      if (tl && tl.__rkqHome && tl.parentNode !== tl.__rkqHome) {
        try { tl.__rkqHome.appendChild(tl); } catch (e) {}
      }
    }
  }
  watch($('tr-sheet'), trInit);
  watch($('tr-lang'), trSync);

  /* ══════════════════════════════════════════════════════════════════════
     ④ 4채널 멀티뷰 — 칸 안쪽 유리 머리줄 · 모서리 유리 단추(확대·교체·닫기)
     ══════════════════════════════════════════════════════════════════════ */
  var SWAP_LIST = [
    { a: 'cctv', t: '도로 CCTV' },
    { a: 'youtube', t: '유튜브' },
    { a: 'radio', t: '라디오' },
    { a: 'map', t: '내 위치' },
    { a: 'shorts', t: '레키 숏폼' },
    { a: 'guide', t: '이용설명서' },
    { a: 'doc', t: '요금·서류' },
    { a: 'naver', t: '네이버 검색' }
  ];

  function ch4Init() {
    var hosts = qa('#rk-vs, .rkq-ch4');
    for (var h = 0; h < hosts.length; h++) {
      var vs = hosts[h];
      if (!vs) continue;
      var on = vs.getAttribute('data-rklay') === 'ch4' || (vs.id !== 'rk-vs' && vs.classList.contains('rkq-ch4'));
      vs.classList.toggle('rkq-ch4', on);
      if (!on) continue;
      qa('#vs-wall > .vs-tv', vs).forEach(function (pane) {
        var hd = q('.vs-tv-hd', pane);
        if (!hd || q('[data-rkqswap]', hd)) return;
        var app = pane.getAttribute('data-app') || '';
        if (!app || app === 'slot4' || app === 'main' || app === 'talk') return;
        var b = el('button', 'vs-tv-btn rkq-swap', '<svg class="rkq-ico" width="11" height="11" aria-hidden="true" focusable="false"><use href="#i-refresh"/></svg>');
        b.type = 'button';
        b.setAttribute('data-rkqswap', app);
        b.setAttribute('aria-label', '이 칸의 채널 바꾸기');
        b.setAttribute('title', '채널 교체');
        hd.appendChild(b);
      });
    }
  }
  watch($('rk-vs'), ch4Init);

  function swapSheet(app) {
    var d = $('rkq-swap');
    if (!d) {
      d = el('div', 'rkq-swap-sheet');
      d.id = 'rkq-swap';
      d.hidden = true;
      d.setAttribute('role', 'dialog');
      d.setAttribute('aria-label', '이 칸의 채널 바꾸기');
      document.body.appendChild(d);
      d.addEventListener('click', function (ev) {
        if (ev.target === d) { d.hidden = true; return; }
        var b = ev.target.closest ? ev.target.closest('[data-rkqgo]') : null;
        if (!b) return;
        var next = b.getAttribute('data-rkqgo');
        var from = d.getAttribute('data-from') || '';
        d.hidden = true;
        try { if (from && window.rkTvClose) window.rkTvClose(from); } catch (e) {}
        setTimeout(function () { try { if (window.rkTvOpen) window.rkTvOpen(next); } catch (e) {} }, 180);
      });
    }
    var h = '<div class="rkq-swap-card"><div class="rkq-swap-hd"><b>이 칸의 채널 바꾸기</b>'
      + '<button type="button" class="rkq-swap-x" aria-label="닫기">×</button></div><div class="rkq-swap-list">';
    for (var i = 0; i < SWAP_LIST.length; i++) {
      h += '<button type="button" data-rkqgo="' + SWAP_LIST[i].a + '">' + SWAP_LIST[i].t + '</button>';
    }
    h += '</div></div>';
    d.innerHTML = h;
    d.setAttribute('data-from', app || '');
    var x = q('.rkq-swap-x', d);
    if (x) x.onclick = function () { d.hidden = true; };
    d.hidden = false;
  }

  document.addEventListener('click', function (ev) {
    if (!ev.target || !ev.target.closest) return;
    var b = ev.target.closest('[data-rkqswap]');
    if (!b) return;
    ev.preventDefault();
    ev.stopPropagation();
    swapSheet(b.getAttribute('data-rkqswap'));
  }, true);

  /* ══════════════════════════════════════════════════════════════════════
     ⑤ 시작
     ══════════════════════════════════════════════════════════════════════ */
  function boot() {
    startWatch();
    watch($('cam-sheet'), camInit);
    watch($('rkyo'), kInit);
    watch($('tr-sheet'), trInit);
    watch($('rk-vs'), ch4Init);
    camInit();
    kInit();
    trInit();
    ch4Init();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 600); });
  else setTimeout(boot, 600);
  /* 화면이 늦게 뜨는 경우(부팅 분할 로딩)를 몇 번 더 확인한다 */
  [1500, 3200, 5200, 8000].forEach(function (ms) { setTimeout(boot, ms); });

  window.rkQuad777 = { cam: camInit, kara: kInit, tr: trInit, ch4: ch4Init, swap: swapSheet };
})();
