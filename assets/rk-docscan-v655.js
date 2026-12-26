/* ══════════════════════════════════════════════════════════════════════════
   v655 (사장님 지시) — 사진 한 장이면 그 문서 칸이 저절로 채워진다.
     · v674 — 이름을 [만능카메라]로 통일(스캔 창 제목: 만능카메라 — 사업자등록증·자동차등록증·손글씨·종이문서 자동입력).
       말·글로 "손글씨"라고 해도 여전히 열린다.
     · [만능카메라] 단추(카메라 용도 칩 · 문서 창 공통) → 사진 찍기/고르기
     · 레키 Worker /api/vision 으로 한국어 자필 손글씨를 「한 줄도 빠짐없이」 전사
     · 결과는 그 자리에서 고치고 [복사] · [표준요금표에 넣기] · [세금계산서에 넣기]
       · [내 차 등록에 넣기] · [명함에 넣기] 로 각 문서 칸에 바로 넣는다
     · 레키 말로도: "손글씨 옮겨줘" · "노트 사진 읽어줘" · "사진 찍어서 표준요금표에 등록해 줘"
   이모지 금지 — 그림문자 없이 SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkDocScan655) return;
  window.__rkDocScan655 = 1;

  var WORKER = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var PROMPT = '이 사진은 한국어 자필 손글씨(노트·메모·서류)다. 보이는 글자를 위에서 아래로, 왼쪽에서 오른쪽으로 '
    + '한 줄도 빠뜨리지 말고 그대로 옮겨 적어라. 줄바꿈은 실제 줄 그대로 살리고, 숫자·금액·차량번호·날짜·주소는 '
    + '한 글자도 바꾸지 말고 원문 그대로 적어라. 읽기 어려운 글자는 [못 읽음]으로 표시하라. '
    + '설명·요약·추측은 쓰지 말고 옮겨 적은 글자만 내놓아라.';
  var KIND_NAME = {
    note: '손글씨 옮겨 적기', calc: '표준요금표', tax: '세금계산서', car: '내 차 등록', card: '명함', consent: '구난동의서', doc: '만능 문서'
  };
  /* v815j — 자동인식 카메라(서류·글자·OCR 전용) 헤더 · 자동저장/복사 · 기타 사항 키 */
  var HDR_TITLE = '렉카연대 24시 · 자동인식 카메라';
  var HDR_SUB = '사업자 · 세금계산서 · 구난동의 · 견인요금표 · 내 차 · 명함';
  var LAST_KEY = 'rk_docscan_last_v1';
  var MEMO_KEY = 'rk_docscan_memo_v1';
  var S = {kind: 'note', busy: 0, text: '', img: '', struct: null};

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function toast(t) { try { if (typeof window.setToast === 'function') window.setToast(t); else if (typeof window.toast === 'function') window.toast(t); } catch (e) {} }

  /* ── 창 ─────────────────────────────────────────────────────────────── */
  function shell() {
    var d = $('rkd-scan');
    if (d) return d;
    d = document.createElement('div');
    d.className = 'rkd-sheet rkd-top';
    d.id = 'rkd-scan';
    d.hidden = true;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '렉카연대 24시 · 자동인식 카메라 — 사업자등록증·세금계산서·구난동의·견인요금표·내 차·명함 자동인식');
    d.innerHTML = '<div class="rkd-card">'
      + '<div class="rkd-hd"><b id="rkscan-ttl">' + HDR_TITLE + '</b>'
      + '<span id="rkscan-sub">' + HDR_SUB + '</span>'
      + '<button type="button" class="rkd-fs" id="rkscan-fs" aria-pressed="false" aria-label="전체화면 확대 — 한 번 누르면 100% 전체화면, 다시 누르면 원래 크기">⤢ 전체화면</button>'
      + '<button type="button" class="rkd-x" id="rkscan-x" aria-label="닫기">×</button></div>'
      + '<div class="rkd-body" id="rkscan-body">'
      + '<div class="rkscan-btns">'
      + '<button type="button" class="rkd-btn" id="rkscan-cam">사진 찍기</button>'
      + '<button type="button" class="rkd-btn ghost" id="rkscan-gal">갤러리에서 고르기</button>'
      + '</div>'
      + '<div class="rkscan-prev" id="rkscan-prev" hidden><img id="rkscan-img" alt="고른 사진"></div>'
      + '<p class="rkscan-state" id="rkscan-state">노트·서류를 반듯하게, 글자가 다 보이게 찍어 주세요.</p>'
      + '<textarea id="rkscan-tx" class="rkscan-tx" rows="8" placeholder="옮겨적은 글자가 필요한 문서에 자동저장됩니다"></textarea>'
      /* v793 — 사업자등록증·표를 «칸»으로 나눠 보여 주고 그대로 채운다(요약 1줄만 넣지 않는다) */
      + '<div id="rkscan-fields" class="rkscan-fields" hidden></div>'
      + '<div class="rkscan-row"><button type="button" class="rkd-btn teal" id="rkscan-copy">자동 저장 · 복사</button>'
      + '<button type="button" class="rkd-btn ghost" id="rkscan-again">다시 찍기</button></div>'
      + '<div class="rkscan-fill" id="rkscan-fill">'
      + '<div class="rkscan-fill-ttl">글자 인식·복사는 자동! 아래에서 적용할 곳을 눌러 주세요</div>'
      /* v814k — 문서 버튼 그리드
         v816j steering #152917 · #152935 · #152940 — ① 안내 문구 «적용할 위치를 선택해 주세요»
         ② «표준요금표·구난동의서» 2버튼 → 1버튼 «구난동의서·표준요금표»(data-fill="docset" · 기존 docset 3장 서류 세트로 연결)
         ③ «명함» → «연락처저장»(data-fill="card" 그대로)
         총 5버튼: 1행 2칸(구난동의서·표준요금표 | 세금계산서) + 2행 3칸(내 차 등록 · 연락처저장 · 사업자등록증) */
      + '<div class="rkscan-docgrid rkscan-docgrid-5" role="group" aria-label="이 글자를 적용할 위치 선택">'
      + '<button type="button" class="rkd-btn ghost rkd-btn-wide" data-fill="docset">구난동의서·표준요금표</button>'
      + '<button type="button" class="rkd-btn ghost" data-fill="tax">세금계산서</button>'
      + '<button type="button" class="rkd-btn ghost" data-fill="car">내 차 등록</button>'
      + '<button type="button" class="rkd-btn ghost" data-fill="card">연락처저장</button>'
      + '<button type="button" class="rkd-btn ghost" data-fill="biz">사업자등록증</button>'
      + '</div></div>'
      /* v815j — 기타 사항(직접 메모): 입력 즉시 localStorage 자동 저장 · 문서 전달 시 함께 붙어 넘어감 */
      + '<div class="rkscan-memo-wrap"><label class="rkscan-memo-lb" for="rkscan-memo">기타 사항(직접 메모)</label>'
      + '<textarea id="rkscan-memo" class="rkscan-memo" rows="2" maxlength="300" placeholder="필요한 메모·특이사항을 직접 적어 주세요" autocomplete="off"></textarea></div>'
      + '<input type="file" id="rkscan-file-cam" accept="image/*" capture="environment" style="display:none">'
      + '<input type="file" id="rkscan-file-gal" accept="image/*" style="display:none">'
      + '</div></div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (ev) { if (ev.target === d) close(); });
    $('rkscan-x').addEventListener('click', close);
    $('rkscan-cam').addEventListener('click', function () { var f = $('rkscan-file-cam'); try { f.value = ''; f.click(); } catch (e) {} });
    $('rkscan-gal').addEventListener('click', function () { var f = $('rkscan-file-gal'); try { f.value = ''; f.click(); } catch (e) {} });
    $('rkscan-file-cam').addEventListener('change', function () { onFile(this); });
    $('rkscan-file-gal').addEventListener('change', function () { onFile(this); });
    $('rkscan-again').addEventListener('click', function () { $('rkscan-cam').click(); });
    $('rkscan-copy').addEventListener('click', function () {
      var v = String($('rkscan-tx').value || '').trim();
      if (!v) { toast('옮겨 적은 글자가 없습니다'); return; }
      copyText(v);
      markSaved(true);
      saveDraft(v);
    });
    var txEl = $('rkscan-tx');
    if (txEl) txEl.addEventListener('input', function () { saveDraft(txEl.value); });
    var memoEl = $('rkscan-memo');
    if (memoEl) memoEl.addEventListener('input', function () {
      try { localStorage.setItem(MEMO_KEY, String(memoEl.value || '').slice(0, 300)); } catch (eM0) {}
      saveDraft(String(($('rkscan-tx') || {}).value || ''));
      try { window.__rkDocScanMemo = { text: String(memoEl.value || ''), at: Date.now() }; } catch (eM1) {}
    });
    d.querySelectorAll('[data-fill]').forEach(function (b) {
      b.addEventListener('click', function () { fillInto(b.getAttribute('data-fill')); });
    });
    return d;
  }

  /* ── v815j — 자동 저장 / 자동 복사 / 상태 표시 ──────────────────── */
  function memoNow() { var m = $('rkscan-memo'); return m ? String(m.value || '').trim() : ''; }
  function setMemo(v) { var m = $('rkscan-memo'); if (m) m.value = String(v == null ? '' : v).slice(0, 300); }
  function saveDraft(text) {
    var memo = memoNow();
    var rec = { text: String(text || ''), memo: memo, at: Date.now(), kind: S.kind };
    try { localStorage.setItem(LAST_KEY, JSON.stringify(rec)); } catch (eS0) {}
    try { localStorage.setItem(MEMO_KEY, memo); } catch (eS1) {}
    try {
      window.__rkDocScanAuto = { saved: true, at: rec.at, len: rec.text.length, memoLen: memo.length, copied: !!(window.__rkDocScanClipOk), text: rec.text.slice(0, 120), memo: memo };
    } catch (eS2) {}
    return rec;
  }
  function markSaved(on) {
    var b = $('rkscan-copy'); if (!b) return;
    b.classList.toggle('is-saved', !!on);
    b.setAttribute('data-saved', on ? '1' : '0');
    if (on) b.innerHTML = '<i class="rkscan-savedot" aria-hidden="true"></i>자동 저장됨 · 복사';
    else b.textContent = '자동 저장 · 복사';   /* v816i ④ — 빈 화면에도 [자동 저장 · 복사] 고정 */
  }
  function autoCopyAndSave(v) {
    saveDraft(v);
    markSaved(true);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(v).then(function () {
          try { window.__rkDocScanClipOk = true; if (window.__rkDocScanAuto) window.__rkDocScanAuto.copied = true; } catch (eC0) {}
          toast('자동 저장·복사됨 — [자동 저장됨 · 복사]로 다시 복사할 수 있어요');
        }, function () { legacyCopySilent(v); toast('자동 저장됨 — [자동 저장됨 · 복사]로 복사해 주세요'); });
      } else { legacyCopySilent(v); toast('자동 저장됨 — [자동 저장됨 · 복사]로 복사해 주세요'); }
    } catch (e0) { toast('자동 저장됨 — [자동 저장됨 · 복사]로 복사해 주세요'); }
  }
  function legacyCopySilent(v) {
    try {
      var ta = document.createElement('textarea');
      ta.value = v; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy');
      document.body.removeChild(ta);
      try { window.__rkDocScanClipOk = true; } catch (e1) {}
    } catch (e) {}
  }
  function restoreDraft() {
    setMemo('');
    try { setMemo(localStorage.getItem(MEMO_KEY) || ''); } catch (eR0) {}
    try {
      var j = JSON.parse(localStorage.getItem(LAST_KEY) || 'null');
      var txEl = $('rkscan-tx');
      if (j && j.text) {
        S.text = String(j.text); if (txEl) txEl.value = S.text;
        if (j.memo && !memoNow()) setMemo(j.memo);
        markSaved(true);
        state('자동 저장된 스캔 글자를 불러왔어요 — 고치거나 문서에 넣어 보세요.');
        try { window.__rkDocScanAuto = { saved: true, restored: true, at: j.at || 0, len: S.text.length, memoLen: memoNow().length, copied: false }; } catch (eR1) {}
      } else { S.text = ''; if (txEl) txEl.value = ''; markSaved(false); }
    } catch (eR2) { markSaved(false); }
  }

  function copyText(v) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(v).then(function () { toast('복사했습니다 — 홈택스·문서에 붙여 넣으세요'); },
          function () { legacyCopy(v); });
      } else legacyCopy(v);
    } catch (e) { legacyCopy(v); }
  }
  function legacyCopy(v) {
    try {
      var ta = document.createElement('textarea');
      ta.value = v; ta.style.position = 'fixed'; ta.style.left = '-9999px';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy');
      document.body.removeChild(ta); toast('복사했습니다');
    } catch (e) { toast('길게 눌러 복사해 주세요'); }
  }

  function open(kind) {
    S.kind = KIND_NAME[kind] ? kind : 'note';
    var d = shell();
    d.hidden = false;
    try { document.body.classList.add('rkd-open'); } catch (e) {}
    /* v815j — 자동인식 카메라(서류·글자·OCR 전용) 헤더 */
    var ttl = $('rkscan-ttl'); if (ttl) ttl.textContent = HDR_TITLE;
    var sub = $('rkscan-sub'); if (sub) sub.textContent = HDR_SUB;
    var bd = $('rkscan-body'); if (bd) bd.scrollTop = 0;
    state('[' + KIND_NAME[S.kind] + ']에 넣을 사진을 찍거나 골라 주세요 — 사업자등록증·세금계산서·구난동의·견인요금표·내 차·명함 모두 됩니다.');
    restoreDraft();
    return true;
  }
  function close() {
    var d = $('rkd-scan');
    if (d) d.hidden = true;
    try {
      if (!document.querySelector('.rkd-sheet:not([hidden])')) document.body.classList.remove('rkd-open');
    } catch (e) {}
  }
  function state(t) { var el = $('rkscan-state'); if (el) el.textContent = t; }

  /* v824 (#165550·#165559) — 문서·명함 테두리 맞춤(문서 펴기) 연결:
     · 사진을 고르면(S.img 저장 직후) window.__rk816z.autoFlatten(S.img) 로 4모서리 자동 감지·원근 보정
       → 보정본이 나오면 그 이미지로 미리보기·글자 인식을 바로 이어간다
     · 감지 실패(weak)이면 docScanStart(S.img, {target:'album'}) 4꼭짓점 오버레이를 자동으로 띄워 손으로 맞출 수 있게 한다 */
  function docScanFlattenThenRead(orig) {
    var zf = null; try { zf = window.__rk816z || null; } catch (e0) {}
    if (!zf || typeof zf.autoFlatten !== 'function') { read(); return; }
    S.flatBusy = true;
    var done = function (fr) {
      S.flatBusy = false;
      try { window.__rkDocScanFlat = { ok: !!(fr && fr.ok), why: (fr && fr.why) || '', at: Date.now(), det: (fr && fr.det) || null }; } catch (e1) {}
      if (fr && fr.ok && fr.url) {
        S.docOrig = S.docOrig || orig || S.img;
        S.img = fr.url;
        var pv = $('rkscan-prev'); if (pv) { pv.hidden = false; var im = $('rkscan-img'); if (im) im.src = S.img; }
        toast('문서 테두리를 자동으로 반듯하게 폈어요 — 4모서리 보정됨');
        read();
        return;
      }
      var why = (fr && fr.why) || 'none';
      if (why === 'weak') {
        toast('문서 테두리가 넘어가요 — 4꼭짓점을 직접 끌어 맞춰 주세요');
        try { if (typeof zf.docScan === 'function') zf.docScan(S.img, { target: 'album' }); } catch (e2) {}
      } else {
        toast('문서 테두리를 자동으로 맞추지 못했어요 — [문서 펴기]에서 직접 맞출 수 있어요');
      }
      read();
    };
    try {
      zf.autoFlatten(S.img).then(function (fr) { done(fr); }, function () { done(null); });
    } catch (e3) { S.flatBusy = false; read(); }
  }
  /* v824 — [문서 펴기] 오버레이에서 [반듯하게 저장]을 누르면(rk-v816z applyDoc) 이 문서스캔 사진에도 보정본을 반영 */
  window.__rkDocScanFlatApplied = function (url) {
    try {
      if (!url) return false;
      S.docOrig = S.docOrig || S.img;
      S.img = url;
      var pv = $('rkscan-prev'); if (pv) { pv.hidden = false; var im = $('rkscan-img'); if (im) im.src = S.img; }
      try { window.__rkDocScanFlat = { ok: true, why: 'manual', at: Date.now() }; } catch (e0) {}
      read();
      return true;
    } catch (e1) { return false; }
  };
  function onFile(inp) {
    var f = inp && inp.files && inp.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      S.img = String(rd.result || '');
      S.docOrig = '';
      var pv = $('rkscan-prev'); if (pv) { pv.hidden = false; $('rkscan-img').src = S.img; }
      docScanFlattenThenRead(S.img);
    };
    rd.readAsDataURL(f);
  }

  function read() {
    if (!S.img || S.busy) return;
    S.busy = 1;
    state('레키가 글자를 읽고 있습니다… (한 줄도 빠뜨리지 않고 옮겨 적는 중)');
    fetch(WORKER + '/api/vision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: S.img, mode: 'handwrite', prompt: PROMPT })
    }).then(function (r) { return r.json(); }).then(function (j) {
      S.busy = 0;
      var res = (j && j.result) || null;
      var tx = '';
      if (typeof res === 'string') tx = res;
      else if (res) tx = res.handwriting || res.text || res.originalText || res.summary || '';
      if (!j || !j.ok || !tx) {
        state('글자를 읽지 못했습니다 — 밝은 곳에서 반듯하게 다시 찍어 주세요.');
        return;
      }
      S.text = tx;
      $('rkscan-tx').value = tx;
      state('옮겨 적었습니다 — 틀린 글자는 그 자리에서 고치세요.');
      /* v815j — 스캔 결과 추출 즉시 자동 복사 + 로컬 임시저장(localStorage) + 버튼 «자동 저장됨 · 전체 복사» */
      autoCopyAndSave(tx);
      try { if (window.rkVsSub) window.rkVsSub('[ai] 손글씨를 옮겨 적었습니다. 필요한 문서에 넣어 드릴까요?'); } catch (e) {}
      structured(tx);
    })['catch'](function () {
      S.busy = 0;
      state('인터넷에 연결하지 못했습니다 — 연결을 확인하고 다시 찍어 주세요.');
    });
  }

  /* ── v793 — 2차 구조화: 사업자등록증이면 상호·번호·대표자·주소·업태·종목,
     손글씨·견적서 표면 열/행 원문을 그대로 받아 칸으로 보여 준다. ── */
  var BIZ_WORD = /사업자\s*등록증|사업자\s*등록\s*번호|법인명|업\s*태|종\s*목/;
  var CAR_WORD = /자동차\s*등록\s*증|자동차\s*등록\s*번호|차대\s*번호/;
  function isCarReg(tx) { return CAR_WORD.test(String(tx || '')) && !BIZ_WORD.test(String(tx || '')); }
  function structured(tx) {
    var kind = BIZ_WORD.test(String(tx || '')) ? 'biz' : (isCarReg(tx) ? 'car' : 'table');
    var api = (typeof window.rkCamOcrAsk === 'function') ? window.rkCamOcrAsk : null;
    if (!api) { S.struct = null; paintFields(); return; }
    api(S.img, kind).then(function (j) {
      if (!j || typeof j !== 'object') { S.struct = null; paintFields(); return; }
      var o = { kind: kind };
      if (kind === 'biz' && isCarReg(raw)) {
        state('이건 자동차등록증으로 보여요 — 현장 피견인차인가요, 내 차인가요? 위 버튼으로 골라 주세요.');
        toast('자동차등록증이에요 — 피견인차인지 내 차인지 골라 주세요');
        if (!S.struct || S.struct.kind !== 'car') { S.struct = { kind: 'car', plate: (raw.match(/(\d{2,3}\s?[가-힣]\s?\d{4})/) || [''])[0].replace(/\s+/g, ''), owner: '', model: '', phone: '' }; paintFields(); }
        return;
      }
      if (kind === 'biz') {
        o.businessName = String(j.businessName || '').trim();
        o.bizNo = String(j.bizNo || '').replace(/\s+/g, '');
        o.repName = String(j.repName || '').trim();
        o.address = String(j.address || '').trim();
        o.bizType = String(j.bizType || '').trim();
        o.bizItem = String(j.bizItem || '').trim();
        o.phone = String(j.phone || '').trim();
        o.email = String(j.email || '').trim();
      } else if (kind === 'car') {
        o.plate = String(j.plate || '').replace(/\s+/g, '');
        o.owner = String(j.owner || '').trim();
        o.model = String(j.model || '').trim();
        o.phone = String(j.phone || '').trim();
      } else {
        o.cols = Array.isArray(j.cols) ? j.cols.map(String).slice(0, 10) : [];
        o.rows = Array.isArray(j.rows) ? j.rows.slice(0, 30).map(function (r) {
          return Array.isArray(r) ? r.map(String) : String(r).split(/\s*[|\t]\s*/);
        }) : [];
        o.rawText = String(j.rawText || '').trim();
        if (o.rawText) $('rkscan-tx').value = o.rawText;
      }
      S.struct = o;
      paintFields();
    })['catch'](function () { S.struct = null; paintFields(); });
  }
  function paintFields() {
    var box = $('rkscan-fields');
    if (!box) return;
    var o = S.struct;
    if (!o) { box.hidden = true; box.innerHTML = ''; return; }
    var h = '';
    if (o.kind === 'biz') {
      var lab = [['businessName', '상호'], ['bizNo', '사업자번호'], ['repName', '대표자'], ['address', '주소'], ['bizType', '업태'], ['bizItem', '종목']];
      var any = false;
      h += '<div class="rksf-ttl">사업자등록증 — 칸별로 읽었습니다</div><div class="rksf-grid">';
      lab.forEach(function (p) {
        var v = o[p[0]] || '';
        if (v) any = true;
        h += '<div class="rksf-cell"><b>' + esc(p[1]) + '</b><input data-rksf="' + p[0] + '" type="text" value="' + esc(v) + '" placeholder="못 읽음"></div>';
      });
      h += '</div>';
      if (!any) h += '<p class="rksf-hint">사진에서 사업자 정보를 찾지 못했습니다 — 글자가 잘 보이게 다시 찍어 주세요.</p>';
    } else if (o.kind === 'car') {
      h += '<div class="rksf-ttl">자동차등록증 — 차량번호 ' + esc(o.plate || '못 읽음') + (o.model ? ' · ' + esc(o.model) : '') + (o.owner ? ' · ' + esc(o.owner) : '') + '</div>';
      if (S.kind === 'calc' || S.kind === 'consent' || S.kind === 'docset') {
        h += '<p class="rksf-hint">현장 서류라 피견인차 정보로 넣습니다 — 아래 [구난동의서·표준요금표]를 눌러 주세요. 공급자 칸은 바뀌지 않아요.</p>';
      } else if (S.kind === 'car') {
        h += '<p class="rksf-hint">내 차 등록이라 가입 정보로 넣습니다 — 아래 [내 차 등록]을 눌러 주세요.</p>';
      } else {
        h += '<p class="rksf-hint">레키가 물어봐요 — 이 차량등록증은 현장 피견인차인가요, 내 차인가요?</p>'
          + '<div class="rkscan-row"><button type="button" class="rkd-btn teal" data-carctx="towed">피견인차예요</button>'
          + '<button type="button" class="rkd-btn ghost" data-carctx="mycar">내 차예요</button></div>';
      }
    } else {
      var rows = o.rows || [], cols = o.cols || [];
      h += '<div class="rksf-ttl">표 — 원문 그대로 ' + rows.length + '행</div>';
      if (rows.length) {
        h += '<div class="rksf-tbl"><table><thead><tr>';
        var head = cols.length ? cols : rows[0];
        head.forEach(function (c) { h += '<th>' + esc(c) + '</th>'; });
        h += '</tr></thead><tbody>';
        rows.slice(cols.length ? 0 : 1).forEach(function (r) {
          h += '<tr>';
          for (var i = 0; i < head.length; i++) h += '<td>' + esc(r[i] == null ? '' : r[i]) + '</td>';
          h += '</tr>';
        });
        h += '</tbody></table></div>';
      } else {
        h += '<p class="rksf-hint">표를 행·열로 나누지 못했습니다 — 아래 글자를 그대로 문서에 넣습니다.</p>';
      }
    }
    box.innerHTML = h;
    box.hidden = false;
    box.querySelectorAll('[data-carctx]').forEach(function (b) {
      b.addEventListener('click', function () { fillInto(b.getAttribute('data-carctx') === 'towed' ? 'docset' : 'car'); });
    });
    box.querySelectorAll('input[data-rksf]').forEach(function (inp) {
      inp.addEventListener('input', function () {
        if (S.struct) S.struct[inp.getAttribute('data-rksf')] = String(inp.value || '').trim();
      });
    });
    return true;
  }
  function bizNow() {
    var o = S.struct || {};
    return {
      name: o.businessName || '', no: o.bizNo || '', ceo: o.repName || '',
      addr: o.address || '', type: o.bizType || '', item: o.bizItem || '',
      tel: o.phone || '', email: o.email || ''
    };
  }

  /* ── 문서 칸에 넣기 ─────────────────────────────────────────────────── */
  function lines() {
    return String(($('rkscan-tx') || {}).value || '').replace(/\r/g, '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
  }
  function findNum(res, key) {
    for (var i = 0; i < lines().length; i++) {
      var m = lines()[i].match(res);
      if (m) return m[1];
    }
    return '';
  }
  /* ── v815j — 기타 사항(직접 메모)을 본문에 붙임 ───────────────────── */
  function withMemo(raw) {
    var m = memoNow();
    return String(raw || '') + (m ? ((raw ? '\n' : '') + '[기타 사항] ' + m) : '');
  }
  /* ── v815j — talk.html 에 세금계산서/명함 패널이 없을 때 자체 문서 패널을 연다 ── */
  function vcardEscape(v) { return String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\r?\n/g, '\\n'); }
  function vcardBuild(fields, memo) {
    var g = function (nm) { for (var i = 0; i < fields.length; i++) if (fields[i][0] === nm) return String(fields[i][1] || '').trim(); return ''; };
    var fn = g('이름') || '이름없음', org = g('회사·상호'), title = g('직책'), tel = g('전화'), mail = g('이메일'), addr = g('주소');
    var L = ['BEGIN:VCARD', 'VERSION:3.0', 'N;CHARSET=UTF-8:' + vcardEscape(fn) + ';;;;', 'FN;CHARSET=UTF-8:' + vcardEscape(fn)];
    if (org) L.push('ORG;CHARSET=UTF-8:' + vcardEscape(org));
    if (title) L.push('TITLE;CHARSET=UTF-8:' + vcardEscape(title));
    if (tel) L.push('TEL;TYPE=CELL:' + teleClean(tel));
    if (mail) L.push('EMAIL;TYPE=WORK:' + mail);
    if (addr) L.push('ADR;TYPE=WORK;CHARSET=UTF-8:;;' + vcardEscape(addr) + ';;;;');
    if (memo) L.push('NOTE;CHARSET=UTF-8:' + vcardEscape(memo));
    L.push('END:VCARD');
    return L.join('\r\n') + '\r\n';
  }
  function teleClean(t) { return String(t || '').replace(/[^0-9+\-]/g, ''); }
  function vcardDownload(fields, memo) {
    try {
      var fn = '명함';
      for (var i = 0; i < fields.length; i++) if (fields[i][0] === '이름' && fields[i][1]) { fn = String(fields[i][1]).trim().replace(/[\\/:*?"<>|]/g, '') || '명함'; break; }
      var txt = vcardBuild(fields, memo);
      var blob = new Blob([txt], { type: 'text/vcard;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a'); a.href = url; a.download = fn + '.vcf'; a.style.display = 'none';
      document.body.appendChild(a); a.click();
      setTimeout(function () { try { a.parentNode.removeChild(a); URL.revokeObjectURL(url); } catch (e0) {} }, 1200);
      try { window.__rkCardVcf = { name: fn, len: txt.length, hasOrg: /ORG/.test(txt), hasTitle: /TITLE/.test(txt), hasTel: /TEL/.test(txt), hasMail: /EMAIL/.test(txt), hasAddr: /ADR/.test(txt), at: Date.now() }; } catch (e1) {}
      toast('앱 내 연락처에 저장하고 연락처 파일(.vcf)을 내려받았어요 — 파일을 열면 폰 연락처에 저장됩니다');
      return txt;
    } catch (e2) { toast('연락처 파일을 만들지 못했어요'); return ''; }
  }

  /* v848 보강 — 명함 이름·회사·직책·전화 추출 개선 + 앱 내 연락처 자동 저장 */
  var CARD_TITLE_RE = /(대표이사|대표|사장|부사장|전무|상무|이사|본부장|부장|차장|과장|대리|주임|사원|팀장|실장|점장|소장|원장|기사|상담원|매니저|회장|총괄)/;
  var CARD_COMPANY_RE = /(주식회사|\(주\)|렉카|정비|공업사|물류|센터|상사|기업|서비스|모터스|타이어|카센타|카센터|자동차|운수|화물|견인|구난|보험|은행|병원|약국|식당|카페|마트|상회|공장|산업|테크|시스템|솔루션|네트웍|네트워크)/;
  function cardParse(txt) {
    var raw = String(txt || '');
    var ls = raw.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    var tel = (raw.match(/(01[016789][-\s]?\d{3,4}[-\s]?\d{4})/) || raw.match(/(0\d{1,2}[-\s]\d{3,4}[-\s]\d{4})/) || [''])[0].replace(/\s/g, '');
    var mail = (raw.match(/([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/) || [''])[0];
    var name = '', company = '', title = '', addr = '';
    ls.forEach(function (ln) {
      var clean = ln.replace(/^(이름|성명|회사|상호|직책|전화|휴대폰|이메일|주소)\s*[:：]\s*/, '');
      var tm = clean.match(CARD_TITLE_RE);
      if (tm && !title) title = tm[1];
      if (!addr && /(특별시|광역시|특별자치|도\s|시\s|군\s|구\s|로\s?\d|길\s?\d|동\s?\d)/.test(clean) && clean.length >= 8 && !/@/.test(clean)) addr = clean;
      if (!company && CARD_COMPANY_RE.test(clean) && !/\d{3,}/.test(clean.replace(/\(주\)/g, ''))) company = clean.replace(CARD_TITLE_RE, '').trim().slice(0, 40);
      if (!name) {
        var nm = clean.match(/^([가-힣]{2,4})(?:\s|$)/) || clean.match(/([가-힣]{2,4})\s+(?:대표|사장|이사|부장|과장|대리|팀장|실장|점장|기사)/);
        if (nm && !CARD_COMPANY_RE.test(nm[1]) && !CARD_TITLE_RE.test(nm[1]) && !/(전화|주소|이메일|홈페이지)/.test(nm[1])) name = nm[1];
      }
    });
    if (company && name && company.indexOf(name) >= 0) company = company.replace(name, '').trim();
    return { name: name, company: company, title: title, tel: tel, email: mail, addr: addr };
  }
  function cardSaveAppContact(f) {
    /* 앱 내 연락처(rk-my-contacts-v1 · 이름→전화)와 명함 상세(rk-card-contacts-v1)에 함께 저장 */
    var name = String((f && f.name) || '').trim(), tel = String((f && f.tel) || '').replace(/[^0-9]/g, '');
    if (!name || tel.length < 8) return false;
    try {
      var o = JSON.parse(localStorage.getItem('rk-my-contacts-v1') || '{}');
      if (!o || typeof o !== 'object' || Array.isArray(o)) o = {};
      o[name.replace(/\s+/g, '')] = tel;
      localStorage.setItem('rk-my-contacts-v1', JSON.stringify(o));
      var arr = JSON.parse(localStorage.getItem('rk-card-contacts-v1') || '[]');
      if (!Array.isArray(arr)) arr = [];
      arr = arr.filter(function (x) { return !(x && x.name === name && String(x.tel || '').replace(/[^0-9]/g, '') === tel); });
      arr.unshift({ name: name, company: f.company || '', title: f.title || '', tel: f.tel || tel, email: f.email || '', addr: f.addr || '', at: Date.now() });
      localStorage.setItem('rk-card-contacts-v1', JSON.stringify(arr.slice(0, 200)));
      try { window.__rkCardAppSaved = { name: name, tel: tel, company: f.company || '', at: Date.now() }; } catch (e0) {}
      return true;
    } catch (e1) { return false; }
  }
  window.rkCardParse = cardParse;
  window.rkCardSaveAppContact = cardSaveAppContact;

  function showDocSheet(kind, raw, memo, pf) {
    close();
    var p = document.getElementById('rkd-docpanel');
    if (!p) {
      p = document.createElement('div');
      p.id = 'rkd-docpanel'; p.className = 'rkd-docpanel';
      p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true');
      document.body.appendChild(p);
    }
    var txt = String(raw || '');
    var tel = (txt.match(/(01[016789]-?\d{3,4}-?\d{4})/) || txt.match(/(0\d{1,2}-\d{3,4}-\d{4})/) || [''])[0];
    var mail = (txt.match(/([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/) || [''])[0];
    var plate = (txt.match(/(\d{2,3}\s?[가-힣]\s?\d{4})/) || [''])[0].replace(/\s+/g, '');
    var amt = (txt.match(/([0-9][0-9,]{2,})\s*원/) || ['', ''])[1].replace(/[^0-9]/g, '');
    var lines0 = txt.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean);
    var first = lines0[0] || '';
    var isTax = kind === 'tax';
    var title = isTax ? '세금계산서' : '명함';
    pf = pf || null;
    var flds = isTax
      ? [['상호', first.slice(0, 30)], ['사업자등록번호', (txt.match(/(\d{3}-?\d{2}-?\d{5})/) || [''])[0]], ['대표자', lines0[1] || ''], ['품목', first.slice(0, 30)], ['공급가액(원)', amt], ['이메일', mail], ['연락처', tel]]
      : (function () { var cp = cardParse(txt); return [['이름', (pf && pf.name) || cp.name], ['회사·상호', (pf && pf.company) || cp.company], ['직책', (pf && pf.title) || cp.title], ['전화', (pf && pf.tel) || cp.tel || tel], ['이메일', (pf && pf.email) || cp.email || mail], ['주소', (pf && pf.addr) || cp.addr]]; })();
    var fh = '';
    flds.forEach(function (f, i) {
      fh += '<label class="rkd-dp-f"><b>' + esc(f[0]) + '</b><input id="rkd-dp-f' + i + '" type="text" value="' + esc(f[1]) + '" placeholder="' + esc(f[0]) + '"></label>';
    });
    p.setAttribute('data-kind', kind);
    p.innerHTML = '<div class="rkd-dp-card">'
      + '<div class="rkd-dp-hd"><b>렉카연대 24시 · ' + title + '</b><button type="button" class="rkd-dp-x" id="rkd-dp-x" aria-label="닫기">✕</button></div>'
      + '<div class="rkd-dp-body">'
      + (isTax ? '<button type="button" class="rkd-dp-paste" id="rkd-dp-paste">전체 붙여넣기 → 자동 채우기</button>' : '')
      + '<div class="rkd-dp-grid">' + fh + '</div>'
      + '<label class="rkd-dp-f rkd-dp-memo"><b>기타 사항(직접 메모)</b><textarea id="rkd-dp-memo" rows="2" maxlength="300" placeholder="필요한 메모·특이사항을 직접 적어 주세요"></textarea></label>'
      + '<div class="rkd-dp-scan">' + esc(txt ? txt.slice(0, 300) : '아직 스캔한 글자가 없어요 — 사진을 찍으면 여기에 채워져요' + (plate ? ' · 차량번호 ' + plate : '')) + '</div></div>'
      + (isTax ? '' : '<p class="rkd-dp-note">먼저 앱 내 연락처에 저장하고, 폰 연락처에도 넣으려면 연락처 파일(.vcf)을 내려받아 열어 주세요.</p>')
      + '<div class="rkd-dp-ft">' + (isTax ? '' : '<button type="button" class="rkd-dp-btn vcf" id="rkd-dp-appsave">앱 내 연락처에 저장</button><button type="button" class="rkd-dp-btn vcf" id="rkd-dp-vcf">폰 연락처에 넣기 (.vcf)</button>') + '<button type="button" class="rkd-dp-btn" id="rkd-dp-copy">내용 복사</button><button type="button" class="rkd-dp-btn" id="rkd-dp-close">닫기</button></div>'
      + '</div>';
    p.hidden = false;
    try { document.getElementById('rkd-dp-memo').value = String(memo || ''); } catch (eM0) {}
    var memoEl = document.getElementById('rkd-dp-memo');
    if (memoEl) memoEl.addEventListener('input', function () {
      try { localStorage.setItem(MEMO_KEY, String(memoEl.value || '').slice(0, 300)); } catch (eM1) {}
    });
    document.getElementById('rkd-dp-x').onclick = function () { p.hidden = true; };
    document.getElementById('rkd-dp-close').onclick = function () { p.hidden = true; };
    var readCardFields = function () {
      var m = {};
      Array.prototype.forEach.call(p.querySelectorAll('.rkd-dp-f'), function (lb) {
        var inp = lb.querySelector('input'); var b = lb.querySelector('b');
        if (b && inp) m[b.textContent] = inp.value;
      });
      return { name: m['이름'] || '', company: m['회사·상호'] || '', title: m['직책'] || '', tel: m['전화'] || '', email: m['이메일'] || '', addr: m['주소'] || '' };
    };
    var appSaveBtn = document.getElementById('rkd-dp-appsave');
    if (appSaveBtn) appSaveBtn.onclick = function () {
      var cf = readCardFields();
      if (cardSaveAppContact(cf)) toast('앱 내 연락처에 저장했어요 — 이름으로 전화할 수 있어요');
      else toast('이름과 전화번호를 확인해 주세요');
    };
    var vcfBtn = document.getElementById('rkd-dp-vcf');
    if (vcfBtn) vcfBtn.onclick = function () {
      cardSaveAppContact(readCardFields());
      var vals = [];
      Array.prototype.forEach.call(p.querySelectorAll('.rkd-dp-f'), function (lb) {
        var inp = lb.querySelector('input'); var b = lb.querySelector('b');
        vals.push([b ? b.textContent : '', inp ? inp.value : '']);
      });
      var mv = document.getElementById('rkd-dp-memo');
      vcardDownload(vals, mv ? mv.value : '');
    };
    /* v816b ④ — 세금계산서: 클립보드에 복사해 둔 글자 «전체 붙여넣기 → 자동 채우기» */
    var dpPaste = document.getElementById('rkd-dp-paste');
    if (dpPaste) dpPaste.onclick = function () {
      var applyPaste = function (txt) {
        txt = String(txt || '').replace(/\r/g, '').trim();
        if (!txt) { toast('붙여넣을 글자가 없어요 — 먼저 글자를 복사해 주세요'); return; }
        var L2 = txt.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
        var grab = function (re) { var m = txt.match(re); return m ? (m[1] || m[0]) : ''; };
        var first = L2[0] || '';
        var vals2 = [
          (grab(/(?:상호|상\s*호|사업자명|업체명)\s*[:：]?\s*([^\n|]{1,30})/) || first).replace(/^[\s:：-]+/, '').trim().slice(0, 30),
          (grab(/(\d{3}-?\d{2}-?\d{5})/) || '').trim(),
          (grab(/(?:대표자?|대\s*표)\s*[:：]?\s*([^\n|]{1,20})/) || (L2[1] || '')).replace(/^[\s:：-]+/, '').trim().slice(0, 20),
          (grab(/(?:품목|품\s*명|내\s*역|항\s*목)\s*[:：]?\s*([^\n|]{1,30})/) || first).trim().slice(0, 30),
          (grab(/(?:공급가액|공급가|합계금액|합\s*계)\D{0,6}([0-9][0-9,]{2,})/) || '').replace(/[^0-9]/g, ''),
          (grab(/([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/) || '').trim(),
          (grab(/(01[016789]-?\d{3,4}-?\d{4}|0\d{1,2}-?\d{3,4}-?\d{4})/) || '').trim()
        ];
        for (var k = 0; k < 7; k++) {
          var inp = document.getElementById('rkd-dp-f' + k);
          if (inp) inp.value = vals2[k] || inp.value || '';
        }
        var scEl = p.querySelector('.rkd-dp-scan'); if (scEl) scEl.textContent = txt.slice(0, 300);
        try { window.__rkDocScanPaste = { kind: kind, len: txt.length, vals: vals2, at: Date.now() }; } catch (eP2) {}
        toast('붙여넣은 글자로 칸을 자동으로 채웠어요');
      };
      try {
        if (navigator.clipboard && navigator.clipboard.readText) {
          navigator.clipboard.readText().then(applyPaste, function () { toast('클립보드를 읽지 못했어요 — 아래 칸에 직접 붙여넣어 주세요'); });
        } else toast('클립보드를 읽지 못했어요 — 아래 칸에 직접 붙여넣어 주세요');
      } catch (eP1) { toast('클립보드를 읽지 못했어요 — 아래 칸에 직접 붙여넣어 주세요'); }
    };
    document.getElementById('rkd-dp-copy').onclick = function () {
      var vals = [title];
      Array.prototype.forEach.call(p.querySelectorAll('.rkd-dp-f input'), function (inp) {
        var lb = inp.parentNode ? inp.parentNode.querySelector('b') : null;
        if (inp.value) vals.push((lb ? lb.textContent + ': ' : '') + inp.value);
      });
      var mv = document.getElementById('rkd-dp-memo');
      if (mv && mv.value) vals.push('기타 사항: ' + mv.value);
      copyText(vals.join('\n'));
    };
    try {
      window.__rkDocScanOpened = { kind: kind, target: 'docpanel-' + kind, hasText: !!txt, memo: memo || '', fields: flds, at: Date.now() };
      window.__rkDocPanel = { kind: kind, hasText: !!txt, memo: memo || '', fields: flds, visible: true };
    } catch (eP0) {}
    toast(isTax ? (txt ? '세금계산서 패널을 열었어요 — 스캔 글자를 채워 뒀어요' : '세금계산서 패널을 열었어요 — 사진을 찍으면 칸이 저절로 채워져요')
      : (txt ? '명함 저장 패널을 열었어요 — 이름·전화를 확인하세요' : '명함 저장 패널을 열었어요 — 사진을 찍으면 이름·전화가 저절로 채워져요'));
    return true;
  }

  function fillInto(kind) {
    var L = lines();
    var hasText = L.length > 0;
    var raw = L.join('\n');
    var memo = memoNow();
    var all = withMemo(raw);
    try { window.__rkDocScanLastFill = { kind: kind, hasText: hasText, memo: memo, at: Date.now() }; } catch (eLF) {}
    /* v815j ⑥ — 빈 상태(글자 없음)에서도 반드시 해당 문서/패널이 열린다(예전엔 빈 글이면 return 해 '터치 안 됨'으로 보였다) */
    try {
      if (kind === 'biz') {
        /* 사업자등록증 → 내 차 정보 → 견인 업체(suOcrExtract 파싱) 직통 */
        close();
        try {
          if (typeof window.rkSignupFillFromText === 'function') {
            var okB = window.rkSignupFillFromText(all, memo);
            if (okB) {
              /* v816d — 같은 사업자등록증으로 물류·법인 탭에도 나뉘어 채워 둔다(탭을 열면 미리 채워진 값이 그대로) */
              try { if (typeof window.rkFleetFillFromText === 'function') window.rkFleetFillFromText(all, memo, { queue: true }); } catch (eFl0) {}
              try { window.__rkDocScanOpened = { kind: 'biz', target: 'signup-shop', fleetQueued: !!(window.__talkSignupPrefill && window.__talkSignupPrefill.fleet), hasText: hasText, memo: memo, at: Date.now() }; } catch (eB9) {}
              return;
            }
          }
        } catch (eB0) {}
        toast(hasText ? '사업자등록증 내용을 견인 업체 칸으로 옮기지 못했어요 — [내 차 정보]에서 직접 입력해 주세요' : '견인 업체(사업자등록증) 화면을 여는 중 문제가 있었어요');
        return;
      }
      if (kind === 'docset') {
        /* v816j steering #152940 — «구난동의서·표준요금표» 1버튼: 기존 3장 서류 세트(docset)로 연결
           · 동의서 페이지 먼저 · rkDocFillText 가 공용 ds 상태(차량번호·차종·비고)에 스캔 글자를 넣는다 */
        close();
        var didDs = false;
        try { if (typeof window.rkDocFillText === 'function') didDs = !!window.rkDocFillText('consent', raw, memo); } catch (eDs0) {}
        if (!didDs) { try { if (window.__talk && typeof window.__talk.openDocSet === 'function') { window.__talk.openDocSet('consent'); didDs = true; } } catch (eDs1) {} }
        setTimeout(function () {
          try { if (typeof window.cnVoiceApplyText === 'function') window.cnVoiceApplyText(all); } catch (eDs2) {}
          try { if (typeof window.calcVoiceApplyText === 'function') window.calcVoiceApplyText(all); } catch (eDs3) {}
          try { if (typeof window.rkStdFillExtra === 'function') window.rkStdFillExtra(all); } catch (eDs4) {}
        }, 700);
        try { window.__rkDocScanOpened = { kind: 'docset', target: 'docset-consent+fee', hasText: hasText, memo: memo, at: Date.now() }; } catch (eDs5) {}
        toast(hasText ? '구난동의서·표준요금표에 옮겨 적은 내용을 넣었습니다 — 차량번호·요금을 확인하세요' : '구난동의서·표준요금표를 열었어요 — 사진을 찍으면 글자가 저절로 채워져요');
        return;
      }
      if (kind === 'calc') {
        close();
        var did = false;
        try { if (typeof window.rkDocFillText === 'function') did = !!window.rkDocFillText('calc', raw, memo); } catch (e0) {}
        if (!did) { try { if (typeof window.openCalculator === 'function') { window.openCalculator(0); did = true; } } catch (e0b) {} }
        if (!did) { try { if (window.__talk && typeof window.__talk.openDocSet === 'function') { window.__talk.openDocSet('fee'); did = true; } } catch (e0c) {} }
        setTimeout(function () {
          try { if (typeof window.calcVoiceApplyText === 'function') window.calcVoiceApplyText(all); } catch (e) {}
          try { if (typeof window.rkStdFillExtra === 'function') window.rkStdFillExtra(all); } catch (e2) {}
          /* v793 — 표로 읽었으면 계산기 비고에 행·열 원문을 그대로 */
          try {
            var nt = document.getElementById('c-note') || document.getElementById('dsNote');
            if (nt && !nt.value && (S.struct && S.struct.kind === 'table' && (S.struct.rows || []).length)) {
              nt.value = (S.struct.cols || []).length
                ? [S.struct.cols.join(' | ')].concat(S.struct.rows.map(function (r) { return r.join(' | '); })).join('\n')
                : all;
              nt.value = nt.value.slice(0, 400);
            }
          } catch (e3) {}
        }, 700);
        try { window.__rkDocScanOpened = { kind: 'calc', target: 'docset-fee', hasText: hasText, memo: memo, at: Date.now() }; } catch (eC9) {}
        toast(hasText ? '표준요금표·계산서에 옮겨 적은 내용을 넣었습니다 — 금액·구간을 확인하세요' : '표준요금표·계산서를 열었어요 — 사진을 찍으면 글자가 저절로 채워져요');
        return;
      }
      if (kind === 'consent') {
        close();
        var didCn = false;
        try { if (typeof window.rkDocFillText === 'function') didCn = !!window.rkDocFillText('consent', raw, memo); } catch (e1) {}
        if (!didCn) { try { if (typeof window.openConsent === 'function') { window.openConsent(); didCn = true; } } catch (e1b) {} }
        if (!didCn) { try { if (window.__talk && typeof window.__talk.openDocSet === 'function') { window.__talk.openDocSet('consent'); didCn = true; } } catch (e1c) {} }
        setTimeout(function () {
          try { if (typeof window.cnVoiceApplyText === 'function') window.cnVoiceApplyText(all); } catch (e) {}
          /* 사업자 정보가 적혀 있으면 업체 정보 칸에도 · 차량번호가 보이면 사고 차량 번호에 */
          try {
            if (isCarReg(all)) throw new Error('car-reg-towed-only');
            var bzS = bizNow();
            var bp = (typeof window.bizVoiceParse === 'function') ? window.bizVoiceParse(all) : null;
            if (bp) {
              ['name', 'no', 'ceo', 'addr', 'type', 'item'].forEach(function (k2) { if (!bzS[k2] && bp[k2]) bzS[k2] = bp[k2]; });
            }
            var any = false;
            var map = { 'bz3-no': bzS.no, 'bz3-name': bzS.name, 'bz3-ceo': bzS.ceo, 'bz3-addr': bzS.addr, 'bz3-type': bzS.type, 'bz3-item': bzS.item };
            for (var kk in map) { if (map[kk]) { var ee = document.getElementById(kk); if (ee) { ee.value = map[kk]; any = true; } } }
            if (any && typeof window.consentBizSave === 'function') window.consentBizSave();
          } catch (e3) {}
          try {
            var cm = all.match(/(\d{2,3}\s?[가-힣]\s?\d{4})/);
            if (cm) { var cc = document.getElementById('cn-car') || document.getElementById('dsCarNo'); if (cc && !String(cc.value || '').trim()) { cc.value = cm[1].replace(/\s+/g, ''); if (typeof window.consentRefresh === 'function') window.consentRefresh(); } }
          } catch (e4) {}
        }, 900);
        try { window.__rkDocScanOpened = { kind: 'consent', target: 'docset-consent', hasText: hasText, memo: memo, at: Date.now() }; } catch (eCn9) {}
        toast(hasText ? '구난동의서에 옮겨 적은 내용을 넣었습니다 — 차량번호·차주·요금을 확인하세요' : '구난동의서를 열었어요 — 사진을 찍으면 차량번호·요금이 채워져요');
        return;
      }
      if (kind === 'tax') {
        /* index.html 본 앱의 세금계산서 모듈이 있으면 그대로, talk.html 이면 자체 세금계산서 패널 */
        if (typeof window.rkTaxOpen === 'function') {
          close();
          var bz = bizNow();
          try {
            if (bz.name || bz.no) {
              if (window.rkTaxOpenCert) window.rkTaxOpenCert({ name: bz.name, no: bz.no, ceo: bz.ceo, addr: bz.addr, email: bz.email }, 'b');
              else window.rkTaxOpen(null);
            } else window.rkTaxOpen(null);
          } catch (e0) {}
          setTimeout(function () {
            var item = $('rkd-tx-t-item'), memoEl = $('rkd-tx-t-memo');
            if (item && !item.value && hasText) item.value = L[0].slice(0, 40);
            if (memoEl && !memoEl.value && hasText) memoEl.value = all.slice(0, 400);
            var amount = hasText ? findNum(/([0-9][0-9,]{2,})\s*원?/, '') : '';
            if (amount) {
              var a = $('rkd-tx-t-amount');
              if (a && !a.value) a.value = String(amount).replace(/[^0-9]/g, '');
            }
            try { if (typeof window.rkTaxSum === 'function') window.rkTaxSum(); } catch (e1) {}
          }, 900);
          try { window.__rkDocScanOpened = { kind: 'tax', target: 'rkTaxOpen', hasText: hasText, memo: memo, at: Date.now() }; } catch (eTx9) {}
          toast(hasText ? '세금계산서에 넣었습니다 — 칸을 확인하고 [복사]로 홈택스에 붙여 넣으세요' : '세금계산서를 열었어요 — 사진을 찍으면 글자가 채워져요');
          return;
        }
        showDocSheet('tax', raw, memo);
        return;
      }
      if (kind === 'car') {
        close();
        var didCr = false;
        try { if (typeof window.rkCustFillFromText === 'function') didCr = !!window.rkCustFillFromText(raw, memo); } catch (e2) {}
        /* v816d — 같은 자동차등록증으로 차주·기사 탭에도 나뉘어 채워 둔다(탭을 열면 미리 채워진 값이 그대로) */
        try { if (didCr && typeof window.rkDriverFillFromText === 'function') window.rkDriverFillFromText(raw, memo, { queue: true }); } catch (eDr0) {}
        if (!didCr) { try { if (typeof window.openCustReg === 'function') { window.openCustReg(); didCr = true; } } catch (e2b) {} }
        if (!didCr) { try { if (window.__talk && typeof window.__talk.signupOpen === 'function') { window.__talk.signupOpen('customer', {}); didCr = true; } } catch (e2c) {} }
        setTimeout(function () {
          if (!hasText) return;
          var car = findNum(/\b([0-9]{2,3}[가-힣][0-9]{4})\b/);
          var tel2 = findNum(/(01[016789]-?[0-9]{3,4}-?[0-9]{4})/);
          if (car && $('cr-car') && !$('cr-car').value) $('cr-car').value = car;
          if (tel2 && $('cr-tel-quick') && !$('cr-tel-quick').value) { $('cr-tel-quick').value = tel2; }
          var model = $('cr-model');
          if (model && !model.value) model.value = L[0].slice(0, 40);
        }, 900);
        try { window.__rkDocScanOpened = { kind: 'car', target: 'signup-customer', driverQueued: !!(window.__talkSignupPrefill && window.__talkSignupPrefill.driver), hasText: hasText, memo: memo, at: Date.now() }; } catch (eCr9) {}
        toast(hasText ? '내 차 등록에 넣었습니다 — 차량번호·연락처를 확인하세요' : '내 차 등록 화면을 열었어요 — 사진을 찍으면 차량번호가 저절로 채워져요');
        return;
      }
      if (kind === 'card') {
        /* v819(제보 #163205) — 만능 카메라 «사진 탭 저장·분석»이 읽은 명함 결과를 그대로 채운다 */
        if (!hasText && window.__talkCamLastRes) {
          var cr = window.__talkCamLastRes;
          if (cr && (cr.cardName || cr.cardCompany || /명함|card/i.test(String(cr.kind || cr.name || '')))) {
            var cT = [cr.cardName, cr.cardCompany, cr.cardTitle, (cr.cardPhone || cr.phone), (cr.cardEmail || cr.email), (cr.cardAddr || cr.address), cr.summary].filter(Boolean).join('\n');
            if (cT) { raw = cT; all = withMemo(raw); hasText = true; }
            showDocSheet('card', raw, memo, { name: cr.cardName || '', company: cr.cardCompany || '', title: cr.cardTitle || '', tel: cr.cardPhone || cr.phone || '', email: cr.cardEmail || cr.email || '', addr: cr.cardAddr || cr.address || '' });
            try { window.__rkDocScanOpened = { kind: 'card', target: 'docpanel-card-cam', hasText: hasText, memo: memo, at: Date.now() }; } catch (eCd8) {}
            return;
          }
        }
        /* v848 보강 — 명함 파서로 이름·회사·직책·전화를 나눠 채우고 앱 내 연락처 저장으로 연결 */
        showDocSheet('card', raw, memo, cardParse(raw));
        try { window.__rkDocScanOpened = { kind: 'card', target: 'docpanel-card', hasText: hasText, memo: memo, at: Date.now() }; } catch (eCd9) {}
        return;
        showDocSheet('card', raw, memo);
        return;
      }
    } catch (e) { toast('문서를 여는 중 문제가 있었습니다'); }
  }
  window.rkDocScanSum = function () { return window.rkDocScanSum; };

  /* ── 밖에서 부르는 이름들 ────────────────────────────────────────────── */
  if (typeof window.rkCardOpen !== 'function') {
    window.rkCardOpen = function () {
      var raw = '';
      try { raw = String((JSON.parse(localStorage.getItem(LAST_KEY) || 'null') || {}).text || ''); } catch (e0) {}
      return showDocSheet('card', raw, memoNow());
    };
  }
  window.rkDocScan = open;
  window.rkDocScanClose = close;
  window.rkHandwrite = function () { return open('note'); };
  window.rkDocScanVoice = function (raw) {
    var s = String(raw || '');
    if (!/손글씨|손글씨|노트|메모|자필|쪽지|수첩/.test(s) && !/옮겨|읽어|등록|넣어/.test(s)) return false;
    var kind = 'note';
    if (/표준요금|요금표|요금계산|계산서|견적/.test(s)) kind = 'calc';
    if (/세금계산서/.test(s)) kind = 'tax';
    if (/내\s*차|등록증/.test(s)) kind = 'car';
    if (/명함/.test(s)) kind = 'card';
    if (/구난동의/.test(s)) kind = 'consent';
    open(kind);
    return true;
  };

  /* ── AI 카메라 용도 줄에 [손글씨] 칩 ─────────────────────────────────── */
  function addChip() {
    var row = document.getElementById('cam-modes');
    if (!row || row.querySelector('#cam-mode-hand')) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'cam-mode';
    b.id = 'cam-mode-hand';
    b.innerHTML = '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-camera"/></svg> 만능카메라';
    b.setAttribute('aria-label', '만능카메라 — 사업자등록증·자동차등록증·손글씨·종이문서 자동입력');
    b.addEventListener('click', function (ev) {
      if (ev && ev.preventDefault) ev.preventDefault();
      try { if (typeof window.rkCamClose === 'function') window.rkCamClose(); } catch (e) {}
      open('note');
    });
    row.appendChild(b);
  }
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', addChip);
    else setTimeout(addChip, 1200);
    setTimeout(addChip, 3000);
  } catch (e0) {}
})();
