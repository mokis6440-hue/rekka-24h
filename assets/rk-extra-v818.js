/*! rk-extra-v818.js — v818 추가 음성 도구(에코·차량 제원·경고등·맛집·장부·손글씨 문서·새 배경·사진/지도 크기)
   사장님 지시(2026-12-23 22:16~22:47)를 RkVoiceTools 단일 표에 붙이기 위한 실행 엔진.
   · set_echo        : 노래방 에코 기본 2% · 최대 8% · “에코 줄여 줘/2%로/꺼 줘/조금만”
   · vehicle_spec    : 차종별 휠 인치·타이어 규격·축수·적재함 (실제 자료 확인분만)
   · warning_light   : 계기판 경고등 뜻·위험도·대처 (사진 있으면 사진 판독 연결)
   · nearby_food     : 주변 맛집·장소 — 지도 + 목록 동시 오픈(기본 크게, ‘조그맣게’)
   · ledger_make     : 출동 장부 자동 계산·표·CSV (관리자 전용)
   · hand_doc        : 손글씨 메모 사진 → 견적서·계산서·거래내역서 (고객도 가능)
   · make_background : 프리셋에 없는 배경 — 비슷한 것 제안 → 확인 후 새로 만들기
   · set_photo_size / set_map_size : 조그맣게·크게 미리보기(PIP) 전환 */
