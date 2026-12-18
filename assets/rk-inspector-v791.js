/* ══════════════════════════════════════════════════════════════════════════
   v791 — 레키 자가 화면 감지기(Client Self-Layout Inspector) + 관리자 화면 점검
     (사장님 지시 2026-12-18 08:46~08:49 — "레키가 화면 구성을 자동으로 다 분석하고,
      어디에 잘못된 게 있으면 스스로 감지", "한눈에 뭐가 이상한지 점검", "수정 대기열")

     ① 화면·탭이 바뀔 때마다 조용히(디바운스 1.3초) 현재 화면을 전수 스캔:
          · 글자 겹침(overlap)      · 버튼·칩 잘림(clip)
          · 화면 밖 이탈(off)        · 빈 모니터·지도·그림(blank)
          · JS 오류(jserr)
          v791d 보정 — 글자 겹침은 «실제로 보이는 부분(가로 스크롤·잘라내기 밖은 제외)» 으로만
          견딘다. 끝이 잘린 칸과 그 옆 단추가 사각형만으로 겹쳐 33번 잡히던 헛겹침을 없앨다.
     ② 이상이 있으면 Worker 피드백/로그(/api/learn/log, feedback)로 자동 기록
        (같은 화면·같은 이상은 15분에 한 번만 — 스팸 방지)
     ③ 관리자가 "화면 점검"이라고 하면 window.rkInspector.runReport() —
        말 + 보고 카드 + 수정 대기열(localStorage rk_fixq_v791 + Worker 기록)
     ④ 고객 불편 제보("여기 글자가 잘렸어 / 안 눌려")는 logComplaint() 로만 접수.

     바깥에 내주는 손잡이
       window.rkInspector.scan()              → 진단 결과 객체
       window.rkInspector.runReport(opts)     → 스캔 + 카드 + 말 + 수정 대기열 + 기록
       window.rkInspector.logComplaint(text)  → 고객 불편 제보 접수
       window.rkInspector.queue()             → 수정 대기열 목록
       window.rkInspector.errors()            → 잡힌 JS 오류 목록
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.rkInspector && window.rkInspector.v === '791') return;

  var VER = 'v791d';
  var LEARN_URL = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/learn/log';
  var LS_Q = 'rk_fixq_v791';
  var LS_C = 'rk_complaints_v791';

  var ERR = [];
  window.addEventListener('error', function (e) {
    try {
      var m = String((e && e.message) || 'error').slice(0, 120);
      var src = String((e && e.filename) || '').split('/').pop().slice(0, 40);
      addErr(m + (src ? ' @' + src + ':' + (e.lineno || 0) : ''));
    } catch (e0) {}
  }, true);
  window.addEventListener('unhandledrejection', function (e) {
    try {
      var r = e && e.reason;
      addErr('Promise ' + String((r && (r.message || r)) || 'rejection').slice(0, 110));
    } catch (e0) {}
  });
  function addErr(msg) {
    for (var i = 0; i < ERR.length; i++) if (ERR[i].msg === msg) { ERR[i].n++; ERR[i].ts = Date.now(); return; }
    ERR.push({ msg: msg, ts: Date.now(), n: 1 });
    if (ERR.length > 20) ERR.shift();
    try { scheduleAuto(); } catch (e) {}
  }

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function hhmm() { var d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }

  /* ── 화면(맨 위 레이어) 찾기 ──────────────────────────────────────────── */
  var SCREENS = ['rk-vs', 'admin-sheet', 'guide-sheet', 'cctv-sheet', 'cam-sheet', 'tr-sheet', 'wx-sheet',
    'rkl-sheet', 'fold-view', 'map-view', 'rk-apps', 'navi-sheet', 'loc-sheet', 'dsp-sheet', 'customer-reg-sheet',
    'partner-reg-sheet', 'doc-pick-sheet', 'qimg-sheet', 'sign-sheet', 'rk-fb-sheet', 'rkhist-sheet', 'rk-ntc-sheet',
    'radio-sheet', 'rk-fleet-sheet', 'group-loc-sheet', 'shop-search-sheet', 'ad-sheet', 'install-sheet',
    'fee-send-sheet', 'quote-open-sheet', 'sms-to-sheet', 'vision-sheet', 'rk-voicedial', 'rk-camguide-sheet'];
  var NAMES = {
    'rk-vs': '레키 1:1 대화방', 'admin-sheet': '관리자', 'guide-sheet': '사용탭(이용설명서)', 'cctv-sheet': '고속도로 CCTV',
    'cam-sheet': '만능 카메라', 'tr-sheet': '양방향 통역', 'wx-sheet': '날씨', 'rkl-sheet': '레키 런처',
    'fold-view': '접힌 화면 보기', 'map-view': '지도', 'rk-apps': '전체 앱', 'navi-sheet': '길 안내',
    'loc-sheet': '내 위치', 'dsp-sheet': '전국 관제', 'customer-reg-sheet': '고객 등록',
    'partner-reg-sheet': '업체 등록', 'rk-fb-sheet': '피드백', 'rkhist-sheet': '지난 대화 기록',
    'rk-ntc-sheet': '공지사항', 'radio-sheet': '라디오', 'vision-sheet': '사진 판독', 'rk-voicedial': '전화 걸기'
  };

  function rectOf(el) { try { return el.getBoundingClientRect(); } catch (e) { return null; } }
  function shown(el) {
    if (!el) return false;
    try {
      if (el.hidden) return false;
      var r = rectOf(el); if (!r || r.width < 2 || r.height < 2) return false;
      if (el.checkVisibility) { try { if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false; } catch (e0) {} }
      var c = getComputedStyle(el);
      if (c.display === 'none' || c.visibility === 'hidden' || c.visibility === 'collapse' || parseFloat(c.opacity) === 0) return false;
      return true;
    } catch (e) { return false; }
  }
  function activeScreen() {
    var i, el, best = null;
    for (i = 0; i < SCREENS.length; i++) {
      el = $(SCREENS[i]);
      if (!el) continue;
      var r = rectOf(el);
      if (!r || r.width < 120 || r.height < 120) continue;
      if (!shown(el)) continue;
      /* 화면 대부분을 덮는 레이어를 최종 화면으로 — 뒤에 남은 작은 시트보다 넓은 것 */
      if (!best || r.width * r.height > best.area) best = { id: SCREENS[i], el: el, area: r.width * r.height };
    }
    if (best) return { id: best.id, el: best.el, label: NAMES[best.id] || best.id };
    /* 첫 화면(유리 폴더 · 레키 TV · 멀티 모니터) */
    var rkla = $('rkla');
    if (rkla && shown(rkla) && rectOf(rkla).width > 200) return { id: 'rkla', el: rkla, label: '첫 화면 (유리 폴더·레키 TV·멀티 모니터)' };
    var gate = $('rk-gate');
    if (gate && shown(gate)) return { id: 'rk-gate', el: gate, label: '대문' };
    var page = document.querySelector('.page');
    if (page && shown(page)) return { id: 'page', el: page, label: '첫 화면' };
    return { id: 'body', el: document.body, label: '앱 화면' };
  }

  function isOurs(el) {
    try { return !!(el.closest && el.closest('#rk791-insp,#rk791-family,#rk791-greet,#rk791-stage-ribbon,#rk-upd-banner,#rk-toast,#rk-adm-warn,#rk-perm,#rk-boot-veil,[data-rk-ignore]')); } catch (e) { return false; }
  }
  function selOf(el) {
    try {
      if (!el || el.nodeType !== 1) return '';
      if (el.id) return '#' + el.id;
      var c = String(el.className || '').split(/\s+/).filter(Boolean)[0];
      if (c) return el.tagName.toLowerCase() + '.' + c;
      return el.tagName.toLowerCase();
    } catch (e) { return 'el'; }
  }
  function labelOf(el) {
    try {
      var t = (el.getAttribute && (el.getAttribute('aria-label') || '')) || (el.textContent || '');
      t = String(t).replace(/\s+/g, ' ').trim();
      return t ? t.slice(0, 22) : selOf(el);
    } catch (e) { return selOf(el); }
  }
  function ownText(el) {
    try {
      var n = el.childNodes;
      for (var i = 0; i < n.length; i++) if (n[i].nodeType === 3 && String(n[i].nodeValue || '').trim()) return true;
      return false;
    } catch (e) { return false; }
  }
  function clippedByScroll(el, r) {
    try {
      var n = el.parentElement;
      while (n && n !== document.documentElement && n !== document.body) {
        var c = getComputedStyle(n);
        if (/(hidden|auto|scroll|clip)/.test(c.overflowX + c.overflowY)) {
          var pr = n.getBoundingClientRect();
          var ix = Math.min(r.right, pr.right) - Math.max(r.left, pr.left);
          var iy = Math.min(r.bottom, pr.bottom) - Math.max(r.top, pr.top);
          if (ix < 4 || iy < 4) return true;
        }
        n = n.parentElement;
      }
    } catch (e) {}
    return false;
  }
  function inScroll(el) {
    try {
      var p = el.parentElement;
      while (p && p !== document.body && p !== document.documentElement) {
        var c = getComputedStyle(p);
        if (/(auto|scroll|hidden|clip)/.test(c.overflowX + '/' + c.overflowY)) return true;
        p = p.parentElement;
      }
    } catch (e) {}
    return false;
  }

  /* 실제로 «보이는» 사각형 — 가로 스크롤 줄·잘라내기 상자 밖으로 나간 부분은 빼고 견준다.
     (v791d — 2026-12-18: 「방송·즐길거리6 ↔ EN」 이 스크롤 밖으로 잘려 나간 칸의 «원래 사각형»
      때문에 33번 겹침으로 잡히던 것. 잘려 나간 글자는 화면에 없으므로 겹침이 아니다.) */
  function visRect(el, vw, vh) {
    var r = rectOf(el); if (!r) return null;
    var l = r.left, t = r.top, rr = r.right, b = r.bottom;
    var n = el.parentElement, guard = 0;
    while (n && n !== document.documentElement && n !== document.body && guard++ < 40) {
      var c = getComputedStyle(n);
      if (/(hidden|auto|scroll|clip)/.test(c.overflowX) || /(hidden|auto|scroll|clip)/.test(c.overflowY)) {
        var pr = n.getBoundingClientRect();
        if (/(hidden|auto|scroll|clip)/.test(c.overflowX)) { if (pr.left > l) l = pr.left; if (pr.right < rr) rr = pr.right; }
        if (/(hidden|auto|scroll|clip)/.test(c.overflowY)) { if (pr.top > t) t = pr.top; if (pr.bottom < b) b = pr.bottom; }
      }
      n = n.parentElement;
    }
    if (l < 0) l = 0; if (t < 0) t = 0;
    if (rr > vw) rr = vw; if (b > vh) b = vh;
    var w = rr - l, h = b - t;
    if (w < 4 || h < 4) return null;
    return { left: l, top: t, right: rr, bottom: b, width: w, height: h };
  }
  /* 위에 깔린 요소가 «불투명» 인가 — 투명 상자(클릭만 받는 것)라면 글자는 그대로 보인다 */
  function paintOpaque(el, under) {
    try {
      var n = el, g = 0;
      while (n && n !== document.body && n !== document.documentElement && g++ < 4) {
        /* 두 요소의 «공통 조상» 은 둘 다 밑에 깔리는 바탕 — 덮는 것으로 보지 않는다 */
        if (under && n !== el && n.contains(under)) break;
        var c = getComputedStyle(n);
        if (c.backgroundImage && c.backgroundImage !== 'none') return true;
        var bc = c.backgroundColor || '';
        var m = /rgba?\(([^)]+)\)/.exec(bc);
        if (m) { var pa = m[1].split(','); var a = pa.length > 3 ? parseFloat(pa[3]) : 1; if (a > 0.25) return true; }
        else if (/^#|^[a-z]+$/i.test(bc) && bc !== 'transparent') return true;
        n = n.parentElement;
      }
    } catch (e) {}
    return false;
  }
  /* 그 글자가 지금 «화면에 실제로 보이는» 자리에 있는가 — 다른 화면·카드·단추 밑에 깔려 있으면 아니오.
     (앱 전체 서랍을 열어 대문이 뒤에 깔렸다거나, 3D 칸 안내 말풍선이 「오늘의 레키」 알약 밑에 깔린 경우) */
  function textReachable(el, vr) {
    try {
      var y = vr.top + vr.height / 2;
      var xs = [vr.left + vr.width / 2, vr.left + Math.min(8, vr.width / 3), vr.left + vr.width - Math.min(8, vr.width / 3)];
      var foreign = 0;
      for (var i = 0; i < xs.length; i++) {
        var t = document.elementFromPoint(xs[i], y);
        if (!t) return true;                     /* 화면 밖 — 판단 보류 */
        if (t === el || el.contains(t) || t.contains(el)) return true;
        if (!paintOpaque(t)) return true;         /* 위에 있는 것이 투명 상자면 글자는 그대로 보인다 */
        foreign++;
      }
      return foreign === 0;
    } catch (e) { return true; }
  }

  /* 겹친 자리에서 «위에 깔린 쪽» 만 보이면 겹침이 아니다 — 아래 것은 글자도 안 보인다.
     (예: 3D 레키 칸 안내 말풍선 「톡 하면 레키와 1:1 대화」가 「오늘의 레키」 단추 알약 밑에 깔린 것) */
  function hiddenBehind(under, over, x, y, w, h) {
    try {
      var pts = [[x + w / 2, y + h / 2], [x + Math.min(6, w / 2), y + Math.min(6, h / 2)], [x + w - Math.min(6, w / 2), y + h - Math.min(6, h / 2)]];
      var seenOver = 0;
      for (var i = 0; i < pts.length; i++) {
        var top = document.elementFromPoint(pts[i][0], pts[i][1]);
        if (!top) return false;
        var inUnder = false, inOver = false;
        try { inUnder = (top === under || under.contains(top)); } catch (e0) { inUnder = false; }
        try { inOver = (top === over || over.contains(top) || (top.contains(over) && !top.contains(under))); } catch (e1) { inOver = false; }
        if (inUnder) return false;              /* 아래 것 글자가 그 자리에서 눌린다 = 진짜 겹침 */
        if (inOver) { if (!paintOpaque(top, under)) return false; seenOver++; continue; }   /* 글자끼리(투명) 겹치면 진짜 겹침 */
        return false;                            /* 제3의 요소가 위에 있으면 판단하지 않고 그대로 둔다 */
      }
      return seenOver > 0;
    } catch (e) { return false; }
  }

  /* ── 스캔 ──────────────────────────────────────────────────────────────── */
  function scan() {
    var vw = window.innerWidth || 393, vh = window.innerHeight || 852;
    var sc = activeScreen();
    var root = sc.el || document.body;
    var items = [];
    var seen = {};
    function add(it) {
      var k = it.type + '|' + it.sel + '|' + it.detail;
      if (seen[k]) return; seen[k] = 1;
      if (items.length < 40) items.push(it);
    }
    function inView(r) { return r.right > 0 && r.bottom > 0 && r.left < vw && r.top < vh; }

    /* ① 글자 겹침 — 글자를 가진 잎 요소끼리 겹치는 곳 */
    var txtEls = [];
    try {
      var cand = root.querySelectorAll('button,a,label,p,span,b,i,strong,em,h1,h2,h3,h4,h5,h6,li,td,th,dt,dd,div,small,figcaption,summary');
      for (var i = 0; i < cand.length && txtEls.length < 520; i++) {
        var e = cand[i];
        if (e.nodeType !== 1 || isOurs(e)) continue;
        if (!ownText(e)) continue;
        var r = rectOf(e);
        if (!r || r.width < 8 || r.height < 7) continue;
        if (!inView(r)) continue;
        if (!shown(e)) continue;
        if (clippedByScroll(e, r)) continue;
        /* 보이는 부분으로만 견준다 — 잘려 나간 글자는 화면에 없으니 겹침으로 세지 않는다 */
        var vr = visRect(e, vw, vh);
        if (!vr) continue;
        if (!textReachable(e, vr)) continue;      /* 다른 화면·카드·단추 밑에 깔려 안 보이는 글자 */
        txtEls.push({ el: e, r: { l: vr.left, t: vr.top, rr: vr.right, b: vr.bottom, w: vr.width, h: vr.height, a: vr.width * vr.height } });
      }
    } catch (eT) {}
    txtEls.sort(function (a, b) { return a.r.t - b.r.t; });
    for (var a = 0; a < txtEls.length; a++) {
      var A = txtEls[a];
      for (var b = a + 1; b < txtEls.length; b++) {
        var B = txtEls[b];
        if (B.r.t >= A.r.b - 3) break;
        var ow = Math.min(A.r.rr, B.r.rr) - Math.max(A.r.l, B.r.l);
        var oh = Math.min(A.r.b, B.r.b) - Math.max(A.r.t, B.r.t);
        if (ow < 5 || oh < 5) continue;
        var inter = ow * oh;
        if (inter / Math.min(A.r.a, B.r.a) < 0.34) continue;
        try { if (A.el.contains(B.el) || B.el.contains(A.el)) continue; } catch (eC) { continue; }
        /* 한쪽이 다른 쪽 밑에 깔려 안 보이면 겹침이 아니다 */
        var ix = Math.max(A.r.l, B.r.l), iy = Math.max(A.r.t, B.r.t);
        if (hiddenBehind(A.el, B.el, ix, iy, ow, oh)) continue;
        if (hiddenBehind(B.el, A.el, ix, iy, ow, oh)) continue;
        add({ type: 'overlap', sel: selOf(A.el) + ' ↔ ' + selOf(B.el),
          label: labelOf(A.el) + ' ↔ ' + labelOf(B.el),
          detail: '글자 겹침 ' + Math.round(ow) + '×' + Math.round(oh) + 'px',
          rect: [Math.round(Math.max(A.r.l, B.r.l)), Math.round(Math.max(A.r.t, B.r.t)), Math.round(ow), Math.round(oh)] });
        if (items.length >= 40) break;
      }
    }

    /* ② 버튼·입력·칩 잘림 · 화면 밖 이탈 */
    try {
      var ctls = root.querySelectorAll('button,[role="button"],a,input,select,textarea,summary,.rkla-live-tool,#rks13-ctl button,.rkux-cell');
      for (var c = 0; c < ctls.length; c++) {
        var el = ctls[c];
        if (isOurs(el) || !shown(el)) continue;
        var rc = rectOf(el); if (!rc || rc.width < 4 || rc.height < 4) continue;
        if (!inView(rc)) continue;
        if (clippedByScroll(el, rc)) continue;
        var cs = getComputedStyle(el);
        var cutX = el.scrollWidth - el.clientWidth, cutY = el.scrollHeight - el.clientHeight;
        var bx = /(hidden|clip)/.test(cs.overflowX), by = /(hidden|clip)/.test(cs.overflowY);
        var simple = true;
        try { simple = el.querySelectorAll('*').length <= 4; } catch (eS) { simple = false; }
        if (simple && ((cutX > 4 && bx) || (cutY > 4 && by))) {
          if (!(cs.textOverflow === 'ellipsis' && cutY <= 3)) {
            add({ type: 'clip', sel: selOf(el), label: labelOf(el),
              detail: '버튼 내용 잘림 ' + Math.max(cutX, cutY) + 'px',
              rect: [Math.round(rc.left), Math.round(rc.top), Math.round(rc.width), Math.round(rc.height)] });
          }
        }
        var outL = rc.left < -2, outR = rc.right > vw + 2, outT = rc.top < -2, outB = rc.bottom > vh + 2;
        if ((outL || outR || outT || outB) && !inScroll(el)) {
          add({ type: 'off', sel: selOf(el), label: labelOf(el),
            detail: '화면 밖 이탈 (' + Math.round(rc.left) + ',' + Math.round(rc.top) + ') ' + Math.round(rc.width) + '×' + Math.round(rc.height),
            rect: [Math.round(rc.left), Math.round(rc.top), Math.round(rc.width), Math.round(rc.height)] });
        }
      }
    } catch (eB) {}

    /* ②-b 주요 덩어리(무대·대화창·머리줄·칩 줄) 화면 밖 이탈 */
    try {
      var blocks = root.querySelectorAll('section,.rg-card,.vs-talk,.vs-dock,.rk782-hd,.rkla-live-hd,.rkla-live-chips,.cctv-panes,.cctv-pane,.rk3adm-bar');
      for (var k = 0; k < blocks.length; k++) {
        var bl = blocks[k];
        if (isOurs(bl) || !shown(bl)) continue;
        var rb = rectOf(bl); if (!rb || rb.width < 20 || rb.height < 12) continue;
        if (!inView(rb)) continue;
        if (clippedByScroll(bl, rb)) continue;
        if ((rb.left < -3 || rb.right > vw + 3 || rb.bottom > vh + 3) && !inScroll(bl)) {
          add({ type: 'off', sel: selOf(bl), label: labelOf(bl),
            detail: '화면 밖 이탈 (' + Math.round(rb.left) + ',' + Math.round(rb.top) + ') ' + Math.round(rb.width) + '×' + Math.round(rb.height),
            rect: [Math.round(rb.left), Math.round(rb.top), Math.round(rb.width), Math.round(rb.height)] });
        }
      }
    } catch (eBl) {}

    /* ③ 빈 모니터 · 지도 · 그림 (width=0 / height=0 / naturalWidth=0) */
    try {
      var med = document.querySelectorAll('img,video,canvas,.leaflet-container');
      for (var m = 0; m < med.length; m++) {
        var md = med[m];
        if (isOurs(md)) continue;
        var rm = rectOf(md);
        if (!rm || rm.width < 6 || rm.height < 6) continue;   /* 안 보이는 건 검사 대상 아님 */
        if (!inView(rm)) continue;
        if (!shown(md)) continue;
        if (clippedByScroll(md, rm)) continue;
        var tag = md.tagName.toLowerCase();
        if (tag === 'img') {
          if (md.complete && md.naturalWidth === 0) add({ type: 'blank', sel: selOf(md), label: labelOf(md) || '그림', detail: '빈 그림 (naturalWidth 0)', rect: [Math.round(rm.left), Math.round(rm.top), Math.round(rm.width), Math.round(rm.height)] });
        } else if (tag === 'video') {
          if (md.readyState >= 1 ? md.videoWidth === 0 : (md.networkState === 3 || (md.error && md.error.code))) {
            add({ type: 'blank', sel: selOf(md), label: labelOf(md) || '모니터 영상', detail: '빈 모니터 (videoWidth 0)', rect: [Math.round(rm.left), Math.round(rm.top), Math.round(rm.width), Math.round(rm.height)] });
          }
        } else if (tag === 'canvas') {
          if (!md.width || !md.height) add({ type: 'blank', sel: selOf(md), label: labelOf(md) || '캔버스', detail: '빈 캔버스 (width 0)', rect: [Math.round(rm.left), Math.round(rm.top), Math.round(rm.width), Math.round(rm.height)] });
        } else if (md.classList.contains('leaflet-container')) {
          if (md.clientWidth === 0 || md.clientHeight === 0 || rm.width < 6 || rm.height < 6) {
            add({ type: 'blank', sel: selOf(md), label: labelOf(md) || '지도', detail: '빈 지도 (width 0)', rect: [Math.round(rm.left), Math.round(rm.top), Math.round(rm.width), Math.round(rm.height)] });
          }
        }
      }
    } catch (eM) {}

    /* ④ JS 오류 (최근 것부터) */
    var errs = ERR.slice(-10).reverse();
    for (var q = 0; q < errs.length; q++) {
      add({ type: 'jserr', sel: 'error', label: '스크립트 오류', detail: errs[q].msg, rect: null });
    }

    var counts = { overlap: 0, clip: 0, off: 0, blank: 0, jserr: 0, total: 0 };
    for (var z = 0; z < items.length; z++) { counts[items[z].type] = (counts[items[z].type] || 0) + 1; counts.total++; }
    return {
      t: Date.now(), ver: VER, screen: { id: sc.id, label: sc.label },
      url: location.pathname + location.search, vw: vw, vh: vh,
      items: items, counts: counts, ok: counts.total === 0
    };
  }

  /* ── 수정 대기열 (localStorage) ───────────────────────────────────────── */
  function readList(key) { try { var v = JSON.parse(localStorage.getItem(key) || '[]'); return v && v.length !== undefined ? v : []; } catch (e) { return []; } }
  function writeList(key, arr) { try { localStorage.setItem(key, JSON.stringify(arr.slice(-200))); } catch (e) {} }
  var TYPE_LB = { overlap: '글자 겹침', clip: '버튼 잘림', off: '화면 밖 이탈', blank: '빈 모니터', jserr: 'JS 오류' };
  function pushQueue(rep, source) {
    var q = readList(LS_Q);
    var added = 0;
    for (var i = 0; i < rep.items.length && i < 20; i++) {
      var it = rep.items[i];
      q.push({ id: 'F' + rep.t.toString(36) + '-' + i, ts: rep.t, type: it.type, typeLb: TYPE_LB[it.type] || it.type,
        screen: rep.screen.id, screenLb: rep.screen.label, sel: it.sel, label: it.label, detail: it.detail,
        rect: it.rect, source: source || 'admin', status: 'pending' });
      added++;
    }
    writeList(LS_Q, q);
    return added;
  }

  /* ── Worker /api/learn/log 기록 ──────────────────────────────────────── */
  function postLearn(events) {
    if (!events || !events.length) return;
    try {
      if (typeof window.rkLearnLog === 'function') {
        for (var i = 0; i < events.length; i++) {
          var e = events[i];
          try { window.rkLearnLog('feedback', e.raw, e.fixed, e.context); } catch (e0) {}
        }
        try { if (typeof window.rkLearnFlush === 'function') window.rkLearnFlush(true); } catch (e1) {}
        return;
      }
    } catch (eK) {}
    /* rkLearnLog 가 없으면 직접 전송 */
    try {
      fetch(LEARN_URL, { method: 'POST', mode: 'cors', keepalive: true, headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ver: 'v81', events: events }) })['catch'](function () {});
    } catch (e2) {}
  }
  function logReport(rep, opts) {
    opts = opts || {};
    var events = [];
    var maxN = opts.source === 'auto' ? 4 : 10;
    for (var i = 0; i < rep.items.length && i < maxN; i++) {
      var it = rep.items[i];
      var raw = (opts.source === 'auto' ? '[자가점검] ' : '[화면점검] ') + (TYPE_LB[it.type] || it.type) + ': ' + (it.label || it.sel);
      if (raw.length > 160) raw = raw.slice(0, 157) + '...';
      var fx = it.sel + (it.rect ? ' @' + it.rect[0] + ',' + it.rect[1] + ' ' + it.rect[2] + 'x' + it.rect[3] : '');
      if (fx.length > 80) fx = fx.slice(0, 77) + '...';
      var ctx = (opts.source === 'auto' ? 'autoinsp ' : 'fix_queue ') + VER + ' screen=' + rep.screen.id + ' ' + (it.detail || '');
      if (ctx.length > 120) ctx = ctx.slice(0, 117) + '...';
      events.push({ ts: Date.now(), kind: 'feedback', raw: raw, fixed: fx, context: ctx, ver: 'v791' });
    }
    if (!rep.items.length && opts.source !== 'auto') {
      events.push({ ts: Date.now(), kind: 'feedback', raw: '[화면점검] 이상 0건: ' + rep.screen.label,
        fixed: 'ok ' + rep.vw + 'x' + rep.vh, context: 'admininsp ' + VER + ' screen=' + rep.screen.id, ver: 'v791' });
    }
    postLearn(events);
    return events.length;
  }

  function logComplaint(text) {
    var sc = activeScreen();
    var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim().slice(0, 100);
    var arr = readList(LS_C);
    var entry = { ts: Date.now(), text: t, screen: sc.id, screenLb: sc.label, url: location.pathname, status: 'received' };
    arr.push(entry); writeList(LS_C, arr);
    postLearn([{ ts: Date.now(), kind: 'feedback', raw: ('[고객불편] ' + t).slice(0, 160),
      fixed: ('screen=' + sc.id).slice(0, 80), context: ('complaint v791 ' + sc.label).slice(0, 120), ver: 'v791' }]);
    return entry;
  }

  /* ── 말하기 · 대화 말풍선 ─────────────────────────────────────────────── */
  function speak(t) {
    try { if (window.rkSpeakLang) { window.rkSpeakLang(t, 'ko-KR'); return; } } catch (e0) {}
    try {
      if (window.speechSynthesis) {
        var u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR';
        window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
      }
    } catch (e1) {}
  }
  function summaryText(rep) {
    var c = rep.counts;
    if (rep.ok) {
      return '지금 화면 점검을 마쳤어요. 「' + rep.screen.label + '」 — 글자 겹침 0, 버튼 잘림 0, 화면 밖 이탈 0, 빈 모니터 0, 오류 0건이에요. 아주 깨끗해요!';
    }
    var parts = [];
    if (c.overlap) parts.push('글자 겹침 ' + c.overlap + '건');
    if (c.clip) parts.push('버튼 잘림 ' + c.clip + '건');
    if (c.off) parts.push('화면 밖 이탈 ' + c.off + '건');
    if (c.blank) parts.push('빈 모니터 ' + c.blank + '건');
    if (c.jserr) parts.push('스크립트 오류 ' + c.jserr + '건');
    var where = rep.items.slice(0, 2).map(function (it) { return it.label || it.sel; }).join(', ');
    return '지금 화면 점검 결과 「' + rep.screen.label + '」에서 이상 ' + c.total + '건을 찾았어요. ' + parts.join(', ')
      + '. 이상 있는 곳은 ' + where + (c.total > 2 ? ' 등' : '') + '이에요. 수정 대기열에 ' + c.total + '건 올려 뒀어요.';
  }

  /* ── 보고 카드 ─────────────────────────────────────────────────────────── */
  function ensureCard() {
    var d = $('rk791-insp');
    if (d) return d;
    d = document.createElement('div');
    d.id = 'rk791-insp';
    d.setAttribute('data-rk-ignore', '1');
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-label', '레키 화면 점검 보고');
    (document.body || document.documentElement).appendChild(d);
    d.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;
      if (t.closest('.r791i-x') || t === d) { hideCard(); return; }
      if (t.closest('[data-rk791="again"]')) { var r = runReport({ source: 'admin-cmd' }); return; }
    });
    return d;
  }
  function hideCard() { var d = $('rk791-insp'); if (d) d.classList.remove('on'); }
  function paintCard(rep) {
    var d = ensureCard();
    var c = rep.counts;
    var tiles = [['overlap', '겹침'], ['clip', '잘림'], ['off', '이탈'], ['blank', '빈화면'], ['jserr', '오류']];
    var th = '';
    for (var i = 0; i < tiles.length; i++) {
      var n = c[tiles[i][0]] || 0;
      th += '<div class="r791i-tile' + (n ? ' bad' : '') + '"><b>' + n + '</b><span>' + tiles[i][1] + '</span></div>';
    }
    var list = '';
    if (rep.items.length) {
      for (var j = 0; j < rep.items.length && j < 14; j++) {
        var it = rep.items[j];
        list += '<div class="r791i-it"><span class="tag">' + esc(TYPE_LB[it.type] || it.type) + '</span>'
          + '<span class="tx"><b>' + esc(it.label || it.sel) + '</b><span>' + esc(it.detail) + ' · ' + esc(it.sel) + '</span></span></div>';
      }
    } else {
      list = '<div class="r791i-okline">글자 겹침 · 버튼 잘림 · 화면 밖 이탈 · 빈 모니터 · 스크립트 오류 — 모두 0건이에요. 지금 화면은 깨끗해요!</div>';
    }
    var note = rep.ok ? '이상 없음 · Worker 기록 완료' : ('수정 대기열 ' + c.total + '건 등록 · Worker 기록 완료');
    d.innerHTML = '<div class="r791i-hd">'
      + '<span class="r791i-rk"><img src="assets/opt/rekki-3d-base-512.webp?v=600" alt="" onerror="this.onerror=null;this.src=\'assets/rekki-3d-base.png\'"></span>'
      + '<span class="r791i-tt"><b>레키 화면 점검</b><span>' + esc(rep.screen.label) + ' · ' + hhmm() + ' · ' + rep.vw + '×' + rep.vh + '</span></span>'
      + '<button type="button" class="r791i-x" aria-label="점검 보고 닫기"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>'
      + '</div>'
      + '<div class="r791i-bd">'
      + '<div class="r791i-verdict' + (rep.ok ? '' : ' bad') + '"><i></i>' + (rep.ok ? '정상 — 이상 0건, 화면이 깨끗해요' : '이상 ' + c.total + '건 발견 — 수정 대기열에 올렸어요') + '</div>'
      + '<div class="r791i-tiles">' + th + '</div>'
      + '<div class="r791i-list">' + list + '</div>'
      + '</div>'
      + '<div class="r791i-ft"><span class="r791i-note">' + esc(note) + '</span>'
      + '<button type="button" class="r791i-btn" data-rk791="again">다시 점검</button>'
      + '<button type="button" class="r791i-btn primary r791i-x">닫기</button></div>';
    d.classList.remove('on'); void d.offsetWidth; d.classList.add('on');
  }

  var lastReport = null;
  function runReport(opts) {
    opts = opts || {};
    var rep = scan();
    lastReport = rep;
    var queued = 0;
    if (!rep.ok) queued = pushQueue(rep, opts.source || 'admin-cmd');
    var logged = logReport(rep, { source: opts.source || 'admin-cmd' });
    rep.queued = queued; rep.logged = logged;
    paintCard(rep);
    var st = summaryText(rep);
    speak(st);
    if (opts.paintAns !== false) { try { if (typeof window.rkVsPaintAns === 'function') window.rkVsPaintAns(st); } catch (e0) {} }
    try { if (typeof window.setToast === 'function' && opts.source === 'auto') window.setToast('레키 자가 점검: 이상 ' + rep.counts.total + '건을 조용히 기록했어요.'); } catch (e1) {}
    return rep;
  }

  /* ── 자동 감지 (화면·탭 전환 때 조용히 · 디바운스) ─────────────────────── */
  var autoT = 0;
  var autoLogged = {};
  function sigOf(rep) {
    return rep.screen.id + '|' + rep.items.map(function (i) { return i.type + ':' + (i.sel || ''); }).join(',').slice(0, 220);
  }
  function scheduleAuto() {
    try { if (autoT) clearTimeout(autoT); } catch (e) {}
    autoT = setTimeout(function () {
      if (document.hidden) return;
      var run = function () {
        try {
          var rep = scan();
          if (rep.ok) return;
          var s = sigOf(rep);
          var now = Date.now();
          if (autoLogged[s] && now - autoLogged[s] < 15 * 60 * 1000) return;
          autoLogged[s] = now;
          var q = pushQueue(rep, 'auto');
          logReport(rep, { source: 'auto' });
        } catch (e) {}
      };
      try { if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 1200 }); else run(); } catch (e0) { run(); }
    }, 1300);
  }
  var lastScreenKey = '';
  setInterval(function () {
    try {
      var sc = activeScreen();
      var key = sc.id + '|' + (location.hash || '') + '|' + String(document.body.className || '').slice(0, 70);
      if (key !== lastScreenKey) { lastScreenKey = key; scheduleAuto(); }
    } catch (e) {}
  }, 1500);
  window.addEventListener('popstate', scheduleAuto);
  window.addEventListener('hashchange', scheduleAuto);
  window.addEventListener('resize', scheduleAuto, { passive: true });

  /* 바깥에 내주는 손잡이 */
  window.rkInspector = {
    v: '791',
    ver: VER,
    scan: scan,
    runReport: runReport,
    logReport: logReport,
    logComplaint: logComplaint,
    summaryText: summaryText,
    queue: function () { return readList(LS_Q); },
    complaints: function () { return readList(LS_C); },
    errors: function () { return ERR.slice(); },
    activeScreen: activeScreen,
    hideCard: hideCard,
    paintCard: paintCard,
    lastReport: function () { return lastReport; },
    _clearQueue: function () { writeList(LS_Q, []); },
    _clearErrors: function () { ERR.length = 0; }
  };
})();
