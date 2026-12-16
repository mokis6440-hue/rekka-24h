/* ══════════════════════════════════════════════════════════════════════════
   v655 (사장님 지시 1차) — 웹에서 마이크·카메라·위치가 막혀 "안 되는" 일이 없게
     · 앱을 열면 세 가지 권한 상태를 살펴보고, 아직 허용 전이면 안내 창을 먼저 띄운다
     · [한 번에 허용하기] → 마이크·카메라·위치 권한 팝업을 그 자리에서 띄운다
     · 이미 브라우저에서 '차단'된 경우엔 주소창 자물쇠 → 권한 → 허용 2줄 안내
   이모지 금지 — 그림문자 없이 SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkPerm655) return;
  window.__rkPerm655 = 1;
  var SHOWN = 0;

  function $(id) { return document.getElementById(id); }
  function stateOf(name) {
    return new Promise(function (res) {
      try {
        if (!navigator.permissions || !navigator.permissions.query) return res('unknown');
        navigator.permissions.query({name: name}).then(function (p) { res(p.state); },
          function () { res('unknown'); });
      } catch (e) { res('unknown'); }
    });
  }

  function shell(rows, denied) {
    var d = $('rk-perm');
    if (d) d.parentNode.removeChild(d);
    d = document.createElement('div');
    d.id = 'rk-perm';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '마이크·카메라·위치 허용 안내');
    var line = '';
    for (var i = 0; i < rows.length; i++) {
      line += '<div class="rkp-row"><span class="rkp-ico">' + rows[i].ico + '</span>'
        + '<span class="rkp-tx"><b>' + rows[i].t + '</b><i>' + rows[i].s + '</i></span>'
        + '<span class="rkp-st ' + rows[i].st + '">' + rows[i].stTx + '</span></div>';
    }
    d.innerHTML = '<div class="rkp-card">'
      + '<b class="rkp-ttl">마이크 · 카메라 · 위치 허용이 필요해요</b>'
      + '<p class="rkp-sub">레키와 통화하고, 현장 카메라로 찍고, 지금 위치를 찾으려면 아래 세 가지를 한 번만 허용해 주세요.</p>'
      + line
      + '<button type="button" class="rkp-go" id="rkp-go">한 번에 허용하기</button>'
      + (denied
        ? '<div class="rkp-deny"><b>이미 차단되어 있으면 이렇게 푸세요</b>'
          + '<span>① 주소창 왼쪽 <b>자물쇠</b> 모양을 누릅니다</span>'
          + '<span>② <b>권한</b> → <b>카메라 · 마이크 · 위치</b>를 <b>허용</b>으로 바꾸고 새로 고칩니다</span></div>'
        : '')
      + '<button type="button" class="rkp-later" id="rkp-later">나중에 할게요</button>'
      + '</div>';
    document.body.appendChild(d);
    $('rkp-later').addEventListener('click', function () { d.parentNode.removeChild(d); });
    $('rkp-go').addEventListener('click', function () {
      var btn = $('rkp-go');
      if (btn) { btn.disabled = true; btn.textContent = '허용 창을 띄우는 중…'; }
      var done = 0, need = 0;
      function fin() {
        done++;
        if (done >= need) {
          try { if (typeof window.setToast === 'function') window.setToast('권한을 확인했습니다 — 다시 시도해 보세요.'); } catch (e) {}
          if (d.parentNode) d.parentNode.removeChild(d);
        }
      }
      /* 카메라 + 마이크 */
      try {
        need++;
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          navigator.mediaDevices.getUserMedia({audio: true, video: true}).then(function (st) {
            try { st.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
            fin();
          })['catch'](function () { fin(); });
        } else fin();
      } catch (e) { fin(); }
      /* 위치 */
      try {
        need++;
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(function () { fin(); }, function () { fin(); },
            {enableHighAccuracy: false, timeout: 8000, maximumAge: 60000});
        } else fin();
      } catch (e2) { fin(); }
    });
  }

  function st(s) { return s === 'granted' ? 'ok' : s === 'denied' ? 'no' : 'wait'; }
  function stTx(s) { return s === 'granted' ? '허용됨' : s === 'denied' ? '차단됨' : '확인 필요'; }
  function openDialog(forceDeny) {
    return Promise.all([stateOf('microphone'), stateOf('camera'), stateOf('geolocation')]).then(function (r) {
      var mic = r[0], cam = r[1], geo = r[2];
      var denied = forceDeny === true || mic === 'denied' || cam === 'denied' || geo === 'denied';
      shell([
        {ico: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3z"/><path d="M5 11a7 7 0 0 0 14 0"/><path d="M12 18v3"/></svg>',
         t: '마이크', s: '레키에게 말로 물어보기 · 음성 통화', st: st(mic), stTx: stTx(mic)},
        {ico: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.7l1.2-1.7h6.2L16 6h2.5A2.5 2.5 0 0 1 21 8.5v8A2.5 2.5 0 0 1 18.5 19h-13A2.5 2.5 0 0 1 3 16.5z"/><circle cx="12" cy="12.4" r="3.4"/></svg>',
         t: '카메라', s: '현장 사진 · 손글씨 · 등록증 자동 입력', st: st(cam), stTx: stTx(cam)},
        {ico: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
         t: '위치', s: '현위치 · 가까운 도로 CCTV · 출동 접수', st: st(geo), stTx: stTx(geo)}
      ], denied);
    });
  }
  /* v711 — 레키가 "권한이 꺼져 있어요! 허용하기 버튼을 눌러 주세요" 할 때 화면에 그 버튼을 바로 띄운다 */
  window.rkPerm655 = { open: function (denied) { try { return openDialog(denied); } catch (e) {} } };

  function boot() {
    if (SHOWN) return;
    Promise.all([stateOf('microphone'), stateOf('camera'), stateOf('geolocation')]).then(function (r) {
      var mic = r[0], cam = r[1], geo = r[2];
      if (mic === 'granted' && cam === 'granted' && geo === 'granted') return;
      SHOWN = 1;
      var denied = (mic === 'denied' || cam === 'denied' || geo === 'denied');
      openDialog(denied);
    });
  }
  try {
    if (document.readyState === 'complete') setTimeout(boot, 1200);
    else window.addEventListener('load', function () { setTimeout(boot, 1200); });
  } catch (e) {}
})();
