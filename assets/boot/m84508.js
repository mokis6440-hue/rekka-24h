/* m84508 — index.html L84508 에서 분리 (v621) */
(function () {
  var CID = 'vs-wx-chip', TID = 'vs-wx-chip-tx', IID = 'vs-wx-chip-ico';
  var PID = 'vs-wx-pop', NID = 'vs-wx-pop-now', DID = 'vs-wx-pop-days', AID = 'vs-wx-pop-area';
  var open = false;
  var PART_KO = { day: '낮', sunset: '노을', night: '밤' };
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function nowWx() {
    try { if (typeof wxNow !== 'undefined' && wxNow) return wxNow; } catch (e0) {}
    return null;
  }
  function theme() {
    var out = { part: '', wx: '' };
    try {
      if (typeof rkThemeNow === 'function') {
        var t = rkThemeNow();
        if (t) { out.part = t.part || ''; out.wx = t.wx || ''; }
      }
    } catch (e0) {}
    if (!out.part) {
      var h = new Date().getHours();
      out.part = (h >= 6 && h < 17) ? 'day' : (h >= 17 && h < 19 ? 'sunset' : 'night');
    }
    if (!out.wx) {
      out.wx = 'clear';
      try {
        var d = nowWx();
        if (d && typeof d.code === 'number' && typeof wxFxKind === 'function') {
          var k = wxFxKind(d.code);
          if (k === 'rain' || k === 'snow') out.wx = k;
        }
      } catch (e1) {}
    }
    return out;
  }
  /* 칩 아이콘 — 비·눈이 먼저, 그다음 밤·노을. 낮에는 지금 하늘 그대로(해·구름·흐림) */
  function chipIco(p, w, code) {
    if (w === 'rain') return '🌧️';
    if (w === 'snow') return '❄️';
    if (p === 'night') return '🌙';
    if (p === 'sunset') return '🌇';
    return codeIco(code);
  }
  /* 날짜별 기상 코드 아이콘(오늘·내일 줄) */
  function codeIco(c) {
    if (c == null || !isFinite(c)) return '·';
    c = Number(c);
    if (c >= 95) return '⛈️';
    if (c === 85 || c === 86) return '🌨️';
    if (c >= 80 && c <= 82) return '🌦️';
    if (c >= 71 && c <= 77) return '🌨️';
    if (c === 66 || c === 67) return '🌧️';
    if (c >= 61 && c <= 65) return '🌧️';
    if (c >= 51 && c <= 57) return '🌦️';
    if (c === 45 || c === 48) return '🌫️';
    if (c === 3) return '☁️';
    if (c === 2) return '⛅';
    if (c === 1) return '🌤️';
    return '☀️';
  }
  function areaKo() {
    try {
      if (typeof wxHero !== 'undefined' && wxHero && wxHero.area) {
        return (typeof wxAreaKo === 'function' ? (wxAreaKo(wxHero.area) || wxHero.area) : String(wxHero.area)) || '';
      }
    } catch (e0) {}
    return '';
  }

  /* ── 칩 한 줄 문구 ── */
  function paintChip() {
    var tx = $(TID), ic = $(IID), btn = $(CID);
    if (!tx) return;
    var t = theme(), d = nowWx();
    if (ic) ic.textContent = chipIco(t.part, t.wx, d ? d.code : null);
    if (d && typeof d.temp === 'number') tx.textContent = (d.label || '맑음') + ' ' + d.temp + '°C · 자동배경';
    else tx.textContent = '기상·시간 자동배경';
    if (btn) {
      var full = PART_KO[t.part] + ' · ' + (d ? (d.label + ' ' + d.temp + '°C') : '기상 확인 중') + ' — 눌러서 오늘·내일 예보 보기';
      try { btn.setAttribute('aria-label', '기상예보 — ' + full); } catch (eL) {}
    }
  }

  /* ── 패널 내용: 지금 상태 + 오늘·내일 예보 ── */
  function paintPop() {
    var no = $(NID), days = $(DID), ar = $(AID);
    var t = theme(), d = nowWx();
    var nm = areaKo();
    if (ar) ar.textContent = nm ? '· ' + nm : '';
    var state = '지금 ' + PART_KO[t.part] + ' · '
      + ((d && d.label) ? d.label : (t.wx === 'rain' ? '비' : t.wx === 'snow' ? '눈' : '맑음'));
    if (d && typeof d.temp === 'number') state += ' ' + d.temp + '°C';
    state += ' → 대화방 ' + (t.part === 'night' ? '밤하늘 배경' : t.part === 'sunset' ? '노을 배경' : '낮 배경')
      + (t.wx === 'rain' ? ' · 빗방울' : t.wx === 'snow' ? ' · 눈송이' : '');
    if (no) no.textContent = state;
    if (!days) return;
    if (!d) { days.innerHTML = '<p class="wxp-wait">기상 정보를 받아오는 중입니다…</p>'; return; }
    var rows = [
      { k: '오늘', code: d.code, lo: d.lo, hi: d.hi, pop: d.pop },
      { k: '내일', code: d.code2, lo: d.lo2, hi: d.hi2, pop: d.pop2 }
    ];
    var h = '';
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var lab = (r.code != null && typeof wxLabel === 'function') ? wxLabel(r.code) : '—';
      var tl = (r.lo != null && r.hi != null) ? (r.lo + '° / ' + r.hi + '°') : '—';
      var pp = (r.pop != null) ? ('강수 ' + r.pop + '%') : '';
      h += '<div class="wxp-d"><span class="wxp-k">' + r.k + '</span>'
        + '<span class="wxp-w"><i aria-hidden="true">' + codeIco(r.code) + '</i><span>' + lab + '</span></span>'
        + '<span class="wxp-t">' + tl + '</span>'
        + '<span class="wxp-p">' + pp + '</span></div>';
    }
    h += '<p class="wxp-foot">기온은 최저 / 최고</p>';
    days.innerHTML = h;
  }

  function place() {
    var b = $(PID), btn = $(CID), box = document.getElementById('rk-vs');
    if (!b || !btn || !box) return;
    try {
      var hr = btn.getBoundingClientRect(), vr = box.getBoundingClientRect();
      b.style.top = Math.round(hr.bottom - vr.top + 6) + 'px';
    } catch (e0) {}
  }
  function openPop() {
    var b = $(PID);
    if (!b) return;
    paintPop();
    b.hidden = false;
    place();
    var c = $(CID); if (c) c.setAttribute('aria-expanded', 'true');
    open = true;
    /* 날씨를 아직 못 받았으면 지금 위치로 한 번 받아 온다(있으면 10분 캐시를 그대로 쓴다) */
    if (!nowWx()) {
      try {
        if (typeof wxQuery === 'function' && typeof lastLat !== 'undefined' && lastLat && typeof lastLng !== 'undefined' && lastLng) {
          wxQuery(lastLat, lastLng, function () { try { paintChip(); paintPop(); } catch (e0) {} });
        }
      } catch (e1) {}
    }
  }
  function closePop() {
    var b = $(PID); if (b) b.hidden = true;
    var c = $(CID); if (c) c.setAttribute('aria-expanded', 'false');
    open = false;
  }
  function toggle(e) {
    try { if (e && e.stopPropagation) e.stopPropagation(); } catch (e0) {}
    if (open) closePop(); else openPop();
    return false;
  }
  window.rkVsWxToggle = toggle;
  window.rkVsWxClose = closePop;

  /* 바깥을 터치하면 닫는다(칩·패널 안은 제외) */
  try {
    document.addEventListener('pointerdown', function (ev) {
      if (!open) return;
      var n = ev.target;
      try {
        if (n && n.closest) {
          if (n.closest('#' + CID) || n.closest('#' + PID)) return;
        }
      } catch (e0) {}
      closePop();
    }, true);
    document.addEventListener('keydown', function (ev) {
      if (open && (ev.key === 'Escape' || ev.key === 'Esc')) closePop();
    });
  } catch (eK) {}

  function tick() { try { paintChip(); if (open) paintPop(); } catch (e0) {} }
  /* 날씨를 새로 받아 칩(#wx-chip)을 다시 그리는 순간, 대화방 칩도 같이 맞춘다 */
  try {
    var _hc = window.wxHeroChip;
    if (typeof _hc === 'function') {
      window.wxHeroChip = function () {
        var r = _hc.apply(this, arguments);
        try { paintChip(); if (open) paintPop(); } catch (e0) {}
        return r;
      };
    }
  } catch (eHC) {}
  try { tick(); } catch (eT0) {}
  try { setInterval(tick, 30000); } catch (eT1) {}
  try {
    document.addEventListener('DOMContentLoaded', tick);
    window.addEventListener('load', function () { tick(); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) tick(); });
    window.addEventListener('resize', function () { if (open) place(); });
  } catch (eT2) {}
  /* 대화방이 닫히면 패널도 같이 닫고, 열릴 때는 그 순간의 기상·시간대로 다시 그린다 */
  try {
    var box = document.getElementById('rk-vs');
    if (box && window.MutationObserver) {
      new MutationObserver(function () {
        if (box.hidden) { closePop(); }
        else { try { paintChip(); if (open) { paintPop(); place(); } } catch (e0) {} }
      }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
    }
  } catch (eM) {}
})();