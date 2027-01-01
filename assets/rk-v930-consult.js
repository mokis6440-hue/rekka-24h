/*! rk-v930-consult.js — v930 · 250번 「고객 상담 음성·대화 자체 DB」(로컬 전용 · 푸시·배포 없음)
   ──────────────────────────────────────────────────────────────────────────────
   무엇을 하나
    ① 실시간 음성 상담(「말로 다 한다」 #rk104Root · 또는 #rk-vs)이 열리면
       · 「상담 품질 위해 기록돼요 · 내 상담만 보여요」 고지 막대를 띄운다(녹음 고지 필수)
       · 상담이 끝나면 한 건으로 우리 서버(/api/consult/*)에 저장한다
         - 음성 원본: 마이크 녹음(opus webm 24kbps) → R2
         - 전사(글자): 대화 말풍선(#bubbles .tr-msg)에서 나/레키 마디를 그대로
         - 요약·주제·키워드: 서버 규칙 분석(비용 0) · 앱이 넘긴 요약이 있으면 그것
    ② 「상담 기록」 전체 화면 시트 — 내 상담만 목록 · 검색 · 주제 칩 ·
       [▶ 듣기] [보기(전사)] [복사] [삭제] · 상세에서 전체 복사·삭제
    ③ 사생활 경계(246번) — owner 키(앱이 만든 64자리 임의 비밀값)가 같은 사람만 조회·재생·삭제.
       관리자·다른 사람은 볼 수 없다(서버도 owner 불일치 = 404).
    ④ 전화번호·주민번호·카드·이메일·계좌는 서버가 저장 전에 가린다. 원문 전송 0.
    ⑤ 서버에 못 보낸 상담은 이 기기(localStorage)에만 남겨 「이 기기에만 저장됨」으로 보여 준다.
   검증용: window.__rk250 = { ver, state(), open(), close(), back(), list(q), item(id), remove(id),
                              search(q), setOptOut(on), refresh(), analyzeLocal(turns) }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk250 && window.__rk250.ver === '930') return;
  var VER = '930';
  var K_OWNER = 'rk250_owner_v1';
  var K_OPTOUT = 'rk250_optout_v1';
  var K_LOCAL = 'rk250_local_v1';
  var NOTICE = '상담 품질 위해 기록돼요';
  var MAX_TURNS = 200, MAX_TURN_CHARS = 600, MAX_AUDIO_BYTES = 9.5 * 1024 * 1024;
  var WORKER = 'https://rekka-ai-proxy.mokis6440.workers.dev';

  var S = {
    owner: '', optOut: false, open: false, detailId: '', view: 'list', q: '', topic: '전체',
    items: [], stats: { count: 0, seconds: 0, bytes: 0 }, loaded: 0, errors: [],
    rec: { active: false, id: '', startedAt: 0, baseRows: 0, mr: null, stream: null, chunks: [], bytes: 0, mime: '', audioOk: false, audioErr: '' },
    saved: 0, savedLocal: 0, notices: 0, lastSaved: null, histPushed: 0
  };

  /* ── 작은 도우미 ───────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q1(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 80)); if (S.errors.length > 12) S.errors.shift(); } catch (e0) {} }
  function toast(t) {
    try { if (typeof window.setToast === 'function') { window.setToast(String(t)); return; } } catch (e0) {}
    try { if (window.__rk101 && typeof window.__rk101.toast === 'function') { window.__rk101.toast(String(t)); return; } } catch (e1) {}
    try { if (window.__talk && typeof window.__talk.toast === 'function') { window.__talk.toast(String(t)); return; } } catch (e2) {}
  }
  function dayName(d) { return ['일', '월', '화', '수', '목', '금', '토'][d.getDay()]; }
  function fmtDate(ts) {
    try {
      var d = new Date(ts || now()), h = d.getHours(), m = d.getMinutes();
      var ap = h < 12 ? '오전' : '오후', hh = h % 12; if (hh === 0) hh = 12;
      return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + dayName(d) + ') ' + ap + ' ' + hh + ':' + pad2(m);
    } catch (e) { return ''; }
  }
  function fmtDur(ms) {
    var s = Math.max(0, Math.round((Number(ms) || 0) / 1000));
    if (s < 60) return s + '초';
    var m = Math.floor(s / 60), r = s % 60;
    return r ? (m + '분 ' + r + '초') : (m + '분');
  }
  function fmtBytes(b) {
    b = Number(b) || 0;
    if (b < 1024) return b + 'B';
    if (b < 1024 * 1024) return (Math.round(b / 1024)) + 'KB';
    return (Math.round(b / 1048576 * 10) / 10) + 'MB';
  }
  function toastSaved() {
    try { toast('상담 기록 저장됨 — 내 정보 › 상담 기록에서 다시 들어요'); } catch (e) {}
  }

  /* ── owner 키(앱이 만든 임의 비밀값 · 개인정보 아님) ───────────────────── */
  function hex64() {
    var out = '';
    try {
      var a = new Uint8Array(32);
      crypto.getRandomValues(a);
      for (var i = 0; i < a.length; i++) out += ('0' + a[i].toString(16)).slice(-2);
    } catch (e) {
      for (var k = 0; k < 64; k++) out += Math.floor(Math.random() * 16).toString(16);
    }
    return out;
  }
  function ensureOwner() {
    if (S.owner) return S.owner;
    var v = '';
    try { v = localStorage.getItem(K_OWNER) || ''; } catch (e) {}
    if (!/^[a-f0-9]{32,64}$/.test(v)) {
      v = hex64();
      try { localStorage.setItem(K_OWNER, v); } catch (e2) {}
    }
    S.owner = v;
    return v;
  }
  function loadOptOut() { try { S.optOut = localStorage.getItem(K_OPTOUT) === '1'; } catch (e) { S.optOut = false; } return S.optOut; }
  function setOptOut(on) {
    S.optOut = !!on;
    try { localStorage.setItem(K_OPTOUT, S.optOut ? '1' : '0'); } catch (e) {}
    if (S.optOut && S.rec.active) {
      /* 지금 하고 있던 녹음은 버리고 서버 시작 기록도 지운다 */
      abortRecording(true);
    }
    if (!S.optOut && voiceOn() && !S.rec.active) { wasVoice = true; beginConsult(); }
    paintNotice();
    paintSheetHead();
    return S.optOut;
  }

  /* ── API ──────────────────────────────────────────────────────────────── */
  function apiBase() {
    try {
      var h = location.hostname || '';
      if (/^(127\.0\.0\.1|localhost)$/.test(h)) return location.origin;
      if (/^192\.168\./.test(h)) return location.origin;
      return WORKER;
    } catch (e) { return WORKER; }
  }
  function api(path, opt) {
    var url = apiBase() + path;
    var o = Object.assign({ method: 'GET', cache: 'no-store' }, opt || {});
    if (o.body && typeof o.body !== 'string') { o.headers = Object.assign({ 'Content-Type': 'application/json' }, o.headers || {}); o.body = JSON.stringify(o.body); }
    return fetch(url, o).then(function (r) {
      return r.json().then(function (j) { return j; }, function () { return { ok: false, error: 'bad_response', status: r.status }; });
    }, function (e) { return { ok: false, error: 'network', detail: String((e && e.message) || e).slice(0, 80) }; });
  }
  function qs(o) {
    var a = [];
    for (var k in o) if (o[k] != null && o[k] !== '') a.push(encodeURIComponent(k) + '=' + encodeURIComponent(o[k]));
    return a.join('&');
  }

  /* ── 이 기기에만 남기는 대체 저장(서버 실패 시) ─────────────────────────── */
  var TOPICS = [
    ['견인', ['견인', '렉카', '출동', '윈치', '크레인', '구난', '탁송']],
    ['요금', ['요금', '비용', '견적', '금액', '할증', '단가', '요금표']],
    ['사고', ['사고', '추돌', '접촉', '전복', '추락', '긴급']],
    ['보험', ['보험', '삼성화재', '현대해상', '메리츠', '청구']],
    ['배터리', ['배터리', '방전', '점프', '시동']],
    ['타이어', ['타이어', '펑크', '휠']],
    ['정비', ['정비', '수리', '엔진', '오일', '과열']],
    ['서류', ['동의서', '견적서', '계산서', '세금계산서', '청구서', '서명']]
  ];
  function analyzeLocal(turns) {
    var all = '', firstU = '', lastU = '';
    for (var i = 0; i < turns.length; i++) {
      var t = turns[i]; if (!t || !t.text) continue;
      all += ' ' + t.text;
      if (t.role === 'u') { var tx = String(t.text).replace(/\s+/g, ' ').trim(); if (tx) { if (!firstU) firstU = tx; lastU = tx; } }
    }
    var best = '', bestN = 0, kws = [], seen = {};
    for (var k = 0; k < TOPICS.length; k++) {
      var words = TOPICS[k][1], n = 0;
      for (var w = 0; w < words.length; w++) {
        if (all.indexOf(words[w]) >= 0) { n++; if (!seen[words[w]] && kws.length < 8) { seen[words[w]] = 1; kws.push(words[w]); } }
      }
      if (n > bestN) { bestN = n; best = TOPICS[k][0]; }
    }
    var sum = '';
    if (firstU) { sum = firstU.slice(0, 80); if (lastU && lastU !== firstU) sum += ' … ' + lastU.slice(0, 60); }
    if (!sum) sum = '상담 ' + turns.length + '마디';
    return { topic: best || (kws.length ? '일반' : '기타'), keywords: kws, summary: sum };
  }
  function localLoad() { try { var a = JSON.parse(localStorage.getItem(K_LOCAL) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function localSave(a) { try { localStorage.setItem(K_LOCAL, JSON.stringify(a.slice(-30))); } catch (e) {} }
  function localAdd(rec) { var a = localLoad(); a.push(rec); localSave(a); S.savedLocal++; }
  function localRemove(lid) { var a = localLoad().filter(function (x) { return x && x.id !== lid; }); localSave(a); }

  /* ── 음성방 열림/닫힘 감지 ─────────────────────────────────────────────── */
  function voiceOn() {
    try {
      if (document.documentElement.classList.contains('rk104-on')) return true;
      var v = id('rk-vs');
      if (v && !v.hidden && v.classList.contains('on')) return true;
    } catch (e) {}
    return false;
  }

  /* ── 녹음 고지 막대 ────────────────────────────────────────────────────── */
  function noticeHost() { return id('rk104Root') || id('rk-vs') || document.body; }
  function buildNotice() {
    if (id('rk250Notice')) return id('rk250Notice');
    var d = document.createElement('div');
    d.id = 'rk250Notice';
    d.className = 'rk250-notice';
    d.setAttribute('role', 'status');
    d.hidden = true;
    d.innerHTML = '<i class="rk250-dot" aria-hidden="true"></i>'
      + '<span class="rk250-ntx">' + NOTICE + '</span>'
      + '<button type="button" class="rk250-nbtn" id="rk250OpenBtn">상담 기록</button>'
      + '<button type="button" class="rk250-nbtn ghost" id="rk250OffBtn">기록 끄기</button>';
    return d;
  }
  function paintNotice() {
    var host = noticeHost();
    var d = id('rk250Notice');
    if (!d) { d = buildNotice(); }
    var on = voiceOn();
    if (d.parentNode !== host && host) { try { host.appendChild(d); } catch (e) {} }
    var show = on && !S.optOut;
    d.hidden = !show;
    try { document.documentElement.classList.toggle('rk250-notice-on', !!show); } catch (e0) {}
    try { d.classList.toggle('is-rec', !!(show && S.rec.active)); } catch (e1) {}
    var tx = q1('.rk250-ntx', d);
    if (tx) tx.textContent = NOTICE;
    if (show) S.notices++;
  }

  /* ── 녹음 엔진(마이크 → MediaRecorder) ─────────────────────────────────── */
  function pickMime() {
    try {
      if (typeof MediaRecorder === 'undefined') return '';
      var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
      for (var i = 0; i < list.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(list[i])) return list[i];
    } catch (e) {}
    return '';
  }
  function startAudio() {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || typeof MediaRecorder === 'undefined') { S.rec.audioErr = 'no_recorder'; return; }
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(function (stream) {
        if (!S.rec.active) { try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (eT) {} return; }
        var mime = pickMime();
        var mr;
        try { mr = mime ? new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: 24000 }) : new MediaRecorder(stream); }
        catch (eM) { try { mr = new MediaRecorder(stream); } catch (eM2) { S.rec.audioErr = 'recorder_fail'; try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (eT2) {} return; } }
        S.rec.mr = mr; S.rec.stream = stream; S.rec.mime = (mr.mimeType || mime || 'audio/webm');
        mr.ondataavailable = function (ev) {
          try { if (ev.data && ev.data.size) { S.rec.chunks.push(ev.data); S.rec.bytes += ev.data.size; if (S.rec.bytes > MAX_AUDIO_BYTES) stopAudio(); } } catch (eD) {}
        };
        try { mr.start(1000); S.rec.audioOk = true; } catch (eS) { S.rec.audioErr = 'start_fail'; }
      }, function (eG) { S.rec.audioErr = 'mic_denied'; logErr('gum', eG); });
    } catch (e0) { S.rec.audioErr = 'audio_error'; }
  }
  function stopAudio() {
    return new Promise(function (resolve) {
      var mr = S.rec.mr, stream = S.rec.stream;
      if (!mr) { try { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} S.rec.mr = null; S.rec.stream = null; resolve(null); return; }
      var done = 0;
      function fin() {
        if (done) return; done = 1;
        try { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e2) {}
        S.rec.mr = null; S.rec.stream = null;
        try {
          if (!S.rec.chunks.length) { resolve(null); return; }
          resolve(new Blob(S.rec.chunks, { type: S.rec.mime || 'audio/webm' }));
        } catch (e3) { resolve(null); }
      }
      try { mr.onstop = fin; mr.stop(); } catch (e1) { fin(); }
      setTimeout(fin, 1500);
    });
  }
  function blobToB64(blob) {
    return new Promise(function (resolve) {
      try {
        var fr = new FileReader();
        fr.onload = function () { var s = String(fr.result || ''); var ix = s.indexOf(','); resolve(ix >= 0 ? s.slice(ix + 1) : ''); };
        fr.onerror = function () { resolve(''); };
        fr.readAsDataURL(blob);
      } catch (e) { resolve(''); }
    });
  }

  /* ── 말풍선 → 전사(나/레키) ─────────────────────────────────────────────── */
  function cleanBubbleText(bub) {
    try {
      var c = bub.cloneNode(true);
      qa('.rk-sc-card, .rk814f-card, .rk928-gridrow, .rk71-meta, .tr-meta, button, svg, video, img, .rk-bub-meta', c).forEach(function (x) { try { x.parentNode.removeChild(x); } catch (e) {} });
      return String(c.textContent || '').replace(/\s+/g, ' ').trim();
    } catch (e) { return String(bub.textContent || '').replace(/\s+/g, ' ').trim(); }
  }
  function countRows() { var box = id('bubbles'); return box ? box.querySelectorAll(':scope > .tr-msg').length : 0; }
  function collectTurns() {
    var out = [];
    try {
      if (S.rec && S.rec.turns && S.rec.turns.length) return S.rec.turns.slice();
      var box = id('bubbles');
      if (!box) return out;
      var rows = box.querySelectorAll(':scope > .tr-msg');
      for (var i = 0; i < rows.length; i++) {
        var r = rows[i];
        if (r.getAttribute && r.getAttribute('data-rk250-pre') === '1') continue;
        var isU = r.classList.contains('user'), isA = r.classList.contains('ai');
        if (!isU && !isA) continue;
        var tb = r.querySelector('.tr-bub:not(.tr-bub-photo)');
        var tx = tb ? cleanBubbleText(tb) : '';
        if (!tx) continue;
        if (/말씀이 없어서|마이크를 잠시 껐|다시 누르시면 바로 들을게요|듣고 있어요 · 편하게/.test(tx)) continue;
        if (tx.length > MAX_TURN_CHARS) tx = tx.slice(0, MAX_TURN_CHARS - 1) + '…';
        var role = isU ? 'u' : 'a';
        var last = out[out.length - 1];
        if (last && last.role === role && last.text === tx) continue;
        out.push({ role: role, text: tx });
        if (out.length >= MAX_TURNS) break;
      }
    } catch (e) { logErr('collect', e); }
    return out;
  }

  /* ── 상담 시작/마무리 ───────────────────────────────────────────────────── */
  function recTurn(role, raw) {
    try {
      if (!S.rec || !S.rec.active) return;
      var tx = String(raw == null ? '' : raw).replace(/\s+/g, ' ').trim();
      if (!tx) return;
      if (/말씀이 없어서|마이크를 잠시 껐|다시 누르시면 바로 들을게요|듣고 있어요 · 편하게/.test(tx)) return;
      if (tx.length > MAX_TURN_CHARS) tx = tx.slice(0, MAX_TURN_CHARS - 1) + '…';
      var r = (role === 'a' || role === 'ai' || role === 'assistant') ? 'a' : 'u';
      var arr = S.rec.turns || (S.rec.turns = []);
      var last = arr[arr.length - 1];
      if (last && last.role === r && last.text === tx) return;
      if (arr.length >= MAX_TURNS) return;
      arr.push({ role: r, text: tx });
    } catch (e0) {}
  }
  function beginConsult() {
    if (S.rec.active) return;
    S.rec = { active: true, id: '', startedAt: now(), baseRows: countRows(), turns: [], mr: null, stream: null, chunks: [], bytes: 0, mime: '', audioOk: false, audioErr: '' };
    try { S.rec.baseRows = countRows(); } catch (eB) {}
    /* 지금 화면에 이미 있던 말풍선은 이번 상담 것이 아니다 — 표시해 둔다(DOM 대체 수집용) */
    try { qa('#bubbles > .tr-msg').forEach(function (r) { r.setAttribute('data-rk250-pre', '1'); }); } catch (eB2) {}
    api('/api/consult/start', { method: 'POST', body: { owner: ensureOwner(), consent: true, source: 'voice', ver: 'v' + VER } }).then(function (j) {
      if (j && j.ok && j.id) S.rec.id = j.id;
      else logErr('start', j && j.error);
    });
    startAudio();
    paintNotice();
    try { document.documentElement.classList.add('rk250-rec'); } catch (e1) {}
    try { window.dispatchEvent(new CustomEvent('rk250:rec', { detail: { on: true } })); } catch (e2) {}
  }
  function abortRecording(removeServer) {
    var rid = S.rec.id;
    S.rec.active = false;
    stopAudio();
    S.rec.chunks = []; S.rec.bytes = 0; S.rec.id = ''; S.rec.mr = null; S.rec.stream = null;
    try { document.documentElement.classList.remove('rk250-rec'); } catch (e1) {}
    if (removeServer && rid) api('/api/consult/item?' + qs({ owner: ensureOwner(), id: rid }), { method: 'DELETE' });
    paintNotice();
  }
  function finishConsult() {
    if (!S.rec.active) return Promise.resolve({ ok: false, error: 'not_recording' });
    var cur = S.rec;
    cur.active = false;
    try { document.documentElement.classList.remove('rk250-rec'); } catch (e1) {}
    var dur = now() - cur.startedAt;
    var turns = collectTurns();
    return stopAudio().then(function (blob) {
      if (!turns.length) {
        /* 말이 오간 게 없으면(잠깐 열었다 닫은 방) 기록을 만들지 않는다 — 시작만 해 둔 행도 지운다 */
        if (cur.id) api('/api/consult/item?' + qs({ owner: ensureOwner(), id: cur.id }), { method: 'DELETE' });
        paintNotice();
        return { ok: false, error: 'empty' };
      }
      var b64P = (blob && blob.size && blob.size <= MAX_AUDIO_BYTES) ? blobToB64(blob) : Promise.resolve('');
      return b64P.then(function (b64) {
        var chained = cur.id ? Promise.resolve({ ok: true, id: cur.id }) : api('/api/consult/start', { method: 'POST', body: { owner: ensureOwner(), consent: true, source: 'voice', ver: 'v' + VER } });
        return chained.then(function (st) {
          if (!st || !st.ok || !st.id) return saveLocalOnly(cur, turns, dur, blob);
          var cid = st.id, seq = Promise.resolve();
          turns.forEach(function (t) {
            seq = seq.then(function () {
              return api('/api/consult/turn', { method: 'POST', body: { owner: ensureOwner(), id: cid, role: t.role, text: t.text, ts: now() } });
            });
          });
          return seq.then(function () {
            return api('/api/consult/finish', { method: 'POST', body: {
              owner: ensureOwner(), id: cid, durationMs: dur,
              audioB64: b64 || undefined, audioMime: b64 ? (blob.type || cur.mime || 'audio/webm') : undefined
            } });
          }).then(function (fj) {
            if (!fj || !fj.ok) return saveLocalOnly(cur, turns, dur, blob);
            S.saved++;
            S.lastSaved = { id: cid, topic: fj.topic, keywords: fj.keywords, summary: fj.summary, audio: !!fj.audioStored, at: now() };
            toastSaved();
            paintNotice();
            return fj;
          });
        });
      });
    });
  }
  function saveLocalOnly(cur, turns, dur, blob) {
    var an = analyzeLocal(turns);
    var rec = {
      id: 'local-' + now().toString(36), createdAt: cur.startedAt || now(), endedAt: now(), durationMs: dur,
      turns: turns.length, topic: an.topic, keywords: an.keywords, summary: an.summary,
      hasAudio: false, audioBytes: 0, localOnly: true, transcript: turns.map(function (t) { return { role: t.role, text: t.text, ts: 0 }; })
    };
    localAdd(rec);
    S.lastSaved = { id: rec.id, topic: rec.topic, localOnly: true, at: now() };
    S.savedLocal++;
    try { toast('상담 기록을 이 기기에만 저장했어요 (서버 연결 안 됨)'); } catch (e) {}
    paintNotice();
    return { ok: true, offline: true, id: rec.id };
  }

  /* ── 목록/상세 화면 ─────────────────────────────────────────────────────── */
  function buildSheet() {
    if (id('rk250Sheet')) return id('rk250Sheet');
    var d = document.createElement('div');
    d.id = 'rk250Sheet';
    d.className = 'rk250-sheet';
    d.hidden = true;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '상담 기록 — 내 음성·대화 보관함');
    d.innerHTML = ''
      + '<header class="rk250-hd">'
      +   '<button type="button" class="rk250-ibtn" id="rk250Back" aria-label="뒤로 — 상담 기록 닫기">'
      +     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4.5 7.5 12 15 19.5"/></svg>'
      +   '</button>'
      +   '<div class="rk250-ht"><b id="rk250Title">상담 기록</b><span class="rk250-hcnt" id="rk250Cnt">0건</span></div>'
      +   '<button type="button" class="rk250-ibtn" id="rk250Refresh" aria-label="새로고침">'
      +     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>'
      +   '</button>'
      + '</header>'
      + '<div class="rk250-auto" id="rk250AutoRow">'
      +   '<span class="rk250-auto-tx" id="rk250AutoTx">자동 기록 켜짐</span>'
      +   '<button type="button" class="rk250-sw" id="rk250AutoSw" role="switch" aria-checked="true">켜짐</button>'
      + '</div>'
      + '<div class="rk250-body" id="rk250Body">'
      +   '<div class="rk250-search">'
      +     '<input type="search" id="rk250Q" class="rk250-q" placeholder="찾기 — 예: 견인, 보험, 배터리" autocomplete="off" enterkeyhint="search" aria-label="내 상담 찾기">'
      +     '<button type="button" class="rk250-qbtn" id="rk250QBtn">찾기</button>'
      +   '</div>'
      +   '<div class="rk250-chips" id="rk250Chips" role="group" aria-label="주제별 고르기"></div>'
      +   '<p class="rk250-priv"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg> 내 상담만 보여요 · 다른 사람이나 관리자도 볼 수 없어요</p>'
      +   '<div class="rk250-list" id="rk250List"></div>'
      + '</div>'
      + '<section class="rk250-detail" id="rk250Detail" hidden aria-label="상담 하나 보기"></section>';
    (document.body || document.documentElement).appendChild(d);
    return d;
  }
  function ph(text, cls) { return '<div class="rk250-empty ' + (cls || '') + '">' + text + '</div>'; }
  function topicList() {
    var set = { '전체': 1 };
    S.items.forEach(function (it) { if (it.topic) set[it.topic] = 1; });
    return Object.keys(set);
  }
  function filtered() {
    var out = S.items.slice();
    if (S.topic && S.topic !== '전체') out = out.filter(function (x) { return x.topic === S.topic; });
    return out;
  }
  function renderChips() {
    var box = id('rk250Chips'); if (!box) return;
    var list = topicList();
    box.innerHTML = list.map(function (t) {
      return '<button type="button" class="rk250-chip' + (t === S.topic ? ' is-on' : '') + '" data-topic="' + esc(t) + '" aria-pressed="' + (t === S.topic ? 'true' : 'false') + '">' + esc(t) + '</button>';
    }).join('');
  }
  function renderList() {
    var box = id('rk250List'); if (!box) return;
    var items = filtered();
    var cnt = id('rk250Cnt');
    if (cnt) cnt.textContent = (S.q ? ('찾은 ' + items.length + '건') : (S.items.length + '건'));
    if (!items.length) {
      box.innerHTML = S.q
        ? ph('«' + esc(S.q) + '» 로 찾은 상담이 없어요.<br>다른 낱말로 찾아보세요.')
        : ph('아직 상담 기록이 없어요.<br>레키와 음성으로 이야기하면 여기에 차곡차곡 쌓여요.');
      return;
    }
    var html = '';
    items.forEach(function (it) {
      var kws = (it.keywords || []).map(function (k) { return '<span class="rk250-kw">' + esc(k) + '</span>'; }).join('');
      html += '<article class="rk250-card" data-id="' + esc(it.id) + '">'
        + '<button type="button" class="rk250-cmain" data-act="open" data-id="' + esc(it.id) + '" aria-label="상담 보기 — ' + esc(it.summary || '') + '">'
        +   '<span class="rk250-ctop"><b class="rk250-date">' + esc(fmtDate(it.createdAt)) + '</b>'
        +     '<span class="rk250-topic">' + esc(it.topic || '기타') + '</span>'
        +     '<span class="rk250-dur">' + esc(fmtDur(it.durationMs)) + ' · ' + (it.turns || 0) + '마디</span></span>'
        +   '<span class="rk250-sum">' + esc(it.summary || '상담 ' + (it.turns || 0) + '마디') + '</span>'
        +   (it.localOnly ? '<span class="rk250-local">이 기기에만 저장됨</span>' : '')
        +   (kws ? '<span class="rk250-kws">' + kws + '</span>' : '')
        + '</button>'
        + '<div class="rk250-acts">'
        +   (it.hasAudio ? '<button type="button" class="rk250-a" data-act="play" data-id="' + esc(it.id) + '">▶ 듣기</button>' : '<button type="button" class="rk250-a is-off" disabled>소리 없음</button>')
        +   '<button type="button" class="rk250-a" data-act="copy" data-id="' + esc(it.id) + '">복사</button>'
        +   '<button type="button" class="rk250-a danger" data-act="del" data-id="' + esc(it.id) + '">삭제</button>'
        + '</div>'
        + '<div class="rk250-player" hidden></div>'
        + '</article>';
    });
    box.innerHTML = html;
  }
  function findItem(cid) {
    for (var i = 0; i < S.items.length; i++) if (S.items[i].id === cid) return S.items[i];
    return null;
  }
  function fetchItem(cid) {
    var cached = findItem(cid);
    if (cid && cid.indexOf('local-') === 0) {
      var l = localLoad().filter(function (x) { return x && x.id === cid; })[0];
      if (l) return Promise.resolve({ ok: true, item: l, localOnly: true });
      return Promise.resolve({ ok: false, error: 'not_found' });
    }
    return api('/api/consult/item?' + qs({ owner: ensureOwner(), id: cid })).then(function (j) {
      if (j && j.ok && j.item) return j;
      if (cached) return { ok: true, item: cached, metaOnly: true };
      return j || { ok: false, error: 'not_found' };
    });
  }
  function audioSrc(cid) { return apiBase() + '/api/consult/audio?' + qs({ owner: ensureOwner(), id: cid }); }
  function openDetail(cid) {
    S.detailId = cid;
    var sec = id('rk250Detail'), body = id('rk250Body');
    if (!sec) return;
    if (body) body.hidden = true;
    sec.hidden = false;
    var tt = id('rk250Title'); if (tt) tt.textContent = '상담 하나';
    sec.innerHTML = ph('불러오는 중…');
    try { if (typeof window.rkHistPushFn === 'function') { window.rkHistPushFn('rk250-detail', closeDetail); S.histPushed++; } } catch (e0) {}
    fetchItem(cid).then(function (j) {
      if (!j || !j.ok || !j.item) { sec.innerHTML = ph('이 상담을 찾을 수 없어요.'); return; }
      var it = j.item;
      var tr = it.transcript || [];
      var rows = tr.map(function (t) {
        var who = (t.role === 'a') ? '레키' : '나';
        return '<div class="rk250-tr ' + (t.role === 'a' ? 'ai' : 'me') + '"><span class="rk250-who">' + who + '</span><span class="rk250-ttx">' + esc(t.text) + '</span></div>';
      }).join('');
      var kws = (it.keywords || []).map(function (k) { return '<span class="rk250-kw">' + esc(k) + '</span>'; }).join('');
      sec.innerHTML = ''
        + '<div class="rk250-dhd">'
        +   '<div class="rk250-dmeta"><b>' + esc(fmtDate(it.createdAt)) + '</b><span class="rk250-topic">' + esc(it.topic || '기타') + '</span>'
        +   '<span class="rk250-dur">' + esc(fmtDur(it.durationMs)) + ' · ' + (it.turns || tr.length) + '마디</span></div>'
        +   (it.hasAudio && !it.localOnly ? '<div class="rk250-audio"><audio id="rk250Audio" controls preload="metadata" src="' + esc(audioSrc(it.id)) + '"></audio></div>' : '<p class="rk250-noaudio">' + (it.localOnly ? '이 기기에만 저장된 상담 — 소리는 보관되지 않았어요' : '소리 없이 글자로만 저장된 상담이에요') + '</p>')
        +   '<p class="rk250-dsum"><span>요약</span>' + esc(it.summary || '') + '</p>'
        +   (kws ? '<div class="rk250-kws">' + kws + '</div>' : '')
        + '</div>'
        + '<div class="rk250-trlist">' + (rows || ph('전사 글이 없어요.')) + '</div>'
        + '<div class="rk250-dacts">'
        +   '<button type="button" class="rk250-dbtn" id="rk250CopyAll">전체 복사</button>'
        +   '<button type="button" class="rk250-dbtn danger" id="rk250DelOne">삭제</button>'
        +   '<button type="button" class="rk250-dbtn" id="rk250ToList">← 목록으로</button>'
        + '</div>';
      var ca = id('rk250CopyAll'); if (ca) ca.addEventListener('click', function () { copyItem(it); });
      var dl = id('rk250DelOne'); if (dl) dl.addEventListener('click', function () { removeItem(it.id, true); });
      var tl = id('rk250ToList'); if (tl) tl.addEventListener('click', function () { closeDetail(true); });
    });
  }
  function closeDetail(fromUi) {
    if (!S.detailId) return false;
    S.detailId = '';
    var sec = id('rk250Detail'), body = id('rk250Body');
    if (sec) { sec.hidden = true; sec.innerHTML = ''; }
    if (body) body.hidden = false;
    var tt = id('rk250Title'); if (tt) tt.textContent = '상담 기록';
    if (fromUi) { try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk250-detail'); } catch (e0) {} }
    return false;
  }
  function copyText(txt) {
    function ok() { try { toast('복사했어요'); } catch (e) {} }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt).then(ok, fallback); return true; }
    } catch (e1) {}
    fallback();
    function fallback() {
      try {
        var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); document.body.removeChild(ta); ok();
      } catch (e2) {}
    }
    return true;
  }
  function transcriptText(it) {
    var tr = it.transcript || [];
    var head = '[상담 ' + fmtDate(it.createdAt) + ' · ' + (it.topic || '기타') + ' · ' + fmtDur(it.durationMs) + ']\n';
    return head + tr.map(function (t) { return (t.role === 'a' ? '레키: ' : '나: ') + t.text; }).join('\n');
  }
  function copyItem(it) {
    if (it && it.transcript && it.transcript.length) { copyText(transcriptText(it)); return; }
    if (!it) return;
    fetchItem(it.id).then(function (j) { copyText(transcriptText((j && j.item) || it)); });
  }
  function removeItem(cid, fromDetail) {
    var doIt = function () {
      if (cid.indexOf('local-') === 0) { localRemove(cid); afterChange(fromDetail); return; }
      api('/api/consult/item?' + qs({ owner: ensureOwner(), id: cid }), { method: 'DELETE' }).then(function () { afterChange(fromDetail); });
    };
    try {
      if (fromDetail) { doIt(); return; }        /* 상세 안의 삭제는 한 번 누르면 바로(되돌릴 수 없음 안내는 문구로) */
      doIt();
    } catch (e) { doIt(); }
  }
  function afterChange(fromDetail) {
    if (fromDetail) closeDetail(true);
    refresh();
  }
  function renderHead() {
    var cnt = id('rk250Cnt'); if (cnt && !id('rk250Detail')?.hidden) {}
  }
  function paintSheetHead() {
    var sw = id('rk250AutoSw'), tx = id('rk250AutoTx');
    if (sw) { sw.textContent = S.optOut ? '꺼짐' : '켜짐'; sw.setAttribute('aria-checked', S.optOut ? 'false' : 'true'); sw.classList.toggle('off', S.optOut); }
    if (tx) tx.textContent = S.optOut ? '자동 기록 꺼짐' : '자동 기록 켜짐 · ' + NOTICE;
  }
  function refresh() {
    var owner = ensureOwner();
    var local = localLoad().map(function (x) { x.localOnly = true; return x; });
    var sortDesc = function (a, b) { return (b.createdAt || 0) - (a.createdAt || 0); };
    return api('/api/consult/list?' + qs({ owner: owner, q: S.q, limit: 50 })).then(function (j) {
      var items = (j && j.ok && Array.isArray(j.items)) ? j.items : [];
      S.items = items.concat(local).sort(sortDesc);
      S.loaded++;
      if (j && j.ok && j.stats) S.stats = j.stats;
      else S.stats = { count: local.length, seconds: Math.round(local.reduce(function (a, x) { return a + (x.durationMs || 0); }, 0) / 1000), bytes: 0 };
      renderChips(); renderList(); paintSheetHead();
      return { ok: true, items: S.items };
    });
  }
  function openSheet() {
    ensureOwner();
    var sh = buildSheet();
    buildNotice();
    sh.hidden = false;
    S.open = true;
    try { document.documentElement.classList.add('rk250-open'); } catch (e0) {}
    try { if (typeof window.rkHistPushFn === 'function') { window.rkHistPushFn('rk250-consult', function () { closeSheet(); }); S.histPushed++; } } catch (e1) {}
    S.q = ''; S.topic = '전체';
    var qi = id('rk250Q'); if (qi) qi.value = '';
    if (S.detailId) closeDetail(false);
    renderChips(); renderList(); paintSheetHead();
    try { if (sh.scrollTop) sh.scrollTop = 0; } catch (e2) {}
    refresh();
    return true;
  }
  function closeSheet(fromBack) {
    var sh = id('rk250Sheet');
    if (sh) sh.hidden = true;
    S.open = false;
    if (S.detailId) closeDetail(false);
    try { document.documentElement.classList.remove('rk250-open'); } catch (e0) {}
    if (!fromBack) { try { if (window.rkHistWithdraw) window.rkHistWithdraw('rk250-consult'); } catch (e1) {} }
    return false;
  }
  function sheetBack() {
    if (S.detailId) return closeDetail(true);
    return closeSheet(false);
  }

  /* ── 클릭 처리 ──────────────────────────────────────────────────────────── */
  function onSheetClick(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('#rk250Back')) { try { e.preventDefault(); } catch (e0) {} sheetBack(); return; }
    if (t.closest('#rk250Refresh')) { try { e.preventDefault(); } catch (e1) {} refresh(); return; }
    if (t.closest('#rk250QBtn')) { try { e.preventDefault(); } catch (e2) {} doSearch(); return; }
    var sw = t.closest('#rk250AutoSw');
    if (sw) { try { e.preventDefault(); } catch (e3) {} setOptOut(!S.optOut); return; }
    var chip = t.closest('.rk250-chip');
    if (chip) { S.topic = chip.getAttribute('data-topic') || '전체'; renderChips(); renderList(); return; }
    var act = t.closest('[data-act]');
    if (act) {
      var a = act.getAttribute('data-act'), cid = act.getAttribute('data-id');
      if (a === 'open') { openDetail(cid); return; }
      if (a === 'play') { togglePlayer(act, cid); return; }
      if (a === 'copy') { var it = findItem(cid); copyItem(it); return; }
      if (a === 'del') { removeItem(cid, false); return; }
    }
  }
  function doSearch() {
    var qi = id('rk250Q');
    S.q = String((qi && qi.value) || '').trim().slice(0, 40);
    S.topic = '전체';
    refresh();
  }
  function togglePlayer(btn, cid) {
    var card = btn.closest('.rk250-card'); if (!card) return;
    var box = card.querySelector('.rk250-player'); if (!box) return;
    var open = !box.hidden && box.querySelector('audio');
    if (open) { try { box.querySelector('audio').pause(); } catch (e) {} box.hidden = true; box.innerHTML = ''; btn.textContent = '▶ 듣기'; return; }
    box.hidden = false;
    box.innerHTML = '<audio controls preload="metadata" src="' + esc(audioSrc(cid)) + '"></audio>';
    btn.textContent = '■ 접기';
    try { var au = box.querySelector('audio'); if (au && au.play) { var p = au.play(); if (p && p['catch']) p['catch'](function () {}); } } catch (e2) {}
  }

  /* ── 내 정보 카드 ───────────────────────────────────────────────────────── */
  function ensureMyCard() {
    var hub = id('rkHubHubBody');
    if (!hub || id('rk250MyCard')) return;
    var sec = document.createElement('section');
    sec.id = 'rk250MyCard';
    sec.className = 'rk101-pcard rk250-mycard';
    sec.innerHTML = '<div class="rk101-pcard-hd rk250-mhd"><b>상담 기록</b><em>음성·대화 자동 보관</em></div>'
      + '<p class="rk250-mtx">레키와 음성으로 이야기한 내용이 내 상담 보관함에 쌓여요. 내 상담만 보여요.</p>'
      + '<button type="button" class="rk250-mbtn" id="rk250OpenFromHub">상담 기록 열기</button>';
    hub.appendChild(sec);
    var b = id('rk250OpenFromHub'); if (b) b.addEventListener('click', function () { openSheet(); });
  }

  /* ── 화면 감시(음성방 열림/닫힘 · 내 정보 카드) ─────────────────────────── */
  /* 음성방은 열고 닫을 때 class(rk104-on)가 잠깐 깜빡일 수 있다 → 닫힘은 4초 기다렸다가
     그래도 닫혀 있을 때만 상담을 마무리한다(깜빡임에 상담이 둘로 쪼개지지 않게). */
  var wasVoice = false, endTimer = 0;
  function cancelEnd() { if (endTimer) { try { clearTimeout(endTimer); } catch (e) {} endTimer = 0; } }
  function scheduleEnd() {
    cancelEnd();
    endTimer = setTimeout(function () {
      endTimer = 0;
      if (voiceOn()) return;
      try { document.documentElement.classList.remove('rk250-notice-on'); } catch (eN0) {}
      if (S.rec.active) finishConsult(); else paintNotice();
    }, 4000);
  }
  function hookAddBubble() {
    try {
      var t = window.__talk;
      if (!t || typeof t.addBubble !== 'function') return;
      if (t.addBubble.__rk250Wrap) return;
      var orig = t.addBubble;
      var wrapped = function (who, text, opts) {
        try {
          if (S.rec.active && text && (who === 'user' || who === 'ai')) recTurn(who === 'user' ? 'u' : 'a', text);
        } catch (e0) {}
        return orig.apply(this, arguments);
      };
      wrapped.__rk250Wrap = 1;
      t.addBubble = wrapped;
    } catch (e1) {}
  }
  function tick() {
    hookAddBubble();
    var on = voiceOn();
    if (on) {
      cancelEnd();
      if (!wasVoice) { wasVoice = true; if (!S.rec.active && !S.optOut) beginConsult(); else paintNotice(); }
    } else if (wasVoice) {
      wasVoice = false;
      scheduleEnd();
    }
    ensureMyCard();
    if (on && !id('rk250Notice')) paintNotice();
  }

  /* ── 밖으로 내보내는 손잡이 ──────────────────────────────────────────────── */
  function state() {
    return {
      ver: VER, owner: ensureOwner(), optOut: S.optOut, open: S.open, detailId: S.detailId, view: S.open ? (S.detailId ? 'detail' : 'list') : 'closed',
      q: S.q, topic: S.topic, count: S.items.length, shown: filtered().length, stats: S.stats,
      rec: { active: S.rec.active, id: S.rec.id, startedAt: S.rec.startedAt, bytes: S.rec.bytes, audioOk: S.rec.audioOk, audioErr: S.rec.audioErr, mime: S.rec.mime, baseRows: S.rec.baseRows },
      noticeShown: !!(id('rk250Notice') && !id('rk250Notice').hidden), notices: S.notices,
      saved: S.saved, savedLocal: S.savedLocal, lastSaved: S.lastSaved, errors: S.errors.slice(), apiBase: apiBase()
    };
  }
  window.__rk250 = {
    ver: VER,
    state: state,
    open: openSheet,
    close: closeSheet,
    back: sheetBack,
    list: function (q) { S.q = String(q || '').trim(); return refresh().then(function () { return { ok: true, count: S.items.length, items: S.items, shown: filtered().length }; }); },
    search: function (q) { S.q = String(q || '').trim(); S.topic = '전체'; var qi = id('rk250Q'); if (qi) qi.value = S.q; renderChips(); return refresh(); },
    item: fetchItem,
    remove: function (cid) { return new Promise(function (res) { removeItem(cid, false); setTimeout(function () { res({ ok: true }); }, 220); }); },
    setOptOut: setOptOut,
    refresh: refresh,
    analyzeLocal: analyzeLocal,
    collectTurns: function () { return collectTurns(); },
    recordingState: function () { return state().rec; },
    notice: NOTICE
  };

  /* ── 이벤트 연결 ─────────────────────────────────────────────────────────*/
  function wire() {
    buildSheet();
    buildNotice();
    var sh = id('rk250Sheet');
    if (sh) sh.addEventListener('click', onSheetClick);
    var qi = id('rk250Q');
    if (qi) {
      qi.addEventListener('keydown', function (e) { if (e.key === 'Enter') { try { e.preventDefault(); } catch (e0) {} doSearch(); } });
      qi.addEventListener('search', function () { doSearch(); });
    }
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk250OpenBtn')) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} openSheet(); }
      else if (t.closest('#rk250OffBtn')) { try { e.preventDefault(); e.stopPropagation(); } catch (e1) {} setOptOut(true); try { toast('기록을 껐어요 — 상담 기록에서 다시 켤 수 있어요'); } catch (e2) {} }
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && S.open) { sheetBack(); } });
    loadOptOut();
    ensureOwner();
    try {
      new MutationObserver(function () { tick(); }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    } catch (e3) {}
    setInterval(tick, 600);
    tick();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
