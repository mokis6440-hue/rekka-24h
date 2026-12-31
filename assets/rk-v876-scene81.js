/*! rk-v876-scene81.js — 81번 [작업중] 현장 원스톱 (로컬 미리보기 전용 · 커밋·배포 금지)
   ──────────────────────────────────────────────────────────────────────────
   흐름: 연속 촬영(프로 현장 카메라) → 사건별 자동 보관함 + AI 판독 초안 → 요금표 연결
         → 구난·특수작업 동의서(파손 면책 · 부가세 별도/포함 · 손가락 서명) → 완성 PNG 자동 합성
   · 홈 캐러셀 [작업중] 현장 원스톱 위젯(wipscene81) 1장 추가(기존 위젯·순서 무변경)
   · [작업중] 대화방 [+] 첨부 패널의 «카메라» 선택 → 이 화면 직행(훅)
   · 카메라: 둥근 카드 뷰파인더 + 큰 원형 셔터 · 3×3 격자 · 수평계(DeviceOrientation, 미지원 시 정적 기준선)
            · 0.6×/1×/2× 줌(트랙 zoom 지원 시 하드웨어 · 미지원 시 프리뷰 스케일 소프트웨어)
            · 플래시(토치) 토글(미지원 기기는 솔직하게 안내) · 사진/동영상 전환 · 우하단 최근 썸네일
            · 가로 회전(@media landscape) 시 셔터·줌·모드가 우측 레일로 정렬
            · getUserMedia 불가/거부 시 «모의 카메라 스트림»(캔버스) 폴백 — 뷰파인더에 배지로 명시
   · AI 판독: 로컬 미리보기에서는 «모의 판독» 배지로 명시한 폴백. ?vision=live 일 때만
     기존 /api/vision 으로 업로드(실패 시 모의 판독 폴백) — 모든 칸 직접 수정 가능
   · 검증 API: window.__rk876 = { version, WAIVER, state(), open(), close(), goto(v), back(),
       ensureWidget(), takePhoto(), setMode(m), setZoom(z), toggleGrid(), toggleLevel(), toggleTorch(),
       simTilt(deg), clearTilt(), newCase(), selectCase(i), setAmount(v), setVat(m), saveCert(), shareCert() }
   ────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk876 && window.__rk876.version === '876') return;

  var VERSION = '876';
  var WIP_KEY = 'wipscene81';
  var API = String(window.RK44_API_BASE || 'https://rekka-ai-proxy.mokis6440.workers.dev').replace(/\/+$/, '');
  var WAIVER_TITLE = '[작업 중 파손 면책 동의]';
  var WAIVER_BODY = '구난·견인 작업 중 불가피하게 발생하는 피견인 차량·적재물의 추가 파손에 대해 당사의 고의 또는 중대한 과실이 없는 한 책임을 지지 않으며, 이의를 제기하지 않음에 동의합니다.';
  var MOCK_AI = {
    plate: '87더9902',
    un: 'UN 1830 (황산) · UN 2031 (질산)',
    cargo: '유해화학물질 탱크 · 위험물 표지',
    damage: '전도(좌측 기울음) · 적재함 파손',
    equip: '크레인 · 구난장비 2대(윈치 포함) · 기능인력 1명',
    client: '비앤디하이텍 · 현장 담당자'
  };
  var DRAFT_KEYS = ['plate', 'un', 'cargo', 'damage', 'equip', 'client', 'place'];
  var FEE_ROWS = [
    ['1구간', '2.5톤 미만', '72,200'],
    ['2구간', '2.5~4톤 미만', '100,300'],
    ['3구간', '4~8톤 미만', '128,000'],
    ['4구간', '8~12톤 미만', '154,400'],
    ['5구간', '12톤 이상', '174,500']
  ];
  var LOG_KEY = 'local';

  function blankDraft() { return { plate: '', un: '', cargo: '', damage: '', equip: '', client: '', place: '' }; }
  function cloneNums(o) { try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; } }

  var S = {
    built: false, open: false, opens: 0, closes: 0,
    view: 'camera', nav: ['camera'],
    subByView: { camera: '연속 촬영 → 요금표 → 구난동의서', album: '사건 보관함 · AI 판독 초안', fee: '표준 요금표 연결', consent: '구난·특수작업 동의서', cert: '완성 PNG 저장 · 공유' },
    cam: {
      prepared: false, livestream: 'none', fallbackReason: '', stream: null, track: null,
      mode: 'photo', grid: true, levelOn: true, levelMode: 'waiting', tilt: null, tiltSim: null,
      zoom: 1, zoomMode: 'sw', torch: false, torchSupported: false, zoomCap: null, rot: false,
      recording: false, recStart: 0, recDur: 0, recTimer: 0,
      rafOn: false, raf: 0, frames: 0, busy: false, lastShutter: null, orientSeen: 0, tiltTimer: 0
    },
    sig: { ctx: null, ready: false, dpr: 1, hasStroke: false, drawing: false, lx: 0, ly: 0 },
    /* v886 105 — 음성 녹음 동의(서명 대체 가능) */
    voice: { state: 'idle', mr: null, stream: null, chunks: [], blob: null, url: '', dur: 0, elapsed: 0, startAt: 0, timer: 0, audio: null, msg: '' },
    /* v886 106 — 저장 미리보기 모달 */
    savePrev: { open: false, title: '', sub: '', filename: '', dataUrl: '' },
    cases: [], curCase: -1, caseSeq: 0, shotSeq: 0,
    analyzing: 0, aiMode: /[?&]vision=live\b/.test(location.search) ? 'live' : 'mock',
    consent: { vat: 'ex', amount: '', signed: false, ts: '', certDataUrl: '', certMeta: null },
    counts: { captures: 0, photos: 0, videos: 0, videoStarts: 0, videoStops: 0, casesCreated: 0, uploads: 0, aiRuns: 0, aiMock: 0, aiLive: 0, certs: 0, feeOpens: 0, consentOpens: 0, albumOpens: 0, histBacks: 0, entriesFromChat: 0, entriesFromWidget: 0, shares: 0, shareFallback: 0, torchTaps: 0, gridTaps: 0, levelTaps: 0, zoomTaps: 0, modeTaps: 0, voiceStarts: 0, voiceStops: 0, voiceDeletes: 0, voicePlays: 0, savePreviews: 0, savePreviewSaves: 0 },
    toast: { text: '', at: 0, hidden: true }, toastTimer: 0,
    lastAct: null, widget: { added: false }
  };

  /* ── 0. 작은 도구 ──────────────────────────────────────────────────────── */
  function now() { return Date.now(); }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function qsel(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qall(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function fmtTs(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function fmtDate(d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function fmtTime(d) { d = d || new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function digits(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }
  function money(n) { var v = Number(n) || 0; return v.toLocaleString('en-US'); }
  function pulse() {
    try { if (window.RkAuroraShell && window.RkAuroraShell.pulse) return window.RkAuroraShell.pulse(); } catch (e0) {}
    try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(8); } catch (e1) {}
    return false;
  }
  function rectOf(el) {
    if (!el) return null;
    try { var r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; } catch (e) { return null; }
  }
  function setAct(type, extra) {
    var o = { type: type, at: now() };
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) o[k] = extra[k];
    S.lastAct = o;
  }

  function toast(msg) {
    var t = id('rk876Toast'); if (!t) return;
    t.textContent = String(msg || ''); t.hidden = false;
    S.toast = { text: String(msg || ''), at: now(), hidden: false };
    clearTimeout(S.toastTimer);
    S.toastTimer = setTimeout(function () { t.hidden = true; S.toast.hidden = true; }, 2400);
  }

  /* ── 1. 상태 도우미 ────────────────────────────────────────────────────── */
  function curCase() { return (S.curCase >= 0 && S.cases[S.curCase]) ? S.cases[S.curCase] : null; }
  function ensureCase() {
    if (curCase()) return curCase();
    return newCase(true);
  }
  function newCase(silent) {
    S.caseSeq++;
    var c = { id: 'case' + S.caseSeq, no: S.caseSeq, title: '사건 ' + S.caseSeq, createdAt: now(), createdLabel: fmtDate(), items: [], draft: blankDraft(), edited: {}, aiDone: false, aiAt: 0, aiMock: true };
    S.cases.push(c); S.curCase = S.cases.length - 1; S.counts.casesCreated++;
    if (!silent) { renderAlbum(); updateThumb(); toast('새 사건 ' + c.no + '을 시작했어요'); }
    setAct('new-case', { id: c.id });
    return c;
  }
  function selectCase(i) {
    if (i < 0 || i >= S.cases.length) return false;
    S.curCase = i; renderAlbum(); updateThumb(); setAct('select-case', { i: i });
    return true;
  }
  function computeMoney() {
    var d = digits(S.consent.amount); var a = d ? Number(d) : 0;
    var ex = S.consent.vat !== 'in';
    var supply, vat, total;
    if (ex) { supply = a; vat = Math.round(a * 0.1); total = a + vat; }
    else { total = a; supply = Math.round(a / 1.1); vat = total - supply; }
    return { amount: a, digits: d, vatMode: ex ? 'ex' : 'in', supply: supply, vat: vat, total: total, valid: a > 0 };
  }

  /* ── 2. DOM 만들기 ─────────────────────────────────────────────────────── */
  var SVG_BACK = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5.5 8.5 12 15 18.5"/></svg>';
  var SVG_GRID = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="2.5"/><path d="M9 3.5v17M15 3.5v17M3.5 9h17M3.5 15h17"/></svg>';
  var SVG_LEVEL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M2.5 12h19M12 8.5v7M6.5 10.5v3M17.5 10.5v3"/></svg>';
  var SVG_FLASH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 5 13h6l-1 9 9-12h-6l0-8z"/></svg>';

  function feeRowsHtml() {
    var h = '<table class="rk876-fee-table"><thead><tr><th>구간</th><th>기준 (총중량)</th><th>10km 기준</th></tr></thead><tbody>';
    for (var i = 0; i < FEE_ROWS.length; i++) {
      h += '<tr><td>' + FEE_ROWS[i][0] + '</td><td><small>' + FEE_ROWS[i][1] + '</small></td><td>' + FEE_ROWS[i][2] + '원</td></tr>';
    }
    return h + '</tbody></table>';
  }

  var ROOT_HTML = ''
    + '<header class="rk-shell-topbar rk876-top" id="rk876Top">'
    +   '<button type="button" class="rk-shell-backbtn" id="rk876TopBack" aria-label="뒤로 — 현장 원스톱">' + SVG_BACK + '</button>'
    +   '<div class="rk876-id"><b class="rk876-tit">현장 원스톱</b><span class="rk876-sub" id="rk876Sub">연속 촬영 → 요금표 → 구난동의서</span></div>'
    +   '<span class="rk876-loc" id="rk876Loc">현위치</span>'
    + '</header>'
    + '<div class="rk876-stage" id="rk876Stage">'

    /* ① 카메라 */
    +   '<section class="rk876-view rk876-view-camera" data-view="camera">'
    +     '<div class="rk876-camwrap">'
    +       '<div class="rk876-finder" id="rk876Finder">'
    +         '<canvas class="rk876-media" id="rk876View" aria-label="현장 카메라 미리보기"></canvas>'
    +         '<video class="rk876-media rk876-zoom-anim" id="rk876Vid" muted playsinline autoplay hidden></video>'
    +         '<div class="rk876-grid" id="rk876Grid" aria-hidden="true"></div>'
    +         '<div class="rk876-level" id="rk876Level" aria-hidden="true">'
    +           '<div class="rk876-lvl-rot" id="rk876LvlRot"><span class="rk876-lvl-line"></span><span class="rk876-lvl-tick l"></span><span class="rk876-lvl-tick r"></span></div>'
    +           '<span class="rk876-level-reticle">+</span>'
    +         '</div>'
    +         '<div class="rk876-finder-top">'
    +           '<span class="rk876-badge is-mock" id="rk876SrcBadge">모의 카메라 스트림</span>'
    +           '<span class="rk876-badge" id="rk876LevelBadge">수평계 확인 중…</span>'
    +         '</div>'
    +         '<div class="rk876-finder-bot">'
    +           '<span class="rk876-badge is-soft" id="rk876ZoomBadge">1× · 소프트웨어 줌</span>'
    +           '<span class="rk876-badge rk876-badge-rec" id="rk876RecBadge" hidden><i></i><span id="rk876RecTime">REC 0:00</span></span>'
    +         '</div>'
    +         '<button type="button" class="rk876-thumb" id="rk876Thumb" aria-label="최근 촬영 — 사건 보관함 열기">'
    +           '<img id="rk876ThumbImg" alt="" hidden><span class="rk876-thumb-empty" id="rk876ThumbEmpty">▣</span>'
    +         '</button>'
    +         '<i class="rk876-thumb-cnt is-zero" id="rk876CaseCnt">0</i>'
    +         '<div class="rk876-flash" id="rk876Flash" aria-hidden="true"></div>'
    +       '</div>'
    +       '<div class="rk876-rail" id="rk876Rail">'
    +         '<div class="rk876-rail-row rk876-rail-a">'
    +           '<div class="rk876-modeswitch" role="tablist" aria-label="촬영 모드">'
    +             '<button type="button" class="rk876-mode is-on" data-mode="photo" role="tab" aria-selected="true">사진</button>'
    +             '<button type="button" class="rk876-mode" data-mode="video" role="tab" aria-selected="false">동영상</button>'
    +           '</div>'
    +           '<div class="rk876-zoomchips" role="group" aria-label="줌">'
    +             '<button type="button" class="rk876-zoom" data-zoom="0.6">0.6×</button>'
    +             '<button type="button" class="rk876-zoom is-on" data-zoom="1">1×</button>'
    +             '<button type="button" class="rk876-zoom" data-zoom="2">2×</button>'
    +           '</div>'
    +         '</div>'
    +         '<div class="rk876-rail-row rk876-rail-b">'
    +           '<button type="button" class="rk876-tog is-on" id="rk876GridBtn" aria-pressed="true"><em>' + SVG_GRID + '</em><span>격자</span></button>'
    +           '<button type="button" class="rk876-tog is-on" id="rk876LevelBtn" aria-pressed="true"><em>' + SVG_LEVEL + '</em><span>수평계</span></button>'
    +           '<button type="button" class="rk876-tog" id="rk876TorchBtn" aria-pressed="false"><em>' + SVG_FLASH + '</em><span id="rk876TorchLb">플래시</span></button>'
    +           '<button type="button" class="rk876-tog rk876-rotbtn" id="rk876RotBtn" aria-pressed="false" aria-label="가로 촬영 모드 — 화면을 90도 돌려 가로 프로 카메라로 봅니다"><em>↔</em><span id="rk876RotLb">가로</span></button>'
    +         '</div>'
    +         '<div class="rk876-rail-row rk876-rail-c">'
    +           '<button type="button" class="rk876-shutter" id="rk876Shutter" aria-label="촬영"><span class="rk876-shutter-in" id="rk876ShutterIn"></span></button>'
    +           '<span class="rk876-shutter-lb" id="rk876ShutterLb">탭해서 촬영</span>'
    +         '</div>'
    +         '<div class="rk876-actions">'
    +           '<button type="button" class="rk876-a" id="rk876GoFee">요금표 연결</button>'
    +           '<button type="button" class="rk876-a rk876-a-pri" id="rk876GoConsent">구난동의서 생성</button>'
    +         '</div>'
    +       '</div>'
    +     '</div>'
    +   '</section>'

    /* ② 사건 보관함 + AI 판독 초안 */
    +   '<section class="rk876-view rk876-view-album" data-view="album" hidden>'
    +     '<div class="rk876-casebar" id="rk876CaseBar" aria-label="사건 선택"></div>'
    +     '<div class="rk876-scroll" id="rk876AlbumScroll">'
    +       '<div class="rk876-sec-hd"><b>사건 보관함</b><span id="rk876AlbumMeta"></span><button type="button" class="rk876-upload-btn" id="rk876AlbumUploadBtn">＋ 사진 추가</button><input type="file" id="rk876AlbumUpload" accept="image/*" multiple hidden></div>'
    +       '<div class="rk876-album-grid" id="rk876AlbumGrid"></div>'
    +       '<div class="rk876-sec-hd"><b>AI 판독 초안</b><span class="rk876-ai-badge" id="rk876AiBadge">모의 판독</span></div>'
    +       '<p class="rk876-ai-note" id="rk876AiState">촬영하면 자동으로 채워져요</p>'
    +       '<p class="rk876-ai-note">사진에서 자동으로 채운 초안이에요. 모든 칸은 직접 수정할 수 있어요.</p>'
    +       '<div class="rk876-form">'
    +         '<label for="rk876FPlate">차량번호<input id="rk876FPlate" class="rk876-finput" data-f="plate" type="text" placeholder="예: 12가3456" autocomplete="off"></label>'
    +         '<label for="rk876FUn">UN 위험물 표찰<input id="rk876FUn" class="rk876-finput" data-f="un" type="text" placeholder="예: UN 1830 (황산)" autocomplete="off"></label>'
    +         '<label for="rk876FCargo">화물/특장 라벨<input id="rk876FCargo" class="rk876-finput" data-f="cargo" type="text" placeholder="예: 유해화학물질 탱크" autocomplete="off"></label>'
    +         '<label for="rk876FDamage">파손·전도 상태<input id="rk876FDamage" class="rk876-finput" data-f="damage" type="text" placeholder="예: 전도 · 적재함 파손" autocomplete="off"></label>'
    +         '<label for="rk876FEquip">권장 투입 장비<input id="rk876FEquip" class="rk876-finput" data-f="equip" type="text" placeholder="예: 크레인 · 구난장비 2대" autocomplete="off"></label>'
    +         '<label for="rk876FClient">상호 / 고객<input id="rk876FClient" class="rk876-finput" data-f="client" type="text" placeholder="예: 업체명 · 담당자" autocomplete="off"></label>'
    +         '<label for="rk876FPlace">사고 장소<input id="rk876FPlace" class="rk876-finput" data-f="place" type="text" placeholder="예: 현장 주소" autocomplete="off"></label>'
    +       '</div>'
    +     '</div>'
    +     '<div class="rk876-actions">'
    +       '<button type="button" class="rk876-a" id="rk876AlbumFee">요금표 연결</button>'
    +       '<button type="button" class="rk876-a rk876-a-pri" id="rk876AlbumConsent">구난동의서 생성</button>'
    +     '</div>'
    +   '</section>'

    /* ③ 요금표 연결 */
    +   '<section class="rk876-view rk876-view-fee" data-view="fee" hidden>'
    +     '<div class="rk876-scroll" id="rk876FeeScroll">'
    +       '<div class="rk876-sec-hd"><b>표준 요금표 연결</b><span class="rk876-ai-badge">미리보기</span></div>'
    +       '<div class="rk876-fee-card">'
    +         '<span class="rk876-fee-note"><b>국토교통부 신고운임 (2020.10.1 시행)</b> · 10km 구간 기준이에요. 거리·톤수가 바뀌면 요금도 달라져요.</span>'
    +         feeRowsHtml()
    +       '</div>'
    +       '<div class="rk876-fee-card">'
    +         '<div class="rk876-sec-hd"><b>이 사건에서 불러온 내용</b></div>'
    +         '<div class="rk876-fee-draft" id="rk876FeeDraft"></div>'
    +       '</div>'
    +       '<div class="rk876-fee-card">'
    +         '<span class="rk876-fee-note">· 크레인 · 인양 · 윈치 등 특수작업은 현장에서 사전 합의한 <b>총 작업 비용</b>으로 동의서에 적어요.<br>· 실제 정밀 계산은 앱의 표준 요금표(?view=fee)와 연결되며, 이 화면은 미리보기 연결이에요.</span>'
    +       '</div>'
    +     '</div>'
    +     '<div class="rk876-actions">'
    +       '<button type="button" class="rk876-a" id="rk876FeeBack">← 보관함</button>'
    +       '<button type="button" class="rk876-a rk876-a-pri" id="rk876FeeConsent">구난동의서로 →</button>'
    +     '</div>'
    +   '</section>'

    /* ④ 구난·특수작업 동의서 */
    +   '<section class="rk876-view rk876-view-consent" data-view="consent" hidden>'
    +     '<div class="rk876-scroll" id="rk876ConsentScroll">'
    +       '<div class="rk876-consent-hd"><h2>구난·특수작업 동의서</h2><p>전국렉카연대 · 현장 전자 서명 · <span id="rk876ConsentDate"></span></p></div>'
    +       '<div class="rk876-card">'
    +         '<div class="rk876-row"><span class="lbl">차량번호</span><span class="val plate" id="rk876CRPlate">미확인</span></div>'
    +         '<div class="rk876-row"><span class="lbl">상호 / 고객</span><span class="val" id="rk876CRClient">-</span></div>'
    +         '<div class="rk876-row"><span class="lbl">사고 장소</span><span class="val" id="rk876CRPlace">-</span></div>'
    +         '<div class="rk876-row"><span class="lbl">투입 장비</span><span class="val" id="rk876CREquip">-</span></div>'
    +         '<div class="rk876-row"><span class="lbl">작업 일시</span><span class="val" id="rk876CRDate"></span></div>'
    +         '<div class="rk876-haz" id="rk876CHazBox" hidden>유해화학물질 적재: <span id="rk876CRHaz"></span></div>'
    +       '</div>'
    +       '<div class="rk876-card">'
    +         '<div class="rk876-pricebox">'
    +           '<div class="sub">사전 합의 총 작업 비용</div>'
    +           '<div class="big" id="rk876PriceDisp">금액을 입력하세요</div>'
    +           '<div class="sub" id="rk876VatDisp">부가세 별도/포함을 골라 주세요</div>'
    +         '</div>'
    +         '<label for="rk876Amount">총 작업 비용 (원)</label>'
    +         '<input id="rk876Amount" type="text" inputmode="numeric" placeholder="예: 7500000" autocomplete="off">'
    +         '<div class="rk876-seg" role="group" aria-label="부가세 기준">'
    +           '<button type="button" id="rk876VatEx" class="is-on" aria-pressed="true">부가세 별도</button>'
    +           '<button type="button" id="rk876VatIn" aria-pressed="false">부가세 포함</button>'
    +         '</div>'
    +         '<p class="rk876-agree" id="rk876AgreeTxt"></p>'
    +         '<div class="rk876-waiver" id="rk876Waiver">'
    +           '<strong id="rk876WaiverTitle">' + esc(WAIVER_TITLE) + '</strong>'
    +           '<p id="rk876WaiverBody">' + esc(WAIVER_BODY) + '</p>'
    +         '</div>'
    +       '</div>'
    +       '<div class="rk876-card">'
    +         '<div class="rk876-sig-head"><strong>현장 확인자 / 차주 서명</strong><span>손가락으로 크게 서명해 주세요</span></div>'
    +         '<label for="rk876SignerName">성명 (관계: 차주 / 기사 / 업체 담당자)</label>'
    +         '<input id="rk876SignerName" type="text" placeholder="예: 레키친구 (기사)" autocomplete="off">'
    +         '<label for="rk876SignerPhone">연락처 (선택)</label>'
    +         '<input id="rk876SignerPhone" type="tel" placeholder="예: 010-0000-0000" autocomplete="off">'
    +         '<label>전자 서명란</label>'
    +         '<div class="rk876-sigwrap"><canvas id="rk876Sig"></canvas><div class="rk876-sighint" id="rk876SigHint">여기에 손가락으로 서명하세요</div></div>'
    +         '<div class="rk876-voice" id="rk876Voice">'
    +           '<button type="button" class="rk876-voicebtn" id="rk876VoiceBtn" aria-pressed="false">🎙️ 음성 녹음 동의</button>'
    +           '<div class="rk876-voice-done" id="rk876VoiceDone" hidden>'
    +             '<span class="rk876-voice-ok" id="rk876VoiceAttach"><i></i>음성 동의 첨부됨</span>'
    +             '<button type="button" class="rk876-voice-mini" id="rk876VoicePlay">▶ 다시 듣기</button>'
    +             '<button type="button" class="rk876-voice-mini rk876-voice-del" id="rk876VoiceDel">삭제</button>'
    +           '</div>'
    +           '<div class="rk876-voice-msg" id="rk876VoiceMsg" hidden></div>'
    +         '</div>'
    +         '<div class="rk876-err" id="rk876Err"></div>'
    +         '<div class="rk876-btnrow">'
    +           '<button type="button" class="sec" id="rk876SigClear">지우기</button>'
    +           '<button type="button" class="ok" id="rk876SigSave">저장·확인서 생성</button>'
    +         '</div>'
    +       '</div>'
    +     '</div>'
    +   '</section>'

    /* ⑤ 완성 PNG 확대 미리보기 */
    +   '<section class="rk876-view rk876-view-cert" data-view="cert" hidden>'
    +     '<div class="rk876-cert-stage">'
    +       '<div class="rk876-cert-scroll" id="rk876CertScroll"><img id="rk876CertImg" alt="완성된 구난·특수작업 동의서"></div>'
    +       '<div class="rk876-cert-hint" id="rk876CertHint">탭하면 확대 · 다시 탭하면 원래 크기</div>'
    +     '</div>'
    +     '<div class="rk876-actions">'
    +       '<a class="rk876-a rk876-a-save" id="rk876CertSave" download="구난특수작업동의서.png" href="#">이미지 저장</a>'
    +       '<button type="button" class="rk876-a" id="rk876CertShare">공유</button>'
    +     '</div>'
    +   '</section>'

    /* 사진 확대(라이트박스) · 토스트 */
    +   '<div class="rk876-lightbox" id="rk876Lightbox" hidden role="dialog" aria-label="촬영 사진 크게 보기">'
    +     '<img id="rk876LbImg" alt="">'
    +     '<div class="rk876-lb-meta"><span id="rk876LbMeta"></span><button type="button" class="rk876-lb-close" id="rk876LbClose">닫기</button></div>'
    +   '</div>'
    +   '<div class="rk876-toast" id="rk876Toast" role="status" aria-live="polite" hidden></div>'
    + '</div>'
    + '<footer class="rk876-foot rk-shell-foot"><button type="button" class="rk-shell-back" id="rk876Back">← 뒤로</button></footer>';

  function buildDom() {
    if (S.built) return;
    S.built = true;
    var root = document.createElement('div');
    root.id = 'rk876Root';
    root.className = 'rk-shell rk-shell-light rk876-root';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', '현장 원스톱 — 연속 촬영 · 요금표 · 구난동의서');
    root.innerHTML = ROOT_HTML;
    document.body.appendChild(root);

    /* 뒤로 (상단 ← · 하단 ← 뒤로) → LIFO history.back */
    var tb = id('rk876TopBack'), bb = id('rk876Back');
    if (tb) tb.addEventListener('click', function (e) { e.preventDefault(); requestBack(); });
    if (bb) bb.addEventListener('click', function (e) { e.preventDefault(); requestBack(); });

    /* 카메라 */
    var sh = id('rk876Shutter');
    if (sh) sh.addEventListener('click', function (e) { e.preventDefault(); onShutter(); });
    qall('.rk876-mode').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); setMode(b.getAttribute('data-mode')); }); });
    qall('.rk876-zoom').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); setZoom(Number(b.getAttribute('data-zoom')) || 1); }); });
    var gb = id('rk876GridBtn'); if (gb) gb.addEventListener('click', function (e) { e.preventDefault(); toggleGrid(); });
    var lb = id('rk876LevelBtn'); if (lb) lb.addEventListener('click', function (e) { e.preventDefault(); toggleLevel(); });
    var tcb = id('rk876TorchBtn'); if (tcb) tcb.addEventListener('click', function (e) { e.preventDefault(); toggleTorch(); });
    var rtb = id('rk876RotBtn'); if (rtb) rtb.addEventListener('click', function (e) { e.preventDefault(); toggleRot(); });
    var th = id('rk876Thumb'); if (th) th.addEventListener('click', function (e) { e.preventDefault(); goto('album'); });

    /* 1탭 버튼 */
    var gf = id('rk876GoFee'); if (gf) gf.addEventListener('click', function (e) { e.preventDefault(); openFee(); });
    var gc = id('rk876GoConsent'); if (gc) gc.addEventListener('click', function (e) { e.preventDefault(); openConsent(); });
    var af = id('rk876AlbumFee'); if (af) af.addEventListener('click', function (e) { e.preventDefault(); openFee(); });
    var ac = id('rk876AlbumConsent'); if (ac) ac.addEventListener('click', function (e) { e.preventDefault(); openConsent(); });
    var fb = id('rk876FeeBack'); if (fb) fb.addEventListener('click', function (e) { e.preventDefault(); requestBack(); });
    var fc = id('rk876FeeConsent'); if (fc) fc.addEventListener('click', function (e) { e.preventDefault(); openConsent(); });

    /* 사건 칩 · 앨범 그리드 (위임) */
    var cb = id('rk876CaseBar');
    if (cb) cb.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var chip = t.closest('.rk876-casechip');
      if (!chip) return;
      e.preventDefault(); pulse();
      if (chip.getAttribute('data-new') === '1') { newCase(); return; }
      selectCase(Number(chip.getAttribute('data-case')));
    });
    var ag = id('rk876AlbumGrid');
    if (ag) ag.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk876EmptyUpload')) { e.preventDefault(); var f = id('rk876AlbumUpload'); if (f) f.click(); return; }
      var shot = t.closest('.rk876-shot');
      if (!shot) return;
      e.preventDefault(); openLightbox(shot.getAttribute('data-shot'));
    });
    var ub = id('rk876AlbumUploadBtn');
    if (ub) ub.addEventListener('click', function (e) { e.preventDefault(); var f = id('rk876AlbumUpload'); if (f) f.click(); });
    var up = id('rk876AlbumUpload');
    if (up) up.addEventListener('change', function () {
      var fs = up.files ? Array.prototype.slice.call(up.files) : [];
      if (fs.length) ingestUpload(fs);
      try { up.value = ''; } catch (e0) {}
    });

    /* AI 초안 입력칸 — 직접 수정 */
    qall('.rk876-finput').forEach(function (inp) {
      inp.addEventListener('input', function () {
        var c = ensureCase(); var k = inp.getAttribute('data-f'); if (!k) return;
        c.draft[k] = inp.value; c.edited[k] = true;
        setAct('draft-edit', { f: k });
      });
    });

    /* 동의서 금액 · 부가세 */
    var amt = id('rk876Amount');
    if (amt) amt.addEventListener('input', function () {
      var d = digits(amt.value);
      S.consent.amount = d;
      var fmt = d ? money(Number(d)) : '';
      if (amt.value !== fmt) amt.value = fmt;
      paintConsentCalc();
      setAct('amount', { digits: d });
    });
    var vex = id('rk876VatEx'), vin = id('rk876VatIn');
    if (vex) vex.addEventListener('click', function (e) { e.preventDefault(); setVat('ex'); });
    if (vin) vin.addEventListener('click', function (e) { e.preventDefault(); setVat('in'); });

    /* 서명 캔버스 */
    var sig = id('rk876Sig');
    if (sig) {
      if (window.PointerEvent) {
        sig.addEventListener('pointerdown', function (e) { e.preventDefault(); sigStart(e); });
        sig.addEventListener('pointermove', function (e) { if (S.sig.drawing) { e.preventDefault(); sigMove(e); } });
        window.addEventListener('pointerup', function () { sigEnd(); });
        window.addEventListener('pointercancel', function () { sigEnd(); });
      } else {
        sig.addEventListener('touchstart', function (e) { e.preventDefault(); sigStart(e); }, { passive: false });
        sig.addEventListener('touchmove', function (e) { if (S.sig.drawing) { e.preventDefault(); sigMove(e); } }, { passive: false });
        sig.addEventListener('touchend', function () { sigEnd(); });
        sig.addEventListener('mousedown', function (e) { e.preventDefault(); sigStart(e); });
        window.addEventListener('mousemove', function (e) { if (S.sig.drawing) sigMove(e); });
        window.addEventListener('mouseup', function () { sigEnd(); });
      }
    }
    var sc = id('rk876SigClear'); if (sc) sc.addEventListener('click', function (e) { e.preventDefault(); clearSig(); });
    var ss = id('rk876SigSave'); if (ss) ss.addEventListener('click', function (e) { e.preventDefault(); saveCert(); });

    /* v886 105 — 음성 녹음 동의 버튼 */
    var vb = id('rk876VoiceBtn'); if (vb) vb.addEventListener('click', function (e) { e.preventDefault(); onVoiceBtn(); });
    var vpb = id('rk876VoicePlay'); if (vpb) vpb.addEventListener('click', function (e) { e.preventDefault(); playVoice(); });
    var vdb = id('rk876VoiceDel'); if (vdb) vdb.addEventListener('click', function (e) { e.preventDefault(); deleteVoice(); });

    /* 완성 PNG — 확대 토글 · 저장 · 공유 */
    var cs = id('rk876CertScroll');
    if (cs) cs.addEventListener('click', function (e) {
      e.preventDefault();
      cs.classList.toggle('is-zoom');
      S.certZoom = cs.classList.contains('is-zoom');
      setAct('cert-zoom', { zoom: S.certZoom });
    });
    var cshare = id('rk876CertShare');
    if (cshare) cshare.addEventListener('click', function (e) { e.preventDefault(); shareCert(); });
    /* v886 106 — 완성 PNG «이미지 저장»도 저장 미리보기 모달을 거쳐 저장 */
    var csa = id('rk876CertSave');
    if (csa) csa.addEventListener('click', function (e) { if (S.consent.certDataUrl) { e.preventDefault(); openCertPreviewModal(); } });

    /* 라이트박스 닫기 */
    var lc = id('rk876LbClose'); if (lc) lc.addEventListener('click', function (e) { e.preventDefault(); closeLightbox(); });
    var lbox = id('rk876Lightbox');
    if (lbox) lbox.addEventListener('click', function (e) { if (e.target === lbox) closeLightbox(); });

    /* 리사이즈 · 회전 */
    window.addEventListener('resize', function () { if (S.open) onResize(); });
    window.addEventListener('orientationchange', function () { setTimeout(function () { if (S.open) onResize(); }, 220); });
    try { window.addEventListener('deviceorientation', onOrient); } catch (e1) {}
    try { window.addEventListener('popstate', onPop); } catch (e2) {}
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape' || !S.open) return;
      if (S.savePrev.open) { closeSavePreview('esc'); return; }
      var l = id('rk876Lightbox'); if (l && !l.hidden) { closeLightbox(); return; }
      requestBack();
    });
  }

  /* ── 3. 히스토리(LIFO) · 열기 / 닫기 ──────────────────────────────────── */
  function histPush() {
    /* rkTalk:1(d=vd) 를 함께 넣어 rk-v860z tickHomeGuard(160ms)가 홈 가드 엔트리를 덮어쓰지 않게 한다.
       talk-mode rkOnPop 은 d=vd > 0 이라 아무것도 안 함(팟 스택 0 일 때도 가드 재적재 없음). */
    try { history.pushState({ rkTalk: 1, d: S.nav.length, k: 'rk876', rk876: 1, vd: S.nav.length }, '', location.href); } catch (e0) {}
  }
  function onPop(e) {
    if (!S.open) return;
    var st = e && e.state;
    if (st && st.rk876 && (st.vd | 0) >= 1) {
      var d = st.vd | 0;
      if (d < S.nav.length) S.nav = S.nav.slice(0, d);
      S.counts.histBacks++;
      showView(S.nav[S.nav.length - 1]);
      setAct('view-back', { view: S.view, vd: d });
      return;
    }
    if (S.nav.length > 1) {
      /* 홈 가드 엔트리(rkTalk d:0)가 중간에 끼어든 경우 — 닫지 않고 카메라로 복귀 + 히스토리 보정 */
      S.nav = ['camera']; S.counts.histBacks++;
      showView('camera'); histPush();
      setAct('view-back-guard', { view: 'camera' });
      return;
    }
    hardClose('pop');
  }
  function requestBack() {
    if (!S.open) return;
    if (S.view !== S.nav[S.nav.length - 1]) showView(S.nav[S.nav.length - 1]);
    var was = S.open, v0 = S.view, n0 = S.nav.length;
    try { history.back(); } catch (e0) { hardClose('ui'); return; }
    setTimeout(function () { if (was && S.open && S.view === v0 && S.nav.length === n0) hardClose('fallback'); }, 420);
  }
  function goto(v) {
    if (!S.open || !v) return false;
    if (v === S.view) return false;
    S.nav.push(v); histPush(); showView(v);
    return true;
  }
  function openFee() { S.counts.feeOpens++; goto('fee'); setAct('fee-open'); }
  function openConsent() { S.counts.consentOpens++; goto('consent'); setAct('consent-open'); }

  function open(opts) {
    buildDom();
    if (S.open) return state();
    S.open = true; S.opens++;
    S.nav = ['camera']; S.view = '';
    S.cam.levelMode = 'waiting'; S.cam.tilt = null;
    clearTimeout(S.cam.tiltTimer);
    S.cam.tiltTimer = setTimeout(function () { if (S.cam.levelMode === 'waiting') { S.cam.levelMode = 'static'; paintLevel(); } }, 900);
    var root = id('rk876Root'); if (root) root.hidden = false;
    try { document.documentElement.classList.add('rk876-on'); } catch (e0) {}
    histPush();
    showView('camera');
    startCamera();
    updateLoc();
    pulse();
    setAct('open', { from: (opts && opts.from) || 'api' });
    return state();
  }
  function hardClose(reason) {
    if (!S.open) return;
    if (S.savePrev.open) closeSavePreview('hardclose');
    cancelVoice();
    if (S.cam.recording) { S.cam.recording = false; clearInterval(S.cam.recTimer); S.cam.recTimer = 0; var rb = id('rk876RecBadge'); if (rb) rb.hidden = true; paintShutter(); }
    S.open = false; S.closes++;
    stopCamera(); stopLoop();
    closeLightbox();
    S.nav = ['camera'];
    if (S.cam.rot) { S.cam.rot = false; paintRot(); }
    var root = id('rk876Root'); if (root) { root.classList.remove('rk876-forceland'); root.hidden = true; }
    try { document.documentElement.classList.remove('rk876-on'); } catch (e0) {}
    S.view = 'camera';
    setAct('close', { reason: reason || '' });
  }
  function close() { requestBack(); }

  function showView(v) {
    S.view = v;
    /* v879 — 가로 촬영 모드(화면 90도 회전)는 카메라 뷰 전용 — 다른 화면으로 가면 자동 해제 */
    if (v !== 'camera' && S.cam.rot) { S.cam.rot = false; var r0 = id('rk876Root'); if (r0) r0.classList.remove('rk876-forceland'); paintRot(); }
    qall('.rk876-view').forEach(function (el) { el.hidden = el.getAttribute('data-view') !== v; });
    var sub = id('rk876Sub'); if (sub) sub.textContent = S.subByView[v] || '';
    closeLightbox();
    if (v === 'camera') { syncCanvasSize(); startLoop(); }
    else stopLoop();
    if (v === 'album') { S.counts.albumOpens++; renderAlbum(); }
    if (v === 'fee') renderFee();
    if (v === 'consent') renderConsent();
    if (v === 'cert') renderCert();
    paintLevel();
  }

  function updateLoc() {
    var el = id('rk876Loc'); if (!el) return;
    el.textContent = '현위치';
  }

  /* ── 4. 홈 [작업중] 현장 원스톱 위젯 (기존 위젯·순서 무변경) ──────────────── */
  var WIP_ITEM = { key: WIP_KEY, label: '[작업중] 현장 원스톱', sub: '연속 촬영 · 요금표 · 구난동의서', tag: '작업중', emoji: '📸', ico: 'i-camera', grad: 'linear-gradient(160deg,#34d399 0%,#0ea5e9 48%,#1d4ed8 100%)', act: '' };
  function wipCardHtml() {
    return '<div class="tr-pf-card is-wip" role="button" tabindex="-1" data-pf="' + WIP_KEY + '" aria-label="작업중 현장 원스톱 — 톡 하면 현장 원스톱 열기">'
      + '<span class="tr-pf-art" style="background:linear-gradient(160deg,#34d399 0%,#0ea5e9 48%,#1d4ed8 100%)">'
      + '<span class="rk876-wip-emoji" aria-hidden="true">📸</span>'
      + '<span class="rk876-wip-tag" aria-hidden="true">NEW · 작업중</span>'
      + '</span>'
      + '<span class="tr-pf-lb"><b>[작업중] 현장 원스톱</b></span>'
      + '<button type="button" class="tr-pf-fav" data-pf="' + WIP_KEY + '" aria-pressed="false" aria-label="[작업중] 현장 원스톱 즐겨찾기">☆</button>'
      + '</div>';
  }
  function ensureWidget() {
    try {
      var T = window.__talk;
      if (!T || !T.PF_DECK_ORDER || !T.PF_DECK_ITEMS || !T.PF_VISIBLE_ORDER || !T.PF_DECK_INDEX || !T.PF_INDEX) return false;
      var deck = id('pfDeck'); if (!deck) return false;
      var ord = T.PF_DECK_ORDER, items = T.PF_DECK_ITEMS, vis = T.PF_VISIBLE_ORDER;
      if (!T.PF_DECK_INDEX[WIP_KEY]) T.PF_DECK_INDEX[WIP_KEY] = WIP_ITEM;
      if (!T.PF_INDEX[WIP_KEY]) T.PF_INDEX[WIP_KEY] = WIP_ITEM;
      var changed = false;
      if (ord.indexOf(WIP_KEY) < 0) { ord.push(WIP_KEY); changed = true; }
      var hasItem = false;
      for (var i = 0; i < items.length; i++) if (items[i] && items[i].key === WIP_KEY) { hasItem = true; break; }
      if (!hasItem) { items.push(WIP_ITEM); changed = true; }
      if (vis.indexOf(WIP_KEY) < 0) { vis.push(WIP_KEY); changed = true; }
      var card = deck.querySelector('.tr-pf-card[data-pf="' + WIP_KEY + '"]');
      if (!card) {
        var wrap = document.createElement('div');
        wrap.innerHTML = wipCardHtml();
        card = wrap.firstChild;
        deck.appendChild(card);
        changed = true;
      }
      if (card.classList.contains('is-hidden')) { card.classList.remove('is-hidden'); changed = true; }
      var dots = id('pfDots');
      if (dots) {
        if (dots.children.length === ord.length - 1) {
          var di = document.createElement('i');
          var idx = ord.indexOf(WIP_KEY);
          dots.insertBefore(di, dots.children[idx] || null); changed = true;
        } else if (dots.children.length !== ord.length) {
          dots.innerHTML = ord.map(function () { return '<i></i>'; }).join(''); changed = true;
        }
      }
      if (changed && typeof T.renderPf === 'function') { try { T.renderPf(); } catch (eR) {} }
      S.widget.added = !!deck.querySelector('.tr-pf-card[data-pf="' + WIP_KEY + '"]');
      return changed;
    } catch (e0) { return false; }
  }

  /* 문서 클릭 가로채기 — ① 홈 위젯 카드 ② [작업중] 대화방 [+] 첨부패널 «카메라» 훅 */
  function onDocClickCapture(e) {
    var t = e.target;
    if (!t || !t.closest) return;
    /* ② v875 첨부 시트 «카메라» → 현장 원스톱 카메라 직행 */
    var opt = t.closest('.rk875-opt[data-rk875-opt="camera"]');
    if (opt) {
      try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e0) {}
      try { if (window.__rk875 && window.__rk875.closeSheet) window.__rk875.closeSheet(); } catch (e1) {}
      S.counts.entriesFromChat++;
      open({ from: 'chat-camera' });
      return;
    }
    /* ① 홈 위젯 카드 */
    var wc = t.closest('#pfDeck .tr-pf-card[data-pf="' + WIP_KEY + '"]');
    if (!wc) return;
    if (t.closest('.tr-pf-fav')) return;
    if (t.closest('#rk816sCallWrap') || t.closest('.rk848-bar')) return;
    try { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); } catch (e2) {}
    if (!wc.classList.contains('is-c')) {
      try { window.__talk.setPfIdx(window.__talk.PF_DECK_ORDER.indexOf(WIP_KEY)); } catch (e3) {}
      return;
    }
    S.counts.entriesFromWidget++;
    open({ from: 'widget' });
  }

  /* ── 5. 카메라 — 준비 · 모의 스트림 · 실시간 루프 ────────────────────────── */
  function startCamera() {
    if (S.cam.prepared) return;
    var forceMock = /[?&]cam=mock\b/.test(location.search);
    if (!forceMock && navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
      try {
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(function (stream) {
          if (!S.open) { try { stream.getTracks().forEach(function (tk) { tk.stop(); }); } catch (e0) {} return; }
          S.cam.stream = stream; S.cam.track = stream.getVideoTracks()[0] || null;
          S.cam.livestream = 'real'; S.cam.prepared = true; S.cam.fallbackReason = '';
          var v = id('rk876Vid'), cv = id('rk876View');
          if (v) { v.srcObject = stream; v.hidden = false; try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e1) {} }
          if (cv) cv.hidden = true;
          inspectCapabilities(); paintCamUi();
        }).catch(function (err) { useMock((err && err.name) || 'error'); });
      } catch (e2) { useMock('throw'); }
    } else useMock(forceMock ? 'forced-mock' : 'unsupported');
  }
  function useMock(reason) {
    S.cam.livestream = 'mock'; S.cam.prepared = true; S.cam.fallbackReason = reason || '';
    S.cam.zoomMode = 'sw'; S.cam.torchSupported = false; S.cam.zoomCap = null;
    var v = id('rk876Vid'), cv = id('rk876View');
    if (v) { v.hidden = true; try { v.removeAttribute('src'); } catch (e0) {} }
    if (cv) cv.hidden = false;
    syncCanvasSize(); S.cam.frames = 0; paintMock(performance.now()); paintCamUi();
  }
  function inspectCapabilities() {
    var tk = S.cam.track, cap = {};
    try { cap = (tk && typeof tk.getCapabilities === 'function' ? tk.getCapabilities() : {}) || {}; } catch (e0) { cap = {}; }
    S.cam.torchSupported = !!(cap.torch);
    S.cam.zoomCap = (cap.zoom && cap.zoom.max > cap.zoom.min) ? cap.zoom : null;
    S.cam.zoomMode = S.cam.zoomCap ? 'hw' : 'sw';
    if (S.cam.zoomMode === 'sw' && S.cam.zoom !== 1) applyZoomCss();
  }
  function stopCamera() {
    try { if (S.cam.stream) { S.cam.stream.getTracks().forEach(function (tk) { try { tk.stop(); } catch (e0) {} }); } } catch (e1) {}
    S.cam.stream = null; S.cam.track = null; S.cam.prepared = false; S.cam.livestream = 'none';
    S.cam.recording = false; clearInterval(S.cam.recTimer); S.cam.recTimer = 0;
    clearTimeout(S.cam.tiltTimer);
    var v = id('rk876Vid'); if (v) { try { v.pause(); v.srcObject = null; } catch (e2) {} }
  }
  function syncCanvasSize() {
    var f = id('rk876Finder'), cv = id('rk876View'); if (!f || !cv) return;
    var w = Math.round(f.clientWidth), h = Math.round(f.clientHeight);
    if (w < 40 || h < 40) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var cw = Math.min(1080, Math.round(w * dpr)), ch = Math.max(60, Math.round(cw * h / w));
    if (cv.width !== cw || cv.height !== ch) {
      cv.width = cw; cv.height = ch;
      if (S.cam.livestream !== 'real') paintMock(performance.now());
    }
  }
  function startLoop() {
    if (S.cam.rafOn) return;
    S.cam.rafOn = true;
    var tick = function (ts) {
      if (!S.cam.rafOn) return;
      if (S.open && S.view === 'camera') {
        if (S.cam.livestream !== 'real') paintMock(ts || performance.now());
        if (S.cam.recording) paintRec();
      }
      S.cam.raf = requestAnimationFrame(tick);
    };
    S.cam.raf = requestAnimationFrame(tick);
  }
  function stopLoop() {
    S.cam.rafOn = false;
    try { cancelAnimationFrame(S.cam.raf); } catch (e0) {}
    S.cam.raf = 0;
  }
  function onResize() {
    if (S.view === 'camera') { syncCanvasSize(); }
    if (S.view === 'consent') setupSig();
  }

  function rr(g, x, y, w, h, r) {
    g.beginPath();
    if (typeof g.roundRect === 'function') { g.roundRect(x, y, w, h, r); return; }
    g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function ellipse(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); }
  function cloud(g, x, y, rx, ry) {
    g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.ellipse(x + rx * 0.55, y + ry * 0.25, rx * 0.7, ry * 0.8, 0, 0, Math.PI * 2); g.ellipse(x - rx * 0.5, y + ry * 0.3, rx * 0.55, ry * 0.7, 0, 0, Math.PI * 2); g.fill();
  }

  /* 모의 현장 장면(사고 현장 비슷한 렌더) — 실제 카메라가 없을 때의 프리뷰 스트림 */
  function drawScene(g, t) {
    /* 하늘 */
    var sky = g.createLinearGradient(0, 0, 0, 330); sky.addColorStop(0, '#8fbdf0'); sky.addColorStop(1, '#e8f2fc');
    g.fillStyle = sky; g.fillRect(0, 0, 960, 340);
    g.fillStyle = 'rgba(255,255,255,.82)';
    cloud(g, 210 + Math.sin(t / 2600) * 10, 70, 110, 20);
    cloud(g, 560 + Math.sin(t / 3100 + 1) * 12, 96, 86, 16);
    /* 건물 */
    g.fillStyle = '#c7d4e4'; g.fillRect(20, 108, 210, 232);
    g.fillStyle = '#b4c5d8'; g.fillRect(240, 148, 200, 192);
    g.fillStyle = '#d2dde9'; g.fillRect(700, 168, 220, 172);
    g.fillStyle = 'rgba(255,255,255,.5)';
    for (var by = 126; by < 320; by += 30) { for (var bx = 40; bx < 210; bx += 34) g.fillRect(bx, by, 16, 14); }
    for (var by2 = 166; by2 < 320; by2 += 30) { for (var bx2 = 258; bx2 < 420; bx2 += 34) g.fillRect(bx2, by2, 16, 14); }
    for (var by3 = 186; by3 < 320; by3 += 30) { for (var bx3 = 718; bx3 < 900; bx3 += 34) g.fillRect(bx3, by3, 16, 14); }
    /* 바닥 */
    var gr = g.createLinearGradient(0, 340, 0, 720); gr.addColorStop(0, '#99a5b2'); gr.addColorStop(1, '#64707d');
    g.fillStyle = gr; g.fillRect(0, 340, 960, 380);
    /* 주차선 */
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 5; g.lineCap = 'butt';
    var lines = [[40, 720, 250, 360], [350, 720, 425, 360], [690, 720, 590, 360], [930, 720, 730, 360]];
    for (var li = 0; li < lines.length; li++) { g.beginPath(); g.moveTo(lines[li][0], lines[li][1]); g.lineTo(lines[li][2], lines[li][3]); g.stroke(); }
    g.beginPath(); g.moveTo(0, 478); g.lineTo(960, 478); g.stroke();
    /* 흙더미 */
    g.fillStyle = '#6f5d49'; ellipse(g, 430, 488, 195, 38); g.fill();
    g.strokeStyle = '#57473a'; g.lineWidth = 3;
    for (var i = 0; i < 7; i++) { g.beginPath(); g.moveTo(330 + i * 34, 470 + (i % 3) * 8); g.lineTo(348 + i * 34, 458 + (i % 2) * 6); g.stroke(); }

    var sway = Math.sin(t / 1500) * 0.004;
    /* 넘어진 박스 트럭 */
    g.save(); g.translate(415, 388); g.rotate(-0.24 + sway);
    g.fillStyle = '#eceff3'; rr(g, -168, -112, 274, 152, 8); g.fill(); g.strokeStyle = '#b6bfc9'; g.lineWidth = 3; g.stroke();
    g.fillStyle = 'rgba(64,134,166,.62)'; g.fillRect(-160, -42, 258, 46);
    g.strokeStyle = 'rgba(255,255,255,.92)'; g.lineWidth = 2.6;
    var birds = [-120, -72, -22, 30];
    for (var bi = 0; bi < birds.length; bi++) { var bx4 = birds[bi]; g.beginPath(); g.moveTo(bx4 - 12, -16); g.quadraticCurveTo(bx4, -30, bx4 + 12, -16); g.stroke(); }
    g.strokeStyle = '#9aa5b1'; g.lineWidth = 2; g.strokeRect(78, -104, 24, 136);
    g.fillStyle = '#f6f8fa'; rr(g, -232, -78, 76, 118, 10); g.fill(); g.strokeStyle = '#b6bfc9'; g.stroke();
    g.fillStyle = '#93b0ca'; rr(g, -222, -66, 50, 40, 6); g.fill();
    g.fillStyle = '#1f2937';
    var whs = [[-152, 42], [-78, 42], [-6, 42]];
    for (var wi = 0; wi < whs.length; wi++) { g.beginPath(); g.arc(whs[wi][0], whs[wi][1], 22, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#9ca3af';
    for (var hi = 0; hi < whs.length; hi++) { g.beginPath(); g.arc(whs[hi][0], whs[hi][1], 9, 0, Math.PI * 2); g.fill(); }
    /* UN 위험물 표찰 */
    g.save(); g.translate(62, -44); g.rotate(Math.PI / 4); g.fillStyle = '#f97316'; g.fillRect(-17, -17, 34, 34); g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.strokeRect(-17, -17, 34, 34); g.restore();
    g.fillStyle = '#fed7aa'; g.font = 'bold 13px sans-serif'; g.fillText('UN 1830', 26, -56);
    g.fillStyle = '#fdba74'; g.font = 'bold 11px sans-serif'; g.fillText('2031', 54, -26);
    /* 번호판 */
    g.fillStyle = '#f8fafc'; rr(g, 36, 8, 86, 25, 4); g.fill();
    g.fillStyle = '#111827'; g.font = 'bold 16px "Noto Sans KR", sans-serif'; g.fillText('87더9902', 44, 27);
    g.restore();

    /* 크레인 트럭(빨간) */
    g.save(); g.translate(648, 428);
    g.fillStyle = 'rgba(0,0,0,.28)'; ellipse(g, 0, 80, 98, 14); g.fill();
    g.fillStyle = '#b91c1c'; rr(g, -68, -74, 136, 136, 12); g.fill(); g.strokeStyle = '#7f1d1d'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#1e3a5f'; rr(g, -54, -62, 108, 48, 8); g.fill();
    g.fillStyle = '#fde68a'; g.fillRect(-68, -6, 136, 8);
    g.fillStyle = '#fff'; g.font = 'bold 14px sans-serif'; g.fillText('CRANE', -28, 30);
    g.fillStyle = '#111827';
    var cwh = [[-42, 64], [42, 64]];
    for (var ci = 0; ci < cwh.length; ci++) { g.beginPath(); g.arc(cwh[ci][0], cwh[ci][1], 20, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#6b7280';
    for (var cj = 0; cj < cwh.length; cj++) { g.beginPath(); g.arc(cwh[cj][0], cwh[cj][1], 8, 0, Math.PI * 2); g.fill(); }
    /* 붐 · 후크 */
    g.strokeStyle = '#dc2626'; g.lineWidth = 18; g.lineCap = 'round';
    g.beginPath(); g.moveTo(2, -72); g.lineTo(-140, -212); g.stroke();
    g.strokeStyle = '#f87171'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(2, -72); g.lineTo(-140, -212); g.stroke();
    var hs = Math.sin(t / 800) * 5;
    g.strokeStyle = '#374151'; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(-140, -212); g.lineTo(-140 + hs, -128); g.stroke();
    g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(-140 + hs, -120, 9, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  function paintMock(t) {
    var cv = id('rk876View'); if (!cv || cv.width < 10) return;
    var g = cv.getContext('2d'); var W = cv.width, H = cv.height;
    /* 줌아웃(<1×)에서도 빈 곳이 없도록 배경 채움 */
    var sky0 = g.createLinearGradient(0, 0, 0, H * 0.52); sky0.addColorStop(0, '#8fbdf0'); sky0.addColorStop(1, '#e8f2fc');
    g.fillStyle = sky0; g.fillRect(0, 0, W, H * 0.5);
    var gr0 = g.createLinearGradient(0, H * 0.48, 0, H); gr0.addColorStop(0, '#99a5b2'); gr0.addColorStop(1, '#64707d');
    g.fillStyle = gr0; g.fillRect(0, H * 0.5, W, H * 0.5);
    var DW = 960, DH = 720;
    var s = Math.max(W / DW, H / DH) * (Number(S.cam.zoom) || 1);
    var ox = (W - DW * s) / 2, oy = (H - DH * s) / 2;
    g.save(); g.translate(ox, oy); g.scale(s, s);
    drawScene(g, t || 0);
    g.restore();
    S.cam.frames++;
  }

  /* ── 6. 카메라 UI 조작 — 격자 · 수평계 · 줌 · 플래시 · 모드 ─────────────── */
  function paintCamUi() {
    var sb = id('rk876SrcBadge');
    if (sb) {
      var mock = S.cam.livestream !== 'real';
      sb.textContent = mock ? '모의 카메라 스트림' : '카메라 연결됨';
      sb.className = 'rk876-badge ' + (mock ? 'is-mock' : 'is-ok');
    }
    paintZoom();
    paintGrid();
    paintLevel();
    paintTorch();
    paintShutter();
  }
  function paintGrid() {
    var g = id('rk876Grid'); if (g) g.classList.toggle('is-off', !S.cam.grid);
    var b = id('rk876GridBtn'); if (b) { b.classList.toggle('is-on', S.cam.grid); b.setAttribute('aria-pressed', S.cam.grid ? 'true' : 'false'); }
    var lv = id('rk876Level'); if (lv) lv.classList.toggle('is-off', !S.cam.levelOn);
    var lb = id('rk876LevelBtn'); if (lb) { lb.classList.toggle('is-on', S.cam.levelOn); lb.setAttribute('aria-pressed', S.cam.levelOn ? 'true' : 'false'); }
  }
  function toggleGrid() { S.cam.grid = !S.cam.grid; S.counts.gridTaps++; paintGrid(); pulse(); setAct('grid', { on: S.cam.grid }); return S.cam.grid; }
  function toggleLevel() { S.cam.levelOn = !S.cam.levelOn; S.counts.levelTaps++; paintGrid(); pulse(); setAct('level-toggle', { on: S.cam.levelOn }); return S.cam.levelOn; }
  function paintTorch() {
    var b = id('rk876TorchBtn'), lb = id('rk876TorchLb');
    if (b) { b.classList.toggle('is-on', !!S.cam.torch); b.setAttribute('aria-pressed', S.cam.torch ? 'true' : 'false'); }
    if (lb) lb.textContent = S.cam.torch ? '플래시 켜짐' : (S.cam.torchSupported ? '플래시' : '플래시');
  }
  /* v879 — [↔ 가로] 토글: 412×915 세로 화면에서도 가로 프로 카메라 UI(915×412 레이아웃)를 90도 회전해 바로 쓴다 */
  function paintRot() {
    var root = id('rk876Root'); if (root) root.classList.toggle('rk876-forceland', !!S.cam.rot);
    try { document.documentElement.classList.toggle('rk876-forceland-on', !!S.cam.rot); } catch (eRc) {}
    var b = id('rk876RotBtn'), lb = id('rk876RotLb');
    if (b) {
      b.classList.toggle('is-on', !!S.cam.rot); b.setAttribute('aria-pressed', S.cam.rot ? 'true' : 'false');
      b.setAttribute('aria-label', S.cam.rot ? '세로 촬영으로 되돌리기' : '가로 촬영 모드 — 화면을 90도 돌려 가로 프로 카메라로 봅니다');
    }
    if (lb) lb.textContent = S.cam.rot ? '세로' : '가로';
  }
  function toggleRot(force) {
    S.cam.rot = (typeof force === 'boolean') ? force : !S.cam.rot;
    paintRot(); pulse();
    try { window.__rk876Rot = { rot: !!S.cam.rot, at: now(), innerW: window.innerWidth, innerH: window.innerHeight }; } catch (e0) {}
    setAct('rotate', { rot: !!S.cam.rot });
    setTimeout(function () { try { if (S.view === 'camera') { syncCanvasSize(); paintLevel(); } } catch (e1) {} }, 70);
    return S.cam.rot;
  }
  function toggleTorch() {
    S.counts.torchTaps++;
    if (!S.cam.torchSupported) {
      S.cam.torch = false; paintTorch();
      toast('이 기기·브라우저에서는 플래시(토치)를 지원하지 않아요');
      setAct('torch-unsupported'); return false;
    }
    var next = !S.cam.torch;
    try {
      if (S.cam.track && S.cam.track.applyConstraints) S.cam.track.applyConstraints({ advanced: [{ torch: next }] });
      S.cam.torch = next;
    } catch (e0) { S.cam.torch = false; toast('플래시를 켜지 못했어요'); }
    paintTorch(); pulse(); setAct('torch', { on: S.cam.torch });
    return S.cam.torch;
  }
  function paintZoom() {
    qall('.rk876-zoom').forEach(function (b) { b.classList.toggle('is-on', Number(b.getAttribute('data-zoom')) === Number(S.cam.zoom)); });
    var zb = id('rk876ZoomBadge');
    if (zb) zb.textContent = String(S.cam.zoom).replace(/\.0$/, '') + '× · ' + (S.cam.zoomMode === 'hw' ? '하드웨어 줌' : '소프트웨어 줌');
  }
  function applyZoomCss() {
    var v = id('rk876Vid');
    if (v && S.cam.livestream === 'real' && S.cam.zoomMode === 'sw') {
      v.style.transform = (Number(S.cam.zoom) === 1) ? '' : ('scale(' + S.cam.zoom + ')');
    } else if (v) { v.style.transform = ''; }
  }
  function setZoom(z) {
    z = Number(z); if (!(z > 0)) return S.cam.zoom;
    S.cam.zoom = z; S.counts.zoomTaps++;
    if (S.cam.zoomMode === 'hw' && S.cam.track && S.cam.zoomCap && S.cam.track.applyConstraints) {
      try {
        var cap = S.cam.zoomCap;
        var val = cap.min + (cap.max - cap.min) * ((z - 0.6) / 1.4);
        val = Math.max(cap.min, Math.min(cap.max, val));
        S.cam.track.applyConstraints({ advanced: [{ zoom: val }] });
      } catch (e0) {}
    } else if (S.cam.livestream === 'real') {
      applyZoomCss();
    }
    paintZoom(); pulse(); setAct('zoom', { z: z, mode: S.cam.zoomMode });
    return S.cam.zoom;
  }

  /* 수평계 — DeviceOrientation 지원 시 실시간 기울기 · 미지원 시 정적 기준선 + 배지 */
  function onOrient(e) {
    if (!e) return;
    if (e.gamma == null && e.beta == null) return;
    var ang = 0;
    try { ang = (screen.orientation && typeof screen.orientation.angle === 'number') ? screen.orientation.angle : (Number(window.orientation) || 0); } catch (e0) {}
    var t;
    if (ang === 90 || ang === -90 || ang === 270) t = (Number(e.beta) || 0) - 90;
    else t = Number(e.gamma) || 0;
    S.cam.tilt = Math.round(t * 10) / 10;
    S.cam.orientSeen++; S.cam.levelMode = 'live';
    paintLevel();
  }
  function simTilt(deg) {
    S.cam.tiltSim = Number(deg) || 0; S.cam.tilt = Math.round(S.cam.tiltSim * 10) / 10; S.cam.levelMode = 'live';
    paintLevel(); return S.cam.tilt;
  }
  function clearTilt() { S.cam.tiltSim = null; S.cam.tilt = null; S.cam.levelMode = 'static'; paintLevel(); }
  function paintLevel() {
    var lv = id('rk876Level'), rot = id('rk876LvlRot'), badge = id('rk876LevelBadge');
    if (!lv || !badge) return;
    lv.classList.toggle('is-off', !S.cam.levelOn);
    var live = S.cam.levelMode === 'live' && S.cam.tilt != null;
    if (live) {
      var deg = S.cam.tilt;
      var cl = Math.max(-24, Math.min(24, deg));
      if (rot) rot.style.transform = 'rotate(' + cl.toFixed(1) + 'deg)';
      var lev = Math.abs(deg) <= 1.5;
      lv.classList.toggle('is-level', lev);
      badge.textContent = lev ? ('수평 OK · ' + (deg >= 0 ? '+' : '') + deg.toFixed(1) + '°') : ('수평 ' + (deg >= 0 ? '+' : '') + deg.toFixed(1) + '°');
      badge.className = 'rk876-badge ' + (lev ? 'is-ok' : 'is-soft');
    } else {
      if (rot) rot.style.transform = 'rotate(0deg)';
      lv.classList.remove('is-level');
      badge.textContent = S.cam.levelMode === 'waiting' ? '수평계 확인 중…' : '수평계 미지원 · 기준선 고정';
      badge.className = 'rk876-badge';
    }
  }

  /* 촬영 모드 · 셔터 · 동영상 */
  function paintShutter() {
    var sh = id('rk876Shutter'), lb = id('rk876ShutterLb');
    var rec = !!S.cam.recording, vidMode = S.cam.mode === 'video';
    if (sh) {
      sh.classList.toggle('is-video', vidMode);
      sh.classList.toggle('is-rec', rec);
      sh.setAttribute('aria-label', rec ? '녹화 정지' : (vidMode ? '녹화 시작' : '사진 촬영'));
    }
    if (lb) lb.textContent = rec ? '탭해서 정지' : (vidMode ? '탭해서 녹화 시작' : '탭해서 촬영');
    qall('.rk876-mode').forEach(function (b) { var on = b.getAttribute('data-mode') === S.cam.mode; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
  }
  function setMode(m) {
    m = (m === 'video') ? 'video' : 'photo';
    if (S.cam.recording) stopRec();
    S.cam.mode = m; S.counts.modeTaps++;
    paintShutter(); pulse(); setAct('mode', { mode: m });
    return m;
  }
  function paintRec() {
    var el = id('rk876RecTime'); if (!el) return;
    var sec = Math.max(0, Math.floor((now() - S.cam.recStart) / 1000));
    el.textContent = 'REC ' + Math.floor(sec / 60) + ':' + pad(sec % 60);
  }
  function startRec() {
    if (S.cam.recording) return;
    S.cam.recording = true; S.cam.recStart = now(); S.cam.recDur = 0; S.counts.videoStarts++;
    var rb = id('rk876RecBadge'); if (rb) rb.hidden = false;
    paintRec(); clearInterval(S.cam.recTimer); S.cam.recTimer = setInterval(paintRec, 250);
    paintShutter(); setAct('rec-start');
  }
  function stopRec() {
    if (!S.cam.recording) return;
    S.cam.recording = false; S.cam.recDur = Math.max(1, Math.round((now() - S.cam.recStart) / 1000));
    clearInterval(S.cam.recTimer); S.cam.recTimer = 0;
    var rb = id('rk876RecBadge'); if (rb) rb.hidden = true;
    S.counts.videoStops++; paintShutter();
    doCapture('video');
    setAct('rec-stop', { dur: S.cam.recDur });
  }
  function onShutter() {
    pulse();
    if (S.cam.mode === 'video') { if (S.cam.recording) stopRec(); else startRec(); return; }
    var fl = id('rk876Flash');
    if (fl) { fl.classList.remove('is-on'); void fl.offsetWidth; fl.classList.add('is-on'); setTimeout(function () { fl.classList.remove('is-on'); }, 400); }
    doCapture('photo');
  }

  /* ── 7. 촬영(비동기 연속) · GPS · AI 판독 초안 ─────────────────────────── */
  function askGPS(cb) {
    try {
      var g = navigator.geolocation;
      if (!g || typeof g.getCurrentPosition !== 'function') { cb({ ok: false, label: 'GPS 미지원 · 위치 미기록' }); return; }
      var done = false;
      var to = setTimeout(function () { if (done) return; done = true; cb({ ok: false, label: 'GPS 응답 없음 · 위치 미기록' }); }, 1700);
      g.getCurrentPosition(function (p) {
        if (done) return; done = true; clearTimeout(to);
        cb({ ok: true, lat: Math.round(p.coords.latitude * 10000) / 10000, lng: Math.round(p.coords.longitude * 10000) / 10000 });
      }, function (err) {
        if (done) return; done = true; clearTimeout(to);
        var code = err && err.code;
        cb({ ok: false, label: code === 1 ? 'GPS 권한 거부 · 위치 미기록' : (code === 3 ? 'GPS 응답 없음 · 위치 미기록' : 'GPS 위치 확인 불가 · 위치 미기록') });
      }, { enableHighAccuracy: false, timeout: 1500, maximumAge: 30000 });
    } catch (e0) { cb({ ok: false, label: 'GPS 미지원 · 위치 미기록' }); }
  }

  function captureFrame() {
    try {
      var v = id('rk876Vid'), cv = id('rk876View');
      if (S.cam.livestream === 'real' && v && v.readyState >= 2 && v.videoWidth > 0) {
        var sw = v.videoWidth, sh = v.videoHeight, z = Number(S.cam.zoom) || 1;
        var out = document.createElement('canvas');
        out.width = 960; out.height = Math.round(960 * sh / sw);
        var g = out.getContext('2d');
        if (S.cam.zoomMode === 'sw' && z > 1) {
          var cw = sw / z, ch = sh / z;
          g.drawImage(v, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, out.width, out.height);
        } else if (S.cam.zoomMode === 'sw' && z < 1) {
          g.fillStyle = '#0b1a2e'; g.fillRect(0, 0, out.width, out.height);
          var dw = out.width * z, dh = out.height * z;
          g.drawImage(v, (out.width - dw) / 2, (out.height - dh) / 2, dw, dh);
        } else {
          g.drawImage(v, 0, 0, out.width, out.height);
        }
        return { dataUrl: out.toDataURL('image/jpeg', 0.86), w: out.width, h: out.height };
      }
      if (cv && cv.width > 10) {
        var out2 = document.createElement('canvas');
        var mw = Math.min(960, cv.width), mh = Math.round(mw * cv.height / cv.width);
        out2.width = mw; out2.height = mh;
        out2.getContext('2d').drawImage(cv, 0, 0, mw, mh);
        return { dataUrl: out2.toDataURL('image/jpeg', 0.86), w: mw, h: mh };
      }
    } catch (e0) {}
    return null;
  }

  function doCapture(kind) {
    S.cam.busy = true;
    try {
      kind = (kind === 'video') ? 'video' : 'photo';
      var c = ensureCase();
      var frame = captureFrame();
      if (!frame) { toast('촬영에 실패했어요 — 다시 눌러 주세요'); return null; }
      var d = new Date();
      var item = {
        id: 's' + (++S.shotSeq), type: kind, ts: now(), tsLabel: fmtTs(d), timeLabel: fmtTime(d), dataUrl: frame.dataUrl,
        gps: null, gpsLabel: 'GPS 확인 중…', duration: kind === 'video' ? (S.cam.recDur || 1) : 0, uploaded: false
      };
      c.items.push(item);
      S.counts.captures++; if (kind === 'video') S.counts.videos++; else S.counts.photos++;
      S.cam.lastShutter = { at: now(), id: item.id, kind: kind };
      updateThumb();
      (function (it) {
        askGPS(function (g) {
          it.gps = g;
          it.gpsLabel = g.ok ? ('GPS ' + g.lat.toFixed(4) + ', ' + g.lng.toFixed(4)) : g.label;
          if (S.view === 'album') renderAlbum();
        });
      })(item);
      runAnalysis(item);
      setAct('capture', { id: item.id, kind: kind });
      return item;
    } finally { S.cam.busy = false; }
  }

  function ingestUpload(files) {
    if (!files || !files.length) return;
    var c = ensureCase();
    files.forEach(function (f) {
      if (!f) return;
      var nm = String(f.name || ''), ty = String(f.type || '');
      if (!/^image\//i.test(ty) && !/\.(jpe?g|png|webp|gif|bmp|heic)$/i.test(nm)) { toast('사진 파일만 업로드할 수 있어요'); return; }
      try {
        var fr = new FileReader();
        fr.onload = function () {
          var d = new Date();
          var item = { id: 's' + (++S.shotSeq), type: 'photo', ts: now(), tsLabel: fmtTs(d), timeLabel: fmtTime(d), dataUrl: String(fr.result || ''), gps: null, gpsLabel: 'GPS 확인 중…', duration: 0, uploaded: true };
          c.items.push(item); S.counts.captures++; S.counts.photos++; S.counts.uploads++;
          updateThumb();
          (function (it) { askGPS(function (g) { it.gps = g; it.gpsLabel = g.ok ? ('GPS ' + g.lat.toFixed(4) + ', ' + g.lng.toFixed(4)) : g.label; if (S.view === 'album') renderAlbum(); }); })(item);
          runAnalysis(item);
          if (S.view === 'album') renderAlbum();
          setAct('upload', { id: item.id });
        };
        fr.onerror = function () { toast('사진을 읽지 못했어요'); };
        fr.readAsDataURL(f);
      } catch (e0) { toast('사진을 읽지 못했어요'); }
    });
  }

  function mockResultFor(item) {
    var r = {};
    for (var k in MOCK_AI) if (Object.prototype.hasOwnProperty.call(MOCK_AI, k)) r[k] = MOCK_AI[k];
    var g = item && item.gps;
    r.place = (g && g.ok) ? ('GPS 기록 위치 (' + g.lat.toFixed(4) + ', ' + g.lng.toFixed(4) + ')') : '현장 (위치 미기록)';
    return r;
  }
  function applyAi(c, res) {
    if (!c || !res) return;
    for (var i = 0; i < DRAFT_KEYS.length; i++) {
      var k = DRAFT_KEYS[i];
      if (res[k] == null || res[k] === '') continue;
      if (!c.edited[k] || !c.draft[k]) c.draft[k] = res[k];
    }
    c.aiDone = true; c.aiAt = now();
    if (S.view === 'album' && curCase() === c) renderAlbum();
  }
  function runAnalysis(item) {
    var c = curCase(); if (!c) return;
    S.analyzing++; S.counts.aiRuns++;
    paintAiState();
    if (S.aiMode === 'live') {
      S.counts.aiLive++;
      var done = false;
      var fin = function (res, isLive) {
        if (done) return; done = true;
        S.analyzing = Math.max(0, S.analyzing - 1);
        c.aiMock = !isLive;
        applyAi(c, res); paintAiState();
      };
      var to = setTimeout(function () { S.counts.aiMock += 0; fin(mockResultFor(item), false); }, 4000);
      try {
        fetch(API + '/api/vision', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: item.dataUrl, mode: 'scene81' }) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            clearTimeout(to);
            var src = (j && (j.result || j)) || {};
            var mapped = {
              plate: src.plate || src.vehicleNo || '', un: src.un || src.hazmat || '', cargo: src.cargo || src.label || '',
              damage: src.damage || src.state || '', equip: src.equip || src.tools || '', client: src.client || '',
              place: src.place || mockResultFor(item).place
            };
            var any = false; for (var k in mapped) if (mapped[k]) any = true;
            fin(any ? mapped : mockResultFor(item), any);
          })
          .catch(function () { clearTimeout(to); fin(mockResultFor(item), false); });
      } catch (e0) { clearTimeout(to); fin(mockResultFor(item), false); }
      return;
    }
    /* 로컬 미리보기 — 모의 판독(비동기 지연 후 초안 채움) */
    setTimeout(function () {
      S.analyzing = Math.max(0, S.analyzing - 1); S.counts.aiMock++;
      var cc = c; cc.aiMock = true;
      applyAi(cc, mockResultFor(item)); paintAiState();
    }, 140);
  }
  function paintAiState() {
    var badge = id('rk876AiBadge'), st = id('rk876AiState');
    if (badge) {
      var live = S.aiMode === 'live';
      badge.textContent = live ? 'AI 판독' : '모의 판독';
      badge.className = 'rk876-ai-badge' + (live ? ' is-live' : '');
      badge.title = live ? '/api/vision 실시간 판독' : '로컬 미리보기 · 모의 판독 폴백';
    }
    if (st) {
      var c = curCase();
      st.textContent = S.analyzing > 0 ? '판독 중…' : (c && c.aiDone ? ('판독 완료' + (c.aiMock ? ' · 모의 판독(미리보기)' : ' · AI 판독')) : '촬영하면 자동으로 채워져요');
    }
  }

  /* ── 8. 최근 썸네일 · 사건 보관함 렌더 ─────────────────────────────────── */
  function updateThumb() {
    var c = curCase(), img = id('rk876ThumbImg'), emp = id('rk876ThumbEmpty'), cnt = id('rk876CaseCnt');
    var n = c ? c.items.length : 0;
    var last = (c && n) ? c.items[n - 1] : null;
    if (img) { if (last) { img.src = last.dataUrl; img.hidden = false; } else { img.hidden = true; try { img.removeAttribute('src'); } catch (e0) {} } }
    if (emp) emp.hidden = !!last;
    if (cnt) { cnt.textContent = String(n); cnt.classList.toggle('is-zero', n === 0); }
  }
  function renderCaseBar() {
    var bar = id('rk876CaseBar'); if (!bar) return;
    var h = '';
    for (var i = 0; i < S.cases.length; i++) {
      var c = S.cases[i];
      h += '<button type="button" class="rk876-casechip' + (i === S.curCase ? ' is-on' : '') + '" data-case="' + i + '">사건 ' + c.no + ' <em>' + c.items.length + '장</em></button>';
    }
    h += '<button type="button" class="rk876-casechip rk876-casechip-new" data-new="1">＋ 새 사건</button>';
    bar.innerHTML = h;
  }
  function renderAlbum() {
    renderCaseBar();
    var c = curCase();
    var grid = id('rk876AlbumGrid');
    if (grid) {
      if (!c || !c.items.length) {
        grid.innerHTML = '<div class="rk876-empty">아직 촬영한 사진이 없어요.<br>카메라에서 촬영하거나 사진을 업로드해 주세요.<br><button type="button" id="rk876EmptyUpload">사진 추가</button></div>';
      } else {
        var h = '';
        for (var i = 0; i < c.items.length; i++) {
          var it = c.items[i];
          h += '<button type="button" class="rk876-shot" data-shot="' + esc(it.id) + '">'
            + '<span class="rk876-shot-ph"><img src="' + it.dataUrl + '" alt="' + esc(it.timeLabel) + ' 촬영 사진">'
            + (it.type === 'video' ? '<span class="rk876-shot-dur">▶ ' + (it.duration || 1) + '초</span>' : '') + '</span>'
            + '<span class="rk876-shot-meta"><b>' + esc(it.timeLabel) + '</b><em>' + esc(it.type === 'video' ? ('동영상' + (it.uploaded ? '' : ' · 모의')) : (it.uploaded ? '업로드' : '사진')) + ' · ' + esc(it.gpsLabel) + '</em></span>'
            + '</button>';
        }
        grid.innerHTML = h;
      }
    }
    var meta = id('rk876AlbumMeta');
    if (meta) meta.textContent = c ? (c.title + ' · 사진 ' + c.items.length + '장') : '촬영하면 자동으로 보관돼요';
    /* AI 초안 폼 */
    var d = c ? c.draft : blankDraft();
    qall('.rk876-finput').forEach(function (inp) {
      if (document.activeElement === inp) return;
      var k = inp.getAttribute('data-f');
      inp.value = d[k] || '';
    });
    paintAiState();
  }
  function openLightbox(shotId) {
    var c = curCase(); if (!c) return;
    var it = null; for (var i = 0; i < c.items.length; i++) if (c.items[i].id === shotId) it = c.items[i];
    if (!it) return;
    var lb = id('rk876Lightbox'), img = id('rk876LbImg'), meta = id('rk876LbMeta');
    if (img) img.src = it.dataUrl;
    if (meta) meta.textContent = it.tsLabel + ' · ' + (it.type === 'video' ? ('동영상 ' + (it.duration || 1) + '초') : '사진') + ' · ' + it.gpsLabel;
    if (lb) lb.hidden = false;
    S.lightbox = shotId;
    setAct('lightbox', { id: shotId });
  }
  function closeLightbox() {
    var lb = id('rk876Lightbox'); if (lb) lb.hidden = true;
    S.lightbox = null;
  }

  /* ── 9. 요금표 연결 뷰 ─────────────────────────────────────────────────── */
  function renderFee() {
    var c = curCase(); var d = c ? c.draft : blankDraft();
    var host = id('rk876FeeDraft'); if (!host) return;
    var rows = [
      ['차량번호', d.plate || '미확인'],
      ['위험물 / 특이사항', [d.un, d.cargo].filter(Boolean).join(' · ') || '-'],
      ['파손·전도 상태', d.damage || '-'],
      ['권장 투입 장비', d.equip || '-']
    ];
    var h = '';
    for (var i = 0; i < rows.length; i++) h += '<span><b>' + esc(rows[i][0]) + '</b>' + esc(rows[i][1]) + '</span>';
    host.innerHTML = h;
  }

  /* ── 10. 구난·특수작업 동의서 ──────────────────────────────────────────── */
  function agreePhraseHtml(M) {
    var vatLabel = (M.vatMode === 'ex') ? '부가세 별도' : '부가세 포함';
    return M.valid ? ('<strong>총 작업 비용 ' + esc(money(M.amount)) + '원(' + vatLabel + ')</strong>') : ('<strong>총 작업 비용 미입력(' + vatLabel + ')</strong>');
  }
  function agreePhrasePlain(M) {
    var vatLabel = (M.vatMode === 'ex') ? '부가세 별도' : '부가세 포함';
    return M.valid ? ('총 작업 비용 ' + money(M.amount) + '원(' + vatLabel + ')') : ('총 작업 비용 미입력(' + vatLabel + ')');
  }
  function agreeHtml(M, plate) {
    var haz = (curCase() && curCase().draft.un) ? ' (유해화학물질 적재 포함)' : '';
    var p = plate || '미확인';
    return '본인은 위 차량(<strong>' + esc(p) + '</strong>)의 현장 사고 구난·특수작업' + esc(haz) + '에 대한 작업 내용과 ' + agreePhraseHtml(M) + '에 사전 설명을 듣고 동의하며, 작업 완료 후 위 비용 지급을 확약합니다.';
  }
  function agreePlain(M, plate) {
    var haz = (curCase() && curCase().draft.un) ? ' (유해화학물질 적재 포함)' : '';
    var p = plate || '미확인';
    return '본인은 위 차량(' + p + ')의 현장 사고 구난·특수작업' + haz + '에 대한 작업 내용과 ' + agreePhrasePlain(M) + '에 사전 설명을 듣고 동의하며, 작업 완료 후 위 비용 지급을 확약합니다.';
  }
  function renderConsent() {
    var c = curCase(); var d = c ? c.draft : blankDraft();
    var set = function (i, t) { var e = id(i); if (e) e.textContent = t; };
    set('rk876ConsentDate', fmtDate());
    set('rk876CRPlate', d.plate || '미확인');
    set('rk876CRClient', d.client || '-');
    set('rk876CRPlace', d.place || '-');
    set('rk876CREquip', d.equip || '-');
    set('rk876CRDate', fmtDate());
    var haz = [d.un, d.cargo].filter(Boolean).join(' · ');
    var hb = id('rk876CHazBox');
    if (hb) { if (haz) { hb.hidden = false; set('rk876CRHaz', haz); } else hb.hidden = true; }
    var amt = id('rk876Amount');
    if (amt && document.activeElement !== amt) { var dg = digits(S.consent.amount); amt.value = dg ? money(Number(dg)) : ''; }
    paintConsentCalc();
    setupSig();
    paintVoice();
  }
  function paintConsentCalc() {
    var M = computeMoney(); var c = curCase(); var plate = c ? c.draft.plate : '';
    var pd = id('rk876PriceDisp'), vd = id('rk876VatDisp'), ag = id('rk876AgreeTxt');
    if (pd) pd.textContent = M.valid ? (money(M.amount) + '원') : '금액을 입력하세요';
    if (vd) {
      if (!M.valid) vd.textContent = '부가세 별도/포함을 골라 주세요';
      else if (M.vatMode === 'ex') vd.textContent = '부가세 별도 · 부가세 ' + money(M.vat) + '원 · 총액(부가세 포함) ' + money(M.total) + '원';
      else vd.textContent = '부가세 포함 · 공급가 ' + money(M.supply) + '원 · 부가세 ' + money(M.vat) + '원';
    }
    if (ag) ag.innerHTML = agreeHtml(M, plate);
    var ex = id('rk876VatEx'), vin = id('rk876VatIn');
    if (ex) { ex.classList.toggle('is-on', M.vatMode === 'ex'); ex.setAttribute('aria-pressed', M.vatMode === 'ex' ? 'true' : 'false'); }
    if (vin) { vin.classList.toggle('is-on', M.vatMode === 'in'); vin.setAttribute('aria-pressed', M.vatMode === 'in' ? 'true' : 'false'); }
  }
  function setAmount(v) {
    S.consent.amount = digits(v);
    var amt = id('rk876Amount'); if (amt) amt.value = S.consent.amount ? money(Number(S.consent.amount)) : '';
    paintConsentCalc(); setAct('amount', { digits: S.consent.amount });
    return S.consent.amount;
  }
  function setVat(m) {
    S.consent.vat = (m === 'in') ? 'in' : 'ex';
    paintConsentCalc(); pulse(); setAct('vat', { mode: S.consent.vat });
    return S.consent.vat;
  }

  function setupSig() {
    var cv = id('rk876Sig'); if (!cv) return;
    var r = cv.getBoundingClientRect(); if (r.width < 20 || r.height < 10) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var wpx = Math.round(r.width * dpr), hpx = Math.round(r.height * dpr);
    if (S.sig.ready && cv.width === wpx && cv.height === hpx) return;
    cv.width = wpx; cv.height = hpx;
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0f1d33'; ctx.lineWidth = 3.4;
    S.sig.ctx = ctx; S.sig.ready = true; S.sig.dpr = dpr; S.sig.hasStroke = false; S.sig.drawing = false;
    var h = id('rk876SigHint'); if (h) h.style.display = 'flex';
    var e = id('rk876Err'); if (e) e.textContent = '';
  }
  function sigPos(e) {
    var cv = id('rk876Sig'); var r = cv.getBoundingClientRect();
    var t = (e.touches && e.touches[0]) ? e.touches[0] : e;
    return [t.clientX - r.left, t.clientY - r.top];
  }
  function sigStart(e) {
    if (!S.sig.ready) setupSig();
    S.sig.drawing = true; S.sig.hasStroke = true;
    var h = id('rk876SigHint'); if (h) h.style.display = 'none';
    var er = id('rk876Err'); if (er) er.textContent = '';
    var p = sigPos(e); S.sig.lx = p[0]; S.sig.ly = p[1];
    var ctx = S.sig.ctx; if (ctx) { ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0] + 0.1, p[1] + 0.1); ctx.stroke(); }
  }
  function sigMove(e) {
    if (!S.sig.drawing) return;
    var ctx = S.sig.ctx; if (!ctx) return;
    var p = sigPos(e);
    ctx.beginPath(); ctx.moveTo(S.sig.lx, S.sig.ly); ctx.lineTo(p[0], p[1]); ctx.stroke();
    S.sig.lx = p[0]; S.sig.ly = p[1];
  }
  function sigEnd() { if (!S.sig.drawing) return; S.sig.drawing = false; setAct('sig-end'); }
  function clearSig() {
    var cv = id('rk876Sig'), ctx = S.sig.ctx;
    if (cv && ctx) { ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); ctx.restore(); }
    S.sig.hasStroke = false;
    var h = id('rk876SigHint'); if (h) h.style.display = 'flex';
    var e = id('rk876Err'); if (e) e.textContent = '';
    setAct('sig-clear');
  }

  /* ── 10b. v886 105 — 음성 녹음 동의 ──────────────────────────────────────── */
  function fmtDur(sec) { sec = Math.max(0, Math.round(Number(sec) || 0)); return Math.floor(sec / 60) + ':' + pad(sec % 60); }
  function voiceReady() { return !!(S.voice.state === 'recorded' && S.voice.blob); }
  function paintVoicePlay() {
    var pl = id('rk876VoicePlay'); if (!pl) return;
    var on = !!(S.voice.audio && S.voice.audio.src && !S.voice.audio.paused);
    pl.textContent = on ? '■ 정지' : '▶ 다시 듣기';
  }
  function paintVoice() {
    var v = S.voice;
    var btn = id('rk876VoiceBtn'), done = id('rk876VoiceDone'), msg = id('rk876VoiceMsg'), att = id('rk876VoiceAttach');
    if (btn) {
      btn.hidden = (v.state === 'recorded');
      btn.classList.toggle('is-rec', v.state === 'recording');
      btn.setAttribute('aria-pressed', v.state === 'recording' ? 'true' : 'false');
      btn.textContent = v.state === 'recording' ? ('● 녹음 중 ' + fmtDur(v.elapsed) + ' · 중지') : '🎙️ 음성 녹음 동의';
    }
    if (done) done.hidden = (v.state !== 'recorded');
    if (att) att.innerHTML = '<i></i>' + (v.state === 'recorded' ? ('음성 동의 첨부됨 · ' + fmtDur(S.voice.dur)) : '음성 동의 첨부됨');
    if (msg) { if (v.msg) { msg.hidden = false; msg.textContent = v.msg; } else { msg.hidden = true; msg.textContent = ''; } }
    paintVoicePlay();
  }
  function paintVoiceTimer() {
    var v = S.voice; if (v.state !== 'recording') return;
    v.elapsed = Math.max(0, Math.floor((now() - v.startAt) / 1000));
    var btn = id('rk876VoiceBtn');
    if (btn) btn.textContent = '● 녹음 중 ' + fmtDur(v.elapsed) + ' · 중지';
  }
  function stopVoiceTracks() {
    var v = S.voice;
    clearInterval(v.timer); v.timer = 0;
    try { if (v.stream) v.stream.getTracks().forEach(function (tk) { try { tk.stop(); } catch (e0) {} }); } catch (e1) {}
    v.stream = null;
  }
  function startVoice() {
    var v = S.voice; if (v.state === 'recording') return false;
    v.msg = '';
    try {
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function' || typeof window.MediaRecorder === 'undefined') {
        v.msg = '이 기기·브라우저에서는 음성 녹음을 지원하지 않아요 — 위 서명란에 서명해 주세요';
        setAct('voice-unsupported'); paintVoice(); toast('이 기기에서는 음성 녹음을 지원하지 않아요'); return false;
      }
      setAct('voice-request'); paintVoice();
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (!S.open || S.view !== 'consent') { try { stream.getTracks().forEach(function (tk) { tk.stop(); }); } catch (e0) {} return; }
        var mr;
        try { mr = new MediaRecorder(stream); }
        catch (e1) {
          try { stream.getTracks().forEach(function (tk) { tk.stop(); }); } catch (e2) {}
          v.msg = '음성 녹음을 시작하지 못했어요 — 위 서명란에 서명해 주세요'; v.state = 'idle'; paintVoice(); toast('음성 녹음을 시작하지 못했어요'); return;
        }
        v.stream = stream; v.mr = mr; v.chunks = [];
        mr.ondataavailable = function (e) { if (e && e.data && e.data.size) v.chunks.push(e.data); };
        mr.onstop = function () {
          stopVoiceTracks();
          var blob = null;
          try { blob = new Blob(v.chunks, { type: (mr && mr.mimeType) || 'audio/webm' }); } catch (e3) { blob = null; }
          if (blob && blob.size > 0) {
            if (v.url) { try { URL.revokeObjectURL(v.url); } catch (e4) {} }
            v.blob = blob; v.url = URL.createObjectURL(blob);
            v.dur = Math.max(1, Math.round((now() - v.startAt) / 1000)); v.elapsed = v.dur;
            v.state = 'recorded'; v.msg = ''; v.audio = null;
            S.counts.voiceStops++;
            setAct('voice-recorded', { dur: v.dur, size: blob.size });
          } else {
            v.state = 'idle'; v.msg = '녹음된 소리가 없어요 — 다시 시도하거나 위 서명란에 서명해 주세요';
            setAct('voice-empty');
          }
          paintVoice();
        };
        try { mr.start(); } catch (e5) {
          stopVoiceTracks(); v.state = 'idle'; v.msg = '음성 녹음을 시작하지 못했어요 — 위 서명란에 서명해 주세요';
          paintVoice(); toast('음성 녹음을 시작하지 못했어요'); return;
        }
        v.state = 'recording'; v.startAt = now(); v.elapsed = 0; v.msg = '';
        S.counts.voiceStarts++;
        clearInterval(v.timer); v.timer = setInterval(paintVoiceTimer, 250);
        pulse(); paintVoice(); setAct('voice-start');
      }).catch(function (err) {
        v.state = 'idle';
        v.msg = '마이크를 사용할 수 없어요 — 권한을 허용하거나 위 서명란에 서명해 주세요';
        setAct('voice-denied', { reason: (err && err.name) || 'error' });
        paintVoice(); toast('마이크를 사용할 수 없어요');
      });
    } catch (e6) {
      v.state = 'idle'; v.msg = '마이크를 사용할 수 없어요 — 위 서명란에 서명해 주세요';
      paintVoice(); toast('마이크를 사용할 수 없어요'); return false;
    }
    return true;
  }
  function stopVoice() {
    var v = S.voice; if (v.state !== 'recording') return false;
    clearInterval(v.timer); v.timer = 0;
    try { if (v.mr && v.mr.state !== 'inactive') { v.mr.stop(); return true; } } catch (e0) {}
    stopVoiceTracks(); v.state = 'idle'; v.msg = '녹음을 저장하지 못했어요 — 다시 시도해 주세요'; paintVoice();
    return false;
  }
  function onVoiceBtn() { if (S.voice.state === 'recording') return stopVoice(); return startVoice(); }
  function deleteVoice() {
    var v = S.voice;
    if (v.state === 'recording') { try { if (v.mr && v.mr.state !== 'inactive') { v.mr.onstop = null; v.mr.stop(); } } catch (e0) {} }
    stopVoiceTracks();
    try { if (v.audio) { v.audio.pause(); v.audio.src = ''; } } catch (e1) {}
    if (v.url) { try { URL.revokeObjectURL(v.url); } catch (e2) {} }
    v.state = 'idle'; v.blob = null; v.url = ''; v.dur = 0; v.elapsed = 0; v.chunks = []; v.mr = null; v.audio = null; v.msg = '';
    S.counts.voiceDeletes++;
    paintVoice(); pulse(); setAct('voice-delete');
    return true;
  }
  function cancelVoice() {
    var v = S.voice;
    if (v.state === 'recording') { try { if (v.mr && v.mr.state !== 'inactive') { v.mr.onstop = null; v.mr.stop(); } } catch (e0) {} }
    stopVoiceTracks();
    try { if (v.audio) { v.audio.pause(); v.audio.src = ''; } } catch (e1) {}
    if (v.url) { try { URL.revokeObjectURL(v.url); } catch (e2) {} }
    v.state = 'idle'; v.blob = null; v.url = ''; v.dur = 0; v.elapsed = 0; v.chunks = []; v.mr = null; v.audio = null;
  }
  function playVoice() {
    var v = S.voice; if (!voiceReady()) return false;
    try {
      if (v.audio && !v.audio.paused) { v.audio.pause(); v.audio.currentTime = 0; paintVoicePlay(); return true; }
      if (!v.audio) {
        v.audio = new Audio();
        v.audio.onended = function () { paintVoicePlay(); };
        v.audio.onpause = function () { paintVoicePlay(); };
      }
      v.audio.src = v.url;
      var pr = v.audio.play();
      if (pr && pr.catch) pr.catch(function () { paintVoicePlay(); });
      S.counts.voicePlays++; pulse(); setAct('voice-play'); paintVoicePlay();
      return true;
    } catch (e0) { toast('다시 듣기를 재생할 수 없어요'); return false; }
  }

  /* ── 10c. v886 106 — 저장 미리보기 모달 ───────────────────────────────────── */
  var SP_HTML = ''
    + '<div class="rk-sp-top"><div class="rk-sp-ttl"><b>저장 미리보기</b><span id="rkSPSSub"></span></div></div>'
    + '<div class="rk-sp-body" id="rkSPBody"><img id="rkSPImg" alt="저장할 이미지 미리보기"></div>'
    + '<div class="rk-sp-foot">'
    +   '<button type="button" class="rk-sp-btn rk-sp-close" id="rkSPClose">닫기</button>'
    +   '<a class="rk-sp-btn rk-sp-save" id="rkSPSave" href="#" download="저장.png">저장</a>'
    + '</div>';
  function ensureSavePrev() {
    if (id('rkSpRoot')) return;
    var el = document.createElement('div');
    el.id = 'rkSpRoot'; el.className = 'rk-sp-root'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '저장 미리보기');
    el.innerHTML = SP_HTML;
    document.body.appendChild(el);
    var cl = id('rkSPClose'); if (cl) cl.addEventListener('click', function (e) { e.preventDefault(); closeSavePreview('close'); });
    var sv = id('rkSPSave');
    if (sv) sv.addEventListener('click', function () {
      S.counts.savePreviewSaves++; pulse(); setAct('save-preview-save', { filename: S.savePrev.filename || '' });
      setTimeout(function () { closeSavePreview('save'); }, 450);
    });
  }
  function openSavePreview(o) {
    if (!o || !o.dataUrl) return false;
    ensureSavePrev();
    var p = S.savePrev;
    p.open = true; p.title = String(o.title || '이미지'); p.sub = String(o.sub || '');
    p.filename = String(o.filename || '저장.png'); p.dataUrl = o.dataUrl;
    var img = id('rkSPImg'); if (img) { img.src = o.dataUrl; img.alt = p.title + ' 저장 미리보기'; }
    var sub = id('rkSPSSub'); if (sub) sub.textContent = p.sub || p.filename;
    var sv = id('rkSPSave'); if (sv) { sv.setAttribute('href', o.dataUrl); sv.setAttribute('download', p.filename); }
    var el = id('rkSpRoot'); if (el) el.hidden = false;
    var body = id('rkSPBody'); if (body) body.scrollTop = 0;
    S.counts.savePreviews++; pulse(); setAct('save-preview-open', { title: p.title, filename: p.filename });
    return true;
  }
  function closeSavePreview(reason) {
    if (!S.savePrev.open) return false;
    S.savePrev.open = false;
    var el = id('rkSpRoot'); if (el) el.hidden = true;
    setAct('save-preview-close', { reason: reason || '' });
    return true;
  }
  function openCertPreviewModal() {
    var url = S.consent.certDataUrl; if (!url) { toast('먼저 동의서를 생성해 주세요'); return false; }
    var c = curCase(); var plate = (c && c.draft && c.draft.plate) ? c.draft.plate : '현장';
    var meta = S.consent.certMeta || {};
    return openSavePreview({
      title: '구난·특수작업 동의서',
      sub: '900×1400' + (meta.amountText ? (' · ' + meta.amountText) : ''),
      filename: '구난특수작업동의서_' + plate + '.png',
      dataUrl: url
    });
  }

  /* ── 11. 완성 PNG 합성(파손 면책 포함) ─────────────────────────────────── */
  function wrapText(g, text, x, y, maxW, lh) {
    var line = '';
    for (var i = 0; i < text.length; i++) {
      var test = line + text[i];
      if (g.measureText(test).width > maxW && line) { g.fillText(line, x, y); line = text[i]; y += lh; }
      else line = test;
    }
    if (line) g.fillText(line, x, y);
    return y + lh;
  }
  function fitText(g, text, x, y, maxW, size, weight) {
    var s = size;
    while (s > 13) { g.font = (weight || 'bold') + ' ' + s + 'px "Noto Sans KR", Pretendard, sans-serif'; if (g.measureText(String(text)).width <= maxW) break; s--; }
    g.fillText(String(text), x, y); return s;
  }
  var CERT_FONT = '"Noto Sans KR", Pretendard, sans-serif';

  function makeCert(sigData, ts, cb) {
    var M = computeMoney(); var c = curCase(); var d = c ? c.draft : blankDraft();
    var plate = d.plate || '미확인';
    var W = 900, H = 1400;
    var oc = document.createElement('canvas'); oc.width = W; oc.height = H;
    var g = oc.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H);
    /* 머리띠 */
    var gr = g.createLinearGradient(0, 0, W, 150); gr.addColorStop(0, '#074699'); gr.addColorStop(1, '#0b66d6');
    g.fillStyle = gr; g.fillRect(0, 0, W, 150);
    g.fillStyle = '#fff'; g.textBaseline = 'alphabetic'; g.font = 'bold 42px ' + CERT_FONT; g.fillText('구난·특수작업 동의서', 46, 72);
    g.font = '22px ' + CERT_FONT; g.fillStyle = 'rgba(255,255,255,.94)'; g.fillText('전국렉카연대 · 현장 전자 서명 · ' + ts, 46, 116);

    /* 사건 정보 */
    var y = 172;
    g.fillStyle = '#f8fafc'; g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; rr(g, 42, y, W - 84, 330, 18); g.fill(); g.stroke();
    var haz = [d.un, d.cargo].filter(Boolean).join(' · ') || '-';
    var rows = [
      ['차량번호', plate, 30],
      ['상호 / 고객', d.client || '-', 24],
      ['사고 장소', d.place || '-', 23],
      ['위험물 / 특이사항', haz, 21],
      ['투입 장비·인력', d.equip || '-', 22],
      ['작업 일시', ts, 22]
    ];
    var ry = y + 50;
    for (var i = 0; i < rows.length; i++) {
      g.fillStyle = '#475569'; g.font = 'bold 20px ' + CERT_FONT; g.fillText(rows[i][0], 66, ry);
      g.fillStyle = (i === 0) ? '#074699' : '#0f172a';
      fitText(g, rows[i][1], 250, ry, W - 250 - 66, rows[i][2], 'bold');
      ry += 46;
    }

    /* 금액 박스 */
    var py = 522;
    g.fillStyle = '#eef6ff'; g.strokeStyle = '#6094d8'; g.lineWidth = 2.5; rr(g, 42, py, W - 84, 150, 18); g.fill(); g.stroke();
    g.fillStyle = '#334155'; g.font = 'bold 21px ' + CERT_FONT;
    g.fillText('사전 합의 총 작업 비용 (' + (M.vatMode === 'ex' ? '부가세 별도' : '부가세 포함') + ')', 70, py + 42);
    g.fillStyle = '#074699'; g.font = 'bold 48px ' + CERT_FONT;
    g.fillText((M.valid ? money(M.amount) : '0') + '원', 70, py + 98);
    g.fillStyle = '#526480'; g.font = 'bold 19px ' + CERT_FONT;
    var subTx = (M.vatMode === 'ex')
      ? ('부가세 ' + money(M.vat) + '원 · 부가세 포함 총액 ' + money(M.total) + '원')
      : ('공급가 ' + money(M.supply) + '원 · 부가세 ' + money(M.vat) + '원 포함');
    g.fillText(subTx, 70, py + 132);

    /* 동의 본문 */
    g.fillStyle = '#0f172a'; g.font = '22px ' + CERT_FONT;
    var body = agreePlain(M, plate);
    y = wrapText(g, body, 52, 706, W - 104, 35) + 14;

    /* 빨간 파손 면책 박스 */
    var wy = y, wh = 172;
    g.fillStyle = '#fef2f2'; g.strokeStyle = '#fca5a5'; g.lineWidth = 2; rr(g, 42, wy, W - 84, wh, 16); g.fill(); g.stroke();
    g.fillStyle = '#b91c1c'; g.font = 'bold 22px ' + CERT_FONT; g.fillText(WAIVER_TITLE, 66, wy + 38);
    g.fillStyle = '#7f1d1d'; g.font = 'bold 21px ' + CERT_FONT;
    wrapText(g, WAIVER_BODY, 66, wy + 72, W - 132, 32);
    y = wy + wh + 20;

    /* 서명 박스 */
    var sy = y, shh = 262;
    g.fillStyle = '#f8fafc'; g.strokeStyle = '#94a3b8'; g.lineWidth = 2; rr(g, 42, sy, W - 84, shh, 18); g.fill(); g.stroke();
    var nameEl = id('rk876SignerName'), phoneEl = id('rk876SignerPhone');
    var nameTxt = (nameEl && nameEl.value.trim()) || '현장 확인자';
    var phoneTxt = (phoneEl && phoneEl.value.trim()) ? (' / ' + phoneEl.value.trim()) : '';
    g.fillStyle = '#334155'; g.font = 'bold 23px ' + CERT_FONT; g.fillText('확인자 서명: ' + nameTxt + phoneTxt, 70, sy + 44);
    g.fillStyle = '#64748b'; g.font = '19px ' + CERT_FONT; g.fillText('서명 일시: ' + ts, 70, sy + 76);
    var hasVoice = voiceReady();
    if (hasVoice) {
      g.fillStyle = '#0e8a64'; g.font = 'bold 19px ' + CERT_FONT; g.textAlign = 'right';
      g.fillText('음성 녹음 동의 첨부 · ' + fmtDur(S.voice.dur), W - 70, sy + 76); g.textAlign = 'left';
    }
    g.fillStyle = '#64748b'; g.font = '18px ' + CERT_FONT;
    g.fillText('전국렉카연대 · 1599-4984 · 본 문서는 현장 전자 서명으로 생성됐습니다.', 46, H - 24);

    var meta = {
      title: '구난·특수작업 동의서', plate: plate, amount: M.amount, vatMode: M.vatMode, supply: M.supply, vat: M.vat, total: M.total,
      amountText: (M.valid ? money(M.amount) + '원' : '0원'), vatText: subTx,
      waiverTitle: WAIVER_TITLE, waiver: WAIVER_BODY, agree: body, ts: ts, name: nameTxt, phone: phoneTxt,
      hasSig: !!S.sig.hasStroke, voice: { recorded: hasVoice, dur: hasVoice ? S.voice.dur : 0, durText: hasVoice ? fmtDur(S.voice.dur) : '' },
      sections: ['title', 'info', 'price', 'agree', 'waiver', 'signature'].concat(hasVoice ? ['voice'] : []).concat(['ts']), w: W, h: H
    };
    if (!sigData) { var outNo = oc.toDataURL('image/png'); if (cb) cb(outNo, meta); return; }
    var img = new Image();
    img.onload = function () {
      try {
        var maxW = W - 140, maxH = 140;
        var sc = Math.min(maxW / img.width, maxH / img.height);
        var dw = Math.round(img.width * sc), dh = Math.round(img.height * sc);
        var dx = Math.round((W - dw) / 2), dy = sy + 92 + Math.round((maxH - dh) / 2);
        g.drawImage(img, dx, dy, dw, dh);
      } catch (e0) {}
      var out = oc.toDataURL('image/png');
      if (cb) cb(out, meta);
    };
    img.onerror = function () {
      var out = oc.toDataURL('image/png');
      if (cb) cb(out, meta);
    };
    img.src = sigData;
  }

  function saveCert() {
    var M = computeMoney(); var er = id('rk876Err');
    if (!M.valid) { if (er) er.textContent = '총 작업 비용을 숫자로 입력해 주세요.'; toast('총 작업 비용을 먼저 입력해 주세요'); return false; }
    var hasSig = !!S.sig.hasStroke, hasVoice = voiceReady();
    if (!hasSig && !hasVoice) { if (er) er.textContent = '위 서명란에 서명하거나 [🎙️ 음성 녹음 동의]로 음성을 녹음해 주세요.'; toast('서명 또는 음성 동의가 필요해요'); return false; }
    if (er) er.textContent = '';
    var sigData = null;
    if (hasSig) { var cv = id('rk876Sig'); sigData = cv.toDataURL('image/png'); }
    var ts = fmtTs(new Date());
    S.consent.ts = ts; S.consent.signed = true;
    S.cam.saving = true;
    setAct('cert-saving');
    makeCert(sigData, ts, function (dataUrl, meta) {
      S.cam.saving = false;
      S.consent.certDataUrl = dataUrl; S.consent.certMeta = meta; S.counts.certs++;
      setAct('cert-made', { len: dataUrl.length });
      if (S.view === 'consent') goto('cert'); else if (S.open) showView('cert');
      else renderCert();
      openCertPreviewModal();
    });
    return true;
  }
  function renderCert() {
    var img = id('rk876CertImg'), save = id('rk876CertSave'), sc = id('rk876CertScroll');
    if (img && S.consent.certDataUrl) img.src = S.consent.certDataUrl;
    if (sc) sc.classList.remove('is-zoom');
    if (save) {
      var c = curCase(); var d = c ? c.draft : {};
      var plate = (d && d.plate) ? d.plate : '현장';
      save.setAttribute('download', '구난특수작업동의서_' + plate + '.png');
      save.setAttribute('href', S.consent.certDataUrl || '#');
    }
  }
  function shareCert() {
    var url = S.consent.certDataUrl; if (!url) { toast('먼저 동의서를 생성해 주세요'); return false; }
    var c = curCase(); var plate = (c && c.draft && c.draft.plate) ? c.draft.plate : '현장';
    var fname = '구난특수작업동의서_' + plate + '.png';
    try {
      if (navigator.share) {
        S.counts.shares++;
        try {
          fetch(url).then(function (r) { return r.blob(); }).then(function (b) {
            var f = new File([b], fname, { type: 'image/png' });
            if (navigator.canShare && navigator.canShare({ files: [f] })) return navigator.share({ files: [f], title: '구난·특수작업 동의서', text: '구난·특수작업 동의서' });
            return navigator.share({ title: '구난·특수작업 동의서', text: '현장 서명 완료 — 구난·특수작업 동의서' });
          }).catch(function () { toast('공유를 취소했어요'); });
        } catch (e0) { toast('공유를 취소했어요'); }
        setAct('share'); return true;
      }
    } catch (e1) {}
    S.counts.shareFallback++;
    toast('이 브라우저에서는 공유를 지원하지 않아요 · [이미지 저장]을 눌러 주세요');
    setAct('share-fallback'); return false;
  }

  /* ── 12. 검증 API ──────────────────────────────────────────────────────── */
  function state() {
    var c = curCase(); var M = computeMoney();
    var cv = id('rk876View'), vid = id('rk876Vid'); var T = window.__talk || {};
    var wc = null; try { wc = document.querySelector('#pfDeck .tr-pf-card[data-pf="' + WIP_KEY + '"]'); } catch (e0) {}
    var root = id('rk876Root');
    return {
      version: VERSION, open: S.open, opens: S.opens, closes: S.closes, view: S.view, nav: S.nav.slice(),
      rootHidden: root ? root.hidden : null,
      cam: {
        prepared: S.cam.prepared, livestream: S.cam.livestream, fallbackReason: S.cam.fallbackReason, mode: S.cam.mode,
        grid: S.cam.grid, levelOn: S.cam.levelOn, levelMode: S.cam.levelMode, tilt: S.cam.tilt, levelSeen: S.cam.orientSeen,
        zoom: S.cam.zoom, zoomMode: S.cam.zoomMode, torch: S.cam.torch, torchSupported: S.cam.torchSupported, rot: !!S.cam.rot,
        recording: S.cam.recording, recDur: S.cam.recDur, frames: S.cam.frames, rafOn: S.cam.rafOn,
        canvasW: cv ? cv.width : 0, canvasH: cv ? cv.height : 0, canvasHidden: cv ? cv.hidden : null,
        videoHidden: vid ? vid.hidden : null, videoTransform: vid ? (vid.style.transform || '') : '',
        videoReady: vid ? vid.readyState : 0, busy: !!S.cam.busy, lastShutter: S.cam.lastShutter ? cloneNums(S.cam.lastShutter) : null,
        saving: !!S.cam.saving
      },
      cases: S.cases.map(function (cc) {
        return {
          id: cc.id, no: cc.no, title: cc.title, count: cc.items.length, aiDone: !!cc.aiDone, aiMock: !!cc.aiMock,
          draft: cloneNums(cc.draft), edited: cloneNums(cc.edited),
          items: cc.items.map(function (it) { return { id: it.id, type: it.type, tsLabel: it.tsLabel, timeLabel: it.timeLabel, gpsLabel: it.gpsLabel, gps: it.gps ? { ok: it.gps.ok, lat: it.gps.lat || null, lng: it.gps.lng || null } : null, dur: it.duration || 0, hasImg: !!it.dataUrl && it.dataUrl.length > 100, len: it.dataUrl ? it.dataUrl.length : 0, uploaded: !!it.uploaded }; })
        };
      }),
      curCase: S.curCase, draft: c ? cloneNums(c.draft) : blankDraft(), analyzing: S.analyzing, aiMode: S.aiMode,
      consent: {
        vat: S.consent.vat, amount: S.consent.amount, valid: M.valid, supply: M.supply, vatAmt: M.vat, total: M.total,
        signed: S.consent.signed, ts: S.consent.ts, hasCert: !!(S.consent.certDataUrl && S.consent.certDataUrl.length > 1000),
        certLen: S.consent.certDataUrl ? S.consent.certDataUrl.length : 0, certMeta: S.consent.certMeta ? cloneNums(S.consent.certMeta) : null,
        sigHasStroke: !!S.sig.hasStroke, hasSig: !!S.sig.hasStroke,
        voiceState: S.voice.state, voiceRecorded: voiceReady(), voiceDur: S.voice.dur, voiceDurText: voiceReady() ? fmtDur(S.voice.dur) : '',
        voiceMsg: S.voice.msg || '', voiceUrlLen: S.voice.url ? S.voice.url.length : 0, voiceBlobSize: S.voice.blob ? S.voice.blob.size : 0
      },
      savePreview: { open: !!S.savePrev.open, title: S.savePrev.title || '', sub: S.savePrev.sub || '', filename: S.savePrev.filename || '',
        hasImg: !!(S.savePrev.dataUrl && S.savePrev.dataUrl.length > 1000), imgLen: S.savePrev.dataUrl ? S.savePrev.dataUrl.length : 0 },
      certZoom: !!S.certZoom, lightbox: S.lightbox || null,
      counts: cloneNums(S.counts), toast: cloneNums(S.toast), lastAct: S.lastAct ? cloneNums(S.lastAct) : null,
      widget: (function () { try { return { added: !!wc, inOrder: (T.PF_DECK_ORDER || []).indexOf(WIP_KEY), inVis: (T.PF_VISIBLE_ORDER || []).indexOf(WIP_KEY), centered: !!(wc && wc.classList.contains('is-c')), rect: rectOf(wc), dots: document.querySelectorAll('#pfDots i').length }; } catch (e2) { return { added: false }; } })(),
      histState: (function () { try { return history.state; } catch (e3) { return null; } })()
    };
  }

  window.__rk876 = {
    version: VERSION, WIP_KEY: WIP_KEY, WAIVER: { title: WAIVER_TITLE, body: WAIVER_BODY }, MOCK_AI: MOCK_AI, FEE_ROWS: FEE_ROWS,
    state: state, buildDom: buildDom, ensureWidget: ensureWidget,
    open: open, close: close, goto: goto, back: requestBack,
    takePhoto: function () { onShutter(); return state(); },
    setMode: setMode, setZoom: setZoom,
    toggleGrid: toggleGrid, toggleLevel: toggleLevel, toggleTorch: toggleTorch, toggleRot: toggleRot,
    simTilt: simTilt, clearTilt: clearTilt,
    newCase: function () { newCase(); return state(); }, selectCase: selectCase,
    setAmount: setAmount, setVat: setVat,
    saveCert: saveCert, shareCert: shareCert,
    openLightbox: openLightbox, closeLightbox: closeLightbox,
    openSavePreview: openSavePreview, closeSavePreview: closeSavePreview, openCertPreviewModal: openCertPreviewModal,
    startVoice: startVoice, stopVoice: stopVoice, deleteVoice: deleteVoice, playVoice: playVoice, voiceToggle: onVoiceBtn
  };

  /* ── 13. 시작 ──────────────────────────────────────────────────────────── */
  function init() {
    try { document.addEventListener('click', onDocClickCapture, true); } catch (e0) {}
    ensureWidget();
    setTimeout(ensureWidget, 350);
    setTimeout(ensureWidget, 1100);
    setInterval(function () { if (!S.widget.added) ensureWidget(); }, 900);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
