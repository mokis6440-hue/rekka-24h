/* ══════════════════════════════════════════════════════════════════════════════
   rk-v844.js — v844 로컬 미리보기(커밋·푸시·서버 배포 금지 · worker.js 무수정)
     1. 만능 카메라 대청소 — 영문 HUD 제거 · 하단 3줄 10버튼 → [갤러리 · ● 촬영 · 저장/다음] + [더보기]
        · [저장/다음] = ① 분석 → ② 저장 → ③ 분류별 자동 이동 (쓰임 고르기 카드)
        · 토스트 문구 분리 — «내 파일 → 다운로드에 저장됐어요» / «분석을 위해 대화방에 올렸어요»
     2. 민트색 문서/명함 테두리 실시간 추적(Canvas · 0원 · 서버 전송 0)
        · 안정 1초 유지 시 자동 촬영 + 수동 셔터 병행 · 어두우면 자동 플래시(기존 torch)
     3. «쓰임 고르기» 밝은 유리 카드(3~5개 선택지 · 추천 1개 · [이게 아니야 / 다른 용도] 재제시)
        · 선택 즉시 닫고 이동·저장 · 다중 사진 «같은 차 중복 제외 · 실제 투입 대수 확인» 1단계
     4. 도장 — 온디바이스 투명 PNG 추출(배경 제거 슬라이더 · 원형/사각) · 이 기기에만 저장(localStorage)
        · 문서 화면 [도장] → 선택·드래그·크기 조절 · PNG/PDF 출력 반영(인쇄 HTML 주입 · A4 캔버스 합성)
     5. 가입 분류 앱 카메라 [기본 카메라] 2개 → 1개(CSS) · 결과 창 여백(CSS) · 사용설명서 도장 안내
   검증용 API: window.__rk844.state() · nearby · openStamp · openUseCard · quadInfo · docStampInfo
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk844) return;

  var VERSION = '844';
  var STAMP_KEY = 'rk844_stamps_v1';
  var WEEK = ['일', '월', '화', '수', '목', '금', '토'];

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function cam() { try { return window.__talkCam || null; } catch (e) { return null; } }
  function talk() { try { return window.__talk || null; } catch (e) { return null; } }
  function rk819() { try { return window.__rk819 || null; } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { d = d || new Date(); return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()); }
  function hms(d) { d = d || new Date(); return pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds()); }
  function svg(inner, sw) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var IC = {
    gallery: svg('<rect x="3.4" y="4.4" width="17.2" height="15.2" rx="2.6"/><circle cx="8.6" cy="9.4" r="1.6"/><path d="M4 17l4.6-4.4 3.4 3.2 3.2-3 4.8 4.4"/>', 1.9),
    more: svg('<circle cx="6" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none"/><circle cx="18" cy="12" r="1.5" fill="currentColor" stroke="none"/>', 2),
    fee: svg('<path d="M5 4h14v16l-2.5-1.5L14 20l-2-1.5L10 20l-2.5-1.5L5 20z"/><path d="M8.4 8.6h7.2M8.4 12h7.2M8.4 15.4h4"/>', 1.9),
    car: svg('<path d="M3.6 15.4l1.5-4.6A2 2 0 0 1 7 9.4h10a2 2 0 0 1 1.9 1.4l1.5 4.6v3.2H3.6z"/><circle cx="7.6" cy="18" r="1.6"/><circle cx="16.4" cy="18" r="1.6"/>', 1.9),
    truck: svg('<path d="M3.4 7h10.8v9.6H3.4z"/><path d="M14.2 10h3.4l3 3v3.6h-6.4z"/><circle cx="7.2" cy="18.2" r="1.7"/><circle cx="17.2" cy="18.2" r="1.7"/>', 1.9),
    doc: svg('<path d="M6.4 3.6h7.6l4.6 4.6v12.2H6.4z"/><path d="M14 3.6V8.2h4.6M9.2 12.4h6.2M9.2 15.6h6.2"/>', 1.9),
    stamp: svg('<circle cx="12" cy="9.2" r="4.6"/><path d="M9.4 13.4h5.2l1 3.2H8.4z"/><path d="M5.6 19.6h12.8"/>', 1.9),
    plate: svg('<rect x="3.6" y="7.4" width="16.8" height="9.2" rx="2"/><path d="M6.8 12h4M14.6 12h2.6"/>', 1.9),
    part: svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 3.4v2.4M12 18.2v2.4M3.4 12h2.4M18.2 12h2.4M6 6l1.7 1.7M16.3 16.3L18 18M18 6l-1.7 1.7M7.7 16.3L6 18"/>', 1.9),
    dash: svg('<path d="M4 15.4a8 8 0 0 1 16 0"/><path d="M12 15.4l3.6-3.4"/><circle cx="12" cy="15.6" r="1.2" fill="currentColor" stroke="none"/>', 1.9),
    hand: svg('<path d="M4 17.6c2.4 0 3.2-1.6 4.6-4 1.2-2 2.2-3.4 3.2-3.4 1.2 0 1.4 1.4.4 3.2-.6 1.1.2 1.9 1.2 1.2 1.6-1.2 3-2.4 4.4-1.6 1 .6.4 3.2-1.8 4.6"/>', 1.9),
    place: svg('<path d="M12 20.6s6.2-5.4 6.2-10.2a6.2 6.2 0 1 0-12.4 0C5.8 15.2 12 20.6 12 20.6z"/><circle cx="12" cy="10.2" r="2.2"/>', 1.9),
    every: svg('<circle cx="12" cy="12" r="8.2"/><path d="M8.2 12.4l2.6 2.6 5-5.2"/>', 1.9)
  };

  var S = {
    quad: { on: true, timer: 0, last: null, smooth: null, stableSince: 0, lastShoot: 0, lum: 0, chip: '' },
    steps: 0, stepsT: 0,
    use: { open: false, page: 0, shots: [], opt: null, pending: null },
    dedupe: { open: false, sel: [], resolve: null },
    flowBusy: false,
    lastSaved: null,
    share: 0,
    moreOpen: false,
    errors: []
  };
  function log(k, v) { try { window['__rk844_' + k] = v; } catch (e) {} }

  /* 공용 토스트(화면 위 어디서나) */
  var toastT = 0;
  function uiToast(msg, ms) {
    var el = id('rk844Toast');
    if (!el) {
      el = document.createElement('div'); el.id = 'rk844Toast'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = String(msg || '');
    el.classList.add('is-on');
    clearTimeout(toastT); toastT = setTimeout(function () { try { el.classList.remove('is-on'); } catch (e) {} }, ms || 2600);
    log('Toast', String(msg || ''));
    try { (window.__rk844_toasts = window.__rk844_toasts || []).push(String(msg || '')); } catch (eT) {}
  }
  function camToast(msg, ms) {
    var el = id('ctCamToast');
    if (el) {
      el.textContent = String(msg || '');
      el.classList.add('is-on');
      clearTimeout(camToast._t);
      camToast._t = setTimeout(function () { try { el.classList.remove('is-on'); } catch (e) {} }, ms || 2400);
    } else uiToast(msg, ms);
    log('CamToast', String(msg || ''));
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     1. 카메라 대청소 크롬 — [더보기] · 하단 핵심 1줄 바 · 민트 테두리 캔버스
     ═══════════════════════════════════════════════════════════════════════════ */
  function camFrame() { return id('ctCamFrame'); }
  function ensureCamChrome() {
    var frame = camFrame(); if (!frame) return;
    if (!id('rk844Bar')) {
      var bar = document.createElement('div'); bar.id = 'rk844Bar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '카메라 핵심 버튼 — 갤러리 · 촬영 · 저장/다음 · 더보기');
      bar.innerHTML = '<button type="button" id="rk844Gallery" class="rk844-core" aria-label="갤러리 — 내 사진에서 고르기">' + IC.gallery + '<span>갤러리</span></button>'
        + '<span id="rk844ShutterSlot"></span>'
        + '<span id="rk844SaveSlot"></span>'
        + '<button type="button" id="rk844MoreBtn" aria-expanded="false" aria-label="더보기 — 초기화 · 계속 말로 · 작게 보기 · 도장 · 촬영 모드">' + IC.more + '<span>더보기</span></button>';
      frame.appendChild(bar);
      var sh = id('ctCamShutter'), sv = id('ctCamSave');
      var ss = id('rk844ShutterSlot'), vs = id('rk844SaveSlot');
      if (sh && ss) { ss.appendChild(sh); }
      if (sv && vs) { vs.appendChild(sv); }
      var svTx = id('ctCamSaveTx'); if (svTx) svTx.textContent = '저장/다음';
      if (sv) { sv.setAttribute('aria-label', '저장하고 다음 — 쓰임 고르기'); }
      /* 기본 .ct-act(가로 100%) 클래스가 남아 폭을 먹지 않게 */
      if (sh) sh.classList.add('rk844-sh');
      if (sv) sv.classList.add('rk844-sv');
      bar.addEventListener('click', onBarClick);
    }
    if (!id('rk844More')) {
      var more = document.createElement('div'); more.id = 'rk844More'; more.hidden = true; more.setAttribute('role', 'dialog'); more.setAttribute('aria-label', '카메라 더보기');
      more.innerHTML = '<div class="rk844-mh"><b>더보기</b><button type="button" id="rk844MoreX">닫기</button></div>'
        + '<div class="rk844-mgrid">'
        + '<button type="button" class="rk844-mbtn" id="rk844MReset">초기화<small>촬영 비우기</small></button>'
        + '<button type="button" class="rk844-mbtn" id="rk844MVoice">계속 말로<small>연속 듣기</small></button>'
        + '<button type="button" class="rk844-mbtn" id="rk844MPip">작게 보기<small>PiP 접기</small></button>'
        + '<button type="button" class="rk844-mbtn" id="rk844MStamp">도장 만들기<small>투명 PNG · 0원</small></button>'
        + '<button type="button" class="rk844-mbtn" id="rk844MQuad">테두리 자동<small>민트 추적선</small></button>'
        + '<button type="button" class="rk844-mbtn" id="rk844MShare">갤러리 저장<small>공유 시트 포함</small></button>'
        /* v860 2b — 자동 분류와 겹치는 «문서 스캔 / 촬영 모드»는 뺐다(연속 듣기·테두리 자동·원본 되돌리기 등은 그대로) */
        + '<button type="button" class="rk844-mbtn" id="rk844MUndo">원본 되돌리기<small>자동 펴기 취소</small></button>'
        + '</div>';
      frame.appendChild(more);
      more.addEventListener('click', onMoreClick);
      /* v860 2b — «테두리 자동» 기본 켜짐 상태를 버튼에도 표시 */
      var qb0 = id('rk844MQuad'); if (qb0 && S.quad.on) { qb0.classList.add('is-on'); qb0.innerHTML = '테두리 자동<small>켜짐 · 민트 추적선</small>'; }
    }
    if (!id('rk844Quad')) {
      var cv = document.createElement('canvas'); cv.id = 'rk844Quad'; cv.setAttribute('aria-hidden', 'true');
      frame.appendChild(cv);
    }
    if (!id('rk844QuadChip')) {
      var chip = document.createElement('div'); chip.id = 'rk844QuadChip'; chip.hidden = true; chip.setAttribute('role', 'status'); chip.setAttribute('aria-live', 'polite');
      chip.innerHTML = '<i aria-hidden="true"></i><span id="rk844QuadChipTx">문서 테두리 감지</span>';
      frame.appendChild(chip);
    }
    /* 영문 HUD DOM 은 실제로 제거(깨끗한 카메라 뷰) */
    var hud = id('ctCamHud'); if (hud && hud.parentNode) { try { hud.parentNode.removeChild(hud); } catch (e0) {} }
  }

  function onBarClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk844Gallery')) {
      e.preventDefault();
      var fi = id('ctCamFile'); if (fi) { try { fi.value = ''; fi.click(); } catch (e0) {} }
      return;
    }
    if (t.closest('#rk844MoreBtn')) {
      e.preventDefault(); e.stopPropagation();
      setMore(!S.moreOpen);
      return;
    }
  }
  function setMore(on) {
    S.moreOpen = !!on;
    var m = id('rk844More'), b = id('rk844MoreBtn');
    if (m) m.hidden = !on;
    if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false');
  }
  function onMoreClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk844MoreX')) { e.preventDefault(); e.stopPropagation(); setMore(false); return; }
    var b = t.closest('.rk844-mbtn'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var k = b.id;
    if (k === 'rk844MReset') { var r = id('ctCamReset'); if (r) r.click(); setMore(false); return; }
    if (k === 'rk844MVoice') { var v = id('ctCamVoice'); if (v) v.click(); setMore(false); return; }
    if (k === 'rk844MPip') { var p = id('ctCamPipBtn'); if (p) p.click(); setMore(false); return; }
    if (k === 'rk844MStamp') { setMore(false); var cc = cam(); try { if (cc && cc.isOpen && cc.isOpen()) cc.close(); } catch (eCm) {} openStamp({}); return; }
    if (k === 'rk844MQuad') {
      S.quad.on = !S.quad.on;
      b.classList.toggle('is-on', S.quad.on);
      b.innerHTML = '테두리 자동<small>' + (S.quad.on ? '켜짐 · 민트 추적선' : '꺼짐') + '</small>';
      camToast(S.quad.on ? '문서 테두리 자동 감지를 켰어요' : '문서 테두리 자동 감지를 껐어요');
      if (!S.quad.on) clearQuadOverlay();
      return;
    }
    if (k === 'rk844MShare') {
      var car = cam(); var shots = car && car.getShots ? car.getShots() : [];
      setMore(false);
      if (!shots.length) { camToast('먼저 사진을 찍어 주세요'); return; }
      gallerySaveOrShare(shots[shots.length - 1].dataUrl, '렉카연대_촬영_' + ymd() + '_' + hms() + '.jpg', true);
      return;
    }
    /* v858 — «문서 스캔» 은 촬영 모드 [문서] 탭으로(자동인식 카메라·문서 모드). v816z 가 #ctDocScan 을 «문서 펴기»로 바꿔서
       탭(#rk817bCamTabs [data-rk817b-cam="doc"])을 먼저 누르고, 탭이 없을 때만 #ctDocScan 으로 폴백한다 */
    if (k === 'rk844MDoc') {
      var dtab = q('#rk817bCamTabs [data-rk817b-cam="doc"]');
      setMore(false);
      if (dtab) { dtab.click(); return; }
      var d = id('ctDocScan'); if (d) d.click();
      return;
    }
    if (k === 'rk844MUndo') { var u = id('ctDocUndo'); if (u) u.click(); setMore(false); return; }
    if (k === 'rk844MMode') {
      var tabs = qa('#rk817bCamTabs [data-rk817b-cam]');
      var cur = tabs.filter(function (x) { return x.classList.contains('is-on'); })[0];
      var order = ['photo', 'video', 'doc'];
      var idx = cur ? order.indexOf(cur.getAttribute('data-rk817b-cam')) : 0;
      var nxt = tabs.filter(function (x) { return x.getAttribute('data-rk817b-cam') === order[(idx + 1) % 3]; })[0];
      if (nxt) nxt.click();
      setMore(false);
      return;
    }
  }
  function closeCamForOverlay() {
    var car = cam(); if (car && car.isOpen && car.isOpen()) { try { car.toPip && 0; } catch (e0) {} } /* 카메라는 열어 둔 채 위에 도장 화면을 띄우고 닫을 때 재개 */
  }

  /* 서버로 아무것도 보내지 않는 클라이언트 전용 기능임을 표시 */
  function markZeroSend() { try { window.__rk844ZeroSend = (window.__rk844ZeroSend || 0) + 1; } catch (e) {} }

  /* ═══════════════════════════════════════════════════════════════════════════
     2. 민트색 문서/명함 테두리 추적 (Canvas · 온디바이스 · 서버 전송 0)
     ═══════════════════════════════════════════════════════════════════════════ */
  var qc = null, qctx = null;   /* 128×72 감지 캔버스 */
  function getDetectCanvas() {
    if (!qc) { qc = document.createElement('canvas'); qc.width = 128; qc.height = 72; qctx = qc.getContext('2d', { willReadFrequently: true }); }
    return qc;
  }
  function otsu(hist, total) {
    var sum = 0; for (var i = 0; i < 256; i++) sum += i * hist[i];
    var sumB = 0, wB = 0, best = 0, thr = 128;
    for (var t = 0; t < 256; t++) {
      wB += hist[t]; if (!wB) continue;
      var wF = total - wB; if (!wF) break;
      sumB += t * hist[t];
      var mB = sumB / wB, mF = (sum - sumB) / wF;
      var between = wB * wF * (mB - mF) * (mB - mF);
      if (between > best) { best = between; thr = t; }
    }
    return thr;
  }
  function detectQuadFromVideo(video) {
    try {
      if (!video || !video.videoWidth || !video.videoHeight) return null;
      var W = 128, H = 72, cv = getDetectCanvas(), g = qctx;
      g.drawImage(video, 0, 0, W, H);
      var d = g.getImageData(0, 0, W, H).data, N = W * H;
      var lum = new Float32Array(N), hist = new Uint32Array(256), sum = 0;
      for (var i = 0, p = 0; i < N; i++, p += 4) {
        var l = d[p] * 0.299 + d[p + 1] * 0.587 + d[p + 2] * 0.114;
        lum[i] = l; sum += l; hist[Math.min(255, Math.max(0, l | 0))]++;
      }
      var mean = sum / N;
      S.quad.lum = Math.round(mean);
      try { window.__talkLastLum = Math.round(mean); } catch (eL) {}
      var thr = otsu(hist, N);
      thr = Math.max(85, Math.min(220, Math.max(thr, mean + 8)));
      /* 밝은 픽셀(종이) 마스크 + 최대 연결 성분 */
      var mask = new Uint8Array(N), bright = 0;
      for (var j = 0; j < N; j++) { if (lum[j] >= thr) { mask[j] = 1; bright++; } }
      if (bright < N * 0.03 || bright > N * 0.96) return null;
      var comp = new Int32Array(N), label = 0, bestLab = 0, bestSize = 0;
      var stack = new Int32Array(N);
      for (var s = 0; s < N; s++) {
        if (!mask[s] || comp[s]) continue;
        label++; var top = 0, size = 0; stack[top++] = s; comp[s] = label;
        while (top > 0) {
          var c = stack[--top]; size++;
          var cx = c % W, cy = (c / W) | 0;
          if (cx > 0 && mask[c - 1] && !comp[c - 1]) { comp[c - 1] = label; stack[top++] = c - 1; }
          if (cx < W - 1 && mask[c + 1] && !comp[c + 1]) { comp[c + 1] = label; stack[top++] = c + 1; }
          if (cy > 0 && mask[c - W] && !comp[c - W]) { comp[c - W] = label; stack[top++] = c - W; }
          if (cy < H - 1 && mask[c + W] && !comp[c + W]) { comp[c + W] = label; stack[top++] = c + W; }
        }
        if (size > bestSize) { bestSize = size; bestLab = label; }
      }
      if (!bestLab) return null;
      var frac = bestSize / N;
      if (frac < 0.05 || frac > 0.9) return null;
      /* 경계·코너 추정 */
      var minX = W, minY = H, maxX = -1, maxY = -1;
      var tl = null, tr = null, br = null, bl = null;
      var mS = 1e9, xS = -1e9, mD = 1e9, xD = -1e9;
      for (var y = 0; y < H; y++) {
        for (var x = 0; x < W; x++) {
          var idx = y * W + x; if (comp[idx] !== bestLab) continue;
          if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
          var sm = x + y, df = x - y;
          if (sm < mS) { mS = sm; tl = [x, y]; }
          if (sm > xS) { xS = sm; br = [x, y]; }
          if (df > xD) { xD = df; tr = [x, y]; }
          if (df < mD) { mD = df; bl = [x, y]; }
        }
      }
      if (!tl || !tr || !br || !bl) return null;
      /* BFS로 1차 성분을 다시 순회하며 degree 대신 모서리 근사치 채우기(가장 가까운 픽셀로 스냅) */
      var bw = maxX - minX + 1, bh = maxY - minY + 1;
      var fill = bestSize / (bw * bh);
      if (fill < 0.52) return null;
      /* 네 모서리 채움 검사 — 원·타원(둥근 밝은 물체) 오인식 방지 */
      var cb = Math.max(2, Math.round(Math.min(bw, bh) * 0.12));
      var occ = 0, tot = 0;
      [[minX, minY], [maxX - cb + 1, minY], [minX, maxY - cb + 1], [maxX - cb + 1, maxY - cb + 1]].forEach(function (cn) {
        for (var yy = cn[1]; yy < cn[1] + cb; yy++) for (var xx = cn[0]; xx < cn[0] + cb; xx++) { tot++; if (comp[yy * W + xx] === bestLab) occ++; }
      });
      if (tot && occ / tot < 0.5) return null;
      var wTop = Math.hypot(tr[0] - tl[0], tr[1] - tl[1]);
      var wBot = Math.hypot(br[0] - bl[0], br[1] - bl[1]);
      var hL = Math.hypot(bl[0] - tl[0], bl[1] - tl[1]);
      var hR = Math.hypot(br[0] - tr[0], br[1] - tr[1]);
      var qw = (wTop + wBot) / 2, qh = (hL + hR) / 2;
      if (qw < W * 0.18 || qh < H * 0.18) return null;
      var aspect = Math.max(qw, qh) / Math.min(qw, qh);
      if (aspect > 2.4) return null;
      /* 사각형 면적 대비 실제 픽셀 면적 */
      var quadArea = Math.abs((tl[0] * tr[1] - tr[0] * tl[1]) + (tr[0] * br[1] - br[0] * tr[1]) + (br[0] * bl[1] - bl[0] * br[1]) + (bl[0] * tl[1] - tl[0] * bl[1])) / 2;
      if (quadArea < N * 0.04) return null;
      var nx = function (pt) { return pt[0] / W; }, ny = function (pt) { return pt[1] / H; };
      return {
        tl: [nx(tl), ny(tl)], tr: [nx(tr), ny(tr)], br: [nx(br), ny(br)], bl: [nx(bl), ny(bl)],
        fill: fill, aspect: aspect, areaFrac: frac, thr: thr, mean: mean, at: Date.now()
      };
    } catch (e) { return null; }
  }
  function quadCenterSize(qd) {
    var cx = (qd.tl[0] + qd.tr[0] + qd.br[0] + qd.bl[0]) / 4;
    var cy = (qd.tl[1] + qd.tr[1] + qd.br[1] + qd.bl[1]) / 4;
    var w = (Math.hypot(qd.tr[0] - qd.tl[0], qd.tr[1] - qd.tl[1]) + Math.hypot(qd.br[0] - qd.bl[0], qd.br[1] - qd.bl[1])) / 2;
    var h = (Math.hypot(qd.bl[0] - qd.tl[0], qd.bl[1] - qd.tl[1]) + Math.hypot(qd.br[0] - qd.tr[0], qd.br[1] - qd.tr[1])) / 2;
    return { cx: cx, cy: cy, w: w, h: h };
  }
  function drawQuad(qd) {
    var cv = id('rk844Quad'), frame = camFrame(), video = id('ctCamVideo');
    if (!cv || !frame || !video) return;
    var r = frame.getBoundingClientRect();
    var cw = Math.max(1, Math.round(r.width)), ch = Math.max(1, Math.round(r.height));
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    var g = cv.getContext('2d'); g.clearRect(0, 0, cw, ch);
    if (!qd) return;
    var vw = video.videoWidth || 16, vh = video.videoHeight || 9;
    var sc = Math.max(cw / vw, ch / vh), dw = vw * sc, dh = vh * sc, ox = (cw - dw) / 2, oy = (ch - dh) / 2;
    function P(pt) { return [ox + pt[0] * dw, oy + pt[1] * dh]; }
    var A = P(qd.tl), B = P(qd.tr), C = P(qd.br), D = P(qd.bl);
    g.save();
    g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.lineTo(D[0], D[1]); g.closePath();
    g.fillStyle = 'rgba(52,211,153,.08)'; g.fill();
    g.lineWidth = 3.2; g.lineJoin = 'round'; g.strokeStyle = '#34d399';
    g.shadowColor = 'rgba(52,211,153,.85)'; g.shadowBlur = 12;
    g.stroke(); g.shadowBlur = 0;
    g.lineWidth = 1.2; g.strokeStyle = 'rgba(209,250,229,.9)';
    g.stroke();
    [A, B, C, D].forEach(function (p) {
      g.beginPath(); g.arc(p[0], p[1], 5, 0, Math.PI * 2); g.fillStyle = '#34d399'; g.fill();
      g.beginPath(); g.arc(p[0], p[1], 2.2, 0, Math.PI * 2); g.fillStyle = '#ecfdf5'; g.fill();
    });
    g.restore();
  }
  function clearQuadOverlay() {
    var cv = id('rk844Quad'); if (cv) { try { cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); } catch (e) {} }
    var chip = id('rk844QuadChip'); if (chip) chip.hidden = true;
    S.quad.last = null; S.quad.smooth = null; S.quad.stableSince = 0; S.quad.chip = '';
  }
  function setQuadChip(kind, txt) {
    var chip = id('rk844QuadChip'); if (!chip) return;
    var key = kind + '|' + txt;
    if (S.quad.chip === key) return;
    S.quad.chip = key;
    if (!kind) { chip.hidden = true; return; }
    chip.hidden = false;
    var tx = id('rk844QuadChipTx'); if (tx) tx.innerHTML = txt;
    chip.setAttribute('data-kind', kind);
  }
  function quadTick() {
    var car = cam();
    if (!car || !car.isOpen || !car.isOpen()) { clearQuadOverlay(); return; }
    var st = car.state || {};
    if (st.mode !== 'full') { clearQuadOverlay(); return; }
    var video = id('ctCamVideo');
    if (!video || !video.videoWidth) return;
    if (!S.quad.on) { clearQuadOverlay(); return; }
    /* 어두우면 자동 플래시(토치 지원 기기만 · 기존 autoFlashStep 사용) */
    try {
      var lumNow = S.quad.lum;
      if (st.flashMode === 'auto' && st.torch === true && car.autoFlashStep && lumNow >= 0) car.autoFlashStep(lumNow);
    } catch (eF) {}
    var qd = detectQuadFromVideo(video);
    if (qd) {
      if (S.quad.smooth) {
        var a = 0.45, s0 = S.quad.smooth;
        ['tl', 'tr', 'br', 'bl'].forEach(function (k) {
          s0[k][0] = s0[k][0] * (1 - a) + qd[k][0] * a; s0[k][1] = s0[k][1] * (1 - a) + qd[k][1] * a;
        });
        S.quad.last = s0;
      } else { S.quad.smooth = qd; S.quad.last = qd; }
      drawQuad(S.quad.last);
      var cs = quadCenterSize(S.quad.last);
      if (!S.quad.ref || Math.abs(cs.cx - S.quad.ref.cx) > 0.035 || Math.abs(cs.cy - S.quad.ref.cy) > 0.035 || Math.abs(cs.w - S.quad.ref.w) > 0.07 || Math.abs(cs.h - S.quad.ref.h) > 0.07) {
        S.quad.ref = cs; S.quad.stableSince = Date.now();
      }
      var held = Date.now() - S.quad.stableSince;
      if (held >= 1000 && !window.__rk860z) {   /* v860z 64 — 최종 UI 는 [● 촬영] 수동 1회만 · 문서 자동 촬영 중복 방지 */
        setQuadChip('ready', '문서 인식 완료 · <b>자동 촬영</b>');
        if (Date.now() - S.quad.lastShoot > 1600 && !st.capturing && (st.shots || []).length < 30) {
          S.quad.lastShoot = Date.now();
          S.quad.stableSince = Date.now(); S.quad.ref = null;
          try { car.shoot(); } catch (eSh) {}
          camToast('민트 테두리 인식 · 자동 촬영했어요');
          log('AutoShoot', { at: Date.now(), frac: Math.round(qd.areaFrac * 100) / 100 });
          setTimeout(function () { S.quad.stableSince = Date.now(); S.quad.ref = null; }, 400);
        }
      } else {
        setQuadChip('hold', window.__rk860z ? '문서 테두리 감지 · <b>[● 촬영]을 눌러 주세요</b>' : '문서 테두리 감지 · <b>1초 유지 시 자동 촬영</b>');
      }
      log('Quad', { ok: true, frac: qd.areaFrac, aspect: qd.aspect, held: held, at: Date.now() });
    } else {
      if (S.quad.last) { S.quad.smooth = null; S.quad.last = null; S.quad.ref = null; S.quad.stableSince = 0; }
      drawQuad(null);
      setQuadChip('', '');
      log('Quad', { ok: false, at: Date.now() });
    }
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     3. ① 분석 → ② 저장 → ③ 분류별 자동 이동 + «쓰임 고르기»
     ═══════════════════════════════════════════════════════════════════════════ */
  function ensureSteps() {
    if (id('rk844Steps')) return;
    var el = document.createElement('div'); el.id = 'rk844Steps'; el.hidden = true; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
    el.innerHTML = '<span class="rk844-st" data-st="1"><i>①</i>분석</span><span class="rk844-sa">→</span>'
      + '<span class="rk844-st" data-st="2"><i>②</i>저장</span><span class="rk844-sa">→</span>'
      + '<span class="rk844-st" data-st="3"><i>③</i>분류별 자동 이동</span>';
    document.body.appendChild(el);
  }
  function stepsShow(step) {
    ensureSteps();
    var el = id('rk844Steps'); if (!el) return;
    el.hidden = false;
    S.steps = step;
    log('Step', step);
    qa('.rk844-st', el).forEach(function (s) {
      var n = Number(s.getAttribute('data-st'));
      s.classList.toggle('is-on', n === step);
      s.classList.toggle('is-done', n < step);
    });
    clearTimeout(S.stepsT);
    if (step >= 3) S.stepsT = setTimeout(function () { stepsHide(); }, 1200);
  }
  function stepsHide() { var el = id('rk844Steps'); if (el) el.hidden = true; S.steps = 0; }

  var USE_PAGES = [
    [
      { k: 'fee', label: '견인·요금 계산', sub: '표준요금표·계산서로 이동', rec: 1, ic: 'fee' },
      { k: 'car', label: '내 차 등록', sub: '차량 정보 칸 자동 채우기', ic: 'car' },
      { k: 'equip', label: '사고·장비 대수 확인', sub: '사진 여러 장 중복 차량 제외', ic: 'truck' },
      { k: 'doc', label: '문서·명함·견적', sub: '글자 그대로 옮겨 적기 (OCR)', ic: 'doc' },
      { k: 'stamp', label: '도장 등록', sub: '도장만 오려 투명 PNG로', ic: 'stamp' }
    ],
    [
      { k: 'plate', label: '번호판·차량 번호', sub: '번호판 글자 읽기', rec: 1, ic: 'plate' },
      { k: 'part', label: '부품·고장 부위', sub: '부품명·견적 추정', ic: 'part' },
      { k: 'dash', label: '계기판 경고등', sub: '경고등 이름·대처', ic: 'dash' },
      { k: 'tax', label: '영수증·세금계산서', sub: '금액·사업자번호 옮기기', ic: 'doc' },
      { k: 'hand', label: '손글씨 옮겨 적기', sub: '쓴 글자 그대로', ic: 'hand' }
    ],
    [
      { k: 'doc', label: '문서·명함·견적', sub: '글자 그대로 옮겨 적기 (OCR)', rec: 1, ic: 'doc' },
      { k: 'car', label: '내 차 등록', sub: '차량 정보 칸 자동 채우기', ic: 'car' },
      { k: 'fee', label: '견인·요금 계산', sub: '표준요금표·계산서로 이동', ic: 'fee' },
      { k: 'sign', label: '간판·장소', sub: '가게 이름·주소·전화', ic: 'place' },
      { k: 'every', label: '일상·사물', sub: '무엇인지 알아보기', ic: 'every' }
    ]
  ];
  function ensureUseCard() {
    if (id('rk844Use')) return;
    var el = document.createElement('div'); el.id = 'rk844Use'; el.hidden = true;
    el.innerHTML = '<div class="rk844u-card" role="dialog" aria-modal="true" aria-label="쓰임 고르기 — 이 사진을 어디에 쓸까요">'
      + '<div class="rk844u-hd"><b>이 사진, 어디에 쓸까요?</b><span id="rk844uPg">1 / 3</span></div>'
      + '<div class="rk844u-multi" id="rk844uMulti" hidden>같은 차 중복 제외 · 실제 투입 대수 확인</div>'
      + '<div class="rk844u-opts" id="rk844uOpts"></div>'
      + '<div class="rk844u-ft"><button type="button" id="rk844uOther">이게 아니야 / 다른 용도</button><button type="button" id="rk844uCancel">취소</button></div>'
      + '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var ob = t.closest('.rk844u-opt');
      if (ob) { e.preventDefault(); var key = ob.getAttribute('data-use'); var pg = USE_PAGES[S.use.page] || []; var opt = null; pg.forEach(function (o) { if (o.k === key) opt = o; }); if (opt) chooseUse(opt); return; }
      if (t.closest('#rk844uOther')) { e.preventDefault(); S.use.page = (S.use.page + 1) % USE_PAGES.length; renderUseCard(); log('UseOther', { page: S.use.page }); return; }
      if (t.closest('#rk844uCancel')) { e.preventDefault(); closeUseCard(); camToast('카메라로 돌아왔어요 · 다시 찍거나 [저장/다음]을 눌러 주세요'); return; }
      if (t === el) { e.preventDefault(); }
    });
  }
  function renderUseCard() {
    var opts = id('rk844uOpts'); if (!opts) return;
    var pg = USE_PAGES[S.use.page] || USE_PAGES[0];
    var h = '';
    pg.forEach(function (o) {
      h += '<button type="button" class="rk844u-opt" data-use="' + o.k + '">'
        + '<span class="ic" aria-hidden="true">' + (IC[o.ic] || IC.doc) + '</span>'
        + '<span class="tx"><b>' + esc(o.label) + '</b><small>' + esc(o.sub) + '</small></span>'
        + (o.rec ? '<span class="rec">추천</span>' : '') + '</button>';
    });
    opts.innerHTML = h;
    var pgEl = id('rk844uPg'); if (pgEl) pgEl.textContent = (S.use.page + 1) + ' / ' + USE_PAGES.length;
    var m = id('rk844uMulti'); if (m) m.hidden = S.use.shots.length < 2;
    log('UseCard', { page: S.use.page, n: S.use.shots.length, at: Date.now() });
  }
  function openUseCard() {
    var car = cam(); if (!car) return false;
    var shots = car.getShots ? car.getShots() : [];
    if (!shots.length) { camToast('먼저 사진을 찍어 주세요'); return false; }
    ensureUseCard();
    S.use.open = true; S.use.page = 0; S.use.shots = shots.slice();
    renderUseCard();
    var el = id('rk844Use'); if (el) el.hidden = false;
    setMore(false);
    try { if (car.armIdle) car.armIdle(); } catch (e0) {}
    log('UseOpen', { n: shots.length, at: Date.now() });
    return true;
  }
  function closeUseCard() {
    S.use.open = false;
    var el = id('rk844Use'); if (el) el.hidden = true;
  }
  function chooseUse(opt) {
    if (S.flowBusy) return;
    closeUseCard();
    var shots = S.use.shots.slice();
    if (shots.length >= 2 && opt.k !== 'stamp' && opt.k !== 'doc') {
      openDedupe(shots, function (sel) {
        S.use.shots = sel;
        proceedUse(opt, sel);
      });
      return;
    }
    proceedUse(opt, shots);
  }

  /* 실제 투입 대수 확인 (다중 사진 중복 제외 1단계 UI) */
  function ensureDedupe() {
    if (id('rk844Dedupe')) return;
    var el = document.createElement('div'); el.id = 'rk844Dedupe'; el.hidden = true;
    el.innerHTML = '<div class="rk844d-card" role="dialog" aria-modal="true" aria-label="실제 투입 대수 확인">'
      + '<div class="rk844d-hd"><b>실제 투입 대수 확인</b><span>같은 차 사진을 눌러 중복에서 빼면 실제 대수만 남아요</span></div>'
      + '<div class="rk844d-grid" id="rk844dGrid"></div>'
      + '<div class="rk844d-cnt" id="rk844dCnt">실제 투입 대수 0대</div>'
      + '<div class="rk844d-note">※ 지금은 사진을 하나씩 눌러 직접 확인하는 1단계예요. 사진마다 「같은 차」를 자동으로 묶어 주는 AI 대수 중복 제거는 다음 worker 패치에서 연결됩니다.</div>'
      + '<div class="rk844d-ft"><button type="button" id="rk844dCancel">취소</button><button type="button" id="rk844dGo">확인하고 계속</button></div>'
      + '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var th = t.closest('.rk844d-th');
      if (th) {
        var i = Number(th.getAttribute('data-i'));
        S.dedupe.sel[i] = !S.dedupe.sel[i];
        renderDedupe();
        return;
      }
      if (t.closest('#rk844dCancel')) { e.preventDefault(); var res = S.dedupe.resolve; S.dedupe.resolve = null; var el2 = id('rk844Dedupe'); if (el2) el2.hidden = true; S.dedupe.open = false; if (res) res([]); return; }
      if (t.closest('#rk844dGo')) {
        e.preventDefault();
        var sel = S.dedupe.shots.filter(function (s, i) { return S.dedupe.sel[i]; });
        if (!sel.length) { uiToast('한 장 이상 포함해 주세요'); return; }
        var res2 = S.dedupe.resolve; S.dedupe.resolve = null;
        var el3 = id('rk844Dedupe'); if (el3) el3.hidden = true; S.dedupe.open = false;
        log('Dedupe', { total: S.dedupe.shots.length, picked: sel.length, at: Date.now() });
        if (res2) res2(sel);
        return;
      }
    });
  }
  function openDedupe(shots, cb) {
    ensureDedupe();
    S.dedupe.open = true; S.dedupe.shots = shots.slice(); S.dedupe.sel = shots.map(function () { return true; }); S.dedupe.resolve = cb;
    var g = id('rk844dGrid');
    if (g) g.innerHTML = shots.map(function (s, i) { return '<button type="button" class="rk844d-th is-on" data-i="' + i + '"><img src="' + s.dataUrl + '" alt="사진 ' + (i + 1) + '"><b>' + (i + 1) + '</b></button>'; }).join('');
    renderDedupe();
    var el = id('rk844Dedupe'); if (el) el.hidden = false;
    log('DedupeOpen', { n: shots.length, at: Date.now() });
  }
  function renderDedupe() {
    var el = id('rk844Dedupe'); if (!el) return;
    qa('.rk844d-th', el).forEach(function (th) { th.classList.toggle('is-on', !!S.dedupe.sel[Number(th.getAttribute('data-i'))]); });
    var n = S.dedupe.sel.filter(Boolean).length;
    var c = id('rk844dCnt'); if (c) c.textContent = '실제 투입 대수 ' + n + '대' + (S.dedupe.shots.length !== n ? (' · 중복 ' + (S.dedupe.shots.length - n) + '장 제외') : '');
  }

  function fileBase() { return '렉카연대_촬영_' + ymd() + '_' + hms(); }
  function dataUrlToFile(dataUrl, name) {
    try {
      var parts = String(dataUrl || '').split(',');
      var mime = (parts[0].match(/data:([^;]+);/) || [])[1] || 'image/jpeg';
      var bin = atob(parts[1] || ''); var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return new File([arr], name || (fileBase() + (mime.indexOf('png') >= 0 ? '.png' : '.jpg')), { type: mime });
    } catch (e) { return null; }
  }
  function triggerDownload(dataUrl, name) {
    try {
      var a = document.createElement('a'); a.href = dataUrl; a.download = name || (fileBase() + '.jpg'); a.rel = 'noopener';
      a.style.display = 'none'; document.body.appendChild(a); a.click();
      setTimeout(function () { try { a.parentNode.removeChild(a); } catch (e0) {} }, 500);
      S.lastSaved = { name: name || a.download, at: Date.now(), len: String(dataUrl || '').length };
      log('Saved', S.lastSaved);
      return true;
    } catch (e) { return false; }
  }
  function gallerySaveOrShare(dataUrl, name, useShare) {
    if (!dataUrl) { uiToast('저장할 사진이 없어요'); return Promise.resolve('none'); }
    name = name || (fileBase() + '.jpg');
    var f = dataUrlToFile(dataUrl, name);
    if (useShare && f && navigator.share && navigator.canShare) {
      try {
        if (navigator.canShare({ files: [f] })) {
          S.share++;
          log('Share', { ok: true, name: name, at: Date.now() });
          return navigator.share({ files: [f], title: '렉카연대 사진', text: '렉카연대 24시' }).then(function () {
            uiToast('공유 시트를 열었어요 · 내 파일 → 다운로드에도 저장할 수 있어요'); return 'share';
          })['catch'](function (err) {
            if (err && err.name === 'AbortError') { log('Share', { ok: false, why: 'abort' }); return 'abort'; }
            triggerDownload(dataUrl, name); uiToast('내 파일 → 다운로드에 저장됐어요'); return 'download';
          });
        }
      } catch (e) {}
    }
    var ok = triggerDownload(dataUrl, name);
    uiToast(ok ? '내 파일 → 다운로드에 저장됐어요' : '저장하지 못했어요 · 다시 시도해 주세요');
    return Promise.resolve(ok ? 'download' : 'fail');
  }

  function proceedUse(opt, shots) {
    if (S.flowBusy) return;
    S.flowBusy = true;
    var car = cam(), tk = talk();
    var shot = shots[shots.length - 1] || shots[0];
    var dataUrl = shot && shot.dataUrl;
    var res = null; try { res = window.__talkCamLastRes || null; } catch (eR) {}
    stepsShow(1);
    log('FlowStart', { k: opt.k, n: shots.length, at: Date.now() });

    /* ① 분석 */
    setTimeout(function () {
      try {
        if (opt.k === 'doc' || opt.k === 'tax' || opt.k === 'hand' || opt.k === 'plate' || opt.k === 'part' || opt.k === 'dash' || opt.k === 'sign' || opt.k === 'every') {
          /* v860x 61 — 카메라 닫지 않고 백그라운드 판독(연속 촬영 유지 · [패스/취소]·[다시 찍기]는 rk-v860x) */
          try { if (car && car.saveAnalyze) car.saveAnalyze(); else if (car && car.enqueueBg) car.enqueueBg(dataUrl, shot && shot.at); } catch (eA0) {}
          uiToast('뒤에서 판독 중 — 이어서 찍거나 [패스/취소]로 건너뛰세요');
        } else if (opt.k === 'fee') {
          try { if (car && car.close) car.close(); } catch (eC1) {}
          try { openFeeTarget(res); } catch (eF1) {}
          uiToast('견인·요금 계산 — 표준요금표로 이동했어요');
        } else if (opt.k === 'car') {
          try { if (car && car.close) car.close(); } catch (eC2) {}
          try { if (tk && tk.signupOpen) tk.signupOpen('customer', {}); } catch (eS1) {}
          uiToast('내 차 등록 화면으로 이동했어요');
        } else if (opt.k === 'equip') {
          try { if (car && car.close) car.close(); } catch (eC3) {}
          uiToast('사고·장비 대수 ' + shots.length + '장 확인을 마쳤어요');
        } else if (opt.k === 'stamp') {
          try { if (car && car.close) car.close(); } catch (eC4) {}
          openStamp({ src: dataUrl });
          uiToast('도장 모드로 이동했어요 — 흰 배경은 자동으로 지워져요');
        }
      } catch (e0) { log('FlowErr1', String(e0)); }

      /* ② 저장 — 내 파일(다운로드)에 저장 */
      setTimeout(function () {
        stepsShow(2);
        try {
          var base = fileBase();
          shots.forEach(function (s, i) {
            triggerDownload(s.dataUrl, base + (shots.length > 1 ? ('_' + (i + 1)) : '') + '.jpg');
          });
          S.lastSavedCount = shots.length;
          if (opt.k !== 'doc' && opt.k !== 'tax' && opt.k !== 'hand' && opt.k !== 'plate' && opt.k !== 'part' && opt.k !== 'dash' && opt.k !== 'sign' && opt.k !== 'every') {
            uiToast('내 파일 → 다운로드에 저장됐어요');
          }
        } catch (e1) { log('FlowErr2', String(e1)); }

        /* ③ 분류별 자동 이동 */
        setTimeout(function () {
          stepsShow(3);
          log('FlowDone', { k: opt.k, saved: shots.length, at: Date.now() });
          S.flowBusy = false;
          try { if (car && car.isOpen && car.isOpen() && opt.k !== 'stamp' && opt.k !== 'doc' && opt.k !== 'tax' && opt.k !== 'hand' && opt.k !== 'plate' && opt.k !== 'part' && opt.k !== 'dash' && opt.k !== 'sign' && opt.k !== 'every') car.close(); } catch (eC9) {}
        }, 320);
      }, 300);
    }, 260);
  }

  /* 견인·요금 계산 대상 — 표준요금표로 이동 + 톤수·하체작업·차축(액슬)·사고 항목 연결 자리 확보 */
  function openFeeTarget(res) {
    var tk = talk();
    try { if (tk && tk.openDocSet) tk.openDocSet('fee'); } catch (e0) {}
    setTimeout(function () {
      var r8 = rk819();
      var patch = {};
      if (res) {
        if (res.plateNumber) patch.carNo = res.plateNumber;
        if (res.carType) patch.carType = res.carType;
        if (res.towedVehicle) patch.carType = res.towedVehicle;
      }
      try { if (r8 && r8.applyCase && Object.keys(patch).length) r8.applyCase(patch); } catch (e1) {}
      ensureFeeAnchor(patch);
    }, 260);
  }
  function ensureFeeAnchor(patch) {
    var host = q('#rk819Host .r819-page.on .r819-scroll') || id('rk819Host') || q('#rk819Host .r819-scroll'); if (!host) return;
    var old = id('rk844FeeAnchor'); if (old && old.parentNode) old.parentNode.removeChild(old);
    var box = document.createElement('div'); box.id = 'rk844FeeAnchor';
    box.style.cssText = 'margin:6px 10px 0;padding:7px 9px;border-radius:13px;background:rgba(224,242,254,.92);border:1px solid #7dd3fc;color:#075985;display:flex;flex-wrap:wrap;align-items:center;gap:5px;font-size:10.8px;font-weight:900;';
    var chips = ['톤수', '하체작업', '차축·액슬', '사고 항목'];
    box.innerHTML = '<span style="margin-right:2px">사진에서 연결:</span>' + chips.map(function (c) { return '<span style="padding:3px 8px;border-radius:999px;background:#fff;border:1px solid #7dd3fc">' + c + '</span>'; }).join('')
      + (patch && patch.carNo ? '<span style="padding:3px 8px;border-radius:999px;background:#0b4a86;color:#fff">' + esc(patch.carNo) + '</span>' : '');
    host.insertBefore(box, host.firstChild);
    log('FeeAnchor', { chips: chips, carNo: (patch && patch.carNo) || '', at: Date.now() });
    setTimeout(function () { var b2 = id('rk844FeeAnchor'); if (b2 && b2.parentNode) { /* 유지 */ } }, 10);
  }

  /* [저장/다음] = 쓰임 고르기 카드 (기존 saveAnalyze 즉시 분석·닫기를 멈추고 먼저 용도를 묻는다) */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest('#ctCamSave');
    if (!b) return;
    var car = cam(); if (!car || !car.isOpen || !car.isOpen()) return;
    var n = car.getShotCount ? car.getShotCount() : 0;
    if (n <= 0) return;                 /* 사진 0장이면 기존 안내 그대로 */
    if (S.use.open) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); return; }
    if (S.flowBusy) return;             /* v860x 61 — 흐름 정리 중에는 막지 않고 기존 saveAnalyze(백그라운드 큐)로 통과(연속 촬영) */
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    openUseCard();
  }, true);

  /* ═══════════════════════════════════════════════════════════════════════════
     4. 도장 — 온디바이스 투명 PNG 추출 · 이 기기에만 저장
     ═══════════════════════════════════════════════════════════════════════════ */
  var ST = { open: false, src: '', img: null, out: null, bg: 50, shape: 'square', video: null, stream: null, onSaved: null };

  function loadStamps() {
    try {
      var j = JSON.parse(localStorage.getItem(STAMP_KEY) || '[]');
      if (Array.isArray(j)) return j.filter(function (x) { return x && x.dataUrl; });
    } catch (e) {}
    return [];
  }
  function storeStamps(list) {
    try { localStorage.setItem(STAMP_KEY, JSON.stringify(list)); return true; }
    catch (e) { log('StoreErr', String(e)); return false; }
  }

  function extractStamp(img, bg, shape) {
    var MAX = 420;
    var w0 = img.naturalWidth || img.width || MAX, h0 = img.naturalHeight || img.height || MAX;
    var sc = Math.min(1, MAX / Math.max(w0, h0));
    var w = Math.max(1, Math.round(w0 * sc)), h = Math.max(1, Math.round(h0 * sc));
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var g = cv.getContext('2d', { willReadFrequently: true });
    g.drawImage(img, 0, 0, w, h);
    var im = g.getImageData(0, 0, w, h), d = im.data;
    /* 배경 깔끔하게: bg 0..100 — 높을수록 흰 배경을 더 세게 지운다 */
    var lo = 26 + (bg - 50) * 0.9;   /* 높을수록 흰 배경을 더 세게 지운다 */
    var hi = lo + 46;
    var inkCount = 0, alpha = new Uint8Array(w * h);
    var minX = w, minY = h, maxX = -1, maxY = -1;
    for (var i = 0, p = 0; i < w * h; i++, p += 4) {
      var r = d[p], gg = d[p + 1], b = d[p + 2];
      var L = r * 0.299 + gg * 0.587 + b * 0.114;
      var mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx - mn;
      var ink = Math.max(255 - L, sat * 1.15);
      var a = (ink - lo) / (hi - lo);
      a = a < 0 ? 0 : (a > 1 ? 1 : a);
      a = a * a * (3 - 2 * a);             /* 부드러운 가장자리 */
      var av = Math.round(a * 255);
      alpha[i] = av;
      d[p + 3] = av;
      if (av > 24) {
        inkCount++;
        var x = i % w, y = (i / w) | 0;
        if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
    var removedFrac = 1 - inkCount / (w * h);
    if (inkCount < 40 || maxX < 0) {
      /* 도장 잉크가 거의 안 보이면 원본 전체를 그대로(투명도만) 돌려준다 */
      minX = 0; minY = 0; maxX = w - 1; maxY = h - 1;
    }
    g.putImageData(im, 0, 0);
    var bw = maxX - minX + 1, bh = maxY - minY + 1;
    var pad = Math.round(Math.max(bw, bh) * 0.05);
    minX = Math.max(0, minX - pad); minY = Math.max(0, minY - pad);
    maxX = Math.min(w - 1, maxX + pad); maxY = Math.min(h - 1, maxY + pad);
    bw = maxX - minX + 1; bh = maxY - minY + 1;
    var side = Math.round(Math.max(bw, bh) * 1.12);
    var outS = Math.min(240, side);
    var out = document.createElement('canvas'); out.width = outS; out.height = outS;
    var og = out.getContext('2d');
    var k = outS / side;
    var dw = bw * k, dh = bh * k;
    var dx = (outS - dw) / 2, dy = (outS - dh) / 2;
    og.drawImage(cv, minX, minY, bw, bh, dx, dy, dw, dh);
    if (shape === 'circle') {
      og.globalCompositeOperation = 'destination-in';
      og.beginPath(); og.arc(outS / 2, outS / 2, outS * 0.485, 0, Math.PI * 2); og.closePath(); og.fill();
      og.globalCompositeOperation = 'source-over';
    }
    var url = out.toDataURL('image/png');
    return { dataUrl: url, w: outS, h: outS, inkFrac: Math.round((inkCount / (w * h)) * 1000) / 1000, removedFrac: Math.round(removedFrac * 1000) / 1000 };
  }

  function ensureStampDom() {
    if (id('rk844Stamp')) return;
    var el = document.createElement('div'); el.id = 'rk844Stamp'; el.hidden = true;
    el.innerHTML = '<div class="rk844st-card" role="dialog" aria-modal="true" aria-label="도장 만들기 — 투명 PNG 추출">'
      + '<div class="rk844st-hd"><b>도장 만들기</b><span>흰 종이 배경은 자동으로 지워져요 · 온디바이스</span><button type="button" id="rk844stX" aria-label="도장 만들기 닫기">✕</button></div>'
      + '<div class="rk844st-body">'
      + '<div class="rk844st-stage" id="rk844stStage">'
      + '<video id="rk844stVideo" playsinline autoplay muted hidden></video>'
      + '<img id="rk844stImg" alt="도장 미리보기 — 투명 PNG" hidden>'
      + '<div class="rk844st-guide" id="rk844stGuide" hidden><i></i></div>'
      + '<span class="rk844st-empty" id="rk844stEmpty">도장을 흰 종이에 찍어 카메라로 비춰 주세요</span>'
      + '</div>'
      + '<div class="rk844st-acts"><button type="button" id="rk844stShoot">촬영</button><button type="button" id="rk844stPick">사진 고르기</button></div>'
      + '<input type="file" id="rk844stFile" accept="image/*" hidden>'
      + '<div class="rk844st-ctl"><label>배경 깔끔하게 <input type="range" id="rk844stBg" min="0" max="100" value="50" aria-label="배경 깔끔하게 — 흰 배경 제거 세기"></label>'
      + '<div class="rk844st-seg" role="group" aria-label="도장 모양"><button type="button" data-shape="square" class="is-on" aria-pressed="true">사각</button><button type="button" data-shape="circle" aria-pressed="false">원형</button></div></div>'
      + '<div class="rk844st-save"><input id="rk844stName" type="text" maxlength="24" placeholder="도장 이름 (예: 회사 직인)" value="회사 직인" aria-label="도장 이름"><button type="button" id="rk844stSave">이 기기에 저장</button></div>'
      + '<p class="rk844st-sec">도장 이미지는 서버에 올라가지 않고 이 기기에만 저장됩니다. 실인감 대신 회사 직인·사용인감 사용을 권장해요.</p>'
      + '<div class="rk844st-list" id="rk844stList"></div>'
      + '<div class="rk844st-listft"><button type="button" id="rk844stClear">저장한 도장 전체 삭제</button></div>'
      + '</div></div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk844stX')) { closeStamp(); return; }
      if (t.closest('#rk844stPick')) { var f = id('rk844stFile'); if (f) { f.value = ''; f.click(); } return; }
      if (t.closest('#rk844stShoot')) { stampShoot(); return; }
      if (t.closest('#rk844stSave')) { saveCurrentStamp(); return; }
      if (t.closest('#rk844stClear')) { clearAllStamps(); return; }
      var shb = t.closest('[data-shape]');
      if (shb) {
        ST.shape = shb.getAttribute('data-shape');
        qa('[data-shape]', el).forEach(function (b) { var on = b === shb; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
        if (ST.img) renderStampExtract();
        return;
      }
      var it = t.closest('.rk844st-item');
      if (it) {
        var idv = it.getAttribute('data-sid');
        if (t.closest('.rk844st-del')) { deleteStamp(idv); return; }
        if (t.closest('.rk844st-use')) { var rec = loadStamps().filter(function (x) { return x.id === idv; })[0]; if (rec) { closeStamp(); applyDocStamp(rec); } return; }
      }
    });
    var rr = id('rk844stBg');
    if (rr) rr.addEventListener('input', function () { ST.bg = Number(rr.value) || 50; if (ST.img) renderStampExtract(); });
    var fi = id('rk844stFile');
    if (fi) fi.addEventListener('change', function () {
      var f = fi.files && fi.files[0]; if (!f) return;
      var rd = new FileReader(); rd.onload = function () { stopStampCam(); setStampSource(String(rd.result || '')); }; rd.readAsDataURL(f);
    });
    window.addEventListener('resize', function () { /* noop */ });
  }

  function startStampCam() {
    var v = id('rk844stVideo'); if (!v) return;
    if (ST.stream) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      uiToast('이 브라우저에서는 카메라를 열 수 없어요 — [사진 고르기]를 눌러 주세요');
      return;
    }
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } }).then(function (st) {
      ST.stream = st;
      try { v.srcObject = st; } catch (e0) {}
      try { var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e1) {}
      v.hidden = false;
      var gd = id('rk844stGuide'); if (gd) gd.hidden = false;
      var em = id('rk844stEmpty'); if (em) em.hidden = true;
      var sh = id('rk844stShoot'); if (sh) sh.textContent = '촬영';
      log('StampCam', { live: true, at: Date.now() });
    })['catch'](function () {
      uiToast('카메라를 열 수 없어요 — [사진 고르기]로 도장 사진을 골라 주세요');
      log('StampCam', { live: false });
    });
  }
  function stopStampCam() {
    try { if (ST.stream) ST.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e0) {} }); } catch (e1) {}
    ST.stream = null;
    var v = id('rk844stVideo'); if (v) { try { v.srcObject = null; } catch (e2) {} v.hidden = true; }
    var gd = id('rk844stGuide'); if (gd) gd.hidden = true;
  }
  function stampShoot() {
    var v = id('rk844stVideo');
    if (ST.stream && v && v.videoWidth) {
      var w = v.videoWidth, h = v.videoHeight;
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(v, 0, 0, w, h);
      var url = cv.toDataURL('image/jpeg', 0.92);
      stopStampCam();
      setStampSource(url);
      log('StampShoot', { w: w, h: h, at: Date.now() });
      return;
    }
    startStampCam();
  }
  function setStampSource(dataUrl) {
    ST.src = dataUrl; ST.out = null;
    var img = new Image();
    img.onload = function () {
      ST.img = img;
      renderStampExtract();
      log('StampSource', { w: img.naturalWidth, h: img.naturalHeight, at: Date.now() });
    };
    img.onerror = function () { uiToast('사진을 불러오지 못했어요 · 다시 골라 주세요'); };
    img.src = dataUrl;
  }
  function renderStampExtract() {
    if (!ST.img) return;
    var res = extractStamp(ST.img, ST.bg, ST.shape);
    ST.out = res;
    var im = id('rk844stImg');
    if (im) { im.src = res.dataUrl; im.hidden = false; }
    var em = id('rk844stEmpty'); if (em) em.hidden = true;
    var sh = id('rk844stShoot'); if (sh) sh.textContent = '다시 찍기';
    log('StampExtract', { w: res.w, h: res.h, inkFrac: res.inkFrac, removedFrac: res.removedFrac, bg: ST.bg, shape: ST.shape, len: res.dataUrl.length, at: Date.now() });
    try { window.__rk844StampOut = { w: res.w, h: res.h, inkFrac: res.inkFrac, removedFrac: res.removedFrac, shape: ST.shape, bg: ST.bg }; } catch (e0) {}
  }
  function renderStampList() {
    var box = id('rk844stList'); if (!box) return;
    var list = loadStamps();
    if (!list.length) { box.innerHTML = '<div style="font-size:11px;color:#64748b;font-weight:800;text-align:center;padding:4px 0">아직 저장한 도장이 없어요</div>'; return; }
    box.innerHTML = list.map(function (s) {
      return '<div class="rk844st-item" data-sid="' + esc(s.id) + '"><img src="' + s.dataUrl + '" alt=""><b>' + esc(s.name) + '</b>'
        + '<button type="button" class="rk844st-use">문서에 날인</button><button type="button" class="rk844st-del">삭제</button></div>';
    }).join('');
  }
  function saveCurrentStamp() {
    if (!ST.out) { uiToast('먼저 도장을 찍거나 사진을 골라 주세요'); return false; }
    var list = loadStamps();
    if (list.length >= 12) { uiToast('도장은 최대 12개까지 저장할 수 있어요'); return false; }
    var nm = id('rk844stName'); var name = (nm && nm.value || '').trim() || ('도장 ' + (list.length + 1));
    var rec = { id: 'st' + Date.now().toString(36), name: name.slice(0, 24), dataUrl: ST.out.dataUrl, shape: ST.shape, at: Date.now() };
    list.push(rec);
    var ok = storeStamps(list);
    if (!ok) { uiToast('저장 공간이 부족해 도장을 저장하지 못했어요'); return false; }
    renderStampList();
    uiToast('도장을 이 기기에 저장했어요 · 서버 전송 0건');
    log('StampSaved', { id: rec.id, name: rec.name, total: list.length, at: Date.now() });
    try { window.__rk844StampSaved = { id: rec.id, name: rec.name, total: list.length, len: rec.dataUrl.length }; } catch (e0) {}
    if (ST.onSaved) { var cb = ST.onSaved; ST.onSaved = null; closeStamp(); cb(rec); }
    return true;
  }
  function deleteStamp(sid) {
    var list = loadStamps().filter(function (s) { return s.id !== sid; });
    storeStamps(list); renderStampList();
    uiToast('도장 1개를 삭제했어요');
    log('StampDeleted', { sid: sid, left: list.length });
  }
  function clearAllStamps() {
    var n = loadStamps().length;
    storeStamps([]); renderStampList();
    uiToast(n ? '저장한 도장을 모두 삭제했어요' : '삭제할 도장이 없어요');
    log('StampCleared', { n: n });
  }
  function openStamp(opts) {
    opts = opts || {};
    ensureStampDom();
    ST.open = true; ST.onSaved = opts.onSaved || null;
    var el = id('rk844Stamp'); if (el) el.hidden = false;
    renderStampList();
    var bg = id('rk844stBg'); if (bg) bg.value = String(ST.bg);
    if (opts.src) {
      stopStampCam();
      var im = id('rk844stImg'); if (im) im.hidden = true;
      setStampSource(opts.src);
    } else {
      ST.src = ''; ST.img = null; ST.out = null;
      var im2 = id('rk844stImg'); if (im2) { im2.hidden = true; im2.removeAttribute('src'); }
      var em = id('rk844stEmpty'); if (em) em.hidden = false;
      var sh = id('rk844stShoot'); if (sh) sh.textContent = '촬영';
      startStampCam();
    }
    log('StampOpen', { src: !!opts.src, at: Date.now() });
    return true;
  }
  function closeStamp() {
    ST.open = false; ST.onSaved = null;
    stopStampCam();
    var el = id('rk844Stamp'); if (el) el.hidden = true;
  }

  /* ── 도장 선택 시트 (문서 [도장] 버튼) ── */
  function ensureStampPick() {
    if (id('rk844StampPick')) return;
    var el = document.createElement('div'); el.id = 'rk844StampPick'; el.hidden = true;
    el.innerHTML = '<div class="rk844p-card" role="dialog" aria-modal="true" aria-label="도장 선택 — 저장한 도장을 눌러 날인">'
      + '<div class="rk844p-hd"><b>어떤 도장을 날인할까요?</b><button type="button" id="rk844pX">닫기</button></div>'
      + '<div id="rk844pBody"></div>'
      + '<button type="button" class="rk844p-new" id="rk844pNew">새 도장 만들기 (사진에서 투명 PNG로)</button>'
      + '<p class="rk844p-sec">도장은 이 기기에만 저장돼요 · 서버 전송 0건</p>'
      + '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk844pX') || t === el) { closeStampPick(); return; }
      var it = t.closest('.rk844p-item');
      if (it) { var sid = it.getAttribute('data-sid'); var rec = loadStamps().filter(function (x) { return x.id === sid; })[0]; closeStampPick(); if (rec) applyDocStamp(rec); return; }
      if (t.closest('#rk844pNew')) { closeStampPick(); openStamp({ onSaved: function (rec) { applyDocStamp(rec); } }); return; }
    });
  }
  function openStampPick() {
    ensureStampPick();
    var body = id('rk844pBody'); var list = loadStamps();
    if (body) {
      if (!list.length) body.innerHTML = '<div class="rk844p-empty">아직 저장한 도장이 없어요.<br>아래 [새 도장 만들기]로 사진에서 도장만 오려 보세요.</div>';
      else body.innerHTML = '<div class="rk844p-list">' + list.map(function (s) {
        return '<button type="button" class="rk844p-item" data-sid="' + esc(s.id) + '"><img src="' + s.dataUrl + '" alt=""><b>' + esc(s.name) + '</b></button>';
      }).join('') + '</div>';
    }
    var el = id('rk844StampPick'); if (el) el.hidden = false;
    log('StampPick', { n: list.length, at: Date.now() });
  }
  function closeStampPick() { var el = id('rk844StampPick'); if (el) el.hidden = true; }

  /* ═══════════════════════════════════════════════════════════════════════════
     문서 [도장] 날인 — 드래그 · 크기 조절 · PNG/PDF 반영
     ═══════════════════════════════════════════════════════════════════════════ */
  var DS = { on: false, stamp: null, img: null, page: 0, pos: {}, el: null, layer: null, bar: null, drag: null };

  function docPageEl() { return q('#rk819Host .r819-page.on') || id('rk819Host'); }
  function curDocPage() { try { var r8 = rk819(); return r8 && r8.state ? (r8.state().page || 0) : 0; } catch (e) { return 0; } }

  function ensureDocStampBtn() {
    var top = q('#rk819Top .r819-toprow'); if (!top) return;
    if (top.querySelector('#rk844DocStampBtn')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'rk844DocStampBtn'; b.className = 'rk844-dsbtn'; b.textContent = '도장';
    b.setAttribute('aria-label', '도장 날인 — 저장한 도장을 골라 문서에 찍기');
    b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openStampPick(); });
    var z = top.querySelector('#rk819ZoomBtn');
    top.insertBefore(b, z || null);
  }

  function applyDocStamp(rec) {
    if (!rec || !rec.dataUrl) return;
    DS.on = true; DS.stamp = rec;
    DS.img = new Image(); DS.img.src = rec.dataUrl;
    DS.page = curDocPage();
    if (!DS.pos[DS.page]) DS.pos[DS.page] = { x: 0.62, y: 0.70, w: 0.22 };
    showDocLayer();
    uiToast('도장을 날인했어요 — 끌어서 옮기고 모서리로 크기를 바꿔요');
    log('DocStampOn', { id: rec.id, name: rec.name, page: DS.page, pos: DS.pos[DS.page], at: Date.now() });
    try { window.__rk844DocStamp = { on: true, id: rec.id, name: rec.name, page: DS.page, pos: DS.pos[DS.page] }; } catch (e0) {}
  }
  function hideDocStamp() {
    DS.on = false;
    if (DS.layer && DS.layer.parentNode) DS.layer.parentNode.removeChild(DS.layer);
    if (DS.bar && DS.bar.parentNode) DS.bar.parentNode.removeChild(DS.bar);
    DS.layer = null; DS.el = null; DS.bar = null;
    try { window.__rk844DocStamp = { on: false }; } catch (e0) {}
  }

  function showDocLayer() {
    hideDocStampLayerOnly();
    var layer = document.createElement('div'); layer.id = 'rk844DocLayer';
    var st = document.createElement('div'); st.id = 'rk844DocStamp'; st.setAttribute('role', 'img'); st.setAttribute('aria-label', '도장 — 끌어서 위치 이동, 모서리로 크기');
    st.innerHTML = '<span class="rk844-dh" aria-hidden="true">⤡</span>';
    layer.appendChild(st);
    document.body.appendChild(layer);
    DS.layer = layer; DS.el = st;

    var bar = document.createElement('div'); bar.id = 'rk844DocBar';
    bar.innerHTML = '<span>도장 — 끌어서 이동 · 모서리로 크기</span><button type="button" id="rk844DocSwap">바꾸기</button><button type="button" id="rk844DocPng">PNG 저장</button><button type="button" id="rk844DocOff">빼기</button>';
    document.body.appendChild(bar);
    DS.bar = bar;
    bar.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk844DocSwap')) { openStampPick(); return; }
      if (t.closest('#rk844DocPng')) { saveDocPngWithStamp(); return; }
      if (t.closest('#rk844DocOff')) { hideDocStamp(); uiToast('문서에서 도장을 뺐어요'); return; }
    });
    st.addEventListener('pointerdown', onStampPointerDown);
    layoutDocStamp();
    if (!DS._scrollBound) {
      DS._scrollBound = true;
      document.addEventListener('scroll', function () { if (DS.on) layoutDocStamp(); }, true);
      window.addEventListener('resize', function () { if (DS.on) layoutDocStamp(); });
    }
    log('DocLayer', { at: Date.now() });
  }
  function hideDocStampLayerOnly() {
    if (DS.layer && DS.layer.parentNode) DS.layer.parentNode.removeChild(DS.layer);
    if (DS.bar && DS.bar.parentNode) DS.bar.parentNode.removeChild(DS.bar);
    DS.layer = null; DS.el = null; DS.bar = null;
  }

  function layoutDocStamp() {
    if (!DS.on || !DS.el) return;
    var page = docPageEl(); if (!page) return;
    var r = page.getBoundingClientRect();
    var p = DS.pos[DS.page] || (DS.pos[DS.page] = { x: 0.62, y: 0.70, w: 0.22 });
    DS.layer.style.left = Math.round(r.left) + 'px'; DS.layer.style.top = Math.round(r.top) + 'px';
    DS.layer.style.width = Math.round(r.width) + 'px'; DS.layer.style.height = Math.round(r.height) + 'px';
    var sidem = Math.round(p.w * r.width);
    DS.el.style.left = Math.round(p.x * r.width) + 'px';
    DS.el.style.top = Math.round(p.y * r.height) + 'px';
    DS.el.style.width = sidem + 'px'; DS.el.style.height = sidem + 'px';
    DS.el.style.backgroundImage = 'url("' + DS.stamp.dataUrl + '")';
  }
  function clampPos(p) {
    p.w = Math.max(0.08, Math.min(0.5, p.w));
    p.x = Math.max(0, Math.min(1 - p.w, p.x));
    p.y = Math.max(0, Math.min(1 - p.w, p.y));
    return p;
  }
  function onStampPointerDown(e) {
    e.preventDefault();
    var st = e.currentTarget, page = docPageEl(); if (!page) return;
    var pr = page.getBoundingClientRect();
    var p = DS.pos[DS.page];
    var isResize = !!(e.target && e.target.closest && e.target.closest('.rk844-dh'));
    var start = { px: e.clientX, py: e.clientY, x: p.x, y: p.y, w: p.w };
    try { st.setPointerCapture(e.pointerId); } catch (e0) {}
    function mv(ev) {
      var dx = (ev.clientX - start.px) / pr.width, dy = (ev.clientY - start.py) / pr.height;
      if (isResize) { p.w = start.w + Math.max(dx, dy); }
      else { p.x = start.x + dx; p.y = start.y + dy; }
      clampPos(p); layoutDocStamp();
    }
    function up() {
      document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up);
      DS.pos[DS.page] = p;
      log('DocStampMove', { page: DS.page, x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100, w: Math.round(p.w * 100) / 100 });
    }
    document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up);
  }

  function stampPrintCss() {
    return '<style>.sheet{position:relative!important}.rk844-print-stamp{position:absolute;z-index:30;pointer-events:none;mix-blend-mode:multiply;opacity:.94}</style>';
  }
  function injectStampIntoPrintHtml(html) {
    if (!DS.on || !DS.stamp || !html) return html;
    var p = DS.pos[DS.page] || { x: 0.62, y: 0.70, w: 0.22 };
    /* 인쇄 문서는 2페이지(계산서) 기준 — 동의서 페이지(0)에서도 같은 자리 */
    var x = (p.x * 100).toFixed(2), y = (p.y * 100).toFixed(2), w = (p.w * 100).toFixed(2);
    var im = '<img class="rk844-print-stamp" src="' + DS.stamp.dataUrl + '" alt="도장" style="left:' + x + '%;top:' + y + '%;width:' + w + '%">';
    var out = html;
    var i = out.indexOf('<div class="sheet">');
    if (i >= 0) out = out.slice(0, i + '<div class="sheet">'.length) + stampPrintCss() + im + out.slice(i + '<div class="sheet">'.length);
    else out = out.replace('</body>', stampPrintCss() + im + '</body>');
    return out;
  }
  function printWithStamp() {
    var r8 = rk819(); var tk = talk();
    if (!r8 || !r8.buildPrintHtml) { uiToast('문서 인쇄를 준비하지 못했어요'); return null; }
    var stt = r8.state ? r8.state() : {};
    var opt = stt.printOpt || 'calc';
    var html = r8.buildPrintHtml('invoice', opt);
    html = injectStampIntoPrintHtml(html);
    try { window.__rk819PrintHtml = html; window.__talkDSPrintHtml = html; } catch (e0) {}
    var w = null; try { w = window.open('', '_blank'); } catch (e1) { w = null; }
    if (w) {
      try {
        w.document.open(); w.document.write(html); w.document.close();
        setTimeout(function () { try { w.focus(); w.print(); } catch (e2) {} }, 450);
        log('Print', { via: 'window', stamped: true, opt: opt, len: html.length, at: Date.now() });
      } catch (e3) {}
    } else {
      try {
        var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0';
        f.srcdoc = html; document.body.appendChild(f);
        f.onload = function () { setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e4) {} setTimeout(function () { try { f.parentNode.removeChild(f); } catch (e5) {} }, 60000); }, 320); };
        log('Print', { via: 'iframe', stamped: true, opt: opt, len: html.length, at: Date.now() });
      } catch (e6) {}
    }
    try { window.__rk844LastPrint = { opt: opt, stamped: true, hasStampImg: html.indexOf('rk844-print-stamp') >= 0, len: html.length, at: Date.now() }; } catch (e7) {}
    uiToast('A4 인쇄 창을 열었어요 — 도장 포함 · 「PDF로 저장」을 고르세요');
    return window.__rk844LastPrint;
  }

  /* A4 문서 캔버스(900×1273 등) toDataURL 합성 — PNG 저장에도 도장 반영 */
  var ORIG_TO_DATA_URL = HTMLCanvasElement.prototype.toDataURL;
  function isDocA4Canvas(cv) {
    try {
      if (!cv || !cv.width || !cv.height) return false;
      var ratio = cv.width / cv.height;
      return cv.width >= 600 && ratio > 0.68 && ratio < 0.74;
    } catch (e) { return false; }
  }
  HTMLCanvasElement.prototype.toDataURL = function (type, q2) {
    try {
      if (DS.on && DS.stamp && DS.img && DS.img.complete && DS.img.naturalWidth && type === 'image/png' && isDocA4Canvas(this)) {
        var p = DS.pos[DS.page] || { x: 0.62, y: 0.70, w: 0.22 };
        var c = document.createElement('canvas'); c.width = this.width; c.height = this.height;
        var g = c.getContext('2d'); g.drawImage(this, 0, 0);
        var sw = p.w * this.width;
        g.globalAlpha = 0.94; g.drawImage(DS.img, p.x * this.width, p.y * this.height, sw, sw);
        var out = ORIG_TO_DATA_URL.call(c, type, q2);
        log('PngStamp', { w: this.width, h: this.height, at: Date.now() });
        return out;
      }
    } catch (e) {}
    return ORIG_TO_DATA_URL.call(this, type, q2);
  };

  function saveDocPngWithStamp() {
    var tk = talk();
    var page = curDocPage();
    var kind = page === 0 ? 'consent' : 'invoice';
    if (!tk || !tk.dsSavePng) { uiToast('PNG 저장을 지원하지 않아요'); return Promise.resolve(null); }
    return tk.dsSavePng(kind).then(function (r) {
      if (r) uiToast('PNG 저장 — 도장 포함 · 내 파일 → 다운로드에 저장됐어요');
      log('DocPng', { kind: kind, stamped: DS.on, w: r && r.w, h: r && r.h, at: Date.now() });
      return r;
    })['catch'](function (e) { uiToast('PNG 저장에 실패했어요'); log('DocPngErr', String(e)); return null; });
  }

  /* 인쇄 버튼 가로채기 — 도장이 켜져 있으면 도장 포함 HTML 로 인쇄 */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#r819DoPrint') && DS.on && DS.stamp) {
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      closePrintSheet();
      printWithStamp();
    }
  }, true);
  function closePrintSheet() {
    var p = id('rk819Print'); if (p) p.hidden = true;
    try { var r8 = rk819(); if (r8 && r8.closePrint) r8.closePrint(true); } catch (e0) {}
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     5. 사진 결과 카드 [갤러리 저장/공유] · 사용설명서 도장 카드 · 음성/텍스트 «도장 찍어줘»
     ═══════════════════════════════════════════════════════════════════════════ */
  function ensurePhotoNoteBtn(root) {
    var acts = qa('.tr-photo-note-acts', root || document);
    acts.forEach(function (a) {
      if (a.querySelector('.rk844-gsave')) return;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tr-pn-btn rk844-gsave'; b.setAttribute('data-rk844-gsave', '1');
      b.setAttribute('aria-label', '갤러리 저장/공유 — 내 파일로 저장하거나 공유 시트 열기');
      b.textContent = '갤러리 저장/공유';
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var media = a.closest('.tr-photo-media') || a.closest('.tr-bub-photo');
        var img = media ? media.querySelector('.tr-bub-img, img') : null;
        var src = img ? (img.currentSrc || img.src) : '';
        if (!src) { var car = cam(); var ss = car && car.getShots ? car.getShots() : []; src = ss.length ? ss[ss.length - 1].dataUrl : ''; }
        if (!src) { uiToast('저장할 사진이 없어요'); return; }
        gallerySaveOrShare(src, fileBase() + '.jpg', true);
      });
      a.appendChild(b);
      log('PhotoNoteBtn', { at: Date.now() });
    });
  }

  function ensureGuideCardVisible() {
    var sc = id('rk816mScroll'); if (!sc) return;
    if (id('rk844GuideCard')) return;
    var sec = document.createElement('section'); sec.id = 'rk844GuideCard'; sec.className = 'rk844-gcard';
    sec.setAttribute('aria-label', '도장 만들기 · 날인 안내');
    sec.innerHTML = '<b>도장 만들기 · 날인</b>'
      + '<ol><li>만능 카메라 [더보기] › 도장 만들기 — 또는 “도장 찍어줘”라고 말하세요.</li>'
      + '<li>흰 종이에 찍은 도장을 사진으로 찍으면 배경을 지워 투명 PNG로 오려요 · 배경 깔끔하게 슬라이더 · 원형/사각 크롭.</li>'
      + '<li>서류 화면 위 [도장]을 눌러 골라 끌어서 옮기고 모서리로 크기를 바꾸면 PNG·PDF에 그대로 찍혀요.</li></ol>'
      + '<p class="rk844-gsec">도장 이미지는 서버에 올라가지 않고 이 기기에만 저장됩니다. 실인감 대신 회사 직인·사용인감 사용을 권장해요.</p>'
      + '<button type="button" id="rk844GuideOpen">도장 만들기 열기</button>';
    var ribbon = sc.querySelector('.m-endribbon');
    sc.insertBefore(sec, ribbon || null);
    var gb = sec.querySelector('#rk844GuideOpen');
    if (gb) gb.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      try { var bk = id('rk816mBack'); if (bk) bk.click(); } catch (e0) {}
      openStamp({});
    });
    log('GuideCard', { at: Date.now(), where: 'rk816mManual' });
  }

  function ensureGuideCard() {
    try { ensureGuideCardVisible(); } catch (eGv) {}
    var list = id('talkGuideList'); if (!list) return;
    if (list.querySelector('.rk844-gd')) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'tr-gd-item rk844-gd'; b.setAttribute('data-gd', 'stamp844');
    b.innerHTML = '<span class="tr-gd-ic" aria-hidden="true">' + IC.stamp + '</span>'
      + '<span class="tr-gd-tx"><b>도장 만들기 · 날인</b>'
      + '<span>① 만능 카메라 [더보기] › 도장 만들기, 또는 “도장 찍어줘”라고 말하세요 ② 흰 종이에 찍은 도장을 사진으로 찍으면 배경을 지워 투명 PNG로 오려요 ③ 서류 화면 [도장]을 눌러 골라 끌어서 옮기고 모서리로 크기를 바꾸면 PNG·PDF에 그대로 찍혀요</span>'
      + '<em>도장 이미지는 서버에 올라가지 않고 이 기기에만 저장됩니다. 실인감 대신 회사 직인·사용인감 사용을 권장해요.</em></span>'
      + '<span class="tr-gd-go" aria-hidden="true">›</span>';
    b.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      try { var tk = talk(); if (tk && tk.closeGuide) tk.closeGuide(true); } catch (e0) {}
      try { var cg = cam(); if (cg && cg.isOpen && cg.isOpen()) cg.close(); } catch (eCg) {}
      openStamp({});
    });
    list.appendChild(b);
    log('GuideCard', { at: Date.now() });
  }

  var STAMP_CMD_RE = /(도장|직인).*(찍|만들|등록|열어|열|뽑|추출|저장|모드|스캔)|^(도장|직인)(\s*찍어줘)?$/;
  function isStampCmd(txt) { return STAMP_CMD_RE.test(String(txt || '').replace(/\s+/g, '')); }
  var _origHandleTalkText = null;
  function tryStampCmdFromInput() {
    var ti = id('textInput'); if (!ti) return false;
    var v = String(ti.value || '').trim();
    if (!v || !isStampCmd(v)) return false;
    try { ti.value = ''; ti.dispatchEvent(new Event('input', { bubbles: true })); } catch (e0) {}
    try { if (window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()) window.__talkCam.close(); } catch (e1) {}
    openStamp({});
    log('StampCmd', { text: v, at: Date.now() });
    return true;
  }
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    var t = e.target; if (!t || t.id !== 'textInput') return;
    if (tryStampCmdFromInput()) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
  }, true);
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#sendBtn')) { if (tryStampCmdFromInput()) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } }
  }, true);

  /* ═══════════════════════════════════════════════════════════════════════════
     6. 동기화 루프 · 초기화 · 검증 API
     ═══════════════════════════════════════════════════════════════════════════ */
  var lastOpen = false, lastShots = -1, lastPage = -1;
  function tick() {
    var ct = id('ctCam');
    var open = !!(ct && !ct.hidden);
    var car = cam();
    if (open) {
      ensureCamChrome();
      var st = (car && car.state) || {};
      /* torch 미지원 → 상단 플래시 토글 조용히 숨김 */
      if (st.stream && st.torch === false) ct.classList.add('rk844-noflash'); else ct.classList.remove('rk844-noflash');
      /* 영문 HUD 잔존 제거 */
      var hud = id('ctCamHud'); if (hud && hud.parentNode) hud.parentNode.removeChild(hud);
      if (!open === lastOpen) { /* noop */ }
      /* 촬영 장수 변화 → 단계 배너 */
      var shotsEl = id('ctCamShot'); var n = car && car.getShotCount ? car.getShotCount() : 0;
      if (n !== lastShots) {
        if (n > 0 && S.steps === 0 && !S.use.open && !S.flowBusy) stepsShow(1);
        else if (n === 0 && S.steps && !S.flowBusy) stepsHide();
        lastShots = n;
      }
      /* 도장 편집기의 카메라가 열려 있으면 메인 카메라 스트림은 잠시 멈춤(같은 카메라 충돌 방지) */
    } else {
      if (lastOpen) { setMore(false); lastShots = -1; if (!S.flowBusy && !S.use.open && S.steps && S.steps < 3) stepsHide(); clearQuadOverlay(); }
    }
    lastOpen = open;

    /* 문서 화면 [도장] 버튼 · 도장 버튼이 보이면 레이어 위치 갱신 */
    if (q('#rk819Top')) ensureDocStampBtn();
    if (DS.on) {
      var pg = curDocPage();
      if (pg !== DS.page) { DS.page = pg; if (!DS.pos[pg]) DS.pos[pg] = { x: 0.62, y: 0.70, w: 0.22 }; }
      var tk = talk(); var view = tk && tk.state ? tk.state.view : '';
      if (view !== 'docset') { hideDocStamp(); }
      else layoutDocStamp();
    }

    ensurePhotoNoteBtn();
    ensureGuideCard();
  }

  var tickT = 0;
  function scheduleTick() { if (tickT) return; tickT = setTimeout(function () { tickT = 0; try { tick(); } catch (e) { log('TickErr', String(e)); } }, 120); }

  var quadT = 0;
  function quadLoop() {
    clearTimeout(quadT);
    try { quadTick(); } catch (e) { log('QuadErr', String(e)); }
    quadT = setTimeout(quadLoop, 160);
  }

  /* 토스트 «미지원» 조용히 숨김 (토치 미지원 기기) */
  function initToastGuard() {
    var tt = id('ctCamToast'); if (!tt) return;
    try {
      var mo = new MutationObserver(function () {
        var car = cam(); var st = (car && car.state) || {};
        if (st.stream && st.torch === false && /(미지원|지원하지\s*않)/.test(String(tt.textContent || ''))) {
          setTimeout(function () { try { tt.classList.remove('is-on'); } catch (e) {} }, 0);
        }
      });
      mo.observe(tt, { childList: true, characterData: true, subtree: true });
    } catch (e0) {}
  }

  function init() {
    ensureCamChrome();
    ensureSteps();
    ensureUseCard();
    initToastGuard();
    tick();
    setInterval(function () { try { tick(); } catch (e) {} }, 400);
    quadLoop();
    try {
      var mo = new MutationObserver(function () { scheduleTick(); });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e1) {}
    window.addEventListener('resize', function () { if (cam && cam().isOpen && cam().isOpen()) { try { drawQuad(S.quad.last); } catch (e) {} } });
    log('Ready', { at: Date.now() });
  }

  /* ══ 검증 API ══════════════════════════════════════════════════════════════ */
  window.__rk844 = {
    version: VERSION,
    state: function () {
      var ct = id('ctCam'); var car = cam(); var st = car ? car.state : {};
      var visBtns = qa('#ctCamFrame button').filter(function (b) { var c = getComputedStyle(b); var r = b.getBoundingClientRect(); return c.display !== 'none' && c.visibility !== 'hidden' && r.width > 2 && r.height > 2; }).map(function (b) { return b.id || (b.getAttribute('data-rk817b-cam') || '') || String(b.className).split(' ')[0]; });
      return {
        version: VERSION,
        camOpen: !!(ct && !ct.hidden), visBtns: visBtns,
        hud: !!id('ctCamHud'), hudDisp: q('#ctCamFrame .ct-hud') ? getComputedStyle(q('#ctCamFrame .ct-hud')).display : 'gone',
        bar: !!id('rk844Bar'), moreOpen: S.moreOpen, steps: S.steps,
        useOpen: S.use.open, usePage: S.use.page, dedupeOpen: S.dedupe.open, flowBusy: S.flowBusy,
        quad: { on: S.quad.on, last: S.quad.last, lum: S.quad.lum, chip: S.quad.chip, stableSince: S.quad.stableSince },
        torch: st.torch, flashMode: st.flashMode, noflash: !!(ct && ct.classList.contains('rk844-noflash')),
        shots: car && car.getShotCount ? car.getShotCount() : 0,
        stampOpen: ST.open, stampOut: ST.out ? { w: ST.out.w, h: ST.out.h, inkFrac: ST.out.inkFrac, removedFrac: ST.out.removedFrac, shape: ST.shape, bg: ST.bg } : null,
        stamps: loadStamps().map(function (s) { return { id: s.id, name: s.name, w: (s.dataUrl.length) }; }),
        docStamp: DS.on ? { on: true, id: DS.stamp && DS.stamp.id, page: DS.page, pos: DS.pos[DS.page] } : { on: false },
        lastSaved: S.lastSaved, share: S.share, zeroSend: window.__rk844ZeroSend || 0
      };
    },
    openUseCard: openUseCard, closeUseCard: closeUseCard, chooseUse: chooseUse,
    openStamp: openStamp, closeStamp: closeStamp, saveCurrentStamp: saveCurrentStamp, setStampBg: function (v) { ST.bg = Number(v) || 50; var r = id('rk844stBg'); if (r) r.value = String(ST.bg); renderStampExtract(); },
    setStampShape: function (s) { ST.shape = s === 'circle' ? 'circle' : 'square'; qa('#rk844Stamp [data-shape]').forEach(function (b) { var on = b.getAttribute('data-shape') === ST.shape; b.classList.toggle('is-on', on); }); renderStampExtract(); },
    loadStamps: loadStamps, applyDocStamp: applyDocStamp, openStampPick: openStampPick, hideDocStamp: hideDocStamp,
    printWithStamp: printWithStamp, saveDocPngWithStamp: saveDocPngWithStamp,
    gallerySaveOrShare: gallerySaveOrShare, isStampCmd: isStampCmd,
    toggleQuad: function (on) { S.quad.on = arguments.length ? !!on : !S.quad.on; return S.quad.on; },
    quadTick: quadTick, detectQuad: detectQuadFromVideo
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
