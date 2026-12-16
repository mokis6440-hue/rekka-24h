/* m67954 — index.html L67954 에서 분리 (v621) */
(function () {
  var URL = 'https://script.google.com/macros/s/AKfycbwOQxVw6QDPi6CIvqTo5ZMWpH9QsFetC-CodoZGXQJuWY48_9YLxuXdzwpFYXNjfeRZ/exec';
  if (!URL || URL.indexOf('http') !== 0) return;

  var sid = '';
  try {
    sid = sessionStorage.getItem('rk_sid') || '';
    if (!sid) {
      sid = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
      sessionStorage.setItem('rk_sid', sid);
    }
  } catch (e) { sid = 'n' + Math.random().toString(36).slice(2, 10); }

  var LANG = (function () {
    var l = (navigator.language || 'ko').toLowerCase();
    return l.indexOf('ko') === 0 ? 'ko' : l.split('-')[0].slice(0, 8);
  })();

  var REF = (function () {
    try {
      var m = /[?&]utm_source=([^&]+)/.exec(location.search || '');
      if (m) return decodeURIComponent(m[1]).slice(0, 20);
      if (!document.referrer) return 'direct';
      var h = new URL(document.referrer).hostname;
      if (/naver/.test(h)) return 'naver';
      if (/google/.test(h)) return 'google';
      if (/kakao/.test(h)) return 'kakao';
      if (/daum/.test(h)) return 'daum';
      if (/instagram/.test(h)) return 'instagram';
      if (/youtube/.test(h)) return 'youtube';
      if (/facebook|fb\./.test(h)) return 'facebook';
      if (/band\.us/.test(h)) return 'band';
      return 'other';
    } catch (e) { return 'unknown'; }
  })();

  function topic(t) {
    t = String(t || '');
    if (/폐차|말소/.test(t)) return '폐차';
    if (/타이어|펑크/.test(t)) return '타이어';
    if (/잠금|열쇠/.test(t)) return '잠금';
    if (/배터리|방전|충전/.test(t)) return '배터리';
    if (/수리|판금|도색|공업사/.test(t)) return '수리';
    if (/요금|비용|얼마|가격|견적|할증/.test(t)) return '요금';
    if (/구난|전복|추락|침수|화재|인양|크레인/.test(t)) return '구난';
    if (/견인|렉카|출동|배차/.test(t)) return '견인';
    return '기타';
  }

  function send(type, tp) {
    var body = JSON.stringify({ app: 'rekka24h', type: type, ts: new Date().toISOString(),
      topic: tp || '', lang: LANG, ref: REF, sid: sid });
    try {
      if (navigator.sendBeacon) {
        var b = new Blob([body], { type: 'text/plain;charset=UTF-8' });
        if (navigator.sendBeacon(URL, b)) return;
      }
    } catch (e) {}
    try { fetch(URL, { method: 'POST', mode: 'no-cors', keepalive: true, body: body }); } catch (e) {}
  }
  window.__rkStat = send;

  /* 방문 — 같은 세션에서는 한 번만 */
  try {
    var vk = 'rk_v_' + new Date().toISOString().slice(0, 10);
    if (!sessionStorage.getItem(vk)) { sessionStorage.setItem(vk, '1'); send('visit'); }
  } catch (e) { send('visit'); }

  /* 전화 | 문자 | 지도 링크 클릭 */
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
    if (!a) return;
    var h = (a.getAttribute('href') || '').replace(/[\s-]/g, '');
    if (h.indexOf('tel:') === 0) {
      if (h.indexOf('15994984') > -1) send('call_1599');
      else if (h.indexOf('01049491079') > -1) send('call_1079');
      else if (h.indexOf('01087534982') > -1) send('call_4982');
      else send('call_other');
    } else if (h.indexOf('sms:') === 0) {
      send('sms');
    } else if (/map\.(kakao|naver)\.com/.test(h)) {
      send('map');
    }
  }, true);

  /* 홈 화면(바탕화면) 저장 버튼 | 설치 완료 */
  if (typeof window.openInstallGuide === 'function') {
    var origInstall = window.openInstallGuide;
    window.openInstallGuide = function () {
      send('install_prompt');
      return origInstall.apply(this, arguments);
    };
  }
  window.addEventListener('appinstalled', function () { send('install_done'); });

  /* 음성 상담 시작 — 세션당 한 번 */
  if (typeof window.startListening === 'function') {
    var origListen = window.startListening;
    window.startListening = function () {
      try {
        if (!sessionStorage.getItem('rk_voice')) { sessionStorage.setItem('rk_voice', '1'); send('voice'); }
      } catch (e) { send('voice'); }
      return origListen.apply(this, arguments);
    };
  }

  /* 글로 물어보기 — 질문 유형만 집계(내용은 보내지 않음) */
  if (typeof window.submitVoiceForm === 'function') {
    var origSubmit = window.submitVoiceForm;
    window.submitVoiceForm = function () {
      try {
        var i = document.getElementById('v-input');
        var t = i ? i.value.trim() : '';
        if (t) send('chat', topic(t));
      } catch (e) {}
      return origSubmit.apply(this, arguments);
    };
  }
})();