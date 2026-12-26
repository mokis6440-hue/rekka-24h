/* ══════════════════════════════════════════════════════════════════════════════
   rk-v857.js — v857 로컬 미리보기 보조 레이어 (커밋·푸시·배포 금지 · sw.js/worker.js 무수정)
   외부 전송 API 0 — 어떤 서버로도 아무것도 보내지 않는다(순수 UI 보정만 · 비용 0원).
   v856 위에 얹는다.

   [A] 유튜브 반반 — 기본 1분할 고정(2·3번 칸 중복 스택 제거 · 사용자가 2분할을 눌렀을 때만 분리)
       · «화면 하나로 만들어봐 / 하나로 만들어 / 1분할» → YouTube 검색 대신 1분할 전환
       · «안 나오면 YouTube에서 열어 주세요» 덮개 비차단(우상단 작은 외부 링크만)
       · «화면이 안 나오잖아 / 안 나와 / 안 나온» → 크기 조절(normal) 오판 0 · 영상창(유튜브) 열기 우선
       · 검색 꼬리 추가 제거(노래 들어봐 · 라니까)
       · 한 번에 바로 재생 — autoplay=1&playsinline=1&rel=0&enablejsapi=1 · allow 보장 · 로드 후 playVideo 1회
         (브라우저가 막으면 전체 덮개 대신 중앙 하단 작은 [▶ 재생] 버튼 1개)
   [B] 공식채널 · 제보영상(#rkyo) — 상단 헤더 여백 축소 · 카테고리 6탭([홍보영상|교통|뉴스|음악|렉카|라디오]) 꽉 채움
       · 첫 줄 썸네일 안 잘림 · 검색창 엔터/🔍 즉시 검색 · 전체화면 가로 회전 시도(screen.orientation.lock('landscape'))
   [C] 전체 화면/패널 모서리 직각 → rk-v857.css
   [D] 도로 CCTV — 탭 1줄만 맨 꼭대기 · 영상 바로 시작 · 경로줄 영상↔지도 사이 · 지도 · «이 지역 CCTV 더보기» ·
       헤더·검색·하단 5버튼은 [펼치기/접기] 안(기본 접힘) · 5버튼 클릭 복구 · 녹화·캡처 오버레이 제거 ·
       제목 영상 하단 왼쪽 · 6곳 2×3 세로 3등분 꽉 채움
   [E] CCTV 확대 · <video> 재생 화면 [PIP] 버튼(video.requestPictureInPicture · 미지원/실패 시 토스트 · 0원)
   검증 API: window.__rk857.state() · yt() · off() · cctv() · pip() · tail(t) · oneCmd(t) · notOpen(t) · fold(b)
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk857) return;
  var V = '857';
  var H = document.documentElement;
  H.setAttribute('data-rk857', V);

  var S = {
    ticks: 0, log: {},
    rad: { fix: 0 },
    yt: { force1: 0, resets: 0, userSplit: false, prevBan: false, splitClicks: 0, tails: 0, lastTail: null, oneCmd: 0, notOpen: 0, reopen: 0, replay: 0, lastReplay: null,
          playSent: 0, listenSent: 0, loadN: 0, paramFix: 0, allowFix: 0, playTap: 0, tapSent: 0, replaySent: 0, playBtnShown: 0, playBtnN: 0,
          states: {}, statesSeen: 0, needTapAt: 0, lastPlaySrc: '', dismissedAt: 0 },
    off: { tabAdded: 0, radioClick: 0, radioQ: '', enter: 0, searches: 0, lastSearchSrc: '', hdPad: 0, fsTry: 0, fsLock: 0, fsLockErr: 0, fsLockMsg: '', scrollReset: 0, bodyObs: 0 },
    cctv: { open: 0, foldBuilt: 0, foldOpen: false, foldN: 0, moves: 0, blockFix: 0, oldBar: 0, gridH: 0, gridRows: 0, badges: 0, navPad: 0 },
    pip: { shown: 0, clicks: 0, ok: 0, fail: 0, unsupported: 0, kind: '', lastMsg: '', toasts: 0 },
    radius: { applied: 0 }
  };
  window.__rk857_log = S.log;
  function log(k, v) { try { S.log[k] = v; } catch (e) {} }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function txt(e) { return e ? String(e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function vis(e) {
    if (!e) return false;
    var r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false;
    var c = getComputedStyle(e);
    return c.display !== 'none' && c.visibility !== 'hidden' && Number(c.opacity) > 0.01;
  }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function viewNow() { return String(talkState().view || ''); }
  function ytMode() { return H.getAttribute('data-rk848-yt') || ''; }
  function inBan() { var m = ytMode(); return m === 'banban' || m === 'chat'; }
  function setAttr(k, v) {
    try {
      if (v === null || v === undefined || v === '') { if (H.hasAttribute(k)) H.removeAttribute(k); }
      else if (H.getAttribute(k) !== v) H.setAttribute(k, v);
    } catch (e) {}
  }
  function rectOf(e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(r.right), Math.round(r.bottom)]; }
  function overlap(a, b) { return !!(a && b && a[0] < b[4] && b[0] < a[4] && a[1] < b[5] && b[1] < a[5]); }

  /* ══════════════════════════════════════════════════════════════════════════
     [A] 유튜브 — 꼬리 제거 · 1분할 발화 · 안 나오면 열기 · 1분할 고정 · 바로 재생
     ══════════════════════════════════════════════════════════════════════════ */
  var RE_RANIKKA = /\s*(?:이)?(?:라니까요?|라니깐|이라니까요?|라구요)\s*[.!?~…]*\s*$/;
  /* 유튜브 명령 꼬리 — «노래를 틀어주라고 / 틀어달라고 / 노래 들어봐 / 틀어줘 / 들어줘 / 보여줘 / 열어줘 / 재생해줘» 등 */
  var RE_CMD_TAIL = /(?:^|\s)(?:노래를|노래로|영상을|영상|노래|음악|곡)?\s*(?:좀|한\s*번|한번|다시|제발)?\s*(?:틀어\s*주라고|틀어\s*달라고|틀어\s*주라|틀어\s*줘\s*봐|틀어\s*줘|틀어\s*봐|틀어\s*볼래|틀어\s*달라|틀어|들어\s*주라고|들어\s*달라고|들어\s*줘요?|들어\s*봐\s*요?|들어\s*볼래|들려\s*줘요?|들려\s*봐\s*요?|보여\s*줘요?|보여\s*봐\s*요?|열어\s*줘요?|재생\s*해\s*줘요?|재생\s*해|재생)\s*[?？.!?~…]*\s*$/;

  /* 검색 꼬리 정규화 — «노래 들어봐/틀어주라고» → «… 틀어줘» · «…라니까» 삭제 · 남는 검색어 없으면 '' */
  function ytTail857(text) {
    var s = String(text == null ? '' : text);
    if (!s) return s;
    if (/노래방/.test(s)) return s;
    var ctx = /(유튜브|유투브|youtube)/i.test(s) || viewNow() === 'youtube' || inBan();
    if (!ctx) return s;
    var out = s;
    for (var i = 0; i < 3; i++) {
      var b = out;
      if (RE_CMD_TAIL.test(out)) {
        var body = out.replace(RE_CMD_TAIL, '').replace(/\s+/g, ' ').trim();
        /* v858 — 남는 검색어가 없는 명령(«노래를 틀어주라고?»·«다시 틀어줘»)은 빈 문자열로 뭉개지 않고 원문 그대로
           /api/intent 로 보낸다 → 유튜브 resume(이어 재생) 판정과 두 번 처리(이중 꼬리 제거) 0 */
        if (!body) { out = s; break; }
        out = body + ' 틀어줘';
      } else if (RE_RANIKKA.test(out)) {
        var cand = out.replace(RE_RANIKKA, '').replace(/\s+/g, ' ').trim();
        if (cand.length >= 2) out = cand;
      }
      if (out === b) break;
      if (!out) break;
    }
    return out;
  }

  /* «화면 하나로 만들어봐 / 하나로 만들어 / 1분할» — YouTube 검색이 아니라 1분할 전환 */
  function oneToOneCmd(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!t) return false;
    if (/노래방/.test(t)) return false;
    var a = /(화면|창|영상|유튜브|유투브)\s*(?:을|를|이|가|은|는)?\s*(?:하나로|한\s*화면으로|한화면으로|한\s*개로|1\s*개로|하나만)/.test(t);
    var b = /(?:^|\s)(?:하나로|한\s*화면으로|한화면으로|한\s*개로)\s*(?:만들|바꾸|바꿔|합치|합쳐|붙이|붙여|모아|해\s*줘|해\s*봐|해|봐|줘)/.test(t);
    var c = /(?:^|\s)(?:1\s*분할|일\s*분할|한\s*분할)(?:로)?(?:\s|$|[.!?~])/.test(t);
    return a || b || c;
  }

  /* «화면이 안 나오잖아 / 안 나와 / 안 나온» 등 — 크기 조절(normal)로 오판하지 않고 영상창 열기 우선 */
  var RE_NOTOPEN857 = /(?:안\s*(?:나와|나와요|나오|나온|나온다|나온다고|나오잖아|나오네|나오는데|나옴|나옵니다|뜨|떠|뜨잖아|뜨네|뜬다|보여|보여요|보이|보이잖아|열려|열렸|열|열리|켜|켜지|재생|돌아|돌아와)|열려\s*있지\s*않|열어\s*줘야|영상이\s*없|화면이\s*없|검은\s*화면|까만\s*화면|까매|검게|하얗게)/;
  function screenNotOpen857(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s) return false;
    if (!RE_NOTOPEN857.test(s)) return false;
    var hasScreenWord = /(화면|영상|유튜브|유투브|youtube|창|플레이어|티비|tv)/i.test(s);
    if (hasScreenWord) return true;
    /* «안 나와 / 안 나온» 처럼 화면 단어가 없어도 — 유튜브 화면을 보고 있거나 방금 영상이 떠 있었으면 영상창 열기 우선 */
    var f = id('ytFrame');
    var hadVideo = !!(f && f.getAttribute('data-vid'));
    return (viewNow() === 'youtube' || inBan() || hadVideo);
  }

  function replyBoth(text, msg) {
    var T = window.__talk; if (!T) return;
    var st = T.state || {};
    try { if (st.rec && T.stopRec) T.stopRec('cancel'); } catch (e0) {}
    try { if (st.speaking && T.stopSpeak) T.stopSpeak(false); } catch (e1) {}
    st.contSilent = 0; st.busy = true; st.thinking = true;
    try { T.noteActivity && T.noteActivity(); } catch (e2) {}
    try { T.addBubble('user', text); } catch (e3) {}
    try { st.history.push({ role: 'user', content: text }); } catch (e4) {}
    st.lastUserText = text;
    try { T.hideTyping && T.hideTyping(); } catch (e5) {}
    st.thinking = false; st.busy = false;
    try { T.addBubble('ai', msg); } catch (e6) {}
    try { st.history.push({ role: 'assistant', content: msg }); } catch (e7) {}
    try { if (T.speak) T.speak(msg, { onDone: function () { try { T.finishTurn && T.finishTurn(); } catch (e8) {} } }); } catch (e9) {}
  }

  function replayLast(text) {
    var T = window.__talk;
    var ys = null; try { ys = T && T.ytState ? T.ytState : null; } catch (e0) {}
    var fr = id('ytFrame');
    var q = ys && ys.q ? String(ys.q) : '';
    var vid = fr ? (fr.getAttribute('data-vid') || '') : '';
    S.yt.replay++; S.yt.lastReplay = { q: q, vid: vid, at: now() };
    if (fr && vid) {
      framePost(fr, { event: 'command', func: 'playVideo', args: [] });
      framePost(fr, { event: 'command', func: 'unMute', args: [] });
      S.yt.replaySent++;
      replyBoth(text, '네! ' + (q ? '‘' + q + '’ ' : '') + '영상 다시 틀어 드릴게요.');
    } else if (q) {
      try { if (T && T.openView) T.openView('youtube', { query: '유튜브에서 ' + q + ' 틀어줘', raw: q }); } catch (e1) {}
      try { S.yt.userSplit = false; if (T && T.ytSplitSet) T.ytSplitSet(1); } catch (e2) {}
      replyBoth(text, '네! ‘' + q + '’ 다시 찾아 틀어 드릴게요.');
    } else {
      replyBoth(text, '어떤 노래나 영상을 다시 틀어 드릴까요?');
    }
    log('Replay', S.yt.lastReplay);
  }

  function doOneSplit(text) {
    var T = window.__talk;
    S.yt.userSplit = false;
    try { if (T && T.ytSplitSet) T.ytSplitSet(1); } catch (e0) {}
    try { if (viewNow() !== 'youtube' && T && T.openView) T.openView('youtube'); } catch (e1) {}
    try { if (window.__rk848 && window.__rk848.ytMode && window.__rk848.ytMode() === '' && window.__rk848.setYtMode) window.__rk848.setYtMode('banban'); } catch (e2) {}
    S.yt.oneCmd++;
    log('OneToOne', { n: S.yt.oneCmd, at: now() });
    replyBoth(text, '네! 화면을 1분할 하나로 맞췄어요.');
  }

  function actOpenVideo857(text) {
    var T = window.__talk; if (!T) return;
    try { if (T.openView) T.openView('youtube'); } catch (e0) {}
    try { if (window.__rk848 && window.__rk848.ytMode && window.__rk848.ytMode() === '' && window.__rk848.setYtMode) window.__rk848.setYtMode('banban'); } catch (e1) {}
    try { S.yt.userSplit = false; if (T.ytSplitSet) T.ytSplitSet(1); } catch (e2) {}
    S.yt.reopen++; S.yt.notOpen++;
    log('YtReopen857', { n: S.yt.reopen, at: now() });
    replyBoth(text, '네! 유튜브 영상 화면 다시 열었어요. 위 영상 칸을 바로 띄웠어요.');
  }

  /* ── [A-1] 반반 진입 시 기본 1분할 고정 (사용자가 2분할을 직접 눌렀을 때만 분리) ── */
  function ytSplitForceTick() {
    var ban = inBan();
    if (ban && !S.yt.prevBan) { S.yt.userSplit = false; S.yt.resets++; }
    if (!ban && S.yt.prevBan) { S.yt.userSplit = false; }
    S.yt.prevBan = ban;
    if (!ban) return;
    if (S.yt.userSplit) return;
    var ts = window.__talkYtSplit;
    if (!ts) return;
    if (ts.on && Number(ts.n) > 1) {
      try { if (window.__talk && window.__talk.ytSplitSet) { window.__talk.ytSplitSet(1); S.yt.force1++; log('YtForce1', { n: S.yt.force1, at: now() }); } } catch (e) {}
    }
  }

  /* ── [A-13] 바로 재생 — 파라미터·allow 보장 · 로드 후 playVideo 1회 · 막히면 작은 [▶ 재생] ── */
  function ensureFrameParams(fr) {
    if (!fr) return;
    var src = String(fr.getAttribute('src') || '');
    if (!src || src === 'about:blank' || !/youtube/i.test(src)) return;
    var add = [];
    if (!/[?&]autoplay=1/.test(src)) add.push('autoplay=1');
    if (!/[?&]playsinline=1/.test(src)) add.push('playsinline=1');
    if (!/[?&]rel=0/.test(src)) add.push('rel=0');
    if (!/[?&]enablejsapi=1/.test(src)) add.push('enablejsapi=1');
    if (add.length) {
      var ns = src + (src.indexOf('?') < 0 ? '?' : '&') + add.join('&');
      fr.src = ns; S.yt.paramFix++; log('YtParamFix', { add: add.join('&'), n: S.yt.paramFix, at: now() });
    }
    var allow = String(fr.getAttribute('allow') || '');
    if (!/autoplay/.test(allow) || !/picture-in-picture/.test(allow) || !/fullscreen/.test(allow)) {
      fr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen'); S.yt.allowFix++;
    }
    if (!fr.hasAttribute('allowfullscreen')) fr.setAttribute('allowfullscreen', '');
  }

  function framePost(fr, payload) {
    try { if (fr && fr.contentWindow) { fr.contentWindow.postMessage(JSON.stringify(payload), '*'); return true; } } catch (e) {}
    return false;
  }

  function sendPlay857(fr) {
    var src = String(fr.getAttribute('src') || '');
    if (!/youtube/i.test(src)) return;
    fr.__rk857Sent = src;
    S.yt.loadN++;
    S.yt.states[fr.id] = null;
    framePost(fr, { event: 'listening', id: 1, channel: 'widget' }); S.yt.listenSent++;
    if (framePost(fr, { event: 'command', func: 'playVideo', args: [] })) { S.yt.playSent++; }
    S.yt.lastPlaySrc = src.slice(0, 120);
    if (fr.id === 'ytFrame') { S.yt.needTapAt = now() + 2200; hidePlayBtn(); S.yt.dismissedAt = 0; }
    log('YtFramePlay', { id: fr.id, loads: S.yt.loadN, play: S.yt.playSent, at: now() });
  }

  function hookFrame(fr) {
    if (!fr) return;
    if (!fr.__rk857ro) {
      fr.__rk857ro = 1;
      try {
        var mo = new MutationObserver(function () {
          try {
            if (String(fr.style.getPropertyValue('border-radius') || '') !== '0px') { fr.style.setProperty('border-radius', '0px', 'important'); S.rad.fix++; }
          } catch (eM) {}
        });
        mo.observe(fr, { attributes: true, attributeFilter: ['style'] });
      } catch (eO) {}
    }
    if (!fr.__rk857h) {
      fr.__rk857h = 1;
      fr.addEventListener('load', function () {
        var src = String(fr.getAttribute('src') || '');
        if (!/youtube/i.test(src)) return;
        sendPlay857(fr);   /* 로드 후 playVideo 1회 */
      });
    }
    var s = String(fr.getAttribute('src') || '');
    if (/youtube/i.test(s) && fr.__rk857Sent !== s) sendPlay857(fr);   /* 이미 로드된 뒤 걸어도 1회 */
  }

  var _ytMsgBound = false;
  function bindYtMsg() {
    if (_ytMsgBound) return; _ytMsgBound = true;
    try {
      window.addEventListener('message', function (e) {
        try {
          var src = e && e.source; if (!src) return;
          var frs = [id('ytFrame'), id('ytFrame2'), id('ytFrame3')];
          var fr = null;
          for (var i = 0; i < frs.length; i++) { if (frs[i] && frs[i].contentWindow === src) { fr = frs[i]; break; } }
          if (!fr) return;
          var d = e.data; if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e0) { d = null; } }
          if (!d || typeof d !== 'object') return;
          var ps = null;
          if (d.event === 'infoDelivery' && d.info && d.info.playerState != null) ps = d.info.playerState;
          if (d.event === 'onStateChange' && d.info != null) ps = d.info;
          if (d.event === 'initialDelivery') { S.yt.statesSeen++; return; }
          if (ps == null) return;
          S.yt.states[fr.id] = ps; S.yt.statesSeen++;
          if (fr.id === 'ytFrame') {
            if (ps === 1) hidePlayBtn();
            else if (ps === 0 || ps === 2 || ps === -1 || ps === 5) { if (now() > S.yt.dismissedAt) maybeShowPlayBtn(); }
          }
        } catch (e1) {}
      }, false);
    } catch (e) {}
  }

  function doPlayTap() {
    var fr = id('ytFrame');
    framePost(fr, { event: 'command', func: 'playVideo', args: [] });
    framePost(fr, { event: 'command', func: 'unMute', args: [] });
    S.yt.playTap++; S.yt.tapSent++; S.yt.dismissedAt = now() + 2500;
    hidePlayBtn(); log('YtPlayTap', { n: S.yt.playTap, at: now() });
  }

  function ensurePlayBtn() {
    var wrap = id('ytPlayerWrap'); if (!wrap) return null;
    var b = id('rk857PlayBtn');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'rk857PlayBtn'; b.hidden = true;
      b.setAttribute('aria-label', '영상 재생');
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M7 4.6v14.8L19.5 12z"/></svg><span>재생</span>';
      b.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        doPlayTap();
      });
      wrap.appendChild(b);
    }
    return b;
  }
  function maybeShowPlayBtn() {
    if (!(inBan() || viewNow() === 'youtube')) return;
    var f = id('ytFrame'); if (!f || f.hidden || !f.getAttribute('data-vid')) return;
    var b = ensurePlayBtn(); if (!b) return;
    if (b.hidden) { S.yt.playBtnN++; }
    b.hidden = false; S.yt.playBtnShown = 1;
  }
  function hidePlayBtn() {
    var b = id('rk857PlayBtn'); if (b && !b.hidden) b.hidden = true;
    S.yt.playBtnShown = 0;
  }

  function ytAutoplayTick() {
    bindYtMsg();
    if (viewNow() !== 'youtube' && !inBan()) { hidePlayBtn(); return; }
    var frs = [id('ytFrame'), id('ytFrame2'), id('ytFrame3')];
    for (var i = 0; i < frs.length; i++) {
      var fr = frs[i]; if (!fr) continue;
      if (fr.hidden || !fr.getAttribute('data-vid')) continue;
      hookFrame(fr); ensureFrameParams(fr);
    }
    if (S.yt.states['ytFrame'] === 1) { hidePlayBtn(); return; }
    if (S.yt.needTapAt && now() > S.yt.needTapAt && now() > S.yt.dismissedAt) { maybeShowPlayBtn(); }
  }

  /* [C-11] 유튜브 화면(반반·전체) 모서리 직각 — rk-v852 가 iframe 에 인라인 important 로 10px 을 다시 넣으므로 tick 마다 0px 고정 */
  function ytRadiusTick() {
    var m = ytMode(); if (!m) return;
    var v = q('#talkRoot .tr-view-youtube.is-on') || q('#talkRoot .tr-view-youtube');
    var els = [v, id('ytPlayerWrap'), id('ytFrame'), id('ytFrame2'), id('ytFrame3')];
    for (var i = 0; i < els.length; i++) {
      var e = els[i]; if (!e) continue;
      try { if (getComputedStyle(e).borderRadius !== '0px') { e.style.setProperty('border-radius', '0px', 'important'); S.rad.fix++; } } catch (e0) {}
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [B] 공식채널 · 제보영상 (#rkyo) — 라디오 탭 · 엔터 검색 · 가로 회전 · 첫 줄 안 잘림
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureRadioTab() {
    var rk = id('rkyo'); if (!rk) return;
    var tabs = id('rkyo-tabs') || q('.rkyo-tabs', rk); if (!tabs) return;
    if (id('rk857TabRadio')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'rk857TabRadio'; b.setAttribute('data-tab', 'radio'); b.setAttribute('data-rk857-radio', '1');
    b.textContent = '라디오'; b.setAttribute('aria-label', '라디오 — 라디오·라이브 방송 검색');
    tabs.appendChild(b);
    S.off.tabAdded++; log('RadioTab', { n: S.off.tabAdded, at: now() });
  }
  function markRadioOn() {
    setTimeout(function () {
      var rb = id('rk857TabRadio'); if (!rb) return;
      var tabs = id('rkyo-tabs') || rb.parentNode;
      qa('button', tabs).forEach(function (b) { if (b !== rb) { b.classList.remove('on'); b.setAttribute('aria-pressed', 'false'); } });
      rb.classList.add('on'); rb.setAttribute('aria-pressed', 'true');
    }, 0);
  }
  function radioSearch() {
    var qel = id('rkyo-q'), go = id('rkyo-go'); if (!qel || !go) return false;
    qel.value = '라디오 생방송';
    S.off.radioClick++; S.off.radioQ = qel.value;
    try { qel.dispatchEvent(new Event('input', { bubbles: true })); } catch (e0) {}
    go.click();
    markRadioOn();
    log('RadioSearch', { n: S.off.radioClick, q: qel.value, at: now() });
    return true;
  }
  function runOffSearch(src) {
    var t = now();
    if (t - (S.off.lastSearchAt || 0) < 350) return false;
    var qel = id('rkyo-q'); if (!qel) return false;
    if (!String(qel.value || '').trim()) return false;
    S.off.lastSearchAt = t; S.off.enter++; S.off.lastSearchSrc = src || '';
    var go = id('rkyo-go'); if (go) go.click();
    log('OffEnterSearch', { n: S.off.enter, src: src || '', at: t });
    return true;
  }
  function hookOffInput() {
    var qel = id('rkyo-q'); if (!qel) return;
    if (qel.getAttribute('enterkeyhint') !== 'search') qel.setAttribute('enterkeyhint', 'search');
    if (qel.__rk857k) return; qel.__rk857k = 1;
    qel.addEventListener('search', function () { runOffSearch('search-event'); });
    qel.addEventListener('focus', function () { qel.setAttribute('enterkeyhint', 'search'); });
  }
  function tryLockLandscape() {
    var stage = id('rkyo-stage'), rk = id('rkyo');
    var inFs = !!document.fullscreenElement || !!(stage && stage.classList.contains('rkyo-fs')) || !!(rk && rk.classList.contains('rkyo-fs'));
    if (!inFs) return false;
    S.off.fsTry++;
    try { H.setAttribute('data-rk857-fsorient', 'try'); } catch (e0) {}
    try {
      var so = (typeof screen !== 'undefined') ? screen.orientation : null;
      if (so && typeof so.lock === 'function') {
        var p = so.lock('landscape');
        if (p && typeof p.then === 'function') {
          p.then(function () { S.off.fsLock++; log('FsLockOk', { at: now() }); })
           .catch(function (err) { S.off.fsLockErr++; S.off.fsLockMsg = String((err && err.message) || err).slice(0, 120); log('FsLockErr', { msg: S.off.fsLockMsg, at: now() }); });
        } else { S.off.fsLock++; }
      } else { S.off.fsLockErr++; S.off.fsLockMsg = 'orientation.lock 미지원'; }
    } catch (e1) { S.off.fsLockErr++; S.off.fsLockMsg = String(e1).slice(0, 120); }
    return true;
  }
  function hookOffBody() {
    var body = id('rkyo-body'); if (!body || body.__rk857mo) return;
    body.__rk857mo = 1; S.off.bodyObs++;
    try {
      var mo = new MutationObserver(function () {
        var f = body.firstElementChild;
        if (f && f.classList && f.classList.contains('rkyo-sec')) {
          if (body.scrollTop) { body.scrollTop = 0; S.off.scrollReset++; }
        }
      });
      mo.observe(body, { childList: true });
    } catch (e) {}
  }
  function offTick() {
    var rk = id('rkyo'); if (!rk) return;
    ensureRadioTab();
    hookOffInput();
    hookOffBody();
    var hd = q('.rkyo-hd', rk); if (hd && !S.off.hdPad) { S.off.hdPad = 1; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [D] 도로 CCTV — 레이아웃 개편(탭 위로 · 헤더/검색/5버튼은 접기 패널)
     ══════════════════════════════════════════════════════════════════════════ */
  function overlayOpen() { var sh = id('cctv-sheet'); return !!(sh && !sh.hidden); }

  function ensureFoldUi() {
    var wrap = id('rk857CctvFoldWrap');
    if (wrap) return wrap;
    wrap = document.createElement('div'); wrap.id = 'rk857CctvFoldWrap';
    var btn = document.createElement('button');
    btn.type = 'button'; btn.id = 'rk857CctvFoldBtn'; btn.setAttribute('aria-expanded', 'false');
    btn.textContent = '▾ 펼치기 — 메뉴 · 검색 · 하단 버튼';
    wrap.appendChild(btn);
    btn.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} toggleFold(); });
    S.cctv.foldBuilt++;
    return wrap;
  }
  function toggleFold(force) {
    var btn = id('rk857CctvFoldBtn'); if (!btn) return S.cctv.foldOpen;
    S.cctv.foldOpen = (force === undefined || force === null) ? !S.cctv.foldOpen : !!force;
    setAttr('data-rk857-fold', S.cctv.foldOpen ? '1' : '0');
    btn.setAttribute('aria-expanded', S.cctv.foldOpen ? 'true' : 'false');
    btn.textContent = S.cctv.foldOpen ? '▴ 접기 — 메뉴 · 검색 · 하단 버튼' : '▾ 펼치기 — 메뉴 · 검색 · 하단 버튼';
    S.cctv.foldN++; log('Fold', { open: S.cctv.foldOpen, n: S.cctv.foldN, at: now() });
    return S.cctv.foldOpen;
  }

  /* 도로 CCTV 실시간 — DOM 을 옮기지 않는다(rk-cctv-v783 arrange() 가 되돌리므로).
     대신 html[data-rk857-cctvopen="1"] + html[data-rk857-fold] + CSS order/position 으로 배치.
     우리 접기 토글(#rk857CctvFoldWrap)만 #cctv-sheet 바로 아래 자식으로 붙인다(arrange 가 안 건드림). */
  function cctvLayout() {
    var sheet = id('cctv-sheet');
    if (!sheet || sheet.hidden) {
      if (H.getAttribute('data-rk857-cctvopen')) setAttr('data-rk857-cctvopen', '');
      if (S.cctv.open) {
        S.cctv.open = 0;
        if (S.cctv.foldOpen) { S.cctv.foldOpen = false; setAttr('data-rk857-fold', '0'); var bb = id('rk857CctvFoldBtn'); if (bb) { bb.setAttribute('aria-expanded', 'false'); bb.textContent = '▾ 펼치기 — 메뉴 · 검색 · 하단 버튼'; } }
      }
      return;
    }
    if (H.getAttribute('data-rk857-cctvopen') !== '1') setAttr('data-rk857-cctvopen', '1');
    if (!S.cctv.open) { S.cctv.open = 1; if (!H.hasAttribute('data-rk857-fold')) setAttr('data-rk857-fold', S.cctv.foldOpen ? '1' : '0'); }
    var wrap = ensureFoldUi();
    if (wrap.parentNode !== sheet) { sheet.appendChild(wrap); S.cctv.moves++; }
    S.cctv.oldBar = qa('#cctv-sheet #cctv-stage > .cctv-tools, #cctv-sheet #cctv-stage2 > .cctv-tools').length;
  }

  function cctvGridFit() {
    var grid = id('cctvGrid');
    if (!grid || viewNow() !== 'cctv' || overlayOpen()) { if (grid && grid.style.height) grid.style.removeProperty('height'); S.cctv.gridH = 0; return; }
    var r = grid.getBoundingClientRect(); if (r.width <= 0 || r.top < 1) return;
    var lim = innerHeight;
    var tp = q('.rk827-talk-panel'); if (tp && vis(tp)) { var pr = tp.getBoundingClientRect(); if (pr.height > 10 && pr.top > r.top + 150) lim = Math.min(lim, Math.round(pr.top - 4)); }
    var ib = id('inputBar'); if (ib && vis(ib)) { var ir = ib.getBoundingClientRect(); if (ir.height > 10 && ir.top > r.top + 150) lim = Math.min(lim, Math.round(ir.top - 4)); }
    var h = Math.max(180, lim - Math.round(r.top));
    if (S.cctv.gridH !== h) {
      S.cctv.gridH = h;
      grid.style.setProperty('height', h + 'px', 'important');
      log('GridFit', { h: h, top: Math.round(r.top), lim: lim, at: now() });
    }
    S.cctv.gridRows = qa('.tr-cctv-card', grid).filter(vis).length;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [E] PIP — CCTV 확대·<video> 재생 화면 작은 [PIP] 버튼 (0원)
     ══════════════════════════════════════════════════════════════════════════ */
  var PIP_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="5" width="18" height="14" rx="2.4"/><rect x="12.4" y="11.4" width="6.4" height="5.2" rx="1.1" fill="currentColor" stroke="none"/></svg>';
  function toast857(msg) {
    var t = id('rk857Toast');
    if (!t) { t = document.createElement('div'); t.id = 'rk857Toast'; t.hidden = true; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); (document.body || H).appendChild(t); }
    t.textContent = msg; t.hidden = false; S.pip.lastMsg = msg; S.pip.toasts++;
    try { clearTimeout(t._rk857t); t._rk857t = setTimeout(function () { t.hidden = true; }, 2400); } catch (e) {}
    try { if (typeof window.setToast === 'function') window.setToast(msg); } catch (e2) {}
  }
  function ensurePipBtn() {
    var b = id('rk857PipBtn');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'rk857PipBtn'; b.hidden = true;
      b.setAttribute('aria-label', '미니 창(PIP) — 다른 앱 위에 작게 띄우기');
      b.innerHTML = PIP_SVG + '<b>PIP</b>';
      b.addEventListener('click', pipClick);
      (document.body || H).appendChild(b);
    }
    return b;
  }
  function pipTarget() {
    var fs = id('rk826Fs');
    if (fs && !fs.hidden) { var v = q('#rk826Fs video'); if (v) return { v: v, kind: 'cctv-fs' }; }
    var cp = id('cctv-player');
    if (overlayOpen() && cp && cp.classList.contains('rk-fs')) { var v2 = q('#cctv-stage video') || q('#cctv-sheet video'); if (v2) return { v: v2, kind: 'cctv-live' }; }
    var reel = id('reelVideo');
    if (reel && vis(reel)) { var rr = reel.getBoundingClientRect(); if (rr.width >= 160 && rr.height >= 90) return { v: reel, kind: 'video' }; }
    var loc = id('rkyo-loc');
    if (loc && vis(loc)) { var lr = loc.getBoundingClientRect(); if (lr.width >= 160 && lr.height >= 90) return { v: loc, kind: 'rkyo-loc' }; }
    var cands = qa('#appPane video[controls], #talkRoot video[controls]').filter(function (v) {
      if (v.closest('#cctvGrid') || v.closest('#cctv-room') || v.closest('#cctv-sheet') || v.closest('#rk857Pip') || v.closest('#rk826Fs')) return false;
      if (!vis(v)) return false; var r = v.getBoundingClientRect(); return r.width >= 160 && r.height >= 90;
    });
    if (cands.length) return { v: cands[0], kind: 'video' };
    return null;
  }
  function pipClick(e) {
    try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
    var t = pipTarget(); if (!t) { toast857('지금 미니 창으로 띄울 영상이 없어요.'); return; }
    var v = t.v; S.pip.clicks++;
    try {
      if (document.pictureInPictureElement) { if (document.exitPictureInPicture) document.exitPictureInPicture().catch(function () {}); return; }
      try { if (v.disablePictureInPicture) v.disablePictureInPicture = false; } catch (eD) {}
      if (typeof v.requestPictureInPicture !== 'function') { S.pip.unsupported++; toast857('이 브라우저는 미니 창(PIP)을 지원하지 않아요.'); return; }
      var p = v.requestPictureInPicture();
      if (p && typeof p.then === 'function') {
        p.then(function () { S.pip.ok++; log('PipOk', { kind: t.kind, at: now() }); })
         .catch(function (err) { S.pip.fail++; toast857('미니 창(PIP)을 열 수 없어요 — 재생 중인 영상에서만 열려요.'); log('PipFail', { err: String((err && err.name) || err).slice(0, 60), at: now() }); });
      } else { S.pip.ok++; }
    } catch (e2) { S.pip.fail++; toast857('미니 창(PIP)을 열 수 없어요 — 재생 중인 영상에서만 열려요.'); log('PipThrow', { err: String(e2).slice(0, 60) }); }
  }
  function pipTick() {
    var btn = ensurePipBtn();
    var t = pipTarget();
    if (!t) { if (!btn.hidden) btn.hidden = true; S.pip.shown = 0; S.pip.kind = ''; return; }
    if (btn.hidden) { btn.hidden = false; }
    S.pip.shown = 1; S.pip.kind = t.kind;
    if (t.kind === 'cctv-fs') { btn.style.setProperty('left', '8px', 'important'); btn.style.setProperty('top', '54px', 'important'); btn.style.setProperty('right', 'auto', 'important'); }
    else {
      var r = t.v.getBoundingClientRect();
      var left = Math.max(6, Math.round(r.right - 56));
      var top = Math.max(6, Math.round(r.top + 6));
      btn.style.setProperty('left', left + 'px', 'important'); btn.style.setProperty('top', top + 'px', 'important'); btn.style.setProperty('right', 'auto', 'important');
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     발화 래퍼 (최외곽) · 이벤트 훅
     ══════════════════════════════════════════════════════════════════════════ */
  function wrapHandle857() {
    var T = window.__talk; if (!T || typeof T.handleUserText !== 'function' || T.handleUserText.__rk857) return false;
    var orig = T.handleUserText;
    var w = function (text, opts) {
      var t0 = String(text == null ? '' : text);
      var t1 = t0;
      try { t1 = ytTail857(t0); } catch (e0) {}
      try {
        /* 꼬리만 떼고 나니 명령 동사가 사라진 경우(«유튜브에서 소녀의 기도») — 유튜브 명령으로 이어지게 «틀어줘» 보충 */
        if (t1 && t1 !== t0 && !/(틀어|재생|검색|찾아|켜|보여|열어|들려|시작|노래|영상|곡|틀|들어|봐|줘)/.test(t1)) t1 = t1 + ' 틀어줘';
      } catch (e0b) {}
      if (t1 !== t0) { S.yt.tails++; S.yt.lastTail = { from: t0.slice(0, 70), to: t1.slice(0, 70) }; log('Tail857', { from: t0.slice(0, 60), to: t1.slice(0, 60), n: S.yt.tails, at: now() }); }
      try { if (!t1 && t0) { replayLast(t0); return; } } catch (e0b) { log('ErrReplay', String(e0b)); }
      try { if (oneToOneCmd(t1)) { doOneSplit(t1); return; } } catch (e1) { log('ErrOne', String(e1)); }
      try { if (screenNotOpen857(t1)) { actOpenVideo857(t1); return; } } catch (e2) { log('ErrNotOpen', String(e2)); }
      return orig.call(this, t1, opts);
    };
    w.__rk854 = 1; w.__rk855 = 1; w.__rk856 = 1; w.__rk857 = 1;
    try { T.handleUserText = w; log('HookHandle', { at: now() }); return true; } catch (e) { return false; }
  }

  function hookEvents() {
    /* [▶ 재생] 버튼 — rk-v854 문서 캡처(미니 창)보다 먼저 window 캡처에서 처리 */
    window.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      if (t.closest('#rk857PlayBtn')) {
        try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e0) {}
        doPlayTap(); return;
      }
      /* 반반에서 사용자가 직접 «2분할» 을 누른 경우 — rk-v854 미니 캡처에 먹히지 않게 여기서 직접 처리 */
      if (t.closest('#ytSplitBtn') && inBan()) {
        try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (eS0) {}
        S.yt.userSplit = true; S.yt.splitClicks++;
        try { if (window.__rk848 && window.__rk848.setYtMode) window.__rk848.setYtMode('full'); } catch (eS1) {}
        try {
          var cur = (window.__talkYtSplit && Number(window.__talkYtSplit.n)) || 1;
          if (window.__talk && window.__talk.ytSplitSet) window.__talk.ytSplitSet(cur >= 3 ? 1 : cur + 1);
        } catch (eS2) {}
        log('SplitClick', { n: S.yt.splitClicks, at: now() });
        return;
      }
    }, true);
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      /* 공식채널 — 라디오 탭 */
      if (t.closest('#rk857TabRadio')) {
        try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e0) {}
        radioSearch(); return;
      }
      /* 공식채널 — 전체화면 버튼 → 가로 회전 시도 */
      if (t.closest('#rkyo-big')) {
        setTimeout(tryLockLandscape, 80); setTimeout(tryLockLandscape, 420); setTimeout(tryLockLandscape, 900);
        return;
      }
    }, true);
    /* 엔터/검색 키 — 문서 캡처 단계에서 잡아 rkyo 기본 핸들러와 중복 없이 1회 실행 */
    document.addEventListener('keydown', function (e) {
      var el = e.target;
      if (!el || el.id !== 'rkyo-q') return;
      var k = e.key;
      if ((k === 'Enter' || k === 'Go' || k === 'Search' || e.keyCode === 13) && !e.isComposing && e.keyCode !== 229) {
        try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e0) {}
        runOffSearch('keydown');
      }
    }, true);
    document.addEventListener('fullscreenchange', function () {
      if (document.fullscreenElement) { setTimeout(tryLockLandscape, 60); setTimeout(tryLockLandscape, 360); }
      else { try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {} }
    });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     tick · 시작
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { wrapHandle857(); } catch (e0) {}
    try { ytSplitForceTick(); } catch (e1) { log('ErrYtSplit', String(e1)); }
    try { ytRadiusTick(); } catch (eR0) { log('ErrRad', String(eR0)); }
    try { ytAutoplayTick(); } catch (e2) { log('ErrYtAuto', String(e2)); }
    try { offTick(); } catch (e3) { log('ErrOff', String(e3)); }
    try { cctvLayout(); } catch (e4) { log('ErrCctv', String(e4)); }
    try { cctvGridFit(); } catch (e5) { log('ErrGrid', String(e5)); }
    try { pipTick(); } catch (e6) { log('ErrPip', String(e6)); }
  }

  hookEvents();
  try { setInterval(tick, 220); } catch (e) {}
  tick();

  window.__rk857 = {
    ver: V,
    tick: tick,
    tail: ytTail857,
    oneCmd: oneToOneCmd,
    notOpen: screenNotOpen857,
    fold: function (b) { return toggleFold(b); },
    state: function () {
      var yt = JSON.parse(JSON.stringify(S.yt));
      return {
        ver: V, ticks: S.ticks, yt: yt, off: JSON.parse(JSON.stringify(S.off)), cctv: JSON.parse(JSON.stringify(S.cctv)),
        pip: JSON.parse(JSON.stringify(S.pip)), log: S.log
      };
    },
    yt: function () {
      var f = id('ytFrame'), w = id('ytPlayerWrap'), pb = id('rk857PlayBtn');
      var vis2 = function (fr) { if (!fr) return false; if (fr.hidden) return false; var c = getComputedStyle(fr); return c.display !== 'none' && c.visibility !== 'hidden' && fr.getBoundingClientRect().width > 0; };
      var fbs = qa('#ytPlayerWrap .rk852-panefb');
      var fb = fbs.filter(function (x) { return !x.hidden && vis(x); })[0] || null;
      var go = fb ? q('.rk852-fb-go', fb) : null;
      var wrapR = w ? w.getBoundingClientRect() : null;
      var mid = wrapR ? document.elementFromPoint(Math.round(wrapR.left + wrapR.width / 2), Math.round(wrapR.top + wrapR.height / 2)) : null;
      var midTag = mid ? (mid.tagName + (mid.id ? '#' + mid.id : '')) : '';
      return {
        mode: ytMode(), view: viewNow(), splitn: w ? (w.getAttribute('data-splitn') || '') : '',
        frames: [id('ytFrame'), id('ytFrame2'), id('ytFrame3')].map(function (fr) { return fr ? { id: fr.id, hidden: !!fr.hidden, disp: getComputedStyle(fr).display, vis: vis2(fr), vid: fr.getAttribute('data-vid') || '', src: String(fr.getAttribute('src') || '') } : null; }),
        visibleFrames: [id('ytFrame'), id('ytFrame2'), id('ytFrame3')].filter(vis2).length,
        wrapR: rectOf(w), frameR: rectOf(f),
        fbExists: fbs.length, fbShown: !!fb, fbPhase: fb ? (fb.getAttribute('data-phase') || '') : '',
        fbPe: fb ? getComputedStyle(fb).pointerEvents : '', fbBg: fb ? getComputedStyle(fb).backgroundColor : '',
        fbGoR: rectOf(go), fbGoPe: go ? getComputedStyle(go).pointerEvents : '', fbGoTop: go ? Math.round(go.getBoundingClientRect().top - (wrapR ? wrapR.top : 0)) : null,
        fbChildrenShown: fb ? qa(':scope > *', fb).filter(vis).map(function (x) { return x.className; }) : [],
        midTag: midTag, midIsIframe: !!(mid && mid.tagName === 'IFRAME'),
        playBtn: pb ? { shown: !pb.hidden && vis(pb), r: rectOf(pb) } : null,
        playBtnN: S.yt.playBtnN, playTap: S.yt.playTap, tapSent: S.yt.tapSent, replaySent: S.yt.replaySent,
        force1: S.yt.force1, userSplit: S.yt.userSplit, splitClicks: S.yt.splitClicks, tails: S.yt.tails, oneCmd: S.yt.oneCmd, notOpen: S.yt.notOpen, reopen: S.yt.reopen, replay: S.yt.replay, lastReplay: S.yt.lastReplay || null, radFix: S.rad.fix,
        playSent: S.yt.playSent, listenSent: S.yt.listenSent, loadN: S.yt.loadN, paramFix: S.yt.paramFix, allowFix: S.yt.allowFix,
        states: S.yt.states, statesSeen: S.yt.statesSeen,
        frameSrcOk: !!(f && /[?&]autoplay=1/.test(f.getAttribute('src') || '') && /[?&]playsinline=1/.test(f.getAttribute('src') || '') && /[?&]rel=0/.test(f.getAttribute('src') || '') && /[?&]enablejsapi=1/.test(f.getAttribute('src') || '')),
        frameAllow: f ? String(f.getAttribute('allow') || '') : ''
      };
    },
    off: function () {
      var rk = id('rkyo'), hd = rk ? q('.rkyo-hd', rk) : null, tabs = id('rkyo-tabs'), body = id('rkyo-body');
      var rb = id('rk857TabRadio'), qel = id('rkyo-q');
      var cards = qa('#rkyo-body .rkyo-card');
      var c0 = cards[0];
      var br = body ? body.getBoundingClientRect() : null, cr = c0 ? c0.getBoundingClientRect() : null;
      var cimg = c0 ? q('img', c0) : null, imr = cimg ? cimg.getBoundingClientRect() : null;
      return {
        open: !!(rk && !rk.hidden), rkR: rectOf(rk), hdR: rectOf(hd),
        hdPadTop: hd ? getComputedStyle(hd).paddingTop : null, hdPadBottom: hd ? getComputedStyle(hd).paddingBottom : null, hdH: hd ? Math.round(hd.getBoundingClientRect().height) : null,
        tabsN: tabs ? qa('button', tabs).length : 0, tabsTx: tabs ? qa('button', tabs).map(function (b) { return txt(b); }) : [],
        tabsR: rectOf(tabs), tabsFill: tabs ? (function () { var bs = qa('button', tabs); if (!bs.length) return 0; var tr = tabs.getBoundingClientRect(); var sum = bs.reduce(function (a, b) { return a + b.getBoundingClientRect().width; }, 0); return Math.round(sum / (tr.width - 12) * 100) / 100; })() : 0,
        radioTab: rb ? { found: true, on: rb.classList.contains('on'), r: rectOf(rb) } : { found: false },
        radioClick: S.off.radioClick, radioQ: S.off.radioQ,
        enter: S.off.enter, searches: S.off.searches, lastSearchSrc: S.off.lastSearchSrc, scrollReset: S.off.scrollReset, bodyObs: S.off.bodyObs,
        enterKeyHint: qel ? qel.getAttribute('enterkeyhint') : null,
        fsTry: S.off.fsTry, fsLock: S.off.fsLock, fsLockErr: S.off.fsLockErr, fsLockMsg: S.off.fsLockMsg, fsAttr: H.getAttribute('data-rk857-fsorient') || '',
        scrollTop: body ? Math.round(body.scrollTop) : null, bodyTop: br ? Math.round(br.top) : null, firstCardTop: cr ? Math.round(cr.top) : null,
        firstImgTop: imr ? Math.round(imr.top) : null, firstCardClipped: !!(cr && br && cr.top < br.top - 0.5),
        bodyPadTop: body ? getComputedStyle(body).paddingTop : null,
        stageH: (function () { var s = q('#rkyo .rkyo-stage'); return s ? Math.round(s.getBoundingClientRect().height) : null; })(),
        rkRadius: rk ? getComputedStyle(rk).borderRadius : null, stageRadius: (function () { var s = q('#rkyo .rkyo-stage'); return s ? getComputedStyle(s).borderRadius : null; })()
      };
    },
    cctv: function () {
      var sh = id('cctv-sheet'), pan = id('rk857CctvFold'), btn = id('rk857CctvFoldBtn');
      var wrap = id('rk857CctvFoldWrap');
      var p1 = id('cctv-pane1');
      var order = p1 ? Array.prototype.slice.call(p1.children).map(function (c) { return c.id || String(c.className).split(' ')[0]; }) : [];
      var bnav = id('cctv-bnav');
      var btns = bnav ? qa('.cnvb', bnav) : [];
      var hit = btns.map(function (b) {
        var r = b.getBoundingClientRect(); var cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        var el = (cx > 0 && cy > 0) ? document.elementFromPoint(cx, cy) : null;
        return { id: b.id || 'back', ok: !!(el && (el === b || b.contains(el))) };
      });
      var homeLb = q('#cctv-bnav .cnvb.home .cnvb-lb');
      var tabs = id('cctv-tabs');
      var grid = id('cctvGrid');
      var gcards = grid ? qa('.tr-cctv-card', grid).filter(vis) : [];
      var c0 = gcards[0];
      var vid = c0 ? q('.tr-cctv-media > video', c0) : null;
      var status = id('cctv-state');
      return {
        overlayOpen: overlayOpen(), foldOpen: S.cctv.foldOpen, foldBuilt: S.cctv.foldBuilt, foldN: S.cctv.foldN,
        foldPanelHidden: pan ? pan.hidden : null, foldBtnR: rectOf(btn),
        pane1Order: order, moves: S.cctv.moves,
        tabsR: rectOf(tabs), panesR: rectOf(q('#cctv-sheet #cctv-panes')), pane1R: rectOf(p1),
        playerR: rectOf(id('cctv-player')), routeR: rectOf(id('rk815fRouteBar')), mapboxR: rectOf(id('cctv-mapbox')),
        mapR: rectOf(q('#cctv-mapbox .cctv-map')), toolsR: rectOf(id('rk815hTools')),
        hdParent: (id('cctv-hd782') || {}).parentNode ? id('cctv-hd782').parentNode.id : '', hdR: rectOf(id('cctv-hd782')),
        hdDisp: id('cctv-hd782') ? getComputedStyle(id('cctv-hd782')).display : null,
        searchDisp: (function () { var e = q('#cctv-sheet .cctv-search'); return e ? getComputedStyle(e).display : null; })(),
        bnavDisp: bnav ? getComputedStyle(bnav).display : null,
        foldWrapParent: (id('rk857CctvFoldWrap') || {}).parentNode ? id('rk857CctvFoldWrap').parentNode.id : '', foldH: (function(){ var w=id('rk857CctvFoldWrap'); return w?Math.round(w.getBoundingClientRect().height):null; })(),
        foldAttr: H.getAttribute('data-rk857-fold') || '',
        bnavR: rectOf(bnav), bnavPos: bnav ? getComputedStyle(bnav).position : null,
        navHits: hit, navHitAll: hit.length === 5 && hit.every(function (x) { return x.ok; }),
        homeLbR: rectOf(homeLb), vh: innerHeight,
        cbarShown: vis(id('rk814-cctvtools')), oldToolsShown: qa('#cctv-sheet #cctv-stage > .cctv-tools').filter(vis).length,
        badgesR: rectOf(q('#cctv-stage > .cctv-badges')), stageR: rectOf(id('cctv-stage')),
        badgesText: txt(q('#cctv-stage > .cctv-badges')),
        talkPanelPe: (function () { var tp = q('.rk827-talk-panel'); return tp ? getComputedStyle(tp).pointerEvents : null; })(),
        gridR: rectOf(grid), gridH: S.cctv.gridH, gridRowsCss: grid ? getComputedStyle(grid).gridTemplateRows : null,
        cardsR: gcards.slice(0, 6).map(rectOf),
        card0MediaR: c0 ? rectOf(q('.tr-cctv-media', c0)) : null, card0VideoR: c0 ? rectOf(vid) : null, card0CapR: c0 ? rectOf(q('.tr-cctv-cap', c0)) : null,
        videoFit: vid ? getComputedStyle(vid).objectFit : null,
        gridBottom: grid ? Math.round(grid.getBoundingClientRect().bottom) : null,
        viewR: rectOf(q('#talkRoot .tr-view-cctv'))
      };
    },
    pip: function () {
      var b = id('rk857PipBtn'), t = null; try { t = pipTarget(); } catch (e) {}
      return { shown: !!(b && !b.hidden && vis(b)), r: rectOf(b), kind: S.pip.kind, targetKind: t ? t.kind : '', clicks: S.pip.clicks, ok: S.pip.ok, fail: S.pip.fail, unsupported: S.pip.unsupported, lastMsg: S.pip.lastMsg, toasts: S.pip.toasts, toastShown: !!(id('rk857Toast') && !id('rk857Toast').hidden), radius: b ? getComputedStyle(b).borderRadius : null, bg: b ? getComputedStyle(b).backgroundColor : null, pe: b ? getComputedStyle(b).pointerEvents : null };
    }
  };
})();
