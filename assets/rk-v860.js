/*! rk-v860.js — v860 1차 보조 레이어
   · 1안 — 복합 명령(한 문장 2개 이상 실행 의도) 포개기 + 도로 CCTV 4구분·위치 우선·정직한 빈 상태
       - worker /api/intent 가 actions[] 로 나눠 주면 talk-mode 가 순서대로 적용 · rk-v860 이 스택(LIFO 1겹씩)과 미니 위젯 레일(#rk860Stack)을 맡는다
       - 도로 CCTV: 대표 이름 «도로 CCTV» + 안쪽 4구분 칩(고속도로 · 일반국도 · 전용도로 · 시내도로) + 빠른 필터(내 주변·전국·정체·소통·교통 정보·6곳 보기·사고·돌발·지도) + 지역 검색
       - 전용도로·시내도로 = 공개 실시간 영상 API 없음 → 다른 영상으로 채우지 않고 정직한 빈 상태 문구
       - 말·톡 «주변 CCTV 보여줘» → 폰 위치(navigator.geolocation) 내 주변 필터 진입 · 위치 거부/실패 시 지역 검색 입력창 폴백
       - ★ 도로 CCTV 와 전국관제는 절대 합치지 않는다(별개 화면 그대로)
   · 2안 — 만능 카메라 판독 mode 분리 연결 + 서류 칸 자동삽입 확대
       - 카메라 대표 이름 «만능 카메라» + 안쪽 판독 칩(자동·사고·부품·차량·특장·번호판·경고등·명함·차량등록증·사업자등록증·손글씨·타이어·부품 가격·현장 4컷) → /api/vision 본문 mode 로 전송
       - 번호판·차량등록증·명함·사업자등록증 판독 결과(docFields) → 구난동의서·표준요금 계산서·내 위치 전송의 빈 칸만 자동 입력(있는 값은 그대로)
   · 실폰 09:40 긴급 2건
       - 상단 관제 알약 «1차 5km 관제 중» (360~384dp 에서도 절대 안 잘림)
       - 하단 큰 버튼 «내위치공유하기» (미등록·등록 고객·초기 로드 어느 상태에서든 일관)
*/
(function () {
  'use strict';
  if (window.__rk860) return;
  var V = '860';
  try { document.documentElement.setAttribute('data-rk860', V); } catch (eH) {}

  var S = {
    ticks: 0,
    fix: { radar: 0, send: 0, i18n: 0 },
    cam: { mode: 'auto', outside: 0, selects: 0, barSeen: 0 },
    cctv: { road: 'hw', quick: '', place: '', pending: '', nearDenied: false, focusSearchDone: false, opens: 0, lastView: '', keys: 0 },
    compound: { active: false, steps: [], baseDepth: 0, pushes: 0, doneAt: 0, block: false, blockUntil: 0, blocked: 0 },
    apply: { n: 0, last: null, log: [] },
    mic: { cur: 0, t0: 0, t1: 0, retries: 0, retryAt: 0 },
    ytFb: { vid: '', since: 0, playing: false, shown: 0, ms: 5000 },
    back: { doc: 0, cctv: 0, route: 0 },
    role: 'towed',
    log: []
  };
  try { var r0 = localStorage.getItem('rk860_car_role_v1'); if (r0 === 'own' || r0 === 'towed') S.role = r0; } catch (eR0) {}

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function txt(e) { return e ? String(e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function log(k, v) { try { S.log.push({ k: k, v: v, at: Date.now() }); if (S.log.length > 60) S.log.shift(); } catch (e) {} }
  function T() { return window.__talk || null; }
  function viewNow() { try { return (window.__talk && window.__talk.state && window.__talk.state.view) || ''; } catch (e) { return ''; } }
  function now() { return Date.now(); }

  /* ══════════════════════════════════════════════════════════════════════════
     A. 실폰 09:40 긴급 2건
        ① 상단 2줄 우측 관제 알약: «1차 5km 반경 이내 관제 중» → «1차 5km 관제 중» (360~384dp 잘림 0)
        ② 하단 큰 버튼: 어느 상태에서든 «내위치공유하기» 일관
     ══════════════════════════════════════════════════════════════════════════ */
  function fixI18n() {
    var u = window.__rk815u;
    if (!u || !u.I18N || !u.I18N.ko) return;
    if (u.I18N.ko.r1 !== '1차 5km 관제 중') { u.I18N.ko.r1 = '1차 5km 관제 중'; S.fix.i18n++; }
    if (u.I18N.ko.r2 !== '2차 15km 관제 중') { u.I18N.ko.r2 = '2차 15km 관제 중'; S.fix.i18n++; }
    if (u.I18N.ko.r3 !== '3차 30km 관제 중') { u.I18N.ko.r3 = '3차 30km 관제 중'; S.fix.i18n++; }
    if (u.I18N.ko.send !== '내위치공유하기') { u.I18N.ko.send = '내위치공유하기'; S.fix.i18n++; }
  }
  var RADAR_SHORT_RE = /^\d차\s+[\d.]+km\s+관제 중$/;
  function tickRadarSend() {
    var tx = id('dvRadarTx');
    if (tx) {
      var s0 = txt(tx);
      if (s0 && /관제\s*중/.test(s0) && !RADAR_SHORT_RE.test(s0)) {
        var m = s0.match(/^(\d)차\s+([\d.]+)\s*km\s*(?:반경\s*이내\s*)?관제\s*중/);
        var want = m ? (m[1] + '차 ' + m[2] + 'km 관제 중') : '1차 5km 관제 중';
        if (txt(tx) !== want) { tx.setAttribute('data-rk859-full', s0); tx.textContent = want; S.fix.radar++; }
      }
    }
    var sb = id('dvSendBtn');
    if (sb) {
      var sp = sb.querySelector('[data-u18n="send"]');
      if (sp) { if (txt(sp) !== '내위치공유하기') { sp.textContent = '내위치공유하기'; S.fix.send++; } }
      else if (!sb.children.length && txt(sb) !== '내위치공유하기') { sb.textContent = '내위치공유하기'; S.fix.send++; }
      if (sb.getAttribute('data-rk860-send') !== '1') { sb.setAttribute('data-rk860-send', '1'); }
    }
    var ub = id('rk820UniTile');
    if (ub) {
      var usp = ub.querySelector('span');
      if (usp && txt(usp) !== '내위치공유하기') { usp.textContent = '내위치공유하기'; S.fix.send++; }
      else if (!usp && !ub.children.length && txt(ub) !== '내위치공유하기') { ub.textContent = '내위치공유하기'; S.fix.send++; }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     B. 2안 — 만능 카메라 판독 칩 (대표 이름 «만능 카메라» + 안쪽 칩)
     ══════════════════════════════════════════════════════════════════════════ */
  var CAM_CHIPS = [
    ['auto', '자동'], ['accident', '사고·부품'], ['tow', '차량·특장'], ['plate', '번호판'], ['warning', '경고등'],
    ['card', '명함'], ['carreg', '차량등록증'], ['bizreg', '사업자등록증'], ['hand', '손글씨'], ['tire', '타이어'],
    ['partprice', '부품 가격'], ['bundle4', '현장 4컷']
  ];
  var CAM_LABEL = {}; CAM_CHIPS.forEach(function (c) { CAM_LABEL[c[0]] = c[1]; });
  var CAM_PRECISE = { accident: 1, tow: 1, plate: 1, doc: 1, bizreg: 1, carreg: 1, card: 1 };
  var CAM_NAMES = {
    '만능 카메라': 'auto', '사고·부품 판독': 'accident', '차량·특장 판독': 'tow', '번호판 인식': 'plate',
    '계기판 경고등 판독': 'warning', '명함 판독': 'card', '차량등록증 촬영': 'carreg', '사업자등록증 인식': 'bizreg',
    '손글씨 판독': 'hand', '타이어·공기압': 'tire', '부품 가격 조회': 'partprice', '현장 4컷 촬영': 'bundle4',
    '주변 유가 조회': 'fuel_outside'
  };
  function camPrecise(code) { return !!CAM_PRECISE[String(code || '')]; }
  function ensureCamBar() {
    var cam = id('ctCam'); if (!cam || cam.hidden) return;
    var bar = id('rk860CamBar');
    if (!bar) {
      bar = document.createElement('div'); bar.id = 'rk860CamBar'; bar.className = 'rk860-cam-bar';
      bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '만능 카메라 판독 칩');
      bar.innerHTML = '<div class="rk860-cam-hd"><b>만능 카메라</b><span id="rk860CamSub">자동 분류</span></div>'
        + '<div class="rk860-cam-chips" id="rk860CamChips">'
        + CAM_CHIPS.map(function (c) { return '<button type="button" class="rk860-cam-chip" data-rk860-camc="' + c[0] + '" aria-pressed="false">' + esc(c[1]) + '</button>'; }).join('')
        + '</div>'
        + '<div class="rk860-cam-notice" id="rk860CamNotice" hidden></div>';
      var top = id('ctCamTop');
      try {
        if (top && top.parentNode === cam) { if (top.nextSibling) cam.insertBefore(bar, top.nextSibling); else cam.appendChild(bar); }
        else if (top && top.parentNode) top.parentNode.insertBefore(bar, top.nextSibling);
        else cam.appendChild(bar);
      } catch (eIns) { try { cam.appendChild(bar); } catch (eIns2) {} }
      bar.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk860-camc]') : null;
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        camSelect(b.getAttribute('data-rk860-camc'));
      });
    }
    S.cam.barSeen++;
    syncCamChips();
  }
  function syncCamChips() {
    var bar = id('rk860CamBar'); if (!bar) return;
    var cur = (window.__talkCam && window.__talkCam.getVisionMode) ? window.__talkCam.getVisionMode() : S.cam.mode;
    S.cam.mode = cur || 'auto';
    qa('.rk860-cam-chip', bar).forEach(function (b) {
      var on = b.getAttribute('data-rk860-camc') === S.cam.mode;
      if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var sub = id('rk860CamSub');
    if (sub) sub.textContent = (S.cam.mode === 'auto') ? '자동 분류' : ('판독 칩 · ' + (CAM_LABEL[S.cam.mode] || ''));
    try { window.__rk860CamMode = S.cam.mode; } catch (e0) {}
  }
  function camSelect(code) {
    if (!window.__talkCam || !window.__talkCam.setVisionMode) return false;
    var c = String(code || 'auto');
    if (c === 'fuel' || c === 'fuel_outside') { showCamOutsideNotice(); return false; }
    S.cam.mode = window.__talkCam.setVisionMode(c);
    S.cam.selects++;
    syncCamChips();
    log('camSelect', S.cam.mode);
    return true;
  }
  function showCamOutsideNotice() {
    var bar = id('rk860CamBar'); if (!bar) return null;
    var n = id('rk860CamNotice');
    if (!n) { n = document.createElement('div'); n.id = 'rk860CamNotice'; n.className = 'rk860-cam-notice'; bar.appendChild(n); }
    n.textContent = '📍 주변 유가 조회는 위치 조회 기능이에요 — 카메라 판독 메뉴 밖 · [생활·기상]의 주변 유가에서 확인하세요';
    n.hidden = false;
    S.cam.outside++;
    try { window.__rk860OutsideNotice = { name: '주변 유가 조회', at: now() }; } catch (e0) {}
    return n;
  }
  function camSelectByName(name) {
    var nm = String(name || '').replace(/\s+/g, '');
    var code = null;
    Object.keys(CAM_NAMES).forEach(function (k) { if (!code && k.replace(/\s+/g, '') === nm) code = CAM_NAMES[k]; });
    if (!code) return null;
    if (code === 'fuel_outside') { showCamOutsideNotice(); return 'fuel_outside'; }
    return camSelect(code);
  }
  /* 말·톡: 카메라 판독 칩 이름으로 들어온 명령(«번호판 읽어줘»·«사업자등록증 읽어줘» …) */
  function camCmdIntent(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s || s.length > 30) return null;
    var t = s.replace(/\s+/g, '');
    if (/(?:꺼(?!내)|끄|닫|종료|멈춰|정지|지워|삭제|취소)/.test(t)) return null;
    if (/(?:방법|어떻게|뭐야|뭔지|기능|설명|사용법|기록|이력|목록|폴더|갤러리)/.test(t)) return null;
    var rules = [
      [/(?:사고\s*부위|사고\s*부품)\s*(?:판독|인식|분석|읽어|찍어)/, 'accident', '사고·부품'],
      [/(?:차량\s*특장|특장)\s*(?:판독|인식|분석|읽어|찍어)/, 'tow', '차량·특장'],
      [/번호판\s*(?:인식|읽어|판독|찍어|촬영|봐)/, 'plate', '번호판'],
      [/(?:계기판\s*)?경고등\s*(?:판독|인식|읽어|봐)/, 'warning', '경고등'],
      [/명함\s*(?:판독|인식|읽어|찍어|촬영|봐)/, 'card', '명함'],
      [/(?:차량\s*등록증|자동차\s*등록증)\s*(?:촬영|찍어|읽어|판독|인식|봐)/, 'carreg', '차량등록증'],
      [/사업자\s*등록증\s*(?:인식|읽어|판독|찍어|촬영|봐)/, 'bizreg', '사업자등록증'],
      [/손글씨\s*(?:판독|인식|읽어|찍어|봐)/, 'hand', '손글씨'],
      [/타이어(?:\s*공기압)?\s*(?:알려|판독|확인|봐|찍어)/, 'tire', '타이어'],
      [/부품\s*가격\s*(?:조회|알려|검색|찾아|봐|확인)/, 'partprice', '부품 가격'],
      [/현장\s*4\s*컷\s*(?:촬영|찍어|찍자|봐)/, 'bundle4', '현장 4컷'],
      [/주변\s*유가\s*(?:조회|알려|찾아|보여|봐|확인)/, 'fuel', '주변 유가']
    ];
    for (var i = 0; i < rules.length; i++) {
      if (rules[i][0].test(t)) {
        var code = rules[i][1], label = rules[i][2];
        if (code === 'fuel') return { code: 'fuel', label: label, outside: true, reply: '주변 유가 조회는 위치 조회 기능이에요 — 카메라 판독이 아니라서 [생활·기상]의 주변 유가에서 확인하시면 돼요.' };
        return { code: code, label: label, outside: false, reply: '' };
      }
    }
    return null;
  }
  /* 메뉴(유리 폴더·전체 메뉴)에 «주변 유가 조회»가 카메라 밖 위치 조회임을 표시 */
  function markOutsideMenu() {
    qa('[data-rk860-outside]').length;
    var els = qa('[data-glass-label], [data-rk823-label], button, a');
    for (var i = 0; i < els.length && i < 400; i++) {
      var e = els[i];
      if (e.getAttribute('data-rk860-outside') === '1') continue;
      if (e.children.length > 2) continue;
      if (txt(e) === '주변 유가 조회') {
        e.setAttribute('data-rk860-outside', '1');
        e.setAttribute('title', '주변 유가 조회는 위치 조회 기능이에요 — 카메라 판독 메뉴 밖');
        if (!e.querySelector('.rk860-out-tag')) { var tag = document.createElement('i'); tag.className = 'rk860-out-tag'; tag.textContent = '위치 조회'; e.appendChild(tag); }
      }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     C. 1안 — 도로 CCTV 4구분(고속도로·일반국도·전용도로·시내도로) + 위치 우선 + 정직한 빈 상태
     ══════════════════════════════════════════════════════════════════════════ */
  var CCTVS = [['hw', '고속도로'], ['rd', '일반국도'], ['ex', '전용도로'], ['city', '시내도로']];
  var QUICKS = [['near', '📍 내 주변'], ['all', '전국'], ['jam', '정체·소통'], ['traffic', '교통 정보'], ['monitor', '6곳 보기'], ['incident', '사고·돌발'], ['map', '지도']];
  var CCTVS_MAP = { hw: '고속도로', rd: '일반국도', ex: '전용도로', city: '시내도로' };
  var QUICKS_MAP = {}; QUICKS.forEach(function (x) { QUICKS_MAP[x[0]] = x[1].replace(/^📍\s*/, ''); });
  var CCTV_EMPTY_MSG = '현재 이 구역의 공개 실시간 영상이 없어요. 고속도로·일반국도를 확인하거나 지역 이름으로 검색해 주세요.';

  function cctvEmptyMsg() { return CCTV_EMPTY_MSG; }
  function applyFilterState(f) {
    f = String(f || '').trim();
    if (!f) return false;
    if (f === 'hw' || f === 'rd' || f === 'ex' || f === 'city') { S.cctv.road = f; S.cctv.quick = ''; }
    else if (f === 'jam') { S.cctv.quick = 'jam'; S.cctv.road = 'hw'; }
    else if (QUICKS_MAP[f]) { S.cctv.quick = f; }
    else return false;
    return true;
  }
  function cctvCurrentKey() {
    if (S.cctv.road === 'ex' || S.cctv.road === 'city') return S.cctv.road;
    if (S.cctv.quick) return S.cctv.quick;
    return S.cctv.road;
  }
  function cctvRoad() {
    if (S.cctv.road === 'ex' || S.cctv.road === 'city') return '';
    var qk = S.cctv.quick;
    if (qk === 'jam') return 'hw';
    if (qk) return '';
    return S.cctv.road || 'hw';
  }
  function cctvEmptyNow() { return S.cctv.road === 'ex' || S.cctv.road === 'city'; }
  function cctvFilterLabel() {
    if (S.cctv.quick === 'near') return '내 주변';
    if (S.cctv.quick) return QUICKS_MAP[S.cctv.quick] || S.cctv.quick;
    return CCTVS_MAP[S.cctv.road] || '고속도로';
  }
  /* 폰 위치 주변 우선 정렬(가까운 순) */
  function cctvSort(items) {
    if (!Array.isArray(items)) return items;
    return items.slice().sort(function (a, b) {
      var da = Number(a && a.distKm), db = Number(b && b.distKm);
      if (!isFinite(da)) da = 1e9; if (!isFinite(db)) db = 1e9;
      return da - db;
    });
  }
  function cctvParseFilterFromText(raw) {
    var t = String(raw || '').replace(/\s+/g, '').toLowerCase();
    if (!t) return '';
    if (/전용도로/.test(t)) return 'ex';
    if (/시내도로/.test(t)) return 'city';
    if (/(일반)?국도/.test(t) && !/전국도로/.test(t)) return 'rd';   /* «전국 도로 CCTV» 가 «국도» 로 오인되지 않게 */
    if (/고속도로/.test(t) && /(정체|소통)/.test(t)) return 'jam';
    if (/고속도로/.test(t)) return 'hw';
    if (/정체|소통/.test(t)) return 'jam';
    if (/교통정보/.test(t)) return 'traffic';
    if (/모니터|6곳|여섯곳|6분할/.test(t)) return 'monitor';
    if (/사고|돌발/.test(t)) return 'incident';
    if (/지도/.test(t)) return 'map';
    if (/주변|근처|인근|부근|가까운/.test(t)) return 'near';
    if (/전국/.test(t)) return 'all';
    if (/cctv|씨씨티비|씨씨티브이|시씨티비|씨티비|도로영상|실시간영상/.test(t)) return 'hw';
    return '';
  }
  function closeCctvSheetIfOpen() {
    try {
      var sh = id('cctv-sheet');
      if (sh && !sh.hidden && typeof window.rkCctvClose === 'function') window.rkCctvClose();
    } catch (e0) {}
  }
  /* talk-mode applyCctvDirectCmd 맨 앞에서 호출: 말귀 문자열 → 필터 선택 */
  function onCctvOpen(raw, place) {
    var f = S.cctv.pending || '';
    S.cctv.pending = '';
    if (!f) f = cctvParseFilterFromText(raw);
    var changed = false;
    if (f) { var before = cctvCurrentKey(); changed = (f !== before); applyFilterState(f); }
    S.cctv.place = String(place || S.cctv.place || '');
    if (f === 'near') { S.cctv.nearDenied = false; S.cctv.focusSearchDone = false; }
    S.cctv.opens++;
    if (cctvEmptyNow()) closeCctvSheetIfOpen();
    log('cctvOpen', { f: f, road: S.cctv.road, quick: S.cctv.quick, place: S.cctv.place, changed: changed });
    return { f: f, changed: changed };
  }
  /* 복합 명령 각 단계 앞: action.params.cctvFilter 로 상태를 먼저 정하고, 바뀌면 talk-mode 캐시를 비워 재조회 */
  function prepareCctvStep(a) {
    var f = a && a.params && a.params.cctvFilter ? String(a.params.cctvFilter) : '';
    if (!f) return false;
    var changed = (f !== cctvCurrentKey());
    S.cctv.pending = f;
    if (changed) {
      var cs = (T() && T().cctvState) || null;
      if (cs) { cs.doc = null; cs.rendered = false; cs.loading = false; cs.loadingP = null; }
    }
    return true;
  }
  function refreshCctvForState() {
    var t = T(); if (!t) return;
    var cs = t.cctvState;
    if (cs) { cs.doc = null; cs.rendered = false; cs.loading = false; cs.loadingP = null; }
    try { t.openView('cctv', { raw: '' }); } catch (e0) {}
  }
  function setCctvFilter(f, opts) {
    if (!applyFilterState(f)) return false;
    if (cctvEmptyNow()) closeCctvSheetIfOpen();
    if (opts && opts.resetPlace) S.cctv.place = '';
    refreshCctvForState();
    return true;
  }
  function ensureCctvBar() {
    var view = q('.tr-view-cctv'); if (!view) return;
    if (!id('rk860CctvBar')) {
      var bar = document.createElement('div'); bar.id = 'rk860CctvBar'; bar.className = 'rk860-cctvbar';
      bar.innerHTML = '<div class="rk860-cctv-tabs" role="tablist" aria-label="도로 CCTV 구분">'
        + CCTVS.map(function (c) { return '<button type="button" role="tab" class="rk860-roadchip" data-rk860-road="' + c[0] + '" aria-selected="false">' + esc(c[1]) + '</button>'; }).join('')
        + '</div><div class="rk860-cctv-quick" role="group" aria-label="도로 CCTV 빠른 필터">'
        + QUICKS.map(function (x) { return '<button type="button" class="rk860-quickchip" data-rk860-quick="' + x[0] + '" aria-pressed="false">' + esc(x[1]) + '</button>'; }).join('')
        + '</div>'
        + '<div class="rk860-cctv-search" id="rk860CctvSearch"><input id="rk860CctvQ" type="search" placeholder="지역 이름으로 검색 (예: 매송IC)" aria-label="지역 이름으로 도로 CCTV 검색" enterkeyhint="search" autocomplete="off"><button type="button" id="rk860CctvGo">검색</button></div>'
        + '<div class="rk860-cctv-state" id="rk860CctvState" role="status" aria-live="polite" hidden></div>';
      var head = q('.tr-view-head', view);
      if (head && head.nextSibling) view.insertBefore(bar, head.nextSibling); else view.insertBefore(bar, view.firstChild);
      bar.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        var rc = t.closest('[data-rk860-road]');
        if (rc) {
          e.preventDefault(); e.stopPropagation();
          var code = rc.getAttribute('data-rk860-road');
          S.cctv.road = code; S.cctv.quick = ''; S.cctv.place = '';
          S.cctv.nearDenied = false; S.cctv.focusSearchDone = false;
          if (cctvEmptyNow()) closeCctvSheetIfOpen();
          refreshCctvForState();
          log('roadChip', code);
          return;
        }
        var qb = t.closest('[data-rk860-quick]');
        if (qb) {
          e.preventDefault(); e.stopPropagation();
          var qk = qb.getAttribute('data-rk860-quick');
          if (S.cctv.quick === qk) { S.cctv.quick = ''; }
          else {
            if (qk === 'jam') { S.cctv.road = 'hw'; S.cctv.quick = 'jam'; }
            else if (qk === 'near') { S.cctv.quick = 'near'; S.cctv.nearDenied = false; S.cctv.focusSearchDone = false; }
            else { S.cctv.quick = qk; }
          }
          S.cctv.place = '';
          if (cctvEmptyNow()) closeCctvSheetIfOpen();
          refreshCctvForState();
          log('quickChip', S.cctv.quick);
          return;
        }
        if (t.closest('#rk860CctvGo')) { e.preventDefault(); e.stopPropagation(); doCctvSearch(); }
      });
      var inp = id('rk860CctvQ');
      if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); doCctvSearch(); } });
    }
    syncCctvBar();
  }
  function doCctvSearch() {
    var inp = id('rk860CctvQ'); if (!inp) return false;
    var v = String(inp.value || '').replace(/\s+/g, ' ').trim();
    if (!v) { try { inp.focus(); } catch (e0) {} return false; }
    var t = T(); if (!t) return false;
    /* 전용도로·시내도로에는 공개 영상이 없으므로 지역 검색은 고속도로·일반국도(전체)로 찾는다 */
    if (cctvEmptyNow()) { S.cctv.road = 'hw'; S.cctv.quick = 'all'; }
    S.cctv.place = v;
    var cs = t.cctvState;
    if (cs) { cs.doc = null; cs.rendered = false; cs.place = ''; }
    try { t.openView('cctv', { raw: v, place: v, kw: v }); } catch (e1) {}
    S.cctv.nearDenied = false;
    log('search', v);
    return true;
  }
  function syncCctvBar() {
    var bar = id('rk860CctvBar'); if (!bar || viewNow() !== 'cctv') return;
    var roadOn = (S.cctv.quick === '' || S.cctv.quick === 'jam');
    qa('.rk860-roadchip', bar).forEach(function (b) {
      var on = roadOn && b.getAttribute('data-rk860-road') === S.cctv.road;
      if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    qa('.rk860-quickchip', bar).forEach(function (b) {
      var on = b.getAttribute('data-rk860-quick') === S.cctv.quick;
      if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    var st = id('rk860CctvState'), sw = id('rk860CctvSearch');
    /* 위치 거부/실패 감지 → 지역 검색 입력 폴백 */
    if (S.cctv.quick === 'near') {
      var fb = window.__talkCctvFallback;
      var grid = id('cctvGrid');
      var gtx = txt(grid);
      var denied = !!((fb && fb.needLoc) || /현재 위치를 확인할 수 없어요|위치 권한/.test(gtx) || (window.__talkGeo && window.__talkGeo.ok === false && /0곳/.test(txt(id('cctvSub')))));
      S.cctv.nearDenied = denied;
    } else { S.cctv.nearDenied = false; }
    if (st) {
      if (cctvEmptyNow()) {
        st.hidden = false;
        st.textContent = CCTVS_MAP[S.cctv.road] + ' · 공개 실시간 영상 API 없음 — 다른 영상으로 채우지 않아요. 고속도로·일반국도를 고르거나 지역 이름으로 검색하세요.';
      } else if (S.cctv.nearDenied) {
        st.hidden = false;
        st.textContent = '위치 권한이 꺼져 있어요 — 아래에 지역 이름을 넣어 검색해 주세요 (예: 매송IC · 수원 · 평택)';
      } else { st.hidden = true; st.textContent = ''; }
    }
    if (sw) {
      var fbn = (S.cctv.quick === 'near' && S.cctv.nearDenied);
      sw.classList.toggle('rk860-fallback', fbn);
      if (fbn && !S.cctv.focusSearchDone) {
        S.cctv.focusSearchDone = true;
        try { var inp = id('rk860CctvQ'); if (inp) { inp.placeholder = '위치 권한 꺼짐 — 지역 이름 검색 (예: 매송IC)'; inp.focus(); } } catch (eF) {}
      }
      if (!fbn && S.cctv.focusSearchDone) { S.cctv.focusSearchDone = false; }
    }
    /* 가까운 순 안내 한 줄(내 주변·위치 우선) */
    try {
      var note = id('cctvNote');
      var nt = txt(note);
      if (nt && /국토부 ITS 실시간/.test(nt) && !/가까운 순/.test(nt)) note.textContent = nt + ' · 내 주변 가까운 순';
    } catch (eN0) {}
    var cards = qa('#cctvGrid .tr-cctv-card').length;
    var emptyEl = q('#cctvGrid .tr-cctv-empty');
    window.__rk860CctvView = {
      road: S.cctv.road, quick: S.cctv.quick, place: S.cctv.place,
      label: cctvFilterLabel(), cards: cards, emptyText: txt(emptyEl),
      sub: txt(id('cctvSub')), note: txt(id('cctvNote')), nearDenied: !!S.cctv.nearDenied,
      roadParam: cctvRoad(), emptyNow: cctvEmptyNow()
    };
  }

  /* ══════════════════════════════════════════════════════════════════════════
     D. 1안 — 복합 명령 스택 레일(#rk860Stack · LIFO 1겹씩)
     ══════════════════════════════════════════════════════════════════════════ */
  function stackArr() { try { return (window.__talk && window.__talk.rkStack) || null; } catch (e) { return null; } }
  function stackDepth() { var st = stackArr(); return st ? st.length : 0; }
  function stackKeys() { var st = stackArr(); return st ? st.map(function (x) { return x && x.key; }) : []; }
  function pushLayer(key, closeFn) {
    var st = stackArr(); if (!st) return false;
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    try { window.__talkNavDepth = st.length; window.__talkNavPath = st.map(function (x) { return x.key; }); } catch (e1) {}
    S.compound.pushes++;
    return true;
  }
  function ensureStackRail() {
    var el = id('rk860Stack');
    if (!el) {
      el = document.createElement('div'); el.id = 'rk860Stack'; el.className = 'rk860-stack';
      el.setAttribute('role', 'group'); el.setAttribute('aria-label', '복합 명령 — 차례로 포갠 화면'); el.hidden = true;
      el.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk860-step]') : null; if (!b) return;
        e.preventDefault(); e.stopPropagation();
        focusStep(Number(b.getAttribute('data-rk860-step')));
      });
      document.body.appendChild(el);
    }
    return el;
  }
  function renderStackRail() {
    var el = ensureStackRail();
    var st = S.compound.steps;
    if (!S.compound.active || st.length < 2) { el.hidden = true; el.innerHTML = ''; return; }
    var html = '<div class="rk860-stack-hd"><i></i>복합 명령 ' + st.length + '개 · 뒤로가기 = 한 겹씩</div>';
    st.forEach(function (s, i) {
      html += '<button type="button" class="rk860-w" data-rk860-step="' + i + '"><em>' + (i + 1) + '</em><b>' + esc(s.label) + '</b></button>';
    });
    el.innerHTML = html;
    el.hidden = false;
  }
  function focusStep(i) {
    var st = S.compound.steps[i]; if (!st) return false;
    var a = st.action || {}; var p = a.params || {};
    if (p.docPage) { try { T().openDocSet(p.docPage); } catch (e0) {} return true; }
    if (p.cctvFilter) { applyFilterState(p.cctvFilter); if (cctvEmptyNow()) closeCctvSheetIfOpen(); refreshCctvForState(); return true; }
    if (a.intent === 'open_screen') { try { T().openGoNow({}); } catch (e1) {} return true; }
    if (a.intent === 'camera') { try { T().openTalkCam(); camSelect(p.camMode || 'auto'); } catch (e2) {} return true; }
    if (st.kind === 'cctv') { refreshCctvForState(); return true; }
    if (st.kind === 'docset') { try { T().openDocSet('consent'); } catch (e3) {} return true; }
    return false;
  }
  /* talk-mode applyCompoundActions 단계 전후 훅 */
  /* 사용자 말풍선 스캔(rk-v816l)이 복합 명령 도중 window.__talk.openView('cctv') 로 화면을 가로쳐
     스택이 꼬이는 것을 막는다 — 복합 실행 중에는 외부 호출의 cctv openView 만 조용히 무시 */
  function installOpenGuard() {
    var t = T(); if (!t || t.__rk860OpenGuarded || typeof t.openView !== 'function') return;
    var orig = t.openView;
    t.openView = function (name, opts) {
      try {
        if (name === 'cctv' && S.compound.block) { S.compound.blocked++; log('blockStrayCctv', { at: now() }); return; }
      } catch (e0) {}
      return orig.apply(t, arguments);
    };
    t.__rk860OpenGuarded = true;
  }
  function setCompoundBlock(v) {
    S.compound.block = !!v;
    if (v) S.compound.blockUntil = now() + 5000;
    return S.compound.block;
  }
  function beforeStep(i, a, actions) {
    if (i === 0) {
      S.compound.steps = []; S.compound.active = true; S.compound.baseDepth = stackDepth(); S.compound.doneAt = 0;
      S.compound.block = true; S.compound.blockUntil = now() + 5000;
    }
    var t = T() || {};
    log('before', { i: i, depth: stackDepth(), view: (t.state && t.state.view) || '', keys: stackKeys() });
    return {
      depth: stackDepth(),
      dsPage: (t.dsState && t.dsState.page != null) ? Number(t.dsState.page) : 0,
      view: (t.state && t.state.view) || '',
      cctv: { road: S.cctv.road, quick: S.cctv.quick, place: S.cctv.place }
    };
  }
  function afterStep(i, a, act, before, actions) {
    var t = T();
    var depth = stackDepth();
    log('after', { i: i, depth: depth, beforeDepth: before ? before.depth : -1 });
    var added = before ? (depth - before.depth) : 0;
    if (added <= 0 && before) {
      /* 같은 뷰 안에서 페이지·필터만 바뀐 경우 → LIFO 1겹(v860:N)을 대신 쌓아 뒤로가기로 직전 상태 복원 */
      var snap = before;
      var restore = function () {
        try {
          if (snap.view === 'docset' && t && t.dsSetPage) { t.dsSetPage(snap.dsPage); }
          else if (snap.view === 'cctv') {
            S.cctv.road = snap.cctv.road; S.cctv.quick = snap.cctv.quick; S.cctv.place = snap.cctv.place;
            refreshCctvForState();
          } else if (snap.view === 'cctv' || snap.view === '') {
            /* 다른 뷰에서 cctv 로 안 바뀐 경우(같은 화면) — 필터만 되돌림 */
            S.cctv.road = snap.cctv.road; S.cctv.quick = snap.cctv.quick; S.cctv.place = snap.cctv.place;
            refreshCctvForState();
          }
        } catch (eR) {}
      };
      if (pushLayer('v860:' + i, restore)) added = 1;
    }
    var label = (a && a.label) || (act && act.reply) || (a && a.command) || ('단계 ' + (i + 1));
    label = String(label).replace(/^도로 CCTV\s*·\s*/, 'CCTV ');
    S.compound.steps.push({ label: label, kind: (act && act.kind) || (a && a.intent) || '', action: a, i: i, added: added, afterDepth: depth });
    log('step', { i: i, label: label, added: added, depth: stackDepth(), keys: stackKeys() });
    return { added: added };
  }
  function finishCompound(applied) {
    S.compound.active = S.compound.steps.length >= 2;
    S.compound.doneAt = now();
    S.compound.blockUntil = now() + 1400;
    renderStackRail();
    try {
      window.__rk860Compound = {
        active: S.compound.active, baseDepth: S.compound.baseDepth, at: now(),
        steps: S.compound.steps.map(function (s) { return { label: s.label, kind: s.kind, added: s.added }; }),
        keys: stackKeys(), depth: stackDepth(), pushes: S.compound.pushes
      };
    } catch (e0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     E. 1안 — 복합 명령 로컬 분리(감지·폴백) — worker rk860CompoundSplit 과 같은 규칙
     ══════════════════════════════════════════════════════════════════════════ */
  var CAM_RULES = [
    [/(사고\s*부위|사고\s*부품|사고\s*판독)/, 'accident'], [/(차량\s*특장|특장\s*판독|특장차\s*판독)/, 'tow'], [/(번호판)/, 'plate'],
    [/(계기판|경고등)/, 'warning'], [/(명함)/, 'card'], [/(차량\s*등록증|자동차\s*등록증)/, 'carreg'], [/(사업자\s*등록증)/, 'bizreg'],
    [/(손글씨)/, 'hand'], [/(타이어|공기압)/, 'tire'], [/(부품\s*가격)/, 'partprice'], [/(현장\s*4\s*컷|4\s*컷|네\s*컷)/, 'bundle4'], [/(주변\s*유가|유가\s*조회|주유소\s*유가)/, 'fuel']
  ];
  var CAM_META = { auto: ['자동 분류', '자동 분류'], accident: ['사고·부품', '사고·부품 판독해줘'], tow: ['차량·특장', '차량·특장 판독해줘'], plate: ['번호판', '번호판 읽어줘'], warning: ['경고등', '계기판 경고등 판독해줘'], card: ['명함', '명함 읽어줘'], carreg: ['차량등록증', '차량등록증 찍어줘'], bizreg: ['사업자등록증', '사업자등록증 읽어줘'], hand: ['손글씨', '손글씨 읽어줘'], tire: ['타이어', '타이어 공기압 알려줘'], partprice: ['부품 가격', '부품 가격 알려줘'], bundle4: ['현장 4컷', '현장 4컷 찍어줘'], fuel: ['주변 유가', '주변 유가 알려줘'] };
  function normClause(s) {
    var x = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    x = x.replace(/^(?:레키야|레키|렉키야|렉키)[,]?\s*/, '');
    x = x.replace(/^\s*(?:그리고|그리구|또는|또|및|그다음|다음으로|이어서)\s+/, '');
    x = x.replace(/(?:을|를)?\s*(?:같이|함께|동시에|한꺼번에|한번에)\s*(?=(?:보여|열어|켜|띄워|틀어|꺼내|찾아|알려|읽어|찍어|보내|해|줘|주세요|봐))/g, ' ');
    x = x.replace(/([가-힣A-Za-z0-9])\s*(?:도|역시)\s+(?=(?:보여|열어|켜|띄워|틀어|꺼내|찾아|알려|읽어|찍어|보내|해|줘|주세요|봐))/g, '$1 ');
    x = x.replace(/\s*(?:같이|함께)\s*$/, '').trim();
    x = x.replace(/(알려|보여|열어|꺼내|찾아|해|읽어|찍어|틀어|켜|띄워)(?:주)?고$/, '$1줘');
    x = x.replace(/(알려|보여|열어|꺼내|찾아|해|읽어|찍어|틀어|켜|띄워)(?:주)?고요$/, '$1줘요');
    x = x.replace(/[.,!?~…。！？]+$/g, '').trim();
    return x;
  }
  function splitClauses(text) {
    var s = String(text || '').replace(/\s+/g, ' ').trim();
    if (!s || s.length > 220) return [];
    var toks = s.split(' ');
    var END_RE = /(줘|줘요|주세요|주세여|봐|봐요|보세요|해요|해|까|자|주고|주고요|하고|하고요|이고|이고요)$/;
    var END_SUFFIX_G = /(알려|보여|열어|꺼내|찾아|해|주|읽어|찍어|틀어|켜|띄워|받|드|보|하|있|없|되)고$/;
    function isEnd(tk) { return END_RE.test(tk) || (tk.length >= 2 && END_SUFFIX_G.test(tk)); }
    var clauses = [], cur = [];
    for (var i = 0; i < toks.length; i++) {
      cur.push(toks[i]);
      if (i < toks.length - 1 && isEnd(toks[i]) && cur.join(' ').replace(/\s+/g, '').length >= 3) {
        var nxt = toks[i + 1] || '';
        if (nxt && !/^(?:같이|함께|동시에|한꺼번에|한번에|좀|도|역시|한번|다시|그리고|그리구|또|또는|및)$/.test(nxt)) {
          clauses.push(cur.join(' ')); cur = [];
        }
      }
    }
    if (cur.length) clauses.push(cur.join(' '));
    return clauses.map(function (x) { return x.trim(); }).filter(function (x) { return x && x.replace(/\s+/g, '').length >= 2; });
  }
  function camModeInClause(c) {
    var t = String(c || '').replace(/\s+/g, '');
    if (!t) return null;
    if (/(?:꺼(?!내)|끄|닫|종료|멈춰|정지|취소|지워|삭제)/.test(t)) return null;
    if (!/(읽어|판독|찍어|촬영|인식|알려|보여|열어|켜|분석|조회|찾아|봐|확인)/.test(t)) return null;
    for (var i = 0; i < CAM_RULES.length; i++) {
      if (CAM_RULES[i][0].test(t)) {
        var code = CAM_RULES[i][1]; var meta = CAM_META[code] || [code, code];
        return { code: code, label: meta[0], command: meta[1] };
      }
    }
    return null;
  }
  function cctvActionFromClause(c) {
    var t = String(c || '').replace(/\s+/g, '');
    var isCctv = /(cctv|씨씨티브이|씨씨티비|시씨티비|씨티비|시티비|도로\s*영상|실시간\s*영상|교통\s*정보|돌발\s*정보|고속도로.*(?:영상|보여|꺼내|틀어|켜))/i.test(t);
    if (!isCctv) return null;
    var filter = 'hw', label = '도로 CCTV · 고속도로', cmd = '고속도로 CCTV 보여줘';
    if (/전용\s*도로/.test(t)) { filter = 'ex'; label = '도로 CCTV · 전용도로'; cmd = '전용도로 CCTV 보여줘'; }
    else if (/시내\s*도로/.test(t)) { filter = 'city'; label = '도로 CCTV · 시내도로'; cmd = '시내도로 CCTV 보여줘'; }
    else if (/일반\s*국도|국도/.test(t)) { filter = 'rd'; label = '도로 CCTV · 일반국도'; cmd = '일반국도 CCTV 보여줘'; }
    else if (/고속도로/.test(t) && /(정체|소통)/.test(t)) { filter = 'jam'; label = '도로 CCTV · 정체·소통'; cmd = '고속도로 정체·소통 보여줘'; }
    else if (/고속도로/.test(t)) { filter = 'hw'; label = '도로 CCTV · 고속도로'; cmd = '고속도로 CCTV 보여줘'; }
    else if (/정체|소통/.test(t)) { filter = 'jam'; label = '도로 CCTV · 정체·소통'; cmd = '고속도로 정체·소통 보여줘'; }
    else if (/교통\s*정보/.test(t)) { filter = 'traffic'; label = '도로 CCTV · 교통 정보'; cmd = '교통 정보 보여줘'; }
    else if (/모니터|6곳|여섯\s*곳|6\s*분할/.test(t)) { filter = 'monitor'; label = '도로 CCTV · 6곳 보기'; cmd = 'CCTV 모니터 열어줘'; }
    else if (/사고|돌발/.test(t)) { filter = 'incident'; label = '도로 CCTV · 사고·돌발'; cmd = '사고·돌발 정보 보여줘'; }
    else if (/지도/.test(t)) { filter = 'map'; label = '도로 CCTV · 지도'; cmd = '도로 CCTV 지도 보여줘'; }
    else if (/주변|근처|인근|부근|가까운/.test(t)) { filter = 'near'; label = '도로 CCTV · 내 주변'; cmd = '주변 CCTV 보여줘'; }
    else if (/전국/.test(t)) { filter = 'all'; label = '도로 CCTV · 전국'; cmd = '전국 도로 CCTV 보여줘'; }
    return { intent: 'cctv', tool: 'cctv', command: cmd, params: { cctvFilter: filter }, label: label };
  }
  function clauseAction(raw) {
    var c = normClause(raw); if (!c) return null;
    var t = c.replace(/\s+/g, '');
    if (/(?:꺼(?!내)|끄|닫|종료|멈춰|정지|그만|지워|삭제|취소)/.test(t)) return null;
    if (/동의서/.test(t)) return { intent: 'open_doc', tool: 'open_doc', command: '구난동의서 열어줘', params: { docPage: 'consent' }, label: '구난동의서' };
    if (/(?:표준)?(?:요금)?계산서|청구서/.test(t)) return { intent: 'open_doc', tool: 'open_doc', command: '표준요금계산서 열어줘', params: { docPage: 'invoice' }, label: '표준요금계산서' };
    if (/요금표|운임표/.test(t) && /(보여|열어|띄워|켜|꺼내|보자|볼래|화면|창|팝업|크게|열람)/.test(t)) return { intent: 'open_doc', tool: 'open_doc', command: '표준 요금표 열어줘', params: { docPage: 'fee' }, label: '표준 요금표' };   /* v860z 70 — 명시 요청만 */
    if (/(?:유튜브|유투브|youtube)/.test(t) && /(?:틀어|재생|들려|켜|보여|열어|찾아|들어)/.test(t)) return { intent: 'youtube', tool: 'youtube', command: c, params: {}, label: '유튜브' };   /* v860 #188893 */
    var cm = camModeInClause(c);
    if (cm) return { intent: 'camera', tool: 'camera', command: cm.command, params: { camMode: cm.code }, label: cm.label };
    var cc = cctvActionFromClause(c);
    if (cc) return cc;
    if (/(?:내위치|현위치|지금위치|현재위치)/.test(t) && !/(?:전송|보내|발송|공유|문자)/.test(t) && /(?:알려|보여|열어|지도|확인|봐|켜)/.test(t)) {
      return { intent: 'open_screen', tool: 'app_open', command: '내 위치 보여줘', params: { screen: 'now' }, label: '내 위치' };
    }
    if (/전국\s*관제|관제\s*지도|관제\s*화면/.test(t)) return { intent: 'app_open', tool: 'app_open', command: '공개 관제 보여줘', params: { screen: 'obs' }, label: '전국 관제' };
    if (/(?:날씨|기온|미세먼지)/.test(t)) return { intent: 'weather', tool: 'weather', command: '날씨 알려줘', params: {}, label: '날씨' };
    return null;
  }
  function localCompound(text) {
    var clauses = splitClauses(text);
    if (!clauses || clauses.length < 2) return null;
    var acts = [];
    for (var i = 0; i < clauses.length && acts.length < 3; i++) { var a = clauseAction(clauses[i]); if (a) { a.clause = clauses[i]; acts.push(a); } }
    if (acts.length < 2) return null;
    var camN = 0; acts.forEach(function (x) { if (x.intent === 'camera') camN++; });
    if (camN > 1) return null;
    return acts;
  }
  function looksCompound(text) { return !!localCompound(text); }

  /* ══════════════════════════════════════════════════════════════════════════
     F. 2안 — 서류 칸 자동삽입 확대 (번호판·차량등록증·명함·사업자등록증 → 구난동의서·표준요금 계산서·내 위치 전송)
     ══════════════════════════════════════════════════════════════════════════ */
  var EXAMPLE_PLATE_RE = /^(?:경기40바1234|12가3456|123가4567|서울81배8091|경기96자1904|82바3764|인천88바7788|00가0000|11가1111|99가9999|31가5827)$/;
  function pickDocFields(res) {
    var d = (res && res.docFields && typeof res.docFields === 'object') ? res.docFields : {};
    function s(v) { return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
    var out = {
      plate: s(d.plate), carType: s(d.carType), owner: s(d.owner), ownerTel: s(d.ownerTel),
      company: s(d.company), person: s(d.person), phone: s(d.phone),
      bizNo: s(d.bizNo), ceo: s(d.ceo), address: s(d.address), bizType: s(d.bizType), bizItem: s(d.bizItem),
      mode: s(res && (res.visionMode || res.mode))
    };
    if (!out.company) out.company = s((res && (res.cardCompany || res.businessName)) || '');
    if (!out.person) out.person = s(res && res.cardName);
    if (!out.phone) out.phone = s((res && (res.cardPhone || res.phone)) || '');
    if (!out.address) out.address = s((res && (res.cardAddress || res.addressHint)) || '');
    if (!out.plate) out.plate = s((res && (res.plateNumber || res.plate)) || '');
    if (!out.carType && (out.mode === 'tow' || out.mode === 'accident' || out.mode === 'carreg')) out.carType = s((res && (res.carType || res.towedVehicle)) || '');
    var items = (res && Array.isArray(res.docItems)) ? res.docItems : [];
    items.forEach(function (it) {
      if (!it || typeof it !== 'object') return;
      var k = s(it.k).replace(/\s+/g, ''), v = s(it.v); if (!v) return;
      if (!out.company && /(상호|업체명|회사명)/.test(k)) out.company = v;
      if (!out.bizNo && /(사업자.*번호|등록번호)/.test(k)) out.bizNo = v;
      if (!out.ceo && /(대표자|대표$)/.test(k)) out.ceo = v;
      if (!out.address && /(주소|소재지)/.test(k)) out.address = v;
      if (!out.plate && /(차량번호|자동차등록번호)/.test(k)) out.plate = v.replace(/\s+/g, '');
      if (!out.carType && /(차명|차종)/.test(k)) out.carType = v;
      if (!out.owner && /(소유자|차주|성명)/.test(k)) out.owner = v;
    });
    out.plate = String(out.plate || '').replace(/\s+/g, '');
    if (EXAMPLE_PLATE_RE.test(out.plate)) out.plate = '';
    return out;
  }
  function setEmptyDs(field, val) {
    var t = T(); if (!t || !t.dsState || !t.dsSetField || !val) return false;
    var cur = String(t.dsState[field] == null ? '' : t.dsState[field]).trim();
    if (cur) return false;
    try { t.dsSetField(field, val); return true; } catch (e0) { return false; }
  }
  function syncConsentInputs() {
    var t = T(); if (!t || !t.dsState) return;
    var set = function (i, v) { var e = id(i); if (e && v && !String(e.value || '').trim()) e.value = v; };
    set('cn-car', t.dsState.carNo); set('cn-cartype', t.dsState.carType); set('cn-owner', t.dsState.owner);
    set('dsCarNo', t.dsState.carNo); set('dsCarType', t.dsState.carType);
  }
  function appendDocNote(line) {
    var t = T(); if (!t || !t.dsState || !line) return false;
    var cur = String(t.dsState.note || '').trim();
    if (cur.indexOf(line) >= 0) return false;
    var nv = ((cur ? (cur + '\n') : '') + line).slice(0, 400);
    try { t.dsState.note = nv; } catch (e0) { return false; }
    var ne = id('dsNote');
    if (ne && ne.value !== nv) ne.value = nv;
    try { if (t.dsSync) t.dsSync(); } catch (e1) {}
    return true;
  }
  function fillRekkaForm(o) {
    var filled = [];
    if (!o) return filled;
    var pd = String(o.phone || '').replace(/[^0-9]/g, '');
    var phoneOk = /^01[016789]\d{7,10}$/.test(pd) ? (pd.slice(0, 3) + '-' + pd.slice(3, pd.length - 4) + '-' + pd.slice(pd.length - 4)) : '';
    var carTx = [o.carType || '', o.carNo || ''].filter(Boolean).join(' ');
    var put = function (elId, v, tag) {
      var el = id(elId); if (!el || !v) return;
      if (String(el.value || '').trim()) return;
      el.value = v;
      try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e0) {}
      filled.push(tag || elId);
    };
    put('dvRekkaPhone', phoneOk, 'dvRekkaPhone');
    put('dvRekkaCar', carTx, 'dvRekkaCar');
    put('gnPhone', phoneOk, 'gnPhone');
    put('gnCar', carTx, 'gnCar');
    return filled;
  }
  function applyVisionToDocs(vals, mode) {
    var t = T(); if (!t || !vals) return { filled: [] };
    var filled = [];
    var dm = String(mode || vals.mode || '').toLowerCase();
    var carNo = '', carType = '', owner = '', ownerTel = '';
    if (dm === 'carreg') { carNo = vals.plate; carType = vals.carType; owner = vals.owner; ownerTel = vals.ownerTel || vals.phone; }
    else if (dm === 'plate') { carNo = vals.plate; carType = vals.carType; }
    else if (dm === 'card') { owner = vals.person; ownerTel = vals.phone; }
    else if (dm === 'bizreg' || dm === 'doc' || dm === 'hand' || dm === 'bundle4' || dm === 'warning' || dm === 'tire' || dm === 'partprice') {
      /* 문서·부품 — 차량 칸은 비워 둔다 */
      if (dm === 'bundle4' || dm === 'doc') { carNo = vals.plate; carType = vals.carType; }
    } else { carNo = vals.plate; carType = vals.carType; owner = vals.owner; ownerTel = vals.ownerTel; }
    var role = S.role;
    if (dm === 'carreg' && role === 'own') {
      /* «내 차» 선택: 프로필·내 차 저장(빈 값만) */
      try {
        var pj = JSON.parse(localStorage.getItem('rk853_profile_v1') || '{}') || {};
        if (carNo && !pj.plate) { pj.plate = carNo; filled.push('내 차 번호판'); }
        if (carType && !pj.car) { pj.car = carType; filled.push('내 차 차종'); }
        if (owner && !pj.name) pj.name = owner;
        localStorage.setItem('rk853_profile_v1', JSON.stringify(pj));
        var cc = JSON.parse(localStorage.getItem('rk_cust_car_v1') || '{}') || {};
        if (carNo && !cc.plate) { cc.plate = carNo; filled.push('내 차 등록 번호판'); }
        if (carType && !cc.model) { cc.model = carType; filled.push('내 차 등록 차명'); }
        localStorage.setItem('rk_cust_car_v1', JSON.stringify(cc));
      } catch (eOwn) {}
    } else {
      /* 구난동의서 · 표준요금 계산서 — 빈 칸만 채운다(수동 입력값은 그대로) */
      if (setEmptyDs('carNo', carNo)) filled.push('carNo');
      if (setEmptyDs('carType', carType)) filled.push('carType');
      if (setEmptyDs('owner', owner)) filled.push('owner');
      if (setEmptyDs('ownerTel', ownerTel)) filled.push('ownerTel');
      syncConsentInputs();
      var noteLine = '';
      if (vals.company || vals.bizNo || vals.ceo) {
        noteLine = '🏢 ' + [vals.company ? ('상호 ' + vals.company) : '', vals.ceo ? ('대표 ' + vals.ceo) : '', vals.bizNo ? ('사업자번호 ' + vals.bizNo) : '', vals.address ? ('주소 ' + vals.address) : ''].filter(Boolean).join(' · ');
      } else if (dm === 'card' && (vals.company || vals.person || vals.phone)) {
        noteLine = '💳 ' + [vals.company ? ('상호 ' + vals.company) : '', vals.person ? ('담당 ' + vals.person) : '', vals.phone ? ('연락처 ' + vals.phone) : ''].filter(Boolean).join(' · ');
      }
      if (noteLine && appendDocNote(noteLine)) filled.push('note');
    }
    /* 내 위치 전송 폼(내 연락처·차종/번호판)에도 — 빈 칸만 */
    if (carNo || carType || ownerTel) filled = filled.concat(fillRekkaForm({ carNo: carNo, carType: carType, phone: ownerTel }));
    return { filled: filled, vals: vals, role: role, mode: dm };
  }
  function onVisionResult(res, mode) {
    if (!res || typeof res !== 'object') return null;
    var vals = pickDocFields(res);
    var dm = String(mode || res.visionMode || res.mode || 'auto').toLowerCase();
    if (dm === 'auto' || !dm) {
      if (vals.plate || vals.carType) dm = 'plate_or_tool';
    }
    var r = applyVisionToDocs(vals, dm);
    S.apply.n++;
    S.apply.last = { at: now(), mode: dm, filled: r.filled, vals: vals, role: r.role };
    S.apply.log.push({ at: now(), mode: dm, filled: r.filled.slice() });
    if (S.apply.log.length > 20) S.apply.log.shift();
    try { window.__rk860Apply = S.apply.last; window.__rk860ApplyLog = S.apply.log.slice(); } catch (e0) {}
    /* 잔손질 ③ — 자동삽입 결과를 볼 서류 세트는 미니 창이 아니라 100% 큰 화면으로 (열려 있을 때) */
    try { docsetExpandNow('vision'); } catch (eDocV) {}
    return r;
  }
  /* ══════════════════════════════════════════════════════════════════════════
     F-2. 1차 잔손질 ③ — 서류 세트 자동삽입 때 «우상단 미니 창(탭하면 100% 크게)» 대신
        처음부터 100% 큰 화면으로 열기 (#189064)
        · rk854 미니 창은 대화방에서 연 화면을 42vw×34vh 로 줄여 탑바 «1/2» 페이지 칩이 «도장» 버튼과 겹쳤다.
        · openDocSet 이 끝나자마자 rk854.expanded.docset 을 «펼침»으로 표시해 한 프레임도 미니로 뜨지 않게 한다.
     ══════════════════════════════════════════════════════════════════════════ */
  function docsetExpandNow(why) {
    if (viewNow() !== 'docset') return false;
    var H = document.documentElement;
    var r854 = window.__rk854;
    if (!r854 || typeof r854.miniExpand !== 'function') return false;
    var st = null; try { st = r854.state ? r854.state() : null; } catch (e0) {}
    var miniNow = H.getAttribute('data-rk854-mini') === 'docset';
    if (!miniNow && st && st.expanded && st.expanded.docset) return false;
    if (!miniNow) {
      /* miniTick(300ms)이 줄이기 전에 잠시 표시만 해 두고 miniExpand — 화면에는 미니 클래스가 붙지 않는다 */
      H.setAttribute('data-rk854-mini', 'docset');
      try { r854.miniExpand(); } catch (e1) { try { H.removeAttribute('data-rk854-mini'); } catch (e2) {} return false; }
      /* 미니 클래스가 어디엔가 붙어 있었다면 정리 */
      try { qa('.rk854-mini').forEach(function (e) { e.classList.remove('rk854-mini'); }); } catch (e3) {}
    } else {
      try { r854.miniExpand(); } catch (e4) { return false; }
    }
    try { window.__rk860DocsetFull = { why: why || '', at: now(), n: ((window.__rk860DocsetFull && window.__rk860DocsetFull.n) || 0) + 1 }; } catch (e5) {}
    return true;
  }
  function wrapDocsetOpen() {
    var T0 = T(); if (!T0 || typeof T0.openDocSet !== 'function' || T0.openDocSet.__rk860) return;
    var orig = T0.openDocSet;
    var wrapped = function () {
      var ret = orig.apply(this, arguments);
      try { docsetExpandNow('open'); } catch (e0) {}
      return ret;
    };
    wrapped.__rk860 = 1;
    try { T0.openDocSet = wrapped; } catch (e1) {}
  }
  /* 문서 세트가 다시 그려져도(페이지 전환 등) 자동삽입 값이 빈 칸에 그대로 보이게 */
  function syncDocsetInputs() {
    var t = T(); if (!t || !t.dsState) return;
    var ds = t.dsState;
    qa('[data-dssync]').forEach(function (el) {
      var k = el.getAttribute('data-dssync'); if (!k) return;
      var v = ds[k] == null ? '' : String(ds[k]);
      if (v && !String(el.value || '').trim() && el !== document.activeElement) el.value = v;
    });
    var put = function (i, v) { var e = id(i); if (e && v && !String(e.value || '').trim() && e !== document.activeElement) e.value = v; };
    put('cn-car', ds.carNo); put('cn-cartype', ds.carType); put('cn-owner', ds.owner); put('cn-place', ds.place);
    var ne = id('dsNote'); if (ne && ds.note && !String(ne.value || '').trim() && ne !== document.activeElement) ne.value = ds.note;
  }
  /* 차량등록증 «피견인차 / 내 차» 구분 토글 (문서 세트 차량번호 줄 옆) */
  function tickRoleBar() {
    syncDocsetInputs();
    var vh = q('.ds-vehbar'); if (!vh) return;
    if (!id('rk860RoleBar')) {
      var rb = document.createElement('div'); rb.id = 'rk860RoleBar'; rb.className = 'rk860-rolebar';
      rb.setAttribute('role', 'group'); rb.setAttribute('aria-label', '차량등록증 판독 대상 — 피견인차 또는 내 차');
      rb.innerHTML = '<span>등록증</span><button type="button" data-rk860-role="towed">피견인차</button><button type="button" data-rk860-role="own">내 차</button>';
      rb.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk860-role]') : null; if (!b) return;
        e.preventDefault(); e.stopPropagation();
        setCarRole(b.getAttribute('data-rk860-role'));
      });
      if (vh.parentNode) vh.parentNode.insertBefore(rb, vh.nextSibling);
    }
    qa('#rk860RoleBar [data-rk860-role]').forEach(function (b) {
      var on = b.getAttribute('data-rk860-role') === S.role;
      if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    try { window.__rk860Role = S.role; } catch (e0) {}
  }
  function setCarRole(r) {
    S.role = (r === 'own') ? 'own' : 'towed';
    try { localStorage.setItem('rk860_car_role_v1', S.role); } catch (e0) {}
    log('role', S.role);
    return S.role;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     H. 도로 CCTV 4+1 · 전체화면 · 공통 미디어 줌 (실폰 #188381 · #188412 · #188430 · #188438)
        · 공통 미디어 기준: 글씨는 프레임 안쪽 겹침 0 · 전체화면 100dvh 세로 꽉 채움 · 핀치 줌 1x~3.5x + 드래그 + 더블탭 1x 복귀
        · 도로 CCTV(개별 타일 전체화면 · 메인 전체화면) · 공지사항 TV/홍보영상(#reelVideo) · 동영상(유튜브 iframe 외부 래퍼 scale) 공통 적용
     ══════════════════════════════════════════════════════════════════════════ */
  var ZOOM_MIN = 1, ZOOM_MAX = 3.5;
  var MZ = { list: [], n: 0, gestures: 0 };
  function clampPan(Z) {
    if (Z.z <= 1.001) { Z.tx = 0; Z.ty = 0; return; }
    var bw = (Z.box && Z.box.clientWidth) || Z.el.clientWidth || window.innerWidth;
    var bh = (Z.box && Z.box.clientHeight) || Z.el.clientHeight || window.innerHeight;
    var mx = Math.max(0, (bw * (Z.z - 1)) / 2), my = Math.max(0, (bh * (Z.z - 1)) / 2);
    Z.tx = Math.max(-mx, Math.min(mx, Z.tx));
    Z.ty = Math.max(-my, Math.min(my, Z.ty));
  }
  function zoomAttach(el, opts) {
    if (!el) return null;
    if (el.__rk860Zoom) return el.__rk860Zoom;
    opts = opts || {};
    var box = opts.box || el.parentElement || el;
    var Z = { el: el, box: box, kind: opts.kind || 'media', z: 1, tx: 0, ty: 0, min: opts.min || ZOOM_MIN, max: opts.max || ZOOM_MAX, on: false };
    el.__rk860Zoom = Z;
    Z.state = function () { return { kind: Z.kind, id: el.id || '', z: Number(Z.z.toFixed(2)), tx: Math.round(Z.tx), ty: Math.round(Z.ty), min: Z.min, max: Z.max, on: !!Z.on }; };
    Z.apply = function () {
      if (Z.z <= 1.001 && Math.abs(Z.tx) < 0.5 && Math.abs(Z.ty) < 0.5) {
        Z.z = 1; Z.tx = 0; Z.ty = 0;
        el.style.transform = ''; el.style.transformOrigin = '';
      } else {
        el.style.transformOrigin = '50% 50%';
        el.style.transform = 'translate3d(' + Z.tx.toFixed(1) + 'px,' + Z.ty.toFixed(1) + 'px,0) scale(' + Z.z.toFixed(3) + ')';
      }
      el.classList.toggle('rk860-zoomed', Z.z > 1.001);
      MZ.n++;
      try {
        window.__rk860ZoomStates = window.__rk860ZoomStates || {}; window.__rk860ZoomStates[Z.kind] = Z.state(); window.__rk860ZoomLast = Object.assign({ at: now() }, Z.state());
        if (Z.kind === 'tfs') window.__rk860TileZoom = Z.state();
      } catch (e0) {}
    };
    Z.set = function (z, tx, ty) {
      Z.z = Math.max(Z.min, Math.min(Z.max, Number(z) || 1));
      if (tx != null) Z.tx = Number(tx) || 0;
      if (ty != null) Z.ty = Number(ty) || 0;
      clampPan(Z); Z.apply(); return Z.state();
    };
    Z.zoomBy = function (d) { return Z.set(Z.z + (Number(d) || 0), Z.tx, Z.ty); };
    Z.reset = function () { Z.z = 1; Z.tx = 0; Z.ty = 0; Z.apply(); return Z.state(); };
    /* 터치 제스처: 두 손가락 핀치 1x~3.5x · 확대 상태 한 손가락 드래그 · 더블탭 1x 복귀 */
    var g = { mode: '', x0: 0, y0: 0, d0: 0, z0: 1, tx0: 0, ty0: 0, moved: 0, lastTap: 0 };
    function tdist(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
    function tmid(t) { return { x: (t[0].clientX + t[1].clientX) / 2, y: (t[0].clientY + t[1].clientY) / 2 }; }
    box.addEventListener('touchstart', function (e) {
      if (!Z.on) return;
      var ts = e.touches || [];
      if (ts.length >= 2) {
        g.mode = 'pinch'; g.d0 = Math.max(10, tdist(ts)); g.z0 = Z.z; var m0 = tmid(ts); g.x0 = m0.x; g.y0 = m0.y; g.tx0 = Z.tx; g.ty0 = Z.ty; g.moved = 1; MZ.gestures++;
        try { e.preventDefault(); } catch (e0) {}
      } else if (ts.length === 1) {
        g.mode = 'drag'; g.x0 = ts[0].clientX; g.y0 = ts[0].clientY; g.tx0 = Z.tx; g.ty0 = Z.ty; g.moved = 0;
      }
    }, { passive: false, capture: true });
    box.addEventListener('touchmove', function (e) {
      if (!Z.on || !g.mode) return;
      var ts = e.touches || [];
      if (g.mode === 'pinch' && ts.length >= 2) {
        var d = tdist(ts), m = tmid(ts);
        Z.z = Math.max(Z.min, Math.min(Z.max, g.z0 * (d / g.d0)));
        Z.tx = g.tx0 + (m.x - g.x0); Z.ty = g.ty0 + (m.y - g.y0);
        clampPan(Z); Z.apply(); g.moved = 1;
        try { e.preventDefault(); } catch (e1) {}
      } else if (g.mode === 'drag' && ts.length === 1) {
        var dx = ts[0].clientX - g.x0, dy = ts[0].clientY - g.y0;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) g.moved = 1;
        if (Z.z > 1.001) { Z.tx = g.tx0 + dx; Z.ty = g.ty0 + dy; clampPan(Z); Z.apply(); try { e.preventDefault(); } catch (e2) {} }
      }
    }, { passive: false, capture: true });
    function onEnd(e) {
      if (!Z.on) return;
      var wasPinch = (g.mode === 'pinch');
      if (g.mode === 'drag' && !g.moved && e.changedTouches && e.changedTouches.length === 1) {
        var t1 = now();
        if (t1 - g.lastTap < 340) { Z.reset(); g.lastTap = 0; try { window.__rk860ZoomReset = { kind: Z.kind, at: t1, n: ((window.__rk860ZoomReset && window.__rk860ZoomReset.n) || 0) + 1 }; } catch (e3) {} }
        else g.lastTap = t1;
      }
      if (wasPinch && Z.z <= 1.02) Z.reset();
      var ts = e.touches || [];
      if (!ts.length) g.mode = '';
      else if (ts.length === 1) { g.mode = 'drag'; g.x0 = ts[0].clientX; g.y0 = ts[0].clientY; g.tx0 = Z.tx; g.ty0 = Z.ty; g.moved = 1; }
    }
    box.addEventListener('touchend', onEnd, { passive: true, capture: true });
    box.addEventListener('touchcancel', onEnd, { passive: true, capture: true });
    el.classList.add('rk860-zoomee');
    try { box.classList.add('rk860-zoombox'); } catch (eB) {}
    MZ.list.push(Z);
    return Z;
  }
  /* 개별 CCTV 타일 전체화면 (rk814-tilefs) — 100dvh 세로 꽉 채움 + 핀치줌 */
  var TFS = { open: false, tile: null };
  function tickTileFs() {
    var ov = id('rk814-tilefs');
    var on = !!(ov && !ov.hidden);
    var tile = on ? document.querySelector('.rk814-in-fs') : null;
    if (on && tile) {
      if (!ov.classList.contains('rk860-tfs')) ov.classList.add('rk860-tfs');
      var bar = q('.rk814-tfs-bar', ov);
      var bh = bar ? Math.round(bar.getBoundingClientRect().height) : 46;
      if (!bh || bh < 20) bh = 46;
      if (ov.style.getPropertyValue('--rk860-tfs-top') !== bh + 'px') ov.style.setProperty('--rk860-tfs-top', bh + 'px');
      if (!tile.classList.contains('rk860-tfs-tile')) tile.classList.add('rk860-tfs-tile');
      var med = tile.querySelector('.rkc-rt-v, .rkc-rt-img');
      if (med) {
        var z = med.__rk860Zoom || zoomAttach(med, { kind: 'tfs', box: tile, min: ZOOM_MIN, max: ZOOM_MAX });
        z.on = true;
        if (TFS.tile !== tile) { TFS.tile = tile; z.reset(); }
        try { window.__rk860TileZoom = z.state(); } catch (e0) {}
      }
      TFS.open = true;
    } else if (TFS.open || TFS.tile) {
      if (TFS.tile) {
        var zm = TFS.tile.querySelector('.rkc-rt-v, .rkc-rt-img');
        var zz = zm && zm.__rk860Zoom;
        if (zz) { zz.on = false; zz.reset(); }
      }
      TFS.open = false; TFS.tile = null;
      if (ov) ov.classList.remove('rk860-tfs');
      try { window.__rk860TileZoom = null; } catch (e1) {}
    }
  }
  /* 유튜브 iframe 은 교차 출처라 내부 핀치가 안 된다 → 확대 중일 때만 위에 투명 캐처를 덮어 드래그·핀치를 받는다 */
  function ensureYtCatcher(frame, zy) {
    var cat = id('rk860YtCatcher');
    if (!cat) {
      cat = document.createElement('div'); cat.id = 'rk860YtCatcher'; cat.className = 'rk860-yt-catcher';
      cat.addEventListener('touchstart', function () {}, { passive: true });
      document.body.appendChild(cat);
    }
    if (zy && zy.z > 1.001) {
      var r = frame.getBoundingClientRect();
      cat.style.left = Math.round(r.left + 1) + 'px'; cat.style.top = Math.round(r.top + 1) + 'px';
      cat.style.width = Math.round(r.width - 2) + 'px'; cat.style.height = Math.round(r.height - 2) + 'px';
      cat.hidden = false; cat.setAttribute('data-frame', frame.id);
      try { window.__rk860YtCatcher = { on: true, frame: frame.id, w: Math.round(r.width), h: Math.round(r.height) }; } catch (e0) {}
    } else { cat.hidden = true; }
    return cat;
  }
  /* v860 1b (#189312) — 유튜브 iframe 이 «실제로 떠 있는지»: 숨김 아님 · 크기 있음 · src 가 youtube embed */
  function ytFrameLive(f) {
    if (!f || f.hidden || !(f.offsetWidth > 0)) return false;
    return /^https?:\/\/(?:www\.|m\.)?youtube(?:-nocookie)?\.com\/embed\//i.test(String(f.src || ''));
  }
  function ytVideoLive() {
    var w = id('ytPlayerWrap');
    if (!w || w.hidden || w.classList.contains('is-empty')) return false;
    var ids = ['ytFrame', 'ytFrame2', 'ytFrame3'];
    for (var i = 0; i < ids.length; i++) { if (ytFrameLive(id(ids[i]))) return true; }
    return false;
  }
  /* v860m 19번 — «앱 안에서 재생이 막혔어요» 안내가 떠 있으면(차단 패널·미재생 카드) 그 위에 줌 바를 얹지 않는다.
     실폰 #195800: 우측 «+ 1.5x − 1x» 줌 바가 «열까요?» 글씨 끝을 가리던 겹침 제거 */
  function ytBlockedNow() {
    try {
      var w = id('ytPlayerWrap'); if (!w) return false;
      if (w.classList.contains('is-empty')) return true;
      if (q('.tr-yt-blocked', w)) return true;
      var fb = id('rk860bYtFb'); if (fb && !fb.hidden) return true;
      if (q('.rk852-panefb:not([hidden])', w)) return true;
      var pwb = q('.rk848-pip-err', w); if (pwb && !pwb.hidden) return true;
    } catch (e0) {}
    return false;
  }
  /* 줌 컨트롤(＋ － 1x) — 유튜브·홍보영상(iframe·영상) 위에 떠서 확대/원복 */
  function activeZoomTarget() {
    var v = viewNow();
    if (v === 'youtube') {
      /* v860 1b — 영상이 재생되기 전(빈 «영상을 불러오는 중…» 화면)에는 확대 대상 없음 */
      var ids = ['ytFrame', 'ytFrame2', 'ytFrame3'];
      for (var i = 0; i < ids.length; i++) { var f = id(ids[i]); if (f && f.__rk860Zoom && ytFrameLive(f)) return f.__rk860Zoom; }
      return null;
    }
    if (v === 'reel') { var rv = id('reelVideo'); if (rv && rv.__rk860Zoom) return rv.__rk860Zoom; }
    if (v === 'cctv') { var cv = id('cctv-video'); if (cv && cv.__rk860Zoom && cv.__rk860Zoom.on) return cv.__rk860Zoom; }
    return null;
  }
  function syncZoomCtl() {
    var v = viewNow();
    /* v860 1b — 유튜브는 실제 영상이 표시될 때만 줌 바를 보여 준다(빈 화면·로딩 중에는 숨김)
       v860g 7b — 공지사항 TV(홍보영상 + 업데이트 목록)는 확대 전(1.0x)에는 줌 바를 깔끔히 숨겨
                   목록 글씨를 가리지 않는다 → 핀치로 확대(z > 1)했을 때만 영상(#reelWrap) 안쪽에 띄운다 */
    var reelZ = null;
    if (v === 'reel') { var rv0 = id('reelVideo'); reelZ = rv0 && rv0.__rk860Zoom; }
    var want = (v === 'youtube') ? (ytVideoLive() && !ytBlockedNow())
      : (v === 'reel') ? !!(reelZ && reelZ.on && reelZ.z > 1.001)
      : (v === 'cctv' && q('#cctv-player.rk-fs, #cctv-player.rk-rot'));
    var ctl = id('rk860ZoomCtl');
    if (!want) { if (ctl) ctl.hidden = true; return; }
    if (!ctl) {
      ctl = document.createElement('div'); ctl.id = 'rk860ZoomCtl'; ctl.className = 'rk860-zoomctl';
      ctl.setAttribute('role', 'group'); ctl.setAttribute('aria-label', '영상 확대·축소 — 핀치 줌 1x~3.5x · 더블탭 1x 복귀');
      ctl.innerHTML = '<button type="button" data-rk860-z="in" aria-label="영상 확대">＋</button><span id="rk860ZoomVal">1.0x</span><button type="button" data-rk860-z="out" aria-label="영상 축소">－</button><button type="button" data-rk860-z="reset" aria-label="영상 크기 1x 복귀">1x</button>';
      ctl.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk860-z]') : null; if (!b) return;
        e.preventDefault(); e.stopPropagation();
        var z = activeZoomTarget(); if (!z) return;
        var act = b.getAttribute('data-rk860-z');
        if (act === 'in') z.zoomBy(0.5); else if (act === 'out') z.zoomBy(-0.5); else z.reset();
        tickZoomTargets();
      });
      document.body.appendChild(ctl);
    }
    /* v860 1b — 유튜브면 줌 바를 영상 컨테이너(#ytPlayerWrap) 안쪽에 상대 배치 → 반반 하단 채팅 영역을 절대 침범하지 않는다
       v860g 7b — 공지사항 TV(확대 중)도 영상 영역(#reelWrap) 안쪽에만 상대 배치 → 아래 목록(tvPanel) 위로 못 내려온다 */
    var host = document.body;
    if (v === 'youtube') { var wp = id('ytPlayerWrap'); if (wp) host = wp; }
    else if (v === 'reel') { var rw = id('reelWrap'); if (rw) host = rw; }
    if (ctl.parentNode !== host) { try { host.appendChild(ctl); } catch (eH0) {} }
    ctl.classList.toggle('rk860-zctl-in', host !== document.body);
    ctl.hidden = false;
    var z = activeZoomTarget();
    var val = id('rk860ZoomVal'); if (val) val.textContent = (z ? z.z : 1).toFixed(1) + 'x';
    var ob = ctl.querySelector('[data-rk860-z="out"]'); if (ob) ob.disabled = !z || z.z <= 1.001;
  }
  function tickZoomTargets() {
    tickTileFs();
    /* 메인 CCTV 전체화면(rk-fs · rk-rot) — 핀치줌 1x~3.5x + 드래그 */
    var fsOn = !!q('#cctv-player.rk-fs, #cctv-player.rk-rot');
    ['cctv-video', 'cctv-video2'].forEach(function (vid) {
      var v = id(vid); if (!v) return;
      var z = v.__rk860Zoom || zoomAttach(v, { kind: vid === 'cctv-video' ? 'cctvfs' : 'cctvfs2', box: v.parentElement || v, min: ZOOM_MIN, max: ZOOM_MAX });
      z.on = fsOn && v.offsetWidth > 0;
      if (!z.on && z.z > 1) z.reset();
    });
    /* 공지사항 TV · 홍보영상(#reelVideo) */
    var rv = id('reelVideo');
    if (rv) {
      var zr = rv.__rk860Zoom || zoomAttach(rv, { kind: 'reel', box: rv.parentElement || rv, min: ZOOM_MIN, max: ZOOM_MAX });
      var visR = viewNow() === 'reel' && rv.offsetWidth > 0;
      zr.on = visR;
      if (!visR && zr.z > 1) zr.reset();
    }
    /* 유튜브 iframe — 외부 래퍼 transform: scale() + 명시적 줌/리셋 */
    ['ytFrame', 'ytFrame2', 'ytFrame3'].forEach(function (fid) {
      var f = id(fid); if (!f) return;
      var zy = f.__rk860Zoom || zoomAttach(f, { kind: 'yt', box: f.parentElement || f, min: ZOOM_MIN, max: ZOOM_MAX });
      var visY = viewNow() === 'youtube' && f.offsetWidth > 0;
      zy.on = visY && zy.z > 1.001;
      if (!visY && zy.z > 1) zy.reset();
      if (visY) ensureYtCatcher(f, zy);
    });
    var cat = id('rk860YtCatcher');
    if (cat && !cat.hidden && viewNow() !== 'youtube') cat.hidden = true;
    syncZoomCtl();
  }
  /* 메인 모니터 좌우 스와이프 — 이전/다음 CCTV 만(목록 3탭 페이지 넘김과 겹치지 않게 전파 차단) */
  function bindMainSwipe() {
    var st = id('cctv-stage'); if (!st || st.__rk860Sw) return;
    st.__rk860Sw = 1;
    var s = { x0: 0, y0: 0, on: false, off: 0 };
    function stop(e) { try { e.stopPropagation(); } catch (e0) {} }
    function noSw(t) { try { return !!(t && t.closest && t.closest('button, a, input, .cctv-vbar, .cctv-grip')); } catch (e1) { return false; } }
    st.addEventListener('touchstart', function (e) {
      if (!e.touches || e.touches.length !== 1) { s.on = false; return; }
      if (noSw(e.target)) return;
      var v = id('cctv-video'); if (v && v.__rk860Zoom && v.__rk860Zoom.z > 1.001) return;
      s.on = true; s.x0 = e.touches[0].clientX; s.y0 = e.touches[0].clientY;
      stop(e);   /* v783 3탭 페이지 스와이프로 새지 않게 */
    }, { capture: true, passive: true });
    st.addEventListener('touchmove', function (e) {
      if (!s.on || !e.touches || e.touches.length !== 1) return;
      var dx = e.touches[0].clientX - s.x0, dy = e.touches[0].clientY - s.y0;
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) stop(e);
    }, { capture: true, passive: true });
    st.addEventListener('touchend', function (e) {
      if (!s.on) return; s.on = false; stop(e);
      var t = e.changedTouches && e.changedTouches[0]; if (!t) return;
      var dx = t.clientX - s.x0, dy = t.clientY - s.y0;
      if (Math.abs(dx) < 30 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
      try { window.__rk860MainSwipe = { dir: dx < 0 ? 1 : -1, at: now(), n: ((window.__rk860MainSwipe && window.__rk860MainSwipe.n) || 0) + 1 }; } catch (e1) {}
      var btn = q(dx < 0 ? '#cctv-stage .cctv-nav.next' : '#cctv-stage .cctv-nav.prev');
      if (btn && typeof window.rkCctvNavClick === 'function') { try { window.rkCctvNavClick({ preventDefault: function () {}, stopPropagation: function () {}, currentTarget: btn }); } catch (e2) { try { btn.click(); } catch (e3) {} } }
      else if (btn) { try { btn.click(); } catch (e4) {} }
    }, { capture: true, passive: true });
  }

  /* ══════════════════════════════════════════════════════════════════════════
     J. 도로 CCTV 추가 보정 (#188511 · #188529 · #188545 · #188553)
        · 시트 상단 탭 줄: 고속도로 / 일반국도 / 전용도로 / 시내도로 (1줄) · 시내도로·전용도로 = 정직한 빈 상태
        · 상태 줄 «연결 지연 · 다시 시도» → «N곳 연결 지연» 정확한 건수
        · 상단 모니터 구석 반투명 ↻ 새로고침 (현재 위치·주변 목록·멈춘 영상 다시)
        · 로딩 중 4칸(2×2) 플레이스홀더 유지 · 메인은 고속도로 우선
     ══════════════════════════════════════════════════════════════════════════ */
  var SR = { road: '' };
  var CITY_MSG = '시내도로 CCTV 연동 준비 중이에요. 고속도로·일반국도를 확인하거나 지역 이름으로 검색해 주세요.';
  var EX_MSG = '현재 이 구역의 공개 실시간 영상이 없어요. 고속도로·일반국도를 확인하거나 지역 이름으로 검색해 주세요.';
  function ensureSheetRoadTabs() {
    var tabs = id('cctv-tabs'); if (!tabs) return;
    var hw = id('rk853CctvHw'), rd = id('rk853CctvRd');
    if (hw && txt(hw) !== '고속도로') hw.textContent = '고속도로';
    if (rd && txt(rd) !== '일반국도') rd.textContent = '일반국도';
    if (!id('rk860CctvEx')) {
      var ex = document.createElement('button'); ex.type = 'button'; ex.id = 'rk860CctvEx'; ex.className = 'cctv-tab rk853-ctab rk860-ctab'; ex.textContent = '전용도로';
      var ct = document.createElement('button'); ct.type = 'button'; ct.id = 'rk860CctvCity'; ct.className = 'cctv-tab rk853-ctab rk860-ctab'; ct.textContent = '시내도로';
      if (rd && rd.nextSibling) { tabs.insertBefore(ex, rd.nextSibling); tabs.insertBefore(ct, ex.nextSibling); }
      else { tabs.appendChild(ex); tabs.appendChild(ct); }
      ex.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setSheetRoad('ex'); });
      ct.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); setSheetRoad('city'); });
      if (rd) rd.addEventListener('click', function () { SR.road = ''; syncSheetRoad(); }, true);
      if (hw) hw.addEventListener('click', function () { SR.road = ''; syncSheetRoad(); }, true);
    }
    if (!tabs.__rk860Cls) { tabs.__rk860Cls = 1; tabs.classList.add('rk860-tabs-4'); }
    /* 탭 순서 고정: 실시간 · 녹화 검색 · 고속도로 · 일반국도 · 전용도로 · 시내도로 (rk8583 가 뒤에 다시 붙여도 되돌림) */
    try {
      var exB = id('rk860CctvEx'), ctB = id('rk860CctvCity');
      var ord = [id('rk853CctvHw'), id('rk853CctvRd'), exB, ctB].filter(Boolean);
      /* v860h 7c — 4구분 도로 탭은 «사각 박스» 1줄(#rk860hRoadRow) 안에만 둔다 */
      var holder = q('#cctv-tabs .rk860h-roadrow') || tabs;
      var cur = Array.prototype.slice.call(holder.querySelectorAll('.cctv-tab'));
      var ok = cur.length === ord.length && cur.every(function (b, i) { return b === ord[i]; });
      if (!ok) ord.forEach(function (b) { holder.appendChild(b); });
    } catch (eOrd) {}
    syncSheetRoad();
  }
  function setSheetRoad(r) {
    SR.road = (r === 'ex' || r === 'city') ? r : '';
    syncSheetRoad();
    try { window.__rk860SheetRoad = { road: SR.road || 'hw', at: now() }; } catch (e0) {}
  }
  function ensureCityWait() {
    var ov = id('rk860CityWait');
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'rk860CityWait'; ov.className = 'rk860-citywait'; ov.hidden = true;
      ov.setAttribute('role', 'status');
      document.body.appendChild(ov);
    }
    return ov;
  }
  function syncSheetRoad() {
    var sh = id('cctv-sheet');
    var tabs = id('cctv-tabs');
    if (tabs) {
      [['rk853CctvHw', 'hw'], ['rk853CctvRd', 'rd'], ['rk860CctvEx', 'ex'], ['rk860CctvCity', 'city']].forEach(function (p) {
        var b = id(p[0]); if (!b) return;
        if (!SR.road && (p[1] === 'hw' || p[1] === 'rd')) return;
        var on = (p[1] === SR.road);
        if (b.classList.contains('on') !== on) b.classList.toggle('on', on);
        var av = on ? 'true' : 'false';
        if (b.getAttribute('aria-selected') !== av) b.setAttribute('aria-selected', av);
      });
    }
    var showWait = !!(sh && !sh.hidden && (SR.road === 'ex' || SR.road === 'city'));
    var ov = showWait ? ensureCityWait() : id('rk860CityWait');
    if (showWait) {
      ov.hidden = false;
      ov.setAttribute('data-road', SR.road);
      var msg = SR.road === 'city' ? CITY_MSG : EX_MSG;
      if (ov.getAttribute('data-msg') !== msg) { ov.setAttribute('data-msg', msg); ov.innerHTML = '<b>' + (SR.road === 'city' ? '시내도로' : '전용도로') + '</b><p>' + msg + '</p><button type="button" data-rk860-city-back="1">고속도로 보기</button>'; }
      var bk = ov.querySelector('[data-rk860-city-back]');
      if (bk && !bk.__b) { bk.__b = 1; bk.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); SR.road = ''; syncSheetRoad(); var h = id('rk853CctvHw'); if (h) { try { h.click(); } catch (e0) {} } }); }
      try { var v = id('cctv-video'); if (v && !v.paused) v.pause(); } catch (eP) {}
    } else if (ov) { ov.hidden = true; ov.innerHTML = ''; ov.removeAttribute('data-msg'); }
    if (sh) sh.classList.toggle('rk860-sheet-wait', showWait);
    try { window.__rk860CityWait = { on: showWait, road: SR.road || 'hw', text: showWait ? (SR.road === 'city' ? CITY_MSG : EX_MSG) : '' }; } catch (e1) {}
  }
  /* 상태 줄 «연결 지연 · 다시 시도» → «N곳 연결 지연» 정확한 건수 */
  function tickChipCount() {
    var chip = id('rk853CctvChip'); if (!chip || chip.hidden) return;
    var tx = id('rk853CctvChipTx'); if (!tx) return;
    if (!/연결\s*지연|다시\s*시도/.test(txt(tx))) return;
    var cells = qa('#cctv-room .rkc-rt');
    if (!cells.length) return;
    var bad = 0;
    cells.forEach(function (c) {
      if (c.classList.contains('rkc-city-wait')) return;
      var st = c.querySelector('[data-st]');
      var t = st ? String(st.textContent || '') : '';
      var live = c.classList.contains('is-live') || c.classList.contains('rk816k-live');
      if (!live && /다시 연결|지연|연결 중|오류|어렵/.test(t)) bad++;
      else if (!live && c.classList.contains('rk853-timeout')) bad++;
    });
    var msg = bad > 0 ? (bad + '곳 연결 지연') : '연결 지연';
    if (txt(tx) !== msg) { tx.textContent = msg; S.cctv.chipN = (S.cctv.chipN || 0) + 1; }
    try { window.__rk860Chip = { text: msg, bad: bad, cells: cells.length, at: now() }; } catch (e0) {}
  }
  /* 상단 메인 모니터 구석 반투명 ↻ 새로고침 (영상·글씨 안 가리는 왼쪽 위 구석) */
  function ensureCctvRefresh() {
    var st = id('cctv-stage'); if (!st) return;
    var b = id('rk860CctvRefresh');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'rk860CctvRefresh'; b.className = 'rk860-cctv-refresh';
      b.setAttribute('aria-label', '주변 CCTV 다시 불러오기 — 현재 위치·주변 목록·멈춘 영상 새로고침'); b.textContent = '↻'; b.title = '새로고침';
      b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); cctvRefreshAll(); });
      st.appendChild(b);
    }
  }
  function cctvRefreshAll() {
    try { window.__rk860Refresh = { at: now(), n: ((window.__rk860Refresh && window.__rk860Refresh.n) || 0) + 1 }; } catch (e0) {}
    /* ① 현재 위치·주변 목록 다시 */
    try { if (typeof window.rkCctvAgain === 'function') window.rkCctvAgain(); } catch (e1) {}
    try { if (typeof window.rkRoomRefresh === 'function') window.rkRoomRefresh(); } catch (e2) {}
    try { if (typeof window.rkRoomReset === 'function') window.rkRoomReset(); } catch (e2b) {}
    try { var cs = T() && T().cctvState; if (cs) { cs.doc = null; cs.rendered = false; cs.loading = false; cs.loadingP = null; } } catch (e3) {}
    try { if (typeof window.rk835 === 'undefined' && T() && T().openView) T().openView('cctv', { raw: '' }); } catch (e4) {}
    /* ② 멈춘 영상 다시 연결 */
    try {
      var v = id('cctv-video');
      if (v) { try { v.play(); } catch (e5) {} if (v.readyState < 2 && typeof window.rkCctvPlay === 'function') window.rkCctvPlay(0); }
    } catch (e6) {}
    try { qa('#cctv-room .rkc-rt video').forEach(function (vv) { try { vv.play(); } catch (e7) {} }); } catch (e8) {}
  }
  /* 로딩 중 4칸(2×2) 고정 플레이스홀더 · 메인은 고속도로 우선 */
  function tickCctvRoomLayout() {
    var sh = id('cctv-sheet'); if (!sh || sh.hidden) return;
    var room = id('cctv-room'); if (!room) return;
    var narrow = (window.innerWidth || 400) < 900;
    var n = room.querySelectorAll('.rkc-rt').length;
    if (narrow && n < 4) {
      var tnow = now();
      if (!S.cctv.roomFixAt || (tnow - S.cctv.roomFixAt) > 1200) {
        if ((S.cctv.roomFix || 0) < 4) {
          S.cctv.roomFixAt = tnow;
          try { if (typeof window.rkRoomWall === 'function') window.rkRoomWall(4); } catch (e0) {}
          try { if (typeof window.rkRoomRefresh === 'function') window.rkRoomRefresh(); } catch (eRf0) {}
          S.cctv.roomFix = (S.cctv.roomFix || 0) + 1;
        }
      }
    }
    try {
      var C = window.rkCctv;
      if (C && Array.isArray(C.items) && C.items.length > 1 && !C._rk860HwFirst) {
        var hasHw = C.items.some(function (x) { return x && /고속도로/.test(String(x.road || '')); });
        if (hasHw) {
          var hwI = [], otI = [];
          C.items.forEach(function (x) { if (x && /고속도로/.test(String(x.road || ''))) hwI.push(x); else otI.push(x); });
          var merged = hwI.concat(otI);
          C.items.length = 0; merged.forEach(function (x) { C.items.push(x); });
          C._rk860HwFirst = 1;
          S.cctv.hwFirst = (S.cctv.hwFirst || 0) + 1;
        }
      }
    } catch (e1) {}
    try { window.__rk860Room = { cells: room.querySelectorAll('.rkc-rt').length, narrow: narrow }; } catch (e2) {}
    /* v860 #188381 ① — 메인 화면과 같은 CCTV 가 아래 4칸에 남아 있으면(메인 교체 직후 등) 즉시 다시 채운다 */
    try {
      var mnEl = id('cctv-now-name');
      var mnm = mnEl ? String(mnEl.textContent || '').replace(/\s*·\s*[\d.]+\s*km\s*$/, '').trim() : '';
      if (mnm && mnm !== 'CCTV를 고르는 중…') {
        var dupCell = null;
        room.querySelectorAll('.rkc-rt').forEach(function (c) { if (!dupCell && txt(c.querySelector('.rkc-rt-nm')) === mnm) dupCell = c; });
        if (dupCell) {
          var tn = now();
          if (!S.cctv.dupFixAt || (tn - S.cctv.dupFixAt) > 1200) {
            S.cctv.dupFixAt = tn; S.cctv.dupFix = (S.cctv.dupFix || 0) + 1;
            try { if (typeof window.rkRoomRefresh === 'function') window.rkRoomRefresh(); } catch (eD0) {}
          }
          try { window.__rk860MainDup = { main: mnm, fixed: S.cctv.dupFix || 0, at: tn }; } catch (eD1) {}
        }
      }
    } catch (eM0) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     L. 실폰 긴급 3종 (#188678)
        ① 톡방 마이크 짧은 탭 → «녹음된 소리가 없어요» 대신 최소 버퍼(1.6초) 안에 끝나면 한 번 더 자동으로 듣기 + 친절 안내
        ② 유튜브를 열면 처음부터 무조건 100% 큰 화면(전체 모드) — 미니/반반은 사용자가 직접 축소했을 때만
        ③ 유튜브공식채널 상단 빠에 [← 뒤로] 버튼 — 폰 뒤로가기 없이도 LIFO 복귀
     ══════════════════════════════════════════════════════════════════════════ */
  var YT = { in: 0, forceUntil: 0 };
  function tickYoutube() {
    var v = viewNow();
    if (v === 'youtube') {
      if (!YT.in) {
        YT.in = 1; YT.forceUntil = now() + 2000;
        try { window.__rk860YtEnter = { at: now(), n: ((window.__rk860YtEnter && window.__rk860YtEnter.n) || 0) + 1 }; } catch (e0) {}
      }
      if (now() < YT.forceUntil && window.__rk848 && window.__rk848.ytMode) {
        try {
          var m = window.__rk848.ytMode();
          if (m !== 'full' && window.__rk848.setYtMode) { window.__rk848.setYtMode('full'); window.__rk860YtFull = { from: m, to: 'full', at: now() }; }
          else if (m === 'full') YT.forceUntil = Math.min(YT.forceUntil, now() + 400);
        } catch (e1) {}
      }
      if (!id('rk860YtBack')) {
        var head = q('.tr-view-youtube .tr-view-head');
        if (head) {
          var b = document.createElement('button'); b.type = 'button'; b.id = 'rk860YtBack'; b.className = 'rk860-yt-back';
          b.setAttribute('aria-label', '뒤로 — 대화방/직전 화면으로 돌아가기'); b.textContent = '← 뒤로';
          b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); ytGoBack(); });
          head.insertBefore(b, head.firstChild);
        }
      }
    } else { YT.in = 0; }
  }
  /* v860 1b (#189327 · #189329) — 유튜브 빈 화면: 주제 버튼 4개·회색 박스는 CSS 로 숨기고,
     «영상을 불러오는 중…» 안내 문구만 남긴다(뒤에 붙던 «아래 주제를 누르거나…» 제거) */
  function ytEmptyClean() {
    var hint = q('#ytEmpty .rk846-ytload') || q('#ytPlayerWrap .rk846-ytload');
    if (hint && hint.textContent !== '영상을 불러오는 중…') hint.textContent = '영상을 불러오는 중…';
    var chips = id('ytEmptyChips');
    if (chips && chips.getAttribute('aria-hidden') !== 'true') chips.setAttribute('aria-hidden', 'true');
  }
  function ytGoBack() {
    try { window.__rk860YtBack = { at: now(), n: ((window.__rk860YtBack && window.__rk860YtBack.n) || 0) + 1 }; } catch (e0) {}
    try {
      if (typeof window.__talk.goBackView === 'function') { window.__talk.goBackView(); return; }
      if (window.__talk && window.__talk.state && window.__talk.openView) { window.__talk.openView('home', { raw: '' }); return; }
      history.back();
    } catch (e1) { try { history.back(); } catch (e2) {} }
  }
  /* 1차 잔손질(추가) — 대화방에서 «유튜브 전체»를 열면 rk854 미니 창 상태(rk854-mini)가 남아
     뷰가 화면 위에 fixed 로 덮이면서 상단 바 크럼(방송·정보 유튜브공식채널)과 머리글 «← 뒤로» 가 겹치고
     «탭하면 100% 크게» 안내가 붙는다 → 전체 모드일 땐 미니 상태를 바로 벗어나 일반 머리글 배치로 되돌린다 */
  function ytFullExpandNow() {
    var H = document.documentElement;
    if (H.getAttribute('data-rk854-mini') !== 'youtube') return false;
    var r854 = window.__rk854; if (!r854 || typeof r854.miniExpand !== 'function') return false;
    var mode = ''; try { mode = (window.__rk848 && window.__rk848.ytMode) ? window.__rk848.ytMode() : ''; } catch (e0) {}
    if (mode !== 'full') return false;
    try { r854.miniExpand(); } catch (e1) { return false; }
    try { window.__rk860YtMiniOut = { at: now(), n: ((window.__rk860YtMiniOut && window.__rk860YtMiniOut.n) || 0) + 1 }; } catch (e2) {}
    return true;
  }
  function tickMicBuffer() {
    var T0 = T(); if (!T0 || !T0.state) return;
    var rec = !!T0.state.rec;
    if (rec && !S.mic.cur) { S.mic.cur = 1; S.mic.t0 = now(); }
    if (!rec && S.mic.cur) { S.mic.cur = 0; S.mic.t1 = now(); }
    var bub = null;
    qa('#bubbles .tr-msg.sys, #bubbles .sys, #bubbles > div, #bubbles > p').forEach(function (b) {
      if (bub || b.__rk860Mic) return;
      if (String(b.textContent || '').trim() === '녹음된 소리가 없어요') bub = b;
    });
    if (!bub) return;
    bub.__rk860Mic = 1;
    var quick = (now() - (S.mic.t1 || 0)) < 1600;
    if (quick && (now() - (S.mic.retryAt || 0)) > 4000 && (S.mic.retries || 0) < 3) {
      S.mic.retryAt = now(); S.mic.retries = (S.mic.retries || 0) + 1;
      try { bub.textContent = '아직 듣는 중이었어요 — 조금만 더 말해 주세요'; } catch (e0) {}
      try { var mb = id('micBtn'); if (mb) mb.click(); } catch (e1) {}
      try { window.__rk860Mic = { quick: true, retry: S.mic.retries, at: now() }; } catch (e2) {}
    } else {
      try { bub.textContent = '아직 듣지 못했어요 — 마이크를 누르고 말한 뒤 잠시 기다려 주세요'; } catch (e3) {}
      try { window.__rk860Mic = { quick: false, retry: S.mic.retries || 0, at: now() }; } catch (e4) {}
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     G. 180ms 틱 — 위 요소들 유지·동기화
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    try {
      S.ticks++;
      fixI18n();
      tickRadarSend();
      installOpenGuard();
      if (S.compound.block && now() > S.compound.blockUntil) { S.compound.block = false; }
      var cam = id('ctCam');
      if (cam && !cam.hidden) ensureCamBar();
      if (viewNow() === 'cctv') { ensureCctvBar(); ensureBackBtns(); }
      if (viewNow() === 'docset') { wrapDocsetOpen(); tickRoleBar(); docsetExpandNow('tick'); ensureBackBtns(); }
      else if (window.__rk860bFeeTab) { window.__rk860bFeeTab = false; window.__rk860bFeeScrolled = false; }
      if (viewNow() === 'route') ensureBackBtns();
      if (viewNow() === 'youtube') { ytFullExpandNow(); ytEmptyClean(); tickYtFallback(); }
      tickZoomTargets();
      bindMainSwipe();
      if (id('cctv-sheet')) {
        var shv = id('cctv-sheet');
        var shOn = !!(shv && !shv.hidden);
        if (document.body.classList.contains('rk860-sheet-on') !== shOn) document.body.classList.toggle('rk860-sheet-on', shOn);
        ensureSheetRoadTabs(); ensureCctvRefresh(); tickChipCount(); tickCctvRoomLayout();
        if (shOn) cctvLocFallbackTick();
      } else if (document.body.classList.contains('rk860-sheet-on')) document.body.classList.remove('rk860-sheet-on');
      tickYoutube();
      tickMicBuffer();
      roomStayTick();
      silenceTick();
      camGuardTick();
      tickTfsGuard();
      dsTabTick();
      cctvSheetExitTick();
      /* 복합 명령 레일: 포갠 화면을 모두 닫으면(baseDepth 이하) 숨김 */
      if (S.compound.doneAt && S.compound.active) {
        var d = stackDepth();
        if (d <= S.compound.baseDepth && (now() - S.compound.doneAt) > 350) {
          S.compound.active = false; renderStackRail();
        }
      }
      if ((S.ticks % 10) === 1) markOutsideMenu();
    } catch (e) { log('tickErr', String(e)); }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v860 2차 (#189429 · #189470) — [← 뒤로] 버튼 확보
       · 서류 세트(구난동의서·요금표·계산서): 1페이지면 동의서, 2페이지(요금표/계산서)면 계산서→1페이지(동의서)
         …가 아니라: 페이지가 있으면 첫 장(동의서)으로, 첫 장이면 홈으로 바로 나간다(dsBack — 루프 0)
       · 도로 CCTV·경로 지도: ← 뒤로 = goBackView(직전 화면)
     ══════════════════════════════════════════════════════════════════════════ */
  function dsBackClick() {
    /* v860 2b — 직행으로 연 탭은 1번에 톡방 · 안에서 직접 탭을 옮겼을 때만 이전 탭 (dsBackSmart) */
    try { return dsBackSmart(); } catch (e0) { log('dsBackClickErr', String(e0)); }
  }
  function viewBackClick() {
    var T0 = T();
    try { if (T0 && T0.goBackView && T0.goBackView()) return; } catch (e0) {}
    try { if (T0 && T0.openView) T0.openView('home', { raw: '' }); } catch (e1) {}
  }
  function ensureBackBtns() {
    var v = viewNow();
    if (v === 'docset') {
      /* 요금표 탭 직행 — 페이지가 그려진 뒤 요금 항목(#rk820FeeHead) 위치로 한 번만 스크롤 */
      try {
        /* v860h 7c — 스크롤 잠금 수정: 예전엔 __rk860bFeeScrolled 를 숫자(1)로 세어 «!== true» 가 계속 참이라
           180ms 틱마다 scrollTop 을 276 으로 되돌려 위·아래 스크롤이 모두 막혔다. 이제 «한 번만» 불리언 true 로 잠근다. */
        if (window.__rk860bFeeTab === true && window.__rk860bFeeScrolled !== true) {
          var sc = id('r819Sc1'), fh = id('rk820FeeHead');
          if (sc && fh && fh.offsetTop > 0) {
            sc.scrollTop = Math.max(0, fh.offsetTop - 8);
            window.__rk860bFeeScrolled = true; window.__rk860bFeeScrollN = (window.__rk860bFeeScrollN || 0) + 1;
            try { window.__rk860bFeeScroll = { top: Math.round(sc.scrollTop), at: now() }; } catch (eFs1) {}
          }
        }
      } catch (eFs2) {}
      var row = q('#rk819Top .r819-toprow');
      if (row && !id('rk860bDsBack')) {
        var b = document.createElement('button');
        b.type = 'button'; b.id = 'rk860bDsBack'; b.className = 'rk860b-back';
        b.textContent = '← 뒤로'; b.setAttribute('aria-label', '뒤로 — 서류 세트에서 나가기');
        b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); dsBackClick(); });
        row.insertBefore(b, row.firstChild);
        S.back.doc++;
      }
    } else if (v === 'cctv') {
      var head = q('.tr-view-cctv .tr-view-head');
      if (head && !id('rk860bCctvBack')) {
        var b2 = document.createElement('button');
        b2.type = 'button'; b2.id = 'rk860bCctvBack'; b2.className = 'tr-mini-btn rk860b-back';
        b2.textContent = '← 뒤로'; b2.setAttribute('aria-label', '뒤로 — 도로 CCTV에서 나가기');
        b2.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); S.back.cctv++; viewBackClick(); });
        head.insertBefore(b2, head.firstChild);
      }
    } else if (v === 'route') {
      var rhead = q('.tr-view-route .tr-view-head');
      if (rhead && !id('rk860bRouteBack')) {
        var b3 = document.createElement('button');
        b3.type = 'button'; b3.id = 'rk860bRouteBack'; b3.className = 'tr-mini-btn rk860b-back';
        b3.textContent = '← 뒤로'; b3.setAttribute('aria-label', '뒤로 — 경로 지도에서 나가기');
        b3.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); S.back.route++; viewBackClick(); });
        rhead.insertBefore(b3, rhead.firstChild);
      }
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v860 2차 (#189498 · steering #189850-1) — 유튜브 미재생(불러오는 중·검은 화면) 안내
       · 영상이 열리고 5초 안에 재생 신호(playerState 1/3)가 없으면
         «앱 안에서 재생이 막혔어요. 유튜브 앱으로 열까요?» + [유튜브 앱으로 열기]
       · 재생 중이면 어떤 안내도 띄우지 않는다 · 영상이 바뀌면 다시 5초부터
     ══════════════════════════════════════════════════════════════════════════ */
  var YT_FB_MSG = '앱 안에서 재생이 막혔어요. 유튜브 앱으로 열까요?';
  var YT_FB_BTN = '유튜브 앱으로 열기';
  try {
    window.addEventListener('message', function (e) {
      try {
        if (!e || !e.data) return;
        if (e.origin && e.origin.indexOf('youtube') < 0) return;
        var d = e.data; if (typeof d === 'string') { if (d.charAt(0) !== '{') return; d = JSON.parse(d); }
        if (!d || typeof d !== 'object') return;
        var st = null;
        if (d.event === 'onStateChange') st = d.info;
        else if (d.event === 'infoDelivery' && d.info && d.info.playerState != null) st = d.info.playerState;
        if (st != null && (Number(st) === 1 || Number(st) === 3)) {
          var fr = id('ytFrame'); var vid = fr ? (fr.getAttribute('data-vid') || '') : '';
          if (d.vid && vid && String(d.vid) !== String(vid)) return;
          S.ytFb.playing = true;
          hideYtFallbackCard();
        }
      } catch (e0) {}
    });
  } catch (eW) {}
  function hideYtFallbackCard() {
    var c = id('rk860bYtFb'); if (c && c.parentNode) c.parentNode.removeChild(c);
  }
  function showYtFallbackCard(vid) {
    if (id('rk860bYtFb')) return;
    var wrapEl = id('ytPlayerWrap'); if (!wrapEl) return;
    var url = 'https://www.youtube.com/watch?v=' + encodeURIComponent(vid || '');
    var box = document.createElement('div');
    box.id = 'rk860bYtFb'; box.className = 'rk860b-ytfb'; box.setAttribute('role', 'alert');
    box.innerHTML = '<b class="rk860b-ytfb-tx">' + esc(YT_FB_MSG) + '</b>'
      + '<a class="rk860b-ytfb-go" id="rk860bYtGo" href="' + url + '" target="_blank" rel="noopener">' + esc(YT_FB_BTN) + '</a>'
      + '<button type="button" class="rk860b-ytfb-again" id="rk860bYtAgain">다시 시도</button>';
    wrapEl.appendChild(box);
    var ag = box.querySelector('#rk860bYtAgain');
    if (ag) ag.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var fr = id('ytFrame');
      S.ytFb.playing = false; S.ytFb.since = now();
      hideYtFallbackCard();
      try { if (fr && fr.getAttribute('data-vid')) { var src = fr.src; fr.src = 'about:blank'; setTimeout(function () { try { fr.src = src; } catch (e0) {} }, 60); } } catch (e1) {}
    });
    S.ytFb.shown++;
    try { if (window.__talk && typeof window.__talk.ytBlockedReplyNote === 'function') window.__talk.ytBlockedReplyNote(); } catch (eFbN) {}
    try { window.__rk860bYtFb = { vid: vid, at: now(), msg: YT_FB_MSG, btn: YT_FB_BTN, shown: S.ytFb.shown }; } catch (e2) {}
  }
  function tickYtFallback() {
    var fr = id('ytFrame');
    var vid = (fr && !fr.hidden) ? String(fr.getAttribute('data-vid') || '') : '';
    if (!vid) { S.ytFb.vid = ''; S.ytFb.since = 0; S.ytFb.playing = false; hideYtFallbackCard(); return; }
    if (S.ytFb.vid !== vid) { S.ytFb.vid = vid; S.ytFb.since = now(); S.ytFb.playing = false; hideYtFallbackCard(); return; }
    if (S.ytFb.playing) { hideYtFallbackCard(); return; }
    if (S.ytFb.since && (now() - S.ytFb.since) >= S.ytFb.ms) showYtFallbackCard(vid);
  }
  function ytFbForce(vid) { S.ytFb = { vid: vid || 'test', since: now() - 6000, playing: false, shown: S.ytFb.shown, ms: S.ytFb.ms }; tickYtFallback(); return !!id('rk860bYtFb'); }

  /* ══════════════════════════════════════════════════════════════════════════
     v860 2b — 실폰 잔손질 묶음 (로컬 미리보기)
      ① 대화방 이탈 방지 — 직접 [홈]/[뒤로] 전엔 톡방 유지 · 음성 무음 15~20초 자동 종료(과금 0)
      ② 만능 카메라 — 미니 창 없이 항상 100%, 홈 복귀 때 미니 창 잔존 0
      ③ 도로 CCTV — 개별 전체화면 «연결 중…» 멈춤 → 재연결/폴백 안내
      ④ 서류 세트 [← 뒤로] — 직행으로 연 탭은 1번에 톡방 · 안에서 직접 탭을 옮겼을 때만 이전 탭
     ══════════════════════════════════════════════════════════════════════════ */
  var STAY = { on: false, allowHomeUntil: 0, restores: 0, last: null, wasChat: false, enabled: true };
  var SIL = { ms: 18000, listeningSince: 0, lastAct: 0, lastSig: '', fires: 0, lastFire: null };
  var DSB = { active: false, entryPage: -1, entryFee: false, curPage: -1, curFee: false, manual: 0, prevPage: -1, prevFee: false, session: 0 };
  var TFSG = { ms: 7000, tile: null, since: 0, shown: false, retries: 0 };
  var RK860B_SILENCE_MSG = '말씀이 없어서 마이크를 잠시 껐어요. 다시 누르시면 바로 들을게요!';

  function chatOpenNow() { try { var s = window.__rk816o && window.__rk816o.state ? window.__rk816o.state() : null; return !!(s && s.chatOpen); } catch (e0) { return false; } }

  /* ①-a 대화방 이탈 방지 — 직접 [홈]을 누르거나 [뒤로]로 채팅 겹을 닫기 전엔 홈(캐러셀)으로 튕기지 않는다 */
  try {
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target : null; if (!t) return;
      if (t.closest('#homeBtn, #rkOHomeBtn')) {
        STAY.allowHomeUntil = now() + 1500; STAY.on = false;
        STAY.last = { k: 'homeTap', at: now() };
        try { window.__rk860RoomStay = { on: false, restores: STAY.restores, last: STAY.last }; } catch (e0) {}
        /* 홈으로 돌아가면 떠 있던 만능 카메라 미니 창은 남기지 않는다 */
        try { if (window.__talkCam && window.__talkCam.isOpen && window.__talkCam.isOpen()) setTimeout(function () { try { window.__talkCam.close(); } catch (eC) {} }, 20); } catch (e1) {}
      }
    }, true);
  } catch (eStay0) {}
  try {
    window.addEventListener('popstate', function () {
      /* [뒤로]가 톡방 겹(x:rk816ochat)을 닫아 홈 캐러셀로 나간 경우 = 사용자가 직접 [뒤로] → 허용
         (rk-v816o 의 채팅 겹 closeFn 은 __rk816oChatBack={via:'back'} 를 남긴다 — 코드가 closeChat() 으로 닫은 경우엔 없음) */
      try {
        var cb = window.__rk816oChatBack;
        var fresh = !!(cb && (now() - (cb.at || 0)) < 500);
        if (fresh && !chatOpenNow()) { STAY.allowHomeUntil = now() + 1500; STAY.on = false; STAY.last = { k: 'backTap', at: now() }; }
      } catch (e0) {}
    });
  } catch (eStay1) {}
  function roomStayTick() {
    if (!STAY.enabled) return;
    var o = window.__rk816o; if (!o || !o.state) return;
    var s = null; try { s = o.state(); } catch (e0) { return; }
    if (!s) return;
    var chat = !!s.chatOpen;
    /* 직접 [홈] 탭·[뒤로] 직후 창 — 이 사이 다른 모듈(카메라 복귀 등)이 톡방을 다시 열어도 홈 캐러셀을 지킨다 */
    if (now() < STAY.allowHomeUntil) {
      if (s.screen === 'home' && chat) { try { o.closeChat(); STAY.homeBlocks = (STAY.homeBlocks || 0) + 1; } catch (eb) {} }
      STAY.wasChat = false; STAY.on = false;
      return;
    }
    if (chat && !STAY.on) { STAY.on = true; STAY.onAt = now(); }
    STAY.wasChat = chat;
    if (!STAY.on) return;
    if (s.screen !== 'home') return;
    var hf = document.documentElement.classList.contains('rko-home-full');
    if (chat && !hf) return;
    /* 자동으로 홈 캐러셀로 튕겼다 → 톡방 유지로 되돌린다 */
    try { o.openChat(); STAY.restores++; STAY.last = { k: 'restore', at: now(), homeFull: hf, chatWas: chat }; } catch (e1) {}
    try { window.__rk860RoomStay = { on: true, restores: STAY.restores, last: STAY.last }; } catch (e2) {}
    log('roomStay', STAY.last);
  }

  /* ①-b 음성 무음 자동 종료 — 15~20초 무음(발화·자막 활동 없음)이면 마이크/세션부터 끄고(과금 0) 안내 후 톡방 유지 */
  function silenceMsNow() {
    try { if (typeof window.__talkSilenceMs === 'number' && window.__talkSilenceMs > 0) return Number(window.__talkSilenceMs); } catch (e0) {}
    try { if (typeof window.__rk860SilenceMs === 'number' && window.__rk860SilenceMs > 0) return Number(window.__rk860SilenceMs); } catch (e1) {}
    return SIL.ms;
  }
  function silenceStop(why) {
    var t = T(); if (!t || !t.state) return false;
    var st = t.state;
    var room = id('rk816lRoom'); var roomOn = !!(room && room.classList.contains('is-on'));
    SIL.fires++; SIL.listeningSince = 0; SIL.lastAct = 0; SIL.lastSig = '';
    SIL.lastFire = { at: now(), why: String(why || 'silence'), fires: SIL.fires };
    try {
      if (st.rec && t.stopRec) t.stopRec('cancel');
      if (st.continuous && t.setContinuous) t.setContinuous(false);
      try { st.continuous = false; } catch (eS0) {}
      if (t.releaseKeptMic) t.releaseKeptMic('silence-auto');
      if (roomOn && window.__rk816lRoom && window.__rk816lRoom.end) window.__rk816lRoom.end();
    } catch (e1) {}
    /* 같은 안내가 마지막 말풍선에 이미 있으면 두 번 띄우지 않는다 */
    var dup = false;
    try { var rows = qa('#bubbles .tr-msg'); if (rows.length) dup = String(rows[rows.length - 1].innerText || '').indexOf(RK860B_SILENCE_MSG) >= 0; } catch (e2) {}
    try { if (!dup && t.addBubble) t.addBubble('ai', RK860B_SILENCE_MSG); } catch (e3) {}
    try { if (window.__rk816o && window.__rk816o.openChat) window.__rk816o.openChat(); } catch (e4) {}
    try { if (t.setStatus) t.setStatus('준비됐어요 · 말씀해 보세요'); } catch (e5) {}
    try { window.__rk860SilenceLast = SIL.lastFire; } catch (e6) {}
    log('silenceStop', SIL.lastFire);
    return true;
  }
  function silenceTick() {
    var t = T(); if (!t || !t.state) return;
    var st = t.state;
    var room = id('rk816lRoom'); var roomOn = !!(room && room.classList.contains('is-on'));
    var listening = !!(st.rec || st.continuous || roomOn);
    if (!listening) { SIL.listeningSince = 0; SIL.lastAct = 0; SIL.lastSig = ''; return; }
    var nn = now();
    var rs = t.recState || {};
    var ltx = (id('livePrevText') || {}).textContent || '';
    var utx = (id('rk816sSubUTx') || {}).textContent || '';
    var sig = [st.turns || 0, st.lastUserText || '', st.speaking ? 1 : 0, st.busy ? 1 : 0, st.thinking ? 1 : 0, ltx, utx, rs.heard ? 1 : 0].join('|');
    if (!SIL.listeningSince) { SIL.listeningSince = nn; SIL.lastAct = nn; SIL.lastSig = sig; }
    if (sig !== SIL.lastSig) { SIL.lastSig = sig; SIL.lastAct = nn; }
    var loud = Number(rs.lastLoud) || 0;
    if (loud && loud > SIL.lastAct) SIL.lastAct = loud;
    if (nn - SIL.lastAct >= silenceMsNow()) silenceStop('silence');
  }

  /* ② 만능 카메라 — 미니 창 없이 항상 100% (탭하면 크게 미니 창이 홈·톡방 글을 덮지 않는다) */
  function camGuardTick() {
    if (document.documentElement.getAttribute('data-rk854-mini') === 'camera') {
      try { if (window.__rk854 && window.__rk854.miniExpand) window.__rk854.miniExpand(); } catch (e0) {}
      try { qa('.rk854-mini').forEach(function (e) { if (e.id === 'ctCam') e.classList.remove('rk854-mini'); }); } catch (e1) {}
      try { window.__rk860CamMiniBlocked = (window.__rk860CamMiniBlocked || 0) + 1; } catch (e2) {}
    }
  }

  /* ③ 개별 CCTV 전체화면 — «연결 중…» 검은 화면에서 멈추면 재연결/폴백 안내(영원히 멈춤 0) */
  function tfsMsNow() {
    try { if (typeof window.__rk860TfsMs === 'number' && window.__rk860TfsMs > 0) return Number(window.__rk860TfsMs); } catch (e0) {}
    return TFSG.ms;
  }
  function tfsNoticeRemove(tile) {
    var old = tile ? tile.querySelector('.rk860-tfs-notice') : null;
    if (old && old.parentNode) old.parentNode.removeChild(old);
  }
  function tfsRetry(tile) {
    TFSG.retries++; TFSG.since = now(); TFSG.shown = false;
    tfsNoticeRemove(tile);
    try { window.__rk860TfsRetry = { at: now(), n: TFSG.retries }; } catch (e0) {}
    try { if (window.rkRoomReset) window.rkRoomReset(); } catch (e1) {}
    try { if (window.rkRoomRefresh) window.rkRoomRefresh(); } catch (e2) {}
    try { var v = tile && tile.querySelector('video'); if (v && v.load) v.load(); } catch (e4) {}
    tickTfsGuard();
  }
  function tfsNoticeShow(tile, name) {
    if (!tile || tile.querySelector('.rk860-tfs-notice')) return;
    var box = document.createElement('div'); box.className = 'rk860-tfs-notice'; box.setAttribute('role', 'alert');
    var hard = TFSG.retries >= 2;
    box.innerHTML = '<b>' + (hard ? '이 CCTV는 지금 연결이 어려워요' : '영상을 불러오지 못했어요') + '</b>'
      + '<span>' + (hard ? '다시 연결해도 응답이 없어요 — 잠시 뒤 다시 시도하거나 [✕]로 돌아가 주세요.' : '연결이 지연되고 있어요 — [다시 연결]을 눌러 주세요.') + '</span>'
      + '<div class="rk860-tfs-btns"><button type="button" class="rk860-tfs-retry" data-rk860-tfsr="1">다시 연결</button></div>';
    box.querySelector('[data-rk860-tfsr]').addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); tfsRetry(tile); });
    tile.appendChild(box);
    TFSG.shown = true;
    try { window.__rk860TfsFail = { at: now(), name: name || '', retries: TFSG.retries, hard: hard }; } catch (e0) {}
    log('tfsFail', { name: name || '', retries: TFSG.retries });
  }
  function tickTfsGuard() {
    var ov = id('rk814-tilefs');
    var on = !!(ov && !ov.hidden);
    if (!on) { if (TFSG.tile) tfsNoticeRemove(TFSG.tile); TFSG.tile = null; TFSG.since = 0; TFSG.shown = false; TFSG.retries = 0; return; }
    var tile = q('.rk814-in-fs'); if (!tile) return;
    if (TFSG.tile !== tile) { if (TFSG.tile) tfsNoticeRemove(TFSG.tile); TFSG.tile = tile; TFSG.since = now(); TFSG.shown = false; TFSG.retries = 0; }
    var live = tile.classList.contains('is-live') || tile.classList.contains('rk816k-live');
    if (live) { if (TFSG.shown) tfsNoticeRemove(tile); TFSG.shown = false; TFSG.since = now(); TFSG.retries = 0; return; }
    if (!TFSG.shown && TFSG.since && (now() - TFSG.since) >= tfsMsNow()) {
      var nm = (tile.querySelector('.rkc-rt-nm') || {}).textContent || '';
      tfsNoticeShow(tile, nm);
    }
  }

  /* ④-b 도로 CCTV 뒤로가기 1번 = 원래 화면 — 「도로 CCTV 보여줘」로 목록 겹 위에 시트가 한 번에 뜬 경우
       시트만 닫히면 뒤에 같은 요청으로 딸려 온 목록 화면(죽은 한 단계)이 남는다 → 시트가 바로 닫히면 그 목록 겹도 같이 닫는다 */
  function cctvSheetExitTick() {
    var v = viewNow();
    if (v !== 'cctv') { if (S.cctvEnter) S.cctvEnter = null; return; }
    var sh = id('cctv-sheet'); var sheetOn = !!(sh && !sh.hidden && sh.getBoundingClientRect().height > 0);
    if (!S.cctvEnter) { S.cctvEnter = { at: now(), seen: false }; return; }
    if (sheetOn) { S.cctvEnter.seen = true; return; }
    if (S.cctvEnter.seen && (now() - S.cctvEnter.at) < 2600) {
      S.cctvEnter = null;
      try { window.__rk860CctvExit = { at: now() }; } catch (e0) {}
      /* rk-v859 의 goBackView 래퍼는 «방금 시트가 닫혔을 때 view:cctv 추가 이탈»을 잠그므로
         (전 디자인 이중 팝 방지용) 여기는 목록 겹이 맨 위이면 history.back() 을 직접 1회 호출한다 */
      try {
        var T0 = T(); var st = (T0 && T0.rkStack) || [];
        var top = st.length ? st[st.length - 1] : null;
        if (top && String(top.key || '') === 'view:cctv') history.back();
        else if (T0 && T0.goBackView) T0.goBackView();
      } catch (e1) {}
    } else if (S.cctvEnter && (now() - S.cctvEnter.at) >= 2600) {
      S.cctvEnter = null;
    }
  }

  /* ④ 서류 세트 [← 뒤로] — 직행으로 연 탭(요금표·계산서·동의서)은 1번에 톡방 · 안에서 직접 탭을 옮겼을 때만 이전 탭 */
  function dsPageNow() {
    var onPg = q('#rk819Host .r819-page.on');
    if (onPg) return Number(onPg.getAttribute('data-rk819p') || 0);
    var st = T() && T().dsState; return st ? Number(st.page || 0) : 0;
  }
  function dsTabTick() {
    if (viewNow() !== 'docset') { DSB.active = false; return; }
    var pg = dsPageNow(); var fee = !!window.__rk860bFeeTab;
    if (!DSB.active) {
      DSB.active = true; DSB.session++;
      DSB.entryPage = pg; DSB.entryFee = fee; DSB.curPage = pg; DSB.curFee = fee;
      DSB.manual = 0; DSB.prevPage = -1; DSB.prevFee = false;
      try { window.__rk860DocSession = { n: DSB.session, entry: pg, entryFee: fee, at: now() }; } catch (e0) {}
      return;
    }
    if (pg !== DSB.curPage || fee !== DSB.curFee) {
      DSB.prevPage = DSB.curPage; DSB.prevFee = DSB.curFee; DSB.curPage = pg; DSB.curFee = fee; DSB.manual++;
      try { window.__rk860DocTab = { n: DSB.manual, page: pg, fee: fee, at: now() }; } catch (e1) {}
    }
  }
  function dsBackSmart() {
    var T0 = T(); if (!T0) return false;
    if (DSB.active && DSB.manual > 0) {
      var p = DSB.prevPage < 0 ? 0 : DSB.prevPage; var fee = DSB.prevFee;
      DSB.manual = Math.max(0, DSB.manual - 1);
      DSB.curPage = p; DSB.curFee = fee;
      try { window.__rk860bFeeTab = fee; } catch (e0) {}
      try { if (T0.dsSetPage) T0.dsSetPage(p, { silent: true }); } catch (e1) {}
      try {
        var st = T0.rkStack || []; var top = st.length ? st[st.length - 1] : null;
        if (top && String(top.key || '').indexOf('dstab:') === 0) history.back();
      } catch (e2) {}
      S.back.doc++;
      try { window.__rk860DocBack = { at: now(), step: 'tab', to: p, fee: fee, left: DSB.manual }; } catch (e3) {}
      return true;
    }
    try { if (T0.dsLeave) T0.dsLeave(); else T0.dsBack(); } catch (e4) { try { T0.openView('home', { raw: '' }); } catch (e5) {} }
    S.back.doc++;
    try { window.__rk860DocBack = { at: now(), step: 'chat', left: 0 }; } catch (e6) {}
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     v860 2차 (#189377) — 위치 권한 없는 브라우저에서도 «위치 확인 필요 — [현위치]» 검은 화면 대신
       지도 중심 좌표 주변의 고속도로·국도 CCTV 로 자동 폴백
       · 지도(rkCmap)가 있으면 그 중심 좌표, 없으면 지도 기본 중심(한반도 중앙 37.5, 127.0)
       · 폴백으로 가져온 목록에는 label «지도 중심 주변» · 15초에 1번까지만 재시도
     ══════════════════════════════════════════════════════════════════════════ */
  function cctvMapCenter() {
    try {
      var cm = window.__rkCmap || window.rkCmap;
      if (cm && cm.map && typeof cm.map.getCenter === 'function') {
        var c = cm.map.getCenter();
        if (c && isFinite(c.lat) && isFinite(c.lng)) return { lat: Number(c.lat), lng: Number(c.lng), src: 'map' };
      }
    } catch (e0) {}
    return { lat: 37.5, lng: 127.0, src: 'default' };
  }
  function cctvLocFallbackTick() {
    var C = window.rkCctv; if (!C) return;
    var need = false;
    try { var f = window.__rkCctvGeoFb; if (f && f.needLoc && (now() - f.at) < 9000) need = true; } catch (e1) {}
    if (!need) {
      var st = q('#cctv-sheet .rkc-rt-st, #cctv-sheet #cctv-listnote');
      if (st && /위치 확인 필요/.test(String(st.textContent || ''))) need = true;
    }
    if (!need) return;
    if (S.cctv.fbAt && (now() - S.cctv.fbAt) < 15000) return;
    var ctr = cctvMapCenter();
    S.cctv.fbAt = now(); S.cctv.fbN = (S.cctv.fbN || 0) + 1; S.cctv.fbSearchDone = false;
    /* rk-v829 의 위치 게이트는 «지도·부근·검색» 라벨이 붙은 point 를 명시적 위치로 통과시킨다
       (fallback:true 면 다시 막아 «위치 확인 필요»로 돌아가므로 center 표시 + 라벨에 «지도» 포함) */
    try { C.point = { lat: ctr.lat, lng: ctr.lng, label: '지도 중심 주변', center: true }; } catch (e2) {}
    try { window.__rk860bCctvFb = { lat: ctr.lat, lng: ctr.lng, src: ctr.src, at: now(), n: S.cctv.fbN, label: '지도 중심 주변' }; } catch (e3) {}
    try { if (window.rkCctvBlank) window.rkCctvBlank(false); } catch (e4) {}
    try { if (typeof window.rkCctvLoad === 'function') window.rkCctvLoad({ restart: true, silent: true, keep: true, geoFallback: true }); } catch (e5) {}
  }

  /* ══ exports ══ */
  window.__rk860mYtBlocked = function () { return ytBlockedNow(); };
  window.__rk860 = {
    ver: V, tick: tick,
    state: function () {
      return JSON.parse(JSON.stringify({
        ver: V, ticks: S.ticks, fix: S.fix, cam: S.cam, cctv: S.cctv, apply: S.apply, role: S.role, mic: S.mic,
        compound: { active: S.compound.active, baseDepth: S.compound.baseDepth, pushes: S.compound.pushes, steps: S.compound.steps.map(function (s) { return { label: s.label, kind: s.kind, added: s.added }; }), keys: stackKeys(), depth: stackDepth(), blocked: S.compound.blocked },
        cctvView: window.__rk860CctvView || null,
        log: S.log.slice(-20)
      }));
    },
    looksCompound: looksCompound, localCompound: localCompound, setCompoundBlock: setCompoundBlock,
    beforeStep: beforeStep, afterStep: afterStep, finishCompound: finishCompound, focusStep: focusStep, prepareCctvStep: prepareCctvStep,
    onCctvOpen: onCctvOpen, cctvRoad: cctvRoad, cctvEmptyNow: cctvEmptyNow, cctvFilterLabel: cctvFilterLabel, cctvEmptyMsg: cctvEmptyMsg, cctvSort: cctvSort, setCctvFilter: setCctvFilter, cctvState: S.cctv,
    camPrecise: camPrecise, camSelect: camSelect, camSelectByName: camSelectByName, camCmdIntent: camCmdIntent, syncCamChips: syncCamChips,
    /* 공통 미디어 줌 — 도로 CCTV · 공지사항 TV · 유튜브/홍보영상 공용 (1x~3.5x 핀치 · 드래그 · 더블탭 1x) */
    zoom: { attach: zoomAttach, active: activeZoomTarget, state: function () { var z = activeZoomTarget(); return z ? z.state() : null; }, set: function (v, tx, ty) { var z = activeZoomTarget(); return z ? z.set(v, tx, ty) : null; }, zoomBy: function (d) { var z = activeZoomTarget(); return z ? z.zoomBy(d) : null; }, reset: function () { var z = activeZoomTarget(); return z ? z.reset() : null; }, list: function () { return MZ.list.map(function (z) { return z.state(); }); }, gestures: function () { return MZ.gestures; }, min: ZOOM_MIN, max: ZOOM_MAX },
    ytGoBack: ytGoBack, micBuffer: tickMicBuffer, sheetRoad: function () { return SR.road || 'hw'; }, setSheetRoad: setSheetRoad, refreshCctv: cctvRefreshAll,
    onVisionResult: onVisionResult, applyVisionToDocs: applyVisionToDocs, setCarRole: setCarRole, pickDocFields: pickDocFields, docsetExpandNow: docsetExpandNow,
    cctvFallback: { tick: cctvLocFallbackTick, center: cctvMapCenter, state: function () { return { fbAt: S.cctv.fbAt, fbN: S.cctv.fbN, info: window.__rk860bCctvFb || null, point: (window.rkCctv && window.rkCctv.point) || null, n: (window.rkCctv && window.rkCctv.items || []).length }; } },
    back: { ds: dsBackClick, view: viewBackClick, ensure: ensureBackBtns, state: function () { return { doc: S.back.doc, cctv: S.back.cctv, route: S.back.route, hasDs: !!id('rk860bDsBack'), hasCctv: !!id('rk860bCctvBack'), hasRoute: !!id('rk860bRouteBack') }; } },
    ytFallback: { YT_FB_MSG: YT_FB_MSG, YT_FB_BTN: YT_FB_BTN, ms: function () { return S.ytFb.ms; }, state: function () { return { vid: S.ytFb.vid, playing: S.ytFb.playing, shown: S.ytFb.shown, card: !!id('rk860bYtFb'), msg: (id('rk860bYtFb') ? txt(q('.rk860b-ytfb-tx', id('rk860bYtFb'))) : ''), btn: (id('rk860bYtGo') ? txt(id('rk860bYtGo')) : ''), href: (id('rk860bYtGo') ? id('rk860bYtGo').getAttribute('href') : '') }; }, force: ytFbForce },
    /* v860 2b 훅 — 대화방 이탈 방지 · 음성 무음 자동 종료 · 카메라 미니 차단 · CCTV 전체화면 폴백 · 서류 뒤로 */
    roomStay: { state: function () { return { on: STAY.on, restores: STAY.restores, last: STAY.last, allowHomeUntil: STAY.allowHomeUntil, enabled: STAY.enabled }; }, setEnabled: function (v) { STAY.enabled = !!v; }, allowHome: function (ms) { STAY.allowHomeUntil = now() + (Number(ms) || 1200); STAY.on = false; } },
    silence: { MSG: RK860B_SILENCE_MSG, defaultMs: SIL.ms, ms: silenceMsNow, setMs: function (v) { window.__rk860SilenceMs = Number(v) || 0; }, stop: silenceStop, state: function () { return { ms: silenceMsNow(), fires: SIL.fires, lastFire: SIL.lastFire, listeningSince: SIL.listeningSince, lastAct: SIL.lastAct }; } },
    camMini: { blocked: function () { return window.__rk860CamMiniBlocked || 0; } },
    tfsGuard: { defaultMs: TFSG.ms, setMs: function (v) { window.__rk860TfsMs = Number(v) || 0; }, retry: function () { var t = q('.rk814-in-fs'); if (t) tfsRetry(t); return TFSG.retries; }, state: function () { return { on: !!id('rk814-tilefs') && !id('rk814-tilefs').hidden, since: TFSG.since, shown: TFSG.shown, retries: TFSG.retries, ms: tfsMsNow(), fail: window.__rk860TfsFail || null, notice: (function () { var n = q('.rk860-tfs-notice'); return n ? txt(n) : ''; })() }; } },
    docBack: { smart: dsBackSmart, state: function () { return { active: DSB.active, entryPage: DSB.entryPage, entryFee: DSB.entryFee, curPage: DSB.curPage, curFee: DSB.curFee, manual: DSB.manual, prevPage: DSB.prevPage, prevFee: DSB.prevFee, session: DSB.session, last: window.__rk860DocBack || null, tab: window.__rk860DocTab || null }; } },
    CCTVS: CCTVS.slice(), QUICKS: QUICKS.slice(), CAM_CHIPS: CAM_CHIPS.slice(), CCTVS_MAP: CCTVS_MAP
  };

  try { wrapDocsetOpen(); } catch (eW) {}
  try { setInterval(tick, 180); } catch (eI) {}
  tick();
})();
