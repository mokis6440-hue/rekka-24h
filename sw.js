/* 렉카연대 24시 — 홈 화면 앱(PWA) 서비스 워커
   캐시 | 네트워크 어느 쪽이 실패해도 페이지는 그대로 열리도록 모든 단계에서 예외를 삼킨다. */
var CACHE = 'rekka-24h-v658';
var CORE = ['./', './index.html', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './manifest.webmanifest', './assets/welcome-guide.mp3', './assets/rekki-home-logo.png', './assets/apps-v608.css', './assets/apps-v608.js', './assets/rk-mood-v608.css', './assets/rk-mood-v608.js', './assets/gate-brief-v609.css', './assets/gate-brief-v609.js', './assets/gate-v611.css', './assets/gate-v611.js', './assets/gate-tv-v611.css', './assets/gate-tv-v611.js', './assets/report-v611.css', './assets/report-v611.js', './assets/admin-v611.css', './assets/admin-v611.js', './assets/apps-v611.css', './assets/nav-v611.css', './assets/nav-v611.js', './assets/onelink-v614.css', './assets/onelink-v614.js', './assets/tv-extra-v614.js', './assets/tv-remote-v621.css', './assets/tv-remote-v621.js', './assets/yt-official-v622.js', './assets/wx-gx-v616.css', './assets/wx-gx-v616.js', ''./assets/rk-live-v652.css', './assets/rk-live-v652.js', './assets/rekki-3d-body.png', './assets/rekki-hand.png', './assets/rekki-paw-wipe.png', './assets/rekki-paw-wipe-v620.png', './assets/rekki-guard-deny.mp4', './assets/gate-v604.css', './assets/gate-v604.js', './assets/menu-v610.css', './assets/menu-v610.js', './assets/rekka-pamphlet-v614-portrait.png', './assets/rekka-pamphlet-v614-landscape.png', './assets/rekka-promo-poster-v1.jpg', './assets/rekka-v612-onelink-clip.mp4', './assets/rk-split-v622.css', './assets/rk-split-v622.js', './assets/split-v622-2-s.jpg', './assets/split-v622-3-s.jpg', './assets/split-v622-4-s.jpg', './assets/split-v622-ch4-s.jpg', './assets/split-v622-expand-s.jpg', './assets/split-v622-full-s.jpg','./assets/boot/h/ad-ctr-sheet.html','./assets/boot/h/ad-pam-sheet.html','./assets/boot/h/ad-prod-sheet.html','./assets/boot/h/ad-sheet.html','./assets/boot/h/admin-sheet.html','./assets/boot/h/below-fold.html','./assets/boot/h/bf-guide-sheet.html','./assets/boot/h/cam-sheet.html','./assets/boot/h/cctv-guide.html','./assets/boot/h/cctv-sheet.html','./assets/boot/h/customer-reg-sheet.html','./assets/boot/h/dsp-sheet.html','./assets/boot/h/group-loc-sheet.html','./assets/boot/h/guide-sheet.html','./assets/boot/h/loc-sheet.html','./assets/boot/h/love-stage.html','./assets/boot/h/partner-reg-sheet.html','./assets/boot/h/proxy-sheet.html','./assets/boot/h/prt-benefit-sheet.html','./assets/boot/h/radio-sheet.html','./assets/boot/h/rk-camguide-sheet.html','./assets/boot/h/rk-fb-sheet.html','./assets/boot/h/rk-fleet-sheet.html','./assets/boot/h/rk-now-sheet.html','./assets/boot/h/rk-voicedial.html','./assets/boot/h/rkacc-sheet.html','./assets/boot/h/rkl-sheet.html','./assets/boot/h/shop-search-sheet.html','./assets/boot/h/tr-sheet.html','./assets/boot/h/veh-share-sheet.html','./assets/boot/h/vision-sheet.html','./rkb-s1497.css','./rkb-s17293.css','./assets/boot/m17451.js','./assets/boot/m17915.js','./rkb-s20197.css','./assets/boot/m21332.js','./assets/boot/m25209a.js','./assets/boot/m25209b.js','./assets/boot/m25209c.js','./assets/boot/m25209d.js','./assets/boot/m25209e.js','./assets/boot/m25209f.js','./assets/boot/m56854.js','./assets/boot/m58221a.js','./assets/boot/m58221b.js','./assets/boot/m67768.js','./assets/boot/m67954.js','./assets/boot/m68077.js','./assets/boot/m70181.js','./assets/boot/m70760.js','./assets/boot/m72310.js','./assets/boot/m72652.js','./assets/boot/m73158.js','./assets/boot/m73327.js','./assets/boot/m75898.js','./assets/boot/m76033.js','./assets/boot/m77236.js','./assets/boot/m77482.js','./assets/boot/m79754.js','./rkb-s80401.css','./rkb-s81117.css','./assets/boot/m81541.js','./rkb-s82209.css','./assets/boot/m82251.js','./rkb-s82388.css','./rkb-s82394.css','./assets/boot/m82402.js','./assets/boot/m82433.js','./rkb-s82660.css','./rkb-s82671.css','./assets/boot/m83029.js','./assets/boot/m83066.js','./rkb-s83088.css','./assets/boot/m83399.js','./rkb-s83953.css','./assets/boot/m84333.js','./assets/boot/m84508.js','./rkb-s84712.css','./rkb-s84758.css','./assets/boot/m84808.js','./rkb-s84850.css','./rkb-s84953.css','./assets/boot/m85025.js','./assets/boot/m85240.js','./assets/boot/m85303.js','./rkb-s85620.css','./assets/boot/m85914.js','./assets/boot/m86425.js','./assets/boot/m86705.js','./rkb-s86806.css','./assets/boot/m87111.js','./assets/boot/m87418.js','./rkb-s87578.css','./assets/boot/m87701.js','./assets/boot/m87788.js','./rkb-s88225.css','./rkb-s88440.css','./rkb-s88532.css','./rkb-s88577.css','./assets/boot/m88619.js','./rkb-s88683.css','./assets/boot/m88722.js','./rkb-s88939.css','./assets/boot/m89191.js','./assets/boot/m89442.js','./rkb-s89715.css','./rkb-s89809.css','./assets/boot/m89853.js','./rkb-s90797.css','./assets/boot/m90951.js','./rkb-s91197.css','./rkb-s91264.css','./rkb-s91299.css','./assets/boot/m91342.js','./assets/boot/m91534.js','./assets/boot/m94159.js','./rkb-s94376.css','./assets/boot/m95274.js','./rkb-s95295.css','./assets/boot/m95536.js','./assets/boot/m98922.js','./rkb-s98936.css','./assets/boot/m99089.js','./assets/boot/m100837.js','./assets/boot/m101008.js','./rkb-s101286.css','./assets/boot/m101294.js','./assets/rkb-eager.css','./assets/rkb-eager.js','./assets/opt/guide-call-720.webp','./assets/opt/guide-fee-720.webp','./assets/opt/guide-install-720.webp','./assets/opt/guide-photo-720.webp','./assets/opt/guide-role-720.webp','./assets/opt/guide-talk-720.webp','./assets/opt/logo-boot-224.webp','./assets/opt/logo-orb-208.webp','./assets/opt/rekka-promo-poster-v1-720.webp','./assets/opt/rekki-3d-base-512.webp','./assets/opt/rekki-3d-pin-160.webp','./assets/opt/rekki-home-logo-160.webp','./assets/opt/rekki-hook-mascot-320.webp','./assets/opt/rekki-mascot-224.webp','./assets/opt/tv-poster-night-720.webp'];
/* v547 — 캐시도 없고 네트워크도 끊겼을 때 보여 주는 안내 화면(흰 화면 대신) */
var OFFLINE_HTML = '<!doctype html><html lang="ko"><head><meta charset="utf-8">'
  + '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">'
  + '<title>렉카연대 24시 — 연결 확인</title>'
  + '<style>'
  + 'html,body{margin:0;height:100%;}'
  + 'body{display:flex;align-items:center;justify-content:center;background-image:linear-gradient(180deg,#f0f9ff,#e0f2fe);'
  + "font-family:Pretendard,'Noto Sans KR',-apple-system,BlinkMacSystemFont,system-ui,sans-serif;color:#0c4a6e;padding:22px;}"
  + '.box{width:100%;max-width:340px;text-align:center;background:#fff;border:1px solid #bae6fd;border-radius:20px;'
  + 'padding:26px 20px;box-shadow:0 10px 28px rgba(2,132,199,.14);}'
  + '.ico{display:inline-flex;align-items:center;justify-content:center;width:52px;height:52px;border-radius:16px;'
  + 'background-image:linear-gradient(135deg,#38bdf8,#0284c7);color:#fff;margin-bottom:12px;}'
  + 'h1{margin:0 0 8px;font-size:17px;font-weight:900;letter-spacing:-.4px;}'
  + 'p{margin:0 0 16px;font-size:13px;font-weight:700;line-height:1.6;color:#0369a1;word-break:keep-all;}'
  + 'a{display:block;padding:13px;border-radius:14px;background-image:linear-gradient(135deg,#0ea5e9,#0369a1);'
  + 'color:#fff;font-size:14px;font-weight:900;text-decoration:none;}'
  + 'a:active{transform:scale(.98);}'
  + '.tel{margin-top:10px;font-size:12.5px;font-weight:800;color:#0369a1;}'
  + '</style></head><body><div class="box">'
  + '<span class="ico"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" '
  + 'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/>'
  + '<path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg></span>'
  + '<h1>잠시 연결이 원활하지 않습니다</h1>'
  + '<p>전파가 약하거나 인터넷이 잠깐 끊겼습니다.<br>아래 [다시 시도]를 눌러 주세요.</p>'
  + '<a href="./?v=593" onclick="location.reload();return false;">다시 시도</a>'
  + '<div class="tel">긴급출동 1599-4984</div>'
  + '</div></body></html>';


self.addEventListener('install', function (event) {
  event.waitUntil((async function () {
    try {
      var cache = await caches.open(CACHE);
      await Promise.allSettled(CORE.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' }));
      }));
    } catch (err) { /* 캐시 실패는 설치를 막지 않는다 */ }
    try { await self.skipWaiting(); } catch (err) {}
  })());
});

