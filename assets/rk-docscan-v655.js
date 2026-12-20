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
    d.setAttribute('aria-label', '만능카메라 — 사업자등록증·자동차등록증·손글씨·종이문서 자동입력');
    d.innerHTML = '<div class="rkd-card">'
      + '<div class="rkd-hd"><b id="rkscan-ttl">만능카메라</b>'
      + '<span id="rkscan-sub">사업자등록증·자동차등록증·손글씨·종이문서를 찍으면 레키가 글자를 그대로 옮겨 적고, 고른 문서 칸에 넣습니다</span>'
      + '<button type="button" class="rkd-x" id="rkscan-x" aria-label="닫기">×</button></div>'
      + '<div class="rkd-body" id="rkscan-body">'
      + '<div class="rkscan-btns">'
      + '<button type="button" class="rkd-btn" id="rkscan-cam">사진 찍기</button>'
      + '<button type="button" class="rkd-btn ghost" id="rkscan-gal">갤러리에서 고르기</button>'
      + '</div>'
      + '<div class="rkscan-prev" id="rkscan-prev" hidden><img id="rkscan-img" alt="고른 사진"></div>'
      + '<p class="rkscan-state" id="rkscan-state">노트·서류를 반듯하게, 글자가 다 보이게 찍어 주세요.</p>'
      + '<textarea id="rkscan-tx" class="rkscan-tx" rows="8" placeholder="옮겨 적은 글자가 여기에 나옵니다 — 직접 고칠 수도 있습니다."></textarea>'
      /* v793 — 사업자등록증·표를 «칸»으로 나눠 보여 주고 그대로 채운다(요약 1줄만 넣지 않는다) */
      + '<div id="rkscan-fields" class="rkscan-fields" hidden></div>'
      + '<div class="rkscan-row"><button type="button" class="rkd-btn teal" id="rkscan-copy">전체 복사</button>'
      + '<button type="button" class="rkd-btn ghost" id="rkscan-again">다시 찍기</button></div>'
      + '<div class="rkscan-fill" id="rkscan-fill">'
      + '<div class="rkscan-fill-ttl">이 글자를 어느 문서에 넣을까요</div>'
      /* v814k — 5열: 1열 위/아래 2분할(표준요금표 · 구난동의서) + 세금계산서 · 내 차 등록 · 명함 · 사업자등록증 */
      + '<div class="rkscan-docgrid" role="group" aria-label="이 글자를 넣을 문서 고르기">'
      + '<div class="rkscan-col1">'
      + '<button type="button" class="rkd-btn ghost" data-fill="calc">표준요금표</button>'
      + '<button type="button" class="rkd-btn ghost" data-fill="consent">구난동의서</button>'
      + '</div>'
      + '<button type="button" class="rkd-btn ghost" data-fill="tax">세금계산서</button>'
      + '<button type="button" class="rkd-btn ghost" data-fill="car">내 차 등록</button>'
      + '<button type="button" class="rkd-btn ghost" data-fill="card">명함</button>'
      + '<button type="button" class="rkd-btn ghost" data-fill="biz">사업자등록증</button>'
      + '</div></div>'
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
    });
    d.querySelectorAll('[data-fill]').forEach(function (b) {
      b.addEventListener('click', function () { fillInto(b.getAttribute('data-fill')); });
    });
    return d;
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
    /* v807h — 헤더 제목 1줄 잘림 수정: 긴 제목 대신 간결한 «만능카메라» (부제 #rkscan-sub 가 설명) */
    $('rkscan-ttl').textContent = '만능카메라';
    var bd = $('rkscan-body'); if (bd) bd.scrollTop = 0;
    state('[' + KIND_NAME[S.kind] + ']에 넣을 사진을 찍거나 골라 주세요 — 사업자등록증·자동차등록증·손글씨·종이문서 모두 됩니다.');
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

  function onFile(inp) {
    var f = inp && inp.files && inp.files[0];
    if (!f) return;
    var rd = new FileReader();
    rd.onload = function () {
      S.img = String(rd.result || '');
      var pv = $('rkscan-prev'); if (pv) { pv.hidden = false; $('rkscan-img').src = S.img; }
      read();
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
  function structured(tx) {
    var kind = BIZ_WORD.test(String(tx || '')) ? 'biz' : 'table';
    var api = (typeof window.rkCamOcrAsk === 'function') ? window.rkCamOcrAsk : null;
    if (!api) { S.struct = null; paintFields(); return; }
    api(S.img, kind).then(function (j) {
      if (!j || typeof j !== 'object') { S.struct = null; paintFields(); return; }
      var o = { kind: kind };
      if (kind === 'biz') {
        o.businessName = String(j.businessName || '').trim();
        o.bizNo = String(j.bizNo || '').replace(/\s+/g, '');
        o.repName = String(j.repName || '').trim();
        o.address = String(j.address || '').trim();
        o.bizType = String(j.bizType || '').trim();
        o.bizItem = String(j.bizItem || '').trim();
        o.phone = String(j.phone || '').trim();
        o.email = String(j.email || '').trim();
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
  function fillInto(kind) {
    var L = lines();
    if (!L.length) { toast('먼저 사진을 찍어 글자를 옮겨 주세요'); return; }
    var all = L.join('\n');
    try {
      if (kind === 'biz') {
        /* v814k — 사업자등록증 버튼: 스캔한 글자를 내 차 정보 → 견인 업체(suOcrExtract 파싱)로 바로 연결 */
        close();
        try {
          if (typeof window.rkSignupFillFromText === 'function') {
            var okB = window.rkSignupFillFromText(all);
            if (okB) return;
          }
        } catch (eB0) {}
        toast('사업자등록증 내용을 견인 업체 칸으로 옮기지 못했어요 — [내 차 정보]에서 직접 입력해 주세요');
        return;
      }
      if (kind === 'calc') {
        close();
        try { if (typeof window.openCalculator === 'function') window.openCalculator(0); } catch (e0) {}
        setTimeout(function () {
          try { if (typeof window.calcVoiceApplyText === 'function') window.calcVoiceApplyText(all); } catch (e) {}
          try { if (typeof window.rkStdFillExtra === 'function') window.rkStdFillExtra(all); } catch (e2) {}
          /* v793 — 표로 읽었으면 계산기 비고에 행·열 원문을 그대로 */
          try {
            var nt = document.getElementById('c-note');
            if (nt && !nt.value && S.struct && S.struct.kind === 'table' && (S.struct.rows || []).length) {
              nt.value = (S.struct.cols || []).length
                ? [S.struct.cols.join(' | ')].concat(S.struct.rows.map(function (r) { return r.join(' | '); })).join('\n')
                : all;
              nt.value = nt.value.slice(0, 400);
            }
          } catch (e3) {}
        }, 700);
        toast('표준계산서에 옮겨 적은 내용을 넣었습니다 — 금액·구간을 확인하세요');
        return;
      }
      if (kind === 'consent') {
        close();
        try { if (typeof window.openConsent === 'function') window.openConsent(); } catch (e0) {}
        setTimeout(function () {
          try { if (typeof window.cnVoiceApplyText === 'function') window.cnVoiceApplyText(all); } catch (e) {}
          /* 사업자 정보가 적혀 있으면 업체 정보 칸에도 · 차량번호가 보이면 사고 차량 번호에 */
          try {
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
            if (cm) { var cc = document.getElementById('cn-car'); if (cc && !String(cc.value || '').trim()) { cc.value = cm[1].replace(/\s+/g, ''); if (typeof window.consentRefresh === 'function') window.consentRefresh(); } }
          } catch (e4) {}
        }, 900);
        toast('구난동의서에 옮겨 적은 내용을 넣었습니다 — 차량번호·차주·요금을 확인하세요');
        return;
      }
      if (kind === 'tax') {
        close();
        var bz = bizNow();
        try {
          if (bz.name || bz.no) {
            /* v793 — 사업자등록증이면 상호·번호·대표자·주소를 계산서 칸에 바로 */
            if (window.rkTaxOpenCert) window.rkTaxOpenCert({ name: bz.name, no: bz.no, ceo: bz.ceo, addr: bz.addr, email: bz.email }, 'b');
            else if (window.rkTaxOpen) window.rkTaxOpen(null);
          } else if (window.rkTaxOpen) window.rkTaxOpen(null);
        } catch (e0) {}
        setTimeout(function () {
          var item = $('rkd-tx-t-item'), memo = $('rkd-tx-t-memo');
          if (item && !item.value) item.value = L[0].slice(0, 40);
          if (memo && !memo.value) memo.value = all.slice(0, 400);
          var amount = findNum(/([0-9][0-9,]{2,})\s*원?/, '');
          if (amount) {
            var a = $('rkd-tx-t-amount');
            if (a && !a.value) a.value = String(amount).replace(/[^0-9]/g, '');
          }
          try { if (typeof window.rkTaxSum === 'function') window.rkTaxSum(); } catch (e1) {}
        }, 900);
        toast('세금계산서에 넣었습니다 — 칸을 확인하고 [복사]로 홈택스에 붙여 넣으세요');
        return;
      }
      if (kind === 'car') {
        close();
        try { if (typeof window.openCustReg === 'function') window.openCustReg(); } catch (e0) {}
        setTimeout(function () {
          var car = findNum(/\b([0-9]{2,3}[가-힣][0-9]{4})\b/);
          var tel = findNum(/(01[016789]-?[0-9]{3,4}-?[0-9]{4})/);
          if (car && $('cr-car') && !$('cr-car').value) $('cr-car').value = car;
          if (tel && $('cr-tel-quick') && !$('cr-tel-quick').value) { $('cr-tel-quick').value = tel; }
          var model = $('cr-model');
          if (model && !model.value) model.value = L[0].slice(0, 40);
        }, 900);
        toast('내 차 등록에 넣었습니다 — 차량번호·연락처를 확인하세요');
        return;
      }
      if (kind === 'card') {
        close();
        try { if (window.rkCardOpen) window.rkCardOpen(); } catch (e0) {}
        setTimeout(function () {
          var tel = findNum(/(01[016789]-?[0-9]{3,4}-?[0-9]{4})/);
          if (tel && $('rkd-cd-mobile') && !$('rkd-cd-mobile').value) $('rkd-cd-mobile').value = tel;
          var mail = findNum(/([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/);
          if (mail && $('rkd-cd-email') && !$('rkd-cd-email').value) $('rkd-cd-email').value = mail;
          if ($('rkd-cd-name') && !$('rkd-cd-name').value) $('rkd-cd-name').value = L[0].slice(0, 20);
        }, 900);
        toast('명함 칸에 넣었습니다 — 이름·전화를 확인하세요');
        return;
      }
    } catch (e) { toast('문서를 여는 중 문제가 있었습니다'); }
  }
  window.rkDocScanSum = function () { return window.rkDocScanSum; };

  /* ── 밖에서 부르는 이름들 ────────────────────────────────────────────── */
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