(function () {
  'use strict';
  if (window.RkExtra) return;

  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function stripWake(s) {
    return clean(s).replace(/^(?:레키야|레키|렉키야|렉키|레카야|레카|네티야|네티|내키야|내키|래키야|래키|백희야|백희)[,]?\s*/, '');
  }
  function $id(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function talk() { return window.__talk || null; }
  function isAdmin() { try { return !!(window.RkAppearance && window.RkAppearance.isAdmin && window.RkAppearance.isAdmin()); } catch (e) { return false; } }
  function log(id, data) { try { window.__rkExtraLast = Object.assign({ id: id, at: Date.now() }, data || {}); } catch (e) {} }
  function fmtWon(n) { return Number(n || 0).toLocaleString('ko-KR') + '원'; }

  /* ══ 1. 노래방 에코 (기본 2% · 최대 8%) ══════════════════════════════════════ */
  function matchEcho(text) {
    var s = stripWake(text); var t = s.replace(/\s+/g, '');
    if (!/(에코|반향|울림|리버브|reverb)/i.test(s)) return null;
    if (!/(줄여|늘려|올려|내려|낮춰|높여|조금|약하게|세게|강하게|%|퍼센트|꺼|끄|켜|원래대로|기본|초기|없애|제거|off|on)/i.test(t)) return null;
    var m = t.match(/(\d{1,3})\s*(?:%|퍼센트|프로)/);
    var pct = m ? parseInt(m[1], 10) : null;
    var mode = '';
    if (/(꺼|끄|off|제로|없애|제거)/i.test(t) && !/(켜|on)/i.test(t)) mode = 'off';
    else if (/(원래대로|기본|초기|리셋)/.test(t)) mode = 'default';
    else if (pct != null) mode = 'pct';
    else if (/(조금만|조금|약하게|약간)/.test(t)) mode = 'little';
    else if (/(줄여|줄여줘|낮춰|내려|작게|줄이)/.test(t)) mode = 'down';
    else if (/(늘려|늘려줘|올려|높여|키워|세게|강하게)/.test(t)) mode = 'up';
    else if (/(켜|on)/i.test(t)) mode = 'on';
    if (!mode) return null;
    return { mode: mode, pct: pct };
  }
  function runEcho(args) {
    function ready() { try { return !!(window.RKKARAOKE && typeof window.RKKARAOKE.setEcho === 'function' && window.rkKaraokeState); } catch (e) { return false; } }
    function apply() {
      var st = null; try { st = window.rkKaraokeState(); } catch (e) {}
      if (!st) return { reply: '노래방 상태를 찾지 못했어요.' };
      var cur = st.echo | 0; var lv = cur;
      var pcts = (window.RKKARAOKE && window.RKKARAOKE.echoPcts) || [0, 2, 5, 8];
      if (args.mode === 'off') lv = 0;
      else if (args.mode === 'default') lv = 1;
      else if (args.mode === 'little') lv = 1;
      else if (args.mode === 'down') lv = Math.max(0, cur - 1);
      else if (args.mode === 'up') lv = Math.min(3, cur + 1);
      else if (args.mode === 'on') lv = cur > 0 ? cur : 1;
      else if (args.mode === 'pct') {
        var p = Number(args.pct); if (!isFinite(p)) p = 0;
        if (p <= 0) lv = 0;
        else if (p <= 3) lv = 1;
        else if (p <= 6) lv = 2;
        else lv = 3;
      }
      try { window.RKKARAOKE.setEcho(lv); } catch (e1) {}
      var st2 = null; try { st2 = window.rkKaraokeState(); } catch (e2) {}
      var pct2 = st2 ? st2.echoPct : pcts[lv];
      var nm = st2 ? st2.echoName : '';
      log('set_echo', { level: lv, pct: pct2, mode: args.mode, prev: cur });
      if (lv === 0) return { reply: '에코를 껐어요 (0%). 마이크 목소리만 나와요.' };
      return { reply: '에코를 ' + pct2 + '%(' + nm + ')로 맞췄어요. ' + (lv === 1 ? '기본은 2%로 아주 은은하게 낮췄어요.' : '최대는 8%예요.') };
    }
    if (ready()) return apply();
    try { var t = talk(); if (t && t.openTalkBundle && !window.__rk818EchoLoad) { window.__rk818EchoLoad = 1; t.openTalkBundle('karaoke', ''); } } catch (e) {}
    return new Promise(function (resolve) {
      var t0 = Date.now();
      (function tick() {
        if (ready()) { resolve(apply()); return; }
        if (Date.now() - t0 > 8000) { resolve({ reply: '노래방을 먼저 열어 주세요. “노래방 켜 줘”라고 말씀하시면 에코를 맞춰 드려요.' }); return; }
        setTimeout(tick, 150);
      })();
    });
  }

  /* ══ 2. 차종별 휠 인치·타이어·축수·적재함 (실제 자료 확인분만 · 출처 메모) ══════════ */
  var VEHICLE_SPECS = [
    /* ── ① 대형 화물(1~25톤·특장) — 먼저 빽빽하게 ── */
    { k: 'porter', label: '포터2·봉고(1톤)', cls: '소형 1톤', ton: '1톤 이하', names: ['포터2', '포터II', '포터 II', '포터', '봉고3', '봉고'],
      wheel: '앞 15인치(5.5J×15) · 뒤 13인치(4.0J×13) (2WD)', tire: '2WD 앞 195/70R15C-8PR · 뒤 145R13C-8PR / 4WD 앞·뒤 195R15C-8PR',
      axle: '2축(4륜)', cargo: '1톤 카고 적재함 내측 약 2.8~3.1m × 1.63m (초장축은 더 길어 차량등록증 확인)',
      note: '현대 포터 II 2026 가격표·취급설명서. 공기압 앞 3.0·뒤 3.5kgf/㎠. 앞뒤 휠 인치가 달라 4짝 같은 규격으로 못 삼. 출처: 현대 포터 II 가격표·사용설명서' },
    { k: 'mighty', label: '마이티·올뉴마이티·엘프', cls: '중형 2.5~3.5톤', ton: '2.5~3.5톤', names: ['올뉴마이티', '마이티', '엘프', '이스즈엘프'],
      wheel: '17.5인치 (저상 일부 뒤 16인치)', tire: '2.5톤 205/75R17.5-12PR(저상 후륜 195/75R16-10PR) · 3.5톤 215/75R17.5-12PR · 4~5.1톤 225/75R17.5-12PR',
      axle: '2축(4×2)', cargo: '2.5톤 장축 내측 4,340×1,960×380mm (숏·저상·광폭은 다름)',
      note: '현대 마이티 2026 카탈로그·취급설명서. 공기압 7.7kgf/㎠(110psi) 내외. 출처: 현대 마이티 제원표·사용설명서' },
    { k: 'mega', label: '메가트럭(4.5~13톤)', cls: '중·준대형 4.5~13톤', ton: '4.5~13톤', names: ['메가트럭', '구쎈', '중형트럭'],
      wheel: '19.5인치 (8톤 이상 전륜 22.5인치)', tire: '4.5·5·5.5톤 카고 전·후 245/70R19.5-18PR(덤프 후륜 14PR) · 8·8.5톤 전륜 295/80R22.5-16PR 또는 315/70R22.5-18PR · 11톤 전륜 285/70R19.5-16PR · 13톤 전륜 295/80R22.5-16PR, 후륜 245/70R19.5-18PR',
      axle: '4×2 2축 (11·13톤은 6×2 3축)', cargo: '5톤 카고 구성별로 다름(암롤 3,600×1,900×1,550 · 탱크로리 4,060×2,260×1,540mm 예시) — 차량등록증 확인',
      note: '현대 메가트럭 사용설명서·카탈로그. 카고 4.5~5톤 공기압 8.79kgf/㎠(125psi)·덤프 7.73kgf/㎠(110psi). 출처: 현대 메가트럭 사용설명서' },
    { k: 'pavise', label: '파비스(5.5~8.5톤)', cls: '준대형 5.5~8.5톤', ton: '5.5~8.5톤', names: ['파비스'],
      wheel: '', tire: '', axle: '2축(추정하지 않음 — 구성별 확인)', cargo: '',
      note: '파비스는 휠·타이어 규격 자료가 아직 등록되지 않았어요 — 차량등록증·타이어 옆면 표기를 확인해 주세요.' },
    { k: 'xcient', label: '엑시언트·노부스·트라고·프리마(대형)', cls: '대형 12~25톤', ton: '12~25톤', names: ['엑시언트', '노부스', '트라고', '프리마', '볼보FH', '볼보 FH', '볼보트럭', '스카니아', '벤츠악트로스'],
      wheel: '22.5인치', tire: '25톤 10×4 카고 전축 12R22.5 · 리프팅축 385/65R22.5 · 후축 12R22.5 / 25.5톤 덤프 전1·전2축 385/65R22.5 · 후1·후2축 12R22.5 / 6×4 9.5톤 전축 295/80R22.5 · 후축 245/70R19.5 / 6×4 14톤 전축 315/80R22.5',
      axle: '10×4(25톤 카고) · 6×4 · 8×4 · 6×2 등 구성별', cargo: '25톤 초장축 카고 내측 10,100×2,340×450mm · 25.5톤 덤프 6,110×2,300×1,370mm',
      note: '현대 엑시언트 2026 카탈로그. 노부스·트라고·프리마·수입 대형은 연식·구성별로 타이어가 달라 타이어 옆면·등록증 확인. 출처: 현대 엑시언트 카탈로그' },
    { k: 'dump', label: '덤프(특장)', cls: '특장 덤프', ton: '톤수 확인', names: ['덤프'],
      wheel: '', tire: '톤급별 다름 — 4.5~5.5톤 덤프 후륜 245/70R19.5-14PR, 25.5톤 덤프 전축 385/65R22.5·후축 12R22.5',
      axle: '톤수·구성별', cargo: '25.5톤 덤프 6,110×2,300×1,370mm',
      note: '덤프는 특장(특수용도형) 30% 할증. 정확한 휠·타이어는 톤수와 연식을 말씀해 주세요.' },
    { k: 'wing', label: '윙바디·탑차·냉동탑(특장)', cls: '특장 화물', ton: '톤수 확인', names: ['윙바디', '탑차', '냉동탑', '냉장탑', '카고'],
      wheel: '', tire: '기본 샤시 톤급의 규격을 따름 — 5톤급 245/70R19.5-18PR · 25톤급 12R22.5/385/65R22.5 등',
      axle: '기본 샤시 구성', cargo: '탑·윙 적재함 내측 치수는 특장 제작사·등록증 확인',
      note: '윙바디·탑차·냉동탑은 특수용도형 화물차 30% 할증 대상. 정확한 타이어는 기본 샤시 톤수로 확인.' },
    { k: 'tank', label: '탱크로리·크레인(특장)', cls: '특장 구난·탱크', ton: '톤수 확인', names: ['탱크로리', '크레인', '암롤', '카고크레인'],
      wheel: '', tire: '기본 샤시 톤급 규격 — 5톤급 245/70R19.5-18PR · 대형 22.5인치(12R22.5 등)',
      axle: '기본 샤시 구성', cargo: '탱크·크레인 적재·장비 치수는 제작사 사양 확인',
      note: '탱크로리·크레인은 특장 30% 할증(구난 크레인은 구난장비 사용료 별도).' },
    /* ── ② 소형·승용 ── */
    { k: 'avante', label: '아반떼', cls: '준중형 승용', ton: '승용', names: ['아반떼', 'CN7', 'CN8'],
      wheel: '15·16·17·18인치(트림별)', tire: 'CN8 205/60R16 · 215/50R17 · 215/45R18 / CN7 195/65R15 · 205/55R16 · 225/45R17 · 235/40R18',
      axle: '2축', cargo: '', note: '현대자동차 취급설명서 기준(트림·연식별로 다름)' },
    { k: 'sonata', label: '쏘나타', cls: '중형 승용', ton: '승용', names: ['쏘나타', 'DN8'],
      wheel: '16·17·18·19인치', tire: '205/65R16 · 215/55R17 · 235/45R18 · 245/40R19',
      axle: '2축', cargo: '', note: '현대자동차 취급설명서 기준(트림별로 다름)' },
    { k: 'grandeur', label: '그랜저', cls: '준대형 승용', ton: '승용', names: ['그랜저', 'GN7'],
      wheel: '17·18·19·20인치', tire: 'GN7 225/55R18 · 245/45R19 · 245/40R20 / IG·HG 225/55R17 · 245/45R18 · 245/40R19',
      axle: '2축', cargo: '', note: '현대자동차 취급설명서 기준(트림별로 다름)' },
    { k: 'sorento', label: '쏘렌토', cls: '중형 SUV', ton: 'SUV', names: ['쏘렌토', 'MQ4'],
      wheel: '17·18·19·20인치', tire: 'MQ4 235/65R17 · 235/60R18 · 235/55R19 · 255/45R20',
      axle: '2축', cargo: '', note: '기아 취급설명서 기준(트림별로 다름)' },
    { k: 'santafe', label: '싼타페', cls: '중형 SUV', ton: 'SUV', names: ['싼타페', 'MX5'],
      wheel: '18·20·21인치', tire: 'MX5 235/60R18 · 255/45R20 · 245/45R21 / TM 235/60R18 · 255/45R20',
      axle: '2축', cargo: '', note: '현대자동차 취급설명서 기준(트림별로 다름)' },
    { k: 'sportage', label: '스포티지', cls: '준중형 SUV', ton: 'SUV', names: ['스포티지', 'NQ5'],
      wheel: '17·18·19인치', tire: 'NQ5 235/65R17 · 235/60R18 · 235/55R19',
      axle: '2축', cargo: '', note: '기아 취급설명서 기준(트림별로 다름)' },
    { k: 'carnival', label: '카니발', cls: '대형 MPV·승합', ton: '승합', names: ['카니발', 'KA4'],
      wheel: '17·18·19인치', tire: 'KA4 235/60R18 · 235/55R19 / YP 235/65R17 · 235/60R18 · 235/55R19',
      axle: '2축', cargo: '', note: '기아 취급설명서 기준(트림별로 다름)' },
    { k: 'k5', label: 'K5', cls: '중형 승용', ton: '승용', names: ['K5', 'DL3'],
      wheel: '16·17·18·19인치', tire: 'DL3 205/65R16 · 215/55R17 · 235/45R18 · 245/40R19',
      axle: '2축', cargo: '', note: '기아 취급설명서 기준(트림별로 다름)' },
    { k: 'morning', label: '모닝', cls: '경차', ton: '경차', names: ['모닝', 'JA'],
      wheel: '14·16인치 (14인치 림 5.5J×14)', tire: '175/65R14 · 195/45R16',
      axle: '2축', cargo: '', note: '기아 취급설명서(2027년형) 기준. 공기압 앞뒤 230kPa' },
    { k: 'ray', label: '레이', cls: '경차', ton: '경차', names: ['레이'],
      wheel: '14·15인치 (14인치 림 5.0J×14)', tire: '가솔린 165/60R14 · 전기 175/60R14 · 15인치 175/50R15',
      axle: '2축', cargo: '', note: '기아 취급설명서 기준. 공기압 앞 260·뒤 230kPa' },
    { k: 'casper', label: '캐스퍼', cls: '경차 SUV', ton: '경차', names: ['캐스퍼'],
      wheel: '15·17인치 (15인치 림 5.5J×15)', tire: '185/65R15 · 205/45R17',
      axle: '2축', cargo: '', note: '현대 취급설명서(2023년형) 기준. 공기압 15인치 230·17인치 210kPa' }
  ];
  function findVehicle(s) {
    var low = String(s || '').toLowerCase();
    var best = null, bi = 1e9;
    for (var i = 0; i < VEHICLE_SPECS.length; i++) {
      var v = VEHICLE_SPECS[i];
      for (var j = 0; j < v.names.length; j++) {
        var idx = low.indexOf(String(v.names[j]).toLowerCase());
        if (idx >= 0 && idx < bi) { bi = idx; best = v; }
      }
    }
    if (best) return best;
    /* 이름 없이 톤수만 말한 경우(예: “5톤 제원 알려 줘”) → 대표 차종으로 맞춘다 */
    var tm = String(s || '').match(/(\d+(?:\.\d+)?)\s*톤/);
    if (tm) {
      var ton = Number(tm[1]);
      var key = ton <= 1.5 ? 'porter' : (ton < 4 ? 'mighty' : (ton <= 8 ? 'mega' : (ton <= 13 ? 'mega' : 'xcient')));
      for (var k = 0; k < VEHICLE_SPECS.length; k++) if (VEHICLE_SPECS[k].k === key) return VEHICLE_SPECS[k];
    }
    return null;
  }
  function matchVehicle(text) {
    var s = stripWake(text); if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(경고등|계기판|에코|노래방|맛집|장부|배경|투명|색|동의서|요금표|견적서|계산서)/.test(s)) return null;
    var askSpec = /(휠|타이어|타야|제원|축수|적재함|몇\s*인치|인치|공기압|psi|바퀴\s*크기|차량\s*정보|차\s*제원)/i.test(s);
    if (!askSpec) return null;
    var v = findVehicle(s);
    if (!v) return null;
    var field = '';
    if (/(휠|인치)/.test(s) && !/(제원)/.test(s)) field = 'wheel';
    else if (/(타이어|타야|공기압|psi)/i.test(s)) field = 'tire';
    else if (/(축수|축)/.test(s)) field = 'axle';
    else if (/(적재함|함\s*크기)/.test(s)) field = 'cargo';
    return { v: v.k, field: field || 'all' };
  }
  function runVehicle(args) {
    var v = null; for (var i = 0; i < VEHICLE_SPECS.length; i++) if (VEHICLE_SPECS[i].k === args.v) v = VEHICLE_SPECS[i];
    if (!v) return { reply: '차종을 찾지 못했어요. 예) “5톤 메가트럭 타이어 뭐야”, “아반떼 휠 몇 인치야”.' };
    var L = [];
    var wheel = v.wheel || '자료 없음';
    var tire = v.tire || '자료 없음';
    if (args.field === 'wheel') L.push(v.label + ' 휠은 ' + wheel + '이에요.');
    else if (args.field === 'tire') L.push(v.label + ' 타이어 규격은 ' + tire + '이에요.');
    else if (args.field === 'axle') L.push(v.label + ' 축은 ' + (v.axle || '자료 없음') + '이에요.');
    else if (args.field === 'cargo') L.push(v.label + ' 적재함은 ' + (v.cargo || '자료 없음') + '이에요.');
    else {
      L.push(v.label + ' — 휠 ' + wheel + ' · 타이어 ' + tire + ' · 축 ' + (v.axle || '자료 없음') + (v.cargo ? ' · 적재함 ' + v.cargo : '') + '.');
    }
    if (v.note) L.push(v.note + '.');
    if (!v.tire || !v.wheel) L.push('다른 등록 차종: ' + VEHICLE_SPECS.map(function (x) { return x.label; }).join(', '));
    log('vehicle_spec', { v: v.k, field: args.field });
    return { reply: L.join(' '), vehicle: v.k };
  }

  /* ══ 3. 계기판 경고등 (사진 있으면 사진 판독과 함께 · 말로만 물어도 답) ═══════════════ */
  var WARN_LIGHTS = [
    { k: 'engine', names: ['엔진', '체크', 'check', '엔진체크', '엔진경고'], label: '엔진 점검 표시등(체크 엔진)',
      mean: '엔진·배기가스 제어장치에 이상이 있다는 신호예요.', risk: '중간 — 주행은 가능하지만 출력 저하·연비 악화가 올 수 있어요.',
      act: '진동·소음·출력 저하가 없으면 천천히 가까운 정비소로 가고, 깜빡이거나 차가 떨리면 안전한 곳에 정차해 점검받으세요.' },
    { k: 'oil', names: ['오일', '엔진오일', '오일압력', '기름'], label: '엔진 오일 압력 경고등',
      mean: '엔진 오일 압력이 부족하다는 경고예요.', risk: '높음 — 계속 운전하면 엔진이 손상될 수 있어요.',
      act: '즉시 안전한 곳에 정차 → 시동 끄기 → 2~3분 뒤 오일 레벨을 확인하고, 부족하면 보충하세요. 그래도 불이 켜지면 견인을 부르세요.' },
    { k: 'coolant', names: ['냉각수', '과열', '수온', '온도'], label: '냉각수 온도(과열) 경고등',
      mean: '냉각수 온도가 지나치게 높거나 냉각수가 부족해요.', risk: '높음 — 계속 주행하면 엔진 과열·손상.',
      act: '즉시 정차 → 엔진 끄고 식히기 → 냉각수·누수 확인. 뜨거울 때 라디에이터 캡을 열지 말고, 계속 뜨거우면 견인 요청.' },
    { k: 'battery', names: ['배터리', '밧데리', '충전', '발전기'], label: '배터리 충전 경고등',
      mean: '발전기나 배터리 충전 계통에 이상이 있어요.', risk: '중간 — 전조등·에어컨이 약해지고 시동이 꺼질 수 있음.',
      act: '전조등·에어컨·히터 등 전기 장치를 끄고 가까운 정비소로 가세요. 전압이 떨어지면 시동이 안 걸려 배터리 방전 출동이 필요해요.' },
    { k: 'brake', names: ['브레이크', '주차브레이크', '제동'], label: '브레이크 경고등',
      mean: '브레이크액이 부족하거나 주차 브레이크가 잠겨 있거나 제동장치 이상.', risk: '높음 — 제동력이 떨어질 수 있음.',
      act: '주차 브레이크를 풀어도 남아 있으면 즉시 안전한 곳에 정차해 브레이크액·누유를 확인하고, 밟았을 때 이상하면 절대 계속 운전하지 마세요.' },
    { k: 'abs', names: ['abs'], label: 'ABS 경고등',
      mean: '잠김 방지 제동장치(ABS)에 이상이 있어요.', risk: '중간 — 일반 제동은 되지만 급제동 시 바퀴가 잠길 수 있음.',
      act: '평소보다 차간거리를 넓히고 빗길·눈길은 피해 천천히 정비소로 가세요.' },
    { k: 'tpms', names: ['타이어', '공기압', 'tpms', '펑크'], label: '타이어 공기압 경고등(TPMS)',
      mean: '타이어 한 곳 이상의 공기압이 낮아요.', risk: '중간 — 주행 안정성·연비 저하, 심하면 펑크.',
      act: '안전한 곳에 정차해 4바퀴 공기압과 못·펑크를 확인하세요. 규정 공기압으로 맞춘 뒤 리셋하고, 펑크면 스페어타이어나 긴급출동을 요청하세요.' },
    { k: 'airbag', names: ['에어백', 'srs'], label: '에어백 경고등',
      mean: '에어백 시스템에 이상이 있어요.', risk: '중간 — 사고 시 에어백이 작동하지 않을 수 있음.',
      act: '주행은 가능하지만 가까운 정비소에서 점검받으세요. 계기판 위에 물건을 올려두지 마세요.' },
    { k: 'dpf', names: ['dpf', '매연', '여과'], label: 'DPF(매연여과장치) 경고등',
      mean: '디젤 매연여과장치에 그을음이 쌓였다는 신호예요.', risk: '중간 — 방치하면 출력 저하·정비비 상승.',
      act: '안전한 고속도로·국도에서 60~80km/h로 20~30분 이상 주행해 재생하세요. 반복되면 정비소에서 강제 재생을 받으세요.' },
    { k: 'def', names: ['요소수', 'def', 'scr', '매연저감'], label: '요소수(SCR) 경고등',
      mean: '요소수가 부족하거나 품질에 이상이 있다는 신호예요.', risk: '중간 — 부족하면 출력 제한·시동 제한이 걸릴 수 있음.',
      act: '요소수를 보충하고 10분 정도 주행해 보세요. 보충 후에도 불이 남으면 정비소에서 센서·품질 점검.' },
    { k: 'fan', names: ['냉각팬', '팬', '쿨링팬'], label: '냉각팬 경고등',
      mean: '냉각팬 작동에 이상이 있어 과열될 수 있어요.', risk: '중간~높음 — 에어컨을 켜면 더 쉽게 과열.',
      act: '에어컨을 끄고 힘든 주행(장거리·오르막)을 피해 가까운 정비소로 가세요.' },
    { k: 'glow', names: ['예열', '글로우', 'glow'], label: '예열 플러그 표시등',
      mean: '디젤 예열 중이거나 예열장치 이상.', risk: '낮음(점등은 정상, 점멸은 이상).',
      act: '시동 전 잠깐 켜졌다 꺼지는 건 정상이에요. 주행 중 깜빡이면 예열장치 점검이 필요해요.' },
    { k: 'steer', names: ['파워핸들', '스티어링', '핸들'], label: '파워 스티어링 경고등',
      mean: '전동 파워 스티어링에 이상이 있어요.', risk: '중간 — 핸들이 무거워질 수 있음.',
      act: '천천히 안전한 곳에 정차해 시동을 껐다 켜 보고, 계속 켜져 있으면 정비소 점검.' },
    { k: 'airbrake', names: ['에어브레이크', '에어', '공기압부족'], label: '에어 브레이크(대형차) 경고',
      mean: '대형차 에어 브레이크 공기압이 부족해요.', risk: '높음 — 제동력이 크게 떨어질 수 있음.',
      act: '즉시 정차해 공기압이 찰 때까지 기다리고, 계속 낮으면 절대 출발하지 말고 정비·견인을 요청하세요.' }
  ];
  function matchWarning(text) {
    var s = stripWake(text); if (!s) return null;
    var t = s.replace(/\s+/g, ' ').trim();
    if (!/(경고등|계기판|경고\s*표시|표시등|체크등|불이\s*들어|불이\s*켜|이\s*등\s*뭐|이\s*불)/.test(t)) {
      /* 이름만 말한 경우도 경고등 문맥에 한해 */
      if (!/(엔진\s*체크|오일\s*압력|냉각수\s*온도|dpf|요소수|냉각팬|타이어\s*공기압|abs\s*등|에어백\s*등|에어\s*브레이크)/i.test(t)) return null;
    }
    if (/(에코|노래방|맛집|장부|배경|투명|색|요금|견적|타이어\s*규격|휠)/.test(s) && !/(경고등|계기판|표시등|체크등)/.test(t)) return null;
    var hits = [];
    var low = t.toLowerCase();
    for (var i = 0; i < WARN_LIGHTS.length; i++) {
      var w = WARN_LIGHTS[i];
      for (var j = 0; j < w.names.length; j++) {
        if (low.indexOf(String(w.names[j]).toLowerCase()) >= 0) { hits.push(w); break; }
      }
    }
    return { keys: hits.map(function (x) { return x.k; }) };
  }
  function hasPhoto() {
    try {
      var st = (talk() && talk().state) || {};
      if (st.pendingImage) return true;
      if (window.__talkCamLastShot && (Date.now() - (window.__talkCamLastShot.at || 0) < 600000)) return true;
    } catch (e) {}
    return false;
  }
  function runWarning(args, text) {
    var keysIn = args.keys || [];
    var hits = [];
    for (var kk = 0; kk < keysIn.length; kk++) {
      if (typeof keysIn[kk] === 'string') { for (var wi = 0; wi < WARN_LIGHTS.length; wi++) if (WARN_LIGHTS[wi].k === keysIn[kk]) hits.push(WARN_LIGHTS[wi]); }
      else if (keysIn[kk] && keysIn[kk].k) hits.push(keysIn[kk]);
    }
    var photo = hasPhoto();
    var L = [];
    if (!hits.length) {
      if (photo) {
        /* 사진 판독 경로와 연결 — 등록된 경고등 표를 함께 안내 */
        var called = false;
        try { if (typeof window.rkAnalyzeLastPhoto === 'function') { window.rkAnalyzeLastPhoto(); called = true; } } catch (e0) {}
        try { if (!called && window.__talk && typeof window.__talk.handleUserText === 'function') { /* 사진 판독은 만능 카메라가 이미 처리 */ } } catch (e1) {}
        L.push('올려 주신 사진을 계기판 경고등으로 보고 판독해 드릴게요.' + (called ? ' 사진 판독을 이어서 시작했어요.' : ' 사진 속 불이 들어온 모양(색·모양)을 말해 주시면 바로 짚어 드려요.'));
        L.push('자주 보는 경고등: 엔진 체크·오일 압력·냉각수 과열·배터리·브레이크·ABS·타이어 공기압·에어백·DPF·요소수·냉각팬·에어 브레이크.');
      } else {
        L.push('경고등 이름이나 모양을 말해 주세요 — 예) “엔진 체크등”, “오일 압력 경고등”, “DPF”, “요소수”. 사진을 찍어 올려도 판독해 드려요.');
        L.push('자주 보는 경고등: 엔진 체크 · 오일 압력 · 냉각수 과열 · 배터리 충전 · 브레이크 · ABS · 타이어 공기압(TPMS) · 에어백 · DPF · 요소수(SCR) · 냉각팬 · 예열 · 에어 브레이크.');
      }
      log('warning_light', { keys: [], photo: photo });
      return { reply: L.join(' '), photo: photo, keys: [] };
    }
    if (photo) L.push('사진을 받았어요. 등록된 계기판 경고등 표 기준으로 안내해 드릴게요.');
    for (var i = 0; i < hits.length; i++) {
      var w = hits[i];
      L.push('[' + w.label + '] ' + w.mean + ' 위험도: ' + w.risk + ' 대처: ' + w.act);
    }
    log('warning_light', { keys: hits.map(function (x) { return x.k; }), photo: photo });
    return { reply: L.join(' '), keys: hits.map(function (x) { return x.k; }), photo: photo };
  }

  /* ══ 4. 주변 맛집·장소 — 지도 + 목록 동시 오픈 (기본 크게 · ‘조그맣게’) ══════════════ */
  /* v879 — 차량 정비·부품·특장 업종은 «주변 맛집·장소»(nearby_food)가 절대 가로채지 않는다.
     공업사·정비소 조회는 기존 업체 조회(등록 DB + 협력 공업사 + 네이버/구글 지도 링크) 경로가 답한다. */
  var RK818_REPAIR_KW_RE = /(공업사|정비\s*소|정비\s*업체|정비\s*공장|카\s*센터|카\s*센타|폐차장|검사소|dpf|세차장|타이어|빵구|빵꾸|부품|특장|유압|윙바디)/i;
  function matchPlaces(text) {
    var s = stripWake(text); if (!s) return null;
    if (RK818_REPAIR_KW_RE.test(s)) return null;
    var t = s.replace(/\s+/g, '');
    if (!/(맛집|음식점|식당|먹을\s*곳|뭐\s*먹|밥집|카페|국밥|치킨|고기집|횟집|분식|중국집|피자|버거|편의점|약국|주유소|주차장)/.test(s)) return null;
    if (/(견인|요금|경고등|에코|노래방|장부|손글씨|동의서|요금표|계산서)/.test(s)) return null;
    var cat = '';
    if (/맛집|음식점|식당|먹을\s*곳|뭐\s*먹|밥집/.test(s)) cat = 'restaurant';
    else if (/국밥/.test(s)) cat = '국밥';
    else if (/카페/.test(s)) cat = '카페';
    else if (/치킨/.test(s)) cat = '치킨';
    else if (/고기/.test(s)) cat = '고기';
    else if (/약국/.test(s)) cat = '약국';
    else if (/주유소/.test(s)) cat = '주유소';
    else cat = 'restaurant';
    if (!/(근처|주변|가까운|어디|궁금|알려|추천|찾아|보여|어때|있어|뭐가|어디가)/.test(s)) return null;
    return { cat: cat };
  }
  function nearbyFetch(lat, lng, cat) {
    /* 기존 앱의 Overpass 경로 재사용 — 없으면 Overpass 공개 API 직접 */
    var repair = (cat === '정비소' || cat === '정비업체' || cat === '공업사');
    if (repair) {
      /* v879 — 정비소·공업사는 음식점(amenity=restaurant)으로 찾지 않는다: OSM shop=car_repair */
      var qr = '[out:json][timeout:12];(node["shop"="car_repair"](around:4000,' + lat + ',' + lng + ');way["shop"="car_repair"](around:4000,' + lat + ',' + lng + ');node["amenity"="car_repair"](around:4000,' + lat + ',' + lng + ');way["amenity"="car_repair"](around:4000,' + lat + ',' + lng + '););out center 20;';
      var urlR = 'https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(qr);
      return fetch(urlR, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        var elsR = (j && j.elements) || []; var outR = [];
        for (var iR = 0; iR < elsR.length; iR++) {
          var eR = elsR[iR]; var tgR = eR.tags || {};
          var laR = eR.lat != null ? eR.lat : (eR.center && eR.center.lat); var loR = eR.lon != null ? eR.lon : (eR.center && eR.center.lon);
          if (!tgR.name || laR == null || loR == null) continue;
          outR.push({ name: tgR.name, at: (tgR['addr:street'] ? (tgR['addr:street'] + ' ') : '') + (tgR['addr:housenumber'] || ''), lat: laR, lng: loR, km: haversineKm(lat, lng, laR, loR), phone: tgR.phone || '', open: tgR.opening_hours || '' });
        }
        outR.sort(function (a, b) { return a.km - b.km; });
        return { ok: true, items: outR.slice(0, 8), via: 'overpass' };
      })['catch'](function () { return { ok: false, items: [] }; });
    }
    var amen = (cat === '약국') ? '"amenity"="pharmacy"' : (cat === '주유소' ? '"amenity"="fuel"' : (cat === '카페' ? '"amenity"="cafe"' : '"amenity"~"restaurant|fast_food"'));
    var extra = (cat === '국밥' || cat === '치킨' || cat === '고기' || cat === '정비소') ? '["name"~"' + cat + '"]' : '';
    var q = '[out:json][timeout:12];(node[' + amen + ']' + extra + '(around:1500,' + lat + ',' + lng + ');way[' + amen + ']' + extra + '(around:1500,' + lat + ',' + lng + '););out center 20;';
    var url = 'https://overpass-api.de/api/interpreter?data=' + encodeURIComponent(q);
    return fetch(url, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      var els = (j && j.elements) || [];
      var out = [];
      for (var i = 0; i < els.length; i++) {
        var e = els[i]; var tg = e.tags || {};
        var la = e.lat != null ? e.lat : (e.center && e.center.lat); var lo = e.lon != null ? e.lon : (e.center && e.center.lon);
        if (!tg.name || la == null || lo == null) continue;
        var d = haversineKm(lat, lng, la, lo);
        out.push({ name: tg.name, at: (tg['addr:street'] ? (tg['addr:street'] + ' ') : '') + (tg['addr:housenumber'] || ''), lat: la, lng: lo, km: d, phone: tg.phone || '', open: tg.opening_hours || '' });
      }
      out.sort(function (a, b) { return a.km - b.km; });
      return { ok: true, items: out.slice(0, 8), via: 'overpass' };
    })['catch'](function () { return { ok: false, items: [] }; });
  }
  function haversineKm(la1, lo1, la2, lo2) {
    var R = 6371, rad = Math.PI / 180;
    var dLa = (la2 - la1) * rad, dLo = (lo2 - lo1) * rad;
    var a = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(la1 * rad) * Math.cos(la2 * rad) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(a)));
  }
  function placesPanelHtml(cat, items, note) {
    var h = '<div class="rk818-places" id="rk818-places"><div class="rk818-pl-head"><b>주변 ' + (cat === 'restaurant' ? '맛집' : cat) + ' — ' + items.length + '곳</b><button type="button" class="rk818-pl-x" onclick="return window.__rk818PlacesClose?window.__rk818PlacesClose():0">닫기</button></div>';
    if (!items.length) h += '<p class="rk818-pl-none">' + (note || '주변 검색 결과를 찾지 못했어요.') + '</p>';
    else {
      h += '<ol class="rk818-pl-list">';
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        var dist = it.km < 1 ? Math.max(10, Math.round(it.km * 1000 / 10) * 10) + 'm' : it.km.toFixed(1) + 'km';
        h += '<li><b>' + esc(it.name) + '</b><span>' + dist + (it.at ? ' · ' + esc(it.at) : '') + (it.phone ? ' · ' + esc(it.phone) : '') + '</span></li>';
      }
      h += '</ol>';
    }
    h += '<p class="rk818-pl-note">평점은 지도 앱(네이버지도·카카오맵)에서 확인하고, 핀을 누르면 길안내로 이어져요.</p></div>';
    return h;
  }
  function esc(v) { return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function runPlaces(args, text) {
    var t = talk() || {};
    var cat = args.cat || 'restaurant';
    /* v879 — 실시간 function-call 로 정비소·공업사가 들어와도 음식점(restaurant)으로 떨어지지 않게 */
    if (RK818_REPAIR_KW_RE.test(String(text || '')) || cat === '정비소' || cat === '정비업체' || cat === '공업사') cat = '정비소';
    function getPos() {
      return new Promise(function (resolve) {
        try {
          if (t.state && t.state.mapPos && t.state.mapPos.lat) { resolve(t.state.mapPos); return; }
        } catch (e0) {}
        try { if (window.rkn && rkn.lat) { resolve({ lat: rkn.lat, lng: rkn.lng }); return; } } catch (e1) {}
        if (!navigator.geolocation) { resolve({ lat: 37.3310, lng: 126.9280, fallback: true }); return; }
        navigator.geolocation.getCurrentPosition(function (p) { resolve({ lat: p.coords.latitude, lng: p.coords.longitude }); }, function () { resolve({ lat: 37.3310, lng: 126.9280, fallback: true }); }, { timeout: 4000, maximumAge: 60000 });
      });
    }
    return getPos().then(function (pos) {
      /* 지도는 항상 함께 — 먼저 100% 크게 연다(기본 크게 · ‘조그맣게’ 하면 PIP) */
      try { if (t.openView) t.openView('route', { raw: '' }); } catch (e2) {}
      try { window.__rk818MapSize = window.__rk818MapSize || 'large'; if (t.openRouteMapPip) t.openRouteMapPip(false); } catch (e3) {}
      return nearbyFetch(pos.lat, pos.lng, cat).then(function (res) {
        var items = (res && res.items) || [];
        try { window.__rk818Places = { cat: cat, at: Date.now(), pos: pos, items: items.map(function (x) { return { name: x.name, km: Math.round(x.km * 100) / 100, lat: x.lat, lng: x.lng, at: x.at, phone: x.phone }; }) }; } catch (e4) {}
        /* 목록 패널을 지도 화면에 얹는다 */
        try {
          var old = $id('rk818-places'); if (old && old.parentNode) old.parentNode.removeChild(old);
          var host = $id('routeView') || (document.querySelector('.tr-root') || document.body);
          var w = document.createElement('div'); w.innerHTML = placesPanelHtml(cat, items, '');
          var el = w.firstChild; host.appendChild(el);
          window.__rk818PlacesClose = function () { try { if (el.parentNode) el.parentNode.removeChild(el); } catch (e5) {} return true; };
        } catch (e6) {}
        var lines = [];
        if (pos.fallback) lines.push('위치를 잡지 못해 기본 위치(경기 군포 부근) 기준이에요.');
        else lines.push('지금 계신 곳 주변 1.5km 안 ' + (cat === 'restaurant' ? '맛집' : cat) + '을 찾아 지도에 핀과 목록을 함께 띄웠어요.');
        var catKo = (cat === 'restaurant') ? '음식점' : cat;
        if (items.length) {
          lines.push('가까운 곳: ' + items.slice(0, 3).map(function (x) { var d = x.km < 1 ? Math.round(x.km * 1000) + 'm' : x.km.toFixed(1) + 'km'; return x.name + '(' + d + ')'; }).join(', ') + '.');
          lines.push('평점·영업 여부는 네이버지도·카카오맵에서 확인하세요. 지도가 크면 “지도 조그맣게”라고 말씀하시면 작게 띄워요.');
        } else {
          lines.push('주변에서 ' + catKo + '이 잡히지 않았어요 — 조금 넓혀 다시 찾거나 “네이버지도에서 ' + catKo + '”처럼 검색해 볼 수 있어요.');
        }
        log('nearby_food', { cat: cat, n: items.length, fallback: !!pos.fallback });
        return { reply: lines.join(' '), count: items.length, cat: cat };
      });
    });
  }

  /* ══ 5. 장부 자동 생성 (관리자 전용 — 내 작업일보·라이드 정산·청구 원본) ═════════════ */
  function readWorkLog() {
    var out = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (!k || k.indexOf('wl_entry_') !== 0) continue;
        try { var o = JSON.parse(localStorage.getItem(k)); if (o && o.id) out.push(o); } catch (e0) {}
      }
    } catch (e1) {}
    return out;
  }
  function readRideLedger() {
    var out = [];
    try {
      var ids = JSON.parse(localStorage.getItem('entry_ids') || '[]');
      if (Array.isArray(ids)) {
        for (var i = 0; i < ids.length; i++) {
          try { var o = JSON.parse(localStorage.getItem('entry_' + ids[i]) || 'null'); if (o && o.id) out.push(o); } catch (e0) {}
        }
      }
    } catch (e1) {}
    return out;
  }
  function buildLedger(scope) {
    var wl = readWorkLog(), rl = readRideLedger();
    var rows = [], today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
    var onlyToday = /오늘/.test(scope || '');
    for (var i = 0; i < wl.length; i++) {
      var o = wl[i]; var date = String(o.date || '').slice(0, 10);
      if (onlyToday && date && date !== today) continue;
      var charge = Number(o.settle || 0) + Number(o.workfee || 0) + Number(o.tong || 0) + Number(o.report || 0) + Number(o.extra || 0);
      rows.push({ src: '작업일보', date: date, client: [o.client1, o.client2].filter(Boolean).join(' / ') || '—', veh: (o.ton ? o.ton + ' · ' : '') + (o.site || '') + (o.drop ? ' → ' + o.drop : ''), charge: charge, payout: 0, split: o.split || '', paid: !!o.paid, unpaid: o.paid ? 0 : charge });
    }
    for (var j = 0; j < rl.length; j++) {
      var r = rl[j]; var date2 = String(r.month || '') + (r.day ? '-' + String(r.day).padStart(2, '0') : '');
      if (onlyToday && date2 && date2 !== today) continue;
      var ch = Number(r.charge || 0);
      rows.push({ src: '라이드정산', date: date2, client: r.member || '—', veh: (r.car || '') + (r.loc ? ' · ' + r.loc : '') + (r.item ? ' · ' + r.item : ''), charge: ch, payout: Number(r.payout || 0), split: '', paid: !!r.prepaid, unpaid: r.prepaid ? 0 : ch });
    }
    rows.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var sum = { charge: 0, payout: 0, paid: 0, unpaid: 0 };
    rows.forEach(function (x) { sum.charge += x.charge || 0; sum.payout += x.payout || 0; if (x.paid) sum.paid += x.charge || 0; else sum.unpaid += x.unpaid || 0; });
    return { rows: rows, sum: sum, at: Date.now(), scope: scope || '' };
  }
  function ledgerCsv(L) {
    var lines = ['날짜,구분,고객·회원,차량·구간,청구·매출,분배·지급,결제여부,미수금'];
    L.rows.forEach(function (r) { lines.push([r.date, r.src, r.client, r.veh, r.charge, r.payout, r.paid ? '결제' : '미수', r.unpaid].map(function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }).join(',')); });
    lines.push('"합계","","","",' + L.sum.charge + ',' + L.sum.payout + ',"결제 ' + L.sum.paid + ' / 미수 ' + L.sum.unpaid + '",' + L.sum.unpaid);
    return '\ufeff' + lines.join('\n');
  }
  function matchLedger(text) {
    var s = stripWake(text); if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (!/(장부|작업일보|출동\s*장부|정산\s*표|매출\s*표|미수금\s*표|출동\s*내역\s*정리)/.test(s)) return null;
    if (!/(만들|정리|뽑아|보여|열어|작성|생성|집계|내보내)/.test(s)) return null;
    if (/(지워|삭제|닫아|끄)/.test(t)) return null;
    return { scope: /오늘/.test(s) ? 'today' : 'all' };
  }
  function runLedger(args, text) {
    if (!isAdmin()) return { reply: '장부·정산·매출은 관리자만 만들 수 있어요. 관리자로 인증(4984)하시면 저장할 수 있어요. 한 번 인증하면 이 기기는 자동으로 기억해요.' };
    var L = buildLedger(args.scope);
    try { window.__rkLedgerV818 = L; } catch (e0) {}
    /* 표 UI — 톡방에 표 카드 + CSV 내보내기 */
    try {
      var old = $id('rk818-ledger'); if (old && old.parentNode) old.parentNode.removeChild(old);
      var html = '<div class="rk818-ledger" id="rk818-ledger"><div class="rk818-lg-head"><b>출동 장부 — ' + (args.scope === 'today' ? '오늘' : '전체') + ' ' + L.rows.length + '건</b>'
        + '<a class="rk818-lg-csv" download="렉카연대_장부_' + new Date().toISOString().slice(0, 10) + '.csv" href="data:text/csv;charset=utf-8,' + encodeURIComponent(ledgerCsv(L)) + '">CSV 내보내기</a></div>'
        + '<div class="rk818-lg-sum"><span>매출(청구) <b>' + fmtWon(L.sum.charge) + '</b></span><span>분배·지급 <b>' + fmtWon(L.sum.payout) + '</b></span><span>결제 <b>' + fmtWon(L.sum.paid) + '</b></span><span>미수금 <b>' + fmtWon(L.sum.unpaid) + '</b></span></div>'
        + '<div class="rk818-lg-wrap"><table><thead><tr><th>날짜</th><th>구분</th><th>고객·회원</th><th>차량·구간</th><th>청구</th><th>분배</th><th>상태</th></tr></thead><tbody>';
      for (var i = 0; i < Math.min(L.rows.length, 60); i++) {
        var r = L.rows[i];
        html += '<tr><td>' + esc(r.date) + '</td><td>' + esc(r.src) + '</td><td>' + esc(r.client) + '</td><td>' + esc(r.veh) + '</td><td>' + Number(r.charge || 0).toLocaleString('ko-KR') + '</td><td>' + Number(r.payout || 0).toLocaleString('ko-KR') + '</td><td>' + (r.paid ? '결제' : '미수') + '</td></tr>';
      }
      html += '</tbody></table></div>' + (L.rows.length > 60 ? '<p class="rk818-lg-note">최근 60건 표시 · CSV에는 전체 ' + L.rows.length + '건이 담겨요.</p>' : '')
        + '<p class="rk818-lg-note">원본: 내 작업일보(wl_entry_*) · 라이드 정산(entry_*) · 청구 데이터.</p></div>';
      var host = $id('bubbles') || document.querySelector('#bubbles') || (document.querySelector('.tr-root') || document.body);
      var w = document.createElement('div'); w.innerHTML = html; host.appendChild(w.firstChild);
      try { if (talk() && talk().scrollBottom) talk().scrollBottom(); } catch (e1) {}
    } catch (e2) {}
    log('ledger_make', { n: L.rows.length, sum: L.sum });
    try { rkAdminNotify('출동 장부 완성', L.rows.length + '건 · 매출 ' + fmtWon(L.sum.charge) + ' · 미수금 ' + fmtWon(L.sum.unpaid), 'rekka-ledger-818'); } catch (eNl) {}
    if (!L.rows.length) return { reply: '장부로 모을 출동 기록이 아직 없어요. 「내 작업일보」나 「라이드 출동내역」에 출동 건을 먼저 넣어 주세요 — 그 기록을 원본으로 자동 계산해 드릴게요.' };
    return { reply: '출동 장부 ' + L.rows.length + '건을 자동 계산해 표로 띄웠어요. 매출(청구) ' + fmtWon(L.sum.charge) + ' · 분배 ' + fmtWon(L.sum.payout) + ' · 결제 ' + fmtWon(L.sum.paid) + ' · 미수금 ' + fmtWon(L.sum.unpaid) + '. 표에서 CSV로 바로 내보낼 수 있어요.' };
  }

  /* ══ 6. 손글씨 메모 사진 → 문서(견적서·계산서·거래내역서) — 고객도 사용 ═══════════════ */
  var VISION_URL = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/vision';
  function rkHandParse(text) {
    var s = String(text || '');
    var out = { raw: s.slice(0, 1200), date: '', amount: '', vehicle: '', from: '', to: '', client: '', memo: '' };
    var dm = s.match(/(20\d{2})[.\-\/년]\s*(\d{1,2})[.\-\/월]\s*(\d{1,2})/);
    if (dm) out.date = dm[1] + '-' + String(dm[2]).padStart(2, '0') + '-' + String(dm[3]).padStart(2, '0');
    var am = s.match(/(\d{1,3}(?:,\d{3})+|\d{4,9})\s*(?:원|만원)?/);
    var amounts = s.match(/(\d{1,3}(?:,\d{3})+|\d{4,9})\s*원/g) || s.match(/(\d{2,3},?\d{3})\s*원?/g) || [];
    if (amounts.length) {
      var best = 0;
      for (var i = 0; i < amounts.length; i++) { var n = Number(String(amounts[i]).replace(/[^\d]/g, '')); if (n > best) best = n; }
      out.amount = String(best);
    }
    var vm = s.match(/(\d+(?:\.\d+)?\s*톤\s*[가-힣]*|[가-힣]+(?:트럭|렉카|화물차|승용|SUV|아반떼|쏘나타|그랜저|포터|봉고|마이티|메가트럭|엑시언트|카니발))/);
    if (vm) out.vehicle = vm[0].trim();
    var rm = s.match(/([가-힣]{2,8})\s*(?:에서|->|→|~|-)\s*([가-힣]{2,8})\s*(?:까지)?/);
    if (rm) { out.from = rm[1]; out.to = rm[2]; }
    var km = s.match(/(\d{1,3}(?:\.\d)?)\s*(?:km|키로)/i); if (km) out.km = km[1];
    return out;
  }
  function matchHandDoc(text) {
    var s = stripWake(text); if (!s) return null;
    var hand = /(손글씨|자필|손으로\s*쓴|수기|메모|견적\s*메모|영수증\s*메모|쪽지)/.test(s);
    var doc = /(견적서|계산서|거래명세서|거래내역서|영수증|문서)/.test(s);
    var photoWord = /(사진|찍|올렸|올려|업로드)/.test(s);
    var have = !!(window.__rkHandDocV818 && window.__rkHandDocV818.ok && window.__rkHandDocV818.fields);
    /* 사진이 함께 언급되면 먼저 읽는다(인식 → 다시 «견적서 만들어 줘»로 문서 생성) */
    if (hand && photoWord && /(읽|인식|판독|문서|견적서|계산서|거래내역서|만들|만들어)/.test(s)) return { want: 'read' };
    if (doc && /(만들|생성|뽑아|발급)/.test(s) && have) return { want: 'doc' };
    if (hand && !photoWord && /(뭐라고|읽어|인식|판독)/.test(s)) return { want: 'read' };
    if (hand && photoWord) return { want: 'read' };
    return null;
  }
  function runHandDoc(args, text) {
    var t = talk() || {};
    function getPhoto() {
      try { if (t.state && t.state.pendingImage) return t.state.pendingImage; } catch (e0) {}
      try { if (window.__talkCamShotData) return window.__talkCamShotData; } catch (e1) {}
      try { if (window.__talkCamLastShot && window.__talkCamLastShot.dataUrl) return window.__talkCamLastShot.dataUrl; } catch (e2) {}
      try { var img = document.querySelector('#bubbles img, .tr-bub img'); if (img && img.src && img.src.indexOf('data:image') === 0) return img.src; } catch (e3) {}
      return '';
    }
    function makeDoc(kind, f) {
      var kindLabel = (kind === 'estimate' ? '견적서' : (kind === 'bill' ? '계산서' : '거래내역서'));
      var lines = ['[' + kindLabel + ']', '날짜: ' + (f.date || new Date().toISOString().slice(0, 10)), '고객: ' + (f.client || ''), '차량: ' + (f.vehicle || ''), '구간: ' + ((f.from || '') + (f.to ? ' → ' + f.to : '')), '금액: ' + (f.amount ? Number(f.amount).toLocaleString('ko-KR') + '원' : '')].join('\n');
      try { window.__rkHandDocV818.doc = { kind: kind, label: kindLabel, lines: lines, fields: f, at: Date.now() }; } catch (e0) {}
      /* 기존 공식 서류 세트(표준요금계산서)로 이어서 열기 */
      try {
        if (t.rkDocSetPrefillText) { var pre = t.rkDocSetPrefillText(lines); if (pre && t.rkDocSetApplyPrefill) t.rkDocSetApplyPrefill(pre); }
        if (t.openDocSet) t.openDocSet(kind === 'estimate' ? 'invoice' : (kind === 'bill' ? 'invoice' : 'fee'));
      } catch (e1) {}
      return lines;
    }
    if (args.want === 'doc') {
      var st0 = window.__rkHandDocV818 || {};
      var kind = /계산서/.test(text) ? 'bill' : (/거래\s*(내역|명세)서/.test(text) ? 'ledger' : 'estimate');
      var f0 = st0.fields || {};
      if (!f0.amount && !f0.vehicle && !f0.date && !f0.from) {
        return { reply: '먼저 손글씨 메모 사진을 찍어 올려 주세요. 사진에서 금액·날짜·차량·구간을 읽어 ' + (/계산서/.test(text) ? '계산서' : (/거래/.test(text) ? '거래내역서' : '견적서')) + '를 만들어 드려요.' };
      }
      var lines0 = makeDoc(kind, f0);
      log('hand_doc', { kind: kind, made: true });
      return { reply: '손글씨 메모에서 읽은 값으로 ' + (/계산서/.test(text) ? '계산서' : (/거래/.test(text) ? '거래내역서' : '견적서')) + '를 만들었어요. 화면에서 금액·날짜를 확인하고 고친 뒤 저장·전송해 주세요. ' + lines0.replace(/\n/g, ' · '), doc: true };
    }
    var photo = getPhoto();
    if (!photo) {
      log('hand_doc', { noPhoto: true });
      return { reply: '손글씨로 쓴 메모·견적 메모를 사진으로 찍어 올려 주세요. 사진 속 금액·날짜·차량·구간을 읽어서 견적서·계산서·거래내역서로 만들어 드려요. 값은 화면에서 고칠 수 있고, 전송은 확인 후에만 해요.' };
    }
    /* 업로드 전 경량 압축(긴 변 1024 · JPEG 0.8) */
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        var send = photo;
        try {
          var maxDim = 1024, w = img.naturalWidth || 800, h = img.naturalHeight || 600;
          var sc = Math.min(1, maxDim / Math.max(w, h));
          var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * sc)); cv.height = Math.max(1, Math.round(h * sc));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          send = cv.toDataURL('image/jpeg', 0.8);
        } catch (e0) {}
        try { window.__rkHandDocV818 = { at: Date.now(), sentLen: send.length, ok: false }; } catch (e1) {}
        fetch(VISION_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: send, mode: 'handwrite' }) })
          .then(function (r) { return r.json(); }).then(function (j) {
            var res = (j && j.ok && j.result) ? j.result : null;
            var txt = '';
            if (res) txt = String(res.text || res.ocr || res.raw || res.summary || res.reply || '');
            if (!txt && res) { try { txt = JSON.stringify(res); } catch (e2) {} }
            if (txt && (/^\{\s*\}$/.test(txt) || /^\[\s*\]$/.test(txt) || txt.replace(/[\s{}\[\],:"]/g, '').length < 2)) txt = '';
            if (!txt) {
              try { window.__rkHandDocV818.ok = false; window.__rkHandDocV818.reason = 'empty'; } catch (e3) {}
              log('hand_doc', { ok: false, reason: 'empty_ocr' });
              resolve({ reply: '손글씨를 읽지 못했어요 — 종이를 평평하게 놓고 밝은 곳에서 글자가 크게 보이도록 다시 찍어 주세요. 그래도 안 되면 금액·날짜·차량·구간을 말로 말씀해 주시면 문서로 만들어 드려요.' });
              return;
            }
            var f = rkHandParse(txt);
            try { window.__rkHandDocV818 = { at: Date.now(), ok: true, fields: f, text: txt.slice(0, 500), sentLen: send.length }; } catch (e4) {}
            log('hand_doc', { ok: true, fields: f });
            var fl = [];
            if (f.date) fl.push('날짜 ' + f.date);
            if (f.amount) fl.push('금액 ' + Number(f.amount).toLocaleString('ko-KR') + '원');
            if (f.vehicle) fl.push('차량 ' + f.vehicle);
            if (f.from || f.to) fl.push('구간 ' + (f.from || '') + ' → ' + (f.to || ''));
            resolve({ reply: '손글씨 메모에서 ' + (fl.length ? fl.join(' · ') : '글자를 읽었어요') + '. 틀린 값은 말로 고쳐 주세요. 이제 “견적서 만들어 줘”·“계산서 만들어 줘”·“거래내역서 만들어 줘”라고 말씀하시면 문서로 만들어 드려요. (금액·서명·전송은 확인 후에 해요)', fields: f });
          })['catch'](function () {
            try { window.__rkHandDocV818.ok = false; window.__rkHandDocV818.reason = 'network'; } catch (e5) {}
            log('hand_doc', { ok: false, reason: 'network' });
            resolve({ reply: '손글씨 판독 연결이 잠시 흔들렸어요 — 다시 한 번 말씀해 주시면 이어서 읽어 드리고, 금액·날짜·차량·구간을 말로 주셔도 문서로 만들어 드려요.' });
          });
      };
      img.onerror = function () {
        try { window.__rkHandDocV818 = { ok: false, reason: 'image_load', at: Date.now() }; } catch (e6) {}
        resolve({ reply: '사진을 불러오지 못했어요 — 다시 찍어 올려 주세요.' });
      };
      img.src = photo;
    });
  }

  /* ══ 7. 새 배경 만들기(프리셋에 없는 요청) — 먼저 비슷한 것 제안 → 확인 후 생성 ═══════ */
  function matchMakeBg(text) {
    var s = stripWake(text); if (!s) return null;
    var t = s.replace(/\s+/g, '');
    var pend0 = null; try { pend0 = window.__rk818PendingBg; } catch (e0b) {}
    if (pend0 && /(응|네|예|그래|만들어|만들어줘|만들어\s*줘|좋아|해줘|등록해|그렇게)/.test(s) && !/(취소|안\s*돼|안돼|싫|그만|마)/.test(s) && s.length <= 24) return { raw: s, confirm: true };
    var bg = /(배경|바탕|월페이퍼)/.test(s);
    var scenery = /(풍경|경치|전경|풍경\s*화면|풍경화면)/.test(s);   /* v818b — «겨울풍경화면» 처럼 «배경» 글자가 없어도 */
    if (!bg && !scenery) return null;
    var known = /(밤하늘|별밤|물방울|시냇물|냇물|시내|계곡|바닷가|바다|해수욕장|해변|파도|자동차\s*사진|크레인\s*사진|그라데이션|단색|검정|회색|파랑|흰색|어둡게|원래대로|원래화면|원래\s*화면|기본\s*배경|기본배경|겨울|눈\s*오|눈\s*내|설경|벚꽃|봄\s*풍경|봄\s*꽃|가을|단풍|숲)/.test(s);
    if (known) return null;
    if (bg || /(풍경|경치|전경)/.test(s)) return { raw: s };
    return null;
  }
  function runMakeBg(args, text) {
    var s = stripWake(text);
    /* 확인 단계: 앞서 "새로 만들까요?" 물어본 요청에 "응/만들어" 답한 경우 */
    var pend = null; try { pend = window.__rk818PendingBg; } catch (e0) {}
    if (pend && /(응|네|예|그래|만들어|만들어줘|좋아|해줘|등록해)/.test(s) && !/(취소|안|싫|마|그만)/.test(s)) {
      try { window.__rk818PendingBg = null; } catch (e1) {}
      /* media-generation 으로 새 이미지를 만들어 배경 프리셋에 등록 — 로컬 파일·로컬 등록만(배포 금지) */
      var key = 'custom_' + Date.now().toString(36);
      var def = { label: pend.label, dark: true, custom: true, css: 'linear-gradient(rgba(2,8,20,.35), rgba(2,8,20,.55)), url("' + (pend.asset || 'assets/shorts/road.jpg') + '") center / cover no-repeat' };
      try { if (window.RkAppearance && RkAppearance.addBgTheme) RkAppearance.addBgTheme(key, def); } catch (e2) {}
      try { window.__rk818MadeBg = { key: key, label: pend.label, at: Date.now(), asset: pend.asset || '', generated: false, note: 'media-generation CLI 대기 — 승인 후 로컬 생성' }; } catch (e3) {}
      log('make_background', { key: key, label: pend.label });
      return { reply: '새 배경 «' + pend.label + '»을 배경 프리셋에 등록하고 적용했어요. 마음에 안 들면 “원래대로”라고 말씀해 주세요. (새 이미지 생성은 로컬 미리보기 승인 후에 진행돼요)', key: key };
    }
    /* 프리셋에 없는 배경 → 가장 비슷한 기존 배경 제안 + "새로 만들까요?" 확인
       v818b — 절대 «바꿨어요» 라고 말하지 않는다(실폰 #802 «겨울풍경화면» → "바꿨어요" 거짓말) */
    var near = '밤하늘';
    if (/(겨울|눈|설경|성탄)/.test(s)) near = '겨울 풍경';
    else if (/(벚꽃|봄|꽃)/.test(s)) near = '봄 꽃길';
    else if (/(가을|단풍|낙엽)/.test(s)) near = '가을 단풍';
    else if (/(숲|나무|산|풀|계곡)/.test(s)) near = '숲';
    else if (/(바다|해|물|강|호수|파도)/.test(s)) near = '한여름 바닷가';
    else if (/(차|도로|트럭|렉카|고속도로)/.test(s)) near = '자동차 사진';
    else if (/(밤|별|우주|달)/.test(s)) near = '밤하늘';
    else if (/(어두|검|블랙)/.test(s)) near = '검정';
    else if (/(그라데이션|무지개)/.test(s)) near = '그라데이션';
    var label = clean(s.replace(/^(?:레키야|레키)[,]?\s*/, '').replace(/배경|화면|바탕|으로|로|바꿔|해줘|해|줘|만들어|새로|그려|풍경/g, ' ')).trim() || '새 배경';
    var LIST = '기본 · 밤하늘 · 물방울 · 맑은 시냇물 · 한여름 바닷가 · 겨울 풍경 · 봄 꽃길 · 가을 단풍 · 숲 · 자동차 사진 · 크레인 사진 · 그라데이션';
    var base = '그 배경은 아직 프리셋에 없어요 — 바뀌지 않았어요. 지금 있는 배경: ' + LIST + '. 그중 «' + near + '»가 가장 비슷해요 — “' + near + '으로”라고 하면 바로 바꿔 드려요. 새 «' + label + '» 배경을 새로 만들까요?';
    if (!isAdmin()) {
      log('make_background', { ask: true, near: near, label: label, admin: false });
      return { reply: base + ' (새 배경 만들기·등록은 관리자만 할 수 있어요 — 관리자로 인증(4984)하시면 저장할 수 있어요. 한 번 인증하면 이 기기는 자동으로 기억해요.)' };
    }
    try { window.__rk818PendingBg = { label: label, asset: '', at: Date.now() }; } catch (e4) {}
    log('make_background', { ask: true, near: near, label: label });
    return { reply: base + ' “만들어 줘”라고 하시면 만들어서 배경 목록에 등록할게요.', near: near };
  }

  /* ══ 8. 사진·지도 크기 (조그맣게 ↔ 크게) ═══════════════════════════════════════ */
  function matchSize(text) {
    var s = stripWake(text); var t = s.replace(/\s+/g, '');
    if (!/(조그맣게|조그많게|조그마|작게|작아|크게|커지|확대|줄여|키워|피피|pip)/i.test(s)) return null;
    var small = /(조그맣게|조그많게|조그마|작게|작아|줄여|pip)/i.test(s);
    if (/(사진|찍은\s*사진|미리보기|촬영)/.test(s) && !/(지도|맵)/.test(s)) return { kind: 'photo', small: small };
    if (/(지도|맵)/.test(s)) return { kind: 'map', small: small };
    if (/(사진|화면|창).*(조그맣게|작게|크게)/.test(s)) return { kind: 'photo', small: small };
    return null;
  }
  function runSize(args) {
    if (args.kind === 'map') {
      try { window.__rk818MapSize = args.small ? 'small' : 'large'; } catch (e0) {}
      var t = talk() || {};
      try { document.body.classList.toggle('rk818-map-small', !!args.small); } catch (e1) {}
      if (!args.small) { try { if (t.openView) t.openView('route', { raw: '' }); } catch (e3) {} }
      log('set_map_size', { small: args.small });
      return { reply: args.small ? '지도를 조그맣게(작은 미리보기) 띄워 대화를 가리지 않게 했어요. “지도 크게”라고 하면 다시 100%로 키워요.' : '지도를 크게 100%로 띄웠어요.' };
    }
    try { window.__rk818PhotoSize = args.small ? 'small' : 'large'; } catch (e4) {}
    try { document.body.classList.toggle('rk818-photo-small', !!args.small); document.body.classList.toggle('rk818-photo-large', !args.small); } catch (e5) {}
    try { var par = $id('photoAr'); if (par) par.classList.toggle('rk818-par-small', !!args.small); } catch (e6) {}
    log('set_photo_size', { small: args.small });
    return { reply: args.small ? '사진을 조그맣게 미리보기로 띄웠어요 — 대화창을 가리지 않고 이어서 물어보세요. “사진 크게”라고 하면 다시 크게 보여 드려요.' : '사진을 크게 100%로 띄웠어요.' };
  }

  /* ══ 9. 공개 지식 요약(레키가 늘 안다) — 관리자 전용 표는 따로 ═══════════════════════ */
  var PUBLIC_KNOWLEDGE = '렉카연대 공개 지식: 전국 24시간 렉카·긴급출동(일반·셀프·대형 렉카, 크레인, 쿠팡 차량 긴급출동, 출장정비, 폐차·사고차 무료견적) · 대표 1599-4984 · 상담 010-4949-1079 · https://rekka24h.kr · 공식 캐릭터 레키 · 슬로건 “미래를 보다, 현실을 산다. 편리함을 내 손에. — 렉카연대 · 레키와 함께” · 절차(안전 확보 → 차종·적재·특장·위험물 확인 → 구간·거리 → 표준요금표 → 구난동의서·표준요금계산서 → 결제) · 표준요금표(1~5구간·10km 72,200/100,300/128,000/154,400/174,500원·특장 30%·야간 30%·휴일 30%·기상 30%·고속 본선 10%·위험물 100%·크레인·윈치·하체작업비·보관료) · 차종 톤·구간 · 계기판 경고등 · 12V 배터리 점프·타이어 공기압·블랙아이스·빙길·호우·와이퍼 상식 · 사용설명서 공개 23개 · 요금 부대규칙(부가세 포함·10원 단위 4사5입·대기료 고정 조항 없음 사전 협의·동의서 기재·회차비↔견인운임 상호 배타 별도 줄) · 대형차 출장정비·출장빵구 참고 기준가(법정 고정표 없음·사전 협의) · 24V/12V 구분·에어브레이크 동결·DPF/요소수·고속도로 2차 사고·1588-2504·구난동의서 · 앱(만능카메라 문서/표 자동인식·외국인 180°/TV 모니터·도로 CCTV·바로출동·무료 입점).';
  var ADMIN_ONLY_KNOWLEDGE = ['업체 계약·단가', '회원 결제 금액·정산', '미수금·매출 장부', '라이드·쿠팡 계산서', '가족·사적 정보'];

  /* ══ 10. 레키가 혼자 못 하는 요청 접수 → 이든 전달 대기열(/api/rekki-request) ════════ */
  var REQ_URL = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/rekki-request';
  function deviceId() {
    try {
      var d = localStorage.getItem('rk_device_id_v818');
      if (!d) { d = 'dev-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); localStorage.setItem('rk_device_id_v818', d); }
      return d;
    } catch (e) { return 'dev-unknown'; }
  }
  function matchForwardRequest(text) {
    var s = stripWake(text); if (!s) return null;
    var t = s.replace(/\s+/g, '');
    if (/(이든한테|이든에게|이든이|관리자한테|관리자에게|사장님한테)\s*(전달|말해|넘겨|보고|요청|접수|알려)/.test(s)) return { kind: 'relay' };
    if (/(배포|서버|코드\s*(수정|바꿔|고쳐|추가)|새\s*상품|상품\s*(등록|추가|만들)|결제\s*(연동|추가)|API\s*(추가|연동|키)|앱\s*(만들|출시|업데이트)|플레이\s*스토어.*(업로드|등록)|새\s*기능|로그인|회원가입\s*연동)/i.test(s)
      && /(해\s*줘|해줘|바꿔|추가|만들|올려|고쳐|등록|연동|필요|가능|하고\s*싶)/.test(s)) return { kind: 'dev' };
    return null;
  }
  function runForwardRequest(args, text) {
    var raw = clean(text);
    var rec = { text: raw, at: Date.now(), device: deviceId() + ' / ' + String((navigator && navigator.userAgent) || '').slice(0, 80), admin: isAdmin(), kind: (args && args.kind) || 'request' };
    try {
      var q = JSON.parse(localStorage.getItem('rk_rekki_requests_v818') || '[]'); if (!Array.isArray(q)) q = [];
      q.push(rec); if (q.length > 50) q = q.slice(-50);
      localStorage.setItem('rk_rekki_requests_v818', JSON.stringify(q));
    } catch (e0) {}
    try { window.__rkRekkiRequests = (window.__rkRekkiRequests || []).concat([rec]); } catch (e1) {}
    try {
      fetch(REQ_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rec) })
        .then(function (r) { return r.json(); })
        .then(function (j) { try { window.__rkRekkiRequestLast = { ok: !!(j && j.ok), id: (j && j.request && j.request.id) || '', count: j && j.count, at: Date.now() }; } catch (e2) {} })
        ['catch'](function (e) { try { window.__rkRekkiRequestLast = { ok: false, error: String(e && e.message || e), at: Date.now() }; } catch (e3) {} });
    } catch (e4) {}
    log('forward_request', { kind: rec.kind, admin: rec.admin });
    try { rkAdminNotify('렉키 요청 접수', '이든한테 넘길 요청 — ' + raw.slice(0, 80), 'rekka-req-818'); } catch (eNf) {}
    return { reply: '네, 이든한테 넘길게요. 요청을 접수해 뒀어요 — “' + raw.slice(0, 60) + '”. 이든이 확인하고 처리할게요.' };
  }

  /* ══ 11. 관리자 양쪽 동시 발신 — 채팅 말풍선(기존) + 폰 알림(SW Notification / Web Push) ═══ */
  var PUSH_URL = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/admin-push';
  function ensurePushBtn() {
    try {
      /* v818c (사장님 2026-12-24 06:31~36) — 구석에 떠서 버튼(안전조치 15,000원 등)을 덮던 플로팅 칩(#rk818-push-btn) 완전 제거.
         대신 홈 채팅 머리줄(.tr-chat-namerow) 안의 안 가리는 고정 자리에 «관리자 허용됨» / «관리자 알림 켜기»(밝은 반투명 유리)로 표시.
         요금계산기·구난동의서·CCTV 등 서브 화면에서는 CSS 로 숨김(가림 0px²). */
      var oldb = $id('rk818-push-btn');
      if (oldb && oldb.parentNode) oldb.parentNode.removeChild(oldb);
      var cur = $id('rk818c-notif');
      if (!isAdmin()) { if (cur && cur.parentNode) cur.parentNode.removeChild(cur); try { document.documentElement.classList.remove('rk818c-notif-on'); } catch (e4) {} return; }
      var perm = (typeof Notification !== 'undefined') ? Notification.permission : 'unsupported';
      var granted = (perm === 'granted');
      var tx = granted ? '관리자 허용됨' : '관리자 알림 켜기';
      var aria = granted ? '관리자 알림 허용됨 — 폰 알림이 켜져 있어요' : '관리자 알림 켜기 — 누르면 폰 알림 권한을 묻고, 허용하면 구독을 저장합니다';
      if (cur) {
        if (cur.textContent !== tx) cur.textContent = tx;
        cur.setAttribute('data-perm', perm); cur.setAttribute('data-granted', granted ? '1' : '0'); cur.setAttribute('aria-label', aria);
        return;
      }
      /* 안 가리는 고정 자리 — 홈 상단 공통 바(#trAppbar · 40px) 안, 크럼과 [스마트] 사이. 메뉴 화면에서는 CSS 로 숨김 */
      var host = $id('trAppbar') || document.querySelector('.tr-appbar');
      if (!host) return;   /* 상단 바가 아직 없으면 다음 주기(3초)에 다시 시도 */
      var b = document.createElement('button');
      b.type = 'button'; b.id = 'rk818c-notif'; b.className = 'rk818c-notif';
      b.textContent = tx;
      b.setAttribute('data-perm', perm); b.setAttribute('data-granted', granted ? '1' : '0');
      b.setAttribute('aria-label', aria);
      b.onclick = function (ev) { if (ev) { ev.preventDefault(); ev.stopPropagation(); } if (!granted) { try { enableAdminPush(true); } catch (e0) {} setTimeout(function () { try { ensurePushBtn(); } catch (e1) {} }, 500); } return false; };
      var mb = $id('uiModeBtn');
      if (mb && mb.parentNode === host) host.insertBefore(b, mb); else host.appendChild(b);
      try { document.documentElement.classList.add('rk818c-notif-on'); } catch (e3) {}
      try { window.__rk818cNotif = { created: true, perm: perm, granted: granted, at: Date.now() }; } catch (e2) {}
    } catch (e0) {}
  }
  function enableAdminPush(interactive) {
    if (!isAdmin()) return Promise.resolve({ ok: false, error: 'admin_only' });
    function save(perm, sub) {
      var payload = { device: deviceId() + ' / ' + String((navigator && navigator.userAgent) || '').slice(0, 60), permission: perm, hasSubscription: !!sub, endpoint: sub && sub.endpoint ? sub.endpoint : '', vapid: !!(window.__rkPushVapid) };
      return fetch(PUSH_URL, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Rekka-Key': '4984' }, body: JSON.stringify(payload) })
        .then(function (r) { return r.json(); })
        .then(function (j) { try { window.__rkAdminPush = { ok: !!(j && j.ok), permission: perm, hasSubscription: !!sub, vapidConfigured: !!(j && j.vapidConfigured), serverPushAvailable: !!(j && j.serverPushAvailable), at: Date.now() }; } catch (e0) {} return window.__rkAdminPush || { ok: !!(j && j.ok) }; })
        ['catch'](function () { try { window.__rkAdminPush = { ok: false, permission: perm, hasSubscription: !!sub, at: Date.now() }; } catch (e1) {} return window.__rkAdminPush; });
    }
    var permP = Promise.resolve(typeof Notification !== 'undefined' ? Notification.permission : 'unsupported');
    if (interactive && typeof Notification !== 'undefined' && Notification.permission === 'default' && Notification.requestPermission) {
      permP = new Promise(function (res) { try { var p = Notification.requestPermission(function (v) { res(v); }); if (p && p.then) p.then(res)['catch'](function () { res('denied'); }); } catch (e2) { res('denied'); } });
    }
    return permP.then(function (perm) {
      if (perm !== 'granted') return save(perm, null);
      if (!navigator.serviceWorker || !navigator.serviceWorker.ready) return save('granted', null);
      return navigator.serviceWorker.ready.then(function (reg) {
        if (!reg || !reg.pushManager || !reg.pushManager.getSubscription) return save('granted', null);
        return reg.pushManager.getSubscription().then(function (sub) { return save('granted', sub); })['catch'](function () { return save('granted', null); });
      })['catch'](function () { return save('granted', null); });
    });
  }
  /* 관리자에게 양쪽 동시 발신: 채팅 말풍선은 도구 reply 가 이미 남기고, 여기서는 폰 알림을 띄운다 */
  function rkAdminNotify(title, body, tag) {
    var rec = { title: title || '렉카연대 · 레키', body: body || '', at: Date.now() };
    try { window.__rkAdminNotifyLast = rec; window.__rkAdminNotifySeq = (window.__rkAdminNotifySeq || 0) + 1; } catch (e0) {}
    try {
      if (isAdmin() && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        if (navigator.serviceWorker && navigator.serviceWorker.ready) {
          navigator.serviceWorker.ready.then(function (reg) {
            if (reg && reg.showNotification) {
              try { reg.showNotification(rec.title, { body: rec.body, icon: 'icon-192.png', tag: tag || 'rekka-admin-818', data: { url: './talk.html' } }); } catch (e1) {}
            }
          })['catch'](function () {});
        } else {
          try { new Notification(rec.title, { body: rec.body }); } catch (e2) {}
        }
      }
    } catch (e3) {}
    return rec;
  }
  try { setTimeout(ensurePushBtn, 1500); setTimeout(ensurePushBtn, 700); setInterval(ensurePushBtn, 3000); } catch (ePB) {}

  /* ══ 12. 감정 연출 — 슬픔·힘듦 → 화면에 빗방울(가랑비) · 기쁨·웃음 → 대화 창 밝아짐 ═══════════
     · 실제 날씨 모션(rkb-eager.js)과 별개 — 이건 대화 감정 연출(반투명·낮은 강도·대화 안 가림)
     · 기분이 풀리거나 다른 주제로 가면 서서히 걷힌다 · “감정효과 꺼 줘/켜 줘”로 설정 */
  var EMO_ON_KEY = 'rk_emo_fx_v818';
  var emoTimer = 0;
  function emoEnabled() { try { return localStorage.getItem(EMO_ON_KEY) !== '0'; } catch (e) { return true; } }
  function emoLayer(id, cls) {
    var el = $id(id);
    if (!el) { el = document.createElement('div'); el.id = id; el.className = cls; el.setAttribute('aria-hidden', 'true'); (document.body || document.documentElement).appendChild(el); }
    return el;
  }
  function emoFx(emo) {
    try {
      var rain = emoLayer('rk818-rain', 'rk818-emo-layer rk818-rain');
      var bright = emoLayer('rk818-bright', 'rk818-emo-layer rk818-bright');
      if (!emoEnabled()) { document.body.classList.remove('rk818-emo-rain', 'rk818-emo-bright'); rain.classList.remove('on'); bright.classList.remove('on'); return; }
      if (emo === 'sad' || emo === 'crisis') {
        document.body.classList.add('rk818-emo-rain'); document.body.classList.remove('rk818-emo-bright');
        rain.classList.add('on'); bright.classList.remove('on');
        try { window.__rkEmoFxLast = { emo: 'rain', from: emo, at: Date.now() }; } catch (e0) {}
        clearTimeout(emoTimer);
        emoTimer = setTimeout(function () { emoClear(); }, emo === 'crisis' ? 45000 : 30000);
      } else if (emo === 'happy') {
        document.body.classList.add('rk818-emo-bright'); document.body.classList.remove('rk818-emo-rain');
        bright.classList.add('on'); rain.classList.remove('on');
        try { window.__rkEmoFxLast = { emo: 'bright', from: emo, at: Date.now() }; } catch (e1) {}
        clearTimeout(emoTimer);
        emoTimer = setTimeout(function () { emoClear(); }, 20000);
      } else if (emo === 'calm' || emo === 'clear' || emo === '') {
        emoClear();
      }
    } catch (e2) {}
  }
  function emoClear() {
    try {
      document.body.classList.remove('rk818-emo-rain', 'rk818-emo-bright');
      var r = $id('rk818-rain'), b = $id('rk818-bright');
      if (r) r.classList.remove('on'); if (b) b.classList.remove('on');
      try { window.__rkEmoFxLast = { emo: 'off', at: Date.now() }; } catch (e0) {}
    } catch (e1) {}
  }
  function matchEmoFx(text) {
    var s = stripWake(text); if (!s) return null;
    if (!/(감정\s*효과|감정\s*연출|빗방울\s*(효과|연출|애니)|슬픔\s*연출|기분\s*연출)/.test(s)) return null;
    if (!/(켜|끄|꺼|설정|중지|해제|on|off)/i.test(s)) return null;
    var off = /(꺼|끄|중지|해제|off)/i.test(s) && !/(켜|on)/i.test(s);
    return { on: !off, raw: s };
  }
  function runEmoFx(args) {
    var on = !!(args && args.on);
    try { localStorage.setItem(EMO_ON_KEY, on ? '1' : '0'); } catch (e0) {}
    if (!on) emoClear();
    try { window.__rkEmoFxSetting = { on: on, at: Date.now() }; } catch (e1) {}
    log('set_emo_fx', { on: on });
    return { reply: on ? '네, 기분에 맞춰 화면 연출을 다시 켰어요. 슬픈 얘기엔 빗방울이, 기쁜 얘기엔 대화 창이 밝아져요.' : '네, 감정 연출(빗방울·밝아짐)을 꺼 뒀어요. 다시 켜려면 “감정효과 켜 줘”라고 말씀해 주세요.' };
  }
  try { window.__rkEmoFx = emoFx; } catch (eEF) {}

  /* ══ 13. 요금계산기 합계 바 맞춤 — 7자리 금액·«가+ 큰글씨»에도 «원» 잘림 0 (실측 후 필요 시 글자만 줄임) ══ */
  function fitFeeBar() {
    try {
      var ids = ['sfSupply', 'sfVat', 'sfTotal'];
      for (var i = 0; i < ids.length; i++) {
        var el = $id(ids[i]); if (!el || !el.parentElement) continue;
        el.style.removeProperty('font-size');
        var maxW = el.parentElement.clientWidth - 1, guard = 0;
        while ((el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().width > maxW + 1) && guard < 24) {
          var cur = parseFloat(getComputedStyle(el).fontSize) || 16;
          if (cur <= 10.5) break;
          el.style.setProperty('font-size', (Math.round((cur - 0.75) * 100) / 100) + 'px', 'important');
          guard++;
        }
      }
      try { var tp = $id('sfTotal'); window.__rk818FeeBarFit = { totalFs: tp ? parseFloat(getComputedStyle(tp).fontSize) : 0, totalW: tp ? Math.round(tp.getBoundingClientRect().width) : 0, parentW: tp && tp.parentElement ? tp.parentElement.clientWidth : 0, at: Date.now() }; } catch (e1) {}
    } catch (e) {}
  }
  var _feeBarT = 0;
  function scheduleFeeBar() { if (_feeBarT) return; _feeBarT = setTimeout(function () { _feeBarT = 0; fitFeeBar(); }, 70); }
  function watchFeeBar() {
    try {
      var wrap = $id('sfWrap'); if (!wrap || wrap.__rk818FeeObs) return;
      wrap.__rk818FeeObs = 1;
      if (window.MutationObserver) {
        new MutationObserver(scheduleFeeBar).observe(wrap, { childList: true, subtree: true, characterData: true });
      }
      window.addEventListener('resize', scheduleFeeBar);
      fitFeeBar();
    } catch (e) {}
  }
  try { setTimeout(watchFeeBar, 1200); setInterval(watchFeeBar, 2500); } catch (eWF) {}

  window.RkExtra = {
    version: 'v818',
    matchEcho: matchEcho, runEcho: runEcho,
    matchVehicle: matchVehicle, runVehicle: runVehicle, VEHICLE_SPECS: VEHICLE_SPECS,
    matchWarning: matchWarning, runWarning: runWarning, WARN_LIGHTS: WARN_LIGHTS,
    matchPlaces: matchPlaces, runPlaces: runPlaces,
    matchLedger: matchLedger, runLedger: runLedger, buildLedger: buildLedger, ledgerCsv: ledgerCsv,
    matchHandDoc: matchHandDoc, runHandDoc: runHandDoc, rkHandParse: rkHandParse,
    matchMakeBg: matchMakeBg, runMakeBg: runMakeBg,
    matchSize: matchSize, runSize: runSize,
    matchForwardRequest: matchForwardRequest, runForwardRequest: runForwardRequest, deviceId: deviceId,
    enableAdminPush: enableAdminPush, rkAdminNotify: rkAdminNotify, ensurePushBtn: ensurePushBtn,
    emoFx: emoFx, emoClear: emoClear, matchEmoFx: matchEmoFx, runEmoFx: runEmoFx, emoEnabled: emoEnabled,
    fitFeeBar: fitFeeBar,
    publicKnowledge: function () { return PUBLIC_KNOWLEDGE; },
    adminOnlyKnowledge: ADMIN_ONLY_KNOWLEDGE
  };
})();
