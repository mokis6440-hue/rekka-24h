/* ══════════════════════════════════════════════════════════════════════════════
   rk-v816r.js — 38차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시 금지)
     ① CCTV 전체화면 3겹 겹침 해소
        · .cctv-pane1-fallback 이 있으면 #cctv-state(연결 중…) · #cctv-blank 를 숨기고
          폴백 문구를 «실시간 영상이 지금은 어렵습니다» 상태 문구 1개로 통일(버튼 [↻ 다시 찾기])
        · #cctv-stage 에 .rk816r-fb-on 클래스 동기
     ② 공식채널 · 제보영상 — 댓글 입력란 placeholder 를 짧게(«현장 상황 한 줄») 보정
     ③ 3장 세트 [⤢ 크게 보기] — 녹색/빨강 라이브빛 신호등(.rk816r-live) 부착
        · 정상/연결(.is-ok: 은은한 녹색) ↔ 주의/확인(.is-warn: 빨강 — 금액 직접수정 · 부당요금 경고)
     ④ 외국인 대화 2폰 헤더 — «방 TR-XXXXX» + «내 언어 … · 상대 …» 2줄 분리(잘림 0)
     ⑤ 검증용 window.__rk816r.state()
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk816r) return;
  var VERSION = '816r';
  var R = { fbRewrites: 0, liveAdded: 0, headSplit: 0, offPh: 0, imgDead: 0 };

  function q(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ── ① CCTV 전체화면 — 상태 문구 1개만 ───────────────────────────────────── */
  var FB_TXT = '실시간 영상이 지금은 어렵습니다';
  function cctvFix() {
    var st = q('cctv-stage');
    if (!st) return;
    var fb = st.querySelector('.cctv-pane1-fallback');
    st.classList.toggle('rk816r-fb-on', !!fb);
    if (!fb) return;
    var state = q('cctv-state');
    if (state && !state.hidden) state.hidden = true;   /* class rk816k-conn 은 그대로 — CSS [hidden] 규칙이 숨김 */
    var bl = q('cctv-blank');
    if (bl && !bl.hidden) bl.hidden = true;
    fb.classList.add('rk816r-fb');
    var box = fb.querySelector('.rk813-fb-box');
    if (!box) return;
    var p = box.querySelector('p');
    if (p && p.getAttribute('data-rk816r') !== '1') {
      p.setAttribute('data-rk816r', '1');
      p.textContent = FB_TXT;
      R.fbRewrites++;
    }
    var again = box.querySelector('.rk813-fb-again');
    if (again && again.getAttribute('data-rk816r') !== '1') {
      again.setAttribute('data-rk816r', '1');
      again.innerHTML = '↻ 다시 찾기';
      again.setAttribute('aria-label', '실시간 영상 다시 찾기 — 주변 CCTV를 다시 요청합니다');
    }
  }

  /* ── ② 공식채널 · 제보영상 — 댓글 placeholder 짧게 ────────────────────────── */
  function offFix() {
    var inp = q('rkOffCmText');
    if (!inp) return false;
    var ph = inp.getAttribute('placeholder') || '';
    if (ph !== '현장 상황 한 줄') { inp.setAttribute('placeholder', '현장 상황 한 줄'); R.offPh++; }
    return true;
  }

  /* ── ③ 3장 세트 [크게 보기] 라이브빛 신호등 ──────────────────────────────── */
  function fareWarn() {
    try {
      var ow = q('dsOverWarn');
      if (ow && !ow.hidden && String(ow.textContent || '').trim()) return true;
      var amt = q('dsKmAmt');
      if (amt && amt.classList.contains('is-manual')) return true;
    } catch (e0) {}
    return false;
  }
  function fareLive() {
    var btns = document.querySelectorAll('#dsWrap .ds-openbig');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i];
      if (!b.querySelector('.rk816r-live')) {
        var sp = document.createElement('span');
        sp.className = 'rk816r-live'; sp.setAttribute('aria-hidden', 'true');
        sp.innerHTML = '<i class="g"></i><i class="r"></i>';
        b.insertBefore(sp, b.firstChild);
        R.liveAdded++;
      }
    }
    var warn = fareWarn();
    for (var j = 0; j < btns.length; j++) {
      btns[j].classList.toggle('is-warn', warn);
      btns[j].classList.toggle('is-ok', !warn);
      btns[j].setAttribute('data-rk816r-live', warn ? 'warn' : 'ok');
    }
    return { n: btns.length, warn: warn };
  }

  /* ── ④ 외국인 대화 2폰 헤더 — 방 코드 + 언어 2줄 분리 ──────────────────────── */
  function trHeadFix() {
    var p = q('rktRoomStat');
    if (!p) return;
    if (p.querySelectorAll('.rk816r-hl').length === 2) return;
    var t = String(p.textContent || '').replace(/\s+/g, ' ').trim();
    if (t.indexOf('2폰 연동') < 0) return;
    var parts = t.split(' · ');
    if (parts.length < 4) return;
    var l1 = parts.slice(0, 2).join(' · ');
    var l2 = parts.slice(2).join(' · ');
    p.innerHTML = '<span class="rk816r-hl">' + esc(l1) + '</span><span class="rk816r-hl rk816r-hl2">' + esc(l2) + '</span>';
    p.setAttribute('title', t);
    R.headSplit++;
  }

  /* ── ⑥ 좁은 폭(≤345px) 요금표 [📷 번호판 찍기] → [📷 번호판] (입력칸 자리 확보) ── */
  function plateBtnFix() {
    var b = q('dsPlateBtn');
    if (!b) return;
    var narrow = (window.innerWidth || 999) <= 380;
    var want = narrow ? '📷 번호판' : '📷 번호판 찍기';
    if (String(b.textContent || '').trim() !== want) b.textContent = want;
  }

  /* ── 초기화 ──────────────────────────────────────────────────────────────── */
  /* ── ⑦ CCTV 깨진 이미지 아이콘 숨김 (로드 실패 · 빈 src → 어두운 유리 배경만) ── */
  function imgDeadScan() {
    var sh = q('cctv-sheet');
    if (!sh) return;
    var ims = sh.querySelectorAll('img');
    for (var i = 0; i < ims.length; i++) {
      var im = ims[i];
      var src = im.getAttribute('src');
      var dead = !src || (im.complete && (im.naturalWidth || 0) === 0);
      if (dead) {
        if (!im.classList.contains('rk816r-imgdead')) { im.classList.add('rk816r-imgdead'); R.imgDead++; }
      } else if (im.classList.contains('rk816r-imgdead') && (im.naturalWidth || 0) > 0) {
        im.classList.remove('rk816r-imgdead');
      }
    }
  }
  function imgDeadBind() {
    try {
      document.addEventListener('error', function (e) {
        var t = e.target;
        if (t && t.tagName === 'IMG' && t.closest && t.closest('#cctv-sheet')) t.classList.add('rk816r-imgdead');
      }, true);
      document.addEventListener('load', function (e) {
        var t = e.target;
        if (t && t.tagName === 'IMG' && t.closest && t.closest('#cctv-sheet') && (t.naturalWidth || 0) > 0) t.classList.remove('rk816r-imgdead');
      }, true);
    } catch (eL) {}
  }
  function tick() {
    try { cctvFix(); } catch (e0) {}
    try { offFix(); } catch (e1) {}
    try { fareLive(); } catch (e2) {}
    try { trHeadFix(); } catch (e3) {}
    try { plateBtnFix(); } catch (e4) {}
    try { imgDeadScan(); } catch (e5) {}
  }
  function init() { imgDeadBind(); tick(); setInterval(tick, 250); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  /* ── 검증·보조 API ───────────────────────────────────────────────────────── */
  function cctvState() {
    var st = q('cctv-stage');
    var fb = st ? st.querySelector('.cctv-pane1-fallback') : null;
    var s = q('cctv-state');
    var bl = q('cctv-blank');
    var vis = function (e) {
      if (!e) return false;
      if (e.hidden) return false;
      var c = getComputedStyle(e);
      if (c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) === 0) return false;
      var r = e.getBoundingClientRect();
      return r.width > 1 && r.height > 1;
    };
    var fbp = fb ? fb.querySelector('.rk813-fb-box p') : null;
    var fbb = fb ? fb.querySelector('.rk813-fb-again') : null;
    var fbr = fb ? fb.getBoundingClientRect() : null;
    var pr = fbp ? fbp.getBoundingClientRect() : null;
    var br = fbb ? fbb.getBoundingClientRect() : null;
    /* v816r 교정 검증값 — 상단 칩·도로명 라벨과의 여유 / «···» 알약 / 깨진 이미지 / 도구 바 여백 */
    var fbx = fb ? fb.querySelector('.rk813-fb-box') : null;
    var fbxR = fbx ? fbx.getBoundingClientRect() : null;
    var tg = q('cctv-duotoggle'), bd = st ? st.querySelector('.cctv-badges') : null;
    var tgR = tg ? tg.getBoundingClientRect() : null, bdR = bd ? bd.getBoundingClientRect() : null;
    var topB = Math.max(tgR ? tgR.bottom : 0, bdR ? bdR.bottom : 0);
    var pgEl = q('cctv-pg782'), pgCss = pgEl ? getComputedStyle(pgEl) : null;
    var tb = q('rk814-cctvtools'), stR = st ? st.getBoundingClientRect() : null, tbR = tb ? tb.getBoundingClientRect() : null;
    var deadVis = 0, ims = document.querySelectorAll('#cctv-sheet img');
    for (var k = 0; k < ims.length; k++) {
      var im = ims[k];
      if (im.complete && (im.naturalWidth || 0) === 0) {
        var ic = getComputedStyle(im), ir = im.getBoundingClientRect();
        if (ic.visibility !== 'hidden' && ic.display !== 'none' && parseFloat(ic.opacity) > 0 && ir.width > 0) deadVis++;
      }
    }
    return {
      fbBoxTop: fbxR ? Math.round(fbxR.top) : null, fbBoxBottom: fbxR ? Math.round(fbxR.bottom) : null, fbBoxH: fbxR ? Math.round(fbxR.height) : null,
      fbGapTop: (fbxR && topB) ? Math.round(fbxR.top - topB) : null,
      pgShown: !!(pgCss && pgCss.display !== 'none' && pgEl.getBoundingClientRect().width > 0),
      deadVis: deadVis,
      stageTbGap: (stR && tbR) ? Math.round(tbR.top - stR.bottom) : null,
      hasFb: !!fb, fbShown: vis(fb),
      stateHiddenAttr: s ? !!s.hidden : null, stateShown: vis(s),
      stateText: (q('cctv-state-tx') || {}).textContent || '',
      blankShown: vis(bl),
      fbText: fbp ? String(fbp.textContent || '').trim() : '',
      fbBtnText: fbb ? String(fbb.textContent || '').trim() : '',
      // 문구가 위, 버튼이 아래(세로 정렬) — 겹침 0
      fbOrder: (pr && br) ? (br.top >= pr.bottom - 0.5 ? 'column' : 'overlap') : '',
      fbGap: (pr && br) ? Math.round(br.top - pr.bottom) : null,
      fbInStage: !!(fbr && st && fbr.left >= st.getBoundingClientRect().left - 1 && fbr.right <= st.getBoundingClientRect().right + 1 && fbr.top >= st.getBoundingClientRect().top - 1 && fbr.bottom <= st.getBoundingClientRect().bottom + 1),
      count: (vis(fb) ? 1 : 0) + (vis(s) ? 1 : 0) + (vis(bl) ? 1 : 0),
      fbPVis: vis(fbp), fbBtnVis: vis(fbb),
      fbRewrites: R.fbRewrites
    };
  }
  function offState() {
    var sh = q('rkOffSheet');
    if (!sh) return null;
    var card = sh.querySelector('.tr-off-card');
    var inp = q('rkOffCmText'), nm = q('rkOffCmName'), sn = q('rkOffCmSend');
    var R2 = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), h: Math.round(r.height) }; };
    var cv = document.createElement('canvas').getContext('2d');
    function phW(e) {
      var c = getComputedStyle(e, '::placeholder') || getComputedStyle(e);
      cv.font = (c.fontWeight || '800') + ' ' + (c.fontSize || '11px') + ' ' + (c.fontFamily || 'sans-serif');
      return Math.ceil(cv.measureText(e.getAttribute('placeholder') || '').width);
    }
    function inner(e) { var c = getComputedStyle(e); var w = e.getBoundingClientRect().width || e.clientWidth; return Math.round(w - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - parseFloat(c.borderLeftWidth || 0) - parseFloat(c.borderRightWidth || 0)); }
    var sel = sh.querySelector('.tr-off-v.on');
    var cs = card ? getComputedStyle(card) : null;
    return {
      open: !sh.hidden, cardBg: cs ? (cs.backgroundImage || cs.backgroundColor) : '',
      cardColor: cs ? cs.color : '',
      cardR: R2(card), inR: R2(inp), nmR: R2(nm), snR: R2(sn),
      ph: inp ? inp.getAttribute('placeholder') : '',
      phW: inp ? phW(inp) : 0, phInner: inp ? Math.round(inner(inp)) : 0,
      nmPhW: nm ? phW(nm) : 0, nmInner: nm ? Math.round(inner(nm)) : 0,
      sameTop: (inp && nm && sn) ? (Math.abs(inp.getBoundingClientRect().top - nm.getBoundingClientRect().top) <= 1 && Math.abs(inp.getBoundingClientRect().top - sn.getBoundingClientRect().top) <= 1) : false,
      sameH: (inp && sn) ? Math.abs(inp.getBoundingClientRect().height - sn.getBoundingClientRect().height) <= 1 : false,
      selText: sel ? (getComputedStyle(sel, '::after').content || '') : '',
      selBorder: sel ? getComputedStyle(sel).borderTopColor : ''
    };
  }
  function fareState() {
    var b = document.querySelector('#dsWrap .ds-kmbar .ds-openbig') || document.querySelector('#dsWrap .ds-openbig');
    if (!b) return null;
    var live = b.querySelector('.rk816r-live');
    var g = live ? live.querySelector('.g') : null;
    var r = live ? live.querySelector('.r') : null;
    var cg = g ? getComputedStyle(g) : null, cr = r ? getComputedStyle(r) : null;
    var r0 = b.getBoundingClientRect();
    return {
      hasLive: !!live, cls: b.className, state: b.getAttribute('data-rk816r-live') || '',
      greenOpacity: cg ? parseFloat(cg.opacity) : null, redOpacity: cr ? parseFloat(cr.opacity) : null,
      greenAnim: cg ? cg.animationName : '', redAnim: cr ? cr.animationName : '',
      w: Math.round(r0.width), h: Math.round(r0.height)
    };
  }
  function trHeadState() {
    var p = q('rktRoomStat');
    if (!p) return null;
    var ls = p.querySelectorAll('.rk816r-hl');
    var R3 = function (e) { var r = e.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height), sw: e.scrollWidth, cw: e.clientWidth }; };
    var out = { lines: ls.length, text: String(p.textContent || '').replace(/\s+/g, ' ').trim(), sw: p.scrollWidth, cw: p.clientWidth, h: Math.round(p.getBoundingClientRect().height), lineSw: [], lineCw: [] };
    for (var i = 0; i < ls.length; i++) { out.lineSw.push(ls[i].scrollWidth); out.lineCw.push(ls[i].clientWidth); out['l' + (i + 1)] = ls[i].textContent; }
    return out;
  }
  window.__rk816r = {
    version: VERSION,
    state: function () {
      return { version: VERSION, cctv: cctvState(), off: offState(), fare: fareState(), trHead: trHeadState(), counters: { fbRewrites: R.fbRewrites, liveAdded: R.liveAdded, headSplit: R.headSplit, offPh: R.offPh, imgDead: R.imgDead } };
    },
    sync: tick
  };
})();
