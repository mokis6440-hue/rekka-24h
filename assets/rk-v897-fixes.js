/*! rk-v897-fixes.js — v897 묶음 실동작 (로컬 미리보기 전용 아님 · 실서버 배포)
 *  ────────────────────────────────────────────────────────────────────────────
 *  1f  출동접수 3/3 「접수 확인」 — 하단 두 줄 버튼을 가로 1줄 [← 뒤로] | [접수하기] (38:62) 로 통합
 *        · #rk67Back(원래 #rk67 직속) + #rk67Submit(본문) → #rk897Row (카드 안 본문 밖 고정 줄)
 *        · 단계가 2(3/3)가 아니면 #rk67Back 을 원래 자리(#rk67)로 되돌리고 줄을 치운다
 *  1f-b 단계 전환 번쩍임 0 — 유령 스냅샷·필름 펼침 제거 후 같은 컨테이너 안 짧은 슬라이드 페이드
 *  stage4 상단 50% — 지도 박스(#dvTrack) 좌우 꽉 찬 둥근 카드 · 진입 즉시 타일 재그림
 *        (rAF · 120ms · 320ms · 800ms + #dvTrack ResizeObserver)
 *  1e  + 서랍 «구난동의서» 실서명 카드(캔버스 서명 · 다시 쓰기 · 확인서 PNG → 자체 보관함)
 *        · «현장 사진» 카드 → 자체 보관함(101) / 사진 스택(126) 열기
 *  검증 API: window.__rk897 = { version, state() }
 *  ──────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk897 && window.__rk897.version === '897') return;
  var VERSION = '897';
  var H = document.documentElement;

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }

  var S = {
    ticks: 0, rowBuilds: 0, rowRemoves: 0, swaps: 0, lastStage: -1,
    s4Sched: 0, s4Draws: 0, s4LastDraw: null, roT: 0, roCount: 0, s4VisibleDrawn: false,
    cns: { hasStroke: false, vat: 'ex', agree: false, amount: '', name: '', phone: '', cert: '' },
    certs: 0, voiceOpens: 0, vaultOpens: 0, stackOpens: 0
  };

  function st67() { try { return window.__rk67 && window.__rk67.state ? window.__rk67.state() : null; } catch (e) { return null; } }
  function stageNow() { var s = st67(); return (s && s.open) ? s.stage : -1; }

  /* ══════════════════════════════════════════════════════════════════════════
     1f — 3/3 하단 가로 1줄 바 [← 뒤로] | [접수하기]
     ══════════════════════════════════════════════════════════════════════════ */
  function syncRow() {
    try {
      var st = stageNow();
      var root = id('rk67'), card = id('rk67Card'), body = id('rk67Body');
      var back = id('rk67Back'), sub = id('rk67Submit');
      var row = id('rk897Row');
      if (st === 2 && root && card && body && back && sub) {
        if (!row) {
          row = document.createElement('div');
          row.id = 'rk897Row'; row.className = 'rk897-row';
          row.setAttribute('role', 'group'); row.setAttribute('aria-label', '접수 화면 이동');
          card.appendChild(row);
          S.rowBuilds++;
        }
        /* 자식 순서 — [← 뒤로] (38%) | [접수하기] (62%) */
        while (row.firstChild) row.removeChild(row.firstChild);
        row.appendChild(back);
        row.appendChild(sub);
        var want = '접수하기';
        if (clean(sub.textContent) !== want) sub.textContent = want;
        if (back.getAttribute('aria-label') !== '뒤로 — 이전 단계로') back.setAttribute('aria-label', '뒤로 — 이전 단계로');
      } else if (row) {
        if (back && back.parentNode === row && root) root.appendChild(back);   /* 원래 자리 복귀 */
        try { row.parentNode.removeChild(row); } catch (e0) {}
        S.rowRemoves++;
      }
    } catch (e1) {}
  }

  /* ── 1f-b 단계 전환 — 같은 컨테이너 안 부드러운 교체 ─────────────────── */
  function swapFade() {
    try {
      var body = id('rk67Body'); if (!body) return;
      if (body.classList.contains('rk897-swap')) body.classList.remove('rk897-swap');
      void body.offsetWidth;
      body.classList.add('rk897-swap');
      S.swaps++;
      setTimeout(function () { try { body.classList.remove('rk897-swap'); } catch (e0) {} }, 190);
    } catch (e1) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     stage 4 — 진입 즉시 지도 타일 100% 채움 + 리사이즈 추적
     ══════════════════════════════════════════════════════════════════════════ */
  function drawTrackNow(tag) {
    try {
      var b = id('dvTrack'), mp = id('dvTrackMap');
      if (!b || !mp) return false;
      if (b.getBoundingClientRect().width < 20) return false;
      var ok = false;
      try { if (window.__rk816b && typeof window.__rk816b.drawTrackMap === 'function') { ok = !!window.__rk816b.drawTrackMap(); } } catch (e0) {}
      if (!ok) { try { if (window.__rk816b && window.__rk816b.ready === undefined) {} } catch (e1) {} }
      S.s4Draws++;
      S.s4LastDraw = { tag: tag || '', ok: ok, w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height), tiles: mp.querySelectorAll('img.dv-tile').length, at: now() };
      return ok;
    } catch (e2) { return false; }
  }
  function schedTrackRedraws() {
    try { cancelAnimationFrame(S.s4Sched); } catch (e0) {}
    var run = function (tag) { try { requestAnimationFrame(function () { drawTrackNow(tag + '-raf'); }); } catch (e1) { drawTrackNow(tag); } };
    run('t0');
    [120, 320, 800, 1600].forEach(function (ms) { setTimeout(function () { if (stageNow() === 4) drawTrackNow('t' + ms); }, ms); });
  }
  function installTrackRO() {
    try {
      var b = id('dvTrack'); if (!b || b.__rk897ro || !window.ResizeObserver) return false;
      b.__rk897ro = 1;
      var ro = new ResizeObserver(function () {
        if (S.roT) clearTimeout(S.roT);
        S.roT = setTimeout(function () {
          S.roT = 0; S.roCount++;
          if (stageNow() !== 4) return;
          var w = Math.round(b.getBoundingClientRect().width), h = Math.round(b.getBoundingClientRect().height);
          var last = null; try { last = window.__rk816bTrackMap || null; } catch (e0) {}
          if (!last || last.w !== w || last.h !== h) drawTrackNow('ro');
        }, 50);
      });
      ro.observe(b);
      return true;
    } catch (e1) { return false; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     1e — + 서랍 «구난동의서» 실서명 카드
     ══════════════════════════════════════════════════════════════════════════ */
  function fmtWon(n) { n = Math.round(Number(n) || 0); return n ? n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '원' : '000원'; }

  function paintConsent() {
    var amt = id('rk897CnAmt'), vd = id('rk897CnVatDisp');
    var n = Number(String(S.cns.amount || '').replace(/[^\d]/g, '')) || 0;
    var ex = id('rk897VatEx'), inc = id('rk897VatIn');
    if (ex) { ex.classList.toggle('is-on', S.cns.vat !== 'in'); ex.setAttribute('aria-pressed', S.cns.vat !== 'in' ? 'true' : 'false'); }
    if (inc) { inc.classList.toggle('is-on', S.cns.vat === 'in'); inc.setAttribute('aria-pressed', S.cns.vat === 'in' ? 'true' : 'false'); }
    if (amt) amt.textContent = fmtWon(n);
    if (vd) {
      if (!n) vd.textContent = (S.cns.vat === 'in') ? '부가세 포함' : '부가세 별도';
      else if (S.cns.vat === 'in') vd.textContent = '부가세 포함 (공급가 ' + fmtWon(Math.round(n / 1.1)) + ' · 부가세 ' + fmtWon(Math.round(n - n / 1.1)) + ')';
      else vd.textContent = '부가세 별도 (부가세 ' + fmtWon(Math.round(n * 0.1)) + ' · 포함 합계 ' + fmtWon(Math.round(n * 1.1)) + ')';
    }
  }
  function cnsErr(msg) { var e = id('rk897CnErr'); if (e) { e.hidden = !msg; e.textContent = msg || ''; } }

  function initSig() {
    var cv = id('rk897Sig'); if (!cv || cv.__rk897init) return false;
    var wrap = cv.parentNode;
    var w = wrap ? wrap.clientWidth : 300, h = wrap ? wrap.clientHeight : 150;
    if (w < 40) return false;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 2.6; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b2a45';
    cv.__rk897init = 1;
    var drawing = false, last = null;
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (e0) {}
      drawing = true; last = pos(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(last.x + 0.01, last.y + 0.01); ctx.stroke();
      S.cns.hasStroke = true;
      var hint = id('rk897SigHint'); if (hint) hint.style.display = 'none';
      cnsErr('');
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drawing) return; e.preventDefault();
      var p = pos(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p; S.cns.hasStroke = true;
    });
    var end = function (e) { if (!drawing) return; drawing = false; last = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', end);
    return true;
  }
  function clearSig() {
    var cv = id('rk897Sig'); if (!cv) return;
    var ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height);
    S.cns.hasStroke = false;
    var hint = id('rk897SigHint'); if (hint) hint.style.display = '';
    cnsErr('');
  }

  /* 확인서 PNG 만들기 (720×1040) */
  function buildCertPng() {
    try {
      var W = 720, Hh = 1040;
      var c = document.createElement('canvas'); c.width = W; c.height = Hh;
      var g = c.getContext('2d');
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, Hh);
      g.fillStyle = '#1b6fe0'; g.fillRect(0, 0, W, 108);
      g.fillStyle = '#ffffff'; g.font = '900 40px "Noto Sans KR", sans-serif'; g.textBaseline = 'alphabetic';
      g.fillText('구난·특수작업 동의서', 36, 58);
      g.font = '700 20px "Noto Sans KR", sans-serif'; g.fillStyle = '#dbeafe';
      var d = new Date(); var pad = function (n) { return (n < 10 ? '0' : '') + n; };
      var ds = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
      g.fillText('전국렉카연대 · 현장 전자 서명 · ' + ds, 36, 90);
      var y = 150;
      g.fillStyle = '#0b2a45'; g.font = '800 22px "Noto Sans KR", sans-serif';
      g.fillText('사전 합의 총 작업 비용', 36, y);
      g.font = '900 54px "Noto Sans KR", sans-serif'; g.fillStyle = '#0b3a5c';
      var n = Number(String(S.cns.amount || '').replace(/[^\d]/g, '')) || 0;
      g.fillText(fmtWon(n), 36, y + 62);
      g.font = '700 20px "Noto Sans KR", sans-serif'; g.fillStyle = '#33597a';
      g.fillText(S.cns.vat === 'in' ? '부가세 포함' : '부가세 별도 (부가세 10%)', 36, y + 96);
      y += 140;
      g.strokeStyle = '#e2e8f0'; g.beginPath(); g.moveTo(36, y); g.lineTo(W - 36, y); g.stroke(); y += 36;
      g.fillStyle = '#9f1239'; g.font = '800 22px "Noto Sans KR", sans-serif';
      g.fillText('[작업 중 파손 면책 동의]', 36, y); y += 32;
      g.fillStyle = '#374151'; g.font = '600 19px "Noto Sans KR", sans-serif';
      var wtxt = '구난·크레인 인양 작업 특성상 불가피하게 발생할 수 있는 피견인 차량 및 적재물의 추가 파손(외판·범퍼·하체·서스펜션·액슬·적재물 등)에 대하여 당사의 고의 또는 중대한 과실이 없는 한 책임을 지지 않으며, 이의를 제기하지 않음에 동의합니다.';
      y = wrapText(g, wtxt, 36, y, W - 72, 28);
      y += 24;
      g.fillStyle = '#0b2a45'; g.font = '800 22px "Noto Sans KR", sans-serif';
      g.fillText('현장 확인자 / 차주', 36, y); y += 32;
      g.font = '700 20px "Noto Sans KR", sans-serif'; g.fillStyle = '#1e3a5f';
      g.fillText('성명: ' + (S.cns.name || '—') + '    연락처: ' + (S.cns.phone || '—'), 36, y); y += 24;
      var boxH = 220;
      g.strokeStyle = '#93c5fd'; g.lineWidth = 2; g.strokeRect(36, y, W - 72, boxH);
      var cv = id('rk897Sig');
      if (cv && cv.width) { try { g.drawImage(cv, 44, y + 6, W - 88, boxH - 12); } catch (e1) {} }
      y += boxH + 34;
      g.fillStyle = '#6b7280'; g.font = '600 17px "Noto Sans KR", sans-serif';
      g.fillText('전국렉카연대 · 대표 김태중 · 010-4400-4004 · ' + ds, 36, y);
      return c.toDataURL('image/png');
    } catch (e) { return ''; }
  }
  function wrapText(g, text, x, y, maxW, lh) {
    var words = String(text).split(' '); var line = '';
    for (var i = 0; i < words.length; i++) {
      var t = line + (line ? ' ' : '') + words[i];
      if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); line = words[i]; y += lh; }
      else line = t;
    }
    if (line) { g.fillText(line, x, y); y += lh; }
    return y;
  }

  function saveCert() {
    var agree = id('rk897CnAgree');
    S.cns.agree = !!(agree && agree.checked);
    var amtEl = id('rk897CnAmount'); S.cns.amount = clean(amtEl ? amtEl.value : '');
    if (!S.cns.agree) { var lb = id('rk897CnAgreeLb'); if (lb) lb.classList.add('is-miss'); cnsErr('작업 중 파손 면책 동의에 체크해 주세요.'); return false; }
    if (!S.cns.hasStroke) { cnsErr('아래 전자 서명란에 손가락으로 서명해 주세요.'); return false; }
    cnsErr('');
    var url = buildCertPng();
    if (!url) { cnsErr('확인서 이미지를 만들지 못했어요.'); return false; }
    S.cns.cert = url;
    /* 미리보기 + 내려받기 링크 */
    var box = id('rk897CertBox');
    if (box) {
      var pad = function (n) { return (n < 10 ? '0' : '') + n; }; var d = new Date();
      var fn = '구난특수작업동의서_' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '_' + pad(d.getHours()) + pad(d.getMinutes()) + '.png';
      box.innerHTML = '<img id="rk897CertImg" alt="구난·특수작업 동의서 확인서" src="' + url + '"><div class="row"><span id="rk897CertTx">확인서 저장 중…</span><a id="rk897CertDl" download="' + fn + '" href="' + url + '">PNG 내려받기</a></div>';
      box.hidden = false;
    }
    var tx = id('rk897CertTx'); var st = '자체 보관함(서류)에 저장했어요';
    try {
      if (window.__rk101 && typeof window.__rk101.addDocBlob === 'function') {
        var bin = atob(url.split(',')[1]); var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        var blob = new Blob([arr], { type: 'image/png' });
        window.__rk101.addDocBlob('구난·특수작업 동의서', blob, '현장 서명 확인서').then(function (r) { if (tx) tx.textContent = r ? '자체 보관함(서류)에 저장했어요' : '보관함 저장 실패 — PNG 내려받기로 저장해 주세요'; }, function () { if (tx) tx.textContent = 'PNG 내려받기로 저장해 주세요'; });
      } else { st = '확인서를 만들었어요 — PNG 내려받기로 저장해 주세요'; }
    } catch (e2) { st = '확인서를 만들었어요 — PNG 내려받기로 저장해 주세요'; }
    if (tx) tx.textContent = st;
    S.certs++;
    try { if (window.__rk71Chat && window.__rk71Chat.toast) window.__rk71Chat.toast('서명 완료 · 확인서를 저장했어요'); } catch (e3) {}
    return true;
  }

  /* 현장 사진 카드 — 자체 보관함(101) · 사진 스택(126)
     · 레키톡 대화방(rk71-min)에서는 5탭·보관함 화면이 홈 밖으로 나가면 자동 닫히므로,
       먼저 카드를 접고 레키톡을 닫아 홈으로 나간 뒤 연다. */
  function leaveChatThen(cb) {
    try { if (window.__rk71Chat && window.__rk71Chat.collapseCard) window.__rk71Chat.collapseCard(); } catch (e0) {}
    var inChat = false; try { inChat = document.documentElement.classList.contains('rk71-min'); } catch (e1) {}
    if (inChat) {
      try { var bk = id('rk71Back'); if (bk) bk.click(); } catch (e2) {}
      setTimeout(function () { try { cb(); } catch (e3) {} }, 560);
    } else { setTimeout(function () { try { cb(); } catch (e4) {} }, 60); }
  }
  function openVault() {
    S.vaultOpens++;
    try { if (window.__rk71Chat && window.__rk71Chat.collapseCard) window.__rk71Chat.collapseCard(); } catch (e0) {}
    try {
      if (window.__rk101) {
        if (window.__rk101.holdScreen) window.__rk101.holdScreen(true);   /* 대화방 안에서 열어도 자동 닫힘 0 */
        if (window.__rk101.openVault) window.__rk101.openVault();
        return true;
      }
    } catch (e1) {}
    leaveChatThen(function () { try { if (window.__rk101 && window.__rk101.openVault) window.__rk101.openVault(); } catch (e2) {} });
    return true;
  }
  function openStack() {
    S.stackOpens++;
    var n = 0;
    try {
      if (window.__rk126) {
        var st = window.__rk126.state ? window.__rk126.state() : null;
        n = (st && (st.count != null ? st.count : (st.items ? st.items.length : 0))) || 0;
      }
    } catch (e0) {}
    if (window.__rk126 && n > 0) {
      try { if (window.__rk71Chat && window.__rk71Chat.collapseCard) window.__rk71Chat.collapseCard(); } catch (e0) {}
      try { if (window.__rk871 && typeof window.__rk871.open === 'function') window.__rk871.open(); } catch (e1) {}
      setTimeout(function () { try { window.__rk126.openPicker(); } catch (e2) {} }, 380);
      return true;
    }
    try { if (window.__rk71Chat && window.__rk71Chat.toast) window.__rk71Chat.toast('사진 스택이 비어 있어요 — 자체 보관함을 열었어요'); } catch (e3) {}
    leaveChatThen(function () { try { if (window.__rk101 && window.__rk101.openVault) window.__rk101.openVault(); } catch (e4) {} });
    return false;
  }
  function openVoice105() {
    S.voiceOpens++;
    try { if (window.__rk71Chat && window.__rk71Chat.collapseCard) window.__rk71Chat.collapseCard(); } catch (e0) {}
    try {
      if (window.__rk876 && window.__rk876.open) {
        window.__rk876.open();
        setTimeout(function () { try { if (window.__rk876.state().view !== 'consent') window.__rk876.goto('consent'); } catch (e1) {} }, 60);
        return true;
      }
    } catch (e2) {}
    return false;
  }

  /* 클릭 위임 — 카드 내부 조작 */
  function onDocClick(e) {
    try {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk897VatEx')) { e.preventDefault(); S.cns.vat = 'ex'; paintConsent(); return; }
      if (t.closest('#rk897VatIn')) { e.preventDefault(); S.cns.vat = 'in'; paintConsent(); return; }
      if (t.closest('#rk897SigClear')) { e.preventDefault(); clearSig(); return; }
      if (t.closest('#rk897SigSave')) { e.preventDefault(); saveCert(); return; }
      if (t.closest('#rk897VoiceOpen')) { e.preventDefault(); openVoice105(); return; }
      if (t.closest('[data-rk897-open="vault"]')) { e.preventDefault(); openVault(); return; }
      if (t.closest('[data-rk897-open="stack"]')) { e.preventDefault(); openStack(); return; }
    } catch (e0) {}
  }
  function onDocInput(e) {
    try {
      var t = e.target; if (!t || !t.id) return;
      if (t.id === 'rk897CnAmount') { S.cns.amount = clean(t.value); paintConsent(); }
      else if (t.id === 'rk897CnName') { S.cns.name = clean(t.value); }
      else if (t.id === 'rk897CnPhone') { S.cns.phone = clean(t.value); }
    } catch (e0) {}
  }
  function onDocChange(e) {
    try {
      var t = e.target; if (!t || !t.id) return;
      if (t.id === 'rk897CnAgree') { S.cns.agree = !!t.checked; if (t.checked) { var lb = id('rk897CnAgreeLb'); if (lb) lb.classList.remove('is-miss'); } cnsErr(''); }
    } catch (e0) {}
  }

  /* + 서랍 격자 — 5버튼(3+2 가운데) 클래스 */
  function markPlusGrid() {
    try {
      var g = q('#rk71PlusPop .rk71-plus-grid');
      if (g && !g.classList.contains('rk897-grid')) g.classList.add('rk897-grid');
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     관찰자 · 틱
     ══════════════════════════════════════════════════════════════════════════ */
  function onStageChange(prev, st) {
    if (st === 2) { syncRow(); }
    if (st !== prev && st >= 0) { swapFade(); }
    if (st === 4 && prev !== 4) {
      try { H.setAttribute('data-rk897-s4', '1'); } catch (e0) {}
      installTrackRO();
      schedTrackRedraws();
    }
    if (st !== 4 && st >= 0) { try { H.removeAttribute('data-rk897-s4'); } catch (e1) {} }
    if (st === 4) { try { installTrackRO(); } catch (e2) {} }
  }

  var moBody = null;
  function attachBody() {
    if (moBody) return;
    var b = id('rk67Body'); if (!b) return;
    try {
      moBody = new MutationObserver(function () {
        syncRow();
        var exp = id('rk71Expand'); if (exp) initSig();
      });
      moBody.observe(b, { childList: true });
    } catch (e0) {}
  }
  var moExp = null, lastXCard = null;
  function attachExp() {
    if (moExp) return;
    var exp = id('rk71Expand'); if (!exp) return;
    try {
      moExp = new MutationObserver(function () {
        /* 새 카드가 그려졌을 때만(카드 컨테이너 객체가 바뀔 때) 상태를 초기화 — 내부 글자 갱신에는 반응하지 않는다 */
        var xc = q('.rk71-xcard', exp);
        if (xc && xc !== lastXCard) {
          lastXCard = xc;
          if (id('rk897Sig')) {
            S.cns.hasStroke = false; S.cns.amount = ''; S.cns.vat = 'ex'; S.cns.agree = false; S.cns.name = ''; S.cns.phone = ''; S.cns.cert = '';
            setTimeout(function () { initSig(); paintConsent(); }, 30);
          }
        }
      });
      moExp.observe(exp, { childList: true, subtree: true });
    } catch (e0) {}
  }

  function tick() {
    S.ticks++;
    try {
      var st = stageNow();
      if (st !== S.lastStage) {
        var prev = S.lastStage; S.lastStage = st;
        onStageChange(prev, st);
      }
      if (st === 2) syncRow();
      else if (id('rk897Row')) syncRow();
      if (st === 3) { try { if (id('rk897Row')) syncRow(); } catch (e0) {} }
      attachBody();
      attachExp();
      markPlusGrid();
      if (st === 4 && !id('dvTrack').__rk897ro) installTrackRO();
      /* stage 4: 지도 박스가 처음 보이게 된 순간(width>20) 한 번 더 그려 «오른쪽 절반 흰색» 0 */
      var trk = id('dvTrack');
      if (st === 4 && trk && !S.s4VisibleDrawn && trk.getBoundingClientRect().width >= 20) {
        S.s4VisibleDrawn = true;
        installTrackRO();
        drawTrackNow('visible');
      }
      if (st !== 4) S.s4VisibleDrawn = false;
    } catch (e1) {}
  }

  function init() {
    try { document.addEventListener('click', onDocClick, false); } catch (e0) {}
    try { document.addEventListener('input', onDocInput, true); } catch (e1) {}
    try { document.addEventListener('change', onDocChange, true); } catch (e2) {}
    tick();
    try { setInterval(tick, 110); } catch (e3) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk897 = {
    version: VERSION,
    state: function () {
      var row = id('rk897Row'), back = id('rk67Back'), sub = id('rk67Submit'), cv = id('rk897Sig');
      return {
        version: VERSION, ticks: S.ticks, stage: stageNow(),
        row: row ? { kids: Array.prototype.map.call(row.children, function (c) { return c.id; }), inCard: !!(row.parentNode && row.parentNode.id === 'rk67Card') } : null,
        backParent: back && back.parentNode ? (back.parentNode.id || back.parentNode.className) : '',
        submitText: sub ? clean(sub.textContent) : '', submitParent: sub && sub.parentNode ? (sub.parentNode.id || sub.parentNode.tagName) : '',
        rowBuilds: S.rowBuilds, rowRemoves: S.rowRemoves, swaps: S.swaps,
        s4: { attr: H.getAttribute('data-rk897-s4') || '', draws: S.s4Draws, last: S.s4LastDraw, ro: S.roCount, roInstalled: !!(id('dvTrack') && id('dvTrack').__rk897ro) },
        cns: { hasStroke: S.cns.hasStroke, vat: S.cns.vat, agree: S.cns.agree, amount: S.cns.amount, cert: !!S.cns.cert, sigInit: !!(cv && cv.__rk897init) },
        certs: S.certs, voiceOpens: S.voiceOpens, vaultOpens: S.vaultOpens, stackOpens: S.stackOpens
      };
    }
  };
})();
