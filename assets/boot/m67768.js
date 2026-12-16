/* m67768 — index.html L67768 에서 분리 (v621) */
(function () {
  var deferred = null;
  var btn = document.getElementById('install-btn');
  var sheet = document.getElementById('install-sheet');

  var INSTALLED_KEY = 'rk_installed';
  function isStandalone() {
    try {
      if (window.matchMedia && (
        window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches ||
        window.matchMedia('(display-mode: minimal-ui)').matches
      )) return true;
    } catch (e) {}
    if (window.navigator && window.navigator.standalone === true) return true;
    try { if (document.referrer && document.referrer.indexOf('android-app://') === 0) return true; } catch (e) {}
    try { if (localStorage.getItem(INSTALLED_KEY) === '1') return true; } catch (e) {}
    return false;
  }
  function hideInstall() {
    document.body.classList.add('standalone');
    var b = document.getElementById('install-bar');
    if (b) b.hidden = true;
  }
  /* 기기에 맞는 설치 단계 — 카톡 | 네이버 인앱 3단계 · 아이폰 2단계 · 안드로이드 2단계 (#22144) */
  function uaStr() { return navigator.userAgent || ''; }
  function isInApp() { return /KAKAOTALK|NAVER|DaumApps|FB_IAB|FBAN|Instagram|Line\/|Snapchat/i.test(uaStr()); }
  function isiOS() {
    return /iPhone|iPad|iPod/i.test(uaStr())
      || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  }
  function stepsFor() {
    if (isInApp()) return [
      ['', '<b>지금은 카톡 | 네이버 안</b>이라 바로 설치는 안 돼요.', '오른쪽 위 <b>⋮</b> → <b>다른 브라우저로 열기</b>를 눌러 주세요.'],
      ['', '크롬 | 사파리에서 이 주소를 다시 열어 주세요.', 'mokis6440-hue.github.io/rekka-24h'],
      ['', '브라우저 오른쪽 위 <b>⋮</b> → <b>홈 화면에 추가</b>', '바탕화면 아이콘으로 바로 열립니다.']
    ];
    if (isiOS()) return [
      ['', '화면 아래 <b>공유(□↑)</b> 버튼을 누르세요.', ''],
      ['', '<b>‘홈 화면에 추가’</b>를 선택하면 끝!', '바탕화면 아이콘으로 바로 열립니다.']
    ];
    return [
      ['', '오른쪽 위 <b>⋮</b> 메뉴를 누르세요.', ''],
      ['', '<b>‘앱 설치’ | ‘홈 화면에 추가’</b>를 선택하면 끝!', '바탕화면 아이콘으로 바로 열립니다.']
    ];
  }
  function fillSteps() {
    var ul = document.getElementById('is-steps');
    if (!ul) return;
    var rows = stepsFor(), html = '';
    for (var i = 0; i < rows.length; i++) {
      html += '<li><span class="is-ico" aria-hidden="true">' + rows[i][0] + '</span><span>' + rows[i][1]
        + (rows[i][2] ? '<br><small style="opacity:.78;font-weight:600">' + rows[i][2] + '</small>' : '') + '</span></li>';
    }
    ul.innerHTML = html;
  }
  function showSheet() {
    if (!sheet) return;
    fillSteps();
    sheet.hidden = false;
    if (window.rkPush) window.rkPush('install');
    var ok = sheet.querySelector('.is-ok');
    if (ok) { try { ok.focus({ preventScroll: true }); } catch (e) {} }
  }

  window.closeInstallGuide = function () {
    if (!sheet) return;
    sheet.hidden = true;
    if (window.rkView === 'install' && window.rkBack) window.rkBack();   /* 히스토리도 한 칸 되돌린다 */
    if (btn) { try { btn.focus({ preventScroll: true }); } catch (e) {} }
  };

  /* 안드로이드 크롬 등 설치 프롬프트가 잡혀 있으면 원터치 설치,
     아니면(iOS Safari | 인앱 브라우저) 단계 안내 시트를 보여 준다. */
  window.openInstallGuide = function () {
    if (deferred) {
      var p = deferred;
      deferred = null; /* 프롬프트는 한 번만 쓴다 */
      try { p.prompt(); } catch (e) { showSheet(); return; }
      if (p.userChoice && p.userChoice.then) {
        p.userChoice.then(function (res) {
          if (res && res.outcome === 'accepted') hideInstall();
        }, function () {});
      }
      return;
    }
    showSheet();
  };

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    deferred = e;
  });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    try { localStorage.setItem(INSTALLED_KEY, '1'); } catch (e) {}
    hideInstall();
    if (typeof barRefresh === 'function') barRefresh();
  });

  /* ── 상단 설치 배너 — 홈 화면 앱이 아닌 브라우저로 처음 온 사람에게만 (#22144) ── */
  var bar = document.getElementById('install-bar');
  var HIDE_KEY = 'rk_install_hide_at';
  function barSnoozed() {
    try {
      var t = parseInt(localStorage.getItem(HIDE_KEY) || '0', 10);
      return !!t && (Date.now() - t) < 7 * 24 * 3600 * 1000;   /*  누르면 7일간 숨김 */
    } catch (e) { return false; }
  }
  function barRefresh() {
    if (!bar) return;
    if (window.__rkBarEarly && !bar.hidden) return;   /* v62 — 첫 페인트 전에 이미 켰다 */
    bar.hidden = !!(isStandalone() || barSnoozed());
  }
  window.rkInstallHide = function () {
    try { localStorage.setItem(HIDE_KEY, String(Date.now())); } catch (e) {}
    if (bar) bar.hidden = true;
    setToast('설치 안내를 잠시 숨겼어요. 아래 ‘홈 화면에 바로 저장’에서 언제든 다시 할 수 있어요.');
    setTimeout(function () { setToast(''); }, 2800);
  };
  window.rkInstallCta = function () {
    if (deferred) { window.openInstallGuide(); return; }   /* 안드로이드 크롬 — 바로 설치 팝업 */
    showSheet();                                          /* 카톡 | 네이버 | 아이폰 — 단계 안내 */
  };
  barRefresh();
  window.addEventListener('pageshow', barRefresh);

  /* 이미 앱(standalone)으로 열린 경우 설치 버튼을 감춘다 */
  if (isStandalone()) hideInstall();
  /* 브라우저로 열었더라도 기기에 이미 홈 화면 앱/플레이 스토어 앱이 설치돼 있으면 팝업 숨김 */
  try {
    if (typeof navigator.getInstalledRelatedApps === 'function') {
      navigator.getInstalledRelatedApps().then(function (apps) {
        if (apps && apps.length > 0) {
          try { localStorage.setItem(INSTALLED_KEY, '1'); } catch (e) {}
          hideInstall();
          if (typeof barRefresh === 'function') barRefresh();
        }
      }).catch(function () {});
    }
  } catch (eRel) {}

  /* 서비스 워커 등록 — 실패해도 화면 동작에는 영향이 없다.
     새 버전이 올라오면 곰바로 바꿔 끼운다(#22699 · v40):
     ① 열 때마다·화면으로 돌아올 때마다·한 시간마다 sw.js 갱신 확인
     ② 새 워커가 제어를 잡으면(controllerchange) 화면을 한 번만 다시 불러 최신 화면으로 전환 */
  try {
    var okProto = location.protocol === 'https:' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    if ('serviceWorker' in navigator && okProto) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
          try { reg.update(); } catch (e) {}
          /* v614 — 새 워커가 설치되면 기다리지 않고 바로 최신 판으로 (옛 캐시 붙잡힘 방지) */
          try {
            var kick = function (w) { try { if (w && w.state === 'installed') w.postMessage('SKIP_WAITING'); } catch (eK) {} };
            kick(reg.waiting);
            reg.addEventListener('updatefound', function () { kick(reg.installing); });
          } catch (eKick) {}
          try {
            setInterval(function () { try { if (reg && reg.update) reg.update()['catch'](function () {}); } catch (eU0) {} }, 3600000);
            document.addEventListener('visibilitychange', function () {
              if (document.visibilityState === 'visible') { try { if (reg && reg.update) reg.update()['catch'](function () {}); } catch (eU1) {} }
            });
          } catch (e) {}
        }).catch(function () {});
        var hadController = !!navigator.serviceWorker.controller;
        var swapped = false;
        navigator.serviceWorker.addEventListener('controllerchange', function () {
          if (!hadController || swapped) return;   /* 첫 설치(제어 없음→있음)는 새로고침하지 않는다 */
          swapped = true;
          try { location.reload(); } catch (e) {}
        });
      });
    }
  } catch (e) {}
})();
(function () {
  try { wxThemeApply(); } catch (e) {}   /* v62 — 밤·계절은 날씨와 무관하므로 즉시 깔아 둔다 */
  function go() { try { wxHeroBegin(); } catch (e) {} }
  if (document.readyState === 'complete') setTimeout(go, 500);
  else window.addEventListener('load', function () { setTimeout(go, 500); });
})();