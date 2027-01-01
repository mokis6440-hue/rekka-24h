/*! rk-v920-studio.js — v920 128·129 «앱 안 통합 제작소» (영상 · 아바타 · 이미지 · 문서)
   로컬 미리보기 전용 · 푸시·배포 없음 · 외부 유료 API/영상 생성 과금 0 (대기열·미리보기 시뮬레이션).

   128 영상   — 프롬프트 · 길이(5초/10초) · 비율(9:16·16:9·1:1) · 멀티 엔진 후보
                (Gemini Omni(Veo 3.1) · Kling 4.0 · Seedance 2.5 — 병렬 비교 기본) → 진행률 → 미리보기 카드
                (무료/유료 크레딧 배지 구분 · 실과금 0)
   129 아바타 — 세부 지시 칩(바퀴 4개 · 모자 · 조교 완장 · 손 포즈/각도 · 배경 투명) + 프롬프트 → 조합 미리보기
   이미지     — 홍보 카드 · 스티커 · 현장 설명 이미지 빠른 템플릿 + 프롬프트
   문서       — 견적서 · 청구서 · 명세서 · 안내문 → 3사 병렬(Claude · Gemini · GPT) 초안 비교 미리보기

   저장 → 공유 원터치(1→2→3): 보관함 저장(localStorage rk920_studio_v1 · 자체 보관함/내 서류함 목록 연계)
   + 레키톡 보내기(시뮬레이션/토스트) + 다시 만들기 + 삭제(2회 확인).
   음성 훅: window.__rkV920.open(tab) · window.__rkV920.parseVoice(text) · window.__talk.handleUserText 가로채기.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkV920 && window.__rkV920.ver === '920') return;

  var V = '920';
  var LS = 'rk920_studio_v1';
  var STACK_KEY = 'v920studio';
  var GEN_MS = 1500;
  var MAX_SAVED = 24;
  var FONT = '"RK Pretendard", Pretendard, "Noto Sans KR", sans-serif';

  var TABS = ['video', 'avatar', 'image', 'doc'];
  var TAB_NAME = { video: '영상', avatar: '아바타', image: '이미지', doc: '문서', saved: '보관함' };
  var TAB_EMOJI = { video: '🎬', avatar: '🤖', image: '🖼️', doc: '📄', saved: '🗂' };

  var ENGINES = {
    video: [
      { id: 'gemini', ic: '✨', name: 'Gemini Omni', sub: 'Veo 3.1', credit: 'free' },
      { id: 'kling', ic: '🎞️', name: 'Kling 4.0', sub: '고품질', credit: 'paid' },
      { id: 'seedance', ic: '🚀', name: 'Seedance 2.5', sub: '빠름', credit: 'paid' }
    ],
    doc: [
      { id: 'claude', name: 'Claude', sub: '문장 정리', credit: 'paid' },
      { id: 'gemini', name: 'Gemini', sub: '무료 · 요약', credit: 'free' },
      { id: 'gpt', name: 'GPT', sub: '친절한 안내', credit: 'paid' }
    ]
  };
  var TPL = [
    { id: 'promo', em: '📣', name: '홍보 카드', desc: '전화·슬로건 카드', ph: '예) 겨울 빗길 긴급출동 — 렉카연대 1599-4984 홍보 카드' },
    { id: 'sticker', em: '😀', name: '스티커', desc: '레키 캐릭터 스티커', ph: '예) 엄지척하는 파란 레키 스티커 «출동 준비 완료!»' },
    { id: 'explain', em: '🛠️', name: '현장 설명', desc: '작업 안내 이미지', ph: '예) 견인 작업 3단계 — 차량 확인 · 작업 방법 · 예상 요금' }
  ];
  var DOCT = [
    { id: 'quote', em: '🧾', name: '견적서', desc: '작업 전 견적', cat: '견적서' },
    { id: 'bill', em: '💳', name: '청구서', desc: '작업 후 청구', cat: '거래처' },
    { id: 'statement', em: '📋', name: '명세서', desc: '항목별 내역', cat: '명세서' },
    { id: 'notice', em: '📣', name: '안내문', desc: '고객 안내 문자', cat: '거래처' }
  ];
  var HAND_POSES = ['wave_r', 'guide_l', 'both', 'rest'];
  var HAND_POSE_LB = { wave_r: '오른손 번쩍 인사', guide_l: '왼손 안내', both: '양손 번쩍', rest: '손 내림' };
  var HAND_ANGLES = [45, 90, 0, 135];
  var DEFAULT_REQ = {
    quote: '차량 87더9902 · 시흥시 목감동 → 서울 강남구 · 견인 150,000원',
    bill: '차량 87더9902 · 긴급 견인 완료 · 150,000원',
    statement: '차량 87더9902 · 견인 및 안전 이동',
    notice: '차량 87더9902 · 출동 기사님 배정 안내'
  };

  /* ── 0. 작은 도구 ─────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function clamp(v, a, b) { v = Number(v); if (!isFinite(v)) v = a; return Math.max(a, Math.min(b, v)); }
  function short(s, n) { s = clean(s); return s.length > n ? (s.slice(0, Math.max(1, n - 1)) + '…') : s; }
  function cl(c) { return c === 'free' ? '무료 크레딧' : '유료 크레딧'; }
  function logErr(where, e) { try { S.errors.push(String(where) + ': ' + String(e && e.message ? e.message : e)); if (S.errors.length > 20) S.errors.shift(); } catch (e0) {} }
  function pulse(ms) { try { if (navigator && navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} }
  function fmtWhen(ts) { try { var d = new Date(Number(ts) || now()); return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); } catch (e) { return ''; } }
  function mkId() { return 's' + now().toString(36) + Math.floor(Math.random() * 1e5).toString(36); }
  function copy(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return null; } }
  function upperRatioWord(r) { return r === '16:9' ? '가로' : r === '1:1' ? '정사각' : '세로'; }

  var ICO_BACK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.6 5.1 7.7 12l6.9 6.9" fill="none" stroke="currentColor" stroke-width="2.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  /* ── 1. 상태 ──────────────────────────────────────────────────────────── */
  var S = {
    open: false, tab: 'video', lastTab: 'video', built: false, hooked: false, ticks: 0,
    opts: {
      video: { prompt: '', len: 5, ratio: '9:16', engines: ['gemini', 'kling', 'seedance'] },
      avatar: { prompt: '', chips: { wheels4: true, hat: false, armband: false, handPose: 'wave_r', handAngle: 45, transparentBg: false } },
      image: { prompt: '', template: 'promo' },
      doc: { prompt: '', type: 'quote' }
    },
    gen: { on: false, tab: '', pct: 0, step: '', startAt: 0, timer: 0 },
    result: { video: null, avatar: null, image: null, doc: null },
    saved: [], savedArm: '', savedArmT: 0, disarmTimer: 0,
    toast: { text: '', at: 0, timer: 0 }, lastToast: null, lastSend: null, lastVoice: null,
    entries: { vaultBtn: false, plusBtn: false, legacyPlus: false, allTile: false },
    stats: { opens: 0, closes: 0, generated: 0, saved: 0, sent: 0, again: 0, deleted: 0, deletedSaved: 0, voice: 0 },
    errors: []
  };

  /* ── 2. 저장 (localStorage rk920_studio_v1) ────────────────────────────── */
  function loadSaved() {
    try {
      var raw = localStorage.getItem(LS);
      if (!raw) return;
      var j = JSON.parse(raw);
      var arr = (j && j.items && j.items.push) ? j.items : (j && j.push ? j : []);
      S.saved = arr.filter(function (x) { return x && x.id && x.tab && x.img; }).slice(0, MAX_SAVED);
    } catch (e) { S.saved = []; logErr('loadSaved', e); }
  }
  function persist() {
    try {
      localStorage.setItem(LS, JSON.stringify({ v: 1, items: S.saved, updatedAt: now() }));
      return true;
    } catch (e) { logErr('persist', e); return false; }
  }
  function findSaved(x) { for (var i = 0; i < S.saved.length; i++) if (S.saved[i].id === x) return S.saved[i]; return null; }

  /* ── 3. 캔버스 미리보기 그림 ──────────────────────────────────────────── */
  function mkCanvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function rr(g, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }
  function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); g.closePath(); g.fill(); }
  function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); g.closePath(); g.fill(); }
  function checker(g, W, H, sz) {
    g.fillStyle = '#f8fafc'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#dfe9f3';
    for (var y = 0; y < H; y += sz) for (var x = 0; x < W; x += sz) if (((x / sz) + (y / sz)) % 2 === 0) g.fillRect(x, y, sz, sz);
  }
  function sky(g, W, H) {
    var gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#a6dcff'); gr.addColorStop(0.55, '#e3f4ff'); gr.addColorStop(1, '#ffffff');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(253, 224, 71, .9)'; circ(g, W * 0.84, H * 0.14, Math.min(W, H) * 0.085);
    g.fillStyle = 'rgba(255, 255, 255, .92)';
    var cs = Math.min(W, H) * 0.0019; var cx0 = W * 0.15, cy0 = H * 0.13;
    ell(g, cx0, cy0, 70 * cs, 34 * cs); ell(g, cx0 + 46 * cs, cy0 - 22 * cs, 44 * cs, 34 * cs); ell(g, cx0 - 44 * cs, cy0 - 14 * cs, 38 * cs, 26 * cs);
    g.fillStyle = 'rgba(255, 255, 255, .8)';
    var cx1 = W * 0.68, cy1 = H * 0.09;
    ell(g, cx1, cy1, 56 * cs, 26 * cs); ell(g, cx1 + 34 * cs, cy1 - 16 * cs, 36 * cs, 26 * cs);
  }
  function drawWheel(g, x, y, r) {
    g.fillStyle = '#1e293b'; circ(g, x, y, r);
    g.fillStyle = '#e2e8f0'; circ(g, x, y, r * 0.56);
    g.fillStyle = '#475569'; circ(g, x, y, r * 0.26);
    g.fillStyle = '#94a3b8'; circ(g, x - r * 0.12, y - r * 0.14, r * 0.1);
  }
  function drawArm(g, o, side) {
    var pose = o.handPose || 'wave_r';
    var ang = o.handAngle == null ? 45 : Number(o.handAngle);
    var sx = side === 'R' ? 176 : -176, sy = -18;
    var aDeg;
    var raised = true;
    if (pose === 'wave_r') { if (side === 'R') aDeg = 62 + ang * 0.62; else { aDeg = -58; raised = false; } }
    else if (pose === 'guide_l') { if (side === 'L') aDeg = 180 - (62 + ang * 0.62); else { aDeg = -58; raised = false; } }
    else if (pose === 'both') { var aa = 62 + ang * 0.62; aDeg = side === 'R' ? aa : 180 - aa; }
    else { aDeg = side === 'R' ? -62 : 242; raised = false; }
    var a = aDeg * Math.PI / 180;
    var len = 140;
    var ex = sx + Math.cos(a) * len, ey = sy - Math.sin(a) * len;
    g.save();
    g.lineCap = 'round';
    g.strokeStyle = '#ffffff'; g.lineWidth = 74; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
    g.strokeStyle = '#3b82f6'; g.lineWidth = 54; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke();
    g.fillStyle = '#ffffff'; circ(g, ex, ey, 45);
    g.fillStyle = '#38bdf8'; circ(g, ex, ey, 34);
    if (raised) {
      var px = Math.cos(a + Math.PI / 2) * 40, py = -Math.sin(a + Math.PI / 2) * 40;
      for (var k = -1; k <= 1; k++) {
        g.fillStyle = '#ffffff'; circ(g, ex + px * k, ey + py * k, 17);
        g.fillStyle = '#38bdf8'; circ(g, ex + px * k, ey + py * k, 11);
      }
    }
    g.restore();
    return { sx: sx, sy: sy, ex: ex, ey: ey, a: a, side: side };
  }
  function drawRekki(g, o) {
    o = o || {};
    g.fillStyle = 'rgba(8, 47, 73, .15)'; ell(g, 0, 252, 228, 26);
    var wxs = o.wheels4 ? [-150, -55, 55, 150] : [-118, 118];
    var wr = o.wheels4 ? 44 : 55;
    for (var i = 0; i < wxs.length; i++) drawWheel(g, wxs[i], 198, wr);
    var armL = drawArm(g, o, 'L');
    drawArm(g, o, 'R');
    var gr = g.createLinearGradient(0, -170, 0, 200);
    gr.addColorStop(0, '#60a5fa'); gr.addColorStop(0.55, '#3b82f6'); gr.addColorStop(1, '#1d4ed8');
    rr(g, -195, -155, 390, 340, 130); g.fillStyle = gr; g.fill();
    g.lineWidth = 10; g.strokeStyle = '#ffffff'; g.stroke();
    g.fillStyle = 'rgba(255, 255, 255, .22)'; ell(g, -72, -108, 108, 32);
    g.fillStyle = 'rgba(255, 255, 255, .16)'; ell(g, 0, 96, 118, 50);
    /* 눈 */
    g.fillStyle = '#ffffff'; circ(g, -72, -52, 44); circ(g, 72, -52, 44);
    g.fillStyle = '#0f2a4a'; circ(g, -64, -46, 21); circ(g, 80, -46, 21);
    g.fillStyle = '#ffffff'; circ(g, -56, -55, 7); circ(g, 88, -55, 7);
    /* 웃음 */
    g.strokeStyle = '#0f2a4a'; g.lineWidth = 11; g.lineCap = 'round';
    g.beginPath(); g.arc(4, 20, 44, 0.25, Math.PI - 0.25); g.stroke();
    /* 볼 */
    g.fillStyle = 'rgba(251, 113, 133, .55)'; ell(g, -138, 20, 25, 15); ell(g, 138, 20, 25, 15);
    /* 조교 완장 (왼팔) */
    if (o.armband) {
      var bx = armL.sx + Math.cos(armL.a) * 62, by = armL.sy - Math.sin(armL.a) * 62;
      g.save(); g.translate(bx, by); g.rotate(-armL.a);
      g.fillStyle = '#f97316'; rr(g, -18, -48, 36, 96, 10); g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(-18, -16, 36, 8); g.fillRect(-18, 10, 36, 8);
      g.restore();
    }
    /* 모자 */
    if (o.hat) {
      var hg = g.createLinearGradient(0, -244, 0, -150);
      hg.addColorStop(0, '#fbbf24'); hg.addColorStop(1, '#f59e0b');
      rr(g, -112, -236, 224, 100, 48); g.fillStyle = hg; g.fill(); g.lineWidth = 9; g.strokeStyle = '#ffffff'; g.stroke();
      rr(g, -152, -166, 304, 34, 17); g.fillStyle = '#1e3a8a'; g.fill();
      g.fillStyle = '#fde68a'; circ(g, 0, -240, 15);
    }
  }
  function drawRekkiAt(g, cx, cy, s, o) { g.save(); g.translate(cx, cy); g.scale(s, s); drawRekki(g, o); g.restore(); }
  function pill(g, x, y, text, bg, fg, px) {
    g.font = '900 ' + px + 'px ' + FONT;
    var w = g.measureText(text).width + px * 1.1, h = px * 1.9;
    rr(g, x, y, w, h, h / 2); g.fillStyle = bg; g.fill();
    g.fillStyle = fg; g.textAlign = 'left'; g.textBaseline = 'middle';
    g.fillText(text, x + px * 0.55, y + h / 2 + 1);
    return w;
  }
  function drawVideoCanvas(res) {
    var dims = res.ratio === '16:9' ? [640, 360] : res.ratio === '1:1' ? [480, 480] : [360, 640];
    var W = dims[0], H = dims[1], c = mkCanvas(W, H), g = c.getContext('2d');
    sky(g, W, H);
    var roadY = H * 0.735;
    g.fillStyle = '#cbd5e1'; g.fillRect(0, roadY - 8, W, 8);
    var rg = g.createLinearGradient(0, roadY, 0, H); rg.addColorStop(0, '#475569'); rg.addColorStop(1, '#1e293b');
    g.fillStyle = rg; g.fillRect(0, roadY, W, H - roadY);
    g.fillStyle = '#f8fafc';
    var ly = roadY + (H - roadY) * 0.52, dw = W * 0.09, dh = Math.max(4, H * 0.013), step = W * 0.17;
    for (var x = -dw; x < W; x += step) { rr(g, x, ly, dw, dh, dh / 2); g.fill(); }
    /* 질주선 */
    g.strokeStyle = 'rgba(255,255,255,.88)'; g.lineWidth = 6; g.lineCap = 'round';
    for (var k = 0; k < 3; k++) {
      var yy = H * (0.42 + k * 0.07);
      g.beginPath(); g.moveTo(W * 0.07 + k * 8, yy); g.lineTo(W * 0.2 + k * 8, yy); g.stroke();
    }
    var s = Math.min(W * 0.00135, H * 0.00092);
    drawRekkiAt(g, W * 0.5, H * 0.552, s, { wheels4: true, hat: false, armband: false, handPose: 'wave_r', handAngle: 45 });
    return c.toDataURL('image/jpeg', 0.82);
  }
  function drawAvatarCanvas(chips) {
    var W = 480, H = 480, c = mkCanvas(W, H), g = c.getContext('2d');
    if (chips.transparentBg) checker(g, W, H, 24); else sky(g, W, H);
    drawRekkiAt(g, W / 2, H * 0.5, 0.56, { wheels4: !!chips.wheels4, hat: !!chips.hat, armband: !!chips.armband, handPose: chips.handPose, handAngle: chips.handAngle });
    return c.toDataURL('image/jpeg', 0.82);
  }
  function drawImageCanvas(tpl, prompt) {
    var W, H, c, g;
    if (tpl === 'sticker') {
      W = 420; H = 420; c = mkCanvas(W, H); g = c.getContext('2d');
      checker(g, W, H, 21);
      rr(g, 30, 30, 360, 360, 86); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 10; g.strokeStyle = '#38bdf8'; g.stroke();
      drawRekkiAt(g, 210, 186, 0.44, { wheels4: true, hat: false, armband: false, handPose: 'wave_r', handAngle: 45 });
      rr(g, 66, 306, 288, 58, 29); g.fillStyle = '#0ea5e9'; g.fill();
      g.fillStyle = '#ffffff'; g.font = '900 25px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('출동 준비 완료!', 210, 337);
      g.fillStyle = '#0369a1'; g.font = '900 15px ' + FONT; g.fillText('렉카연대 1599-4984', 210, 76);
      return c.toDataURL('image/jpeg', 0.82);
    }
    if (tpl === 'explain') {
      W = 640; H = 480; c = mkCanvas(W, H); g = c.getContext('2d');
      g.fillStyle = '#f8fbff'; g.fillRect(0, 0, W, H);
      rr(g, 24, 24, 592, 70, 20); g.fillStyle = '#e0f2fe'; g.fill();
      g.fillStyle = '#0b3f66'; g.font = '900 30px ' + FONT; g.textAlign = 'left'; g.textBaseline = 'middle';
      g.fillText('현장 설명 이미지', 48, 61);
      g.fillStyle = '#0369a1'; g.font = '800 15px ' + FONT; g.textAlign = 'right'; g.fillText('렉카연대 1599-4984', 592, 61);
      g.fillStyle = '#dbeafe'; g.fillRect(40, 110, 230, 300);
      drawRekkiAt(g, 152, 260, 0.30, { wheels4: true, hat: false, armband: true, handPose: 'guide_l', handAngle: 45 });
      var rows = ['차량 상태 확인', '작업 방법 안내', '예상 요금 안내'];
      for (var i = 0; i < 3; i++) {
        var ry = 142 + i * 84;
        g.strokeStyle = '#7dd3fc'; g.lineWidth = 3; g.setLineDash([7, 7]);
        g.beginPath(); g.moveTo(250, 266); g.lineTo(300, ry + 22); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#0ea5e9'; circ(g, 322, ry + 22, 21);
        g.fillStyle = '#ffffff'; g.font = '900 21px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(i + 1), 322, ry + 23);
        g.fillStyle = '#0b3f66'; g.font = '900 25px ' + FONT; g.textAlign = 'left'; g.fillText(rows[i], 354, ry + 23);
      }
      g.fillStyle = '#4c6987'; g.font = '800 16px ' + FONT; g.textAlign = 'left'; g.fillText(short(prompt || '현장에서 바로 보여 주는 작업 안내', 34), 44, 446);
      return c.toDataURL('image/jpeg', 0.82);
    }
    /* promo */
    W = 640; H = 480; c = mkCanvas(W, H); g = c.getContext('2d');
    var bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#dff2ff'); bg.addColorStop(0.6, '#f4fbff'); bg.addColorStop(1, '#ffffff');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(56, 189, 248, .16)'; circ(g, 560, 80, 130); g.fillStyle = 'rgba(99, 102, 241, .12)'; circ(g, 80, 430, 120);
    /* 빗줄기 포인트 */
    g.strokeStyle = 'rgba(56, 189, 248, .45)'; g.lineWidth = 4; g.lineCap = 'round';
    for (var r = 0; r < 5; r++) { g.beginPath(); g.moveTo(60 + r * 22, 300 - r * 12); g.lineTo(44 + r * 22, 336 - r * 12); g.stroke(); }
    g.fillStyle = '#0b3f66'; g.font = '900 54px ' + FONT; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('렉카연대', 38, 112);
    g.fillStyle = '#0284c7'; g.font = '900 64px ' + FONT; g.fillText('1599-4984', 36, 184);
    pill(g, 38, 204, '전국 24시 긴급출동', '#0ea5e9', '#ffffff', 20);
    drawRekkiAt(g, 474, 262, 0.46, { wheels4: true, hat: false, armband: true, handPose: 'wave_r', handAngle: 45 });
    g.fillStyle = '#4c6987'; g.font = '800 17px ' + FONT; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    g.fillText(short(prompt || '전국 어디서나 24시 긴급출동', 30), 38, 452);
    return c.toDataURL('image/jpeg', 0.82);
  }
  function drawDocCanvas(res) {
    var W = 420, H = 540, c = mkCanvas(W, H), g = c.getContext('2d');
    g.fillStyle = '#eaf4ff'; g.fillRect(0, 0, W, H);
    rr(g, 26, 22, 368, 496, 18); g.fillStyle = '#ffffff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#d7e9fb'; g.stroke();
    var band = res.docType === 'statement' ? '#7c3aed' : res.docType === 'notice' ? '#059669' : res.docType === 'bill' ? '#0284c7' : '#2563eb';
    rr(g, 26, 22, 368, 88, 18); g.fillStyle = band; g.fill(); g.fillRect(26, 72, 368, 38);
    g.fillStyle = '#ffffff'; g.font = '900 31px ' + FONT; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(res.docName, 48, 58);
    g.font = '800 13px ' + FONT; g.fillStyle = 'rgba(255,255,255,.92)'; g.fillText('렉카연대 · 1599-4984', 48, 88);
    g.fillStyle = '#e2ecf5';
    var ys = [138, 172, 206, 240, 274];
    for (var i = 0; i < ys.length; i++) { rr(g, 50, ys[i], i % 2 ? 250 : 310, 14, 7); g.fill(); }
    g.fillStyle = '#f1f7fd'; rr(g, 50, 306, 320, 62, 12); g.fill();
    g.fillStyle = '#0369a1'; g.font = '900 14px ' + FONT; g.textAlign = 'left'; g.fillText('요청 내용', 64, 325);
    g.fillStyle = '#0b3f66'; g.font = '800 14px ' + FONT; g.fillText(short(clean(res.prompt) || DEFAULT_REQ[res.docType], 30), 64, 348);
    rr(g, 50, 384, 320, 60, 13); g.fillStyle = '#e0f2fe'; g.fill();
    g.fillStyle = '#075985'; g.font = '900 25px ' + FONT; g.textAlign = 'center'; g.fillText(res.docType === 'notice' ? '렉카연대 안내' : (res.docType === 'statement' ? '합계 165,000원' : '총 165,000원'), 210, 415);
    /* 도장 */
    g.strokeStyle = '#ef4444'; g.lineWidth = 5; g.beginPath(); g.arc(336, 474, 30, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#ef4444'; g.font = '900 13px ' + FONT; g.textAlign = 'center'; g.fillText('렉카연대', 336, 475);
    g.fillStyle = '#7c96b0'; g.font = '800 11px ' + FONT; g.textAlign = 'left'; g.fillText('미리보기 시뮬레이션 · 실과금 0', 50, 506);
    return c.toDataURL('image/jpeg', 0.82);
  }

  /* ── 4. 문서 3사 초안 ─────────────────────────────────────────────────── */
  function makeDrafts(docType, prompt) {
    var q = short(clean(prompt) || DEFAULT_REQ[docType], 44);
    var T = {
      quote: {
        claude: '안녕하세요, 렉카연대입니다.\n요청하신 내용으로 견적을 안내드립니다.\n\n• 요청: {q}\n• 공급가액: 150,000원\n• 부가세(10%): 15,000원\n• 총 견적금액: 165,000원\n\n국토교통부 표준 견인요금 기준으로 산정했고, 작업 전 최종 금액을 다시 확인해 드립니다.\n렉카연대 1599-4984',
        gemini: '렉카연대 견적 요약\n• 요청: {q}\n• 공급가액 150,000원 + 부가세 15,000원\n• 총 165,000원\n※ 표준 견인요금 기준 · 현장에서 최종 확인\n문의 1599-4984',
        gpt: '[렉카연대] 견적 안내드려요 😊\n요청하신 «{q}» 건을 아래와 같이 안내드립니다.\n- 견적 금액: 150,000원 (부가세 별도)\n- 결제: 작업 완료 후 카드·계좌 가능\n- 추가 비용은 작업 전에 꼭 미리 말씀드립니다.\n렉카연대 1599-4984'
      },
      bill: {
        claude: '안녕하세요, 렉카연대입니다.\n출동 작업 청구서를 보내드립니다.\n\n• 작업 내용: {q}\n• 공급가액: 150,000원\n• 부가세(10%): 15,000원\n• 청구 합계: 165,000원\n• 입금 계좌: 문자로 안내드린 계좌\n\n확인 후 입금해 주시면 감사하겠습니다.\n사업자등록번호 348-12-03479 · 렉카연대 1599-4984',
        gemini: '[청구서] 렉카연대\n• 작업: {q}\n• 공급가액 150,000원 / 부가세 15,000원\n• 합계 165,000원\n• 사업자 348-12-03479\n문의 1599-4984',
        gpt: '고객님, 렉카연대입니다.\n«{q}» 작업이 완료되어 청구서를 보내드려요.\n- 청구 금액: 165,000원 (부가세 포함)\n- 영수증·세금계산서 필요하시면 말씀해 주세요.\n- 문의: 1599-4984'
      },
      statement: {
        claude: '렉카연대 작업 명세서\n\n1. 차량 확인 — 30,000원\n2. 현장 작업 ({q}) — 90,000원\n3. 안전 이동 — 30,000원\n------------------------------\n공급가액 합계 150,000원\n부가세 15,000원 · 총 165,000원',
        gemini: '작업 명세 (렉카연대)\n· 차량 확인 30,000\n· 현장 작업 {q} 90,000\n· 이동 30,000\n합계 150,000원 + 부가세 15,000원 = 165,000원',
        gpt: '렉카연대 작업 내역을 정리해 드려요.\n① 차량 상태 확인 — 30,000원\n② 현장 작업: {q} — 90,000원\n③ 안전 이동 — 30,000원\n총 금액 165,000원 (부가세 포함)\n문의 1599-4984'
      },
      notice: {
        claude: '안내문\n\n고객님, 렉카연대입니다. «{q}» 관련 안내드립니다.\n출동 기사님이 도착하면 차량 번호와 함께 연락드릴 예정이며, 안전한 곳에서 잠시 기다려 주세요.\n요금은 작업 전에 안내드리고, 추가 비용이 생기면 먼저 말씀드립니다.\n렉카연대 1599-4984',
        gemini: '[렉카연대 안내] «{q}»\n· 기사님 도착 시 차량 번호로 연락드려요.\n· 안전한 곳에서 대기해 주세요.\n· 요금은 작업 전에 안내드립니다.\n문의 1599-4984',
        gpt: '고객님, 렉카연대입니다 😊\n«{q}» 요청을 확인했어요.\n기사님이 배정되면 차량 번호·연락처를 문자로 보내드립니다. 안전한 곳에서 조금만 기다려 주세요!\n추가 비용은 미리 안내드립니다. 1599-4984'
      }
    };
    var tbl = T[docType] || T.quote;
    return ENGINES.doc.map(function (e) {
      return { id: e.id, name: e.name, sub: e.sub, credit: e.credit, creditLabel: cl(e.credit), text: String(tbl[e.id] || '').replace(/\{q\}/g, q) };
    });
  }

  /* ── 5. 아바타 조합 문구 ──────────────────────────────────────────────── */
  function comboText(c) {
    var parts = [];
    parts.push(c.wheels4 ? '바퀴 4개' : '바퀴 2개');
    if (c.hat) parts.push('모자');
    if (c.armband) parts.push('조교 완장');
    parts.push(HAND_POSE_LB[c.handPose] || '오른손 번쩍 인사');
    parts.push('손 각도 ' + c.handAngle + '°');
    parts.push(c.transparentBg ? '배경 투명' : '배경 하늘');
    return parts.join(' · ');
  }
  function avatarInstruction(c, extra) {
    var s = '파란 레키 아바타 — ' + comboText(c);
    if (clean(extra)) s += ' · ' + clean(extra);
    return s;
  }

  /* ── 6. DOM 만들기 ────────────────────────────────────────────────────── */
  function promptCard(label, tid, ph, exList) {
    var ex = '';
    if (exList && exList.length) {
      ex = '<div class="rk920-examples">' + exList.map(function (t) {
        return '<button type="button" class="rk920-ex" data-v920-extext="' + esc(t) + '">' + esc(clean(t)) + '</button>';
      }).join('') + '</div>';
    }
    return '<div class="rk920-card">'
      + '<label class="rk920-lb" for="' + tid + '">' + label + '</label>'
      + '<textarea id="' + tid + '" class="rk920-ta" rows="2" placeholder="' + esc(ph) + '"></textarea>'
      + ex + '</div>';
  }
  function progHtml(tab) {
    return '<div class="rk920-prog" id="rkV920Prog' + cap(tab) + '" data-v920-prog="' + tab + '" hidden>'
      + '<div class="rk920-proghd"><b id="rkV920ProgStep' + cap(tab) + '">대기열 등록</b><span id="rkV920ProgPct' + cap(tab) + '">0%</span></div>'
      + '<div class="rk920-progbar" role="progressbar" aria-label="진행률" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="rkV920ProgFill' + cap(tab) + '"></i></div>'
      + '<p class="rk920-prognote">미리보기 시뮬레이션 · 실제 생성 엔진 연결 전이라 실과금 0원</p>'
      + '</div>';
  }
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  function build() {
    if (S.built && id('rkV920App')) return true;
    if (!id('rkV920App')) {
      var app = document.createElement('div');
      app.id = 'rkV920App'; app.className = 'rk920-app'; app.hidden = true;
      app.setAttribute('role', 'dialog'); app.setAttribute('aria-modal', 'true'); app.setAttribute('aria-label', '통합 제작소 — 영상·아바타·이미지·문서');
      app.innerHTML =
        '<div class="rk920-wrap">'
        + '<header class="rk920-hd">'
        +   '<button type="button" class="rk920-icbtn" id="rkV920Back" aria-label="뒤로 — 통합 제작소 닫기">' + ICO_BACK + '</button>'
        +   '<div class="rk920-hd-tx"><b>🎨 통합 제작소</b><span>레키 앱 안에서 바로 완성 · 4종 제작</span></div>'
        +   '<button type="button" class="rk920-savedbtn" id="rkV920SavedBtn" aria-label="내 제작 보관함 열기">🗂 보관함 <b id="rkV920SavedN">0</b></button>'
        + '</header>'
        + '<nav class="rk920-tabs" role="tablist" aria-label="제작 종류 — 영상·아바타·이미지·문서">'
        +   '<button type="button" role="tab" class="rk920-tab is-on" data-v920-tab="video" aria-selected="true"><span class="rk920-tab-em" aria-hidden="true">🎬</span><span>영상</span></button>'
        +   '<button type="button" role="tab" class="rk920-tab" data-v920-tab="avatar" aria-selected="false"><span class="rk920-tab-em" aria-hidden="true">🤖</span><span>아바타</span></button>'
        +   '<button type="button" role="tab" class="rk920-tab" data-v920-tab="image" aria-selected="false"><span class="rk920-tab-em" aria-hidden="true">🖼️</span><span>이미지</span></button>'
        +   '<button type="button" role="tab" class="rk920-tab" data-v920-tab="doc" aria-selected="false"><span class="rk920-tab-em" aria-hidden="true">📄</span><span>문서</span></button>'
        + '</nav>'
        + '<main class="rk920-body" id="rkV920Body">'
        /* ── 영상 128 ── */
        + '<section class="rk920-pane" data-v920-pane="video" role="tabpanel" aria-label="영상 만들기">'
        +   '<div class="rk920-form">'
        +     promptCard('무엇을 만들까요?', 'rkV920PromptVideo', '예) 바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사', ['바퀴 4개 달린 파란 레키가 오른손 번쩍 들어 인사', '빗속 고속도로에서 출동하는 레키', '견인차 위에서 안전 안내하는 레키'])
        +     '<div class="rk920-card">'
        +       '<div class="rk920-optrow"><span class="rk920-lb">길이</span><div class="rk920-seg" data-v920-seg="len" role="group" aria-label="영상 길이">'
        +         '<button type="button" class="rk920-segbtn is-on" data-v920-len="5">5초 <em>무료</em></button>'
        +         '<button type="button" class="rk920-segbtn" data-v920-len="10">10초 <em class="is-paid">유료</em></button>'
        +       '</div></div>'
        +       '<div class="rk920-optrow"><span class="rk920-lb">비율</span><div class="rk920-seg" data-v920-seg="ratio" role="group" aria-label="영상 비율">'
        +         '<button type="button" class="rk920-segbtn is-on" data-v920-ratio="9:16">9:16 세로</button>'
        +         '<button type="button" class="rk920-segbtn" data-v920-ratio="16:9">16:9 가로</button>'
        +         '<button type="button" class="rk920-segbtn" data-v920-ratio="1:1">1:1 정사각</button>'
        +       '</div></div>'
        +     '</div>'
        +     '<div class="rk920-card">'
        +       '<div class="rk920-cardhd"><b>멀티 엔진 후보</b><span class="rk920-pill is-blue">병렬 비교 기본</span></div>'
        +       '<p class="rk920-help">3사가 동시에 후보를 만들어 비교해요. 기본은 무료 크레딧 · 유료 후보는 지금 미리보기만(실과금 0).</p>'
        +       '<div class="rk920-engines" data-v920-engines="video">'
        +         '<button type="button" class="rk920-engine is-on" data-v920-engine="gemini" aria-pressed="true"><span class="rk920-eng-ic" aria-hidden="true">✨</span><b>Gemini Omni</b><em>(Veo 3.1)</em><i class="rk920-credit is-free">무료 크레딧</i><span class="rk920-eng-chk" aria-hidden="true">✓</span></button>'
        +         '<button type="button" class="rk920-engine is-on" data-v920-engine="kling" aria-pressed="true"><span class="rk920-eng-ic" aria-hidden="true">🎞️</span><b>Kling 4.0</b><em>고품질</em><i class="rk920-credit is-paid">유료 크레딧</i><span class="rk920-eng-chk" aria-hidden="true">✓</span></button>'
        +         '<button type="button" class="rk920-engine is-on" data-v920-engine="seedance" aria-pressed="true"><span class="rk920-eng-ic" aria-hidden="true">🚀</span><b>Seedance 2.5</b><em>빠름</em><i class="rk920-credit is-paid">유료 크레딧</i><span class="rk920-eng-chk" aria-hidden="true">✓</span></button>'
        +       '</div>'
        +     '</div>'
        +     '<button type="button" class="rk920-go" id="rkV920GoVideo" data-v920-go="video">✨ 영상 만들기 <small id="rkV920GoVideoSub">5초 · 9:16 세로 · 3사 병렬 비교</small></button>'
        +   '</div>'
        +   '<div class="rk920-stage" data-v920-stage="video" hidden>'
        +     progHtml('video')
        +     '<div class="rk920-result" id="rkV920ResultVideo" data-v920-result="video" hidden></div>'
        +   '</div>'
        + '</section>'
        /* ── 아바타 129 ── */
        + '<section class="rk920-pane" data-v920-pane="avatar" role="tabpanel" aria-label="아바타 만들기" hidden>'
        +   '<div class="rk920-form">'
        +     '<div class="rk920-card">'
        +       '<div class="rk920-cardhd"><b>세부 지시 칩</b><span class="rk920-pill is-blue">누르면 바로 조합</span></div>'
        +       '<p class="rk920-help">바퀴·모자·완장·손 포즈/각도·배경 투명을 고르면 아래 «조합 미리보기»가 바로 바뀌어요.</p>'
        +       '<div class="rk920-chips" id="rkV920ChipsAvatar" role="group" aria-label="아바타 세부 지시">'
        +         '<button type="button" class="rk920-chip is-on" data-v920-chip="wheels4"><i aria-hidden="true">🛞</i>바퀴 4개</button>'
        +         '<button type="button" class="rk920-chip" data-v920-chip="hat"><i aria-hidden="true">🎩</i>모자</button>'
        +         '<button type="button" class="rk920-chip" data-v920-chip="armband"><i aria-hidden="true">🦺</i>조교 완장</button>'
        +         '<button type="button" class="rk920-chip is-on" data-v920-chip="handPose"><i aria-hidden="true">✋</i>손 포즈<span class="rk920-chip-v">오른손 번쩍 인사</span></button>'
        +         '<button type="button" class="rk920-chip is-on" data-v920-chip="handAngle"><i aria-hidden="true">📐</i>손 각도<span class="rk920-chip-v">45°</span></button>'
        +         '<button type="button" class="rk920-chip" data-v920-chip="transparentBg"><i aria-hidden="true">🫧</i>배경 투명</button>'
        +       '</div>'
        +     '</div>'
        +     '<div class="rk920-card">'
        +       '<div class="rk920-cardhd"><b>조합 미리보기</b><span class="rk920-pill is-violet">실시간</span></div>'
        +       '<div class="rk920-combo">'
        +         '<img class="rk920-combo-img" id="rkV920ComboImg" alt="아바타 조합 미리보기">'
        +         '<div class="rk920-combo-tx"><b id="rkV920ComboTx">바퀴 4개 · 오른손 번쩍 인사 · 손 각도 45° · 배경 하늘</b><p id="rkV920ComboPrompt"></p><small>레키 앱 안에서 조합 그대로 아바타를 만들어요</small></div>'
        +       '</div>'
        +     '</div>'
        +     promptCard('추가로 바꿀 점 (선택)', 'rkV920PromptAvatar', '예) 파란색 몸통, 웃는 표정, 겨울 목도리', ['파란색 몸통에 웃는 표정', '겨울 목도리 두른 레키', '안전 조끼 입은 레키'])
        +     '<button type="button" class="rk920-go" id="rkV920GoAvatar" data-v920-go="avatar">✨ 아바타 만들기 <small id="rkV920GoAvatarSub">조합 미리보기 그대로</small></button>'
        +   '</div>'
        +   '<div class="rk920-stage" data-v920-stage="avatar" hidden>'
        +     progHtml('avatar')
        +     '<div class="rk920-result" id="rkV920ResultAvatar" data-v920-result="avatar" hidden></div>'
        +   '</div>'
        + '</section>'
        /* ── 이미지 ── */
        + '<section class="rk920-pane" data-v920-pane="image" role="tabpanel" aria-label="이미지 만들기" hidden>'
        +   '<div class="rk920-form">'
        +     '<div class="rk920-card">'
        +       '<div class="rk920-cardhd"><b>빠른 템플릿</b><span class="rk920-pill is-blue">원터치</span></div>'
        +       '<div class="rk920-picks" role="group" aria-label="이미지 템플릿">'
        +         '<button type="button" class="rk920-pick is-on" data-v920-tpl="promo"><span class="rk920-pick-em" aria-hidden="true">📣</span><b>홍보 카드</b><small>전화·슬로건</small></button>'
        +         '<button type="button" class="rk920-pick" data-v920-tpl="sticker"><span class="rk920-pick-em" aria-hidden="true">😀</span><b>스티커</b><small>레키 캐릭터</small></button>'
        +         '<button type="button" class="rk920-pick" data-v920-tpl="explain"><span class="rk920-pick-em" aria-hidden="true">🛠️</span><b>현장 설명</b><small>작업 안내</small></button>'
        +       '</div>'
        +     '</div>'
        +     promptCard('어떤 이미지로 만들까요?', 'rkV920PromptImage', '예) 겨울 빗길 긴급출동 — 렉카연대 1599-4984 홍보 카드', ['겨울 빗길 긴급출동 — 렉카연대 1599-4984 홍보 카드', '엄지척하는 파란 레키 스티커 «출동 준비 완료!»', '견인 작업 3단계 — 차량 확인 · 작업 방법 · 예상 요금'])
        +     '<button type="button" class="rk920-go" id="rkV920GoImage" data-v920-go="image">✨ 이미지 만들기 <small id="rkV920GoImageSub">홍보 카드 · 무료 크레딧</small></button>'
        +   '</div>'
        +   '<div class="rk920-stage" data-v920-stage="image" hidden>'
        +     progHtml('image')
        +     '<div class="rk920-result" id="rkV920ResultImage" data-v920-result="image" hidden></div>'
        +   '</div>'
        + '</section>'
        /* ── 문서 ── */
        + '<section class="rk920-pane" data-v920-pane="doc" role="tabpanel" aria-label="문서 초안 비교" hidden>'
        +   '<div class="rk920-form">'
        +     '<div class="rk920-card">'
        +       '<div class="rk920-cardhd"><b>문서 종류</b><span class="rk920-pill is-violet">3사 병렬 비교</span></div>'
        +       '<div class="rk920-picks is-4" role="group" aria-label="문서 종류">'
        +         '<button type="button" class="rk920-pick is-on" data-v920-doctype="quote"><span class="rk920-pick-em" aria-hidden="true">🧾</span><b>견적서</b><small>작업 전</small></button>'
        +         '<button type="button" class="rk920-pick" data-v920-doctype="bill"><span class="rk920-pick-em" aria-hidden="true">💳</span><b>청구서</b><small>작업 후</small></button>'
        +         '<button type="button" class="rk920-pick" data-v920-doctype="statement"><span class="rk920-pick-em" aria-hidden="true">📋</span><b>명세서</b><small>내역</small></button>'
        +         '<button type="button" class="rk920-pick" data-v920-doctype="notice"><span class="rk920-pick-em" aria-hidden="true">📣</span><b>안내문</b><small>문자</small></button>'
        +       '</div>'
        +     '</div>'
        +     promptCard('요청 내용 (선택)', 'rkV920PromptDoc', '예) 87더9902 견인 150,000원, 시흥시 목감동 → 서울 강남구', ['87더9902 견인 150,000원, 시흥시 목감동 → 서울 강남구', '82가0291 5톤 윙바디 긴급출동 완료', '빵구 교체 60,000원 · 현장 결제'])
        +     '<div class="rk920-card"><div class="rk920-cardhd"><b>3사 병렬 초안</b><span class="rk920-pill is-blue">실과금 0</span></div>'
        +       '<div class="rk920-cands">'
        +         '<div class="rk920-cand"><b>Claude</b><em>문장 정리</em><span class="rk920-cand-tag">초안 1</span><span class="rk920-credit is-paid">유료 크레딧</span></div>'
        +         '<div class="rk920-cand"><b>Gemini</b><em>빠른 요약</em><span class="rk920-cand-tag">초안 2</span><span class="rk920-credit is-free">무료 크레딧</span></div>'
        +         '<div class="rk920-cand"><b>GPT</b><em>친절한 안내</em><span class="rk920-cand-tag">초안 3</span><span class="rk920-credit is-paid">유료 크레딧</span></div>'
        +       '</div></div>'
        +     '<button type="button" class="rk920-go" id="rkV920GoDoc" data-v920-go="doc">✨ 3사 초안 비교 만들기 <small id="rkV920GoDocSub">견적서 · Claude · Gemini · GPT</small></button>'
        +   '</div>'
        +   '<div class="rk920-stage" data-v920-stage="doc" hidden>'
        +     progHtml('doc')
        +     '<div class="rk920-result" id="rkV920ResultDoc" data-v920-result="doc" hidden></div>'
        +   '</div>'
        + '</section>'
        /* ── 보관함(저장 목록) ── */
        + '<section class="rk920-pane" data-v920-pane="saved" role="tabpanel" aria-label="내 제작 보관함" hidden>'
        +   '<div class="rk920-savedhd"><b>🗂 내 제작 보관함</b><span id="rkV920SavedSub">0개 · 이 폰에만 저장</span></div>'
        +   '<div class="rk920-savedlist" id="rkV920SavedList"></div>'
        +   '<div class="rk920-empty" id="rkV920SavedEmpty"><span class="rk920-empty-em" aria-hidden="true">🎨</span><b>아직 저장한 제작물이 없어요</b><p>[영상]·[아바타]·[이미지]·[문서]에서 하나 만들고<br><b>[1 🗂 보관함 저장]</b>을 누르면 여기에 쌓여요.</p></div>'
        + '</section>'
        + '</main>'
        + '</div>'
        + '<div class="rk920-toast" id="rkV920Toast" role="status" aria-live="polite"></div>';
      document.body.appendChild(app);
      app.addEventListener('click', onAppClick);
      app.addEventListener('input', onAppInput);
      S.built = true;
    }
    loadSaved();
    renderAll();
    return true;
  }

  /* ── 7. 렌더 ──────────────────────────────────────────────────────────── */
  function normTab(t) {
    var s = clean(t == null ? '' : String(t)).toLowerCase();
    if (!s) return '';
    if (s === 'video' || s === '영상' || s === '비디오' || s === '동영상') return 'video';
    if (s === 'avatar' || s === '아바타') return 'avatar';
    if (s === 'image' || s === '이미지') return 'image';
    if (s === 'doc' || s === '문서') return 'doc';
    if (s === 'saved' || s === '보관함' || s === '저장' || s === '내제작보관함') return 'saved';
    return '';
  }
  function renderTabs() {
    qa('#rkV920App .rk920-tab').forEach(function (b) {
      var on = b.getAttribute('data-v920-tab') === S.tab;
      b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var sb = id('rkV920SavedBtn'); if (sb) sb.classList.toggle('is-on', S.tab === 'saved');
    qa('#rkV920App .rk920-pane').forEach(function (p) {
      p.hidden = p.getAttribute('data-v920-pane') !== S.tab;
    });
    var back = id('rkV920Back');
    if (back) back.setAttribute('aria-label', S.tab === 'saved' ? '뒤로 — 제작 탭으로' : '뒤로 — 통합 제작소 닫기');
  }
  function renderGo() {
    var v = S.opts.video;
    var vs = id('rkV920GoVideoSub');
    if (vs) vs.textContent = v.len + '초 · ' + v.ratio + ' ' + upperRatioWord(v.ratio) + ' · ' + (v.engines.length > 1 ? (v.engines.length + '사 병렬 비교') : (engineName(v.engines[0]) + ' 단독'));
    var as = id('rkV920GoAvatarSub'); if (as) as.textContent = short(comboText(S.opts.avatar.chips), 34);
    var tpl = tplOf(S.opts.image.template);
    var is = id('rkV920GoImageSub'); if (is) is.textContent = tpl.name + ' · 무료 크레딧';
    var ds = id('rkV920GoDocSub');
    if (ds) ds.textContent = docOf(S.opts.doc.type).name + ' · Claude · Gemini · GPT';
    qa('#rkV920App [data-v920-go]').forEach(function (b) { b.disabled = !!S.gen.on; });
  }
  function engineName(eid) { for (var i = 0; i < ENGINES.video.length; i++) if (ENGINES.video[i].id === eid) return ENGINES.video[i].name; return eid || ''; }
  function tplOf(t) { for (var i = 0; i < TPL.length; i++) if (TPL[i].id === t) return TPL[i]; return TPL[0]; }
  function docOf(t) { for (var i = 0; i < DOCT.length; i++) if (DOCT[i].id === t) return DOCT[i]; return DOCT[0]; }

  function renderFormControls() {
    /* 영상 */
    qa('#rkV920App [data-v920-len]').forEach(function (b) { b.classList.toggle('is-on', Number(b.getAttribute('data-v920-len')) === Number(S.opts.video.len)); });
    qa('#rkV920App [data-v920-ratio]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-v920-ratio') === S.opts.video.ratio); });
    qa('#rkV920App [data-v920-engine]').forEach(function (b) {
      var on = S.opts.video.engines.indexOf(b.getAttribute('data-v920-engine')) >= 0;
      b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    /* 아바타 */
    var c = S.opts.avatar.chips;
    qa('#rkV920App [data-v920-chip]').forEach(function (b) {
      var k = b.getAttribute('data-v920-chip'); var on = false; var v = null;
      if (k === 'wheels4') { on = !!c.wheels4; }
      else if (k === 'hat') on = !!c.hat;
      else if (k === 'armband') on = !!c.armband;
      else if (k === 'handPose') { on = true; v = HAND_POSE_LB[c.handPose]; }
      else if (k === 'handAngle') { on = true; v = c.handAngle + '°'; }
      else if (k === 'transparentBg') on = !!c.transparentBg;
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      var ib = b.querySelector('.rk920-chip-v');
      if (k === 'handPose' || k === 'handAngle') {
        if (!ib) { ib = document.createElement('span'); ib.className = 'rk920-chip-v'; b.appendChild(ib); }
        ib.textContent = v;
      }
    });
    var combo = id('rkV920ComboTx'); if (combo) combo.textContent = comboText(c);
    var cp = id('rkV920ComboPrompt'); if (cp) cp.textContent = '완성 지시문: ' + avatarInstruction(c, S.opts.avatar.prompt);
    var ci = id('rkV920ComboImg');
    if (ci) { var u = drawAvatarCanvas(c); if (ci.getAttribute('data-u') !== u) { ci.setAttribute('data-u', u); ci.src = u; } }
    /* 이미지 */
    qa('#rkV920App [data-v920-tpl]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-v920-tpl') === S.opts.image.template); });
    var ip = id('rkV920PromptImage'); if (ip) { try { ip.placeholder = tplOf(S.opts.image.template).ph; } catch (e0) {} }
    /* 문서 */
    qa('#rkV920App [data-v920-doctype]').forEach(function (b) { b.classList.toggle('is-on', b.getAttribute('data-v920-doctype') === S.opts.doc.type); });
  }
  function syncInputsFromState() {
    var set = function (el, val) { if (el && el.value !== val) el.value = val; };
    set(id('rkV920PromptVideo'), S.opts.video.prompt);
    set(id('rkV920PromptAvatar'), S.opts.avatar.prompt);
    set(id('rkV920PromptImage'), S.opts.image.prompt);
    set(id('rkV920PromptDoc'), S.opts.doc.prompt);
  }
  function paintSavedCount() {
    var n = id('rkV920SavedN'); if (n) n.textContent = String(S.saved.length);
  }
  function renderSaved() {
    var list = id('rkV920SavedList'), empty = id('rkV920SavedEmpty'), sub = id('rkV920SavedSub');
    if (sub) sub.textContent = S.saved.length + '개 · 이 폰에만 저장';
    if (list) list.innerHTML = S.saved.map(savedCardHtml).join('');
    if (empty) empty.hidden = S.saved.length > 0;
  }
  function savedCardHtml(it) {
    var kindIcon = it.tab === 'video' ? '🎬 영상' : it.tab === 'avatar' ? '🤖 아바타' : it.tab === 'image' ? '🖼️ 이미지' : '📄 문서';
    var cb = it.credit === 'free' ? '<span class="rk920-credit is-free">무료 크레딧</span>' : (it.credit === 'mixed' ? '<span class="rk920-credit is-zero">무료+유료 크레딧</span>' : '<span class="rk920-credit is-paid">유료 크레딧</span>');
    return '<article class="rk920-sc" data-v920-saved="' + esc(it.id) + '">'
      + '<div class="rk920-sc-top"><span class="rk920-kind">' + kindIcon + '</span><span class="rk920-sc-date">' + esc(fmtWhen(it.createdAt)) + '</span></div>'
      + '<div class="rk920-sc-mid"><img class="rk920-sc-thumb" src="' + it.img + '" alt="">'
      + '<div class="rk920-sc-tx"><b>' + esc(it.title) + '</b><p>' + esc(it.meta) + '</p>'
      + '<div class="rk920-sc-badges">' + cb + '<span class="rk920-credit is-zero">실과금 0원</span>' + (it.sent ? '<span class="rk920-credit is-free">💬 레키톡 보냄</span>' : '') + '</div></div></div>'
      + '<div class="rk920-sc-acts">'
      + '<button type="button" class="rk920-scbtn is-send" data-v920-sact="send">' + (it.sent ? '✅ 레키톡 보냄' : '💬 레키톡 보내기') + '</button>'
      + '<button type="button" class="rk920-scbtn is-del' + (S.savedArm === it.id ? ' is-arm' : '') + '" data-v920-sact="del">' + (S.savedArm === it.id ? '⚠️ 한 번 더 누르면 삭제' : '🗑 삭제') + '</button>'
      + '</div></article>';
  }
  function candidatesHtml(res) {
    return '<div class="rk920-cands">' + (res.candidates || []).map(function (c) {
      return '<div class="rk920-cand"><b>' + esc(c.name) + '</b>' + (c.sub ? '<em>' + esc(c.sub) + '</em>' : '')
        + '<span class="rk920-cand-tag">' + esc(c.tag || '후보') + '</span>'
        + '<span class="rk920-credit ' + (c.credit === 'free' ? 'is-free' : 'is-paid') + '">' + esc(c.creditLabel || cl(c.credit)) + '</span></div>';
    }).join('') + '</div>';
  }
  function draftsHtml(res) {
    return '<div class="rk920-drafts" id="rkV920Drafts">' + res.drafts.map(function (d) {
      var on = res.selected === d.id;
      return '<button type="button" class="rk920-draft' + (on ? ' is-on' : '') + '" data-v920-draft="' + d.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">'
        + '<span class="rk920-drafthd"><b>' + esc(d.name) + '</b><span class="rk920-credit ' + (d.credit === 'free' ? 'is-free' : 'is-paid') + '">' + esc(d.creditLabel) + '</span><span class="rk920-sel">' + (on ? '✓ 선택됨' : '탭해서 선택') + '</span></span>'
        + '<pre class="rk920-drafttx">' + esc(d.text) + '</pre></button>';
    }).join('') + '</div>';
  }
  function resultActionsHtml(res) {
    return '<div class="rk920-acts">'
      + '<button type="button" class="rk920-act is-save' + (res.saved ? ' is-done' : '') + '" data-v920-act="save">' + (res.saved ? '✅ 보관함에 저장됨' : '1 🗂 보관함 저장') + '</button>'
      + '<button type="button" class="rk920-act is-send' + (res.sent ? ' is-done' : '') + '" data-v920-act="send">' + (res.sent ? '✅ 레키톡 보냄' : '2 💬 레키톡 보내기') + '</button>'
      + '<button type="button" class="rk920-act is-again" data-v920-act="again">3 🔄 다시 만들기</button>'
      + '<button type="button" class="rk920-act is-del' + (res.deleteArmed ? ' is-arm' : '') + '" data-v920-act="del">' + (res.deleteArmed ? '⚠️ 한 번 더 누르면 삭제돼요 · 9초 안에' : '🗑 이 결과 삭제') + '</button>'
      + '</div>';
  }
  function resultHtml(res) {
    var tab = res.tab;
    var creditBadge = '<span class="rk920-badge ' + (res.credit === 'free' ? 'is-free' : 'is-paid') + '">' + esc(res.credit === 'free' ? '무료 크레딧' : '유료 크레딧') + '</span>';
    var h = '<div class="rk920-rescard" data-v920-res="' + esc(res.id) + '">';
    h += '<div class="rk920-reshd"><span class="rk920-kind">' + res.kindLabel + '</span><b>' + esc(res.title) + '</b>'
      + (tab === 'doc' ? '<span class="rk920-pill is-violet">3사 병렬 비교</span>' : '')
      + '<span class="rk920-pill is-gold">실과금 0원</span></div>';
    h += '<div class="rk920-prev is-' + res.ratioKey + '">'
      + '<img id="rkV920ResImg" src="' + res.img + '" alt="' + esc(res.title) + ' 미리보기">'
      + (tab === 'doc' ? '' : (creditBadge + '<span class="rk920-wm">미리보기 시뮬레이션</span>'))
      + (tab === 'video' ? '<span class="rk920-playbig" aria-hidden="true">▶</span><span class="rk920-prevtag">' + res.len + '초 · ' + esc(res.ratio) + '</span>' : '')
      + (tab === 'avatar' ? '<span class="rk920-prevtag">' + (res.chips.transparentBg ? '배경 투명 PNG' : '기본 배경') + '</span>' : '')
      + (tab === 'image' ? '<span class="rk920-prevtag">' + esc(res.tplName) + '</span>' : '')
      + (tab === 'doc' ? '<small class="rk920-tra">미리보기 시뮬레이션 · 실과금 0</small>' : '')
      + '</div>';
    h += '<p class="rk920-meta">' + esc(res.meta) + '</p>';
    if (tab === 'doc') h += draftsHtml(res); else h += candidatesHtml(res);
    h += resultActionsHtml(res);
    h += '<p class="rk920-resnote">실제 ' + (tab === 'video' ? '영상 생성 엔진' : tab === 'doc' ? 'AI 초안' : '생성 API') + ' 연결 전 미리보기예요 — 지금은 어떤 후보를 골라도 과금 0원(무료)이에요.</p>';
    h += '</div>';
    return h;
  }
  function renderStage(tab) {
    var prog = id('rkV920Prog' + cap(tab)), resEl = id('rkV920Result' + cap(tab)), stage = q('#rkV920App [data-v920-stage="' + tab + '"]');
    if (!prog || !resEl || !stage) return;
    var on = !!(S.gen.on && S.gen.tab === tab);
    var res = S.result[tab];
    prog.hidden = !on; resEl.hidden = !res;
    resEl.innerHTML = res ? resultHtml(res) : '';
    stage.hidden = !(on || res);
    if (on) paintProgress(tab);
  }
  function paintProgress(tab) {
    if (S.gen.tab !== tab) return;
    var fill = id('rkV920ProgFill' + cap(tab)), pct = id('rkV920ProgPct' + cap(tab)), step = id('rkV920ProgStep' + cap(tab));
    if (fill) fill.style.width = Math.max(0, Math.min(100, S.gen.pct)) + '%';
    if (pct) pct.textContent = S.gen.pct + '%';
    if (step) step.textContent = S.gen.step || '대기열 등록';
    var bar = fill && fill.parentNode; if (bar) bar.setAttribute('aria-valuenow', String(S.gen.pct));
  }
  function renderAll() {
    if (!id('rkV920App')) return;
    renderTabs(); renderFormControls(); renderGo();
    for (var i = 0; i < TABS.length; i++) renderStage(TABS[i]);
    renderSaved(); paintSavedCount();
  }

  /* ── 8. 토스트 ────────────────────────────────────────────────────────── */
  function toast(msg, ms) {
    S.lastToast = { text: String(msg), at: now() };
    var t = id('rkV920Toast');
    if (!t) return;
    t.textContent = msg; t.classList.add('is-on');
    clearTimeout(S.toast.timer);
    S.toast.timer = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e) {} }, (Number(ms) > 0 ? Number(ms) : 2300));
  }

  /* ── 9. 생성(시뮬레이션) ──────────────────────────────────────────────── */
  function stepName(tab, pct) {
    if (pct >= 100) return '완료';
    if (pct < 18) return '대기열 등록';
    if (pct < 52) return tab === 'video' ? '3사 병렬 생성 중' : tab === 'doc' ? '3사 초안 작성 중' : tab === 'avatar' ? '아바타 조합 생성 중' : '이미지 생성 중';
    if (pct < 84) return '레키 합성 중';
    return '마무리 손질';
  }
  function cancelGen() {
    if (S.gen.timer) { clearInterval(S.gen.timer); S.gen.timer = 0; }
    var wasTab = S.gen.tab;
    S.gen.on = false; S.gen.pct = 0; S.gen.step = ''; S.gen.tab = '';
    renderGo();
    if (wasTab) renderStage(wasTab);
  }
  function generate(tab, skipCheck) {
    tab = normTab(tab); if (TABS.indexOf(tab) < 0) return false;
    if (S.gen.on) { toast('지금 만들고 있어요 — 잠시만요'); return false; }
    var o = S.opts[tab];
    if (!skipCheck && (tab === 'video' || tab === 'image')) {
      o.prompt = clean((id('rkV920Prompt' + cap(tab)) || {}).value || o.prompt);
      if (!o.prompt) {
        toast(tab === 'video' ? '만들 영상을 한 줄로 적어 주세요' : '만들 이미지를 한 줄로 적어 주세요');
        var ta = id('rkV920Prompt' + cap(tab)); if (ta && ta.focus) { try { ta.focus(); } catch (e0) {} }
        return false;
      }
    }
    if (tab === 'avatar') { o.prompt = clean((id('rkV920PromptAvatar') || {}).value || o.prompt); }
    if (tab === 'doc') { o.prompt = clean((id('rkV920PromptDoc') || {}).value || o.prompt); }
    S.result[tab] = null;
    S.gen = { on: true, tab: tab, pct: 0, step: '대기열 등록', startAt: now(), timer: 0 };
    renderStage(tab);
    renderGo();
    paintProgress(tab);
    S.gen.timer = setInterval(genStep, 60);
    pulse(10);
    return true;
  }
  function genStep() {
    if (!S.gen.on) return;
    var el = now() - S.gen.startAt;
    var pct = Math.min(100, Math.round((el / GEN_MS) * 100));
    S.gen.pct = pct;
    S.gen.step = stepName(S.gen.tab, pct);
    paintProgress(S.gen.tab);
    if (pct >= 100) {
      clearInterval(S.gen.timer); S.gen.timer = 0;
      finishGen(S.gen.tab);
    }
  }
  function finishGen(tab) {
    S.gen.on = false; S.gen.pct = 100; S.gen.step = '완료';
    var res;
    try { res = buildResult(tab); } catch (e) { logErr('buildResult', e); S.gen.tab = ''; renderGo(); renderStage(tab); toast('미리보기를 만들지 못했어요 — 다시 시도해 주세요'); return false; }
    S.result[tab] = res;
    S.stats.generated++;
    paintProgress(tab);
    renderGo();
    renderStage(tab);
    try {
      if (window.innerWidth < 900) {
        var st = q('#rkV920App [data-v920-stage="' + tab + '"]');
        if (st && st.scrollIntoView) st.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (e1) {}
    return true;
  }
  function buildResult(tab) {
    var o = S.opts[tab], t = now();
    var res = { id: mkId(), tab: tab, createdAt: t, saved: false, sent: false, deleteArmed: false, prompt: clean(o.prompt) };
    if (tab === 'video') {
      res.len = Number(o.len) === 10 ? 10 : 5;
      res.ratio = o.ratio === '16:9' ? '16:9' : o.ratio === '1:1' ? '1:1' : '9:16';
      var engs = ENGINES.video.filter(function (e) { return o.engines.indexOf(e.id) >= 0; });
      if (!engs.length) engs = [ENGINES.video[0]];
      res.candidates = engs.map(function (e, i) { return { id: e.id, name: e.name, sub: e.sub, credit: e.credit, creditLabel: cl(e.credit), tag: i === 0 ? '추천' : ('후보 ' + (i + 1)) }; });
      res.credit = engs[0].credit;
      res.creditLabel = cl(res.credit);
      res.engine = engs[0].name + (engs[0].sub ? ' (' + engs[0].sub + ')' : '');
      res.dur = res.len;
      res.title = short(res.prompt, 30) || '레키 영상';
      res.meta = res.len + '초 · ' + res.ratio + ' ' + upperRatioWord(res.ratio) + ' · ' + engs.length + '사 병렬 비교 · 추천 ' + res.engine;
      res.kindLabel = '🎬 영상';
      res.ratioKey = res.ratio === '16:9' ? 'r169' : res.ratio === '1:1' ? 'r11' : 'r916';
      res.img = drawVideoCanvas(res);
    } else if (tab === 'avatar') {
      res.chips = copy(o.chips);
      res.combo = comboText(res.chips);
      res.title = short('아바타 · ' + res.combo, 34);
      res.meta = '조합 미리보기 · ' + res.combo + (res.prompt ? ' · 요청: ' + short(res.prompt, 24) : '');
      res.credit = 'free'; res.creditLabel = '무료 크레딧'; res.dur = 0; res.ratioKey = 'r11'; res.kindLabel = '🤖 아바타';
      res.candidates = [{ id: 'gemini', name: 'Gemini 아바타', sub: '조합 미리보기', credit: 'free', creditLabel: '무료 크레딧', tag: '추천' }];
      res.img = drawAvatarCanvas(res.chips);
    } else if (tab === 'image') {
      res.template = o.template;
      res.tplName = tplOf(o.template).name;
      res.title = res.tplName + ' · ' + (short(res.prompt, 22) || '레키 이미지');
      res.meta = res.tplName + ' 템플릿 · 무료 크레딧 · 미리보기 1장';
      res.credit = 'free'; res.creditLabel = '무료 크레딧'; res.dur = 0;
      res.ratioKey = res.template === 'sticker' ? 'r11' : 'r169'; res.kindLabel = '🖼️ 이미지';
      res.candidates = [{ id: 'gemini', name: 'Gemini 이미지', sub: '무료 생성', credit: 'free', creditLabel: '무료 크레딧', tag: '추천' }];
      res.img = drawImageCanvas(res.template, res.prompt);
    } else {
      res.docType = o.type; res.docName = docOf(o.type).name; res.docCat = docOf(o.type).cat;
      res.drafts = makeDrafts(res.docType, res.prompt);
      res.selected = 'claude';
      res.draft = res.drafts[0].text;
      res.credit = 'mixed'; res.creditLabel = '무료+유료 크레딧'; res.dur = 0; res.ratioKey = 'doc'; res.kindLabel = '📄 문서';
      res.title = res.docName + ' · ' + (short(res.prompt, 22) || '3사 병렬 초안');
      res.meta = '3사 병렬 초안 비교 · Claude · Gemini · GPT · 실과금 0';
      res.img = drawDocCanvas(res);
    }
    return res;
  }

  /* ── 10. 결과 동작: 저장 · 레키톡 · 다시 · 삭제(2회 확인) ──────────────── */
  function serializeRec(res) {
    var r = copy(res) || {};
    delete r.deleteArmed;
    r.saved = true; r.savedAt = now();
    return r;
  }
  function linkVault(rec) {
    try {
      if (!window.__rk101 || typeof window.__rk101.addTestItem !== 'function') return false;
      var kind = rec.tab === 'doc' ? 'doc' : rec.tab === 'video' ? 'video' : 'photo';
      var bytes = kind === 'video' ? 6 * 1024 * 1024 : kind === 'doc' ? 420 * 1024 : 1.2 * 1024 * 1024;
      window.__rk101.addTestItem({
        id: 'v920_' + rec.id, kind: kind,
        name: '🎨 ' + rec.title, note: (rec.meta || '') + ' · ' + (rec.prompt || ''), thumb: rec.img, bytes: bytes,
        ts: rec.createdAt, dur: rec.dur || 0, event: kind === 'doc' ? '서류' : '현장'
      });
      rec.vaultLinked = true;
      return true;
    } catch (e) { logErr('linkVault', e); return false; }
  }
  function linkDocs(rec) {
    try {
      if (rec.tab !== 'doc') return false;
      if (!window.__rk916Docs || typeof window.__rk916Docs.addDoc !== 'function') return false;
      var d = window.__rk916Docs.addDoc({
        title: '[' + rec.docName + '] ' + short(rec.prompt || rec.title, 40) || rec.title,
        cat: rec.docCat || '견적서', memo: rec.draft || '', img: rec.img, by: 'rekki'
      });
      rec.docsLinked = !!d;
      return !!d;
    } catch (e) { logErr('linkDocs', e); return false; }
  }
  function saveResult(tab) {
    var res = S.result[tab]; if (!res) return false;
    if (res.saved) { toast('이미 보관함에 저장했어요'); return false; }
    var rec = serializeRec(res);
    var before = linkVault(rec);
    var dBefore = linkDocs(rec);
    rec.vaultLinked = before; rec.docsLinked = dBefore;
    S.saved.unshift(rec);
    if (S.saved.length > MAX_SAVED) S.saved.length = MAX_SAVED;
    if (!persist()) { S.saved.shift(); toast('저장 공간이 부족해요 — 보관함을 조금 비워 주세요'); return false; }
    res.saved = true; S.stats.saved++;
    renderStage(tab); renderSaved(); paintSavedCount(); renderGo();
    toast('보관함에 저장했어요 · ' + (rec.tab === 'doc' ? '자체 보관함·내 서류함' : '자체 보관함') + ' 목록에 추가');
    return true;
  }
  function sendResult(tab) {
    var res = S.result[tab]; if (!res) return false;
    var nowT = now();
    res.sent = true; res.sentAt = nowT; S.stats.sent++;
    var it = findSaved(res.id);
    if (it) { it.sent = true; it.sentAt = nowT; persist(); }
    S.lastSend = { tab: tab, title: res.title, to: '레키톡', at: nowT, draft: res.tab === 'doc' ? (res.draft || '') : '' };
    toast('레키톡으로 보냈어요 · "' + short(res.title, 18) + '"');
    renderStage(tab); renderSaved();
    return true;
  }
  function againResult(tab) {
    var res = S.result[tab]; if (!res) return false;
    if (S.gen.on) { toast('지금 만들고 있어요 — 잠시만요'); return false; }
    S.result[tab] = null; S.stats.again++;
    renderStage(tab);
    return generate(tab, true);
  }
  function deleteResult(tab) {
    var res = S.result[tab]; if (!res) return false;
    if (!res.deleteArmed) {
      res.deleteArmed = true;
      clearTimeout(S.disarmTimer);
      S.disarmTimer = setTimeout(function () { try { if (S.result[tab] && S.result[tab].deleteArmed) { S.result[tab].deleteArmed = false; renderStage(tab); } } catch (e0) {} }, 9000);
      renderStage(tab);
      try { var db = q('#rkV920Result' + (tab === 'video' ? 'Video' : tab === 'image' ? 'Image' : tab === 'avatar' ? 'Avatar' : 'Doc') + ' [data-v920-act="del"]'); if (db && db.scrollIntoView) db.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (eS1) {}
      toast('⚠️ 한 번 더 누르면 지워져요 · 9초 안에 누르면 삭제돼요', 4600);
      return 'armed';
    }
    S.result[tab] = null; S.stats.deleted++;
    renderStage(tab); toast('결과를 지웠어요');
    return true;
  }
  function selectDraft(tab, did) {
    var res = S.result[tab]; if (!res || !res.drafts) return false;
    var ok = false;
    for (var i = 0; i < res.drafts.length; i++) if (res.drafts[i].id === did) { res.selected = did; res.draft = res.drafts[i].text; ok = true; break; }
    if (ok) { renderStage(tab); pulse(8); }
    return ok;
  }
  function savedSend(sid) {
    var it = findSaved(sid); if (!it) return false;
    it.sent = true; it.sentAt = now(); S.stats.sent++; persist();
    S.lastSend = { tab: it.tab, title: it.title, to: '레키톡', at: it.sentAt, draft: it.tab === 'doc' ? (it.draft || '') : '' };
    toast('레키톡으로 보냈어요 · "' + short(it.title, 18) + '"');
    renderSaved();
    return true;
  }
  function savedDelete(sid) {
    if (S.savedArm !== sid) {
      S.savedArm = sid;
      clearTimeout(S.savedArmT);
      S.savedArmT = setTimeout(function () { try { if (S.savedArm === sid) { S.savedArm = ''; renderSaved(); } } catch (e0) {} }, 9000);
      renderSaved();
      try { var sb = q('.rk920-sc[data-v920-saved="' + sid + '"] [data-v920-sact="del"]'); if (sb && sb.scrollIntoView) sb.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (eS2) {}
      toast('⚠️ 한 번 더 누르면 보관함에서 지워져요 · 9초 안에 누르면 삭제돼요', 4600);
      return 'armed';
    }
    S.savedArm = ''; var n0 = S.saved.length;
    S.saved = S.saved.filter(function (x) { return x.id !== sid; });
    persist(); S.stats.deletedSaved++; renderSaved(); paintSavedCount();
    toast('보관함에서 지웠어요');
    return S.saved.length < n0;
  }
  function clearSaved() { S.saved = []; S.savedArm = ''; try { localStorage.removeItem(LS); } catch (e) {} renderSaved(); paintSavedCount(); return true; }

  /* ── 11. 입력·탭 동작 ─────────────────────────────────────────────────── */
  function setTab(tab) {
    var t = normTab(tab); if (!t) return false;
    if (S.tab !== 'saved' && t !== 'saved') S.lastTab = t;
    if (S.tab !== 'saved' && t === 'saved') S.lastTab = S.tab;
    S.tab = t;
    renderAll();
    try { var b = id('rkV920Body'); if (b) b.scrollTop = 0; } catch (e0) {}
    pulse(6);
    return true;
  }
  function backAction() {
    if (S.tab === 'saved') { setTab(S.lastTab || 'video'); return 'tab'; }
    close(false); return 'close';
  }
  function toggleEngine(eid) {
    var arr = S.opts.video.engines.slice();
    var i = arr.indexOf(eid);
    if (i >= 0) {
      if (arr.length <= 1) { toast('엔진은 하나 이상 골라 주세요'); return false; }
      arr.splice(i, 1);
    } else arr.push(eid);
    /* 표시 순서는 고정(무료 → 유료) */
    S.opts.video.engines = ENGINES.video.map(function (e) { return e.id; }).filter(function (x) { return arr.indexOf(x) >= 0; });
    renderFormControls(); renderGo(); pulse(6);
    return true;
  }
  function clickChip(k) {
    var c = S.opts.avatar.chips;
    if (k === 'wheels4') c.wheels4 = !c.wheels4;
    else if (k === 'hat') c.hat = !c.hat;
    else if (k === 'armband') c.armband = !c.armband;
    else if (k === 'transparentBg') c.transparentBg = !c.transparentBg;
    else if (k === 'handPose') { var i = HAND_POSES.indexOf(c.handPose); c.handPose = HAND_POSES[(i + 1) % HAND_POSES.length]; }
    else if (k === 'handAngle') { var j = HAND_ANGLES.indexOf(Number(c.handAngle)); c.handAngle = HAND_ANGLES[(j + 1) % HAND_ANGLES.length]; }
    else return false;
    renderFormControls(); renderGo(); pulse(8);
    return true;
  }
  function onAppInput(e) {
    var t = e.target; if (!t || !t.id) return;
    if (t.id === 'rkV920PromptVideo') S.opts.video.prompt = t.value;
    else if (t.id === 'rkV920PromptAvatar') { S.opts.avatar.prompt = t.value; renderFormControls(); }
    else if (t.id === 'rkV920PromptImage') S.opts.image.prompt = t.value;
    else if (t.id === 'rkV920PromptDoc') S.opts.doc.prompt = t.value;
    renderGo();
  }
  function onAppClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    var el;
    if ((el = t.closest('#rkV920Back'))) { e.preventDefault(); backAction(); return; }
    if ((el = t.closest('#rkV920SavedBtn'))) { e.preventDefault(); setTab(S.tab === 'saved' ? (S.lastTab || 'video') : 'saved'); return; }
    if ((el = t.closest('[data-v920-tab]'))) { e.preventDefault(); setTab(el.getAttribute('data-v920-tab')); return; }
    if ((el = t.closest('[data-v920-extext]'))) {
      e.preventDefault();
      var tab0 = S.tab, tx = el.getAttribute('data-v920-extext');
      var ta = id('rkV920Prompt' + cap(tab0)); if (ta) ta.value = tx;
      if (S.opts[tab0]) S.opts[tab0].prompt = tx;
      renderGo(); pulse(6); return;
    }
    if ((el = t.closest('[data-v920-len]'))) { e.preventDefault(); S.opts.video.len = Number(el.getAttribute('data-v920-len')) === 10 ? 10 : 5; renderFormControls(); renderGo(); pulse(6); return; }
    if ((el = t.closest('[data-v920-ratio]'))) { e.preventDefault(); S.opts.video.ratio = el.getAttribute('data-v920-ratio'); renderFormControls(); renderGo(); pulse(6); return; }
    if ((el = t.closest('[data-v920-engine]'))) { e.preventDefault(); toggleEngine(el.getAttribute('data-v920-engine')); return; }
    if ((el = t.closest('[data-v920-chip]'))) { e.preventDefault(); clickChip(el.getAttribute('data-v920-chip')); return; }
    if ((el = t.closest('[data-v920-tpl]'))) {
      e.preventDefault(); S.opts.image.template = el.getAttribute('data-v920-tpl');
      var ip0 = id('rkV920PromptImage'); if (ip0) { try { ip0.placeholder = tplOf(S.opts.image.template).ph; } catch (e0) {} }
      renderFormControls(); renderGo(); pulse(6); return;
    }
    if ((el = t.closest('[data-v920-doctype]'))) { e.preventDefault(); S.opts.doc.type = el.getAttribute('data-v920-doctype'); renderFormControls(); renderGo(); pulse(6); return; }
    if ((el = t.closest('[data-v920-go]'))) { e.preventDefault(); generate(el.getAttribute('data-v920-go')); return; }
    if ((el = t.closest('[data-v920-draft]'))) { e.preventDefault(); selectDraft(S.tab, el.getAttribute('data-v920-draft')); return; }
    if ((el = t.closest('[data-v920-act]'))) {
      e.preventDefault();
      var a = el.getAttribute('data-v920-act'), tab = S.tab;
      if (a === 'save') saveResult(tab);
      else if (a === 'send') sendResult(tab);
      else if (a === 'again') againResult(tab);
      else if (a === 'del') deleteResult(tab);
      return;
    }
    if ((el = t.closest('[data-v920-sact]'))) {
      e.preventDefault();
      var card = el.closest('[data-v920-saved]'); if (!card) return;
      var sid = card.getAttribute('data-v920-saved'), sa = el.getAttribute('data-v920-sact');
      if (sa === 'send') savedSend(sid); else if (sa === 'del') savedDelete(sid);
      return;
    }
  }

  /* ── 12. LIFO 스택 (talk-mode rkStack 공용) ───────────────────────────── */
  function rkStackArr() { try { var s = window.__talk && window.__talk.rkStack; return (s && s.push) ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = rkStackArr(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkPush(key, closeFn) {
    var st = rkStackArr(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e) {}
    return true;
  }
  function stkRemove(key) {
    var st = rkStackArr(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    if (wasTop) { try { history.back(); } catch (e) {} }
    return true;
  }
  function open(tab) {
    build();
    var t = normTab(tab);
    if (!S.open) {
      S.open = true;
      var app = id('rkV920App'); if (app) app.hidden = false;
      try { document.documentElement.classList.add('rk920-open'); } catch (e0) {}
      stkPush(STACK_KEY, function () { close(true); });
      S.stats.opens++;
      if (!t) t = (S.tab === 'saved' ? 'video' : S.tab) || 'video';
      if (t === 'saved') S.lastTab = S.lastTab || 'video';
      S.tab = t;
      if (t !== 'saved') S.lastTab = t;
    } else if (t) {
      if (S.tab !== t && S.tab !== 'saved') S.lastTab = S.tab;
      S.tab = t;
      if (t !== 'saved') S.lastTab = t;
    }
    renderAll();
    try { var b = id('rkV920Body'); if (b) b.scrollTop = 0; } catch (e1) {}
    return true;
  }
  function close(fromHist) {
    if (!S.open) return false;
    if (S.gen.on) cancelGen();
    S.open = false;
    var app = id('rkV920App'); if (app) app.hidden = true;
    try { document.documentElement.classList.remove('rk920-open'); } catch (e0) {}
    if (!fromHist) stkRemove(STACK_KEY);
    S.stats.closes++;
    return true;
  }

  /* ── 13. 음성 명령 훅 ─────────────────────────────────────────────────── */
  function parseVoice(text) {
    var raw = clean(text); if (!raw) return { handled: false };
    var t = raw.replace(/^(레키야|레키|렉키야|렉키)[,]?\s*/, '');
    var studio = /(통합\s*제작소|제작소|스튜디오)/.test(t);
    var make = /(만들|생성|제작|그려|뽑아|초안|작성|써\s*줘|써줘)/.test(t);
    var openCmd = /(열어|켜|보여|띄워|열기|가자|들어가)/.test(t);
    var isDocWord = /(견적서|청구서|명세서|안내문)/.test(t);
    var isAvatar = /(아바타|캐릭터)/.test(t);
    var isImage = /(이미지|포스터|홍보\s*카드|스티커|현장\s*설명|썸네일)/.test(t);
    var isVideo = /(영상|비디오|동영상|릴스|숏폼)/.test(t);
    var tab = '';
    if (isDocWord && (/(초안|비교)/.test(t) || studio)) tab = 'doc';
    else if (isAvatar && (make || studio || openCmd)) tab = 'avatar';
    else if (isImage && (make || studio) && !/(사진\s*찍|촬영|카메라\s*열|스캔)/.test(t) && !/(틀어|유튜브|유투브)/.test(t)) tab = 'image';
    else if (isVideo && (make || studio) && !/(유튜브|유투브|틀어|뉴스|통화|전화|cctv|씨씨티비)/i.test(t)) tab = 'video';
    if (!tab && studio && openCmd) tab = isDocWord ? 'doc' : isAvatar ? 'avatar' : isImage ? 'image' : 'video';
    if (!tab) return { handled: false };
    var out = { handled: true, kind: (make ? 'make' : 'open'), tab: tab, prompt: '', len: 0, ratio: '', template: '', docType: '', chips: null, reply: '' };
    /* 프롬프트 추출 */
    var p = t;
    p = p.replace(/(통합\s*)?(제작소|스튜디오)(에서|로|를|에|가|는|은)?/g, ' ');
    p = p.replace(/(좀|한\s*번|하나|빨리)\s*/g, ' ');
    p = p.replace(/(영상|비디오|동영상|릴스|숏폼|아바타|캐릭터|이미지|포스터|홍보\s*카드|스티커|현장\s*설명\s*이미지|썸네일|견적서|청구서|명세서|안내문|초안|문서)\s*(을|를|이|가|은|는|도)?/g, ' ');
    p = p.replace(/(만들어\s*줘|만들어\s*주세요|만들어|만들|생성해\s*줘|생성해|생성|제작해\s*줘|제작해|제작|그려\s*줘|그려|뽑아\s*줘|뽑아|작성해\s*줘|작성해|작성|써\s*줘|써줘|열어\s*줘|열어|켜\s*줘|켜|보여\s*줘|보여|띄워\s*줘|띄워|열기|가자|해\s*줘|해줘|주세요|줘)[.!?~]*/g, ' ');
    out.prompt = clean(p).replace(/^[,·\-\s]+|[,·\-\s]+$/g, '');
    if (tab === 'video') {
      out.len = /10\s*초/.test(t) ? 10 : 5;
      out.ratio = /(16\s*:\s*9|가로)/.test(t) ? '16:9' : /(1\s*:\s*1|정사각|네모)/.test(t) ? '1:1' : '9:16';
    } else if (tab === 'avatar') {
      var c = copy(S.opts.avatar.chips) || { wheels4: true, hat: false, armband: false, handPose: 'wave_r', handAngle: 45, transparentBg: false };
      if (/(바퀴\s*(4|네)\s*개|4륜|사륜)/.test(t)) c.wheels4 = true;
      if (/(모자|캡)/.test(t)) c.hat = true;
      if (/(완장|조교)/.test(t)) c.armband = true;
      if (/(배경\s*투명|투명\s*배경|투명)/.test(t)) c.transparentBg = true;
      if (/왼손/.test(t)) c.handPose = 'guide_l';
      else if (/(양손|엄지)/.test(t)) c.handPose = 'both';
      else if (/(오른손|번쩍|인사|손\s*들어)/.test(t)) c.handPose = 'wave_r';
      else if (/(손\s*내려|편히)/.test(t)) c.handPose = 'rest';
      var am = t.match(/(\d{1,3})\s*도/);
      if (am) c.handAngle = clamp(parseInt(am[1], 10), 0, 135);
      out.chips = c;
    } else if (tab === 'image') {
      out.template = /스티커/.test(t) ? 'sticker' : /(현장|설명)/.test(t) ? 'explain' : 'promo';
    } else if (tab === 'doc') {
      out.docType = /견적/.test(t) ? 'quote' : /청구/.test(t) ? 'bill' : /명세/.test(t) ? 'statement' : /안내/.test(t) ? 'notice' : 'quote';
    }
    out.reply = makeVoiceReply(out);
    return out;
  }
  function makeVoiceReply(p) {
    if (p.kind === 'open') return '통합 제작소 ' + TAB_NAME[p.tab] + ' 탭을 열었어요 — 레키 앱 안에서 바로 만들 수 있어요.';
    var what = p.tab === 'video' ? '영상' : p.tab === 'avatar' ? '아바타' : p.tab === 'image' ? '이미지' : '문서';
    var tail = p.tab === 'doc' ? 'Claude·Gemini·GPT 3사 초안 비교가 준비됐어요.' : ('[✨ ' + what + ' 만들기]만 누르면 돼요.');
    var label = p.prompt || (p.tab === 'doc' ? docOf(p.docType).name : p.tab === 'image' ? tplOf(p.template).name : '레키');
    return '통합 제작소 ' + what + ' 탭에 "' + short(label, 26) + '" 를 채웠어요. ' + tail;
  }
  function applyVoice(p, raw) {
    if (!p || !p.handled) return false;
    var tab = p.tab;
    if (tab === 'saved') { open('saved'); }
    else {
      open(tab);
      var o = S.opts[tab];
      if (p.prompt) o.prompt = p.prompt;
      if (tab === 'video') { if (p.len) o.len = p.len; if (p.ratio) o.ratio = p.ratio; if (!o.engines || !o.engines.length) o.engines = ['gemini', 'kling', 'seedance']; }
      if (tab === 'avatar' && p.chips) o.chips = copy(p.chips);
      if (tab === 'image' && p.template) o.template = p.template;
      if (tab === 'doc' && p.docType) o.type = p.docType;
      S.result[tab] = null;
      syncInputsFromState();
      renderAll();
    }
    S.lastVoice = { text: clean(raw), tab: tab, prompt: p.prompt || '', kind: p.kind, at: now() };
    return true;
  }
  function tryHandle(text) {
    var p = parseVoice(text);
    if (!p.handled) return false;
    applyVoice(p, text);
    try {
      if (window.__talk && window.__talk.addBubble) {
        window.__talk.addBubble('user', clean(text));
        window.__talk.addBubble('ai', p.reply);
      }
    } catch (e) { logErr('bubble', e); }
    S.stats.voice++;
    return true;
  }
  function hookTalk() {
    if (S.hooked) return;
    var T = window.__talk;
    if (!T || typeof T.handleUserText !== 'function') return;
    if (T.handleUserText.__rkV920) { S.hooked = true; return; }
    var orig = T.handleUserText;
    var wrapped = function (text, opts) {
      try { if (tryHandle(text)) return Promise.resolve(true); } catch (e) { logErr('tryHandle', e); }
      return orig.apply(this, arguments);
    };
    wrapped.__rkV920 = 1;
    T.handleUserText = wrapped;
    S.hooked = true;
    try { window.__rkV920HandleWrapped = true; } catch (e0) {}
  }

  /* ── 14. 진입점 주입 (자체 보관함 상단 · 채팅·음성 도구 시트) ──────────── */
  function injectEntries() {
    var vs = q('#rk101Vault .rk101-sheet');
    if (vs && !id('rkV920VaultBtn')) {
      var hd = vs.querySelector('.rk101-hd');
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'rkV920VaultBtn'; b.className = 'rk920-vaultbar';
      b.setAttribute('aria-label', '통합 제작소 — 영상·아바타·이미지·문서 바로 만들기');
      b.innerHTML = '<span class="rk920-vb-emoji" aria-hidden="true"><svg viewBox="0 0 24 24" width="21" height="21" style="width:21px;height:21px;display:block" aria-hidden="true" focusable="false"><path d="M12 3.2a8.8 8.8 0 1 0 0 17.6c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.3-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6h1.9a4.2 4.2 0 0 0 4.2-4.2c0-4.2-3.9-7.6-8.8-7.6z" fill="#f472b6"/><circle cx="7.9" cy="11.2" r="1.5" fill="#fff"/><circle cx="10.6" cy="7.6" r="1.5" fill="#fde047"/><circle cx="14.4" cy="7.6" r="1.5" fill="#38bdf8"/><circle cx="16.6" cy="11.4" r="1.5" fill="#34d399"/></svg></span><span class="rk920-vb-tx"><b>통합 제작소</b><small>영상·아바타·이미지·문서 바로 만들기</small></span><span class="rk920-vb-go" aria-hidden="true">›</span>';
      b.addEventListener('click', function (e) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} open('video'); });
      if (hd && hd.parentNode === vs) vs.insertBefore(b, hd.nextSibling); else vs.insertBefore(b, vs.firstChild);
      S.entries.vaultBtn = true;
    }
    /* 채팅·음성 도구 시트(미니멀 톡방 «+» 시트 #rk71PlusPop) — «🎨 통합 제작소» 큼직한 한 줄 */
    var pop = id('rk71PlusPop');
    if (pop && !id('rkV920PlusBtn')) {
      var row = document.createElement('button');
      row.type = 'button'; row.id = 'rkV920PlusBtn'; row.className = 'rk920-plusrow';
      row.setAttribute('aria-label', '통합 제작소 — 영상·아바타·이미지·문서 바로 만들기');
      row.innerHTML = '<span class="rk920-plusrow-em" aria-hidden="true">🎨</span><span class="rk920-plusrow-tx"><b>통합 제작소</b><small>영상·아바타·이미지·문서 바로 만들기</small></span><span class="rk920-plusrow-go" aria-hidden="true">›</span>';
      row.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        try { if (window.__rk71Chat && window.__rk71Chat.closePlus) window.__rk71Chat.closePlus(); } catch (e1) {}
        open('video');
      });
      pop.appendChild(row);
      S.entries.plusBtn = true;
    }
    /* 옛 입력바 더보기 시트(미니멀 톡방에서는 숨김) — 같은 항목 한 줄 더(숨김 유지) */
    var rows = q('#rk816sPlusMenu .rk816s-pm-rows');
    if (rows && !id('rkV920PlusLegacyBtn')) {
      var r = document.createElement('button');
      r.type = 'button'; r.id = 'rkV920PlusLegacyBtn'; r.className = 'rk816s-pmrow rk920-pmrow';
      r.setAttribute('data-rk816s-lb', '영상·아바타·이미지·문서');
      r.setAttribute('aria-label', '통합 제작소 — 영상·아바타·이미지·문서');
      r.innerHTML = '<span class="rk920-pm-emoji" aria-hidden="true">🎨</span><span>통합 제작소</span>';
      r.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        try { if (window.__rk816s && window.__rk816s.closePlus) window.__rk816s.closePlus(); } catch (e1) {}
        open('video');
      });
      rows.insertBefore(r, rows.firstChild);
      S.entries.legacyPlus = true;
    }
    if (!S.entries.allTile) {
      var tiles = qa('#rk823All .rk823-tile');
      for (var i = 0; i < tiles.length; i++) if (/통합 제작소/.test(tiles[i].textContent || '')) { tiles[i].setAttribute('data-v920tile', '1'); S.entries.allTile = true; break; }
    }
  }

  /* ── 15. 검증용 상태 ──────────────────────────────────────────────────── */
  function resSummary(r) {
    if (!r) return null;
    return {
      id: r.id, tab: r.tab, title: r.title, meta: r.meta, credit: r.credit, creditLabel: r.creditLabel,
      saved: !!r.saved, sent: !!r.sent, deleteArmed: !!r.deleteArmed, hasImg: !!r.img, imgLen: (r.img || '').length,
      len: r.len || 0, ratio: r.ratio || '', engine: r.engine || '', template: r.template || '', tplName: r.tplName || '',
      docType: r.docType || '', docName: r.docName || '', selected: r.selected || '',
      chips: r.chips ? copy(r.chips) : null, combo: r.combo || '',
      candidates: (r.candidates || []).map(function (c) { return { id: c.id, name: c.name, sub: c.sub, credit: c.credit, creditLabel: c.creditLabel, tag: c.tag }; })
    };
  }
  function stateOf() {
    var st = null;
    try { st = (window.__talk && window.__talk.rkStack) ? window.__talk.rkStack.map(function (x) { return x && x.key; }) : []; } catch (e) { st = []; }
    return {
      ver: V, open: S.open, tab: S.tab, lastTab: S.lastTab,
      opts: copy(S.opts),
      gen: { on: S.gen.on, tab: S.gen.tab, pct: S.gen.pct, step: S.gen.step },
      result: { video: resSummary(S.result.video), avatar: resSummary(S.result.avatar), image: resSummary(S.result.image), doc: resSummary(S.result.doc) },
      drafts: (S.result.doc && S.result.doc.drafts ? S.result.doc.drafts : []).map(function (d) { return { id: d.id, name: d.name, credit: d.credit, creditLabel: d.creditLabel, len: (d.text || '').length, text: (d.text || '').slice(0, 160) }; }),
      savedCount: S.saved.length,
      saved: S.saved.map(function (x) { return { id: x.id, tab: x.tab, title: x.title, meta: x.meta, credit: x.credit, sent: !!x.sent, createdAt: x.createdAt, imgLen: (x.img || '').length, draftLen: (x.draft || '').length, vaultLinked: !!x.vaultLinked, docsLinked: !!x.docsLinked }; }),
      savedArm: S.savedArm,
      stats: copy(S.stats), lastToast: S.lastToast ? copy(S.lastToast) : null, lastSend: S.lastSend ? copy(S.lastSend) : null, lastVoice: S.lastVoice ? copy(S.lastVoice) : null,
      entries: { vaultBtn: !!id('rkV920VaultBtn'), plusBtn: !!id('rkV920PlusBtn'), legacyPlus: !!id('rkV920PlusLegacyBtn'), allTile: !!q('#rk823All .rk823-tile[data-v920tile="1"]') || S.entries.allTile },
      stack: st, errors: S.errors.slice(-5)
    };
  }

  /* ── 16. 틱 · 초기화 ──────────────────────────────────────────────────── */
  function tick() {
    S.ticks++;
    try { injectEntries(); } catch (e) { logErr('inject', e); }
    try { if (!S.hooked) hookTalk(); } catch (e2) { logErr('hook', e2); }
  }
  function init() {
    try { loadSaved(); } catch (e0) {}
    try { build(); } catch (e1) { logErr('build', e1); }
    try { var app = id('rkV920App'); if (app) app.hidden = true; } catch (e2) {}
    tick();
    try { setInterval(tick, 300); } catch (e3) {}
    try { window.addEventListener('load', tick); } catch (e4) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.__rkV920 = {
    ver: V,
    open: open, close: close, isOpen: function () { return S.open; }, setTab: setTab, back: backAction,
    state: stateOf,
    parseVoice: parseVoice, voice: function (text) { var p = parseVoice(text); if (p.handled) applyVoice(p, text); return p; },
    tryHandle: tryHandle,
    generate: generate, finishNow: function () { if (S.gen.on) { clearInterval(S.gen.timer); S.gen.timer = 0; finishGen(S.gen.tab); } return !!S.result[S.gen.tab]; },
    saveResult: saveResult, sendResult: sendResult, againResult: againResult, deleteResult: deleteResult,
    selectDraft: selectDraft, clickChip: clickChip, toggleEngine: toggleEngine,
    setOpt: function (tab, k, v) { try { if (S.opts[tab]) { S.opts[tab][k] = v; syncInputsFromState(); renderAll(); return true; } } catch (e) {} return false; },
    saved: function () { return copy(S.saved); }, savedDelete: savedDelete, savedSend: savedSend, clearSaved: clearSaved,
    entries: injectEntries
  };
})();
