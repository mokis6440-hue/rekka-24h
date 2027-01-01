/* m89853 — index.html L89853 에서 분리 (v621) */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }
  function visible(el) { return !!(el && !el.hidden && el.getClientRects && el.getClientRects().length); }
  function onScreen(el) {
    if (!visible(el)) return false;
    try {
      var r = el.getBoundingClientRect();
      return r.bottom > 8 && r.top < (window.innerHeight || 800) - 8;
    } catch (e) { return true; }
  }
  function val(id) { var e = $(id); return e ? String(e.value == null ? '' : e.value) : ''; }
  function put(id, v) { var e = $(id); if (e) e.value = v; return !!e; }
  function flat(s) { return String(s == null ? '' : s).toLowerCase().replace(/[\s.,!?~"'“”‘’·…ㆍ‥\-_/()\[\]]+/g, ''); }
  function toast(m) { try { if (typeof setToast === 'function') setToast(m); } catch (e) {} }
  function speak(m) { try { if (typeof say === 'function') say(m); } catch (e) {} }
  function bub(m) { try { if (typeof addBub === 'function') return addBub('ai', m); } catch (e) {} return null; }
  function snap(t) { try { if (typeof rkVfSnap === 'function' && t !== 'biz') rkVfSnap(t); } catch (e) {} }

  /* ══════════════════════════════════════════════════════════════════════
     ① 홈은 TV 영상 안쪽(#tv-wx)에만, 대화방(#rk-vs)은 레키 뒤 은은하게
     ══════════════════════════════════════════════════════════════════════ */
  function tvWxTidy() {
    var f = $('tv-frame'), w = $('tv-wx');
    if (!f || !w) return;
    if (w.parentNode !== f) { try { f.appendChild(w); } catch (e) {} }
  }
  try { tvWxTidy(); } catch (eTv0) {}

  /* ══════════════════════════════════════════════════════════════════════
     ② 폼(구난동의서 · 표준요금계산서 · 무료입점/업체 · 사업자정보) 말로 조작
     ══════════════════════════════════════════════════════════════════════ */
  var FM = {
    calc: {
      name: '표준요금계산서',
      checks: [
        { id: 'c-eq-win', label: '윈치 사용', syn: ['윈치', '윈치사용', '윈치요금', '윈치작업'] },
        { id: 'c-eq-crane', label: '크레인 등 구난장비', syn: ['크레인', '구난장비', '특수장비'] },
        { id: 'c-night', label: '야간 할증', syn: ['야간', '야간할증', '밤할증'] },
        { id: 'c-holi', label: '휴일 할증', syn: ['휴일', '공휴일'] },
        { id: 'c-hwy', label: '고속도로 할증', syn: ['고속도로', '고속할증'] },
        { id: 'c-wx', label: '악천후 할증', syn: ['악천후', '기상할증'] },
        { id: 'c-special', label: '특수·특장 할증', syn: ['특장', '특수차'] },
        { id: 'c-safe', label: '안전조치비', syn: ['안전조치', '안전비'] },
        { id: 'c-dolly', label: '돌리(토잉바)', syn: ['돌리', '토잉바', '인양바'] }
      ],
      texts: [
        { id: 'c-car', label: '차량번호', syn: ['차량번호', '차번', '차번호', '번호판'] },
        { id: 'c-model', label: '차종·톤수', syn: ['차종', '톤수'] },
        { id: 'c-km', label: '견인거리(km)', syn: ['견인거리', '거리', '킬로', 'km'] },
        { id: 'c-note', label: '비고', syn: ['비고', '메모'] },
        { id: 'c-etc-cost', label: '기타 비용', syn: ['기타비용', '추가비용', '별도비용'] }
      ],
      need: [
        { label: '차량번호', id: 'c-car' },
        { label: '차종·톤수', id: 'c-model' },
        { label: '견인거리(km)', id: 'c-km' }
      ],
      save: function () {
        try { if (typeof saveCalcPng === 'function') { saveCalcPng(); return '계산서 이미지를 만들어 저장 화면을 열었어요.'; } } catch (e) {}
        return '';
      },
      refresh: function () { try { if (typeof calcRender === 'function') calcRender(); } catch (e) {} }
    },
    consent: {
      name: '구난동의서',
      checks: [],
      texts: [
        { id: 'cn-car', label: '사고 차량 번호', syn: ['사고차량번호', '사고차량', '차량번호', '차번', '번호판'] },
        { id: 'cn-owner', label: '차주(운전자) 성명', syn: ['차주', '운전자', '성명'] },
        { id: 'cn-place', label: '사고 장소', syn: ['사고장소', '장소', '위치'] },
        { id: 'cn-truck', label: '구난형 차량 번호', syn: ['구난차량', '구난형차량', '기사차량'] },
        { id: 'cs-total', label: '구난 요금 총액', syn: ['총액', '요금총액', '구난요금', '요금'] },
        { id: 'cs-fee', label: '요금 세부 내역', syn: ['요금내역', '세부내역', '내역'] },
        { id: 'cn-note', label: '특이사항', syn: ['특이사항', '비고', '메모'] }
      ],
      need: [
        { label: '사고 차량 번호', id: 'cn-car' },
        { label: '차주(운전자) 성명', id: 'cn-owner' },
        { label: '사고 장소', id: 'cn-place' },
        { label: '구난형 차량 번호', id: 'cn-truck' },
        { label: '구난 요금 총액', id: 'cs-total' }
      ],
      save: function () {
        try { if (typeof consentPngOpen === 'function') { consentPngOpen('save'); return '동의서 이미지를 만들어 저장 화면을 열었어요.'; } } catch (e) {}
        return '';
      },
      refresh: function () { try { if (typeof consentRefresh === 'function') consentRefresh(); } catch (e) {} }
    },
    partner: {
      name: '무료 입점(업체) 등록',
      checks: [],
      texts: [
        { id: 'pt-name', label: '상호', syn: ['상호', '업체명', '가게이름'] },
        { id: 'pt-no', label: '사업자등록번호', syn: ['사업자등록번호', '사업자번호'] },
        { id: 'pt-ceo', label: '대표자', syn: ['대표자', '대표'] },
        { id: 'pt-mgr', label: '담당자', syn: ['담당자', '담당'] },
        { id: 'pt-tel', label: '연락처', syn: ['연락처', '전화번호', '전화'] },
        { id: 'pt-mobile', label: '휴대폰', syn: ['휴대폰', '핸드폰', '폰번호'] },
        { id: 'pt-email', label: '이메일', syn: ['이메일', '메일주소'] },
        { id: 'pt-addr', label: '사업장 주소', syn: ['사업장주소', '주소', '소재지'] },
        { id: 'pt-truck', label: '차량번호', syn: ['차량번호', '차번', '번호판'] },
        { id: 'pt-ton', label: '장비·톤수', syn: ['톤수', '장비'] },
        { id: 'pt-type', label: '업태', syn: ['업태'] },
        { id: 'pt-item', label: '종목', syn: ['종목'] }
      ],
      need: [
        { label: '상호', id: 'pt-name' },
        { label: '사업자등록번호', id: 'pt-no' },
        { label: '대표자', id: 'pt-ceo' },
        { label: '연락처(전화·휴대폰)', id: 'pt-tel-quick', alt: 'pt-mobile-quick' },
        { label: '이메일', id: 'pt-email', alt: 'pt-no-email' },
        { label: '사업장 주소', id: 'pt-addr' },
        { label: '업태', id: 'pt-type' },
        { label: '종목', id: 'pt-item' }
      ],
      save: function () {
        try { if (typeof prtSave === 'function') { prtSave(); return '등록을 저장했어요. 등록증 사진은 [사진 한 장 등록]으로 올리시면 자동 입력됩니다.'; } } catch (e) {}
        return '';
      },
      refresh: function () { try { if (typeof prtSavedView === 'function') prtSavedView(); } catch (e) {} }
    },
    biz: {
      name: '사업자 정보',
      checks: [],
      texts: [
        { id: 'bz2-name', label: '상호', syn: ['상호', '업체명'] },
        { id: 'bz2-no', label: '사업자등록번호', syn: ['사업자등록번호', '사업자번호'] },
        { id: 'bz2-ceo', label: '대표자', syn: ['대표자', '대표'] },
        { id: 'bz2-mgr', label: '담당자', syn: ['담당자'] },
        { id: 'bz2-tel', label: '연락처', syn: ['연락처', '전화번호', '전화'] },
        { id: 'bz2-addr', label: '사업장 소재지', syn: ['사업장소재지', '주소', '소재지'] },
        { id: 'bz2-type', label: '업태', syn: ['업태'] },
        { id: 'bz2-item', label: '종목', syn: ['종목'] }
      ],
      need: [
        { label: '상호', id: 'bz2-name' },
        { label: '대표자', id: 'bz2-ceo' },
        { label: '사업자등록번호', id: 'bz2-no' },
        { label: '연락처', id: 'bz2-tel' },
        { label: '사업장 소재지', id: 'bz2-addr' },
        { label: '업태', id: 'bz2-type' },
        { label: '종목', id: 'bz2-item' }
      ],
      save: function () {
        try { if (typeof saveBiz2 === 'function') { saveBiz2(); return '사업자 정보를 이 폰에 저장했어요.'; } } catch (e) {}
        return '';
      },
      refresh: function () { try { if (typeof bizSavedView === 'function') bizSavedView(); } catch (e) {} }
    }
  };

  var PENDING = {};      /* target → [{label, val}] */
  var askSave = '';      /* 저장 확인을 기다리는 폼 */
  var lastGuide = 0;

  function foldOpen() { return document.body.classList.contains('fold-open'); }
  /* 지금 말로 고칠 수 있는 폼 — 접힌 창(fold)이나 열린 등록 시트 안의 것만 */
  function openTarget() {
    if (visible($('partner-reg-sheet'))) return 'partner';
    var fv = $('fv-body');
    if (fv && foldOpen()) {
      if (visible($('consent-box')) && fv.contains($('consent-box'))) return 'consent';
      if (visible($('calc-box')) && fv.contains($('calc-box'))) return 'calc';
    }
    if (visible($('bz2-name'))) return 'biz';
    return '';
  }
  /* 한 문장에 여러 폼의 항목이 섞여도(계산서 안 사업자정보 등) 차례로 본다 */
  function applyTargets() {
    var t = openTarget();
    if (!t) return [];
    if (t === 'calc') return ['calc', 'biz'];
    return [t];
  }
  var lastTouch = '';
  function mark(t, label, v) {
    var a = PENDING[t] || (PENDING[t] = []);
    a.push({ label: label, val: v });
  }
  function markText(t) {
    var a = PENDING[t] || [];
    if (!a.length) return '지금 적힌 내용';
    var out = [], i;
    for (i = 0; i < a.length && i < 6; i++) out.push(a[i].label + ' ' + a[i].val);
    return out.join(' · ') + (a.length > 6 ? ' 외 ' + (a.length - 6) + '건' : '');
  }

  /* ── 필수 항목(순서) ── */
  function missList(t) {
    var d = FM[t], out = [], i;
    if (!d) return out;
    for (i = 0; i < d.need.length; i++) {
      var n = d.need[i], ok = !!String(val(n.id) || '').trim();
      if (!ok && n.alt) {
        var ae = $(n.alt);
        ok = !!(ae && (ae.type === 'checkbox' ? ae.checked : String(ae.value || '').trim()));
      }
      out.push({ label: n.label, id: n.id, ok: ok, order: i + 1 });
    }
    return out;
  }
  function focusField(id) {
    var e = $(id);
    if (!e) return false;
    /* 수동 입력칸이 접혀 있으면 먼저 펼친다(업체·고객등록 창) */
    try {
      var mp = e.closest ? e.closest('.rg-mpanel') : null;
      if (mp && (mp.hidden || getComputedStyle(mp).display === 'none')) {
        var kd = (e.closest('#partner-reg-sheet')) ? 'partner' : ((e.closest('#customer-reg-sheet')) ? 'cust' : '');
        if (kd && typeof window.rkManualSet === 'function') window.rkManualSet(kd, true);
      }
    } catch (x6) {}
    /* 접혀 있는 안내 박스(details) 안의 칸이면 먼저 펼친다 */
    try {
      var dt = e.closest ? e.closest('details') : null;
      if (dt && !dt.open) dt.open = true;
    } catch (x5) {}
    try { e.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x0) {}
    try { e.focus({ preventScroll: true }); } catch (x1) { try { e.focus(); } catch (x2) {} }
    try { e.style.boxShadow = '0 0 0 3px rgba(56,189,248,.75)'; setTimeout(function () { try { e.style.boxShadow = ''; } catch (x3) {} }, 2600); } catch (x4) {}
    return true;
  }
  function guideMissing(t, focus) {
    var miss = missList(t).filter(function (x) { return !x.ok; });
    var d = FM[t];
    if (!miss.length) return 0;
    var lines = [], i;
    for (i = 0; i < miss.length; i++) lines.push((i + 1) + '. ' + miss[i].label);
    try {
      bub('📋 ' + d.name + '에서 아직 비어 있는 칸이에요. 순서대로 채워 주세요.\n'
        + lines.join('\n')
        + '\n\n' + (focus !== false ? ('먼저 “' + miss[0].label + '” 칸으로 안내했어요.') : ''));
    } catch (e) {}
    speak('아직 ' + miss[0].label + '이 비어 있어요. 순서대로 ' + miss.length + '개만 채우면 저장할 수 있어요.');
    if (focus !== false) focusField(miss[0].id);
    return miss.length;
  }

  /* ── 말 속에서 항목·값 뽑기 ── */
  function collect(s, d) {
    var ms = [], i, j;
    function add(it, kind) {
      for (i = 0; i < it.syn.length; i++) {
        var sy = it.syn[i], from = 0, k;
        while ((k = s.indexOf(sy, from)) >= 0) {
          ms.push({ it: it, kind: kind, idx: k, len: sy.length });
          from = k + sy.length;
          if (ms.length > 80) return;
        }
      }
    }
    for (j = 0; j < d.checks.length; j++) add(d.checks[j], 'check');
    for (j = 0; j < d.texts.length; j++) add(d.texts[j], 'text');
    ms.sort(function (a, b) { return a.idx - b.idx || b.len - a.len; });
    var out = [], end = -1;
    for (i = 0; i < ms.length; i++) { if (ms[i].idx < end) continue; out.push(ms[i]); end = ms[i].idx + ms[i].len; }
    return out;
  }
  var OFF_RE = /(빼|빼줘|빼주세요|해제|꺼|꺼줘|끄|끄고|지워|지우|삭제|없애|제외|취소|미사용|안해|안해줘|off)/;
  var ON_RE = /(체크|켜|켜줘|넣|넣어|추가|포함|사용|선택|적용|on|해줘|해주세요|해라|으로|로)/;
  /* 숫자 칸(총액·거리·비용)은 "30만원"·"3만5천"도 숫자로 바꿔 넣는다 */
  function moneyNum(v) {
    var s = String(v || '').replace(/\s/g, '').replace(/,/g, '').replace(/원$/, '');
    if (!s) return null;
    if (/^\d+(?:\.\d+)?$/.test(s)) return Math.round(parseFloat(s));
    var eok = s.match(/(\d+(?:\.\d+)?)억/);
    var man = s.match(/(\d+(?:\.\d+)?)만/);
    var cheon = s.match(/(\d+(?:\.\d+)?)천/);
    var only = s.match(/(\d+(?:\.\d+)?)/);
    if (!eok && !man && !cheon) return only ? Math.round(parseFloat(only[1])) : null;
    var n = 0;
    if (eok) n += parseFloat(eok[1]) * 100000000;
    if (man) n += parseFloat(man[1]) * 10000;
    if (cheon) n += parseFloat(cheon[1]) * 1000;
    return Math.round(n);
  }
  var TAIL_RE = /(?:이라고|라고|으로|로)?\s*(?:수정해줘|수정해|수정|정정해줘|정정해|정정|변경해줘|변경|고쳐줘|고쳐|바꿔줘|바꿔|넣어줘|넣어주세요|넣어라|넣어|입력해줘|입력해|입력|적어줘|적어|기입해줘|기입|저장해줘|저장해|저장|해줘|해주세요|해라|줘|할게|합니다|이야|야)\s*$/;
  function valAfter(s, start, nextIdx) {
    var rest = s.slice(start, nextIdx > start ? nextIdx : undefined);
    rest = rest.replace(/^[\s:：,·\-]+/, '');
    rest = rest.replace(/^(?:은|는|이|가|을|를|의|에|에서|으로|로|랑|하고|하고는)\s*/, '');
    for (var k = 0; k < 4 && TAIL_RE.test(rest); k++) {
      var before = rest;
      rest = rest.replace(TAIL_RE, '');
      if (rest === before) break;
    }
    rest = rest.replace(/[\s,·]+$/, '').trim();
    return rest;
  }
  function fmApply(t, raw) {
    var d = FM[t];
    if (!d) return false;
    var s = String(raw || '');
    var ms = collect(s, d);
    if (!ms.length) return false;
    var hit = [], i;
    for (i = 0; i < ms.length; i++) {
      var m = ms[i], it = m.it;
      if (m.kind === 'check') {
        var win = s.slice(Math.max(0, m.idx - 6), m.idx + m.len + 14);
        var off = OFF_RE.test(win), on = ON_RE.test(win);
        if (!off && !on) continue;                 /* 동사가 없으면 건드리지 않는다 */
        var want = off ? false : true;
        var el = $(it.id);
        if (!el) continue;
        if (!!el.checked === want) { hit.push(it.label + (want ? ' 이미 체크돼 있어요' : ' 이미 해제돼 있어요')); continue; }
        snap(t);
        el.checked = want;
        try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (eEv) {}
        mark(t, it.label, want ? '체크' : '해제');
        hit.push(it.label + (want ? ' 체크했어요' : ' 해제했어요'));
      } else {
        var next = (i + 1 < ms.length) ? ms[i + 1].idx : s.length;
        var v = valAfter(s, m.idx + m.len, next);
        if (!v) continue;
        var elT = $(it.id);
        if (elT && String(elT.type || '') === 'number') {
          var nn = moneyNum(v);
          if (nn !== null) v = String(nn);
        }
        var cur = val(it.id);
        if (cur === v) { hit.push(it.label + ' ' + v + ' 그대로예요'); continue; }
        snap(t);
        put(it.id, v);
        if (t === 'partner' && it.id === 'pt-tel') put('pt-tel-quick', v);
        if (t === 'partner' && it.id === 'pt-mobile') put('pt-mobile-quick', v);
        if (t === 'partner' && it.id === 'pt-tel-quick') put('pt-tel', v);
        if (t === 'partner' && it.id === 'pt-mobile-quick') put('pt-mobile', v);
        mark(t, it.label, v);
        hit.push(it.label + ' ' + v + ' 넣었어요');
      }
    }
    try { if (d.refresh) d.refresh(); } catch (eR) {}
    if (!hit.length) return false;
    lastTouch = t;
    try { bub('📝 ' + hit.join('\n')); } catch (eB) {}
    speak(hit[0]);
    /* 순서 역전 — 앞 순서의 필수 칸이 비어 있으면 그 칸을 먼저 짚어 준다(등록 폼만) */
    if ((t === 'partner' || t === 'biz') && Date.now() - lastGuide > 8000) {
      var miss = missList(t).filter(function (x) { return !x.ok; });
      if (miss.length && miss[0].order < missList(t).length) { lastGuide = Date.now(); guideMissing(t, true); }
    }
    return true;
  }
  function isSaveAsk(s) { return /^(?:이거|이대로|이내용|지금|그대로|좀|다)?(?:저장|저장해|저장해줘|저장해주세요|저장할게|저장할래|저장해라|등록|등록해|등록해줘|등록할게|기록해|기록해줘)$/.test(s) || /(저장|등록)해\s*줘|(저장|등록)할까|(저장|등록)해\s*주세요/.test(s); }
  function isYes(s) {
    if (/^(?:응|네|예|그래|맞아|좋아|오케이|ok|ㅇㅇ|어|저장|저장해|등록해|해줘|확인|그렇게해|그렇게)(?:요|여)?$/.test(s)) return true;
    /* “응 저장해” · “네 등록해줘” · “그럼 저장” 처럼 붙여 말해도 확인으로 본다 */
    return /^(?:응|네|예|그래|좋아|오케이|ㅇㅇ|어|자|그럼|그러면|바로|이제|당연히)*(?:저장|등록|확인|해)(?:해|해줘|해주세요|하자|할게|해라)?$/.test(s);
  }
  function isNo(s) {
    if (/^(?:아니|아니야|아뇨|취소|안해|안할래|하지마|됐어|아직|됐습니다)(?:요|여)?$/.test(s)) return true;
    return /^(?:아니|아뇨|그냥|아직|일단)*(?:저장|등록)?(?:하지마|하지마세요|안해|안할래|취소|멈춰|그만)(?:요|여)?$/.test(s);
  }
  function isNeedAsk(s) { return /(빠진|빠졌|비어|누락|순서|뭐가더|더필요|다음칸|필수)/.test(s); }

  function fmSave(t) {
    var miss = missList(t).filter(function (x) { return !x.ok; });
    if (miss.length) { askSave = ''; guideMissing(t, true); return true; }
    var a = PENDING[t] || [];
    var sum = markText(t);
    askSave = t;
    var head = a.length
      ? ('저장하기 전에 바꾼 내용을 확인할게요.\n• ' + (a.length > 6 ? sum : a.map(function (x) { return x.label + ' ' + x.val; }).join('\n• ')) + '\n\n이대로 ' + FM[t].name + '에 저장할까요?')
      : ('지금 적힌 내용 그대로 ' + FM[t].name + '에 저장할까요?\n(' + sum + ')');
    try { bub('💾 ' + head + '\n\n저장하시려면 “응, 저장해”라고 말씀해 주세요.'); } catch (e) {}
    speak('저장할까요? 바꾼 내용은 ' + (a.length ? a.length + '건이에요. ' : '없어요. ') + '저장하시려면 응이라고 말씀해 주세요.');
    return true;
  }
  function fmDoSave(t) {
    var d = FM[t];
    if (!d) return false;
    askSave = '';
    var msg = '';
    try { msg = d.save ? String(d.save() || '') : ''; } catch (e) {}
    PENDING[t] = [];
    try { bub('✅ ' + d.name + ' 저장을 마쳤습니다.' + (msg ? '\n' + msg : '')); } catch (eB) {}
    speak(d.name + ' 저장을 마쳤습니다.');
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════
     ③ [레키가 읽어드려요] 버튼 제거 → "이 화면 읽어줘·설명해 줘"로 요약 안내
     ══════════════════════════════════════════════════════════════════════ */
  /* ══ v589(#84714) — ③ 읽기 버튼 정리 지시는 전면 취소됐다.
     [레키가 읽어드려요]·▶ 읽어주기 버튼은 모든 메뉴에서 원래대로 그대로 둔다(숨김·제거 없음). */
  function openSheetId() {
    var ids = (typeof RK_READ_SHEETS !== 'undefined' && RK_READ_SHEETS) ? RK_READ_SHEETS : [];
    var i, el;
    for (i = 0; i < ids.length; i++) {
      el = $(ids[i]);
      if (onScreen(el) && (el.querySelector('.rg-card, .tr-card, .cam-card, [role="document"]') || el.children.length)) return ids[i];
    }
    var more = ['cctv-player', 'calc-box', 'consent-box', 'partner-reg-sheet'];
    for (i = 0; i < more.length; i++) { el = $(more[i]); if (onScreen(el)) return more[i]; }
    return '';
  }
  function shorten(txt) {
    var t = String(txt || '').replace(/안녕하세요, 레키입니다!\s*/g, '');
    if (t.length <= 560) return t;
    var cut = t.slice(0, 560);
    var dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('\n'));
    if (dot > 320) cut = cut.slice(0, dot + 1);
    return cut + ' 자세한 내용은 화면에 있는 안내를 보시면 됩니다.';
  }
  function speakRead(text, sid) {
    var msg = shorten(text);
    if (!msg) return false;
    try { if (typeof rkReadStop === 'function') rkReadStop(); } catch (e0) {}
    try {
      if (typeof rkRead !== 'undefined' && typeof rkReadChunks === 'function' && typeof rkReadPlay === 'function') {
        var chunks = rkReadChunks(msg);
        rkRead.id = sid || 'read';
        rkRead.chunks = chunks;
        rkRead.cache = {};
        rkRead.token++;
        rkRead.on = true;
        rkRead.booting = true;
        try { if (typeof stopSpeaking === 'function') stopSpeaking(); } catch (e1) {}
        try { if (typeof rkSpeakMark === 'function') rkSpeakMark(600000); } catch (e2) {}
        try { if (typeof rkBgmDuck === 'function') rkBgmDuck('tts', true); } catch (e3) {}
        try { if (typeof rkHfSpeakBegin === 'function') rkHfSpeakBegin(); } catch (e4) {}
        rkReadPlay(0);
        return true;
      }
    } catch (e5) {}
    speak(msg);
    return true;
  }
  function sayScreen() {
    var sid = openSheetId();
    if (!sid) return false;
    var txt = '';
    try { if (typeof rkReadText === 'function') txt = rkReadText(sid); } catch (e) {}
    if (!txt) {
      var el = $(sid);
      txt = el ? String(el.textContent || '').replace(/\s+/g, ' ').trim() : '';
    }
    if (!txt) return false;
    try { bub('🔊 이 화면을 요약해서 읽어 드릴게요. (멈추려면 “그만”이라고 말씀해 주세요)'); } catch (eB) {}
    return speakRead(txt, sid);
  }
  function isReadAsk(s) {
    if (!/(화면|창|설명서|안내|이거|이것|여기|페이지)/.test(s) && !/^(읽어|읽어줘|읽어주세요|설명해|설명해줘|설명해주세요|요약해|요약해줘)$/.test(s)) return false;
    return /(읽어|읽어줘|읽어주세요|읽어라|읽기|설명해|설명해줘|설명해주세요|요약해|요약해줘|말해줘|말해주세요)/.test(s);
  }

  /* ══════════════════════════════════════════════════════════════════════
     ⑤ 확대·축소 — CCTV 전체화면(.rk-fs) · TV 확대(.tv-expanded) · 지도
     ══════════════════════════════════════════════════════════════════════ */
  var EXACT_BIG = /^(?:화면|영상|티비|tv|비디오|동영상|cctv|씨씨티비)?(?:좀|조금|더|한번|한단계)?(?:확대|확대해|확대해줘|크게|크게해|크게해줘|크게보여줘|키워|키워줘|늘려|늘려줘|전체화면|풀화면|넓게)$/;
  var EXACT_SMALL = /^(?:화면|영상|티비|tv|비디오|동영상|cctv|씨씨티비)?(?:좀|조금|더|한번|한단계)?(?:축소|축소해|축소해줘|작게|작게해|작게해줘|줄여|줄여줘|원래대로|원래|되돌려|되돌려줘|복귀|닫아줘)$/;
  function zoomRun(raw, s) {
    if (!document.getElementById('tv-frame') && !document.getElementById('cctv-player')) return false;
    if (/(볼륨|음량|소리|음악|브금|배경음|마이크|카메라|벨소리)/.test(s) && !/(화면|영상|cctv)/.test(s)) return false;
    var big = EXACT_BIG.test(s) || /(화면|영상|티비|tv|비디오|cctv|씨씨티비|지도|맵).*(확대|크게|키워|늘려|전체화면|넓게)/.test(s);
    var small = EXACT_SMALL.test(s) || /(화면|영상|티비|tv|비디오|cctv|씨씨티비|지도|맵).*(축소|작게|줄여|원래|되돌|복귀)/.test(s);
    if (!big && !small) return false;
    var want = big && !small ? true : (small && !big ? false : null);
    if (want === null) return false;
    var p = $('cctv-player');
    var cctvOn = !!(p && p.classList.contains('rk-fs'));
    var cctvOpen = cctvOn || onScreen($('cctv-stage')) || onScreen(p) || onScreen($('cctv-sheet'));
    if (cctvOpen && !/지도/.test(s)) {
      try { if (typeof rkCctvFull === 'function') rkCctvFull(want); } catch (e0) {}
      toast(want ? '📺 CCTV 영상을 화면 가득 크게 봐요. “원래대로”라고 하면 돌아와요.' : '↩ CCTV 영상을 원래 크기로 되돌렸어요.');
      speak(want ? 'CCTV 영상을 전체화면으로 크게 보여 드릴게요.' : 'CCTV 영상을 원래 크기로 되돌렸어요.');
      return true;
    }
    if (/지도|맵/.test(s) && typeof rkCmapFull === 'function') {
      try { rkCmapFull(want); } catch (e1) {}
      toast(want ? '🗺 지도를 화면 가득 크게 봐요.' : '↩ 지도를 원래 크기로 되돌렸어요.');
      return true;
    }
    try { if (typeof rkTvExpandTo === 'function') rkTvExpandTo(want); } catch (e2) {}
    toast(want ? '📺 영상을 화면 가득 크게 봐요. “원래대로”라고 하면 돌아와요.' : '↩ 영상을 원래 크기로 되돌렸어요.');
    speak(want ? '영상을 화면 가득 크게 보여 드릴게요.' : '영상을 원래 크기로 되돌렸어요.');
    return true;
  }

  /* ── 비음성 상태 5.5초 무조작 → 레키 미니 말풍선 1회 ── */
  var zTipTid = 0, zTipBound = false, zActive = false;
  function zTipSeen() { try { return sessionStorage.getItem('rk-v589-zoomtip') === '1'; } catch (e) { return false; } }
  function zTipMark() { try { sessionStorage.setItem('rk-v589-zoomtip', '1'); } catch (e) {} }
  function zTipHide() {
    try { clearTimeout(zTipTid); } catch (e) {}
    var el = $('rk-zoom-tip');
    if (el) el.classList.remove('on');
  }
  function zTipShow() {
    zActive = false;
    /* v604 — 신세계 대문(#rk-gate)에서는 이 안내 팝업을 띄우지 않는다(하단 3버튼을 가리므로) */
    try { if (document.body.classList.contains('rk-gate-on')) return; } catch (eGate) {}
    /* v609(#95003) — [전체 메뉴]가 열려 있으면 하단 다크 4칸을 가리지 않게 안내 팝업을 띄우지 않는다 */
    try { var ap = document.getElementById('rk-apps'); if (ap && !ap.hidden) return; } catch (eApps) {}
    try { if (document.body.classList.contains('rk-apps-on')) return; } catch (eApps2) {}
    if (zTipSeen()) return;
    if (document.body.classList.contains('chatting')) return;
    var vs = $('rk-vs');
    if (vs && !vs.hidden && (vs.className || '').indexOf('on') >= 0) return;
    if (document.hidden) return;
    if (!onScreen($('tv-frame'))) return;
    zTipMark();
    var el = $('rk-zoom-tip');
    if (!el) {
      el = document.createElement('div');
      el.id = 'rk-zoom-tip';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.innerHTML = '<img src="assets/rekki-mascot/rekki_hair_official.webp?v=600" alt="" aria-hidden="true">'
      + '<span>영상을 크게 보시려면 <b>“화면 확대해 줘”</b>라고 말해 보세요!</span>'
      + '<button type="button" aria-label="안내 닫기"></button>';
    var btn = el.querySelector('button');
    if (btn) btn.onclick = function (ev) { try { ev.stopPropagation(); } catch (e0) {} zTipHide(); };
    el.onclick = function (ev) { try { ev.stopPropagation(); } catch (e1) {} zTipHide(); };
    el.classList.add('on');
    clearTimeout(zTipTid);
    zTipTid = setTimeout(zTipHide, 12000);
  }
  function zTipRestart() {
    try { clearTimeout(zTipTid); } catch (e) {}
    if (!zActive) return;
    zTipTid = setTimeout(zTipShow, 5500);
  }
  function zTipBind() {
    if (zTipBound) return;
    zTipBound = true;
    var evs = ['touchstart', 'mousedown', 'keydown', 'scroll', 'input', 'wheel'];
    var on = function () {
      if (!zActive) return;
      var el = $('rk-zoom-tip');
      if (el && el.classList.contains('on')) { zTipHide(); return; }
      zTipRestart();
    };
    for (var i = 0; i < evs.length; i++) document.addEventListener(evs[i], on, { passive: true });
  }
  function zTipArm() {
    if (zTipSeen()) return;
    if (!onScreen($('tv-frame'))) return;
    zTipBind();
    zActive = true;
    zTipRestart();
  }
  /* 첫 화면(영상)이 실제로 보이는 순간에 맞춰 5.5초를 세기 시작한다 — 부팅 중에 세면 안내가 늦게 뜬다 */
  try {
    var zTries = 0;
    var zTick = setInterval(function () {
      zTries++;
      if (zActive || zTipSeen() || zTries > 40) { clearInterval(zTick); return; }
      var f = $('tv-frame');
      if (!f || !onScreen(f)) return;
      if (document.body.classList.contains('booting')) return;
      zTipArm();
      clearInterval(zTick);
    }, 400);
  } catch (eZT) {}

  /* ══════════════════════════════════════════════════════════════════════
     ⑥⑦ addBub 한 곳에서 — 3단계 글씨 규격 + 가이드 이미지 카드
     ══════════════════════════════════════════════════════════════════════ */
  var GUIDE = [
    { k: 'install', img: 'assets/opt/guide-install-720.webp', cap: '설치·시작 한눈에 보기', re: /(홈\s*화면|바로\s*저장|앱\s*설치|설치하|설치\s*방법|홈화면)/ },
    { k: 'cctv', img: 'assets/cctv-pamphlet-portrait.png', cap: '24시간 도로 CCTV 안내', re: /(cctv|씨씨티비|도로\s*영상|실시간\s*영상|교통\s*상황|도로\s*cctv)/ },
    { k: 'fee', img: 'assets/opt/guide-fee-720.webp', cap: '요금·비용안내 한눈에 보기', re: /(요금|견적|비용|계산서|요금표)/ },
    { k: 'photo', img: 'assets/opt/guide-photo-720.webp', cap: '사진·위치 한눈에 보기', re: /(카메라|사진|판독|분석|촬영)/ },
    { k: 'call', img: 'assets/opt/guide-call-720.webp', cap: '전화·문자·검색 한눈에 보기', re: /(전화|문자|연결|검색)/ },
    { k: 'role', img: 'assets/opt/guide-role-720.webp', cap: '고객·출동자·법인 한눈에 보기', re: /(입점|역할|업체\s*등록|사업자\s*등록|정회원|출동회원|출동\s*업체)/ },
    { k: 'talk', img: 'assets/opt/guide-talk-720.webp', cap: '대화·물어보기 한눈에 보기', re: /(음성|말로|대화|질문|물어보)/ }
  ];
  var guidePending = '';
  function guidePick(raw) {
    var t = String(raw || '').toLowerCase();
    if (!t || t.length > 90) return '';
    if (openTarget()) return '';
    var manual = /(사용법|이용\s*방법|사용\s*방법|어떻게|방법|설치|알려줘|알려\s*줘|뭐야|무엇|기능|안내|설명|보여줘|어디서|하려면|하는\s*법)/.test(t);
    if (!manual) return '';
    var i;
    for (i = 0; i < GUIDE.length; i++) if (GUIDE[i].re.test(t)) return GUIDE[i].k;
    return '';
  }
  function guideCard(key) {
    var g = null, i;
    for (i = 0; i < GUIDE.length; i++) if (GUIDE[i].k === key) g = GUIDE[i];
    if (!g) return;
    var log = $('v-log');
    if (!log) return;
    var old = $('rk-gcard-last');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var d = document.createElement('div');
    d.className = 'bub ai rk-gcard-bub';
    d.id = 'rk-gcard-last';
    d.innerHTML = '<figure class="rk-gcard">'
      + '<img src="' + g.img + '?v=589" alt="' + g.cap + '" loading="lazy" onclick="rkV589Guide(\'' + g.img + '\')">'
      + '<figcaption>' + g.cap + '</figcaption></figure>'
      + '<button type="button" class="rk-gcard-btn" onclick="rkV589Guide(\'' + g.img + '\')">🔍 이미지 크게 보기</button>';
    log.appendChild(d);
    try { log.scrollTop = log.scrollHeight; } catch (e0) {}
  }
  window.rkV589Guide = function (src) {
    try {
      var o = $('rk-gcard-zoom');
      if (!o) {
        o = document.createElement('div');
        o.id = 'rk-gcard-zoom';
        o.onclick = function () { o.classList.remove('on'); };
        document.body.appendChild(o);
      }
      o.innerHTML = '<img src="' + src + '?v=589" alt="앱 사용 안내 이미지">';
      o.classList.add('on');
    } catch (e) {}
  };

  function tierOf(el) {
    if (!el || !el.classList || el.classList.contains('hello')) return '';
    if (el.classList.contains('rk-gcard-bub')) return '';
    var t = String(el._fullText || el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t) return '';
    var urgent = /(긴급|지금|즉시|바로|위험|사고|출동|죽|다급|119|112|멈춰|경고)/.test(t);
    if (t.length <= 40 || (urgent && t.length <= 70)) return 'rk-t1';
    if (t.length <= 170) return 'rk-t2';
    return 'rk-t3';
  }
  function paintTier(el) {
    if (!el || !el.classList || !el.classList.contains('ai')) return;
    var k = tierOf(el);
    if (!k) return;
    el.classList.remove('rk-t1', 'rk-t2', 'rk-t3');
    el.classList.add(k);
  }
  function paintAll() {
    try {
      var bs = document.querySelectorAll('#v-log .bub.ai');
      for (var i = 0; i < bs.length; i++) paintTier(bs[i]);
    } catch (e) {}
  }

  try {
    var _addBub = window.addBub;
    if (typeof _addBub === 'function' && !_addBub.__rkV589) {
      var wrapped = function (kind, text) {
        var b = _addBub.apply(this, arguments);
        try {
          if (kind === 'ai' && b) {
            paintTier(b);
            var loading = !!(b._loading || (typeof rkIsLoadingText === 'function' && rkIsLoadingText(text)));
            if (!loading && text && String(text).trim()) {
              var g = guidePending;
              guidePending = '';
              if (g) setTimeout(function () { try { guideCard(g); } catch (e) {} }, 80);
            }
          }
        } catch (e0) {}
        return b;
      };
      wrapped.__rkV589 = 1;
      window.addBub = wrapped;
    }
  } catch (eWrap) {}

  /* ══════════════════════════════════════════════════════════════════════
     ④ 주변 소음·작은 목소리 — 2.5~3초 무인식이면 쿨다운 두고 재요청 안내
     ══════════════════════════════════════════════════════════════════════ */
  var RT = { dc: null, got: false, timer: 0, lastAt: 0, turn: 0, audioAt: 0 };
  function isNoiseText(t) {
    var s = String(t || '').replace(/[\s.,!?~]/g, '');
    if (!s || s.length <= 1) return true;
    return /^(어|음|아|에|그|저|야|흠|아이고|어어|아아|음음|으으|그그|뭐)$/.test(s);
  }
  function rtAnnounce(kind) {
    var now = Date.now();
    if (now - RT.lastAt < 15000) return;      /* 쿨다운 — 같은 안내를 연달아 하지 않는다 */
    RT.lastAt = now;
    RT.turn++;
    var msg = (kind === 'small' || RT.turn % 2 === 0)
      ? '목소리가 작아서 잘 안 들려요. 조금만 크게 말씀해 주세요!'
      : '주변이 시끄러워서 잘 안 들려요! 휴대폰을 가까이 대고 말씀해 주세요!';
    try { if (window.rkVsSub) window.rkVsSub('[wait] ' + msg); } catch (e0) {}
    try { if (window.rkVsAnnounce) window.rkVsAnnounce(msg); } catch (eA) {}
    toast('🎤 ' + msg);
    try {
      var dc = window.rkRtDc;
      if (typeof rkRtActive !== 'undefined' && rkRtActive && dc && dc.readyState === 1) {
        try { dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (e1) {}
        dc.send(JSON.stringify({
          type: 'conversation.item.create',
          item: {
            type: 'message', role: 'system',
            content: [{ type: 'input_text', text: '지금 고객에게 다음 문장을 그대로, 짧고 다정하게 한 번만 말하세요. 다른 말은 덧붙이지 마세요: "' + msg + '"' }]
          }
        }));
        dc.send(JSON.stringify({ type: 'response.create' }));
        return;
      }
    } catch (e2) {}
    speak(msg);
  }
  function rtAttach() {
    var dc = window.rkRtDc;
    if (!dc || dc.__rkV589 || dc.readyState > 2) return;
    dc.__rkV589 = 1;
    RT.dc = dc;
    try {
      dc.addEventListener('message', function (ev) {
        var m = null;
        try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (!m || !m.type) return;
        if (m.type === 'input_audio_buffer.speech_started') {
          RT.got = false;
          clearTimeout(RT.timer);
          RT.timer = setTimeout(function () { if (!RT.got) rtAnnounce('noise'); }, 2900);
        } else if (m.type === 'input_audio_buffer.speech_stopped') {
          clearTimeout(RT.timer);
          RT.timer = setTimeout(function () { if (!RT.got) rtAnnounce('noise'); }, 2600);
        } else if (m.type === 'output_audio_buffer.started') {
          RT.audioAt = Date.now();
        } else if (m.type === 'output_audio_buffer.stopped') {
          /* 레키 목소리가 끝난 순간 — 남은 자막도 그 지점에서 마무리되게 길이를 확정한다(#84624) */
          try {
            if (RT.audioAt && typeof window.rkV589SubSync === 'function') {
              var d = Math.max(300, Date.now() - RT.audioAt);
              window.rkV589SubSync(d);
            }
          } catch (eOb) {}
          RT.audioAt = 0;
        } else if (m.type === 'conversation.item.input_audio_transcription.completed') {
          RT.got = true;
          clearTimeout(RT.timer);
          if (isNoiseText(m.transcript)) rtAnnounce('small');
        } else if (m.type === 'conversation.item.input_audio_transcription.delta' && m.delta) {
          RT.got = true;
          clearTimeout(RT.timer);
        }
      });
    } catch (e) {}
  }
  try { setInterval(rtAttach, 900); } catch (eRT) {}

  /* ══════════════════════════════════════════════════════════════════════
     음성·글 한 곳 입구 — ask() 파이프라인이 가장 먼저 부른다
     ══════════════════════════════════════════════════════════════════════ */
  window.rkV589Cmd = function (text) {
    var raw = String(text == null ? '' : text).trim();
    if (!raw) return false;
    var s = flat(raw);
    if (!s || s.length > 60) return false;

    /* ⑤ 확대·축소 */
    try { if (zoomRun(raw, s)) return true; } catch (eZ) {}

    var ts = applyTargets();
    var t = (lastTouch && ts.indexOf(lastTouch) >= 0) ? lastTouch : (ts[0] || '');
    if (askSave && isYes(s)) return fmDoSave(askSave);
    if (askSave && isNo(s)) {
      askSave = '';
      try { bub('네, 저장하지 않고 그대로 두었어요. 더 고칠 곳은 “○○ 빼줘”처럼 말씀해 주세요.'); } catch (eN) {}
      speak('저장하지 않고 그대로 두었습니다.');
      return true;
    }
    if (t) {
      if (isNeedAsk(s)) { guideMissing(t, true); return true; }
      if (isSaveAsk(s)) return fmSave(t);
      for (var ti = 0; ti < ts.length; ti++) {
        try { if (fmApply(ts[ti], raw)) return true; } catch (eF) {}
      }
    }

    /* ⑦ 사용법 질문 → 알맞은 가이드 이미지 카드 (답변은 레키 가 하고 카드만 함께) */
    var g = guidePick(raw);
    if (g) { guidePending = g; return false; }

    /* ⑥ 말풍선 글씨 3단계 — 새 답변마다 다시 칠한다 */
    try { setTimeout(paintAll, 30); } catch (eP) {}
    return false;
  };

  /* ══════════════════════════════════════════════════════════════════════
     전화 대신 쓰는 공개 함수들
     ══════════════════════════════════════════════════════════════════════ */
  window.rkV589Miss = function (t) { return missList(t || openTarget() || 'partner'); };
  window.rkV589SayScreen = sayScreen;
  window.rkV589Paint = paintAll;
  window.rkV589Noise = rtAnnounce;      /* 소음·작은 목소리 안내(쿨다운 포함) — 검증용 공개 */


  /* ══════════════════════════════════════════════════════════════════════
     ⑪ (#84735 · #84740) 첫 화면 안내 음성 — 세션당 1회
        · 플레이 스토어 앱(PWA·TWA)은 부팅 시 자동 재생을 먼저 시도한다.
        · 일반 브라우저가 막으면 화면 첫 터치(pointerdown once)에서 1회 재생한다.
        · 그 첫 터치가 음성 대화 버튼이거나 음성 대화방이 열리면 안내를 즉시 멈추고
          다시 재생하지 않는다(실제 대화와 절대 겹치지 않게).
     ══════════════════════════════════════════════════════════════════════ */
  var WG = { a: null, played: false, armed: false, key: 'rk-welcome-guide-v589' };
  function wgSeen() { try { return sessionStorage.getItem(WG.key) === '1'; } catch (e) { return WG.played; } }
  function wgMark() { WG.played = true; try { sessionStorage.setItem(WG.key, '1'); } catch (e) {} }
  function wgVoiceOn() {
    try {
      var vs = $('rk-vs');
      if (vs && !vs.hidden && (vs.className || '').indexOf('on') >= 0) return true;
    } catch (e) {}
    try { if (typeof rkRtActive !== 'undefined' && rkRtActive) return true; } catch (e) {}
    try { if (typeof rkHfOn !== 'undefined' && rkHfOn) return true; } catch (e) {}
    try { if (typeof listening !== 'undefined' && listening) return true; } catch (e) {}
    try { if (typeof rkCamIsOpen === 'function' && rkCamIsOpen()) return true; } catch (e) {}
    return false;
  }
  function wgStop() {
    try { if (WG.a) { WG.a.onended = null; WG.a.pause(); WG.a.currentTime = 0; } } catch (e) {}
    try { if (typeof rkBgmDuck === 'function') rkBgmDuck('tts', false); } catch (e) {}
    wgMark();
  }
  function wgPlay() {
    /* ══ v607 (#94121) — 사장님: "처음에 없애기로 했잖아. 그냥 무음으로 보기만 하기로 했잖아."
       첫 화면 안내 음성(welcome-guide.mp3)은 이제 자동으로 틀지 않는다 — 말소리는
       [🎤 음성 대화]를 눌러 시작할 때만 나간다(회의 모드면 그때도 무음). ══ */
    wgMark();
    return false;
    /* eslint-disable no-unreachable */
    if (WG.played || wgSeen()) return false;
    if (wgVoiceOn()) { wgMark(); return false; }
    try {
      if (!WG.a) {
        WG.a = new Audio('assets/welcome-guide.mp3?v=589');
        WG.a.preload = 'auto';
        WG.a.setAttribute('playsinline', '');
      }
      try { WG.a.volume = (typeof rkGetVoiceVol === 'function') ? Math.max(0, Math.min(1, rkGetVoiceVol())) : 0.9; } catch (eV) {}
      WG.a.onended = function () {
        try { if (typeof rkBgmDuck === 'function') rkBgmDuck('tts', false); } catch (e) {}
        wgMark();
      };
      try { if (typeof rkBgmDuck === 'function') rkBgmDuck('tts', true); } catch (eD) {}
      var pr = WG.a.play();
      if (pr && pr.then) {
        pr.then(function () { wgMark(); }).catch(function () {
          try { if (typeof rkBgmDuck === 'function') rkBgmDuck('tts', false); } catch (e) {}
          wgArm();                      /* 자동 재생 차단 — 첫 터치를 기다린다 */
        });
      } else {
        wgMark();
      }
      return true;
    } catch (e) { wgArm(); return false; }
  }
  function wgArm() {
    if (WG.armed || WG.played || wgSeen()) return;
    WG.armed = true;
    var onFirst = function (ev) {
      try { document.removeEventListener('pointerdown', onFirst, true); } catch (e0) {}
      WG.armed = false;
      var t = ev && ev.target, voiceHit = false;
      try {
        voiceHit = !!(t && t.closest && t.closest(
          '#orb, .orb, .orb-zone, [onclick*="rkVs"], [onclick*="openVoice"], [onclick*="startListening"],' +
          ' [onclick*="rkTalk"], [onclick*="rkHf"], [onclick*="rkRt"], #rk-vs, .vs-eq'));
      } catch (e1) {}
      if (voiceHit || wgVoiceOn()) { wgStop(); return; }   /* 음성 대화로 바로 들어가면 안내는 하지 않는다 */
      wgPlay();
    };
    try { document.addEventListener('pointerdown', onFirst, true); } catch (e2) {}
  }
  /* 음성 대화가 시작되면(어떤 경로로든) 안내 음성은 즉시 멈춘다 */
  ['rkVsSync', 'rkVsSet', 'startListening', 'rkVoiceDialOpen'].forEach(function (n) {
    try {
      var f = window[n];
      if (typeof f !== 'function' || f.__rk585) return;
      var always = (n === 'rkVsSync' || n === 'startListening');
      var w = function () {
        try {
          if (always || wgVoiceOn() || (WG.a && !WG.a.paused)) wgStop();
        } catch (e) {}
        return f.apply(this, arguments);
      };
      w.__rk585 = 1;
      window[n] = w;
    } catch (e) {}
  });
  try {
    var vsBox = $('rk-vs');
    if (vsBox && window.MutationObserver) {
      new MutationObserver(function () {
        if (!vsBox.hidden) {
          try { if (WG.a && !WG.a.paused) wgStop(); } catch (e) {}
          try { zTipHide(); } catch (e2) {}      /* 대화방이 열리면 확대 안내 말풍선도 걷는다 */
        }
      }).observe(vsBox, { attributes: true, attributeFilter: ['hidden', 'class'] });
    }
  } catch (eM) {}
  /* 확인용(사용자에게는 보이지 않음) — 안내 음성 상태 */
  try {
    window.rkWelcomeGuide = {
      play: wgPlay, stop: wgStop,
      state: function () {
        return { played: WG.played, seen: wgSeen(),
                 playing: !!(WG.a && !WG.a.paused && !WG.a.ended),
                 t: WG.a ? Math.round(WG.a.currentTime * 100) / 100 : 0,
                 dur: WG.a ? Math.round((WG.a.duration || 0) * 100) / 100 : 0 };
      }
    };
  } catch (eDbg) {}

  /* 부팅 — PWA·스토어 앱이면 곧바로 시도, 막히면 첫 터치로 */
  try {
    setTimeout(function () {
      if (wgSeen() || wgVoiceOn()) return;
      wgPlay();
      wgArm();      /* 자동 재생이 성공해도 터치는 걸어 두지 않는다(played 면 스스로 빠진다) */
    }, 1600);
  } catch (eW) {}

  /* 처음 화면이 다 뜨면 글씨 규격·읽기 버튼 정리를 한 번 더 */
  try { setTimeout(function () { paintAll(); }, 2500); } catch (eF1) {}
})();