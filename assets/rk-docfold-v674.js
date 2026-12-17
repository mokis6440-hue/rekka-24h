/* ══════════════════════════════════════════════════════════════════════════
   v674 (사장님 지시 2026-12-16) — 문서 시트 한 줄 요약 접이식 목록
     · 예상 견인요금 계산기 / 표준계산서 · 구난동의서 · 세금계산서 발행 도우미 ·
       내 차 등록 등 세로로 긴 문서·입력 시트의 긴 입력/안내 섹션을
       「▸ 섹션명 (현재 요약값) ▾」 한 줄 목록으로 접어 둔다(기본 접힘).
     · 줄을 톡 누르면 부드럽게 펼쳐지고 다시 누르면 접힌다(native details).
     · 핵심 실행 버튼(만능카메라 · PNG 저장 · 공유)과 최종 문서 본문/결과는
       스크롤 없이 바로 보이게 두고, 입력값이 바뀌면 요약값이 바로 따라 바뀐다.
     · 기존 기능·버튼·이벤트는 그대로 둔다(감싸서 접기만 한다).
   이모지 금지 — 글자는 도형·기호(▸ ▾)만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkDocFold674) return;
  window.__rkDocFold674 = 1;

  function $(id) { return document.getElementById(id); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function elVal(id) { var e = $(id); return e ? String(e.value == null ? '' : e.value).trim() : ''; }
  function selTxt(id) {
    var e = $(id); if (!e || !e.options || e.selectedIndex < 0) return '';
    var o = e.options[e.selectedIndex];
    return o ? String(o.textContent || '').trim() : '';
  }
  function short(s, n) { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function vis(e) { if (!e) return false; var r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }

  /* ── details 껍데기 ─────────────────────────────────────────────────── */
  function mkSec(id, title, sumFn, cls) {
    var d = document.createElement('details');
    d.className = 'rk-sec' + (cls ? ' ' + cls : '');
    if (id) d.id = id;
    d.setAttribute('data-rk-sec', '1');
    d.innerHTML = '<summary><span class="rf-ar" aria-hidden="true"></span><span class="rf-ttl"></span>'
      + '<span class="rf-sum"></span><span class="rf-ch" aria-hidden="true"></span></summary>'
      + '<div class="rf-body"></div>';
    d.querySelector('.rf-ttl').textContent = title;
    d._sumFn = sumFn || null;
    return d;
  }
  function foldGroup(nodes, id, title, sumFn, cls) {
    var list = [];
    for (var i = 0; i < nodes.length; i++) if (nodes[i]) list.push(nodes[i]);
    if (!list.length) return null;
    var first = list[0], par = first.parentNode;
    if (!par) return null;
    var d = mkSec(id, title, sumFn, cls);
    par.insertBefore(d, first);
    var body = d.querySelector('.rf-body');
    for (var j = 0; j < list.length; j++) body.appendChild(list[j]);
    return d;
  }
  function setSum(id, text) {
    var d = document.getElementById(id); if (!d) return;
    var s = d.querySelector('.rf-sum');
    try { if (window.RK_TXT) text = window.RK_TXT(text); } catch (eT) {}
    if (s && s.textContent !== text) s.textContent = text;
  }
  function runSum(d) {
    if (!d || !d._sumFn) return;
    try {
      var t = d._sumFn();
      var s = d.querySelector('.rf-sum, .cb-val');
      try { if (t != null && window.RK_TXT) t = window.RK_TXT(t); } catch (eT2) {}
      if (s && t != null && s.textContent !== t) s.textContent = t;
    } catch (e) {}
  }

  /* ══ ① 예상 견인요금 계산기 / 표준계산서 ═══════════════════════════════ */
  var CALC_EXTRA = {
    'c-night': '야간 30%', 'c-holi': '휴일 30%', 'c-hwy': '고속도로 10%', 'c-wx': '악천후 30%',
    'c-special': '특수차 30%', 'c-safe': '안전조치비', 'c-dolly': '돌리', 'c-handle': '후방견인'
  };

  function calcDistSum() {
    var from = elVal('cd-from'), to = elVal('cd-to');
    var vias = qsa('#cd-vias input').map(function (i) { return String(i.value || '').trim(); }).filter(Boolean);
    var km = elVal('c-km');
    if (!from && !to) return km ? km + 'km · 출발지·도착지 미입력' : '미입력';
    var head = (from || '출발지') + ' → ' + (vias.length ? '경유 ' + vias.length + '곳 → ' : '') + (to || '도착지');
    return short(head, 18) + (km ? ' · ' + km + 'km' : '');
  }
  function calcCondSum() {
    var sec = selTxt('c-sec').split('|')[0].trim();
    var km = elVal('c-km');
    var load = selTxt('c-load');
    var loadS = /공차/.test(load) ? '공차' : (/30/.test(load) ? '적재30%' : (load ? '적재' : ''));
    var amtEl = document.querySelector('#rk-sf-form [data-sf="towAmt"]');
    var amt = amtEl ? String(amtEl.value || '').trim() : '';
    var parts = [];
    if (sec) parts.push(sec);
    if (km) parts.push(km + 'km');
    if (loadS) parts.push(loadS);
    if (amt) parts.push(amt + '원');
    return parts.length ? parts.join(' · ') : '톡 누르면 펼쳐져요';
  }
  function calcQuickSum() {
    var on = qsa('#c-quick .pfq-chip.on').map(function (b) { return String(b.textContent || '').trim(); }).filter(Boolean);
    if (!on.length) return '차종·구간·적재·할증 빠르게';
    return short(on.slice(0, 3).join(' · '), 20) + (on.length > 3 ? ' 외' : '');
  }
  function calcExtraSum() {
    var out = [];
    Object.keys(CALC_EXTRA).forEach(function (id) {
      var c = $(id); if (c && c.checked) out.push(CALC_EXTRA[id]);
    });
    var crane = $('c-eq-crane');
    if (crane && crane.checked) {
      var cnt = elVal('c-eq-cnt'), hr = elVal('c-eq-hours');
      out.push('구난장비' + (cnt && cnt !== '1' ? '×' + cnt : '') + (hr && hr !== '0' ? '+' + hr + 'h' : ''));
    }
    var win = $('c-eq-win');
    if (win && win.checked) out.push('윈치');
    return out.length ? short(out.join(' · '), 24) : '없음';
  }
  function calcBizSum() {
    var nm = '', no = '';
    try { if (typeof window.bizGet === 'function') { nm = window.bizGet('name') || ''; no = window.bizGet('no') || ''; } } catch (e) {}
    if (!nm && !no) {
      nm = elVal('bz2-name'); no = elVal('bz2-no');
    }
    if (!nm && !no) return '미입력';
    return short([nm, no].filter(Boolean).join(' · '), 24);
  }
  function calcHtxSum() {
    var tot = $('c-htx-total'), tax = $('c-htx-tax');
    var t = tot ? String(tot.textContent || '').trim() : '';
    var x = tax ? String(tax.textContent || '').trim() : '';
    if (!t) return '공급가액·세액·합계';
    return '합계 ' + short(t, 12) + (x ? ' · 세액 ' + short(x, 10) : '');
  }
  function calcHintSum() { return '요금 기준 · 할증 안내'; }
  function calcSendSum() { return '문자·메일·이미지 안내'; }
  function calcVoiceSum() { return '말로 한 번에 채우기'; }

  function buildCalc() {
    var box = $('calc-box');
    if (!box || box.getAttribute('data-rk-fold') === '674') return false;
    var body = box.querySelector('.fold-body') || box;
    var voice = $('calc-voice');
    var dist = $('calc-dist-box');
    var form = box.querySelector('.calc-form');
    var checks = null;
    var allChecks = qsa('.calc-checks', box);
    for (var ci = 0; ci < allChecks.length; ci++) { if (!allChecks[ci].closest('.calc-form')) { checks = allChecks[ci]; break; } }
    var biz = $('calc-biz-bar');
    var out = $('c-out');
    var htx = $('c-htx');
    var hints = qsa(':scope > .calc-hint', body);
    if (!dist || !form) return false;

    /* 1) 음성으로 전체 작성 */
    if (voice) foldGroup([voice], 'rf-sec-voice', '음성으로 전체 작성', calcVoiceSum);

    /* 2) 견인거리 산정 — 원래 details, 기본 접힘 + 요약값 한 줄 */
    dist.removeAttribute('open');
    if (!dist.querySelector('.cb-val')) {
      var sm = dist.querySelector('summary');
      if (sm) {
        var val = document.createElement('span');
        val.className = 'cb-val';
        var note = sm.querySelector('.cb-note');
        if (note && note.parentNode === sm) sm.insertBefore(val, note); else sm.appendChild(val);
      }
    }
    dist.setAttribute('data-rk-sec', '1');
    dist._sumFn = calcDistSum;

    /* 3) 계산 조건 입력 — 빠른 선택은 그 안에서 또 한 줄 접이식으로 */
    var quickHost = form.querySelector('.calc-quick');
    var quick = $('c-quick');
    if (quickHost && quick) {
      var qd = mkSec('rf-sec-quick', '빠른 선택 · 차종·구간·적재·할증', calcQuickSum, 'rk-subsec');
      quickHost.appendChild(qd);
      qd.querySelector('.rf-body').appendChild(quick);
    }
    foldGroup([form], 'rf-sec-cond', '계산 조건 입력', calcCondSum);

    /* 4) 할증 · 구난 · 장비 추가 */
    if (checks) foldGroup([checks], 'rf-sec-extra', '할증 · 구난 · 장비 추가', calcExtraSum);

    /* 5) 안내·예시 문구 (사업자 정보 카드 위쪽 안내 3줄 / 아래쪽 안내 2줄) */
    var up = [];
    var after = [];
    for (var i = 0; i < hints.length; i++) {
      if (biz && (hints[i].compareDocumentPosition(biz) & Node.DOCUMENT_POSITION_FOLLOWING)) up.push(hints[i]);
      else after.push(hints[i]);
    }
    if (up.length) foldGroup(up, 'rf-sec-hint', '안내 · 요금 기준', calcHintSum);

    /* 6) 사업자 정보 입력 | 수정 — 원래 details, 요약값 한 줄 */
    if (biz) {
      biz.removeAttribute('open');
      if (!biz.querySelector('.cb-val')) {
        var sm2 = biz.querySelector('summary');
        if (sm2) {
          var v2 = document.createElement('span');
          v2.className = 'cb-val';
          var note2 = sm2.querySelector('.cb-note');
          if (note2 && note2.parentNode === sm2) sm2.insertBefore(v2, note2); else sm2.appendChild(v2);
        }
      }
      biz.setAttribute('data-rk-sec', '1');
      biz._sumFn = calcBizSum;
    }

    /* 7) 홈택스 전자세금계산서 카드 — 한 줄 접이식 */
    if (htx) foldGroup([htx], 'rf-sec-htx', '홈택스 전자세금계산서', calcHtxSum);

    /* 8) 아래쪽 안내(복사·전송 안내 + 유의사항) */
    if (after.length) foldGroup(after, 'rf-sec-hint2', '안내 · 보내기 / 유의사항', calcSendSum);
    var warn = box.querySelector(':scope > .fold-body > .calc-warn') || box.querySelector('.calc-warn');
    if (warn && !warn.closest('.rk-sec')) foldGroup([warn], 'rf-sec-warn', '안내 · 유의사항', function () { return '표준요금 기준 예상 금액'; });

    box.setAttribute('data-rk-fold', '674');
    return true;
  }

  /* ══ ② 구난동의서 ════════════════════════════════════════════════════ */
  function cnInfoSum() {
    var car = elVal('cn-car'), owner = elVal('cn-owner'), place = elVal('cn-place');
    var dt = elVal('cn-date');
    var parts = [];
    if (car) parts.push(car);
    if (owner) parts.push(owner);
    if (place) parts.push(short(place, 10));
    else if (dt) parts.push(dt);
    return parts.length ? short(parts.join(' · '), 24) : '미입력';
  }
  function cnBizSum() {
    var nm = '', no = '';
    try { if (typeof window.bizGet === 'function') { nm = window.bizGet('name') || ''; no = window.bizGet('no') || ''; } } catch (e) {}
    if (!nm && !no) return '미입력';
    return short([nm, no].filter(Boolean).join(' · '), 24);
  }
  function cnFeeSum() {
    var v = elVal('cs-total');
    var n = Number(String(v).replace(/[^0-9]/g, '')) || 0;
    return n ? n.toLocaleString('ko-KR') + '원' : '미입력';
  }
  function cnNoteSum() {
    var v = elVal('cn-note');
    return v ? short(v, 20) : '없음';
  }
  function cnRecSum() {
    var au = $('cs-rec-audio');
    var cap = $('cs-rec-cap');
    if ((au && !au.hidden && au.src) || (cap && !cap.hidden)) return '녹음됨';
    return '없음';
  }

  function buildConsent() {
    var box = $('consent-box');
    if (!box || box.getAttribute('data-rk-fold') === '674') return false;
    var lead = box.querySelector('.cs-lead');
    var voice = $('cn-voice');
    var form = box.querySelector('.calc-form');
    if (!form) return false;

    /* 1) 안내 · 법정 서식 설명 (+ 제목 아래 설명 줄도 함께 접는다) */
    var sub = box.querySelector(':scope > p.sub');
    var leadNodes = [];
    if (sub) leadNodes.push(sub);
    if (lead) leadNodes.push(lead);
    if (leadNodes.length) foldGroup(leadNodes, 'rf-sec-cn-lead', '안내 · 법정 서식(별지 제15호서식)', function () { return '이 폰 안에서만'; });

    /* 2) 음성으로 전체 작성 */
    if (voice) foldGroup([voice], 'rf-sec-cn-voice', '음성으로 전체 작성', function () { return '말로 한 번에 채우기'; });

    /* 3) 구난 정보 입력 — 사고 차량·차주·장소·일시·기상·구난차 */
    var infoNodes = [
      form.querySelector('label[for="cn-car"]'), form.querySelector('label[for="cn-owner"]'),
      form.querySelector('label[for="cn-place"]'), form.querySelector('.cs-loc-act'),
      form.querySelector('label[for="cn-date"]'), form.querySelector('label[for="cn-time"]'),
      form.querySelector('label[for="cn-weather"]'), form.querySelector('label[for="cn-truck"]')
    ];
    foldGroup(infoNodes, 'rf-sec-cn-info', '구난 정보 입력', cnInfoSum);

    /* 4) 구난 업체 정보 */
    var biz = form.querySelector('.cs-biz');
    if (biz) foldGroup([biz], 'rf-sec-cn-biz', '구난 업체 정보', cnBizSum);

    /* 5) 구난 요금 내역 */
    var fee = [form.querySelector('label[for="cs-fee"]'), form.querySelector('.cs-fee-total')];
    foldGroup(fee, 'rf-sec-cn-fee', '구난 요금 내역', cnFeeSum);

    /* 6) 특이사항 */
    var note = form.querySelector('label[for="cn-note"]');
    if (note) foldGroup([note], 'rf-sec-cn-note', '특이사항 · 현장 동의 기록', cnNoteSum);

    /* 7) 구난 동의 문구 */
    var agree = box.querySelector('.cs-agree');
    if (agree) foldGroup([agree], 'rf-sec-cn-agree', '구난 동의 문구 (차주에게 안내)', function () { return '펼쳐서 안내'; });

    /* 8) 현장 동의 녹음 */
    var rec = box.querySelector('.cs-rec');
    if (rec) foldGroup([rec], 'rf-sec-cn-rec', '현장 동의 녹음', cnRecSum);

    box.setAttribute('data-rk-fold', '674');
    return true;
  }

  /* ══ ③ 세금계산서 발행 도우미 ════════════════════════════════════════ */
  function buildTax() {
    var body = $('rkd-tax-body');
    if (!body) return false;
    if (body.querySelector(':scope > .rf-tax-top')) return false;
    var intro = body.querySelector(':scope > .rkd-intro');
    var cert = body.querySelector(':scope > #rkd-cert');
    var sheet = body.querySelector(':scope > .txf-sheet');
    var note = body.querySelector(':scope > .rkd-note');
    if (!sheet) return false;
    var rows = qsa(':scope > .rkd-btns', body);

    var d1 = null;
    if (intro) d1 = foldGroup([intro], 'rf-sec-tax-intro', '안내 · 작성 방법', function () { return '칸마다 복사 한 번'; });
    var d2 = null;
    if (cert) d2 = foldGroup([cert], 'rf-sec-tax-cert', '사업자등록증 사진으로 자동입력', function () {
      var c = $('rkd-cert');
      var tx = c ? String(c.textContent || '').replace(/\s+/g, ' ') : '';
      if (/읽|채웠|넣었|완료/.test(tx) && !/사진 한 장/.test(tx.slice(0, 30))) return short(tx.replace(/^.*?찍으면.*?됩니다\.?/, '').trim(), 20) || '촬영됨';
      return '사진 한 장이면 자동';
    });

    /* 실행 버튼 줄(전체 복사 · 홈택스 · 만능카메라)을 최종 문서(세금계산서 표) 위로 올린다 */
    var anchor = sheet;
    for (var i = 0; i < rows.length; i++) {
      body.insertBefore(rows[i], anchor);
    }

    var d3 = null;
    if (note) d3 = foldGroup([note], 'rf-sec-tax-note', '안내 · 홈택스 발행', function () { return '본인인증 후 [발행]만'; });

    /* 표식 — taxPaint 가 다시 그리면 사라지므로 그때 다시 접는다 */
    var mark = document.createElement('span');
    mark.className = 'rf-tax-top';
    mark.hidden = true;
    body.insertBefore(mark, body.firstChild);
    return true;
  }

  /* ══ ④ 내 차 등록 ════════════════════════════════════════════════════ */
  function crPhotoSum() {
    var n = qsa('#customer-reg-sheet .cr4-grid .cr4-slot.filled').length;
    return n ? n + ' / 4장' : '0 / 4장';
  }
  function crEmgSum() {
    var sel = qsa('#cr-syms .rg-sym.on, #cr-syms .rg-sym[aria-pressed="true"]');
    if (sel.length) return short(sel.map(function (b) { return String(b.textContent || '').trim(); }).join(' · '), 20);
    return '상황 선택 · 현재 위치 전송';
  }
  function buildCustReg() {
    var sheet = $('customer-reg-sheet');
    if (!sheet || sheet.getAttribute('data-rk-fold') === '674') return false;
    var photo = sheet.querySelector('#cr-photo');
    var voice = sheet.querySelector('#cr-voice');
    var emg = sheet.querySelector('.rg-emg');
    if (!photo && !voice && !emg) return false;

    if (photo) foldGroup([photo], 'rf-sec-cr-photo', '차량 4면 사진', crPhotoSum);
    if (voice) foldGroup([voice], 'rf-sec-cr-voice', '음성으로 내 차 정보 채우기', function () { return '말로 차량·연락처 입력'; });
    if (emg) foldGroup([emg], 'rf-sec-cr-emg', '긴급출동 바로 요청', crEmgSum);

    sheet.setAttribute('data-rk-fold', '674');
    return true;
  }

  /* ══ ⑤ 요약값 새로고침 ═══════════════════════════════════════════════ */
  var REFRESH = [];
  function collect(d) { if (d && d._sumFn) REFRESH.push(d); }
  function refreshAll() {
    REFRESH.length = 0;
    var ids = ['rf-sec-voice', 'rf-sec-cond', 'rf-sec-quick', 'rf-sec-extra', 'rf-sec-hint', 'rf-sec-htx', 'rf-sec-hint2', 'rf-sec-warn',
      'rf-sec-cn-lead', 'rf-sec-cn-voice', 'rf-sec-cn-info', 'rf-sec-cn-biz', 'rf-sec-cn-fee', 'rf-sec-cn-note', 'rf-sec-cn-agree', 'rf-sec-cn-rec',
      'rf-sec-tax-intro', 'rf-sec-tax-cert', 'rf-sec-tax-note',
      'rf-sec-cr-photo', 'rf-sec-cr-voice', 'rf-sec-cr-emg'];
    for (var i = 0; i < ids.length; i++) collect($(ids[i]));
    collect($('calc-dist-box')); collect($('calc-biz-bar'));
    for (var j = 0; j < REFRESH.length; j++) runSum(REFRESH[j]);
  }
  var tid = 0;
  function schedule() {
    if (tid) return;
    tid = setTimeout(function () { tid = 0; try { refreshAll(); } catch (e) {} }, 120);
  }

  /* 기본 접힘 — 문서 창을 새로 열 때마다 접힌 상태로 시작 */
  var wasOpen = '';
  function resetOnOpen() {
    var v = $('fold-view');
    if (!v || v.hidden) { wasOpen = ''; return; }
    var panel = v.getAttribute('data-panel') || '';
    var key = panel + '|' + (v.querySelector('#calc-box') ? 'calc' : (v.querySelector('#consent-box') ? 'consent' : 'other'));
    if (key === wasOpen) return;
    wasOpen = key;
    if (key.indexOf('calc') < 0 && key.indexOf('consent') < 0) return;
    var secs = qsa('#fold-view details.rk-sec, #calc-box #calc-dist-box, #calc-box #calc-biz-bar');
    for (var i = 0; i < secs.length; i++) secs[i].removeAttribute('open');
    try { var b = $('fv-body'); if (b) b.scrollTop = 0; } catch (e) {}
  }

  /* ══ ⑥ 순찰 — 문서 창이 열릴 때마다 한 번씩 접기 작업 ═══════════════ */
  function sweep() {
    try { resetOnOpen(); } catch (e0) {}
    try { if ($('calc-box')) buildCalc(); } catch (e1) {}
    try { if ($('consent-box')) buildConsent(); } catch (e2) {}
    try { if ($('rkd-tax-body')) buildTax(); } catch (e3) {}
    try { if ($('customer-reg-sheet') && $('customer-reg-sheet').querySelector('#cr-photo')) buildCustReg(); } catch (e4) {}
    try { refreshAll(); } catch (e5) {}
  }
  setInterval(sweep, 700);
  document.addEventListener('input', schedule, true);
  document.addEventListener('change', schedule, true);
  document.addEventListener('click', function () { setTimeout(schedule, 60); }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(sweep, 400); });
  else setTimeout(sweep, 400);

  window.rkDocFoldRefresh = function () { try { sweep(); } catch (e) {} };
})();
