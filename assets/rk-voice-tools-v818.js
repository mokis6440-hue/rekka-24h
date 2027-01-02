/*! rk-voice-tools-v818.js — 레키 음성 도구 전수 레지스트리 (v818 · 2026-12-23)
   사장님 지시(2026-12-23 21:27): "우리 앱에 있는 모든 기능은 레키가 다 꺼내 줘야 된다"
   · "사용 설명서를 다 알고 있어야 되잖아, 레키가"
   · "이선희 소녀의 기도를 노래방으로 하고 싶다고 하면, 노래방 창을 열어서 그 노래를 띄워 줘야지"
   · "상황실 모니터에 고속도로 CCTV 20개 깔아 놔 → 좌우 스와이프 … 한 화면에 10개씩, 3개 화면에 깔아 놨어요"
   · "유튜브 방송이 두 개가 필요해 — 이선희 노래 냅두고 다른 거 틀어 줘"
   · "여기를 가고 싶어, 내비 실행해 줘 → 자동으로 화면이 열려야지"

   ▣ 이 파일이 음성 도구의 단일 관리처(單一 管理處)다.
     · talk.html 이 마지막에 로드한다(assets/rk-voice-tools-v818.js).
     · talk-mode.js handleUserText 맨 앞에서 window.RkVoiceTools.tryHandle(text) 를 부른다.
     · 각 도구는 실제 앱 함수(window.__talk.* / window.rk*)를 곧바로 호출한다(확인 버튼 0).
     · Worker 실시간(WebRTC) 통로(assets/rekki-realtime.js)도 RkVoiceTools.list() 를 도구로 받는다.
     · 새 기능이 생기면 이 파일의 TOOLS 배열에 한 줄만 더하면 말귀·실시간·컨텍스트에 모두 붙는다. */
