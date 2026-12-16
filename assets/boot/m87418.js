/* m87418 — index.html L87418 에서 분리 (v621) */
(function () {
  'use strict';
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function towNow() { try { return typeof RK_MODE === 'string' && RK_MODE === 'tow'; } catch (e) { return false; } }

  var SET = {
    daily: {
      /* v583(#79876) — 생활 모드 박스탭 안(오늘 날씨 · 뉴스 브리핑 · 길찾기·교통 · CCTV · 5개국어 번역 · 생활 상식)과
         환영 문구·예시글·대기 자막을 글자까지 맞춘다. 견인·출동 멘트는 넣지 않는다. */
      title: '레키',
      sub: '날씨·뉴스·길찾기·CCTV·번역·생활 상식도, 사고·고장·견인·요금·서류도 — 무엇이든 편하게 물어보세요.',
      chips: ['오늘 날씨', '길찾기·교통', 'CCTV', '출동 접수', '표준요금계산서', '구난동의서'],
      base: '레키 — 날씨·길찾기·CCTV·번역도, 사고·고장·견인·요금도 말로 물어보세요.',
      status: '레키 · 대기 중이에요',
      lines: [
        '레키 — 날씨·뉴스·길찾기·CCTV·번역·생활 상식도, 사고·고장·견인·요금·서류도 바로 도와드립니다.',
        '예) "레키야, 오늘 안산 날씨 어때?"',
        '예) "내일 서울 미세먼지 괜찮아?"',
        '예) "오늘 아침 뉴스 브리핑 해 줘."',
        '예) "수원역까지 얼마나 걸려? 길 막혀?"',
        '예) "매송 CCTV 지도 열어줘."',
        '예) "고속도로 정체 구간 알려줘."',
        '예) "이 문장 영어로 번역해 줘."',
        '예) "중국어로 인사말 통역해 줘."',
        '예) "생활 상식 하나 알려줘."',
        '예) "010-1234-5678로 전화 걸어줘."'
      ]
    },
    tow: {
      /* v583(#79896) — 견인 모드 박스탭 안(출동 접수 · 표준요금계산서 · 구난동의서 · 현장 사진 견적 · 보험 청구)과 맞춘다 */
      title: '견인 모드',
      sub: '출동 접수 · 표준요금계산서 · 구난동의서 · 현장 사진 견적 · 보험 청구 — 사고·고장·구난을 바로 받습니다.',
      chips: ['출동 접수', '표준요금계산서', '구난동의서', '현장 사진 견적', '보험 청구'],
      base: '견인 모드 — 출동 접수·표준요금계산서·구난동의서·현장 사진 견적·보험 청구를 바로 도와드립니다.',
      status: '견인 모드 · 출동 대기 중이에요',
      lines: [
        '견인 모드 — 출동 접수·표준요금계산서·구난동의서·현장 사진 견적·보험 청구를 바로 도와드립니다.',
        '예) "11톤 윙바디 고속도로 갓길이야, 출동 접수해 줘."',
        '예) "5톤 탑차 매송IC에서 구난 가능해?"',
        '예) "3.5톤 적재 3톤 견인 얼마야?"',
        '예) "표준요금계산서 발행해 줘."',
        '예) "구난동의서 작성해 줘."',
        '예) "현장 사진 찍어서 견적 내줘."',
        '예) "보험사 청구 서류 준비해 줘."',
        '예) "방전됐어, 지금 출동 접수해 줘."',
        '예) "펑크 났어, 타이어 교체 얼마야?"'
      ]
    }
  };

  function paintHi(m) {
    var hi = $('vs-hi');
    if (!hi) return;
    var s = SET[m] || SET.daily;
    hi.setAttribute('data-m', (m === 'tow') ? 'tow' : 'daily');
    var t = $('vs-hi-ttl'), su = $('vs-hi-sub'), ch = $('vs-hi-chips');
    if (t) t.textContent = s.title;
    if (su) su.textContent = s.sub;
    if (ch) {
      var h = '';
      for (var i = 0; i < s.chips.length; i++) h += '<span class="vs-hi-chip">' + s.chips[i] + '</span>';
      ch.innerHTML = h;
    }
    try {
      var box = $('rk-vs'), el = $('vs-status');
      var stt = box && box.getAttribute('data-st');
      if (el && (stt === 'idle' || !stt)) el.textContent = s.status;
    } catch (e0) {}
  }

  /* 타이핑 예시 모듈에 지금 모드의 예시를 넘긴다(모듈이 자기 타이머를 즉시 리셋) */
  function pushLines(m) {
    var s = SET[m] || SET.daily;
    try {
      if (typeof window.rkVsPhSetLines === 'function') window.rkVsPhSetLines(s.lines, s.base);
      else window._rkVsPhWant = s.lines;
    } catch (e) {}
  }

  var _pick = window.rkVsModePick;
  if (typeof _pick === 'function') {
    window.rkVsModePick = function (m) {
      var r = _pick.apply(this, arguments);
      var want = (m === 'tow') ? 'tow' : 'daily';
      try {
        paintHi(want);
        pushLines(want);
        var box = $('rk-vs');
        if (box) box.classList.remove('vs-hi-off');
        /* 모드를 바꾸면 이전 모드의 답변 카드는 비우고 새 모드 인사로 */
        if (typeof window.rkVsPaintAns === 'function') window.rkVsPaintAns('');
        if (typeof window.rkVsHeard === 'function') window.rkVsHeard('');
      } catch (e0) {}
      return r;
    };
  }
  /* 모드 자동 전환(rkModeAnnounceGo 등)도 같은 세트를 쓴다 */
  var _ann = window.rkVsAnnounce;
  if (typeof _ann === 'function') {
    window.rkVsAnnounce = function (txt, mode) {
      var r = _ann.apply(this, arguments);
      try {
        if (mode === 'tow' || mode === 'daily') { paintHi(mode); pushLines(mode); }
      } catch (e0) {}
      return r;
    };
  }
  /* 모드 버튼을 그리는 함수(rkVsPaintMode)가 불릴 때마다 환영 문구도 최신 모드로 */
  var _pm = window.rkVsPaintMode;
  if (typeof _pm === 'function') {
    window.rkVsPaintMode = function () {
      var r = _pm.apply(this, arguments);
      try { paintHi(towNow() ? 'tow' : 'daily'); pushLines(towNow() ? 'tow' : 'daily'); } catch (e0) {}
      return r;
    };
  }
  /* 상태 문구도 모드별로 */
  var _set = window.rkVsSet;
  if (typeof _set === 'function') {
    window.rkVsSet = function (s, opt) {
      var r = _set.apply(this, arguments);
      try {
        if (s === 'idle' || s === 'listen') {
          var m = towNow() ? 'tow' : 'daily';
          var el = $('vs-status');
          if (el && (!opt || !opt.text)) el.textContent = (s === 'listen') ? '듣고 있어요 · 편하게 말씀하세요' : SET[m].status;
        }
      } catch (e0) {}
      return r;
    };
  }
  /* 창을 열 때도 그 모드의 환영 문구·상태줄로 시작한다 */
  var _open = window.rkVsOpen;
  if (typeof _open === 'function') {
    window.rkVsOpen = function () {
      var r = _open.apply(this, arguments);
      try { setTimeout(function () { paintHi(towNow() ? 'tow' : 'daily'); pushLines(towNow() ? 'tow' : 'daily'); }, 80); } catch (e0) {}
      return r;
    };
  }
  function boot() {
    var m = towNow() ? 'tow' : 'daily';
    paintHi(m);
    pushLines(m);
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  } catch (eB) {}
  window.rkVsModeSet = SET;
  window.rkVsModePaintHi = paintHi;
})();