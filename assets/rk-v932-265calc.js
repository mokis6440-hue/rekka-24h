/*! rk-v932-265calc.js — 265번 표준요금계산서 최신판(v932) 앱 이식 (로컬 전용 · "ㅇ" 승인 전 배포 금지)
 *  · 3단계 원터치: ① 차량·거리 → ② 요금 항목 → ③ 양식·발행 (100% 전체화면 · 밝은 화이트/소프트 블루 · 최신 컬러 SVG)
 *  · 계산 엔진: assets/rk-v932-265engine.js (원본 1~6쪽 8가지 규칙 수리)
 *  · 연결: 내 정보 원터치 서류(표준 요금표/표준 요금 계산서) · 3장 세트 요금표→계산서 흐름 · 기존 인쇄/PDF·이미지·공유 경로
 *  · 뒤로가기 LIFO: 3→2→1→닫힘 (자체 history 엔트리 · talk rkStack 밖 엔트리) */
(function () {
  'use strict';
  if (window.__rk932) return;
  var E = window.RK932; if (!E) return;
  var VER = 'v932';
  var K_STATE = 'rk932_state_v1', K_QUOTES = 'rk819_quotes_v1';
  var R = { built: false, open: false, step: 1, cssText: '', cssTried: false, lastExport: null, lastShare: null, lastBlocked: null, lastSave: null, toastT: null, styleT: null };
  var S = null;

  /* ══ 최신 컬러 SVG 아이콘 (옛 이모지 0) ══ */
  var ICONS = {
    truck: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><rect x="1.5" y="6" width="13" height="9" rx="2" fill="#1d5bd8"/><path d="M14.5 9h4l3 3.2V15h-7V9z" fill="#7fb0ff"/><circle cx="6.5" cy="17" r="2.6" fill="#0b3b96"/><circle cx="17" cy="17" r="2.6" fill="#0b3b96"/><circle cx="6.5" cy="17" r="1" fill="#fff"/><circle cx="17" cy="17" r="1" fill="#fff"/></svg>',
    weight: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M12 3.5l6 4.5H6l6-4.5z" fill="#0b8fd6"/><path d="M4.5 10h15l-2.4 9.2a2 2 0 0 1-1.9 1.3H8.8a2 2 0 0 1-1.9-1.3L4.5 10z" fill="#7fd0fa"/><path d="M9 13.5h6" stroke="#085f91" stroke-width="2" stroke-linecap="round"/></svg>',
    route: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M5 19c0-6 4-6 4-10a3 3 0 0 1 6 0c0 4 4 4 4 10" stroke="#6a3fd6" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 4.2"/><path d="M12 3.2a4.2 4.2 0 0 0-4.2 4.2c0 3 4.2 7.4 4.2 7.4s4.2-4.4 4.2-7.4A4.2 4.2 0 0 0 12 3.2z" fill="#6a3fd6"/><circle cx="12" cy="7.4" r="1.7" fill="#fff"/></svg>',
    doc: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M6 2.8h8l4 4V21H6V2.8z" fill="#1d5bd8"/><path d="M14 2.8v4h4" fill="#9cc0ff"/><path d="M8.8 12.4h6.4M8.8 15.8h6.4" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    pdf: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 2.8h8l4 4V21H6V2.8z" fill="#e0323f"/><path d="M14 2.8v4h4" fill="#ff9aa2"/><path d="M8.5 13h7M8.5 16.4h5" stroke="#fff" stroke-width="1.8" stroke-linecap="round"/></svg>',
    img: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><rect x="3" y="4.5" width="18" height="15" rx="3" fill="#19a873"/><circle cx="8.4" cy="9.6" r="1.6" fill="#fff"/><path d="M4.5 17l5-5 4 4 3-2.6 3 3.6v.5a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V17z" fill="#bdf0dc"/></svg>',
    send: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M3 11.2L21 3l-8.2 18-2-7-7.8-2.8z" fill="#fff"/></svg>',
    back: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    top: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none"><path d="M6 14l6-6 6 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
  };

  function $(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function $$(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function byId(x) { return document.getElementById(x); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function won(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR') + '원'; }
  function wonN(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function fmtDT(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function stamp(d) { d = d || new Date(); return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function loadJSON(k, dflt) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? dflt : v; } catch (e) { return dflt; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function T() { try { return window.__talk || null; } catch (e) { return null; } }

  /* ══ 앱 저장 정보(사업자·프로필·차량·기존 dsState) 불러오기 ══ */
  function savedBiz() {
    var keys = ['rk_member_reg_v1', 'rk-partner-last-v1', 'rk_fleet_reg_v1', 'rk_biz_stamp', 'rk817c_biz_v1'];
    for (var i = 0; i < keys.length; i++) {
      var j = loadJSON(keys[i], null); if (!j || typeof j !== 'object') continue;
      var b = {
        name: String(j.company || j.name || j.bizName || j.supName || ''),
        ceo: String(j.ceo || j.rep || j.chief || ''),
        reg: String(j.bizNo || j.no || j.reg || j.regNo || ''),
        addr: String(j.bizAddr || j.addr || j.address || ''),
        tel: String(j.tel || j.phone || ''),
        uptae: String(j.bizType || j.type || j.uptae || ''),
        jongmok: String(j.bizItem || j.item || j.jongmok || '')
      };
      if (b.name === '○○렉카') b.name = '';
      if (b.name || b.reg) return b;
    }
    return null;
  }
  function appSeed() {
    var t = T(), d = (t && t.dsState) || {};
    var prof = loadJSON('rk101_profile_v1', null) || {};
    var sb = savedBiz() || {};
    var pb = prof.biz || {};
    var car = loadJSON('rk_ds_car_v1', null) || {};
    if (!sb.name && pb.name) sb.name = String(pb.name || '');
    if (!sb.ceo && pb.ceo) sb.ceo = String(pb.ceo || '');
    if (!sb.reg && pb.regNo) sb.reg = String(pb.regNo || '');
    if (!sb.jongmok && pb.bizItem) sb.jongmok = String(pb.bizItem || '');
    if (!sb.uptae && pb.bizType) sb.uptae = String(pb.bizType || '');
    var carNo = String(d.carNo || car.carNo || '');
    var carName = String(d.carType || car.carType || '');
    var weight = String(d.weight || '').replace(/[^0-9.]/g, '');
    if (!weight) { var mm = carName.match(/(\d+(?:\.\d+)?)\s*톤/); if (mm) weight = mm[1]; }
    var seg = (Number(d.seg) > 0) ? Number(d.seg) : (weight ? E.segOfWeight(weight) : 2);
    var passenger = /(승용|승합|세단|SUV|경차|인승)/i.test(carName);
    var storeIn = String(d.storeIn || '');
    if (!storeIn) storeIn = '';
    return {
      carNo: carNo, carName: carName, passenger: passenger,
      weight: weight, seg: passenger ? 0 : seg, km: Number(d.km) || 0,
      insCo: String(d.insCo || ''), insNo: String(d.insNo || ''),
      body: false, safety: false, flame: false, sur: {},
      crane: false, craneState: String(d.craneState || ''), craneOtHours: 0, hazExpose: false,
      winch: false, dolly: false, dollyType: String(d.dollyType || ''),
      store: false, storeIn: storeIn, etc: { ferry: 0, toll: 0, addon: 0 },
      towDate: String(d.towDate || d.when || ''), towFrom: String(d.towFrom || d.place || ''), via: String(d.via || ''),
      towTo: String(d.towTo || ''), towEnd: String(d.towEnd || ''), worker: String(d.worker || ''), truckNo: String(d.truck || ''),
      ownerTel: String(d.ownerTel || ''),
      biz: {
        name: String((d.biz && d.biz.name) || sb.name || ''), ceo: String((d.biz && d.biz.ceo) || sb.ceo || ''),
        reg: String((d.biz && d.biz.reg) || sb.reg || ''), addr: String((d.biz && d.biz.addr) || sb.addr || ''),
        tel: String((d.biz && d.biz.tel) || sb.tel || ''), uptae: String((d.biz && d.biz.uptae) || sb.uptae || ''),
        jongmok: String((d.biz && d.biz.jongmok) || sb.jongmok || '')
      }
    };
  }
  function fixState(st) {
    st = st || {};
    if (!st.etc || typeof st.etc !== 'object') st.etc = { ferry: 0, toll: 0, addon: 0 };
    if (!st.biz) st.biz = { name: '', ceo: '', reg: '', addr: '', tel: '', uptae: '', jongmok: '' };
    if (!st.sur) st.sur = {};
    st.seg = Math.max(0, Math.min(4, st.seg | 0));
    st.km = Math.max(0, Math.min(999, Math.round(num(st.km))));
    st.craneOtHours = Math.max(0, Math.min(23, Math.round(num(st.craneOtHours))));
    st.weight = (st.weight === 0 || st.weight) ? String(st.weight) : '';
    return st;
  }
  function loadState() {
    var saved = loadJSON(K_STATE, null);
    if (saved && typeof saved === 'object' && saved.carNo != null) return fixState(saved);
    return fixState(appSeed());
  }
  function persist() { try { saveJSON(K_STATE, S); } catch (e) {} }

  /* ══ 화면 골격 ══ */
  function shellHtml() {
    var h = '';
    h += '<div class="k932-shell" role="dialog" aria-modal="true" aria-label="표준요금계산서">';
    h += '<header class="k932-hd" id="k932Hdr">';
    h += ' <div class="k932-hrow">';
    h += '  <button type="button" class="k932-ib" id="k932Back" aria-label="뒤로">' + ICONS.back + '</button>';
    h += '  <div class="k932-ttl"><b>표준요금계산서</b><span class="k932-law">2020.10.1 시행</span></div>';
    h += '  <button type="button" class="k932-ib ghost" id="k932Top" aria-label="맨 위로">' + ICONS.top + '</button>';
    h += ' </div>';
    h += ' <div class="k932-totalbar">';
    h += '  <div class="k932-tmain"><span class="k932-tlab">청구 합계 <small>VAT 포함</small></span><b class="k932-tval" id="k932Total">0원</b></div>';
    h += '  <div class="k932-splits">';
    h += '   <button type="button" class="k932-spl s1" data-goto="2"><i></i><span>소계 ① 할증 적용</span><b id="k932TS1">0원</b></button>';
    h += '   <button type="button" class="k932-spl s2" data-goto="2"><i></i><span>소계 ② 할증 미적용</span><b id="k932TS2">0원</b></button>';
    h += '  </div>';
    h += ' </div>';
    h += ' <nav class="k932-steps" id="k932Steps" aria-label="3단계">';
    h += '  <button type="button" class="k932-st on" data-step="1"><i>1</i><span>차량·거리</span></button>';
    h += '  <button type="button" class="k932-st" data-step="2"><i>2</i><span>요금 항목</span></button>';
    h += '  <button type="button" class="k932-st" data-step="3"><i>3</i><span>양식·발행</span></button>';
    h += ' </nav>';
    h += '</header>';

    h += '<main id="rk932Main">';
    /* ── 1단계 ── */
    h += '<section class="k932-page on" id="k932P1">';
    h += ' <div class="k932-card">';
    h += '  <div class="k932-chd"><span class="k932-ic blue">' + ICONS.truck + '</span><b>피견인차</b><span class="k932-mini" id="k932CarMini">차량번호</span></div>';
    h += '  <div class="k932-frow2">';
    h += '   <label class="k932-field"><span>차량번호</span><input id="k932CarNo" autocomplete="off" placeholder="12가3456"></label>';
    h += '   <label class="k932-field"><span>차명</span><input id="k932CarName" autocomplete="off" placeholder="5톤 윙바디"></label>';
    h += '  </div>';
    h += '  <button type="button" class="k932-bigtog" id="k932Passenger" aria-pressed="false"><span class="k932-box"></span><span class="k932-bt1">승용·12인승 이하 승합</span><span class="k932-bt2">1구간 고정 · 초과 불인정</span></button>';
    h += ' </div>';

    h += ' <div class="k932-card">';
    h += '  <div class="k932-chd"><span class="k932-ic sky">' + ICONS.weight + '</span><b>공차중량 · 구간</b><span class="k932-mini" id="k932SegMini">3구간 · 4~8톤</span></div>';
    h += '  <div class="k932-wtrow">';
    h += '   <button type="button" class="k932-stepbtn" data-wt="-0.5" aria-label="0.5톤 줄이기">−</button>';
    h += '   <div class="k932-wtbox"><input id="k932Weight" inputmode="decimal" autocomplete="off" aria-label="공차중량 톤"><span>t</span></div>';
    h += '   <button type="button" class="k932-stepbtn" data-wt="0.5" aria-label="0.5톤 늘리기">+</button>';
    h += '  </div>';
    h += '  <div class="k932-segchips" id="k932SegChips"></div>';
    h += ' </div>';

    h += ' <div class="k932-card">';
    h += '  <div class="k932-chd"><span class="k932-ic violet">' + ICONS.route + '</span><b>견인 거리</b><span class="k932-mini">편도 최단거리</span></div>';
    h += '  <div class="k932-kmrow">';
    h += '   <button type="button" class="k932-stepbtn" id="k932KmMinus" aria-label="1km 줄이기">−</button>';
    h += '   <div class="k932-kmbox"><input id="k932Km" inputmode="numeric" autocomplete="off" aria-label="견인 거리 km"><span>km</span></div>';
    h += '   <button type="button" class="k932-stepbtn" id="k932KmPlus" aria-label="1km 늘리기">+</button>';
    h += '  </div>';
    h += '  <div class="k932-kmquick"><button type="button" data-kmadd="5">+5</button><button type="button" data-kmadd="10">+10</button><button type="button" data-kmadd="50">+50</button><button type="button" data-kmset="100">100km</button></div>';
    h += '  <div class="k932-calcrow"><span id="k932KmCalc">거리 입력</span><b id="k932KmAmt">0원</b></div>';
    h += ' </div>';

    h += ' <div class="k932-card tight">';
    h += '  <button type="button" class="k932-foldhd" id="k932FoldHd" aria-expanded="false"><span class="k932-ic violet" style="width:28px;height:28px;border-radius:9px">' + ICONS.doc + '</span><b>견인차 · 공급자</b><span class="k932-fsum" id="k932FoldSum">정보 없음</span><span class="k932-fcv" id="k932FoldCv">▾</span></button>';
    h += '  <div class="k932-foldb" id="k932FoldB" hidden>';
    h += '   <div class="k932-frow3">';
    h += '    <label class="k932-field"><span>견인차 번호</span><input id="k932TruckNo" autocomplete="off" placeholder="82가0291"></label>';
    h += '    <label class="k932-field"><span>작업자</span><input id="k932Worker" autocomplete="off" placeholder="작업자 이름"></label>';
    h += '    <label class="k932-field"><span>견인일시</span><input id="k932Start" autocomplete="off" placeholder="2027-01-01 19:40"></label>';
    h += '   </div>';
    h += '   <div class="k932-frow3">';
    h += '    <label class="k932-field"><span>견인지</span><input id="k932From" autocomplete="off" placeholder="출발(견인) 장소"></label>';
    h += '    <label class="k932-field"><span>경유지</span><input id="k932Via" autocomplete="off" placeholder="경유지"></label>';
    h += '    <label class="k932-field"><span>도착지</span><input id="k932To" autocomplete="off" placeholder="도착 장소"></label>';
    h += '   </div>';
    h += '   <div class="k932-frow3">';
    h += '    <label class="k932-field"><span>상호</span><input id="k932SupName" autocomplete="off" placeholder="상호"></label>';
    h += '    <label class="k932-field"><span>대표자</span><input id="k932SupCeo" autocomplete="off" placeholder="대표자"></label>';
    h += '    <label class="k932-field"><span>등록번호</span><input id="k932SupReg" autocomplete="off" placeholder="000-00-00000"></label>';
    h += '   </div>';
    h += '   <div class="k932-frow3">';
    h += '    <label class="k932-field"><span>사업장소재지</span><input id="k932SupAddr" autocomplete="off" placeholder="사업장 주소"></label>';
    h += '    <label class="k932-field"><span>업태</span><input id="k932SupUptae" autocomplete="off" placeholder="운송업"></label>';
    h += '    <label class="k932-field"><span>종목</span><input id="k932SupJong" autocomplete="off" placeholder="구난형 특수자동차"></label>';
    h += '   </div>';
    h += '  </div>';
    h += ' </div>';

    h += ' <div class="k932-card tight">';
    h += '  <div class="k932-frow2">';
    h += '   <label class="k932-field"><span>보험사</span><input id="k932Ins" autocomplete="off" placeholder="보험사 (회차비는 비움)"></label>';
    h += '   <label class="k932-field"><span>접수번호</span><input id="k932InsNo" autocomplete="off" placeholder="접수 번호"></label>';
    h += '  </div>';
    h += ' </div>';
    h += '</section>';

    /* ── 2단계 ── */
    h += '<section class="k932-page" id="k932P2">';
    h += ' <div class="k932-grp g1">';
    h += '  <div class="k932-ghd"><span class="dot"></span><b>소계 ①</b><span>할증 적용</span><b class="k932-gam" id="k932G1Amt">0원</b></div>';
    h += '  <div class="k932-row" id="k932RowTow"><span class="k932-ic blue sm">' + ICONS.truck + '</span><div class="k932-rt"><b>견인운임</b><small id="k932TowSub">—</small></div><b class="k932-ra" id="k932TowAmt">0원</b></div>';
    h += '  <button type="button" class="k932-row tog" id="k932TgBody"><span class="k932-ck"></span><div class="k932-rt"><b>하체작업비</b><small id="k932BodySub">구간 단가</small></div><b class="k932-ra" id="k932BodyAmt">0원</b></button>';
    h += '  <button type="button" class="k932-row tog" id="k932TgSafety"><span class="k932-ck"></span><div class="k932-rt"><b>안전조치비</b><small>중량 무관 일괄</small></div><b class="k932-ra" id="k932SafetyAmt">15,000원</b></button>';
    h += '  <button type="button" class="k932-chip wide" id="k932ChFlame"><i></i><span>불꽃신호기</span><em>+15,000 · 야간+고속</em></button>';
    h += '  <div class="k932-subhd">할증 <small>견인·하체·안전에만</small></div>';
    h += '  <div class="k932-chipgrid" id="k932SurChips"></div>';
    h += '  <div class="k932-row total"><span>할증료 <small id="k932SurRate">선택 없음</small></span><b class="k932-ra" id="k932SurAmt">0원</b></div>';
    h += '  <div class="k932-row sub1"><span>소계 ①</span><b class="k932-ra" id="k932S1Amt">0원</b></div>';
    h += ' </div>';

    h += ' <div class="k932-grp g2">';
    h += '  <div class="k932-ghd"><span class="dot"></span><b>소계 ②</b><span>할증 미적용</span><b class="k932-gam" id="k932G2Amt">0원</b></div>';
    h += '  <div class="k932-item" id="k932CraneItem">';
    h += '   <button type="button" class="k932-row tog" id="k932TgCrane"><span class="k932-ck"></span><div class="k932-rt"><b>구난장비 <small>크레인</small></b><small id="k932CraneSub">기본 4시간 포함</small></div><b class="k932-ra" id="k932CraneAmt">0원</b></button>';
    h += '   <div class="k932-crow"><span class="k932-lbl">구난상태</span><div class="k932-chiprow" id="k932StateChips"></div></div>';
    h += '   <div class="k932-crow"><span class="k932-lbl">사용시간</span><button type="button" class="k932-otbtn" data-ot="-1" aria-label="초과 시간 줄이기">−</button><b id="k932OtVal">4시간</b><button type="button" class="k932-otbtn" data-ot="1" aria-label="초과 시간 늘리기">+</button><span class="k932-otext" id="k932OtAdd">초과 0시간 · 0원</span></div>';
    h += '   <button type="button" class="k932-chip wide amber" id="k932ChHazExp" style="margin:4px 10px 2px;width:auto"><i></i><span>위험물 노출·손상</span><em>단독 구난 +30%</em></button>';
    h += '  </div>';
    h += '  <button type="button" class="k932-row tog" id="k932TgWinch"><span class="k932-ck"></span><div class="k932-rt"><b>윈치</b><small>윈치만 사용 → 크레인 40%</small></div><b class="k932-ra" id="k932WinchAmt">0원</b></button>';
    h += '  <div class="k932-item" id="k932DollyItem">';
    h += '   <button type="button" class="k932-row tog" id="k932TgDolly"><span class="k932-ck"></span><div class="k932-rt"><b>돌리</b><small>견인장비 1회 · 77,000원</small></div><b class="k932-ra" id="k932DollyAmt">77,000원</b></button>';
    h += '   <div class="k932-crow"><span class="k932-lbl">적용기준</span><div class="k932-chiprow" id="k932DollyChips"></div></div>';
    h += '  </div>';
    h += '  <div class="k932-item" id="k932StoreItem">';
    h += '   <button type="button" class="k932-row tog" id="k932TgStore"><span class="k932-ck"></span><div class="k932-rt"><b>보관료</b><small id="k932StoreSub">72시간 경과 후 1일</small></div><b class="k932-ra" id="k932StoreAmt">0원</b></button>';
    h += '   <div class="k932-crow"><span class="k932-lbl">입고일시</span><input class="k932-tin" id="k932StoreIn" placeholder="2027-01-01 14:00" autocomplete="off"><span class="k932-stx" id="k932StoreDays">—</span></div>';
    h += '  </div>';
    h += '  <div class="k932-item" id="k932EtcItem">';
    h += '   <div class="k932-row" id="k932RowEtc" style="border:0;background:transparent;margin-bottom:2px"><span class="k932-ck" style="border-style:dashed"></span><div class="k932-rt"><b>기타 신고요금 <small>실비</small></b><small>도선료 · 통행료 · 첨가물품비</small></div><b class="k932-ra" id="k932EtcAmt">0원</b></div>';
    h += '   <div class="k932-etcr"><label for="k932EtcFerry">도선료</label><input id="k932EtcFerry" inputmode="numeric" autocomplete="off" placeholder="0"></div>';
    h += '   <div class="k932-etcr"><label for="k932EtcToll">통행료</label><input id="k932EtcToll" inputmode="numeric" autocomplete="off" placeholder="0"></div>';
    h += '   <div class="k932-etcr"><label for="k932EtcAddon">첨가물품비</label><input id="k932EtcAddon" inputmode="numeric" autocomplete="off" placeholder="0"></div>';
    h += '  </div>';
    h += '  <div class="k932-row sub2"><span>소계 ②</span><b class="k932-ra" id="k932S2Amt">0원</b></div>';
    h += ' </div>';
    h += '</section>';

    /* ── 3단계 ── */
    h += '<section class="k932-page" id="k932P3">';
    h += ' <div class="k932-issue" id="k932Issue"></div>';
    h += ' <div class="k932-sheet" id="k932Sheet"></div>';
    h += '</section>';
    h += '</main>';

    h += '<footer class="k932-ftr" id="k932Ftr">';
    h += ' <div class="k932-fbar" id="k932F1"><button type="button" class="k932-btn primary" id="k932To2">다음 · 요금 항목 →</button></div>';
    h += ' <div class="k932-fbar" id="k932F2" hidden><button type="button" class="k932-btn ghost" id="k932To1">← 이전</button><button type="button" class="k932-btn primary" id="k932To3">다음 · 양식·발행 →</button></div>';
    h += ' <div class="k932-fbar" id="k932F3" hidden><button type="button" class="k932-btn ghost" id="k932To2b">← 이전</button><button type="button" class="k932-btn pv" id="k932BtnPdf">' + ICONS.pdf + 'PDF</button><button type="button" class="k932-btn pv" id="k932BtnImg">' + ICONS.img + '이미지</button><button type="button" class="k932-btn primary" id="k932BtnSend">' + ICONS.send + '보험사 전송</button></div>';
    h += '</footer>';
    h += '<div class="k932-toast" id="k932Toast"></div>';
    h += '</div>';
    return h;
  }

  /* ══ 값 반영 도우미 ══ */
  function setTxt(x, s) { var e = byId(x); if (e && e.textContent !== s) e.textContent = s; }
  function setVal(x, v) { var e = byId(x); if (e && document.activeElement !== e && e.value !== v) e.value = v; }
  function setOn(el, cls, on) { if (el) el.classList.toggle(cls, !!on); }
  function amtTxt(n) { return n > 0 ? won(n) : ''; }
  function dtTxt(d) { return d ? fmtDT(d) : ''; }

  function kmTxt(c) {
    if (!(c.km > 0)) return '';
    if (!c.tow.over) return c.km + ' km' + (c.tow.rounded !== c.km ? (' (' + c.tow.rounded + ' km 기준)') : '');
    return c.km + ' km (100km + 10km×' + c.tow.units + ')';
  }

  /* 공식 표 행 데이터 — 화면 양식·인쇄·이미지·견적 기록 공용 */
  function sheetRows(c) {
    var wt = String(S.weight == null ? '' : S.weight).replace(/[^0-9.]/g, '');
    var g1 = [];
    g1.push({
      nm: '견인운임',
      dt: '○ 피견인차 차량중량(공차상태) : ' + (wt ? wt + ' t' : '') + ' (구간 : ' + c.segLabel + (S.passenger ? ' · 승용·12인승 이하 승합 고정' : '') + ')<br/>○ 견인거리 : ' + (kmTxt(c) || '—'),
      am: c.tow.amount, rm: ''
    });
    g1.push({ nm: '하체작업비', dt: '○ 작업내용 : ' + (c.bodyOn ? (c.turnOn ? '하체작업 (회차분)' : '하체작업') : ''), am: c.bodyAmt, rm: '' });
    g1.push({
      nm: '안전조치비',
      dt: '○ 내용 : ' + (S.safety ? ('후방 안전조치' + (c.flameAmt ? ' + 불꽃신호기' : '')) : ''),
      am: c.safetyAmt + c.flameAmt, rm: ''
    });
    var surNames = c.activeSur.map(function (x) { return x.label; });
    if (c.turnOn) surNames.push('회차비');
    g1.push({
      nm: '할증료',
      dt: '○ 할증 항목 : ' + (c.activeSur.length ? c.activeSur.map(function (x) { return x.label; }).join(' · ') : '없음') +
        '<br/>○ 할증률 : ' + (c.pct > 0 ? c.pct + '%' : '없음'),
      am: c.surAmt, rm: ''
    });
    if (c.turnOn) {
      g1.push({
        nm: '회차비',
        dt: '○ 회차 작업 : 하체작업비 + 10km 운임의 50%<br/>○ 10km 운임 ' + wonN(E.TOW[0][c.seg]) + '원의 50% = ' + wonN(c.turnAdd) + '원',
        am: c.turnAdd, rm: ''
      });
    }
    var g2 = [];
    var crDet = '○ 구난상태 : [전복, 전도, 추락]' + (c.craneOn && S.craneState ? ' → ' + esc(S.craneState) : '');
    crDet += '<br/>○ 사용시간 : ' + (c.craneOn ? ((4 + c.otHours) + '시간' + (c.otHours ? ' (기본 4시간 + 초과 ' + c.otHours + '시간)' : '') + (c.otBlocked ? ' · 승용·12인승 이하 → 초과 불인정' : '')) : '');
    if (c.hazAmt > 0) crDet += '<br/>○ 장비 위험물질 노출·손상 +30% : +' + wonN(c.hazAmt) + '원';
    g2.push({ nm: '구난장비사용료<br/>(기본 4시간)', nmPlain: '구난장비사용료 (기본 4시간)', dt: crDet, am: c.craneAmt, rm: '해당사항<br/>체크' });
    g2.push({ nm: '윈치사용료<br/>(구난장비사용료의 40%)', nmPlain: '윈치사용료 (구난장비사용료의 40%)', dt: '○ 작업내용 : ' + (c.winchAmt ? '윈치만 사용 (구난장비사용료의 40%)' : ''), am: c.winchAmt, rm: '' });
    g2.push({ nm: '견인장비사용료<br/>(돌리)', nmPlain: '견인장비사용료 (돌리)', dt: '○ 적용기준 : [4륜, 전륜, 후륜, 전자브레이크]' + (c.dollyAmt && S.dollyType ? ' → ' + esc(S.dollyType) : ''), am: c.dollyAmt, rm: '해당사항<br/>체크' });
    var stDet = '○ 입고일시 : ' + esc(S.storeIn || '') + '<br/>○ 총 ( ' + (c.storeAmt ? c.days : '') + ' )일간 보관';
    if (c.storeOn && !String(S.storeIn || '').trim()) stDet += '<br/>○ 입고일시 입력 필요';
    else if (c.storeOn && !c.storeReady) stDet += '<br/>○ 입고 후 72시간 이내 — 청구 불가';
    if (c.storeCap) stDet += ' · 1회 500,000원 상한';
    g2.push({ nm: '보관료<br/>(일당)', nmPlain: '보관료 (일당)', dt: stDet, am: c.storeAmt, rm: '' });
    var ecLines = [];
    E.ETC3.forEach(function (x) { if (c.etc[x.k] > 0) ecLines.push('○ ' + x.label + ' : ' + wonN(c.etc[x.k]) + '원'); });
    g2.push({ nm: '기타 신고요금', dt: ecLines.join('<br/>'), am: c.etcAmt, rm: '' });
    return { g1: g1, g2: g2 };
  }

  /* ══ 3단계 — 공식 양식(11쪽) 그대로 ══ */
  function sheetHtml(c) {
    var rows = sheetRows(c);
    var b = S.biz || {};
    var h = '';
    h += '<div class="sh-title">차량 견인·구난 운임 요금 표준계산서</div>';
    h += '<div class="sh-sub">[붙임 1] · 국토교통부 고시 「구난형 특수자동차 운임·요금표」(2020.10.1. 시행) · 부가세 포함</div>';
    h += '<div class="sh-meta"><span>보험사 : <b>' + esc(S.insCo || '') + '</b></span><span>접수 번호 : <b>' + esc(S.insNo || '') + '</b></span></div>';

    /* 피견인차 | 공급자 — 좌우 2표(공급자는 업태·종목 별도 줄) */
    h += '<div class="k932-boxes">';
    h += '<table class="box"><colgroup><col style="width:10%"/><col style="width:34%"/><col style="width:56%"/></colgroup><tbody>';
    h += '<tr><th class="v" rowspan="4">피견인차</th><th class="k">견인일자</th><td>' + esc(S.towDate || '') + '</td></tr>';
    h += '<tr><th class="k">차명</th><td>' + esc(S.carName || '') + '</td></tr>';
    h += '<tr><th class="k">차량번호</th><td>' + esc(S.carNo || '') + '</td></tr>';
    h += '<tr><th class="k">연락처</th><td>' + esc(S.ownerTel || '') + '</td></tr>';
    h += '</tbody></table>';
    h += '<table class="box"><colgroup><col style="width:10%"/><col style="width:34%"/><col style="width:56%"/></colgroup><tbody>';
    h += '<tr><th class="v" rowspan="6">공급자</th><th class="k">등록번호</th><td>' + esc(b.reg || '') + '</td></tr>';
    h += '<tr><th class="k">상호</th><td>' + esc(b.name || '') + '</td></tr>';
    h += '<tr><th class="k">대표자</th><td>' + esc(b.ceo || '') + '</td></tr>';
    h += '<tr><th class="k">사업장소재지</th><td>' + esc(b.addr || '') + '</td></tr>';
    h += '<tr><th class="k">업태</th><td>' + esc(b.uptae || '') + '</td></tr>';
    h += '<tr><th class="k">종목</th><td>' + esc(b.jongmok || '') + '</td></tr>';
    h += '</tbody></table>';
    h += '</div>';

    /* 견인차 */
    var route = '견인지 ' + esc(S.towFrom || '') + ' → 경유지 ' + esc(S.via || '') + ' → 도착지 ' + esc(S.towTo || '');
    h += '<table class="box"><colgroup><col style="width:10%"/><col style="width:26%"/><col style="width:64%"/></colgroup><tbody>';
    h += '<tr><th class="v" rowspan="4">견인차</th><th class="k">차량번호</th><td>' + esc(S.truckNo || '') + '</td></tr>';
    h += '<tr><th class="k">작업자(운송종사자)명</th><td>' + esc(S.worker || '') + '</td></tr>';
    h += '<tr><th class="k">견인지 · 경유지 · 도착지</th><td>' + route + '</td></tr>';
    h += '<tr><th class="k">견인 시작·도착 일시</th><td>' + esc(S.towDate || '') + (S.towEnd ? (' ~ ' + esc(S.towEnd)) : '') + '</td></tr>';
    h += '</tbody></table>';

    /* 공식 표 */
    h += '<table class="itbl"><colgroup><col style="width:5.5%"/><col style="width:15%"/><col style="width:49%"/><col style="width:20%"/><col style="width:10.5%"/></colgroup>';
    h += '<thead><tr><th></th><th>구분</th><th>산출내역</th><th>금액</th><th>비고</th></tr></thead><tbody>';
    var n1 = rows.g1.length + 1;
    rows.g1.forEach(function (r, i) {
      h += '<tr>' + (i === 0 ? '<th class="grp" rowspan="' + n1 + '">할증적용</th>' : '') +
        '<th class="nm">' + r.nm + '</th><td class="dt">' + r.dt + '</td><td class="am">' + amtTxt(r.am) + '</td><td class="rm">' + r.rm + '</td></tr>';
    });
    h += '<tr class="sub"><td colspan="2" style="text-align:center">소계 ①</td><td class="am">' + won(c.sub1) + '</td><td class="rm">100원 미만 4사5입</td></tr>';

    var n2 = rows.g2.length + 1;
    rows.g2.forEach(function (r, i) {
      h += '<tr>' + (i === 0 ? '<th class="grp mi" rowspan="' + n2 + '">할증미적용</th>' : '') +
        '<th class="nm">' + r.nm + '</th><td class="dt">' + r.dt + '</td><td class="am">' + amtTxt(r.am) + '</td><td class="rm">' + r.rm + '</td></tr>';
    });
    h += '<tr class="sub"><td colspan="2" style="text-align:center">소계 ②</td><td class="am">' + won(c.sub2) + '</td><td class="rm">—</td></tr>';
    h += '<tr class="grand"><td colspan="3" style="text-align:center">청구 합계 (소계 ① + ②)</td><td class="big">' + won(c.total) + '</td><td class="rm"></td></tr>';
    h += '</tbody></table>';
    h += '<div class="sh-foot">첨부 : 표준계산서 · 사업허가증 · 증빙사진(현장·차량) · 부가세 포함 · 2020.10.1. 시행</div>';
    return h;
  }

  /* 견적 기록용 행 구조(기존 견적조회·재인쇄와 같은 모양) */
  function invoiceRows(c) {
    var rows = sheetRows(c);
    function strip(html) { return String(html || '').replace(/<br\/>/g, '\n').replace(/<[^>]+>/g, ''); }
    var g1 = rows.g1.map(function (r) { return { cat: 'blue', name: strip(r.nm), nameLines: [strip(r.nm)], detail: strip(r.dt), amount: r.am, note: r.rm ? strip(r.rm) : '' }; });
    var g2 = rows.g2.map(function (r) { return { cat: 'orange', name: r.nmPlain || strip(r.nm), nameLines: [r.nmPlain || strip(r.nm)], detail: strip(r.dt), amount: r.am, note: r.rm ? strip(r.rm) : '' }; });
    return {
      rows: [
        { group: '할증적용', tone: 'blue', items: g1, sub: { label: '소계 ①', amount: c.sub1 } },
        { group: '할증미적용', tone: 'orange', items: g2, sub: { label: '소계 ②', amount: c.sub2 } }
      ],
      total: c.total, sub1: c.sub1, sub2: c.sub2,
      info: { when: S.towDate || '', storeIn: S.storeIn || '', weight: String(S.weight || ''), km: String(c.km || '') }
    };
  }
  function summaryLines(c) {
    var L = [];
    if (c.tow.amount > 0) L.push('견인운임 · ' + c.segLabel + ' · ' + kmTxt(c) + ' — ' + won(c.tow.amount));
    if (c.bodyAmt > 0) L.push('하체작업비 — ' + won(c.bodyAmt));
    if (c.safetyAmt + c.flameAmt > 0) L.push('안전조치비' + (c.flameAmt ? '(불꽃신호기)' : '') + ' — ' + won(c.safetyAmt + c.flameAmt));
    if (c.pct > 0) L.push('할증료 ' + c.activeSur.map(function (x) { return x.label; }).join('·') + ' ' + c.pct + '% — ' + won(c.surAmt));
    if (c.turnOn) L.push('회차비 — ' + won(c.turnAmt));
    if (c.craneAmt > 0) L.push('구난장비(크레인) — ' + won(c.craneAmt));
    if (c.winchAmt > 0) L.push('윈치 — ' + won(c.winchAmt));
    if (c.dollyAmt > 0) L.push('돌리 — ' + won(c.dollyAmt));
    if (c.storeAmt > 0) L.push('보관료 ' + c.days + '일 — ' + won(c.storeAmt));
    if (c.etcAmt > 0) L.push('기타 신고요금(실비) — ' + won(c.etcAmt));
    return L;
  }

  /* ══ 렌더 ══ */
  function curCalc() { return E.compute(S, Date.now()); }
  function after() { try { E.normalize(S); persist(); render(); } catch (e) {} }
  function toast(msg) {
    var t = byId('k932Toast'); if (!t) return;
    t.textContent = msg; t.classList.add('on');
    clearTimeout(R.toastT); R.toastT = setTimeout(function () { t.classList.remove('on'); }, 2000);
  }
  function render() {
    if (!S) S = loadState();
    var c = curCalc();
    setTxt('k932Total', won(c.total)); setTxt('k932TS1', won(c.sub1)); setTxt('k932TS2', won(c.sub2));
    $$('#k932Steps .k932-st').forEach(function (b) { b.classList.toggle('on', +b.getAttribute('data-step') === R.step); });
    ['k932P1', 'k932P2', 'k932P3'].forEach(function (x, i) { var e = byId(x); if (e) e.classList.toggle('on', (i + 1) === R.step); });
    var hd = byId('k932Hdr'); if (hd) hd.classList.toggle('slim', R.step === 3);
    var f1 = byId('k932F1'), f2 = byId('k932F2'), f3 = byId('k932F3');
    if (f1) f1.hidden = R.step !== 1; if (f2) f2.hidden = R.step !== 2; if (f3) f3.hidden = R.step !== 3;
    var ftr = byId('k932Ftr'); if (ftr) ftr.classList.toggle('f3', R.step === 3);
    renderP1(c); renderP2(c); renderP3(c);
  }

  function renderP1(c) {
    setTxt('k932CarMini', S.carNo || '차량번호');
    setTxt('k932SegMini', E.SEGS[c.seg].label + ' · ' + E.SEGS[c.seg].cap + (S.passenger ? ' (고정)' : ''));
    $$('#k932SegChips .k932-segchip').forEach(function (b) { var i = +b.getAttribute('data-seg'); b.classList.toggle('on', i === c.seg); b.disabled = !!S.passenger; });
    var pg = byId('k932Passenger'); if (pg) { pg.classList.toggle('on', !!S.passenger); pg.setAttribute('aria-pressed', S.passenger ? 'true' : 'false'); }
    setVal('k932CarNo', S.carNo || ''); setVal('k932CarName', S.carName || '');
    setVal('k932Weight', (S.weight === '' || S.weight == null) ? '' : String(S.weight));
    setVal('k932Km', c.km > 0 ? String(c.km) : '');
    setVal('k932Ins', S.insCo || ''); setVal('k932InsNo', S.insNo || '');

    var kmT, kmA;
    if (!(c.km > 0)) { kmT = S.passenger ? (E.SEGS[0].label + ' · 거리 입력') : '거리 입력'; kmA = '0원'; }
    else if (!c.tow.over) { kmT = c.km + 'km' + (c.tow.rounded !== c.km ? (' → ' + c.tow.rounded + 'km 기준') : ' · 5km 단위'); kmA = won(c.tow.amount); }
    else { kmT = c.km + 'km = 100km ' + wonN(c.tow.base) + ' + ' + c.tow.units + '×10km ' + wonN(E.TOW_INC[c.seg]); kmA = won(c.tow.amount); }
    setTxt('k932KmCalc', kmT); setTxt('k932KmAmt', kmA);

    var fsum = [S.truckNo, S.worker, S.towTo].filter(function (x) { return String(x || '').trim(); }).join(' · ') || '정보 없음';
    setTxt('k932FoldSum', fsum);
    setVal('k932TruckNo', S.truckNo || ''); setVal('k932Worker', S.worker || ''); setVal('k932Start', S.towDate || '');
    setVal('k932From', S.towFrom || ''); setVal('k932Via', S.via || ''); setVal('k932To', S.towTo || '');
    var b = S.biz || {};
    setVal('k932SupName', b.name || ''); setVal('k932SupCeo', b.ceo || ''); setVal('k932SupReg', b.reg || '');
    setVal('k932SupAddr', b.addr || ''); setVal('k932SupUptae', b.uptae || ''); setVal('k932SupJong', b.jongmok || '');
  }

  function renderP2(c) {
    setTxt('k932G1Amt', won(c.sub1)); setTxt('k932G2Amt', won(c.sub2));
    setTxt('k932TowSub', E.SEGS[c.seg].label + ' · ' + (c.tow.over ? (c.km + 'km (10km×' + c.tow.units + ')') : (c.tow.rounded ? c.tow.rounded + 'km' : '미입력')));
    setTxt('k932TowAmt', won(c.tow.amount));
    var tb = byId('k932TgBody'); if (tb) tb.classList.toggle('on', !!S.body);
    setTxt('k932BodySub', E.SEGS[c.seg].label + ' · ' + wonN(E.BODY[c.seg]) + '원');
    setTxt('k932BodyAmt', won(c.bodyAmt));
    var ts = byId('k932TgSafety'); if (ts) ts.classList.toggle('on', !!S.safety);
    setTxt('k932SafetyAmt', won(c.safetyAmt + c.flameAmt));
    var fl = byId('k932ChFlame');
    if (fl) {
      fl.classList.toggle('on', !!(S.flame && c.flameOk)); fl.disabled = !c.flameOk;
      var flem = fl.querySelector('em'); if (flem) flem.textContent = c.flameOk ? '+15,000' : '+15,000 · 야간+고속';
    }
    var hazOn = !!(S.sur.haz || S.sur.exp || S.sur.rad);
    $$('#k932SurChips .k932-chip').forEach(function (b) {
      var k = b.getAttribute('data-sur'); var on = !!S.sur[k];
      b.classList.toggle('on', on);
      var dis = false;
      if (k === 'load30') dis = hazOn || c.seg !== 4;
      if (k === 'turn') dis = (c.tow.amount > 0) || (String(S.insCo || '').trim().length > 0);
      b.disabled = dis && !on;
      b.style.opacity = (dis && !on) ? '.38' : '';
    });
    var rate = '선택 없음';
    if (c.pct > 0) rate = c.activeSur.map(function (x) { return x.label; }).join(' + ') + ' · ' + c.pct + '%';
    if (c.turnOn) rate = (c.pct > 0 ? rate + ' + ' : '') + '회차비(10km 50%)';
    setTxt('k932SurRate', rate);
    setTxt('k932SurAmt', won(c.surAmt + (c.turnOn ? c.turnAdd : 0)));
    setTxt('k932S1Amt', won(c.sub1));

    var tc = byId('k932TgCrane'); if (tc) tc.classList.toggle('on', !!c.craneOn);
    setTxt('k932CraneSub', S.passenger ? '승용·12인승 이하 → 초과 불인정' : '기본 4시간 포함');
    setTxt('k932CraneAmt', won(c.craneAmt));
    $$('#k932StateChips .k932-chip').forEach(function (b) {
      b.classList.toggle('on', !!c.craneOn && b.getAttribute('data-state') === S.craneState);
      b.disabled = !c.craneOn;
    });
    setTxt('k932OtVal', (4 + c.otHours) + '시간');
    setTxt('k932OtAdd', c.otBlocked ? '승용·12인승 이하 → 초과 불인정' : ('초과 ' + c.otHours + '시간 · ' + won(c.otAmt)));
    $$('.k932-otbtn[data-ot]').forEach(function (b) { b.disabled = !c.craneOn || c.otBlocked; });
    var he = byId('k932ChHazExp');
    if (he) {
      var hazReady = !!(c.craneOn && c.tow.amount === 0);
      he.classList.toggle('on', !!S.hazExpose && hazReady);
      he.disabled = !hazReady;
      var hem = he.querySelector('em'); if (hem) hem.textContent = !hazReady ? '단독 구난만' : (S.hazExpose ? ('+' + won(c.hazAmt)) : '+30%');
    }
    var tw = byId('k932TgWinch'); if (tw) tw.classList.toggle('on', !!S.winch);
    setTxt('k932WinchAmt', won(E.WINCH[c.seg]));
    var td = byId('k932TgDolly'); if (td) td.classList.toggle('on', !!S.dolly);
    setTxt('k932DollyAmt', won(E.DOLLY));
    $$('#k932DollyChips .k932-chip').forEach(function (b) {
      b.classList.toggle('on', !!S.dolly && b.getAttribute('data-dolly') === S.dollyType);
      b.disabled = !S.dolly;
    });
    var tst = byId('k932TgStore'); if (tst) tst.classList.toggle('on', !!S.store);
    var stSub = '72시간 경과 후 1일';
    if (S.store) {
      if (!String(S.storeIn || '').trim()) stSub = '입고일시를 적어 주세요';
      else if (c.hours <= 72) stSub = '72시간 이내 → 0원';
      else stSub = '72시간 경과 후 ' + c.days + '일' + (c.storeCap ? ' · 상한 500,000원' : '');
    }
    setTxt('k932StoreSub', stSub);
    setTxt('k932StoreAmt', won(c.storeAmt));
    setTxt('k932StoreDays', !S.store ? '—' : (!String(S.storeIn || '').trim() ? '—' : (c.hours <= 72 ? '72시간 이내' : (c.days + '일'))));
    setVal('k932StoreIn', S.storeIn || '');
    setVal('k932EtcFerry', c.etc.ferry ? String(c.etc.ferry) : '');
    setVal('k932EtcToll', c.etc.toll ? String(c.etc.toll) : '');
    setVal('k932EtcAddon', c.etc.addon ? String(c.etc.addon) : '');
    setTxt('k932EtcAmt', won(c.etcAmt));
    setTxt('k932S2Amt', won(c.sub2));
  }

  function renderP3(c) {
    var box = byId('k932Issue'); var miss = E.missing(S, c);
    if (box) {
      if (miss.length) { box.classList.add('on'); box.textContent = '발행 전 확인 — 빠진 칸: ' + miss.join(', '); }
      else { box.classList.remove('on'); box.textContent = ''; }
    }
    var sh = byId('k932Sheet'); if (sh) { var h = sheetHtml(c); if (sh.getAttribute('data-sig') !== h) { sh.innerHTML = h; sh.setAttribute('data-sig', h); } }
  }

  /* ══ 발행 전 확인 ══ */
  function issueMiss() { return E.missing(S, curCalc()); }
  function block(miss) {
    R.lastBlocked = { miss: miss.slice(), at: Date.now() };
    window.__rk932LastBlocked = R.lastBlocked;
    toast('빠진 칸: ' + miss.join(', '));
    return R.lastBlocked;
  }

  /* ══ 견적 기록(기존 견적조회 rk819_quotes_v1 와 같은 모양) ══ */
  function saveQuote() {
    try {
      var c = curCalc(); var all = loadJSON(K_QUOTES, []); if (Object.prototype.toString.call(all) !== '[object Array]') all = [];
      var carNo = String(S.carNo || '').trim();
      var rec = {
        id: ymd() + '_' + (carNo.replace(/\s+/g, '') || '차량'), date: ymd(), at: Date.now(), when: S.towDate || stamp(),
        carNo: carNo, carType: S.carName || '', owner: '', truck: S.truckNo || '',
        total: c.total, sub1: c.sub1, sub2: c.sub2, seg: c.seg, segLabel: c.segLabel, km: c.km, v932: true,
        snapshot: {
          summaryLines: summaryLines(c), invoiceRows: invoiceRows(c),
          consent: { carNo: carNo, carType: S.carName || '', owner: '', truck: S.truckNo || '', when: S.towDate || '', place: S.towFrom || '', biz: JSON.parse(JSON.stringify(S.biz || {})), extraChecks: [], sig: '', sigAt: '' },
          rec: null, photos: [], extras7: [], state: JSON.parse(JSON.stringify(S))
        }
      };
      var i = -1; for (var k = 0; k < all.length; k++) if (all[k] && all[k].id === rec.id) { i = k; break; }
      if (i >= 0) all[i] = rec; else all.unshift(rec);
      all.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
      if (all.length > 80) all = all.slice(0, 80);
      var ok = saveJSON(K_QUOTES, all);
      R.lastSave = { id: rec.id, at: rec.at, total: rec.total, ok: ok };
      window.__rk932LastSave = R.lastSave;
      return rec;
    } catch (e) { R.lastSave = { ok: false, err: String(e).slice(0, 120) }; window.__rk932LastSave = R.lastSave; return null; }
  }

  /* ══ 인쇄/PDF — 기존(doPrint)과 같은 방식: 새 창에 A4 1장 HTML → 인쇄(PDF로 저장) · 없으면 iframe 폴백 ══ */
  function measureSheetH(c) {
    try {
      var d = document.createElement('div');
      d.className = 'k932-sheet';
      d.style.cssText = 'position:fixed;left:-9999px;top:0;width:412px;visibility:hidden;pointer-events:none;border:0;border-radius:0;box-shadow:none;';
      d.innerHTML = sheetHtml(c || curCalc());
      document.body.appendChild(d);
      var h = d.offsetHeight || 0;
      document.body.removeChild(d);
      return h || 680;
    } catch (e) { return 680; }
  }
  function exportScale(c) {
    var h = measureSheetH(c);
    var s = Math.min(794 / 412, 1123 / h);
    s = Math.floor(s * 1000) / 1000;
    return s > 0.6 ? s : 0.6;
  }
  function printHtml() {
    var c = curCalc();
    var css = R.cssText || '';
    var sc = exportScale(c);
    var ov = '@page{size:A4;margin:0}html,body{margin:0;padding:0;background:#fff}'
      + 'body.k932-printdoc .k932-printzoom{zoom:' + sc + ';width:auto}'
      + 'body.k932-printdoc .k932-sheet{width:412px;margin:0 auto;border:0;border-radius:0;box-shadow:none;background:#fff}';
    return '<!DOCTYPE html><html lang="ko"><head><meta charset="utf-8"/><title>' + esc('렉카연대 표준계산서 ' + (S.carNo || '')) + '</title>'
      + '<style>' + css + ov + '</style></head><body class="k932-printdoc"><div class="k932-printzoom"><div class="k932-sheet">' + sheetHtml(c) + '</div></div></body></html>';
  }
  function doPdf() {
    var miss = issueMiss(); if (miss.length) { block(miss); return null; }
    var html = printHtml();
    try { window.__talkDSPrintHtml = html; window.__rk819PrintHtml = html; } catch (e0) {}
    var w = null; try { w = window.open('', '_blank'); } catch (e1) { w = null; }
    var via = '';
    if (w) {
      try { w.document.open(); w.document.write(html); w.document.close(); via = 'window'; setTimeout(function () { try { w.focus(); w.print(); } catch (e2) {} }, 450); } catch (e3) { w = null; }
    }
    if (!w) {
      try {
        var f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0';
        document.body.appendChild(f); f.srcdoc = html; via = 'iframe';
        f.onload = function () { setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e4) {} setTimeout(function () { try { f.parentNode.removeChild(f); } catch (e5) {} }, 60000); }, 380); };
      } catch (e6) {}
    }
    R.lastExport = { kind: 'invoice', fmt: 'pdf', at: Date.now(), len: html.length, via: via };
    window.__rk932LastExport = R.lastExport;
    try { window.__talkDSLast = { kind: 'invoice', fmt: 'pdf', name: '표준요금계산서.pdf', at: R.lastExport.at }; } catch (e7) {}
    saveQuote();
    toast('A4 1장 인쇄 창을 열었어요 — 「PDF로 저장」을 고르세요');
    return R.lastExport;
  }

  /* ══ 이미지 발행 — 공식 양식을 900×1273 PNG 로 ══ */
  function svgDocHtml(c) {
    var css = (R.cssText || '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
    var sc = exportScale(c);
    var left = Math.max(0, Math.round((794 - 412 * sc) / 2));
    var inner = '<div xmlns="http://www.w3.org/1999/xhtml" style="width:794px;height:1123px;background:#ffffff;overflow:hidden;">'
      + '<style type="text/css">' + css + '</style>'
      + '<div style="position:relative;left:' + left + 'px;width:412px;transform:scale(' + sc + ');transform-origin:top left;">'
      + '<div class="k932-sheet" style="border:0;border-radius:0;box-shadow:none;">' + sheetHtml(c) + '</div></div></div>';
    return '<svg xmlns="http://www.w3.org/2000/svg" width="794" height="1123" viewBox="0 0 794 1123"><foreignObject x="0" y="0" width="794" height="1123">' + inner + '</foreignObject></svg>';
  }
  function doPng() {
    var miss = issueMiss(); if (miss.length) { block(miss); return null; }
    var c = curCalc();
    var svg = svgDocHtml(c);
    var img = new Image();
    R.pngPending = true; window.__rk932PngPending = true;
    img.onload = function () {
      try {
        var cv = document.createElement('canvas'); cv.width = 900; cv.height = 1273;
        var g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, 900, 1273);
        g.drawImage(img, 0, 0, 900, 1273);
        var url = cv.toDataURL('image/png');
        var name = '표준요금계산서_' + (String(S.carNo || '').replace(/\s+/g, '') || '차량') + '_' + ymd().replace(/-/g, '') + '.png';
        try { window.__rk932LastPng = url; } catch (e0) {}
        var a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener'; a.style.display = 'none';
        document.body.appendChild(a); a.click(); setTimeout(function () { try { a.parentNode.removeChild(a); } catch (e1) {} }, 600);
        R.pngPending = false; window.__rk932PngPending = false;
        R.lastExport = { kind: 'invoice', fmt: 'png', at: Date.now(), name: name, w: 900, h: 1273, len: url.length };
        window.__rk932LastExport = R.lastExport;
        try { window.__talkDSLast = { kind: 'invoice', fmt: 'png', name: name, len: url.length, w: 900, h: 1273 }; } catch (e2) {}
        saveQuote();
        toast('이미지 저장 — ' + name);
      } catch (e3) { R.pngPending = false; window.__rk932PngPending = false; R.lastExport = { kind: 'invoice', fmt: 'png', err: String(e3).slice(0, 140) }; window.__rk932LastExport = R.lastExport; toast('이미지로 만들지 못했어요'); }
    };
    img.onerror = function () { R.pngPending = false; window.__rk932PngPending = false; R.lastExport = { kind: 'invoice', fmt: 'png', err: 'img-load-fail' }; window.__rk932LastExport = R.lastExport; toast('이미지로 만들지 못했어요'); };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    return true;
  }

  /* ══ 보험사 전송 — 공유 창(없으면 클립보드) ══ */
  function doSend() {
    var miss = issueMiss(); if (miss.length) { block(miss); return null; }
    var c = curCalc();
    var text = '[렉카연대 표준계산서] ' + (S.towDate || ymd()) + ' ' + (S.carNo || '') + ' ' + (S.carName || '') + '\n'
      + '청구 합계 ' + won(c.total) + ' (소계① ' + won(c.sub1) + ' + 소계② ' + won(c.sub2) + ')\n'
      + summaryLines(c).join('\n');
    R.lastShare = { at: Date.now(), via: 'text', text: text };
    window.__rk932LastShare = R.lastShare;
    try {
      if (navigator.share) {
        R.lastShare.via = 'share';
        navigator.share({ title: '렉카연대 표준계산서', text: text }).then(function () { R.lastShare.via = 'share-ok'; }, function () { R.lastShare.via = 'share-cancel'; });
        toast('공유 창을 열었어요'); saveQuote(); return R.lastShare;
      }
    } catch (e0) {}
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { R.lastShare.via = 'clipboard'; }, function () { R.lastShare.via = 'text'; });
      }
    } catch (e1) {}
    toast('보험사 전송 내용을 준비했어요'); saveQuote();
    return R.lastShare;
  }

  /* ══ 단계 이동 · 뒤로가기 LIFO (talk rkStack 한 겹 = 계산서 화면 한 겹) ══
     · 헤더 ‹ 버튼: 3단계→2단계→1단계→닫힘 (한 단계씩)
     · 시스템·브라우저 뒤로가기 1번: 계산서 한 겹만 닫힘 → 뒤 화면(내 정보·3장 세트) 유지 */
  function rkSt() { try { var st = window.__talk && window.__talk.rkStack; return (st && st.push) ? st : null; } catch (e) { return null; } }
  function pushLayer() {
    try {
      var st = rkSt();
      if (st) {
        st.push({ key: 'rk932', closeFn: onBackPop });
        try { history.pushState({ rkTalk: 1, d: st.length, k: 'rk932' }, '', location.href); } catch (e0) {}
      } else {
        try { history.pushState({ rk932: 1, step: R.step }, '', location.href); } catch (e1) {}
      }
    } catch (e2) {}
  }
  function onBackPop() { try { closeInternal(); } catch (e0) {} }
  function setStep(n) {
    n = Math.max(1, Math.min(3, n | 0));
    R.step = n; render();
    var m = byId('rk932Main'); if (m) m.scrollTop = 0;
  }
  function go(n) {
    n = Math.max(1, Math.min(3, n | 0));
    if (!R.open || n === R.step) return;
    setStep(n);
  }
  function open(step) {
    step = Math.max(1, Math.min(3, Number(step) || 1));
    if (!R.built) build();
    if (R.open) { go(step); return true; }
    S = loadState(); fixState(S);
    R.open = true; R.step = step;
    pushLayer();
    var root = byId('rk932Root'); if (root) root.hidden = false;
    try { document.documentElement.setAttribute('data-rk932-open', '1'); } catch (e1) {}
    render();
    var m = byId('rk932Main'); if (m) m.scrollTop = 0;
    return true;
  }
  function closeInternal() {
    R.open = false;
    var root = byId('rk932Root'); if (root) root.hidden = true;
    try { document.documentElement.removeAttribute('data-rk932-open'); } catch (e0) {}
    try { persist(); } catch (e1) {}
    return true;
  }
  function close() {
    if (!R.open) return false;
    try {
      var st = history.state;
      if (st && st.rk932) { history.back(); return true; }
      if (st && st.rkTalk && st.k === 'rk932') { history.back(); return true; }
    } catch (e0) {}
    closeInternal();
    return true;
  }
  window.addEventListener('popstate', function (e) {
    if (!R.open) return;
    var st = e && e.state;
    if (st && st.rk932) { closeInternal(); return; }
    /* talk rkStack 겹(우리 'rk932' / 프로필 'rk101' 등)은 talk rkOnPop 이 처리한다 */
  });

  /* ══ 이벤트 (위임) ══ */
  function onClick(e) {
    var t = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!t) return;
    var id = t.id || '';
    if (id === 'k932Back') { if (R.step > 1) { go(R.step - 1); } else { close(); } return; }
    if (id === 'k932Top') { var m = byId('rk932Main'); if (m) m.scrollTop = 0; return; }
    if (t.getAttribute('data-goto')) { go(+t.getAttribute('data-goto')); return; }
    if (t.getAttribute('data-step')) { go(+t.getAttribute('data-step')); return; }
    if (id === 'k932To2') { go(2); return; }
    if (id === 'k932To3') { go(3); return; }
    if (id === 'k932To1') { go(1); return; }
    if (id === 'k932To2b') { go(2); return; }
    if (id === 'k932BtnPdf') { doPdf(); return; }
    if (id === 'k932BtnImg') { doPng(); return; }
    if (id === 'k932BtnSend') { doSend(); return; }
    if (t.hasAttribute('data-wt')) {
      var w = Math.round((num(S.weight) + Number(t.getAttribute('data-wt'))) * 10) / 10; if (!(w > 0)) w = 0;
      S.weight = w ? String(w) : '';
      if (!S.passenger) S.seg = E.segOfWeight(S.weight);
      after(); return;
    }
    if (id === 'k932KmMinus') { S.km = Math.max(0, S.km - 1); after(); return; }
    if (id === 'k932KmPlus') { S.km = Math.min(999, S.km + 1); after(); return; }
    if (t.hasAttribute('data-kmadd')) { S.km = Math.min(999, S.km + Number(t.getAttribute('data-kmadd'))); after(); return; }
    if (t.hasAttribute('data-kmset')) { S.km = Number(t.getAttribute('data-kmset')); after(); return; }
    if (id === 'k932Passenger') {
      S.passenger = !S.passenger;
      if (S.passenger) { S.seg = 0; S.craneOtHours = 0; }
      else if (S.weight !== '' && S.weight != null && !isNaN(parseFloat(S.weight))) S.seg = E.segOfWeight(S.weight);
      after(); toast(S.passenger ? '승용·12인승 이하 → 1구간 고정' : '화물차 구간 자동'); return;
    }
    if (t.classList.contains('k932-segchip')) { if (S.passenger) return; S.seg = +t.getAttribute('data-seg'); after(); return; }
    if (id === 'k932FoldHd') {
      var p = byId('k932FoldB');
      if (p) { p.hidden = !p.hidden; t.setAttribute('aria-expanded', p.hidden ? 'false' : 'true'); var cv = byId('k932FoldCv'); if (cv) cv.textContent = p.hidden ? '▾' : '▴'; }
      return;
    }
    if (id === 'k932TgBody') { S.body = !S.body; if (!S.body) S.sur.turn = false; after(); return; }
    if (id === 'k932TgSafety') { S.safety = !S.safety; if (!S.safety) S.flame = false; after(); return; }
    if (id === 'k932ChFlame') { var c0 = curCalc(); if (!c0.flameOk) { toast('불꽃신호기: 야간 + 고속도로일 때만'); return; } S.flame = !S.flame; after(); return; }
    if (t.hasAttribute('data-sur')) {
      var k = t.getAttribute('data-sur');
      if (t.disabled) return;
      if (k === 'turn') {
        if (S.sur.turn) { S.sur.turn = false; after(); return; }
        var cc = curCalc();
        if (cc.tow.amount > 0) { toast('견인이 있으면 회차비를 쓸 수 없어요'); return; }
        if (String(S.insCo || '').trim()) { toast('보험사 처리건은 회차비 제외'); return; }
        S.sur.turn = true; S.body = true; after(); return;
      }
      if (S.sur[k]) { S.sur[k] = false; after(); return; }
      var grp = E.surGroupOf(k);
      E.SUR.forEach(function (x) { if (x.g === grp && x.k !== k && x.g !== 'turn') S.sur[x.k] = false; });
      if (k === 'load30') { S.sur.haz = false; S.sur.exp = false; S.sur.rad = false; }
      if (k === 'haz' || k === 'exp' || k === 'rad') S.sur.load30 = false;
      S.sur[k] = true; after(); return;
    }
    if (id === 'k932TgCrane') { S.crane = !S.crane; if (S.crane) S.winch = false; else { S.craneOtHours = 0; S.hazExpose = false; } after(); return; }
    if (t.hasAttribute('data-state')) { if (!S.crane) return; var v = t.getAttribute('data-state'); S.craneState = (S.craneState === v) ? '' : v; after(); return; }
    if (t.hasAttribute('data-ot')) { var c1 = curCalc(); if (!c1.craneOn || c1.otBlocked) return; S.craneOtHours = Math.max(0, Math.min(23, S.craneOtHours + Number(t.getAttribute('data-ot')))); after(); return; }
    if (id === 'k932ChHazExp') { if (t.disabled) return; S.hazExpose = !S.hazExpose; after(); return; }
    if (id === 'k932TgWinch') { if (S.winch) S.winch = false; else { S.winch = true; S.crane = false; S.craneOtHours = 0; S.hazExpose = false; toast('윈치만 사용 → 구난장비의 40%'); } after(); return; }
    if (id === 'k932TgDolly') { S.dolly = !S.dolly; if (!S.dolly) S.dollyType = ''; after(); return; }
    if (t.hasAttribute('data-dolly')) { if (!S.dolly) return; var dv = t.getAttribute('data-dolly'); S.dollyType = (S.dollyType === dv) ? '' : dv; after(); return; }
    if (id === 'k932TgStore') { S.store = !S.store; after(); return; }
    if (id === 'k932RowEtc') { var ef = byId('k932EtcFerry'); if (ef) { try { ef.focus(); } catch (e9) {} } return; }
  }

  function onInput(e) {
    var t = e.target; if (!t || !t.id) return;
    var id = t.id, v = t.value;
    if (id === 'k932CarNo') S.carNo = v;
    else if (id === 'k932CarName') S.carName = v;
    else if (id === 'k932Weight') {
      var w = String(v).replace(/[^0-9.]/g, '');
      S.weight = w;
      var wv = parseFloat(w);
      if (w !== '' && !isNaN(wv) && !S.passenger) S.seg = E.segOfWeight(wv);
    }
    else if (id === 'k932Km') { var n = parseInt(String(v).replace(/[^0-9]/g, ''), 10); S.km = isNaN(n) ? 0 : Math.min(999, n); }
    else if (id === 'k932Ins') S.insCo = v;
    else if (id === 'k932InsNo') S.insNo = v;
    else if (id === 'k932StoreIn') S.storeIn = v;
    else if (id === 'k932EtcFerry') S.etc.ferry = Math.max(0, parseInt(String(v).replace(/[^0-9]/g, ''), 10) || 0);
    else if (id === 'k932EtcToll') S.etc.toll = Math.max(0, parseInt(String(v).replace(/[^0-9]/g, ''), 10) || 0);
    else if (id === 'k932EtcAddon') S.etc.addon = Math.max(0, parseInt(String(v).replace(/[^0-9]/g, ''), 10) || 0);
    else if (id === 'k932TruckNo') S.truckNo = v;
    else if (id === 'k932Worker') S.worker = v;
    else if (id === 'k932Start') S.towDate = v;
    else if (id === 'k932From') S.towFrom = v;
    else if (id === 'k932Via') S.via = v;
    else if (id === 'k932To') S.towTo = v;
    else if (id === 'k932SupName') S.biz.name = v;
    else if (id === 'k932SupCeo') S.biz.ceo = v;
    else if (id === 'k932SupReg') S.biz.reg = v;
    else if (id === 'k932SupAddr') S.biz.addr = v;
    else if (id === 'k932SupUptae') S.biz.uptae = v;
    else if (id === 'k932SupJong') S.biz.jongmok = v;
    else return;
    after();
  }

  /* ══ 앱 연결: 내 정보 원터치 서류 · 3장 세트 요금표→계산서 · 상시 버튼 ══ */
  function hookDocs() {
    /* v940 (steering #259738) — 진입 통일: 내 정보 원터치 서류 · 3장 세트 요금표→계산서 탭 · «새 계산서로 쓰기» 가
       이 옛 계산기(rk932)로 빠지지 않고 모두 통합 화면(docset 1 동의서 / 2 요금표 / 3 계산서) 하나로 열린다. 중복 진입 제거. */
    try { window.__rk940Rk932Hooked = false; return; } catch (eHk940) {}
    try {
      document.addEventListener('click', function (e) {
        try {
          var t = e.target && e.target.closest ? e.target.closest('#rk927MyDocs [data-rk927doc]') : null;
          if (t) {
            var k = t.getAttribute('data-rk927doc');
            if (k === 'fee' || k === 'invoice') {
              e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
              open(k === 'invoice' ? 3 : 1);
              try { window.__rk927DocOpen = { k: k, ok: true, how: 'rk932', at: Date.now(), view: (T() && T().state && T().state.view) || '' }; window.__rk932OpenFrom = { k: k, at: Date.now() }; } catch (e0) {}
            }
            return;
          }
          var tb = e.target && e.target.closest ? e.target.closest('#rk819Top [data-r819tab]') : null;
          if (tb && window.__rk860bFeeTab === true && tb.getAttribute('data-r819tab') === '1') {
            e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
            open(3);
            try { window.__rk932DocFlow = { from: 'fee', to: 'calc932', at: Date.now() }; } catch (e1) {}
            return;
          }
          var nb = e.target && e.target.closest ? e.target.closest('#rk932DocBtn') : null;
          if (nb) {
            e.preventDefault(); e.stopPropagation(); if (e.stopImmediatePropagation) e.stopImmediatePropagation();
            open(3);
            try { window.__rk932DocFlow = { from: 'fee-head', to: 'calc932', at: Date.now() }; } catch (e2) {}
            return;
          }
        } catch (e9) {}
      }, true);
    } catch (e0) {}
  }
  function ensureDocBtn() {
    /* v940 — «새 계산서로 쓰기» 버튼(rk932 진입) 제거: 통합 화면 안에서 바로 입력·계산한다 */
    return;
    try {
      var head = byId('rk820FeeHead'); if (!head || byId('rk932DocBtn')) return;
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'rk932DocBtn'; b.className = 'rk932-docbtn';
      b.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none"><path d="M6 2.8h8l4 4V21H6V2.8z" fill="#fff"/><path d="M14 2.8v4h4" fill="#cbd5e1"/><path d="M8.8 12.4h6.4M8.8 15.8h6.4" stroke="#334155" stroke-width="1.8" stroke-linecap="round"/></svg><span>새 계산서로 쓰기</span>';
      head.appendChild(b);
    } catch (e) {}
  }

  /* ══ BUILD ══ */
  function build() {
    if (R.built) return;
    var root = document.createElement('div');
    root.id = 'rk932Root'; root.hidden = true; root.setAttribute('data-ver', VER);
    root.innerHTML = shellHtml();
    document.body.appendChild(root);
    byId('k932SegChips').innerHTML = E.SEGS.map(function (s, i) { return '<button type="button" class="k932-segchip" data-seg="' + i + '"><b>' + s.label + '</b><small>' + esc(s.cap) + '</small></button>'; }).join('');
    byId('k932SurChips').innerHTML = E.SUR.map(function (c) { return '<button type="button" class="k932-chip" data-sur="' + c.k + '"><span>' + esc(c.label) + '</span><em>' + esc(c.sub) + '</em></button>'; }).join('');
    byId('k932StateChips').innerHTML = E.STATE3.map(function (x) { return '<button type="button" class="k932-chip" data-state="' + esc(x) + '"><i></i>' + esc(x) + '</button>'; }).join('');
    byId('k932DollyChips').innerHTML = E.DOLLY4.map(function (x) { return '<button type="button" class="k932-chip" data-dolly="' + esc(x) + '"><i></i>' + esc(x) + '</button>'; }).join('');
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('change', onInput);
    R.built = true;
    try {
      /* v936 — 첫 화면 묶음(v936-tail.css)에서는 개별 <link> 가 없으므로, 없으면 원본 CSS 주소로 직접 받는다(인쇄·PDF 양식 CSS 유지) */
      var l = document.querySelector('link[href*="rk-v932-265calc.css"]');
      var cssUrl = l ? l.href : 'assets/rk-v932-265calc.css?v=934';
      if (window.fetch) fetch(cssUrl).then(function (r) { return r.text(); }).then(function (tx) { R.cssText = tx; }, function () {});
    } catch (e1) {}
  }

  window.__rk932 = {
    ver: VER,
    open: open, close: close, go: go, isOpen: function () { return R.open; }, step: function () { return R.step; },
    state: function () { if (!S) S = loadState(); return S; },
    setState: function (patch) { if (!S) S = loadState(); Object.keys(patch || {}).forEach(function (k) { S[k] = patch[k]; }); after(); return S; },
    calc: function (nowMs) { if (!S) S = loadState(); return E.compute(S, nowMs); },
    missing: function () { return issueMiss(); },
    sheetHtml: function () { return sheetHtml(curCalc()); },
    buildPrintHtml: printHtml, doPdf: doPdf, doPng: doPng, doSend: doSend,
    info: function () { return { open: R.open, step: R.step, cssReady: !!R.cssText, lastExport: R.lastExport, lastShare: R.lastShare, lastBlocked: R.lastBlocked, lastSave: R.lastSave }; },
    engine: E
  };

  function init() {
    hookDocs();
    try { setInterval(function () { try { ensureDocBtn(); } catch (e) {} }, 500); } catch (e0) {}
    try { ensureDocBtn(); } catch (e1) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
