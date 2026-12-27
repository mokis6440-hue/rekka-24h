/* ══════════════════════════════════════════════════════════════════════════
   v655 → v790 (사장님 지시 2026-12-18 · 실기기 캡처 1000034110)
     「마이크·카메라·위치 모두 허용됨인데도 팝업이 떠 있음」 → 「필요한 사항에서 팝업 꼭 띄우게」
       ① 세 가지가 이미 «허용됨»이면 앱을 열 때 권한 팝업을 «절대» 띄우지 않는다.
       ② 첫 화면부터 다짜고짜 막지 않는다 — 실제로 그 기능(음성대화·카메라·내 위치/CCTV)을
          누르는 «필요한 순간»에, 그 권한이 아직 허용 전일 때만 팝업을 띄운다.
       ③ 브라우저가 상태를 '알 수 없음'으로 주는 경우에도, 이 폰에서 한 번 허용한 기록이 있으면
          다시 묻지 않는다(성가신 반복 팝업 금지).
   이모지 금지 — 그림문자 없이 SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkPerm790) return;
  window.__rkPerm790 = 1;

  var MEM = 'rk-perm-ok790';
  var NAME = { mic: 'microphone', cam: 'camera', geo: 'geolocation' };
  var TX = { mic: '마이크', cam: '카메라', geo: '위치' };

  function $(id) { return document.getElementById(id); }
  function toast(m) { try { if (typeof window.setToast === 'function') setToast(m); } catch (e) {} }
  function mem() { try { return JSON.parse(localStorage.getItem(MEM) || '{}') || {}; } catch (e) { return {}; } }
  function mark(kind, ok) {
    try { var m = mem(); m[kind] = ok ? 1 : 0; localStorage.setItem(MEM, JSON.stringify(m)); } catch (e) {}
  }
  function known(kind) { var m = mem(); return m[kind] === 1 ? 'granted' : (m[kind] === 0 ? '' : ''); }

  function stateOf(name) {
    return new Promise(function (res) {
      try {
        if (!navigator.permissions || !navigator.permissions.query) return res('unknown');
        navigator.permissions.query({ name: name }).then(function (p) { res(p.state); },
          function () { res('unknown'); });
      } catch (e) { res('unknown'); }
    });
  }

  /* 그 자리에서 브라우저 권한 창을 실제로 띄운다
     v797 — Android WebView·Chrome Custom Tab 에서 권한 창이 무응답이면 버튼이 «허용 창을 띄우는 중…»
     에서 영원히 멈추지 않도록 4초 타임아웃 안전장치 (늦게 응답이 와도 한 번만 결과를 낸다) */
  var ASK_MS = 4000;
  function ask(kind) {
    return new Promise(function (res) {
      var done = false;
      var tm = 0;
      function fin(ok) {
        if (done) return;
        done = true;
        if (tm) { try { clearTimeout(tm); } catch (e0) {} }
        res(!!ok);
      }
      tm = setTimeout(function () { fin(false); }, ASK_MS);
      if (kind === 'geo') {
        try {
          if (!navigator.geolocation) return fin(false);
          navigator.geolocation.getCurrentPosition(function () { fin(true); }, function () { fin(false); },
            { enableHighAccuracy: false, timeout: 3800, maximumAge: 60000 });
        } catch (e) { fin(false); }
        return;
      }
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return fin(false);
        var c = kind === 'cam' ? { video: true } : { audio: true };
        navigator.mediaDevices.getUserMedia(c).then(function (st) {
          try { st.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
          fin(true);
        })['catch'](function () { fin(false); });
      } catch (e2) { fin(false); }
    });
  }

  function guideToast(kind) {
    toast(TX[kind] + ' 권한이 허용되지 않았어요 — 주소창 자물쇠 → 권한에서 ' + TX[kind] + '를 허용으로 바꿔 주세요.');
  }
  function denyGuideHtml(kind) {
    return '<b>이미 차단되어 있으면 이렇게 푸세요</b>'
      + '<span>① 주소창 왼쪽 <b>자물쇠</b> 모양을 누릅니다</span>'
      + '<span>② <b>권한</b> → <b>' + TX[kind] + '</b>를 <b>허용</b>으로 바꾸고 새로 고칩니다</span>';
  }
  function showDenyGuide(d, kind) {
    if (!d) return;
    var st = d.querySelector('.rkp-st');
    if (st) { st.textContent = '차단됨'; st.className = 'rkp-st no'; }
    if (!d.querySelector('.rkp-deny')) {
      var box = document.createElement('div');
      box.className = 'rkp-deny';
      box.innerHTML = denyGuideHtml(kind);
      var later = d.querySelector('.rkp-later');
      if (later && later.parentNode) later.parentNode.insertBefore(box, later);
      else d.querySelector('.rkp-card').appendChild(box);
    }
  }

  function describe(kind) {
    if (kind === 'mic') return '레키가 말을 들으려면 마이크만 허용해 주세요.\n카메라와 위치는 필요할 때 따로 여쭤볼게요.';
    if (kind === 'cam') return '현장 사진·등록증을 찍으려면 카메라를 한 번만 허용해 주세요.';
    return '현위치·가까운 도로 CCTV를 보려면 위치를 한 번만 허용해 주세요.';
  }
  function iconOf(kind) {
    if (kind === 'mic') return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3z"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>';
    if (kind === 'cam') return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.7l1.2-1.7h6.2L16 6h2.5A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/><circle cx="12" cy="12.4" r="3.4"/></svg>';
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>';
  }

  /* 팝업 — «지금 필요한 권한»만 한 줄로 */
  function shell(kind, denied, onDone) {
    var old = $('rk-perm');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var d = document.createElement('div');
    d.id = 'rk-perm';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', TX[kind] + ' 허용 안내');
    d.innerHTML = '<div class="rkp-card">'
      + '<b class="rkp-ttl">' + TX[kind] + ' 허용이 필요해요</b>'
      + '<p class="rkp-sub" style="white-space:pre-line">' + describe(kind) + '</p>'
      + '<div class="rkp-row"><span class="rkp-ico">' + iconOf(kind) + '</span>'
      + '<span class="rkp-tx"><b>' + TX[kind] + '</b><i>' + (kind === 'mic' ? '말로 묻기 · 음성 통화' : kind === 'cam' ? '현장 사진 · 등록증 자동 입력' : '현위치 · 가까운 도로 CCTV') + '</i></span>'
      + '<span class="rkp-st ' + (denied ? 'no' : 'wait') + '">' + (denied ? '차단됨' : '확인 필요') + '</span></div>'
      + '<button type="button" class="rkp-go" id="rkp-go">한 번에 허용하기</button>'
      + (denied ? '<div class="rkp-deny">' + denyGuideHtml(kind) + '</div>' : '')
      + '<button type="button" class="rkp-later" id="rkp-later">나중에 할게요</button>'
      + '</div>';
    document.body.appendChild(d);
    $('rkp-later').addEventListener('click', function () { if (d.parentNode) d.parentNode.removeChild(d); });
    $('rkp-go').addEventListener('click', function () {
      var b = $('rkp-go');
      var name = NAME[kind];
      function resetBtn() { if (b) { b.disabled = false; b.textContent = '한 번에 허용하기'; } }
      if (b && b.disabled) return;                 /* 두 번 톡 방지 */
      stateOf(name).then(function (s0) {
        /* 이미 차단(denied) — 허용 창도 안 뜬다 → 안내 토스트 + 차단 안내로 바꾼다 */
        if (s0 === 'denied') {
          mark(kind, 0);
          showDenyGuide(d, kind);
          resetBtn();
          toast(TX[kind] + ' 권한이 이미 차단되어 있어요 — 주소창 자물쇠 → 권한 → ' + TX[kind] + '를 허용으로 바꿔 주세요.');
          return;
        }
        if (b) { b.disabled = true; b.textContent = '허용 창을 띄우는 중…'; }
        ask(kind).then(function (ok) {
          mark(kind, ok);
          if (ok) {
            if (d.parentNode) d.parentNode.removeChild(d);
            toast(TX[kind] + ' 권한을 허용했습니다 — 다시 눌러 주세요.');
            if (onDone) { try { onDone(); } catch (e) {} }
            return;
          }
          /* 4초 안에 응답이 없었거나 거절 — 버튼을 반드시 되돌리고 다시 안내한다 */
          stateOf(name).then(function (s1) {
            resetBtn();
            if (s1 === 'denied') {
              showDenyGuide(d, kind);
              toast(TX[kind] + ' 권한이 이미 차단되어 있어요 — 주소창 자물쇠 → 권한 → ' + TX[kind] + '를 허용으로 바꿔 주세요.');
            } else {
              if (s1 === 'granted') {
                mark(kind, 1);
                if (d.parentNode) d.parentNode.removeChild(d);
                toast(TX[kind] + ' 권한을 허용했습니다 — 다시 눌러 주세요.');
                if (onDone) { try { onDone(); } catch (eG) {} }
                return;
              }
              guideToast(kind);
            }
          });
        });
      });
    });
    return d;
  }

  /* 필요한 순간에만 — 이미 허용됨이면 팝업 없이 그대로 진행 */
  function need(kind, go) {
    var name = NAME[kind];
    return stateOf(name).then(function (s) {
      if (s === 'granted') { mark(kind, 1); if (go) go(); return true; }
      if (s === 'prompt' || s === 'unknown') {
        /* 이 폰에서 이미 허용한 기록이 있으면 조용히 진행 */
        if (known(kind) === 'granted') { if (go) go(); return true; }
        return ask(kind).then(function (ok) {
          mark(kind, ok);
          if (ok) { if (go) go(); return true; }
          return stateOf(name).then(function (s2) {
            if (s2 === 'denied') { mark(kind, 0); shell(kind, true); guideToast(kind); return false; }
            if (s2 === 'granted') { mark(kind, 1); if (go) go(); return true; }
            shell(kind, false); guideToast(kind); return false;
          });
        });
      }
      /* denied */
      mark(kind, 0);
      shell(kind, true);
      return false;
    })['catch'](function () { if (go) go(); return true; });
  }

  /* 기능을 누르는 순간에만 검사 — 이미 허용돼 있으면 아무것도 띄우지 않는다 */
  function wrap(name, kind, gate) {
    var o = window[name];
    if (typeof o !== 'function' || o.__rkPerm790) return;
    var w = function () {
      var self = this, args = arguments;
      var st = null;
      try { st = o.__rkPermSt; } catch (e) {}
      need(kind, function () { try { o.apply(self, args); } catch (e0) {} });
      return true;
    };
    w.__rkPerm790 = 1;
    try { window[name] = w; } catch (e) {}
  }
  function wrapLater() {
    wrap('rkVsOpen', 'mic');        /* 레키 음성 대화(마이크) */
    wrap('rkCamOpen', 'cam');       /* 현장 카메라 */
    wrap('openLocTrack', 'geo');    /* 내 위치 · 위치 송출 */
    wrap('rkCctvOpen', 'geo');      /* 가까운 도로 CCTV */
  }

  /* 권한이 필요한 사람에게만, 그때 띄우는 창 — 바깥에서 부르는 통로 그대로 */
  window.rkPerm655 = { open: function (denied) { return shell('mic', denied === true); }, need: need };

  /* 앱을 열 때는 «아무것도 띄우지 않는다» — 세 가지가 다 허용돼 있으면 당연히, 아니어도 기능을 누를 때 */
  setTimeout(wrapLater, 1500);
  setTimeout(wrapLater, 4500);
  setTimeout(wrapLater, 9000);
})();