(function () {
  'use strict';
  if (window.RkVoiceTools) return;

  var VERSION = 'v818';
  var W = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var ROOM_COUNTS = [2, 4, 8, 10, 20, 30, 40, 50, 100];

  function $(s) { try { return document.querySelector(s); } catch (e) { return null; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function stripWake(s) {
    return clean(s).replace(/^(?:레키야|레키|렉키야|렉키|레카야|레카|네티야|네티|내키야|내키|래키야|래키|백희야|백희)[,]?\s*/, '');
  }
  function isWide() { return (window.innerWidth || 400) >= 900; }
  function T() { return window.__talk || null; }
  function waitFor(fn, ms, step) {
    step = step || 120;
    return new Promise(function (resolve) {
      var t0 = Date.now();
      (function tick() {
        var v = false; try { v = fn(); } catch (e) { v = false; }
        if (v) { resolve(v); return; }
        if (Date.now() - t0 >= (ms || 8000)) { resolve(null); return; }
        setTimeout(tick, step);
      })();
    });
  }
  function fetchJson(url, ms) {
    return new Promise(function (resolve) {
      var done = false;
      function fin(v) { if (!done) { done = true; resolve(v); } }
      var tm = setTimeout(function () { fin(null); }, ms || 6000);
      try {
        fetch(url, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (j) { clearTimeout(tm); fin(j); })['catch'](function () { clearTimeout(tm); fin(null); });
      } catch (e) { clearTimeout(tm); fin(null); }
    });
  }
  function log(id, data) { try { window.__rkVoiceToolLast = Object.assign({ id: id, at: Date.now() }, data || {}); } catch (e) {} }

  /* ══ ① 음성 도구 목록 — 말귀(regex) → 실제 앱 함수 ═══════════════════════════ */

  /* ── 1. 상황실 모니터 월 (상황실 50칸 · 모니터 20칸 · CCTV 100개) ─────────── */
  function matchRoomWall(text) {
    var s = stripWake(text); var t = s.replace(/\s+/g, '');
    if (!s) return null;
    if (/(끄|꺼|닫|치워|숨겨|지워|멈춰|정지|그만)/.test(t)) return null;
    if (/(전국\s*)?관제\s*(상황실|센터)|관제상황실|관제센터|전국관제|관제지도|관제화면/.test(s)) return null;   /* 전국 관제는 기존 도구 */
    var numM = t.match(/(\d{1,3})\s*(?:개|칸|면|화면|채널|분할)?/);
    var n = numM ? parseInt(numM[1], 10) : 0;
    if (!(n >= 2 && n <= 100)) n = 0;
    var hasSit = /(상황실|관제실|모니터\s*월|모니터월|모니터\s*판)/.test(s);
    var hasCount = /(\d{1,3})\s*(?:개|칸|면|화면|채널|분할)/.test(t);
    var isCctv = /(cctv|씨씨티비|시씨티비|씨씨티브이|도로)/i.test(s);
    var verb = /(깔|틀어|띄워|보여|열어|켜|펼쳐|해|줘)/.test(t);
    var wall = hasSit && (n > 0 || verb);
    var cctvMany = hasCount && n >= 10 && isCctv && verb;
    if (!wall && !cctvMany) return null;
    if (hasSit && !isCctv && /(모니터|화면)/.test(s) && n > 0 && n < 10 && !/(칸|개|채널)/.test(s)) return null;
    return { count: n };
  }
  function nearestRoomCount(n) {
    if (!n) return 0;
    for (var i = 0; i < ROOM_COUNTS.length; i++) if (ROOM_COUNTS[i] >= n) return ROOM_COUNTS[i];
    return ROOM_COUNTS[ROOM_COUNTS.length - 1];
  }
  /* 다른 모듈(말로 제어 UI 옵서버 등)이 같은 말에 CCTV 창을 다시 열어 4칸으로 덮어도, 잠시 뒤 원래 칸 수로 되돌린다 */
  function keepRoomWall(n) {
    try { window.__rkRoomWant = n; } catch (e0) {}
    [350, 800, 1400, 2200].forEach(function (ms) {
      setTimeout(function () {
        try {
          if (window.__rkRoomWant !== n) return;   /* 그사이 다른 칸 수를 말했으면 옛 값으로 되돌리지 않는다 */
          if (window.rkRoomState && window.rkRoomState().on && window.rkRoomPageState && window.rkRoomPageState().count !== n) window.rkRoomWall(n);
        } catch (e) {}
      }, ms);
    });
  }
  function roomAlreadyOpen() {
    try { return !!(document.getElementById('cctv-room') && typeof window.rkRoomWall === 'function' && window.rkRoomState && window.rkRoomState().on); } catch (e) { return false; }
  }
  function runRoomWall(args) {
    var t = T();
    if (!roomAlreadyOpen()) { try { if (t && t.openGenuineCctv) t.openGenuineCctv(''); } catch (e) {} }
    return waitFor(function () { return !!(window.rkRoomState && window.rkRoomState().on && typeof window.rkRoomWall === 'function'); }, 15000, 150).then(function (ok) {
      if (!ok) return { reply: '상황실 화면을 열지 못했어요. 잠시 뒤 다시 말씀해 주세요.' };
      var n = args.count || 0;
      if (!n) n = isWide() ? 20 : 10;
      if (ROOM_COUNTS.indexOf(n) < 0) n = nearestRoomCount(n);
      var st = null;
      try { st = window.rkRoomWall(n); } catch (e) {}
      /* 번들 열림 직후 기본값(4칸)으로 덮이지 않게 한 번 더 확인해 바로잡는다 */
      keepRoomWall(n);
      if (!st) return { reply: '상황실 화면을 열지 못했어요. 잠시 뒤 다시 말씀해 주세요.' };
      log('room_wall', { n: n, state: st });
      var reply;
      if (st.pages > 1) reply = '네! 상황실 모니터에 도로 CCTV ' + st.count + '개를 ' + st.pages + '화면에 ' + st.perPage + '개씩 깔았어요. 좌우로 넘겨 보세요.';
      else reply = '네! 상황실 모니터에 도로 CCTV ' + st.count + '개를 한 화면에 깔았어요.';
      if (!isWide() && st.count > 12) reply += ' PC·TV 와이드에서는 상황실을 더 넓게 펼쳐 볼 수 있어요.';
      return { reply: reply };
    });
  }

  /* ── 2. 상황실 페이지 넘기기 (다음 화면 · 앞 화면 · 2번째 화면) ────────────── */
  function matchRoomPage(text) {
    var s = stripWake(text); var t = s.replace(/\s+/g, '');
    if (!t) return null;
    var st = null; try { st = window.rkRoomPageState && window.rkRoomPageState(); } catch (e) {}
    var paged = !!(st && st.pages > 1);
    var gm0 = s.match(/(\d+)\s*(?:번째|번)\s*(?:화면|페이지|장)/);
    if (gm0) {
      if (/(그만|닫|취소|지워)/.test(t)) return null;
      if (!paged && !/(페이지|상황실|모니터)/.test(s)) return null;
      return { go: parseInt(gm0[1], 10), dir: 0 };
    }
    if (/(다음|뒤|앞|이전|첫)\s*(화면|페이지|장)/.test(s) || /(다음|이전|앞|뒤)페이지/.test(t)) {
      if (/(그만|닫|취소|지워)/.test(t)) return null;
      if (!paged && !/(페이지|상황실|모니터\s*월)/.test(s)) return null;
      var dir = /(앞|이전|첫|뒤로)/.test(s) ? -1 : 1;
      if (/첫\s*(화면|페이지|장)/.test(s)) return { go: 1, dir: 0 };
      return { dir: dir, go: 0 };
    }
    if (paged && /(넘겨|스와이프)/.test(s)) return { dir: /(앞|이전|뒤로)/.test(s) ? -1 : 1, go: 0 };
    return null;
  }
  function runRoomPage(args) {
    var st = null;
    try { st = window.rkRoomPageGo ? (args.go ? window.rkRoomPageGo(args.go) : window.rkRoomPage(args.dir || 1)) : null; } catch (e) {}
    if (!st) return { reply: '지금은 넘길 상황실 화면이 없어요. “상황실 30칸”처럼 말씀하시면 여러 화면으로 깔아 드릴게요.' };
    log('room_page', { state: st });
    return { reply: (st.page) + '번째 화면이에요 — 전체 ' + st.pages + '화면 · ' + st.count + '개를 한 화면에 ' + st.perPage + '개씩 보고 있어요. 좌우로 넘겨 보세요.' };
  }

  /* ── 3. 도로 CCTV 여러 개(2~6) 한 화면에 ─────────────────────────────────── */
  function matchCctvMany(text) {
    var s = stripWake(text); var t = s.replace(/\s+/g, '');
    if (!/(cctv|씨씨티비|씨씨티브이|시씨티비|씨티비|시티비)/i.test(s)) return null;
    if (/(끄|꺼|닫|치워|숨겨|지워|멈춰|정지|그만)/.test(t)) return null;
    if (/(설치|지역|어디|핀|분포|카메라\s*지도)/.test(s)) return null;
    var m = t.match(/(\d{1,2})\s*(?:개|분할|칸|채널|화면)/);
    if (!m) return null;
    var n = parseInt(m[1], 10);
    if (!(n >= 2 && n <= 6)) return null;
    if (!/(틀어|보여|띄워|열어|켜|깔아|펼쳐|해|줘)/.test(t)) return null;
    return { n: n };
  }
  function runCctvMany(args) {
    var t = T();
    var n = args.n;
    if (!roomAlreadyOpen()) { try { if (t && t.openGenuineCctv) t.openGenuineCctv(''); } catch (e) {} }
    return waitFor(function () { return !!(window.rkRoomState && window.rkRoomState().on && typeof window.rkRoomWall === 'function'); }, 15000, 150).then(function (ok) {
      if (!ok) return { reply: '도로 CCTV 화면을 열지 못했어요. 잠시 뒤 다시 말씀해 주세요.' };
      var st = null; try { st = window.rkRoomWall(n); } catch (e) {}
      keepRoomWall(n);
      log('cctv_many', { n: n, state: st });
      return { reply: '네! 도로 CCTV ' + n + '개를 한 화면에 깔았어요. 칸을 톡 누르면 크게 볼 수 있어요.' };
    });
  }

  /* ── 4. 노래방 — 곡을 말하면 노래방 창을 열고 바로 그 곡을 찾아 띄운다 ─────── */
  var KARA_STOP = { '틀어': 1, '틀어줘': 1, '틀어줘요': 1, '틀어봐': 1, '틀': 1, '불러': 1, '불러줘': 1, '불러줘요': 1, '불러봐': 1, '불렀어': 1, '불러서': 1,
    '검색': 1, '검색해': 1, '검색해줘': 1, '찾아': 1, '찾아줘': 1, '찾아봐': 1, '열어': 1, '열어줘': 1, '열어봐': 1, '켜': 1, '켜줘': 1, '띄워': 1, '띄워줘': 1, '보여': 1, '보여줘': 1,
    '해': 1, '해줘': 1, '해줘요': 1, '줘': 1, '줘요': 1, '좀': 1, '한번': 1, '다시': 1, '부탁해': 1, '부탁': 1,
    '노래': 1, '곡': 1, '음악': 1, '가수': 1, '노래방': 1, '레키': 1, '렉키': 1, '레키야': 1,
    '으로': 1, '로': 1, '에서': 1, '에': 1, '를': 1, '을': 1, '은': 1, '는': 1, '이': 1, '가': 1, '도': 1, '만': 1, '하고': 1, '하고는': 1, '부르고': 1, '싶어': 1, '싶어요': 1, '싶다고': 1, '싶다': 1, '싶은데': 1,
    '하자': 1, '할래': 1, '할게': 1, '갈래': 1, '가자': 1, '들어가': 1, '들어갈래': 1, '부를래': 1, '부를게': 1, '불러줄래': 1, '틀어줄래': 1, '틀어줄수있어': 1, '하면': 1, '하니까': 1, '인데': 1, '이야': 1, '이에요': 1, '예요': 1, '이라고': 1, '라고': 1,
    '어': 1, '요': 1, '다': 1, '고': 1, '하는': 1, '했어': 1, '했어요': 1, '있어': 1, '있어요': 1, '싶': 1, '싶음': 1, '듣고': 1, '틀고': 1, '부르고': 1, '틀어줘라': 1, '불러줘라': 1,
    '같이': 1, '함께': 1, '창': 1, '화면': 1, '무대': 1, '시작': 1, '재생': 1, '듣고': 1, '싶어서': 1, '부르려고': 1, '부르고싶어': 1, '있잖아': 1, '저기': 1, '그': 1, '이': 1, '거': 1, '것': 1 };
  function extractKaraokeSong(s) {
    var q = String(s || '').replace(/[,.!?~…"'“”‘’()\[\]]/g, ' ');
    q = q.replace(/(레키|렉키)?\s*노래방(에서|으로|에|로|은|는|을|를|이|가|창|무대)?/g, ' ');
    q = q.replace(/(부르고\s*싶[어요다]*|하고\s*싶[어요다]*|틀고\s*싶[어요다]*|듣고\s*싶[어요다]*|틀어\s*줘|불러\s*줘|검색해\s*줘|찾아\s*줘|열어\s*줘|띄워\s*줘|보여\s*줘|꺼내\s*줘)/g, ' ');
    var toks = q.split(/\s+/), out = [];
    for (var i = 0; i < toks.length; i++) {
      var w = String(toks[i] || '').replace(/^[\[\](){}<>]+|[\[\](){}<>]+$/g, '').trim();
      if (!w) continue;
      if (KARA_STOP[w]) continue;
      if (/^(으로|로|에서|에|를|을|은|는|이|가|도|만|와|과|하고|이랑|랑)$/.test(w)) continue;
      out.push(w);
    }
    /* v818-fix ⑤ — 끝 조사 정리: "이선희 소녀의 기도를" → "이선희 소녀의 기도"
       (마지막 낱말에 붙은 목적격·부사격 조사만 떼고, 2글자 미만이 되면 그대로 둔다) */
    if (out.length) {
      var tail = String(out[out.length - 1] || '');
      var cut = tail.replace(/(을|를|은|는|에서|으로|로|에|에게|께|와|과|이랑|랑)$/, '');
      if (cut && cut !== tail && cut.length >= 2) out[out.length - 1] = cut;
    }
    return out.join(' ').replace(/\s+/g, ' ').trim();
  }
  function matchKaraoke(text) {
    var s = stripWake(text);
    if (!/(노래방|노래\s*방|karaoke)/i.test(s)) return null;
    var t = s.replace(/\s+/g, '');
    if (/(노래방|노래방\s*무대)?\s*(끄|꺼|닫|종료|그만|정지|stop)/i.test(t) && !/(틀어|불러|부르|열어|켜|시작|검색|찾아)/.test(t)) return null;
    if (/(노래방\s*(목록|검색\s*목록|지워|삭제))/.test(t)) return null;
    var song = extractKaraokeSong(s);
    return { song: song, songRaw: song };
  }
  function runKaraoke(args) {
    var song = args.song || '';
    var t = T();
    function applyInputs() {
      if (!song) return;
      try {
        var q1 = document.getElementById('rkyo-q'); if (q1 && !q1.value) q1.value = song + ' 노래방 MR';
        var q2 = document.getElementById('rkk-song-q'); if (q2) q2.value = song;
      } catch (e) {}
    }
    function started() {
      var st = null; try { st = window.rkKaraokeState && window.rkKaraokeState(); } catch (e) {}
      return !!(st && (st.on || st.built)) || !!(document.getElementById('rkyo') && document.getElementById('rkyo').classList.contains('rkk-on'));
    }
    if (typeof window.rkKaraokeOpen === 'function' && started()) {
      /* 이미 노래방이 열려 있으면 바로 그 곡을 찾는다 */
      try { if (song) window.rkKaraokeOpen({ q: song }); } catch (e) {}
      applyInputs();
      log('karaoke', { song: song, reuse: true });
      return { reply: song ? ('네! 레키 노래방에서 «' + song + '» 바로 찾아 틀어 드릴게요.') : '네! 레키 노래방이에요. 부르고 싶은 곡을 말씀하세요.' };
    }
    /* 노래방 묶음(yt-official + rk-karaoke)을 지연 로딩으로 열고, 로드되면 openTalkBundle 이 곡까지 검색한다 */
    try { if (t && t.openTalkBundle) t.openTalkBundle('karaoke', song); } catch (e) {}
    return waitFor(function () { return started() || (typeof window.rkKaraokeOpen === 'function' && document.getElementById('rkyo')); }, 9000, 120).then(function () {
      /* 묶음이 로드된 뒤 아직 곡 검색이 시작되지 않았으면 직접 연다 */
      if (!started() && typeof window.rkKaraokeOpen === 'function') { try { window.rkKaraokeOpen(song ? { q: song } : {}); } catch (e) {} }
      applyInputs();
      if (song) {
        /* 다른 모듈(말로 제어 옵서버)이 같은 말에 노래방을 빈 무대로 다시 열어 검색을 덮을 수 있어,
           0.5초 뒤 아직 곡이 없으면 그 곡으로 다시 검색한다 */
        setTimeout(function () {
          try {
            var ys = window.rkYt622 && window.rkYt622.S;
            var f = document.getElementById('rkyo-frame'); var ifr = f ? f.querySelector('iframe') : null;
            if (!ifr && window.rkKaraokeOpen) window.rkKaraokeOpen({ q: song });
          } catch (e2) {}
        }, 520);
      }
      var st = null; try { st = window.rkKaraokeState && window.rkKaraokeState(); } catch (e) {}
      log('karaoke', { song: song, state: st });
      var ok = started();
      if (!ok) return { reply: '노래방 창을 여는 데 시간이 조금 걸리고 있어요. 잠시 뒤 다시 말씀해 주세요.' };
      return { reply: song ? ('네! 레키 노래방 창을 열고 «' + song + '» 바로 찾아서 띄울게요.') : '네! 레키 노래방 무대를 열었어요. 부르고 싶은 곡을 말씀하세요.' };
    });
  }

  /* ── 5. 유튜브 2분할 — 첫 칸은 그대로 두고 두 번째 칸에 새 곡 ───────────────── */
  var YT2_STOP = { '틀어': 1, '틀어줘': 1, '틀어줘요': 1, '틀어봐': 1, '재생': 1, '재생해': 1, '재생해줘': 1, '켜': 1, '켜줘': 1, '보여': 1, '보여줘': 1, '띄워': 1, '띄워줘': 1,
    '유튜브': 1, '유투브': 1, '유튜브에서': 1, '유튜브에': 1, '유튜브로': 1, 'youtube': 1, '다른': 1, '거': 1, '것': 1, '곡': 1, '노래': 1, '영상': 1, '음악': 1, '한번': 1, '좀': 1, '다시': 1,
    '두': 1, '번째': 1, '칸': 1, '번': 1, '플레이어': 1, '화면': 1, '쪽': 1, '옆': 1, '반대': 1, '반대쪽': 1, '한쪽': 1, '한': 1, '이': 1, '그': 1, '저': 1, '이거': 1, '그거': 1, '저거': 1, '로': 1, '에': 1, '에서': 1, '을': 1, '를': 1, '은': 1, '는': 1, '을': 1,
    '계속': 1, '두고': 1, '둬': 1, '둘게': 1, '냅두고': 1, '냅둬': 1, '놔두고': 1, '놔둬': 1, '유지': 1, '그대로': 1, '같이': 1, '함께': 1, '해': 1, '해줘': 1, '줘': 1, '줘요': 1, '있잖아': 1, '또': 1, '추가': 1, '넣어': 1, '넣어줘': 1, '올려': 1, '올려줘': 1, '로': 1 };
  function extractSecondQuery(s) {
    var q = String(s || '').replace(/[,.!?~…"'“”‘’()\[\]]/g, ' ');
    q = q.replace(/(두|2)\s*번째?\s*(칸|플레이어|화면|번)?/g, ' ').replace(/(다른|반대)\s*(칸|쪽|플레이어|화면)/g, ' ').replace(/(한|옆)\s*(쪽|칸)/g, ' ');
    q = q.replace(/(이|그|저)\s*(노래|곡|영상)\s*(는|은)?\s*(계속\s*)?(두고|둬|둘게|냅두고|냅둬|놔두고|유지하고?|그대로)/g, ' ');
    q = q.replace(/(유튜브|유투브|youtube)(에서|에|로)?/gi, ' ');
    q = q.replace(/(틀어\s*줘|틀어\s*봐|틀어|재생해\s*줘|재생해|재생|켜\s*줘|켜|보여\s*줘|보여|띄워\s*줘|띄워|넣어\s*줘|넣어|올려\s*줘|올려|해\s*줘|해|줘)/g, ' ');
    var toks = q.split(/\s+/), out = [];
    for (var i = 0; i < toks.length; i++) {
      var w = String(toks[i] || '').trim();
      if (!w) continue;
      if (/(칸|플레이어|두번째|번째|다른거|다른곡|다른노래|다른영상|한쪽|반대쪽|계속|두고|냅두고|놔두고|그대로|유지)$/.test(w)) continue;
      if (/^(틀어|틀어줘|재생|재생해|켜|켜줘|보여|보여줘|띄워|띄워줘|넣어|올려|해줘|해|줘|좀|다시|한번|또|추가|다른|거|것|곡|노래|영상|음악|유튜브|유투브|youtube|두|번째|번|칸|플레이어|화면|쪽|옆|반대|한쪽|한|이|그|저|이거|그거|저거|로|에|에서|을|를|은|는|와|과|랑|이랑|같이|함께|두고|둬|냅두고|놔두고|계속|그대로|유지|있잖아|요|이요|이에요|예요)$/i.test(w)) continue;
      out.push(w);
    }
    return out.join(' ').replace(/\s+/g, ' ').trim();
  }
  function matchYtSecond(text) {
    var s = stripWake(text);
    if (!s) return null;
    var isYtWord = /(유튜브|유투브|youtube|유튭|유트브)/i.test(s);
    var isMediaWord = /(노래|곡|영상|음악|틀어|재생|플레이|방송)/.test(s);
    if (!isYtWord && !isMediaWord) return null;
    var paneRe = /(두\s*번째|두번째|2\s*번째|2번째|2\s*번|두\s*번\s*(칸|플레이어|화면)|다른\s*(칸|쪽|플레이어|화면|거|곡|노래|영상)|옆\s*칸|반대\s*쪽|한\s*쪽|한쪽\s*칸|추가\s*칸|두번\s*째)/;
    if (!paneRe.test(s)) return null;
    if (!/(틀어|재생|켜|보여|띄워|넣어|올려|같이|함께|유지|두고|냅두|놔두|계속|추가)/.test(s)) return null;
    if (/(cctv|씨씨티비|요금|동의서|계산서|지도|경로|내비|상황실|모니터\s*월)/i.test(s)) return null;
    var query = extractSecondQuery(s);
    if (query === '유튜브' || query === '유튜브에서') query = '';
    return { query: query };
  }
  function runYtSecond(args) {
    var t = T();
    if (!t) return { reply: '유튜브 화면을 열지 못했어요.' };
    var st = t.state || {}; var ys = t.ytState || {};
    var f1 = document.getElementById('ytFrame');
    function embedMuted(id) { return 'https://www.youtube.com/embed/' + encodeURIComponent(id) + '?autoplay=1&playsinline=1&rel=0&enablejsapi=1&mute=1'; }
    function setPane2(it) {
      var f2 = document.getElementById('ytFrame2');
      if (!f2) return false;
      f2.hidden = false; f2.removeAttribute('data-blank');
      f2.setAttribute('data-vid', String(it.id));
      f2.setAttribute('data-muted', '1');
      f2.src = embedMuted(it.id);
      try { if (!ys.split) { ys.split = true; } ys.splitActive = 2; if (t.ytSplitSyncUI) t.ytSplitSyncUI(); } catch (e) {}
      try { if (t.ytSplitActivate) t.ytSplitActivate(2); } catch (e2) {}
      return true;
    }
    /* 1) 유튜브 화면 · 첫 칸이 비어 있으면 첫 곡부터 */
    if (st.view !== 'youtube') { try { t.openView('youtube', {}); } catch (e0) {} }
    var pane1Id = f1 && f1.getAttribute('data-vid');
    var items = (ys.items || []).slice();
    if (!pane1Id && !items.length) {
      /* 아무것도 재생 중이 아님 → 이 곡을 첫 번째 칸에 */
      if (args.query) {
        try { t.openView('youtube', { query: '유튜브에서 ' + args.query + ' 틀어줘', raw: args.query }); } catch (e1) {}
        return waitFor(function () { var r = (t.ytState && t.ytState.items && t.ytState.items.length); return r ? r : null; }, 8000, 150).then(function () {
          log('yt_first', { query: args.query, ok: !!(t.ytState && t.ytState.items && t.ytState.items.length) });
          var ok1 = t.ytState && t.ytState.items && t.ytState.items.length;
          return { reply: ok1 ? ('첫 번째 칸에 «' + args.query + '» 틀었어요. 다른 곡은 “두 번째 칸에 ○○ 틀어줘”라고 말씀해 주세요.') : ('«' + args.query + '»를 유튜브에서 찾지 못했어요. 제목을 다시 말씀해 주세요.') };
        });
      }
      return { reply: '첫 번째 칸에 재생 중인 노래가 없어요. 먼저 듣고 싶은 곡을 틀어 주세요.' };
    }
    /* 2) 두 번째 칸에 넣을 곡 정하기 */
    var pickP = null;
    if (args.query) {
      pickP = fetchJson(W + '/api/yt-search?q=' + encodeURIComponent(args.query) + '&n=5', 6000).then(function (j) {
        var arr = (j && j.items) || [];
        if (arr.length) return { it: arr[0], q: args.query, via: 'search' };
        return { it: null, q: args.query, via: 'search-empty' };
      });
    } else {
      /* 곡명 없이 “다른 거 틀어줘” → 현재 검색 목록의 다음 곡 */
      var cur = (ys.idx || 0);
      var alt = null;
      for (var i = 0; i < items.length; i++) { if (i !== cur && items[i] && items[i].id) { alt = items[i]; break; } }
      pickP = Promise.resolve({ it: alt, q: (alt && alt.title) || '', via: 'next-in-list' });
    }
    return pickP.then(function (pick) {
      if (!pick || !pick.it) return { reply: '두 번째 칸에 틀 곡을 찾지 못했어요. 곡 이름을 함께 말씀해 주세요.' };
      /* 2분할 켜기 — 첫 칸(ytFrame) 소스는 절대 건드리지 않는다 */
      try { if (!ys.split && t.ytSplitSet) t.ytSplitSet(true); } catch (e2) {}
      setPane2(pick.it);
      log('yt_second', { query: pick.q, id: pick.it.id, via: pick.via, pane1: pane1Id || '' });
      return { reply: '네! 첫 번째 칸은 그대로 두고, 두 번째 칸에 «' + (pick.q || pick.it.title || '다음 곡') + '» 틀었어요. 소리는 두 번째 칸으로 옮겼어요.' };
    });
  }

  /* ── 6. 경로·노선도 보여주기 + “여기/거기” 지시대어 해석 ─────────────────────── */
  function recentPlaceFromContext() {
    var t = T(); var st = (t && t.state) || {};
    var out = { from: '', dest: '' };
    try {
      if (st.route && st.route.o && st.route.d) { out.from = st.route.o.name || ''; out.dest = st.route.d.name || ''; if (out.dest) return out; }
    } catch (e0) {}
    try {
      if (st.lastQuoteCtx && st.lastQuoteCtx.dest) { out.from = st.lastQuoteCtx.from || ''; out.dest = st.lastQuoteCtx.dest || ''; return out; }
    } catch (e1) {}
    try {
      if (st.lastRouteParsed && st.lastRouteParsed.to) { out.from = st.lastRouteParsed.from || ''; out.dest = st.lastRouteParsed.to || ''; return out; }
    } catch (e2) {}
    /* 최근 사용자 발화에서 장소 추출 */
    try {
      var h = (st.history || []).filter(function (x) { return x && x.role === 'user'; }).slice(-8).reverse();
      for (var i = 0; i < h.length; i++) {
        var q = String(h[i].content || '');
        if (t && t.rkQuoteExtract) {
          var sl = t.rkQuoteExtract(q);
          if (sl && (sl.dest || sl.origin)) { out.from = sl.origin || ''; out.dest = sl.dest || ''; if (out.dest) return out; }
        }
        if (t && t.parseRoute) { var pr = t.parseRoute(q); if (pr && pr.to) { out.from = pr.from || ''; out.dest = pr.to || ''; if (out.dest) return out; } }
      }
    } catch (e3) {}
    return out;
  }
  function matchRouteShow(text) {
    var s = stripWake(text); var t = s.replace(/\s+/g, '');
    if (!s) return null;
    if (/(cctv|씨씨티비|유튜브|유투브|노래방|네이버|동의서|계산서|요금표)/i.test(s)) return null;
    /* 지시대어: “여기 가고 싶어 내비 실행해줘” · “거기로 길안내” · “아까 말한 데 가고 싶어” */
    var deictic = /(여기|거기|이곳|저기|그곳|이\s*곳|그\s*곳|여기를|거기를|여기로|거기로|아까\s*말한|방금\s*말한|아까\s*그|아까\s*거|그\s*데로|그쪽으로|그\s*쪽)/.test(s);
    var goVerb = /(가고\s*싶|가\s*싶|가자|갈\s*래|갈게|모셔|데려다|내비|길\s*안내|길찾기|경로|안내\s*해|실행|띄워|보여|열어|출발)/.test(s);
    if (deictic && goVerb && !/(견인|견적|요금|비용|얼마)/.test(s)) return { mode: 'deictic' };
    /* 노선도·경로 지도 보여줘 (장소 없는 후속 지시) */
    if (/(노선도|노선|경로|지도|길\s*안내|길찾기)/.test(s) && /(보여|띄워|열어|켜|같이|함께|다시|보자|볼래|넘겨|주라|줘)/.test(t)) {
      if (/(견인|견적|요금|비용|얼마)/.test(s)) return null;            /* 견적 계산기·경로 병행은 견적 엔진이 처리 */
      if (/(에서|부터).*까지/.test(s)) return null;                    /* 장소가 있는 경로는 기존 경로 엔진 */
      if (/경유/.test(s)) return null;
      if (/(지도|경로|노선)\s*(?:가|이)?\s*(?:안\s*보|안보)/.test(t)) return null;
      if (/(설치|지역|핀)/.test(s)) return null;
      return { mode: 'show' };
    }
    return null;
  }
  function runRouteShow(args, text) {
    var t = T(); var st = (t && t.state) || {};
    var ctx = recentPlaceFromContext();
    if (args.mode === 'deictic' && !ctx.dest) {
      return { reply: '어디로 가실지 아직 잘 모르겠어요. “여기”라고 하신 곳의 지명을 한 번만 말씀해 주세요.' };
    }
    var from = ctx.from || '현재 위치';
    var cmd = ctx.dest ? (from + '에서 ' + ctx.dest + '까지') : (st.lastRouteCmd || '');
    if (!cmd) {
      return { reply: '아직 그릴 경로가 없어요. “매송에서 목감까지 경로 보여줘”처럼 출발지와 도착지를 말씀해 주세요.' };
    }
    try { t.openView('route', { cmd: cmd, raw: text }); } catch (e) {}
    log('route_show', { mode: args.mode, cmd: cmd, dest: ctx.dest, from: ctx.from });
    var p = (st.routePromise && typeof st.routePromise.then === 'function') ? st.routePromise : null;
    if (args.mode === 'deictic') {
      return { reply: ctx.dest ? ('네! ' + (ctx.from && ctx.from !== '현재 위치' ? ctx.from + '에서 ' : '') + ctx.dest + '까지 경로를 바로 열었어요.') : '네! 경로 지도를 열었어요.' };
    }
    return { reply: ctx.dest ? ('네! ' + (ctx.from && ctx.from !== '현재 위치' ? ctx.from + '에서 ' : '') + ctx.dest + '까지 노선도를 바로 띄웠어요.') : '네! 경로 지도를 바로 띄웠어요.' };
  }

  /* ── 6-b. 요금표·계산서·견적서 이름 변형어 — “견인표 띄워 줘”도 같은 화면 ────── */
  var VIEW_VERB = /(보여\s*줘|보여|띄워\s*줘|띄워|열어\s*줘|열어|켜\s*줘|켜|꺼내\s*줘|꺼내|화면\s*줘|다\s*띄워|펼쳐\s*줘|펼쳐|보자|볼래|줘|해\s*줘|해)/;
  function matchFeeTable(text) {
    var s = stripWake(text); var t = s.replace(/\s+/g, '');
    if (!s) return null;
    if (/(끄|꺼|닫|치워|숨겨|지워)/.test(t) && !/(보여|띄워|열어|켜|꺼내)/.test(t)) return null;
    if (/(유튜브|유투브|노래방|cctv|씨씨티비|네이버|지도|경로|날씨|카메라)/i.test(s)) return null;
    if (!VIEW_VERB.test(s)) return null;
    /* 견적서·계산서 → 표준요금 계산서(invoice) · 요금표 변형어 → 표준 요금표(fee) */
    var isInvoice = /(계산서|청구서|견적서|견적표|견적\s*서류)/.test(t);
    var isFee = /(견인구난표준요금표|견인요금표|견인운임요금표|견인운임표|견인운임요금|운임요금표|운임표|구난요금표|표준요금표|국토부요금표|톤수요금표|특장차요금표|견인표|요금표|요금양식|표준요금계산서|요금\s*표)/.test(t) || /(견인|구난|표준|국토부)?\s*요금표/.test(s);
    if (/(견적|견인비|견인요금|비용|얼마|km|키로|톤)/.test(t) && !isFee && !isInvoice) return null;   /* 견적 계산은 견적 엔진 */
    if (isInvoice) return { page: 'invoice' };
    if (isFee) return { page: 'fee' };
    return null;
  }
  function runFeeTable(args, text) {
    var t = T(); var pre = null;
    try { if (t.rkDocSetPrefillText) pre = t.rkDocSetPrefillText(text); } catch (e) {}
    try { if (t.openDocSet) t.openDocSet(args.page); } catch (e) {}
    try { if (pre && t.rkDocSetApplyPrefill) t.rkDocSetApplyPrefill(pre); } catch (e2) {}
    try { if (t.dsMaxLock) t.dsMaxLock('open'); } catch (e3) {}
    log('fee_table', { page: args.page, prefill: !!pre });
    if (args.page === 'invoice') return { reply: '네! 표준요금 계산서를 바로 펼쳐 보여 드렸어요. 금액은 위 화면 1장에 다 들어 있어요.' };
    return { reply: '네! 표준 요금표를 바로 펼쳐 보여 드렸어요. 구간·거리별 금액과 하체작업비·할증까지 한눈에 보실 수 있어요.' };
  }

  /* ── 7. 견인 요금 계산기 열기 ─────────────────────────────────────────────── */
  function matchFeeCalc(text) {
    var s = stripWake(text); var t = s.replace(/\s+/g, '');
    if (!/(요금\s*계산기|견인\s*요금\s*계산기|계산기\s*(열어|켜|보여|띄워|열|꺼내|펼쳐|보자|볼래|화면)|계산기)/.test(s)) return null;
    if (/(계산서|동의서|요금표)/.test(s)) return null;
    if (/(끄|꺼|닫|치워)/.test(t)) return null;
    return {};
  }
  function runFeeCalc(args, text) {
    var t = T(); var pre = null;
    try { if (t.rkDocSetPrefillText) pre = t.rkDocSetPrefillText(text); } catch (e) {}
    try { if (t.openDocSet) t.openDocSet('fee'); } catch (e) {}
    try { if (pre && t.rkDocSetApplyPrefill) t.rkDocSetApplyPrefill(pre); } catch (e1) {}
    log('fee_calc', { prefill: !!pre });
    return { reply: '네! 2장 통합 세트의 2/2 표준요금 계산서를 열었어요. 차종과 거리, 짐 여부를 말씀하시면 표준요금표로 바로 계산해 드릴게요.' };
  }

  /* ── 8. 외관 변경 — 글자 투명도 · 색 · 크기 · 모양 · 배경(관리자 4984 인증에서만) ── */
  function appHandle(raw) {
    try { if (window.RkAppearance && RkAppearance.handle) return RkAppearance.handle(raw); } catch (e) {}
    return { matched: false };
  }
  function matchTextAlpha(text) {
    var s = stripWake(text); if (!s) return null;
    /* v820 (#164292) — 외관(글자 투명도) 변경은 «관리자»가 명시된 문장에서만 */
    if (!/관리자/.test(s)) return null;
    if (!/(글자|글씨|문구|텍스트|라벨|폰트)/.test(s)) return null;
    if (!/(투명|반투명|흐리|흐려|연하게|진하게|보이게|선명|원래대로)/.test(s)) return null;
    return { raw: s };
  }
  function runTextAlpha(args, text) {
    var r = appHandle(text || (args && args.raw) || '');
    if (r && r.matched) { log('set_text_alpha', r); return { reply: r.reply }; }
    return null;
  }
  function matchUiColor(text) {
    var s = stripWake(text); if (!s) return null;
    /* v820 (#164292) — 외관(버튼·글자 색) 변경은 «관리자»가 명시된 문장에서만 */
    if (!/관리자/.test(s)) return null;
    var color = /(노란색|노란|노랗게|노랗|노랑|빨간색|빨간|빨강|빨갛게|빨갛|파란색|파란|파랑|파랗게|파랗|초록색|초록|검정색|검정|검은|흰색|하얀|하얗게|회색|주황색|주황|보라색|보라|하늘색|분홍색|분홍|핑크|남색|네이비|블랙|화이트|그레이|레드|블루|그린|옐로)/.test(s);
    if (!color) return null;
    if (!/(버튼|제목|탭|표|머리글|헤더|카드|소분류|글자|글씨|이거|방금|눌렀던|선택한|전체|메뉴|칩|시트|패널)/.test(s)) return null;
    return { raw: s };
  }
  function runUiColor(args, text) {
    var r = appHandle(text || (args && args.raw) || '');
    if (r && r.matched) { log('set_ui_color', r); return { reply: r.reply }; }
    return null;
  }
  var BG_WORDS = /(배경|바탕|밤하늘|별밤|물방울|시냇물|냇물|시내|계곡|바닷가|바다|해수욕장|해변|파도|그라데이션|단색|어둡게|검정\s*배경|자동차\s*사진|크레인\s*사진|그라데이션으로|겨울|눈\s*오|눈\s*내|설경|벚꽃|봄\s*풍경|봄\s*꽃|가을|단풍|숲|풍경\s*화면|풍경화면|원래화면|원래\s*화면|기본\s*배경|배경\s*(초기화|빼|지워|없애))/;
  function matchAppearance(text) {
    var s = stripWake(text); if (!s) return null;
    /* v820 (#164265·#164292) — 전역 외관·화면·버튼 변경 가드는 문장에 «관리자»가 명시된 경우에만 동작 */
    if (!/관리자/.test(s)) return null;
    if (/(놔둬|놓아둬|그냥\s*둬|그대로\s*둬|유지해|건드리지\s*마)/.test(s)) return null;
    /* «나 관리자인데 배경 바꿔» → «관리자» 호칭은 지우고 외관 명령 본문만 본다 */
    s = s.replace(/(나\s*)?관리자인?데?|관리자/g, ' ').replace(/\s+/g, ' ').trim() || stripWake(text);
    var t = s.replace(/\s+/g, '');
    /* 원래대로(외관 규칙이 있을 때) */
    if (/(원래대로|원복|되돌려|초기화|리셋|원래화면변경|원래화면|원래\s*화면|기본\s*배경|기본배경|배경\s*(초기화|빼|지워|없애))/.test(s) && !/(배율|확대|축소|화면\s*크기)/.test(s)) return { raw: s };
    if (BG_WORDS.test(s)) {
      /* 프리셋에 없는 배경(예: “우주 성운 배경으로”·“사막 풍경”)은 make_background 가 맡도록 양보 */
      var _bgKnown = /(밤하늘|별밤|물방울|방울|이슬|시냇물|시넷물|냇물|시내|계곡|바닷가|바다|해수욕장|해변|파도|자동차|크레인|렉카\s*사진|도로|그라데이션|그라디언트|무지개|단색|검정|검은|블랙|어둡게|어두운|회색|그레이|파랑|파란|블루|흰색|하얀|화이트|원래대로|원복|되돌려|기본|초기|원래화면|원래\s*화면|겨울|눈\s*오|눈\s*내|설경|벚꽃|봄\s*꽃|봄\s*풍경|가을|단풍|숲)/;
      var _bgDesc = s.replace(/새\s*배경|배경|바탕|화면|월페이퍼|으로|로|바꿔\s*줘|바꿔|바꾸|변경|해\s*줘|해줘|해|줘|주세요|새로|만들어\s*줘|만들어|만들|그려\s*줘|그려|설정|좀|그리고|되게|하게/g, ' ').replace(/[\s.,!?~]+/g, '').trim();
      if (!_bgKnown.test(s) && _bgDesc.length >= 2) return null;
      if (/(배경|바탕|월페이퍼)/.test(s) && /(새로|만들|생성|그려)/.test(s) && !_bgKnown.test(s)) return null;
      return { raw: s };
    }
    if (/(투명|반투명|흐리게|연하게|보이게|선명하게)/.test(s) && /(cctv|씨씨티비|영상|비디오|화면|타일|카메라|시트|패널|표|카드|탭|버튼|제목|전체)/i.test(s)) return { raw: s };
    if (/(투명도|투명|반투명)/.test(s) && /(\d{1,3}\s*(%|퍼센트|프로))/.test(s)) return { raw: s };
    if (/(크게|작게|키워|줄여|커지게|작아지게)/.test(s) && /(글자|글씨|폰트|버튼|제목|탭|표|카드|소분류)/.test(s)) return { raw: s };
    if (/(둥글게|동그랗게|각지게|네모나게|모양)/.test(s) && /(버튼|제목|탭|표|카드|글자|전체)/.test(s)) return { raw: s };
    return null;
  }
  function runAppearance(args, text) {
    var r = appHandle(text || (args && args.raw) || '');
    if (r && r.matched) { log('set_appearance', r); return { reply: r.reply }; }
    return null;
  }
  /* ── 9. 확장 도구(에코·차량·경고등·맛집·장부·손글씨·새 배경·사진/지도 크기) ── */
  function ex(fn, args, text) { try { return window.RkExtra && RkExtra[fn] ? RkExtra[fn](args, text) : null; } catch (e) { return null; } }
  function exm(fn, text) { try { return window.RkExtra && RkExtra[fn] ? RkExtra[fn](text) : null; } catch (e) { return null; } }
  function matchEchoW(text) { return exm('matchEcho', text); }
  function runEchoW(args, text) { return ex('runEcho', args, text); }
  function matchVehicleW(text) { return exm('matchVehicle', text); }
  function runVehicleW(args, text) { return ex('runVehicle', args, text); }
  function matchWarningW(text) { return exm('matchWarning', text); }
  function runWarningW(args, text) { return ex('runWarning', args, text); }
  function matchPlacesW(text) { return exm('matchPlaces', text); }
  function runPlacesW(args, text) { return ex('runPlaces', args, text); }
  function matchLedgerW(text) { return exm('matchLedger', text); }
  function runLedgerW(args, text) { return ex('runLedger', args, text); }
  function matchHandDocW(text) { return exm('matchHandDoc', text); }
  function runHandDocW(args, text) { return ex('runHandDoc', args, text); }
  function matchMakeBgW(text) {
    /* v820 (#164292) — 새 배경 만들기도 «관리자» 명시 시에만 */
    if (!/관리자/.test(String(text || ''))) return null;
    return exm('matchMakeBg', text);
  }
  function runMakeBgW(args, text) { return ex('runMakeBg', args, text); }
  function matchSizeW(text) { return exm('matchSize', text); }
  function runSizeW(args, text) { return ex('runSize', args, text); }
  function matchEmoFxW(text) { return exm('matchEmoFx', text); }
  function runEmoFxW(args, text) { return ex('runEmoFx', args, text); }
  function matchForwardW(text) { return exm('matchForwardRequest', text); }
  function runForwardW(args, text) { return ex('runForwardRequest', args, text); }

  /* ── 19-b. v818b — 구난동의서(서류 3장) «작게 / 2분의1 비율» ↔ «크게/원래대로» 100% 복귀 ── */
  function docRatioPct(text) {
    var s = String(text || '');
    var m;
    if ((m = s.match(/(\d{1,2})\s*\/\s*(\d{1,2})/))) { var a = parseInt(m[1], 10), b = parseInt(m[2], 10); if (b > 0 && a > 0 && a < b) return Math.round(a / b * 100); }
    if ((m = s.match(/(\d{1,2})\s*분의\s*(\d{1,2})/))) { var den = parseInt(m[1], 10), num = parseInt(m[2], 10); if (den > 0 && num > 0 && num < den) return Math.round(num / den * 100); }
    if ((m = s.match(/(\d{1,3})\s*(?:%|퍼센트|프로)/))) { var p = parseInt(m[1], 10); if (p >= 15 && p <= 90) return p; }
    if (/(반\s*비율|반비율|반으로|반만|절반)/.test(s)) return 50;
    return 0;
  }
  function docPageOf(s) {
    if (/(요금표|견인표|운임표|단가표)/.test(s)) return 'fee';
    if (/(계산서|청구서|견적서)/.test(s)) return 'invoice';
    return 'consent';
  }
  function docSmallOn() { try { return !!(window.__rkDocSmall && window.__rkDocSmall.on); } catch (e) { return false; } }
  function matchDocSize(text) {
    var s = stripWake(text); if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(유튜브|유투브|노래방|cctv|씨씨티비|네이버|지도|경로|날씨|카메라|사진|글자|글씨|폰트|자막|버튼|제목|탭|카드)/i.test(s)) return null;
    /* v943b (345 P0#2) — 질문형(알려줘·기준·면책·주의·뭐야·어떻게·할증)은 서류 크기 명령이 아니다 → 절대 가로채지 않는다 */
    if (/(알려줘|알려\s*줘|알려|기준|면책|주의|뭐야|뭐지|뭐예요|어떻게|할증|설명|궁금|물어)/.test(s)) return null;
    var doc = /(동의서|요금표|견인표|운임표|단가표|계산서|청구서|견적서|서류|3장세트|삼장세트|서류세트)/.test(s);
    /* v943b (345 P0#2) — 크기 동사(작게·줄여·축소·크게·키워·확대·반으로)가 필수. 숫자 % 단독으로는 절대 실행하지 않는다 */
    var sizeVerb = /(작게|작아|조그맣게|조그많게|조그마|조그많|줄여|줄여줘|미니|피피|pip|축소|반으로|절반|크게|키워|커지게|확대|전체화면|풀화면|원래대로|원상복구|초기화|되돌려)/i.test(s);
    if (!sizeVerb) return null;
    var small = /(작게|작아|조그맣게|조그많게|조그마|조그많|줄여|줄여줘|미니|피피|pip|축소|반으로|절반|비율|\d+\s*분의\s*\d+|\d+\s*\/\s*\d+|\d{1,3}\s*(?:%|퍼센트|프로))/i.test(s);
    var big = /(크게|키워|커지게|확대|전체화면|풀화면|원래대로|원상복구|초기화|되돌려)/.test(s);
    var on = docSmallOn();
    var pct = docRatioPct(s);
    if (doc && small) {
      if (!pct) pct = /(조그맣게|조그많게|조그마|조그많|미니|아주\s*작게)/.test(s) ? 35 : 50;
      return { small: true, pct: pct, page: docPageOf(s) };
    }
    if (doc && big) return { small: false, page: docPageOf(s) };
    if (on && big && !doc) return { small: false, page: null };
    if (on && pct && !doc) return { small: true, pct: pct, page: null };
    return null;
  }
  function runDocSize(args, text) {
    var t = T(); if (!t) return null;
    args = args || {};
    var pg = args.page || null;
    if (args.small === false) {
      if (docSmallOn() && t.docSmallRestore) {
        try { t.docSmallRestore(); } catch (e0) {}
        log('doc_size', { small: false, pct: 100, restored: true, page: pg });
        return { reply: '네! 서류를 다시 100% 전체 화면으로 크게 펼쳤어요.' };
      }
      try { if (t.openDocSet) t.openDocSet(pg || 'consent'); } catch (e1) {}
      try { if (t.applySize) t.applySize('full'); } catch (e2) {}
      try { if (t.dsOpenFull && t.state.view === 'docset') t.dsOpenFull(pg || 'consent'); } catch (e3) {}
      log('doc_size', { small: false, pct: 100, page: pg });
      return { reply: '네! 서류를 100% 전체 화면으로 크게 펼쳤어요.' };
    }
    var pct = Math.max(20, Math.min(85, Math.round(Number(args.pct) || 50)));
    var label = pg === 'fee' ? '표준 요금표' : (pg === 'invoice' ? '표준요금 계산서' : '구난동의서');
    function done() {
      try { if (t.docSmallApply) t.docSmallApply(pct); } catch (e4) {}
      log('doc_size', { small: true, pct: pct, page: pg || '' });
      return { reply: label + '를 ' + pct + '% 비율로 작게 띄웠어요 — 아래 대화창이 함께 보여요. 다시 크게 보려면 “크게” 또는 “원래대로”라고 말씀해 주세요.' };
    }
    var cur = ''; try { cur = t.state.view; } catch (e5) {}
    var curPg = null; try { curPg = t.dsState ? t.dsState.page : null; } catch (e6) {}
    var want = pg === 'consent' ? 0 : (pg === 'invoice' ? 2 : (pg === 'fee' ? 1 : null));
    if (cur !== 'docset' || (want != null && curPg != null && curPg !== want)) {
      try { window.__rkDocSmall = { on: true, pct: pct, pending: true, page: want == null ? 0 : want, at: Date.now() }; } catch (e7) {}
      try { document.documentElement.classList.add('rk-doc-small'); } catch (e8) {}
      try { t.openView('docset', { raw: '', dsPage: pg || 'consent' }); } catch (e9) {}
      return waitFor(function () { try { return t.state.view === 'docset'; } catch (e) { return false; } }, 4000, 60).then(function () {
        return new Promise(function (res) { setTimeout(function () { var rr = done(); setTimeout(function () { try { if (docSmallOn()) t.docSmallApply(pct); } catch (e10) {} }, 180); res(rr); }, 140); });
      });
    }
    var r = done();
    setTimeout(function () { try { if (docSmallOn()) t.docSmallApply(pct); } catch (e11) {} }, 160);
    return r;
  }

  /* ── 19-c. v818b — «처음화면/홈으로» → 홈 복귀 · «이전 화면/화면 이전으로/뒤로» → LIFO 1단계 복귀 ── */
  function matchViewNav(text) {
    var s = stripWake(text); if (!s) return null;
    if (/(유튜브|유투브|노래방|cctv|씨씨티비|네이버|지도|경로|요금표|동의서|계산서|사진|날씨|주식|뉴스|볼륨|소리|음악|노래)/i.test(s)) return null;
    var t = s.replace(/\s+/g, '').replace(/[.!?~…]+$/g, '');
    if (/^(처음|처음화면|첫화면|초기화면|홈|홈화면|홈스크린|메인화면)(으로|로|에)?(돌아가|돌아와|복귀|가|가줘|보여줘|보여|열어|열어줘|켜|켜줘|해|해줘|줘|줘요|주세요|부탁해|부탁)?(줘|줘요|주세요)?$/.test(t)) return { dir: 'home' };
    if (/^(뒤로|뒤로가|뒤로가기|뒤로가줘|뒤로돌아가|뒤로돌아가기|되돌리기|백|백으로)(줘|줘요|주세요|가|가줘|해|해줘)?$/.test(t)) return { dir: 'back' };
    if (/^(화면|창|페이지)?(을|를)?이전(화면|창|페이지|뷰|걸로|장)?(으로|로|에)?(돌아가|돌아와|복귀|되돌려|되돌아가|돌려|가|해줘|해|줘|줘요|주세요)?(줘|줘요|주세요)?$/.test(t) && /이전/.test(t) && /(화면|창|페이지|뷰|이전으로)/.test(t)) return { dir: 'back' };
    return null;
  }
  function runViewNav(args, text) {
    var t = T(); if (!t) return null;
    var appearance = false;
    try { var st = (window.RkAppearance && RkAppearance.state) ? RkAppearance.state() : null; appearance = !!(st && (st.bgTheme || (st.rules && st.rules.length))); } catch (e0) {}
    if (args && args.dir === 'home') {
      try { t.openView('home', { raw: '' }); } catch (e1) {}
      log('view_nav', { dir: 'home', appearance: appearance });
      return { reply: '네! 처음 화면(홈)으로 돌아왔어요.' };
    }
    var via = ''; try { via = (t.goBackView && t.goBackView()) || ''; } catch (e2) {}
    log('view_nav', { dir: 'back', via: via, appearance: appearance });
    if (via) return { reply: '네! 이전 화면으로 돌아갔어요.' + (appearance ? ' 바꾸신 배경·색은 그대로예요 — 되돌리려면 “원래대로”라고 말씀해 주세요.' : '') };
    return { reply: '돌아갈 이전 화면이 없어요 — 지금 처음 화면(홈)이에요.' + (appearance ? ' 바꾸신 배경·외관을 되돌리려면 “원래대로”라고 말씀해 주세요.' : '') };
  }

  /* ── 19-d. v818c — «손글씨» «화면에 쓸게» «필기판» → 화면에 직접 쓰는 손글씨 필기판(#rk818cPad) ── */
  function matchHandPad(text) {
    var s = stripWake(text); if (!s) return null;
    var t = s.replace(/\s+/g, '').replace(/[.!?~…]+$/g, '');
    /* 사진·촬영·종이·옮겨적기(사진 OCR)는 기존 hand_doc 에 양보 */
    if (/(사진|찍어|찍|촬영|카메라|갤러리|노트|종이|옮겨|전사|판독|읽어|인식)/.test(s)) return null;
    if (/(닫|꺼|끄|취소|그만|지워|지우)/.test(t)) return null;
    if (/(화면에\s*(?:써|쓸|쓰|글씨|글자)|화면\s*글씨|화면\s*글자|필기판|필기\s*판|손글씨\s*판|손글씨\s*입력|손글씨로|손가락으로\s*(?:써|쓰|쓸)|직접\s*(?:써|쓰|쓸)|쓸게|쓸께|쓰는\s*판|글씨\s*판|글씨판)/.test(s)) return { open: true };
    if (/^(?:손글씨|손글씨(?:켜|열어|보여|해|해줘|열어줘|켜줘|보여줘)|손글씨로(?:해|써|쓸래))$/.test(t)) return { open: true };
    return null;
  }
  function runHandPad(args, text) {
    var api = window.__rk818c;
    if (!api || typeof api.open !== 'function') {
      return { reply: '손글씨 필기판을 아직 불러오지 못했어요 — 잠시 뒤 다시 말씀해 주세요.' };
    }
    try { api.open(); } catch (e0) {}
    log('hand_pad', { open: true });
    return { reply: '네! 손글씨 필기판을 열었어요. 화면에 손가락으로 써서 [인식해서 입력]이나 [바로 전송]을 누르면 돼요.' };
  }
  function matchHandPadW(text) { return matchHandPad(text); }

  /* ── 19-e. v819 — «12가3456 동의서랑 사진 보여 줘» «어제 견적조회» → 견적조회(doc_lookup) ── */
  function matchDocLookup(text) {
    var s = stripWake(text); if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(닫|꺼|끄|취소|그만)/.test(t) && !/(조회|검색)/.test(t)) return null;
    var explicit = /(견적\s*조회|견적조회|견적\s*검색|견적\s*찾아|지난\s*견적|어제\s*(?:견적|작업|출동)|그제\s*(?:견적|작업|출동)|그저께\s*(?:견적|작업|출동)|오늘\s*(?:견적|작업|출동)|현장\s*사진\s*(?:보여|열어)|동의서랑\s*사진|사진이랑\s*동의서)/.test(s);
    var carM = s.match(/([가-힣]{1,2}\s*\d{2,3}\s*[가-힣]\s*\d{4})/) || s.match(/(\d{2,3}\s*[가-힣]\s*\d{4})/);
    var docWord = /(동의서|계산서|견적|사진|서류)/.test(s);
    var showWord = /(보여|열어|찾아|불러|꺼내|조회|검색|봐|줘)/.test(s);
    if (!explicit && !(carM && docWord)) return null;
    if (carM && !showWord && !explicit) return null;
    var dayM = /(어제|그저께|그제|오늘)/.exec(s);
    return { carNo: carM ? carM[1].replace(/\s+/g, '') : '', day: dayM ? dayM[1] : '', raw: s };
  }
  function runDocLookup(args, text) {
    args = args || {};
    var t = T(); if (!t) return null;
    var fn = t.openQuoteLookup || (window.__rk819 && window.__rk819.openLookup) || null;
    if (!fn) return { reply: '견적조회를 아직 불러오지 못했어요 — 잠시 뒤 다시 말씀해 주세요.' };
    var opts = {};
    if (args.carNo) { opts.carNo = args.carNo; opts.q = args.carNo; opts.autoFirst = true; }
    if (args.day) { opts.day = args.day; opts.autoFirst = true; }
    try { fn(opts); } catch (e) {}
    log('doc_lookup', { carNo: args.carNo || '', day: args.day || '' });
    var head = args.carNo ? (args.carNo + ' ') : (args.day ? (args.day + ' ') : '');
    return { reply: head + '견적조회를 열었어요 — 카드를 누르면 계산서·동의서·그날 현장 사진이 한 묶음으로 열려요.' };
  }

  /* ── 19-f. v824 (#165977·#165980) — «녹음시켜/녹음해/동의 녹음/현장 녹음» → 구난동의서 현장 동의 녹음 바로 연결 ── */
  function matchConsentRecord(text) {
    var s = stripWake(text); if (!s) return null;
    var t = s.replace(/\s+/g, '').replace(/[.!?~…]+$/g, '');
    if (!/녹음|레코딩|record/i.test(s)) return null;
    if (/(끈|꾼|중지|정지|멈쳐|그만|마무리|종료|끝)/.test(t) && !/(시작|켜줘|틀어)/.test(t)) return null;
    if (/(유튜브|유훀브|노래|음악|노래방|영상\s*녹화|비디오)/i.test(s) && !/(동의|현장|구난)/.test(s)) return null;
    var consent = /(동의|현장|구난|차주|고지)/.test(s);
    var wants = /녹음\s*(?:시켜|시작|해|켜|틀어|해줘|켜줘|시켜봐)/.test(s) || /^(?:레키야?\s*)?(?:사란이?\s*)?녹음(?:을|\s*좍)?(?:\s*(?:시작해|시켜|시켜줘|시켜봐|해|해줘|켜|켜줘|틀어|틀어줘))?$/.test(t);
    if (!consent && !wants) return null;
    return { open: true, start: true, raw: s };
  }
  function runConsentRecord(args, text) {
    var t = T(); if (!t) return null;
    function clickRec() {
      var btn = document.getElementById('rk819RecBtn') || document.getElementById('cs-rec-btn');
      if (!btn) return false;
      if (btn.id === 'rk819RecBtn') {
        if (btn.classList.contains('stop')) { log('consent_record', { started: 'already' }); return true; }
        try { btn.click(); } catch (e0) {}
        try { if (btn.scrollIntoView) btn.scrollIntoView({ block: 'center' }); } catch (e1) {}
        return true;
      }
      if (!btn || !btn.offsetParent) return false;
      if (btn.classList.contains('on')) { log('consent_record', { started: 'already' }); return true; }
      try { btn.click(); } catch (e0) {}
      try { if (btn.scrollIntoView) btn.scrollIntoView({ block: 'center' }); } catch (e1) {}
      setTimeout(function () { try { if (btn.scrollIntoView) btn.scrollIntoView({ block: 'center' }); } catch (e2) {} }, 500);
      return true;
    }
    function go() {
      var cur = ''; try { cur = t.state.view; } catch (e3) {}
      var pg = null; try { pg = t.dsState ? t.dsState.page : null; } catch (e4) {}
      if (cur !== 'docset' || pg !== 0) {
        try { t.openDocSet('consent'); } catch (e5) {}
      }
      return waitFor(function () { return !!(document.getElementById('rk819RecBtn') || (document.getElementById('cs-rec-btn') && document.getElementById('cs-rec-btn').offsetParent)); }, 6000, 80).then(function () {
        return new Promise(function (res) {
          setTimeout(function () {
            var ok = clickRec();
            log('consent_record', { opened: true, clicked: ok });
            res({ reply: ok
              ? '네! 구난동의서 현장 동의 녹음을 바로 시작해 드릴게요 — 아래 고지 문구를 차주에게 읽어 주세요. (녹음 중에는 빨간 ● LIVE 표시)'
              : '구난동의서를 열었어요 — [현장 동의 녹음 시작] 버튼을 누르면 녹음이 시작되어요.' });
          }, 220);
        });
      });
    }
    var r = go();
    return r;
  }

  /* ── 19-g. v880 (90번 · 2026-12-29 19:48 통화) — 현장 즉시응대 ─────────────
     사장님 지시: “레키도 똑똑이처럼 현장 말을 탁탁 알아듣게 해 달라”
     · “빨리 창 열어, 사인해야 돼” → 구난동의서 + 큰 서명 패드(서명창)를 바로 연다(되묻기 0).
     · “750만 원에 하기로 했어” → 방금 보고 있는 동의서·계산서의 협의 금액으로 바로 반영한다.
     · “서명 난 창 띄워줘” → 서명 패드(서명 캔버스)를 즉시 띄운다. */
  function matchFieldSign(text) {
    var s = stripWake(text); if (!s) return null;
    var t = s.replace(/\s+/g, '').replace(/[.!?~…。！？]+$/g, '');
    if (!/(사인|싸인|서명)/.test(t)) return null;
    if (/(유튜브|노래|음악|카드|결제|공인인증서|금융인증서|은행|대출|보험료|청약|매매계약|임대차|근로계약)/.test(t)) return null;
    /* 닫기·지우기·취소는 여는 말이 아니다 */
    if (/(지워|지우|취소|닫아|닫어|꺼줘|꺼|끄|그만|초기화)/.test(t) && !/(열어|열|띄워|띄|보여|켜|새로)/.test(t)) return null;
    /* 이미 끝난 서명을 되묻는 말(«서명 완료했어?»·«서명 됐어?»)은 연다로 가지 않는다 */
    if (/(사인|서명)(완료|됐|된|한|끝난|남|있|했)/.test(t) && !/(해야|할게|할거|할거야|하러|받아야|받을게|열어|열|띄워|띄|창|화면|판|패드|칸|란)/.test(t)) return null;
    /* 순수 질문(«서명이 뭐야»·«서명 어떻게 해»)은 양보 */
    if (/(뭐야|뭐지|뭐예요|뭐에요|무슨|어떻게|왜|언제|어디|가능해|되나|하나요|인가요|있어\?|있나)/.test(t) && !/(열어|열|띄워|띄|보여|켜|해야|하러|받아야|하자)/.test(t)) return null;
    var ask = /(열어|열|띄워|띄우|띄|보여|켜|펼쳐|꺼내|올려|나와|줘|주라|주세요|주쇼|하자|합시다)/.test(t);
    var need = /(해야|해야돼|해야지|해야되|해야해|하러|할게|할거|할거야|받아야|받을게|받자|준비|필요)/.test(t);
    var about = /(창|화면|판|패드|칸|란|캔버스|동의서|구난|견인|서류|여기|이거|그거|서명|사인)/.test(t);
    if (!(ask || need || about)) return null;
    return { open: true, raw: s };
  }
  function runFieldSign(args, text) {
    var t = T(); if (!t) return null;
    function padOpen() { try { return !!(t.dsSigModalIsOpen && t.dsSigModalIsOpen()); } catch (e0) { return false; } }
    function ensureConsent() {
      var cur = ''; try { cur = t.state.view; } catch (e1) {}
      var pg = null; try { pg = t.dsState ? t.dsState.page : null; } catch (e2) {}
      if (cur !== 'docset' || pg !== 0) { try { t.openDocSet('consent'); } catch (e3) {} }
      return waitFor(function () { try { return t.state.view === 'docset' && !!document.getElementById('dsSigModal') && !!document.getElementById('cnSign'); } catch (e4) { return false; } }, 5000, 60);
    }
    if (padOpen()) { log('field_sign', { opened: 'already' }); return { reply: '서명창은 이미 열려 있어요 — 손가락으로 서명하고 [서명 완료]를 누르면 돼요.' }; }
    return ensureConsent().then(function (ok) {
      if (!ok) return { reply: '구난동의서 서명창을 열지 못했어요 — 잠시 뒤 다시 말씀해 주세요.' };
      return new Promise(function (res) {
        setTimeout(function () {
          var opened = false; try { opened = !!(t.dsOpenSigModal && t.dsOpenSigModal()); } catch (e5) { opened = false; }
          log('field_sign', { opened: opened });
          res({ reply: opened ? '네! 구난동의서 서명창 바로 열었어요 — 손가락으로 서명하고 [서명 완료]를 누르면 돼요.' : '구난동의서는 열었어요 — 서명란을 톡 누르면 큰 서명창이 열려요.' });
        }, 140);
      });
    });
  }

  /* 한국어 금액(«750만 원»·«칠백오십만원»·«7,500,000원»·«1억 2천만 원») → 원 단위 정수 */
  function rkFieldWon(numStr) {
    var s = String(numStr || '').replace(/,/g, '').replace(/\s+/g, '');
    if (!s) return 0;
    var KO = { '영': 0, '공': 0, '일': 1, '이': 2, '삼': 3, '사': 4, '오': 5, '육': 6, '칠': 7, '팔': 8, '구': 9 };
    var U = { '십': 10, '백': 100, '천': 1000 };
    var total = 0, section = 0, number = 0, has = false;
    for (var i = 0; i < s.length; i++) {
      var c = s.charAt(i);
      if (c >= '0' && c <= '9') { number = number * 10 + (c.charCodeAt(0) - 48); has = true; }
      else if (c === '.') { /* 소수점은 금액에서 버림 */ }
      else if (KO[c] != null) { number = KO[c]; has = true; }
      else if (U[c]) { section += (number || 1) * U[c]; number = 0; has = true; }
      else if (c === '만') { section += number; number = 0; total += (section || 1) * 10000; section = 0; has = true; }
      else if (c === '억') { section += number; number = 0; total += (section || 1) * 100000000; section = 0; has = true; }
      else if (c === '원') break;
      else break;
    }
    if (!has) return 0;
    total += section + number;
    return Math.round(total);
  }
  function extractFieldWon(text) {
    var s = String(text || '').replace(/\s+/g, ' ');
    var m = s.match(/(?:[0-9][0-9,]*(?:\.[0-9]+)?|[영공일이삼사오육칠팔구])\s*(?:억|만)/);
    if (m) {
      var tail = s.slice(m.index);
      var mm = tail.match(/^[0-9,.\s영공일이삼사오육칠팔구십백천만억원]+/);
      if (mm) { var v1 = rkFieldWon(mm[0]); if (v1 >= 1000) return v1; }
    }
    var k = s.match(/[영공일이삼사오육칠팔구십백천만억]{2,}\s*원?/);
    if (k) { var v2 = rkFieldWon(k[0]); if (v2 >= 1000) return v2; }
    var w = s.match(/([0-9][0-9,]*(?:\.[0-9]+)?)\s*원/);
    if (w) { var v3 = rkFieldWon(w[1]); if (v3 >= 1000) return v3; }
    return 0;
  }
  function matchFieldAmount(text) {
    var s = stripWake(text); if (!s) return null;
    var t = s.replace(/\s+/g, '').replace(/[.!?~…。！？]+$/g, '');
    if (/(견인비|구난비|작업비|요금|견적서|요금표|계산서|동의서)/.test(t) && !/(하기로|합의|결정|확정)/.test(t)) return null;
    var n = extractFieldWon(s);
    if (!(n >= 1000)) return null;
    var strong = /(하기로|하기루|합의|결정|확정|해줘|해줘요|해놔|해놓|으로해|으로하|에해|에하|로해|로하|넣어|기입|입력|찍어|적어|반영|바꿔|맞춰|할게|할래|하자|했어|했어요|했다)/.test(t);
    var weak = /(금액|총액|협의금액|합의금|얘기했|이야기했|말했|약속|됐어|됐다|이야|이지|이에요|예요)/.test(t);
    var isQ = /(얼마|가능|되나|될까|어때|인가|나와|나오|인지|할까|맞나|맞아|어떻|있어|있나)/.test(t);
    if (!strong && !(weak && !isQ)) return null;
    return { amount: n, raw: s };
  }
  function runFieldAmount(args) {
    var t = T(); if (!t) return null;
    args = args || {};
    var n = Math.round(Number(args.amount) || 0);
    if (!(n > 0)) return { reply: '금액을 못 알아들었어요 — “750만 원에 하기로 했어”처럼 한 번만 다시 말씀해 주세요.' };
    function ensureView() {
      var cur = ''; try { cur = t.state.view; } catch (e0) {}
      if (cur !== 'docset' && cur !== 'simpfee') { try { t.openDocSet('consent'); } catch (e1) {} }
      return waitFor(function () { try { var v = t.state.view; return (v === 'docset' || v === 'simpfee') && !!document.getElementById('dsTotal'); } catch (e2) { return false; } }, 5000, 60);
    }
    return ensureView().then(function (ok) {
      if (!ok) return { reply: '금액을 넣을 구난동의서를 열지 못했어요 — 잠시 뒤 다시 말씀해 주세요.' };
      try { t.dsSetAmtManual(n); } catch (e3) {}
      var st = {}; try { st = window.__talkDSState || {}; } catch (e4) {}
      log('field_amount', { amount: n, total: st.total || 0, manual: !!st.amtManual });
      var wonTxt = n.toLocaleString('ko-KR');
      var extra = (st.total && Number(st.total) !== n) ? (' · 총액 ' + Number(st.total).toLocaleString('ko-KR') + '원') : '';
      return { reply: '네! 방금 서류에 협의 금액 ' + wonTxt + '원을 바로 넣었어요' + extra + '. 서명하고 저장하면 돼요.' };
    });
  }

  /* ══ ② 도구 표 — 한 곳에서 관리 ══════════════════════════════════════════ */
  var TOOLS = [
    { id: 'field_sign', label: '현장 즉시 서명창(구난동의서 서명 패드) 열기', say: '빨리 창 열어 사인해야 돼 · 서명창 열어 · 서명 난 창 띄워줘', match: matchFieldSign, run: runFieldSign },
    { id: 'field_amount', label: '현장 즉시 협의 금액 반영', say: '750만 원에 하기로 했어 · 금액 750만원으로 해', match: matchFieldAmount, run: runFieldAmount },
    { id: 'consent_record', label: '구난동의서 현장 동의 녹음 시작', say: '녹음시켜 · 녹음 시작 · 녹음해 · 동의 녹음 · 현장 녹음', match: matchConsentRecord, run: runConsentRecord },
    { id: 'hand_pad', label: '손글씨 필기판(화면에 직접 쓰기)', say: '손글씨 · 화면에 쓸게 · 필기판', match: matchHandPad, run: runHandPad },
    { id: 'doc_size', label: '구난동의서 작게(비율)/크게', say: '구난동의서 작게띄어줘 · 구난동의서 2분의1 비율로 · 크게 · 원래대로', match: matchDocSize, run: runDocSize },
    { id: 'view_nav', label: '처음화면(홈)/이전 화면 복귀', say: '처음화면 · 홈으로 · 이전 화면 · 화면 이전으로해줘 · 뒤로', match: matchViewNav, run: runViewNav },
    { id: 'room_wall', label: '상황실 모니터 월', say: '상황실 50칸 · 모니터 20칸 · CCTV 100개', match: matchRoomWall, run: runRoomWall },
    { id: 'room_page', label: '상황실 화면 넘기기', say: '다음 화면 · 앞 화면 · 2번째 화면', match: matchRoomPage, run: runRoomPage },
    { id: 'cctv_many', label: '도로 CCTV 여러 개', say: 'CCTV 6개 틀어줘', match: matchCctvMany, run: runCctvMany },
    { id: 'karaoke_song', label: '노래방 곡 찾아 틀기', say: '이선희 소녀의 기도 노래방으로', match: matchKaraoke, run: runKaraoke },
    { id: 'youtube_second', label: '유튜브 두 번째 칸', say: '두 번째 칸에 ○○ 틀어줘 · 이 노래 냅두고 다른 거 틀어줘', match: matchYtSecond, run: runYtSecond },
    { id: 'route_show', label: '노선도·경로 보여주기', say: '노선도 같이 보여줘 · 여기 가고 싶어 내비 실행', match: matchRouteShow, run: runRouteShow },
    { id: 'set_echo', label: '노래방 에코 조절', say: '에코 줄여 줘 · 에코 2%로 · 에코 꺼 줘 · 에코 조금만', match: matchEchoW, run: runEchoW },
    { id: 'set_text_alpha', label: '글자 투명도', say: '글자 투명하게 · 반투명으로 · 투명도 30% · 다시 보이게 · 원래대로', match: matchTextAlpha, run: runTextAlpha },
    { id: 'set_ui_color', label: '버튼·제목·표 색 바꾸기', say: '이 버튼 노란색으로 · 제목 노란색으로 · 표 머리글 파란색으로', match: matchUiColor, run: runUiColor },
    { id: 'set_appearance', label: '외관(색·투명도·크기·모양·배경) 범용', say: 'CCTV 반투명으로 · 버튼 크게 · 둥글게 · 밤하늘로 · 물방울 배경으로 · 시냇물로 · 바닷가로 · 원래대로', match: matchAppearance, run: runAppearance },
    { id: 'vehicle_spec', label: '차량 제원·휠·타이어', say: '이 차 휠 몇 인치야 · 타이어 뭐야 · 5톤 제원 알려 줘', match: matchVehicleW, run: runVehicleW },
    { id: 'warning_light', label: '계기판 경고등 판독', say: '이 경고등 뭐야 · 엔진 체크등 · DPF · 요소수', match: matchWarningW, run: runWarningW },
    { id: 'nearby_food', label: '주변 맛집·장소', say: '근처 맛집 · 여기 맛집 어디야 · 맛집 궁금해', match: matchPlacesW, run: runPlacesW },
    { id: 'ledger_make', label: '출동 장부 자동 생성', say: '장부 만들어 줘 · 오늘 출동 장부 정리해 줘', match: matchLedgerW, run: runLedgerW },
    { id: 'hand_doc', label: '손글씨 사진 → 문서', say: '손글씨 메모 사진 → 견적서·계산서·거래내역서', match: matchHandDocW, run: runHandDocW },
    { id: 'make_background', label: '새 배경 만들기', say: '새 배경으로 만들어 줘 · 그 배경 없으면 만들까요?', match: matchMakeBgW, run: runMakeBgW },
    { id: 'set_photo_map_size', label: '사진·지도 작게/크게', say: '사진 조그맣게 띄워 줘 · 지도 조그맣게 · 크게 띄워 줘', match: matchSizeW, run: runSizeW },
    { id: 'set_emo_fx', label: '감정 연출(빗방울·밝아짐) 켜기/끄기', say: '감정효과 꺼 줘 · 감정 연출 켜 줘', match: matchEmoFxW, run: runEmoFxW },
    { id: 'forward_request', label: '이든 전달 요청 접수', say: '이든한테 전달해 줘 · 서버 바꿔 줘 · 새 상품 등록해 줘', match: matchForwardW, run: runForwardW },
    { id: 'fee_table', label: '요금표·계산서 펼치기', say: '요금표 보여줘 · 견인표 띄워줘 · 계산서 보여줘', match: matchFeeTable, run: runFeeTable },
    { id: 'fee_calc', label: '견인 요금 계산기', say: '요금 계산해줘 · 계산기 열어줘', match: matchFeeCalc, run: runFeeCalc },
    { id: 'doc_lookup', label: '견적조회(계산서·동의서·현장 사진)', say: '12가3456 동의서랑 사진 보여 줘 · 어제 견적조회 · 지난 견적 찾아줘', match: matchDocLookup, run: runDocLookup },
  ];

  /* 기존 앱 엔진이 이미 잘하는 것은 양보한다(중복·오발동 0) */
  function yieldsToExisting(text) {
    var t = T(); if (!t) return false;
    var calls = ['matchQuoteEstimateCmd', 'matchRouteMapCmd', 'matchCamTalkCmd', 'matchDocSetOpenCmd', 'matchDocSetReopenCmd', 'matchDocSetCmd',
      'matchMultiCmd', 'matchGoNowCmd', 'matchShortsCmd', 'matchNationwideCmd', 'matchViaCmd', 'matchCctvMapCmd', 'matchCctvDirectCmd',
      'matchPartnerLookupCmd', 'matchShopRegCmd', 'matchTypeSoundCmd', 'matchShowAllCtxCmd', 'matchBackViewCmd',
      'matchDirectModuleCmd', 'matchTabCmd', 'matchSlotAssignCmd', 'matchPullCenterCmd', 'matchCardCloseCmd', 'matchCycleCmd',
      'matchStopMusicCmd', 'matchScreenCmd', 'matchExpandViewCmd', 'matchGlassMenuCmd', 'matchBgFxCmd', 'matchVolumeCmd',
      'matchLocSendCmd', 'matchPhoneActionCmd', 'matchChatFontCmd', 'matchChatClearCmd', 'matchChatRestoreCmd', 'matchPhotoOverlayCmd',
      'matchAddrLookupCmd', 'matchMusicPlayVerb', 'matchYoutubePlayCmd', 'matchYoutubeBackCmd', 'matchReelCmd', 'matchAdminCmd',
      'matchLangCmd', 'matchWeatherCmd', 'matchSituationMonitorCmd', 'matchQuoteTableCmd', 'matchQuoteFollowupCmd'];
    for (var i = 0; i < calls.length; i++) {
      var fn = t[calls[i]];
      if (typeof fn !== 'function') continue;
      try { if (fn(text)) return calls[i]; } catch (e) {}
    }
    return false;
  }

  function tryHandle(text) {
    var raw = clean(text); if (!raw) return null;
    var t = T(); if (!t) return null;
    /* 기존 엔진이 잡는 말은 양보(단, 우리 도구가 더 구체적으로 잡는 말은 예외) */
    var yieldTo = yieldsToExisting(raw);
    if (yieldTo) {
      var ov = false;
      /* 에코 문장은 화면 크기 명령(‘기본으로’)보다 우선 — “에코 기본으로”가 화면 크기로 새지 않게 */
      if (matchEchoW(raw)) ov = true;
      /* 확장 도구가 더 구체적으로 잡는 말은 기존 엔진(업체검색·화면명령 등)보다 우선 */
      if (matchVehicleW(raw) || matchWarningW(raw) || matchPlacesW(raw) || matchLedgerW(raw) || matchHandDocW(raw) || matchMakeBgW(raw) || matchSizeW(raw) || matchForwardW(raw) || matchEmoFxW(raw) || matchHandPadW(raw)) ov = true;
      if (matchDocSize(raw)) ov = true;   /* v818b — 서류 작게/비율/크게 는 기존 서류 열기·확대 보다 우선 */
      if (matchFieldSign(raw) || matchFieldAmount(raw)) ov = true;   /* v880 — 현장 즉시 서명창·협의금액 은 화면 크기 명령(«창 열어»)보다 우선 */
      if (matchDocLookup(raw)) ov = true;   /* v819 — 견적조회(차량번호·어제) 는 기존 서류 열기 보다 우선 */
      if (matchViewNav(raw)) ov = true;   /* v818b — 처음화면/이전 화면 는 cycle·탭 전환보다 우선 */
      if (yieldTo === 'matchChatFontCmd' && matchAppearance(raw)) ov = true;
      if (yieldTo === 'matchCctvDirectCmd' || yieldTo === 'matchDirectModuleCmd' || yieldTo === 'matchCctvMapCmd' || yieldTo === 'matchSituationMonitorCmd') {
        if (matchRoomWall(raw) || matchCctvMany(raw)) ov = true;
      }
      if ((yieldTo === 'matchCycleCmd' || yieldTo === 'matchTabCmd' || yieldTo === 'matchScreenCmd') && matchRoomPage(raw)) ov = true;
      if ((yieldTo === 'matchTabCmd' || yieldTo === 'matchCycleCmd' || yieldTo === 'matchMusicPlayVerb' || yieldTo === 'matchYoutubePlayCmd' || yieldTo === 'matchDirectModuleCmd') && matchKaraoke(raw)) ov = true;
      if ((yieldTo === 'matchYoutubePlayCmd' || yieldTo === 'matchMusicPlayVerb' || yieldTo === 'matchRouteMapCmd' || yieldTo === 'matchTabCmd' || yieldTo === 'matchCycleCmd' || yieldTo === 'matchScreenCmd') && matchYtSecond(raw)) ov = true;
      if ((yieldTo === 'matchRouteMapCmd' || yieldTo === 'matchTabCmd' || yieldTo === 'matchCycleCmd' || yieldTo === 'matchScreenCmd' || yieldTo === 'matchExpandViewCmd') && matchRouteShow(raw)) ov = true;
      if ((yieldTo === 'matchDocSetOpenCmd' || yieldTo === 'matchDocSetReopenCmd' || yieldTo === 'matchDocSetCmd') && matchFeeTable(raw)) ov = true;
      if (yieldTo === 'matchQuoteEstimateCmd' && matchFeeCalc(raw)) ov = true;
      if (yieldTo === 'matchGoNowCmd' && matchFeeTable(raw)) ov = true;
      if ((yieldTo === 'matchExpandViewCmd' || yieldTo === 'matchScreenCmd' || yieldTo === 'matchTabCmd' || yieldTo === 'matchCycleCmd' || yieldTo === 'matchMultiCmd' || yieldTo === 'matchDirectModuleCmd') && (matchTextAlpha(raw) || matchUiColor(raw) || matchAppearance(raw))) {
        ov = true;   /* 판정만 — 여기서 실행하면 도구 루프에서 한 번 더 적용돼 두 배가 된다 */
      }
      if (!ov) return null;
    }
    for (var i = 0; i < TOOLS.length; i++) {
      var tl = TOOLS[i]; var args = null;
      try { args = tl.match(raw); } catch (e) { args = null; }
      if (!args) continue;
      var res = null;
      try { res = tl.run(args, raw); } catch (e2) { res = { reply: '네!' }; }
      if (!res) continue;
      var item = { id: tl.id, label: tl.label, reply: res.reply || '네!', args: args };
      if (res && typeof res.then === 'function') { item.wait = res; item.reply = '네!'; item.wait.then(function (r) { try { if (r && r.reply) window.__rkVoiceToolLast = Object.assign({ id: tl.id, at: Date.now() }, { reply: r.reply }); } catch (e) {} }); }
      else { log(tl.id, { args: args, reply: item.reply }); }
      return item;
    }
    return null;
  }

  /* ══ ③ 앱 컨텍스트 (레키가 “지금 어디에 뭘 열었는지” 안다) ═══════════════════ */
  function context() {
    var t = T(); var st = (t && t.state) || {};
    var ctx = { ver: VERSION, at: Date.now(), view: st.view || '', mode: st.mode || '', admin: false, tabs: [], route: null, quote: null, room: null, yt: null, karaoke: null, camera: false, manual: false, docset: null, multi: null };
    try { ctx.admin = !!(t && t.isOwnerAdmin && t.isOwnerAdmin()); } catch (e) {}
    try { ctx.camera = !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()); } catch (e) {}
    try { ctx.manual = !!(window.__rk816m && window.__rk816m.isOpen && window.__rk816m.isOpen()); } catch (e) {}
    try { if (st.route && st.route.o && st.route.d) ctx.route = { from: st.route.o.name || '', to: st.route.d.name || '', km: st.route.km || 0, min: st.route.min || 0 }; } catch (e) {}
    try { if (st.lastQuoteCtx) ctx.quote = { ton: st.lastQuoteCtx.ton || 0, loaded: !!st.lastQuoteCtx.loaded, load: st.lastQuoteCtx.load || 0, specialPct: st.lastQuoteCtx.specialPct || 0, from: st.lastQuoteCtx.from || '', to: st.lastQuoteCtx.dest || '', via: st.lastQuoteCtx.via || '', at: st.lastQuoteCtx.at || 0 }; } catch (e) {}
    try { if (window.rkRoomPageState) { var r = window.rkRoomPageState(); if (r && r.on) ctx.room = r; } } catch (e) {}
    try { var ys = (t && t.ytState) || {}; if (ys && (ys.items && ys.items.length || ys.split)) ctx.yt = { q: ys.q || ys.kw || '', idx: ys.idx || 0, items: (ys.items || []).length, split: !!ys.split, splitActive: ys.splitActive || 1, vid1: (document.getElementById('ytFrame') || {}).getAttribute ? (document.getElementById('ytFrame').getAttribute('data-vid') || '') : '', vid2: (document.getElementById('ytFrame2') || {}).getAttribute ? (document.getElementById('ytFrame2').getAttribute('data-vid') || '') : '' }; } catch (e) {}
    try { if (window.rkKaraokeState) { var ks = window.rkKaraokeState(); if (ks && (ks.on || ks.built)) ctx.karaoke = { on: !!ks.on, song: ks.song || '', now: ks.now || '' }; } } catch (e) {}
    try { var ds = t && t.dsState; if (ds && st.view === 'docset') ctx.docset = { page: ds.page || 0 }; } catch (e) {}
    try { if (window.__talkMulti) ctx.multi = { n: window.__talkMulti.n, page: (window.__talkMultiPage || {}).page || 1, total: (window.__talkMultiPage || {}).total || 3 }; } catch (e) {}
    try { if (t && t.rkTabOpenTabs) ctx.tabs = t.rkTabOpenTabs(); } catch (e) {}
    try { ctx.lastUser = clean((st.history || []).filter(function (x) { return x && x.role === 'user'; }).slice(-2)[0] && (st.history || []).filter(function (x) { return x && x.role === 'user'; }).slice(-2)[0].content || '').slice(0, 120); } catch (e) {}
    return ctx;
  }

  /* ══ ④ 사용설명서 요약 — 레키가 늘 알고 있다 ══════════════════════════════════ */
  var MANUAL_PUBLIC = [
    '가입하기(사진 한 장으로 업체·고객 등록)', '공지사항 TV(전국 공지·긴급 소식을 TV로)', '바로출동요청(위치·차량 확인 후 바로 접수)',
    '만능 카메라(찍는 순간 판독·서류까지 한 번에)', '견인요금계산기(국토부 표준요금 즉시 계산)', '유튜브공식채널(렉카연대 공식 영상 모아보기)',
    '고속도로·국도 CCTV(내 주변 도로 실시간 영상)', '자동인식 카메라(번호판·계기판 자동 인식)', '사용설명서(전체 안내)', '피드백·개선 문의(말로 바로 제보)',
    '경로·지도(출발지→도착지 최단 경로)', '구난동의서(차주 서명·음성 동의까지 한 번에)', '표준요금계산서 3장 세트(1·2-1·2-2 한 번에 발급)',
    '날씨(내 위치 기준 시간별 날씨·미세먼지)', '레키와 대화(말로 묻고 바로 실행하는 1:1 대화)', '이동(내 위치·목적지 길안내 바로 시작)',
    '멀티 모니터(4채널을 한 화면에 동시에)', '노래방(유튜브 반주와 함께 노래·점수)', '네이버(업체·매장 검색 결과를 카드로)', '생활편의(주유·주차·세차·정비 모아보기)',
    '공식채널(유튜브·블로그 공식 소식 한곳에)', '실시간 뉴스(KBS·YTN·연합뉴스TV)', '전면 레키 1:1 음성방(「말로 다 한다」)'
  ];
  var MANUAL_ADMIN = ['ERP 등록', '물류 관제', '청구/정산(라이드 청구·회원결재·정산)', '내 작업일보(현장 수입·미수금·분배금)', '전국 관제(지도·상황실 멀티뷰)'];
  function manualDigest() {
    var ex = '';
    try { if (window.RkExtra && RkExtra.publicKnowledge) ex = ' ' + RkExtra.publicKnowledge(); } catch (e) {}
    var ad = '';
    try { if (window.RkExtra && RkExtra.adminOnlyKnowledge) ad = ' 관리자 전용(4984 인증에서만 — 고객·타인에게 절대 공개 금지): ' + RkExtra.adminOnlyKnowledge.join(' · ') + '.'; } catch (e2) {}
    return '사용설명서 공개 목차 23개: ' + MANUAL_PUBLIC.join(' · ') + '.' + ex + ' 관리자 전용(잠금): ' + MANUAL_ADMIN.join(' · ') + '.' + ad;
  }
  function fareDigest() {
    var t = T(); if (!t || !t.DS_TOW) return '';
    var L = [];
    L.push('국토교통부 표준요금표(부가세 포함) — 구간: ' + (t.DS_SEGS || []).map(function (x) { return x.label + '(' + x.cap + ')'; }).join(' / '));
    var ks = t.DS_KMS || [];
    for (var seg = 0; seg < 5; seg++) {
      var row = [];
      for (var i = 0; i < ks.length; i++) row.push(ks[i] + 'km ' + Number(t.DS_TOW[i][seg]).toLocaleString('en-US'));
      L.push((t.DS_SEGS[seg] ? t.DS_SEGS[seg].label : (seg + 1) + '구간') + ': ' + row.join(', ') + ' (100km 초과 10km마다 +' + Number(t.DS_TOW_INC[seg]).toLocaleString('en-US') + ')');
    }
    /* P1 ① — DS_BODY 는 0-based(1~5구간) · 기본 포함은 3~5구간(인덱스 2,3,4) → [2,3,4,5] 밀림·NaN 수정 */
    if (t.DS_BODY) L.push('하체작업비 기본 포함(3~5구간): ' + [2, 3, 4].map(function (s) { return (t.DS_SEGS[s] ? t.DS_SEGS[s].label : (s + 1) + '구간') + ' ' + Number(t.DS_BODY[s]).toLocaleString('en-US'); }).join(' · '));
    if (t.DS_CRANE) L.push('구난장비 크레인 기본 4시간(1~5구간): ' + t.DS_CRANE.map(function (v) { return Number(v).toLocaleString('en-US'); }).join(' / ') + ' · 시간 초과분은 4시간으로 나눈 시간당 요금');
    if (t.DS_WINCH) L.push('윈치(크레인의 40%): ' + t.DS_WINCH.map(function (v) { return Number(v).toLocaleString('en-US'); }).join(' / '));
    L.push('할증(기본요금에 합산해 1회 곱셈 · 복리 금지): 야간 20:00~06:00 30% · 휴일·일요일·공휴일 30% · 기상특보 30% · 특수용도형(특장) 30% · 고속도로 본선 10% · 위험물 100% · 화약류 200% · 방사선 300%.');
    L.push('부대규칙(부가세 포함): 금액은 10원 단위 4사5입(반올림) · 현행 2020.10.1 요금표에 고정 대기료 조항 없음(사전 협의·구난동의서 기재) · 회차비는 견인운임과 상호 배타이며 작업 없이 회차한 경우에만 별도 줄로 표기.');
    return L.join('\n');
  }

  /* ══ ⑤ 실시간(WebRTC) function-call 도구 스키마 — 이 표에서 자동 파생 ════════ */
  function list() {
    return [
      { type: 'function', name: 'open_room_wall', description: '상황실 모니터 월을 연다. 칸 수 2·4·8·10·20·30·40·50·100. 10칸을 넘으면 한 화면에 10개씩 좌우 스와이프 화면으로 깔린다.', parameters: { type: 'object', properties: { count: { type: 'integer', description: '칸 수(2,4,8,10,20,30,40,50,100)' }, reason: { type: 'string' } }, required: ['count'] } },
      { type: 'function', name: 'room_page', description: '상황실 페이징 화면을 넘긴다. 다음 화면/앞 화면.', parameters: { type: 'object', properties: { dir: { type: 'integer', description: '1=다음 화면, -1=앞 화면' }, go: { type: 'integer', description: '특정 화면 번호(1부터)' } }, required: [] } },
      { type: 'function', name: 'cctv_many', description: '도로 CCTV 2~6개를 한 화면에 깐다(“CCTV 6개 틀어줘”).', parameters: { type: 'object', properties: { n: { type: 'integer', description: '2~6' } }, required: ['n'] } },
      { type: 'function', name: 'open_karaoke', description: '레키 노래방 창을 열고 곡을 말하면 바로 검색·재생한다. “가수 곡명 노래방으로”·“노래방에서 ○○ 틀어줘”.', parameters: { type: 'object', properties: { song: { type: 'string', description: '곡명·가수 원문 그대로(예: "이선희 소녀의 기도")' } }, required: [] } },
      { type: 'function', name: 'youtube_second', description: '유튜브 2분할. 첫 번째 칸은 그대로 두고 두 번째 칸에 새 곡을 틀거나(곡명), 곡명이 없으면 다음 곡을 틀어 준다.', parameters: { type: 'object', properties: { query: { type: 'string', description: '두 번째 칸에 틀 곡·가수(없으면 빈 문자열)' } }, required: [] } },
      { type: 'function', name: 'show_route', description: '노선도·경로 지도를 띄운다. “여기 가고 싶어 내비 실행해줘” 같은 지시대어는 직전 대화의 지명으로 해석한다.', parameters: { type: 'object', properties: { deictic: { type: 'boolean' } }, required: [] } },
      { type: 'function', name: 'open_fee_calc', description: '견인 요금 계산기를 연다.', parameters: { type: 'object', properties: {}, required: [] } },
      { type: 'function', name: 'set_echo', description: '노래방 에코 세기를 바꾼다. 끄기 0% · 약 2% · 중 5% · 강 8% (기본 2%). “에코 줄여 줘/에코 2%로/에코 꺼 줘/에코 조금만”.', parameters: { type: 'object', properties: { mode: { type: 'string', description: 'off|default|little|down|up|on|pct' }, pct: { type: 'integer', description: '0~8' } }, required: [] } },
      { type: 'function', name: 'set_text_alpha', description: '글자 투명도(관리자 전용). “글자 투명하게/반투명으로/투명도 30%/다시 보이게/원래대로”.', parameters: { type: 'object', properties: { alpha: { type: 'number', description: '0.05~1' } }, required: [] } },
      { type: 'function', name: 'set_ui_color', description: '버튼·제목·탭·표·카드 색 바꾸기(관리자 전용). “이 버튼 노란색으로/제목 노란색으로/표 머리글 파란색으로”.', parameters: { type: 'object', properties: { target: { type: 'string' }, color: { type: 'string' }, raw: { type: 'string' } }, required: [] } },
      { type: 'function', name: 'set_appearance', description: '외관 범용(관리자 전용): 색·투명도(CCTV·영상 포함)·크기·모양·배경(밤하늘/물방울/시냇물/바닷가/자동차 사진/그라데이션/어둡게/원래대로).', parameters: { type: 'object', properties: { raw: { type: 'string' } }, required: [] } },
      { type: 'function', name: 'vehicle_spec', description: '차종별 휠 인치·타이어 규격·축수·적재함을 알려준다.', parameters: { type: 'object', properties: { vehicle: { type: 'string' }, field: { type: 'string' } }, required: [] } },
      { type: 'function', name: 'warning_light', description: '계기판 경고등의 뜻·위험도·대처를 알려준다(사진 있으면 사진 판독과 연결).', parameters: { type: 'object', properties: { text: { type: 'string' } }, required: [] } },
      { type: 'function', name: 'nearby_food', description: '현재 위치 기준 주변 맛집·장소를 찾아 지도와 목록을 함께 띄운다.', parameters: { type: 'object', properties: { cat: { type: 'string' } }, required: [] } },
      { type: 'function', name: 'ledger_make', description: '출동 장부를 자동 계산해 표·CSV로 띄운다(관리자 전용).', parameters: { type: 'object', properties: { scope: { type: 'string' } }, required: [] } },
      { type: 'function', name: 'hand_doc', description: '손글씨 메모 사진을 읽어 견적서·계산서·거래내역서를 만든다(고객 가능).', parameters: { type: 'object', properties: { want: { type: 'string' } }, required: [] } },
      { type: 'function', name: 'make_background', description: '프리셋에 없는 배경을 제안하거나 확인 후 새로 만들어 등록한다.', parameters: { type: 'object', properties: { raw: { type: 'string' } }, required: [] } },
      { type: 'function', name: 'set_photo_map_size', description: '사진·지도를 조그맣게(PIP) 또는 크게 띄운다.', parameters: { type: 'object', properties: { kind: { type: 'string' }, small: { type: 'boolean' } }, required: [] } },
      { type: 'function', name: 'set_emo_fx', description: '감정 연출(슬픔→빗방울, 기쁨→대화 창 밝아짐)을 켜거나 끈다.', parameters: { type: 'object', properties: { on: { type: 'boolean' } }, required: ['on'] } },
      { type: 'function', name: 'forward_request', description: '레키가 혼자 못 하는 요청(서버·코드·배포·새 상품 등)을 이든 전달 대기열에 접수한다.', parameters: { type: 'object', properties: { text: { type: 'string' }, kind: { type: 'string' } }, required: ['text'] } },
      { type: 'function', name: 'doc_lookup', description: '견적조회를 연다. 저장된 계산서·구난동의서·현장 사진을 차량번호나 날짜(어제·오늘·그제)로 찾는다. “12가3456 동의서랑 사진 보여 줘”, “어제 견적조회”.', parameters: { type: 'object', properties: { car_no: { type: 'string', description: '차량번호(예: 12가3456)' }, day: { type: 'string', description: '오늘|어제|그제' } }, required: [] } },
      { type: 'function', name: 'field_sign', description: '현장 즉시응대 — «빨리 창 열어, 사인해야 돼»·«서명 난 창 띄워줘»·«서명창 열어»처럼 짧게 말하면 구난동의서와 큰 서명창(서명 패드)을 되묻지 않고 바로 연다.', parameters: { type: 'object', properties: { reason: { type: 'string' } }, required: [] } },
      { type: 'function', name: 'field_agree_amount', description: '현장 즉시응대 — «750만 원에 하기로 했어»·«금액 750만원으로 해»처럼 합의 금액을 말하면 지금 떠 있는 구난동의서·계산서의 협의 금액으로 되묻지 않고 바로 반영한다.', parameters: { type: 'object', properties: { amount: { type: 'integer', description: '합의 금액(원 단위 정수 · 예: 750만 원 → 7500000)' } }, required: ['amount'] } }
    ];
  }
  function runById(id, args) {
    var map = { open_room_wall: 'room_wall', room_page: 'room_page', cctv_many: 'cctv_many', open_karaoke: 'karaoke_song', youtube_second: 'youtube_second', show_route: 'route_show', open_fee_calc: 'fee_calc',
      set_echo: 'set_echo', set_text_alpha: 'set_text_alpha', set_ui_color: 'set_ui_color', set_appearance: 'set_appearance', vehicle_spec: 'vehicle_spec', warning_light: 'warning_light',
      nearby_food: 'nearby_food', ledger_make: 'ledger_make', hand_doc: 'hand_doc', make_background: 'make_background', set_photo_map_size: 'set_photo_map_size', set_emo_fx: 'set_emo_fx', forward_request: 'forward_request', doc_lookup: 'doc_lookup',
      field_sign: 'field_sign', field_agree_amount: 'field_amount' };
    if (id === 'doc_lookup') a = { carNo: clean(a.car_no || a.carNo || ''), day: clean(a.day || '') };
    var tid = map[id] || id; var a = args || {};
    if (id === 'field_agree_amount') a = { amount: Math.round(Number(a.amount != null ? a.amount : a.value) || 0) };
    if (id === 'open_room_wall') a = { count: a.count || 0 };
    if (id === 'open_karaoke') a = { song: clean(a.song || '') };
    if (id === 'youtube_second') a = { query: clean(a.query || '') };
    if (id === 'show_route') a = { mode: a.deictic ? 'deictic' : 'show' };
    for (var i = 0; i < TOOLS.length; i++) {
      if (TOOLS[i].id !== tid) continue;
      var res = null; try { res = TOOLS[i].run(a, ''); } catch (e) {}
      if (!res) return Promise.resolve({ ok: false, error: 'no_result' });
      var p = (typeof res.then === 'function') ? res : Promise.resolve(res);
      return p.then(function (r) { return { ok: true, id: id, reply: (r && r.reply) || '' }; });
    }
    return Promise.resolve({ ok: false, error: 'unknown_tool', id: id });
  }

  window.RkVoiceTools = {
    version: VERSION,
    tools: TOOLS,
    ids: TOOLS.map(function (x) { return x.id; }),
    tryHandle: tryHandle,
    runById: runById,
    list: list,
    context: context,
    manualDigest: manualDigest,
    fareDigest: fareDigest,
    matchRoomWall: matchRoomWall, matchRoomPage: matchRoomPage, matchCctvMany: matchCctvMany,
    matchKaraoke: matchKaraoke, extractKaraokeSong: extractKaraokeSong,
    matchYtSecond: matchYtSecond, extractSecondQuery: extractSecondQuery,
    matchRouteShow: matchRouteShow, matchFeeCalc: matchFeeCalc, matchFeeTable: matchFeeTable,
    matchTextAlpha: matchTextAlpha, matchUiColor: matchUiColor, matchAppearance: matchAppearance,
    matchEcho: matchEchoW, matchVehicle: matchVehicleW, matchWarning: matchWarningW, matchPlaces: matchPlacesW,
    matchLedger: matchLedgerW, matchHandDoc: matchHandDocW, matchMakeBg: matchMakeBgW, matchSize: matchSizeW, matchEmoFx: matchEmoFxW, matchForwardRequest: matchForwardW,
    matchDocSize: matchDocSize, runDocSize: runDocSize, matchViewNav: matchViewNav, runViewNav: runViewNav,
    matchHandPad: matchHandPad, runHandPad: runHandPad,
    matchDocLookup: matchDocLookup, runDocLookup: runDocLookup,
    matchFieldSign: matchFieldSign, runFieldSign: runFieldSign, matchFieldAmount: matchFieldAmount, runFieldAmount: runFieldAmount,
    parseFieldWon: rkFieldWon, extractFieldWon: extractFieldWon
  };
  try { window.__rkVoiceTools818 = VERSION; } catch (e) {}
})();
