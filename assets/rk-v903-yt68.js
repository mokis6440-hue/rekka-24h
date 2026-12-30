/*! rk-v903-yt68.js — v903 68번 «유튜브 공식채널 임베드 차단(error 101/150) 안내 화면 정리»
   ──────────────────────────────────────────────────────────────────────────────
   사용자 캡처 (#227217) — 음반사(RIAK 등) 저작권으로 앱 안 iframe 재생이 막힌 영상일 때
     위 «YouTube에서 열기» 작은 버튼 · 노란 «유튜브 앱으로 열기» · «다시 시도» · 맨 아래 죽은 «▶ 재생»
     네 개가 겹치고 위가 텅 비어 있던 화면을 정리한다.
   → 막힌 영상이면 중복 버튼·죽은 [▶ 재생]·덮이는 안내 카드·검은 임베드 박스를 걷어 내고
     영상 영역 가운데에  «사유 1줄 + 큰 [유튜브 앱으로 열기] + [다시 시도 / 다음 곡]» 만 남긴다.
   · 차단 감지 3신호(기존 코드 그대로):
       ① .tr-yt-blocked (talk-mode onError 101/150 패널)  ② #rk860bYtFb (5초 미재생 폴백 카드)
       ③ window.__talk.ytBlocked[영상ID]
   · [다시 시도] → iframe 같은 주소 새로고침 + 3.5초 재연결(그동안 옛 폴백 숨김), 재생 신호 오면 해제
   · [다음 곡]   → 다음 재생 가능한 영상이 있으면 그 영상 재생(없으면 버튼 숨김)
   · 검증 API: window.__rk903yt = { version, state() }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk903yt && window.__rk903yt.version === '903yt68') return;
  var V = '903yt68';
  var H = document.documentElement;
  var RETRY_MS = 3500;

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }
  function enc(s) { return encodeURIComponent(String(s == null ? '' : s)); }

  var S = {
    ticks: 0, active: false, vid: '', next: -1, watch: '', since: 0, shown: 0,
    retryVid: '', retryUntil: 0, retries: 0, nexts: 0, playingVid: '', clears: 0, lastReason: ''
  };

  function ytViewOn() {
    try { var r = q('.tr-root'); return !!(r && r.getAttribute('data-view') === 'youtube'); } catch (e) { return false; }
  }
  function curVid() {
    var fr = id('ytFrame'); var v = fr ? fr.getAttribute('data-vid') : '';
    if (v) return String(v);
    try { var tb = window.__talkYtBlocked; if (tb && tb.id) return String(tb.id); } catch (e0) {}
    try { var st = window.__talk && window.__talk.ytState; var it = st && st.items && st.items[st.idx]; if (it && it.id) return String(it.id); } catch (e1) {}
    return '';
  }

  /* ── 패널 DOM ─────────────────────────────────────────────────────────── */
  function ensurePanel() {
    var wrap = id('ytPlayerWrap'); if (!wrap) return null;
    var p = id('rk903Ytb');
    if (!p) {
      p = document.createElement('div');
      p.id = 'rk903Ytb'; p.setAttribute('role', 'alert');
      p.setAttribute('aria-label', '앱 안에서 재생이 막힌 영상 — 유튜브 앱으로 열기');
      p.innerHTML = '<b class="rk903ytb-tx" id="rk903YtbTx">앱 안에서 재생이 막혔어요 · 유튜브 앱으로 열까요?</b>'
        + '<a class="rk903ytb-go" id="rk903YtbGo" target="_blank" rel="noopener">유튜브 앱으로 열기</a>'
        + '<div class="rk903ytb-row" id="rk903YtbRow">'
        + '<button type="button" class="rk903ytb-btn" id="rk903YtbRetry" aria-label="이 영상 다시 시도">다시 시도</button>'
        + '<button type="button" class="rk903ytb-btn rk903ytb-next" id="rk903YtbNext" aria-label="다음 곡 재생">다음 곡</button>'
        + '</div>';
      wrap.appendChild(p);
      S.built = (S.built || 0) + 1;
    }
    return p;
  }

  function calcNext(vid, talkBlocked) {
    try {
      var st = window.__talk && window.__talk.ytState; var items = (st && st.items) || []; if (!items.length) return -1;
      var tb = window.__talkYtBlocked || null;
      var blocked = (window.__talk && window.__talk.ytBlocked) || {};
      var cur = (typeof st.idx === 'number') ? st.idx : 0;
      if (talkBlocked && tb && typeof tb.next === 'number' && tb.next >= 0 && items[tb.next] && String(items[tb.next].id) !== String(vid) && !blocked[items[tb.next].id]) return tb.next;
      for (var k = 1; k < items.length; k++) {
        var i = (cur + k) % items.length;
        if (i === cur) continue;
        var it = items[i]; if (!it || !it.id) continue;
        if (String(it.id) === String(vid)) continue;
        if (blocked[it.id]) continue;
        return i;
      }
    } catch (e0) {}
    return -1;
  }

  function showBlocked(vid, talkBlocked, why) {
    var p = ensurePanel(); if (!p) return false;
    var tb = null; try { tb = window.__talkYtBlocked || null; } catch (e0) {}
    var watch = (talkBlocked && tb && tb.watch) ? String(tb.watch) : ('https://www.youtube.com/watch?v=' + enc(vid));
    var next = calcNext(vid, talkBlocked);
    var go = id('rk903YtbGo'); if (go) go.setAttribute('href', watch);
    var nx = id('rk903YtbNext');
    if (nx) { if (next >= 0) { nx.hidden = false; nx.setAttribute('data-ytnext', String(next)); } else { nx.hidden = true; nx.removeAttribute('data-ytnext'); } }
    H.removeAttribute('data-rk903-ytb-retry');
    H.setAttribute('data-rk903-ytb', '1');
    if (!S.active || S.vid !== vid) S.since = now();
    S.active = true; S.vid = vid; S.next = next; S.watch = watch; S.lastReason = why || '';
    if (S._lastShow !== vid + '|' + next) { S._lastShow = vid + '|' + next; S.shown++; }
    return true;
  }

  function clearAll() {
    if (H.hasAttribute('data-rk903-ytb')) { H.removeAttribute('data-rk903-ytb'); S.clears++; }
    if (H.hasAttribute('data-rk903-ytb-retry')) H.removeAttribute('data-rk903-ytb-retry');
    S.active = false; S.retryVid = ''; S.retryUntil = 0; S.next = -1; S.vid = ''; S.watch = ''; S._lastShow = '';
  }

  /* ── [다시 시도] · [다음 곡] ─────────────────────────────────────────── */
  function doRetry() {
    var vid = S.vid || curVid(); if (!vid) return false;
    try { if (window.__talk && window.__talk.ytBlocked) delete window.__talk.ytBlocked[vid]; } catch (e0) {}
    /* 옛 폴백 카드·차단 패널 제거 */
    var old = q('#ytPlayerWrap .tr-yt-blocked'); if (old && old.parentNode) old.parentNode.removeChild(old);
    var c = id('rk860bYtFb'); if (c && c.parentNode) c.parentNode.removeChild(c);
    H.removeAttribute('data-rk903-ytb');
    H.setAttribute('data-rk903-ytb-retry', '1');
    S.retryVid = vid; S.retryUntil = now() + RETRY_MS; S.retries++; S.active = false;
    var fr = id('ytFrame');
    if (fr) {
      try {
        fr.hidden = false;
        var src = fr.getAttribute('src') || '';
        fr.src = 'about:blank';
        setTimeout(function () { try { if (S.retryVid === vid && src) fr.src = src; } catch (e1) {} }, 60);
      } catch (e2) {}
    }
    return true;
  }
  function doNext() {
    var idx = (S.next >= 0) ? S.next : -1;
    if (idx < 0) return false;
    try { if (window.__talk && typeof window.__talk.playYoutube === 'function') { S.nexts++; window.__talk.playYoutube(idx); } } catch (e0) {}
    clearAll(); S.playingVid = '';
    return true;
  }

  /* ── 재생 신호(유튜브 플레이어 postMessage) ──────────────────────────── */
  try {
    window.addEventListener('message', function (e) {
      try {
        var d = e && e.data; if (!d) return;
        var trusted = !!(e.origin && e.origin.indexOf('youtube') >= 0);
        if (!trusted && !(typeof d === 'string' && d.indexOf('rkYtTest') >= 0)) return;
        if (typeof d === 'string') d = JSON.parse(d);
        if (!d || typeof d !== 'object') return;
        var st = null;
        if (d.event === 'onStateChange') st = d.info;
        else if (d.event === 'infoDelivery' && d.info && d.info.playerState != null) st = d.info.playerState;
        if (st != null && (Number(st) === 1 || Number(st) === 3)) {
          var v = d.vid ? String(d.vid) : curVid();
          if (v) { S.playingVid = v; clearAll(); }
        }
      } catch (e0) {}
    });
  } catch (eW) {}

  /* ── 클릭(캡처) — 패널 버튼이 다른 레이어에 먹히지 않게 ──────────────── */
  try {
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk903YtbRetry')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} doRetry(); return; }
      if (t.closest('#rk903YtbNext')) { try { e.preventDefault(); e.stopPropagation(); } catch (e1) {} doNext(); return; }
    }, true);
  } catch (eC) {}

  /* ── 지켜보기 ────────────────────────────────────────────────────────── */
  function tick() {
    S.ticks++;
    if (!ytViewOn()) { if (S.active || S.retryVid || H.hasAttribute('data-rk903-ytb')) clearAll(); return; }
    var vid = curVid();
    if (!vid) {
      var anyP = q('#ytPlayerWrap .tr-yt-blocked') || id('rk860bYtFb');
      if (!anyP && (S.active || H.hasAttribute('data-rk903-ytb'))) clearAll();
      return;
    }
    if (S.playingVid && S.playingVid !== vid) S.playingVid = '';
    if (S.playingVid === vid) { if (S.active || S.retryVid || H.hasAttribute('data-rk903-ytb') || H.hasAttribute('data-rk903-ytb-retry')) clearAll(); return; }

    if (S.retryVid) {
      if (S.retryVid !== vid) { S.retryVid = ''; S.retryUntil = 0; H.removeAttribute('data-rk903-ytb-retry'); }
      else if (now() < S.retryUntil) return;
      else {
        S.retryVid = ''; S.retryUntil = 0; H.removeAttribute('data-rk903-ytb-retry');
        /* 3.5초 안에 재생 신호가 없으면 여전히 막힌 영상 → 안내판 다시 표시 */
        if (S.playingVid !== vid) {
          try { if (window.__talk && window.__talk.ytBlocked) window.__talk.ytBlocked[vid] = true; } catch (e0) {}
          showBlocked(vid, false, 'retry-failed'); return;
        }
      }
    }

    var talkBlocked = !!q('#ytPlayerWrap .tr-yt-blocked');
    var fb860 = !!id('rk860bYtFb');
    var marked = false; try { marked = !!(window.__talk && window.__talk.ytBlocked && window.__talk.ytBlocked[vid]); } catch (e2) {}
    var hit = talkBlocked || fb860 || marked;
    if (!hit) { if (S.active || H.hasAttribute('data-rk903-ytb')) clearAll(); return; }
    var why = talkBlocked ? 'tr-yt-blocked' : (fb860 ? 'rk860bYtFb' : 'ytBlocked');
    showBlocked(vid, talkBlocked, why);
  }

  function init() {
    try { tick(); } catch (e0) {}
    try { setInterval(tick, 140); } catch (e1) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk903yt = {
    version: V,
    state: function () {
      var p = id('rk903Ytb'), go = id('rk903YtbGo'), nx = id('rk903YtbNext'), pv = q('#ytPlayerWrap .rk852-panefb'), pb = id('rk857PlayBtn'), fb = id('rk860bYtFb'), tb = q('#ytPlayerWrap .tr-yt-blocked');
      var vis = function (e) { try { if (!e) return false; var c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden') return false; var r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1; } catch (e0) { return false; } };
      return {
        version: V, ticks: S.ticks, active: !!S.active, attr: H.getAttribute('data-rk903-ytb') || '', retryAttr: H.getAttribute('data-rk903-ytb-retry') || '',
        vid: S.vid, next: S.next, watch: S.watch, shown: S.shown, retries: S.retries, nexts: S.nexts, clears: S.clears, reason: S.lastReason,
        panel: p ? { vis: vis(p), tx: clean((id('rk903YtbTx') || {}).textContent), href: go ? go.getAttribute('href') : '', nextHidden: !!(nx && nx.hidden), retryVis: vis(id('rk903YtbRetry')), nextVis: vis(nx) } : null,
        hidden: {
          panefb: pv ? !vis(pv) : null, playBtn: pb ? !vis(pb) : null, fb860: fb ? !vis(fb) : null, talkBlocked: tb ? !vis(tb) : null,
          frame: (function () { var f = id('ytFrame'); return f ? !vis(f) : null; })()
        }
      };
    }
  };
})();
