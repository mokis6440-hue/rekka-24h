/* ══════════════════════════════════════════════════════════════════════════════
   v689 (사장님 지시 #105394·#105406·#105411·#105414·#105424·#105431)
   관리자(4자리 4984 잠금 해제) 전용 —  이전 제작 영상·이미지 보관함

     · 일반 고객·테스터에게는 최종 승인본(올인원 홍보영상 v16b 합본 · 안내영상 v4 · 판플렛 v770f)만 보인다.
       (v769 — 지난 홍보영상 v14·구 v16b·v17·v18·v21·v734·플레이스토어 v3~v5·히어로 v5 는 파일까지 지웠다)
     · 예전에 만든 홍보영상·시네마틱·판플렛·레키 이미지 구버전은 assets/admin-archive/ 로 옮겨 두고,
       이 탭에서만 썸네일로 한눈에 보고 재생한다.
     · 항목마다 [숨김] · [삭제 표시] 를 눌러 정리하고, 목록을 복사해 실제 파일 삭제를 맡긴다.
     · 관리자 잠금을 풀기 전에는 이 파일이 DOM 을 만들지 않는다(노출 0건).
   이모지 금지 규칙 — 그림문자 없이 SVG 만 쓴다.
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkArc689) return;
  window.__rkArc689 = 1;

  var MANIFEST = 'assets/admin-archive/manifest.json?v=689';
  var LSKEY = 'rk_arc_state_v689';
  var S = {
    data: null, busy: 0, err: '', view: 'all', open: '', preview: '',
    st: { hidden: {}, deleted: {} }, mounted: 0
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function unlocked() {
    try { return String(localStorage.getItem('rk_admin_key_v1') || '') === '4984'; } catch (e) { return false; }
  }
  function toast(t) { try { if (typeof window.setToast === 'function') window.setToast(t); } catch (e) {} }
  function kb(n) {
    n = Number(n) || 0;
    if (n >= 1e9) return (n / 1e9).toFixed(1) + 'GB';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'MB';
    return Math.max(1, Math.round(n / 1024)) + 'KB';
  }
  function num(n) { return String(Number(n) || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  /* ── 숨김·삭제 표시(이 폰에만 저장) ─────────────────────────────────── */
  function loadState() {
    try {
      var d = JSON.parse(localStorage.getItem(LSKEY) || '{}') || {};
      S.st.hidden = d.hidden || {};
      S.st.deleted = d.deleted || {};
    } catch (e) { S.st = { hidden: {}, deleted: {} }; }
  }
  function saveState() {
    try { localStorage.setItem(LSKEY, JSON.stringify(S.st)); } catch (e) {}
  }
  function isHidden(id) { return !!S.st.hidden[id]; }
  function isDeleted(id) { return !!S.st.deleted[id]; }

  /* ── 스타일(처음 열 때 한 번만) ─────────────────────────────────────── */
  function ensureCss() {
    if ($('rk-arc-css')) return;
    var l = document.createElement('link');
    l.id = 'rk-arc-css';
    l.rel = 'stylesheet';
    l.href = 'assets/arc-v689.css?v=689';
    document.head.appendChild(l);
  }

  /* ── 데이터 ─────────────────────────────────────────────────────────── */
  var loadTries = 0;
  function load(cb) {
    if (S.data) { if (cb) cb(); return; }
    if (S.busy) return;
    S.busy = 1;
    fetch(MANIFEST, { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (j) {
        S.data = j && j.items ? j : { items: [] };
        S.busy = 0; S.err = '';
        if (cb) cb();
      })['catch'](function (e) {
        S.busy = 0; S.err = String(e && e.message || e);
        if (cb) cb();
        /* 전파가 약해 한 번 실패해도 스스로 두 번까지 다시 받는다 */
        if (loadTries++ < 2) setTimeout(function () { S.err = ''; S.busy = 0; render($('adm-list')); }, 1500);
      });
  }

  function items() { return (S.data && S.data.items) || []; }
  function visible() {
    var a = items(), out = [], i, it;
    for (i = 0; i < a.length; i++) {
      it = a[i];
      if (S.view === 'hidden') { if (!isHidden(it.id)) continue; }
      else if (S.view === 'deleted') { if (!isDeleted(it.id)) continue; }
      else {
        if (isHidden(it.id) || isDeleted(it.id)) continue;
        if (S.view !== 'all' && it.kind !== S.view && !(S.view === 'image' && it.kind === 'pdf')) continue;
      }
      out.push(it);
    }
    return out;
  }
  function countHidden() { var n = 0, a = items(), i; for (i = 0; i < a.length; i++) if (isHidden(a[i].id)) n++; return n; }
  function countDeleted() { var n = 0, a = items(), i; for (i = 0; i < a.length; i++) if (isDeleted(a[i].id)) n++; return n; }
  function countKind(k) { var n = 0, a = items(), i; for (i = 0; i < a.length; i++) if (a[i].kind === k) n++; return n; }

  var ICO = {
    box: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3.6 7.6h16.8v11.2a1.6 1.6 0 0 1-1.6 1.6H5.2a1.6 1.6 0 0 1-1.6-1.6z"/><path d="M2.4 4.4h19.2v3.2H2.4z"/><path d="M9.6 12h4.8"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5.2v13.6a1 1 0 0 0 1.52.86l10.8-6.8a1 1 0 0 0 0-1.72L9.52 4.34A1 1 0 0 0 8 5.2z"/></svg>',
    eyeoff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 3l18 18"/><path d="M10.6 6.3A9.6 9.6 0 0 1 21 12a9.7 9.7 0 0 1-2.2 2.8"/><path d="M6.5 7.8A9.6 9.6 0 0 0 3 12a9.6 9.6 0 0 0 9 6 9.4 9.4 0 0 0 4.2-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.6 12S6 5.6 12 5.6 21.4 12 21.4 12 18 18.4 12 18.4 2.6 12 2.6 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 7h16"/><path d="M9.4 7V4.8h5.2V7"/><path d="M6.4 7l.9 12.2a1.7 1.7 0 0 0 1.7 1.6h6a1.7 1.7 0 0 0 1.7-1.6L17.6 7"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14.4 5 7.6 12l6.8 7"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="8.4" y="8.4" width="11.6" height="11.6" rx="2"/><path d="M15.6 5.2H6.2a2 2 0 0 0-2 2v9.4"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4.6" width="18" height="14.8" rx="2.4"/><path d="M7.6 4.6v14.8M16.4 4.6v14.8M3 12h18"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6.4 3.4h7.2l4.4 4.4v12.8H6.4z"/><path d="M13.6 3.4v4.4h4.4"/><path d="M9.2 13h5.6M9.2 16.4h5.6"/></svg>',
    img: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3.2" y="4.6" width="17.6" height="14.8" rx="2.4"/><circle cx="8.6" cy="9.8" r="1.6"/><path d="m4.4 17.4 5-5 4.2 4.2 2.6-2.4 3.6 3.4"/></svg>'
  };

  /* ── 탭 단추(관리자 잠금을 푼 뒤에만 DOM 에 만든다) ─────────────────── */
  function tabSync() {
    var tabs = $('adm-tabs');
    var btn = $('adm-t-arc');
    if (!unlocked()) {
      if (btn && btn.parentNode) btn.parentNode.removeChild(btn);
      return;
    }
    if (!tabs) return;
    if (btn) return;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'cr-tab';
    btn.id = 'adm-t-arc';
    btn.onclick = function () { try { window.admTab('arc'); } catch (e) {} };
    btn.innerHTML = '<svg class="rk-ico" width="12" height="12" aria-hidden="true" focusable="false"><use href="#i-folder"/></svg>이전 제작 보관함';
    /* IT 용어사전 뒤(마지막)에 붙인다 */
    tabs.appendChild(btn);
  }
  try { window.rkArcTabSync = tabSync; } catch (e0) {}

  /* ── 본문 ───────────────────────────────────────────────────────────── */
  function headHtml() {
    var a = items(), size = 0, i;
    for (i = 0; i < a.length; i++) size += Number(a[i].size) || 0;
    var cur = (S.data && S.data.current) || [];
    var h = '';
    h += '<div class="arc-head">'
      + '<div class="arc-h-t">'
      + '<div><b><svg class="rk-ico arc-hi" width="14" height="14" aria-hidden="true" focusable="false"><use href="#i-folder"/></svg>이전 제작 영상·이미지 보관함</b>'
      + '<span>일반 고객·테스터 화면에는 나오지 않습니다. 관리자 4984 잠금을 푼 지금만 보입니다.</span></div></div>'
      + '<div class="arc-stats">'
      + '<span class="arc-stat"><b>' + num(a.length) + '</b>개 보관</span>'
      + '<span class="arc-stat"><b>' + kb(size) + '</b> 용량</span>'
      + '<span class="arc-stat ok"><b>오늘 최종본 ' + num(cur.length) + '</b>종만 고객 화면에 노출</span>'
      + '</div>';
    if (cur.length) {
      h += '<div class="arc-cur"><b>지금 고객이 보는 최신본</b>';
      for (i = 0; i < cur.length; i++) {
        h += '<span class="arc-cur-i">' + esc(cur[i].title || '') + '</span>';
      }
      h += '</div>';
    }
    h += '</div>';
    return h;
  }

  function barHtml() {
    function chip(k, label, n, cls) {
      return '<button type="button" class="arc-chip' + (S.view === k ? ' on' : '') + (cls ? ' ' + cls : '') + '"'
        + ' onclick="rkArcView(\'' + k + '\')">' + label + ' <b>' + num(n) + '</b></button>';
    }
    var h = '<div class="arc-bar">';
    h += chip('all', '전체', items().length - countHidden() - countDeleted());
    h += chip('video', '영상', countKind('video'));
    h += chip('image', '이미지', countKind('image') + countKind('pdf'));
    h += chip('hidden', '숨긴 것', countHidden());
    h += chip('deleted', '삭제 표시', countDeleted(), 'del');
    h += '</div>';
    return h;
  }

  function cardHtml(it) {
    var hid = isHidden(it.id), del = isDeleted(it.id);
    var cls = 'arc-card' + (hid ? ' hid' : '') + (del ? ' del' : '');
    var h = '<div class="' + cls + '" data-id="' + esc(it.id) + '">';
    h += '<button type="button" class="arc-th" onclick="rkArcPreview(\'' + esc(it.id) + '\')" aria-label="' + esc(it.title) + ' 미리보기">';
    h += '<img src="' + esc(it.thumb) + '?v=689" alt="' + esc(it.title) + ' 썸네일" loading="lazy" decoding="async"'
      + ' onerror="this.style.display=\'none\';this.parentNode.classList.add(\'noimg\')">';
    h += '<span class="arc-kind">' + (it.kind === 'video' ? ICO.film + '영상' : (it.kind === 'pdf' ? ICO.doc + 'PDF' : ICO.img + '이미지')) + '</span>';
    if (it.kind === 'video') h += '<span class="arc-pb">' + ICO.play + '</span>';
    if (del) h += '<span class="arc-flag d">삭제 표시</span>';
    else if (hid) h += '<span class="arc-flag h">숨김</span>';
    h += '</button>';
    h += '<div class="arc-tx">';
    h += '<b class="arc-ttl">' + esc(it.title) + '</b>';
    h += '<span class="arc-meta">' + (it.ver ? esc(it.ver) + ' · ' : '') + (it.date ? esc(it.date) + ' · ' : '')
      + ' · ' + esc(it.sizeText || kb(it.size)) + (it.dur ? ' · ' + it.dur + '초' : '') + '</span>';
    if (it.supersededBy) h += '<span class="arc-sup">최신본으로 대체됨</span>';
    h += '<div class="arc-acts">';
    h += '<button type="button" class="arc-b play" onclick="rkArcPreview(\'' + esc(it.id) + '\')">' + ICO.play + '보기</button>';
    h += '<button type="button" class="arc-b' + (hid ? ' on' : '') + '" onclick="rkArcHide(\'' + esc(it.id) + '\')"'
      + ' aria-pressed="' + (hid ? 'true' : 'false') + '">' + (hid ? ICO.eye + '숨김 해제' : ICO.eyeoff + '숨김') + '</button>';
    h += '<button type="button" class="arc-b del' + (del ? ' on' : '') + '" onclick="rkArcDel(\'' + esc(it.id) + '\')">'
      + ICO.trash + (del ? '삭제 취소' : '삭제 표시') + '</button>';
    h += '</div></div></div>';
    return h;
  }

  function footHtml() {
    var dn = countDeleted();
    var ws = (S.data && S.data.workspace) || {};
    var h = '<div class="arc-foot">';
    if (ws.downloads) {
      h += '<div class="arc-ws"><b>작업 폴더도 함께 정리</b>'
        + '<span>downloads/ 에 흩어져 있던 옛 홍보영상·레키 이미지 ' + num(ws.downloads.count) + '개(' + kb(ws.downloads.size) + ')를 '
        + '<b>downloads/_이전본_관리자보관/</b> 날짜별 폴더로 모았습니다. 옛 경로는 MAP.json 에 그대로 남아 있습니다.</span>'
        + (ws.work ? '<span>work/ 작업 폴더에는 옛 미디어 ' + num(ws.work.count) + '개(' + kb(ws.work.size) + ')가 있지만, 서비스에 배포되지 않는 폴더라 파일은 그대로 두었습니다.</span>' : '')
        + '</div>';
    }
    h += '<p class="arc-note"><b>숨김</b>은 이 폰의 보관함 목록에서만 감추고, <b>삭제 표시</b>는 지울 목록에 올려 둡니다. '
      + '실제 파일 삭제는 [삭제 목록 복사]로 목록을 보내 주시면 이든이 확인 후 지웁니다(되돌릴 수 없으니 먼저 보관함에서 확인).</p>';
    h += '<div class="arc-f-acts">';
    h += '<button type="button" class="arc-b wide" onclick="rkArcCopyDelete()">' + ICO.copy + '삭제 목록 복사 (' + num(dn) + '개)</button>';
    h += '<button type="button" class="arc-b wide ghost" onclick="rkArcResetAll()">숨김·삭제 표시 모두 되돌리기</button>';
    h += '</div></div>';
    return h;
  }

  function render(list) {
    if (!list) return;
    if (!unlocked()) { list.innerHTML = ''; return; }
    ensureCss();
    if (S.err) {
      list.innerHTML = '<div class="arc-head"><div class="arc-h-t"><div><b>이전 제작 영상·이미지 보관함</b>'
        + '<span>보관 목록을 불러오지 못했습니다.</span></div></div>'
        + '<p class="arc-note">' + esc(S.err) + ' — 잠시 뒤 [새로고침]을 눌러 주세요.</p></div>';
      return;
    }
    if (!S.data) {
      list.innerHTML = '<div class="arc-load">보관함 목록을 불러오는 중…</div>';
      load(function () { render($('adm-list')); });
      return;
    }
    tabSync();
    var a = visible(), h = headHtml() + barHtml() + '<div class="arc-grid">', i;
    if (!a.length) {
      h += '<p class="arc-empty">' + (S.view === 'deleted' ? '삭제 표시한 항목이 없습니다.'
        : (S.view === 'hidden' ? '숨긴 항목이 없습니다.' : '이 갈래에 보관된 항목이 없습니다.')) + '</p>';
    }
    for (i = 0; i < a.length; i++) h += cardHtml(a[i]);
    h += '</div>' + footHtml();
    list.innerHTML = h;
  }

  /* ── 동작 ───────────────────────────────────────────────────────────── */
  function rerender() { render($('adm-list')); }
  window.rkArcView = function (v) { S.view = v || 'all'; rerender(); };
  window.rkArcHide = function (id) {
    if (!unlocked()) return;
    if (S.st.hidden[id]) delete S.st.hidden[id]; else S.st.hidden[id] = 1;
    saveState(); rerender();
    toast(S.st.hidden[id] ? '보관함 목록에서 숨겼습니다(파일은 그대로).' : '숨김을 풀었습니다.');
  };
  window.rkArcDel = function (id) {
    if (!unlocked()) return;
    if (S.st.deleted[id]) delete S.st.deleted[id]; else S.st.deleted[id] = 1;
    saveState(); rerender();
    toast(S.st.deleted[id] ? '삭제 표시했습니다 — [삭제 목록 복사]로 보내 주세요.' : '삭제 표시를 취소했습니다.');
  };
  window.rkArcResetAll = function () {
    if (!unlocked()) return;
    S.st = { hidden: {}, deleted: {} }; saveState(); rerender();
    toast('숨김·삭제 표시를 모두 되돌렸습니다.');
  };
  function findItem(id) {
    var a = items(), i;
    for (i = 0; i < a.length; i++) if (a[i].id === id) return a[i];
    return null;
  }
  window.rkArcCopyDelete = function () {
    var a = items(), out = [], i;
    for (i = 0; i < a.length; i++) if (isDeleted(a[i].id)) out.push({ id: a[i].id, path: a[i].path, title: a[i].title, size: a[i].size });
    if (!out.length) { toast('삭제 표시한 항목이 없습니다.'); return false; }
    var text = '[렉카연대 24시] 관리자 보관함 — 실제 삭제 요청 목록\n'
      + '요청일: ' + new Date().toLocaleString('ko-KR') + '\n'
      + out.map(function (o, k) { return (k + 1) + '. ' + o.title + ' (' + o.path + ', ' + kb(o.size) + ')'; }).join('\n')
      + '\n삭제 표시 ' + out.length + '건';
    var done = function (ok) { toast(ok ? '삭제 목록을 복사했습니다 — 이든에게 붙여 넣어 보내 주세요.' : '복사가 안 됐어요. 화면의 목록을 길게 눌러 복사해 주세요.'); };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { done(true); })['catch'](function () { done(false); });
      } else done(false);
    } catch (e) { done(false); }
    return false;
  };

  /* ── 미리보기(재생) ─────────────────────────────────────────────────── */
  function closePreview() {
    var p = $('arc-pv');
    if (p && p.parentNode) p.parentNode.removeChild(p);
    S.preview = '';
  }
  try { window.rkArcPreviewClose = closePreview; } catch (e1) {}
  window.rkArcPreview = function (id) {
    if (!unlocked()) return;
    var it = findItem(id);
    if (!it) return;
    if (isDeleted(id)) { toast('삭제 표시한 항목입니다 — 재생하려면 [삭제 취소]를 먼저 눌러 주세요.'); return; }
    closePreview();
    S.preview = id;
    var p = document.createElement('div');
    p.className = 'arc-pv';
    p.id = 'arc-pv';
    p.onclick = function (ev) { if (ev.target === p) closePreview(); };
    var body = it.kind === 'video'
      ? '<video id="arc-pv-v" src="' + esc(it.path) + '?v=689" controls autoplay playsinline preload="metadata" poster="' + esc(it.thumb) + '?v=689"></video>'
      : (it.kind === 'pdf'
        ? '<div class="arc-pdfbox"><b>' + esc(it.file || it.title) + '</b><span>PDF 인쇄본 — 새 창에서 엽니다.</span><a href="' + esc(it.path) + '" target="_blank" rel="noopener">PDF 열기</a></div>'
        : '<img src="' + esc(it.path) + '?v=689" alt="' + esc(it.title) + '">');
    p.innerHTML = '<div class="arc-pv-c" role="dialog" aria-modal="true" aria-label="' + esc(it.title) + ' 미리보기">'
      + '<div class="arc-pv-h"><b>' + esc(it.title) + '</b>'
      + '<button type="button" class="arc-pv-x" onclick="rkArcPreviewClose()" aria-label="미리보기 닫기">닫기</button></div>'
      + '<div class="arc-pv-b">' + body + '</div>'
      + '<div class="arc-pv-f"><span>' + (it.ver ? esc(it.ver) + ' · ' : '') + (it.date ? esc(it.date) + ' · ' : '') + esc(it.sizeText || kb(it.size)) + (it.dur ? ' · ' + it.dur + '초' : '') + '</span>'
      + '<span class="arc-pv-path">' + esc(it.path) + '</span></div></div>';
    document.body.appendChild(p);
  };

  /* admLoad 가 'arc' 탭에서 부르는 이름 */
  window.rkArcRender = function (list) {
    if (!unlocked()) { try { if (list) list.innerHTML = ''; } catch (e) {} return; }
    S.mounted = 1;
    loadState();
    render(list || $('adm-list'));
  };
  window.rkArcState = function () {
    return { loaded: !!S.data, count: items().length, hidden: countHidden(), deleted: countDeleted(), unlocked: unlocked() };
  };

  /* 관리자 잠금/해제 때 탭 단추를 맞춘다(잠그면 DOM 에서 지운다)
     — admLogout/admExpire 를 감싸면 모듈이 다시 실려 덮어써질 수 있어,
       관리자 창(#adm-body)의 hidden 상태 변화를 지켜보는 쪽이 확실하다. */
  function watchSheet() {
    var body = $('adm-body');
    if (!body) { setTimeout(watchSheet, 500); return; }
    if (body.__rkArcObs) return;
    body.__rkArcObs = 1;
    try {
      new MutationObserver(function () { try { tabSync(); } catch (e) {} })
        .observe(body, { attributes: true, attributeFilter: ['hidden'] });
    } catch (e) {}
    tabSync();
  }
  try { watchSheet(); } catch (e3) {}
  var tries = 0, iv = setInterval(function () {
    tries++;
    try { tabSync(); } catch (e) {}
    if (tries >= 10) clearInterval(iv);      /* 첫 4초만 보조로 돌린다 */
  }, 400);
  try { tabSync(); } catch (e2) {}
})();
