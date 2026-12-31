/* ══════════════════════════════════════════════════════════════════════════════
   v817c — 48차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋·푸시 금지)
     ① 3장 세트(구난동의서 · 표준요금표 · 계산서) 100% 크게 보기 개편
        · 진입 기본 100% 풀화면 · 양옆 파란 < > 화살표 제거 → 상단 고정 3탭 + 좌우 스와이프
        · 1/3 구난동의서: 업체 정보 요약 바(탭하면 수정 + [📷 재촬영]) · 차주 서명 3요소 1줄 압축
          (서명 · [큰 패드 열기] · [지우기]) + 슬림 서명 박스 + 우측 파란 › 박스 아래(2px)
        · 2/3 표준 요금표: 1~5구간 × 10~85km 구획 크게 · 칸 톡 → 동의서·계산서 자동 반영
        · 3/3 표준요금 계산서: 피견인차·공급자·견인차·할증 적용/미적용 구획 크게 · 터치 수기 입력 · 실시간 연동
        · [저장하기] [공유하기] [🖨️ A4 인쇄 / PDF] — 1/3·2/3·3/3 + 첫 페이지 계산기 어디에나
        · A4 인쇄: @page { size: A4 portrait; margin: 10mm; } A4 1장 자동 맞춤 (rk-v817c.css @media print)
     ② 첫 페이지 간편 요금계산기 업그레이드
        · +/− 버튼 44~48px · 거리·합계 숫자 크게
        · 접이식 [하체작업]: 액슬샤프트 탈착(고정 기본) · 챔버 해제 · 에어 공급 · 단도리 작업 · 기타
        · 접이식 [할증]: 기존 할증 품목(야간·휴일 / 기상특보 / 고속도로)
     ③ 사업자등록증 · 차량등록증 촬영 + 내 서류함 1터치 불러오기 (localStorage · 이 기기에만 저장)
        · 사업자등록증 → 공급자(구난 업체) 칸 자동 입력 · 차량등록증 → 피견인차 / 견인차량 칸 자동 입력
        · 촬영 버튼 → 만능 카메라(문서 4모서리 자동 보정 · 45차 #rkzDoc)가 기본으로 열림
     ④ 멀티 모니터
        · 좌우 스와이프 3장: ① CCTV 4칸 → ② 바로출동 지도(+[전국 관제]) → ③ 6분할 CCTV(CCTV 5·6 포함)
        · 바로출동 지도 레이더 파장 회전/퍼짐 애니메이션 복원(prefers-reduced-motion 존중)
        · 도로공사 지연 칩: 실제 영상 재생 중이면 즉시 숨김 · 썸네일 타일에서는 가운데 버튼 안 가리게 아래로
        · 국도 CCTV 로딩 레이더·레키 4칸 모두 정중앙 정렬 · 전국 야간 관제 [🔇] 숨김
     ⑤ 레키톡 바둑판 통화(3~5자) 가벼운 뼈대 — 오픈 준비 중 틀
   ══════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rk817c) return;
  var V = '817c';

  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function $$(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function won(n) { n = Math.round(Number(n) || 0); return n.toLocaleString('en-US') + '원'; }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }
  function view() { try { return (T() && T().state && T().state.view) || ''; } catch (e) { return ''; } }
  function toast(msg) { try { if (typeof window.setToast === 'function') window.setToast(String(msg)); else { var el = id('dsToast'); if (el) { el.textContent = String(msg); el.classList.add('is-on'); setTimeout(function () { el.classList.remove('is-on'); }, 2200); } } } catch (e) {} try { window.__rk817cToast = String(msg); } catch (e2) {} }

  /* ══════════════════════════════════════════════════════════════════════════════
     ③ 내 서류함 — localStorage (이 기기에만 저장 · 다른 사람에게 보이지 않음)
     ══════════════════════════════════════════════════════════════════════════════ */
  var K_BIZ = 'rk817c_biz_v1', K_VEH = 'rk817c_veh_v1', K_DOCS = 'rk817c_docs_v1', K_AUTO = 'rk817c_biz_auto_v1';
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }

  function getBiz() {
    var b = lsGet(K_BIZ) || {};
    return { name: String(b.name || ''), ceo: String(b.ceo || ''), no: String(b.no || ''), tel: String(b.tel || ''), addr: String(b.addr || '') };
  }
  function getVeh() {
    var v = lsGet(K_VEH) || {};
    return { carNo: String(v.carNo || ''), carType: String(v.carType || ''), owner: String(v.owner || ''), truck: String(v.truck || '') };
  }
  function getDocs() { var d = lsGet(K_DOCS) || {}; return { biz: d.biz || '', vehicle: d.vehicle || '' }; }
  function saveBiz(b) { lsSet(K_BIZ, b);
    /* v848 긴급수정 — 서류함 저장도 가입 기록·계산서 편집 기록과 같은 본인 정보로 맞춘다 */
    try { var m = lsGet('rk_member_reg_v1') || {}; m.company = b.name || m.company || ''; m.ceo = b.ceo || m.ceo || ''; m.bizNo = b.no || m.bizNo || ''; m.tel = b.tel || m.tel || ''; m.bizAddr = b.addr || m.bizAddr || ''; m.addr = m.bizAddr; lsSet('rk_member_reg_v1', m); } catch (eSb1) {}
    try { var q = lsGet('rk819_biz_v1') || {}; q.name = b.name || q.name || ''; q.ceo = b.ceo || q.ceo || ''; q.reg = b.no || q.reg || ''; q.tel = b.tel || q.tel || ''; q.addr = b.addr || q.addr || ''; lsSet('rk819_biz_v1', q); } catch (eSb2) {} try { window.__rk817cBizSaved = { biz: b, at: now() }; } catch (e) {} applyBizToDocs(); }
  function saveVeh(v) { lsSet(K_VEH, v); try { window.__rk817cVehSaved = { veh: v, at: now() }; } catch (e) {} applyVehToDocs(); }
  function saveDocImg(kind, dataUrl) {
    if (!dataUrl) return;
    var d = getDocs(); d[kind] = dataUrl; lsSet(K_DOCS, d);
  }

  /* 축소 썸네일(저장 용량 절약) — 최대 900px JPEG */
  function shrinkImage(dataUrl, maxW, quality, cb) {
    try {
      var im = new Image();
      im.onload = function () {
        try {
          var sc = Math.min(1, (maxW || 900) / Math.max(im.width || 1, im.height || 1));
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(im.width * sc)); cv.height = Math.max(1, Math.round(im.height * sc));
          cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
          cb(cv.toDataURL('image/jpeg', quality || 0.72));
        } catch (e) { cb(dataUrl); }
      };
      im.onerror = function () { cb(dataUrl); };
      im.src = dataUrl;
    } catch (e) { cb(dataUrl); }
  }

  /* 사업자 정보 → 3장 서류(공급자 칸 · 동의서 업체 정보) 자동 반영 */
  function applyBizToDocs() {
    var b = getBiz();
    var line = [b.name, b.ceo ? ('대표 ' + b.ceo) : '', b.no, b.tel].filter(Boolean).join(' · ');
    var addr = b.addr || '';
    // 렌더된 계산서 공급자 표 (#dsInvSupBox) — 표 안 칸 순서: 등록번호 / 상호 / 대표자 / 사업장소재지
    $$('#dsInvSupBox').forEach(function (box) {
      var tds = $$('td', box);
      function setTx(el, v) { if (el && v && el.textContent !== v) el.textContent = v; }
      if (tds.length >= 4) {
        setTx(tds[0], b.no); setTx(tds[1], b.name); setTx(tds[2], b.ceo); setTx(tds[3], b.addr);
      }
      if ((b.name || b.no) && box.getAttribute('data-rk817c-biz') !== '1') box.setAttribute('data-rk817c-biz', '1');
    });
    var ex = id('dsInvBiz'); if (ex && (b.name || b.no)) ex.hidden = true;
    // 동의서 업체 정보 요약 바
    renderBizBar();
    try { window.__rk817cBizApplied = { name: b.name, no: b.no, at: now() }; } catch (e) {}
  }
  /* 차량등록증 → 피견인차 / 견인차량 칸 자동 입력 */
  function applyVehToDocs() {
    var v = getVeh(), t = T();
    if (!t) return false;
    var any = false;
    if (v.carNo) { try { t.dsSetField('carNo', v.carNo); any = true; } catch (e0) {} }
    if (v.carType) { try { t.dsSetField('carType', v.carType); any = true; } catch (e1) {} }
    if (v.owner) { try { t.dsSetField('owner', v.owner); } catch (e2) { try { t.dsState.owner = v.owner; } catch (e2b) {} } }
    if (v.truck) { try { t.dsSetField('truck', v.truck); any = true; } catch (e3) {} }
    try { var cno = id('sfCarNo'); if (cno && !cno.value && v.carNo) cno.value = v.carNo; } catch (e4) {}
    try { window.__rk817cVehApplied = { carNo: v.carNo || '', carType: v.carType || '', truck: v.truck || '', at: now() }; } catch (e5) {}
    return any;
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     사업자 정보 등록 시트 (시안 01) — [상호명·대표자·사업자등록번호·연락처·사업장 주소]
     ══════════════════════════════════════════════════════════════════════════════ */
  var BIZ = { open: false, from: '' };

  function ensureBizSheet() {
    var el = id('rk817cBiz');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'rk817cBiz'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '구난 업체 정보 · 공급자 — 사업자 정보 등록');
    el.innerHTML =
      '<div class="rk817c-bx">'
      + '<div class="rk817c-bx-hd"><button type="button" class="rk817c-bx-x" id="rk817cBizX" aria-label="사업자 정보 등록 닫기">✕</button><b>구난동의서 · 표준요금표</b><span>1/3</span></div>'
      + '<div class="rk817c-bx-body">'
      +   '<div class="rk817c-bx-hero"><i>구난 업체 정보 · 공급자</i><b>사업자 정보를 먼저 등록해 주세요</b>'
      +     '<p>한 번 저장하면 <b>1 동의서 · 2 요금표 · 3 계산서</b>의 공급자 칸에 자동으로 들어가요.</p></div>'
      +   '<div class="rk817c-bx-card">'
      +     '<div class="rk817c-bx-card-top"><span class="rk817c-bx-ico" aria-hidden="true">📷</span>'
      +       '<div><b><em>방법 ①</em>사업자등록증 사진으로 자동 입력</b><span>찍거나 앨범에서 고르면 상호·대표·사업자번호·주소·연락처 자동 입력</span></div></div>'
      +     '<div class="rk817c-bx-btns">'
      +       '<button type="button" class="rk817c-bx-btn is-main" id="rk817cBizCam">📷 지금 촬영</button>'
      +       '<button type="button" class="rk817c-bx-btn" id="rk817cBizAlbum">🖼️ 앨범에서 선택</button>'
      +     '</div>'
      +     '<input type="file" id="rk817cBizFile" accept="image/*" hidden>'
      +   '</div>'
      +   '<div class="rk817c-bx-or">또는</div>'
      +   '<div class="rk817c-bx-card">'
      +     '<div class="rk817c-bx-2hd"><b><em>방법 ②</em>✍️ 손으로 직접 입력 (터치)</b><span>각 칸을 톡 눌러 입력</span></div>'
      +     '<label class="rk817c-bx-f"><span>상호명</span><input id="rk817cBizName" type="text" autocomplete="off" placeholder="○○렉카"></label>'
      +     '<label class="rk817c-bx-f"><span>대표자</span><input id="rk817cBizCeo" type="text" autocomplete="off" placeholder="레키친구동"></label>'
      +     '<label class="rk817c-bx-f"><span>사업자등록번호</span><input id="rk817cBizNo" type="text" inputmode="numeric" autocomplete="off" placeholder="000-00-00000"></label>'
      +     '<label class="rk817c-bx-f"><span>연락처</span><input id="rk817cBizTel" type="text" inputmode="tel" autocomplete="off" placeholder="010-0000-0000"></label>'
      +     '<label class="rk817c-bx-f"><span>사업장 주소</span><input id="rk817cBizAddr" type="text" autocomplete="off" placeholder="○○시 ○○구 ○○로 00"></label>'
      +     '<label class="rk817c-bx-chk"><input type="checkbox" id="rk817cBizAuto" checked><b style="font-weight:900">이 정보로 다음에도 자동 채우기</b><span>언제든 수정 가능</span></label>'
      +   '</div>'
      +   '<button type="button" class="rk817c-bx-go" id="rk817cBizGo">저장하고 동의서 작성 ›</button>'
      +   '<div class="rk817c-bx-prev"><b>저장 후 공급자 칸 미리보기</b><span id="rk817cBizPrev">사업자등록증을 찍거나 직접 입력하면 본인 정보가 여기에 들어갑니다</span><span id="rk817cBizPrev2"></span></div>'
      +   '<div class="rk817c-bx-locker"><h6>🗂 내 서류함 <em>1터치 보관 · 불러오기</em></h6>'
      +     '<div class="rk817c-bx-docrow">'
      +       '<button type="button" class="rk817c-bx-btn" id="rk817cDocBizLoad">📄 사업자등록증 불러오기</button>'
      +       '<button type="button" class="rk817c-bx-btn" id="rk817cDocVehLoad">🚗 차량등록증 불러오기</button>'
      +     '</div>'
      +     '<div class="rk817c-bx-docprev" id="rk817cDocPrev"></div>'
      +   '</div>'
      +   '<div class="rk817c-bx-veh"><h6>차량등록증 → 피견인차 · 견인차량 칸</h6>'
      +     '<div class="rk817c-bx-btns">'
      +       '<button type="button" class="rk817c-bx-btn" id="rk817cVehCam">📷 차량등록증 촬영</button>'
      +       '<button type="button" class="rk817c-bx-btn" id="rk817cVehAlbum">🖼️ 앨범에서 선택</button>'
      +     '</div>'
      +     '<input type="file" id="rk817cVehFile" accept="image/*" hidden>'
      +   '</div>'
      +   '<p class="rk817c-bx-note" id="rk817cBizNote">입력한 사업자 정보는 <b>이 기기 브라우저에만 저장</b> · 다른 사람에게 보이지 않아요</p>'
      + '</div></div>';
    document.body.appendChild(el);

    el.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk817cBizX')) { e.preventDefault(); closeBizSheet(); return; }
      if (t.closest('#rk817cBizCam')) { e.preventDefault(); openDocCapture('biz'); return; }
      if (t.closest('#rk817cBizAlbum')) { e.preventDefault(); try { id('rk817cBizFile').click(); } catch (e2) {} return; }
      if (t.closest('#rk817cVehCam')) { e.preventDefault(); openDocCapture('vehicle'); return; }
      if (t.closest('#rk817cVehAlbum')) { e.preventDefault(); try { id('rk817cVehFile').click(); } catch (e2) {} return; }
      if (t.closest('#rk817cBizGo')) { e.preventDefault(); saveBizFromForm(); return; }
      if (t.closest('#rk817cDocBizLoad')) { e.preventDefault(); loadDocFromLocker('biz'); return; }
      if (t.closest('#rk817cDocVehLoad')) { e.preventDefault(); loadDocFromLocker('vehicle'); return; }
    });
    var fileBind = function (inputId, kind) {
      var f = id(inputId);
      if (f) f.addEventListener('change', function () { var file = f.files && f.files[0]; if (!file) return; readAlbumFile(file, kind); try { f.value = ''; } catch (e0) {} });
    };
    fileBind('rk817cBizFile', 'biz'); fileBind('rk817cVehFile', 'vehicle');
    ['Name', 'Ceo', 'No', 'Tel', 'Addr'].forEach(function (k) {
      var inp = id('rk817cBiz' + k);
      if (inp) inp.addEventListener('input', paintBizPreview);
    });
    return el;
  }

  function paintBizPreview() {
    function v(x) { var e = id('rk817cBiz' + x); return e ? String(e.value || '').trim() : ''; }
    var name = v('Name'), ceo = v('Ceo'), no = normBizNo(v('No')), tel = v('Tel'), addr = v('Addr');
    var p1 = id('rk817cBizPrev'), p2 = id('rk817cBizPrev2');
    if (p1) p1.textContent = (name || ceo || no) ? ('상호 ' + name + ' · 대표 ' + ceo + ' · 등록번호 ' + no) : '사업자등록증을 찍거나 직접 입력하면 본인 정보가 여기에 들어갑니다';
    if (p2) p2.textContent = (tel || addr) ? ('연락처 ' + tel + ' · 주소 ' + addr) : '';
  }
  function fillBizForm(b) {
    b = b || getBiz();
    [['Name', b.name], ['Ceo', b.ceo], ['No', b.no], ['Tel', b.tel], ['Addr', b.addr]].forEach(function (p) {
      var e = id('rk817cBiz' + p[0]); if (e && p[1] != null) e.value = p[1];
    });
    paintBizPreview(); paintDocLocker();
  }
  function paintDocLocker() {
    var box = id('rk817cDocPrev'); if (!box) return;
    var d = getDocs();
    var h = '';
    if (d.biz) h += '<figure><img src="' + d.biz + '" alt="보관한 사업자등록증"><figcaption>🗂 사업자등록증 보관됨</figcaption></figure>';
    if (d.vehicle) h += '<figure><img src="' + d.vehicle + '" alt="보관한 차량등록증"><figcaption>🗂 차량등록증 보관됨</figcaption></figure>';
    if (!h) h = '<p class="rk817c-bx-docempty">아직 보관한 서류가 없어요 — 촬영하면 내 서류함에 1터치로 다시 불러올 수 있어요.</p>';
    box.innerHTML = h;
  }
  function openBizSheet(from) {
    var el = ensureBizSheet();
    BIZ.open = true; BIZ.from = from || '';
    fillBizForm();
    el.hidden = false;
    try { window.__rk817cBizOpen = { open: true, from: BIZ.from, at: now() }; } catch (e0) {}
    return true;
  }
  function closeBizSheet(silent) {
    var el = id('rk817cBiz');
    if (el) el.hidden = true;
    BIZ.open = false;
    if (!silent) { try { window.__rk817cBizOpen = { open: false, at: now() }; } catch (e0) {} }
    return true;
  }
  function normBizNo(v) {
    var d = String(v || '').replace(/[^0-9]/g, '').slice(0, 10);
    if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 5) + '-' + d.slice(5);
    return String(v || '').trim();
  }
  function saveBizFromForm() {
    function v(x) { var e = id('rk817cBiz' + x); return e ? String(e.value || '').trim() : ''; }
    var b = { name: v('Name'), ceo: v('Ceo'), no: normBizNo(v('No')), tel: v('Tel'), addr: v('Addr') };
    if (!b.name && !b.no) { toast('상호명과 사업자등록번호를 입력해 주세요'); return false; }
    saveBiz(b);
    var auto = id('rk817cBizAuto');
    lsSet(K_AUTO, auto ? !!auto.checked : true);
    closeBizSheet();
    toast('사업자 정보를 저장했어요 — 1 동의서 · 2 요금표 · 3 계산서 공급자 칸에 자동 반영');
    try { window.__rk817cBizSave = { biz: b, at: now() }; } catch (e1) {}
    return b;
  }
  function loadDocFromLocker(kind) {
    var d = getDocs();
    var url = d[kind] || '';
    if (!url) { toast(kind === 'biz' ? '보관한 사업자등록증이 없어요 — 먼저 촬영해 주세요' : '보관한 차량등록증이 없어요 — 먼저 촬영해 주세요'); return false; }
    // 1터치 불러오기 — 보관된 서류 사진으로 다시 자동 입력
    ocrDoc(kind, url).then(function (fields) {
      if (fields && fields.__any) applyOcrFields(kind, fields, url);
      else toast('보관한 서류를 불러왔어요 — 칸을 확인해 주세요');
      try { window.__rk817cLockerLoad = { kind: kind, at: now() }; } catch (e0) {}
    });
    return true;
  }
  function readAlbumFile(file, kind) {
    var rd = new FileReader();
    rd.onload = function () {
      var url = String(rd.result || '');
      shrinkImage(url, 1100, 0.78, function (small) {
        ocrDoc(kind, small).then(function (fields) {
          if (fields && fields.__any) applyOcrFields(kind, fields, small);
          else { saveDocImg(kind, small); paintDocLocker(); toast('사진을 내 서류함에 보관했어요 — 칸을 직접 확인해 주세요'); }
        });
      });
    };
    rd.readAsDataURL(file);
    try { window.__rk817cAlbumPick = { kind: kind, at: now() }; } catch (e0) {}
  }

  /* 문서 자동 인식 — worker /api/vision (손글씨·서류 전사) → 사업자/차량 칸 파싱 */
  var WORKER = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var OCR_PROMPT = '이 사진은 한국어 사업자등록증 또는 자동차등록증이다. 보이는 글자를 위에서 아래로 그대로 옮겨 적어라. 상호·대표자·사업자등록번호·주소·연락처·차량번호·차명·소유자를 정확히 적어라. 설명은 쓰지 마라.';
  function parseBizText(txt) {
    var t = String(txt || '');
    var out = { __any: false };
    var g = function (re) { var m = t.match(re); return m ? String(m[1] || '').trim() : ''; };
    out.name = g(/(?:상\\s*호|법인명|업체명|사업자명)\\s*[:：]?\\s*([^\\n|]{1,30})/) || '';
    out.ceo = g(/(?:대\\s*표\\s*자?|대\\s*표)\\s*[:：]?\\s*([^\\n|]{1,20})/) || '';
    out.no = normBizNo(g(/(\\d{3}\\s*-?\\s*\\d{2}\\s*-?\\s*\\d{5})/) || '');
    out.tel = g(/(01[016789]-?\\d{3,4}-?\\d{4}|0\\d{1,2}-?\\d{3,4}-?\\d{4})/) || '';
    out.addr = g(/(?:사업장\\s*주소|주\\s*소|소재지)\\s*[:：]?\\s*([^\\n|]{4,60})/) || '';
    out.__any = !!(out.name || out.ceo || out.no || out.addr);
    return out;
  }
  function parseVehText(txt) {
    var t = String(txt || '');
    var out = { __any: false };
    var g = function (re) { var m = t.match(re); return m ? String(m[1] || '').trim() : ''; };
    out.carNo = (g(/(\\d{2,3}\\s?[가-힣]\\s?\\d{4})/) || '').replace(/\\s+/g, '');
    out.carType = g(/(?:차\\s*명|차\\s*종|모델|차名)\\s*[:：]?\\s*([^\\n|]{1,24})/) || '';
    out.owner = g(/(?:소유자|사용자|성명|이름)\\s*[:：]?\\s*([^\\n|]{1,16})/) || '';
    out.__any = !!(out.carNo || out.carType || out.owner);
    return out;
  }
  function ocrDoc(kind, dataUrl) {
    // 검증용 모의 OCR 주입 (verify_v817c.py) — 없으면 실서버 /api/vision
    try {
      if (window.__rk817cMockOcr && typeof window.__rk817cMockOcr[kind] === 'function') {
        return Promise.resolve(window.__rk817cMockOcr[kind](dataUrl) || { __any: false });
      }
    } catch (e0) {}
    return fetch(WORKER + '/api/vision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: dataUrl, mode: 'handwrite', prompt: OCR_PROMPT })
    }).then(function (r) { return r.json(); }).then(function (j) {
      var res = (j && j.result) || null;
      var tx = '';
      if (typeof res === 'string') tx = res;
      else if (res) tx = res.handwriting || res.text || res.originalText || res.summary || '';
      if (!tx) return { __any: false };
      return kind === 'biz' ? parseBizText(tx) : parseVehText(tx);
    }).catch(function () { return { __any: false }; });
  }
  function applyOcrFields(kind, f, dataUrl) {
    saveDocImg(kind, dataUrl || '');
    if (kind === 'biz') {
      var b = getBiz();
      if (f.name) b.name = f.name; if (f.ceo) b.ceo = f.ceo; if (f.no) b.no = normBizNo(f.no);
      if (f.tel) b.tel = f.tel; if (f.addr) b.addr = f.addr;
      saveBiz(b);
      fillBizForm(b);
      try { window.__rk817cOcrApplied = { kind: kind, fields: f, at: now() }; } catch (e0) {}
      toast('사업자등록증 자동 입력 — 상호·대표·사업자번호·주소를 확인해 주세요');
    } else {
      var v = getVeh();
      if (f.carNo) v.carNo = f.carNo; if (f.carType) v.carType = f.carType; if (f.owner) v.owner = f.owner;
      if (f.truck) v.truck = f.truck;
      saveVeh(v);
      try { window.__rk817cOcrApplied = { kind: kind, fields: f, at: now() }; } catch (e1) {}
      toast('차량등록증 자동 입력 — 피견인차 · 견인차량 칸에 반영했어요');
    }
    paintDocLocker();
  }

  /* ── 촬영: 만능 카메라(문서 4모서리 자동 보정 #rkzDoc) 기본 열림 ─────────────── */
  var PEND = null;   /* { kind, at, shotN, docScanAt, applied } */
  function openDocCapture(kind) {
    var t = T(); if (!t) return false;
    closeBizSheet(true);
    PEND = { kind: kind, at: now(), shotN: -1, docAsked: 0, handled: 0 };
    var ok = false;
    try { if (typeof t.openTalkCam === 'function') ok = t.openTalkCam(kind === 'biz' ? '사업자등록증 촬영 — 문서 4모서리 자동 보정' : '차량등록증 촬영 — 문서 4모서리 자동 보정'); } catch (e0) {}
    if (!ok) { try { if (window.__talkCam && window.__talkCam.open) { window.__talkCam.open(kind === 'biz' ? '사업자등록증' : '차량등록증'); ok = true; } } catch (e1) {} }
    try { window.__rk817cDocCapture = { kind: kind, opened: !!ok, at: now() }; } catch (e2) {}
    return ok;
  }
  function tickDocCapture() {
    if (!PEND) return;
    var cam = window.__talkCam || null;
    var open = false; try { open = !!(cam && cam.isOpen && cam.isOpen()); } catch (e0) { open = false; }
    if (!open) {
      // 카메라가 닫혔는데 결과가 없으면 취소
      if (now() - PEND.at > 400) { PEND = null; }
      return;
    }
    var shots = []; try { shots = (cam.state && cam.state.shots) || []; } catch (e1) {}
    var n = shots.length;
    if (n > 0 && PEND.shotN < 0) PEND.shotN = n;
    if (n > 0 && !PEND.docAsked) {
      // 촬영 1장 → 45차 문서 4모서리 자동 보정(#rkzDoc) 자동 열기
      var z = window.__rk816z;
      if (z && typeof z.docScan === 'function') {
        PEND.docAsked = 1;
        try { z.docScan(); } catch (e2) {}
        try { window.__rk817cDocAuto = { kind: PEND.kind, at: now() }; } catch (e3) {}
      }
      return;
    }
    var doc = window.__rk816zDoc;
    if (PEND.docAsked && doc && doc.state === 'applied' && doc.outUrl && !PEND.handled) {
      PEND.handled = 1;
      var url = doc.outUrl, kind = PEND.kind;
      PEND = null;
      try { if (window.__talkCam && window.__talkCam.close) window.__talkCam.close(); } catch (e4) {}
      shrinkImage(url, 1100, 0.78, function (small) {
        ocrDoc(kind, small).then(function (fields) {
          if (fields && fields.__any) applyOcrFields(kind, fields, small);
          else { saveDocImg(kind, small); paintDocLocker(); toast('문서를 반듯하게 보정해 내 서류함에 보관했어요 — 칸을 터치해 확인해 주세요'); }
          openBizSheet('scan');
        });
      });
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     ① 3장 세트 (docset) — 100% 크게 보기 개편
     ══════════════════════════════════════════════════════════════════════════════ */
  var DS = { lastView: '', suppressReopen: false, fullWasOpen: false };

  function kindForPage(p) { return p === 0 ? 'consent' : (p === 2 ? 'invoice' : 'fee'); }
  function curFullKind() {
    try { var p = window.__talkDSFullPager; if (p && p.kind) return p.kind; } catch (e0) {}
    var f = id('dsFull'); var k = f && f.getAttribute('data-dskind'); return k || '';
  }
  function curPageKind() { try { return kindForPage(Number(window.__talkDSPage) || 0); } catch (e) { return 'fee'; } }

  function ensureDsChrome() {
    var full = id('dsFull'); if (!full) return false;
    // 상단 고정 3탭 (양옆 화살표 대신)
    if (!id('rk817cDsTabs')) {
      var tabs = document.createElement('div');
      tabs.id = 'rk817cDsTabs'; tabs.className = 'rk817c-dstabs'; tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', '서류 3장 전환 — 동의서 · 요금표 · 계산서');
      tabs.innerHTML =
        '<button type="button" class="rk817c-dstab" role="tab" data-rk817c-tab="consent" aria-selected="false"><i>1</i>동의서</button>'
        + '<button type="button" class="rk817c-dstab" role="tab" data-rk817c-tab="fee" aria-selected="false"><i>2</i>요금표</button>'
        + '<button type="button" class="rk817c-dstab" role="tab" data-rk817c-tab="invoice" aria-selected="false"><i>3</i>계산서</button>'
        + '<span class="rk817c-dstab-hint" aria-hidden="true"><b>⇄</b>스와이프</span>';
      tabs.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk817c-tab]') : null;
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        gotoDsKind(b.getAttribute('data-rk817c-tab'));
      });
      var hd = full.querySelector('.ds-full-hd');
      if (hd && hd.parentNode) hd.parentNode.insertBefore(tabs, hd.nextSibling); else full.insertBefore(tabs, full.firstChild);
    }
    // 하단 [저장하기] [공유하기] [🖨️ A4 인쇄 / PDF]
    if (!id('rk817cDsActs')) {
      var acts = document.createElement('div');
      acts.id = 'rk817cDsActs'; acts.className = 'rk817c-dsacts'; acts.setAttribute('role', 'group'); acts.setAttribute('aria-label', '저장 · 공유 · A4 인쇄');
      acts.innerHTML =
        '<button type="button" class="rk817c-dsact is-main" data-rk817c-dsact="save">💾 저장하기</button>'
        + '<button type="button" class="rk817c-dsact" data-rk817c-dsact="share">📤 공유하기</button>'
        + '<button type="button" class="rk817c-dsact is-print" data-rk817c-dsact="print">🖨️ A4 인쇄 / PDF</button>';
      acts.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk817c-dsact]') : null;
        if (!b) return;
        e.preventDefault(); e.stopPropagation();
        var k = b.getAttribute('data-rk817c-dsact');
        if (k === 'save') dsSaveNow();
        else if (k === 'share') dsShareNow();
        else if (k === 'print') printA4Now();
      });
      full.appendChild(acts);
    }
    // ✕ 닫으면(전면 개방 닫기) 자동 재오픈 금지
    var fx = id('dsFullX');
    if (fx && !fx.__rk817cBound) {
      fx.__rk817cBound = 1;
      fx.addEventListener('click', function () { DS.suppressReopen = true; }, true);
    }
    syncDsChrome();
    return true;
  }
  function gotoDsKind(kind) {
    var t = T(); if (!t) return false;
    try {
      if (!t.dsFullIsOpen || !t.dsFullIsOpen()) { return t.dsOpenFull(kind); }
      var p = t.dsFullPager ? t.dsFullPager() : null;
      if (p && p.kind === kind) return true;
      return t.dsFullGo(kind);
    } catch (e) { return false; }
  }
  function syncDsChrome() {
    var kind = curFullKind();
    $$('#rk817cDsTabs [data-rk817c-tab]').forEach(function (b) {
      var on = b.getAttribute('data-rk817c-tab') === kind;
      b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var full = id('dsFull');
    if (full) {
      full.classList.toggle('rk817c-oncart', kind === 'consent');
      full.classList.toggle('rk817c-onfee', kind === 'fee');
      full.classList.toggle('rk817c-oninv', kind === 'invoice');
      var pg = id('dsFullPg'); var pgTx = (kind === 'consent' ? '1' : kind === 'invoice' ? '3' : '2') + '/3';
      if (pg && pg.textContent !== pgTx) pg.textContent = pgTx;
    }
    // 3/3 계산서 수기 입력 패널
    var slot = id('dsFullSlot');
    if (slot) {
      var panel = id('rk817cInvEdit');
      if (kind === 'invoice') {
        if (!panel) { panel = buildInvEdit(); slot.insertBefore(panel, slot.firstChild); }
        else if (panel.parentNode !== slot || slot.firstChild !== panel) slot.insertBefore(panel, slot.firstChild);
        syncInvEditValues();
      } else if (panel && panel.parentNode) { try { panel.parentNode.removeChild(panel); } catch (e0) {} }
    }
  }

  /* ── 1/3 구난동의서 — 업체 정보 요약 바 · 서명 1줄 압축 ─────────────────────── */
  function bizLineHtml() {
    var b = getBiz();
    if (!b.name && !b.no) return '<span class="rk817c-bizbar-v">사업자 정보를 먼저 등록해 주세요<small>탭하면 사업자등록증을 찍어 자동 입력할 수 있어요</small></span>';
    var head = [b.name, b.ceo ? ('대표 ' + b.ceo) : '', b.no, b.tel].filter(Boolean).join(' · ');
    return '<span class="rk817c-bizbar-v">' + esc(head) + (b.addr ? '<small>' + esc(b.addr) + '</small>' : '') + '</span>';
  }
  function renderBizBar() {
    var bar = id('rk817cBizBar'); if (!bar) return;
    var tx = bar.querySelector('.rk817c-bizbar-tx'); if (!tx) return;
    var h = '<span class="rk817c-bizbar-hd">구난 업체 정보 · 공급자 <em>탭하면 수정</em></span>' + bizLineHtml();
    if (tx.__rk817cH !== h) { tx.__rk817cH = h; tx.innerHTML = h; }
  }
  function ensureBizBar() {
    var paper = id('dsConsentPaper'); if (!paper) return;
    if (id('rk817cBizBar')) { renderBizBar(); return; }
    var sec = null;
    $$('section.ds-csec', paper).forEach(function (s) { var h = s.querySelector('h4'); if (h && /구난 업체 정보/.test(h.textContent || '')) sec = s; });
    if (!sec) return;
    var bar = document.createElement('div');
    bar.id = 'rk817cBizBar'; bar.className = 'rk817c-bizbar';
    bar.innerHTML = '<div class="rk817c-bizbar-tx" role="button" tabindex="0" aria-label="구난 업체 정보 — 탭하면 사업자 정보를 수정"><span class="rk817c-bizbar-hd">구난 업체 정보 · 공급자 <em>탭하면 수정</em></span></div>'
      + '<button type="button" class="rk817c-bizre" id="rk817cBizRe">📷 재촬영</button>';
    sec.parentNode.insertBefore(bar, sec);
    sec.classList.add('rk817c-biz-hidden');
    bar.querySelector('.rk817c-bizbar-tx').addEventListener('click', function () { openBizSheet('consent'); });
    bar.querySelector('#rk817cBizRe').addEventListener('click', function (e) { e.preventDefault(); openDocCapture('biz'); });
    renderBizBar();
  }
  function ensureSigRow() {
    var paper = id('dsConsentPaper'); if (!paper) return;
    var wrap = id('cnSignWrap'); if (!wrap) return;
    var sec = wrap.closest ? wrap.closest('section') : wrap.parentNode;
    if (!sec) return;
    if (sec.getAttribute('data-rk817c-sig') === '1') return;
    sec.setAttribute('data-rk817c-sig', '1');
    sec.classList.add('rk817c-sigsec');
    var row = document.createElement('div');
    row.className = 'rk817c-sigrow';
    row.innerHTML = '<span class="rk817c-siglb">서명</span>'
      + '<button type="button" class="rk817c-sigpadbtn" id="rk817cSigPadBtn">🖊 큰 패드 열기</button>';
    wrap.parentNode.insertBefore(row, wrap);
    var clear = id('cnSignClear');
    if (clear) { row.appendChild(clear); clear.textContent = '지우기'; }
    var more = document.createElement('div');
    more.className = 'rk817c-sigmore-wrap';
    more.innerHTML = '<button type="button" class="rk817c-sigmore" id="rk817cSigMore" aria-label="큰 서명 패드 열기">›</button>';
    wrap.parentNode.insertBefore(more, wrap.nextSibling);
    var openPad = function (e) { if (e) { e.preventDefault(); e.stopPropagation(); } try { T().dsOpenSigModal(); } catch (e0) {} };
    row.querySelector('#rk817cSigPadBtn').addEventListener('click', openPad);
    more.querySelector('#rk817cSigMore').addEventListener('click', openPad);
    var tip = sec.querySelector('.ds-csig-tip'); if (tip) tip.style.display = 'none';
  }

  /* ── 2/3 요금표 — [계산서 보기 ›] 버튼 ─────────────────────────────────────── */
  function ensureFeeInvGo() {
    var wrap = id('dsFeeWrap'); if (!wrap || id('rk817cFeeInvGo')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.id = 'rk817cFeeInvGo'; b.className = 'rk817c-fee-invgo';
    b.textContent = '3/3 표준요금 계산서 보기 ›';
    b.addEventListener('click', function (e) { e.preventDefault(); gotoDsKind('invoice'); });
    wrap.appendChild(b);
  }

  /* ── 3/3 계산서 수기 입력 패널 ─────────────────────────────────────────────── */
  var IE_FIELDS = [
    ['carNo', '차량번호(피견인차)', ''], ['carType', '차종', ''], ['ownerTel', '연락처', 'tel'],
    ['truck', '견인차 차량번호', ''], ['worker', '작업자(운송종사자)명', ''], ['towTo', '도착지', 'wide']
  ];
  function buildInvEdit() {
    var el = document.createElement('div');
    el.id = 'rk817cInvEdit'; el.className = 'rk817c-invedit';
    var h = '<h5>✍️ 수기 입력 — 피견인차 · 견인차 (탭해서 고치면 계산서·요금표에 바로 반영)</h5><div class="rk817c-ie-grid">';
    IE_FIELDS.forEach(function (f) {
      h += '<label class="rk817c-ie-f' + (f[2] === 'wide' ? ' wide' : '') + '"><span>' + f[1] + '</span>'
        + '<input type="text" data-rk817c-ie="' + f[0] + '" autocomplete="off" inputmode="' + (f[2] === 'tel' ? 'tel' : 'text') + '"></label>';
    });
    h += '</div>';
    var b = getBiz();
    h += '<div class="rk817c-ie-f wide" style="margin-top:6px"><span>공급자 (내 서류함 · 사업자 정보)</span>'
      + '<div id="rk817cInvBiz" style="display:flex;gap:6px;align-items:center;font-size:12px;font-weight:900;color:#0b2540;padding:6px 2px">'
      + esc([b.name, b.ceo ? '대표 ' + b.ceo : '', b.no, b.addr || ''].filter(Boolean).join(' · ') || '사업자 정보가 아직 없어요 — 수정에서 등록해 주세요')
      + '<button type="button" class="rk817c-ie-chip" id="rk817cInvBizEdit" style="margin-left:auto">수정</button></div></div>';
    h += '<div class="rk817c-ie-sur" id="rk817cInvSur">';
    el.innerHTML = h;
    el.addEventListener('input', function (e) {
      var inp = e.target && e.target.getAttribute ? e.target : null;
      if (!inp) return;
      var k = inp.getAttribute('data-rk817c-ie'); if (!k) return;
      try { T().dsSetField(k, String(inp.value || '').trim()); } catch (e0) {}
    });
    el.addEventListener('click', function (e) {
      var c = e.target && e.target.closest ? e.target.closest('.rk817c-ie-chip[data-rk817c-sur]') : null;
      if (c) { e.preventDefault(); try { T().dsToggleSur(c.getAttribute('data-rk817c-sur')); } catch (e1) {} syncInvSur(); return; }
      if (e.target && e.target.closest && e.target.closest('#rk817cInvBizEdit')) { e.preventDefault(); openBizSheet('invoice'); }
    });
    return el;
  }
  function buildInvSurChips() {
    var box = id('rk817cInvSur'); if (!box) return;
    var surs = []; try { surs = T().DS_SURS || []; } catch (e0) {}
    box.innerHTML = surs.map(function (s) {
      return '<button type="button" class="rk817c-ie-chip" data-rk817c-sur="' + esc(s.k) + '">' + esc(s.short || s.label) + (s.pct ? ' +' + s.pct + '%' : '') + '</button>';
    }).join('');
  }
  function syncInvSur() {
    var ds = null; try { ds = T().dsState; } catch (e0) {}
    $$('#rk817cInvSur .rk817c-ie-chip').forEach(function (b) {
      var k = b.getAttribute('data-rk817c-sur');
      var on = !!(ds && ds.sur && ds.sur[k]);
      b.classList.toggle('is-on', on);
    });
    var b = getBiz(); var bizEl = id('rk817cInvBiz');
    if (bizEl) {
      var txt = [b.name, b.ceo ? '대표 ' + b.ceo : '', b.no, b.addr || ''].filter(Boolean).join(' · ') || '사업자 정보가 아직 없어요 — 수정에서 등록해 주세요';
      var btn = bizEl.querySelector('#rk817cInvBizEdit');
      if (!btn) {
        btn = document.createElement('button'); btn.type = 'button'; btn.className = 'rk817c-ie-chip'; btn.id = 'rk817cInvBizEdit';
        btn.textContent = '수정'; btn.style.marginLeft = 'auto';
        bizEl.innerHTML = ''; bizEl.appendChild(document.createTextNode(txt)); bizEl.appendChild(btn);
        bizEl.__rk817cTxt = txt;
      } else if (bizEl.__rk817cTxt !== txt) {
        bizEl.__rk817cTxt = txt;
        bizEl.firstChild.nodeValue = txt;
      }
    }
  }
  function syncInvEditValues() {
    var ds = null; try { ds = T().dsState; } catch (e0) {}
    if (!ds) return;
    $$('#rk817cInvEdit [data-rk817c-ie]').forEach(function (inp) {
      if (document.activeElement === inp) return;
      var k = inp.getAttribute('data-rk817c-ie');
      var v = String(ds[k] == null ? '' : ds[k]);
      if (inp.value !== v) inp.value = v;
    });
    if (!id('rk817cInvSur') || !id('rk817cInvSur').children.length) buildInvSurChips();
    syncInvSur();
  }
  function decorateConsent() {
    ensureBizBar(); ensureSigRow(); applyBizToDocs();
    // 동의서 하단에 [저장하기] [공유하기] 는 #rk817cDsActs(전 장 공통)로 항상 표시
  }

  /* ── 1/3·2/3·3/3 공통 — 저장 · 공유 · A4 인쇄 ────────────────────────────────── */
  function dsSaveNow() {
    var t = T(); if (!t) return false;
    var k = curFullKind() || curPageKind();
    try { window.__rk817cAct = { act: 'save', kind: k, at: now() }; } catch (e0) {}
    if (typeof t.dsSavePng === 'function') { t.dsSavePng(k); return true; }
    return false;
  }
  function dsShareNow() {
    var t = T(); if (!t) return false;
    var k = curFullKind() || curPageKind();
    try { window.__rk817cAct = { act: 'share', kind: k, at: now() }; } catch (e0) {}
    if (typeof t.dsShare === 'function') { t.dsShare(k); return true; }
    return false;
  }
  /* A4 1장 자동 맞춤 인쇄 — @media print @page { size: A4 portrait; margin: 10mm; } */
  function printA4Now(kind) {
    var t = T(); if (!t) return false;
    kind = kind || curFullKind() || curPageKind();
    try { window.__rk817cAct = { act: 'print', kind: kind, at: now() }; } catch (e0) {}
    var p = null;
    try { p = (t.dsRenderCanvases ? t.dsRenderCanvases(kind) : null); } catch (e1) { p = null; }
    if (!p || !p.then) { try { if (typeof t.dsSavePdf === 'function') t.dsSavePdf(kind); } catch (e2) {} return true; }
    p.then(function (pages) {
      try {
        var host = id('rk817cPrint');
        if (!host) { host = document.createElement('div'); host.id = 'rk817cPrint'; host.setAttribute('aria-hidden', 'true'); document.body.appendChild(host); }
        host.innerHTML = (pages || []).map(function (pg) { return '<img src="' + pg.url + '" alt="' + esc(pg.name || 'A4') + '">'; }).join('');
        host.setAttribute('data-kind', kind);
        try { window.__rk817cPrint = { kind: kind, pages: (pages || []).length, names: (pages || []).map(function (x) { return x.name; }), at: now(), page: 'A4 portrait 10mm' }; } catch (e3) {}
        setTimeout(function () { try { window.print(); } catch (e4) {} }, 60);
      } catch (e5) {}
    })['catch'](function () { try { if (typeof t.dsSavePdf === 'function') t.dsSavePdf(kind); } catch (e6) {} });
    return true;
  }

  /* ── 3장 세트 진입(openDocSet) → 기본 100% 크게 보기 자동 열기 ──────────────── */
  function dropDsfLayer() {
    /* docset 뷰 진입 = 100% 크게 보기가 뷰 그 자체 → 뒤로가기 1번에 docset 뷰를 통째로 나가도록 'dsf' 겹은 두지 않는다(46차 LIFO 22/22 유지) */
    try {
      var t = T(); var rs = t && t.rkStack; if (!rs || !rs.length) return false;
      var top = rs[rs.length - 1]; if (!top || top.key !== 'dsf') return false;
      rs.pop();
      try { window.__talkNavDepth = rs.length; window.__talkNavPath = rs.map(function (x) { return x.key; }); } catch (e0) {}
      /* 방금 pushState 된 히스토리 1칸도 되돌린다 — 직전 엔트리의 d == rs.length 라 popstate 는 무시되고 정합이 맞는다 */
      try { history.back(); } catch (e1) {}
      try { window.__rk817cDsfDropped = (window.__rk817cDsfDropped || 0) + 1; } catch (e2) {}
      return true;
    } catch (e) { return false; }
  }
  function tickDocsetView() {
    /* v819 — 3장 세트 개편(#rk819Top/#rk819Host/#rk819Bottom)이 열려 있으면 옛 dsFull(전면 개방) 자동 열기 금지 */
    if (window.__rk819 && window.__rk819.ownsDocset && window.__rk819.ownsDocset()) {
      try { if (window.__talk && window.__talk.dsFullIsOpen && window.__talk.dsFullIsOpen()) window.__talk.dsCloseFull(true); } catch (e819c) {}
      return;
    }
    var v = view();
    if (v === 'docset') {
      if (DS.lastView !== 'docset') { DS.suppressReopen = false; DS.lastView = 'docset'; }
      ensureDsChrome();
      var open = false; try { open = !!(T() && T().dsFullIsOpen && T().dsFullIsOpen()); } catch (e0) { open = false; }
      /* v818b — «구난동의서 작게/2분의1 비율로» 축소 중에는 자동 100% 전체화면(dsFull)을 열지 않고,
         이미 열려 있으면 닫아 작은 미리보기(대화창 함께 보임)로 둔다 */
      if (window.__rkDocSmall && window.__rkDocSmall.on) {
        if (open) { try { T().dsCloseFull(true); } catch (eSm0) {} dropDsfLayer(); }
        return;
      }
      if (!open && !DS.suppressReopen) {
        try { if (T().dsOpenFull(curPageKind())) dropDsfLayer(); } catch (e1) {}
      }
      if (open) {
        dropDsfLayer();
        decorateConsent();
        applyBizToDocs();
        var kind = curFullKind();
        if (kind === 'fee') ensureFeeInvGo();
      }
    } else if (DS.lastView === 'docset') {
      DS.lastView = ''; DS.suppressReopen = false;
      try { if (window.__rkDocSmall && window.__rkDocSmall.on) { window.__rkDocSmall.on = false; document.documentElement.classList.remove('rk-doc-small'); } } catch (eSm1) {}
    }
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     ② 첫 페이지 간편 요금계산기 (simpfee) 업그레이드
     ══════════════════════════════════════════════════════════════════════════════ */
  var SF = { built: false, bodyOpen: false, surOpen: false };
  var SF_BODY_CHIPS = [
    { k: 'axle', lb: '액슬샤프트 탈착', sub: '고정 기본' },
    { k: 'chamber', lb: '챔버 해제', sub: '' },
    { k: 'air', lb: '에어 공급', sub: '' },
    { k: 'dandori', lb: '단도리 작업', sub: '' },
    { k: 'etc', lb: '기타', sub: '승용차 핸들 교정 등' }
  ];
  function sfSelectedChips() {
    var ds = null; try { ds = T().dsState; } catch (e0) {}
    var memo = ds ? String(ds.bodyMemo || '') : '';
    var out = {};
    SF_BODY_CHIPS.forEach(function (c) {
      if (c.k === 'axle') out[c.k] = !!memo && memo.indexOf('액슬') >= 0;
      else out[c.k] = !!memo && memo.indexOf(c.lb.slice(0, 2)) >= 0;
    });
    // 메모 기반 매칭이 애매하면 키워드로
    if (memo.indexOf('챔버') >= 0) out.chamber = true;
    if (memo.indexOf('에어') >= 0 && memo.indexOf('에어 공급') >= 0) out.air = true;
    if (memo.indexOf('단도리') >= 0) out.dandori = true;
    if (memo.indexOf('기타') >= 0 || memo.indexOf('핸들') >= 0) out.etc = true;
    return { on: !!(ds && ds.bodyOn), sel: out, memo: memo };
  }
  function buildSfExtras() {
    var wrap = id('sfWrap'); if (!wrap) return false;
    var scroll = id('sfScroll'); if (!scroll) return false;

    /* 할증 — 기존 .sf-card(할증구분)를 접이식 [할증] 버튼 안으로 */
    var surCard = null;
    $$('#sfScroll > .sf-card', scroll).forEach(function (c) { if (c.querySelector('[data-sfsur]')) surCard = c; });
    if (surCard && !id('rk817cSurSec')) {
      var sec = document.createElement('div');
      sec.className = 'rk817c-sfsec'; sec.id = 'rk817cSurSec';
      sec.innerHTML = '<button type="button" class="rk817c-sftoggle" id="rk817cSurBtn" aria-expanded="false" aria-controls="rk817cSurPanel">'
        + '<span>⚡ 할증</span><span class="rk817c-sfcnt" id="rk817cSurCnt">선택 없음</span><span class="rk817c-sfchev" aria-hidden="true">▾</span></button>'
        + '<div class="rk817c-sfpanel" id="rk817cSurPanel" hidden></div>';
      surCard.parentNode.insertBefore(sec, surCard);
      var panel = sec.querySelector('#rk817cSurPanel');
      var card = surCard; surCard.parentNode.removeChild(surCard);
      var lbrow = card.querySelector('.sf-lbrow'); if (lbrow) lbrow.querySelector('.sf-lb').textContent = '할증 품목';
      panel.appendChild(card);
      card.style.border = '0'; card.style.background = 'transparent'; card.style.padding = '0'; card.style.margin = '0';
    }

    /* 하체작업 — 접이식 [하체작업] 버튼 + 세부 항목 5종 */
    var bodyCard = null;
    $$('#sfWrap .sf-tog[data-sftog="body"]').forEach(function (b) { bodyCard = b.closest ? b.closest('.sf-togs') : null; });
    if (!id('rk817cBodySec')) {
      var sec2 = document.createElement('div');
      sec2.className = 'rk817c-sfsec'; sec2.id = 'rk817cBodySec';
      sec2.innerHTML = '<button type="button" class="rk817c-sftoggle" id="rk817cBodyBtn" aria-expanded="false" aria-controls="rk817cBodyPanel">'
        + '<span>🔧 하체작업</span><span class="rk817c-sfcnt" id="rk817cBodyCnt">꺼짐</span><span class="rk817c-sfchev" aria-hidden="true">▾</span></button>'
        + '<div class="rk817c-sfpanel" id="rk817cBodyPanel" hidden>'
        +   '<div class="rk817c-sfchips" role="group" aria-label="하체작업 항목 — 액슬샤프트 탈착 · 챔버 해제 · 에어 공급 · 단도리 작업 · 기타">'
        +   SF_BODY_CHIPS.map(function (c) {
              return '<button type="button" class="rk817c-sfchip" data-rk817c-body="' + c.k + '" aria-pressed="false">' + esc(c.lb) + (c.sub ? '<small>' + esc(c.sub) + '</small>' : '') + '</button>';
            }).join('')
        +   '</div>'
        +   '<p class="rk817c-sfnote">하나를 고르면 하체작업비(구간별)가 합계에 반영되고 · 다시 누르면 닫혀요 · 액슬샤프트 탈착은 고정 기본입니다.</p>'
        + '</div>';
      // 할증 섹션 뒤, 크레인 카드 앞에
      var anchor = id('rk817cSurSec');
      if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(sec2, anchor.nextSibling);
      else scroll.insertBefore(sec2, scroll.firstChild);
    }

    /* 거리 −/+ 큰 버튼 (sfKm 양옆) */
    var km = id('sfKm');
    if (km && !km.__rk817cStep) {
      km.__rk817cStep = 1;
      var row = km.closest ? km.closest('.sf-kmrow') : km.parentNode;
      if (row) {
        var minus = document.createElement('button'); minus.type = 'button'; minus.className = 'rk817c-sfkmstep'; minus.id = 'rk817cMileMinus'; minus.textContent = '−'; minus.setAttribute('aria-label', '거리 1km 줄이기');
        var plus = document.createElement('button'); plus.type = 'button'; plus.className = 'rk817c-sfkmstep'; plus.id = 'rk817cMilePlus'; plus.textContent = '+'; plus.setAttribute('aria-label', '거리 1km 늘리기');
        row.insertBefore(minus, km);
        var unit = row.querySelector('.sf-kmunit');
        if (unit && unit.nextSibling) row.insertBefore(plus, unit.nextSibling); else row.appendChild(plus);
        minus.addEventListener('click', function (e) { e.preventDefault(); sfKmStep(-1); });
        plus.addEventListener('click', function (e) { e.preventDefault(); sfKmStep(1); });
      }
    }

    /* 첫 페이지 계산기도 [저장하기] [공유하기] — 스크롤 본문 끝에 배치(하단 고정바를 키워 본문 68% 확장 규칙을 깎지 않게) */
    if (!id('rk817cSfActs')) {
      var acts = document.createElement('div');
      acts.id = 'rk817cSfActs'; acts.className = 'rk817c-sf-acts';
      acts.innerHTML = '<button type="button" class="is-main" data-rk817c-sfact="save">💾 저장하기</button><button type="button" data-rk817c-sfact="share">📤 공유하기</button>';
      acts.addEventListener('click', function (e) {
        var b = e.target && e.target.closest ? e.target.closest('[data-rk817c-sfact]') : null; if (!b) return;
        e.preventDefault();
        var k = b.getAttribute('data-rk817c-sfact');
        if (k === 'save') { saveCalcSummary(); try { window.__rk817cAct = { act: 'simp-save', at: now() }; } catch (e0) {} }
        else { try { T().sfShareCopy(); } catch (e1) {} try { window.__rk817cAct = { act: 'simp-share', at: now() }; } catch (e2) {} }
      });
      scroll.appendChild(acts);
    }
    bindSfExtras();
    return true;
  }
  function bindSfExtras() {
    var wrap = id('sfWrap'); if (!wrap || wrap.__rk817cBound) return;
    wrap.__rk817cBound = 1;
    wrap.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk817cSurBtn')) {
        e.preventDefault(); SF.surOpen = !SF.surOpen; setSfPanel('sur', SF.surOpen); return;
      }
      if (t.closest('#rk817cBodyBtn')) {
        e.preventDefault(); SF.bodyOpen = !SF.bodyOpen; setSfPanel('body', SF.bodyOpen); return;
      }
      var bc = t.closest('.rk817c-sfchip[data-rk817c-body]');
      if (bc) { e.preventDefault(); sfBodyChipTap(bc.getAttribute('data-rk817c-body')); return; }
      var sc = t.closest('#sfWrap .sf-chip[data-sfsur]');
      if (sc) {
        // 할증 선택 → 잠시 뒤 패널 닫힘
        setTimeout(function () { SF.surOpen = false; setSfPanel('sur', false); sfSyncUi(); }, 160);
        return;
      }
    }, true);
    sfSyncUi();
  }
  function setSfPanel(which, open) {
    var btn = id(which === 'sur' ? 'rk817cSurBtn' : 'rk817cBodyBtn');
    var pnl = id(which === 'sur' ? 'rk817cSurPanel' : 'rk817cBodyPanel');
    if (btn) btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (pnl) pnl.hidden = !open;
    try { window.__rk817cSfPanel = { sur: SF.surOpen, body: SF.bodyOpen, at: now() }; } catch (e0) {}
  }
  function sfKmStep(dir) {
    var t = T(); if (!t) return;
    try { t.dsStepKm(dir); } catch (e0) {}
    try { t.sfRender(); } catch (e1) {}
    sfSyncUi();
  }
  function sfBodyChipTap(k) {
    var t = T(); if (!t) return;
    var ds = t.dsState;
    var st = sfSelectedChips();
    var sel = { axle: !!st.sel.axle, chamber: !!st.sel.chamber, air: !!st.sel.air, dandori: !!st.sel.dandori, etc: !!st.sel.etc };
    // 액슬샤프트 탈착은 하체작업의 '고정 기본' — 끄지 않는다
    if (k === 'axle') sel.axle = true;
    else sel[k] = !sel[k];
    var anyOn = sel.axle || sel.chamber || sel.air || sel.dandori || sel.etc;
    if (!ds.bodyOn && anyOn) { try { t.dsToggleItem('body'); } catch (e0) {} }
    if (ds.bodyOn && !anyOn) { try { t.dsToggleItem('body'); } catch (e1) {} }
    var parts = [];
    if (sel.axle) parts.push('액슬샤프트 탈착');
    if (sel.chamber) parts.push('챔버 해제');
    if (sel.air) parts.push('에어 공급');
    if (sel.dandori) parts.push('단도리 작업');
    if (sel.etc) parts.push('기타(승용차 핸들 교정 등)');
    try { t.dsSetField('bodyMemo', parts.join(' · ')); } catch (e2) { if (ds) ds.bodyMemo = parts.join(' · '); }
    try { t.sfRender(); } catch (e3) {}
    SF.bodyOpen = false; setSfPanel('body', false);
    sfSyncUi();
    try { window.__rk817cSfBody = { sel: sel, memo: parts.join(' · '), bodyOn: !!ds.bodyOn, at: now() }; } catch (e4) {}
  }
  function sfSyncUi() {
    // 하체작업 상태
    var st = sfSelectedChips();
    var cnt = id('rk817cBodyCnt');
    if (cnt) {
      var ctx = '꺼짐';
      if (st.on) { var n = 1; if (st.sel.chamber) n++; if (st.sel.air) n++; if (st.sel.dandori) n++; if (st.sel.etc) n++; ctx = '켜짐 · ' + n + '개'; }
      if (cnt.textContent !== ctx) cnt.textContent = ctx;
    }
    $$('#rk817cBodyPanel .rk817c-sfchip').forEach(function (b) {
      var k = b.getAttribute('data-rk817c-body');
      var on = st.on && (k === 'axle' ? st.sel.axle || true : !!st.sel[k]);
      b.classList.toggle('is-on', !!on); b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    // 할증 상태
    var ds = null; try { ds = T().dsState; } catch (e0) {}
    var surs = []; try { surs = T().DS_SURS || []; } catch (e1) {}
    var cntS = 0, pct = 0;
    surs.forEach(function (s) { if (ds && ds.sur && ds.sur[s.k]) { if (s.k === 'night' || s.k === 'holi' || s.k === 'wx' || s.k === 'hwy') { cntS++; pct += s.pct || 0; } } });
    var sc = id('rk817cSurCnt');
    var sctx = cntS ? ('선택 ' + cntS + ' · +' + pct + '%') : '선택 없음';
    if (sc && sc.textContent !== sctx) sc.textContent = sctx;
  }
  var SF_LAST = { view: '' };
  function tickSimpFee() {
    var v = view();
    if (v === 'simpfee') {
      if (!id('rk817cSurSec')) buildSfExtras();
      sfSyncUi();
      // 새로 열릴 때 패널은 닫힘 기본
      if (SF_LAST.view !== 'simpfee') {
        SF.surOpen = false; SF.bodyOpen = false; setSfPanel('sur', false); setSfPanel('body', false);
      }
    }
    SF_LAST.view = v;
  }
  /* 첫 페이지 계산기 [저장하기] — 계산 요약 PNG 1장 저장 */
  function saveCalcSummary() {
    try {
      var t = T(); var c = t.dsCalc(); var ds = t.dsState;
      var cv = document.createElement('canvas'); cv.width = 720; cv.height = 960;
      var x = cv.getContext('2d');
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, 720, 960);
      x.fillStyle = '#0b3f6e'; x.fillRect(0, 0, 720, 92);
      x.fillStyle = '#ffffff'; x.font = '900 34px sans-serif'; x.fillText('렉카연대 24시 · 요금 계산 요약', 28, 58);
      x.fillStyle = '#0b2540'; x.font = '900 26px sans-serif';
      var sg = (t.DS_SEGS || [])[Math.max(0, Math.min(4, c.seg | 0))] || { label: '', cap: '' };
      var L = [];
      if (ds.carNo) L.push('차량번호: ' + ds.carNo);
      L.push('구간: ' + sg.label + ' (' + sg.cap + ')');
      L.push('견인거리: ' + (c.tow.on ? (ds.km + 'km' + (c.tow.rounded && c.tow.rounded !== ds.km ? ' → ' + c.tow.rounded + 'km 올림' : '') + ' · ' + won(c.tow.amount)) : '0km'));
      if (c.body.on) L.push('하체작업비: ' + won(c.body.amount));
      if (c.safety.on) L.push('안전조치비: ' + won(c.safety.amount));
      if (c.surAmt > 0) L.push('할증 ' + c.pctSum + '%: ' + won(c.surAmt));
      if (c.crane.on) L.push('크레인 × ' + c.crane.qty + '대: ' + won(c.crane.amount));
      if (c.winch.on) L.push('윈치 × ' + c.winch.qty + '대: ' + won(c.winch.amount));
      if (c.dolly.on) L.push('돌리 × ' + c.dolly.qty + '회: ' + won(c.dolly.amount));
      if (c.store.on) L.push('보관료 ' + c.store.days + '일: ' + won(c.store.amount));
      var tot = Math.round(c.total || 0), sup = Math.round(tot / 1.1), vat = tot - sup;
      L.push('공급가: ' + won(sup) + ' / 부가세: ' + won(vat));
      L.forEach(function (ln, i) { x.fillText(ln, 30, 150 + i * 54); });
      x.fillStyle = '#e11d48'; x.font = '900 52px sans-serif'; x.fillText('합계 ' + won(tot), 30, 860);
      x.fillStyle = '#4b6b8a'; x.font = '700 20px sans-serif'; x.fillText('국토교통부 「구난형 특수자동차 운임·요금표」 기준 (부가세 포함)', 30, 918);
      var url = cv.toDataURL('image/png');
      var a = document.createElement('a'); a.href = url; a.download = '렉카연대_요금계산_' + (ds.carNo || '차량') + '.png'; a.style.display = 'none';
      document.body.appendChild(a); a.click(); setTimeout(function () { try { a.parentNode.removeChild(a); } catch (e0) {} }, 600);
      try { window.__rk817cCalcSave = { total: tot, lines: L.length, at: now() }; } catch (e1) {}
      toast('요금 계산 요약을 PNG로 저장했어요');
      return true;
    } catch (e) { toast('계산 요약을 저장하지 못했어요'); return false; }
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     ④ 멀티 모니터 — 좌우 스와이프 3장 (CCTV 4칸 → 바로출동 지도 → 6분할 CCTV)
     ══════════════════════════════════════════════════════════════════════════════ */
  var MPAGES = [
    { key: 'cctv4', label: 'CCTV 4칸', layout: ['hwcctv', 'hwcctv', 'rdcctv', 'rdcctv'], n: 4, single: false },
    { key: 'gonow', label: '바로출동 지도', layout: ['gonow'], n: 1, single: true },
    { key: 'cctv6', label: '6분할 CCTV', layout: ['hwcctv', 'hwcctv', 'rdcctv', 'rdcctv', 'hwcctv', 'rdcctv'], n: 6, single: false }
  ];
  var CCTVSET = { hwcctv: 1, rdcctv: 1, cctv: 1, gonow: 1, news: 1, night: 1 };
  var MULTI = { page: -1, applying: false, mode: false, lastView: '', sw: null };

  function isCctvSetLayout(layout) {
    if (!layout || !layout.length) return false;
    for (var i = 0; i < layout.length; i++) if (!CCTVSET[layout[i]]) return false;
    return true;
  }
  function sameLayout(a, b) {
    if (!a || !b || a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
    return true;
  }
  function applyMultiPage(i) {
    var t = T(); if (!t || view() !== 'multi') return false;
    i = Math.max(0, Math.min(2, i | 0));
    var pg = MPAGES[i], mm = t.mm;
    if (!mm) return false;
    MULTI.applying = true;
    try {
      mm.layout = pg.layout.slice();
      mm.n = pg.single ? 2 : pg.layout.length;   /* mmRender 최소 2 보정 → 1칸은 아래에서 data-n=1 */
      try { mm.audio = 0; } catch (e0) {}
      try { mm.wall = false; } catch (e1) {}
      try { mm.set = pg.key; } catch (e2) {}
      t.mmRender();
    } catch (e3) {}
    MULTI.applying = false;
    MULTI.page = i; MULTI.mode = true;
    decorateMulti();
    try { window.__rk817cMulti = { page: i, total: 3, key: pg.key, label: pg.label, layout: pg.layout.slice(), at: now() }; } catch (e4) {}
    return true;
  }
  function multiGo(dir) {
    if (!MULTI.mode) return false;
    var cur = MULTI.page < 0 ? 0 : MULTI.page;
    var nxt = Math.max(0, Math.min(2, cur + (dir === 'left' ? 1 : -1)));
    if (nxt === cur) return false;
    return applyMultiPage(nxt);
  }
  function decorateMulti() {
    var grid = id('mmGrid'); if (!grid) return;
    var page = MULTI.page < 0 ? 0 : MULTI.page;
    var pg = MPAGES[page];
    grid.classList.toggle('rk817c-single', !!pg.single);
    grid.classList.toggle('rk817c-page6', pg.key === 'cctv6');
    if (pg.single) { try { grid.setAttribute('data-n', '1'); } catch (e0) {} }

    var tiles = $$('.tr-mm-tile', grid);
    tiles.forEach(function (tile) {
      var kind = tile.getAttribute('data-kind');
      var csub = tile.getAttribute('data-csub');
      var b = tile.querySelector('.tr-mm-cap b');
      // CCTV 5 · CCTV 6 라벨
      if ((kind === 'hwcctv' || kind === 'rdcctv') && csub === '2') {
        var lb = kind === 'hwcctv' ? 'CCTV 5' : 'CCTV 6';
        if (b && b.textContent !== lb) b.textContent = lb;
        tile.setAttribute('data-rk817c-label', lb);
      }
      // 바로출동 지도 — [전국 관제] 유리 알약 버튼 + 레이더 파장
      if (kind === 'gonow') {
        var cap = tile.querySelector('.tr-mm-cap');
        if (cap && !cap.querySelector('#rk817cNationBtn')) {
          var nb = document.createElement('button');
          nb.type = 'button'; nb.id = 'rk817cNationBtn'; nb.className = 'rk817c-nation';
          nb.setAttribute('aria-label', '전국 관제 — 바로출동 지도 옆 버튼 · 전국 야간 관제 화면 열기');
          nb.innerHTML = '<span>전국 관제</span>';
          var bb = cap.querySelector('b');
          if (bb && bb.nextSibling) cap.insertBefore(nb, bb.nextSibling); else cap.appendChild(nb);
          nb.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); openNation(); });
        }
        var pin = tile.querySelector('.tr-mm-map .tr-mm-pin');
        if (pin && !pin.querySelector('.rk817c-radar')) {
          var rad = document.createElement('span'); rad.className = 'rk817c-radar'; rad.setAttribute('aria-hidden', 'true');
          rad.innerHTML = '<b></b><i></i><i></i>';
          pin.insertBefore(rad, pin.firstChild);
        }
      }
    });

    // ITS 지연 칩 정리
    fixItsChips();

    // 하단 안내 · + 분할 버튼 문구
    var nt = (page + 1) + '/3 · ' + pg.label + ' · 좌우로 넘기기 · 꾹 눌러 자리 바꾸기';
    var note = id('mmNote');
    if (note && note.textContent !== nt) note.textContent = nt;
    var stx = (page + 1) + '/3 · ' + pg.label + ' · 좌우로 넘기기';
    var sub = id('mmSub');
    if (sub && sub.textContent !== stx) sub.textContent = stx;
    var addB = id('mmAddPane');
    if (addB) {
      var addTx = page < 2 ? '6분할 CCTV ›' : '＋ 분할 (최대 6칸)';
      if (addB.textContent !== addTx) addB.textContent = addTx;
      var dis = page >= 2;
      if (addB.disabled !== dis) { addB.disabled = dis; addB.setAttribute('aria-disabled', dis ? 'true' : 'false'); }
    }
  }
  function openNation() {
    var t = T(); if (!t) return false;
    try { if (typeof t.openTalkBundle === 'function') { t.openTalkBundle('pub', ''); try { window.__rk817cNation = { at: now(), via: 'pub' }; } catch (e0) {} return true; } } catch (e1) {}
    try { if (typeof t.openPublicBoard === 'function') { t.openPublicBoard(false); try { window.__rk817cNation = { at: now(), via: 'board' }; } catch (e2) {} return true; } } catch (e3) {}
    try { if (typeof window.rkPublicOpen === 'function') { window.rkPublicOpen({}); return true; } } catch (e4) {}
    return false;
  }
  /* ITS 지연 칩 — 실제 영상 재생 중이면 즉시 숨김 · 썸네일 타일은 아래로 */
  function fixItsChips() {
    var grid = id('mmGrid'); if (!grid) return;
    $$('.rk816x-its-note', grid).forEach(function (chip) {
      var tile = chip.closest ? chip.closest('.tr-mm-tile') : null;
      if (!tile) return;
      var v = tile.querySelector('video.tr-mm-vid');
      var img = tile.querySelector('img.tr-mm-vid');
      var playing = false;
      try { playing = !!(v && v.videoWidth > 0 && v.readyState >= 2 && !v.paused && !v.ended); } catch (e0) {}
      if (!playing && img) { try { playing = !!(img.complete && img.naturalWidth > 0); } catch (e1) {} }
      if (playing) { chip.classList.add('rk817c-chip-hide'); chip.setAttribute('aria-hidden', 'true'); }
      else { chip.classList.remove('rk817c-chip-hide'); chip.removeAttribute('aria-hidden'); }
      try { window.__rk817cItsChip = window.__rk817cItsChip || {}; window.__rk817cItsChip[Number(tile.getAttribute('data-i'))] = { playing: playing, hidden: chip.classList.contains('rk817c-chip-hide') }; } catch (e2) {}
    });
  }
  function tickMulti() {
    var v = view();
    if (v !== 'multi') {
      if (MULTI.lastView === 'multi') { MULTI.mode = false; MULTI.page = -1; MULTI.lastView = ''; }
      return;
    }
    MULTI.lastView = 'multi';
    var t = T(); var mm = t && t.mm;
    if (!mm) return;
    var layout = mm.layout || [];
    if (!MULTI.mode) {
      if (isCctvSetLayout(layout)) {
        // 출동/CCTV 세트로 멀티 진입 → 좌측 기본 CCTV 4칸으로
        var startPage = 0;
        if (layout.length >= 6 || layout.indexOf('news') >= 0 || layout.indexOf('night') >= 0) startPage = 2;
        applyMultiPage(startPage);
      }
      return;
    }
    // 외부(mmRender 등)에서 레이아웃이 바뀐 경우 다시 맞춤
    var want = MPAGES[MULTI.page];
    if (want && !sameLayout(layout, want.layout)) {
      if (isCctvSetLayout(layout)) applyMultiPage(MULTI.page);
      else { MULTI.mode = false; MULTI.page = -1; }
      return;
    }
    decorateMulti();
  }
  /* 스와이프(캡처) — 멀티 3장 전환 + + 분할 버튼 */
  function installMultiHooks() {
    window.addEventListener('touchstart', function (e) {
      if (view() !== 'multi' || !MULTI.mode) return;
      if (!e.touches || e.touches.length !== 1) { MULTI.sw = null; return; }
      var tg = e.target; if (tg && tg.closest && tg.closest('input, textarea, select, .tr-mm-mini-fee')) { MULTI.sw = null; return; }
      if (!(tg && tg.closest && tg.closest('#mmGrid'))) { MULTI.sw = null; return; }
      MULTI.sw = { x: e.touches[0].clientX, y: e.touches[0].clientY, at: now() };
    }, true);
    window.addEventListener('touchend', function (e) {
      if (view() !== 'multi' || !MULTI.mode || !MULTI.sw) return;
      var st = MULTI.sw; MULTI.sw = null;
      var tt = e.changedTouches && e.changedTouches[0]; if (!tt) return;
      var dx = tt.clientX - st.x, dy = tt.clientY - st.y;
      if (Math.abs(dx) < 50 || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
      e.stopPropagation(); e.preventDefault();
      var moved = multiGo(dx < 0 ? 'left' : 'right');
      try { window.__rk817cSwipe = { dx: Math.round(dx), dy: Math.round(dy), moved: moved, page: MULTI.page, at: now() }; } catch (e2) {}
      try { window.__talkMultiSwipes = (window.__talkMultiSwipes || 0) + (moved ? 1 : 0); } catch (e3) {}
    }, true);
    window.addEventListener('click', function (e) {
      if (view() !== 'multi' || !MULTI.mode) return;
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#mmAddPane')) {
        e.preventDefault(); e.stopPropagation();
        if (MULTI.page < 2) applyMultiPage(2);
        else { try { T().showOverSixNotice('multi', 7); } catch (e0) {} }
        try { window.__rk817cAddPane = { page: MULTI.page, at: now() }; } catch (e1) {}
      }
    }, true);
  }

  /* ══════════════════════════════════════════════════════════════════════════════
     ⑤ 레키톡 바둑판 통화(3~5자) 가벼운 뼈대 — 오픈 준비 중
     ══════════════════════════════════════════════════════════════════════════════ */
  function ensureBoard() {
    var el = id('rk817cBoard'); if (el) return el;
    el = document.createElement('div');
    el.id = 'rk817cBoard'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '레키톡 바둑판 통화 — 3~5자 (오픈 준비 중)');
    var tiles = '';
    for (var i = 0; i < 6; i++) tiles += '<div class="rk817c-bd-tile"><b>' + (i + 1) + '</b><span>' + (i === 0 ? '내 자리' : '빈 자리') + '</span></div>';
    el.innerHTML = '<div class="rk817c-bd-card">'
      + '<div class="rk817c-bd-hd"><b>레키톡 바둑판 통화</b><em>오픈 준비 중</em><button type="button" id="rk817cBoardX" aria-label="바둑판 통화 닫기">✕</button></div>'
      + '<p class="rk817c-bd-sub">3~5명이 한 화면에 모여 통화하는 바둑판 방 — 지금은 틀만 준비되어 있어요. 기존 비밀방·홈·톡방은 그대로예요.</p>'
      + '<div class="rk817c-bd-grid">' + tiles + '</div>'
      + '<p class="rk817c-bd-note">· 3~5자 타일 · 말하는 사람 타일 강조 · 초대 링크 · 소리 한 칸만 — 다음 단계에서 연결합니다.</p>'
      + '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('#rk817cBoardX')) { e.preventDefault(); closeBoard(); }
    });
    return el;
  }
  function openBoard() { var el = ensureBoard(); el.hidden = false; try { window.__rk817cBoard = { open: true, at: now(), tiles: '3~5자' }; } catch (e0) {} return true; }
  function closeBoard() { var el = id('rk817cBoard'); if (el) el.hidden = true; try { window.__rk817cBoard = { open: false, at: now() }; } catch (e0) {} return true; }

  /* ══════════════════════════════════════════════════════════════════════════════
     틱 · 초기화
     ══════════════════════════════════════════════════════════════════════════════ */
  function tick() {
    try { tickDocsetView(); } catch (e0) {}
    try { tickSimpFee(); } catch (e1) {}
    try { tickMulti(); } catch (e2) {}
    try { tickDocCapture(); } catch (e3) {}
  }
  var ticking = false, sched = 0;
  function scheduleTick() { if (sched) return; sched = setTimeout(function () { sched = 0; tick(); }, 60); }
  function init() {
    installMultiHooks();
    try {
      if (window.MutationObserver) {
        var mo = new MutationObserver(function () { scheduleTick(); });
        mo.observe(document.body, { childList: true, subtree: true });
      }
    } catch (e0) {}
    tick();
    try { setInterval(tick, 180); } catch (e1) {}
    try { window.addEventListener('load', tick); } catch (e2) {}
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();

  window.__rk817c = {
    ver: V,
    openBiz: openBizSheet, closeBiz: closeBizSheet, saveBiz: saveBizFromForm,
    getBiz: getBiz, getVeh: getVeh, getDocs: getDocs, saveBiz2: saveBiz, saveVeh: saveVeh,
    applyBizToDocs: applyBizToDocs, applyVehToDocs: applyVehToDocs,
    openDocCapture: openDocCapture,
    parseBizText: parseBizText, parseVehText: parseVehText,
    openDocSetFull: function (kind) { return gotoDsKind(kind || 'consent'); },
    gotoDsKind: gotoDsKind, dsSaveNow: dsSaveNow, dsShareNow: dsShareNow, printA4Now: printA4Now,
    sfState: function () { return { surOpen: SF.surOpen, bodyOpen: SF.bodyOpen, sur: sfSelectedChips(), panels: { sur: !!(id('rk817cSurPanel') && !id('rk817cSurPanel').hidden), body: !!(id('rk817cBodyPanel') && !id('rk817cBodyPanel').hidden) }, hasSave: !!id('rk817cSfActs') }; },
    sfBodyChipTap: sfBodyChipTap, sfKmStep: sfKmStep,
    multiPage: function () { return MULTI.page; }, multiGo: multiGo, multiApply: applyMultiPage, openNation: openNation,
    openBoard: openBoard, closeBoard: closeBoard,
    mpages: MPAGES
  };
})();
