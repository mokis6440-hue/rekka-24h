/* ══════════════════════════════════════════════════════════════════════════
   v608 (#94429 · #94446) — 레키 표정·동작 모션 공통 엔진

   · 특정 창에 하드코딩하지 않는다. 화면에 있는 **모든 레키 그림**을 찾아
     그 위에 효과 층(.rkfx)을 자동으로 얹고, 하나의 명령으로 전부 함께 움직인다.
       1채널 · 4채널 · 대문 · 지금/앞으로 생길 20~50개 채널과 타일까지
       (`data-rk-mood-host` 한 글자만 붙이면 새 채널도 자동 적용)
   · 서버 AI를 기다리지 않고 누르는 즉시 연출하고, 답도 앱이 바로 한다.
   · 다음 일반 질문이 들어오면 neutral(기본 표정)로 스스로 돌아온다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* 이미 있던 표정 엔진(assets/rekki-realtime.js)의 손잡이를 기억해 두고 함께 쓴다 —
     그쪽 CSS 애니메이션 + 이 파일의 큰 오버레이 효과가 같이 움직여야 눈에 확 띄다. */
  var PREV = (typeof window.rkSetRekkiMood === 'function') ? window.rkSetRekkiMood : null;
  var PREV_MAP = {
    clap: ['joy', 'bounce'], cry: ['sad', 'sad_tear'], laugh: ['laugh', 'big_laugh'],
    hazard: ['hazard', 'hazard_blink'], dance: ['joy', 'bounce'], greet: ['joy', 'nod'],
    heart: ['empathy', 'thumb'], angry: ['hazard', 'shake'], surprise: ['surprise', 'jump'],
    sleepy: ['calm', 'nod'], thumb: ['joy', 'thumb']
  };

  var SPRITE = function (id, w) {
    return '<svg viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.9"'
      + ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"'
      + ' style="width:' + (w || 24) + 'px;height:' + (w || 24) + 'px"><use href="#' + id + '"/></svg>';
  };
  var TEAR = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'
    + '<path d="M12 2.6c3.6 4.6 6.4 8 6.4 11.2a6.4 6.4 0 0 1-12.8 0C5.6 10.6 8.4 7.2 12 2.6Z" fill="#bae6fd" stroke="#1d4ed8" stroke-width="1.9"/>'
    + '<circle cx="9.9" cy="12.4" r="1.6" fill="#ffffff" opacity=".95"/></svg>';
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 21s-7.6-4.7-9.4-9.2A5.1 5.1 0 0 1 12 6.3a5.1 5.1 0 0 1 9.4 5.5C19.6 16.3 12 21 12 21Z" fill="#f43f5e"/></svg>';

  /* ── 명령 사전 — 말·글 어느 쪽이든 같은 표로 알아본다 ─────────────────── */
  var MOODS = [
    { a: 'clap', ms: 3400, re: /박수|짝짝|짝짝짝|짝\s*짝|clap|손뼉/i,
      tx: '짝짝짝! 박수 보내 드립니다, 사장님!', fx: clapFx },
    { a: 'cry', ms: 4200, re: /눈물|울어|울어봐|울지|울고|엉엉|흐엉|훌쩍|cry|sad|슬퍼|슬픈|슬프|서러|속상|시무룩/i,
      tx: '흑… 마음이 짠하네요. 제가 옆에 있을게요.', fx: cryFx },
    { a: 'laugh', ms: 3400, re: /웃어|웃어봐|웃음|하하|호호|히히|ㅋㅋ|기뻐|기쁨|행복|신나서\s*웃|해피|happy|laugh/i,
      tx: '하하하! 같이 웃어 볼게요!', fx: laughFx },
    { a: 'hazard', ms: 3800, re: /비상깜빡이|비상등|깜빡이|경광등|사이렌|hazard/i,
      tx: '비상깜빡이 켰습니다 — 뒤차가 잘 보이게.', fx: hazardFx },
    { a: 'dance', ms: 4200, re: /춤춰|춤\s*한|춤|덩실|점프|신나|흥이|댄스|dance/i,
      tx: '신나면 한 바퀴! 저 따라오세요.', fx: danceFx },
    { a: 'greet', ms: 3000, re: /인사|안녕|하이|반가|hello|hi\b/i,
      tx: '안녕하세요! 24시 출동비서 레키입니다!', fx: greetFx },
    { a: 'heart', ms: 3400, re: /하트|사랑|러브|love|애정/i,
      tx: '사랑해요, 사장님!', fx: heartFx },
    { a: 'angry', ms: 3000, re: /화내|화나|화난|짜증|분노|열받|빡치|으르렁|angry/i,
      tx: '으으… 같이 화내 드릴게요!', fx: angryFx },
    { a: 'surprise', ms: 2600, re: /놀라|깜짝|헉|어머|놀래|surprise/i,
      tx: '깜짝이야!', fx: surpriseFx },
    { a: 'sleepy', ms: 3200, re: /졸려|졸음|졸리|잘래|자자|피곤|sleepy/i,
      tx: '하암… 저도 잠깐 졸려 오네요.', fx: sleepyFx },
    { a: 'thumb', ms: 2800, re: /엄지|따봉|최고야|멋져|멋있|잘했|칭찬/i,
      tx: '최고입니다, 사장님!', fx: thumbFx }
  ];

  /* ── 효과 그림 ────────────────────────────────────────────────────────── */
  function clapFx() {
    return '<span class="fx fx-clap">'
      + '<b class="clap-tx">짝짝짝</b>'
      + '<i class="hd l">' + SPRITE('i-hand') + '</i>'
      + '<i class="hd r">' + SPRITE('i-hand') + '</i>'
      + '<i class="sp a"></i><i class="sp b"></i><i class="sp c"></i><i class="sp d"></i>'
      + '</span>';
  }
  function cryFx() {
    return '<span class="fx fx-cry">'
      + '<b class="sob">흑흑…</b>'
      + '<i class="tear l1">' + TEAR + '</i><i class="tear l2">' + TEAR + '</i><i class="tear l3">' + TEAR + '</i>'
      + '<i class="tear r1">' + TEAR + '</i><i class="tear r2">' + TEAR + '</i><i class="tear r3">' + TEAR + '</i>'
      + '</span>';
  }
  function laughFx() {
    return '<span class="fx fx-laugh">'
      + '<b class="ha a">하하</b><b class="ha b">하하</b><b class="ha c">호호</b>'
      + '</span>';
  }
  function hazardFx() {
    return '<span class="fx fx-hazard">'
      + '<i class="lamp l"></i><i class="lamp r"></i><i class="glow"></i>'
      + '</span>';
  }
  function danceFx() {
    return '<span class="fx fx-dance">'
      + '<i class="note a">' + SPRITE('i-music') + '</i>'
      + '<i class="note b">' + SPRITE('i-music') + '</i>'
      + '<i class="note c">' + SPRITE('i-music') + '</i>'
      + '</span>';
  }
  function greetFx() {
    return '<span class="fx fx-greet"><i class="hd">' + SPRITE('i-hand') + '</i></span>';
  }
  function heartFx() {
    return '<span class="fx fx-heart">'
      + '<i class="h a">' + HEART + '</i><i class="h b">' + HEART + '</i>'
      + '<i class="h c">' + HEART + '</i><i class="h d">' + HEART + '</i>'
      + '</span>';
  }
  function angryFx() {
    return '<span class="fx fx-angry">'
      + '<i class="steam a"></i><i class="steam b"></i><i class="steam c"></i><i class="glow"></i>'
      + '</span>';
  }
  function surpriseFx() {
    return '<span class="fx fx-surprise"><b class="bang">!</b></span>';
  }
  function sleepyFx() {
    return '<span class="fx fx-sleepy"><b class="zz a">Z</b><b class="zz b">Z</b></span>';
  }
  function thumbFx() {
    return '<span class="fx fx-thumb"><b class="tx">최고!</b></span>';
  }

  /* ── 레키 그림 찾기 — 화면 어디에 있든, 몇 개든 ───────────────────────── */
  var SEL = [
    '#vs-hero-in',            /* 음성방 1채널·4채널의 1번 레키 카드 */
    '#rk-gate .gt-rk',        /* 대문 레키 */
    '.vs-hero-in',
    '[data-rk-mood-host]',    /* 앞으로 생길 채널·타일이 스스로 붙이는 표시 */
    '.rk-rekki', '.vt-rekki', '.rk-rekki-host'
  ];
  function rekiHosts() {
    var out = [];
    var add = function (e) {
      if (!e || !e.nodeType || e === document.body || e === document.documentElement) return;
      if (out.indexOf(e) >= 0) return;
      /* 이미 잡은 상자의 안쪽이면 건너뛴다(효과가 두 번 겹치지 않게) */
      for (var i = 0; i < out.length; i++) if (out[i].contains(e)) return;
      for (var j = out.length - 1; j >= 0; j--) if (e.contains(out[j])) out.splice(j, 1);
      out.push(e);
    };
    for (var s = 0; s < SEL.length; s++) {
      var list = null;
      try { list = document.querySelectorAll(SEL[s]); } catch (e0) { continue; }
      for (var i = 0; i < list.length; i++) add(list[i]);
    }
    /* 레키 그림(img)·영상(video)이 있는 자리도 자동으로 — 새 채널도 그냥 붙는다 */
    var imgs = document.querySelectorAll('img[src*="rekki"], video[src*="rekki"]');
    for (var k = 0; k < imgs.length; k++) {
      var p = imgs[k].closest('.vs-hero-in') || imgs[k].closest('[data-rk-mood-host]') || imgs[k].parentElement;
      add(p);
    }
    return out;
  }

  function layerOf(host) {
    if (!host) return null;
    try { host.classList.add('rk-host-mo'); } catch (e) {}
    var fx = host.querySelector(':scope > .rkfx');
    if (!fx) {
      fx = document.createElement('span');
      fx.className = 'rkfx';
      fx.setAttribute('aria-hidden', 'true');
      host.appendChild(fx);
    }
    return fx;
  }

  var CUR = '', timer = 0;

  function clearHosts() {
    var hs = rekiHosts();
    for (var i = 0; i < hs.length; i++) {
      var h = hs[i];
      try {
        h.className = String(h.className).replace(/\brk-mo-\S+/g, '').replace(/\s+/g, ' ').trim();
        h.removeAttribute('data-rk-mood');
      } catch (e) {}
      var fx = h.querySelector(':scope > .rkfx');
      if (fx) { try { fx.innerHTML = ''; } catch (e2) {} }
    }
  }

  function apply(mood, act, ms) {
    var a = String(act || mood || '').toLowerCase();
    if (!a || a === 'neutral' || a === 'calm' || a === 'none') { CUR = ''; clearHosts(); return false; }
    var def = null;
    for (var i = 0; i < MOODS.length; i++) if (MOODS[i].a === a) { def = MOODS[i]; break; }
    if (!def) { CUR = ''; clearHosts(); return false; }

    CUR = a;
    var hs = rekiHosts();
    for (var n = 0; n < hs.length; n++) {
      var host = hs[n];
      var fx = layerOf(host);
      if (!fx) continue;
      try {
        host.className = String(host.className).replace(/\brk-mo-\S+/g, '').replace(/\s+/g, ' ').trim();
        void host.offsetWidth;                       /* 애니메이션 다시 시작 */
        host.classList.add('rk-mo-' + a);
        host.setAttribute('data-rk-mood', a);
      } catch (e1) {}
      fx.innerHTML = def.fx();
      try {
        var hr = host.getBoundingClientRect();
        fx.classList.toggle('rkfx-mini', (hr.width > 0 && hr.width < 110) || (hr.height > 0 && hr.height < 90));
      } catch (eMini) {}
    }
    try { document.body.setAttribute('data-rk-mood', a); } catch (e2) {}
    try { var vs = document.getElementById('rk-vs'); if (vs) vs.setAttribute('data-rk-mood', a); } catch (e3) {}
    try {
      var gate = document.getElementById('rk-gate');
      if (gate) gate.setAttribute('data-rk-mood', a);
    } catch (e4) {}
    clearTimeout(timer);
    timer = setTimeout(function () { CUR = ''; clearHosts(); }, Math.max(1200, Number(ms) || def.ms));
    /* 기존 표정 엔진의 몸짓도 함께(있으면) */
    try {
      var pm = PREV_MAP[a];
      if (PREV && pm) PREV(pm[0], pm[1], 88);
    } catch (ePrev) {}
    return true;
  }

  /* ── 바깥에 내주는 손잡이 ─────────────────────────────────────────────── */
  window.rkSetRekkiMood = function (mood, act, ms) {
    var a = act || mood;
    /* v607 이름(sad_tear·big_laugh…)도 그대로 받아 준다 */
    var alias = { sad_tear: 'cry', sad: 'cry', big_laugh: 'laugh', joy: 'laugh', hazard_blink: 'hazard',
      shake: 'angry', urgent: 'angry', surprise_jump: 'surprise', thumb: 'thumb', nod: 'greet', empathy: 'heart' };
    if (alias[a]) a = alias[a];
    return apply(mood, a, ms);
  };
  window.rkMoodReset = function () { return apply('neutral', '', 0); };
  /* 앱이 바로 건네는 한 마디 — 음성방 자막(rkVsSub) → 말소리 → 말풍선 순서로 보여 준다 */
  window.rkMoodReply = function (tx) {
    var s = String(tx == null ? '' : tx).trim();
    if (!s) return;
    try { if (window.rkVsSub) window.rkVsSub('[ai] ' + s); } catch (e0) {}
    try {
      if (typeof window.say === 'function') window.say(s);
    } catch (e1) {}
    try { if (typeof window.addBub === 'function') window.addBub('ai', s); } catch (e2) {}
  };
  window.rkMoodHit = function (text) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!s || s.length > 60) return null;
    for (var i = 0; i < MOODS.length; i++) if (MOODS[i].re.test(s)) return MOODS[i];
    return null;
  };
  /* 표정·동작 명령이면 즉시 연출하고 true. 아니면 기본 표정으로 되돌리고 false */
  window.rkMoodNote = function (text) {
    var hit = window.rkMoodHit(text);
    if (hit) { apply(hit.a, hit.a, hit.ms); return hit; }
    if (CUR) { CUR = ''; clearHosts(); }
    return null;
  };

  /* 새 화면이 그려져도 다음 명령 때 자동으로 찾는다 — 따로 등록할 필요 없음 */
  document.addEventListener('DOMContentLoaded', function () { try { layerOf; } catch (e) {} });
})();
