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
  var YT_KEY = 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8';   /* 유튜브 공개 웹 키(검색 임베드용 아님) */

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

  var S = { panel: null, kind: '', frame: null, audio: null, results: [], theme: '', busy: false };

  function $(id) { return document.getElementById(id); }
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
      + '.rktx-note{flex:0 0 auto;font-size:9px;font-weight:800;color:#7dd3fc;padding:4px 8px 6px;line-height:1.45}';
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

  window.rkTvxOpen = function (kind) {
    var p = ensurePanel();
    if (!p) return false;
    S.kind = kind === 'radio' ? 'radio' : 'yt';
    p.hidden = false;
    p.classList.add('on');
    var q = $('rktx-q');
    if (q) q.parentNode.style.display = S.kind === 'yt' ? '' : 'none';
    var ttl = $('rktx-ttl'), sub = $('rktx-sub');
    if (ttl) ttl.textContent = S.kind === 'radio' ? '라디오' : '유튜브';
    if (sub) sub.textContent = S.kind === 'radio' ? '세대·분위기별 5채널 + FM' : '공식 채널 · 일반 검색';
    chips();
    if (S.kind === 'radio') { window.rkTvxTheme(S.theme || 'trot'); }
    else { window.rkTvxYTChannel(); }
    try { var v = $('rkt-v'); if (v) v.pause(); } catch (e) {}
    return true;
  };
  window.rkTvxClose = function () {
    if (S.panel) { S.panel.hidden = true; S.panel.classList.remove('on'); }
    frame('');
    try { if (S.audio) { S.audio.pause(); S.audio = null; } } catch (e) {}
    return true;
  };

  window.rkTvxYTChannel = function () {
    frame('<iframe src="https://www.youtube-nocookie.com/embed/videoseries?list=' + UPLOADS + '&rel=0&modestbranding=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="렉카연대 공식 유튜브 채널"></iframe>');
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
    S.busy = true;
    var n = $('rktx-note'); if (n) n.textContent = '유튜브에서 “' + q + '” 찾는 중…';
    fetch(AI + '/api/yt-search?q=' + encodeURIComponent(q), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        S.busy = false;
        var items = (j && j.items) || [];
        if (!items.length) { if (n) n.textContent = '검색 결과가 없습니다 — 다른 말로 찾아보세요.'; return; }
        S.results = items;
        var g = $('rktx-grid');
        if (g) {
          g.innerHTML = items.map(function (it, i) {
            return '<button type="button" class="rktx-card" onclick="rkTvxPlay(' + i + ')">'
              + '<img src="' + esc(it.thumb || '') + '" alt="" loading="lazy">'
              + '<b>' + esc(it.title || '') + '</b><em>' + esc((it.ch || '') + (it.dur ? ' · ' + it.dur : '')) + (it.embed ? '' : ' · 새 창') + '</em></button>';
          }).join('');
        }
        if (n) n.textContent = '“' + q + '” 결과 ' + items.length + '개 — 누르면 이 모니터에서 바로 재생합니다.';
      })
      .catch(function () { S.busy = false; if (n) n.textContent = '검색을 불러오지 못했습니다 — 잠시 뒤 다시 눌러 주세요.'; });
  };

  window.rkTvxPlay = function (i) {
    var it = S.results[i];
    if (!it) return;
    if (!it.embed) {
      try { window.open('https://www.youtube.com/watch?v=' + it.id, '_blank', 'noopener'); } catch (e) {}
      var n0 = $('rktx-note');
      if (n0) n0.textContent = '이 영상은 올린 사람이 다른 곳에서 보기(임베드)를 막아 새 창으로 열었습니다.';
      return;
    }
    frame('<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(it.id) + '?rel=0&autoplay=1&modestbranding=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="' + esc(it.title) + '"></iframe>');
    var n = $('rktx-note');
    if (n) n.textContent = (it.title || '') + ' · ' + (it.ch || '');
  };

  window.rkTvxTheme = function (id) {
    S.theme = id;
    chips();
    var box = $('rktx-chips');
    if (box) {
      var bs = box.querySelectorAll('button');
      for (var i = 0; i < bs.length; i++) bs[i].classList.toggle('on', bs[i].getAttribute('data-th') === id);
    }
    var n = $('rktx-note');
    if (id === 'fm') {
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
      return;
    }
    var th = null;
    for (var k = 0; k < THEMES.length; k++) if (THEMES[k].id === id) th = THEMES[k];
    if (!th) return;
    var g2 = $('rktx-grid');
    if (g2) g2.innerHTML = '';
    if (th.kind === 'yt') {
      var vids = th.yt || [];
      frame('<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(vids[0]) + '?rel=0&autoplay=1&modestbranding=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="' + esc(th.t) + '"></iframe>');
      if (g2 && vids.length > 1) {
        g2.innerHTML = vids.map(function (v, i) {
          return '<button type="button" class="rktx-card" onclick="rkTvxThemeVideo(' + i + ')"><b style="padding:6px 5px">' + esc(th.t) + ' ' + (i + 1) + '</b><em>유튜브에서 재생</em></button>';
        }).join('');
        S.themeVids = vids;
      }
      if (n) n.textContent = th.em + ' ' + th.t + ' — ' + th.sub + ' (유튜브에서 이 모니터로 재생)';
      return;
    }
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
  };

  window.rkTvxThemeVideo = function (i) {
    var v = (S.themeVids || [])[i];
    if (!v) return;
    frame('<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v) + '?rel=0&autoplay=1&modestbranding=1" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>');
  };

  window.rkTvxRadio = function (i) {
    var s = (window.RK_RAD_STATIONS || [])[i];
    if (!s) return;
    try {
      if (S.audio) { S.audio.pause(); S.audio = null; }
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
  };

  /* 채널 바에 단추 두 개를 붙이고, 다른 채널을 누르면 내 판을 닫는다 */
  function attach() {
    var tv = $('rk-tv611');
    if (!tv) return false;
    var chs = tv.querySelector('#rkt-chs');
    if (!chs) return false;
    if (!chs.querySelector('[data-ch="ytx"]')) {
      var b1 = document.createElement('button');
      b1.type = 'button'; b1.className = 'rkt-ch'; b1.setAttribute('data-ch', 'ytx');
      b1.setAttribute('aria-label', '유튜브 — 우리 공식 채널과 일반 검색');
      b1.innerHTML = '<span class="rkt-ch-dot"></span>유튜브';
      b1.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); window.rkTvxOpen('yt'); }, true);
      chs.appendChild(b1);
      var b2 = document.createElement('button');
      b2.type = 'button'; b2.className = 'rkt-ch'; b2.setAttribute('data-ch', 'radx');
      b2.setAttribute('aria-label', '라디오 — FM 방송과 5개 테마 음악');
      b2.innerHTML = '<span class="rkt-ch-dot"></span>라디오';
      b2.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); window.rkTvxOpen('radio'); }, true);
      chs.appendChild(b2);
    }
    /* 다른 채널 단추를 누르면 내 판을 닫는다 */
    chs.addEventListener('click', function (ev) {
      var t = ev.target && ev.target.closest ? ev.target.closest('.rkt-ch') : null;
      if (!t) return;
      var k = t.getAttribute('data-ch');
      if (k !== 'ytx' && k !== 'radx') window.rkTvxClose();
    }, true);
    ensurePanel();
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
