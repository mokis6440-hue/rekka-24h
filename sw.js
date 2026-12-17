/* 렉카연대 24시 — 홈 화면 앱(PWA) 서비스 워커
   캐시 | 네트워크 어느 쪽이 실패해도 페이지는 그대로 열리도록 모든 단계에서 예외를 삼킨다. */
<<<<<<< HEAD
var CACHE = 'rekka-24h-v762';
var CORE = ['./', './index.html', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './manifest.webmanifest', './assets/welcome-guide.mp3', './assets/rekki-home-logo.png', './assets/apps-v608.css', './assets/apps-v608.js', './assets/rk-mood-v608.css', './assets/rk-mood-v608.js', './assets/gate-brief-v609.css', './assets/gate-brief-v609.js', './assets/gate-v611.css', './assets/gate-v611.js', './assets/gate-tv-v611.css', './assets/gate-tv-v611.js', './assets/report-v611.css', './assets/report-v611.js', './assets/admin-v611.css', './assets/admin-v611.js', './assets/apps-v611.css', './assets/nav-v611.css', './assets/nav-v611.js', './assets/onelink-v614.css', './assets/onelink-v614.js', './assets/tv-extra-v614.js', './assets/tv-remote-v621.css', './assets/tv-remote-v621.js', './assets/yt-official-v622.js', './assets/wx-gx-v616.css', './assets/wx-gx-v616.js', './assets/rk-live-v652.css', './assets/rk-live-v652.js', './assets/rekki-3d-body.png', './assets/rekki-hand.png', './assets/rekki-paw-wipe.png', './assets/rekki-paw-wipe-v620.png', './assets/rekki-guard-deny.mp4', './assets/gate-v604.css', './assets/gate-v604.js', './assets/menu-v610.css', './assets/menu-v610.js', './assets/rekka-pamphlet-v677-portrait.png', './assets/rekka-pamphlet-v677-landscape.png', './assets/rekka-promo-poster-v1.jpg', './assets/rk-split-v622.css', './assets/rk-split-v622.js', './assets/split-v622-2-s.jpg', './assets/split-v622-3-s.jpg', './assets/split-v622-4-s.jpg', './assets/split-v622-ch4-s.jpg', './assets/split-v622-expand-s.jpg', './assets/split-v622-full-s.jpg','./assets/rkb-eager.css?v=752','./assets/rkb-eager.js?v=758','./assets/favicon-64.png','./assets/rk-clean-v655.css','./assets/rk-entry-v655.js','./assets/rk-vs-v655.js?v=711','./assets/rk-docscan-v655.js','./assets/rk-perm-v655.js?v=712','./assets/rk-fin-v665.css','./assets/rk-fin-v665.js?v=711','./assets/rk-idle-v674.js','./assets/rk-sky-v674.css','./assets/rk-docfold-v674.js','./assets/rk-rkl-v675.css','./assets/rk-rkl-v675.js','./assets/rk-vsfix-v676.css','./assets/rk-vsfix-v676.js','./assets/rk-stdform-v669.css','./assets/rk-stdform-v669.js','./assets/tv-full-v625.css','./assets/tv-full-v625.js','./assets/tv-cctv-v625.js?v=712','./assets/rk-map-v710.css?v=719','./assets/rk-map-v710.js?v=729','./assets/rk-mv-v723.css?v=738','./assets/rk-mv-v723.js?v=738','./assets/rk-pip-v732.css?v=732','./assets/rk-pip-v732.js?v=732','./assets/rk-tvmv-v725.css?v=732','./assets/rk-tvmv-v725.js?v=732','./assets/rk-laser-v677.css','./assets/rk-laser-v677.js?v=720','./assets/rk-room-v678.js?v=712','./assets/rk-lip-v677.css','./assets/rk-lip-v677.js','./assets/rk-drive-v688.css?v=690','./assets/rk-drive-v688.js?v=690','./assets/rk-crane-v690.css?v=690','./assets/rk-crane-v690.js?v=690','./assets/rkv682.css?v=682b','./assets/rkn-v686.css?v=686b','./assets/rkn-v686.js?v=686b','./assets/rekki-roof-v677.png','./assets/rekki-crane-v677.png','./assets/rekki-wheel-f-v677.png','./assets/rekki-wheel-r-v677.png','./assets/rekki-mouth.png','./assets/rkw-v687.css?v=687b','./assets/rkw-v687.js?v=687b','./assets/hls.min.js?v=557','./assets/arc-v689.css','./assets/arc-v689.js','./assets/rk-upd-v711.js?v=734','./assets/rk-fix-v724.css?v=724','./assets/rk-fix-v724.js?v=724','./assets/rk-karaoke-v730.css?v=758','./assets/rk-karaoke-v730.js?v=758','./assets/rk-life-v731.css?v=731','./assets/rk-life-v731.js?v=731','./assets/rk-3dstate-v762.js?v=762','./assets/rk-shorts-v736.css?v=747','./assets/rk-shorts-v736.js?v=747','./assets/rk-messenger-v736.css?v=743','./assets/rk-messenger-v736.js?v=743','./assets/rk-v736.css?v=747','./assets/rk-v736.js?v=745','./assets/rk-launcher-v753.css?v=753g','./assets/rk-launcher-v753.js?v=753f','./assets/rk-flip-v753.js?v=753','./assets/shorts/crane.jpg','./assets/shorts/road.jpg','./assets/shorts/night-brake.jpg','./assets/shorts/fee.jpg','./assets/shorts/docs.jpg','./assets/shorts/scan.jpg','./assets/shorts/fleet.jpg','./assets/shorts/map.jpg','./assets/shorts/menu.jpg','./assets/shorts/rekki-hello.jpg','./assets/shorts/translate.jpg'];
/* v763 — 캐시 판올림: 앱 검색창 검색어 표시 수정 + 유리 폴더·부채꼴·멀티 3스타일 대문 + 바탕/서랍 편집 · 사용탭 책장 넘기기 */
/* v762 — 캐시 판올림(사장님 지시 2026-12-17): 레키 긴급출동 상황 클립 5종 — 상담방에서 고객이 "배터리 방전·타이어 펑크·비상급유·문 잠김·사고"를 말하면 그 출동을 직접 하는 모습으로 전환 (webm + iOS mp4 두 벌, 512×380) · 견인 훅 준비 */
=======
var CACHE = 'rekka-24h-v761';
var CORE = ['./', './index.html', './icon-192.png', './icon-512.png', './apple-touch-icon.png', './manifest.webmanifest', './assets/welcome-guide.mp3', './assets/rekki-home-logo.png', './assets/apps-v608.css', './assets/apps-v608.js', './assets/rk-mood-v608.css', './assets/rk-mood-v608.js', './assets/gate-brief-v609.css', './assets/gate-brief-v609.js', './assets/gate-v611.css', './assets/gate-v611.js', './assets/gate-tv-v611.css', './assets/gate-tv-v611.js', './assets/report-v611.css', './assets/report-v611.js', './assets/admin-v611.css', './assets/admin-v611.js', './assets/apps-v611.css', './assets/nav-v611.css', './assets/nav-v611.js', './assets/onelink-v614.css', './assets/onelink-v614.js', './assets/tv-extra-v614.js', './assets/tv-remote-v621.css', './assets/tv-remote-v621.js', './assets/yt-official-v622.js', './assets/wx-gx-v616.css', './assets/wx-gx-v616.js', './assets/rk-live-v652.css', './assets/rk-live-v652.js', './assets/rekki-3d-body.png', './assets/rekki-hand.png', './assets/rekki-paw-wipe.png', './assets/rekki-paw-wipe-v620.png', './assets/rekki-guard-deny.mp4', './assets/gate-v604.css', './assets/gate-v604.js', './assets/menu-v610.css', './assets/menu-v610.js', './assets/rekka-pamphlet-v677-portrait.png', './assets/rekka-pamphlet-v677-landscape.png', './assets/rekka-promo-poster-v1.jpg', './assets/rk-split-v622.css', './assets/rk-split-v622.js', './assets/split-v622-2-s.jpg', './assets/split-v622-3-s.jpg', './assets/split-v622-4-s.jpg', './assets/split-v622-ch4-s.jpg', './assets/split-v622-expand-s.jpg', './assets/split-v622-full-s.jpg','./assets/rkb-eager.css?v=752','./assets/rkb-eager.js?v=758','./assets/favicon-64.png','./assets/rk-clean-v655.css','./assets/rk-entry-v655.js','./assets/rk-vs-v655.js?v=711','./assets/rk-docscan-v655.js','./assets/rk-perm-v655.js?v=712','./assets/rk-fin-v665.css','./assets/rk-fin-v665.js?v=711','./assets/rk-idle-v674.js','./assets/rk-sky-v674.css','./assets/rk-docfold-v674.js','./assets/rk-rkl-v675.css','./assets/rk-rkl-v675.js','./assets/rk-vsfix-v676.css','./assets/rk-vsfix-v676.js','./assets/rk-stdform-v669.css','./assets/rk-stdform-v669.js','./assets/tv-full-v625.css','./assets/tv-full-v625.js','./assets/tv-cctv-v625.js?v=712','./assets/rk-map-v710.css?v=719','./assets/rk-map-v710.js?v=729','./assets/rk-mv-v723.css?v=738','./assets/rk-mv-v723.js?v=738','./assets/rk-pip-v732.css?v=732','./assets/rk-pip-v732.js?v=732','./assets/rk-tvmv-v725.css?v=732','./assets/rk-tvmv-v725.js?v=732','./assets/rk-laser-v677.css','./assets/rk-laser-v677.js?v=720','./assets/rk-room-v678.js?v=712','./assets/rk-lip-v677.css','./assets/rk-lip-v677.js','./assets/rk-drive-v688.css?v=690','./assets/rk-drive-v688.js?v=690','./assets/rk-crane-v690.css?v=690','./assets/rk-crane-v690.js?v=690','./assets/rkv682.css?v=682b','./assets/rkn-v686.css?v=686b','./assets/rkn-v686.js?v=686b','./assets/rekki-roof-v677.png','./assets/rekki-crane-v677.png','./assets/rekki-wheel-f-v677.png','./assets/rekki-wheel-r-v677.png','./assets/rekki-mouth.png','./assets/rkw-v687.css?v=687b','./assets/rkw-v687.js?v=687b','./assets/hls.min.js?v=557','./assets/arc-v689.css','./assets/arc-v689.js','./assets/rk-upd-v711.js?v=734','./assets/rk-fix-v724.css?v=724','./assets/rk-fix-v724.js?v=724','./assets/rk-karaoke-v730.css?v=758','./assets/rk-karaoke-v730.js?v=758','./assets/rk-life-v731.css?v=731','./assets/rk-life-v731.js?v=731','./assets/rk-3dstate-v759.js?v=759','./assets/rk-shorts-v736.css?v=747','./assets/rk-shorts-v736.js?v=747','./assets/rk-messenger-v736.css?v=743','./assets/rk-messenger-v736.js?v=743','./assets/rk-v736.css?v=747','./assets/rk-v736.js?v=745','./assets/rk-launcher-v753.css?v=753h','./assets/rk-launcher-v753.js?v=753g','./assets/rk-flip-v753.js?v=753','./assets/shorts/crane.jpg','./assets/shorts/road.jpg','./assets/shorts/night-brake.jpg','./assets/shorts/fee.jpg','./assets/shorts/docs.jpg','./assets/shorts/scan.jpg','./assets/shorts/fleet.jpg','./assets/shorts/map.jpg','./assets/shorts/menu.jpg','./assets/shorts/rekki-hello.jpg','./assets/shorts/translate.jpg'];
/* v761 — 캐시 판올림: 앱 검색창에 검색어가 지워져 보였던 것 수정(지운 뒤에도 목록이 걸러진 채 남음) */
>>>>>>> 94a5c60 (v761(사장님 실측 지적): 앱 검색창에 검색어가 안 보이고 지워도 목록이 걸러진 채 남던 것 — 검색어를 입력칸에 그대로 보여 주게 수정 · sw rekka-24h-v761)
/* v760 — 캐시 판올림(2026-12-17): 유리 폴더·레키 TV 부채꼴·멀티 3스타일 대문 + 바탕/서랍 편집·배경 꾸미기·53개 앱 서랍 검색 · 20번 관리자 4984 잠금 · 사용탭 책장 넘기기(3D 플립) — 편집 흔들림 애니메이션 3번 후 정지(배터리) */
/* v759 — 캐시 판올림(사장님 지시 2026-12-17): 레키 긴급출동 상황 클립 5종 — 상담방에서 고객이 "배터리 방전·타이어 펑크·비상급유·문 잠김·사고"를 말하면 그 출동을 직접 하는 모습으로 전환 (webm + iOS mp4 두 벌, 512×380) · 견인 훅 준비 */
/* v758 — 캐시 판올림(사장님 실기기 제보): 노래방 반주 볼륨 기본 35% + 반주 볼륨 슬라이더 · 마이크 입력 레벨 미터 · 레키 음성/RTC/핸즈프리 마이크 점유 해제 + 재시도 · 마이크 2.5배 증폭 + 다이내믹 컴프레서 · 권한/점유 안내 강화 */
/* v757 — 캐시 판올림(사장님 지시 2026-12-17): 유리 폴더 · 레키 TV 부채꼴 · 멀티 3스타일 대문 + One UI식 바탕/서랍 편집(배경 꾸미기·바탕에 꺼내기/빼기·53개 앱 서랍 검색) · 20번 관리자 4984 잠금 · 문서 책장 넘기기(사용탭 3D 플립) */
/* v756 — 캐시 판올림(판올림 주소 새로): 아래 v755 와 같은 내용 + 늦게 온 검색 응답 안전장치 */
/* v755 — 캐시 판올림(사장님 실기기 제보 2026-12-17 08:56): 레키 노래방 진입 즉시 홍보·채널 영상 소리 끊고 일시정지 + 노래방 전용 대기 무대(미러볼·네온) · '소녀의기도' 검색 시 앱 안에서 못 트는 영상(임베드 금지 150)은 건너뛰어 다음 곡을 무대에 올림(홍보영상 폴백 제거) */
/* v736 — 캐시 판올림(사장님 지시): 「레키 숏폼」 틱톡형 세로 피드 · 관련 영상 이어보기 · 영상 올리기(관리자 즉시/그 밖 승인 대기) · 메신저로 보내기 */
/* v738 — 캐시 판올림(사장님 실기기 캡처 2026-12-17 06:01·06:03·06:04): 아래 통화면 안 레키 상담방 겹침 0 · 입력창 덮던 손잡이 · 경광등 빛 네모 잘림 · 4채널 대화창 글씨 잘림 · 메인 모니터 고무줄 손잡이(폰 터치) · 야간 가독성 */
/* v737 — 💬 레키 메신저(공지 채널 · 실시간 대화방 · 자동 폭파 비밀방) — 방마다 Durable Object 저장 */
/* v752 — 캐시 판올림(사장님 지시 2026-12-17 07:21): 검수 없이 올라갔던 올인원 홍보영상 v734 를 대문·TV·유튜브·관리자·광고 기본영상에서 내리고, 이전 v16b(1분 39초)로 임시 복원 */
/* v734 — 캐시 판올림(사장님 지시): 「생활편의」 통합 메뉴(운전·차량 7 · 주부·생활·2040·매장 7) · "만능" 두 글자 호출 + 레키 눈 크게 + 찍은 사진 위 스캔 레이저 연출 · 4채널 실시간 위치·요금·서류 칸 아래 잘림 보완 */
/* v732 — 캐시 판올림(사장님 지시 #106861·#106866): 미니 떠있는 창(PIP) */
/* v730 — 캐시 판올림(사장님 지시): 「레키 노래방」 — 유튜브 반주(MR) 검색·재생 · 인기 칩(트로트 애창곡·7080 발라드·신나는 댄스·고속도로 메들리·팝송 애창곡) · 곡 제목 직접 검색·음성 호출 · 마이크 에코(끄기/약/중/강) · 레키 응원 · 점수 채점(94~100) · 노래 녹음(다시 듣기·저장) · 분위기 효과음 4종(박수·탬버린·얼씨구!·렉카 에어혼) · 자체곡 슬롯 */
/* v725 — 캐시 판올림(사장님 제보 "4채널 멀티×20 누르면 튕김"): 방을 먼저 열고 대문을 내리며 여는 동안 대문 안전망이 참게 ·
   레이저가 잡은 메뉴를 1번 메인 모니터에도 같이 올림 · resetSpeakButtons 미정의 오류 제거 *//* v724 — 캐시 판올림(사장님 지시 #106399·#106432·#106444·#106458·#106470·#106490):
   멀티방 채널 칸 좌우로 쓸어서 버리기 · 채널 고르기 칸 잘림 0 · 레키 입장 연출이 전문상담 창을 덮지 않음 ·
   피드백 창은 [피드백] 단추로만 · 안내 화면→실행 창 뒤로가기 한 단계씩 · 대문 2×2 카드 동영상 메뉴 0 */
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
  /* v711 — skipWaiting 은 install 이벤트 안에서 즉시 불러야 확실히 새 판본으로 넘어간다.
     (예전에는 캐시 채우기를 다 기다린 뒤 async 안에서 await 로 불러, 새 워커가 waiting 에 머무는 일이 있었다) */
  try { self.skipWaiting(); } catch (eSW0) {}
  event.waitUntil((async function () {
    try {
      var cache = await caches.open(CACHE);
      await Promise.allSettled(CORE.map(function (url) {
        return cache.add(new Request(url, { cache: 'reload' }));
      }));
    } catch (err) { /* 캐시 실패는 설치를 막지 않는다 */ }
    try { self.skipWaiting(); } catch (err) {}   /* await 금지 — 활성화를 기다리며 install waitUntil 이 안 끝나는 교착 방지 */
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
  /* v711 — 동영상·소리 스트림(Range 요청 포함)은 워커를 거치지 않고 바로 보낸다.
     긴 스트림을 워커가 붙잡고 있으면 새 워커로 바뀔 때(old worker) 교체가 늦어지기 때문 */
  try { if (req.destination === 'video' || req.destination === 'audio' || req.headers.get('range')) return; } catch (eMed) {}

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