self.addEventListener('activate', function (event) {
  event.waitUntil((async function () {
    try {
      var keys = await caches.keys();
      await Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) {
        return caches.delete(k);
      }));
    } catch (err) {}
    try { await self.clients.claim(); } catch (err) {}
  })());
});

/* v614 — 새 워커가 대기 중이면 화면에서 바로 교체(skipWaiting) 요청을 보낼 수 있게 한다 */
self.addEventListener('message', function (event) {
  try {
    if (event && event.data && (event.data === 'SKIP_WAITING' || event.data.type === 'SKIP_WAITING')) {
      self.skipWaiting();
    }
  } catch (e) {}
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== self.location.origin) return; /* 외부 요청은 손대지 않는다 */

  event.respondWith((async function () {
    try {
      /* 화면(HTML)은 브라우저 HTTP 캐시를 건너뛰고 항상 새로 받아 온다 (#22699 · v40)
         — 새 버전을 올려도 예전 화면이 남아 있지 않게 */
      var res = req.mode === 'navigate'
        ? await fetch(new Request(req.url, { cache: 'reload', credentials: 'same-origin' }))
        : await fetch(req);
      if (res && res.ok && res.type === 'basic') {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { return c.put(req, copy); }).catch(function () {});
      }
      return res;
    } catch (err) {
      /* v547 — 전파가 약해도 흰 화면(백지)이 되지 않게:
         요청 그대로 → 캐시된 index.html → 안내 화면 순서로 돌려준다. */
      try {
        var cached = await caches.match(req);
        if (cached) return cached;
      } catch (eCm) {}
      if (req.mode === 'navigate') {
        try {
          var home = (await caches.match('./')) || (await caches.match('./index.html'));
          if (home) return home;
        } catch (eHm) {}
        try {
          var keys2 = await caches.keys();
          for (var i2 = 0; i2 < keys2.length; i2++) {
            var c2 = await caches.open(keys2[i2]);
            var idx = (await c2.match('./index.html')) || (await c2.match('./'));
            if (idx) return idx;
          }
        } catch (eK2) {}
        return new Response(OFFLINE_HTML, {
          status: 200,
          headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' }
        });
      }
      return new Response('', { status: 503, statusText: 'offline' });
    }
  })());
});
