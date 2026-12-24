/* ══════════════════════════════════════════════════════════════════════════
   v611 (#95909·#95920·#95929·#95940·#95948) — 사고제보(2탭) + 긴급 비상콜 통합
     · [전체 메뉴]·[긴급 비상콜] 어디서든 한 화면에서:
         ① 1599-4984 렉카연대  ② 112 경찰  ③ 119 소방  ④ 1588-2504 고속도로 상황실
         원터치 발신 + 같은 화면에서 사고제보 올리기
     · 사고제보 화면 위에는 송출·공개 범위 필수 공지가 늘 떠 있고,
       아래는 [영상 제보] / [문자·사진 제보] 두 탭으로 나뉜다.
     · 접수하면 AI(Worker /api/report/analyze)가 위치·영상·사진을 분석해
       교통정보 안내방송 톤 요약을 만들고, 그 요약이 대문 TV 1순위 속보와
       3분 자막, 전국 관제로 그대로 넘어간다.
     · 제보 카드 안에 현장 실시간 댓글(Worker KV + OpenAI 무료 Moderation 0.3초 차단).
   이모지 금지 규칙 — 그림문자 없이 SVG 만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkReport611) return;
  window.__rkReport611 = 1;

  var RK = 'https://rekka-fleet.mokis6440.workers.dev';
  var AI = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var MAX_VIDEO = 3400000;      /* 영상 dataURL 최대(약 2.5MB 원본 · 15초 이내 권장) */
  var MAX_PHOTO = 1500000;

  var SVG = {
    siren: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 17v-3.6a6 6 0 0 1 12 0V17" fill="currentColor" fill-opacity=".18"/><path d="M3.4 20h17.2"/><path d="M12 3v1.6M4.6 6.4l1.2 1.2M19.4 6.4l-1.2 1.2"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4.6" width="18" height="14.8" rx="2.4"/><path d="M7.6 4.6v14.8M16.4 4.6v14.8M3 12h18"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3.4 8.6h3l1.4-2h6.8l1.4 2h3.2v10.2H3.4z" fill="currentColor" fill-opacity=".14"/><circle cx="12" cy="13.4" r="3.4"/></svg>',
    txt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 5.5h15v10h-8.2L7 19v-3.5H4.5z" fill="currentColor" fill-opacity=".14"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 21s6.4-6.1 6.4-10.4A6.4 6.4 0 0 0 5.6 10.6C5.6 14.9 12 21 12 21Z" fill="currentColor" fill-opacity=".16"/><circle cx="12" cy="10.4" r="2.2"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="2.6" width="6" height="11" rx="3" fill="currentColor" fill-opacity=".24"/><path d="M5.6 11.4a6.4 6.4 0 0 0 12.8 0"/><path d="M12 17.8v3.6"/></svg>',
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.8 12.6 9.7 17.5 19.2 6.9"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 5.5h15v9.4h-8.6L7 18.4v-3.5H4.5z" fill="currentColor" fill-opacity=".12"/></svg>'
  };

  var S = {
    built: 0, tab: 'video', video: '', photo: '', thumb: '', lat: null, lng: null,
    place: '', ai: null, busy: 0, id: '', comments: [], recent: []
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(t) { try { if (typeof window.setToast === 'function') window.setToast(t); } catch (e) {} }
  function stopOthers() {
    try {
      var vs = document.querySelectorAll('video');
      for (var i = 0; i < vs.length; i++) {
        if (vs[i].id === 'rkr-pv') continue;
        try { if (!vs[i].paused) vs[i].pause(); } catch (e0) {}
      }
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e1) {}
    } catch (e) {}
  }

  /* ══ ① 긴급 비상콜 — 4개 번호 원터치 + 사고제보 ═══════════════════════ */
  function buildSos() {
    if ($('rkr-sos')) return true;
    var d = document.createElement('div');
    d.id = 'rkr-sos';
    d.className = 'rkr';
    d.hidden = true;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '긴급 비상콜 — 렉카연대·경찰·소방·고속도로 상황실');
    d.innerHTML =
      '<div class="rkr-card rkr-sos-card">'
      + '<div class="rkr-hd"><span class="rkr-hd-ic">' + SVG.siren + '</span>'
      + '<b>긴급 비상콜</b><span class="rkr-hd-sub">24시간 원터치</span><span class="rkr-sp"></span>'
      + '<button type="button" class="rkr-x" id="rkr-sos-x" aria-label="닫기">' + SVG.x + '</button></div>'
      + '<p class="rkr-sos-lead">인명 피해가 있으면 <b>119</b>를 먼저 누르세요. 그다음 아래에서 바로 연결하고, 같은 화면에서 사고제보도 올릴 수 있습니다.</p>'
      + '<div class="rkr-sos-grid">'
      + '<a class="rkr-call main" href="tel:15994984" aria-label="렉카연대 1599-4984로 전화"><b>렉카연대</b><em>1599-4984</em><span>견인 · 구난 출동</span></a>'
      + '<a class="rkr-call p112" href="tel:112" aria-label="경찰 112로 전화"><b>경찰</b><em>112</em><span>사고 신고</span></a>'
      + '<a class="rkr-call p119" href="tel:119" aria-label="소방 119로 전화"><b>소방 · 구급</b><em>119</em><span>인명 · 화재</span></a>'
      + '<a class="rkr-call ex" href="tel:15882504" aria-label="고속도로 상황실 1588-2504로 전화"><b>고속도로 상황실</b><em>1588-2504</em><span>정체 · 통제</span></a>'
      + '</div>'
      + '<button type="button" class="rkr-sos-report" id="rkr-sos-report">' + SVG.film + '사고제보 올리기 — 영상 · 사진 · 문자</button>'
      + '<p class="rkr-sos-note">제보는 앱 대문 TV 긴급 속보(3분 자막) · 공식 유튜브 · 전국 관제·제휴사·교통방송(TBN)으로 전송·공개될 수 있습니다. 개인정보 보호·허위 제보 제한.</p>'
      + '</div>';
    document.body.appendChild(d);
    var x = $('rkr-sos-x'); if (x) x.addEventListener('click', function (ev) { ev.preventDefault(); closeSos(); });
    var r = $('rkr-sos-report'); if (r) r.addEventListener('click', function (ev) { ev.preventDefault(); closeSos(); openReport('video'); });
    d.addEventListener('click', function (ev) { if (ev.target === d) closeSos(); });
    return true;
  }
  function openSos() {
    buildSos();
    var d = $('rkr-sos');
    if (!d) return false;
    stopOthers();
    d.hidden = false;
    try { document.documentElement.classList.add('rkr-on'); } catch (e) {}
    return true;
  }
  function closeSos() {
    var d = $('rkr-sos');
    if (d) d.hidden = true;
    try { if ($('rkr-sheet') && !$('rkr-sheet').hidden) return false; } catch (e) {}
    try { document.documentElement.classList.remove('rkr-on'); } catch (e2) {}
    return true;
  }

  /* ══ ② 사고제보 — 공지 + 2탭 + AI 분석 + 댓글 ═════════════════════════ */
  var NOTICE = '제보한 영상·사진·위치·사고내용은 ① 렉카연대 앱 대문 TV 긴급 속보(3분 자막) '
    + '② 공식 유튜브 ③ 전국 관제·제휴사·교통방송(TBN)으로 전송·공개될 수 있음 — 개인정보 보호·허위 제보 제한';
  var TAGS = ['승용·SUV', '화물차', '특장차', '전복', '추돌', '정차', '화재', '적재물 낙하', '빙판·안개'];

  function buildReport() {
    if ($('rkr-sheet')) return true;
    var d = document.createElement('div');
    d.id = 'rkr-sheet';
    d.className = 'rkr';
    d.hidden = true;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '사고제보 — 영상 제보 · 문자·사진 제보');
    d.innerHTML =
      '<div class="rkr-card">'
      + '<div class="rkr-hd"><span class="rkr-hd-ic">' + SVG.siren + '</span>'
      + '<b>사고제보</b><span class="rkr-hd-sub">대문 TV 1순위 · 전국 관제</span><span class="rkr-sp"></span>'
      + '<button type="button" class="rkr-x" id="rkr-x" aria-label="사고제보 닫기">' + SVG.x + '</button></div>'
      /* 필수 공지 — 접수 전에 반드시 보이게 */
      + '<div class="rkr-notice" role="note"><b>송출·공개 범위 안내 (필수)</b><span>' + esc(NOTICE) + '</span></div>'
      + '<div class="rkr-tabs" role="tablist">'
      + '<button type="button" class="rkr-tab on" id="rkr-t-video" role="tab" aria-selected="true" data-tab="video">' + SVG.film + '영상 제보</button>'
      + '<button type="button" class="rkr-tab" id="rkr-t-text" role="tab" aria-selected="false" data-tab="text">' + SVG.txt + '문자·사진 제보</button>'
      + '</div>'
      + '<div class="rkr-scroll">'
      /* 위치 */
      + '<div class="rkr-f">'
      + '<span class="rkr-lb">사고 위치</span>'
      + '<div class="rkr-loc"><input id="rkr-place" type="text" placeholder="예) 경부고속도로 서울방향 17km · 안산 나들목" autocomplete="off" aria-label="사고 위치">'
      + '<button type="button" class="rkr-locbtn" id="rkr-loc">' + SVG.pin + '현재 위치</button></div>'
      + '<span class="rkr-hint" id="rkr-lochint">GPS 를 누르면 현재 위치 한글 주소가 함께 실려 전국 관제와 정확히 맞습니다.</span>'
      + '</div>'
      /* 탭 1 — 영상 */
      + '<div class="rkr-pane" id="rkr-pane-video">'
      + '<div class="rkr-f"><span class="rkr-lb">현장 영상</span>'
      /* v815v — hidden 파일 입력 간접 .click() 무반응(안드로이드 크롬/TWA) 수정: 시각적으로만 숨긴 실제 input(opacity:0·1px) + <label for> 직접 연결 2버튼 */
      + '<input type="file" id="rkr-vfile-cam" class="rkr-vfile" accept="video/*" capture="environment" tabindex="-1" aria-label="바로 영상 촬영 — 카메라 열기">'
      + '<input type="file" id="rkr-vfile" class="rkr-vfile" accept="video/*" tabindex="-1" aria-label="앨범에서 영상 선택">'
      + '<div class="rkr-vpickrow">'
      + '<label class="rkr-pick rkr-pick-cam" id="rkr-vpick-cam" for="rkr-vfile-cam" role="button" tabindex="0">' + SVG.cam + '<b>바로 영상 촬영</b><em>카메라로 지금 찍기</em></label>'
      + '<label class="rkr-pick rkr-pick-album" id="rkr-vpick" for="rkr-vfile" role="button" tabindex="0">' + SVG.film + '<b>앨범에서 선택</b><em>찍어 둔 영상 · 15초 이내</em></label>'
      + '</div>'
      + '<video id="rkr-pv" class="rkr-pv" hidden playsinline controls aria-label="올린 영상 미리보기"></video>'
      + '</div></div>'
      /* 탭 2 — 문자·사진 */
      + '<div class="rkr-pane" id="rkr-pane-text" hidden>'
      + '<div class="rkr-f"><span class="rkr-lb">현장 사진</span>'
      + '<input type="file" id="rkr-pfile" accept="image/*" hidden aria-hidden="true">'
      + '<button type="button" class="rkr-pick" id="rkr-ppick">' + SVG.film + '<b>사진 올리기</b><em>최대 3장 중 1장 · 자동으로 작게</em></button>'
      + '<img id="rkr-pi" class="rkr-pi" alt="올린 사진 미리보기" hidden>'
      + '</div></div>'
      /* 사고 내용 */
      + '<div class="rkr-f"><span class="rkr-lb">사고 내용</span>'
      + '<textarea id="rkr-memo" rows="3" placeholder="예) 1톤 탑차가 갓길에 비상등 켜고 멈춰 있어요. 뒤에서 오는 차들이 급하게 피하고 있습니다." aria-label="사고 내용"></textarea>'
      + '<div class="rkr-chips" id="rkr-chips">' + TAGS.map(function (t) { return '<button type="button" class="rkr-chip" data-tag="' + esc(t) + '">' + esc(t) + '</button>'; }).join('') + '</div>'
      + '</div>'
      + '<div class="rkr-f two"><label><span class="rkr-lb">제보자 (선택)</span><input id="rkr-name" type="text" maxlength="16" placeholder="이름 또는 별명" autocomplete="off"></label>'
      + '<label><span class="rkr-lb">연락처 (선택)</span><input id="rkr-tel" type="tel" maxlength="20" inputmode="tel" placeholder="010-0000-0000" autocomplete="off"></label></div>'
      + '<div class="rkr-ai" id="rkr-ai" hidden></div>'
      + '<div class="rkr-act"><button type="button" class="rkr-ai-btn" id="rkr-aibt">AI 분석 · 안내방송 요약</button>'
      + '<button type="button" class="rkr-send" id="rkr-send">제보 올리기 — TV 1순위 송출</button></div>'
      + '<p class="rkr-hint" id="rkr-msg" role="status" aria-live="polite"></p>'
      + '</div>'
      /* 접수 완료 + 현장 댓글 */
      + '<div class="rkr-done" id="rkr-done" hidden></div>'
      /* 최근 제보(공개) */
      + '<div class="rkr-recent" id="rkr-recent"></div>'
      + '</div>';
    document.body.appendChild(d);

    function on(id, ev, fn) { var e = $(id); if (e) e.addEventListener(ev, fn); }
    on('rkr-x', 'click', function (ev) { ev.preventDefault(); closeReport(); });
    d.addEventListener('click', function (ev) { if (ev.target === d) closeReport(); });
    on('rkr-t-video', 'click', function (ev) { ev.preventDefault(); setTab('video'); });
    on('rkr-t-text', 'click', function (ev) { ev.preventDefault(); setTab('text'); });
    /* v815v — 영상 2버튼은 <label for> 직접 연결(간접 .click() 제거 · 앨범 버튼은 label 자체가 input 을 연다) · 키보드 Enter/Space 만 연결된 input 클릭 */
    [['rkr-vpick-cam', 'rkr-vfile-cam'], ['rkr-vpick', 'rkr-vfile']].forEach(function (pr) {
      var lb = $(pr[0]); if (!lb) return;
      lb.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); var ff = $(pr[1]); if (ff) ff.click(); }
      });
    });
    on('rkr-ppick', 'click', function (ev) { ev.preventDefault(); var f = $('rkr-pfile'); if (f) f.click(); });
    on('rkr-vfile', 'change', function () { pickVideo(this); });
    on('rkr-vfile-cam', 'change', function () { pickVideo(this); });
    on('rkr-pfile', 'change', function () { pickPhoto(this); });
    on('rkr-loc', 'click', function (ev) { ev.preventDefault(); locate(); });
    on('rkr-aibt', 'click', function (ev) { ev.preventDefault(); analyze(true); });
    on('rkr-send', 'click', function (ev) { ev.preventDefault(); submit(); });
    var chips = $('rkr-chips');
    if (chips) chips.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('.rkr-chip') : null;
      if (!b) return;
      ev.preventDefault();
      b.classList.toggle('on');
      b.setAttribute('aria-pressed', b.classList.contains('on') ? 'true' : 'false');
    });
    return true;
  }

  function setTab(k) {
    S.tab = k === 'text' ? 'text' : 'video';
    var tv = $('rkr-t-video'), tt = $('rkr-t-text');
    if (tv) { tv.classList.toggle('on', S.tab === 'video'); tv.setAttribute('aria-selected', S.tab === 'video' ? 'true' : 'false'); }
    if (tt) { tt.classList.toggle('on', S.tab === 'text'); tt.setAttribute('aria-selected', S.tab === 'text' ? 'true' : 'false'); }
    var pv = $('rkr-pane-video'), pt = $('rkr-pane-text');
    if (pv) pv.hidden = S.tab !== 'video';
    if (pt) pt.hidden = S.tab !== 'text';
    msg('');
  }
  function msg(t) { var m = $('rkr-msg'); if (m) m.textContent = t || ''; }

  /* v820 (#164230) — 사고제보 창을 뒤로가기 LIFO 스택(qtalk.rkStack · key 'rkrep')에 올린다 */
  var _rkRepOnStack = false;
  function repStackPush() {
    try {
      var tk = window.__talk; if (!tk || !tk.rkStack) return;
      var st = tk.rkStack; _rkRepOnStack = true;
      for (var i = 0; i < st.length; i++) if (st[i].key === 'rkrep') { st[i].closeFn = function () { closeReport(true); }; return; }
      st.push({ key: 'rkrep', closeFn: function () { closeReport(true); } });
      try { history.pushState({ rkTalk: 1, d: st.length, k: 'rkrep' }, '', location.href); } catch (e0) {}
      try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
    } catch (e2) {}
  }
  function repStackRemove() {
    try {
      if (!_rkRepOnStack) return; _rkRepOnStack = false;
      var tk = window.__talk; if (!tk || !tk.rkStack) return;
      var st = tk.rkStack; var i = -1;
      for (var k = 0; k < st.length; k++) if (st[k].key === 'rkrep') { i = k; break; }
      if (i < 0) return;
      var wasTop = (i === st.length - 1);
      st.splice(i, 1);
      try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
      if (wasTop) { try { history.back(); } catch (e2) {} }
    } catch (e3) {}
  }
  function openReport(tab, id) {
    buildReport();
    var d = $('rkr-sheet');
    if (!d) return false;
    stopOthers();
    var wasHidden = !!d.hidden;
    d.hidden = false;
    try { document.documentElement.classList.add('rkr-on'); } catch (e) {}
    if (wasHidden) repStackPush();
    if (tab) setTab(tab);
    if (id) showDetail(id);
    else {
      paintRecent();
      var ai = $('rkr-ai'); if (ai) ai.hidden = !S.ai;
    }
    return true;
  }
  function closeReport(fromBack) {
    var d = $('rkr-sheet');
    var wasOpen = !!(d && !d.hidden);
    if (d) d.hidden = true;
    try { if ($('rkr-sos') && !$('rkr-sos').hidden) { if (wasOpen && !fromBack) repStackRemove(); return false; } } catch (e) {}
    try { document.documentElement.classList.remove('rkr-on'); } catch (e2) {}
    if (wasOpen && !fromBack) repStackRemove();
    return true;
  }

  /* ── 파일 고르기 ───────────────────────────────────────────────────── */
  function pickVideo(inp) {
    var f = inp.files && inp.files[0];
    if (!f) return;
    if (f.size > 12000000) { msg('영상이 너무 큽니다. 15초 이내로 줄여 주세요.'); inp.value = ''; return; }
    var rd = new FileReader();
    rd.onload = function () {
      var src = String(rd.result || '');
      if (src.length > MAX_VIDEO) { msg('영상이 길어 올릴 수 없습니다(약 2.5MB까지). 15초 이내로 줄여 주세요.'); return; }
      S.video = src;
      var v = $('rkr-pv');
      if (v) { v.src = src; v.hidden = false; }
      grabThumb(src, 'video');
      msg('영상이 준비되었습니다.');
    };
    rd.readAsDataURL(f);
  }
  function pickPhoto(inp) {
    var f = inp.files && inp.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      var src = String(rd.result || '');
      if (src.length <= MAX_PHOTO) {
        S.photo = src; S.thumb = src;
        var im = $('rkr-pi'); if (im) { im.src = src; im.hidden = false; }
        msg('사진이 준비되었습니다.');
        return;
      }
      shrink(src, msg, function (small) {
        S.photo = small; S.thumb = small;
        var im = $('rkr-pi'); if (im) { im.src = small; im.hidden = false; }
        msg('사진을 작게 줄여 준비했습니다.');
      });
    };
    rd.readAsDataURL(f);
  }
  function shrink(src, msgFn, cb) {
    try {
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height, max = 1280;
        if (w > max || h > max) {
          var r = Math.min(max / w, max / h);
          w = Math.round(w * r); h = Math.round(h * r);
        }
        var c = document.createElement('canvas');
        c.width = w; c.height = h;
        c.getContext('2d').drawImage(img, 0, 0, w, h);
        cb(c.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = function () { msgFn('사진을 읽지 못했습니다.'); };
      img.src = src;
    } catch (e) { msgFn('사진을 읽지 못했습니다.'); }
  }
  function grabThumb(src, kind) {
    if (kind !== 'video') return;
    try {
      var v = document.createElement('video');
      v.muted = true; v.preload = 'auto'; v.src = src;
      v.addEventListener('loadeddata', function () {
        try {
          var c = document.createElement('canvas');
          var w = 320, h = Math.max(1, Math.round(320 * (v.videoHeight || 9) / (v.videoWidth || 16)));
          c.width = w; c.height = h;
          c.getContext('2d').drawImage(v, 0, 0, w, h);
          S.thumb = c.toDataURL('image/jpeg', 0.6);
        } catch (e0) {}
      });
    } catch (e) {}
  }

  /* ── GPS ─────────────────────────────────────────────────────────────
     v816i ① — GPS 확인 줄은 숫자 위도·경도 대신 역지오코딩(Nominatim) 한글 주소만 표시
     (예: «GPS 확인 · 경기 안산시 상록구 부곡동») · 사고 위치 입력칸이 비어 있으면 주소를 자동으로 채움.
     위도·경도 숫자는 S.lat·S.lng 로만 서버에 실리고 화면에는 절대 적지 않는다. */
  function reverseGeo(lat, lng, cb) {
    var done = false;
    function fin(area, road) { if (done) return; done = true; cb(area || '', road || ''); }
    try {
      var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var to = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e0) {} fin('', ''); }, 7000);
      var u = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&accept-language=ko&zoom=18&addressdetails=1&lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lng);
      fetch(u, { headers: { 'Accept': 'application/json' }, signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          clearTimeout(to);
          var a = (j && j.address) || {};
          var prov = a.province || a.state || a.region || '';
          var city = a.city || a.county || a.town || '';
          var gu = a.borough || a.city_district || a.district || '';
          var dong = a.suburb || a.quarter || a.village || a.neighbourhood || '';
          var parts = [];
          [prov, city, (gu && gu !== city ? gu : ''), (dong && dong !== city && dong !== gu ? dong : '')].forEach(function (x) {
            x = String(x || '').trim(); if (x && parts.indexOf(x) < 0) parts.push(x);
          });
          var area = parts.join(' ').trim();
          if (!area && j && j.display_name) area = String(j.display_name).split(',').slice(0, 3).join(' ').trim();
          var rn = a.road || a.pedestrian || a.footway || '';
          var road = (area + (rn ? (' ' + rn + (a.house_number ? (' ' + a.house_number) : '')) : '')).replace(/\s+/g, ' ').trim();
          fin(area, road);
        })['catch'](function () { clearTimeout(to); fin('', ''); });
    } catch (e) { fin('', ''); }
  }
  function locate() {
    var hint = $('rkr-lochint');
    if (hint) hint.textContent = '현재 위치를 확인하는 중…';
    try {
      if (!navigator.geolocation) throw new Error('no geo');
      navigator.geolocation.getCurrentPosition(function (p) {
        S.lat = Number(p.coords.latitude.toFixed(6));
        S.lng = Number(p.coords.longitude.toFixed(6));
        if (hint) hint.textContent = 'GPS 확인 · 위치 주소를 찾는 중…';
        var inp = $('rkr-place');
        if (inp && !String(inp.value || '').trim()) inp.placeholder = '주소를 함께 적으면 관제가 더 빨리 찾습니다';
        reverseGeo(S.lat, S.lng, function (area, road) {
          var addr = area || '';
          var filled = false;
          if (addr) {
            if (hint) hint.textContent = 'GPS 확인 · ' + addr;
            if (inp && !String(inp.value || '').trim()) { inp.value = addr; filled = true; }
          } else {
            if (hint) hint.textContent = 'GPS 확인 · 주소를 찾지 못했어요 — 위치를 글로 적어 주세요.';
          }
          try {
            window.__rkrGeo = { lat: S.lat, lng: S.lng, area: addr, road: road, filled: filled, hint: hint ? hint.textContent : '', at: Date.now() };
          } catch (eG) {}
        });
      }, function () {
        if (hint) hint.textContent = 'GPS 를 켤 수 없습니다. 위치를 글로 적어 주세요.';
      }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 120000 });
    } catch (e) {
      if (hint) hint.textContent = 'GPS 를 켤 수 없습니다. 위치를 글로 적어 주세요.';
    }
  }

  function tagsOn() {
    var out = [];
    var box = $('rkr-chips');
    if (!box) return out;
    [].slice.call(box.querySelectorAll('.rkr-chip.on')).forEach(function (b) { out.push(b.getAttribute('data-tag')); });
    return out;
  }
  function formVal() {
    var place = String(($('rkr-place') || {}).value || '').trim();
    var memo = String(($('rkr-memo') || {}).value || '').trim();
    return {
      place: place, memo: memo, tags: tagsOn(),
      name: String(($('rkr-name') || {}).value || '').trim(),
      tel: String(($('rkr-tel') || {}).value || '').trim(),
      hasMedia: !!(S.tab === 'video' ? S.video : S.photo)
    };
  }

  /* ── AI 분석 — 교통정보 안내방송 톤 요약 ─────────────────────────────
     v816i ② — «AI 분석 · 안내방송 요약» 버튼이 반응 없는 것처럼 보이던 문제 수정:
      · 위치·내용이 둘 다 비었으면: 안내 토스트 + 빈 칸으로 포커스·스크롤 + 빨간 테두리 깜빡임(팝업이 바로 반응)
      · 내용이 있으면: 탭 즉시 사고 위치·내용·유형(태그)으로 만든 안내방송 요약을 바로 표시(즉시 자동 요약) →
        서버 /api/report/analyze 응답이 오면 AI 요약으로 교체 · 실패·시간초과면 즉시 요약을 그대로 유지 */
  function localAnalyze(f) {
    var tags = (f.tags && f.tags.length ? f.tags.slice() : []);
    var tagTxt = tags.join('·');
    var place = f.place || '사고 현장';
    var memo = String(f.memo || '').replace(/\s+/g, ' ').trim();
    var risk = 1;
    if (/전복|화재/.test(tagTxt + ' ' + memo)) risk = 3;
    else if (/추돌|정차|적재물|빙판|안개/.test(tagTxt + ' ' + memo)) risk = 2;
    var kindTxt = tags.length ? tagTxt : '사고';
    var head = '[' + (risk >= 3 ? '긴급' : '속보') + '] ' + place + ' ' + kindTxt + ' — 안전운전 안내';
    var parts = ['교통정보 안내 말씀드립니다.', place + ' 부근에서 ' + (tags.length ? (tagTxt + ' ') : '') + '사고가 접수되었습니다.'];
    if (memo) parts.push(memo.slice(0, 120) + (memo.length > 120 ? '…' : ''));
    parts.push('지나가는 차량은 속도를 줄이고 안전거리를 충분히 둔 뒤 우회해 주시기 바랍니다.');
    return { headline: head, summary: parts.join(' '), tags: tags, risk: risk, fallback: true, local: true };
  }
  function paintAiBox(a, pending) {
    var box = $('rkr-ai');
    if (!box) return;
    if (!a) { box.hidden = true; return; }
    box.hidden = false;
    box.setAttribute('data-ai', a.local ? (pending ? 'pending' : 'local') : 'ai');
    box.innerHTML = '<b>' + SVG.siren + '대문 TV 속보로 나갈 문장</b>'
      + '<span class="rkr-ai-h">' + esc(a.headline || '') + '</span>'
      + '<span>' + esc(a.summary || '') + '</span>'
      + '<em>' + (a.risk ? '위험도 ' + a.risk + '단계' : '') + (a.tags && a.tags.length ? ' · ' + esc(a.tags.join(' · ')) : '')
      + (pending ? ' · 즉시 자동 요약 · AI 분석 중…' : (a.local ? ' · 즉시 자동 요약' : (a.fallback ? ' · 서버 요약' : ' · AI 요약'))) + '</em>';
  }
  function needFocus(el, m) {
    try { if (m) toast(m); } catch (e0) {}
    msg(m || '');
    try {
      if (el) {
        el.focus();
        try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e1) { try { el.scrollIntoView(); } catch (e2) {} }
        el.classList.add('rkr-need');
        setTimeout(function () { try { el.classList.remove('rkr-need'); } catch (e3) {} }, 1400);
      }
    } catch (e4) {}
  }
  function analyze(manual) {
    var f = formVal();
    var box = $('rkr-ai');
    if (!f.place && !f.memo) {
      var pIn = $('rkr-place'), mIn = $('rkr-memo');
      var emptyP = !String((pIn || {}).value || '').trim();
      S.ai = null;
      if (box) box.hidden = true;
      needFocus(emptyP ? (pIn || mIn) : mIn, '사고 위치나 사고 내용을 먼저 적어 주세요.');
      return false;
    }
    var local = localAnalyze(f);
    S.ai = local;
    S.busy = 1;
    paintAiBox(local, true);   /* 탭 즉시 반응 — 위치·내용·유형으로 만든 안내방송 요약을 바로 보여 준다 */
    msg('');
    try { window.__rkrAi = { at: Date.now(), pending: true, place: f.place, tags: f.tags, local: local }; } catch (eW0) {}
    var finish = function (j) {
      S.busy = 0;
      if (j && j.ok && (j.summary || j.headline)) {
        j.local = false; S.ai = j;
        paintAiBox(j, false);
        try { window.__rkrAi = { at: Date.now(), pending: false, ok: true, ai: j }; } catch (eW1) {}
      } else {
        S.ai = local;
        paintAiBox(local, false);
        try { window.__rkrAi = { at: Date.now(), pending: false, ok: false, local: local }; } catch (eW2) {}
      }
    };
    var body = {
      place: f.place, text: f.memo, tags: f.tags,
      kind: S.tab === 'video' ? 'video' : 'text',
      lat: S.lat, lng: S.lng, thumb: S.thumb || ''
    };
    try {
      var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var to = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e0) {} finish(null); }, 8000);
      fetch(AI + '/api/report/analyze', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined
      }).then(function (r) { return r.json(); })
        .then(function (j) { clearTimeout(to); finish(j); })
        ['catch'](function () { clearTimeout(to); finish(null); });
    } catch (e) { finish(null); }
    return true;
  }
  function paintAi() {
    paintAiBox(S.ai, false);
  }

  /* ── 접수 ──────────────────────────────────────────────────────────── */
  function submit() {
    var f = formVal();
    if (!f.place && !f.memo) { msg('사고 위치나 사고 내용 중 하나는 꼭 적어 주세요.'); return false; }
    if (S.busy) { msg('AI 분석이 끝나면 저절로 올라갑니다. 잠시만요.'); return false; }
    var send = $('rkr-send');
    if (send) { send.disabled = true; send.textContent = '올리는 중…'; }
    msg('제보를 올리는 중입니다…');
    var doSave = function (sum, headline, tags) {
      var body = {
        kind: S.tab === 'video' ? 'video' : 'text',
        place: f.place, memo: f.memo, tags: (tags && tags.length ? tags : f.tags),
        lat: S.lat, lng: S.lng,
        summary: sum || '', title: headline || '', urgent: 1,
        reporter: f.name, tel: f.tel,
        media: S.tab === 'video' ? S.video : S.photo,
        thumb: S.thumb || ''
      };
      try {
        fetch(RK + '/api/report/save', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
        }).then(function (r) { return r.json(); })
          .then(function (j) {
            if (send) { send.disabled = false; send.textContent = '제보 올리기 — TV 1순위 송출'; }
            if (!j || !j.ok) {
              msg('올리지 못했습니다(' + ((j && j.error) || '오류') + '). 잠시 뒤 다시 눌러 주세요.');
              return;
            }
            S.id = j.id;
            S.recent = [];
            paintDone(j.id, { place: f.place, summary: sum || S.ai && S.ai.summary || f.memo, at: j.at, tags: body.tags });
            msg('');
            toast('사고제보 접수 완료 — 대문 TV 1순위 속보로 송출됩니다.');
            loadComments(j.id);
            paintRecent();
            /* 이 폰의 TV 가 바로 속보로 바뀌게(대문이 떠 있을 때) */
            try { if (window.rkTV611 && window.rkTV611.state().open) window.rkTV611.preempt({ id: j.id, title: headline || f.place + ' 사고 제보', place: f.place, summary: sum, tags: body.tags, at: j.at }); } catch (e0) {}
          })['catch'](function () {
            if (send) { send.disabled = false; send.textContent = '제보 올리기 — TV 1순위 송출'; }
            msg('연결이 끊겨 올리지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
          });
      } catch (e) {
        if (send) { send.disabled = false; send.textContent = '제보 올리기 — TV 1순위 송출'; }
        msg('올리지 못했습니다.');
      }
    };
    if (S.ai && S.ai.summary) { doSave(S.ai.summary, S.ai.headline, S.ai.tags); return true; }
    /* AI 분석을 아직 안 했으면 먼저 분석하고 그 요약으로 올린다 */
    try {
      fetch(AI + '/api/report/analyze', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ place: f.place, text: f.memo, tags: f.tags, kind: S.tab === 'video' ? 'video' : 'text', lat: S.lat, lng: S.lng, thumb: S.thumb || '' })
      }).then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok) { S.ai = j; paintAi(); doSave(j.summary, j.headline, j.tags); }
          else doSave(f.memo ? ('교통정보 안내 말씀드립니다. ' + (f.place || '') + ' 부근에서 ' + f.memo) : '', f.place, f.tags);
        })['catch'](function () { doSave('', f.place, f.tags); });
    } catch (e) { doSave('', f.place, f.tags); }
    return true;
  }

  /* ── 접수 완료 + 현장 실시간 댓글 ──────────────────────────────────── */
  function paintDone(id, info) {
    var d = $('rkr-done');
    if (!d) return;
    d.hidden = false;
    d.innerHTML =
      '<div class="rkr-done-hd">' + SVG.ok + '<b>접수되었습니다</b><em>' + esc(id) + '</em></div>'
      + '<div class="rkr-done-card"><b>' + esc(info.place || '위치 확인 중') + '</b>'
      + '<span>' + esc(String(info.summary || '').slice(0, 160)) + '</span>'
      + '<em>' + esc(info.at || '') + (info.tags && info.tags.length ? ' · ' + esc(info.tags.join(' · ')) : '') + '</em></div>'
      + '<p class="rkr-hint">대문 TV 1순위 속보로 송출됩니다. 재생이 끝나면 모니터 아래에 3분(180초) 속보 자막이 흐릅니다.</p>'
      + '<div class="rkr-comments" id="rkr-cm"><div class="rkr-cm-h">' + SVG.chat + '현장 실시간 댓글 <b id="rkr-cm-n">0</b></div>'
      + '<div class="rkr-cm-list" id="rkr-cm-list"><span class="rkr-cm-empty">첫 댓글을 남겨 보세요.</span></div>'
      + '<div class="rkr-cm-in"><input id="rkr-cm-name" type="text" maxlength="16" placeholder="이름(선택)" autocomplete="off">'
      + '<input id="rkr-cm-text" type="text" maxlength="200" placeholder="현장 상황 한 줄" autocomplete="off">'
      + '<button type="button" id="rkr-cm-send">올리기</button></div></div>';
    var b = $('rkr-cm-send');
    if (b) b.addEventListener('click', function (ev) { ev.preventDefault(); sendComment(id); });
    var t = $('rkr-cm-text');
    if (t) t.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); sendComment(id); } });
  }
  function loadComments(id) {
    try {
      fetch(RK + '/api/report/comment?id=' + encodeURIComponent(id) + '&_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) { paintComments((j && j.items) || []); })['catch'](function () {});
    } catch (e) {}
  }
  function paintComments(items) {
    var l = $('rkr-cm-list'), n = $('rkr-cm-n');
    if (n) n.textContent = String(items.length);
    if (!l) return;
    if (!items.length) { l.innerHTML = '<span class="rkr-cm-empty">첫 댓글을 남겨 보세요.</span>'; return; }
    l.innerHTML = items.slice(-20).map(function (c) {
      return '<div class="rkr-cm-i"><b>' + esc(c.n || '현장 목격') + '</b><span>' + esc(c.t || '') + '</span><em>' + esc(c.at || '') + '</em></div>';
    }).join('');
    l.scrollTop = l.scrollHeight;
  }
  function sendComment(id) {
    var name = String(($('rkr-cm-name') || {}).value || '').trim();
    var text = String(($('rkr-cm-text') || {}).value || '').trim();
    if (!text) return false;
    try {
      fetch(RK + '/api/report/comment', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: id, name: name, text: text })
      }).then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok) {
            var box = $('rkr-cm-text'); if (box) box.value = '';
            loadComments(id);
            return;
          }
          toast(j && j.blocked ? '유해·광고 댓글로 자동 차단되었습니다.' : '댓글을 올리지 못했습니다.');
        })['catch'](function () { toast('댓글을 올리지 못했습니다.'); });
    } catch (e) {}
    return true;
  }

  /* ── 최근 제보(공개) 목록 ──────────────────────────────────────────── */
  function paintRecent() {
    var box = $('rkr-recent');
    if (!box) return;
    if (!S.recent.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="rkr-rc-h">최근 제보 · 현장 댓글</div>'
      + S.recent.map(function (it) {
        return '<button type="button" class="rkr-rc" data-id="' + esc(it.id) + '">'
          + '<b>' + esc(it.place || it.title || '제보') + '</b>'
          + '<span>' + esc(String(it.summary || '').slice(0, 90)) + '</span>'
          + '<em>' + esc(it.at || '') + ' · 댓글 ' + (it.comments || 0) + (it.held ? ' · 내림' : '') + '</em></button>';
      }).join('');
    [].slice.call(box.querySelectorAll('.rkr-rc')).forEach(function (b) {
      b.addEventListener('click', function (ev) { ev.preventDefault(); showDetail(this.getAttribute('data-id')); });
    });
  }
  function fetchRecent() {
    try {
      fetch(RK + '/api/report/recent?_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) { S.recent = (j && j.items) || []; paintRecent(); })['catch'](function () {});
    } catch (e) {}
  }
  function showDetail(id) {
    if (!id) return false;
    S.id = id;
    paintDone(id, { place: '제보 ' + id, summary: '현장 댓글을 불러오는 중입니다.', at: '' });
    fetch(RK + '/api/report/recent?_=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var it = ((j && j.items) || []).filter(function (x) { return x.id === id; })[0];
        if (it) paintDone(id, it);
      })['catch'](function () {});
    loadComments(id);
    return true;
  }

  /* ── 개통 ──────────────────────────────────────────────────────────── */
  function boot() {
    buildSos();
    buildReport();
    fetchRecent();
    /* 비상콜 — 앱 어디서든 openCallAsk 로 들어오면 이 통합 화면을 연다 */
    try {
      if (typeof window.openCallAsk === 'function' && !window.openCallAsk.__rkr) {
        var orig = window.openCallAsk;
        var wrapped = function (ev) {
          try { if (ev && ev.preventDefault) ev.preventDefault(); } catch (e0) {}
          try { if (typeof closeGuideSheet === 'function') closeGuideSheet(); } catch (e1) {}
          openSos();
          return true;
        };
        wrapped.__rkr = 1;
        wrapped.__orig = orig;
        window.openCallAsk = wrapped;
      }
    } catch (e2) {}
    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      try { if ($('rkr-sos') && !$('rkr-sos').hidden) { closeSos(); return; } } catch (e3) {}
      try { if ($('rkr-sheet') && !$('rkr-sheet').hidden) closeReport(); } catch (e4) {}
    }, true);
  }

  window.rkReportOpen = openReport;
  window.rkReportClose = closeReport;
  window.rkEmergencyOpen = openSos;
  window.rkEmergencyClose = closeSos;
  window.rkReport611 = {
    open: openReport, close: closeReport, state: function () {
      return {
        open: !!($('rkr-sheet') && !$('rkr-sheet').hidden),
        sos: !!($('rkr-sos') && !$('rkr-sos').hidden),
        tab: S.tab, id: S.id, ai: !!S.ai, video: S.video.length, photo: S.photo.length, recent: S.recent.length
      };
    },
    submit: submit, analyze: analyze
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); });
  else setTimeout(boot, 0);
})();
