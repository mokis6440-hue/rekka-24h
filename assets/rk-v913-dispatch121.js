/*! rk-v913-dispatch121.js — 121번 「음성 출동접수 — 손 안 대고 말로만, 짧고 빠른 속도전」 + «간단 관제 화면»
   ──────────────────────────────────────────────────────────────────────────────
   ① 말로만 접수 (속도전):
        «내 차 고장났어» · «타이어 펑크 났어» · «사고 났어» · «차가 안 움직여» · «시동이 안 걸려»
        → 증상이 애매하면 짧게 되묻기 «타이어 펑크인가요, 견인이 필요하신가요?»
        → «출동 접수 도와드릴까요?» → «회원이세요, 비회원이세요?»
        → 회원(내 정보에 번호 있음): 번호·차량 자동 채움 · 2단계 없이 바로 접수 확인 → 3초 카운트다운 → 자동 접수 → 간단 관제
        → 비회원: «처음이시면 개인 접수로 진행할게요. 전화번호 몇 번이세요?» → «010-1234-5678 맞으세요?» → 차종 → 번호판
           → 자동 등록(내 정보·기록에 누적) → 위치(현재 GPS) → 3초 자동 접수 → 간단 관제
        · 질문은 짧고 빠르게 · 대답하면 다시 안 묻고 바로 다음 단계 · 증상 질문은 누구든 항상 먼저
   ② 간단 관제 화면 (#rk913Ctrl): 복잡한 지도·메뉴 없이 «기사님이 오고 있어요 / 아직 안 오고 있어요(기사님을 찾고 있어요)» 만 크게
        · 2초마다 GET /api/dispatch/item?id= 로 진짜 상태 확인 (NEW · ASSIGNED · DONE · CANCEL)
        · «레키야 관제 상황 열어줘» 하면 말로 전면(전체 화면)으로 즉시 열기 · 뒤로가기 1번 = 닫힘(LIFO)
   ③ 수동 메뉴(1/3→2/3→3/3)도 같은 순서 — rk-v860z.js (1단계 증상 + 전화로 상담하기 · 2단계 회원/개인 고객·비회원 가입 등록 · 등록된 분은 2단계 없음)
   검증 API: window.__rk913 = { version, tryHandle, match, state, openControl, closeControl, parsePhone, parseSym, reset }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk913 && window.__rk913.version === '913v121') return;
  var V = '913v121';
  var API = String(window.RK44_API_BASE || 'https://rekka-ai-proxy.mokis6440.workers.dev').replace(/\/+$/, '');
  var PF_KEY = 'rk101_profile_v1';
  var TEL = '15994984';

  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function now() { return Date.now(); }
  function digits(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function fmtTel(s) {
    var d = digits(s).slice(0, 11);
    if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
    if (d.length === 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     0. 증상 말귀 — 9종 (사고 · 고장·정비 · 배터리 · 타이어 펑크 · 잠김·키 · 연료·급유 · 구난 · 견인 · 기타)
     ══════════════════════════════════════════════════════════════════════════ */
  var SYM_LB = { '사고': '사고', '정비': '고장·정비', '방전': '배터리 방전', '빵구': '타이어 펑크', '잠금해제': '잠김·열쇠', '비상급유': '기름·연료', '구난': '구난', '견인': '견인', '기타': '출동' };
  var SYM_SAY = { '사고': '사고 났시군요', '정비': '고장이시군요', '방전': '배터리 방전이시군요', '빵구': '타이어 펑크이시군요', '잠금해제': '차키가 잠겼군요', '비상급유': '연료가 떨어지셨군요', '구난': '구난이 필요하시군요', '견인': '견인이 필요하시군요', '기타': '출동 접수' };
  var NONVEH = /(냉장고|세탁기|에어컨|보일러|휴대폰|핸드폰|스마트폰|컴퓨터|노트북|전자레인지|정수기|청소기|건조기|식기세척기|밥솥|선풍기|제습기|가습기|티비|tv|인터폰|변기|수도꼭지|전등|조명|공유기|와이파이|프린터|복합기|cctv|모니터|태블릿|충전기|드라이기|헤어드라이어|로봇청소기)/i;
  var VEHCTX = /(차량|자동차|트럭|화물|렉카|견인|구난|오토바이|이륜|픽업|승용|특장|윙바디|탱크로리|냉동탑|덤프|크레인|차에어컨|차시동|차배터리|차문|차키|타이어|바퀴|엔진|브레이크|라이트|내\s*차|차가|차를|차에|차는)/;
  var EXCL = /(유튜브|유투브|youtube|노래|음악|틀어|들려|재생|요금|견적|비용|얼마|단가|운임|할증|요금표|계산서|동의서|서류|정비소|공업사|업체|보험사|보험료|자차|기름값|위치\s*전송|문자|SOS|전화\s*걸|1599|4984)/i;
  var VAGUE_RE = /(고장|시동|안\s*움직|못\s*움직|움직이지|움직여지|멈췄|멈춰|이상|문제|정비|수리|안\s*돼|안\s*되|안\s*나|안\s*켜|먹통|경고등|엔진|브레이크|변속|클러치|작동)/;

  function parseSymStrict(s) {
    var t = String(s || '').replace(/\s+/g, '');
    if (/(사고|추돌|접촉|부딪|충돌|들이받|들이박)/.test(t) && !/(사고싶|사고팔|사고사|사고남)/.test(t)) return '사고';
    if (/(타이어|펑크|빵구|빵꾸|바람이빠|바람빠|바퀴가빠)/.test(t)) return '빵구';
    if (/(배터리|밧데리|방전|점프)/.test(t)) return '방전';
    if (/(기름|연료|급유|주유|휘발유|경유|디젤|가솔린|lpg)/i.test(t)) return '비상급유';
    if (/(잠김|잠겼|차키|열쇠|스마트키|키를|키가|문이안열|시동키)/.test(t)) return '잠금해제';
    if (/(전복|구난|수렁|고립|끼었|끼어|빠졌|빠져|진흙|도랑|논두렁|개천)/.test(t)) return '구난';
    if (/(견인|긴출|끌어|끌고|옮겨|옮기)/.test(t)) return '견인';
    /* v943b (345 P1#6 · 316번) — «고장» 은 '정비' 로 분류(구체 증상이 있으면 그쪽이 우선) */
    if (/고장/.test(t)) return '정비';
    return '';
  }
  function parseSymLoose(s) {
    var strict = parseSymStrict(s);
    if (strict) return strict;
    var t = String(s || '').replace(/\s+/g, '');
    if (/시동/.test(t)) return '방전';
    if (/(정비|고장|수리|점검|엔진|브레이크|경고등|작동|안\s*움직|못\s*움직|먹통)/.test(t)) return '정비';
    if (/(기타|그냥|아무거나)/.test(t)) return '기타';
    return '';
  }

  /* v943b (345 P1#6 · 316번) — 문장 안의 위치(«안산 부곡동이야» · «부곡동에 있어» · «위치는 안산 부곡동») 유지 */
  var PLACE_SUF = /(?:동|읍|면|리|구|시|군|로|길|역|IC|JC|TG|근처|주변|부근|앞)$/;
  function placeFromText(s) {
    var raw = clean(s);
    if (!raw) return '';
    var parts = raw.split(/[.!?。！？\n]+/);
    for (var i = 0; i < parts.length; i++) {
      var p = clean(parts[i]);
      if (!p) continue;
      var m = p.match(/위치(?:는|가)?\s*(.+)$/) || p.match(/(.+?)\s*(?:이야|이에요|예요|입니다|이야요|이지|인데|쪽이야|근처야)$/) || p.match(/(.+?)\s*(?:에\s*(?:있어|있어요|있습니다|계셔|계세요|있음)|근처|쪽)$/);
      if (!m) continue;
      var w = clean(m[1]).replace(/^(?:지금|현재|여기|나는|난|내가|나|저|제)\s+/, '').replace(/\s*(?:에|에서|쪽|근처)$/, '').trim();
      if (!w || w.length < 2 || w.length > 20) continue;
      if (/(고장|접수|차량|타이어|펑크|사고|배터리|견인|구난|시동)/.test(w)) continue;
      if (PLACE_SUF.test(w)) return w;
    }
    return '';
  }
  /* v943b (345 P1#6 · 316번) — 고객 고장 접수 4항목 글자 카드(현재 위치 · 차량 번호(필수) · 연락처(필수) · 고장/이상 유무) */
  function card316Reply(s, m) {
    var pl = clean((m && m.place) || '');
    return [
      '«' + clean(s).slice(0, 40) + '» — 고장 접수로 알아들었어요.',
      '',
      '현재 위치: ' + (pl || '현재 위치(GPS) 기준으로 안내'),
      '차량 번호(필수): —',
      '연락처(필수): —',
      '고장/이상 유무: 고장',
      '',
      '출동 접수 도와드릴까요?'
    ].join('\n');
  }

  /* 첫 진입 — «내 차 고장났어» · «타이어 펑크 났어» · «차가 안 움직여» · «시동이 안 걸려» 등 넓게 잡기 */
  function matchStart(text) {
    var s = clean(text); if (!s || s.length > 70) return null;
    if (EXCL.test(s)) return null;
    if (NONVEH.test(s) && !VEHCTX.test(s)) return null;
    if (/\d{2,3}[- ]?\d{3,4}[- ]?\d{4}/.test(s)) return null;
    var t = s.replace(/\s+/g, '').replace(/^(레키야|레키|렉키야|렉키)[,]?/, '');
    if (!t) return null;
    if (/^(취소|닫아|그만|꺼|아니|아니요|됐어|괜찮아)/.test(t)) return null;
    if (/(위치|좌표|지도).{0,4}(전송|보내|발송|공유|문자)/.test(t)) return null;
    if (/(구난장비|장비분리|장비구분|장비떼|장비빼|장비해체)/.test(t) && !/(출동|불러|요청|접수|보내)/.test(t)) return null;
    var sym = parseSymStrict(s);
    var vague = !sym && VAGUE_RE.test(s);
    if (!sym && !vague) return null;
    var hasVerb = /(접수|출동|불러|요청|긴급|보내|도와|구해|와줘|와\s*줘|와주세요)/.test(t);
    var hasEvent = /(났|났어|났어요|났습니다|됐|됐어|됐어요|됐습니다|터졌|떨어졌|떨어|나갔|나가|죽었|죽어|꺼졌|꺼져|켜졌|켜져|떴|들어왔|걸려|걸렸|잠겼|끼었|빠졌|먹통|고장|이상해|멈췄|서지|안\s*돼|안\s*되|안\s*나|안\s*켜|안\s*움직|못\s*움직|안\s*걸|불가능|안\s*열)/.test(s);
    if (!hasVerb && !hasEvent) {
      if (!/^(타이어\s*펑크|펑크|사고|방전|배터리|견인|기름|잠김|구난|고장)(이야|이에요|예요|입니다)?$/.test(s.replace(/^(레키야|레키|렉키야|렉키)[,]?\s*/, ''))) return null;
    }
    if (!hasVerb && /(뭐야|뭐지|뭔가요|뭐예요|왜|어떻게|어떤|원인|방법|알려|안내|궁금|차이|의미|뜻|언제|어디서|어디야|어디예요|되나요|되냐|할까|싶어|싶다)/.test(t)) return null;
    return { sym: sym, vague: !!vague, text: s, place: placeFromText(s) };
  }

  /* ══════════════════════════════════════════════════════════════════════════
     1. 답변 해석 — 예/아니오 · 전화번호 · 차종 · 번호판
     ══════════════════════════════════════════════════════════════════════════ */
  function normAns(s) { return String(s == null ? '' : s).replace(/[\s.,!?~…。！？"'“”‘’]/g, ''); }
  function isNo(s) {
    var n = normAns(s); if (!n) return false;
    return /^(아니|아뇨|아니야|아니에요|아니예요|아닌데|아닙니다|아니요|됐어|됐어요|됐습니다|괜찮아|괜찮아요|괜찮습니다|취소|취소해|취소해줘|노|ㄴㄴ|싫어|싫어요|그만|그만해|안해|안해요|안돼|안돼요|필요없어|필요없어요|나중에|아직|생각해볼게|패스|스킵)$/.test(n);
  }
  function isYes(s) {
    var n = normAns(s); if (!n) return false;
    if (isNo(s)) return false;
    return /^(네|네네|넵|넹|예|예예|응|응응|어|어어|그래|그래요|좋아|좋아요|맞아|맞아요|맞아여|맞습니다|ㅇㅇ|오케이|ok|콜|해|해줘|해주세요|할게|할게요|부탁해|부탁해요|부탁드려요|접수|접수해|접수해줘|접수할게|접수할게요|불러|불러줘|불러주세요|출동|출동해|출동해줘|당연|당연하죠|물론|물론이죠|해줄래|가능|할수있어|접수해주세요|그럼|암|암요)(이에요|이요|예요|입니다)?$/.test(n);
  }
  var NUM_KO = { '공': '0', '영': '0', '일': '1', '이': '2', '삼': '3', '사': '4', '오': '5', '육': '6', '칠': '7', '팔': '8', '구': '9' };
  function koDigits(text) {
    var raw = String(text == null ? '' : text);
    var d = raw.replace(/[^0-9]/g, '');
    if (/01[016789]\d{7,8}/.test(d)) return d;
    var out = '';
    for (var i = 0; i < raw.length; i++) {
      var ch = raw.charAt(i);
      if (/[0-9]/.test(ch)) out += ch;
      else if (NUM_KO[ch]) out += NUM_KO[ch];
    }
    return out;
  }
  function parsePhone(text) {
    var d = koDigits(text);
    var m = d.match(/01[016789]\d{7,8}/);
    if (!m) return '';
    var p = m[0];
    if (/^010\d{8}$/.test(p)) return p;
    return '';
  }
  function cleanModel(s) {
    var x = clean(s).replace(/^(차종은|차종이|차는|차가|내\s*차는|내\s*차가)\s*/, '').replace(/(이에요|이요|예요|입니다|이라고요|라고요|이야|요)$/, '').trim();
    return x.slice(0, 24);
  }
  function cleanPlate(s) {
    var x = clean(s).replace(/^(번호판은|번호판이|번호는|번호가|차번호는|차번호가)\s*/, '').replace(/(이에요|이요|예요|입니다|이라고요|라고요|이야)$/, '').replace(/\s+/g, '').trim();
    x = x.toUpperCase();
    return x.slice(0, 16);
  }

  /* ══════════════════════════════════════════════════════════════════════════
     2. 내 정보(등록) — rk101_profile_v1 (+ 옛 저장본 폴백 · 호환 키 누적)
     ══════════════════════════════════════════════════════════════════════════ */
  function readProfile() {
    var out = { phone: '', name: '', model: '', plate: '', car: '' };
    try {
      var p = JSON.parse(localStorage.getItem(PF_KEY) || 'null') || {};
      var v = (p.vehicle && typeof p.vehicle === 'object') ? p.vehicle : {};
      var c = (p.car && typeof p.car === 'object') ? p.car : {};
      out.phone = clean(p.phone || p.tel || '');
      out.name = clean(p.name || p.nick || '');
      out.model = clean(v.model || c.model || '');
      out.plate = clean(v.plate || c.plate || '');
      var ton = clean(v.ton || c.ton || '');
      out.car = [out.model, (ton && !/톤$/.test(out.model) ? (ton + '톤') : ''), out.plate].filter(Boolean).join(' · ');
    } catch (e0) {}
    if (!out.phone) {
      try {
        var o = JSON.parse(localStorage.getItem('rk853_profile_v1') || 'null') || {};
        out.phone = clean(o.phone || ''); if (!out.name) out.name = clean(o.name || ''); if (!out.car) out.car = clean(o.car || '');
      } catch (e1) {}
    }
    if (!out.phone) {
      try {
        var cc = JSON.parse(localStorage.getItem('rk_cust_car_v1') || 'null') || {};
        out.phone = clean(cc.tel || cc.phone || ''); if (!out.name) out.name = clean(cc.name || '');
        if (!out.car) out.car = clean([cc.model || cc.car || '', cc.plate || cc.number || ''].filter(Boolean).join(' · '));
      } catch (e2) {}
    }
    return out;
  }
  function saveReg(r) {
    try {
      r = r || {};
      var p = {}; try { p = JSON.parse(localStorage.getItem(PF_KEY) || 'null') || {}; } catch (e0) {}
      var v = (p.vehicle && typeof p.vehicle === 'object') ? p.vehicle : {};
      var c = (p.car && typeof p.car === 'object') ? p.car : {};
      var d = digits(r.phone).slice(0, 11);
      if (d.length < 10) return false;
      var ftel = fmtTel(d);
      p.phone = ftel;
      if (r.name) p.name = String(r.name).slice(0, 24);
      var model = clean(r.model || ''), plate = clean(r.plate || '').replace(/\s+/g, '');
      if (model) { v.model = model.slice(0, 24); c.model = v.model; }
      if (plate) { v.plate = plate.slice(0, 16); c.plate = v.plate; }
      p.vehicle = v; p.car = c; p.updatedAt = now();
      try { localStorage.setItem(PF_KEY, JSON.stringify(p)); } catch (e1) {}
      try { localStorage.setItem('rk853_profile_v1', JSON.stringify({ name: p.name || p.nick || '', phone: ftel, car: [v.model || '', v.plate || ''].filter(Boolean).join(' · ') })); } catch (e2) {}
      try { localStorage.setItem('rk_cust_car_v1', JSON.stringify({ name: p.name || '', tel: ftel, model: v.model || '', car: v.plate || '', plate: v.plate || '', area: '', ins: '', savedAt: now() })); } catch (e3) {}
      try { localStorage.setItem('rk_ds_car_v1', JSON.stringify({ carType: v.model || '', carNo: v.plate || '', ton: v.ton || '' })); } catch (e4) {}
      try { window.__rk913RegSaved = { phone: ftel, model: v.model || '', plate: v.plate || '', at: now() }; } catch (e5) {}
      return true;
    } catch (e6) { return false; }
  }
  function hasReg() { return digits(readProfile().phone).length >= 10; }

  /* ══════════════════════════════════════════════════════════════════════════
     3. 속도전 문답 상태
     ══════════════════════════════════════════════════════════════════════════ */
  var D = null;   /* 활성 문답 { step, sym, symLabel, mode, phone, model, plate, tries, at } */
  var J = null;   /* 진행 중인 접수 { seq, sym, mode, phone, model, plate, at, code, submitted, done, ... } */
  var S = { seq: 0, ticks: 0, jobs: [], lastReply: '', lastAct: '', ctrl: { open: false, code: '', status: '', item: null, at: 0, busy: false, err: false, timer: 0 } };

  function endDialog(reply, command) { D = null; return { reply: reply, intent: 'dispatch913', command: command || 'end' }; }

  function askSymFor(text) {
    if (/시동/.test(text)) return '시동이 안 걸리시는군요. 배터리 방전인가요, 견인이 필요하신가요?';
    return '어떻게 되셨어요? 타이어 펑크인가요, 견인이 필요하신가요?';
  }
  function startConfirm(sym) {
    D.sym = sym; D.symLabel = SYM_LB[sym] || '출동'; D.step = 'ask_confirm';
    return { reply: (SYM_SAY[sym] || '출동 접수') + '. 출동 접수 도와드릴까요?', intent: 'dispatch913', command: 'ask_confirm' };
  }

  function startJob(job) {
    S.seq++;
    var rec = { seq: S.seq, sym: job.sym || '기타', label: SYM_LB[job.sym] || '출동', mode: job.mode || 'guest',
      phone: job.phone || '', model: job.model || '', plate: job.plate || '', name: job.name || '',
      at: now(), code: '', submitted: false, done: false, subAt: 0, state: 'opening', stages: [], tries: 0 };
    J = rec; S.jobs.push(rec); if (S.jobs.length > 8) S.jobs.shift();
    try { window.__rk913Job = rec; } catch (e0) {}
    try { window.__rk867.openWip(); } catch (e1) { try { window.__talk.openGoNow({}); } catch (e2) {} }
    var t0 = now(), picked = false;
    var iv = setInterval(function () {
      if (J !== rec) { clearInterval(iv); return; }
      var st = null; try { st = window.__rk67 && window.__rk67.state ? window.__rk67.state() : null; } catch (e3) {}
      if (!st || !st.open) { if (now() - t0 > 2500) clearInterval(iv); return; }
      try { if (rec.stages[rec.stages.length - 1] !== st.stage) rec.stages.push(st.stage); } catch (eSt) {}
      if (st.stage === 0 && !picked) {
        var loc = clean(st.loc || '');
        var locOk = loc && loc.indexOf('확인 중') < 0 && loc.length > 3;
        if (!locOk && now() - t0 < 1200) return;
        picked = true; clearInterval(iv);
        try {
          if (rec.mode === 'member') window.__rk67.pickSym(rec.sym, { mode: 'member' });
          else window.__rk67.pickSym(rec.sym, { mode: 'guest', phone: rec.phone, name: rec.name, model: rec.model, plate: rec.plate });
        } catch (e4) { rec.err = 'pick:' + String(e4); }
        rec.state = 'confirm';
        setTimeout(function () { confirmStage(rec); }, 140);
        return;
      }
      if (st.stage === 2) { clearInterval(iv); rec.state = 'confirm'; confirmStage(rec); }
    }, 40);
  }

  function setVal(el, v) {
    if (!el) return;
    try { var d = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); if (d && d.set) d.set.call(el, v); else el.value = v; } catch (e0) { try { el.value = v; } catch (e1) {} }
    try { el.dispatchEvent(new Event('input', { bubbles: true })); } catch (e2) {}
    try { el.dispatchEvent(new Event('change', { bubbles: true })); } catch (e3) {}
  }
  function fillConfirm(rec) {
    var prof = readProfile();
    var ph = rec.phone || digits(prof.phone);
    var carV = [rec.model || prof.model, rec.plate || prof.plate].filter(Boolean).join(' · ') || prof.car;
    if (id('rk67Phone') && digits(ph).length >= 10) setVal(id('rk67Phone'), fmtTel(ph));
    if (id('rk67Car') && carV) setVal(id('rk67Car'), carV);
    var ck = id('rk67Consent');
    if (ck && !ck.checked) { try { ck.checked = true; ck.dispatchEvent(new Event('change', { bubbles: true })); } catch (e4) {} }
  }
  function confirmStage(rec) {
    if (J !== rec) return;
    var st = null; try { st = window.__rk67.state(); } catch (e) {}
    if (!st || !st.open || st.stage !== 2) {
      rec.tries = (rec.tries || 0) + 1;
      if (rec.tries > 25) return;
      setTimeout(function () { if (J === rec) confirmStage(rec); }, 120);
      return;
    }
    fillConfirm(rec);
    setTimeout(function () {
      if (J !== rec || rec.cdStarted) return;
      var s2 = null; try { s2 = window.__rk67.state(); } catch (e) {}
      if (!s2 || !s2.open || s2.stage !== 2) return;
      var v9 = null; try { v9 = window.__rk903v && window.__rk903v.state ? window.__rk903v.state() : null; } catch (e2) {}
      if (v9 && v9.countdown && v9.countdown.on && rec.cdStarted) return;
      rec.cdStarted = true;
      if (window.__rk903v && typeof window.__rk903v.startCd === 'function') { window.__rk903v.startCd(); rec.state = 'countdown'; rec.cdAt = now(); }
      else { try { var sb = id('rk67Submit'); if (sb) sb.click(); } catch (e3) {} }
    }, 300);
  }

  function finishJob(rec) {
    rec.done = true; rec.state = 'control'; rec.doneAt = now();
    var code = rec.code;
    /* v913 — goNow 를 먼저 닫아 rkStack·히스토리 체인이 한 번에 정리되게(rk67 만 먼저 빼면 한 칸 어긎남) */
    S.ignorePopUntil = now() + 600;   /* 우리가 부른 history.go(-n) 의 popstate 는 «뒤로가기» 가 아니다 */
    try { if (window.__talk && window.__talk.closeGoNow) window.__talk.closeGoNow(false); } catch (e2) {}
    try { if (window.__rk67 && window.__rk67.state && window.__rk67.state().open) window.__rk67.close(); } catch (e0) {}
    try { if (window.__rk815t && window.__rk815t.closeSheet) window.__rk815t.closeSheet(true); } catch (e1) {}
    try { if (window.__rk866 && window.__rk866.hidePip) window.__rk866.hidePip(); } catch (e3) {}
    if (J === rec) J = null;
    if (D && D.step === 'job') D = null;
    /* 스택 정리가 끝난 뒤(보통 40~120ms) 간단 관제를 연다 — 겹 위에 겹으로 역순 유지 */
    var t0 = now();
    (function waitOpen() {
      var ks = []; try { ks = (window.__talkRkStack ? window.__talkRkStack().keys : []); } catch (eK) {}
      var quiet = ks.length === 0 && (now() - (S.ignorePopUntil || 0) < 0);
      if (quiet || now() - t0 > 800) { try { openCtrl(code); } catch (eO) {} return; }
      setTimeout(waitOpen, 40);
    })();
  }

  /* ══════════════════════════════════════════════════════════════════════════
     4. 문답 — 답하면 다시 안 묻고 바로 다음 단계 (속도전)
     ══════════════════════════════════════════════════════════════════════════ */
  function handleDialog(text, opts) {
    var s = clean(text);
    var n = normAns(s);
    if (!D) return null;
    if (now() - D.at > 120000) { D = null; return null; }
    D.at = now();
    var step = D.step;

    if (/^(그만|그만해|그만둬|그만둘래|취소|취소해|취소해줘|취소할게|중단|중지|안할래|안할게|관둬|관둘래|관두자)$/.test(n)) {
      if (step === 'job') { try { if (window.__rk903v && window.__rk903v.cancel) window.__rk903v.cancel(); } catch (e0) {} }
      return endDialog('알겠어요. 접수를 멈췄어요.', 'cancel');
    }
    if (step === 'job') return null;   /* 접수 화면·카운트다운 중 — 다른 말은 평소처럼 처리 */

    if (step === 'ask_sym') {
      var sym = parseSymLoose(s);
      if (sym) return startConfirm(sym);
      if (/(모르|몰라|아무|그냥|잘\s*모르)/.test(s)) return startConfirm('기타');
      D.tries = (D.tries || 0) + 1;
      return { reply: D.tries > 1 ? '타이어 펑크인가요, 견인이 필요하신가요?' : '타이어 펑크, 사고, 배터리 방전, 시동 고장, 견인 중 어느 쪽인가요?', intent: 'dispatch913', command: 'ask_sym' };
    }
    if (step === 'ask_confirm') {
      if (isYes(s)) { D.step = 'ask_member'; return { reply: '회원이세요, 비회원이세요?', intent: 'dispatch913', command: 'ask_member' }; }
      if (isNo(s)) return endDialog('알겠어요. 필요하시면 다시 불러 주세요.', 'decline');
      return { reply: '출동 접수 도와드릴까요? 네, 아니면 아니요로 말씀해 주세요.', intent: 'dispatch913', command: 'ask_confirm' };
    }
    if (step === 'ask_member') {
      var prof = readProfile();
      var hasPhone = digits(prof.phone).length >= 10;
      var isMemberWord = /^(회원|회원이에요|회원이요|회원입니다|가입했어요|가입고객|가입자|등록고객|등록했어요|기존회원|가입)/.test(n);
      var isGuestWord = /^(비회원|비회원이에요|비회원이요|비회원입니다|처음|처음이에요|처음이요|처음입니다|초면|개인|개인이요|개인이에요|신규|신규예요|없어요|없어|아니요|아니에요)/.test(n) || isNo(s);
      if (isMemberWord) {
        if (hasPhone) {
          D.mode = 'member'; D.phone = digits(prof.phone).slice(0, 11); D.model = prof.model || ''; D.plate = prof.plate || '';
          D.step = 'job';
          startJob({ sym: D.sym, mode: 'member', phone: D.phone, model: D.model, plate: D.plate, name: prof.name || '' });
          return { reply: '회원 확인됐어요. ' + (SYM_SAY[D.sym] || '출동') + ', 내 차·번호로 3초 뒤 자동 접수할게요.', intent: 'dispatch913', command: 'job' };
        }
        D.mode = 'guest'; D.step = 'ask_phone';
        return { reply: '회원 정보가 없어요. 전화번호 몇 번이세요?', intent: 'dispatch913', command: 'ask_phone' };
      }
      if (isGuestWord) {
        D.mode = 'guest';
        if (hasPhone) {
          /* ⑤ 이미 내 정보에 번호가 있으면 다시 묻지 않고 그대로 사용 */
          D.phone = digits(prof.phone).slice(0, 11);
          if (prof.model || prof.plate) {
            D.model = prof.model || ''; D.plate = prof.plate || ''; D.step = 'job';
            startJob({ sym: D.sym, mode: 'guest', phone: D.phone, model: D.model, plate: D.plate, name: prof.name || '' });
            return { reply: '네, ' + (SYM_SAY[D.sym] || '출동') + '. ' + fmtTel(D.phone) + ' 번호로 3초 뒤 자동 접수할게요.', intent: 'dispatch913', command: 'job' };
          }
          D.step = 'ask_model';
          return { reply: '처음이시면 개인 접수로 진행할게요. 차종이 뭐예요?', intent: 'dispatch913', command: 'ask_model' };
        }
        D.step = 'ask_phone';
        return { reply: '처음이시면 개인 접수로 진행할게요. 전화번호 몇 번이세요?', intent: 'dispatch913', command: 'ask_phone' };
      }
      return { reply: '회원이세요, 비회원이세요?', intent: 'dispatch913', command: 'ask_member' };
    }
    if (step === 'ask_phone') {
      var ph = parsePhone(s);
      if (!ph) return { reply: '전화번호를 못 들었어요. 010부터 차례대로 말씀해 주세요.', intent: 'dispatch913', command: 'ask_phone' };
      D.phone = ph; D.step = 'ask_phone_ok';
      return { reply: fmtTel(ph) + ' 맞으세요?', intent: 'dispatch913', command: 'ask_phone_ok' };
    }
    if (step === 'ask_phone_ok') {
      if (isYes(s)) { D.step = 'ask_model'; return { reply: '차종이 뭐예요? 예를 들면 1톤 트럭, 5톤 윙바디요.', intent: 'dispatch913', command: 'ask_model' }; }
      if (isNo(s)) { D.step = 'ask_phone'; D.phone = ''; return { reply: '다시 말씀해 주세요. 전화번호 몇 번이세요?', intent: 'dispatch913', command: 'ask_phone' }; }
      return { reply: fmtTel(D.phone) + ' 맞으세요? 네, 아니요로 말씀해 주세요.', intent: 'dispatch913', command: 'ask_phone_ok' };
    }
    if (step === 'ask_model') {
      var skipM = /^(몰라|몰라요|모르겠어요|모르겠어|없어|없어요|패스|그냥|스킵|생략|잘\s*모르겠어요)$/.test(n);
      D.model = skipM ? '' : cleanModel(s);
      D.step = 'ask_plate';
      return { reply: '번호판도 말해 주세요.', intent: 'dispatch913', command: 'ask_plate' };
    }
    if (step === 'ask_plate') {
      var skipP = /^(몰라|몰라요|모르겠어요|모르겠어|없어|없어요|패스|그냥|스킵|생략|잘\s*모르겠어요)$/.test(n);
      D.plate = skipP ? '' : cleanPlate(s);
      D.step = 'job';
      try { saveReg({ phone: D.phone, model: D.model, plate: D.plate }); } catch (eReg) {}
      startJob({ sym: D.sym, mode: 'guest', phone: D.phone, model: D.model, plate: D.plate });
      return { reply: '네, ' + (SYM_SAY[D.sym] || '출동') + '. 지금 계신 곳으로 3초 뒤 자동 접수할게요.', intent: 'dispatch913', command: 'job' };
    }
    return null;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     5. «레키야 관제 상황 열어줘» — 말로 전면(전체 화면)으로 즉시
     ══════════════════════════════════════════════════════════════════════════ */
  function isCtrlCmd(s) {
    if (!/(관제\s*상황|관제\s*화면|관제\s*상태|관제\s*창|관제\s*열어|관제\s*보여|관제\s*봐|실시간\s*관제|내\s*출동\s*상황|출동\s*상황\s*보여)/.test(s)) return false;
    if (/(전체\s*상황실|전국\s*관제|기사\s*관제|기사관제|상황실\s*열|상황실\s*보여)/.test(s)) return false;
    if (/(닫아|꺼|그만|숨겨)/.test(s) && !/(열어|보여|틀어|켜|띄)/.test(s)) return false;
    return true;
  }
  function currentCode() {
    try { var s = window.__rk67 && window.__rk67.state ? window.__rk67.state() : null; if (s && s.open && s.code) return String(s.code); } catch (e0) {}
    try { var l = window.__rk866 && window.__rk866.state ? window.__rk866.state().lastSubmit : null; if (l && l.ok && l.id) return String(l.id); } catch (e1) {}
    try { var p = window.__rk866Pip; if (p && p.on && p.code) return String(p.code); } catch (e2) {}
    try { var r = JSON.parse(localStorage.getItem('rk866_last_receipt_v1') || 'null'); if (r && r.ok && r.id) return String(r.id); } catch (e3) {}
    return '';
  }

  /* ══════════════════════════════════════════════════════════════════════════
     6. 간단 관제 화면 — 기사님이 오는 중인지 안 오는지(출동 상태)만 크게
     ══════════════════════════════════════════════════════════════════════════ */
  function ensureCtrl() {
    if (id('rk913Ctrl')) return;
    var d = document.createElement('div');
    d.id = 'rk913Ctrl';
    d.hidden = true;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', '관제 상황 — 기사님이 오는 중인지 한눈에');
    d.innerHTML =
      '<header class="rk913c-hd">'
      + '  <span class="rk913c-code" id="rk913Code">접수번호 —</span>'
      + '  <button type="button" class="rk913c-x" id="rk913CtrlX" aria-label="관제 닫기">✕</button>'
      + '</header>'
      + '<main class="rk913c-main">'
      + '  <div class="rk913c-ring" id="rk913Ring" aria-hidden="true"><span id="rk913RingIco">🚛</span></div>'
      + '  <div class="rk913c-state" id="rk913StatePill">출동 상태</div>'
      + '  <h1 class="rk913c-big" id="rk913Big">기사님을 찾고 있어요</h1>'
      + '  <p class="rk913c-sub" id="rk913Sub">아직 기사님이 안 오고 있어요 — 배정되면 바로 알려드릴게요.</p>'
      + '  <div class="rk913c-drv" id="rk913DrvBox" hidden>'
      + '     <b id="rk913DrvName">기사님</b><span id="rk913DrvVeh"></span>'
      + '     <a id="rk913DrvTel" href="tel:15994984">📞 기사님께 전화</a>'
      + '  </div>'
      + '</main>'
      + '<footer class="rk913c-ft">'
      + '  <a class="rk913c-tel" href="tel:' + TEL + '" aria-label="1599-4984 전화">📞 1599-4984</a>'
      + '  <button type="button" class="rk913c-close" id="rk913CloseBtn">닫기</button>'
      + '</footer>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk913CtrlX') || t.closest('#rk913CloseBtn')) { e.preventDefault(); e.stopPropagation(); closeCtrl(false); }
    });
  }
  function ctrlTxt(st, it) {
    var d = (it && it.driver) || {};
    if (st === 'ASSIGNED') return { big: '기사님이 오고 있어요', sub: ((d.name || '기사') + ' 기사님' + (d.vehicle ? ' · ' + d.vehicle : '')) + ' — 곧 도착해요', pill: '오는 중', ico: '🚛' };
    if (st === 'DONE') return { big: '출동이 끝났어요', sub: '출동이 완료됐어요. 이용해 주셔서 감사합니다.', pill: '완료', ico: '✅' };
    if (st === 'CANCEL') return { big: '접수가 취소됐어요', sub: '다시 필요하시면 접수해 주세요.', pill: '취소', ico: '✕' };
    if (st === 'NONE') return { big: '접수된 출동이 없어요', sub: '“내 차 고장났어”라고 말하면 바로 접수해 드려요.', pill: '없음', ico: '📡' };
    return { big: '기사님을 찾고 있어요', sub: '아직 기사님이 안 오고 있어요 — 배정되면 바로 알려드릴게요.', pill: '안 옴', ico: '🔎' };
  }
  function paintCtrl() {
    var root = id('rk913Ctrl'); if (!root) return;
    var st = S.ctrl.status || (S.ctrl.code ? 'NEW' : 'NONE');
    var it = S.ctrl.item || {};
    var x = ctrlTxt(st, it);
    root.setAttribute('data-status', st);
    var b = id('rk913Big'); if (b && b.textContent !== x.big) b.textContent = x.big;
    var sub = id('rk913Sub'); if (sub && sub.textContent !== x.sub) sub.textContent = x.sub;
    var pill = id('rk913StatePill'); if (pill) pill.textContent = x.pill + (S.ctrl.err ? ' · 재연결 중' : '');
    var ico = id('rk913RingIco'); if (ico) ico.textContent = x.ico;
    var ring = id('rk913Ring'); if (ring) ring.setAttribute('data-st', st);
    var codeEl = id('rk913Code'); if (codeEl) codeEl.textContent = '접수번호 #' + (S.ctrl.code || '—');
    var box = id('rk913DrvBox'); var d = it.driver || {};
    if (box) {
      if (st === 'ASSIGNED' && (d.name || d.phone)) {
        box.hidden = false;
        var nm = id('rk913DrvName'); if (nm) nm.textContent = (d.name || '기사') + ' 기사님';
        var vh = id('rk913DrvVeh'); if (vh) vh.textContent = d.vehicle || '';
        var tl = id('rk913DrvTel');
        if (tl) { if (d.phone) { tl.hidden = false; tl.setAttribute('href', 'tel:' + digits(d.phone)); tl.textContent = '📞 ' + d.phone; } else tl.hidden = true; }
      } else box.hidden = true;
    }
  }
  function pollCtrl(force) {
    if (!S.ctrl.open || !S.ctrl.code) return;
    if (S.ctrl.busy && !force) return;
    if (!force && now() - S.ctrl.at < 1900) return;
    S.ctrl.busy = true;
    fetch(API + '/api/dispatch/item?id=' + encodeURIComponent(S.ctrl.code), { cache: 'no-store' })
      .then(function (r) { return r.json().then(function (j) { return { s: r.status, j: j }; }); })
      .then(function (x) {
        S.ctrl.busy = false; S.ctrl.at = now();
        if (x.s === 200 && x.j && x.j.ok && x.j.item) {
          var it = x.j.item; S.ctrl.item = it; S.ctrl.err = false;
          var st = String(it.status || 'NEW').toUpperCase();
          if (st !== S.ctrl.status) {
            S.ctrl.status = st;
            try { window.__rk913CtrlLast = { code: S.ctrl.code, status: st, at: now(), driver: it.driver || null }; } catch (eL) {}
            if (st === 'ASSIGNED') speakK('기사님이 배정됐어요.');
            else if (st === 'DONE') speakK('출동이 완료됐어요.');
          }
        } else S.ctrl.err = true;
        paintCtrl();
      })['catch'](function () { S.ctrl.busy = false; S.ctrl.err = true; paintCtrl(); });
  }
  function speakK(msg) {
    try {
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) return;
      try { window.speechSynthesis.cancel(); } catch (e0) {}
      var u = new window.SpeechSynthesisUtterance(msg); u.lang = 'ko-KR'; u.rate = 1.02; u.pitch = 1.05;
      window.speechSynthesis.speak(u);
    } catch (e1) {}
  }
  function openCtrl(code) {
    ensureCtrl();
    var c = String(code || '');
    S.ctrl.open = true; S.ctrl.code = c; S.ctrl.status = ''; S.ctrl.item = null; S.ctrl.at = 0; S.ctrl.err = false;
    var d = id('rk913Ctrl'); if (d) d.hidden = false;
    try { document.documentElement.setAttribute('data-rk913-ctrl', '1'); } catch (e0) {}
    paintCtrl();
    try { if (window.rkHistPushFn) window.rkHistPushFn('v913ctrl', function () { closeCtrl(true); }); } catch (e1) {}
    if (S.ctrl.timer) clearInterval(S.ctrl.timer);
    S.ctrl.timer = setInterval(function () { pollCtrl(false); }, 2000);
    setTimeout(function () { pollCtrl(true); }, 60);
    try { window.__rk913Ctrl = { open: true, code: c, at: now() }; } catch (e2) {}
    return true;
  }
  function closeCtrl(silent) {
    if (!S.ctrl.open) return false;
    S.ctrl.open = false;
    if (S.ctrl.timer) { clearInterval(S.ctrl.timer); S.ctrl.timer = 0; }
    var d = id('rk913Ctrl'); if (d) d.hidden = true;
    try { document.documentElement.removeAttribute('data-rk913-ctrl'); } catch (e0) {}
    if (!silent) { try { if (window.rkHistWithdraw) window.rkHistWithdraw('v913ctrl'); } catch (e1) {} }
    try { window.__rk913Ctrl = { open: false, code: S.ctrl.code, at: now() }; } catch (e2) {}
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     6-b. ⑱ «KBS TV 틀어줘» · «YTN TV 틀어줘» — 그 채널 생방송을 화면 가득 전체 화면으로 바로 재생
          · 위엔 채널명만 작게 · 밑엔 레키 구술 하나(누르면 말로 채널 변경 · «꺼줘» 하면 닫힘) · 뒤로가기 1번 = 대화방 복귀
     ══════════════════════════════════════════════════════════════════════════ */
  var TV_CH = {
    kbs: { label: 'KBS TV', name: 'KBS News', ch: 'UCcQTRi69dsVYHN3exePtZ1A', q: 'KBS NEWS 24 실시간 뉴스 라이브' },
    ytn: { label: 'YTN TV', name: 'YTN', ch: 'UChlgI3UHCOnwUGzWzbJ3H5w', q: 'YTN 24시간 뉴스 실시간 라이브' },
    ytv: { label: '연합뉴스TV', name: '연합뉴스TV', ch: 'UCTHCOPwqNfZ0uiKOvFyhGwg', q: '연합뉴스TV 실시간 뉴스 라이브' }
  };
  var TV_ORDER = ['kbs', 'ytn', 'ytv'];
  S.tv = { open: false, ch: '', label: '', embed: '', src: '', vid: '' };
  function tvKeyOf(s) {
    if (/kbs/i.test(s)) return 'kbs';
    if (/ytn/i.test(s)) return 'ytn';
    if (/(연합\s*뉴스|연합뉴스|연합\s*티비|연합뉴스\s*tv|연합뉴스\s*티비)/.test(s)) return 'ytv';
    return '';
  }
  function matchTv(s) {
    if (!s || s.length > 50) return null;
    if (/(유튜브|유투브|youtube)/i.test(s)) return null;
    var k = tvKeyOf(s);
    if (!k) return null;
    if (/(\uB2EB\uC544|\uAFBC|\uADF8\uB9CC|\uC911\uB2E8|\uC815\uC9C0|\uC228\uACA8)/.test(s) && !/(\uD2C0\uC5B4|\uCF1C|\uBCF4\uC5EC|\uC7AC\uC0DD|\uC5F4\uC5B4)/.test(s)) return null;
    if (!/(tv|\uD2F0\uBE44|\uB274\uC2A4|\uC2E4\uC2DC\uAC04|\uB77C\uC774\uBE0C)/i.test(s) && !/(\uD2C0\uC5B4|\uCF1C|\uBCF4\uC5EC|\uC7AC\uC0DD|\uC5F4\uC5B4)/.test(s)) return null;
    if (!/(\uD2C0\uC5B4|\uCF1C|\uBCF4\uC5EC|\uC7AC\uC0DD|\uC5F4\uC5B4|\uBD10|\uD2B8\uAE30|\uCF1C\s*\uC918)/.test(s) && !/\uC2E4\uC2DC\uAC04/.test(s)) return null;
    return { ch: k };
  }
  function ensureTv() {
    if (id('rk913Tv')) return;
    var d = document.createElement('div');
    d.id = 'rk913Tv'; d.hidden = true; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', 'TV 생방송 전체화면 — 채널명 · 레키 구술(말로 채널 변경·꺼줘)');
    d.innerHTML = '<div class="rk913tv-top"><span id="rk913TvCh">KBS TV</span></div>'
      + '<div class="rk913tv-stage" id="rk913TvStage"></div>'
      + '<div class="rk913tv-orbwrap"><button type="button" id="rk913TvOrb" class="rk913tv-orb" aria-label="레키 — 눌러서 말로 채널 바꾸기, 꺼줘라고 말하면 꺼져요"><img src="assets/rekki-avatars/r01_official_blue.webp" alt="" draggable="false"></button></div>';
    document.body.appendChild(d);
    d.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('#rk913TvOrb')) { e.preventDefault(); e.stopPropagation(); tvOrbTap(); }
    });
  }
  function tvOrbTap() {
    try { window.__rk913OrbTap = { at: now() }; } catch (e0) {}
    try { if (window.__talk && typeof window.__talk.startRec === 'function') window.__talk.startRec(); } catch (e1) {}
  }
  function tvEmbedUrlFor(chKey, vid) {
    if (vid) return 'https://www.youtube.com/embed/' + encodeURIComponent(vid) + '?autoplay=1&playsinline=1&rel=0';
    var c = TV_CH[chKey]; if (!c) return '';
    return 'https://www.youtube.com/embed/live_stream?channel=' + encodeURIComponent(c.ch) + '&autoplay=1&playsinline=1&rel=0';
  }
  /* v913 — iframe 을 «src 바꿔치기» 하지 않고 매번 새 element 로 갈아끼운다.
     iframe navigations 이 브라우저 세션 히스토리에 공유 겹을 쌓아 «뒤로가기 1번» 을 먹어 버리는 것 방지 */
  function tvMountFrame(embed) {
    var stage = id('rk913TvStage'); if (!stage) return;
    try { stage.innerHTML = ''; } catch (e0) {}
    if (!embed) return;
    var fr = document.createElement('iframe');
    fr.id = 'rk913TvFrame'; fr.title = 'TV 생방송';
    fr.setAttribute('allow', 'autoplay; encrypted-media; picture-in-picture; fullscreen'); fr.setAttribute('allowfullscreen', '');
    fr.setAttribute('frameborder', '0'); fr.setAttribute('data-src', embed);
    fr.src = embed;
    stage.appendChild(fr);
  }
  function paintTv(reload) {
    var root = id('rk913Tv'); if (!root) return;
    var c = TV_CH[S.tv.ch] || {};
    var chEl = id('rk913TvCh'); if (chEl) chEl.textContent = S.tv.label || c.label || 'TV';
    root.setAttribute('data-ch', S.tv.ch || '');
    if (reload) tvMountFrame(S.tv.embed || '');
    try { window.__rk913TvState = { open: S.tv.open, ch: S.tv.ch, label: S.tv.label, embed: S.tv.embed, src: S.tv.src, vid: S.tv.vid, at: now() }; } catch (e2) {}
  }
  function tvLoad(chKey) {
    var c = TV_CH[chKey]; if (!c) return;
    S.tv.ch = chKey; S.tv.label = c.label; S.tv.embed = ''; S.tv.src = ''; S.tv.vid = '';
    paintTv(false);
    fetch(API + '/api/yt-search?q=' + encodeURIComponent(c.q) + '&n=6', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        if (S.tv.ch !== chKey) return;
        var items = (j && j.ok && Array.isArray(j.items)) ? j.items : [];
        var pick = null;
        for (var i = 0; i < items.length; i++) { var it = items[i]; if (it && it.id && it.embed !== false && String(it.id).indexOf('live:') !== 0) { pick = it; break; } }
        if (pick) { S.tv.vid = String(pick.id); S.tv.embed = tvEmbedUrlFor(chKey, S.tv.vid); S.tv.src = 'search'; }
        else { S.tv.embed = tvEmbedUrlFor(chKey, ''); S.tv.src = 'channel'; }
        paintTv(true);
      })['catch'](function () {
        if (S.tv.ch !== chKey) return;
        S.tv.embed = tvEmbedUrlFor(chKey, ''); S.tv.src = 'channel'; paintTv(true);
      });
  }
  function openTv(chKey) {
    ensureTv();
    S.tv.open = true;
    var d = id('rk913Tv'); if (d) d.hidden = false;
    try { document.documentElement.setAttribute('data-rk913-tv', '1'); } catch (e0) {}
    try { if (window.rkHistPushFn) window.rkHistPushFn('v913tv', function () { closeTv(true); }); } catch (e1) {}
    tvLoad(chKey);
    try { window.__rk913Tv = { open: true, ch: chKey, at: now() }; } catch (e2) {}
  }
  function closeTv(silent) {
    if (!S.tv.open) return false;
    S.tv.open = false;
    var d = id('rk913Tv'); if (d) d.hidden = true;
    try { document.documentElement.removeAttribute('data-rk913-tv'); } catch (e0) {}
    var stage = id('rk913TvStage'); if (stage) { try { stage.innerHTML = ''; } catch (e1) {} }
    S.tv.embed = '';
    if (!silent) { try { if (window.rkHistWithdraw) window.rkHistWithdraw('v913tv'); } catch (e2) {} }
    try { window.__rk913Tv = { open: false, ch: S.tv.ch, at: now() }; } catch (e3) {}
    return true;
  }
  function tvAnswer(s) {
    var n = normAns(s);
    var closeN = /^(그만|그만해|꺼|꺼줘|꺼줘요|꺼라|닫아|닫아줘|닫어|중지|정지|중단|종료|티비꺼|티비꺼줘|tv꺼|tv꺼줘)$/.test(n);
    var closeS = /(꺼\s*줘|꺼\s*라|꺼$|닫아|종료|그만)/.test(s) && !/(틀어|켜|보여|재생|열어)/.test(s);
    if (closeN || closeS) {
      closeTv(false);
      return { reply: '네, TV를 꺼드릴게요.', intent: 'disp913tv', command: 'tv-close' };
    }
    var k = tvKeyOf(s);
    if (k) { tvLoad(k); return { reply: '네! ' + (TV_CH[k].label) + '로 바꿨어요.', intent: 'disp913tv', command: 'tv-ch' }; }
    if (/(채널\s*바꿔|다음\s*채널|채널\s*변경|다른\s*채널)/.test(s)) {
      var i = TV_ORDER.indexOf(S.tv.ch); var nk = TV_ORDER[(i + 1) % TV_ORDER.length]; tvLoad(nk);
      return { reply: '네! ' + TV_CH[nk].label + '로 바꿨어요.', intent: 'disp913tv', command: 'tv-next' };
    }
    return null;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     7. handleUserText 훅 — talk-mode.js 가 부른다
     ══════════════════════════════════════════════════════════════════════════ */
  function tryHandle(text, opts) {
    try {
      var s = clean(text);
      if (!s) return null;
      /* ⓪ TV 생방송 전체화면이 열려 있으면 «꺼줘»·채널 변경을 먼저 받는다 */
      if (S.tv.open) {
        var tvr = tvAnswer(s);
        if (tvr) { S.lastReply = tvr.reply; S.lastAct = tvr.command || ''; return tvr; }
      }
      /* ⓪-b «KBS TV 틀어줘» · «YTN TV 틀어줘» → 그 채널 생방송 전체 화면 */
      if (!D) {
        var tvm = matchTv(s);
        if (tvm) {
          openTv(tvm.ch);
          var trep = '네! ' + TV_CH[tvm.ch].label + ' 생방송을 화면 가득 틀어드릴게요.';
          S.lastReply = trep; S.lastAct = 'tv-open';
          return { reply: trep, intent: 'disp913tv', command: 'tv-open' };
        }
      }
      /* ① 진행 중인 문답이 있으면 답변부터 */
      if (D) {
        var dres = handleDialog(s, opts);
        if (dres) { S.lastReply = dres.reply; S.lastAct = dres.command || ''; return dres; }
      }
      /* ② «레키야 관제 상황 열어줘» */
      if (isCtrlCmd(s)) {
        var code = currentCode();
        openCtrl(code);
        var rep = code ? '네! 관제 상황 열어드릴게요.' : '아직 접수된 출동이 없어요. 관제 화면을 열었어요.';
        S.lastReply = rep; S.lastAct = 'ctrl-open';
        return { reply: rep, intent: 'dispatch913', command: 'ctrl-open' };
      }
      /* ③ 처음 시작 — «내 차 고장났어» 등 */
      var m = matchStart(s);
      if (m) {
        D = { step: '', sym: '', symLabel: '', mode: '', phone: '', model: '', plate: '', place: '', tries: 0, at: now() };
        var res;
        if (m.sym === '정비') {
          /* v943b (345 P1#6 · 316번) — 고객 고장 접수: 4항목 글자 카드(현재 위치 · 차량 번호(필수) · 연락처(필수) · 고장/이상 유무)
             + 문장 안의 위치(«안산 부곡동») 유지 + 다음 수순 논스톱 */
          D.sym = '정비'; D.symLabel = SYM_LB['정비']; D.place = m.place || ''; D.step = 'ask_confirm';
          res = { reply: card316Reply(s, m), intent: 'dispatch913', command: 'ask_confirm', card: 'rk316' };
        } else if (m.sym) res = startConfirm(m.sym);
        else { D.step = 'ask_sym'; res = { reply: askSymFor(s), intent: 'dispatch913', command: 'ask_sym' }; }
        S.lastReply = res.reply; S.lastAct = res.command || '';
        try { window.__rk913Start = { text: s, sym: m.sym || '', vague: !!m.vague, place: m.place || '', card: (m.sym === '정비') ? 'rk316' : '', at: now() }; } catch (e0) {}
        return res;
      }
      return null;
    } catch (eT) { try { S.err = String(eT); } catch (e1) {} return null; }
  }

  /* ══════════════════════════════════════════════════════════════════════════
     8. 주기 틱 — 접수 완료 감지 → 간단 관제 · 관제 상태 조회
     ══════════════════════════════════════════════════════════════════════════ */
  function tick() {
    S.ticks++;
    try {
      if (D && D.step !== 'job' && now() - D.at > 120000) D = null;
      if (J) {
        try { var s67 = window.__rk67 && window.__rk67.state ? window.__rk67.state() : null; if (s67 && s67.open && J.stages[J.stages.length - 1] !== s67.stage) J.stages.push(s67.stage); } catch (e67) {}
        var v9 = null; try { v9 = window.__rk903v && window.__rk903v.state ? window.__rk903v.state() : null; } catch (e0) {}
        var ls = null; try { ls = window.__rk866 && window.__rk866.state ? window.__rk866.state().lastSubmit : null; } catch (e1) {}
        if (!J.submitted && ls && ls.ok && ls.id && ls.at >= J.at) {
          J.submitted = true; J.code = String(ls.id); J.subAt = now(); J.state = 'submitted';
          try { window.__rk913LastOk = { code: J.code, at: now() }; } catch (e2) {}
        }
        if (J.submitted && !J.done) {
          var ready = (!!(v9 && v9.phase === 'control')) || (now() - (J.subAt || now()) > 2600);
          if (ready) finishJob(J);
        }
        if (!J.submitted && now() - J.at > 60000) { J.done = true; J.state = 'timeout'; J = null; }
      }
      if (S.ctrl.open) pollCtrl(false);
    } catch (e) {}
  }
  function init() {
    try { ensureCtrl(); } catch (e0) {}
    /* 뒤로가기 보강 — 다른 겹(rkStack)과 히스토리가 어긎나도 뒤로가기 1번이면 우리 화면은 반드시 닫힌다 */
    try {
      window.addEventListener('popstate', function () {
        try {
          if (now() < (S.ignorePopUntil || 0)) return;
          if (S.ctrl.open) {
            var st = window.__talk && window.__talk.rkStack;
            if (st) for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === 'x:v913ctrl') st.splice(i, 1);
            closeCtrl(true);
          }
          if (S.tv.open) {
            var st2 = window.__talk && window.__talk.rkStack;
            if (st2) for (var j = st2.length - 1; j >= 0; j--) if (st2[j] && st2[j].key === 'x:v913tv') st2.splice(j, 1);
            closeTv(true);
          }
        } catch (eP) {}
      });
    } catch (e1) {}
    try { tick(); } catch (e2) {}
    try { setInterval(tick, 150); } catch (e3) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.__rk913 = {
    version: V,
    tryHandle: tryHandle,
    match: matchStart,
    /* v913 — rk-v816l 말풍선 감시(옛 «말로 제어»)가 같은 말에 또 열지 않게 양보 표시 */
    ownsText: function (s) {
      try { s = clean(s); return !!(matchTv(s) || isCtrlCmd(s) || matchStart(s)); } catch (e) { return false; }
    },
    parseSym: parseSymStrict,
    parsePhone: parsePhone,
    fmtTel: fmtTel,
    profile: readProfile,
    hasReg: hasReg,
    openControl: function (code) { return openCtrl(code || currentCode()); },
    closeControl: function () { return closeCtrl(false); },
    reset: function () { D = null; try { if (window.__rk903v && window.__rk903v.cancel) window.__rk903v.cancel(); } catch (e0) {} closeTv(false); closeCtrl(false); },
    openTv: function (k) { openTv(k || 'kbs'); },
    closeTv: function () { return closeTv(false); },
    state: function () {
      return {
        version: V, ticks: S.ticks, err: S.err || '',
        dialog: D ? { step: D.step, sym: D.sym, symLabel: D.symLabel, mode: D.mode, phone: D.phone, model: D.model, plate: D.plate, place: D.place || '', tries: D.tries || 0, at: D.at } : null,
        job: J ? { seq: J.seq, sym: J.sym, label: J.label, mode: J.mode, phone: J.phone, model: J.model, plate: J.plate, at: J.at, code: J.code, submitted: J.submitted, done: J.done, state: J.state, stages: J.stages.slice() } : null,
        jobs: S.jobs.map(function (j) { return { seq: j.seq, sym: j.sym, mode: j.mode, phone: j.phone, model: j.model, plate: j.plate, code: j.code, state: j.state, submitted: j.submitted, done: j.done, stages: j.stages.slice(), at: j.at }; }),
        lastReply: S.lastReply, lastAct: S.lastAct,
        ctrl: { open: S.ctrl.open, code: S.ctrl.code, status: S.ctrl.status, item: S.ctrl.item, err: S.ctrl.err, at: S.ctrl.at },
        tv: { open: S.tv.open, ch: S.tv.ch, label: S.tv.label, embed: S.tv.embed, src: S.tv.src, vid: S.tv.vid },
        reg: readProfile()
      };
    }
  };
})();
