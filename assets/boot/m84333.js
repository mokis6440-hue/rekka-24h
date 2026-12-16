/* m84333 — index.html L84333 에서 분리 (v621) */
(function () {
  /* v576 — 첫 화면 전체가 밤·비·눈을 입으므로 별·빗줄기·눈송이를 조금 더 넉넉히 뿌린다 */
  var STARS = 46, DROPS = 52, FLAKES = 50, METEORS = 3;
  var part = '', wx = '', lastKey = '';

  function seoulHour() {
    try {
      var s = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', hour12: false }).format(new Date());
      var h = parseInt(s, 10);
      if (isFinite(h)) return (h === 24 ? 0 : h);
    } catch (e) {}
    return new Date().getHours();
  }
  function partOf(h) {
    if (h >= 6 && h < 17) return 'day';
    if (h >= 17 && h < 19) return 'sunset';
    return 'night';
  }
  /* v574 — ?wtest=rain 처럼 한 가지만, ?wtest=night,rain 처럼 시간대+날씨를 같이(조합) 줄 수 있다
     part 오버라이드와 wx 오버라이드를 따로 계산해 서로 덮어쓰지 않는다 */
  function flags() {
    var out = { part: '', wx: '' };
    var s = '';
    try {
      var m = /[?&]wtest=([^&]*)/i.exec(location.search || '');
      s = m ? decodeURIComponent(m[1]).toLowerCase() : '';
    } catch (e) { s = ''; }
    if (s) {
      s.split(/[,\s+|_-]+/).forEach(function (t) {
        if (t === 'day' || t === 'sunset' || t === 'night') out.part = t;
        else if (t === 'rain' || t === 'snow') out.wx = t;
        else if (t === 'clear' || t === 'sun' || t === 'sunny') out.wx = 'clear';
      });
    }
    return out;
  }
  function flag() { var f = flags(); return f.wx || f.part; }
  function wxKind(f) {
    if (f && (f === 'rain' || f === 'snow')) return f;
    if (f && (f === 'clear' || f === 'sun' || f === 'sunny')) return 'clear';
    try {
      if (typeof wxNow !== 'undefined' && wxNow && typeof wxNow.code === 'number' && typeof wxFxKind === 'function') {
        var k = wxFxKind(wxNow.code);
        if (k === 'rain' || k === 'snow') return k;
      }
    } catch (e0) {}
    return 'clear';
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  /* 배경 레이어 채우기 — 별빛 · 빗방울 · 눈송이 · 유성
     v578 — 눈·비를 앞뒤 두 겹으로 나눈다. 앞쪽(near)은 크고 빠르고 선명, 뒤쪽(far)은
     작고 느리고 흐릿해서 화면에 깊이가 생긴다(3개 중 1개가 앞쪽). */
  function fill(id, partNow, wxNow2) {
    var el = document.getElementById(id);
    if (!el) return false;
    var h = '';
    var i;
    if (partNow === 'night') {
      for (i = 0; i < STARS; i++) {
        h += '<i class="st" style="left:' + rnd(2, 98).toFixed(1) + '%;top:' + rnd(1, 62).toFixed(1) + '%;'
          + 'animation-delay:-' + rnd(0, 3.6).toFixed(2) + 's;opacity:' + rnd(0.25, 0.75).toFixed(2) + '"></i>';
      }
      /* 유성 — 한 바퀴에 짧은 순간(약 12%)만 보이므로 '가끔' 스치는 것처럼 느껴진다 */
      for (i = 0; i < METEORS; i++) {
        h += '<i class="mt" style="left:' + rnd(4, 72).toFixed(1) + '%;top:' + rnd(3, 30).toFixed(1) + '%;'
          + 'animation-duration:' + rnd(13, 21).toFixed(1) + 's;animation-delay:-' + rnd(0, 20).toFixed(1) + 's"></i>';
      }
    }
    if (wxNow2 === 'rain') {
      for (i = 0; i < DROPS; i++) {
        var nr = (i % 3 === 0);
        h += '<i class="rd ' + (nr ? 'near' : 'far') + '" style="left:' + rnd(-2, 100).toFixed(1) + '%;--dx:'
          + (nr ? rnd(-26, -18) : rnd(-9, -4)).toFixed(1) + 'px;'
          + (nr ? 'width:' + rnd(2.1, 2.8).toFixed(1) + 'px;height:' + rnd(46, 86) + 'px;'
                 : 'width:' + rnd(1, 1.4).toFixed(1) + 'px;height:' + rnd(16, 34) + 'px;')
          + 'animation-duration:' + (nr ? rnd(0.5, 0.78) : rnd(1.1, 1.85)).toFixed(2) + 's;'
          + 'animation-delay:-' + rnd(0, 1.6).toFixed(2) + 's;'
          + 'opacity:' + (nr ? rnd(0.7, 0.95) : rnd(0.2, 0.5)).toFixed(2) + '"></i>';
      }
    } else if (wxNow2 === 'snow') {
      for (i = 0; i < FLAKES; i++) {
        var nf = (i % 3 === 0);
        var sz = nf ? rnd(7, 11) : rnd(2.6, 4.8);
        h += '<i class="sn ' + (nf ? 'near' : 'far') + '" style="left:' + rnd(-2, 100).toFixed(1) + '%;--dx:'
          + (nf ? rnd(20, 34) : rnd(4, 13)).toFixed(1) + 'px;'
          + 'width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;'
          + 'animation-duration:' + (nf ? rnd(5, 8.5) : rnd(12, 20)).toFixed(1) + 's;'
          + 'animation-delay:-' + rnd(0, 12).toFixed(1) + 's;'
          + 'opacity:' + (nf ? rnd(0.9, 1) : rnd(0.34, 0.66)).toFixed(2) + '"></i>';
      }
    }
    el.innerHTML = h;
    return true;
  }

  function apply() {
    var f = flags();
    var h = seoulHour();
    var p = partOf(h);
    if (f.part) p = f.part;
    var w = wxKind(f.wx);
    var key = p + '|' + w + '|' + h;
    if (key === lastKey) return;
    lastKey = key;
    part = p; wx = w;
    try {
      var de = document.documentElement;
      /* v590(#85271) — 메인(홈) 화면은 밤에도 항상 낮(밝은) 톤. 시간대 표기는 늘 day 로 고정하고,
         밤·노을 톤은 레키 대화방(#rk-vs)의 data-part 로만 간다(대화방은 아래에서 p 를 그대로 받는다). */
      de.setAttribute('data-rkpart', 'day');
      de.setAttribute('data-rkwx', w);
    } catch (e0) {}
    try {
      var vs = document.getElementById('rk-vs');
      if (vs) { vs.setAttribute('data-part', p); vs.setAttribute('data-wx', w); }
    } catch (e1) {}
    fill('vs-sky', p, w);
    /* v589 — 홈 배경(#rk-sky)에는 밤 별·유성만 남기고 눈·비는 걷었다(TV 영상 안쪽 #tv-wx 로 옮김)
       v590(#85271) — 홈은 시간대를 입지 않으므로 별·유성도 뿌리지 않는다(늘 낮 톤). */
    fill('rk-sky', 'day', '');
    fill('tv-wx', '', w);
    /* v576 — 로고 주변 날씨 무대(.wx-stage)도 같은 시간대·날씨를 따르게 한다
       (?wtest=night,snow 로 볼 때 무대만 낮으로 남아 어긋나던 것도 함께 맞춘다) */
    try { if (typeof wxThemeApply === 'function') wxThemeApply(); } catch (eW6) {}
    /* v576 — ?wtest=rain · snow 로 볼 때는 무대의 빗방울·눈송이(캔버스·구름·산책 인형 소품)도 같이 켠다 */
    try {
      if (f.wx === 'rain' || f.wx === 'snow') {
        if (typeof wxFxStart === 'function') wxFxStart(f.wx);
      }
    } catch (eF6) {}
  }

  /* v576 — 로고 주변 무대의 시간대도 ?wtest 로 강제한 값을 그대로 따른다
     (무대는 스스로 한국 시각을 계산하므로, 시험용 주소에서만 갈라지지 않게 같은 기준으로 맞춘다) */
  try {
    if (typeof wxPartOf === 'function') {
      var rkWxPartOfBase = wxPartOf;
      window.wxPartOf = wxPartOf = function (h) {
        var f = flags();
        if (f.part) return f.part === 'sunset' ? 'dusk' : f.part;
        return rkWxPartOfBase(h);
      };
    }
  } catch (eP6) {}

  window.rkThemeNow = function () {
    var f = flags();
    return { part: part || 'day', wx: wx || 'clear', hour: seoulHour(),
             flag: flag(), flagPart: f.part, flagWx: f.wx, key: lastKey };
  };
  window.rkThemeApply = apply;

  try {
    apply();
    setInterval(function () { try { apply(); } catch (e) {} }, 60000);
    document.addEventListener('visibilitychange', function () { try { apply(); } catch (e) {} });
    window.addEventListener('load', function () { try { apply(); } catch (e) {} });
    /* 날씨가 늦게 도착하면(wxQuery) 그 순간 바로 반응한다 */
    var t = 0, tries = 0;
    t = setInterval(function () {
      tries++;
      try { apply(); } catch (e) {}
      if (tries > 40) clearInterval(t);
    }, 5000);
  } catch (e2) {}
})();