/* ══════════════════════════════════════════════════════════════════════════
   v669 (사장님 지시 2026-12-16) — 국토교통부 공식 표준계산서 양식
     · 「차량 견인·구난 운임 요금 표준계산서」 공식 서식을 24시 앱의
       표준요금계산서 작성 · PNG 저장 양식으로 1:1 그대로 옮겼다.
     · 기존 구형 표준요금표 산출 내역(c-out)·구형 PNG 양식은 이 양식으로 대체.
     · 요금계산기의 톤수·거리·출동유형·금액이 공식 양식표 칸에 자동으로 들어가고
       칸마다 직접 고칠 수 있다.
     · 자동 계산: 윈치사용료 = 구난장비사용료의 40%,
       소계 ①(할증적용 합) · 소계 ②(할증미적용 합) · 청구 합계(①+②) 실시간.
     · 기타 신고요금: 고객 협의 금액 · 현장 추가 비용(장비 투입·인력 추가 등)을
       산출내역·금액·비고 칸에 자동으로 채운다.
     · [우리 사업자 정보 채우기] · [사업자등록증 찍어 채우기](/api/vision) ·
       [손글씨] · [PNG 이미지 저장] · [공유].
     · 긴 글씨 자동 맞춤(글씨 축소 + 줄바꿈 + 칸 높이 확장) — 화면·PNG 공통.
     · 구난동의서 탭에도 사업자등록증·자동차등록증·손글씨 사진 인식 연결.
   이모지 금지 — 그림문자 없이 SVG/도형만.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkStdForm669) return;
  window.__rkStdForm669 = 1;

  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  /* v848 — 공급자 기본값에 특정 업체 정보를 박지 않는다. 처음에는 빈칸/안내(샘플 표시),
     가입·저장한 본인 사업자 정보가 있을 때만 그 정보로 채운다. */
  function savedOwnBiz() {
    var keys = ['rk_member_reg_v1', 'rk-partner-last-v1', 'rk_fleet_reg_v1', 'rk_biz_stamp', 'rk817c_biz_v1', 'rk819_biz_v1'];
    for (var i = 0; i < keys.length; i++) {
      try {
        var j = JSON.parse(localStorage.getItem(keys[i]) || 'null');
        if (!j || typeof j !== 'object') continue;
        var b = { no: String(j.bizNo || j.no || j.reg || ''), name: String(j.company || j.name || ''),
          ceo: String(j.ceo || ''), addr: String(j.bizAddr || j.addr || ''),
          type: String(j.bizType || j.type || j.uptae || ''), item: String(j.bizItem || j.item || j.jongmok || '') };
        if (b.name === '○○렉카') b.name = '';
        if (b.ceo === '홍길동') b.ceo = '';
        if (b.no === '000-00-00000') b.no = '';
        if (b.name || b.no) return b;
      } catch (e) {}
    }
    try { var bl = window.bizLoad ? window.bizLoad() : null; if (bl && (bl.name || bl.no)) return bl; } catch (e2) {}
    return null;
  }
  var SUPPLIER_KEYS = ['sno', 'sname', 'sceo', 'saddr', 'stype', 'sitem'];
  var CHK_OFF = String.fromCharCode(0x2610);
  var CHK_ON = String.fromCharCode(0x2611);

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function numOf(v) {
    var s = String(v == null ? '' : v).replace(/[^0-9]/g, '');
    var n = Number(s);
    return isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  }
  function comma(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function won0(n) { return comma(n) + '원'; }
  function r100(n) { return Math.round((Number(n) || 0) / 100) * 100; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function toast(t) { try { if (typeof window.setToast === 'function') window.setToast(t); } catch (e) {} }

  var S = {
    built: false, form: null,
    manual: { winch: false, supplier: false },
    bizSig: '', last: { sub1: 0, sub2: 0, total: 0 },
    fitTid: 0, ocrBusy: false, ocrKind: 'calc', ocrTarget: 'calc'
  };

  function el(k) {
    if (!S.form) S.form = $('rk-sf-form');
    return S.form ? S.form.querySelector('[data-sf="' + k + '"]') : null;
  }
  function val(k) {
    var e = el(k);
    if (!e) return '';
    return e.type === 'checkbox' ? !!e.checked : String(e.value || '').trim();
  }
  function setVal(k, v) {
    var e = el(k); if (!e) return;
    if (e.type === 'checkbox') { e.checked = !!v; return; }
    var s = v == null ? '' : String(v);
    if (e.value !== s) e.value = s;
    fitEl(e);
  }
  function setMoney(k, n) {
    var e = el(k); if (!e) return;
    var v = (n && Math.round(n)) ? Math.round(n).toLocaleString('ko-KR') : '';
    if (e.value !== v) e.value = v;
    fitEl(e);
  }
  function amtOf(k) { return numOf(val(k)); }

  /* ══ ① 공식 양식표 HTML ═══════════════════════════════════════════════ */
  function ta(k, cls, base, lines, extra) {
    return '<textarea data-sf="' + k + '" class="' + (cls || '') + '" rows="1" data-base="' + (base || 8.8)
      + '" data-lines="' + (lines || 1) + '"' + (extra ? ' ' + extra : '') + ' autocomplete="off" spellcheck="false"></textarea>';
  }
  function inp(k, cls, base, extra) {
    return '<input data-sf="' + k + '" class="' + (cls || '') + '" type="text" data-base="' + (base || 8.8) + '" data-lines="1"'
      + (extra ? ' ' + extra : '') + ' autocomplete="off" spellcheck="false">';
  }
  function money(k, base) {
    return '<input data-sf="' + k + '" class="money" type="text" inputmode="numeric" data-base="' + (base || 9) + '" data-min="6.2" data-lines="1" autocomplete="off">';
  }
  function rn(k, cls) {
    return '<input data-sf="' + k + '" class="rn ' + (cls || 'rn2') + '" type="text" inputmode="numeric" maxlength="' + (cls === 'rn4' ? 4 : (cls === 'rn3' ? 3 : 2)) + '" data-base="8.2" data-lines="1" autocomplete="off">';
  }
  function ck(k, label) {
    return '<label class="rk-sf-ck"><input type="checkbox" data-sf="' + k + '"><span>' + label + '</span></label>';
  }

  function formHtml() {
    return '<div class="rk-sf-tools">'
      + '<button type="button" class="rk-sf-tool main" data-sfa="ourbiz">우리 사업자 정보 채우기</button>'
      + '<button type="button" class="rk-sf-tool main" data-sfa="ocr">사업자등록증 찍어 채우기</button>'
      + '<button type="button" class="rk-sf-tool main" data-sfa="hand" aria-label="만능카메라 — 사업자등록증·자동차등록증·손글씨·종이문서 자동입력">'
      + '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-camera"/></svg><span>만능카메라</span></button>'
      + '<button type="button" class="rk-sf-tool teal" data-sfa="png">PNG 이미지 저장</button>'
      + '<button type="button" class="rk-sf-tool" data-sfa="share">공유</button>'
      + '</div>'
      + '<div class="rk-sf-ocrbar" id="rk-sf-ocrbar" hidden>'
      + '<button type="button" data-sfocr="cam">카메라로 사업자등록증 찍기</button>'
      + '<button type="button" data-sfocr="gal">앨범에서 사업자등록증 고르기</button>'
      + '<button type="button" data-sfocr="x">닫기</button>'
      + '<span class="rk-sf-ocrstate" id="rk-sf-ocrstate" role="status" aria-live="polite"></span>'
      + '<input type="file" id="rk-sf-cert-cam" accept="image/*" capture="environment" hidden>'
      + '<input type="file" id="rk-sf-cert-gal" accept="image/*" hidden>'
      + '</div>'
      + '<div class="rk-sf-paper" id="rk-sf-form">'
      + '<div class="rk-sf-title"><span>차량 견인·구난 운임 요금 표준계산서</span></div>'
      + '<div class="rk-sf-headrow">'
      + '<label><b>보험사 :</b><span class="rk-sf-hfill">' + ta('ins', '', 9.2, 1, 'maxlength="40"') + '</span></label>'
      + '<label><b>접수 번호 :</b><span class="rk-sf-hfill">' + ta('recv', '', 9.2, 1, 'maxlength="40"') + '</span></label>'
      + '</div>'
      /* ── 피견인차 / 공급자 두 표 ── */
      + '<div class="rk-sf-top">'
      + '<table class="rk-sf-party rk-sf-towed"><colgroup><col style="width:11%"><col style="width:27%"><col></colgroup><tbody>'
      + '<tr><th rowspan="4" class="v">피견인차</th><th class="k">견인일자 :</th>'
      + '<td><span class="sf-dt">' + rn('ty', 'rn4') + '<span class="u">년</span>' + rn('tm', 'rn2') + '<span class="u">월</span>' + rn('td', 'rn2') + '<span class="u">일</span></span></td></tr>'
      + '<tr><th class="k">차 명 :</th><td>' + ta('tname', '', 8.8, 2, 'maxlength="60"') + '</td></tr>'
      + '<tr><th class="k">차량번호 :</th><td>' + inp('tcar', '', 8.8, 'maxlength="20"') + '</td></tr>'
      + '<tr><th class="k">연 락 처 :</th><td>' + inp('ttel', '', 8.8, 'type="tel" maxlength="24"') + '</td></tr>'
      + '</tbody></table>'
      + '<table class="rk-sf-party rk-sf-supp"><colgroup><col style="width:11%"><col style="width:24%"><col><col style="width:16%"><col style="width:24%"></colgroup><tbody>'
      + '<tr><th rowspan="4" class="v">공급자</th><th class="k">등록번호</th><td colspan="3">' + inp('sno', '', 8.8, 'maxlength="20"') + '</td></tr>'
      + '<tr><th class="k">상 호</th><td>' + ta('sname', '', 8.8, 2, 'maxlength="40"') + '</td><th class="k2">대표자</th><td>' + ta('sceo', '', 8.8, 1, 'maxlength="20"') + '</td></tr>'
      + '<tr><th class="k">사업장소재지</th><td colspan="3">' + ta('saddr', '', 8.4, 2, 'maxlength="120"') + '</td></tr>'
      + '<tr><th class="k">업 태</th><td>' + ta('stype', '', 8.4, 2, 'maxlength="30"') + '</td><th class="k2">종목</th><td>' + ta('sitem', '', 8.4, 2, 'maxlength="40"') + '</td></tr>'
      + '</tbody></table>'
      + '</div>'
      /* ── 견인차 박스 ── */
      + '<div class="rk-sf-truck">'
      + '<div class="rk-sf-vlabel">견인차</div>'
      + '<div class="rk-sf-tbody">'
      + '<div class="rk-sf-trow">'
      + '<label class="rk-sf-cell"><span class="bull">○</span><span class="lb">차량번호 :</span>' + ta('trcar', '', 8.6, 1, 'maxlength="20"') + '</label>'
      + '<label class="rk-sf-cell"><span class="bull">○</span><span class="lb">작업자(운송종사자)명 :</span>' + ta('worker', '', 8.6, 1, 'maxlength="20"') + '</label>'
      + '</div>'
      + '<div class="rk-sf-trow three">'
      + '<label class="rk-sf-cell"><span class="bull">○</span><span class="lb">견인지 :</span>' + ta('from', '', 8.6, 1, 'maxlength="60"') + '</label>'
      + '<label class="rk-sf-cell"><span class="bull">○</span><span class="lb">경유지 :</span>' + ta('via', '', 8.6, 1, 'maxlength="60"') + '</label>'
      + '<label class="rk-sf-cell"><span class="bull">○</span><span class="lb">도착지 :</span>' + ta('to', '', 8.6, 1, 'maxlength="60"') + '</label>'
      + '</div>'
      + '<div class="rk-sf-trow col">'
      + '<div class="rk-sf-cell dtline"><span class="bull">○</span><span class="lb">견인시작일시 :</span><span class="u">20</span>' + rn('s1y', 'rn2') + '<span class="u">년</span>' + rn('s1m', 'rn2') + '<span class="u">월</span>' + rn('s1d', 'rn2') + '<span class="u">일</span>' + rn('s1h', 'rn2') + '<span class="u">시</span>' + rn('s1mi', 'rn2') + '<span class="u">분</span></div>'
      + '<div class="rk-sf-cell dtline"><span class="bull">○</span><span class="lb">견인도착일시 :</span><span class="u">20</span>' + rn('e1y', 'rn2') + '<span class="u">년</span>' + rn('e1m', 'rn2') + '<span class="u">월</span>' + rn('e1d', 'rn2') + '<span class="u">일</span>' + rn('e1h', 'rn2') + '<span class="u">시</span>' + rn('e1mi', 'rn2') + '<span class="u">분</span></div>'
      + '</div>'
      + '</div></div>'
      /* ── 본 표 ── */
      + '<table class="rk-sf-tbl"><colgroup><col style="width:5.6%"><col style="width:14.8%"><col style="width:47.8%"><col style="width:16%"><col style="width:15.8%"></colgroup>'
      + '<thead><tr><th colspan="2">구 분</th><th>산출내역</th><th>금 액</th><th>비 고</th></tr></thead>'
      + '<tbody>'
      /* 할증적용 */
      + '<tr><td rowspan="4" class="v">할증적용</td><th>견인운임</th><td class="calcc">'
      + '<div class="rk-sf-line rk-sf-wline"><span class="bull">○</span><span class="lb">피견인차 차량중량(공차상태) :</span>'
      + '<span class="sf-win">' + inp('weight', 'rn sf-win-in', 8.8, 'maxlength="6"') + '<span class="u">t</span></span></div>'
      + '<div class="rk-sf-line rk-sf-secline"><span class="lb sf-seclb">(구간 :</span>'
      + '<span class="sf-secbox">' + ta('section', '', 8.8, 1, 'maxlength="30"') + '</span><span class="u sf-secrp">)</span></div>'
      + '<div class="rk-sf-line"><span class="bull">○</span><span class="lb">견인거리 :</span>' + inp('km', 'rn3', 8.8, 'maxlength="6"') + '<span class="u">km</span></div>'
      + '</td><td class="amtc">' + money('towAmt') + '</td><td class="notec">' + ta('towNote', '', 8.4, 2, 'maxlength="40"') + '</td></tr>'
      + '<tr><th>하체작업비</th><td class="calcc">'
      + '<div class="rk-sf-line"><span class="bull">○</span><span class="lb">작업내용 :</span>' + ta('bodyText', '', 8.8, 2, 'maxlength="120"') + '</div>'
      + '</td><td class="amtc">' + money('bodyAmt') + '</td><td class="notec">' + ta('bodyNote', '', 8.4, 2, 'maxlength="40"') + '</td></tr>'
      + '<tr><th>안전조치비</th><td class="calcc">'
      + '<div class="rk-sf-line"><span class="bull">○</span><span class="lb">내용 :</span>' + ta('safetyText', '', 8.8, 2, 'maxlength="120"') + '</div>'
      + '</td><td class="amtc">' + money('safetyAmt') + '</td><td class="notec">' + ta('safetyNote', '', 8.4, 2, 'maxlength="40"') + '</td></tr>'
      + '<tr><th>할증료</th><td class="calcc">'
      + '<div class="rk-sf-line"><span class="bull">○</span><span class="lb">할증 항목 :</span>' + ta('surItems', '', 8.8, 2, 'maxlength="100"') + '</div>'
      + '<div class="rk-sf-line"><span class="bull">○</span><span class="lb">할증률 :</span>' + ta('surRate', '', 8.8, 1, 'maxlength="60"') + '</div>'
      + '</td><td class="amtc">' + money('surAmt') + '</td><td class="notec">' + ta('surNote', '', 8.4, 2, 'maxlength="40"') + '</td></tr>'
      + '<tr class="sub"><td colspan="3" class="sub-lab">소 계 ①</td><td class="amtc out" data-out="sub1">0원</td><td class="notec">' + ta('sub1Note', '', 8.4, 1, 'maxlength="40"') + '</td></tr>'
      /* 할증미적용 */
      + '<tr><td rowspan="5" class="v">할증미적용</td><th>구난장비사용료<small>(기본 4시간)</small></th><td class="calcc">'
      + '<div class="rk-sf-line rk-sf-ckrow"><span class="bull">○</span><span class="lb">구난상태 :</span><span class="brk">[</span>' + ck('st_전복', '전복') + '<span class="brk">,</span>' + ck('st_전도', '전도') + '<span class="brk">,</span>' + ck('st_추락', '추락') + '<span class="brk">]</span></div>'
      + '<div class="rk-sf-line"><span class="bull">○</span><span class="lb">사용시간 :</span>' + ta('rescueTime', '', 8.8, 1, 'maxlength="60"') + '</div>'
      + '</td><td class="amtc">' + money('rescueAmt') + '</td><td class="notec guide">해당사항<br>체크</td></tr>'
      + '<tr><th>윈치사용료<small>(구난장비사용료의 40%)</small></th><td class="calcc">'
      + '<div class="rk-sf-line"><span class="bull">○</span><span class="lb">작업내용 :</span>' + ta('winchText', '', 8.8, 2, 'maxlength="120"') + '</div>'
      + '</td><td class="amtc"><div class="amtwrap">' + money('winchAmt') + '<button type="button" class="rk-sf-auto-tag" data-sfa="winchauto" title="구난장비사용료의 40%로 자동 계산">40% 자동</button></div></td><td class="notec">' + ta('winchNote', '', 8.4, 2, 'maxlength="40"') + '</td></tr>'
      + '<tr><th>견인장비사용료<small>(돌리)</small></th><td class="calcc">'
      + '<div class="rk-sf-line rk-sf-ckrow"><span class="bull">○</span><span class="lb">적용기준 :</span><span class="brk">[</span>' + ck('dl_4륜', '4륜') + '<span class="brk">,</span>' + ck('dl_전륜', '전륜') + '<span class="brk">,</span>' + ck('dl_후륜', '후륜') + '<span class="brk">,</span>' + ck('dl_전자', '전자브레이크') + '<span class="brk">]</span></div>'
      + '</td><td class="amtc">' + money('dollyAmt') + '</td><td class="notec guide">해당사항<br>체크</td></tr>'
      + '<tr><th>보관료<small>(일당)</small></th><td class="calcc">'
      + '<div class="rk-sf-line"><span class="bull">○</span><span class="lb">입고일시 :</span>' + ta('storeIn', '', 8.8, 1, 'maxlength="40"') + '</div>'
      + '<div class="rk-sf-line"><span class="bull">○</span><span class="lb">총 (</span>' + inp('storeDays', 'rn2', 8.8, 'maxlength="3"') + '<span class="lb">)일간 보관</span></div>'
      + '</td><td class="amtc">' + money('storeAmt') + '</td><td class="notec">' + ta('storeNote', '', 8.4, 2, 'maxlength="40"') + '</td></tr>'
      + '<tr><th>기타 신고요금</th><td class="calcc">'
      + ta('etcText', 'etc-text', 8.8, 3, 'maxlength="300" placeholder="고객 협의 금액 · 현장 추가 비용(장비 투입·인력 추가 등)"')
      + '</td><td class="amtc">' + money('etcAmt') + '</td><td class="notec">' + ta('etcNote', '', 8.4, 2, 'placeholder="협의·현장 추가" maxlength="60"') + '</td></tr>'
      + '<tr class="sub"><td colspan="3" class="sub-lab">소 계 ②</td><td class="amtc out" data-out="sub2">0원</td><td class="notec">' + ta('sub2Note', '', 8.4, 1, 'maxlength="40"') + '</td></tr>'
      + '<tr class="grand"><td colspan="3" class="grand-lab">청구 합계<small>(소계 ①+②)</small></td><td class="amtc out" data-out="total">0원</td><td class="notec">' + ta('totalNote', '', 8.4, 1, 'maxlength="40"') + '</td></tr>'
      + '</tbody></table>'
      + '<div class="rk-sf-foot">- 11 -</div>'
      + '</div>'
      + '<p class="rk-sf-hint">공식 양식 그대로 — 요금계산기의 톤수·거리·금액이 저절로 들어가고, 칸마다 직접 고칠 수 있어요. 윈치사용료는 구난장비사용료의 40%로 자동 계산되고, 소계 ①·②·청구 합계도 바로바로 다시 계산됩니다.</p>';
  }

  function build() {
    var out = $('c-out');
    if (!out) return false;
    if (!S.built || !$('rk-sf-form')) {
      out.innerHTML = formHtml();
      out.classList.add('rk-sf-wrap');
      S.form = $('rk-sf-form');
      S.built = true;
      bindForm();
    }
    return true;
  }

  /* ══ ② 글씨 자동 맞춤 (auto-fit) ═══════════════════════════════════════ */
  function baseFont(e) {
    var b = parseFloat(e.getAttribute('data-base') || '0');
    if (b) return b;
    if (e.classList.contains('money')) return 9;
    if (e.tagName === 'TEXTAREA') return 8.8;
    return 8.8;
  }
  function fitEl(e) {
    if (!e || e.type === 'checkbox') return;
    var base = baseFont(e);
    var min = parseFloat(e.getAttribute('data-min') || '0') || Math.max(6.2, base * 0.7);
    var maxLines = parseFloat(e.getAttribute('data-lines') || '0') || (e.tagName === 'TEXTAREA' ? 2 : 1);
    var text = String(e.value || '');
    var len = text.length;
    var w = e.clientWidth || e.offsetWidth || 0;
    var size = base;
    if (!len) size = base;
    else if (w > 4) {
      for (size = base; size > min; size -= 0.5) {
        var cpl = Math.max(3, Math.floor(w / (size * 0.98)));
        var lines = 0;
        var parts = text.split('\n');
        for (var i = 0; i < parts.length; i++) lines += Math.max(1, Math.ceil(parts[i].length / cpl));
        if (lines <= maxLines) break;
      }
      if (size < min) size = min;
    } else {
      /* 숨김 상태(폭 0) — 글자 수로만 대략 맞춘다 */
      var byLen = len <= maxLines * 9 ? base : (len <= maxLines * 18 ? Math.max(min, base - 1.5) : min);
      size = byLen;
    }
    if (e.style.fontSize !== size + 'px') e.style.fontSize = size + 'px';
    if (e.tagName === 'TEXTAREA') {
      if (w > 4) {
        e.style.height = 'auto';
        var sh = e.scrollHeight;
        e.style.height = Math.max(Math.ceil(size * 1.35), sh + 1) + 'px';
      } else {
        /* 숨김 상태에서도 대략 높이를 잡아 둔다(보일 때 다시 맞춘다) */
        var cpl2 = Math.max(8, Math.floor(150 / (size * 0.98)));
        var ln2 = Math.max(1, Math.ceil(len / cpl2));
        e.style.height = Math.max(Math.ceil(size * 1.35), Math.ceil(ln2 * size * 1.32) + 1) + 'px';
      }
    }
  }
  function fitAll() {
    if (!S.form) return;
    var els = S.form.querySelectorAll('textarea[data-sf], input[data-sf]:not([type="checkbox"])');
    for (var i = 0; i < els.length; i++) fitEl(els[i]);
  }
  function fitSoon() {
    if (S.fitTid) return;
    S.fitTid = setTimeout(function () { S.fitTid = 0; try { fitAll(); } catch (e) {} }, 50);
  }

  /* ══ ③ 자동 계산 ════════════════════════════════════════════════════════ */
  function readAmounts() {
    return {
      towAmt: amtOf('towAmt'), bodyAmt: amtOf('bodyAmt'), safetyAmt: amtOf('safetyAmt'), surAmt: amtOf('surAmt'),
      rescueAmt: amtOf('rescueAmt'), winchAmt: amtOf('winchAmt'), dollyAmt: amtOf('dollyAmt'),
      storeAmt: amtOf('storeAmt'), etcAmt: amtOf('etcAmt')
    };
  }
  function setOut(key, n) {
    var e = S.form ? S.form.querySelector('[data-out="' + key + '"]') : null;
    if (e) e.textContent = won0(n);
  }
  function recalc() {
    if (!S.form) return;
    var a = readAmounts();
    if (!S.manual.winch) {
      var auto = a.rescueAmt > 0 ? r100(a.rescueAmt * 0.4) : 0;
      if (a.winchAmt !== auto) { setMoney('winchAmt', auto); a.winchAmt = auto; }
    }
    var tag = S.form.querySelector('.rk-sf-auto-tag');
    if (tag) { tag.textContent = S.manual.winch ? '직접 입력' : '40% 자동'; tag.classList.toggle('manual', !!S.manual.winch); }
    var sub1 = a.towAmt + a.bodyAmt + a.safetyAmt + a.surAmt;
    var sub2 = a.rescueAmt + a.winchAmt + a.dollyAmt + a.storeAmt + a.etcAmt;
    var total = sub1 + sub2;
    S.last = { sub1: sub1, sub2: sub2, total: total };
    setOut('sub1', sub1); setOut('sub2', sub2); setOut('total', total);
    try { if (typeof window.htxRender === 'function' && window.__rkStdHooks) window.htxRender(); } catch (e) {}
    return S.last;
  }
  window.rkStdTotals = function () { return S.last; };
  window.rkStdFormEl = function () { return S.form; };

  /* ══ ④ 요금계산기 → 공식 양식표 자동 채움 ═══════════════════════════════ */
  function fmtRoute(route) {
    var parts = String(route || '').split(/\s*(?:→|⇒|->|>|~|부터\s*|에서\s*경유\s*|경유\s*)\s*/)
      .map(function (s) { return String(s || '').replace(/^\s+|\s+$/g, ''); }).filter(Boolean);
    if (parts.length === 1) parts = String(route).split(/\s+-\s+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (parts.length >= 3) return { from: parts[0], via: parts.slice(1, parts.length - 1).join(' · '), to: parts[parts.length - 1] };
    if (parts.length === 2) return { from: parts[0], via: '', to: parts[1] };
    if (parts.length === 1) return { from: parts[0], via: '', to: '' };
    return null;
  }
  function cleanCarName(model) {
    var s = String(model || '').trim();
    if (!s) return '';
    var parts = s.split(/\s*[|｜]\s*/);
    return parts[0] || '';
  }
  function typeOfModel(model) {
    try {
      if (typeof window.pfqParse !== 'function') return '';
      var st = window.pfqParse(model || '');
      var arr = [st.type].concat(st.typeExtra || []).filter(Boolean);
      return arr.join(' ');
    } catch (e) { return ''; }
  }
  function parseStamp(stamp) {
    var m = String(stamp || '').match(/(\d{4})-(\d{1,2})-(\d{1,2})(?:\s+(\d{1,2}):(\d{1,2}))?/);
    if (!m) return null;
    return { y: m[1], m: pad2(Number(m[2])), d: pad2(Number(m[3])), h: m[4] != null ? pad2(Number(m[4])) : '', mi: m[5] != null ? pad2(Number(m[5])) : '' };
  }
  function bizSigOf(b) {
    try { return JSON.stringify(b || {}); } catch (e) { return ''; }
  }

  function syncFromCalc() {
    if (!S.form) return;
    var r, i, f, fb;
    try { r = window.calcData(); } catch (e) { return; }
    if (!r) return;
    i = (r.s || 1) - 1;
    try { fb = window.FEE && window.FEE[i]; } catch (e0) { fb = null; }

    var st = parseStamp(r.stamp);
    if (st) {
      setVal('ty', st.y); setVal('tm', Number(st.m)); setVal('td', Number(st.d));
      setVal('s1y', st.y.slice(2)); setVal('s1m', Number(st.m)); setVal('s1d', Number(st.d));
      if (st.h) { setVal('s1h', Number(st.h)); setVal('s1mi', st.mi ? Number(st.mi) : 0); }
    }

    setVal('tname', cleanCarName(r.carModel));
    setVal('tcar', r.carNo || '');
    if (r.route) {
      var rt = fmtRoute(r.route);
      if (rt) { setVal('from', rt.from); setVal('via', rt.via); setVal('to', rt.to); }
    }
    var typ = typeOfModel(r.carModel);
    if (typ) setVal('towNote', typ);

    var wm = String(r.carModel || '').match(/(\d+(?:\.\d+)?)\s*톤/);
    setVal('weight', wm ? wm[1] : '');
    if (fb) setVal('section', fb.name + ' (' + fb.range + ')');
    setVal('km', (function () { try { return kmTxt(r.km); } catch (e) { return String(r.km); } })());

    setMoney('towAmt', r.fare);
    setMoney('bodyAmt', r.hb);
    setVal('bodyText', r.hb ? (r.hbFromHandle ? '후방견인 핸들고정작업 (하체작업)' : '하체작업 (에어공급·챔버해제 등)') : '');
    setMoney('safetyAmt', r.safeFee);
    setVal('safetyText', r.safeFee ? '안전조치' : '');
    setMoney('surAmt', r.adjSum);
    var names = [], rates = [], rateSum = 0;
    for (var ai = 0; ai < (r.adjs || []).length; ai++) {
      var ak = String(r.adjs[ai].k || '').replace(/\s*할증\s*\d+%/, '').replace(/\s+/g, ' ').trim();
      if (ak) names.push(ak);
      rates.push(r.adjs[ai].r + '%');
      rateSum += Number(r.adjs[ai].r) || 0;
    }
    setVal('surItems', names.join(' · '));
    setVal('surRate', rates.length ? rates.join(' + ') + (rates.length > 1 ? ' (합계 ' + rateSum + '%)' : '') : '');

    var craneAmt = 0;
    if (r.craneOn) {
      try { craneAmt = (window.FEE[i].crane + (r.eqHours || 0) * window.CRANE_HOUR[i]) * (r.eqCount || 1); } catch (e1) { craneAmt = 0; }
    }
    setMoney('rescueAmt', craneAmt);
    setVal('rescueTime', r.craneOn ? ('4시간' + (r.eqHours ? ' + ' + r.eqHours + '시간' : '') + (r.eqCount > 1 ? ' × ' + r.eqCount + '대' : '')) : '');
    setVal('winchText', r.winchOn ? ('윈치 사용' + (r.winchCount > 1 ? ' ' + r.winchCount + '대' : '')) : '');
    S.manual.winch = false;   /* 계산기 값이 바뀌면 윈치 40% 자동으로 다시 */
    setMoney('dollyAmt', r.dolly);
    setMoney('storeAmt', r.store);
    setVal('storeDays', r.storeDays ? r.storeDays : '');
    if (r.storeRate) { if (!val('storeNote') || /^1일 /.test(val('storeNote'))) setVal('storeNote', '1일 ' + won0(r.storeRate)); }
    else if (/^1일 /.test(val('storeNote'))) setVal('storeNote', '');
    setMoney('etcAmt', r.etcSum);
    setVal('etcText', r.note ? r.note : (r.etcSum ? '현장 추가 비용' : ''));
    if (r.etcSum && !S.manual.etcNote) setVal('etcNote', '고객 협의·현장 추가');

    /* 사업자(내 사업자 저장값) — 저장값이 바뀌었거나 공급자 칸을 손대지 않았을 때만 */
    try {
      var b = null;
      try { b = window.bizLoad ? window.bizLoad() : null; } catch (e2) { b = null; }
      var sig = bizSigOf(b);
      if (b && (b.name || b.no) && (!S.manual.supplier || sig !== S.bizSig)) {
        setVal('sno', b.no || '');
        setVal('sname', b.name || '');
        setVal('sceo', b.ceo || '');
        setVal('saddr', b.addr || '');
        setVal('stype', b.type || '');
        setVal('sitem', b.item || '');
        if (b.truck && !val('trcar')) setVal('trcar', b.truck);
        if (b.ceo && !val('worker')) setVal('worker', b.ceo);
        S.bizSig = sig;
        S.manual.supplier = false;
      }
    } catch (e3) {}

    recalc();
    fitSoon();
  }

  /* ══ ⑤ 값 읽기 (텍스트·PNG 공용) ═══════════════════════════════════════ */
  function readModel() {
    var a = readAmounts();
    function dstr(y, m, d) {
      var out = [];
      if (y) out.push(/^\d{2}$/.test(y) ? '20' + y : y);
      return (out.length ? out.join('') + '년 ' : '') + (m ? Number(m) + '월 ' : '') + (d ? Number(d) + '일' : '');
    }
    function dtstr(y, m, d, h, mi) {
      var any = y || m || d || h || mi;
      if (!any) return '';
      var s = '20' + (y || '  ') + '년 ' + (m ? pad2(Number(m)) : '  ') + '월 ' + (d ? pad2(Number(d)) : '  ') + '일 ';
      s += (h ? pad2(Number(h)) : '  ') + '시 ' + (mi ? pad2(Number(mi)) : '  ') + '분';
      return s;
    }
    var m = {
      ins: val('ins'), recv: val('recv'),
      tdate: dstr(val('ty'), val('tm'), val('td')), tname: val('tname'), tcar: val('tcar'), ttel: val('ttel'),
      sno: val('sno'), sname: val('sname'), sceo: val('sceo'), saddr: val('saddr'), stype: val('stype'), sitem: val('sitem'),
      trcar: val('trcar'), worker: val('worker'), from: val('from'), via: val('via'), to: val('to'),
      start: dtstr(val('s1y'), val('s1m'), val('s1d'), val('s1h'), val('s1mi')),
      end: dtstr(val('e1y'), val('e1m'), val('e1d'), val('e1h'), val('e1mi')),
      weight: val('weight'), section: val('section'), km: val('km'),
      towAmt: a.towAmt, towNote: val('towNote'),
      bodyAmt: a.bodyAmt, bodyText: val('bodyText'), bodyNote: val('bodyNote'),
      safetyAmt: a.safetyAmt, safetyText: val('safetyText'), safetyNote: val('safetyNote'),
      surAmt: a.surAmt, surItems: val('surItems'), surRate: val('surRate'), surNote: val('surNote'),
      rescueAmt: a.rescueAmt, rescueTime: val('rescueTime'),
      st: { '전복': !!val('st_전복'), '전도': !!val('st_전도'), '추락': !!val('st_추락') },
      winchAmt: a.winchAmt, winchText: val('winchText'), winchNote: val('winchNote'),
      dollyAmt: a.dollyAmt,
      dl: { '4륜': !!val('dl_4륜'), '전륜': !!val('dl_전륜'), '후륜': !!val('dl_후륜'), '전자브레이크': !!val('dl_전자') },
      storeAmt: a.storeAmt, storeIn: val('storeIn'), storeDays: val('storeDays'), storeMemo: val('storeMemo'), storeNote: val('storeNote'),
      etcAmt: a.etcAmt, etcText: val('etcText'), etcNote: val('etcNote'),
      sub1Note: val('sub1Note'), sub2Note: val('sub2Note'), totalNote: val('totalNote'),
      sub1: S.last.sub1, sub2: S.last.sub2, total: S.last.total
    };
    return m;
  }

  function amtTxt(n) { return n ? comma(n) + '원' : ''; }
  function chkStr(opts, onmap) {
    var out = [];
    for (var i = 0; i < opts.length; i++) out.push((onmap[opts[i]] ? CHK_ON : CHK_OFF) + ' ' + opts[i]);
    return out.join(', ');
  }

  function stdText() {
    var m = readModel();
    var L = [];
    L.push('차량 견인·구난 운임 요금 표준계산서');
    L.push('보험사 : ' + (m.ins || '') + '    접수 번호 : ' + (m.recv || ''));
    L.push('');
    L.push('[피견인차] 견인일자 : ' + (m.tdate || '') + ' / 차명 : ' + (m.tname || '') + ' / 차량번호 : ' + (m.tcar || '') + ' / 연락처 : ' + (m.ttel || ''));
    L.push('[공급자] 등록번호 : ' + (m.sno || '') + ' / 상호 : ' + (m.sname || '') + ' / 대표자 : ' + (m.sceo || '') + ' / 사업장소재지 : ' + (m.saddr || '') + ' / 업태 : ' + (m.stype || '') + ' / 종목 : ' + (m.sitem || ''));
    L.push('[견인차] 차량번호 : ' + (m.trcar || '') + ' / 작업자(운송종사자)명 : ' + (m.worker || '') + ' / 견인지 : ' + (m.from || '') + (m.via ? ' / 경유지 : ' + m.via : '') + ' / 도착지 : ' + (m.to || ''));
    L.push('  견인시작일시 : ' + (m.start || '') + ' / 견인도착일시 : ' + (m.end || ''));
    L.push('');
    L.push('■ 할증적용');
    L.push('· 견인운임 : 피견인차 차량중량(공차상태) ' + (m.weight || '') + 't (구간: ' + (m.section || '') + ') / 견인거리 ' + (m.km || '') + 'km — ' + amtTxt(m.towAmt));
    L.push('· 하체작업비 : ' + (m.bodyText || '') + ' — ' + amtTxt(m.bodyAmt));
    L.push('· 안전조치비 : ' + (m.safetyText || '') + ' — ' + amtTxt(m.safetyAmt));
    L.push('· 할증료 : ' + (m.surItems || '') + (m.surRate ? ' / ' + m.surRate : '') + ' — ' + amtTxt(m.surAmt));
    L.push('소계 ① : ' + won0(m.sub1));
    L.push('■ 할증미적용');
    L.push('· 구난장비사용료(기본 4시간) : 구난상태 [' + chkStr(['전복', '전도', '추락'], m.st).replace(new RegExp(CHK_OFF, 'g'), '□').replace(new RegExp(CHK_ON, 'g'), '■') + '] / 사용시간 ' + (m.rescueTime || '') + ' — ' + amtTxt(m.rescueAmt));
    L.push('· 윈치사용료(구난장비사용료의 40%) : ' + (m.winchText || '') + ' — ' + amtTxt(m.winchAmt));
    L.push('· 견인장비사용료(돌리) : ' + chkStr(['4륜', '전륜', '후륜', '전자브레이크'], m.dl).replace(new RegExp(CHK_OFF, 'g'), '□').replace(new RegExp(CHK_ON, 'g'), '■') + ' — ' + amtTxt(m.dollyAmt));
    L.push('· 보관료(일당) : 입고일시 ' + (m.storeIn || '') + ' / 총 (' + (m.storeDays || '') + ')일간 보관 — ' + amtTxt(m.storeAmt));
    L.push('· 기타 신고요금 : ' + (m.etcText || '') + (m.etcNote ? ' (' + m.etcNote + ')' : '') + ' — ' + amtTxt(m.etcAmt));
    L.push('소계 ② : ' + won0(m.sub2));
    L.push('청구 합계 (소계 ①+②) : ' + won0(m.total));
    try { if (typeof window.bizLines === 'function') { var bl = window.bizLines(); if (bl && bl.length) L.push('작성 : ' + bl.join(' · ')); } } catch (e) {}
    return L.join('\n');
  }

  /* ══ ⑥ PNG — 공식 양식표 A4 세로 (1240 × 1754) ═════════════════════════ */
  function renderStdPng(m) {
    var FT = '"Noto Sans CJK KR","Noto Sans KR","Malgun Gothic","Apple SD Gothic Neo",sans-serif';
    var W = 1240, A4H = 1754, MX = 60;
    var CW = W - MX * 2;                                 /* 1120 */
    var meas = document.createElement('canvas').getContext('2d');

    function font(px, wt) { return (wt || '500') + ' ' + px + 'px ' + FT; }
    function wrap(text, maxW, px, wt) {
      meas.font = font(px, wt);
      var out = [], s = String(text == null ? '' : text).replace(/\r/g, '');
      var paras = s.split('\n');
      for (var pi = 0; pi < paras.length; pi++) {
        var p = paras[pi];
        if (!p) { out.push(''); continue; }
        var cur = '';
        for (var i = 0; i < p.length; i++) {
          var ch = p[i];
          if (cur && meas.measureText(cur + ch).width > maxW) { out.push(cur); cur = ch; }
          else cur += ch;
        }
        if (cur) out.push(cur);
      }
      return out.length ? out : [''];
    }
    function fit(text, maxW, ml, base, min, wt) {
      var px = Math.max(min, base);
      for (; px > min; px -= 1) {
        var ls = wrap(text, maxW, px, wt);
        if (ls.length <= ml) return { px: px, lines: ls };
      }
      return { px: min, lines: wrap(text, maxW, min, wt) };
    }

    /* 표 하나를 먼저 배치하고(줄 높이 계산) → 줄 높이 확정 후 그리기 */
    function planGrid(cols, rows, opt) {
      opt = opt || {};
      var K = opt.K || 1;
      var minRowH = (opt.minRowH || 44) * K;
      var padX = (opt.padX != null ? opt.padX : 8) * K;
      var padY = (opt.padY != null ? opt.padY : 4) * K;
      var nR = rows.length, nC = cols.length;
      var rowHs = [], r, c;
      var cells = [];                                       /* 평탄화한 칸 목록 */
      for (r = 0; r < nR; r++) {
        var arr = rows[r] || [];
        var off = 0;
        for (c = 0; c < arr.length; c++) {
          var cell = arr[c];
          if (!cell) continue;
          if (cell.skip) { off += (cell.skip | 0) || 1; continue; }
          var cs = cell.cs || 1, rs = cell.rs || 1;
          var w = 0;
          for (var q = 0; q < cs && off + q < nC; q++) w += cols[off + q];
          var bg = cell.bg || null;
          var rec = { r: r, c: off, cs: cs, rs: rs, w: w, h: 0, cell: cell, bg: bg };
          if (!cell.vb && rs === 1) {
            rec.lay = layoutCell(cell, w - padX * 2, K);
            rec.needH = rec.lay.height + padY * 2;
          }
          cells.push(rec);
          off += cs;
        }
      }
      for (r = 0; r < nR; r++) rowHs.push(minRowH);
      for (var ci = 0; ci < cells.length; ci++) {
        var cc = cells[ci];
        if (cc.needH && cc.rs === 1 && cc.needH > rowHs[cc.r]) rowHs[cc.r] = cc.needH;
      }
      if (opt.rowHs) { for (r = 0; r < nR; r++) if (opt.rowHs[r] > rowHs[r]) rowHs[r] = opt.rowHs[r]; }
      var yTop = [], y = 0;
      for (r = 0; r < nR; r++) { yTop.push(y); y += rowHs[r]; }
      for (ci = 0; ci < cells.length; ci++) {
        var c2 = cells[ci];
        if (c2.rs > 1) {
          var hh = 0;
          for (r = c2.r; r < c2.r + c2.rs && r < nR; r++) hh += rowHs[r];
          c2.h = hh;
          if (c2.cell.vb) c2.lay = null;
        } else c2.h = rowHs[c2.r];
      }
      return { cols: cols, rows: rows, rowHs: rowHs, yTop: yTop, cells: cells, totalH: y, opt: opt, K: K, padX: padX, padY: padY };

      function layoutCell(cell, maxW, K2) {
        var o = { lines: [], px: [], align: cell.align || 'left', lh: 0, height: 0 };
        var base = (cell.sz || 19) * K2, min = Math.max(8, (cell.mn || 12) * K2);
        var wt = cell.b || '500';
        var entries = cell.lines ? cell.lines : [cell.t == null ? '' : String(cell.t)];
        var ml = cell.ml || 1;
        var maxPx = 0;
        for (var i = 0; i < entries.length; i++) {
          var ft = fit(String(entries[i] == null ? '' : entries[i]), maxW, ml, base, min, wt);
          o.px.push(ft.px);
          for (var j = 0; j < ft.lines.length; j++) o.lines.push(ft.lines[j]);
          if (ft.px > maxPx) maxPx = ft.px;
        }
        o.pxAll = maxPx;
        o.lh = Math.round(maxPx * 1.34);
        o.height = Math.max(o.lh, o.lines.length * o.lh);
        /* 줄마다 다른 글씨 크기를 쓰지 않고 줄별 px를 기억한다 */
        o.perLinePx = [];
        for (var k = 0; k < entries.length; k++) {
          var ft2 = fit(String(entries[k] == null ? '' : entries[k]), maxW, ml, base, min, wt);
          for (var j2 = 0; j2 < ft2.lines.length; j2++) o.perLinePx.push(ft2.px);
        }
        return o;
      }
    }

    function drawGrid(ctx, g, x0, y0, K) {
      var i, r, c;
      ctx.save();
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'miter';
      for (i = 0; i < g.cells.length; i++) {
        var cc = g.cells[i], cell = cc.cell;
        var cx = x0, colsX = g.cols;
        for (var q = 0; q < cc.c; q++) cx += colsX[q];
        var cy = y0 + g.yTop[cc.r];
        var cw = cc.w, ch = cc.h;
        if (cc.bg || cell.bg) { ctx.fillStyle = cell.bg || cc.bg; ctx.fillRect(cx, cy, cw, ch); }
        if (cc.rs > 1 && cell.vb) continue;               /* 세로 글씨는 글자 그리기 단계에서 */
        /* 칸 안 글씨 */
        var lay = cc.lay;
        if (lay && lay.lines.length) {
          var totalH = lay.lines.length * lay.lh;
          var ty = cy + (ch - totalH) / 2 + lay.lh / 2;
          for (var li = 0; li < lay.lines.length; li++) {
            var px = lay.perLinePx[li] || lay.pxAll;
            ctx.font = font(px, cell.b || '500');
            ctx.fillStyle = cell.color || '#0f172a';
            ctx.textAlign = lay.align === 'right' ? 'right' : (lay.align === 'center' ? 'center' : 'left');
            var tx = lay.align === 'right' ? (cx + cw - g.padX) : (lay.align === 'center' ? (cx + cw / 2) : (cx + g.padX));
            ctx.fillText(lay.lines[li], tx, ty + li * lay.lh);
          }
          ctx.textAlign = 'left';
        }
      }
      /* 칸 테두리 */
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = Math.max(1.2, 1.7 * K);
      for (i = 0; i < g.cells.length; i++) {
        var c3 = g.cells[i];
        var xx = x0;
        for (var q2 = 0; q2 < c3.c; q2++) xx += g.cols[q2];
        var yy = y0 + g.yTop[c3.r], ww = c3.w, hh = c3.h;
        ctx.strokeRect(xx, yy, ww, hh);
      }
      /* 세로 글씨 헤더 */
      for (i = 0; i < g.cells.length; i++) {
        var c4 = g.cells[i];
        if (!(c4.rs > 1 && c4.cell.vb)) continue;
        var vx = x0;
        for (var q3 = 0; q3 < c4.c; q3++) vx += g.cols[q3];
        var vy = y0 + g.yTop[c4.r], vw = c4.w, vh = c4.h;
        var txt = String(c4.cell.t || '');
        var base = (c4.cell.sz || 20) * K;
        var n = txt.length;
        var px2 = Math.min(base, Math.floor((vh - 16 * K) / Math.max(1, n)) - 2);
        if (px2 < 11 * K) px2 = 11 * K;
        ctx.font = font(px2, c4.cell.b || '800');
        ctx.fillStyle = c4.cell.color || '#0c4a6e';
        ctx.textAlign = 'center';
        var step = px2 + 3 * K;
        var sy = vy + vh / 2 - (n - 1) * step / 2;
        for (var k = 0; k < n; k++) ctx.fillText(txt[k], vx + vw / 2, sy + k * step);
        ctx.textAlign = 'left';
      }
      ctx.restore();
    }

    /* ── 전체 배치 계산 ── */
    function compose(K) {
      var padK = K;
      var y = Math.round(54 * K);
      var model = { K: K, y0: y };
      model.titlePx = Math.round(35 * K);
      model.titleH = Math.round(58 * K);
      model.headPx = Math.round(21 * K);
      model.headH = Math.round(42 * K);
      model.topY = y + model.titleH + model.headH + Math.round(6 * K);
      /* 위 두 표 */
      var gap = Math.round(14 * K);
      var leftW = Math.round((CW - gap) * 0.45), rightW = CW - gap - leftW;
      var lcols = [Math.round(46 * K), Math.round(leftW * 0.30), 0]; lcols[2] = leftW - lcols[0] - lcols[1];
      var rcols = [Math.round(46 * K), Math.round(rightW * 0.165), Math.round(rightW * 0.42), Math.round(rightW * 0.11), 0];
      rcols[4] = rightW - rcols[0] - rcols[1] - rcols[2] - rcols[3];
      var lRows = [
        [{ t: '견인일자 :', b: '700', align: 'center', sz: 17, mn: 12 }, { t: m.tdate || '        년     월     일', sz: 18, mn: 11, ml: 2 }],
        [{ t: '차 명 :', b: '700', align: 'center', sz: 17, mn: 12 }, { t: m.tname || '', sz: 18, mn: 11, ml: 2 }],
        [{ t: '차량번호 :', b: '700', align: 'center', sz: 17, mn: 12 }, { t: m.tcar || '', sz: 18, mn: 11, ml: 1 }],
        [{ t: '연 락 처 :', b: '700', align: 'center', sz: 17, mn: 12 }, { t: m.ttel || '', sz: 18, mn: 11, ml: 1 }]
      ];
      var lall = [[{ t: '피견인차', vb: 1, rs: 4, bg: '#eff6ff', color: '#0c4a6e', b: '800', sz: 20 }].concat(lRows[0]),
        [{ t: '견인일자 :', b: '700', align: 'center', sz: 17, mn: 12 }, { t: m.tdate || '', sz: 18, mn: 11, ml: 2 }],
        [{ t: '차 명 :', b: '700', align: 'center', sz: 17, mn: 12 }, { t: m.tname || '', sz: 18, mn: 11, ml: 2 }],
        [{ t: '차량번호 :', b: '700', align: 'center', sz: 17, mn: 12 }, { t: m.tcar || '', sz: 18, mn: 11, ml: 1 }],
        [{ t: '연 락 처 :', b: '700', align: 'center', sz: 17, mn: 12 }, { t: m.ttel || '', sz: 18, mn: 11, ml: 1 }]];
      /* rowspan 셀은 첫 줄에만 넣고 나머지 줄은 그 줄 첫 칸부터 시작한다 */
      var leftRows = [
        [{ t: '피견인차', vb: 1, rs: 4, bg: '#eff6ff', color: '#0c4a6e', b: '800', sz: 20 }, { t: '견인일자 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.tdate || '        년     월     일', sz: 18, mn: 11, ml: 2 }],
        [{ t: '차 명 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.tname || '', sz: 18, mn: 11, ml: 2 }],
        [{ t: '차량번호 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.tcar || '', sz: 18, mn: 11, ml: 1 }],
        [{ t: '연 락 처 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.ttel || '', sz: 18, mn: 11, ml: 1 }]
      ];
      var rightRows = [
        [{ t: '공급자', vb: 1, rs: 4, bg: '#fff5f5', color: '#7c2d12', b: '800', sz: 20 }, { t: '등록번호', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 11 }, { t: m.sno || '', cs: 3, sz: 18, mn: 11, ml: 1 }],
        [{ t: '상 호', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 11 }, { t: m.sname || '', sz: 18, mn: 11, ml: 2 }, { t: '대표자', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 11 }, { t: m.sceo || '', sz: 18, mn: 11, ml: 1 }],
        [{ t: '사업장소재지', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 16, mn: 10, ml: 2 }, { t: m.saddr || '', cs: 3, sz: 18, mn: 11, ml: 2 }],
        [{ t: '업 태', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 11 }, { t: m.stype || '', sz: 18, mn: 11, ml: 2 }, { t: '종목', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 11 }, { t: m.sitem || '', sz: 18, mn: 11, ml: 2 }]
      ];
      /* 빈칸 표시용 셀 정리 — rowspan 이 있는 줄은 칸 수가 1개 적다 */
      var lg = planGrid(lcols, [
        [{ t: '견인일자 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.tdate || '        년     월     일', sz: 18, mn: 11, ml: 2 }],
        [{ skip: 1 }, { t: '차 명 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.tname || '', sz: 18, mn: 11, ml: 2 }],
        [{ skip: 1 }, { t: '차량번호 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.tcar || '', sz: 18, mn: 11, ml: 1 }],
        [{ skip: 1 }, { t: '연 락 처 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.ttel || '', sz: 18, mn: 11, ml: 1 }]
      ], { K: K, minRowH: 43, padX: 8, padY: 4 });
      var rg = planGrid(rcols, [
        [{ t: '등록번호', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sno || '', cs: 3, sz: 18, mn: 11, ml: 1 }],
        [{ skip: 1 }, { t: '상 호', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sname || '', sz: 18, mn: 11, ml: 2 }, { t: '대표자', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sceo || '', sz: 18, mn: 11, ml: 1 }],
        [{ skip: 1 }, { t: '사업장소재지', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 16, mn: 9, ml: 2 }, { t: m.saddr || '', cs: 3, sz: 18, mn: 11, ml: 2 }],
        [{ skip: 1 }, { t: '업 태', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.stype || '', sz: 18, mn: 11, ml: 2 }, { t: '종목', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sitem || '', sz: 18, mn: 11, ml: 2 }]
      ], { K: K, minRowH: 43, padX: 8, padY: 4 });
      var rowHs = [];
      for (var ri = 0; ri < 4; ri++) rowHs.push(Math.max(lg.rowHs[ri], rg.rowHs[ri]));
      lg = planGrid(lcols, [
        [{ t: '견인일자 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.tdate || '        년     월     일', sz: 18, mn: 11, ml: 2 }],
        [{ skip: 1 }, { t: '차 명 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.tname || '', sz: 18, mn: 11, ml: 2 }],
        [{ skip: 1 }, { t: '차량번호 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.tcar || '', sz: 18, mn: 11, ml: 1 }],
        [{ skip: 1 }, { t: '연 락 처 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.ttel || '', sz: 18, mn: 11, ml: 1 }]
      ], { K: K, minRowH: 43, padX: 8, padY: 4, rowHs: rowHs });
      rg = planGrid(rcols, [
        [{ t: '등록번호', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sno || '', cs: 3, sz: 18, mn: 11, ml: 1 }],
        [{ skip: 1 }, { t: '상 호', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sname || '', sz: 18, mn: 11, ml: 2 }, { t: '대표자', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sceo || '', sz: 18, mn: 11, ml: 1 }],
        [{ skip: 1 }, { t: '사업장소재지', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 16, mn: 9, ml: 2 }, { t: m.saddr || '', cs: 3, sz: 18, mn: 11, ml: 2 }],
        [{ skip: 1 }, { t: '업 태', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.stype || '', sz: 18, mn: 11, ml: 2 }, { t: '종목', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sitem || '', sz: 18, mn: 11, ml: 2 }]
      ], { K: K, minRowH: 43, padX: 8, padY: 4, rowHs: rowHs });
      /* 왼쪽 표에 피견인차 세로 헤더를 첫 줄에 끼워 넣는다(칸 폭은 [vhead, label, value] 3열) */
      var lcols3 = lcols;   /* [vhead, label, value] */
      var leftWithV = planGrid(lcols3, [
        [{ t: '피견인차', vb: 1, rs: 4, bg: '#eff6ff', color: '#0c4a6e', b: '800', sz: 20 }, { t: '견인일자 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.tdate || '        년     월     일', sz: 18, mn: 11, ml: 2 }],
        [{ t: '차 명 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.tname || '', sz: 18, mn: 11, ml: 2 }],
        [{ t: '차량번호 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.tcar || '', sz: 18, mn: 11, ml: 1 }],
        [{ t: '연 락 처 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 12 }, { t: m.ttel || '', sz: 18, mn: 11, ml: 1 }]
      ], { K: K, rowHs: rowHs });
      var rightWithV = planGrid(rcols, [
        [{ t: '공급자', vb: 1, rs: 4, bg: '#fff5f5', color: '#7c2d12', b: '800', sz: 20 }, { t: '등록번호', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sno || '', cs: 3, sz: 18, mn: 11, ml: 1 }],
        [{ skip: 1 }, { t: '상 호', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sname || '', sz: 18, mn: 11, ml: 2 }, { t: '대표자', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sceo || '', sz: 18, mn: 11, ml: 1 }],
        [{ skip: 1 }, { t: '사업장소재지', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 16, mn: 9, ml: 2 }, { t: m.saddr || '', cs: 3, sz: 18, mn: 11, ml: 2 }],
        [{ skip: 1 }, { t: '업 태', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.stype || '', sz: 18, mn: 11, ml: 2 }, { t: '종목', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sitem || '', sz: 18, mn: 11, ml: 2 }]
      ], { K: K, rowHs: rowHs });
      /* 좌표: 왼쪽 표의 첫 열(vhead) 너비 46K 를 뺀 나머지로 칸 폭을 다시 잡는다 */
      var lcolV = [Math.round(46 * K), Math.round((leftW - Math.round(46 * K)) * 0.34), 0];
      lcolV[2] = leftW - lcolV[0] - lcolV[1];
      var rcolV = [Math.round(46 * K), Math.round((rightW - Math.round(46 * K)) * 0.20), Math.round((rightW - Math.round(46 * K)) * 0.42), Math.round((rightW - Math.round(46 * K)) * 0.12), 0];
      rcolV[4] = rightW - rcolV[0] - rcolV[1] - rcolV[2] - rcolV[3];
      leftWithV = planGrid(lcolV, [
        [{ t: '피견인차', vb: 1, rs: 4, bg: '#eff6ff', color: '#0c4a6e', b: '800', sz: 20 }, { t: '견인일자 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 11 }, { t: m.tdate || '        년     월     일', sz: 18, mn: 11, ml: 2 }],
        [{ skip: 1 }, { t: '차 명 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 11 }, { t: m.tname || '', sz: 18, mn: 11, ml: 2 }],
        [{ skip: 1 }, { t: '차량번호 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 11 }, { t: m.tcar || '', sz: 18, mn: 11, ml: 1 }],
        [{ skip: 1 }, { t: '연 락 처 :', bg: '#f5faff', color: '#334155', b: '900', align: 'center', sz: 17, mn: 11 }, { t: m.ttel || '', sz: 18, mn: 11, ml: 1 }]
      ], { K: K, rowHs: rowHs });
      rightWithV = planGrid(rcolV, [
        [{ t: '공급자', vb: 1, rs: 4, bg: '#fff5f5', color: '#7c2d12', b: '800', sz: 20 }, { t: '등록번호', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sno || '', cs: 3, sz: 18, mn: 11, ml: 1 }],
        [{ skip: 1 }, { t: '상 호', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sname || '', sz: 18, mn: 11, ml: 2 }, { t: '대표자', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sceo || '', sz: 18, mn: 11, ml: 1 }],
        [{ skip: 1 }, { t: '사업장소재지', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 16, mn: 9, ml: 2 }, { t: m.saddr || '', cs: 3, sz: 18, mn: 11, ml: 2 }],
        [{ skip: 1 }, { t: '업 태', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.stype || '', sz: 18, mn: 11, ml: 2 }, { t: '종목', bg: '#fffaf8', color: '#7c2d12', b: '900', align: 'center', sz: 17, mn: 10 }, { t: m.sitem || '', sz: 18, mn: 11, ml: 2 }]
      ], { K: K, rowHs: rowHs });
      model.leftGrid = leftWithV; model.rightGrid = rightWithV;
      model.leftX = MX; model.rightX = MX + leftW + gap; model.leftW = leftW; model.rightW = rightW;
      y = model.topY + lg.totalH + Math.round(18 * K);

      /* 견인차 박스 */
      model.truckY = y;
      var vw = Math.round(46 * K);
      var tx = MX + vw + Math.round(12 * K), tw = CW - vw - Math.round(20 * K);
      var l1 = '○ 차량번호 : ' + (m.trcar || '') + '        ○ 작업자(운송종사자)명 : ' + (m.worker || '');
      var l2 = '○ 견인지 : ' + (m.from || '') + '     ○ 경유지 : ' + (m.via || '') + '     ○ 도착지 : ' + (m.to || '');
      var l3 = '○ 견인시작일시 : ' + (m.start || '20    년    월    일    시    분') + '     ○ 견인도착일시 : ' + (m.end || '20    년    월    일    시    분');
      model.truckLines = [];
      var tSizes = [Math.round(19 * K), Math.round(19 * K), Math.round(18 * K)];
      var tl = [l1, l2, l3];
      var tyH = Math.round(10 * K);
      model.truckLay = [];
      for (var ti = 0; ti < 3; ti++) {
        var ft3 = fit(tl[ti], tw, 1, tSizes[ti], Math.max(10, Math.round(11 * K)), '700');
        /* 한 줄에 다 안 들어가면(최소 글씨로도 넘치면) 그대로 줄바꿈해서 높이를 늘린다 */
        if (ft3.lines.length > 1) ft3 = { px: Math.max(10, Math.round(11 * K)), lines: wrap(tl[ti], tw, Math.max(10, Math.round(11 * K)), '700') };
        model.truckLay.push(ft3);
        tyH += Math.max(Math.round(28 * K), ft3.lines.length * Math.round(ft3.px * 1.36));
      }
      model.truckH = tyH + Math.round(6 * K);
      model.truckPx = Math.round(18 * K);
      y = y + model.truckH + Math.round(14 * K);

      /* 본 표 */
      model.mainY = y;
      var mainCols = [Math.round(46 * K), Math.round(158 * K), 0, Math.round(186 * K), Math.round(168 * K)];
      mainCols[2] = CW - mainCols[0] - mainCols[1] - mainCols[3] - mainCols[4];
      var S1 = m.sub1, S2 = m.sub2, TOT = m.total;
      var stStr = '○ 구난상태 : [' + chkStr(['전복', '전도', '추락'], m.st) + ']';
      var dlStr = '○ 적용기준 : [' + chkStr(['4륜', '전륜', '후륜', '전자브레이크'], m.dl) + ']';
      var WEIGHT = (m.weight ? m.weight + ' t' : '        t') + ' (구간 : ' + (m.section || '') + ' )';
      var mainRows = [
        /* 0 header */
        [{ t: '구 분', cs: 2, align: 'center', b: '800', sz: 20, mn: 13, bg: '#eff6ff', color: '#0c4a6e' },
         { t: '산출내역', align: 'center', b: '800', sz: 20, mn: 13, bg: '#eff6ff', color: '#0c4a6e' },
         { t: '금 액', align: 'center', b: '800', sz: 20, mn: 13, bg: '#eff6ff', color: '#0c4a6e' },
         { t: '비 고', align: 'center', b: '800', sz: 20, mn: 13, bg: '#eff6ff', color: '#0c4a6e' }],
        /* 1 견인운임 */
        [{ t: '할증적용', vb: 1, rs: 4, bg: '#f0f7ff', color: '#0c4a6e', b: '800', sz: 21 },
         { t: '견인운임', bg: '#f8fafc', color: '#1e293b', b: '800', align: 'center', sz: 19, mn: 12, ml: 2 },
         { lines: ['○ 피견인차 차량중량(공차상태) : ' + WEIGHT, '○ 견인거리 : ' + (m.km ? m.km + ' km' : '      km')], sz: 19, mn: 13, ml: 2 },
         { t: amtTxt(m.towAmt), align: 'right', b: '800', sz: 21, mn: 12, ml: 1 },
         { t: m.towNote || '', sz: 17, mn: 11, ml: 2 }],
        /* 2 하체작업비 */
        [{ skip: 1 }, { t: '하체작업비', bg: '#f8fafc', color: '#1e293b', b: '800', align: 'center', sz: 19, mn: 12, ml: 2 },
         { lines: ['○ 작업내용 : ' + (m.bodyText || '')], sz: 19, mn: 13, ml: 2 },
         { t: amtTxt(m.bodyAmt), align: 'right', b: '800', sz: 21, mn: 12, ml: 1 },
         { t: m.bodyNote || '', sz: 17, mn: 11, ml: 2 }],
        /* 3 안전조치비 */
        [{ skip: 1 }, { t: '안전조치비', bg: '#f8fafc', color: '#1e293b', b: '800', align: 'center', sz: 19, mn: 12, ml: 2 },
         { lines: ['○ 내용 : ' + (m.safetyText || '')], sz: 19, mn: 13, ml: 2 },
         { t: amtTxt(m.safetyAmt), align: 'right', b: '800', sz: 21, mn: 12, ml: 1 },
         { t: m.safetyNote || '', sz: 17, mn: 11, ml: 2 }],
        /* 4 할증료 */
        [{ skip: 1 }, { t: '할증료', bg: '#f8fafc', color: '#1e293b', b: '800', align: 'center', sz: 19, mn: 12, ml: 2 },
         { lines: ['○ 할증 항목 : ' + (m.surItems || ''), '○ 할증률 : ' + (m.surRate || '')], sz: 19, mn: 13, ml: 2 },
         { t: amtTxt(m.surAmt), align: 'right', b: '800', sz: 21, mn: 12, ml: 1 },
         { t: m.surNote || '', sz: 17, mn: 11, ml: 2 }],
        /* 5 소계 ① */
        [{ t: '소 계 ①', cs: 3, align: 'center', b: '800', sz: 21, mn: 13, bg: '#e0f2fe', color: '#0c4a6e' },
         { t: won0(S1), align: 'right', b: '900', sz: 22, mn: 12, ml: 1, bg: '#e0f2fe', color: '#075985' },
         { t: m.sub1Note || '', sz: 17, mn: 11, ml: 2, bg: '#e0f2fe' }],
        /* 6 구난장비사용료 */
        [{ t: '할증미적용', vb: 1, rs: 5, bg: '#f0f7ff', color: '#0c4a6e', b: '800', sz: 21 },
         { t: '구난장비사용료\n(기본 4시간)', bg: '#f8fafc', color: '#1e293b', b: '800', align: 'center', sz: 19, mn: 12, ml: 2 },
         { lines: [stStr, '○ 사용시간 : ' + (m.rescueTime || '')], sz: 19, mn: 13, ml: 2 },
         { t: amtTxt(m.rescueAmt), align: 'right', b: '800', sz: 21, mn: 12, ml: 1 },
         { t: '해당사항\n체크', align: 'center', sz: 16, mn: 11, color: '#475569', bg: '#f8fafc', ml: 2 }],
        /* 7 윈치사용료 */
        [{ skip: 1 }, { t: '윈치사용료\n(구난장비사용료의 40%)', bg: '#f8fafc', color: '#1e293b', b: '800', align: 'center', sz: 18, mn: 11, ml: 3 },
         { lines: ['○ 작업내용 : ' + (m.winchText || '')], sz: 19, mn: 13, ml: 2 },
         { t: amtTxt(m.winchAmt), align: 'right', b: '800', sz: 21, mn: 12, ml: 1 },
         { t: m.winchNote || '', sz: 17, mn: 11, ml: 2 }],
        /* 8 견인장비사용료(돌리) */
        [{ skip: 1 }, { t: '견인장비사용료\n(돌리)', bg: '#f8fafc', color: '#1e293b', b: '800', align: 'center', sz: 19, mn: 12, ml: 2 },
         { lines: [dlStr], sz: 19, mn: 13, ml: 2 },
         { t: amtTxt(m.dollyAmt), align: 'right', b: '800', sz: 21, mn: 12, ml: 1 },
         { t: '해당사항\n체크', align: 'center', sz: 16, mn: 11, color: '#475569', bg: '#f8fafc', ml: 2 }],
        /* 9 보관료 */
        [{ skip: 1 }, { t: '보관료\n(일당)', bg: '#f8fafc', color: '#1e293b', b: '800', align: 'center', sz: 19, mn: 12, ml: 2 },
         { lines: ['○ 입고일시 : ' + (m.storeIn || ''), '○ 총 ( ' + (m.storeDays || '   ') + ' )일간 보관' + (m.storeMemo ? '  ' + m.storeMemo : '')], sz: 19, mn: 13, ml: 2 },
         { t: amtTxt(m.storeAmt), align: 'right', b: '800', sz: 21, mn: 12, ml: 1 },
         { t: m.storeNote || '', sz: 17, mn: 11, ml: 2 }],
        /* 10 기타 신고요금 */
        [{ skip: 1 }, { t: '기타 신고요금', bg: '#f8fafc', color: '#1e293b', b: '800', align: 'center', sz: 19, mn: 12, ml: 2 },
         { lines: String(m.etcText || '').split('\n'), sz: 18, mn: 12, ml: 4 },
         { t: amtTxt(m.etcAmt), align: 'right', b: '800', sz: 21, mn: 12, ml: 1 },
         { t: m.etcNote || '', sz: 17, mn: 11, ml: 2 }],
        /* 11 소계 ② */
        [{ t: '소 계 ②', cs: 3, align: 'center', b: '800', sz: 21, mn: 13, bg: '#e0f2fe', color: '#0c4a6e' },
         { t: won0(S2), align: 'right', b: '900', sz: 22, mn: 12, ml: 1, bg: '#e0f2fe', color: '#075985' },
         { t: m.sub2Note || '', sz: 17, mn: 11, ml: 2, bg: '#e0f2fe' }],
        /* 12 청구 합계 */
        [{ t: '청구 합계\n(소계 ①+②)', cs: 3, align: 'center', b: '900', sz: 21, mn: 13, bg: '#fffbeb' },
         { t: won0(TOT), align: 'right', b: '900', sz: 24, mn: 12, ml: 1, color: '#075985', bg: '#fffbeb' },
         { t: m.totalNote || '', sz: 17, mn: 11, ml: 2, bg: '#fffbeb' }]
      ];
      model.mainGrid = planGrid(mainCols, mainRows, { K: K, minRowH: 48, padX: 8, padY: 5 });
      model.mainCols = mainCols;
      y = y + model.mainGrid.totalH;
      model.bottomY = y;
      model.totalH = y + Math.round(46 * K);
      return model;
    }

    var K = 1, lay = null;
    for (K = 1; K >= 0.78; K -= 0.04) {
      lay = compose(Math.round(K * 100) / 100);
      if (lay.totalH <= A4H) break;
    }
    K = Math.round(K * 100) / 100;
    if (lay.totalH > A4H) { /* 최소 글씨로도 넘치면 세로만 늘려 잘림 없이 */ }
    var H = Math.max(A4H, Math.ceil(lay.totalH));
    var canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H);
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';

    /* 제목 */
    var title = '차량 견인·구난 운임 요금 표준계산서';
    ctx.fillStyle = '#0f172a';
    ctx.font = font(lay.titlePx, '900');
    ctx.textAlign = 'center';
    var twd = ctx.measureText(title).width;
    ctx.fillText(title, W / 2, Math.round(54 * K) + lay.titlePx / 2 + Math.round(4 * K));
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = Math.max(1.6, 2.6 * K);
    ctx.beginPath();
    ctx.moveTo(W / 2 - twd / 2 - 4, Math.round(54 * K) + lay.titlePx + Math.round(12 * K));
    ctx.lineTo(W / 2 + twd / 2 + 4, Math.round(54 * K) + lay.titlePx + Math.round(12 * K));
    ctx.stroke();
    ctx.textAlign = 'left';

    /* 보험사 / 접수 번호 */
    var hy = Math.round(54 * K) + lay.titleH + Math.round(20 * K);
    ctx.font = font(lay.headPx, '800');
    ctx.fillStyle = '#0f172a';
    var insT = '보험사 : ' + (m.ins || '');
    var recT = '접수 번호 : ' + (m.recv || '');
    ctx.font = font(lay.headPx, '800');
    ctx.fillText(insT, MX, hy);
    var insW = ctx.measureText(insT).width;
    if (m.ins) { ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(MX + ctx.measureText('보험사 : ').width, hy + lay.headPx * 0.7); ctx.lineTo(MX + insW, hy + lay.headPx * 0.7); ctx.stroke(); }
    ctx.fillText(recT, MX + Math.round(CW * 0.46), hy);
    if (m.recv) { var recX = MX + Math.round(CW * 0.46); ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(recX + ctx.measureText('접수 번호 : ').width, hy + lay.headPx * 0.7); ctx.lineTo(recX + ctx.measureText(recT).width, hy + lay.headPx * 0.7); ctx.stroke(); }

    /* 위쪽 두 표 */
    drawGrid(ctx, lay.leftGrid, lay.leftX, lay.topY, K);
    drawGrid(ctx, lay.rightGrid, lay.rightX, lay.topY, K);

    /* 견인차 박스 */
    var bx = MX, by = lay.truckY, bh = lay.truckH, bw = CW, vw2 = Math.round(46 * K);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = '#eff6ff'; ctx.fillRect(bx, by, vw2, bh);
    ctx.strokeStyle = '#475569'; ctx.lineWidth = Math.max(1.2, 1.7 * K);
    ctx.strokeRect(bx, by, bw, bh);
    ctx.beginPath(); ctx.moveTo(bx + vw2, by); ctx.lineTo(bx + vw2, by + bh); ctx.stroke();
    /* 견인차 세로 글씨 */
    (function () {
      var t = '견인차', n = t.length;
      var px = Math.min(Math.round(20 * K), Math.floor((bh - 16 * K) / Math.max(1, n)) - 2);
      if (px < 10 * K) px = Math.round(10 * K);
      ctx.font = font(px, '800'); ctx.fillStyle = '#0c4a6e'; ctx.textAlign = 'center';
      var step = px + 3 * K, sy = by + bh / 2 - (n - 1) * step / 2;
      for (var k = 0; k < n; k++) ctx.fillText(t[k], bx + vw2 / 2, sy + k * step);
      ctx.textAlign = 'left';
    })();
    /* 견인차 내용 3줄 */
    var tx2 = bx + vw2 + Math.round(12 * K), ty2 = by + Math.round(8 * K);
    for (var q = 0; q < lay.truckLay.length; q++) {
      var tl2 = lay.truckLay[q];
      ctx.font = font(tl2.px, '700'); ctx.fillStyle = '#0f172a'; ctx.textAlign = 'left';
      var lineH = Math.round(tl2.px * 1.36);
      for (var lj = 0; lj < tl2.lines.length; lj++) ctx.fillText(tl2.lines[lj], tx2, ty2 + lineH / 2 + lj * lineH);
      ty2 += Math.max(Math.round(28 * K), tl2.lines.length * lineH) + Math.round(2 * K);
    }

    /* 본 표 */
    drawGrid(ctx, lay.mainGrid, MX, lay.mainY, K);

    /* 맨 아래 페이지 표기 — 공식 서식처럼 가운데 작게 */
    ctx.fillStyle = '#64748b';
    ctx.font = font(Math.round(16 * K), '500');
    ctx.textAlign = 'center';
    ctx.fillText('- 11 -', W / 2, H - Math.round(26 * K));
    ctx.textAlign = 'left';

    return canvas;
  }

  /* ══ ⑦ 사업자등록증 · 자동차등록증 사진 인식 ═══════════════════════════ */
  function shrinkFile(file, max, cb) {
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        try {
          var sc = Math.min(1, (max || 1600) / Math.max(img.width || 1, img.height || 1));
          var cv = document.createElement('canvas');
          cv.width = Math.max(8, Math.round((img.width || 1) * sc));
          cv.height = Math.max(8, Math.round((img.height || 1) * sc));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          cb(cv.toDataURL('image/jpeg', 0.86));
        } catch (e) { cb(String(fr.result || '')); }
      };
      img.onerror = function () { cb(String(fr.result || '')); };
      img.src = String(fr.result || '');
    };
    fr.onerror = function () { cb(''); };
    try { fr.readAsDataURL(file); } catch (e) { cb(''); }
  }
  function askVision(dataUrl, q) {
    return fetch(API + '/api/vision', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: dataUrl, mode: 'ask', appMode: 'life', q: q })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) return '';
      var res = j.result;
      if (typeof res === 'string') return res;
      if (res) return String(res.answer || res.text || '');
      return '';
    });
  }
  function fmtBizNo(s) {
    var d = String(s || '').replace(/[^0-9]/g, '');
    if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 5) + '-' + d.slice(5);
    return String(s || '').trim();
  }
  function parseCert(ans) {
    var o = { no: '', name: '', ceo: '', addr: '', type: '', item: '' };
    var map = {
      '등록번호': 'no', '사업자등록번호': 'no', '사업자번호': 'no', '등록번호10자리': 'no',
      '상호': 'name', '회사명': 'name', '법인명': 'name', '법인명단체명': 'name', '업체명': 'name', '명칭': 'name', '상호명': 'name',
      '대표자': 'ceo', '대표': 'ceo', '대표자명': 'ceo', '성명': 'ceo',
      '사업장소재지': 'addr', '사업장주소': 'addr', '주소': 'addr', '소재지': 'addr', '사업장': 'addr',
      '업태': 'type', '업종': 'type', '종목': 'item', '종목명': 'item'
    };
    var txt = String(ans || '');
    txt.replace(/([가-힣A-Za-z()\s]{2,14})\s*[:：]\s*([^\n]+)/g, function (m0, k, v) {
      var key = map[String(k).replace(/\s+/g, '')];
      if (!key) return m0;
      var val = String(v).replace(/^[\s\-–—·•*]+|[\s\-–—·•*]+$/g, '').trim();
      if (val && !o[key]) o[key] = val;
      return m0;
    });
    /* "사업의 종류 : 업태 정보통신업 종목 응용 소프트웨어 개발 및 공급업" 같은 한 줄 표기도 읽는다 */
    if (!o.type) {
      var m1 = txt.match(/업태\s*[:：]?\s*([^\n]+?)(?=\s*(?:종목|업종|$|\n))/);
      if (m1 && m1[1].trim()) o.type = m1[1].replace(/^[\s\[\]()]+|[\s\[\]()]+$/g, '').trim().slice(0, 30);
    }
    if (!o.item) {
      var m2 = txt.match(/종목\s*[:：]?\s*([^\n]+)/);
      if (m2 && m2[1].trim()) o.item = m2[1].replace(/^[\s\[\]()]+|[\s\[\]()]+$/g, '').trim().slice(0, 40);
    }
    o.no = fmtBizNo(o.no);
    if (o.no && !/^\d{3}-\d{2}-\d{5}$/.test(o.no)) o.no = '';
    return o;
  }
  function certPrompt() {
    return '이 사진은 사업자등록증입니다. 사진에 적힌 그대로만 읽어 주세요. 등록번호(사업자등록번호), 상호, 대표자, 사업장소재지(주소), 업태, 종목을 찾아 주세요. '
      + '답은 아래 형식으로만, 각 줄에 하나씩 주세요. 없는 항목은 비워 두세요.\n등록번호: ...\n상호: ...\n대표자: ...\n사업장소재지: ...\n업태: ...\n종목: ...';
  }
  function carCertPrompt() {
    return '이 사진은 자동차등록증입니다. 사진에 적힌 그대로만 읽어 주세요. 자동차등록번호(차량번호), 차명, 소유자 성명을 찾아 주세요. '
      + '답은 아래 형식으로만, 각 줄에 하나씩 주세요. 없는 항목은 비워 두세요.\n자동차등록번호: ...\n차명: ...\n소유자: ...';
  }
  function parseCarCert(ans) {
    var o = { car: '', model: '', owner: '' };
    var map = { '자동차등록번호': 'car', '등록번호': 'car', '차량번호': 'car', '차명': 'model', '차종': 'model', '모델': 'model',
      '소유자': 'owner', '소유자성명': 'owner', '성명': 'owner', '사용자': 'owner' };
    String(ans || '').replace(/([가-힣A-Za-z()\s]{2,14})\s*[:：]\s*([^\n]+)/g, function (m0, k, v) {
      var key = map[String(k).replace(/\s+/g, '')];
      if (key && !o[key]) o[key] = String(v).replace(/^[\s\-–—·•*]+|[\s\-–—·•*]+$/g, '').trim();
      return m0;
    });
    if (!o.car) {
      var m = String(ans || '').match(/(\d{2,3}\s?[가-힣]\s?\d{4})/);
      if (m) o.car = m[1].replace(/\s+/g, '');
    }
    o.car = String(o.car || '').replace(/\s+/g, '').slice(0, 16);
    o.owner = String(o.owner || '').slice(0, 20);
    o.model = String(o.model || '').slice(0, 40);
    return o;
  }

  function applyCertSupplier(info) {
    S.manual.supplier = true;
    if (info.no) setVal('sno', fmtBizNo(info.no));
    if (info.name) setVal('sname', info.name);
    if (info.ceo) setVal('sceo', info.ceo);
    if (info.addr) setVal('saddr', info.addr);
    if (info.type) setVal('stype', info.type);
    if (info.item) setVal('sitem', info.item);
    if (info.ceo && !val('worker')) setVal('worker', info.ceo);

    /* 기존 세금계산서와 같은 저장 연결 — 내 사업자/거래처 자동 등록 */
    var res = null;
    try { if (typeof window.rkBizCertApply === 'function') res = window.rkBizCertApply(info, {}); } catch (e) {}
    if (res && res.where === 'mine') {
      try {
        var b = JSON.parse(localStorage.getItem('rk_biz_stamp') || '{}') || {};
        if (info.name) b.name = info.name;
        if (info.no) b.no = fmtBizNo(info.no);
        if (info.ceo) b.ceo = info.ceo;
        if (info.addr) b.addr = info.addr;
        if (info.type) b.type = info.type;
        if (info.item) b.item = info.item;
        localStorage.setItem('rk_biz_stamp', JSON.stringify(b));
        S.bizSig = bizSigOf(b);
        if (typeof window.bizFillForm === 'function') window.bizFillForm();
      } catch (e2) {}
    }
    /* 저장 함수가 calcRender 로 공급자 칸을 덮었을 수 있어 읽은 값으로 다시 확정 */
    if (info.no) setVal('sno', fmtBizNo(info.no));
    if (info.name) setVal('sname', info.name);
    if (info.ceo) setVal('sceo', info.ceo);
    if (info.addr) setVal('saddr', info.addr);
    if (info.type) setVal('stype', info.type);
    if (info.item) setVal('sitem', info.item);
    S.manual.supplier = true;
    fitAll();
    recalc();
  }

  function ocrState(t) { var e = $('rk-sf-ocrstate'); if (e) e.textContent = t || ''; }
  function certFilePicked(file) {
    if (!file || S.ocrBusy) return;
    S.ocrBusy = true;
    ocrState('사업자등록증을 읽고 있습니다… 상호·등록번호·대표자·사업장소재지·업태·종목을 옮겨 적는 중');
    shrinkFile(file, 1600, function (u) {
      if (!u) { S.ocrBusy = false; ocrState('사진을 읽지 못했습니다 — 다시 찍어 주세요.'); return; }
      askVision(u, certPrompt()).then(function (ans) {
        S.ocrBusy = false;
        var info = parseCert(ans);
        if (!info.name && !info.no) {
          ocrState('사업자등록증에서 사업자 정보를 찾지 못했습니다 — 글자가 잘 보이게 다시 찍어 주세요.');
          return;
        }
        applyCertSupplier(info);
        var bits = [];
        if (info.name) bits.push(info.name);
        if (info.no) bits.push(info.no);
        if (info.type) bits.push(info.type);
        if (info.item) bits.push(info.item);
        ocrState('공급자 칸에 채웠습니다 — ' + bits.join(' · ') + ' (틀린 칸은 직접 고치세요)');
        toast('사업자등록증을 읽어 공급자 칸에 채웠습니다.');
      }).catch(function () {
        S.ocrBusy = false;
        ocrState('판독은 인터넷이 필요합니다 — 연결을 확인하고 다시 찍어 주세요.');
      });
    });
  }

  /* ══ ⑧ 우리 사업자 정보 채우기 ═══════════════════════════════════════ */
  function fillOurBiz() {
    var b = savedOwnBiz();
    if (!b) { toast('아직 저장된 내 사업자 정보가 없어요 — 가입하기에서 사업자등록증을 찍어 저장하면 본인 정보가 여기에 들어갑니다'); return; }
    S.manual.supplier = true;
    setVal('sno', b.no || ''); setVal('sname', b.name || ''); setVal('sceo', b.ceo || '');
    setVal('saddr', b.addr || ''); setVal('stype', b.type || ''); setVal('sitem', b.item || '');
    if (b.ceo && !val('worker')) setVal('worker', b.ceo);
    fitAll();
    toast('저장된 내 사업자 정보를 공급자 칸에 채웠습니다.');
  }

  /* ══ ⑨ 이벤트 ════════════════════════════════════════════════════════ */
  function fmtMoneyField(e) {
    var raw = String(e.value || '').replace(/[^0-9]/g, '');
    if (raw.length > 10) raw = raw.slice(0, 10);
    var v = raw ? Number(raw).toLocaleString('ko-KR') : '';
    if (e.value !== v) e.value = v;
  }
  function onInput(ev) {
    try { ev.stopPropagation(); } catch (eS0) {}   /* 요금계산기 칸(#calc-box)의 입력 감지가 공식 양식표 입력을 덮어쓰지 않게 */
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    var k = t.getAttribute('data-sf');
    if (!k) return;
    if (t.classList && t.classList.contains('money')) {
      fmtMoneyField(t);
      if (k === 'winchAmt') S.manual.winch = true;
    }
    if (SUPPLIER_KEYS.indexOf(k) >= 0) S.manual.supplier = true;
    if (k === 'etcNote') S.manual.etcNote = true;
    if (k === 'winchText' && String(t.value || '').trim()) S.manual.winch = false;
    recalc();
    fitEl(t);
    fitSoon();
  }
  function onChange(ev) {
    try { ev.stopPropagation(); } catch (eS0) {}
    var t = ev.target;
    if (!t || !t.getAttribute) return;
    if (t.type === 'checkbox') recalc();
    if (t.getAttribute('data-sf')) fitSoon();
  }
  function bindForm() {
    var f = S.form;
    if (!f) return;
    f.addEventListener('input', onInput);
    f.addEventListener('change', onChange);
    f.addEventListener('focusin', function (ev) {
      var t = ev.target;
      if (t && t.classList && t.classList.contains('money')) { try { t.select(); } catch (e) {} }
    });
    f.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-sfa="winchauto"]') : null;
      if (!b) return;
      S.manual.winch = false;
      recalc(); fitAll();
      toast('윈치사용료를 구난장비사용료의 40%로 자동 계산합니다.');
    });
    var tools = S.form.parentNode ? S.form.parentNode.querySelector('.rk-sf-tools') : null;
    if (tools) {
      tools.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('[data-sfa]') : null;
        if (!b) return;
        var a = b.getAttribute('data-sfa');
        if (a === 'ourbiz') fillOurBiz();
        else if (a === 'ocr') { var bar = $('rk-sf-ocrbar'); if (bar) { bar.hidden = !bar.hidden; ocrState(bar.hidden ? '' : '카메라로 찍거나 앨범에서 사업자등록증 사진을 골라 주세요.'); } }
        else if (a === 'hand') { try { if (window.rkDocScan) window.rkDocScan('calc'); } catch (e) {} }
        else if (a === 'png') { try { if (window.saveCalcPng) window.saveCalcPng(); } catch (e) {} }
        else if (a === 'share') { try { if (window.shareCalcPng) window.shareCalcPng(); } catch (e) {} }
        else if (a === 'winchauto') { S.manual.winch = false; recalc(); toast('윈치사용료를 구난장비사용료의 40%로 자동 계산합니다.'); }
      });
    }
    var bar = $('rk-sf-ocrbar');
    if (bar) {
      bar.addEventListener('click', function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('[data-sfocr]') : null;
        if (!b) return;
        var a = b.getAttribute('data-sfocr');
        if (a === 'cam') { var i1 = $('rk-sf-cert-cam'); if (i1) { i1.value = ''; i1.click(); } }
        else if (a === 'gal') { var i2 = $('rk-sf-cert-gal'); if (i2) { i2.value = ''; i2.click(); } }
        else if (a === 'x') { bar.hidden = true; ocrState(''); }
      });
    }
    var c1 = $('rk-sf-cert-cam'), c2 = $('rk-sf-cert-gal');
    if (c1) c1.addEventListener('change', function () { certFilePicked((this.files || [])[0]); });
    if (c2) c2.addEventListener('change', function () { certFilePicked((this.files || [])[0]); });
  }

  /* ══ ⑩ 구난동의서 — 사업자등록증 · 자동차등록증 · 손글씨 사진 인식 ═══ */
  var cnOcr = { busy: false };
  function cnOcrState(t) { var e = $('rk-cn-ocrstate'); if (e) e.textContent = t || ''; }
  function injectConsentTools() {
    var box = $('consent-box');
    if (!box || box.querySelector('.rk-cn-ocrtools')) return;
    var html = '<div class="rk-cn-ocrtools">'
      + '<button type="button" data-cnocr="biz"><svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-camera"/></svg>사업자등록증 찍어 채우기</button>'
      + '<button type="button" data-cnocr="car"><svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-camera"/></svg>자동차등록증 찍어 채우기</button>'
      + '<button type="button" class="rk-mc-btn" data-cnocr="hand" aria-label="만능카메라 — 사업자등록증·자동차등록증·손글씨·종이문서 자동입력"><svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="#i-camera"/></svg>만능카메라</button>'
      + '<span class="rk-cn-ocrstate" id="rk-cn-ocrstate" role="status" aria-live="polite"></span>'
      + '<input type="file" id="rk-cn-cert-cam" accept="image/*" capture="environment" hidden>'
      + '<input type="file" id="rk-cn-cert-gal" accept="image/*" hidden>'
      + '<input type="file" id="rk-cn-car-cam" accept="image/*" capture="environment" hidden>'
      + '<input type="file" id="rk-cn-car-gal" accept="image/*" hidden>'
      + '</div>';
    var anchor = box.querySelector('.cs-pull');
    if (anchor && anchor.parentNode) anchor.insertAdjacentHTML('afterend', html);
    else {
      var v = box.querySelector('#cn-voice') || box.querySelector('.calc-form');
      if (v && v.parentNode) v.insertAdjacentHTML('beforebegin', html);
      else box.insertAdjacentHTML('afterbegin', html);
    }
    var tools = box.querySelector('.rk-cn-ocrtools');
    tools.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-cnocr]') : null;
      if (!b) return;
      var a = b.getAttribute('data-cnocr');
      if (a === 'hand') { try { if (window.rkDocScan) window.rkDocScan('consent'); } catch (e) {} return; }
      /* 찍기 / 고르기 작은 선택 — 버튼을 한 번 더 누르면 카메라·앨범으로 나뉜다 */
      if (a === 'biz') {
        if (b.getAttribute('data-step') === '2') { var f = $('rk-cn-cert-cam'); if (f) { f.value = ''; f.click(); } return; }
        b.setAttribute('data-step', '2');
        cnOcrState('사업자등록증을 카메라로 찍거나 앨범에서 고르세요 — 아래 [앨범]을 누르면 갤러리가 열립니다.');
        if (!b._alb) {
          b._alb = document.createElement('button');
          b._alb.type = 'button'; b._alb.setAttribute('data-cnocr', 'biz-alb');
          b._alb.textContent = '사업자등록증 앨범에서 고르기';
          b.parentNode.appendChild(b._alb);
        }
      } else if (a === 'biz-alb') { var g = $('rk-cn-cert-gal'); if (g) { g.value = ''; g.click(); } }
      else if (a === 'car') {
        if (b.getAttribute('data-step') === '2') { var f2 = $('rk-cn-car-cam'); if (f2) { f2.value = ''; f2.click(); } return; }
        b.setAttribute('data-step', '2');
        cnOcrState('자동차등록증을 카메라로 찍거나 앨범에서 고르세요 — 아래 [앨범]을 누르면 갤러리가 열립니다.');
        if (!b._alb) {
          b._alb = document.createElement('button');
          b._alb.type = 'button'; b._alb.setAttribute('data-cnocr', 'car-alb');
          b._alb.textContent = '자동차등록증 앨범에서 고르기';
          b.parentNode.appendChild(b._alb);
        }
      } else if (a === 'car-alb') { var g2 = $('rk-cn-car-gal'); if (g2) { g2.value = ''; g2.click(); } }
    });
    function bindFile(id, kind) {
      var el2 = $(id); if (!el2) return;
      el2.addEventListener('change', function () {
        var f = (this.files || [])[0]; if (!f || cnOcr.busy) return;
        cnOcr.busy = true;
        cnOcrState(kind === 'biz' ? '사업자등록증을 읽고 있습니다…' : '자동차등록증을 읽고 있습니다…');
        shrinkFile(f, 1600, function (u) {
          if (!u) { cnOcr.busy = false; cnOcrState('사진을 읽지 못했습니다 — 다시 찍어 주세요.'); return; }
          askVision(u, kind === 'biz' ? certPrompt() : carCertPrompt()).then(function (ans) {
            cnOcr.busy = false;
            if (kind === 'biz') {
              var info = parseCert(ans);
              if (!info.name && !info.no) { cnOcrState('사업자등록증에서 사업자 정보를 찾지 못했습니다 — 다시 찍어 주세요.'); return; }
              var map = { 'bz3-no': info.no ? fmtBizNo(info.no) : '', 'bz3-name': info.name, 'bz3-ceo': info.ceo, 'bz3-addr': info.addr, 'bz3-type': info.type, 'bz3-item': info.item };
              for (var kk in map) if (map[kk]) { var e3 = $(kk); if (e3) e3.value = map[kk]; }
              try { if (typeof window.consentBizSave === 'function') window.consentBizSave(); } catch (e4) {}
              /* 저장 뒤에도 화면 칸에 확정 반영 */
              for (var k2 in map) if (map[k2]) { var e4 = $(k2); if (e4) e4.value = map[k2]; }
              try { if (typeof window.consentRefresh === 'function') window.consentRefresh(); } catch (e5) {}
              cnOcrState('구난동의서 업체 정보에 채웠습니다 — ' + [info.name, info.no, info.type, info.item].filter(Boolean).join(' · '));
              toast('사업자등록증을 읽어 구난동의서에 채웠습니다.');
            } else {
              var car = parseCarCert(ans);
              if (!car.car && !car.owner) { cnOcrState('자동차등록증에서 차량 정보를 찾지 못했습니다 — 다시 찍어 주세요.'); return; }
              if (car.car) { var ec = $('cn-car'); if (ec && !String(ec.value || '').trim()) ec.value = car.car; }
              if (car.model) { var em = $('cn-cartype'); if (em && !String(em.value || '').trim()) em.value = car.model; }
              if (car.owner) { var eo = $('cn-owner'); if (eo && !String(eo.value || '').trim()) eo.value = car.owner; }
              try { if (typeof window.consentRefresh === 'function') window.consentRefresh(); } catch (e6) {}
              cnOcrState('구난동의서에 채웠습니다 — ' + [car.car, car.model, car.owner].filter(Boolean).join(' · '));
              toast('자동차등록증을 읽어 구난동의서에 채웠습니다.');
            }
          }).catch(function () {
            cnOcr.busy = false;
            cnOcrState('판독은 인터넷이 필요합니다 — 연결을 확인하고 다시 찍어 주세요.');
          });
        });
      });
    }
    bindFile('rk-cn-cert-cam', 'biz'); bindFile('rk-cn-cert-gal', 'biz');
    bindFile('rk-cn-car-cam', 'car'); bindFile('rk-cn-car-gal', 'car');
  }

  /* ══ ⑪ 기존 계산기 함수 연결 ════════════════════════════════════════════ */
  function stdPngCanvas() {
    if (!S.built) build();
    if (S.form) recalc();
    return renderStdPng(readModel());
  }
  function stdPngName() {
    var d = new Date();
    return '차량견인구난표준계산서_' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '_' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.png';
  }
  function stdCalcText() { derivedSync(); return stdText(); }
  function derivedSync() { try { if (S.form) recalc(); } catch (e) {} }

  function realFn(f) {
    if (typeof f !== 'function') return false;
    try { return String(f).indexOf('[native code]') < 0 && String(f).indexOf('RKBOOT.call') < 0; } catch (e) { return false; }
  }
  function installHooks() {
    if (!realFn(window.calcRender) || !realFn(window.calcData) || !realFn(window.openCalculator)) return false;
    if (!realFn(window.calcPngCanvas) || !realFn(window.calcText)) return false;  /* m25209e 까지 올라온 뒤 */
    if (!$('c-out')) return false;
    /* 부트 로더가 나중에 실제 모듈을 올리면 그 선언이 우리 연결을 덮는다 — 그때마다 다시 연결 */
    if (!window.calcRender.__rkStd) {
      try {
        var wRender = function () {
          if (!S.form) build();
          try { if (typeof window.calcEqFee === 'function') window.calcEqFee(); } catch (e0) {}
          try { syncFromCalc(); } catch (e1) {}
          try { if (typeof window.htxRender === 'function') window.htxRender(); } catch (e2) {}
        };
        wRender.__rkStd = 1;
        window.calcRender = wRender;
      } catch (e) {}
    }
    if (!window.calcPngCanvas.__rkStd) {
      try { stdPngCanvas.__rkStd = 1; window.calcPngCanvas = stdPngCanvas; } catch (e1) {}
      try { stdPngName.__rkStd = 1; window.calcPngName = stdPngName; } catch (e12) {}
      try { stdCalcText.__rkStd = 1; window.calcText = stdCalcText; } catch (e13) {}
    }
    if (realFn(window.calcData) && !window.calcData.__rkStd) {
      try {
        var origCD = window.calcData;
        var wCD = function () {
          var r = origCD.apply(this, arguments);
          if (r && S.form && S.last) { r.total = S.last.total; r.totalWithEq = S.last.total; r.equip = 0; }
          return r;
        };
        wCD.__rkStd = 1;
        window.calcData = wCD;
      } catch (eCD) {}
    }
    if (!window.htxCalc || !window.htxCalc.__rkStd) {
      try {
        var origHtx = window.htxCalc;
        var wHtx = function () {
          var r = null;
          try { r = realFn(origHtx) ? origHtx() : (typeof window.calcData === 'function' ? window.calcData() : null); } catch (e2) { r = null; }
          if (r && S.form) { var t = S.last.total; r.total = t; r.totalWithEq = t; r.equip = 0; }
          return r;
        };
        wHtx.__rkStd = 1;
        window.htxCalc = wHtx;
      } catch (e2) {}
    }
    if (!window.openCalculator.__rkStd) {
      try {
        var origOpen = window.openCalculator;
        var wOpen = function () {
          var r = origOpen.apply(this, arguments);
          setTimeout(function () { try { if (!S.built) build(); fitAll(); } catch (e3) {} }, 260);
          setTimeout(function () { try { fitAll(); } catch (e4) {} }, 900);
          return r;
        };
        wOpen.__rkStd = 1;
        window.openCalculator = wOpen;
      } catch (e3) {}
    }
    if (!window.rkCalcHasDraft || !window.rkCalcHasDraft.__rkStd) {
      try {
        var origDraft = window.rkCalcHasDraft;
        var wDraft = function () {
          try { if (realFn(origDraft) && origDraft()) return true; } catch (e4) {}
          if (!S.form) return false;
          return !!(val('tcar') || val('tname') || val('sname') || val('towAmt') || val('from') || val('to') || val('etcAmt'));
        };
        wDraft.__rkStd = 1;
        window.rkCalcHasDraft = wDraft;
      } catch (e4) {}
    }
    window.__rkStdHooks = 1;
    build();
    try { syncFromCalc(); } catch (e5) {}
    try { injectConsentTools(); } catch (e6) {}
    return true;
  }

  /* 손글씨로 옮긴 글에 공식 양식표 전용 항목(보험사·접수번호·작업자·견인차량번호 등)이 있으면 그 칸에도 넣는다 */
  window.rkStdFillExtra = function (text) {
    if (!S.form) return 0;
    var t = String(text || '');
    var n = 0;
    function grab(k, re) {
      var m = t.match(re);
      if (m && m[1] && m[1].trim()) { setVal(k, m[1].trim().slice(0, 40)); n++; }
    }
    grab('ins', /보험사\s*[:：]?\s*([^\n]{2,30})/);
    grab('recv', /접수\s*(?:번호|번호)\s*[:：]?\s*([^\n]{2,30})/);
    grab('trcar', /견인차\s*(?:차량)?\s*번호\s*[:：]?\s*([0-9가-힣]{4,12})/);
    grab('worker', /작업자(?:\s*\([^)]*\))?\s*(?:명)?\s*[:：]?\s*([가-힣]{2,10})/);
    grab('ttel', /연\s*락\s*처\s*[:：]?\s*(0\d{1,2}[- ]?\d{3,4}[- ]?\d{4})/);
    if (n) { fitAll(); recalc(); }
    return n;
  };

  /* ══ ⑫ 애매한 '계산서' — 세금계산서 / 표준계산서 두 갈래 선택 ══════════ */
  window.rkDocPickAsk = function (orig) {
    var old = $('rk-docpick');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var q = '세금계산서(홈택스용)와 차량 견인·구난 운임 요금 표준계산서 중 어느 쪽으로 열어 드릴까요?';
    var d = document.createElement('div');
    d.id = 'rk-docpick';
    d.className = 'rk-docpick';
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '계산서 종류 선택');
    d.innerHTML = '<div class="rk-docpick-card">'
      + '<b class="rk-docpick-ttl">어느 계산서로 열어 드릴까요?</b>'
      + '<p class="rk-docpick-msg">' + q + '</p>'
      + '<button type="button" class="rk-docpick-btn tax" data-dp="tax"><b>세금계산서 <small>(홈택스용)</small></b><span>부가세 10% 역산 · 홈택스 전자세금계산서 발행 도우미</span></button>'
      + '<button type="button" class="rk-docpick-btn std" data-dp="std"><b>차량 견인·구난 운임 요금 표준계산서</b><span>국토교통부 공식 양식표 · 자동 계산 · PNG 저장</span></button>'
      + '<button type="button" class="rk-docpick-x" data-dp="x">닫기</button>'
      + '</div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest('[data-dp]') : null;
      if (ev.target === d) b = { getAttribute: function () { return 'x'; } };
      if (!b) return;
      var a = b.getAttribute('data-dp');
      try { d.parentNode.removeChild(d); } catch (e0) {}
      if (a === 'tax') {
        var opened = false;
        try { if (window.rkFin && window.rkFin.openDoc) opened = !!window.rkFin.openDoc('tax'); } catch (e1) {}
        if (!opened) { try { window.__rkAllowFull = 1; window.rkTaxOpen(null); } catch (e2) {} }
        try { if (typeof window.rkSpeakMark === 'function') window.rkSpeakMark(5000); } catch (e3) {}
        try { if (typeof window.say === 'function') window.say('세금계산서 발행 도우미를 열었어요.'); } catch (e4) {}
      } else if (a === 'std') {
        var opened2 = false;
        try { if (window.rkFin && window.rkFin.openDoc) opened2 = !!window.rkFin.openDoc('calc'); } catch (e5) {}
        if (!opened2) { try { window.openCalculator(0); } catch (e6) {} }
        try { if (typeof window.rkSpeakMark === 'function') window.rkSpeakMark(5000); } catch (e7) {}
        try { if (typeof window.say === 'function') window.say('차량 견인·구난 운임 요금 표준계산서를 열었어요.'); } catch (e8) {}
      }
    });
    try { if (typeof window.addBub === 'function') window.addBub('ai', ' ' + q); } catch (e9) {}
    try { if (typeof window.say === 'function') window.say(q); } catch (e10) {}
    try { if (typeof window.rkSpeakMark === 'function') window.rkSpeakMark(8000); } catch (e11) {}
    return true;
  };

  window.rkStdFormRefresh = function () { try { if (!S.form) build(); fitAll(); recalc(); } catch (e) {} };

  /* 첫 화면 로드 뒤 늦게 올라오는 부트 모듈을 기다렸다가 연결 */
  var bootTry = 0;
  function bootWait() {
    bootTry++;
    if (installHooks()) return;
    if (bootTry < 400) setTimeout(bootWait, 120);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(bootWait, 60); });
  else setTimeout(bootWait, 60);
  setInterval(function () {
    try {
      if (realFn(window.calcRender) && realFn(window.calcPngCanvas) && $('c-out')) {
        if (!window.calcRender.__rkStd || !window.calcPngCanvas.__rkStd || !S.built) installHooks();
      }
    } catch (e) {}
    try { if ($('consent-box') && !$('consent-box').querySelector('.rk-cn-ocrtools')) injectConsentTools(); } catch (e2) {}
  }, 400);
  try { window.addEventListener('resize', function () { fitSoon(); }); } catch (eR) {}

  window.rkStdForm = { build: build, sync: syncFromCalc, recalc: recalc, read: readModel, readAmounts: readAmounts, renderPng: function () { return renderStdPng(readModel()); }, parseCert: parseCert, parseCarCert: parseCarCert, fillOurBiz: fillOurBiz, applyCertSupplier: applyCertSupplier };
})();
