/* ══════════════════════════════════════════════════════════════════════════════
   rk-v855.js — v855 로컬 미리보기 (커밋·푸시·배포 금지 · worker.js 무수정 · rk-v847~854 무수정)
   외부 전송 호출 0 — 기존 앱 기능만 조율한다.

   [A] v854 실폰 긴급 버그 보강
     A1 만능 카메라 분석 결과 패널 [닫기] 복구 · 촬영 전 기본 닫힘 · 0/30 흰색        (CSS+JS)
     A2 대화방 · 유튜브 반반 · 전체 화면 어디서나 1줄 입력 바 하나로 고정 (data-rk855-bar)
     A3 [+] 4칸 팝업 — 단색 SVG 선 아이콘 · 입력창 바로 위 밀착 · 기본 placeholder 삭제(타자 자막만)
     A4 황금 바(#rk847Gold) 완전 숨김
     A5 미니 창 위 마이크 겹침(z) · 도로 CCTV 페이지 칩 위치 보정
     A6 YouTube 명령 꼬리(틀어달라고·틀어줘·보여줘) 제거 · 반반 오른쪽 끝 여백 0
   [B] v855 4앱 장점 합체 최종 대화방 (우리 앱 + ChatGPT + 이음큐브 + 피클 + Gemini Live)
     7  표준 슬림 1줄 입력창(54px) · 무지개 얇은 테두리 · 오로라 미스트 · 큰 ↑ 전송 · 마이크 점 · 📞↔···|||··· 구분
     8  듣기/말하기 1줄 컬러 점 파형 바 [🗑 | 0:09 | ····|||||···· | ■ | ↑]
     9  아담한 90~105px 투명 레키 + 오로라 파동 링 · 신규 2편(thinking · sirens_alert) · 중앙↔상단 미니 2단계
     10 상단 미니 레키 실시간 상태 글씨(듣는 중…·생각하는 중…·꺼내 오는 중…·파일 작성 중…·답변 쓰는 중…) + ••• 뽀글뽀글 점 버블
     11 스와이프 답장(↩) + ↓ 맨 아래로 이동 버튼
     12 음성 인식 3단계 자동 고속 승격 상태머신 + 25초 무음 자동 1차(0원) 복귀 (mock 검증)
   [C] 통화 중 상단 보라 바 단순화 — 얼굴·보라 배경 제거 · 0:08 → 답변/생각 말풍선 옆 보라 ㅇ 얼굴 위 · [≡ 기록] 알약만
   [D] 야간 로딩 말풍선(••• 레키가 생각 중) 글씨 대비 보정

   검증 API: window.__rk855.state() · bar() · wave() · stage() · status() · reply() · stt() ·
             plus() · cam() · cctv() · call() · ytTail(text) · tick()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk855) return;
  var V = '855';
  var H = document.documentElement;
  H.setAttribute('data-rk855', V);

  var ALPHA = 'assets/rekki-alpha/';
  var CLIPS = {
    idle: ALPHA + 'rk-alpha-idle.webm',
    listening: ALPHA + 'rk-alpha-listening.webm',
    speaking: ALPHA + 'rk-alpha-speaking.webm',
    happy: ALPHA + 'rk-alpha-happy.webm',
    thinking: ALPHA + 'rk-alpha-thinking.webm',
    sirens: ALPHA + 'rk-alpha-sirens_alert.webm',
    docpull: ALPHA + 'rk-alpha-doc-pull.webm',
    calling: ALPHA + 'rk-alpha-calling.webm',
    earmuffs: ALPHA + 'rk-alpha-earmuffs-20261227.webm',   /* v859 — 귀마개+목도리 겨울 레키(인사·대기 투명 모션) */
    png: ALPHA + 'rk-alpha-idle.png'
  };

  var IC = {
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 7.2h15"/><path d="M9.2 7.2V5.1h5.6v2.1"/><path d="M6.6 7.2l.9 12.2h9l.9-12.2"/><path d="M10.2 11v5M13.8 11v5"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3.8 8.6h3.1l1.5-2.2h7.2l1.5 2.2h3.1v9.8H3.8z"/><circle cx="12" cy="13.3" r="3.1"/></svg>',
    pad: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15.6 4.6l3.8 3.8L9.2 18.6l-4.6.8.8-4.6z"/><path d="M13 7.2l3.8 3.8"/><path d="M4.6 20.6c1.6-.1 2.9.4 3.8 1.4" opacity=".0"/></svg>',
    gallery: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.4" y="5" width="17.2" height="14" rx="3"/><circle cx="8.6" cy="10.2" r="1.6"/><path d="M4.4 17.2l4.9-4.4 3.2 2.9 2.8-2.3 4.5 3.8"/></svg>',
    sound: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.2 9.6h3.4l4.6-3.9v12.6l-4.6-3.9H4.2z"/><path d="M15.4 9.1a4.1 4.1 0 0 1 0 5.8"/><path d="M17.9 6.7a7.5 7.5 0 0 1 0 10.6"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5.6v12.8l10-6.4z"/></svg>',
    aiwave: '<svg viewBox="0 0 24 12" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="2.6" cy="6" r="1.3"/><circle cx="6.2" cy="6" r="1.3"/><circle cx="9.8" cy="6" r="1.3"/><rect x="12.9" y="1.6" width="1.7" height="8.8" rx=".85"/><rect x="15.7" y=".8" width="1.7" height="10.4" rx=".85"/><rect x="18.5" y="1.6" width="1.7" height="8.8" rx=".85"/><circle cx="21.5" cy="6" r="1.3"/></svg>'
  };
  var PLUS_IC = { camera: IC.camera, pad: IC.pad, gallery: IC.gallery, sound: IC.sound };

  var S = {
    ticks: 0,
    bar: false, voice: '', voiceSince: 0, recSince: 0, speakSince: 0,
    chatVis: false, inputShown: false, otherView: false,
    status: 'idle', statusTxt: '', statusSince: 0, statusN: 0, statusLog: [],
    stage: false, stageClip: '', stageN: 0,
    mini: false, miniClip: '', miniN: 0, moves: 0,
    dots: false,
    reply: null, replyN: 0, replySent: 0, swipes: 0, longN: 0, deletes: 0, delAsk: false, delAskN: 0, delCancel: 0,
    share: { n: 0, mode: '', copied: 0, canceled: 0, open: false, smsN: 0, appsN: 0, copyN: 0, smsErr: 0, lastHref: '', msg: null, text: '', who: '' }, toastTx: '', toastN: 0,
    jump: false, jumpN: 0,
    lastUser: '', lastUserAt: 0,
    plus: { icons: 0, placed: 0, lastBottom: 0, opens: 0 },
    ph: { cleared: 0, restarts: 0 },
    yt: { tail: 0, last: '' },
    cam: { session: 0, was: false, closed: 0, preClosed: 0, lastShotAt: 0, origin: '', hadAnalysis: false, returnedChat: 0 },
    dv: { icons: 0, sheetOpen: false },
    cctv: { pageTop: 0 },
    call: { inCall: false, moved: 0, rowId: '' },
    stt: {
      tier: 1, promotions: 0, demotions: 0, calls: 0, events: [],
      recSince: 0, speakSince: 0, lastActiveAt: 0, promoteMs: 3200, silenceMs: 25000,
      lastReason: '', lastResult: '', held: false
    },
    sign: { handled: 0, inserted: 0, opened: 0, saved: 0, lastText: '', at: 0, mode: '', inkWas: false },
    log: {}
  };
  window.__rk855_log = S.log;

  function log(k, v) { try { S.log[k] = v; } catch (e) {} }
  function now() { return Date.now(); }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function txt(e) { return e ? String(e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function vis(e) { if (!e) return false; var r = e.getBoundingClientRect(); var c = getComputedStyle(e); return r.width > 0 && r.height > 0 && c.display !== 'none' && c.visibility !== 'hidden'; }
  function talkState() { try { return (window.__talk && window.__talk.state) || {}; } catch (e) { return {}; } }
  function viewNow() { return String(talkState().view || ''); }
  function setAttr(k, v) { try { if (v === null || v === undefined || v === '') { if (H.hasAttribute(k)) H.removeAttribute(k); } else if (H.getAttribute(k) !== v) H.setAttribute(k, v); } catch (e) {} }
  function setImp(el, prop, val) { try { if (el && el.style.getPropertyValue(prop) !== val) el.style.setProperty(prop, val, 'important'); } catch (e) {} }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function mmss(ms) { var s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + pad2(s % 60); }

  function camOpen() { try { return !!(window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()); } catch (e) { return false; } }
  function camShots() { try { return (window.__talkCam && window.__talkCam.getShots && window.__talkCam.getShots()) || []; } catch (e) { return []; } }
  function camAnalyzing() { try { return !!(window.__talkCam && window.__talkCam.state && window.__talkCam.state.analyzing); } catch (e) { return false; } }
  function albumOpen() { var a = id('rk854Album'); return !!(a && !a.hidden); }

  /* ══════════════════════════════════════════════════════════════════════════
     [0] 대화방 · 입력 바 보임 — data-rk855-bar (대화방 · 유튜브 반반 · 전체 화면 공통)
     ══════════════════════════════════════════════════════════════════════════ */
  function chatVisible() {
    var cp = id('chatPane'); if (!cp) return false;
    var c; try { c = getComputedStyle(cp); } catch (e) { return false; }
    if (c.display === 'none' || c.visibility === 'hidden') return false;
    var r = cp.getBoundingClientRect();
    /* 대화방(top 40) · 유튜브 반반(top 50dvh) 은 포함 · 홈 하단 도킹(86% 아래)은 제외 */
    return r.width > 150 && r.height > 110 && r.top <= innerHeight * 0.55 && r.bottom > innerHeight * 0.5;
  }
  function inChatRoom() {
    var cp = id('chatPane'); if (!cp) return false;
    var c; try { c = getComputedStyle(cp); } catch (e) { return false; }
    if (c.display === 'none' || c.visibility === 'hidden') return false;
    var r = cp.getBoundingClientRect();
    return r.width > 150 && r.height > 260 && r.top <= 140 && r.bottom > innerHeight * 0.7;
  }
  function inputShownNow() {
    var ib = id('inputBar'); if (!ib) return false;
    var c; try { c = getComputedStyle(ib); } catch (e) { return false; }
    if (c.display === 'none' || c.visibility === 'hidden') return false;
    var r = ib.getBoundingClientRect();
    return r.width > 80 && r.height > 20;
  }
  function voiceNow() {
    var st = talkState();
    if (st.rec) return 'listen';
    if (st.speaking) return 'speak';
    return '';
  }
  function barTick() {
    var cv = chatVisible(); S.chatVis = cv;
    S.inChatRoom = inChatRoom();
    var ish = inputShownNow(); S.inputShown = ish;
    var barOn = !!(cv && ish);
    if (barOn !== S.bar) { S.bar = barOn; log('Bar', { on: barOn, at: now() }); }
    setAttr('data-rk855-bar', barOn ? '1' : '0');

    var v = voiceNow();
    if (v !== S.voice) {
      S.voice = v; S.voiceSince = now();
      if (v === 'listen') S.recSince = now();
      if (v === 'speak') S.speakSince = now();
      log('Voice', { st: v, at: now() });
    }
    setAttr('data-rk855-voice', (barOn && v) ? v : '');
    setAttr('data-rk855-send', H.getAttribute('data-rk850-send') === '1' ? '1' : '0');

    /* 마이크 점 (대기=에메랄드 · 듣기/말하기=코랄) */
    var vb = id('rk816sVoiceBtn');
    if (vb) {
      if (!id('rk855MicDot')) { var d = document.createElement('i'); d.id = 'rk855MicDot'; d.setAttribute('aria-hidden', 'true'); vb.appendChild(d); }
      var al = '레키 AI 대화 — 음성으로 말하기 (전화 1599-4984 와 별개)';
      if (vb.getAttribute('aria-label') !== al) vb.setAttribute('aria-label', al);
    }
    /* 오로라 미스트 (입력 바 아래 은은한 빛) */
    var mist = id('rk855Mist');
    if (!mist && barOn) ensureMist();
    waveTick(barOn, v);
  }
  function ensureMist() {
    var ib = id('inputBar'); if (!ib) return null;
    var m = id('rk855Mist'); if (m) return m;
    m = document.createElement('span'); m.id = 'rk855Mist'; m.setAttribute('aria-hidden', 'true');
    ib.insertBefore(m, ib.firstChild);
    return m;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [8] 듣기/말하기 1줄 컬러 점 파형 바 [🗑 | 0:09 | ····|||||···· | ■ | ↑]
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureWave() {
    var ib = id('inputBar'); if (!ib) return null;
    var w = id('rk855Wave'); if (w) return w;
    w = document.createElement('div'); w.id = 'rk855Wave'; w.hidden = true;
    w.setAttribute('role', 'group'); w.setAttribute('aria-label', '음성 듣기·말하기 파형 바');
    var dots = '';
    for (var i = 0; i < 21; i++) {
      var d = Math.abs(i - 10);
      var sz = Math.max(3.2, 8.2 - d * 0.52);
      dots += '<i style="--i:' + i + ';width:' + sz.toFixed(1) + 'px;height:' + sz.toFixed(1) + 'px;animation-delay:' + (i * 0.065).toFixed(2) + 's"></i>';
    }
    w.innerHTML = '<button type="button" class="rk855-wbtn rk855-wdel" id="rk855WaveDel" aria-label="듣기 취소 — 지우기">' + IC.trash + '</button>'
      + '<span class="rk855-wtime" id="rk855WaveTime">0:00</span>'
      + '<span class="rk855-wdots" id="rk855WaveDots" aria-hidden="true">' + dots + '</span>'
      + '<button type="button" class="rk855-wbtn rk855-wstop" id="rk855WaveStop" aria-label="멈추기">■</button>'
      + '<button type="button" class="rk855-wbtn rk855-wsend" id="rk855WaveSend" aria-label="보내기">↑</button>';
    ib.appendChild(w);
    w.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      var b = t.closest('button'); if (!b) return;
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) { stop; }
      var T = window.__talk, st = talkState();
      if (b.id === 'rk855WaveDel') {
        try { if (st.rec && T && T.stopRec) T.stopRec('cancel'); } catch (e1) {}
        try { if (st.speaking && T && T.stopSpeak) T.stopSpeak(false); } catch (e2) {}
        log('WaveDel', { at: now() });
      } else if (b.id === 'rk855WaveStop') {
        try { if (st.rec && T && T.stopRec) T.stopRec('tap'); } catch (e3) {}
        try { if (st.speaking && T && T.stopSpeak) T.stopSpeak(false); } catch (e4) {}
        log('WaveStop', { at: now() });
      } else if (b.id === 'rk855WaveSend') {
        try { if (st.rec && T && T.stopRec) T.stopRec('tap'); } catch (e5) {}
        try { if (st.speaking && T && T.stopSpeak) T.stopSpeak(false); } catch (e6) {}
        var inp = id('textInput');
        if (inp && String(inp.value || '').trim()) { var sb = id('sendBtn'); if (sb) { try { sb.click(); } catch (e7) {} } }
        log('WaveSend', { at: now() });
      }
    }, true);
    return w;
  }
  function waveTick(barOn, v) {
    var w = ensureWave(); if (!w) return;
    var show = !!(barOn && v);
    if (w.hidden === show) w.hidden = !show;
    if (!show) return;
    if (w.getAttribute('data-rk855-voice') !== v) w.setAttribute('data-rk855-voice', v);
    var t;
    if (v === 'listen') t = S.recSince ? now() - S.recSince : 0;
    else t = S.speakSince ? now() - S.speakSince : 0;
    var tx = id('rk855WaveTime');
    if (tx) { var s = mmss(t); if (tx.textContent !== s) tx.textContent = s; }
    S.waveT = s || '0:00';
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [9][10] 아담한 투명 레키 무대(중앙) + 상단 슬림 미니 (2단계 자동 이동)
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureStage() {
    var d = id('rk855Stage'); if (d) return d;
    d = document.createElement('div'); d.id = 'rk855Stage'; d.hidden = true; d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<span class="rk855-aurora" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'
      + '<video id="rk855StgVid" muted playsinline loop autoplay preload="auto" poster="' + CLIPS.png + '"></video>'
      + '<span class="rk855-stg-badge" id="rk855StgBadge" aria-hidden="true">?</span>'
      + '<span class="rk855-stg-tx"><b id="rk855StgTx">듣는 중…</b><span class="rk855-stg-tier" id="rk855StgTier">1차 0원</span></span>';
    (document.body || H).appendChild(d);
    return d;
  }
  function ensureMini() {
    var m = id('rk855Mini'); if (m) return m;
    m = document.createElement('div'); m.id = 'rk855Mini'; m.hidden = true;
    m.setAttribute('role', 'status'); m.setAttribute('aria-live', 'polite'); m.setAttribute('aria-label', '레키 상태');
    m.innerHTML = '<span class="rk855-mini-av"><video id="rk855MiniVid" muted playsinline loop autoplay preload="auto" poster="' + CLIPS.png + '"></video></span>'
      + '<span class="rk855-mini-col"><b id="rk855MiniTx">레키 준비됐어요</b><span class="rk855-mini-sub"><i class="rk855-tier" id="rk855Tier">1차 0원</i></span></span>';
    (document.body || H).appendChild(m);
    return m;
  }
  function setClip(vid, clip, key) {
    if (!vid) return;
    if (vid.getAttribute('data-rk855-clip') === clip) { try { if (vid.paused && vid.offsetParent !== null) vid.play().catch(function () {}); } catch (e) { } return; }
    vid.setAttribute('data-rk855-clip', clip);
    try {
      vid.src = CLIPS[clip] || CLIPS.idle;
      vid.load();
      var p = vid.play(); if (p && p.catch) p.catch(function () {});
    } catch (e2) {}
    if (key) S[key] = clip;
  }
  function statusKey() {
    var st = talkState();
    if (st.rec) return 'listen';
    if (st.thinking || st.busy) {
      var v = viewNow();
      var u = String(st.lastUserText || S.lastUser || '');
      if (v === 'docset' || /(계산서|청구서|견적서|동의서|파일|작성|서류)/.test(u)) return 'file';
      if (/(유튜브|유투브|카메라|사진|CCTV|씨씨티비|지도|영상|문서|꺼내|열어|검색)/i.test(u)) return 'fetch';
      return 'think';
    }
    if (st.speaking) return 'answer';
    return 'idle';
  }
  var ST_TXT = { listen: '듣는 중…', think: '생각하는 중…', fetch: '꺼내 오는 중…', file: '파일 작성 중…', answer: '답변 쓰는 중…', idle: '레키 준비됐어요' };
  function urgentNow() { return /(사고|긴급|응급|위험|출동|사이렌|구난|전복|화재|119|112|다쳤|부상)/.test(String(S.lastUser || '')) && (now() - S.lastUserAt < 16000); }
  function clipFor(key) {
    if (key === 'listen') return 'listening';
    if (key === 'think') return 'thinking';
    if (key === 'fetch' || key === 'file') return 'docpull';
    if (key === 'answer') { var st = talkState(); return st.speaking ? 'speaking' : 'happy'; }
    return 'idle';
  }
  function stageTick() {
    var st = talkState();
    var u = String(st.lastUserText || '');
    if (u !== S.lastUser) { S.lastUser = u; S.lastUserAt = now(); }
    var key = statusKey();
    if (S.lastStatusWas !== key) { S.statusSince = now(); }
    S.lastStatusWas = key;
    S.status = key; S.statusTxt = ST_TXT[key] || '';
    if (S.status !== S.lastLogged) { S.lastLogged = S.status; S.statusN++; S.statusLog.push({ k: key, tx: S.statusTxt, at: now() }); if (S.statusLog.length > 30) S.statusLog.shift(); log('Status', { k: key, n: S.statusN, at: now() }); }

    var active = !!(st.rec || st.speaking || st.thinking || st.busy);
    var other = !!(H.getAttribute('data-rk854-mini') || camOpen() || albumOpen() || (viewNow() && viewNow() !== 'home') || !S.inChatRoom);
    S.otherView = other;
    var wantStage = !!(active && S.inChatRoom && !other);
    var wantMini = !!(active && other);
    if (wantStage && !S.stage) S.stageN++;
    if (wantMini && !S.mini) S.miniN++;
    if ((wantStage && !S.stage) || (wantMini && !S.mini) || (S.stageMoved !== (wantStage ? 'stage' : (wantMini ? 'mini' : '')))) S.moves++;
    S.stageMoved = wantStage ? 'stage' : (wantMini ? 'mini' : '');
    S.stage = wantStage; S.mini = wantMini;

    /* 상태 글씨 + 영상 클립 — 고민=thinking 신규 · 긴급=sirens_alert 신규 */
    var clip = clipFor(key);
    if (key === 'think' && urgentNow()) clip = 'sirens';
    if (key === 'listen' && urgentNow()) clip = 'sirens';

    var stg = ensureStage(), mini = ensureMini();
    if (stg) {
      if (stg.hidden === wantStage) stg.hidden = !wantStage;
      stg.setAttribute('data-rk855-st', key);
      if (wantStage) {
        setClip(id('rk855StgVid'), clip, 'stageClip');
        var tx = id('rk855StgTx'); if (tx && tx.textContent !== S.statusTxt) tx.textContent = S.statusTxt;
        var tg = id('rk855StgTier'); var tl = sttLabel(); if (tg && tg.textContent !== tl) tg.textContent = tl;
        try { if (id('rk855StgVid').paused) id('rk855StgVid').play().catch(function () {}); } catch (e1) {}
      } else { try { var v1 = id('rk855StgVid'); if (v1 && !v1.paused) v1.pause(); } catch (e2) {} }
    }
    if (mini) {
      if (mini.hidden === wantMini) mini.hidden = !wantMini;
      mini.setAttribute('data-rk855-st', key);
      if (wantMini) {
        setClip(id('rk855MiniVid'), clip, 'miniClip');
        var mtx = id('rk855MiniTx'); if (mtx && mtx.textContent !== S.statusTxt) mtx.textContent = S.statusTxt;
        var mt = id('rk855Tier'); var mtl = sttLabel(); if (mt && mt.textContent !== mtl) mt.textContent = mtl;
      } else { try { var v2 = id('rk855MiniVid'); if (v2 && !v2.paused) v2.pause(); } catch (e3) {} }
    }

    /* 답변 전 ••• 뽀글뽀글 점 버블 */
    var dotsOn = !!(S.chatVis && (key === 'think' || key === 'fetch' || key === 'file' || key === 'answer'));
    var dd = ensureDots();
    if (dd) {
      if (dd.hidden === dotsOn) dd.hidden = !dotsOn;
      if (dotsOn) {
        dd.setAttribute('data-rk855-st', key);
        var ib = id('inputBar');
        if (ib) { var r = ib.getBoundingClientRect(); var b = Math.max(8, Math.round(innerHeight - r.top + 10)); if (dd._b !== b) { dd._b = b; dd.style.setProperty('bottom', b + 'px', 'important'); } }
      }
    }
    S.dots = dotsOn;
  }
  /* ══════════════════════════════════════════════════════════════════════════
     [G] 대화방 상단 헤더 우측 은은한 반투명 유리 🗑 — 전체 기록 삭제(확인 모달)
     ══════════════════════════════════════════════════════════════════════════ */
  /* ══════════════════════════════════════════════════════════════════════════
     [H] #184931 바로출동 — 내 위치 전송 시트에선 4버튼 숨김(CSS) · 배터리/타이어/지인 연락처 옛 컬러 이모지 → 단색 선 SVG
     ══════════════════════════════════════════════════════════════════════════ */
  var DV_IC = {
    '사고': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4.2 21 19.4H3z"/><path d="M12 9.6v4.6"/><circle cx="12" cy="16.8" r=".9" fill="currentColor" stroke="none"/></svg>',
    '고장': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14.6 6.2a4.3 4.3 0 0 0 5.3 5.4l-8.6 8.6a2 2 0 0 1-2.8-2.8l8.6-8.6a4.3 4.3 0 0 0-2.5-2.6z"/></svg>',
    '배터리': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="2.8" y="7.4" width="16.4" height="9.2" rx="2.2"/><path d="M21.2 10.2v3.6"/><path d="M10.6 9.3 8.2 12.6h3l-1 2.6 3.2-3.6h-3z" fill="currentColor" stroke="none"/></svg>',
    '타이어': '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="3.2"/><path d="M12 3.6v2M12 18.4v2M3.6 12h2M18.4 12h2"/></svg>',
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="9" cy="8.4" r="3"/><path d="M3.4 19.4a5.6 5.6 0 0 1 11.2 0"/><circle cx="16.8" cy="9.6" r="2.2"/><path d="M15.6 14.6a4.4 4.4 0 0 1 5 4.6"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 14.6V3.6"/><path d="m8 7.4 4-4 4 4"/><path d="M5.2 12.4v6.6a1.4 1.4 0 0 0 1.4 1.4h10.8a1.4 1.4 0 0 0 1.4-1.4v-6.6"/></svg>'
  };
  function dvTick855() {
    var gn = id('goNow'); if (!gn || gn.hidden) return;
    qa('#rk853DvQuick [data-rk853-q]').forEach(function (b) {
      var k = b.getAttribute('data-rk853-q'); var ic = b.querySelector('b');
      if (ic && DV_IC[k] && ic.getAttribute('data-rk855-svg') !== k) {
        ic.innerHTML = DV_IC[k]; ic.setAttribute('data-rk855-svg', k); ic.classList.add('rk855-dvsvg');
        S.dv.icons++; log('DvIcon', { k: k, n: S.dv.icons, at: now() });
      }
    });
    [['rk825RekkaQuick', 'dvRekkaFriend', 'people'], ['rk825RekkaQuick', 'dvRekkaShare', 'share']].forEach(function (x) {
      var b = id(x[1]); if (!b) return; var ic = b.querySelector('.ic');
      if (ic && ic.getAttribute('data-rk855-svg') !== x[2]) {
        ic.innerHTML = DV_IC[x[2]]; ic.setAttribute('data-rk855-svg', x[2]); ic.classList.add('rk855-dvsvg');
        S.dv.icons++; log('DvIcon', { k: x[2], n: S.dv.icons, at: now() });
      }
    });
    var sh = id('dvSheet'), gs = id('gnSheet');
    var open = (sh && !sh.hidden) || (gs && !gs.hidden) || gn.classList.contains('rk832-sheet-open');
    if (!!open !== !!S.dv.sheetOpen) { S.dv.sheetOpen = !!open; log('DvSheet', { open: !!open, at: now() }); }
    var qk = id('rk853DvQuick');
    if (qk) { var want = (!open); if (qk.getAttribute('data-rk855-show') !== (want ? '1' : '0')) qk.setAttribute('data-rk855-show', want ? '1' : '0'); }
  }
  function ensureClearBtn() {
    var ab = id('trAppbar'); if (!ab) return null;
    var b = id('rk855ClearAll');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'rk855ClearAll'; b.className = 'rk855-clearbtn';
      b.setAttribute('aria-label', '전체 기록 삭제 — 대화 기록을 모두 지우기'); b.title = '대화 기록 모두 지우기';
      b.innerHTML = IC.trash;
      ab.appendChild(b);
      b.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} openClearAsk(); });
    }
    return b;
  }
  function ensureClearAsk() {
    var d = id('rk855ClearAsk'); if (d) return d;
    d = document.createElement('div'); d.id = 'rk855ClearAsk'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '전체 대화 기록 삭제 확인');
    d.innerHTML = '<div class="rk855-da-card rk855-ca-card"><b>대화 기록을 모두 지울까요?</b><span class="rk855-da-tx">이 화면의 대화를 모두 비웁니다. 되돌리기는 한 번 가능해요.</span>'
      + '<div class="rk855-da-btns"><button type="button" id="rk855ClearCancel">취소</button><button type="button" id="rk855ClearOk">전체 삭제</button></div></div>';
    (document.body || H).appendChild(d);
    d.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t === d) { closeClearAsk(); return; }
      if (t.closest('#rk855ClearCancel')) { try { e.preventDefault(); } catch (e0) {} S.clearCancel = (S.clearCancel || 0) + 1; log('ClearAllCancel', { n: S.clearCancel, at: now() }); closeClearAsk(); return; }
      if (t.closest('#rk855ClearOk')) { try { e.preventDefault(); } catch (e1) {} clearAllConfirm(); }
    });
    return d;
  }
  function openClearAsk() {
    var d = ensureClearAsk();
    d.hidden = false; S.clearAsk = true; S.clearAskN = (S.clearAskN || 0) + 1;
    log('ClearAllAsk', { n: S.clearAskN, at: now() });
  }
  function closeClearAsk() { var d = id('rk855ClearAsk'); if (d) d.hidden = true; S.clearAsk = false; }
  function clearAllConfirm() {
    var ok = false;
    try { var T = window.__talk; if (T && T.clearChatRoom) { T.clearChatRoom(); ok = true; } } catch (e0) {}
    if (ok) { S.clears = (S.clears || 0) + 1; log('ClearAll', { n: S.clears, at: now() }); toast855('대화 기록을 모두 지웠어요'); }
    closeClearAsk();
    return ok;
  }
  function clearBtnTick() {
    var b = ensureClearBtn(); if (!b) return;
    var want = !!S.inChatRoom;
    if (b.getAttribute('data-rk855-on') !== (want ? '1' : '0')) b.setAttribute('data-rk855-on', want ? '1' : '0');
  }
  function ensureDots() {
    var d = id('rk855Dots'); if (d) return d;
    d = document.createElement('div'); d.id = 'rk855Dots'; d.hidden = true; d.setAttribute('role', 'status'); d.setAttribute('aria-hidden', 'true');
    d.innerHTML = '<i></i><i></i><i></i>';
    (document.body || H).appendChild(d);
    return d;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [11] 스와이프 답장(↩) + ↓ 맨 아래로 이동 버튼
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureReply() {
    var el = id('rk855Reply'); if (el) return el;
    el = document.createElement('div'); el.id = 'rk855Reply'; el.hidden = true; el.setAttribute('role', 'status');
    el.innerHTML = '<span class="rk855-reply-ic" aria-hidden="true">↩</span><span class="rk855-reply-tx" id="rk855ReplyTx"></span>'
      + '<button type="button" id="rk855ReplyX" aria-label="답장 취소">✕</button>';
    (document.body || H).appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      if (t.closest('#rk855ReplyX')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} clearReply(); }
    });
    return el;
  }
  function positionAboveBar(el, extra) {
    var ib = id('inputBar'); if (!ib || !el) return 0;
    var r = ib.getBoundingClientRect();
    var b = Math.max(8, Math.round(innerHeight - r.top + (extra || 8)));
    el.style.setProperty('bottom', b + 'px', 'important');
    return b;
  }
  function setReply(msg) {
    if (!msg || !msg.classList || msg.classList.contains('sys')) return false;
    var bub = msg.querySelector ? msg.querySelector('.tr-bub') : null;
    var t = txt(bub); if (!t) return false;
    S.reply = { ai: msg.classList.contains('ai'), text: t.slice(0, 54), at: now() };
    S.replyN++;
    renderReply();
    log('ReplySet', { ai: S.reply.ai, n: S.replyN, at: now() });
    return true;
  }
  function clearReply() {
    if (!S.reply) return false;
    S.reply = null; renderReply(); log('ReplyClear', { at: now() }); return true;
  }
  function renderReply() {
    var el = ensureReply(); if (!el) return;
    if (!S.reply || !S.bar) { if (!el.hidden) el.hidden = true; return; }
    el.hidden = false;
    var tx = id('rk855ReplyTx');
    var label = (S.reply.ai ? '레키에게 답장' : '내 말에 답장') + ' · ' + S.reply.text;
    if (tx && tx.textContent !== label) tx.textContent = label;
    positionAboveBar(el, 6);
  }
  function replyTick() { renderReply(); }

  function ensureJump() {
    var b = id('rk855Jump'); if (b) return b;
    b = document.createElement('button'); b.type = 'button'; b.id = 'rk855Jump'; b.hidden = true;
    b.setAttribute('aria-label', '맨 아래 최신 대화로 이동'); b.innerHTML = '↓';
    (document.body || H).appendChild(b);
    b.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      var box = id('bubbles'); if (box) { try { box.scrollTo({ top: box.scrollHeight, behavior: 'smooth' }); } catch (e1) { box.scrollTop = box.scrollHeight; } }
      S.jumpN++; log('Jump', { n: S.jumpN, at: now() });
    });
    return b;
  }
  function jumpTick() {
    var b = id('bubbles'); var el = ensureJump(); if (!b || !el) return;
    var dist = b.scrollHeight - b.clientHeight - b.scrollTop;
    var on = !!(S.bar && b.clientHeight > 60 && dist > 140);
    if (el.hidden === on) el.hidden = !on;
    if (on) {
      var extra = (S.reply ? 46 : 0) + 14;
      var ib = id('inputBar');
      if (ib) { var r = ib.getBoundingClientRect(); el.style.setProperty('bottom', Math.max(8, Math.round(innerHeight - r.top + extra)) + 'px', 'important'); }
      el.setAttribute('data-rk855-dist', String(Math.round(dist)));
    }
    S.jump = on;
  }

  /* 스와이프(#184872 확정) — 왼쪽 밀기=🗑 삭제 확인 · 오른쪽 밀기=↗ 공유 · 가운데 꾹(450ms)=↩ 답장 */
  var SW = { on: false, x: 0, y: 0, msg: null, lock: '', dx: 0, t0: 0, lp: 0, fired: false };
  var DEL = { msg: null };
  var LP_MS = 450, SW_TH = 52;
  var IC_TRASH = IC.trash;
  var IC_SHARE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 15V3"/><path d="M7.2 7.6 12 2.9l4.8 4.7"/><path d="M5 13v6.5h14V13"/></svg>';
  function oneLine(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? (t.slice(0, n - 1) + '…') : t; }
  function toast855(msg) {
    var t = id('rk855Toast');
    if (!t) { t = document.createElement('div'); t.id = 'rk855Toast'; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite'); (document.body || H).appendChild(t); }
    t.textContent = String(msg || ''); t.classList.add('is-on');
    clearTimeout(toast855._t); toast855._t = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e) {} }, 2300);
    S.toastTx = String(msg || ''); S.toastN = (S.toastN || 0) + 1;
  }
  function ensureSwBtns(msg) {
    if (!msg || msg.querySelector(':scope > .rk855-swbtn')) return;
    var d = document.createElement('button'); d.type = 'button'; d.className = 'rk855-swbtn rk855-swdel'; d.setAttribute('aria-label', '이 메시지 삭제');
    d.innerHTML = IC_TRASH + '<span>삭제</span>';
    d.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} askDelete(msg); });
    var s = document.createElement('button'); s.type = 'button'; s.className = 'rk855-swbtn rk855-swshr'; s.setAttribute('aria-label', '이 메시지 공유');
    s.innerHTML = IC_SHARE + '<span>공유</span>';
    s.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} doShare(msg); });
    msg.appendChild(d); msg.appendChild(s);
  }
  function ensureDelAsk() {
    var d = id('rk855DelAsk'); if (d) return d;
    d = document.createElement('div'); d.id = 'rk855DelAsk'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '메시지 삭제 확인');
    d.innerHTML = '<div class="rk855-da-card"><b>이 메시지를 지울까요?</b><span class="rk855-da-tx" id="rk855DelAskTx"></span><div class="rk855-da-btns"><button type="button" id="rk855DelCancel">취소</button><button type="button" id="rk855DelOk">삭제</button></div></div>';
    (document.body || H).appendChild(d);
    d.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t === d) { closeDelAsk(); return; }
      if (t.closest('#rk855DelCancel')) { try { e.preventDefault(); } catch (e0) {} S.delCancel = (S.delCancel || 0) + 1; log('MsgDeleteCancel', { n: S.delCancel, at: now() }); closeDelAsk(); return; }
      if (t.closest('#rk855DelOk')) { try { e.preventDefault(); } catch (e1) {} doDelete(); }
    });
    return d;
  }
  function askDelete(msg) {
    if (!msg) return false;
    var t = txt(msg.querySelector('.tr-bub'));
    DEL.msg = msg;
    var d = ensureDelAsk();
    var tx = id('rk855DelAskTx'); if (tx) tx.textContent = oneLine(t, 52);
    d.hidden = false; S.delAsk = true; S.delAskN = (S.delAskN || 0) + 1;
    log('MsgDeleteAsk', { n: S.delAskN, at: now() });
    return true;
  }
  function closeDelAsk() { var d = id('rk855DelAsk'); if (d) d.hidden = true; S.delAsk = false; DEL.msg = null; }
  function doDelete() {
    var m = DEL.msg;
    if (m && m.parentNode) { try { m.parentNode.removeChild(m); } catch (e) {} S.deletes = (S.deletes || 0) + 1; log('MsgDelete', { n: S.deletes, at: now() }); }
    closeDelAsk(); toast855('메시지를 지웠어요');
  }
  function legacyCopy(t) {
    try { var ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; (document.body || H).appendChild(ta); ta.focus(); ta.select(); var ok = document.execCommand('copy'); ta.remove(); if (ok) S.share.copied++; } catch (e) {}
  }
  function ensureShareSheet() {
    var d = id('rk855Share'); if (d) return d;
    d = document.createElement('div'); d.id = 'rk855Share'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', '공유 — 보낼 방법 고르기');
    d.innerHTML = '<div class="rk855-sh-card">'
      + '<div class="rk855-sh-hd"><b>공유</b><span>친구·지인·고객에게 보내기</span><button type="button" id="rk855ShareX" aria-label="공유 닫기">✕</button></div>'
      + '<div class="rk855-sh-prev"><span id="rk855SharePrev"></span></div>'
      + '<div class="rk855-sh-row"><input id="rk855ShareTel" type="tel" inputmode="tel" autocomplete="off" placeholder="전화번호 직접 입력 (예: 010-1234-5678)" aria-label="받는 사람 전화번호"><button type="button" id="rk855ShareSms">문자(SMS)로 보내기</button></div>'
      + '<p class="rk855-sh-err" id="rk855ShareErr" hidden></p>'
      + '<div class="rk855-sh-acts"><button type="button" id="rk855ShareApps">다른 앱으로 공유</button><button type="button" id="rk855ShareCopy">내용 복사</button></div>'
      + '<p class="rk855-sh-note">보내기는 직접 누를 때만 실행돼요 — 자동 전송 없음</p></div>';
    (document.body || H).appendChild(d);
    d.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t === d) { closeShare(); return; }
      if (t.closest('#rk855ShareX')) { try { e.preventDefault(); } catch (e0) {} closeShare(); return; }
      if (t.closest('#rk855ShareSms')) { try { e.preventDefault(); } catch (e1) {} shareSms(); return; }
      if (t.closest('#rk855ShareApps')) { try { e.preventDefault(); } catch (e2) {} shareApps(); return; }
      if (t.closest('#rk855ShareCopy')) { try { e.preventDefault(); } catch (e3) {} shareCopy(); return; }
    });
    return d;
  }
  function openShareSheet(msg) {
    if (!msg) return false;
    var t = txt(msg.querySelector('.tr-bub'));
    var who = msg.classList.contains('ai') ? '레키' : '나';
    S.share.msg = msg; S.share.text = t; S.share.who = who; S.share.n++;
    var d = ensureShareSheet();
    var pv = id('rk855SharePrev'); if (pv) pv.textContent = oneLine(who + ': ' + t, 90);
    var er = id('rk855ShareErr'); if (er) er.hidden = true;
    d.hidden = false; S.share.open = true;
    log('ShareSheet', { n: S.share.n, at: now() });
    return true;
  }
  function closeShare() { var d = id('rk855Share'); if (d) d.hidden = true; S.share.open = false; }
  function sharePayloadText() { var t = S.share.text || ''; return S.share.who ? (S.share.who + ': ' + t) : t; }
  function shareDigits(s) { return String(s || '').replace(/[^0-9+]/g, ''); }
  function shareSms() {
    var inp = id('rk855ShareTel'); var er = id('rk855ShareErr');
    var digits = shareDigits(inp ? inp.value : '');
    if (digits.replace(/\D/g, '').length < 8) {
      S.share.smsErr = (S.share.smsErr || 0) + 1;
      if (er) { er.textContent = '전화번호를 입력해 주세요 (예: 010-1234-5678)'; er.hidden = false; }
      try { if (inp) inp.focus(); } catch (e0) {}
      return false;
    }
    var href = 'sms:' + digits + '?body=' + encodeURIComponent(sharePayloadText());
    S.share.smsN = (S.share.smsN || 0) + 1; S.share.lastHref = href; S.share.mode = 'sms';
    try { var a = document.createElement('a'); a.href = href; a.style.display = 'none'; (document.body || H).appendChild(a); a.click(); setTimeout(function () { try { a.remove(); } catch (e1) {} }, 300); } catch (e2) {}
    if (er) er.hidden = true;
    toast855('문자 앱으로 이동했어요 — 보내기는 직접 눌러 주세요');
    log('ShareSms', { to: digits, n: S.share.smsN, at: now() });
    return true;
  }
  function shareApps() {
    S.share.appsN = (S.share.appsN || 0) + 1;
    var payload = { title: '렉카연대 대화', text: sharePayloadText() };
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        S.share.mode = 'share';
        var pr = navigator.share(payload);
        if (pr && pr.catch) pr.catch(function () { S.share.canceled = (S.share.canceled || 0) + 1; });
        toast855('공유 시트를 열었어요');
        log('ShareApps', { mode: 'share', n: S.share.appsN, at: now() });
        return true;
      } catch (e0) {}
    }
    S.share.mode = 'no-share';
    toast855('이 환경에서는 앱 공유가 안 돼요 — «내용 복사»로 보내 주세요');
    log('ShareApps', { mode: 'none', n: S.share.appsN, at: now() });
    return false;
  }
  function shareCopy() {
    S.share.copyN = (S.share.copyN || 0) + 1; S.share.mode = 'copy';
    var t = sharePayloadText();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () { S.share.copied++; }, function () { legacyCopy(t); });
      } else legacyCopy(t);
    } catch (e1) { legacyCopy(t); }
    toast855('내용을 복사했어요 — 보내고 싶은 곳에 붙여넣으세요');
    log('ShareCopy', { n: S.share.copyN, at: now() });
    return true;
  }
  function doShare(msg) { return openShareSheet(msg); }
  function swipeBind() {
    var box = id('bubbles'); if (!box || box.__rk855sw) return;
    box.__rk855sw = 1;
    function clearLp() { if (SW.lp) { clearTimeout(SW.lp); SW.lp = 0; } }
    box.addEventListener('pointerdown', function (e) {
      try {
        if (e.target && e.target.closest && e.target.closest('button,a,input,label,#rk854Album,.tr-bub-photo')) return;
        var m = e.target && e.target.closest ? e.target.closest('.tr-msg') : null;
        if (!m || m.classList.contains('sys')) return;
        SW.on = true; SW.x = e.clientX; SW.y = e.clientY; SW.msg = m; SW.lock = ''; SW.dx = 0; SW.fired = false; SW.t0 = now();
        clearLp();
        SW.lp = setTimeout(function () {
          SW.lp = 0;
          if (!SW.on || !SW.msg || SW.lock) return;
          /* v860g 7번 (#191384·#191396) — 길게 누르기(450ms)는 카톡처럼 «복사»로 통일(rk-v860g.js). 답장 인용은 건너뛴다 */
          if (window.__rk860g && window.__rk860g.lpCopy) return;
          SW.fired = true;
          if (setReply(SW.msg)) { S.longN = (S.longN || 0) + 1; log('LongPressReply', { n: S.longN, at: now() }); toast855('↩ 답장 — 입력창 위에 붙었어요'); }
        }, LP_MS);
      } catch (e0) {}
    }, true);
    box.addEventListener('pointermove', function (e) {
      if (!SW.on || !SW.msg) return;
      var dx = e.clientX - SW.x, dy = e.clientY - SW.y;
      if (!SW.lock) {
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.2) { SW.lock = 'x'; clearLp(); }
        else if (Math.abs(dy) > 12) { SW.lock = 'y'; clearLp(); }
      }
      if (SW.lock !== 'x') return;
      SW.dx = dx;
      var m = SW.msg;
      ensureSwBtns(m);
      var cls = dx > 0 ? 'rk855-sw-r' : 'rk855-sw-l';
      if (!m.classList.contains('rk855-swiping')) m.classList.add('rk855-swiping');
      if (!m.classList.contains(cls)) { m.classList.remove('rk855-sw-r', 'rk855-sw-l'); m.classList.add(cls); }
      m.style.setProperty('--rk855-sw', Math.max(-64, Math.min(64, dx)) + 'px');
    }, true);
    function end(e) {
      if (!SW.on) return;
      clearLp();
      var m = SW.msg, dx = SW.dx, fired = SW.fired, lock = SW.lock;
      if (m) { m.classList.remove('rk855-swiping', 'rk855-sw-r', 'rk855-sw-l'); try { m.style.removeProperty('--rk855-sw'); } catch (e0) {} }
      SW.on = false; SW.msg = null;
      if (fired || lock !== 'x') return;
      if (dx <= -SW_TH) { S.swipes++; askDelete(m); }
      else if (dx >= SW_TH) { S.swipes++; doShare(m); }
    }
    box.addEventListener('pointerup', end, true);
    box.addEventListener('pointercancel', end, true);
  }
  /* 전송 시 답장 인용 부착 (capture — talk-mode submitInput 보다 먼저) */
  function submitBind() {
    var ib = id('inputBar'); if (!ib || ib.__rk855sub) return;
    ib.__rk855sub = 1;
    ib.addEventListener('submit', function (e) {
      if (!S.reply) return;
      var inp = id('textInput');
      var v = inp ? String(inp.value || '').trim() : '';
      if (!inp || !v) return;
      var q0 = S.reply.text.replace(/"/g, '');
      inp.value = '↩ "' + q0 + '" — ' + v;
      S.replySent++;
      log('ReplySend', { n: S.replySent, at: now() });
      clearReply();
    }, true);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [A1] 만능 카메라 — 분석 패널 [닫기] 복구 · 촬영 전 기본 닫힘
     ══════════════════════════════════════════════════════════════════════════ */
  function anaPanel() { return id('ctCamAnaPanel'); }
  function anaIsOpen() { var p = anaPanel(); return !!(p && p.classList.contains('rk853-open')); }
  function anaForceClose() {
    var p = anaPanel(), tab = id('rk853AnaTab');
    if (!p) return false;
    if (tab && tab.getAttribute('aria-expanded') === 'true') {
      try { tab.click(); return true; } catch (e0) {}
    }
    p.hidden = true; p.classList.remove('rk853-open');
    if (tab) tab.setAttribute('aria-expanded', 'false');
    return true;
  }
  function camTick855() {
    var open = camOpen();
    if (open && !S.cam.was) {
      S.cam.session++; S.cam.openedAt = now(); S.cam.hadAnalysis = false; S.cam.cleanUntil = now() + 1400; S.cam.cleanN = 0;
      S.cam.lastResRef = window.__talkCamLastRes || null;
      S.cam.origin = (H.getAttribute('data-rk854-chat') === '1' || S.inChatRoom || H.getAttribute('data-rk850-chat') === '1') ? 'chat' : 'home';
    }
    if (open && now() < (S.cam.cleanUntil || 0) && camShots().length === 0 && !camAnalyzing()) {
      var pp = anaPanel(), tb = id('rk853AnaTab');
      var openNow = !!(pp && (!pp.hidden || anaIsOpen() || (tb && tb.getAttribute('aria-expanded') === 'true')));
      if (openNow) { anaForceClose(); S.cam.preClosed++; S.cam.cleanN++; log('CamPreClosed', { at: now(), n: S.cam.preClosed }); }
    }
    if (open) {
      if (camAnalyzing()) S.cam.hadAnalysis = true;
      try { if (window.__talkCamLastRes && window.__talkCamLastRes !== S.cam.lastResRef) { S.cam.lastResRef = window.__talkCamLastRes; S.cam.hadAnalysis = true; } } catch (eR0) {}
    }
    if (!open && S.cam.was) {
      log('CamClose', { at: now(), origin: S.cam.origin, hadAnalysis: !!S.cam.hadAnalysis });
      /* #184841 · #184853 — 진입 출발지 LIFO, 단 AI 분석을 마쳤으면 결과를 들고 대화방으로 자동 복귀 */
      if (S.cam.hadAnalysis) {
        S.cam.returnedChat = (S.cam.returnedChat || 0) + 1;
        log('CamReturnChat', { origin: S.cam.origin, n: S.cam.returnedChat, at: now() });
        setTimeout(function () { try { if (!chatVisible() && window.__rk816o && window.__rk816o.openChat) window.__rk816o.openChat(); } catch (e1) {} }, 50);
        setTimeout(function () { try { if (!chatVisible() && window.__rk816o && window.__rk816o.openChat) window.__rk816o.openChat(); } catch (e2) {} }, 420);
      } else if (S.cam.origin === 'chat') {
        setTimeout(function () { try { if (!chatVisible() && window.__rk816o && window.__rk816o.openChat) window.__rk816o.openChat(); } catch (e3) {} }, 50);
      }
    }
    S.cam.was = open;
  }
  /* [닫기] 클릭 — v853 안 닫히던 원인(anaOpen 잔존) 제거 */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#ctCamAnaPanel .ct-ana-x')) {
      try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e0) {}
      anaForceClose();
      S.cam.closed++; log('AnaClosed', { n: S.cam.closed, at: now() });
      return;
    }
  }, true);

  /* ══════════════════════════════════════════════════════════════════════════
     [A3] [+] 4칸 팝업 — SVG 선 아이콘 · 입력창 바로 위 밀착 · 네이티브 placeholder 삭제
     ══════════════════════════════════════════════════════════════════════════ */
  function plusTick() {
    var pop = id('rk854PlusPop'); if (!pop) return;
    qa('[data-rk854-pp]', pop).forEach(function (b) {
      var k = b.getAttribute('data-rk854-pp');
      var bb = b.querySelector('b');
      if (bb && bb.getAttribute('data-rk855-svg') !== k && PLUS_IC[k]) {
        bb.innerHTML = PLUS_IC[k];
        bb.setAttribute('data-rk855-svg', k);
        bb.classList.add('rk855-psvg');
        S.plus.icons++; log('PlusIcon', { k: k, n: S.plus.icons, at: now() });
      }
    });
    if (!pop.hidden) {
      var ib = id('inputBar');
      if (ib) {
        var r = ib.getBoundingClientRect();
        var vv = window.visualViewport;
        var vh = (vv && vv.height) || innerHeight;
        var vt = (vv && vv.offsetTop) || 0;
        var b = Math.max(8, Math.round(vh + vt - r.top + 8));
        var cur = parseInt(pop.style.getPropertyValue('bottom') || '0', 10);
        if (cur !== b) { pop.style.setProperty('bottom', b + 'px', 'important'); S.plus.placed++; S.plus.lastBottom = b; }
      }
    }
  }
  function phTick() {
    var inp = id('textInput'); if (!inp) return;
    if (inp.getAttribute('placeholder')) { inp.setAttribute('placeholder', ''); S.ph.cleared++; log('PhCleared', { n: S.ph.cleared, at: now() }); }
    if (S.chatVis && S.bar) {
      var rk = window.__rk851;
      if (rk && typeof rk.state === 'function' && typeof rk.restart === 'function') {
        var stt = rk.state();
        if (!stt.on && !String(inp.value || '').trim() && document.activeElement !== inp && (now() - (S.ph.lastTry || 0) > 420)) {
          S.ph.lastTry = now();
          if (rk.restart()) { S.ph.restarts++; log('PhRestart', { n: S.ph.restarts, at: now() }); }
        }
      }
    }
    /* 팝업 열림 카운트 */
    var pop = id('rk854PlusPop');
    if (pop && !pop.hidden && !S.plus.wasOpen) { S.plus.opens++; }
    S.plus.wasOpen = !!(pop && !pop.hidden);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [A6] YouTube 명령 꼬리 제거 — "틀어달라고 · 틀어줘 · 보여줘"
     ══════════════════════════════════════════════════════════════════════════ */
  var YT_TAIL_RE = /(?:틀어\s*달라고|틀어\s*달라|틀어\s*주세요|틀어\s*줘요|틀어\s*줄래(?:요)?|틀어\s*줘봐|틀어\s*봐\s*줘|틀어\s*줘라|틀어\s*주라|틀어\s*라|보여\s*달라고|보여\s*주세요|보여\s*줘요|들려\s*달라고|들려\s*주세요|재생\s*해\s*달라고|재생\s*해\s*주세요|틀어\s*줘|보여\s*줘|틀어|보여|재생\s*해\s*줘|재생\s*해|들려\s*줘|들려|재생)\s*[.!?~…]*\s*$/;
  function ytTailFix(text) {
    var s = String(text == null ? '' : text);
    if (!/(유튜브|유투브|youtube)/i.test(s)) return s;
    var out = s;
    for (var i = 0; i < 3; i++) {
      var m = out.match(YT_TAIL_RE);
      if (!m) break;
      var tail = String(m[0]).trim().replace(/[.!?~…]+$/g, '').trim();
      /* 꼬리 «틀어달라고·틀어줘라·보여달라고» 는 명령 인식이 깨지지 않게 표준 동사 «틀어줘 / 보여줘» 로 치환
         → 그 다음 parseYoutubeQuery 가 «틀어줘/보여줘» 를 깨끗이 걷어내 검색어에 꼬리가 남지 않는다 */
      var canon = /보여/.test(tail) ? '보여줘' : '틀어줘';
      var head = out.slice(0, m.index).replace(/\s+$/g, '');
      var n = (head ? (head + ' ') : '') + canon;
      if (n === out) break;
      out = n;
    }
    return out;
  }
  function wrapHandle() {
    var T = window.__talk; if (!T || !T.handleUserText || T.handleUserText.__rk855) return false;
    var orig = T.handleUserText;
    var wrapped = function (text, opts) {
      var t0 = String(text == null ? '' : text);
      try { if (sigPut(t0)) return; } catch (eSg0) { log('ErrSign', String(eSg0)); }
      var t1 = ytTailFix(t0);
      if (t1 !== t0) { S.yt.tail++; S.yt.last = t1; log('YtTail', { from: t0.slice(0, 70), to: t1.slice(0, 70), n: S.yt.tail, at: now() }); }
      return orig.call(this, t1, opts);
    };
    wrapped.__rk854 = 1;   /* v854 wrapHandleUserText 가 다시 감싸지 않게 */
    wrapped.__rk855 = 1;
    try { T.handleUserText = wrapped; return true; } catch (e) { return false; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [E] 구난동의서 서명 삽입 발화 — «구난동의서 서명에» · «싸인 동의서에 넣어줘»
         (서명|싸인|사인) + 동의서 + (넣|적용|올려|붙여|채워) → ① «현장 서류 화면을 열게요» 반복 차단
         ② 저장된 서명 있으면 구난동의서 서명란에 실제 삽입 ③ 없으면 안내 + 서명 패드 바로 열기
     ══════════════════════════════════════════════════════════════════════════ */
  var SIG_KEY = 'rk855_saved_sig_v1';
  function sigCanvasInk(cv) {
    try {
      var c = cv.getContext('2d'); var w = cv.width, h = cv.height; if (!w || !h) return false;
      var d = c.getImageData(0, 0, w, h).data;
      for (var i = 3; i < d.length; i += 16) { if (d[i] > 16) return true; }
    } catch (e) {}
    return false;
  }
  function sigSavedUrl() {
    var cv = id('cnSign');
    try { if (cv && sigCanvasInk(cv)) return cv.toDataURL('image/png'); } catch (e) {}
    try { var ls = localStorage.getItem(SIG_KEY); if (ls && ls.length > 200) return ls; } catch (e1) {}
    return '';
  }
  function sigInkCount(cv) {
    try {
      var w = cv.width, h = cv.height; if (!w || !h) return 0;
      var d = cv.getContext('2d').getImageData(0, 0, w, h).data; var n = 0;
      for (var i = 3; i < d.length; i += 4) { if (d[i] > 8) n++; }
      return n;
    } catch (e) { return 0; }
  }
  /* dsSigPadDone 의 dprU = cv.width / cv.clientWidth 가 12px 레이아웃에서 6×6px 로 축소 복사되는 문제 보정:
     cnSign 잉크가 거의 비어 있으면 패드의 잉크 영역만 잘라 cnSign(300×150) 에 꽉 차게 다시 복사 */
  function fixCnFromPad() {
    try {
      var cv = id('cnSign'), pad = id('dsSigPad'); if (!cv || !pad) return false;
      if (sigInkCount(cv) >= 60) return false;
      var pw = pad.width, ph = pad.height; if (!pw || !ph) return false;
      var dd = pad.getContext('2d').getImageData(0, 0, pw, ph).data;
      var bx0 = pw, by0 = ph, bx1 = -1, by1 = -1;
      for (var yy = 0; yy < ph; yy += 2) { for (var xx = 0; xx < pw; xx += 2) { if (dd[(yy * pw + xx) * 4 + 3] > 8) { if (xx < bx0) bx0 = xx; if (xx > bx1) bx1 = xx; if (yy < by0) by0 = yy; if (yy > by1) by1 = yy; } } }
      if (bx1 <= bx0 || by1 <= by0) return false;
      var sw = bx1 - bx0 + 1, sh = by1 - by0 + 1;
      var sc = Math.min(cv.width / sw, cv.height / sh) * 0.94;
      var dw = sw * sc, dh = sh * sc;
      var ctx = cv.getContext('2d');
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore();
      ctx.drawImage(pad, bx0, by0, sw, sh, (cv.width - dw) / 2, (cv.height - dh) / 2, dw, dh);
      S.sign.fixed = (S.sign.fixed || 0) + 1;
      log('SigFixCn', { n: S.sign.fixed, ink: sigInkCount(cv), at: now() });
      return true;
    } catch (e) { return false; }
  }
  function sigTrack() {
    try {
      var ink = !!window.__talkDSInk;
      if (ink && !S.sign.inkWas) {
        fixCnFromPad();
        var cv = id('cnSign');
        if (cv && cv.width > 0) {
          var u = cv.toDataURL('image/png');
          var prev = ''; try { prev = localStorage.getItem(SIG_KEY) || ''; } catch (e0) {}
          if (u && u.length > 200 && u !== prev) { try { localStorage.setItem(SIG_KEY, u); } catch (e1) {} S.sign.saved++; log('SigSaved', { n: S.sign.saved, at: now() }); }
        }
      }
      S.sign.inkWas = ink;
    } catch (e2) {}
  }
  function rk855Reply(text, reply) {
    var T = window.__talk; if (!T) return;
    var st = T.state;
    try { if (st.rec && T.stopRec) T.stopRec('cancel'); } catch (e0) {}
    try { if (st.speaking && T.stopSpeak) T.stopSpeak(false); } catch (e1) {}
    st.contSilent = 0; st.busy = true; st.thinking = true; st.turns = (st.turns || 0) + 1;
    try { T.noteActivity && T.noteActivity(); } catch (e2) {}
    try { T.updateAuto && T.updateAuto(); } catch (e3) {}
    try { T.updateRekki && T.updateRekki(); } catch (e4) {}
    try { T.addBubble('user', text); } catch (e5) {}
    try { st.history.push({ role: 'user', content: text }); } catch (e6) {}
    st.lastUserText = text;
    try { T.hideTyping && T.hideTyping(); } catch (e7) {}
    st.thinking = false; st.busy = false;
    try { T.addBubble('ai', reply); } catch (e8) {}
    try { st.history.push({ role: 'assistant', content: reply }); } catch (e9) {}
    try { if (T.speak) T.speak(reply, { onDone: function () { try { T.finishTurn && T.finishTurn(); } catch (e10) {} } }); } catch (e11) {}
    log('Reply', { kind: 'sign', at: now() });
  }
  function sigInsert(url) {
    var T = window.__talk; if (!T) return false;
    try {
      if (T.dsSigModalIsOpen && !T.dsSigModalIsOpen()) { try { T.dsOpenSigModal(); S.sign.opened++; } catch (eOp) {} }
      var pad = id('dsSigPad'); if (!pad) return false;
      try {
        var r = pad.getBoundingClientRect();
        var x0 = r.left + r.width * 0.5, y0 = r.top + r.height * 0.5;
        var mk = function (type, x, y) { return new PointerEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 77, pointerType: 'touch', isPrimary: true }); };
        pad.dispatchEvent(mk('pointerdown', x0, y0));
        pad.dispatchEvent(mk('pointermove', x0 + 3, y0 + 2));
        pad.dispatchEvent(mk('pointerup', x0 + 3, y0 + 2));
      } catch (e0) {}
      var im = new Image();
      im.onload = function () {
        try {
          var ctx = pad.getContext('2d');
          var w = pad._sw || 380, h = pad._sh || 220;
          ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, pad.width, pad.height); ctx.restore();
          var dpr = pad.width / Math.max(1, w);
          ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          var sc = Math.min(w / im.width, h / im.height) * 0.92;
          var dw = im.width * sc, dh = im.height * sc;
          ctx.drawImage(im, (w - dw) / 2, (h - dh) / 2, dw, dh);
          ctx.restore();
          try { window.__talkDSSigPad = { ink: true }; } catch (eD) {}
        } catch (e1) { log('SigDrawErr', String(e1)); }
        var dn = id('dsSigDone'); if (dn) { try { dn.click(); } catch (e2) {} }
        try { fixCnFromPad(); } catch (e2b) {}
        S.sign.inserted++; log('SigInserted', { n: S.sign.inserted, at: now() });
      };
      im.onerror = function () { log('SigImgErr', { at: now() }); };
      im.src = url;
      return true;
    } catch (e) { log('SigInsertErr', String(e)); return false; }
  }
  function sigPut(txt) {
    var T = window.__talk; if (!T) return false;
    var s = String(txt || '').replace(/\s+/g, ' ').trim();
    if (!s) return false;
    /* v904 — 72번 «동의서 싸인 띄워 줘» 는 통합 음성 허브(window.__rk904Hub → 122번 3/3 서명란 직행)가 맡는다.
       옛 서명 경로가 같이 열어 구난동의서 문서 세트·옛 서명 패드를 이중으로 띄우지 않게 */
    try { if (window.__rk904Hub && typeof window.__rk904Hub.ownsText === 'function' && window.__rk904Hub.ownsText(s)) return false; } catch (e904g) {}
    if (!/(서명|싸인|사인)/.test(s)) return false;
    if (!/동의서/.test(s)) return false;
    if (/(지워|지우|삭제|비워|빼\s*줘|빼줘|취소)/.test(s)) return false;
    var put = /(넣|적용|올려|붙여|붙이|채워|채우|해\s*줘|해줘|해라|하라고|하라|찍어|써\s*줘)/.test(s);
    var short = s.replace(/\s+/g, '').length <= 16;
    if (!put && !short) return false;
    /* 라우터 «현장 서류 화면을 열게요» 반복 차단 */
    try {
      if (window.RkCommandRouter && typeof window.RkCommandRouter.tryHandle === 'function' && !window.RkCommandRouter.tryHandle.__rk855) {
        var o = window.RkCommandRouter.tryHandle;
        var w = function (t) { var x = String(t || ''); if (/(서명|싸인|사인)/.test(x) && /동의서/.test(x)) return null; return o.apply(this, arguments); };
        w.__rk855 = 1; window.RkCommandRouter.tryHandle = w;
      }
    } catch (eR0) {}
    S.sign.handled++; S.sign.lastText = s; S.sign.at = now();
    /* ② 저장된 최근 서명이 있으면 구난동의서 서명란에 실제 삽입 */
    try { T.openDocSet('consent'); } catch (eO0) {}
    /* 우상단 미니 창으로 뜬 동의서 → 바로 100% 전체 화면으로 펼침(서명란 크기 제대로) */
    var expandConsent = function () { try { var el = document.querySelector('#talkRoot .tr-view.rk854-mini'); if (el) el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); } catch (eEx) {} };
    setTimeout(expandConsent, 80); setTimeout(expandConsent, 400);
    var saved = sigSavedUrl();
    var reply = '';
    if (saved) {
      S.sign.mode = 'saved';
      var started = sigInsert(saved);
      reply = started ? '네! 저장해 둔 서명을 구난동의서 서명란에 넣어 드렸어요. 서명 칸에 잘 보이는지 확인해 주세요.'
        : '아직 그려 둔 서명이 없어요. 서명란에 바로 싸인할 수 있게 열어 드릴게요!';
    } else {
      S.sign.mode = 'pad';
      reply = '아직 그려 둔 서명이 없어요. 서명란에 바로 싸인할 수 있게 열어 드릴게요!';
      var openPad = function () { try { if (!(T.dsSigModalIsOpen && T.dsSigModalIsOpen())) { T.dsOpenSigModal(); S.sign.opened++; log('SigPadOpen', { n: S.sign.opened, at: now() }); } } catch (eP) { log('SigPadErr', String(eP)); } };
      setTimeout(openPad, 40); setTimeout(openPad, 420);
    }
    rk855Reply(s, reply);
    log('SignIntent', { mode: S.sign.mode, inserted: S.sign.inserted, opened: S.sign.opened, handled: S.sign.handled, at: now() });
    return true;
  }
  function signTick() { sigTrack(); }
  function sttLabel() { return S.stt.tier === 1 ? '1차 0원' : (S.stt.tier === 2 ? '2차 고속' : '3차 정밀'); }
  function sttEvent(k, v) { S.stt.events.push({ k: k, v: v || '', tier: S.stt.tier, at: now() }); if (S.stt.events.length > 40) S.stt.events.shift(); }
  function sttPromote(tier, why) {
    tier = Math.max(1, Math.min(3, Number(tier) || 1));
    if (tier <= S.stt.tier) return false;
    S.stt.tier = tier; S.stt.promotions++; S.stt.lastReason = why || '';
    sttEvent('promote', why || ''); log('SttPromote', { tier: tier, why: why, n: S.stt.promotions, at: now() });
    paintTier();
    return true;
  }
  function sttDemote(tier, why) {
    tier = Math.max(1, Math.min(3, Number(tier) || 1));
    if (tier >= S.stt.tier) return false;
    S.stt.tier = tier; S.stt.demotions++; S.stt.lastReason = why || '';
    sttEvent('demote', why || ''); log('SttDemote', { tier: tier, why: why, n: S.stt.demotions, at: now() });
    paintTier();
    return true;
  }
  function paintTier() {
    var l = sttLabel();
    var a = id('rk855Tier'); if (a && a.textContent !== l) a.textContent = l;
    var b = id('rk855StgTier'); if (b && b.textContent !== l) b.textContent = l;
    setAttr('data-rk855-tier', String(S.stt.tier));
  }
  function sttTick() {
    var st = talkState(), t = now();
    var active = !!(st.rec || st.speaking || st.thinking || st.busy);
    if (active) S.stt.lastActiveAt = t;
    if (st.rec && !S.prevRec) { S.stt.recSince = t; }
    if (st.speaking && !S.prevSpeak) { S.stt.speakSince = t; }
    S.prevRec = !!st.rec; S.prevSpeak = !!st.speaking;
    /* 1차(0원) 듣기 3.2초 넘게 무응답 → 2차 고속 자동 승격 */
    if (st.rec && S.stt.tier < 2 && !S.stt.held && S.stt.recSince && (t - S.stt.recSince) > S.stt.promoteMs) {
      sttPromote(2, 'tier1_timeout_' + (t - S.stt.recSince));
    }
    /* 2·3차 상태에서 20~30초 무음 → 자동 1차(0원) 복귀 */
    if (S.stt.tier >= 2 && !active && S.stt.lastActiveAt && (t - S.stt.lastActiveAt) > S.stt.silenceMs) {
      sttDemote(1, 'silence_' + Math.round((t - S.stt.lastActiveAt) / 1000) + 's');
    }
    if (S.lastTier !== S.stt.tier) { S.lastTier = S.stt.tier; log('Tier', { tier: S.stt.tier, at: t }); }
    paintTier();
  }
  function hookTranscribe() {
    var T = window.__talk; if (!T || typeof T.transcribe !== 'function' || T.transcribe.__rk855) return false;
    var orig = T.transcribe;
    var w = function () {
      var tier = S.stt.tier;
      S.stt.calls++;
      sttEvent('transcribe', 'tier' + tier);
      var out;
      try { out = orig.apply(this, arguments); } catch (e) { sttPromote(Math.min(3, tier + 1), 'throw'); throw e; }
      if (out && typeof out.then === 'function') {
        return out.then(function (r) {
          var s = '';
          try { s = (r && typeof r === 'object') ? String(r.text || r.transcript || r.result || '') : String(r || ''); } catch (e0) {}
          S.stt.lastResult = s.slice(0, 60);
          if (s.replace(/\s+/g, '').length < 4) sttPromote(Math.min(3, tier + 1), 'short_result');
          return r;
        }, function (err) { sttPromote(Math.min(3, tier + 1), 'transcribe_error'); throw err; });
      }
      return out;
    };
    w.__rk855 = 1;
    try { T.transcribe = w; log('HookTranscribe', { at: now() }); return true; } catch (e1) { return false; }
  }
  /* 테스트·mock 용 피드 */
  function sttFeed(o) {
    o = o || {};
    if (o.now) S.stt.lastActiveAt = o.now - (o.silence || 0);
    if (o.heard === false || o.confidence != null && o.confidence < 0.4 || (o.len != null && o.len < 4)) sttPromote(Math.min(3, S.stt.tier + 1), 'low_confidence');
    if (o.silentMs != null && S.stt.tier >= 2 && o.silentMs >= S.stt.silenceMs) sttDemote(1, 'silence_' + Math.round(o.silentMs / 1000) + 's');
    return { tier: S.stt.tier };
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [C] 통화 중 상단 보라 바 단순화 — 0:08 → 답변/생각 말풍선 옆 보라 ㅇ 얼굴 위
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureCallTime() {
    var el = id('rk855CallTime'); if (el) return el;
    el = document.createElement('span'); el.id = 'rk855CallTime'; el.hidden = true;
    el.setAttribute('aria-label', '통화 시간');
    el.textContent = '0:00';
    (document.body || H).appendChild(el);
    return el;
  }
  function callTick855() {
    var call = H.getAttribute('data-rk848-call') === '1';
    var el = ensureCallTime(); if (!el) return;
    S.call.inCall = call;
    if (!call) { if (!el.hidden) el.hidden = true; S.call.rowId = ''; return; }
    var tm = id('rk848Timer');
    var s = tm ? txt(tm) : '0:00';
    if (s === '0:00' && !tm) { var c0 = id('rk848Call'); }
    if (el.textContent !== s) el.textContent = s;
    el.hidden = false;
    /* 답변/생각 말풍선 중 맨 아래 보이는 AI 말풍선 찾기 */
    var rows = qa('#bubbles > .tr-msg.ai');
    var row = null;
    for (var i = rows.length - 1; i >= 0; i--) {
      var r = rows[i].getBoundingClientRect(); var cs = getComputedStyle(rows[i]);
      if (r.height > 8 && cs.display !== 'none' && cs.visibility !== 'hidden') { row = rows[i]; break; }
    }
    if (row) {
      el.classList.remove('rk855-ct-free');
      if (el.parentNode !== row) { row.appendChild(el); S.call.moved++; log('CallTimeMoved', { n: S.call.moved, at: now() }); }
      if (!row.classList.contains('rk855-has-ct')) row.classList.add('rk855-has-ct');
      /* 말풍선 옆 보라 ㅇ 얼굴(.rk848-eav, 말풍선 바닥 정렬) 바로 위로 */
      try {
        var eav = row.querySelector('.rk848-eav');
        if (eav) {
          var rr = row.getBoundingClientRect(), er = eav.getBoundingClientRect();
          if (rr.height > 0 && er.height > 0) {
            var tv = Math.round(er.top - rr.top) - 19, lv = Math.round(er.left - rr.left) - 2;
            if (S.call.timeTop !== tv) { el.style.setProperty('--rk855-ct-top', tv + 'px'); el.style.setProperty('--rk855-ct-left', lv + 'px'); S.call.timeTop = tv; }
          }
        }
      } catch (eT0) {}
      S.call.rowId = row.getAttribute('data-id') || 'ai';
    } else {
      if (el.classList.contains('rk855-ct-free') === false) el.classList.add('rk855-ct-free');
      if (el.parentNode !== document.body) document.body.appendChild(el);
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     [A5②] 도로 CCTV — 페이지 칩을 맨 아래 지점 글씨와 안 겹치게 (상단 여백 줄 중앙)
     ══════════════════════════════════════════════════════════════════════════ */
  function cctvTick855() {
    var pg = id('rk854CctvPage'); if (!pg) return;
    var host = q('.tr-view-cctv');
    if (host && viewNow() === 'cctv') {
      var r = pg.getBoundingClientRect();
      if (r.width > 0) S.cctv.pageTop = Math.round(r.top);
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     tick · 시작
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try { barTick(); } catch (e0) { log('ErrBar', String(e0)); }
    try { swipeBind(); submitBind(); } catch (e1) {}
    try { stageTick(); } catch (e2) { log('ErrStage', String(e2)); }
    try { replyTick(); } catch (e3) {}
    try { jumpTick(); } catch (e4) {}
    try { camTick855(); } catch (e5) { log('ErrCam', String(e5)); }
    try { plusTick(); } catch (e6) {}
    try { phTick(); } catch (e7) {}
    try { sttTick(); } catch (e8) { log('ErrStt', String(e8)); }
    try { callTick855(); } catch (e9) { log('ErrCall', String(e9)); }
    try { cctvTick855(); } catch (e10) {}
    try { wrapHandle(); } catch (e11) {}
    try { hookTranscribe(); } catch (e12) {}
    try { signTick(); } catch (e13) {}
    try { clearBtnTick(); } catch (e14) {}
    try { dvTick855(); } catch (e15) {}
  }

  ensureStage(); ensureMini(); ensureDots(); ensureReply(); ensureJump(); ensureCallTime();

  window.__rk855 = {
    ver: V,
    tick: tick,
    state: function () {
      return {
        ver: V, ticks: S.ticks, chatVis: S.chatVis, inputShown: S.inputShown, bar: S.bar,
        voice: S.voice, waveT: S.waveT || '0:00', status: S.status, statusTxt: S.statusTxt,
        stage: S.stage, stageClip: S.stageClip, stageN: S.stageN, mini: S.mini, miniClip: S.miniClip, miniN: S.miniN,
        moves: S.moves, otherView: S.otherView, dots: S.dots,
        reply: S.reply, replyN: S.replyN, replySent: S.replySent, swipes: S.swipes, jump: S.jump, jumpN: S.jumpN,
        plus: JSON.parse(JSON.stringify(S.plus)), ph: JSON.parse(JSON.stringify(S.ph)),
        yt: JSON.parse(JSON.stringify(S.yt)), cam: JSON.parse(JSON.stringify(S.cam)),
        stt: { tier: S.stt.tier, label: sttLabel(), promotions: S.stt.promotions, demotions: S.stt.demotions, calls: S.stt.calls, promoteMs: S.stt.promoteMs, silenceMs: S.stt.silenceMs, lastReason: S.stt.lastReason, lastResult: S.stt.lastResult, events: S.stt.events.slice(-12) },
        call: JSON.parse(JSON.stringify(S.call)),
        statusLog: S.statusLog.slice(-12), log: S.log
      };
    },
    bar: function () {
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(r.right), Math.round(r.bottom)]; };
      var cs = function (e) { return e ? getComputedStyle(e) : null; };
      var top = q('#inputBar .tr-bar-top'), tw = q('#inputBar .tr-typewrap'), inp = id('textInput'), vb = id('rk816sVoiceBtn'), sb = id('sendBtn'), plus = id('rk816sPlusBtn');
      return {
        barAttr: H.getAttribute('data-rk855-bar'), voiceAttr: H.getAttribute('data-rk855-voice') || '',
        chatAttr854: H.getAttribute('data-rk854-chat'), ytMode: H.getAttribute('data-rk848-yt') || '',
        inputBarR: R(id('inputBar')), barTopR: R(top), typeWrapR: R(tw), inputR: R(inp), micR: R(vb), sendR: R(sb), plusR: R(plus),
        barTopH: top ? Math.round(top.getBoundingClientRect().height) : 0,
        barTopBorder: top ? cs(top).borderTopColor : '', barTopBg: top ? String(cs(top).backgroundImage).slice(0, 220) : '',
        micBg: vb ? String(cs(vb).backgroundImage).slice(0, 170) : '', micState: vb ? (vb.getAttribute('data-rk854-mic') || '') : '',
        micDot: (function () { var d = id('rk855MicDot'); return d ? cs(d).backgroundColor : ''; })(),
        sendShown: vis(sb), sendW: sb ? Math.round(sb.getBoundingClientRect().width) : 0, sendH: sb ? Math.round(sb.getBoundingClientRect().height) : 0,
        barBtnsShown: (function () { var b = q('#inputBar .tr-bar-btns'); return b ? cs(b).display !== 'none' && b.getBoundingClientRect().height > 0 : null; })(),
        galShown: vis(id('typeGalBtn')), padShown: vis(id('rk818cPadBtn')), camShown: vis(id('rk816sCamBtn')),
        ph: inp ? inp.getAttribute('placeholder') : null,
        phOverlay: (function () { var e = id('rk851Ph'); if (!e) return null; var r = e.getBoundingClientRect(); return { on: H.getAttribute('data-rk851-ph') === '1', disp: cs(e).display, r: R(e), txt: txt(id('rk851PhTx')) }; })(),
        mist: (function () { var e = id('rk855Mist'); if (!e) return null; var c = cs(e); return { bg: String(c.backgroundImage).slice(0, 160), op: c.opacity, r: R(e) }; })(),
        waveShown: (function () { var e = id('rk855Wave'); return !!(e && !e.hidden && e.getBoundingClientRect().height > 10); })(),
        waveR: R(id('rk855Wave')), waveTime: (id('rk855WaveTime') || {}).textContent || '',
        waveDots: qa('#rk855WaveDots i').length, waveVoice: (id('rk855Wave') || {}).getAttribute ? id('rk855Wave').getAttribute('data-rk855-voice') : '',
        goldShown: (function () { var g = id('rk847Gold'); if (!g) return false; return cs(g).display !== 'none'; })(),
        iw: innerWidth, ih: innerHeight
      };
    },
    wave: function () { var w = id('rk855Wave'); return w ? { hidden: w.hidden, voice: w.getAttribute('data-rk855-voice'), time: (id('rk855WaveTime') || {}).textContent, btns: qa('button', w).map(function (b) { return b.id; }), dots: qa('#rk855WaveDots i').length } : null; },
    stage: function () {
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      var stg = id('rk855Stage'), mini = id('rk855Mini'), sv = id('rk855StgVid'), mv = id('rk855MiniVid'), dots = id('rk855Dots');
      return {
        stageHidden: stg ? stg.hidden : null, stageR: R(stg), videoR: R(sv), clip: sv ? sv.getAttribute('data-rk855-clip') : '', src: sv ? String(sv.currentSrc || sv.src || '').split('/').pop() : '',
        paused: sv ? sv.paused : null, ready: sv ? sv.readyState : null,
        miniHidden: mini ? mini.hidden : null, miniR: R(mini), miniClip: mv ? mv.getAttribute('data-rk855-clip') : '', miniTx: txt(id('rk855MiniTx')),
        stTx: txt(id('rk855StgTx')), stTier: txt(id('rk855StgTier')), tierTx: txt(id('rk855Tier')),
        stAttr: stg ? stg.getAttribute('data-rk855-st') : '', st: S.status, dotsHidden: dots ? dots.hidden : null, dotsR: R(dots),
        moves: S.moves
      };
    },
    status: function () { return { k: S.status, tx: S.statusTxt, n: S.statusN, log: S.statusLog.slice(-10), clock: S.statusLog }; },
    reply: function () {
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      return { active: !!S.reply, text: S.reply ? S.reply.text : '', ai: S.reply ? S.reply.ai : null, n: S.replyN, sent: S.replySent, swipes: S.swipes, longN: S.longN,
        deletes: S.deletes, delAsk: S.delAsk, delAskN: S.delAskN, delCancel: S.delCancel,
        share: { n: S.share.n, mode: S.share.mode, copied: S.share.copied, canceled: S.share.canceled, open: !!S.share.open, smsN: S.share.smsN || 0, appsN: S.share.appsN || 0, copyN: S.share.copyN || 0, smsErr: S.share.smsErr || 0, lastHref: S.share.lastHref || '', text: S.share.text || '', who: S.share.who || '' },
        toastTx: S.toastTx, toastN: S.toastN, shareHidden: (function () { var e = id('rk855Share'); return e ? e.hidden : null; })(), shareR: R(id('rk855Share')),
        sharePrev: txt(id('rk855SharePrev')), shareErrTx: txt(id('rk855ShareErr')), shareErrHidden: (function () { var e = id('rk855ShareErr'); return e ? e.hidden : null; })(),
        shareBtns: qa('#rk855Share button').map(function (b) { return b.id; }),
        delAskHidden: (function () { var e = id('rk855DelAsk'); return e ? e.hidden : null; })(), delAskR: R(id('rk855DelAsk')), delAskTx: txt(id('rk855DelAskTx')), delAskTitle: txt(q('#rk855DelAsk .rk855-da-card b')),
        toastOn: (function () { var e = id('rk855Toast'); return !!(e && e.classList.contains('is-on')); })(), toastR: R(id('rk855Toast')),
        chipHidden: (function () { var e = id('rk855Reply'); return e ? e.hidden : null; })(), chipR: R(id('rk855Reply')), chipTx: txt(id('rk855ReplyTx')),
        jumpHidden: (function () { var e = id('rk855Jump'); return e ? e.hidden : null; })(), jumpR: R(id('rk855Jump')), jumpN: S.jumpN || 0 };
    },
    stt: function () { return { tier: S.stt.tier, label: sttLabel(), promotions: S.stt.promotions, demotions: S.stt.demotions, calls: S.stt.calls, promoteMs: S.stt.promoteMs, silenceMs: S.stt.silenceMs, lastReason: S.stt.lastReason, lastResult: S.stt.lastResult, events: S.stt.events.slice(-16) }; },
    sttSet: function (t) { var x = Math.max(1, Math.min(3, Number(t) || 1)); S.stt.tier = x; paintTier(); sttEvent('set', 'tier' + x); return x; },
    sttFeed: sttFeed,
    sttHold: function (b) { S.stt.held = !!b; return S.stt.held; },
    sttCfg: function (o) { if (o && o.promoteMs) S.stt.promoteMs = o.promoteMs; if (o && o.silenceMs) S.stt.silenceMs = o.silenceMs; return { promoteMs: S.stt.promoteMs, silenceMs: S.stt.silenceMs }; },
    plus: function () {
      var pop = id('rk854PlusPop');
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      return { open: !!(pop && !pop.hidden), popR: R(pop), inputBarR: R(id('inputBar')), bottom: pop ? pop.style.getPropertyValue('bottom') : '',
        svgIds: pop ? qa('[data-rk854-pp] b', pop).map(function (b) { return b.getAttribute('data-rk855-svg') || ''; }) : [],
        hasSvg: pop ? qa('[data-rk854-pp] b svg', pop).length : 0, hasEmoji: pop ? /[📷✏️🖼️🔊]/.test(txt(pop)) : false,
        icons: S.plus.icons, placed: S.plus.placed, opens: S.plus.opens };
    },
    cam: function () {
      var p = anaPanel(), tab = id('rk853AnaTab');
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      var cnt = id('ctCamCount'), cn = id('ctCamCountN'), cm = q('#ctCamCount .ct-count-max');
      return { open: camOpen(), panel: !!p, panelHidden: p ? p.hidden : null, panelCls: p ? p.className : '', ariaExpanded: tab ? tab.getAttribute('aria-expanded') : '',
        origin: S.cam.origin, hadAnalysis: !!S.cam.hadAnalysis, returnedChat: S.cam.returnedChat || 0, chatNow: inChatRoom(), chatVis: S.chatVis,
        panelR: R(p), panelOpen: anaIsOpen(), closedN: S.cam.closed, preClosed: S.cam.preClosed, session: S.cam.session, shots: camShots().length,
        countTx: txt(cnt), countColor: cnt ? getComputedStyle(cnt).color : '', countNColor: cn ? getComputedStyle(cn).color : '', countFill: cn ? getComputedStyle(cn).webkitTextFillColor : '',
        countMaxColor: cm ? getComputedStyle(cm).color : '', countMaxOp: cm ? getComputedStyle(cm).opacity : '' };
    },
    cctv: function () {
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      var pg = id('rk854CctvPage');
      var caps = qa('#cctvGrid .tr-cctv-cap').filter(vis).map(function (c) { return R(c); });
      var pr = R(pg);
      var overlap = false;
      if (pr) caps.forEach(function (cp) { if (cp[0] < pr[0] + pr[2] && pr[0] < cp[0] + cp[2] && cp[1] < pr[1] + pr[3] && pr[1] < cp[1] + cp[3]) overlap = true; });
      return { pageR: pr, pageTx: txt(pg), caps: caps, overlap: overlap, gridR: R(id('cctvGrid')), barR: R(id('rk853CctvBar')) };
    },
    call: function () {
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      var card = id('rk848Call'), face = id('rk848FaceBtn'), meta = q('#rk848Call .rk848-meta'), hist = id('rk850HistBtn'), ct = id('rk855CallTime');
      var cs = function (e) { return e ? getComputedStyle(e) : null; };
      return { inCall: S.call.inCall, moved: S.call.moved, callR: R(card), faceShown: vis(face), metaShown: vis(meta), histShown: vis(hist), histR: R(hist),
        cardBg: card ? String(cs(card).backgroundImage).slice(0, 120) + '|' + cs(card).backgroundColor : '', histBg: hist ? cs(hist).backgroundColor : '', histColor: hist ? cs(hist).color : '',
        time: ct ? txt(ct) : '', timeHidden: ct ? ct.hidden : null, timeR: R(ct), timeInRow: ct ? !!ct.closest('#bubbles .tr-msg.ai') : false, timeFree: ct ? ct.classList.contains('rk855-ct-free') : false,
        rowCls: ct && ct.parentNode && ct.parentNode.classList ? String(ct.parentNode.className) : '', timerTx: txt(id('rk848Timer')) };
    },
    ytTail: ytTailFix,
    dv: function () {
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(r.right)]; };
      var qk = id('rk853DvQuick'); var gn = id('goNow'); var sh = id('dvSheet');
      var steps = qa('#goNow .dv-step').map(function (t) { var r = t.getBoundingClientRect(); var sp = t.querySelector('span'); return { tx: txt(t).slice(0, 22), r: [Math.round(r.left), Math.round(r.width)], sw: sp ? sp.scrollWidth : 0, cw: sp ? sp.clientWidth : 0, clipped: !!(sp && sp.scrollWidth > sp.clientWidth + 1) }; });
      return { open: !!(gn && !gn.hidden), quick: R(qk), quickShown: qk ? getComputedStyle(qk).display !== 'none' : null, quickShowAttr: qk ? qk.getAttribute('data-rk855-show') : '',
        sheetOpen: !!S.dv.sheetOpen, dvSheetHidden: sh ? sh.hidden : null, gnSheetHidden: (id('gnSheet') || {}).hidden,
        icons: qa('#rk853DvQuick [data-rk853-q] b svg').length, emojiLeft: qa('#rk853DvQuick [data-rk853-q] b').map(function (b) { return /[^\x00-\x7F]/.test(b.textContent || '') ? txt(b) : ''; }).filter(Boolean),
        frSvg: !!(q('#dvRekkaFriend .ic svg')), shrSvg: !!(q('#dvRekkaShare .ic svg')), frEmoji: /[^\x00-\x7F]/.test(txt(q('#dvRekkaFriend .ic')) || ''), steps: steps, iconsN: S.dv.icons };
    },
    openShareNow: function () { var rows = qa('#bubbles .tr-msg'); return openShareSheet(rows[rows.length - 1]); },
    clearAll: function () {
      var b = id('rk855ClearAll'), d = id('rk855ClearAsk');
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
      return { btn: !!b, btnOn: b ? b.getAttribute('data-rk855-on') : '', btnR: R(b), askHidden: d ? d.hidden : null, askOpen: !!S.clearAsk, askN: S.clearAskN || 0, cancelN: S.clearCancel || 0, clears: S.clears || 0,
        askTitle: txt(q('#rk855ClearAsk .rk855-ca-card b')), btns: qa('#rk855ClearAsk button').map(function (x) { return x.textContent.trim(); }), askR: R(d) };
    },
    sign: function () { return JSON.parse(JSON.stringify(S.sign)); },
    signPut: sigPut,
    savedSigLen: function () { var u = sigSavedUrl(); return u ? u.length : 0; },
    sigClearSaved: function () { try { localStorage.removeItem(SIG_KEY); } catch (e) {} return true; },
    yt: function () {
      var v = q('.tr-view-youtube'), w = id('ytPlayerWrap'), mic = id('rk816tYtMic');
      var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), Math.round(r.right)]; };
      return { mode: H.getAttribute('data-rk848-yt') || '', mini: H.getAttribute('data-rk854-mini') || '', viewR: R(v), wrapR: R(w), micShown: vis(mic), micZ: mic ? getComputedStyle(mic).zIndex : '', miniZ: v ? getComputedStyle(v).zIndex : '', tail: S.yt.tail, last: S.yt.last, iw: innerWidth };
    }
  };

  tick();
  try { setInterval(tick, 250); } catch (e) {}
})();
