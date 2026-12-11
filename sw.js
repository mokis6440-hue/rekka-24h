/* 렉카연대 24시 — 홈 화면 앱(PWA) 서비스 워커
   캐시 | 네트워크 중 어느 쪽이 실패해도 페이지는 그대로 열리도록 모든 단계에서 예외를 삼킨다. */
var CACHE = 'rekka-24h-v480';
var CORE = ['./', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './manifest.webmanifest', './assets/greet-arrival.jpg'];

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
      var cached = await caches.match(req);
      if (cached) return cached;
      if (req.mode === 'navigate') {
        var home = await caches.match('./');
        if (home) return home;
      }
      return new Response('', { status: 503, statusText: 'offline' });
    }
  })());
});
