/*! rk-v942g-318.js — 318번: 레키톡방 «꾹 눌러 이미지로 저장» + 특이사항·중요 안내 실선 강조 + 말/글 «이거 저장해 줘» (로컬 전용 · 푸시·배포 없음)
   ───────────────────────────────────────────────────────────────────────────────
   · ① 레키 톡방(#bubbles .tr-msg.ai > .tr-bub) · 작업중 대화방(#rk871Bubbles .rk871-row.ai .rk871-bub)의
        모든 AI 답글 말풍선에 «꾹 누르기(롱프레스 450ms)·우클릭(PC)·⋯(PC)» → 작은 액션 바
        [🖼️ 이미지로 저장] · [📋 복사] · 안내 1줄 «기기 갤러리(다운로드) + 앱 보관함에 저장되며, 기기 변경·캐시 삭제 시 보관함이 초기화될 수 있어요.»
   · ② Canvas 2D 직접 렌더링(외부 API·CDN·html2canvas 0원) — 2x 해상도 선명한 PNG · 긴 글 자동 높이(1자도 안 잘림)
        제목(크게·굵게) + 한 문맥씩 끊어진 본문(제목·소제목·불릿·주의 패널) + «렉카연대 24시» 머리글 + 일시 바닥글
        강조색 3색만 — 파랑(금액·소제목) · 주황/빨강(주의·필수) · 초록(완료·승인) · 주간(밝은 배경·진한 글씨)/야간(어두운 배경·밝은 글씨) 자동
   · ③ 동시 저장 — 겉: a.download 로 기기 갤러리(다운로드) PNG + PNG 속 iTXt «Description» 에 원본 글자(검색용)
        속: 자체 보관함(IndexedDB rk101_vault · 서류 · event 레키톡)에 PNG Blob + 압축 썸네일 + 원본 글자 + localStorage 색인(rk318_saved_cards_v1)
   · ④ 특이사항·중요 안내(주의·필수·동의·요금표·경고 등 키워드) 말풍선에 정적인 얇은 실선(1.5px) 테두리 한 겹
        (움직이는 불빛·파장 0) + 작은 힌트 «꾹 눌러 이미지 저장» 1줄 — 주간 rgba(37,99,235,.35) · 야간 rgba(125,211,252,.55)
   · ④-b 말풍선 «안쪽» 핵심·주의 박스 — ⚠️ 주의: / ⚠️ 필수: / 핵심: / 중요: 로 시작하는 줄을 말풍선당 최대 2개까지만
        연한 안쪽 박스로 감싼다(주간 살구 #fff4e5 + 진한 주황갈색 왼쪽 3px 바 · 핵심은 연한 하늘 + 파란 바 · 야간 어두운 호박/남색).
        글자는 1개도 안 바꾸고 텍스트 노드 경계만 나눠 감싼다(textContent 그대로 → 복사·PNG iTXt 원문 1글자 일치). 3번째부터는 일반 글씨.
   · ⑤ 말·글 자연어 «이거 저장해 줘 · 이미지로 저장 · 이거 저장 · 방금 거 저장 · 이 글 마음에 들어»
        → 유료 AI 호출 0 · 즉시 직전 레키 답글을 PNG 로 저장(다운로드 + 보관함 + 원본 글자) + 1줄 확인 답글
        «방금 답글을 이미지로 저장했어요! 기기 변경·캐시 삭제 시 보관함이 초기화될 수 있어요.»
   · 도우미: window.rk318SaveBubbleAsImage(el, opts) — 사용자가 향후 태그한 말풍선도 같은 길로 저장
   검증 API: window.__rkV942g = { ver, state(), save, build, mark, unmark, isImportant, extractText, matchSaveCommand,
             openBar, closeBar, scan, searchSaved, savedIndex, clearIndex, lastAiBubble, fontsReady }
   ─────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rkV942g && window.__rkV942g.ver === '942g') return;
  var V = '942g';
  var LP_MS = 450;
  var SAVE_KEY = 'rk318_saved_cards_v1';
  var INDEX_MAX = 60, INDEX_CHARS = 300000, TEXT_MAX = 20000;
  var W_LOG = 720, PADX = 44, CONTENT_W = W_LOG - PADX * 2;
  var FONT = '"RK Pretendard","Pretendard","Noto Sans KR","Noto Sans CJK KR","Malgun Gothic","Apple SD Gothic Neo",system-ui,sans-serif';
  var NOTICE = '기기 갤러리(다운로드) + 앱 보관함에 저장되며, 기기 변경·캐시 삭제 시 보관함이 초기화될 수 있어요.';
  var CMD_REPLY = '방금 답글을 이미지로 저장했어요! 기기 변경·캐시 삭제 시 보관함이 초기화될 수 있어요.';
  var CMD_NONE = '아직 저장할 레키 답글이 없어요. 답글이 나온 뒤에 다시 말해 주세요.';
  var CMD_FAIL = '이미지를 저장하지 못했어요. 잠시 뒤 다시 말해 주세요.';
  var HINT_TXT = '꾹 눌러 이미지 저장';
  var DAY_NAMES = ['일', '월', '화', '수', '목', '금', '토'];

  /* 강조색 — 주간/야간 딱 2가지 (317번) · 강조 3색만: 파랑(금액·소제목) · 주황(주의·필수) · 초록(완료·승인) */
  var PAL = {
    day: {
      bgA: '#ffffff', bgB: '#eaf3ff', topA: '#2563eb', topB: '#38bdf8',
      ink: '#0b2d4d', inkSoft: '#456585', muted: '#8aa0b8',
      accent: '#2563eb', accent2: '#0ea5e9', chipBg: '#e8f2ff', chipInk: '#1d4ed8',
      line: '#d6e6f6', caution: '#c2410c', cautionBg: '#fff3e8', cautionBar: '#fb923c',
      ok: '#15803d', logoInk: '#ffffff'
    },
    night: {
      bgA: '#0b1626', bgB: '#122740', topA: '#38bdf8', topB: '#2563eb',
      ink: '#eef6ff', inkSoft: '#b9cbe0', muted: '#8198b4',
      accent: '#7dd3fc', accent2: '#38bdf8', chipBg: '#12314c', chipInk: '#bae6fd',
      line: 'rgba(148,197,255,.20)', caution: '#fdba74', cautionBg: '#3a2412', cautionBar: '#fb923c',
      ok: '#86efac', logoInk: '#ffffff'
    }
  };

  var S = {
    init: false, hookedTalk: false, hooked871: false, hookedAdd: false, hasRk940: false,
    marks: 0, saves: 0, fails: 0, lpOpens: 0, cmds: 0, errors: [],
    bar: null, barBub: null, barWhy: '', barAt: 0,
    lastSave: null, lastCmd: null, lastRender: null, lastErr: '',
    toastT: 0, lp: null, lastFire: 0
  };

  function now() { return Date.now(); }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function logErr(t, e) { var m = t + ':' + String((e && e.message) || e).slice(0, 120); S.lastErr = m; S.errors.push(m); if (S.errors.length > 12) S.errors.shift(); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ═══════════════════════════════════════════════════════════════════════
     테마 — 현재 화면 테마(data-rk846-theme) 자동 반영 (night → 야간 카드)
     ═══════════════════════════════════════════════════════════════════════ */
  function curTheme() {
    try { return document.documentElement.getAttribute('data-rk846-theme') === 'night' ? 'night' : 'day'; } catch (e) { return 'day'; }
  }

  /* ═══════════════════════════════════════════════════════════════════════
     말풍선 판별 · 원본 글자 추출
     ═══════════════════════════════════════════════════════════════════════ */
  function isAiBubble(b) {
    if (!b || b.nodeType !== 1) return false;
    try {
      if (b.classList.contains('rk871-bub')) {
        var r = b.closest('.rk871-row');
        return !!(r && r.classList.contains('ai') && !r.classList.contains('rk928-typing'));
      }
      var row = b.closest('.tr-msg');
      if (!row) return false;
      if (row.classList.contains('rk850-promo')) return false;   /* 홍보 말풍 선(«미래를 보다…»)은 답글이 아니다 */
      return row.classList.contains('ai') && !row.classList.contains('pending') && !row.classList.contains('sys');
    } catch (e) { return false; }
  }
  function resolveBubble(el) {
    if (!el) return null;
    if (el.nodeType !== 1) return null;
    var b = el;
    if (b.classList.contains('tr-msg') || b.classList.contains('rk871-row')) b = b.querySelector('.tr-bub, .rk871-bub');
    else if (!b.classList.contains('tr-bub') && !b.classList.contains('rk871-bub')) b = b.closest ? b.closest('.tr-bub, .rk871-bub') : null;
    if (!b) return null;
    if (!b.classList.contains('tr-bub') && !b.classList.contains('rk871-bub')) return null;
    return b;
  }
  /* 말풍선 속 «원본 글자» — 우리 UI(힌트·⋯)와 앱 버튼(고장부위·바로가기·파장 등)를 뺀 순수 답글 글자만 */
  function extractText(b) {
    if (!b) return '';
    var clone;
    try { clone = b.cloneNode(true); } catch (e) { return String(b.textContent || '').trim(); }
    var rm = qa('[data-rk318-ui], .tr-bub-eq, .tr-faultcam, .tr-cam-again, .tr-cam-folderline, .rk-sc-card, .rk-yt-blocked-note, .rk871-quote, .rk871-time, .rk318-hint, .rk318-kebab, button, .tr-dots', clone);
    for (var i = 0; i < rm.length; i++) { try { rm[i].parentNode.removeChild(rm[i]); } catch (e0) {} }
    var t = String(clone.textContent || '');
    t = t.replace(/\u00a0/g, ' ').replace(/\r\n?/g, '\n');
    t = t.split('\n').map(function (l) { return l.replace(/[ \t]+$/g, ''); }).join('\n');
    t = t.replace(/^\s*\n+/, '').replace(/\n+\s*$/, '').replace(/\n{3,}/g, '\n\n');
    return t.trim();
  }

  /* 특이사항·중요 안내 판별 (주의·필수·동의·요금표·경고 등) */
  var IMPORTANT_RE = /(특이\s*사항|주의|경고|필수|동의서|동의\s*(?:를|가|하면|필요|필수|받)|표준\s*요금표|요금표|견적\s*(?:안내|서|금액|요청|내역)|반드시|위험|중요\s*(?:안내|사항|공지)|긴급|안전\s*(?:수칙|확인|선|핀)|출동\s*(?:안내|접수))/;
  function isImportant(text) {
    var t = String(text || '').replace(/\s+/g, ' ').trim();
    if (t.length < 12) return false;
    return IMPORTANT_RE.test(t);
  }

  /* ═══════════════════════════════════════════════════════════════════════
     ④ 실선 테두리 강조 + «꾹 눌러 이미지 저장» 힌트 + PC ⋯ 버튼
     ═══════════════════════════════════════════════════════════════════════ */
  var ICO_TOUCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11.5V5.8a1.9 1.9 0 0 1 3.8 0v5.1"/><path d="M12.8 10.9V9.4a1.8 1.8 0 0 1 3.6 0v2.2"/><path d="M16.4 11.6a1.8 1.8 0 0 1 3.6 0v3.7c0 3.4-2.2 5.7-5.6 5.7h-1.6c-2.1 0-3.5-.8-4.8-2.5L5 14.6a1.8 1.8 0 0 1 2.7-2.3L9 13.6"/></svg>';
  function ensureKebab(b) {
    if (!b || b.classList.contains('rk871-bub')) return;
    if (b.querySelector(':scope > .rk318-kebab')) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'rk318-kebab'; btn.setAttribute('data-rk318-ui', '1');
    btn.setAttribute('aria-label', '답글 메뉴 — 이미지로 저장'); btn.setAttribute('title', '이미지로 저장');
    btn.textContent = '⋯';
    b.appendChild(btn);
  }
  function markEmph(b, force) {
    if (!b) return false;
    if (b.classList.contains('rk318-emph')) return false;
    if (!force && !isImportant(extractText(b))) return false;
    b.classList.add('rk318-emph');
    b.setAttribute('data-rk318-kind', 'notice');
    if (!b.querySelector(':scope > .rk318-hint, :scope > .rk871-bub-hint')) {
      var hint = document.createElement('div');
      hint.className = 'rk318-hint'; hint.setAttribute('data-rk318-ui', '1'); hint.setAttribute('aria-hidden', 'true');
      hint.innerHTML = ICO_TOUCH + '<span>' + HINT_TXT + '</span>';
      b.appendChild(hint);
    }
    S.marks++;
    return true;
  }
  function unmarkEmph(b) {
    if (!b) return false;
    b.classList.remove('rk318-emph'); b.removeAttribute('data-rk318-kind');
    var h = qa(':scope > .rk318-hint', b); for (var i = 0; i < h.length; i++) { try { h[i].parentNode.removeChild(h[i]); } catch (e) {} }
    return true;
  }

  /* ── ④-b 말풍선 안쪽 «핵심·주의·필수» 연한 박스 (말풍선당 최대 2개) ────────────
     · ⚠️ 주의: / ⚠️ 필수: → rk318-key-warn (살구) · 핵심: / 중요: → rk318-key-info (하늘)
     · 글자는 1개도 안 바꾼다 — 텍스트 노드를 «앞 글자 / 박스 / 뒤 글자» 로 나눠 감싸기만 하므로
       textContent·extractText·복사·PNG iTXt 원문이 글자 하나까지 그대로다.
     · 줄 앞뒤 «줄바꿈(\n)» 글자까지 박스 안에 넣고 CSS(white-space:normal)가 양끝 줄바꿈을 지운다 → 빈 줄 0 */
  var KEY_MAX = 2;
  var KEY_WARN_RE = /^(?:⚠\uFE0F?\s*)?(?:주의|필수)\s*[:：]\s*\S/;
  var KEY_INFO_RE = /^(?:⚠\uFE0F?\s*)?(?:핵심|중요)\s*[:：]\s*\S/;
  function keyKindOf(line) {
    var t = String(line || '').replace(/^[\s\u00a0]+/, '');
    if (KEY_WARN_RE.test(t)) return 'warn';
    if (KEY_INFO_RE.test(t)) return 'info';
    return '';
  }
  function isUiNode(el) {
    if (!el || el.nodeType !== 1) return true;
    var c = (typeof el.className === 'string') ? el.className : '';
    if (el.getAttribute && el.getAttribute('data-rk318-ui') === '1') return true;
    if (el.tagName === 'BUTTON') return true;
    if (/(^|\s)(tr-bub-eq|tr-dots|rk318-hint|rk318-kebab|tr-faultcam|tr-cam-again|tr-cam-folderline|rk-sc-card|rk-yt-blocked-note|rk871-quote|rk871-time|rk912-mm|rk-partner-card-main)(\s|$)/.test(c)) return true;
    return false;
  }
  function collectTextNodes(el, out) {
    if (!el) return;
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) out.push(n);
      else if (n.nodeType === 1 && !isUiNode(n)) collectTextNodes(n, out);
    }
  }
  function keyHost(b) {
    /* 본문 글자 상자: 첫 직계 <span>(파장·힌트·⋯ 제외) · 없으면 말풍선 자신(작업중 대화방 rk871) */
    for (var k = b.firstChild; k; k = k.nextSibling) {
      if (k.nodeType === 1 && k.tagName === 'SPAN' && !isUiNode(k)) {
        var has = false;
        for (var c = k.firstChild; c; c = c.nextSibling) {
          if (c.nodeType === 3 && c.nodeValue) { has = true; break; }
          if (c.nodeType === 1 && !isUiNode(c)) { has = true; break; }
        }
        if (has) return k;
      }
    }
    return b;
  }
  function wrapKeyBoxes(b) {
    if (!b || !b.nodeType || b.getAttribute('data-rk318-keys') === '1') return 0;
    b.setAttribute('data-rk318-keys', '1');
    var host = keyHost(b);
    var tns = []; collectTextNodes(host, tns);
    var boxes = 0;
    for (var ti = 0; ti < tns.length && boxes < KEY_MAX; ti++) {
      var tn = tns[ti];
      var s = String(tn.nodeValue || '');
      if (!s || (s.indexOf(':') < 0 && s.indexOf('：') < 0)) continue;
      var lines = [], p = 0;
      while (true) { var nl = s.indexOf('\n', p); if (nl < 0) { lines.push([p, s.length]); break; } lines.push([p, nl]); p = nl + 1; }
      var hits = [];
      for (var li = 0; li < lines.length && (boxes + hits.length) < KEY_MAX; li++) {
        var ls = lines[li][0], le = lines[li][1];
        var kind = keyKindOf(s.slice(ls, le));
        if (!kind) continue;
        if (li === 0 && ti > 0) continue;      /* 앞 텍스트 노드에서 이어진 줄은 건드리지 않는다 */
        hits.push([ls, le, kind]);
      }
      if (!hits.length) continue;
      var frag = document.createDocumentFragment();
      var cur = 0;
      for (var h = 0; h < hits.length; h++) {
        var hs = hits[h][0], he = hits[h][1], hk = hits[h][2];
        var es = hs, ee = he;
        if (es > 0 && s.charAt(es - 1) === '\n') es -= 1;
        if (ee < s.length && s.charAt(ee) === '\n') ee += 1;
        if (es < cur) es = cur;                 /* 앞 박스가 이미 가져간 줄바꿈은 겹치지 않게 */
        if (ee < es) ee = es;
        if (es > cur) frag.appendChild(document.createTextNode(s.slice(cur, es)));
        var box = document.createElement('span');
        box.className = 'rk318-key rk318-key-' + hk;
        box.setAttribute('data-rk318-key', hk);
        box.textContent = s.slice(es, ee);
        frag.appendChild(box);
        cur = ee; boxes++;
      }
      if (cur < s.length) frag.appendChild(document.createTextNode(s.slice(cur)));
      var par = tn.parentNode;
      if (par) { par.insertBefore(frag, tn); par.removeChild(tn); }
    }
    return boxes;
  }
  function unwrapKeyBoxes(b) {
    if (!b) return 0;
    var ks = qa('.rk318-key', b);
    for (var i = 0; i < ks.length; i++) {
      try { ks[i].parentNode.replaceChild(document.createTextNode(ks[i].textContent || ''), ks[i]); } catch (e) {}
    }
    try { if (b.normalize) b.normalize(); } catch (e1) {}
    b.removeAttribute('data-rk318-keys');
    return ks.length;
  }
  function undecorate(b) {
    if (!b) return false;
    try { unwrapKeyBoxes(b); } catch (eK) {}
    b.classList.remove('rk318-tap', 'rk318-emph'); b.removeAttribute('data-rk318-kind'); b.removeAttribute('data-rk318-done');
    var rm = qa(':scope > .rk318-kebab, :scope > .rk318-hint', b);
    for (var i = 0; i < rm.length; i++) { try { rm[i].parentNode.removeChild(rm[i]); } catch (e) {} }
    return true;
  }
  function decorate(b) {
    if (!b || b.nodeType !== 1) return false;
    if (b.getAttribute('data-rk318-done') === '1') return false;
    if (!isAiBubble(b)) return false;
    if (b.classList.contains('tr-bub-photo')) return false;
    var txt = extractText(b);
    if (!txt) return false;
    b.setAttribute('data-rk318-done', '1');
    b.classList.add('rk318-tap');
    ensureKebab(b);
    if (isImportant(txt)) markEmph(b, true);
    try { wrapKeyBoxes(b); } catch (eKb) { logErr('keys', eKb); }
    try { scSoon('decor'); } catch (eScD) {}
    return true;
  }
  function scan() {
    try {
      installObserver();
      var list = qa('#bubbles .tr-msg.ai > .tr-bub');
      for (var i = 0; i < list.length; i++) decorate(list[i]);
      var r871 = qa('#rk871Bubbles .rk871-row.ai .rk871-bub');
      for (var j = 0; j < r871.length; j++) decorate(r871[j]);
    } catch (e) { logErr('scan', e); }
    return S.marks;
  }
  function lastAiBubble() {
    try {
      var r871 = (window.__rk871 && typeof window.__rk871.state === 'function') ? window.__rk871.state() : null;
      if (r871 && r871.open) {
        var rows = qa('#rk871Bubbles .rk871-row.ai');
        for (var i = rows.length - 1; i >= 0; i--) {
          if (rows[i].classList.contains('rk928-typing')) continue;
          var b8 = rows[i].querySelector('.rk871-bub');
          if (b8 && extractText(b8)) return b8;
        }
      }
    } catch (e0) {}
    var all = qa('#bubbles .tr-msg.ai');
    for (var j = all.length - 1; j >= 0; j--) {
      var row = all[j];
      if (row.classList.contains('pending') || row.classList.contains('rk850-promo')) continue;
      if (row.getAttribute('data-rk318-cmd') === '1') continue;
      var b = row.querySelector('.tr-bub'); if (!b) continue;
      if (b.classList.contains('tr-bub-photo')) continue;
      if (extractText(b)) return b;
    }
    return null;
  }

  /* ═══════════════════════════════════════════════════════════════════════
     폰트 준비 (canvas 에서 굵기 900/700/600/500 이 실제로 그려지게)
     ═══════════════════════════════════════════════════════════════════════ */
  function fontsReady() {
    try {
      if (document.fonts && document.fonts.load) {
        var jobs = [];
        [['900', '렉카연대'], ['700', '렉카연대'], ['600', '렉카연대'], ['500', '렉카연대']].forEach(function (p) {
          jobs.push(document.fonts.load(p[0] + ' 30px "RK Pretendard"', p[1]));
        });
        return Promise.all(jobs).then(function () { return true; }, function () { return false; });
      }
    } catch (e0) {}
    return Promise.resolve(false);
  }

  /* ═══════════════════════════════════════════════════════════════════════
     Canvas 2D 렌더러 (2x · 긴 글 자동 높이 · 주간/야간 · 강조 3색)
     ═══════════════════════════════════════════════════════════════════════ */
  function fnt(w, px) { return w + ' ' + px + 'px ' + FONT; }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r); ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h); ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r); ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }
  function fmtStamp(ts) {
    var d = new Date(ts || now());
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate()) + ' (' + DAY_NAMES[d.getDay()] + ') ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function fmtFileTs(ts) {
    var d = new Date(ts || now());
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes());
  }

  function cleanTitle(s) {
    return String(s == null ? '' : s)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F]/gu, ' ')
      .replace(/^[\s\-•·▶■●◆★◇□>]+/g, '').replace(/\s+/g, ' ').trim();
  }
  function titleLike(s) {
    if (!s) return false;
    if (s.length > 32) return false;
    if (/[.?!…]$/.test(s)) return false;
    if (/(요|다|까|죠|함|음|네요|습니다|입니다|드려요|드릴게요|해요)$/.test(s)) return false;
    if (/\d[\d,]*\s*(?:원|만\s?원)/.test(s)) return false;
    return true;
  }
  function isHeadingLine(t) {
    if (!t) return false;
    if (/^[■▶◆●★◇□▶︎]/.test(t)) return true;
    if (t.length <= 26 && /[:：]$/.test(t)) return true;
    if (/^[①②③④⑤⑥⑦⑧⑨⑩]/.test(t) && t.length <= 30) return true;
    if (/^(특이\s*사항|주의\s*사항|안내\s*사항|유의\s*사항|참고\s*사항|표준\s*요금표|요금표|견적\s*안내|요금\s*안내|접수\s*안내|출동\s*안내)$/.test(t.replace(/\s+/g, ' ').trim())) return true;
    if (/^[\[【][^\]】]{1,24}[\]】]$/.test(t)) return true;
    return false;
  }
  var WARN_RE = /(⚠️|⚠|주의|경고|필수|위험|긴급|반드시|중요)/;
  function isWarnLine(t) { return WARN_RE.test(t || ''); }

  function parseReply(text, forceTitle) {
    var raw = String(text || '').replace(/\u00a0/g, ' ').replace(/\r\n?/g, '\n').replace(/^\s*\n+/, '').replace(/\n+\s*$/, '');
    var lines = raw.split('\n').map(function (l) { return l.replace(/[ \t]+$/g, ''); });
    var title = '', start = 0, firstIdx = -1;
    for (var i = 0; i < lines.length; i++) { if (lines[i].trim()) { firstIdx = i; break; } }
    if (forceTitle) { title = cleanTitle(forceTitle); start = 0; }
    else if (firstIdx >= 0) {
      var l0 = cleanTitle(lines[firstIdx]);
      var br = l0.match(/^[\[【「(]\s*([^\]】」)]{2,26})\s*[\]】」)]\s*$/);
      if (br) { title = br[1]; start = firstIdx + 1; }
      else if (titleLike(l0)) { title = l0.replace(/[:：]$/, ''); start = firstIdx + 1; }
      else { title = '레키 답글'; }
    } else { title = '레키 답글'; }
    if (title.length > 46) title = title.slice(0, 45) + '…';
    var blocks = [];
    for (var k = start; k < lines.length; k++) {
      var t = lines[k].trim();
      if (!t) { if (blocks.length && blocks[blocks.length - 1].type !== 'gap') blocks.push({ type: 'gap' }); continue; }
      if (isWarnLine(t) && t.length >= 4) { blocks.push({ type: 'warn', text: t }); continue; }
      if (isHeadingLine(t)) { blocks.push({ type: 'heading', text: t.replace(/^[■▶◆●★◇□▶︎]\s*/, '') }); continue; }
      var bm = t.match(/^([-•·*※])\s+(.*)$/);
      if (bm) { blocks.push({ type: 'bullet', text: bm[2] }); continue; }
      var nm = t.match(/^(\d{1,2})[.)]\s+(.*)$/);
      if (nm) { blocks.push({ type: 'num', num: nm[1] + '.', text: nm[2] }); continue; }
      blocks.push({ type: 'text', text: t });
    }
    while (blocks.length && blocks[blocks.length - 1].type === 'gap') blocks.pop();
    return { title: title, blocks: blocks };
  }

  /* 글자 단위 줄바꿈(한글은 단어 경계 + 너무 길면 글자 경계) */
  function wrapPlain(ctx, weight, size, text, maxW) {
    ctx.font = fnt(weight, size);
    var out = [], words = String(text || '').split(/\s+/).filter(function (w) { return w.length; });
    if (!words.length) return [''];
    var cur = '';
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      var cand = cur ? (cur + ' ' + w) : w;
      if (ctx.measureText(cand).width <= maxW) { cur = cand; continue; }
      if (cur) { out.push(cur); cur = w; } else { cur = w; }
      while (ctx.measureText(cur).width > maxW && cur.length > 1) {
        var n = cur.length;
        while (n > 1 && ctx.measureText(cur.slice(0, n)).width > maxW) n--;
        out.push(cur.slice(0, n)); cur = cur.slice(n);
      }
    }
    if (cur) out.push(cur);
    return out.length ? out : [''];
  }

  /* 강조 토큰(금액=파랑 · 주의=주황 · 완료=초록)을 색 입혀가며 줄바꿈 — 완료/승인/정상은 낱말 경계에서만(«완료되면» 오염 0) */
  var TOK_RE = /(\d[\d,]*(?:\.\d+)?\s?(?:만\s?원|만원|원))|(⚠️|⚠|주의|경고|필수|위험|긴급|반드시)|((?:^|\s)(?:완료|승인|정상)(?=$|[\s.,!?)\]~]))/g;
  function segsFor(line, pal, forceColor) {
    if (forceColor) return [{ t: line, c: forceColor.c, w: forceColor.w || '800' }];
    var out = [], last = 0, m;
    TOK_RE.lastIndex = 0;
    while ((m = TOK_RE.exec(line))) {
      if (m.index > last) out.push({ t: line.slice(last, m.index), c: pal.ink, w: '600' });
      if (m[1]) out.push({ t: m[0], c: pal.accent, w: '900' });
      else if (m[2]) out.push({ t: m[0], c: pal.caution, w: '900' });
      else out.push({ t: m[0], c: pal.ok, w: '900' });
      last = m.index + m[0].length;
    }
    if (last < line.length) out.push({ t: line.slice(last), c: pal.ink, w: '600' });
    if (!out.length) out.push({ t: line, c: pal.ink, w: '600' });
    return out;
  }
  function wrapSegs(ctx, segs, size, maxW) {
    var tokens = [];
    segs.forEach(function (sg) {
      var parts = String(sg.t || '').split(/(\s+)/);
      for (var i = 0; i < parts.length; i++) {
        if (!parts[i]) continue;
        tokens.push({ t: parts[i], c: sg.c, w: sg.w, sp: /^\s+$/.test(parts[i]) });
      }
    });
    var rows = [], row = [], x = 0;
    function mw(tok) { ctx.font = fnt(tok.w, size); return ctx.measureText(tok.t).width; }
    function pushRow() {
      while (row.length && row[row.length - 1].sp) row.pop();
      if (row.length) rows.push(row);
      row = []; x = 0;
    }
    for (var k = 0; k < tokens.length; k++) {
      var tk = tokens[k];
      if (tk.sp) {
        if (!row.length) continue;
        var sw = mw(tk);
        if (x + sw > maxW) { pushRow(); continue; }
        tk.wd = sw; row.push(tk); x += sw; continue;
      }
      var wd = mw(tk);
      if (x + wd > maxW && row.length) pushRow();
      if (wd > maxW) {
        var s = tk.t;
        while (s.length) {
          ctx.font = fnt(tk.w, size);
          var n = s.length;
          while (n > 1 && ctx.measureText(s.slice(0, n)).width > (maxW - x)) n--;
          var part = s.slice(0, n);
          var pw = ctx.measureText(part).width;
          row.push({ t: part, c: tk.c, w: tk.w, wd: pw }); x += pw; s = s.slice(n);
          if (s.length) pushRow();
        }
        continue;
      }
      tk.wd = wd; row.push(tk); x += wd;
    }
    pushRow();
    return rows.length ? rows : [[{ t: '', c: '', w: '600', wd: 0 }]];
  }

  function layoutCard(ctx, parsed, pal, ts, draw, H) {
    var st = { y: 0, rows: 0, maxRowW: 0, clipped: 0 };
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    /* 배경 */
    if (draw) {
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, pal.bgA); g.addColorStop(1, pal.bgB);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W_LOG, H);
      var g2 = ctx.createLinearGradient(0, 0, W_LOG, 0);
      g2.addColorStop(0, pal.topA); g2.addColorStop(1, pal.topB);
      ctx.fillStyle = g2; ctx.fillRect(0, 0, W_LOG, 10);
    }

    /* 머리글 — «렉카연대 24시» + 레키 답글 알약 */
    if (draw) {
      var lx = PADX, ly = 34, ls = 48;
      var lg = ctx.createLinearGradient(lx, ly, lx + ls, ly + ls);
      lg.addColorStop(0, pal.accent); lg.addColorStop(1, pal.accent2);
      rr(ctx, lx, ly, ls, ls, 13); ctx.fillStyle = lg; ctx.fill();
      ctx.font = fnt('900', 23); ctx.fillStyle = pal.logoInk; ctx.textAlign = 'center';
      ctx.fillText('24', lx + ls / 2, ly + ls / 2 + 1);
      ctx.textAlign = 'left';
      ctx.font = fnt('900', 29); ctx.fillStyle = pal.ink;
      ctx.fillText('렉카연대 24시', lx + ls + 14, ly + ls / 2 + 1);
      /* 오른쪽 알약 */
      ctx.font = fnt('800', 18);
      var lab = '레키 답글', lw = ctx.measureText(lab).width + 30, ph = 36;
      var px = W_LOG - PADX - lw, py = ly + (ls - ph) / 2;
      rr(ctx, px, py, lw, ph, 18); ctx.fillStyle = pal.chipBg; ctx.fill();
      ctx.fillStyle = pal.chipInk; ctx.textAlign = 'center';
      ctx.fillText(lab, px + lw / 2, py + ph / 2 + 1);
      ctx.textAlign = 'left';
    }
    var y = 96;
    if (draw) { ctx.fillStyle = pal.line; ctx.fillRect(PADX, y, W_LOG - PADX * 2, 1.5); }
    y += 34;

    /* 제목 — 크게·굵게 */
    var T_SIZE = 44, T_LH = 58;
    var tlines = wrapPlain(ctx, '900', T_SIZE, parsed.title || '레키 답글', CONTENT_W);
    if (draw) {
      ctx.font = fnt('900', T_SIZE); ctx.fillStyle = pal.ink;
      for (var ti = 0; ti < tlines.length; ti++) ctx.fillText(tlines[ti], PADX, y + T_LH / 2 + ti * T_LH);
    }
    st.rows += tlines.length;
    y += tlines.length * T_LH;
    y += 10;
    if (draw) { rr(ctx, PADX, y, 64, 7, 3.5); ctx.fillStyle = pal.accent; ctx.fill(); }
    y += 7 + 24;

    /* 본문 */
    var B_SIZE = 27, B_LH = 43, H_SIZE = 30, H_LH = 44, W_SIZE = 26, W_LH = 40, F_SIZE = 19;
    var blocks = parsed.blocks || [];
    for (var i = 0; i < blocks.length; i++) {
      var blk = blocks[i];
      if (blk.type === 'gap') { y += 16; continue; }
      if (blk.type === 'heading') {
        if (y > 130 && i > 0) y += 12;
        var hls = wrapPlain(ctx, '900', H_SIZE, blk.text, CONTENT_W - 22);
        if (draw) {
          rr(ctx, PADX, y + 5, 7, H_LH - 10, 3.5); ctx.fillStyle = pal.accent; ctx.fill();
          ctx.font = fnt('900', H_SIZE); ctx.fillStyle = pal.accent;
          for (var hi = 0; hi < hls.length; hi++) {
            ctx.fillText(hls[hi], PADX + 20, y + H_LH / 2 + hi * H_LH);
            st.maxRowW = Math.max(st.maxRowW, ctx.measureText(hls[hi]).width + 20);
          }
        }
        st.rows += hls.length; y += hls.length * H_LH + 8;
        continue;
      }
      if (blk.type === 'warn') {
        var wsegs = segsFor(blk.text, pal, { c: pal.caution, w: '800' });
        var wrows = wrapSegs(ctx, wsegs, W_SIZE, CONTENT_W - 48);
        var wH = wrows.length * W_LH + 26;
        if (draw) {
          rr(ctx, PADX, y, CONTENT_W, wH, 14); ctx.fillStyle = pal.cautionBg; ctx.fill();
          ctx.save(); rr(ctx, PADX, y, CONTENT_W, wH, 14); ctx.clip();
          ctx.fillStyle = pal.cautionBar; ctx.fillRect(PADX, y, 6, wH); ctx.restore();
          for (var wr = 0; wr < wrows.length; wr++) {
            var wx = PADX + 24;
            for (var wt = 0; wt < wrows[wr].length; wt++) {
              var wkn = wrows[wr][wt];
              ctx.font = fnt(wkn.w, W_SIZE); ctx.fillStyle = wkn.c;
              ctx.fillText(wkn.t, wx, y + 13 + W_LH / 2 + wr * W_LH + 1); wx += wkn.wd;
            }
            st.maxRowW = Math.max(st.maxRowW, wx - PADX);
          }
        }
        st.rows += wrows.length; y += wH + 12;
        continue;
      }
      if (blk.type === 'bullet' || blk.type === 'num') {
        var indent = blk.type === 'num' ? 44 : 32;
        var bsegs = segsFor(blk.text, pal);
        var brows = wrapSegs(ctx, bsegs, B_SIZE, CONTENT_W - indent);
        if (draw) {
          if (blk.type === 'bullet') { ctx.beginPath(); ctx.arc(PADX + 9, y + B_LH / 2, 4.5, 0, Math.PI * 2); ctx.fillStyle = pal.accent; ctx.fill(); }
          else { ctx.font = fnt('900', B_SIZE); ctx.fillStyle = pal.accent; ctx.fillText(blk.num, PADX, y + B_LH / 2 + 1); }
          for (var br2 = 0; br2 < brows.length; br2++) {
            var bx = PADX + indent;
            for (var bt = 0; bt < brows[br2].length; bt++) {
              var bkn = brows[br2][bt];
              ctx.font = fnt(bkn.w, B_SIZE); ctx.fillStyle = bkn.c;
              ctx.fillText(bkn.t, bx, y + B_LH / 2 + br2 * B_LH + 1); bx += bkn.wd;
            }
            st.maxRowW = Math.max(st.maxRowW, bx - PADX);
          }
        }
        st.rows += brows.length; y += brows.length * B_LH + 6;
        continue;
      }
      /* 일반 문단 */
      var segs = segsFor(blk.text, pal);
      var rows = wrapSegs(ctx, segs, B_SIZE, CONTENT_W);
      if (draw) {
        for (var r2 = 0; r2 < rows.length; r2++) {
          var x2 = PADX;
          for (var t2 = 0; t2 < rows[r2].length; t2++) {
            var kn = rows[r2][t2];
            ctx.font = fnt(kn.w, B_SIZE); ctx.fillStyle = kn.c;
            ctx.fillText(kn.t, x2, y + B_LH / 2 + r2 * B_LH + 1); x2 += kn.wd;
          }
          st.maxRowW = Math.max(st.maxRowW, x2 - PADX);
        }
      }
      st.rows += rows.length; y += rows.length * B_LH + 6;
    }
    if (!blocks.length) y += 8;

    /* 바닥글 — «렉카연대 24시 · 레키» + 일시 */
    y += 14;
    if (draw) { ctx.fillStyle = pal.line; ctx.fillRect(PADX, y, W_LOG - PADX * 2, 1.5); }
    y += 24;
    if (draw) {
      ctx.font = fnt('800', F_SIZE); ctx.fillStyle = pal.inkSoft;
      ctx.fillText('렉카연대 24시 · 레키', PADX, y + 10);
      ctx.font = fnt('700', F_SIZE); ctx.fillStyle = pal.muted; ctx.textAlign = 'right';
      ctx.fillText(fmtStamp(ts), W_LOG - PADX, y + 10);
      ctx.textAlign = 'left';
    }
    y += 26 + 36;

    st.y = y;
    return st;
  }

  function buildCard(text, opts) {
    opts = opts || {};
    var theme = opts.theme === 'night' ? 'night' : 'day';
    var pal = PAL[theme];
    var ts = opts.ts || now();
    var parsed = parseReply(text, opts.title);
    var mcv = document.createElement('canvas'); mcv.width = W_LOG; mcv.height = 8;
    var mctx = mcv.getContext('2d');
    var dry = layoutCard(mctx, parsed, pal, ts, false, 0);
    var H = Math.max(240, Math.ceil(dry.y));
    var scale = 2;
    if (H * 2 > 14000) scale = Math.max(1, Math.floor((14000 / H) * 10) / 10);
    var cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(W_LOG * scale));
    cv.height = Math.max(1, Math.round(H * scale));
    var ctx = cv.getContext('2d');
    ctx.scale(scale, scale);
    var st = layoutCard(ctx, parsed, pal, ts, true, H);
    var clipped = st.rows !== dry.rows || Math.abs(st.y - dry.y) > 0.5 ? 1 : 0;
    var out = {
      canvas: cv, w: cv.width, h: cv.height, scale: scale, logicalW: W_LOG, logicalH: H,
      theme: theme, title: parsed.title, ts: ts, blocks: parsed.blocks.length,
      rows: st.rows, maxRowW: Math.round(st.maxRowW), contentW: CONTENT_W, clipped: !!clipped
    };
    S.lastRender = { title: out.title, theme: theme, w: out.w, h: out.h, scale: scale, rows: out.rows, maxRowW: out.maxRowW, contentW: CONTENT_W, clipped: out.clipped, blocks: out.blocks };
    return out;
  }

  /* ═══════════════════════════════════════════════════════════════════════
     PNG 속에 원본 글자 심기 (iTXt · 검색용 «속=원본 글자»)
     ═══════════════════════════════════════════════════════════════════════ */
  var CRC_T = null;
  function crc32(buf, off, len) {
    if (!CRC_T) {
      CRC_T = new Uint32Array(256);
      for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); CRC_T[n] = c >>> 0; }
    }
    var crc = 0xFFFFFFFF;
    for (var i = off; i < off + len; i++) crc = CRC_T[(crc ^ buf[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function utf8(s) {
    try { return new TextEncoder().encode(String(s)); } catch (e) {
      var t = unescape(encodeURIComponent(String(s))), b = new Uint8Array(t.length);
      for (var i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b;
    }
  }
  function pngChunk(type, data) {
    var out = new Uint8Array(12 + data.length), dv = new DataView(out.buffer);
    dv.setUint32(0, data.length);
    for (var i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
    out.set(data, 8);
    dv.setUint32(8 + data.length, crc32(out, 4, 4 + data.length));
    return out;
  }
  function itxtChunk(key, text) {
    var k = utf8(key), t = utf8(text);
    var d = new Uint8Array(k.length + 5 + t.length);
    d.set(k, 0); d[k.length] = 0;      /* keyword + null */
    d[k.length + 1] = 0;                /* compression flag */
    d[k.length + 2] = 0;                /* compression method */
    /* language tag "" + null → d[k.length+3] = 0 ; translated keyword "" + null → d[k.length+4] = 0 */
    d.set(t, k.length + 5);
    return pngChunk('iTXt', d);
  }
  function embedPngText(blob, text, title, ts) {
    return new Promise(function (res) {
      try {
        if (!blob || !blob.arrayBuffer) { res(null); return; }
        blob.arrayBuffer().then(function (ab) {
          var src = new Uint8Array(ab);
          if (src.length < 40 || src[0] !== 0x89 || src[1] !== 0x50) { res(null); return; }
          var parts = [src.slice(0, 33)];   /* 서명 8 + IHDR 25 */
          parts.push(itxtChunk('Title', String(title || '레키 답글')));
          parts.push(itxtChunk('Description', String(text || '').slice(0, TEXT_MAX)));
          parts.push(itxtChunk('Software', '렉카연대 24시 · 레키톡 318'));
          parts.push(itxtChunk('Creation Time', new Date(ts || now()).toISOString()));
          parts.push(src.slice(33));
          var total = 0; for (var i = 0; i < parts.length; i++) total += parts[i].length;
          var out = new Uint8Array(total), o = 0;
          for (var j = 0; j < parts.length; j++) { out.set(parts[j], o); o += parts[j].length; }
          res(new Blob([out], { type: 'image/png' }));
        }, function () { res(null); });
      } catch (e) { logErr('pngtext', e); res(null); }
    });
  }
  function readPngText(ab) {
    try {
      var b = new Uint8Array(ab), dv = new DataView(ab), o = 8, out = {};
      while (o + 8 <= b.length) {
        var len = dv.getUint32(o), type = String.fromCharCode(b[o + 4], b[o + 5], b[o + 6], b[o + 7]);
        if (type === 'iTXt') {
          var d = b.subarray(o + 8, o + 8 + len), z = d.indexOf(0);
          var key = new TextDecoder().decode(d.subarray(0, z));
          var cf = d[z + 1];
          var p = z + 3; var l0 = d.indexOf(0, p); p = l0 + 1; var l1 = d.indexOf(0, p); p = l1 + 1;
          if (cf === 0) out[key] = new TextDecoder().decode(d.subarray(p));
        }
        o += 12 + len;
        if (type === 'IEND') break;
      }
      return out;
    } catch (e) { return null; }
  }

  /* ═══════════════════════════════════════════════════════════════════════
     저장 — 다운로드 + 자체 보관함(IndexedDB) + localStorage 색인
     ═══════════════════════════════════════════════════════════════════════ */
  function makeThumb(canvas) {
    try {
      var tw = 420, th = Math.max(1, Math.round(tw * canvas.height / canvas.width));
      var c2 = document.createElement('canvas'); c2.width = tw; c2.height = th;
      var x = c2.getContext('2d'); x.fillStyle = '#ffffff'; x.fillRect(0, 0, tw, th);
      x.drawImage(canvas, 0, 0, tw, th);
      return c2.toDataURL('image/jpeg', 0.72);
    } catch (e) { return ''; }
  }
  function safeFile(name) {
    return String(name || '').replace(/[\\/:*?"<>|\n\r\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28) || '레키답글';
  }
  function downloadBlob(blob, fname) {
    try {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = fname; a.rel = 'noopener'; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { a.remove(); } catch (e0) {} try { URL.revokeObjectURL(url); } catch (e1) {} }, 4000);
      return true;
    } catch (e) { logErr('download', e); return false; }
  }
  function readIndex() {
    try { var a = JSON.parse(localStorage.getItem(SAVE_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function storeIndex(rec, vaultOk) {
    try {
      var arr = readIndex();
      arr.unshift({ id: rec.id, name: rec.name, text: String(rec.text || '').slice(0, 4000), ts: rec.ts, theme: rec.theme, w: rec.w, h: rec.h, bytes: rec.bytes, vault: !!vaultOk, vaultId: (vaultOk && vaultOk.id) || '', src: rec.src });
      var out = [], total = 0;
      for (var i = 0; i < arr.length; i++) {
        var c = JSON.stringify(arr[i]).length;
        if (out.length >= INDEX_MAX || total + c > INDEX_CHARS) break;
        out.push(arr[i]); total += c;
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify(out));
      return out.length;
    } catch (e) { logErr('index', e); return -1; }
  }
  function saveToVault(rec, png) {
    return new Promise(function (res) {
      try {
        var api = window.__rk101;
        if (api && typeof api.addTalkCard === 'function') {
          api.addTalkCard({
            name: rec.name, blob: png, ts: rec.ts, thumb: rec.thumb, w: rec.w, h: rec.h,
            text: rec.text, theme: rec.theme, note: '레키톡 답글 이미지 · ' + fmtStamp(rec.ts)
          }).then(function (r) { res(r || null); }, function () { res(null); });
        } else { res(null); }
      } catch (e) { logErr('vault', e); res(null); }
    });
  }
  function saveBubbleAsImage(el, opts) {
    opts = opts || {};
    return new Promise(function (resolve) {
      var b = resolveBubble(el);
      if (!b) { S.fails++; resolve({ ok: false, reason: 'no-bubble' }); return; }
      var text = opts.text != null ? String(opts.text) : extractText(b);
      if (!text) { S.fails++; resolve({ ok: false, reason: 'no-text' }); return; }
      fontsReady().then(function () {
        var theme = opts.theme === 'night' || opts.theme === 'day' ? opts.theme : curTheme();
        var ts = opts.ts || now();
        var built;
        try { built = buildCard(text, { theme: theme, ts: ts, title: opts.title }); } catch (eB) { logErr('build', eB); S.fails++; resolve({ ok: false, reason: 'build' }); return; }
        var finish = function (blob) {
          if (!blob) { S.fails++; resolve({ ok: false, reason: 'toblob' }); return; }
          var title = built.title || '레키 답글';
          var fname = '레키톡_' + fmtFileTs(ts) + '_' + safeFile(title) + '.png';
          embedPngText(blob, text, title, ts).then(function (pngBlob) {
            var png = pngBlob || blob;
            var dl = false;
            if (opts.download !== false) dl = downloadBlob(png, fname);
            var rec = {
              id: 'c' + ts.toString(36) + Math.floor(Math.random() * 1e4).toString(36), name: title, text: text.slice(0, TEXT_MAX),
              ts: ts, theme: theme, w: built.w, h: built.h, bytes: png.size, thumb: makeThumb(built.canvas), src: opts.source || 'longpress'
            };
            saveToVault(rec, png).then(function (vrec) {
              var n = storeIndex(rec, vrec);
              S.saves++;
              var out = {
                ok: true, id: rec.id, title: title, filename: fname, theme: theme, w: built.w, h: built.h, scale: built.scale,
                bytes: png.size, pngBytes: blob.size, textLen: text.length, download: dl, vault: !!vrec, vaultId: (vrec && vrec.id) || '',
                indexLen: n, rows: built.rows, clipped: built.clipped, ts: ts, src: rec.src
              };
              S.lastSave = out;
              if (opts.toast !== false) {
                if (dl && vrec) toast('이미지로 저장했어요 · 기기 갤러리(다운로드) + 앱 보관함');
                else if (dl) toast('이미지로 내려받았어요 · 보관함에는 저장하지 못했어요');
                else toast('앱 보관함에 저장했어요 · 기기 다운로드는 막혀 있어요');
              }
              resolve(out);
            });
          });
        };
        try {
          if (built.canvas.toBlob) built.canvas.toBlob(finish, 'image/png');
          else finish(null);
        } catch (eTb) { logErr('toblob', eTb); S.fails++; resolve({ ok: false, reason: 'toblob' }); }
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     작은 액션 바 (롱프레스 · 우클릭 · ⋯) + 토스트
     ═══════════════════════════════════════════════════════════════════════ */
  function ensureDom() {
    if (!id('rk318Bar')) {
      var bar = document.createElement('div');
      bar.id = 'rk318Bar'; bar.className = 'rk318-bar'; bar.hidden = true; bar.setAttribute('role', 'dialog');
      bar.setAttribute('aria-label', '레키 답글 이미지로 저장');
      bar.innerHTML =
        '<div class="rk318-bar-btns">' +
          '<button type="button" class="rk318-btn rk318-btn-main" id="rk318SaveBtn"><span class="rk318-ic" aria-hidden="true">🖼️</span><span>이미지로 저장</span></button>' +
          '<button type="button" class="rk318-btn" id="rk318CopyBtn" aria-label="답글 글자 복사">📋 복사</button>' +
          '<button type="button" class="rk318-btn rk318-btn-x" id="rk318CloseBtn" aria-label="닫기">✕</button>' +
        '</div>' +
        '<p class="rk318-note" id="rk318Note">' + NOTICE + '</p>';
      document.body.appendChild(bar);
      bar.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('#rk318SaveBtn')) { e.preventDefault(); e.stopPropagation(); onBarSave(); return; }
        if (t.closest('#rk318CopyBtn')) { e.preventDefault(); e.stopPropagation(); onBarCopy(); return; }
        if (t.closest('#rk318CloseBtn')) { e.preventDefault(); e.stopPropagation(); closeBar('x'); return; }
      });
    }
    if (!id('rk318Toast')) {
      var t = document.createElement('div');
      t.id = 'rk318Toast'; t.className = 'rk318-toast'; t.hidden = true; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
  }
  function toast(msg, ms) {
    ensureDom();
    var t = id('rk318Toast'); if (!t) return false;
    t.textContent = String(msg || '');
    t.hidden = false; t.classList.add('is-on');
    clearTimeout(S.toastT);
    S.toastT = setTimeout(function () { try { t.classList.remove('is-on'); } catch (e) {} setTimeout(function () { try { if (!t.classList.contains('is-on')) t.hidden = true; } catch (e1) {} }, 220); }, ms || 3200);
    return true;
  }
  function positionBar(b) {
    var bar = id('rk318Bar'); if (!bar || !b) return null;
    try {
      var r = b.getBoundingClientRect(), vw = window.innerWidth, vh = window.innerHeight;
      var bw = bar.offsetWidth || 320, bh = bar.offsetHeight || 96;
      var left = Math.max(8, Math.min(vw - bw - 8, r.left));
      var top = r.top - bh - 10;
      if (top < 8) top = Math.min(vh - bh - 8, r.bottom + 10);
      if (top < 8) top = 8;
      bar.style.left = Math.round(left) + 'px';
      bar.style.top = Math.round(top) + 'px';
      return { left: Math.round(left), top: Math.round(top), w: bw, h: bh };
    } catch (e) { return null; }
  }
  function openBar(b, why) {
    b = resolveBubble(b); if (!b) return false;
    ensureDom();
    var bar = id('rk318Bar'); if (!bar) return false;
    if (S.bar && S.barBub === b && !bar.hidden) { closeBar('toggle'); return true; }
    S.barBub = b; S.barWhy = why || 'longpress'; S.barAt = now();
    try { S.barScroll = (id('bubbles') || {}).scrollTop || 0; } catch (eBs) { S.barScroll = 0; }
    bar.hidden = false; bar.classList.remove('is-in');
    positionBar(b);
    requestAnimationFrame(function () { try { positionBar(b); bar.classList.add('is-in'); } catch (e) {} });
    S.bar = { open: true, why: S.barWhy, at: S.barAt };
    if (why === 'longpress') S.lpOpens++;
    setTimeout(function () { if (S.bar && S.bar.open) document.addEventListener('pointerdown', onOutsideDown, true); }, 30);
    return true;
  }
  function closeBar(why) {
    var bar = id('rk318Bar');
    if (bar && !bar.hidden) { bar.hidden = true; bar.classList.remove('is-in'); }
    if (S.bar) S.lastClose = { why: why || 'call', at: now() };
    S.barBub = null; S.bar = null;
    document.removeEventListener('pointerdown', onOutsideDown, true);
    return true;
  }
  function onOutsideDown(e) {
    var t = e.target;
    if (t && t.closest && t.closest('#rk318Bar')) return;
    closeBar('outside:' + ((t && (t.className || t.tagName)) || '').toString().slice(0, 30));
  }
  function copyText(t) {
    t = String(t || '');
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).catch(function () {}); return true; } } catch (e0) {}
    try {
      var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'; document.body.appendChild(ta);
      ta.select(); document.execCommand('copy'); ta.remove(); return true;
    } catch (e1) { return false; }
  }
  function onBarCopy() {
    var b = S.barBub; if (!b) return;
    var t = extractText(b);
    if (!t) return;
    copyText(t);
    closeBar('copy');
    toast('답글 글자를 복사했어요');
  }
  function onBarSave() {
    var b = S.barBub; var why = S.barWhy;
    if (!b) return;
    closeBar('save');
    saveBubbleAsImage(b, { source: why }).then(function (r) {
      if (!(r && r.ok)) toast('이미지를 저장하지 못했어요. 잠시 뒤 다시 시도해 주세요.');
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     롱프레스(450ms) · 우클릭 · ⋯ 위임
     ═══════════════════════════════════════════════════════════════════════ */
  function cancelLp() {
    var lp = S.lp;
    if (lp && lp.timer) { clearTimeout(lp.timer); lp.timer = 0; }
    S.lp = null;
    document.removeEventListener('pointermove', onLpMove, true);
    document.removeEventListener('pointerup', onLpUp, true);
    document.removeEventListener('pointercancel', onLpUp, true);
  }
  function onLpMove(e) {
    var lp = S.lp; if (!lp) return;
    if (Math.abs(e.clientX - lp.x) > 9 || Math.abs(e.clientY - lp.y) > 9) cancelLp();
  }
  function onLpUp(e) {
    var lp = S.lp; if (!lp) return;
    cancelLp();
  }
  function onPointerDown(e) {
    try {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk318Bar, .rk318-kebab, [data-rk318-ui], button, a, input, textarea, select')) return;
      var b = t.closest('.tr-bub'); if (!b) return;        /* 작업중 대화방(.rk871-bub)은 자체 롱프레스 메뉴의 «이미지 저장» 을 쓴다 */
      if (!isAiBubble(b) || b.classList.contains('tr-bub-photo')) return;
      /* 영구 규칙 ⑬ — 톡방 «꾹 누르기» 는 기존 말풍선 빠른 메뉴(#rk940Acts)에 이미지 저장을 통합했다(중복 0).
         그 메뉴가 없는 환경에서만 우리가 직접 롱프레스를 받는다. */
      if (S.hasRk940) return;
      cancelLp();
      var lp = { id: e.pointerId, x: e.clientX, y: e.clientY, bub: b, timer: 0, fired: false };
      S.lp = lp;
      lp.timer = setTimeout(function () {
        if (S.lp !== lp) return;
        lp.timer = 0; lp.fired = true; S.lastFire = now();
        try { if (navigator.vibrate) navigator.vibrate(12); } catch (eV) {}
        openBar(lp.bub, 'longpress');
      }, LP_MS);
      document.addEventListener('pointermove', onLpMove, true);
      document.addEventListener('pointerup', onLpUp, true);
      document.addEventListener('pointercancel', onLpUp, true);
    } catch (e0) { logErr('pd', e0); }
  }
  function installGesture() {
    document.addEventListener('pointerdown', onPointerDown, true);
    document.addEventListener('contextmenu', function (e) {
      try {
        var t = e.target; if (!t || !t.closest) return;
        if (t.closest('#rk318Bar, .rk318-kebab, [data-rk318-ui]')) return;
        var b = t.closest('.tr-bub, .rk871-bub'); if (!b) return;
        if (!isAiBubble(b) || b.classList.contains('tr-bub-photo')) return;
        e.preventDefault(); e.stopPropagation();
        openBar(b, 'contextmenu');
      } catch (e0) {}
    }, true);
    document.addEventListener('click', function (e) {
      try {
        var t = e.target; if (!t || !t.closest) return;
        var kb = t.closest('.rk318-kebab');
        if (kb) { e.preventDefault(); e.stopPropagation(); openBar(kb.parentNode, 'kebab'); return; }
        if (S.lastFire && (now() - S.lastFire) < 700 && !t.closest('#rk318Bar')) { e.preventDefault(); e.stopPropagation(); }
      } catch (e0) {}
    }, true);
    document.addEventListener('keydown', function (e) { if ((e.key === 'Escape' || e.keyCode === 27) && S.bar && S.bar.open) { closeBar('esc'); } }, true);
    window.addEventListener('resize', function () { if (S.bar && S.bar.open && S.barBub) positionBar(S.barBub); });
    var bub = id('bubbles');
    if (bub) bub.addEventListener('scroll', function () {
      /* 목록이 움직이면 액션 바가 말풍선을 따라간다 — 말풍선이 화면 밖으로 나가면 닫는다
         (앱이 시간·날짜 라벨을 늦게 붙이며 생기는 작은 자동 스크롤에 바가 닫히지 않게) */
      if (!(S.bar && S.bar.open && S.barBub)) return;
      var r = S.barBub.getBoundingClientRect(), br = bub.getBoundingClientRect();
      if (r.bottom < br.top + 4 || r.top > br.bottom - 4) { closeBar('scroll-out'); return; }
      positionBar(S.barBub);
    }, { passive: true });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     ⑤ 말·글 «이거 저장해 줘» — 유료 AI 호출 0 · 즉시 직전 답글 저장
     ═══════════════════════════════════════════════════════════════════════ */
  function normCmd(text) {
    return String(text == null ? '' : text)
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\uFE0F]/gu, ' ')
      .replace(/["'“”‘’.,!?~…·:;()\[\]{}<>「」『』]/g, ' ')
      .replace(/\s+/g, '').trim();
  }
  function matchSaveCommand(text) {
    var s = normCmd(text);
    if (!s || s.length > 34) return false;
    if (/(요금표|견적|출동|접수|전화|문자|카메라|찍|유튜브|열어|틀어|검색|날씨|배경|노래|계산)/.test(s)) return false;
    if (/저장|보관|캡처|다운/.test(s)) {
      if (/^(이거|이글|이것|이답글|이답변|이메시지|이답장|그거|그글|방금거|방금글|방금답글|방금답변|방금내용|위에거|위글|위답글|아까거|마지막답글)/.test(s)) return true;
      if (/^(저장해줘|저장해|저장해주세요|저장해줘요|저장좀|저장|저장해놔|이미지로저장해줘|이미지로저장|이미지저장|사진으로저장|그림으로저장|png로저장|png으로저장|캡처해줘|캡처해|화면캡처해줘|화면캡처)$/.test(s)) return true;
      if (/(이미지로|사진으로|그림으로|png로|png으로|이미지|사진)(로)?(저장|보관)/.test(s) && s.length <= 20) return true;
      if (/(이거|이글|이것|방금거|방금글|방금답글|이답글|이답변|그거|위글|아까|마지막)/.test(s) && s.length <= 24) return true;
      if (/(답변|답글|레키|메시지|말)(을|좀|도)?(저장|보관)/.test(s) && s.length <= 20) return true;
    }
    if (/마음에들어|맘에들어|마음에드네|마음에들어요|맘에드네/.test(s) && s.length <= 18) return true;
    return false;
  }
  function handleSaveCommand(text, opts) {
    S.cmds++;
    var b = lastAiBubble();
    S.lastCmd = { text: String(text || ''), at: now(), found: !!b, via: (opts && opts.via) || '' };
    try { window.__talk.addBubble('user', String(text || '').trim()); } catch (e0) {}
    if (!b) {
      try { var rn = window.__talk.addBubble('ai', CMD_NONE); if (rn && rn.setAttribute) rn.setAttribute('data-rk318-cmd', '1'); } catch (e1) {}
      try { window.__talk.speak(CMD_NONE, { onDone: function () { try { window.__talk.finishTurn(); } catch (e2) {} } }); } catch (e3) {}
      return Promise.resolve({ ok: false, reason: 'no-reply' });
    }
    return saveBubbleAsImage(b, { source: 'text-cmd', toast: false }).then(function (r) {
      var msg = (r && r.ok) ? CMD_REPLY : CMD_FAIL;
      S.lastCmd.ok = !!(r && r.ok); S.lastCmd.id = (r && r.id) || '';
      try { var rr = window.__talk.addBubble('ai', msg); if (rr && rr.setAttribute) rr.setAttribute('data-rk318-cmd', '1'); } catch (e4) {}
      try { window.__talk.speak(msg, { onDone: function () { try { window.__talk.finishTurn(); } catch (e5) {} } }); } catch (e6) {}
      return r;
    }, function () { return { ok: false, reason: 'reject' }; });
  }
  function installTalkHook() {
    if (S.hookedTalk) return true;
    var tk = window.__talk;
    if (!tk || typeof tk.handleUserText !== 'function') return false;
    if (tk.handleUserText.__rk318Wrapped) { S.hookedTalk = true; return true; }
    var orig = tk.handleUserText;
    var wrapped = function (text, opts) {
      try {
        if (matchSaveCommand(text)) { try { handleSaveCommand(text, opts); } catch (eC) { logErr('cmd', eC); } return; }
      } catch (e0) {}
      return orig.apply(this, arguments);
    };
    wrapped.__rk318Wrapped = true; wrapped.__rk318Orig = orig;
    try { tk.handleUserText = wrapped; } catch (eW) { return false; }
    S.hookedTalk = true;
    return true;
  }
  function installAddHook() {
    if (S.hookedAdd) return true;
    var tk = window.__talk;
    if (!tk || typeof tk.addBubble !== 'function') return false;
    if (tk.addBubble.__rk318Wrapped) { S.hookedAdd = true; return true; }
    var orig = tk.addBubble;
    var wrapped = function (who, text, opts) {
      var row = orig.apply(this, arguments);
      try {
        if (row && row.querySelector) {
          var b = row.querySelector('.tr-bub');
          if (b && who === 'ai') { decorate(b); }
        }
        try { scSoon('add'); } catch (eS1) {}
      } catch (e0) {}
      return row;
    };
    wrapped.__rk318Wrapped = true;
    try { tk.addBubble = wrapped; } catch (e1) { return false; }
    S.hookedAdd = true;
    return true;
  }
  /* 작업중 대화방(#rk871) — «이거 저장해 줘» 글 명령을 보내면 직전 답글을 저장하고 확인 답글을 남긴다 */
  function handle871Command(text) {
    S.cmds++;
    var b = lastAiBubble();
    S.lastCmd = { text: String(text || ''), at: now(), found: !!b, via: 'rk871' };
    var box = id('rk871Bubbles');
    if (box) {
      var ur = document.createElement('div'); ur.className = 'rk871-row user'; ur.setAttribute('data-role', 'user'); ur.setAttribute('data-text', String(text || ''));
      ur.innerHTML = '<div class="rk871-bwrap"><div class="rk871-line"><div class="rk871-bub">' + esc(String(text || '')) + '</div></div></div>';
      box.appendChild(ur);
    }
    var add = function (msg) {
      if (!box) return;
      var r = document.createElement('div'); r.className = 'rk871-row ai'; r.setAttribute('data-role', 'ai'); r.setAttribute('data-rk318-cmd', '1'); r.setAttribute('data-text', msg);
      r.innerHTML = '<div class="rk871-bwrap"><div class="rk871-line"><div class="rk871-bub">' + esc(msg) + '</div></div></div>';
      box.appendChild(r); try { box.scrollTop = box.scrollHeight; } catch (e0) {}
    };
    if (!b) { add(CMD_NONE); return Promise.resolve({ ok: false, reason: 'no-reply' }); }
    return saveBubbleAsImage(b, { source: 'text-cmd-871', toast: false }).then(function (r) { add(r && r.ok ? CMD_REPLY : CMD_FAIL); return r; });
  }
  function install871Hook() {
    if (S.hooked871) return true;
    var r = window.__rk871;
    if (!r || typeof r.sendMessage !== 'function') return false;
    if (r.sendMessage.__rk318Wrapped) { S.hooked871 = true; return true; }
    var orig = r.sendMessage;
    var wrapped = function (text, opts) {
      try {
        if (matchSaveCommand(text)) { try { handle871Command(text); } catch (eC) { logErr('cmd871', eC); } return null; }
      } catch (e0) {}
      return orig.apply(this, arguments);
    };
    wrapped.__rk318Wrapped = true; wrapped.__rk318Orig = orig;
    try { r.sendMessage = wrapped; } catch (e1) { return false; }
    /* 작업중 대화방은 열 때마다 DOM(#rk871Bubbles)을 새로 만든다 — 열기 직후 관찰자·강조 다시 붙임 */
    try {
      if (typeof r.open === 'function' && !r.open.__rk318Wrapped) {
        var oopen = r.open;
        var wopen = function () {
          var x = oopen.apply(this, arguments);
          setTimeout(function () { scan(); }, 260); setTimeout(function () { scan(); }, 1100);
          return x;
        };
        wopen.__rk318Wrapped = true; r.open = wopen;
      }
    } catch (e2) {}
    S.hooked871 = true;
    return true;
  }

  /* ═══════════════════════════════════════════════════════════════════════
     관찰자 · 초기화
     ═══════════════════════════════════════════════════════════════════════ */
  function attachObs(el, re, key) {
    if (!el || !window.MutationObserver || el[key]) return false;
    var pend = 0;
    var mo = new MutationObserver(function (muts) {
      if (pend) return;
      pend = 1;
      requestAnimationFrame(function () {
        pend = 0;
        for (var i = 0; i < muts.length; i++) {
          var added = muts[i].addedNodes || [];
          for (var j = 0; j < added.length; j++) {
            var n = added[j];
            if (!n || n.nodeType !== 1) continue;
              var cn = (typeof n.className === 'string') ? n.className : '';
            if (re.test(cn)) { decorate(n.querySelector('.tr-bub, .rk871-bub')); continue; }
            if (n.querySelectorAll) {
              var ls = n.querySelectorAll('.tr-msg.ai > .tr-bub, .rk871-row.ai .rk871-bub');
              for (var k = 0; k < ls.length; k++) decorate(ls[k]);
            }
          }
        }
      });
    });
    mo.observe(el, { childList: true, subtree: true });
    el[key] = mo;
    return true;
  }
  function installObserver() {
    try { attachObs(id('bubbles'), /tr-msg/, '__rk318Obs'); } catch (e) { logErr('obs', e); }
    try { attachObs(id('rk871Bubbles'), /rk871-row/, '__rk318Obs'); } catch (e2) { logErr('obs871', e2); }
    /* 홍보 말풍선(.rk850-promo)은 뒤늦게 그 클래스가 붙는다 — 붙는 순간 우리 UI(힌트·⋯)를 걷어낸다 */
    try {
      var bub = id('bubbles');
      if (bub && window.MutationObserver && !bub.__rk318AttrObs) {
        var mo2 = new MutationObserver(function (muts) {
          for (var i = 0; i < muts.length; i++) {
            var t = muts[i].target;
            if (!t || t.nodeType !== 1 || !t.classList) continue;
            if (t.classList.contains('rk850-promo')) { var b = t.querySelector('.tr-bub'); if (b) undecorate(b); }
          }
        });
        mo2.observe(bub, { attributes: true, attributeFilter: ['class'], subtree: true });
        bub.__rk318AttrObs = mo2;
      }
    } catch (e3) {}
  }
  function boot() {
    try { eqBoot(); } catch (eEq0) { logErr('eqBoot', eEq0); }
    S.hasRk940 = !!(window.__rk940 && typeof window.__rk940.acts === 'function' && typeof window.__rk940.doAct === 'function');
    if (S.init) { scan(); installTalkHook(); installAddHook(); install871Hook(); return true; }
    S.init = true;
    try { document.documentElement.classList.add('rk318-on'); document.documentElement.setAttribute('data-rk318', '1'); } catch (e0) {}
    ensureDom();
    installGesture();
    installTalkHook(); installAddHook(); install871Hook();
    installObserver();
    scan();
    setTimeout(function () { scan(); installTalkHook(); installAddHook(); install871Hook(); }, 800);
    setTimeout(function () { scan(); }, 2500);
    try { setInterval(function () { try { attachObs(id('rk871Bubbles'), /rk871-row/, '__rk318Obs'); } catch (eP) {} }, 1500); } catch (eI) {}
    return true;
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
  setTimeout(boot, 300);
  setTimeout(boot, 1500);


  /* ═══════════════════════════════════════════════════════════════════════
     ⑤ 321번 — ① 하단 자동 스크롤(최신 말풍선이 입력 바 위 여백 15px 두고 온전히)
              ② 입력 행 정중앙 «● LIVE + 초시계 + 가로 3줄 둥근 막대바» 이퀄라이저
                 (Web Audio AnalyserNode 실시간 0원 · 데모/미지원은 부드러운 CSS 파형)
     ═══════════════════════════════════════════════════════════════════════ */
  var EQ = { built: false, on: false, demo: false, demoAt: 0, raf: 0, iv: 0, analyser: false, sec: 0, text: '0:00',
             bands: [0, 0, 0], shownN: 0, stoppedN: 0, stopClicks: 0, err: '' };
  var SC = { atBottom: true, timer: 0, snaps: 0 };

  function eqBuild() {
    var top = document.querySelector('#inputBar .tr-bar-top');
    if (!top) return null;
    if (!id('rk321Eq')) {
      var eq = document.createElement('div');
      eq.id = 'rk321Eq'; eq.className = 'rk321-eq';
      eq.setAttribute('role', 'status'); eq.setAttribute('aria-live', 'off');
      eq.setAttribute('aria-label', '듣는 중 — 실시간 음성 파형');
      eq.innerHTML = '<span class="rk321-live"><i class="rk321-dot" aria-hidden="true"></i><b>LIVE</b></span>'
        + '<span class="rk321-time" id="rk321Time">0:00</span>'
        + '<span class="rk321-bars" id="rk321Bars" aria-hidden="true"><i class="rk321-b1"></i><i class="rk321-b2"></i><i class="rk321-b3"></i></span>';
      var wrap = id('typeWrap');
      if (wrap && wrap.parentNode === top) top.insertBefore(eq, wrap); else top.appendChild(eq);
    }
    if (!id('rk321Stop')) {
      var sb = document.createElement('button');
      sb.type = 'button'; sb.id = 'rk321Stop'; sb.className = 'rk321-stop';
      sb.setAttribute('aria-label', '듣기 정지'); sb.setAttribute('title', '듣기 정지');
      sb.textContent = '■';
      sb.addEventListener('click', function (e) {
        try { e.preventDefault(); e.stopPropagation(); } catch (e0) {}
        EQ.stopClicks++;
        eqStop('btn');
      });
      var send = id('sendBtn');
      if (send && send.parentNode === top) top.insertBefore(sb, send); else top.appendChild(sb);
    }
    EQ.built = true;
    return id('rk321Eq');
  }
  function eqPerf() { try { return (window.performance && performance.now) ? performance.now() : Date.now(); } catch (e) { return Date.now(); } }
  function eqFmt(sec) { sec = Math.max(0, Math.floor(sec || 0)); var m = Math.floor(sec / 60), s2 = sec % 60; return m + ':' + (s2 < 10 ? '0' : '') + s2; }
  function eqTalk() { try { return (window.__talk && window.__talk.state) || null; } catch (e) { return null; } }
  function eqLive() {
    if (EQ.demo) return { on: true, demo: true, sec: (now() - EQ.demoAt) / 1000 };
    var st = eqTalk();
    if (st && st.rec) {
      var p = eqPerf() - (Number(st.recStart) || 0);
      if (!(p >= 0 && p < 600000)) p = 0;
      return { on: true, demo: false, sec: p / 1000 };
    }
    return { on: false, demo: false, sec: 0 };
  }
  function eqPaint() {
    var live = eqLive();
    var h = document.documentElement;
    var has = h.getAttribute('data-rk321-eq') === '1';
    if (live.on !== EQ.on) {
      EQ.on = live.on;
      if (live.on) EQ.shownN++; else EQ.stoppedN++;
    }
    if (live.on && !has) { try { h.setAttribute('data-rk321-eq', '1'); } catch (e0) {} }
    if (!live.on && has) { try { h.removeAttribute('data-rk321-eq'); } catch (e1) {} }
    if (live.on) {
      eqBuild();
      var t = id('rk321Time');
      var txt = eqFmt(live.sec);
      EQ.sec = live.sec; EQ.text = txt;
      if (t && t.textContent !== txt) t.textContent = txt;
      if (!EQ.raf) EQ.raf = requestAnimationFrame(eqFrame);
    } else {
      var bars = id('rk321Bars');
      if (bars) bars.classList.remove('is-analyser');
      EQ.analyser = false; EQ.bands = [0, 0, 0];
    }
    return live;
  }
  function eqBandP(spec, a, b) {
    var s = 0, n = 0;
    for (var i = a; i < b && i < spec.length; i++) { s += spec[i] || 0; n++; }
    var x = n ? (s / n) / 255 : 0;
    return Math.pow(Math.max(0, Math.min(1, x)), 0.8);
  }
  function eqFrame() {
    EQ.raf = 0;
    if (!EQ.on) return;
    var bars = id('rk321Bars');
    if (!bars) { EQ.raf = requestAnimationFrame(eqFrame); return; }
    var spec = null, fresh = false;
    try {
      var at = Number(window.__rkMicSpecAt) || 0;
      spec = window.__rkMicSpec;
      fresh = !EQ.demo && !!(spec && spec.length > 64) && (now() - at) < 400;
    } catch (eF) {}
    var bis = bars.children;
    if (fresh) {
      if (!EQ.analyser) { EQ.analyser = true; bars.classList.add('is-analyser'); }
      var tg = [eqBandP(spec, 2, 12), eqBandP(spec, 12, 34), eqBandP(spec, 36, 84)];
      var mx = [1, 0.86, 0.68];
      for (var i = 0; i < 3; i++) {
        EQ.bands[i] = EQ.bands[i] + (tg[i] - EQ.bands[i]) * 0.35;
        var v = Math.max(0.14, Math.min(1, 0.14 + EQ.bands[i] * 1.02)) * mx[i];
        if (bis[i]) bis[i].style.transform = 'scaleX(' + v.toFixed(3) + ')';
      }
    } else if (EQ.analyser) {
      EQ.analyser = false; bars.classList.remove('is-analyser');
      for (var j = 0; j < bis.length; j++) bis[j].style.transform = '';
      EQ.bands = [0, 0, 0];
    }
    EQ.raf = requestAnimationFrame(eqFrame);
  }
  function eqStop(why) {
    if (EQ.demo) { EQ.demo = false; eqPaint(); return true; }
    try {
      var st = eqTalk();
      if (st && st.rec && window.__talk && typeof window.__talk.stopRec === 'function') window.__talk.stopRec('tap');
    } catch (e0) { logErr('eqStop', e0); }
    eqPaint();
    return true;
  }
  function eqShowDemo(on, startSec) {
    on = !!on;
    EQ.demo = on;
    if (on) {
      startSec = Number(startSec); if (!(startSec >= 0)) startSec = 0;
      EQ.demoAt = now() - startSec * 1000;
    }
    eqPaint();
    return eqState();
  }
  function eqState() {
    var eq = id('rk321Eq'), t = id('rk321Time'), bars = id('rk321Bars'), stop = id('rk321Stop'), send = id('sendBtn');
    var R = function (el) { if (!el) return null; var r = el.getBoundingClientRect(); return { l: +r.left.toFixed(1), t: +r.top.toFixed(1), r: +r.right.toFixed(1), b: +r.bottom.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; };
    var bi = [];
    if (bars) for (var i = 0; i < bars.children.length; i++) {
      var b = bars.children[i], c = getComputedStyle(b);
      bi.push({ bg: c.backgroundColor, tf: c.transform, w: +b.getBoundingClientRect().width.toFixed(1), h: +b.getBoundingClientRect().height.toFixed(1), anim: c.animationName });
    }
    return {
      on: EQ.on, demo: EQ.demo, analyser: EQ.analyser, attr: document.documentElement.getAttribute('data-rk321-eq'),
      sec: +EQ.sec.toFixed(2), text: t ? t.textContent : '', shownN: EQ.shownN, stoppedN: EQ.stoppedN, stopClicks: EQ.stopClicks,
      eq: R(eq), eqDisplay: eq ? getComputedStyle(eq).display : '', time: R(t), bars: bi, barsClass: bars ? bars.className : '',
      stop: R(stop), stopDisplay: stop ? getComputedStyle(stop).display : '', send: R(send), sendDisplay: send ? getComputedStyle(send).display : '',
      err: EQ.err
    };
  }
  function installEqGuards() {
    if (document.__rk321Guard) return;
    document.__rk321Guard = true;
    document.addEventListener('click', function (e) {
      if (!EQ.demo) return;
      try { if (e.target && e.target.closest && e.target.closest('#sendBtn')) { e.preventDefault(); e.stopPropagation(); } } catch (e0) {}
    }, true);
    document.addEventListener('submit', function (e) {
      if (EQ.demo) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} }
    }, true);
  }
  function eqBoot() {
    eqBuild();
    installEqGuards();
    scWireUp();
    try { orbBind(); orbDockTick(); } catch (eOb) {}
    if (!EQ.iv) EQ.iv = setInterval(function () { try { eqPaint(); scWireUp(); orbDockTick(); } catch (e) { EQ.err = String((e && e.message) || e); } }, 110);
    eqPaint();
  }

  /* ── 321번 ① — 하단 자동 스크롤 보장 ──────────────────────────────────────
     · 새 말풍선 추가(addBubble) · 꾸밈(힌트·안쪽 박스) · 글씨체 로딩으로 높이가 늘어도
       «바닥을 보고 있었으면» 맨 아래로 내려 최신 말풍선 전체(테두리+시간)를 입력 바 위 15px 여유로
     · 위로 스크롤해 옛 글을 읽는 중이면 절대 끌어내리지 않는다 */
  function scBubbles() { return id('bubbles'); }
  function scNear() { var b = scBubbles(); if (!b) return false; return (b.scrollHeight - b.clientHeight - b.scrollTop) <= 30; }
  function scSnap(force) {
    var b = scBubbles(); if (!b) return false;
    if (!force && !SC.atBottom) return false;
    try { if (b.scrollTo) b.scrollTo({ top: b.scrollHeight, behavior: 'instant' }); else b.scrollTop = b.scrollHeight; } catch (e0) { try { b.scrollTop = b.scrollHeight; } catch (e1) {} }
    SC.snaps++; SC.atBottom = true;
    return true;
  }
  function scSoon(why) {
    try {
      if (SC.timer) clearTimeout(SC.timer);
      SC.timer = setTimeout(function () { SC.timer = 0; try { scSnap(false); } catch (e) {} }, 70);
    } catch (e0) {}
  }
  function scWireUp() {
    var b = scBubbles(); if (!b) return false;
    if (!b.__rk321Scroll) {
      b.__rk321Scroll = true; SC.atBottom = true;
      b.addEventListener('scroll', function () { try { SC.atBottom = scNear(); } catch (e) {} }, { passive: true });
    }
    if (window.ResizeObserver && !b.__rk321RO) {
      try {
        b.__rk321RO = new ResizeObserver(function () { try { if (SC.atBottom) scSnap(false); } catch (e) {} });
        b.__rk321RO.observe(b);
      } catch (e1) {}
    }
    if (window.MutationObserver && !b.__rk321MO) {
      try {
        b.__rk321MO = new MutationObserver(function () { try { if (SC.atBottom || scNear()) scSoon('mut'); } catch (e) {} });
        b.__rk321MO.observe(b, { childList: true, subtree: true });
      } catch (e2) {}
    }
    return true;
  }
  function scState() {
    var b = scBubbles(), ib = id('inputBar'); if (!b) return null;
    var rows = qa('#bubbles > .tr-msg');
    var last = rows.length ? rows[rows.length - 1] : null;
    var lr = last ? last.getBoundingClientRect() : null, br = b.getBoundingClientRect(), ir = ib ? ib.getBoundingClientRect() : null;
    var lb = last ? last.querySelector('.tr-bub') : null, lbr = lb ? lb.getBoundingClientRect() : null;
    return {
      atBottom: SC.atBottom, near: scNear(), snaps: SC.snaps, scrollTop: +b.scrollTop.toFixed(1), max: b.scrollHeight - b.clientHeight,
      lastBottom: lr ? +lr.bottom.toFixed(1) : null, lastBubbleBottom: lbr ? +lbr.bottom.toFixed(1) : null,
      bubblesBottom: +br.bottom.toFixed(1), barTop: ir ? +ir.top.toFixed(1) : null,
      gap: (lr && ir) ? +(ir.top - lr.bottom).toFixed(1) : null, padB: getComputedStyle(b).paddingBottom,
      lastText: last ? String(last.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 30) : ''
    };
  }

  /* ═══════════════════════════════════════════════════════════════════════
     ⑥ 338번 — 레키 둥근 배지(#rkOrb) «최신 AI 답글 말풍선 우상단 바깥 모서리 스티커»
     · 대화방(html.rko-hometalk:not(.rk71-min))에서만 · 최신 AI 답글(진행중·홍보 말풍선 제외)
     · 46px 아담한 크기(44~48px) · 말풍선 우상단 바깥 모서리(right:-12px · top:-18px 수준)
       → 46px 중심 = (말풍선 right - 11, 말풍선 top + 5) = 모서리를 감싸고 앉는 스티커
     · 화면 오른쪽 밖으로 잘리지 않게 실측 클램프(후광·스윕 포함 0.78d) · 상단 알약 줄 아래 최소 안전선 유지
     · 말풍선이 아주 길어 우상단 모서리가 위로 스크롤돼 안 보이면 잠시 숨김(rk318-orb-away) → 글자 가림 0
     · 손으로 끌고 있는 동안(drag/spring/tween)은 간섭하지 않는다 */
  var ORBC = { size: 46, rx: 12, ty: 18, bound: false, lastKey: '', cx: 0, cy: 0, n: 0, away: false, raf: 0, pk: '', pick: null };
  function orbEl() { return id('rkOrb'); }
  function orbChatOn() {
    try {
      var h = document.documentElement;
      if (!h.classList.contains('rko-hometalk')) return false;
      if (h.classList.contains('rk71-min')) return false;
      if (h.classList.contains('rk104-on') || h.classList.contains('rk900-on')) return false;
      var el = orbEl(); if (!el) return false;
      var cs = getComputedStyle(el);
      if (cs.display === 'none') return false;
      var st = (window.__rkOrb && typeof window.__rkOrb.state === 'function') ? window.__rkOrb.state() : null;
      if (st && (st.k !== 1 || st.screenUp || st.view !== 'other')) return false;
    } catch (e) { return false; }
    return true;
  }
  function orbAnchor() {
    var rows = qa('#bubbles > .tr-msg.ai');
    for (var i = rows.length - 1; i >= 0; i--) {
      var r = rows[i];
      if (r.classList.contains('pending') || r.classList.contains('rk850-promo') || r.classList.contains('rk928-typing')) continue;
      var b = r.querySelector('.tr-bub');
      if (!b || b.classList.contains('tr-bub-photo')) continue;
      if (!extractText(b)) continue;
      var rr = b.getBoundingClientRect();
      if (rr.width < 40 || rr.height < 20) continue;
      return b;
    }
    return null;
  }
  function orbBusy() {
    try {
      var el = orbEl();
      if (el && (el.classList.contains('is-drag') || el.classList.contains('is-down'))) return true;
      var st = (window.__rkOrb && typeof window.__rkOrb.state === 'function') ? window.__rkOrb.state() : null;
      if (st && (st.drag || st.spring || st.tween)) return true;
    } catch (e) {}
    return false;
  }
  function orbTopSafe() {
    var safe = 0;
    ['rk930NewVer', 'rkV921HomeBtn', 'rk914HomeAll'].forEach(function (x) {
      var e = id(x); if (!e) return;
      var c = getComputedStyle(e);
      if (c.display === 'none' || c.visibility === 'hidden' || Number(c.opacity) < 0.05) return;
      var r = e.getBoundingClientRect();
      if (r.height > 4 && r.bottom > safe && r.top < 120) safe = r.bottom;
    });
    var cp = id('chatPane');
    if (cp) { var t = cp.getBoundingClientRect().top; if (t > safe) safe = t; }
    return safe;
  }
  function orbShowAway(on) {
    try { document.documentElement.classList.toggle('rk318-orb-away', !!on); } catch (e) {}
    ORBC.away = !!on;
    if (on) ORBC.lastKey = '';
  }
  function orbCornerOff() {
    try { var h = document.documentElement; h.classList.remove('rk318-orb-corner'); h.classList.remove('rk318-orb-away'); } catch (e) {}
    ORBC.lastKey = ''; ORBC.away = false;
  }
  function orbBind() {
    if (ORBC.bound) return;
    ORBC.bound = true;
    try {
      var b = id('bubbles');
      if (b) b.addEventListener('scroll', function () { try { if (!ORBC.raf) ORBC.raf = requestAnimationFrame(function () { ORBC.raf = 0; orbDockTick(); }); } catch (e) {} }, { passive: true });
      window.addEventListener('resize', function () { try { orbDockTick(); } catch (e) {} });
    } catch (e0) {}
  }
  function orbTextRects(scope, region) {
    var out = [];
    if (!scope) return out;
    try {
      var tw = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, null);
      var n;
      while ((n = tw.nextNode())) {
        if (!n.nodeValue || !n.nodeValue.trim()) continue;
        var pe = n.parentNode;
        if (pe && pe.nodeType === 1 && isUiNode(pe)) continue;
        var rg = document.createRange(); rg.selectNodeContents(n);
        var crs = rg.getClientRects();
        for (var j = 0; j < crs.length; j++) {
          var rr = crs[j]; if (rr.width < 1 || rr.height < 1) continue;
          if (region && (rr.right < region.l || rr.left > region.r || rr.bottom < region.t || rr.top > region.b)) continue;
          out.push({ l: rr.left, t: rr.top, r: rr.right, b: rr.bottom });
        }
      }
    } catch (e) {}
    return out;
  }
  function orbOverlapAt(cx, cy, half, rects) {
    var l = cx - half, t = cy - half, r = cx + half, b = cy + half, a = 0;
    for (var i = 0; i < rects.length; i++) {
      var q = rects[i];
      var ox = Math.min(r, q.r) - Math.max(l, q.l); if (ox <= 0) continue;
      var oy = Math.min(b, q.b) - Math.max(t, q.t); if (oy <= 0) continue;
      a += ox * oy;
    }
    return a;
  }
  /* 기본 자리(우상단 모서리)가 글자를 조금이라도 덮으면(긴 첫 줄 등) → 글자 0이 되는 가장 가까운 자리로 살짝 비킨다 */
  function orbPickOffset(b, cx, cy, half, safe) {
    try {
      var own = orbTextRects(b, { l: cx - half - 20, t: cy - half - 22, r: cx + half + 18, b: cy + half + 4 });
      if (orbOverlapAt(cx, cy, half, own) <= 0.01) return { cx: cx, cy: cy, dx: 0, dy: 0 };
      var other = [];
      try { other = orbTextRects(id('bubbles'), { l: cx - half - 20, t: cy - half - 22, r: cx + half + 18, b: cy + half + 4 }); } catch (e0) {}
      var best = null;
      for (var dy = 0; dy >= -18; dy -= 2) {
        for (var dx = 0; dx <= 14; dx += 2) {
          if (!dx && !dy) continue;
          var ncx = cx + dx, ncy = cy + dy;
          if (ncy - half < safe - 1) continue;
          if (orbOverlapAt(ncx, ncy, half, other) > 0.01) continue;
          var sc = Math.abs(dx) + Math.abs(dy);
          if (!best || sc < best.sc) best = { cx: ncx, cy: ncy, dx: dx, dy: dy, sc: sc };
        }
      }
      if (best) return best;
    } catch (e1) {}
    return { cx: cx, cy: cy, dx: 0, dy: 0 };
  }
  function orbDockTick() {
    try {
      var h = document.documentElement, el = orbEl();
      if (!ORBC.bound) orbBind();
      if (!el) return false;
      if (!orbChatOn()) { orbCornerOff(); return false; }
      var b = orbAnchor();
      if (!b) { orbCornerOff(); return false; }
      if (orbBusy()) { ORBC.lastKey = ''; return false; }
      var r = b.getBoundingClientRect();
      var vw = window.innerWidth || 412;
      var d = ORBC.size, half = d / 2;
      var env = Math.ceil(d * 0.78) + 2;          /* 구슬 + 후광·스윕(0.28d) 바깥선 + 2px */
      var cx = r.right + ORBC.rx - half;           /* right:-12px */
      var cy = r.top - ORBC.ty + half;             /* top:-18px */
      var maxCx = vw - env; if (cx > maxCx) cx = maxCx;
      if (cx < env) cx = env;
      var safe = orbTopSafe();
      if (cy < safe + half - 1) {                   /* 우상단 모서리가 위로 벗어남 → 숨김(글자 가림 0) */
        orbShowAway(true); ORBC.cx = cx; ORBC.cy = cy; return false;
      }
      /* 글자 가림 0 — 기본 모서리 자리가 글자를 덮는 경우만 살짝 비킴(버블당 1회만 계산해 캐시) */
      var pk = (b.__rk318oid || (b.__rk318oid = 'b' + Math.floor(Math.random() * 1e9))) + '|' + Math.round(r.width) + '|' + (b.textContent || '').length;
      if (ORBC.pk !== pk) {
        var off = orbPickOffset(b, cx, cy, half, safe);
        ORBC.pick = { dx: off.dx, dy: off.dy }; ORBC.pk = pk;
      }
      var px2 = cx + ((ORBC.pick && ORBC.pick.dx) || 0), py2 = cy + ((ORBC.pick && ORBC.pick.dy) || 0);
      if (py2 < safe + half - 1) { orbShowAway(true); ORBC.cx = cx; ORBC.cy = cy; return false; }
      cx = px2; cy = py2;
      orbShowAway(false);
      var key = cx.toFixed(1) + ',' + cy.toFixed(1);
      if (key !== ORBC.lastKey || !h.classList.contains('rk318-orb-corner')) {
        ORBC.lastKey = key; ORBC.cx = cx; ORBC.cy = cy; ORBC.n++;
        h.classList.add('rk318-orb-corner');
        el.style.transform = 'translate3d(' + cx.toFixed(2) + 'px,' + cy.toFixed(2) + 'px,0) translate(-50%,-50%)';
      }
      return true;
    } catch (e) { return false; }
  }
  function orbState() {
    var el = orbEl(), h = document.documentElement;
    var R = function (e) { if (!e) return null; var r = e.getBoundingClientRect(); return { l: +r.left.toFixed(1), t: +r.top.toFixed(1), r: +r.right.toFixed(1), b: +r.bottom.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; };
    var b = orbAnchor();
    var orbR = R(el), wide = null;
    if (el) {
      var kids = qa('.rk-orb__halo, .rk-orb__disc, .rk-orb__ring, .rk-orb__flare, .rk-orb__sweep, .rk-orb__stage, .rk-orb__img', el);
      var l = orbR.l, t = orbR.t, rr = orbR.r, bb = orbR.b;
      for (var i = 0; i < kids.length; i++) { var k = R(kids[i]); if (!k) continue; l = Math.min(l, k.l); t = Math.min(t, k.t); rr = Math.max(rr, k.r); bb = Math.max(bb, k.b); }
      wide = { l: +l.toFixed(1), t: +t.toFixed(1), r: +rr.toFixed(1), b: +bb.toFixed(1) };
    }
    var textOv = 0, nTextRects = 0;
    if (b && orbR) {
      var tw = document.createTreeWalker(b, NodeFilter.SHOW_TEXT, null);
      var n;
      while ((n = tw.nextNode())) {
        if (!n.nodeValue || !n.nodeValue.trim()) continue;
        var pe = n.parentNode; if (pe && pe.nodeType === 1 && isUiNode(pe)) continue;
        var rg = document.createRange(); rg.selectNodeContents(n);
        var crs = rg.getClientRects();
        for (var j = 0; j < crs.length; j++) {
          var rr2 = crs[j]; if (rr2.width < 1 || rr2.height < 1) continue;
          nTextRects++;
          var ox = Math.max(0, Math.min(orbR.r, rr2.right) - Math.max(orbR.l, rr2.left));
          var oy = Math.max(0, Math.min(orbR.b, rr2.bottom) - Math.max(orbR.t, rr2.top));
          textOv += ox * oy;
        }
      }
    }
    var pillOv = 0;
    ['rk930NewVer', 'rkV921HomeBtn', 'rk914HomeAll'].forEach(function (x) {
      var e = id(x); if (!e || !orbR) return; var k = R(e); if (!k) return;
      var ox = Math.max(0, Math.min(orbR.r, k.r) - Math.max(orbR.l, k.l));
      var oy = Math.max(0, Math.min(orbR.b, k.b) - Math.max(orbR.t, k.t));
      pillOv += ox * oy;
    });
    var st = null; try { st = (window.__rkOrb && window.__rkOrb.state) ? window.__rkOrb.state() : null; } catch (e1) {}
    var ar = b ? R(b) : null;
    return {
      active: h.classList.contains('rk318-orb-corner'), away: h.classList.contains('rk318-orb-away'),
      cx: +ORBC.cx.toFixed(1), cy: +ORBC.cy.toFixed(1), n: ORBC.n, size: ORBC.size, pick: ORBC.pick,
      orb: orbR, wide: wide, font: el ? getComputedStyle(el).fontSize : '', transform: el ? el.style.transform : '',
      anchor: ar, anchorText: b ? extractText(b).slice(0, 22) : '',
      gapRight: (ar && orbR) ? +(ar.r - orbR.r).toFixed(1) : null, gapTop: (ar && orbR) ? +(orbR.t - ar.t).toFixed(1) : null,
      vw: window.innerWidth, vh: window.innerHeight, wideRightMargin: wide ? +(window.innerWidth - wide.r).toFixed(1) : null,
      textOverlap: +textOv.toFixed(1), nTextRects: nTextRects, pillOverlap: +pillOv.toFixed(1),
      topSafe: +orbTopSafe().toFixed(1), k: st ? st.k : null, view: st ? st.view : '', orbMode: st ? st.mode : ''
    };
  }

  /* 공개 API */
  window.rk318SaveBubbleAsImage = function (el, opts) { return saveBubbleAsImage(el, opts); };
  window.__rkV942g = {
    ver: V, NOTICE: NOTICE, CMD_REPLY: CMD_REPLY, HINT: HINT_TXT, SAVE_KEY: SAVE_KEY, LP_MS: LP_MS,
    save: saveBubbleAsImage, build: buildCard, parse: parseReply, extractText: extractText,
    isImportant: isImportant, matchSaveCommand: matchSaveCommand, mark: markEmph, unmark: unmarkEmph,
    wrapKeys: wrapKeyBoxes, unwrapKeys: unwrapKeyBoxes, keyKindOf: keyKindOf, KEY_MAX: KEY_MAX,
    openBar: openBar, closeBar: closeBar, scan: scan, decorate: decorate, lastAiBubble: lastAiBubble,
    fontsReady: fontsReady, pngText: readPngText, toast: toast, boot: boot,
    showEqDemo: eqShowDemo, eqState: eqState, eqStop: eqStop, autoScrollState: scState, autoScrollSnap: function () { return scSnap(true); },
    savedIndex: readIndex, clearIndex: function () { try { localStorage.removeItem(SAVE_KEY); return true; } catch (e) { return false; } },
    searchSaved: function (q) {
      var s = String(q || '').toLowerCase(); if (!s) return readIndex();
      return readIndex().filter(function (x) { return (String(x.text || '') + ' ' + String(x.name || '')).toLowerCase().indexOf(s) >= 0; });
    },
    state: function () {
      var bar = id('rk318Bar');
      return {
        ver: V, init: S.init, hookedTalk: S.hookedTalk, hookedAdd: S.hookedAdd, hooked871: S.hooked871, hasRk940: S.hasRk940,
        marks: S.marks, saves: S.saves, fails: S.fails, lpOpens: S.lpOpens, cmds: S.cmds,
        emph: qa('#bubbles .tr-bub.rk318-emph').length, taps: qa('#bubbles .tr-bub.rk318-tap').length,
        hints: qa('#bubbles .tr-bub .rk318-hint').length, kebab: qa('#bubbles .tr-bub .rk318-kebab').length,
        keys: qa('#bubbles .tr-bub .rk318-key').length, keyWarn: qa('#bubbles .tr-bub .rk318-key-warn').length, keyInfo: qa('#bubbles .tr-bub .rk318-key-info').length,
        bar: bar ? { hidden: !!bar.hidden, open: !!(S.bar && S.bar.open), why: S.barWhy, at: S.barAt, left: bar.style.left, top: bar.style.top, w: bar.offsetWidth, h: bar.offsetHeight,
          text: (bar.textContent || '').replace(/\s+/g, ' ').trim(), note: (id('rk318Note') || {}).textContent || '',
          btns: qa('#rk318Bar .rk318-btn').map(function (b) { return (b.textContent || '').replace(/\s+/g, ' ').trim(); }) } : null,
        toast: (function () { var t = id('rk318Toast'); return t ? { hidden: !!t.hidden, on: t.classList.contains('is-on'), text: t.textContent || '' } : null; })(),
        theme: curTheme(), lastSave: S.lastSave, lastCmd: S.lastCmd, lastRender: S.lastRender, lastErr: S.lastErr, lastClose: S.lastClose,
        errors: S.errors.slice(-8), indexLen: readIndex().length,
        card: (function () { try { var c = document.getElementById('rk101Grid'); return !!c; } catch (e) { return false; } })()
      };
    }
  };
  window.__rkV942g.orbState = orbState;
  window.__rkV942g.orbTick = function () { return orbDockTick(); };
  try { window.__rk318Ready = now(); } catch (eR) {}
})();
