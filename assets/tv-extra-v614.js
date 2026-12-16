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

  /* v665 — 테마 라디오 5종: 유튜브 임베드 없이 브라우저 <audio>로 바로 나오는 공개 인터넷 라디오
     (모두 2026-12-16 실제 재생 확인: 200 OK · error 0 · 재생 시간 진행) */
  var THEMES = [
    { id: 'trot', em: '🎶', t: '트로트 · 뽕짝', sub: '국방FM · 트로트와 추억의 가요', kind: 'hls',
      station: '국방FM 100.1',
      url: 'https://mediaworks.dema.mil.kr/live_edge/audio.sdp/playlist.m3u8' },
    { id: 'drive', em: '🚗', t: '드라이브 · 신나는 가요', sub: 'Big B Radio KPOP · 달리는 길엔 신나는 가요', kind: 'audio',
      station: 'Big B Radio #KPOP',
      url: 'https://antares.dribbcast.com/proxy/kpop?mp=/s' },
    { id: 'calm', em: '☕', t: '잔잔한 팝송 · 올드팝', sub: 'Radio Paradise Mellow · 편안한 멜로우', kind: 'audio',
      station: 'Radio Paradise Mellow',
      url: 'https://stream.radioparadise.com/mellow-128' },
    { id: '7080', em: '📻', t: '7080 음악', sub: 'NPO Radio 5 · 60~80년대 추억의 명곡', kind: 'audio',
      station: 'NPO Radio 5',
      url: 'https://icecast.omroep.nl/radio5-bb-mp3' },
    { id: 'kpop', em: '🔥', t: '20대 K-POP', sub: 'Only Hits K-POP · 24시간 최신 K-POP', kind: 'audio',
      station: 'Only Hits K-POP',
      url: 'https://kpop.onlyhit.us/play' }
  ];

  var S = { panel: null, kind: '', frame: null, audio: null, hls: null, results: [], theme: '', busy: false,
    mode: '', cur: -1, themeVidIx: 0, fmIx: 0, bars: null, eqRaf: 0, eqH: [], sndShown: null };

  /* v670 — 라디오 스피커 아이콘(켜짐: 파형 / 꺼짐: 엑스) — 이모지 대신 SVG */
  var SVG_SND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" fill-opacity=".28"/><path d="M15.4 8.8a4.6 4.6 0 0 1 0 6.4"/><path d="M18.2 6.2a8.2 8.2 0 0 1 0 11.6"/></svg>';
  var SVG_MUTE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" fill-opacity=".28"/><path d="m16 9.4 5 5.2"/><path d="m21 9.4-5 5.2"/></svg>';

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
      + '#rktx-panel.rktx-tight .rktx-body{padding-bottom:18px}'
      /* v665 — 라디오 전용 비주얼 플레이어(다크 네이비 → 스카이블루 그라데이션 · 움직이는 이퀄라이저) */
      + '.rktx-rad{display:none;position:relative;flex:1 1 auto;min-height:0;overflow:hidden;padding:5px 9px 3px;color:#e0f2fe;'
      + '  flex-direction:column;justify-content:space-between;gap:2px;cursor:pointer;'
      + '  background:radial-gradient(120% 140% at 86% 8%,rgba(56,189,248,.36),rgba(56,189,248,0) 56%),linear-gradient(135deg,#05162a 0%,#0a2745 46%,#0c4268 82%,#0b6ca3 100%)}'
      + '#rktx-panel.rktx-player .rktx-rad{display:flex}'
      + '#rktx-panel.rktx-player .rktx-grid{display:none}'
      + '#rktx-panel.rktx-player #rktx-frame{display:none}'
      + '.rkr-glow{position:absolute;right:-8%;top:-40%;width:56%;height:170%;pointer-events:none;'
      + '  background:radial-gradient(closest-side,rgba(125,211,252,.26),rgba(125,211,252,0));transform:rotate(18deg)}'
      + '.rkr-top{position:relative;display:flex;align-items:center;gap:5px;min-width:0;font-size:9px;font-weight:900;line-height:1.15;white-space:nowrap}'
      + '.rkr-live{display:inline-flex;align-items:center;gap:3px;color:#fca5a5;font-size:8px;letter-spacing:.4px;flex:0 0 auto}'
      + '.rkr-live i{width:5px;height:5px;border-radius:50%;background:#f87171;box-shadow:0 0 6px rgba(248,113,113,.9);animation:rkrBlink 1.4s ease-in-out infinite}'
      + '.rkr-st{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;color:#bae6fd;font-size:9.5px}'
      + '.rkr-vol{flex:0 0 auto;color:#7dd3fc;font-size:8.5px}'
      /* v670 — 라디오 스피커 음소거 단추(음량 배지가 그대로 손가락으로 누르는 단추) */
      + '.rkr-snd{flex:0 0 auto;display:inline-flex;align-items:center;gap:3px;margin:0;padding:1px 6px 1px 5px;min-height:17px;border-radius:999px;border:1px solid rgba(125,211,252,.42);background:rgba(2,12,23,.5);color:#bae6fd;font-family:inherit;font-size:8.5px;font-weight:900;line-height:1.1;white-space:nowrap;cursor:pointer;-webkit-tap-highlight-color:transparent}'
      + '.rkr-snd svg{width:10px;height:10px;display:block;flex:0 0 auto}'
      + '.rkr-snd:active{transform:scale(.96)}'
      + '.rkr-snd.mute{color:#fecaca;border-color:rgba(248,113,113,.65);background:rgba(69,10,10,.55)}'
      + '.rkr-snd.mute .rkr-vol{color:#fecaca}'
      + '.rkr-state{flex:0 0 auto;display:inline-flex;align-items:center;gap:3px;padding:1px 6px;border-radius:999px;background:rgba(2,12,23,.5);border:1px solid rgba(125,211,252,.28);color:#7dd3fc;font-size:8px}'
      + '.rkr-state i{width:5px;height:5px;border-radius:50%;background:#38bdf8}'
      + '.rkr-state b{font-weight:900}'
      + '.rkr-state.on{color:#bbf7d0;border-color:rgba(74,222,128,.45)}'
      + '.rkr-state.on i{background:#4ade80;box-shadow:0 0 6px rgba(74,222,128,.9)}'
      + '.rkr-state.err{color:#fecaca;border-color:rgba(248,113,113,.5)}'
      + '.rkr-state.err i{background:#f87171}'
      + '.rkr-mid{position:relative;display:flex;align-items:center;gap:7px;min-height:0;flex:1 1 auto}'
      + '.rkr-disc{flex:0 0 auto;width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:15px;line-height:1;'
      + '  background:linear-gradient(145deg,#38bdf8,#0369a1);box-shadow:0 0 0 2px rgba(125,211,252,.3),0 4px 10px rgba(2,132,199,.45)}'
      + '#rktx-rad.rkr-on .rkr-disc{animation:rkrPulse 1.7s ease-in-out infinite}'
      + '.rkr-info{min-width:0;flex:1 1 auto}'
      + '.rkr-ttl{display:block;font-size:12px;font-weight:900;letter-spacing:-.2px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 6px rgba(2,12,23,.6)}'
      + '.rkr-sub{display:block;font-size:8.5px;font-weight:800;color:#7dd3fc;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rkr-eq{position:relative;flex:0 0 auto;display:flex;align-items:flex-end;gap:2px;height:18px;padding:0 1px}'
      + '.rkr-eq i{flex:1 1 0;min-width:2px;height:100%;border-radius:99px;background:linear-gradient(180deg,#bae6fd 0%,#38bdf8 42%,#0369a1 100%);transform:scaleY(.08);transform-origin:50% 100%;will-change:transform;opacity:.92}'
      + '@keyframes rkrBlink{0%,100%{opacity:1}50%{opacity:.35}}'
      + '@keyframes rkrPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}'
      + '#rk-tv611.big .rktx-rad{padding:18px 22px;gap:14px;justify-content:center}'
      + '#rk-tv611.big .rkr-top{font-size:13px;gap:8px}'
      + '#rk-tv611.big .rkr-live{font-size:11px}'
      + '#rk-tv611.big .rkr-st{font-size:14px}'
      + '#rk-tv611.big .rkr-vol{font-size:12px}'
      + '#rk-tv611.big .rkr-snd{font-size:12px;min-height:27px;padding:3px 11px 3px 9px;gap:5px}'
      + '#rk-tv611.big .rkr-snd svg{width:16px;height:16px}'
      + '#rk-tv611.big .rkr-state{font-size:11px;padding:2px 9px}'
      + '#rk-tv611.big .rkr-state i{width:6px;height:6px}'
      + '#rk-tv611.big .rkr-mid{gap:12px;flex:0 0 auto}'
      + '#rk-tv611.big .rkr-disc{width:58px;height:58px;font-size:30px}'
      + '#rk-tv611.big .rkr-ttl{font-size:24px}'
      + '#rk-tv611.big .rkr-sub{font-size:13px;margin-top:2px}'
      + '#rk-tv611.big .rkr-eq{height:48px;gap:4px}';
    document.head.appendChild(st);
  }

  function panelHtml() {
    return '<div class="rktx-hd"><b id="rktx-ttl">유튜브</b><span id="rktx-sub">공식 채널 · 일반 검색</span>'
      + '<button type="button" onclick="rkTvxClose()">닫기</button></div>'
      + '<div class="rktx-search" id="rktx-srow">'
      + '<input id="rktx-q" placeholder="유튜브 검색 — 뉴스·음악·교통" maxlength="60" autocomplete="off">'
      + '<button type="button" onclick="rkTvxSearch()">검색</button></div>'
      + '<div class="rktx-chips" id="rktx-chips"></div>'
      + '<div class="rktx-body">'
      + '<div class="rktx-rad" id="rktx-rad" hidden onclick="rkTvxTap()" role="group" aria-label="라디오 재생 — 톡 하면 일시정지/다시 재생">'
      + '  <span class="rkr-glow" aria-hidden="true"></span>'
      + '  <div class="rkr-top">'
      + '    <span class="rkr-live"><i></i>LIVE</span>'
      + '    <span class="rkr-st" id="rkr-st"></span>'
      + '    <button type="button" class="rkr-snd" id="rkr-snd" aria-pressed="false" aria-label="라디오 음소거" onclick="event.stopPropagation();rkTvxMute()"><span class="rkr-sic" id="rkr-sic"></span><span class="rkr-vol" id="rkr-vol">음량 —</span></button>'
      + '    <span class="rkr-state" id="rkr-state"><i></i><b>연결 중…</b></span>'
      + '  </div>'
      + '  <div class="rkr-mid">'
      + '    <span class="rkr-disc" aria-hidden="true"><span id="rkr-em">📻</span></span>'
      + '    <div class="rkr-info"><b class="rkr-ttl" id="rkr-ttl">라디오</b><span class="rkr-sub" id="rkr-sub"></span></div>'
      + '  </div>'
      + '  <div class="rkr-eq" id="rkr-eq" aria-hidden="true"></div>'
      + '</div>'
      + '<div class="rktx-frame" id="rktx-frame"></div>'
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
      buildeq();
      paintSnd(false);
    }
    return S.panel;
  }

  /* v665 — 이퀄라이저 막대 28개 */
  function buildeq() {
    var box = $('rkr-eq');
    if (!box) { return; }
    var h = '';
    for (var i = 0; i < 28; i++) h += '<i></i>';
    box.innerHTML = h;
    S.bars = box.querySelectorAll('i');
    S.eqH = [];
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
      if (S.hls) { try { S.hls.destroy(); } catch (eH) {} S.hls = null; }
      if (S.audio) {
        var a = S.audio;
        S.audio = null;
        a.onplaying = a.onpause = a.onwaiting = a.onstalled = a.onerror = a.onended = a.oncanplay = null;
        a.pause(); a.muted = true; a.removeAttribute('src');
        try { a.load(); } catch (eL) {}
      }
    } catch (e) {}
  }

  /* ── v665 — 라디오 전용 비주얼 플레이어 ─────────────────────────────── */
  function setPlayState(kind, txt) {
    var e = $('rkr-state');
    if (e) {
      var b = e.querySelector('b');
      if (b) b.textContent = txt || '';
      e.classList.toggle('on', kind === 'on');
      e.classList.toggle('err', kind === 'err');
    }
    var rad = $('rktx-rad');
    if (rad) rad.classList.toggle('rkr-on', kind === 'on');
    /* 리모컨 재생/일시정지 단추도 같은 상태로 */
    try { if (window.rkTVRemote && window.rkTVRemote.setPlaying) window.rkTVRemote.setPlaying(kind === 'on'); } catch (eR) {}
  }

  function paintPlayer(o) {
    var rad = $('rktx-rad');
    if (!rad) return;
    rad.hidden = false;
    if (S.panel) S.panel.classList.add('rktx-player');
    var e1 = $('rkr-em'); if (e1) e1.textContent = o.em || '📻';
    var e2 = $('rkr-ttl'); if (e2) e2.textContent = o.title || '';
    var e3 = $('rkr-sub'); if (e3) e3.textContent = o.sub || '';
    var e4 = $('rkr-st'); if (e4) e4.textContent = o.station || '';
    var e5 = $('rkr-vol'); if (e5) e5.textContent = '음량 —';
    S.sndShown = null;
    setPlayState('wait', '연결 중…');
    paintSnd(false);
    eqStart();
  }

  /* v670 — 스피커 단추 모양: 소리 켜짐(음량 배지) ↔ 음소거(빨간 스피커 엑스) */
  function paintSnd(muted) {
    var b = $('rkr-snd'), ic = $('rkr-sic');
    if (!b) return;
    muted = !!muted;
    b.classList.toggle('mute', muted);
    b.setAttribute('aria-pressed', muted ? 'true' : 'false');
    b.setAttribute('aria-label', muted ? '라디오 음소거 해제 — 소리 켜기' : '라디오 음소거 — 소리 끄기');
    if (ic) ic.innerHTML = muted ? SVG_MUTE : SVG_SND;
  }

  function hidePlayer() {
    if (S.panel) S.panel.classList.remove('rktx-player');
    var rad = $('rktx-rad');
    if (rad) { rad.hidden = true; rad.classList.remove('rkr-on'); }
  }

  /* 막대 높이는 재생 중일 때만 실시간으로 움직이고, 멈추면 잦아든다 */
  function eqStep() {
    S.eqRaf = 0;
    if (!S.panel || S.panel.hidden) return;
    var bars = S.bars;
    if (!bars || !bars.length) return;
    var now = (window.performance && performance.now) ? performance.now() : Date.now();
    var a = S.audio;
    var playing = !!(a && !a.paused && !a.ended && !a.error && S.panel.classList.contains('rktx-player'));
    var n = bars.length;
    for (var i = 0; i < n; i++) {
      var env = 0.5 + 0.5 * Math.sin((i + 0.5) / n * Math.PI);
      var v;
      if (playing) {
        var w1 = Math.abs(Math.sin(now * 0.0021 * (1 + (i % 7) * 0.11) + i * 0.87));
        var w2 = 0.62 + 0.38 * Math.sin(now * 0.0013 + i * 0.29);
        v = 0.14 + 0.86 * env * Math.pow(w1 * w2, 1.2);
      } else {
        v = 0.07 + 0.015 * Math.sin(now * 0.001 + i);
      }
      var cur = (S.eqH[i] == null) ? 0.08 : S.eqH[i];
      cur += (v - cur) * (playing ? 0.4 : 0.16);
      S.eqH[i] = cur;
      bars[i].style.transform = 'scaleY(' + cur.toFixed(3) + ')';
    }
    /* 음량은 리모컨·음소거와 실시간으로 같은 값을 읽어 보여 준다 */
    var ve = $('rkr-vol');
    if (ve && a) {
      var muted = !!(a.muted || a.volume === 0);
      var vt = muted ? '음소거' : ('음량 ' + Math.round((a.volume || 0) * 100) + '%');
      if (ve.textContent !== vt) ve.textContent = vt;
      if (S.sndShown !== muted) { S.sndShown = muted; paintSnd(muted); }
    }
    S.eqRaf = requestAnimationFrame(eqStep);
  }
  function eqStart() {
    if (S.eqRaf) return;
    if (window.requestAnimationFrame) S.eqRaf = requestAnimationFrame(eqStep);
  }

  function loadHls(cb) {
    if (window.Hls) { cb(true); return; }
    var s = document.createElement('script');
    s.src = 'assets/hls.min.js?v=557';
    s.onload = function () { cb(!!window.Hls); };
    s.onerror = function () { cb(false); };
    document.head.appendChild(s);
  }

  /* v665 — 실제 재생: MP3/AAC는 <audio>에 바로, HLS(.m3u8)는 기기가 지원하면 그대로 · 아니면 hls.js로 */
  function startStream(url) {
    stopAudio();
    setPlayState('wait', '연결 중…');
    var a = null;
    try { a = new Audio(); } catch (e0) { setPlayState('err', '재생할 수 없습니다'); return; }
    a.preload = 'auto';
    a.volume = 0.9;
    S.audio = a;
    a.onplaying = function () { if (S.audio === a) setPlayState('on', '재생 중'); };
    a.onpause = function () { if (S.audio === a && !a.ended) setPlayState('idle', '일시정지'); };
    a.onwaiting = function () { if (S.audio === a) setPlayState('wait', '연결 중…'); };
    a.onstalled = function () { if (S.audio === a && a.paused) setPlayState('wait', '연결 중…'); };
    a.onerror = function () { if (S.audio === a) setPlayState('err', '연결이 끊겼습니다'); };
    a.onended = function () { if (S.audio === a) setPlayState('idle', '방송을 기다리는 중…'); };
    var isHls = /\.m3u8(\?|$)/i.test(url);
    var native = false;
    try { native = !!(a.canPlayType && a.canPlayType('application/vnd.apple.mpegurl')); } catch (eCT) {}
    if (isHls && !native) {
      loadHls(function (ok) {
        if (S.audio !== a) return;
        if (!ok || !window.Hls || !window.Hls.isSupported()) { setPlayState('err', '재생할 수 없습니다'); return; }
        try {
          var h = new window.Hls({ enableWorker: true, maxBufferLength: 15, liveSyncDurationCount: 3 });
          S.hls = h;
          h.on(window.Hls.Events.MANIFEST_PARSED, function () {
            if (S.audio !== a) return;
            var pr = a.play();
            if (pr && pr.catch) pr.catch(function () { setPlayState('idle', '일시정지'); });
          });
          h.on(window.Hls.Events.ERROR, function (ev, d) {
            if (S.audio === a && d && d.fatal) setPlayState('err', '연결이 끊겼습니다');
          });
          h.loadSource(url);
          h.attachMedia(a);
        } catch (eH2) { setPlayState('err', '재생할 수 없습니다'); }
      });
    } else {
      a.src = url;
      try {
        var p = a.play();
        if (p && p.catch) p.catch(function () { if (S.audio === a) setPlayState('idle', '일시정지'); });
      } catch (eP) { setPlayState('idle', '일시정지'); }
    }
    notifyRemote();
  }

  /* v670 — 라디오 스피커 단추: 톡 하면 즉시 음소거 ↔ 해제(리모컨·TV 스피커와 같은 음소거 상태를 쓴다) */
  window.rkTvxMute = function () {
    var a = S.audio;
    if (window.rkTVRemote && window.rkTVRemote.toggleMute) {
      try { window.rkTVRemote.toggleMute('라디오'); } catch (eM0) {}
    } else if (a) {
      try { a.muted = !a.muted; } catch (eM1) {}
    }
    if (a) paintSnd(!!(a.muted || a.volume === 0));
    notifyRemote();
    return true;
  };

  /* 플레이어를 톡 하면 일시정지 ↔ 다시 재생 */
  window.rkTvxTap = function () {
    var a = S.audio;
    if (!a) return false;
    try {
      if (a.paused) {
        var p = a.play();
        if (p && p.catch) p.catch(function () {});
      } else {
        a.pause();
      }
    } catch (e) {}
    notifyRemote();
    return true;
  };
  /* 다른 채널로 바꿔 «모든 소리를 끊을 때»(gate-tv silenceAll) hls 연결까지 정리하고 상태를 잰다 */
  window.rkTvxHalt = function () {
    stopAudio();
    if (S.panel && S.panel.classList.contains('rktx-player')) setPlayState('idle', '일시정지');
    return true;
  };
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
    if (S.kind !== 'radio') hidePlayer();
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
    hidePlayer();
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
      hidePlayer();
      var list = (window.RK_RAD_STATIONS || []);
      var g = $('rktx-grid');
      if (g) {
        g.innerHTML = (list || []).map(function (s, i) {
          return '<button type="button" class="rktx-card" onclick="rkTvxRadio(' + i + ')">'
            + '<b style="padding:6px 5px">' + esc(s.name || '') + '</b><em>' + esc(s.sub || '') + '</em></button>';
        }).join('') || '<p style="color:#7dd3fc;font-size:10px;padding:8px">방송국 목록을 불러오지 못했습니다.</p>';
      }
      frame('<div style="display:flex;align-items:center;justify-content:center;height:100%;font-size:11px;font-weight:900;color:#7dd3fc;text-align:center;padding:10px;line-height:1.6">아래 방송국을 누르면<br>이 모니터에서 바로 나옵니다</div>');
      if (n) n.textContent = '방송국을 누르면 모니터에서 바로 재생됩니다 — 추억의 가요 · 팝 · 재즈';
      notifyRemote();
      return;
    }
    var th = null;
    for (var k = 0; k < THEMES.length; k++) if (THEMES[k].id === id) th = THEMES[k];
    if (!th) return;
    var g2 = $('rktx-grid');
    if (g2) g2.innerHTML = '';
    S.mode = 'theme'; S.cur = -1;
    paintPlayer({ em: th.em, title: th.t, sub: th.sub, station: th.station || '' });
    startStream(th.url);
    if (n) n.textContent = th.em + ' ' + th.t + ' — ' + th.sub;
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
    paintPlayer({ em: '📡', title: s.name || '방송국', sub: s.sub || '', station: 'FM · 인터넷 방송' });
    startStream(s.url);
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
