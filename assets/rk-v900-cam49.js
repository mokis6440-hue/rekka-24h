/*! rk-v900-cam49.js — 49번 만능 카메라 «분석결과 자동 말림 → 상단 알약» (로컬 미리보기 전용 · 커밋·푸시·배포 전)
   ───────────────────────────────────────────────────────────────────────────────
   ① 분석결과 카드(#rk860zSheet / #rkCam112Bubble)가 열려 있을 때
      카메라 화면 아무 곳이나(카드·하단 4버튼·상단 바·트레이·«톡방으로 연결» 바깥) 터치하면
      자동으로 말려 접힘 → 상단 «● LIVE · 만능 카메라» 알약 오른쪽(× 왼쪽)에
      컴팩트 알약 «● 분석결과 (2/2)» 로 보관.
      · 그 상단 알약을 누르면 다시 펼쳐짐(접기 전 모양 그대로 — 말풍선 6:4 / 전체 확장 모두 유지).
      · 기존 패널 헤더의 음성 토글 스위치(#rk860zTts)와 «v» 확장 버튼(#rkCam112Expand)은 그대로 동작.
      · 접힌 동안에는 카메라 하단 바(갤러리·촬영·음성·메뉴)가 다시 보여 바로 이어 찍을 수 있다.
      · 새 컷이 열리거나(다른 촬영·트레이 탭) 시트가 닫히면 접힘은 자동 해제.
   ② rk-v894-stack126(사진 3겹+숫자 스택) · rk-v896-vault101(촬영 즉시 자체 보관함 자동 저장)은
      기존 그대로 이어 받는다 — 여기서는 접힘 알약의 숫자만 #rk860zSheetNo 와 동기화.
   ③ 레키톡(rk871Room) 메시지·사진 연결·세션 영구 보관은 rk-v871-chat-next.js (v900 훅) 담당.

   검증 API: window.__rk900 = { version, state(), fold(), unfold(), sync(), isFolded() }
   ─────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk900 && window.__rk900.version === '900') return;
  var VERSION = '900';
  var S = {
    folded: false, sheetId: '', folds: 0, autoFolds: 0, unfolds: 0,
    lastNo: '', lastAct: null, built: 0, ticks: 0, ignored: 0
  };

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function H() { return document.documentElement; }
  function camOpen() {
    var c = id('ctCam');
    return !!(c && !c.hidden && c.getAttribute('data-mode') === 'full');
  }
  function sheetOpen() {
    var sh = id('rk860zSheet');
    if (!sh || sh.hidden) return false;
    return sh.classList.contains('is-open') || sh.classList.contains('is-analyzing');
  }
  function sheetIdNow() {
    try { return (window.__rk860zSheet && window.__rk860zSheet.id) || ''; } catch (e) { return ''; }
  }
  function compactNo() {
    var no = id('rk860zSheetNo');
    var raw = no ? String(no.textContent || '') : '';
    return raw.replace(/\s+/g, '');
  }

  /* ── 상단 컴팩트 알약 (#rk860zCamTop 안 — .z-live 오른쪽, × 왼쪽) ─────────── */
  function ensurePill() {
    var top = id('rk860zCamTop');
    if (!top) return null;
    var p = id('rk900FoldPill');
    if (p) return p;
    p = document.createElement('button');
    p.type = 'button';
    p.id = 'rk900FoldPill';
    p.hidden = true;
    p.setAttribute('aria-expanded', 'false');
    p.setAttribute('aria-label', '분석결과 접힘 — 누르면 다시 펼치기');
    p.innerHTML = '<i class="rk900-pp-dot" aria-hidden="true"></i><span class="rk900-pp-tx">분석결과</span> <b class="rk900-pp-no" id="rk900FoldNo"></b>';
    p.addEventListener('pointerdown', function (e) { try { e.stopPropagation(); } catch (e0) {} });
    p.addEventListener('click', function (e) {
      try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
      unfold();
    });
    var live = top.querySelector('.z-live');
    if (live && live.parentNode === top) {
      if (live.nextSibling) top.insertBefore(p, live.nextSibling);
      else top.appendChild(p);
    } else {
      top.appendChild(p);
    }
    S.built++;
    return p;
  }

  function paintNo() {
    var compact = compactNo();
    var nb = id('rk900FoldNo');
    if (nb && nb.textContent !== compact) nb.textContent = compact;
    if (S.lastNo !== compact) S.lastNo = compact;
    var p = id('rk900FoldPill');
    if (p) {
      var lb = '분석결과 ' + compact + ' 접힘 — 누르면 다시 펼치기';
      if (p.getAttribute('aria-label') !== lb) p.setAttribute('aria-label', lb);
    }
  }

  function fold(auto) {
    if (!camOpen() || !sheetOpen() || S.folded) return false;
    ensurePill();
    paintNo();
    S.folded = true;
    S.folds++; if (auto) S.autoFolds++;
    H().setAttribute('data-rk900-fold', '1');
    var p = id('rk900FoldPill');
    if (p) { p.hidden = false; p.setAttribute('aria-expanded', 'false'); }
    S.lastAct = { type: auto ? 'auto-fold' : 'fold', no: S.lastNo, at: now() };
    try { window.__rk900Fold = { folded: true, auto: !!auto, no: S.lastNo, at: now() }; } catch (e0) {}
    return true;
  }
  function clearFold() {
    var was = S.folded;
    S.folded = false;
    try { H().removeAttribute('data-rk900-fold'); } catch (e0) {}
    var p = id('rk900FoldPill');
    if (p) { p.hidden = true; p.setAttribute('aria-expanded', 'true'); }
    return was;
  }
  function unfold() {
    if (!S.folded) return false;
    clearFold();
    S.unfolds++;
    S.lastAct = { type: 'unfold', at: now() };
    try { window.__rk900Fold = { folded: false, at: now() }; } catch (e0) {}
    /* 펼친 뒤 본문 맨 위부터 읽히게 */
    try { var bd = id('rk860zSheetBody'); if (bd) bd.scrollTop = 0; } catch (e1) {}
    return true;
  }

  /* ── 상태 동기화 (폴링 120ms + 옵저버) ──────────────────────────────────── */
  function sync() {
    S.ticks++;
    var open = camOpen() && sheetOpen();
    var p = ensurePill();
    if (!p) return;
    if (!open) {
      if (S.folded) { clearFold(); S.lastAct = { type: 'auto-unfold-closed', at: now() }; }
      if (!p.hidden) p.hidden = true;
      S.sheetId = '';
      return;
    }
    var sid = sheetIdNow();
    if (S.sheetId && sid && sid !== S.sheetId && S.folded) clearFold();   /* 새 컷 → 새 카드는 펼친 채로 */
    if (sid) S.sheetId = sid;
    paintNo();
    if (S.folded) {
      if (p.hidden) p.hidden = false;
      if (p.getAttribute('aria-expanded') !== 'false') p.setAttribute('aria-expanded', 'false');
      if (H().getAttribute('data-rk900-fold') !== '1') H().setAttribute('data-rk900-fold', '1');
    } else {
      if (!p.hidden) p.hidden = true;
      if (H().hasAttribute('data-rk900-fold')) H().removeAttribute('data-rk900-fold');
    }
  }

  /* ── 화면 아무 곳(카드 바깥) 터치 → 자동 말림 ──────────────────────────── */
  var SAFE_SEL = '#rkCam112Bubble, #rk860zSheet .z-sheet-ft, #rk860zCamTop, #rk900FoldPill, #rk860zMenu, #rk860zCamErr, #ctShotStrip, #rk126ToChat, #rk860zBar, #rk860zAutoChip, #ctCamToast, #rk854AlbToast, #rk860zSitChip, #rkCamRekki, #rkCam112Rec';
  var CTRL_SEL = 'button, a, input, textarea, select, label, [role="button"], [contenteditable="true"]';
  function onDocClick(e) {
    if (S.folded) return;
    if (!camOpen() || !sheetOpen()) return;
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest(SAFE_SEL)) { S.ignored++; return; }
    if (t.closest(CTRL_SEL)) { S.ignored++; return; }
    if (!t.closest('#ctCamFrame')) { S.ignored++; return; }
    fold(true);
  }

  function init() {
    ensurePill();
    try { document.addEventListener('click', onDocClick, true); } catch (e0) {}
    try {
      new MutationObserver(function () { try { sync(); } catch (e1) {} })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-rk860z-cam', 'data-rk-cam112-sheet'] });
    } catch (e2) {}
    setInterval(function () { try { sync(); } catch (e3) {} }, 120);
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  function R(el) {
    if (!el) return null;
    var b = el.getBoundingClientRect();
    return { l: Math.round(b.left * 10) / 10, t: Math.round(b.top * 10) / 10, w: Math.round(b.width * 10) / 10, h: Math.round(b.height * 10) / 10, r: Math.round(b.right * 10) / 10, b: Math.round(b.bottom * 10) / 10 };
  }
  function inter(a, b) {
    if (!a || !b) return 0;
    var w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
    return (w > 0 && h > 0) ? Math.round(w * h * 10) / 10 : 0;
  }
  function state() {
    var sh = id('rk860zSheet'), p = id('rk900FoldPill'), live = document.querySelector('#rk860zCamTop .z-live'), x = id('rk860zCamClose');
    var bub = id('rkCam112Bubble'), ft = document.querySelector('#rk860zSheet .z-sheet-ft'), bar = id('rk860zBar');
    var pr = R(p), lr = R(live), xr = R(x);
    var cs = p ? getComputedStyle(p) : null;
    var tx = p ? p.querySelector('.rk900-pp-tx') : null, nb = p ? p.querySelector('.rk900-pp-no') : null;
    return {
      version: VERSION, folded: S.folded, folds: S.folds, autoFolds: S.autoFolds, unfolds: S.unfolds,
      camOpen: camOpen(), sheetOpen: sheetOpen(), sheetId: S.sheetId,
      sheetNo: compactNo(), lastNo: S.lastNo,
      pill: p ? {
        hidden: p.hidden, rect: pr, display: cs ? cs.display : '', pointerEvents: cs ? cs.pointerEvents : '',
        text: String(p.textContent || '').replace(/\s+/g, ' ').trim(),
        tx: tx ? String(tx.textContent || '') : '', no: nb ? String(nb.textContent || '') : '',
        clipped: !!(tx && tx.scrollWidth > tx.clientWidth + 1) || !!(nb && nb.scrollWidth > nb.clientWidth + 1),
        inVp: !!(pr && pr.l >= 0 && pr.t >= 0 && pr.r <= window.innerWidth + 0.5 && pr.b <= window.innerHeight + 0.5),
        overlapLive: inter(pr, lr), overlapClose: inter(pr, xr)
      } : null,
      live: lr, close: xr,
      bubble: { hiddenByCss: !!(bub && cs && false) || (bub ? getComputedStyle(bub).display === 'none' : true), rect: R(bub) },
      footer: { display: ft ? getComputedStyle(ft).display : '', rect: R(ft) },
      bar: { display: bar ? getComputedStyle(bar).display : '', rect: R(bar) },
      htmlFoldAttr: H().getAttribute('data-rk900-fold') || '',
      lastAct: S.lastAct, vw: window.innerWidth, vh: window.innerHeight,
      merge: { sheet: R(sh) }
    };
  }

  window.__rk900 = {
    version: VERSION,
    state: state,
    fold: function () { return fold(false); },
    unfold: unfold,
    isFolded: function () { return S.folded; },
    sync: sync
  };
})();
