/* ══════════════════════════════════════════════════════════════════════════════
   rk-v856.js — v856 로컬 미리보기 보조 레이어 (커밋·푸시·배포 금지 · worker.js 무수정)
   외부 전송 API 0 — 어떤 서버로도 아무것도 보내지 않는다(순수 UI 보정만).
   v855(HEAD 6650996) 위에 덧붙여 A~I 항목만 얹는다.

   [A] 통화·대화 중 — 중앙 레키 → 왼쪽 말풍선 옆(54px) 실시간 모션 · 오로라 링/••• 점 버블 삭제
       · 상태 알약 좌하단 이동 · 보라 ㅇ → 미니 레키 썸네일 · 통화 시간 입력 박스 안 통합
       · «받아쓰는 중» 흰 글씨 · STT 2단계(2차 고속 기본 → 3차 정밀 승격 → 무음 시 2차 복귀)
   [B] 유튜브 반반 — 검은 창 복구(반반 패널 안 배치) · «안 열려/열어줘» → 영상창 열기 우선 · 검색 꼬리 제거
   [D] 도로 CCTV — 실시간(4+1) 우선 진입 · LIFO(고속도로/국도 → 실시간 → 홈) · 중복 지점 차단
       · 레이더만 투명 회전 · 검색 이중 placeholder 제거 · 6곳 타일 16:9 · 1탭 확대 · 단일 ‹ ›
   [E] 공개 라이브 전국관제 — 내 위치 레키 마커 아담 + 살아 움직이는 투명 레키 · 서울/경기 글씨 겹침 0
       · 카메라 N곳 ↔ CCTV N곳 숫자 일치
   [F] 밤하늘 — 실제 달력 달 위상 자동 변형 + 보름달 높고 밝게
   검증 API: window.__rk856.state() · call() · stt() · tail(t) · moonPhase(d) · cctv() · map() · yt() · dv() · cam()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk856) return;
  var V = '856';
  var H = document.documentElement;
  H.setAttribute('data-rk856', V);

  var S = {
    ticks: 0, log: {},
    stt: { tier: 2, lastActive: 0, demoteMs: 20000, fix: 0, demotes: 0, promotes: 0 },
    side: { on: false, rowId: '', n: 0, sx: 0, sy: 0, ml: 0 },
    call: { minN: 0, shown: 0 },
    pill: { shown: 0, n: 0 },
    yt: { tail: 0, last: '', reopen: 0, live: 0, bbN: 0, fitH: 0, fitN: 0 },
    cctv: { mode: '', lastView: '', enters: 0, liveOpened: 0, gridChosen: 0, dedupe: 0, dupDom: 0,
            tabs: 0, oneTap: 0, backLive: 0, reopenLive: 0, sumFix: 0, stateShown: 0, page1: 0, autoRetry: 0 },
    map: { mk: 0, vid: 0, labels: 0, zoom: 0 },
    moon: { phase: '', age: 0, applied: 0, set: 0 },
    dv: { moved: 0, tone: 0 },
    cam: { tabsHidden: 0 }
  };
  window.__rk856_log = S.log;
  function log(k, v) { try { S.log[k] = v; } catch (e) {} }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function txt(e) { return e ? String(e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function vis(e) { if (!e) return false; var r = e.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; var c = getComputedStyle(e); return c.display !== 'none' && c.visibility !== 'hidden' && Number(c.opacity) > 0.01; }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function viewNow() { return String(talkState().view || ''); }
  function setAttr(k, v) { try { if (v === null || v === undefined || v === '') { if (H.hasAttribute(k)) H.removeAttribute(k); } else if (H.getAttribute(k) !== v) H.setAttribute(k, v); } catch (e) {} }
  function rectOf(e) { if (!e) return null; var r = e.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), r: Math.round(r.right), b: Math.round(r.bottom) }; }
  function overlap(a, b) { return !!(a && b && a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b); }

  /* ══════════════════════════════════════════════════════════════════════════
     [A] 통화·대화 — 상태 알약 · 왼쪽 말풍선 옆 레키 · 입력 박스 안 통화 시간 · STT 2단계
     ══════════════════════════════════════════════════════════════════════════ */
  function sttLabel() { return S.stt.tier >= 3 ? '3차 정밀' : '2차 고속'; }

  function ensureStatus() {
    var el = id('rk856Status'); if (el) return el;
    el = document.createElement('div'); el.id = 'rk856Status'; el.hidden = true;
    el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); el.setAttribute('aria-label', '레키 상태');
    el.innerHTML = '<b id="rk856StTx">듣는 중…</b><span class="rk856-st-tier" id="rk856StTier">2차 고속</span>';
    (document.body || H).appendChild(el);
    return el;
  }

  function chatRoomNow() {
    var cp = id('chatPane'); if (!cp) return false;
    var c; try { c = getComputedStyle(cp); } catch (e) { return false; }
    if (c.display === 'none' || c.visibility === 'hidden') return false;
    var r = cp.getBoundingClientRect();
    return r.width > 150 && r.height > 260 && r.top <= 140 && r.bottom > innerHeight * 0.7;
  }

  function statusPillTick() {
    var R = window.__rk855; var el = ensureStatus(); if (!el) return;
    if (!R || !R.stage) { if (!el.hidden) el.hidden = true; return; }
    var sg = R.stage();
    var barOn = H.getAttribute('data-rk855-bar') === '1';
    var active = !!sg && sg.st && sg.st !== 'idle';
    var show = !!(barOn && active);
    var ib = id('inputBar');
    if (ib) { var pb = Math.max(8, Math.round(innerHeight - ib.getBoundingClientRect().top + 10)); if (el._pb !== pb) { el._pb = pb; el.style.setProperty('--rk856-pb', pb + 'px'); } }
    if (el.hidden === show) el.hidden = !show;
    if (show) {
      var tx = id('rk856StTx'); var s = String(sg.stTx || '');
      if (tx && tx.textContent !== s) tx.textContent = s;
      var tt = id('rk856StTier'); var lb = sttLabel();
      if (tt && tt.textContent !== lb) tt.textContent = lb;
      if (!S.pill.shown) S.pill.n++;
      S.pill.shown = 1; S.pill.tx = s; S.pill.tier = lb;
    } else { S.pill.shown = 0; }
    setAttr('data-rk856-tier', String(S.stt.tier));
  }

  function clearSide() {
    if (!S.side.on) return;
    S.side.on = false; setAttr('data-rk856-side', '');
    qa('#bubbles > .tr-msg.ai.rk856-anchor').forEach(function (r) { r.classList.remove('rk856-anchor'); r.style.removeProperty('--rk856-bubml'); r._rk856ml = -1; });
    if (K.anchorRow) { K.anchorRow.classList.remove('rk856-anchor'); K.anchorRow.style.removeProperty('--rk856-bubml'); K.anchorRow._rk856ml = -1; K.anchorRow = null; }
  }

  var K = { anchorRow: null };

  function sideTick() {
    var R = window.__rk855; if (!R || !R.stage) return;
    var sg = R.stage();
    if (!sg || sg.stageHidden) { clearSide(); return; }
    /* 앵커: 화면에 보이는 마지막 말풍선(레키 답변 · 받아쓰는 중 · 내 말풍선) */
    var rows = qa('#bubbles > .tr-msg').filter(function (r) {
      if (r.classList.contains('rk848-photo')) return false;
      var b = r.getBoundingClientRect(); return b.height > 8 && b.width > 0 && !!q(':scope > .tr-bub', r);
    });
    var row = rows.length ? rows[rows.length - 1] : null;
    var rowIsAi = !!(row && row.classList.contains('ai'));
    var ib = id('inputBar'); var ibTop = ib ? ib.getBoundingClientRect().top : innerHeight - 70;
    var sx = 4, sy = 0;
    if (row && rowIsAi) {
      if (K.anchorRow !== row) {
        if (K.anchorRow) { K.anchorRow.classList.remove('rk856-anchor'); K.anchorRow.style.removeProperty('--rk856-bubml'); K.anchorRow._rk856ml = -1; }
        K.anchorRow = row; row._rk856ml = -1;
      }
      if (!row.classList.contains('rk856-anchor')) { row.classList.add('rk856-anchor'); row._rk856ml = -1; }
      /* 말풍선 글자 왼쪽이 레키(54px) 오른쪽(≈62px)을 비키게 */
      var bub = q(':scope > .tr-bub', row);
      var ml = row._rk856ml;
      if (bub) {
        if (ml == null || ml < 0) { row.style.setProperty('--rk856-bubml', '0px'); var l0 = bub.getBoundingClientRect().left; ml = Math.max(0, Math.round(62 - l0)); row.style.setProperty('--rk856-bubml', ml + 'px'); row._rk856ml = ml; }
      } else { ml = 0; }
      var br = (bub || row).getBoundingClientRect();
      var rr = row.getBoundingClientRect();
      sy = Math.round(((br.height > 8 ? br.top + br.height / 2 : rr.top + rr.height / 2)) - 27);
      sy = Math.max(46, Math.min(sy, Math.round(ibTop - 60)));
      S.side.ml = ml || 0;
    } else if (row) {
      /* 내 말풍선(받아쓰는 중 등) — 오른쪽 말풍선에 다을 높이만 맞추고 왼쪽 자리는 그대로(오버레이 글자 없음) */
      if (K.anchorRow) { K.anchorRow.classList.remove('rk856-anchor'); K.anchorRow.style.removeProperty('--rk856-bubml'); K.anchorRow._rk856ml = -1; K.anchorRow = null; }
      var bubU = q(':scope > .tr-bub', row); var brU = bubU.getBoundingClientRect();
      sy = Math.round((brU.top + brU.height / 2) - 27);
      sy = Math.max(46, Math.min(sy, Math.round(ibTop - 60)));
      S.side.ml = 0;
    } else {
      if (K.anchorRow) { K.anchorRow.classList.remove('rk856-anchor'); K.anchorRow.style.removeProperty('--rk856-bubml'); K.anchorRow = null; }
      sx = 10; sy = Math.max(60, Math.round(ibTop - 46 - 60));
    }
    if (!S.side.on) { S.side.n++; S.side.on = true; setAttr('data-rk856-side', '1'); }
    if (S.side.sx !== sx) { S.side.sx = sx; H.style.setProperty('--rk856-sx', sx + 'px'); }
    if (S.side.sy !== sy) { S.side.sy = sy; H.style.setProperty('--rk856-sy', sy + 'px'); }
    S.side.rowId = row ? (row.getAttribute('data-id') || (rowIsAi ? 'ai' : 'user')) : '';
    S.side.anchorKind = row ? (rowIsAi ? 'ai' : 'user') : '';
    S.side.anchorTop = row ? Math.round(row.getBoundingClientRect().top) : -1;
    S.side.anchorBub = row && q(':scope > .tr-bub', row) ? rectOf(q(':scope > .tr-bub', row)) : null;
  }

  /* 통화 시간 → 하단 1줄 입력 박스 안쪽 (파형 바일 때는 파형 바의 0:02 그대로) */
  function ensureCallMin() {
    var ib = id('inputBar'); if (!ib) return null;
    var top = q('.tr-bar-top', ib) || ib;
    var el = id('rk856CallMin');
    if (!el) {
      el = document.createElement('span'); el.id = 'rk856CallMin'; el.hidden = true; el.setAttribute('aria-label', '통화 시간');
      el.textContent = '0:00';
      var mic = q('#rk816sVoiceBtn', top) || q('#sendBtn', top);
      if (mic && mic.parentNode === top) top.insertBefore(el, mic); else top.appendChild(el);
      S.call.minN++;
    }
    return el;
  }
  function callMinTick() {
    var el = ensureCallMin(); if (!el) return;
    var call = H.getAttribute('data-rk848-call') === '1';
    var barOn = H.getAttribute('data-rk855-bar') === '1';
    var wave = id('rk855Wave'); var waveShown = !!(wave && !wave.hidden && wave.getBoundingClientRect().height > 10);
    var show = !!(call && barOn && !waveShown);
    if (el.hidden === show) el.hidden = !show;
    if (show) {
      var tm = id('rk848Timer'); var s = tm ? txt(tm) : '';
      if (!s) s = (window.__rk855 && window.__rk855.call) ? (window.__rk855.call().timerTx || '0:00') : '0:00';
      if (el.textContent !== s) el.textContent = s;
      S.call.shown = 1; S.call.txt = s;
    } else { S.call.shown = 0; }
  }

  function sttTick() {
    var R = window.__rk855; if (!R || !R.stt) return;
    var st = R.stt();
    var tier = Number(st.tier) || 1;
    var t = talkState();
    var active = !!(t.rec || t.speaking || t.thinking || t.busy);
    if (active) S.stt.lastActive = now();
    if (tier < 2) { try { R.sttSet(2); } catch (e) {} S.stt.fix++; tier = 2; }
    else if (tier >= 3 && S.stt.lastActive && (now() - S.stt.lastActive) > S.stt.demoteMs) {
      try { R.sttSet(2); S.stt.demotes++; log('SttDemote2', { at: now() }); } catch (e1) {}
      tier = 2;
    }
    if (tier !== S.stt.tier) { if (tier > S.stt.tier) S.stt.promotes++; S.stt.tier = tier; log('SttTier', { tier: tier, at: now() }); }
  }

  /* 「받아쓰는 중」 오른쪽 파란 말풍선 — 말 모드에서 확실히 보이게(숨김 규칙 무력화) + 흰 글씨 */
  function utypeTick() {
    var ut = q('#bubbles .tr-msg.user.pending.tr-utype');
    if (!ut) return;
    if (ut.style.getPropertyValue('display') !== 'flex') ut.style.setProperty('display', 'flex', 'important');
    S.call.utype = true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [B] 유튜브 — 반분 레이아웃 · «안 열려/열어줘» → 영상창 열기 · 명령 꼬리 제거
     ══════════════════════════════════════════════════════════════════════════ */
  var YT_TAIL2 = /\s*(?:노래|음악|곡)\s*(?:좀|한\s*번|한번|다시|제발)?\s*(?:들어\s*줘|들려\s*줘|틀어\s*줘\s*봐|틀어\s*줘|틀어\s*달라고|틀어\s*달라|틀어\s*봐|틀어|보여\s*줘\s*봐|보여\s*줘|재생\s*해\s*줘|재생\s*해|재생|들어|들려)\s*[.!?~…]*\s*$/;
  function ytTail2(text) {
    var s = String(text == null ? '' : text);
    if (!/(유튜브|유투브|youtube)/i.test(s)) return s;
    var out = s;
    for (var i = 0; i < 3; i++) {
      if (!YT_TAIL2.test(out)) break;
      var n = out.replace(YT_TAIL2, ' 틀어줘').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
      if (n === out) break;
      out = n;
    }
    return out;
  }

  var RE_NOTOPEN = /안\s*(?:열려|열렸|열|보여|보이|나와|나오|떠|뜨|켜|재생)|열려\s*있지\s*않|열어\s*줘야지|열어\s*줘야|열어\s*줘/;
  function screenNotOpenCmd(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim(); if (!s) return false;
    if (!RE_NOTOPEN.test(s)) return false;
    /* 다른 앱 명령(유튜브 검색 등)이면 양보: «유튜브에서 이선희 노래 틀어줘» 는 정상 검색 */
    var hasScreenWord = /(화면|영상|유튜브|유투브|youtube|창|플레이어|티비|tv)/i.test(s);
    var negative = /(안\s*(?:열려|열렸|열|보여|보이|나와|나오|떠|뜨|켜)|열려\s*있지\s*않)/.test(s);
    if (!hasScreenWord) return false;
    if (negative) return true;
    /* «화면 열어줘야지» · «네가 열어줘» 처럼 유튜브 단어 없이 화면/영상 + 열어줘 조합 */
    if (!/(유튜브|유투브|youtube)/i.test(s) && /(화면|영상|창|플레이어|tv|티비)/i.test(s) && /(열어\s*줘|열어\s*주|틀어\s*줘|켜\s*줘|열어\s*줘야지)/.test(s)) return true;
    return false;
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

  function actOpenVideo(text) {
    var T = window.__talk; if (!T) return;
    try { if (T.openView) T.openView('youtube'); } catch (e0) {}
    try { if (window.__rk848 && window.__rk848.ytMode && window.__rk848.ytMode() === '' && window.__rk848.setYtMode) window.__rk848.setYtMode('banban'); } catch (e1) {}
    S.yt.reopen++;
    log('YtReopen', { n: S.yt.reopen, at: now() });
    /* 열린 뒤 반반 뷰가 화면에 붙었는지 다음 틱에서 재확인 */
    setTimeout(function () { try { ytBanbanFix(); } catch (e2) {} }, 120);
    setTimeout(function () { try { ytBanbanFix(); } catch (e3) {} }, 420);
    replyBoth(text, '네! 유튜브 화면 다시 열었어요. 위 영상 칸이 보이지 않으면 잠깐 뒤 자동으로 다시 붙여 드려요.');
  }

  function ytBanbanFix() {
    var mode = H.getAttribute('data-rk848-yt') || '';
    var view = viewNow();
    if (view !== 'youtube' || !(mode === 'banban' || mode === 'chat')) return;
    var root = id('talkRoot'); if (!root) return;
    var app = q('.tr-app', root) || id('appPane');
    var views = q('.tr-app-views', root);
    var v = q('.tr-app-views > .tr-view-youtube.is-on', root) || q('.tr-view-youtube.is-on', root);
    if (!v || !views) return;
    /* 뷰가 fixed 로 화면 전체(915px)를 탈출하지 않게 반분 패널 높이에 고정 */
    if (v.style.getPropertyValue('position') !== 'absolute') { v.style.setProperty('position', 'absolute', 'important'); S.yt.bbN++; }
    if (v.style.getPropertyValue('height') !== '100%') { v.style.setProperty('height', '100%', 'important'); }
    if (v.style.getPropertyValue('top') !== '0px') { v.style.setProperty('top', '0px', 'important'); }
    if (v.style.getPropertyValue('z-index') !== '4') { v.style.setProperty('z-index', '4', 'important'); }
    var vr = views.getBoundingClientRect();
    var vrect = v.getBoundingClientRect();
    S.yt.paneH = Math.round(vr.height); S.yt.viewH = Math.round(vrect.height);
    /* 안 쓰는 2·3번 플레이어(검은 about:blank iframe)가 영상 위를 덮지 않게 숨김 — «반반 위 검은 창» 원인 제거 */
    ['ytFrame2', 'ytFrame3'].forEach(function (fid) {
      var fx = id(fid); if (!fx) return;
      var used = !!(fx.getAttribute('data-vid') && !fx.hidden);
      var want = used ? '' : 'none';
      if (fx.style.getPropertyValue('display') !== want) {
        if (used) fx.style.removeProperty('display'); else fx.style.setProperty('display', 'none', 'important');
        if (!used) S.yt.bbN++;
      }
    });
    var fr = id('ytFrame'); var wrap = id('ytPlayerWrap');
    if (fr && wrap) {
      var fbs = qa('.rk852-panefb', wrap);
      var anyFb = fbs.some(function (f) { return f.hidden === false && f.getAttribute('data-phase') !== 'hidden' && f.getAttribute('data-phase') !== 'alive'; });
      var live = !anyFb && fr.getAttribute('data-vid') && !fr.hidden;
      if (live && !wrap.classList.contains('rk856-yt-live')) { wrap.classList.add('rk856-yt-live'); S.yt.live++; }
      else if (!live && wrap.classList.contains('rk856-yt-live')) wrap.classList.remove('rk856-yt-live');
      S.yt.phase = fbs.map(function (f) { return (f.getAttribute('data-phase') || '') + (f.hidden ? ':h' : ':v'); }).join(',');
    }
  }

  /* [B2] #185723 유튜브 «반반» — 패널 높이를 16:9 영상 높이(width*9/16) + 상단 1줄 컨트롤 바에 딱 맞춤
     → 위·아래 검은 레터박스 여백 0 · 줄인 만큼 아래 대화방(#chatPane)이 위로 올라와 넓어짐 */
  function ytBanbanFit() {
    var want = 0, fitW = 0, vidH = 0;
    if (H.getAttribute('data-rk848-yt') === 'banban' && viewNow() === 'youtube') {
      var root = id('talkRoot');
      var views = root ? q('.tr-app-views', root) : null;
      var v = root ? q('.tr-app-views > .tr-view-youtube.is-on', root) : null;
      var headEl = v ? q('.tr-view-head', v) : null;
      var vr = views ? views.getBoundingClientRect() : null;
      if (root && views && v && headEl && vr && vr.width >= 80 && vr.height >= 80) {
        var bar = id('trAppbar');
        var barH = (bar && vis(bar)) ? Math.round(bar.getBoundingClientRect().height) : 0;
        var headH = Math.round(headEl.getBoundingClientRect().height);
        var W = Math.round(vr.width);
        vidH = Math.round((W * 9 / 16) * 100) / 100;      /* 412 → 231.75 */
        var cap = Math.round(innerHeight * 0.5);              /* 기존 반반 = 50dvh 상한 */
        var full = Math.round((barH + headH + vidH) * 100) / 100;   /* 상단 바 + 1줄 헤더 + 16:9 영상 */
        /* 가로가 더 넓어 영상이 세로를 꽉 채우는 화면(영상 높이 + 바 > 50dvh)은 기존 50dvh 유지 */
        if (full > 80 && full < cap) { want = full; fitW = W; }
      }
    }
    if (S.yt.fitH === want) return;
    S.yt.fitH = want;
    if (want > 0) {
      H.style.setProperty('--rk856-yt-h', want + 'px');
      if (!H.hasAttribute('data-rk856-ytfit')) H.setAttribute('data-rk856-ytfit', '1');
      S.yt.fitN++; S.yt.fitW = fitW; S.yt.fitVideoH = vidH;
      log('YtFit', { h: want, n: S.yt.fitN, at: now() });
    } else {
      if (H.hasAttribute('data-rk856-ytfit')) H.removeAttribute('data-rk856-ytfit');
      H.style.removeProperty('--rk856-yt-h');
    }
  }

  function wrapHandle() {
    var T = window.__talk; if (!T || typeof T.handleUserText !== 'function' || T.handleUserText.__rk856) return false;
    var orig = T.handleUserText;
    var w = function (text, opts) {
      var t0 = String(text == null ? '' : text);
      var t1 = ytTail2(t0);
      if (t1 !== t0) { S.yt.tail++; S.yt.last = t1; log('YtTail2', { from: t0.slice(0, 70), to: t1.slice(0, 70), n: S.yt.tail, at: now() }); }
      try { if (screenNotOpenCmd(t1)) { actOpenVideo(t1); return; } } catch (eS) { log('ErrYtOpen', String(eS)); }
      return orig.call(this, t1, opts);
    };
    w.__rk854 = 1; w.__rk855 = 1; w.__rk856 = 1;
    try { T.handleUserText = w; log('HookHandle', { at: now() }); return true; } catch (e) { return false; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [D] 도로 CCTV — 실시간(4+1) 우선 진입 · LIFO · 중복 차단 · 숫자/겹침 정리
     ══════════════════════════════════════════════════════════════════════════ */
  function overlayOpen() { var sh = id('cctv-sheet'); return !!(sh && !sh.hidden); }
  function inCctvView() { return viewNow() === 'cctv'; }

  function onEnterCctv() {
    S.cctv.enters++; S.cctv.entryLive = 1; S.cctv.reopened = 0;
    log('CctvEnter', { n: S.cctv.enters, at: now() });
    if (!overlayOpen() && typeof window.rkCctvOpen === 'function') {
      try { window.rkCctvOpen({}); S.cctv.liveOpened++; S.cctv.mode = 'live'; log('CctvLiveOpen', { n: S.cctv.liveOpened, at: now() }); } catch (e) {}
    }
  }
  function onLeaveCctv() {
    if (overlayOpen() && typeof window.rkCctvClose === 'function') { try { window.rkCctvClose(); } catch (e) {} }
    try { if (window.rkHistWithdraw) window.rkHistWithdraw('cctv-sheet'); } catch (e0) {}
    try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk856-live'); } catch (e1) {}
    S.cctv.mode = ''; S.cctv.gridPushed = 0;
  }

  function reopenLive() {
    S.cctv.reopenLive++;
    try { window.rkCctvOpen({}); } catch (e) {}
    S.cctv.mode = 'live';
    log('CctvReopenLive', { n: S.cctv.reopenLive, at: now() });
  }

  function onGridTabChosen() {
    if (!inCctvView() || overlayOpen()) return;
    S.cctv.gridChosen++; S.cctv.mode = 'grid';
    if (!S.cctv.gridPushed) {
      S.cctv.gridPushed = 1;
      try { if (window.rkHistPushFn) window.rkHistPushFn('rk856-live', reopenLive); } catch (e) {}
    }
    log('CctvGrid', { n: S.cctv.gridChosen, at: now() });
  }

  function afterPop() {
    var view = viewNow(), ov = overlayOpen(), prev = S.cctv.prePopMode || S.cctv.mode;
    S.cctv.prePopMode = '';
    if (S.cctv.popGuard) return;
    if (view === 'cctv') {
      if (prev === 'live' && !ov && !S.cctv.tabPending) {
        /* 실시간에서 뒤로가기 → 홈/대화방으로 (실시간 → 홈) */
        S.cctv.backLive++; S.cctv.popGuard = 1;
        log('CctvBackHome', { n: S.cctv.backLive, at: now() });
        try { window.__talk.goBackView(); } catch (e) {}
        setTimeout(function () { S.cctv.popGuard = 0; }, 500);
      } else if (ov) { S.cctv.mode = 'live'; }
      else { S.cctv.mode = 'grid'; }
    } else {
      if (ov) { try { window.rkCctvClose && window.rkCctvClose(); } catch (e1) {} try { window.rkHistWithdraw && window.rkHistWithdraw('cctv-sheet'); } catch (e2) {} }
      try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk856-live'); } catch (e3) {}
      S.cctv.mode = ''; S.cctv.gridPushed = 0;
    }
  }

  function cctvTick() {
    var view = viewNow();
    if (view === 'cctv') {
      if (S.cctv.lastView !== 'cctv') onEnterCctv();
      else {
        var ov = overlayOpen();
        if (ov && S.cctv.mode !== 'live') S.cctv.mode = 'live';
        if (!ov && S.cctv.mode === 'live') S.cctv.mode = 'grid';
      }
      if (overlayOpen()) cctvLiveClean();
      cctvGridClean();
    } else if (S.cctv.lastView === 'cctv') {
      onLeaveCctv();
    }
    S.cctv.lastView = view;
  }

  function cctvLiveClean() {
    /* ① 레이더 언마스크 — 폴백 안내 박스/레키 핀은 CSS 로 숨김, 상태 오버레이는 살려 레이더만 보이게 */
    var st = id('cctv-state'); var stage = id('cctv-stage');
    if (st && stage && stage.classList.contains('rk816k-conn') && st.hidden) { st.hidden = false; S.cctv.stateShown++; }
    /* ② 중복 지점 차단 — 같은 이름의 CCTV 는 목록에서 1번만 */
    var C = window.rkCctv;
    if (C && C.items && C.items.length > 1) {
      var seen = {}, out = [], dup = 0;
      for (var i = 0; i < C.items.length; i++) {
        var it = C.items[i]; var k = String((it && it.name) || '').replace(/\s+/g, '');
        if (k) { if (seen[k]) { dup++; continue; } seen[k] = 1; }
        out.push(it);
      }
      if (dup) { C.items = out; S.cctv.dedupe += dup; log('CctvDedupe', { dup: dup, left: out.length, at: now() }); }
    }
    /* ③ 타일 DOM 중복(같은 지점 두 칸) 차단 */
    var seen2 = {};
    qa('#cctv-room .rkc-rt').forEach(function (t) {
      var nm = txt(q('.rkc-rt-nm', t));
      var dupT = false;
      /* v860(#188529 ②) — 로딩 중 빈 타일 이름 «—» 가 서로 같다고 중복으로 숨기면 1칸만 남고 흰 여백이 생긴다 → 플레이스홀더는 중복 판정 제외 */
      if (nm === '—' || nm === '-' || nm === 'CCTV' || nm === '…' || nm === '') nm = '';
      if (nm) { if (seen2[nm]) dupT = true; else seen2[nm] = 1; }
      if (dupT && !t.classList.contains('rk856-dup')) { t.classList.add('rk856-dup'); S.cctv.dupDom++; }
      else if (!dupT && t.classList.contains('rk856-dup')) t.classList.remove('rk856-dup');
    });
    /* ④ 숫자 일치 — 위 «CCTV N곳» ↔ 아래 표시 «카메라 N곳» 같은 소스 */
    var sum = id('rk815hSum'), camN = id('cctv-cam-n');
    if (sum && camN) {
      var m = txt(sum).match(/CCTV\s*(\d+)\s*곳/);
      var n = m ? m[1] : '';
      if (n && txt(camN) !== n) { camN.textContent = n; S.cctv.sumFix++; log('CctvSumFix', { n: n, was: txt(camN), at: now() }); }
    }
  }

  function cctvGridClean() {
    /* 6곳(2×3) — 1 / 1 이면 ‹ › 숨김 */
    var pg = id('rk854CctvPage');
    if (pg) setAttr('data-rk856-cctvpg', txt(pg) === '1 / 1' ? '1' : '');
    /* 목록이 비었으면 잠시 뒤 자동 재시도 */
    var grid = id('cctvGrid'); if (!grid) return;
    var cards = qa('.tr-cctv-card', grid).filter(function (c) { var r = c.getBoundingClientRect(); return r.width > 0; });
    if (!cards.length) {
      var t = now();
      if (!S.cctv.emptyAt) S.cctv.emptyAt = t;
      if (t - S.cctv.emptyAt > 6000) { S.cctv.emptyAt = t; S.cctv.autoRetry++; try { var rf = id('cctvRefresh'); if (rf) rf.click(); } catch (e) {} }
    } else S.cctv.emptyAt = 0;
    /* 1탭 확대 — 앱(rk-v847 window 캡처)이 1탭에 붙이는 «활성 바» 를 잡아 즉시 100% 확대로 바꾼다 */
    S.cctv.gridCards = cards.length;
    var act = q('#cctvGrid .tr-cctv-card.rk847-active');
    var fsNow = id('rk826Fs');
    if (act && !S.cctv.hold && !(fsNow && !fsNow.hidden) && !act.closest('#rk826FsTop')) {
      var idx = Number(act.getAttribute('data-idx')) || 0;
      act.classList.remove('rk847-active');
      var ok = false;
      try { ok = !!(window.__rk826 && window.__rk826.openTile && window.__rk826.openTile(idx)); } catch (e0) {}
      if (ok) { S.cctv.oneTap++; log('OneTapFs', { idx: idx, n: S.cctv.oneTap, at: now() }); }
    }
    S.cctv.gridActive = 0;
  }

  /* 6곳 타일 «한 번 터치 → 100% 확대» (활성 바 단계 건너뛰기) */
  function onGridCardClick(e) {
    if (!inCctvView()) return;
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('.rk847-act') || t.closest('button[data-rk847-act]')) return;   /* 녹화·캡처·저장 버튼은 그대로 */
    var card = t.closest('#cctvGrid .tr-cctv-card'); if (!card) return;
    if (card.closest('#rk826FsTop') || card.closest('#rk826Fs')) return;
    var fsOpen = id('rk826Fs'); if (fsOpen && !fsOpen.hidden) return;
    /* rk-v826 가 먼저 열었으면 여기까지 안 온다(캡처 단계 stopPropagation) */
    var idx = Number(card.getAttribute('data-idx'));
    var ok = false;
    try { ok = !!(window.__rk826 && window.__rk826.openTile && window.__rk826.openTile(isFinite(idx) ? idx : 0)); } catch (e0) {}
    if (ok) { S.cctv.oneTap++; try { e.preventDefault(); e.stopPropagation(); } catch (e1) {} log('OneTapFs', { idx: idx, n: S.cctv.oneTap, at: now() }); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [E] 공개 라이브 전국관제 — 내 위치 레키 마커 아담 + 살아 움직이는 투명 레키 · 서울/경기 글씨
     ══════════════════════════════════════════════════════════════════════════ */
  function pubOpen() { try { return !!(window.RK_PUB && window.RK_PUB.state && window.RK_PUB.state().open); } catch (e) { return false; } }

  function pubTick() {
    if (!pubOpen()) return;
    var root = id('rkpb-root'); if (!root) return;
    var pins = qa('.rkpb-mepin.rkh3-mepin', root);
    pins.forEach(function (pin) {
      if (!pin.__rk856vid) {
        var img = q('img', pin);
        /* v905(#229062) — 지도 핀이 «렛츠고 레키» 빨간 지도 핀(정지 컷아웃)이면 옛 파란 트럭 알파 영상 오버레이를 얹지 않는다
           v909 (#234580 «모든지도 레키삭제») — 기본 지도 핀(rk-v909-pin.svg)으로 바뀌어도 레키 영상 오버레이 0 */
        var _psrc = img ? (img.getAttribute('src') || '') : '';
        if (img && (_psrc.indexOf('rekki_map_pin_red') >= 0 || _psrc.indexOf('rk-v909-pin.svg') >= 0)) { pin.__rk856vid = 1; return; }
        if (img && !q('video.rk856-mkvid', pin)) {
          var v = document.createElement('video');
          v.className = 'rk856-mkvid'; v.muted = true; v.playsInline = true; v.loop = true; v.autoplay = true; v.preload = 'auto';
          v.setAttribute('aria-hidden', 'true');
          v.src = 'assets/rekki-mascot/01_wave_greet.webm';
          pin.appendChild(v);
          try { var pp = v.play(); if (pp && pp.catch) pp.catch(function () {}); } catch (e0) {}
          S.map.vid++;
        }
        pin.__rk856vid = 1; S.map.mk++;
      }
      var vv = q('video.rk856-mkvid', pin);
      if (vv && vv.paused) { try { var pr = vv.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e1) {} }
    });
    /* 확대 정도에 따른 마커 스케일 — 멀리 축소하면 더 아담하게 */
    try {
      var z = window.RK_PUB.state().zoom || 0;
      if (z !== S.map.zoom) {
        S.map.zoom = z;
        var sc = z <= 7 ? 0.72 : (z <= 9 ? 0.84 : (z <= 11 ? 0.94 : 1));
        pins.forEach(function (pin) { pin.style.setProperty('--rk856-mk', String(sc)); });
      }
    } catch (e2) {}

    /* 시·도 글씨(서울↔경기 등) 겹침 0 — 측정 후 겹친 라벨을 위로 비킨다 */
    var labs = qa('.rkpb-ab', root).filter(function (l) { var r = l.getBoundingClientRect(); return r.width > 0 && r.height > 0; });
    if (labs.length >= 2) {
      var svg = labs[0].ownerSVGElement;
      var vb = svg && svg.viewBox && svg.viewBox.baseVal ? svg.viewBox.baseVal : null;
      var sr = svg ? svg.getBoundingClientRect() : null;
      var k = (vb && vb.width && sr && sr.width) ? (sr.width / vb.width) : 1;
      var moved = 0;
      var placed = [];
      labs.sort(function (a, b) { return (parseInt(a.getAttribute('data-rk856-pri') || '0', 10) - parseInt(b.getAttribute('data-rk856-pri') || '0', 10)); });
      labs.forEach(function (l) {
        l.removeAttribute('transform');
        var r = l.getBoundingClientRect(); var bx = { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height };
        var hit = placed.some(function (p) { return overlap(bx, p); });
        if (!hit) { placed.push(bx); return; }
        /* 위로 한 줄(라벨 높이+2px) 비키기 · 그래도 겹치면 아래로 */
        var dyUp = -(Math.round(bx.h) + 3) / k;
        l.setAttribute('transform', 'translate(0,' + dyUp.toFixed(2) + ')');
        moved++;
        var r2 = l.getBoundingClientRect(); placed.push({ l: r2.left, t: r2.top, r: r2.right, b: r2.bottom, w: r2.width, h: r2.height });
      });
      S.map.labels = moved;
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [F] 밤하늘 — 실제 달력 달 위상 자동 변형 + 몽글몽글 구름
     ══════════════════════════════════════════════════════════════════════════ */
  var SYNODIC = 29.530588853;
  var NEW_REF = Date.UTC(2000, 0, 6, 18, 14, 0);   /* 2000-01-06 18:14 UTC 기준 삭 */
  function moonAge(date) {
    var t = date instanceof Date ? date.getTime() : (typeof date === 'number' ? date : Date.parse(String(date)));
    if (!isFinite(t)) t = Date.now();
    var d = (t - NEW_REF) / 86400000;
    var age = d - Math.floor(d / SYNODIC) * SYNODIC;
    if (age < 0) age += SYNODIC;
    return age;
  }
  function moonPhaseOf(date) {
    var age = moonAge(date);
    var phase, name;
    if (age < 1.0 || age >= 28.5) { phase = 'new'; name = '삭'; }
    else if (age < 5.5) { phase = 'waxing-crescent'; name = '초승달'; }
    else if (age < 9.5) { phase = 'first-quarter'; name = '상현 반달'; }
    else if (age < 19.3) { phase = 'full'; name = '보름달'; }
    else if (age < 24.5) { phase = 'last-quarter'; name = '하현 반달'; }
    else { phase = 'waning-crescent'; name = '그믐달'; }
    return { age: Math.round(age * 100) / 100, phase: phase, name: name, full: phase === 'full' };
  }
  function moonTick() {
    var sky = id('rk849Sky'); if (!sky) return;
    var ph = moonPhaseOf(new Date());
    if (ph.phase !== S.moon.phase) {
      S.moon.phase = ph.phase; S.moon.age = ph.age; S.moon.applied++;
      sky.setAttribute('data-rk856-moon', ph.phase);
      sky.setAttribute('data-rk856-moon-age', String(ph.age));
      log('Moon', { phase: ph.phase, age: ph.age, at: now() });
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [H] 내 위치 전송 접수 시트 — 출동 증상 1탭 맨 위 → 연락처 + 차종/번호판 연속
     ══════════════════════════════════════════════════════════════════════════ */
  function dvSheetTick() {
    var sh = id('dvSheet'); if (!sh || sh.hidden) return;
    var sub = id('dvSubRekka'); if (!sub || sub.hidden) return;
    var chips = id('dvSymChips'); if (!chips) return;
    var chipBox = chips.closest('.dv-fld'); if (!chipBox) return;
    var phone = id('dvRekkaPhone'); var phoneBox = phone ? phone.closest('.dv-fld') : null;
    var car = id('dvRekkaCar') || id('dvCarNo') || q('input[id*="dv"][id*="ar"]', sub);
    if (!phoneBox) return;
    var carBox = null;
    if (car) carBox = car.closest('.dv-fld');
    if (!carBox) { var ins = qa('.dv-fld', sub).filter(function (x) { return /(차종|번호판|차량)/.test(txt(x)); }); carBox = ins.length ? ins[0] : null; }
    /* 순서: (v859 헤더·모드탭·주소줄) → 증상(chipBox) → 연락처(phoneBox) → 차종/번호판(carBox) */
    var back = q('.dv-backline', sub);
    /* v860p — 주소 줄이 탭 «위» 로 올라가(v859) 증상 칸은 반드시 모드 탭 뒤에 — 앵커를 탭 우선으로 */
    var v859anchor = id('rk859ModeTabs') || id('rk859AddrLine');
    var after = v859anchor || back;
    if (chipBox.previousElementSibling !== after) {
      if (after && after.nextSibling) sub.insertBefore(chipBox, after.nextSibling); else sub.insertBefore(chipBox, sub.firstChild);
      S.dv.moved++;
    }
    if (phoneBox.parentNode === sub && chips.closest && chipBox.parentNode === sub) {
      if (phoneBox.previousElementSibling !== chipBox) { sub.insertBefore(phoneBox, chipBox.nextSibling); S.dv.moved++; }
    }
    if (carBox && carBox.parentNode === sub && phoneBox.nextElementSibling !== carBox) {
      sub.insertBefore(carBox, phoneBox.nextSibling); S.dv.moved++;
    }
    S.dv.order = qa('.dv-fld', sub).slice(0, 4).map(function (f) { return txt(f).replace(/필수|1탭|선택/g, '').trim().slice(0, 14); });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [I] 만능 카메라 — 뷰파인더 상단 모드 알약 숨김(더보기에서 선택)
     ══════════════════════════════════════════════════════════════════════════ */
  function camTick() {
    var tabs = id('rk853ModeTabs');
    if (tabs && vis(tabs)) { tabs.style.setProperty('display', 'none', 'important'); S.cam.tabsHidden++; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     tick · 시작
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { sttTick(); } catch (e0) { log('ErrStt', String(e0)); }
    try { statusPillTick(); } catch (e1) { log('ErrPill', String(e1)); }
    try { sideTick(); } catch (e2) { log('ErrSide', String(e2)); }
    try { callMinTick(); } catch (e3) { log('ErrCallMin', String(e3)); }
    try { utypeTick(); } catch (e31) {}
    try { ytBanbanFix(); } catch (e4) { log('ErrYt', String(e4)); }
    try { ytBanbanFit(); } catch (e41) { log('ErrYtFit', String(e41)); }
    try { cctvTick(); } catch (e5) { log('ErrCctv', String(e5)); }
    try { pubTick(); } catch (e6) { log('ErrPub', String(e6)); }
    try { moonTick(); } catch (e7) { log('ErrMoon', String(e7)); }
    try { dvSheetTick(); } catch (e8) { log('ErrDv', String(e8)); }
    try { camTick(); } catch (e9) {}
    try { wrapHandle(); } catch (e10) {}
    try { hookCam(); } catch (e11) {}
  }

  /* ── 이벤트 훅: 탭(고속도로/국도) · 그리드 카드 1탭 확대 · 뒤로가기 ── */
  function hookEvents() {
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      var tab = t.closest('#rk853CctvHw, #rk853CctvRd, [data-rk853-cb="hw"], [data-rk853-cb="rd"], [data-rk847-tab="hw"], [data-rk847-tab="rd"]');
      if (tab) {
        S.cctv.tabs++; S.cctv.tabPending = 1;
        setTimeout(function () { S.cctv.tabPending = 0; onGridTabChosen(); }, 180);
        return;
      }
    }, true);
    document.addEventListener('click', onGridCardClick, true);   /* 캡처 단계 — 앱 격자 핸들러(활성 바)보다 먼저 1탭 확대 */
    window.addEventListener('popstate', function () { S.cctv.prePopMode = S.cctv.mode; setTimeout(afterPop, 140); });
  }

  /* 카메라 상단 [분석] 탭 포함 — 모드 알약이 다시 보이면 즉시 숨김 */
  function hookCam() {
    var t = id('rk853ModeTabs');
    if (t && !t.__rk856mo) {
      t.__rk856mo = 1;
      try { new MutationObserver(function () { if (t.style.getPropertyValue('display') !== 'none') { t.style.setProperty('display', 'none', 'important'); S.cam.tabsHidden++; } }).observe(t, { attributes: true, attributeFilter: ['style', 'class', 'hidden'] }); } catch (e) {}
    }
  }

  /* 초기 설정 — v855 STT 2단계(2차 고속 기본), 600초 무음 규칙은 v856 이 직접 관리 */
  function init855() {
    var R = window.__rk855; if (!R || !R.sttCfg) return false;
    try { R.sttCfg({ silenceMs: 600000 }); R.sttSet(2); S.stt.tier = 2; setAttr('data-rk856-tier', '2'); } catch (e) {}
    return true;
  }

  ensureStatus(); hookEvents();
  var tries = 0;
  (function boot() { if (init855() || ++tries > 40) return; setTimeout(boot, 150); })();
  try { setInterval(tick, 250); } catch (e) {}
  tick();

  window.__rk856 = {
    ver: V,
    tick: tick,
    hold: function (b) { S.cctv.hold = !!b; return S.cctv.hold; },
    state: function () {
      return {
        ver: V, ticks: S.ticks, side: JSON.parse(JSON.stringify(S.side)), pill: JSON.parse(JSON.stringify(S.pill)),
        call: JSON.parse(JSON.stringify(S.call)), stt: JSON.parse(JSON.stringify(S.stt)), yt: JSON.parse(JSON.stringify(S.yt)),
        cctv: JSON.parse(JSON.stringify(S.cctv)), map: JSON.parse(JSON.stringify(S.map)), moon: JSON.parse(JSON.stringify(S.moon)),
        dv: JSON.parse(JSON.stringify(S.dv)), cam: JSON.parse(JSON.stringify(S.cam)), log: S.log
      };
    },
    call: function () {
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(r.right), Math.round(r.bottom)]; };
      var st = id('rk855Stage'), sv = id('rk855StgVid'), pill = id('rk856Status'), cm = id('rk856CallMin'), ib = id('inputBar'), wave = id('rk855Wave');
      var anchor = K.anchorRow;
      var bub = anchor ? q(':scope > .tr-bub', anchor) : null;
      var aur = q('#rk855Stage .rk855-aurora'); var dots = id('rk855Dots'); var eav = q('#bubbles .tr-msg.ai > .rk848-eav');
      var stgR = R(st), bubR = R(bub), pillR = R(pill);
      return {
        sideAttr: H.getAttribute('data-rk856-side') || '', side: S.side.on,
        stageHidden: st ? st.hidden : null, stageR: stgR, videoR: R(sv), stageClip: sv ? sv.getAttribute('data-rk855-clip') : '',
        videoPaused: sv ? sv.paused : null, videoSrc: sv ? String(sv.currentSrc || sv.src || '').split('/').pop() : '',
        anchor: anchor ? { r: R(anchor), bub: bubR, cls: anchor.className, kind: S.side.anchorKind || '' } : (S.side.anchorKind === 'user' ? { r: null, bub: (function () { var rr = qa('#bubbles > .tr-msg').filter(function (x) { var b = x.getBoundingClientRect(); return b.height > 8 && b.width > 0; }); if (!rr.length) return null; var bb = q(':scope > .tr-bub', rr[rr.length - 1]) || rr[rr.length - 1]; return R(bb); })(), cls: '', kind: 'user' } : null),
        overlapStageBub: overlap(stgR ? { l: stgR[0], t: stgR[1], r: stgR[4], b: stgR[5] } : null, bubR ? { l: bubR[0], t: bubR[1], r: bubR[4], b: bubR[5] } : null) || (function () { if (anchor || !stgR) return false; var rr = qa('#bubbles > .tr-msg').filter(function (r) { var b = r.getBoundingClientRect(); return b.height > 8 && b.width > 0; }); if (!rr.length) return false; var bb = q(':scope > .tr-bub', rr[rr.length - 1]) || rr[rr.length - 1]; var b = bb.getBoundingClientRect(); return overlap({ l: stgR[0], t: stgR[1], r: stgR[4], b: stgR[5] }, { l: b.left, t: b.top, r: b.right, b: b.bottom }); })(),
        auroraShown: vis(aur), auroraDisp: aur ? getComputedStyle(aur).display : null,
        dotsShown: vis(dots), dotsDisp: dots ? getComputedStyle(dots).display : null,
        pillShown: vis(pill), pillR: pillR, pillTx: txt(id('rk856StTx')), pillTier: txt(id('rk856StTier')),
        pillBottomGap: (pillR && ib) ? Math.round(ib.getBoundingClientRect().top - pillR[5]) : null,
        callMin: { hidden: cm ? cm.hidden : null, shown: vis(cm), tx: cm ? cm.textContent : '', r: R(cm), inBar: cm ? !!cm.closest('#inputBar') : null },
        waveShown: !!(wave && !wave.hidden && wave.getBoundingClientRect().height > 10),
        floatTime: (function () { var ct = id('rk855CallTime'); return ct ? vis(ct) : null; })(),
        eav: eav ? { bg: getComputedStyle(eav).backgroundImage.slice(0, 120), svgDisp: (q('svg', eav) || {}).style ? getComputedStyle(q('svg', eav)).display : null, r: R(eav) } : null,
        utype: (function () { var tx = q('#bubbles .tr-msg.user.pending .tr-utype-tx'); var b = q('#bubbles .tr-msg.user.pending > .tr-bub'); return tx ? { color: getComputedStyle(tx).color, bg: b ? getComputedStyle(b).backgroundColor : '', r: R(tx), tx: txt(tx) } : null; })(),
        inCall: H.getAttribute('data-rk848-call') === '1', inChat: chatRoomNow(), ibTop: ib ? Math.round(ib.getBoundingClientRect().top) : null
      };
    },
    stt: function () { return { tier: S.stt.tier, label: sttLabel(), rk: (window.__rk855 && window.__rk855.stt) ? window.__rk855.stt() : null }; },
    sttSilence: function (ms) { S.stt.lastActive = now() - (Number(ms) || 0); return S.stt.lastActive; },
    tail: ytTail2,
    moonPhase: moonPhaseOf,
    yt: function () {
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(r.right), Math.round(r.bottom)]; };
      var v = q('.tr-view-youtube.is-on'), w = id('ytPlayerWrap'), f = id('ytFrame'), pane = q('.tr-app-views'), cp = id('chatPane');
      var fb = qa('#ytPlayerWrap .rk852-panefb').filter(function (x) { return x.hidden === false && vis(x); });
      return { mode: H.getAttribute('data-rk848-yt') || '', view: viewNow(), viewR: R(v), viewPos: v ? getComputedStyle(v).position : null, viewH: v ? Math.round(v.getBoundingClientRect().height) : null,
        paneR: R(pane), wrapR: R(w), frameR: R(f), frameSrc: f ? String(f.getAttribute('data-vid') || '') : '', frameVis: f ? getComputedStyle(f).visibility + '/' + getComputedStyle(f).display + '/' + getComputedStyle(f).opacity : null,
        fbVisible: fb.length, paneBot: pane ? Math.round(pane.getBoundingClientRect().bottom) : null, chatTop: cp ? Math.round(cp.getBoundingClientRect().top) : null,
        inPane: (function () { var fr = f ? f.getBoundingClientRect() : null; var pr = pane ? pane.getBoundingClientRect() : null; return !!(fr && pr && fr.top >= pr.top - 1 && fr.bottom <= pr.bottom + 1); })(),
        liveCls: w ? w.classList.contains('rk856-yt-live') : null, reopen: S.yt.reopen, tail: S.yt.tail,
        fitAttr: H.getAttribute('data-rk856-ytfit') || '', fitH: S.yt.fitH || 0, fitN: S.yt.fitN || 0,
        appR: (function () { var a = id('appPane'); return R(a); })()
      };
    },
    cctv: function () {
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(r.right), Math.round(r.bottom)]; };
      var grid = id('cctvGrid'), pg = id('rk854CctvPage');
      var cards = qa('#cctvGrid .tr-cctv-card').filter(function (c) { return c.getBoundingClientRect().width > 0; });
      var c0 = cards[0];
      var st = id('cctv-state'), fb = q('#cctv-stage .cctv-pane1-fallback'), pin = q('#cctv-state .rk-ld-walk');
      var tools = q('#cctv-stage .cctv-tools'), badges = q('#cctv-stage .cctv-badges'), stage = id('cctv-stage'), tx = id('cctv-state-tx');
      var cbar = id('rk814-cctvtools'), home = q('#cctv-bnav .cnvb.home .cnvb-lb');
      var edge = qa('#talkRoot .tr-edgehold').filter(vis).length;
      var prev = id('rk854CctvPrev'), next = id('rk854CctvNext');
      return {
        view: viewNow(), overlayOpen: overlayOpen(), mode: S.cctv.mode, enters: S.cctv.enters, liveOpened: S.cctv.liveOpened, gridChosen: S.cctv.gridChosen,
        reopenLive: S.cctv.reopenLive, backLive: S.cctv.backLive, dedupe: S.cctv.dedupe, dupDom: S.cctv.dupDom, sumFix: S.cctv.sumFix,
        itemsN: (window.rkCctv && window.rkCctv.items) ? window.rkCctv.items.length : null,
        itemsDup: (function () { var a = (window.rkCctv && window.rkCctv.items) || []; var s = {}, d = 0; a.forEach(function (i) { var k = String((i && i.name) || ''); if (s[k]) d++; s[k] = 1; }); return d; })(),
        roomDup: qa('#cctv-room .rkc-rt.rk856-dup').length,
        stateHidden: st ? st.hidden : null, stateBg: st ? getComputedStyle(st).backgroundColor : null,
        pinShown: vis(pin), fbShown: vis(fb), txShown: vis(tx), stateR: R(st),
        toolsR: R(tools), badgesR: R(badges), stageR: R(stage), toolsOverBadge: overlap(R(tools) ? { l: R(tools)[0], t: R(tools)[1], r: R(tools)[4], b: R(tools)[5] } : null, R(badges) ? { l: R(badges)[0], t: R(badges)[1], r: R(badges)[4], b: R(badges)[5] } : null),
        cbarR: R(cbar), cbarPos: cbar ? getComputedStyle(cbar).position : null, cbarBg: cbar ? getComputedStyle(cbar).backgroundColor : null, cbarFilter: cbar ? (getComputedStyle(cbar).backdropFilter || getComputedStyle(cbar).webkitBackdropFilter) : null,
        qexShown: vis(id('cctv-qex')), qexLineShown: vis(id('cctv-qex-line')), qPh: (id('cctv-q') || {}).placeholder || null,
        homeR: R(home), navR: R(id('cctv-bnav')), vh: innerHeight,
        edgeArrows: edge, prevShown: vis(prev), nextShown: vis(next), pageTx: txt(pg), pg1: H.getAttribute('data-rk856-cctvpg') || '',
        cards: cards.length, card0R: R(c0), cardAspect: c0 ? Math.round((c0.getBoundingClientRect().width / (c0.getBoundingClientRect().height || 1)) * 100) / 100 : null,
        media0R: c0 ? R(q('.tr-cctv-media', c0)) : null, video0R: c0 ? R(q('video', c0)) : null, cap0R: c0 ? R(q('.tr-cctv-cap', c0)) : null,
        actR: (function () { var a = q('#cctvGrid .tr-cctv-card.rk847-active .rk847-act'); return a ? R(a) : null; })(),
        actCss: (function () { var a = q('#cctvGrid .rk847-act'); return a ? getComputedStyle(a).top + '|' + getComputedStyle(a).backdropFilter : null; })(),
        oneTap: S.cctv.oneTap, fsOpen: (function () { var fs = id('rk826Fs'); return !!(fs && !fs.hidden); })(),
        sumTx: txt(id('rk815hSum')), camN: txt(id('cctv-cam-n')),
        stateShown: S.cctv.stateShown, autoRetry: S.cctv.autoRetry
      };
    },
    map: function () {
      var mks = qa('#rkpb-root .rkpb-mepin.rkh3-mepin');
      var labs = qa('#rkpb-root .rkpb-ab').filter(function (l) { var r = l.getBoundingClientRect(); return r.width > 0; }).map(function (l) { var r = l.getBoundingClientRect(); return { t: l.textContent, l: Math.round(r.left), tp: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), tr: l.getAttribute('transform') || '' }; });
      var pairs = [];
      for (var i = 0; i < labs.length; i++) for (var j = i + 1; j < labs.length; j++) {
        var A = labs[i], B = labs[j];
        if (A.l < B.r && B.l < A.r && A.tp < B.b && B.tp < A.b) pairs.push(A.t + '↔' + B.t);
      }
      var pin = mks[0], v = pin ? q('video.rk856-mkvid', pin) : null;
      return { open: pubOpen(), mk: mks.length, vid: v ? 1 : 0, vidSrc: v ? String(v.currentSrc || v.src || '').split('/').pop() : '', vidPaused: v ? v.paused : null,
        pinR: pin ? (function () { var r = pin.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; })() : null,
        mkScale: pin ? getComputedStyle(pin).getPropertyValue('--rk856-mk') : '', zoom: S.map.zoom, labels: labs.length, moved: S.map.labels, overlaps: pairs, labs: labs.map(function (x) { return x.t + (x.tr ? ':' + x.tr : ''); }) };
    },
    sky: function () {
      var sky = id('rk849Sky'); if (!sky) return null;
      var moon = q('.rk849-sky-moon', sky); var cl = q('.rk849-cloud', sky);
      var mr = moon ? moon.getBoundingClientRect() : null;
      return { skyAttr: sky.getAttribute('data-sky'), moonAttr: sky.getAttribute('data-rk856-moon'), age: sky.getAttribute('data-rk856-moon-age'),
        moonR: mr ? [Math.round(mr.left), Math.round(mr.top), Math.round(mr.width), Math.round(mr.height)] : null,
        moonTop: moon ? getComputedStyle(moon).top : null, moonMask: moon ? String(getComputedStyle(moon).webkitMaskImage || getComputedStyle(moon).maskImage).slice(0, 80) : null,
        moonShadow: moon ? getComputedStyle(moon).boxShadow.slice(0, 90) : null,
        cloudFilter: cl ? getComputedStyle(cl).filter : null, cloudBg: cl ? String(getComputedStyle(cl).backgroundImage).slice(0, 90) : null, cloudBefore: cl ? getComputedStyle(cl, '::before').display : null };
    },
    invoice: function () {
      var sec = id('rk820InvSec'); if (!sec) return null; var c = getComputedStyle(sec); var r = sec.getBoundingClientRect();
      var prev = sec.previousElementSibling; var pr = prev ? prev.getBoundingClientRect() : null;
      return { found: true, marginTop: c.marginTop, paddingTop: c.paddingTop, borderTop: c.borderTopWidth + ' ' + c.borderTopColor, gapAbove: pr ? Math.round(r.top - pr.bottom) : null, r: [Math.round(r.top), Math.round(r.height)] };
    },
    dv: function () {
      var sh = id('dvSheet'); if (!sh) return null; var c = getComputedStyle(sh);
      return { hidden: sh.hidden, bg: c.backgroundColor, bgImg: String(c.backgroundImage).slice(0, 80), color: c.color, moved: S.dv.moved, order: S.dv.order || [] };
    },
    cam: function () { var t = id('rk853ModeTabs'); return { found: !!t, shown: t ? vis(t) : null, disp: t ? getComputedStyle(t).display : null, hiddenN: S.cam.tabsHidden, moreMode: !!id('rk844MMode'), moreStamp: !!id('rk844MStamp') }; }
  };
})();
