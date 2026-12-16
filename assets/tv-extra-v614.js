/* ══════════════════════════════════════════════════════════════════════════
   v614 — 메인 모니터(#rk-tv611) 채널 추가 : 유튜브 · 라디오
     · 유튜브 : 우리 공식 채널(렉카연대 전국네트워크) 업로드 영상 바로 재생
                + 일반 유튜브 검색(우리 Worker /api/yt-search) → 모니터 안에서 재생
                + 임베드가 막힌 영상은 새 창 안내(폴백)
     · 라디오 : 기존 FM·인터넷 방송 12곳 + 세대·분위기별 5개 테마 채널
                (트로트·뽕짝 / 드라이브 신나는 가요 / 잔잔한 팝송 / 7080 / 20대 K-POP)
   이 파일은 TV 판이 생긴 뒤에 스스로 붙는다(대문이 바뀌어도 그대로 작동).
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var AI = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var CHANNEL_ID = 'UCwPx1RBFwzeQbdFEMNn_jIQ';      /* 렉카연대 (전국네트워크) 서비스 */
  var UPLOADS = 'UU' + CHANNEL_ID.slice(2);            /* 업로드 재생목록 = UC → UU */

  /* v614 — 테마 라디오 5종 (모두 실제 재생 확인한 주소만 넣는다) */
  var THEMES = [
    { id: 'trot', em: '🎶', t: '트로트 · 뽕짝', sub: '신나는 고속도로 메들리', kind: 'yt',
      yt: ['ZRcl2p2D14E', 'D2gyRp4_5zc', 'PXvAJOFBMKU'] },
    { id: 'drive', em: '🚗', t: '드라이브 · 신나는 가요', sub: 'K-POP 히트 · 달리는 길', kind: 'audio',
      url: 'https://antares.dribbcast.com/proxy/kpop?mp=/s' },
    { id: 'calm', em: '☕', t: '잔잔한 팝송 · 올드팝', sub: 'Radio Paradise Mellow', kind: 'audio',
      url: 'https://stream.radioparadise.com/mellow-128' },
    { id: '7080', em: '📻', t: '7080 추억의 명곡', sub: 'NPO Radio 5 · 60~80년대', kind: 'audio',
      url: 'https://icecast.omroep.nl/radio5-bb-mp3' },
    { id: 'kpop', em: '🔥', t: '20대 최신 K-POP · 힙합', sub: 'Only Hits K-Pop 24시간', kind: 'audio',
      url: 'https://kpop.onlyhit.us/play' }
  ];

  var S = { panel: null, kind: '', frame: null, audio: null, results: [], theme: '', busy: false,
    mode: '', cur: -1, themeVidIx: 0, fmIx: 0 };

  function $(id) { return document.getElementById(id); }
  /* v621 — 유튜브 IFrame API(postMessage)로 재생/일시정지·음량·다음 영상을 다룰 수 있게 enablejsapi 를 켠다 */
  function oq() {
    var o = '';
    try { if (location.origin && location.origin !== 'null') o = '&origin=' + encodeURIComponent(location.origin); } catch (e) {}
    return o;
  }
  function ytSrc(idOrList, isList, autoplay) {
    var q = 'rel=0&modestbranding=1&enablejsapi=1' + oq() + (autoplay ? '&autoplay=1' : '');
    return isList
      ? 'https://www.youtube-nocookie.com/embed/videoseries?list=' + encodeURIComponent(idOrList) + '&' + q
      : 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(idOrList) + '?' + q;
  }
  function ytFrameHtml(src, title) {
    return '<iframe src="' + esc(src) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" title="' + esc(title || '유튜브') + '"></iframe>';
  }
  function ytSend(f, func, args) {
    if (!f || !f.contentWindow) return false;
    try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*'); } catch (e) { return false; }
    try { if (window.rkTVRemote && window.rkTVRemote.note) window.rkTVRemote.note(func); } catch (e2) {}
    return true;
  }
  function notifyRemote() { try { if (window.rkTVRemote && window.rkTVRemote.sync) window.rkTVRemote.sync(); } catch (eR) {} }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function css() {
    if ($('rktx-css')) return;
    var st = document.createElement('style');
    st.id = 'rktx-css';
    st.textContent = ''
      + '#rktx-panel{position:absolute;inset:0;z-index:9;display:none;flex-direction:column;background:#04121f;color:#e0f2fe;font-family:inherit}'
      + '#rktx-panel.on{display:flex}'
      + '#rktx-panel[hidden]{display:none!important}'
      + '.rktx-hd{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:6px 8px;background:#0b253c;border-bottom:1px solid #1e3a5f}'
      + '.rktx-hd b{font-size:11.5px;font-weight:900;color:#e0f2fe}'
      + '.rktx-hd span{font-size:9.5px;font-weight:800;color:#7dd3fc}'
      + '.rktx-hd button{margin-left:auto;font-family:inherit;font-size:10px;font-weight:900;color:#e0f2fe;background:#173a5e;border:1px solid #2b5a86;border-radius:7px;padding:4px 7px;cursor:pointer}'
      + '.rktx-search{flex:0 0 auto;display:flex;gap:4px;padding:5px 7px;background:#082037}'
      + '.rktx-search input{flex:1 1 auto;min-width:0;font-family:inherit;font-size:11px;font-weight:800;padding:7px 9px;border-radius:999px;border:1px solid #2b5a86;background:#0e2a44;color:#e0f2fe}'
      + '.rktx-search button{flex:0 0 auto;font-family:inherit;font-size:10.5px;font-weight:900;padding:7px 10px;border-radius:999px;border:0;background:linear-gradient(180deg,#38bdf8,#0369a1);color:#fff;cursor:pointer}'
      + '.rktx-body{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;overflow:hidden}'
      + '.rktx-frame{flex:1 1 auto;min-height:0;background:#000}'
      + '.rktx-frame iframe{width:100%;height:100%;border:0;display:block}'
      + '.rktx-grid{flex:0 0 auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:4px;padding:5px;max-height:42%;overflow-y:auto;background:#020c17}'
      + '.rktx-card{border:1px solid #1e3a5f;border-radius:8px;overflow:hidden;background:#0b253c;cursor:pointer;padding:0;text-align:left;font-family:inherit;color:#e0f2fe}'
      + '.rktx-card img{width:100%;height:auto;display:block;aspect-ratio:16/9;object-fit:cover;background:#0b3a53}'
      + '.rktx-card b{display:block;font-size:9px;font-weight:900;line-height:1.3;padding:3px 4px;max-height:2.6em;overflow:hidden}'
      + '.rktx-card em{display:block;font-style:normal;font-size:8px;font-weight:800;color:#7dd3fc;padding:0 4px 3px}'
      + '.rktx-chips{flex:0 0 auto;display:flex;gap:4px;padding:5px 7px;overflow-x:auto;background:#082037}'
      + '.rktx-chips button{flex:0 0 auto;font-family:inherit;font-size:10px;font-weight:900;padding:5px 9px;border-radius:999px;border:1px solid #2b5a86;background:#0e2a44;color:#cfe8ff;cursor:pointer}'
      + '.rktx-chips button.on{background:#0ea5e9;color:#04121f;border-color:#0ea5e9}'
      + '.rktx-note{flex:0 0 auto;font-size:9px;font-weight:800;color:#7dd3fc;padding:4px 8px 6px;line-height:1.45}'
      /* v622 — 모니터가 작을 때(가로 359 · 세로 168) 영상이 15px 로 짜부라져
         «검은 빈 화면»이 되던 문제: 안내글은 영상 위에 겹쳐 띄우고, 라디오는 목록이 판 전체를 쓴다. */
      + '#rktx-panel.rktx-radio .rktx-frame{display:none}'
      + '#rktx-panel.rktx-radio .rktx-grid{flex:1 1 auto;max-height:none;grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}'
      + '#rktx-panel.rktx-tight .rktx-hd{padding:4px 6px}'
      + '#rktx-panel.rktx-tight .rktx-hd span{display:none}'
      + '#rktx-panel.rktx-tight .rktx-hd b{font-size:11px}'
      + '#rktx-panel.rktx-tight .rktx-chips{padding:3px 5px}'
      + '#rktx-panel.rktx-tight .rktx-note{position:absolute;left:0;right:0;bottom:0;z-index:3;padding:3px 8px;\n        background:linear-gradient(0deg,rgba(2,12,23,.94),rgba(2,12,23,.55) 62%,rgba(2,12,23,0));\n        white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '#rktx-panel.rktx-tight .rktx-body{padding-bottom:18px}';
    document.head.appendChild(st);
  }

  function panelHtml() {
    return '<div class="rktx-hd"><b id="rktx-ttl">유튜브</b><span id="rktx-sub">공식 채널 · 일반 검색</span>'
      + '<button type="button" onclick="rkTvxClose()">닫기</button></div>'
      + '<div class="rktx-search" id="rktx-srow">'
      + '<input id="rktx-q" placeholder="유튜브 검색 — 뉴스·음악·교통" maxlength="60" autocomplete="off">'
      + '<button type="button" onclick="rkTvxSearch()">검색</button></div>'
      + '<div class="rktx-chips" id="rktx-chips"></div>'
      + '<div class="rktx-body"><div class="rktx-frame" id="rktx-frame"></div>'
      + '<div class="rktx-grid" id="rktx-grid"></div></div>'
      + '<div class="rktx-note" id="rktx-note"></div>';
  }

  function ensurePanel() {
    var tv = $('rk-tv611');
    if (!tv) return null;
    var scr = tv.querySelector('.rkt-screen');
    if (!scr) return null;
    if (!S.panel) {
      css();
      var p = document.createElement('div');
      p.id = 'rktx-panel';
      p.hidden = true;
      p.innerHTML = panelHtml();
      scr.appendChild(p);
      S.panel = p;
    }
    return S.panel;
  }

  function chips() {
    var box = $('rktx-chips');
    if (!box) return;
    if (S.kind === 'radio') {
      box.innerHTML = THEMES.map(function (t) {
        return '<button type="button" data-th="' + t.id + '" class="' + (S.theme === t.id ? 'on' : '') + '" onclick="rkTvxTheme(\'' + t.id + '\')">' + t.em + ' ' + esc(t.t) + '</button>';
      }).join('') + '<button type="button" data-th="fm" class="' + (S.theme === 'fm' ? 'on' : '') + '" onclick="rkTvxTheme(\'fm\')">📡 FM·방송국</button>';
    } else {
      box.innerHTML = '<button type="button" class="on" onclick="rkTvxYTChannel()">📺 우리 공식 채널</button>'
        + '<button type="button" onclick="rkTvxQuick(\'교통 정보\')">🚗 교통</button>'
        + '<button type="button" onclick="rkTvxQuick(\'오늘 뉴스\')">📰 뉴스</button>'
        + '<button type="button" onclick="rkTvxQuick(\'인기 가요\')">🎵 음악</button>'
        + '<button type="button" onclick="rkTvxQuick(\'렉카 견인\')">🚛 렉카</button>';
    }
  }

  function frame(html) {
    var f = $('rktx-frame');
    if (f) f.innerHTML = html || '';
  }
  /* v622 — 판 내용을 갈아 끼우기 전에 «이전 소리»(라디오 <audio>)를 반드시 끊는다.
     라디오 → 유튜브로 바꾸면 라디오 소리가 뒤에서 계속 나던 문제. */
  function stopAudio() {
    try {
      if (S.audio) { S.audio.pause(); S.audio.muted = true; S.audio.removeAttribute('src'); S.audio = null; }
    } catch (e) {}
  }
  function tightness(p) {
    try {
      var scr = p.parentNode;
      var h = scr ? scr.getBoundingClientRect().height : 0;
      p.classList.toggle('rktx-tight', h > 0 && h < 300);
    } catch (e) {}
  }

  window.rkTvxOpen = function (kind) {
    /* v622 — 유튜브는 «유튜브 전용 모니터»가 맡는다(모니터 안 작은 판 대신 크게) */
    if (kind !== 'radio') {
      var went = false;
      try { went = !!(window.rkYtOpen && window.rkYtOpen()); } catch (eYt622) {}
      if (went) return true;
    }
    var p = ensurePanel();
    if (!p) return false;
    S.kind = kind === 'radio' ? 'radio' : 'yt';
    p.hidden = false;
    p.classList.add('on');
    p.classList.toggle('rktx-radio', S.kind === 'radio');
    tightness(p);
    stopAudio();
    var q = $('rktx-q');
    if (q) q.parentNode.style.display = S.kind === 'yt' ? '' : 'none';
    var ttl = $('rktx-ttl'), sub = $('rktx-sub');
    if (ttl) ttl.textContent = S.kind === 'radio' ? '라디오' : '유튜브';
    if (sub) sub.textContent = S.kind === 'radio' ? '세대·분위기별 5채널 + FM' : '공식 채널 · 일반 검색';
    chips();
    if (S.kind === 'radio') {
      var th = S.theme || 'trot';
      if (th === 'fm') {
        window.rkTvxTheme('fm');
        if ((window.RK_RAD_STATIONS || []).length) window.rkTvxRadio(Math.min(S.fmIx || 0, (window.RK_RAD_STATIONS || []).length - 1));
      } else { window.rkTvxTheme(th); }
    }
    else { window.rkTvxYTChannel(); }
    try { var v = $('rkt-v'); if (v) v.pause(); } catch (e) {}
    notifyRemote();
    return true;
  };
  window.rkTvxClose = function () {
    if (S.panel) { S.panel.hidden = true; S.panel.classList.remove('on'); }
    frame('');
    stopAudio();
    var g0 = $('rktx-grid'); if (g0) g0.innerHTML = '';
    S.mode = ''; S.cur = -1;
    return true;
  };

  window.rkTvxYTChannel = function () {
    stopAudio();
    /* v622 — [우리 공식 채널]은 유튜브 전용 모니터(공식 탭)에서 크게 본다 */
    var went = false;
    try { went = !!(window.rkYtOpen && window.rkYtOpen({ tab: 'official' })); } catch (eYtCh) {}
    if (went) return true;
    S.mode = 'channel'; S.cur = -1;
    frame(ytFrameHtml(ytSrc(UPLOADS, true, true), '렉카연대 공식 유튜브 채널'));
    var g = $('rktx-grid'); if (g) g.innerHTML = '';
    var n = $('rktx-note');
    if (n) n.innerHTML = '공식 채널 <b>렉카연대 (전국네트워크)</b> 업로드 영상이 이 모니터에서 바로 재생됩니다. '
      + '<a href="https://www.youtube.com/channel/' + CHANNEL_ID + '" target="_blank" rel="noopener" style="color:#7dd3fc">유튜브에서 채널 열기</a>';
  };

  window.rkTvxQuick = function (q) {
    var i = $('rktx-q'); if (i) i.value = q;
    window.rkTvxSearch();
  };

  window.rkTvxSearch = function () {
    var q = ($('rktx-q') || {}).value || '';
    q = String(q).trim();
    if (!q || S.busy) return;
    /* v622 — 일반 유튜브 검색도 전용 모니터에서 크게 본다 */
    var went = false;
    try { went = !!(window.rkYtOpen && window.rkYtOpen({ q: q })); } catch (eYtS) {}
    if (went) return;
    stopAudio();
    S.busy = true;
    var n = $('rktx-note'); if (n) n.textContent = '유튜브에서 “' + q + '” 찾는 중…';
    fetch(AI + '/api/yt-search?q=' + encodeURIComponent(q), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        S.busy = false;
        var items = (j && j.items) || [];
        if (!items.length) { if (n) n.textContent = '검색 결과가 없습니다 — 다른 말로 찾아보세요.'; return; }
        S.results = items;
        S.mode = 'search'; S.cur = -1;
        var g = $('rktx-grid');
        if (g) {
          g.innerHTML = items.map(function (it, i) {
            return '<button type="button" class="rktx-card" onclick="rkTvxPlay(' + i + ')">'
              + '<img src="' + esc(it.thumb || '') + '" alt="" loading="lazy">'
              + '<b>' + esc(it.title || '') + '</b><em>' + esc((it.ch || '') + (it.dur ? ' · ' + it.dur : '')) + (it.embed ? '' : ' · 새 창') + '</em></button>';
          }).join('');
        }
        if (n) n.textContent = '“' + q + '” 결과 ' + items.length + '개 — 누르면 이 모니터에서 바로 재생합니다.';
        notifyRemote();
      })
      .catch(function () { S.busy = false; if (n) n.textContent = '검색을 불러오지 못했습니다 — 잠시 뒤 다시 눌러 주세요.'; });
  };

  window.rkTvxPlay = function (i) {
    var it = S.results[i];
    if (!it) return;
    stopAudio();
    if (!it.embed) {
      try { window.open('https://www.youtube.com/watch?v=' + it.id, '_blank', 'noopener'); } catch (e) {}
      var n0 = $('rktx-note');
      if (n0) n0.textContent = '이 영상은 올린 사람이 다른 곳에서 보기(임베드)를 막아 새 창으로 열었습니다.';
      return;
    }
    S.mode = 'search'; S.cur = i;
    frame(ytFrameHtml(ytSrc(it.id, false, true), it.title || '유튜브'));
    var n = $('rktx-note');
    if (n) n.textContent = (it.title || '') + ' · ' + (it.ch || '');
    notifyRemote();
  };

  window.rkTvxTheme = function (id) {
    S.theme = id;
    stopAudio();
    chips();
    var box = $('rktx-chips');
    if (box) {
      var bs = box.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-th') === id);
    }
    var n = $('rktx-note');
    if (id === 'fm') {
      S.mode = 'fm'; S.cur = -1;
      var list = (window.RK_RAD_STATIONS || []);
      var g = $('rktx-grid');
      if (g) {
        g.innerHTML = (list || []).map(function (s, i) {
          return '<button type="button" class="rktx-card" onclick="rkTvxRadio(' + i + ')">'
            + '<b style="padding:6px 5px">' + esc(s.name || '') + '</b><em>' + esc(s.sub || '') + '</em></button>';
        }).join('') || '<p style="color:#7dd3fc;font-size:10px;padding:8px">방송국 목록을 불러오지 못했습니다.</p>';
      }
      frame('<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:11px;font-weight:900;color:#7dd3fc;text-align:center;padding:10px;line-height:1.6">아래 방송국을 누르면<br>이 모니터에서 바로 나옵니다</div>');
      if (n) n.textContent = 'KBS · MBC · SBS · TBS 등 FM·인터넷 방송을 모니터 안에서 듣습니다.';
      notifyRemote();
      return;
    }
    var th = null;
    for (var k = 0; k < THEMES.length; k++) if (THEMES[k].id === id) th = THEMES[k];
    if (!th) return;
    var g2 = $('rktx-grid');
    if (g2) g2.innerHTML = '';
    if (th.kind === 'yt') {
      var vids = th.yt || [];
      S.mode = 'theme'; S.cur = -1; S.themeVidIx = 0;
      frame(ytFrameHtml(ytSrc(vids[0], false, true), th.t));
      if (g2 && vids.length > 1) {
        g2.innerHTML = vids.map(function (v, i) {
          return '<button type="button" class="rktx-card" onclick="rkTvxThemeVideo(' + i + ')"><b style="padding:6px 5px">' + esc(th.t) + ' ' + (i + 1) + '</b><em>유튜브에서 재생</em></button>';
        }).join('');
        S.themeVids = vids;
      }
      if (n) n.textContent = th.em + ' ' + th.t + ' — ' + th.sub + ' (유튜브에서 이 모니터로 재생)';
      notifyRemote();
      return;
    }
    S.mode = 'theme'; S.cur = -1;
    stopAudio();
    frame('<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:6px;color:#e0f2fe">'
      + '<span style="font-size:26px">' + th.em + '</span><b style="font-size:12px">' + esc(th.t) + '</b>'
      + '<span style="font-size:10px;color:#7dd3fc">' + esc(th.sub) + '</span>'
      + '<span style="font-size:10px;color:#93c5fd" id="rktx-audio-st">연결 중…</span></div>');
    try {
      if (S.audio) { S.audio.pause(); S.audio = null; }
      var a = new Audio(th.url);
      a.crossOrigin = 'anonymous';
      a.preload = 'none';
      a.volume = 0.9;
      a.onplaying = function () { var e = $('rktx-audio-st'); if (e) e.textContent = '재생 중 ♪'; };
      a.onerror = function () { var e = $('rktx-audio-st'); if (e) e.textContent = '이 채널이 잠시 응답하지 않습니다 — [FM·방송국]에서 다른 방송을 골라 주세요.'; };
      a.play().catch(function () { var e = $('rktx-audio-st'); if (e) e.textContent = '재생 단추를 한 번 눌러 주세요(브라우저 자동재생 제한).'; });
      S.audio = a;
    } catch (e2) {}
    if (n) n.textContent = th.em + ' ' + th.t + ' — ' + th.sub + ' · 실제 재생 확인된 주소입니다.';
    notifyRemote();
  };

  window.rkTvxThemeVideo = function (i) {
    var v = (S.themeVids || [])[i];
    if (!v) return;
    S.themeVidIx = i;
    frame(ytFrameHtml(ytSrc(v, false, true), '유튜브'));
    notifyRemote();
  };

  window.rkTvxRadio = function (i) {
    var s = (window.RK_RAD_STATIONS || [])[i];
    if (!s) return;
    S.mode = 'fm'; S.cur = i; S.fmIx = i;
    try {
      stopAudio();
      var a = new Audio(s.url);
      a.volume = 0.9;
      a.play().catch(function () {});
      S.audio = a;
    } catch (e) {}
    frame('<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;gap:5px;color:#e0f2fe">'
      + '<b style="font-size:12px">' + esc(s.name) + '</b><span style="font-size:10px;color:#7dd3fc">' + esc(s.sub || '') + '</span>'
      + '<span style="font-size:10px;color:#93c5fd">모니터에서 재생 중 ♪</span></div>');
    var n = $('rktx-note');
    if (n) n.textContent = s.name + ' — ' + (s.sub || '');
    notifyRemote();
  };

  /* v621 — 슬림 리모컨 ◀◀/▶▶: 유튜브 안에서 다음/이전 영상 · 라디오 안에서 다음/이전 방송국 */
  window.rkTvxStep = function (dir) {
    dir = dir < 0 ? -1 : 1;
    if (!S.panel || S.panel.hidden) return false;
    if (S.kind === 'radio') {
      var stations = window.RK_RAD_STATIONS || [];
      var total = THEMES.length + stations.length;
      if (!total) return false;
      var i;
      if (S.mode === 'fm' && S.cur >= 0) i = THEMES.length + S.cur;
      else {
        i = 0;
        for (var k = 0; k < THEMES.length; k++) if (THEMES[k].id === S.theme) i = k;
      }
      i = (i + dir + total) % total;
      if (i < THEMES.length) { window.rkTvxTheme(THEMES[i].id); return true; }
      var si = i - THEMES.length;
      window.rkTvxTheme('fm');
      window.rkTvxRadio(si);
      return true;
    }
    /* 유튜브 — 검색 결과가 있으면 그 안에서, 공식 채널 재생목록이면 플레이어에 다음/이전 영상 명령 */
    if (S.mode === 'search' && S.results && S.results.length) {
      var n = S.results.length;
      var j = (S.cur >= 0 ? S.cur : (dir > 0 ? -1 : 0));
      j = (j + dir + n) % n;
      window.rkTvxPlay(j);
      return true;
    }
    var fr = document.querySelector('#rktx-frame iframe');
    if (fr && (S.mode === 'channel' || S.mode === 'theme')) {
      if (ytSend(fr, dir > 0 ? 'nextVideo' : 'previousVideo')) {
        notifyRemote();
        return true;
      }
    }
    return false;
  };

  /* 채널 바에 단추 두 개를 붙이고, 다른 채널을 누르면 내 판을 닫는다 */
  function attach() {
    var tv = $('rk-tv611');
    if (!tv) return false;
    var chs = tv.querySelector('#rkt-chs');
    if (!chs) return false;
    if (!chs.querySelector('[data-ch="yt"]')) {
      var b1 = document.createElement('button');
      b1.type = 'button'; b1.className = 'rkt-ch'; b1.setAttribute('data-ch', 'yt');
      b1.setAttribute('aria-label', '유튜브 — 우리 공식 채널과 일반 검색');
      /* v622b(사장님 지시) — 유튜브만 포인트: 빨간 재생 아이콘 + 고정탭(줄 오른쪽 끝에 항상 보임) */
      b1.innerHTML = '<svg class="rkt-yti" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M7 4.6v14.8L19.5 12z" fill="currentColor"/></svg>유튜브';
      var b2 = document.createElement('button');
      b2.type = 'button'; b2.className = 'rkt-ch'; b2.setAttribute('data-ch', 'radio');
      b2.setAttribute('aria-label', '라디오 — FM 방송과 5개 테마 음악');
      b2.innerHTML = '<span class="rkt-ch-dot"></span>라디오';
      chs.appendChild(b2);
      /* 유튜브는 «맨 끝»에 — 고정탭으로 붙어 있어도 다른 채널(라디오)을 가리지 않는다 */
      chs.appendChild(b1);
    }
    ensurePanel();
    /* 대문 모니터 자체 채널 줄(#gt-chstrip)에서도 유튜브를 맨 끝으로 — 고정탭이 라디오를 가리지 않게 */
    try {
      var gs = document.getElementById('gt-chstrip');
      var gy = gs && gs.querySelector('.gt-chb[data-ch="yt"]');
      if (gs && gy && gy !== gs.lastElementChild) gs.appendChild(gy);
    } catch (eG) {}
    return true;
  }

  function boot() {
    if (attach()) return;
    var n = 0;
    var t = setInterval(function () {
      n++;
      if (attach() || n > 60) clearInterval(t);
    }, 500);
    try {
      new MutationObserver(function () { attach(); }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  try { window.rkTvx = { S: S, attach: attach, themes: THEMES, channel: CHANNEL_ID }; } catch (e) {}
})();
