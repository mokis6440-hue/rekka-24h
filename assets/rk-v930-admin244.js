/*! rk-v930-admin244.js — v930 (244번) 똑똑이 업무 → 레키 «🔐 관리자 실행» 이식 (로컬 전용 · 배포 전)
   ──────────────────────────────────────────────────────────────────────────────
   목인수 님 지시(#247831 “네가 하는일 다 붙여놓고 승인은 내가 할테니까” · #248270 “레키도 네가 하는거 알게해”):
     · 조회·초안·분석·자체검사·문서작성은 레키가 먼저 준비(승인 없이 바로 실행)
     · 결제·외부 발송(메일·문자·ERP)·영구 삭제·실서버 배포만 사장님 «ㅇ» 승인 후에만 실행
       → 승인 전에는 서버로 실행 요청을 보내지 않는다. 승인하면 요청에 승인 기록(시각·id)이 붙는다.
     · «초안만 먼저 받기» — 실행하지 않고 초안만 미리 받아 볼 수 있다(카드 유지)
     · 업무 지식 동기화 — 합의한 업무 규칙·보안 경계(라이드 API 원본 키 비공개 등)·진행 현황을
       레키 지식 묶음으로 묶고, 원본 키·계좌·회원 사생활은 자동 제외([제외:…])한다.
       (정적 파일 assets/rk-v930-admin244-kb.json 와 같은 내용 · 관리자 요청에 kb 로 첨부)
     · 3단계 자체 수리 제안 — “ㅇ 승인”이면 작업 대기열에 기록, “보류”면 기록 안 함
     · 관리자 실행 머리줄 아래 244 바(① AI·OCR / ② 초안·승인 ㅇ / ③ 자체수리 / 지식) + 전면 시트(뒤로 LIFO)
   검증 API: window.__rk244Admin244 = { ver, classify, gate, sanitize, bundle, kbSummary, syncKB,
             kbForRequest, openSheet, closeSheet, state, audit, decisions, KB, REPAIRS }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk244Admin244 && window.__rk244Admin244.ver === '930') return;

  var VER = '930';
  var KEY_SHEET = 'rk244sheet';
  var LS_AUDIT = 'rk244_244_audit_v1';
  var LS_KB = 'rk244_244_kb_sync_v1';
  var LS_REPAIR = 'rk244_244_repair_v1';

  var S = {
    barMade: 0, opens: 0, sheetOpen: false, tab: '1', cards: 0, pending: 0, approvals: 0, cancels: 0, drafts: 0, blocked: 0, auto: 0,
    kbSyncAt: 0, kbDigest: '', kbMasked: 0, kbSynced: 0, errors: [], lastAskAt: 0
  };
  var CARDS = {};   /* cardId → { text, cats, el, state, att:false } */
  var APPR = {};    /* 승인한 요청 텍스트 → { id, at } (↻ 다시 보내기 재승인용) */
  var root = null;

  /* ── 0. 작은 도구 ─────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function now() { return Date.now(); }
  function logErr(tag, e) { try { S.errors.push(String(tag) + ':' + String((e && e.message) || e).slice(0, 90)); if (S.errors.length > 8) S.errors.shift(); } catch (e0) {} }
  function pulse(ms) { try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(ms || 8); } catch (e0) {} }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function hms(ts) { try { var d = new Date(ts || now()); return two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds()); } catch (e) { return ''; } }
  function mdhms(ts) { try { var d = new Date(ts || now()); return two(d.getMonth() + 1) + '-' + two(d.getDate()) + ' ' + hms(ts); } catch (e) { return ''; } }
  function loadJSON(k, d) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; } }
  function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function toast(msg) {
    try { if (typeof window.setToast === 'function') { window.setToast(msg); return; } } catch (e0) {}
    var rt = root || id('rk99Root'); if (!rt) return;
    var el = q('#rk244Toast', rt);
    if (!el) { el = document.createElement('div'); el.id = 'rk244Toast'; rt.appendChild(el); }
    el.textContent = msg; el.classList.remove('rk244-hidden');
    clearTimeout(el._t); el._t = setTimeout(function () { el.classList.add('rk244-hidden'); }, 2600);
  }

  /* ── 1. LIFO 스택 (talk-mode rkStack 공용 · 관리자 실행과 같은 방식) ─────── */
  function stkArr() { try { var s = window.__talk && window.__talk.rkStack; return (s && s.push) ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = stkArr(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkPush(key, closeFn) {
    var st = stkArr(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    return true;
  }
  function stkRemove(key) {
    var st = stkArr(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    if (wasTop) { try { history.back(); } catch (e0) {} }
    return true;
  }
  function stkDropQuiet(key) {
    var st = stkArr(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    st.splice(i, 1); return true;
  }

  /* ── 2. 레키 업무 지식 묶음 (합의 규칙 · 보안 경계 · 진행 현황) ──────────── */
  /* 원본 키·계좌·회원 사생활은 여기에 적지 않는다. 넣으려는 값은 sanitize()가 [제외:…]로 가린다. */
  var KB = {
    "ver": "v930-244",
    "title": "레키 업무 지식 묶음 — 똑똑이 업무 이식(244)",
    "scope": "관리자 실행 · 작업관리실 공용 기준 · 회원 사생활 제외",
    "approvalPolicy": {
      "auto": ["조회", "초안", "분석", "자체검사", "문서작성"],
      "needs": [
        {"key": "pay", "label": "결제·송금"},
        {"key": "send", "label": "외부 발송(메일·문자·ERP)"},
        {"key": "del", "label": "영구 삭제"},
        {"key": "deploy", "label": "실서버 배포"}
      ],
      "rule": "조회·초안·분석·자체검사·문서작성은 레키가 먼저 다 준비하고, 결제·외부 발송(메일·문자·ERP)·영구 삭제·실서버 배포만 사장님 “ㅇ” 승인 후 실행한다."
    },
    "publicFees": {
      "title": "출장정비·출장빵구 잠정 요금표 (공개 안내용 · 새 금액 주시 시 즉시 교체)",
      "items": [
        {"key": "call", "label": "출장기본", "value": "15만~20만 원"},
        {"key": "puncture", "label": "펑크", "value": "5만~10만 원"},
        {"key": "rescue", "label": "응급", "value": "10만~15만 원"},
        {"key": "surcharge", "label": "할증(야간·공휴일·악천후)", "value": "+20~50%"}
      ],
      "note": "공개 안내용 범위이며 회원 내부 정산 단가는 절대 비공개."
    },
    "workRules": [
      "보고는 쉬운 한글만으로, 끝난 일을 먼저 확인하고 숫자는 정확하게 말한다.",
      "지시한 순서(FIFO)대로 하나씩 끝까지 마무리하고, 미리보기 승인 전에는 배포·제출하지 않는다.",
      "조회·초안·분석·자체검사·문서작성은 레키가 먼저 준비하고, 결제·외부 발송(메일·문자·ERP)·영구 삭제·실서버 배포는 사장님 “ㅇ” 승인 뒤에만 실행한다.",
      "금액은 원화로만 적고, 유료 결제·가입·자동결제는 “ㅇ” 승인 전에는 하지 않는다.",
      "만든 뒤에는 실클릭으로 412×915·360×700·1280×720 세 규격을 확인하고, 통과한 것만 완료라고 보고한다.",
      "화면은 깔끔·단순·풀화면(100dvh)·밝은 톤·큰 글씨·원터치·잘림 0을 지킨다. (영구 디자인 헌법)",
      "기존 기능을 빠짐없이 유지하고 건드린 부분만 고친다. 뒤로가기는 매번 LIFO.",
      "자체검사·검수 결과는 채팅 보고와 관리자방 메시지함에 함께 남긴다.",
      "외부 AI의 기능은 쓰되 우리 자료·회원 연락처·계좌·내부 단가는 한 글자도 넘기지 않는다.",
      "유료 AI가 소진되면 무료 순번(Groq → Cloudflare Workers AI → OpenRouter 무료)으로 자동 폴백한다.",
      "외부 AI·홍보·외부 안내에는 완전히 숨기지 말고 20% 맛보기(기본 소개·대표 서비스·일반 안내·https://rekka24h.kr/rekka-24h/talk.html 유입 링크)만 노출해 고객을 우리 사이트로 유도한다."
    ],
    "security": [
      "라이드 ERP 주소는 https://dev.ridewithu.com 이며 공식 API 키는 아직 없다 — 규격·키를 받으면 그때 연결한다.",
      "우리 원본 API 키·내부 단가·회원 계좌·연락처는 절대 넘기지 않는다. 라이드가 요청하면 내부 정보를 뺀 전용 제한 키만 따로 발급한다.",
      "회원 개별 사생활(메일·일정·개인 대화·파일)은 앱 관리자(사장님 본인 포함)도 접근하지 않는다. (246번)",
      "관리자 비밀번호·PIN·인증번호는 화면과 지식 묶음에 적지 않는다.",
      "무료 등급·중국 서버 AI에는 민감 정보를 보내지 않는다.",
      "외부로 나가는 발송·제출·결제·삭제·배포는 “ㅇ” 승인 기록(시각·내용)을 남긴다.",
      "20% 맛보기의 나머지 80%(내부 단가·계약·회원 연락처·계좌·API 원본 키·고객 사생활·상세 운영 노하우)는 절대 노출하지 않는다."
    ],
    "progress": [
      "1단계 완료(v928 LIVE): 관리자 실행이 실 /api/chat 과 CLOVA OCR 에 직결, 가짜 답변 0건.",
      "245 작업관리실: v929 로컬(레키 + 방장단 단체방) — 배포 승인 전.",
      "244 업무 이식: v930 로컬 이 화면 — “ㅇ” 승인 게이트·업무 지식 동기화·자체 수리 제안 — 배포 승인 전.",
      "246 고객 기본 지침·사생활 격리 / 250 고객 상담 음성 DB: v930 로컬 제작 중.",
      "247 손발 서버 3종(원격 브라우저·AI 대리 전화·회원별 암호화 금고) 설계서와 원화 비용표 완성 — 가입·결제 0건.",
      "상담 전화 분리 예정: 렉카연대 1599-4984 · 레키 AI 비서 전용 1599-4906(세종텔레콤)."
    ],
    "excluded": ["원본 API 키·토큰", "계좌번호·카드번호", "회원 휴대폰·사생활", "비밀번호·인증번호"]
  };

  /* 3단계 자체 수리 제안 — v927 풀 자체검사 · v929 작업관리실의 남은 항목에서 뽑음 */
  var REPAIRS = [
    { id: 'r1', title: '음성방 장식 버튼 3개 정리', why: '눌러도 반응 없는 버튼 3개를 실제 문구·동작에 연결', from: 'v927 풀 자체검사 · v929 남은 항목' },
    { id: 'r2', title: '현장 4컷 · 통합 제작소 실연결', why: '기본값이 모의(mock) — 실제 AI 판독·미리보기로 교체', from: 'v927 풀 자체검사 · v929 남은 항목' },
    { id: 'r3', title: 'CCTV 모의 녹화 → 실제 저장 연결', why: '녹화 버튼이 모의 저장 — 자체 보관함 실저장으로 연결', from: 'v927 풀 자체검사 · v929 남은 항목' }
  ];

  /* ── 3. 민감 정보 자동 제외(sanitize) ───────────────────────────────────── */
  var SENS = [
    { tag: 'API 키', re: /\bsk-[A-Za-z0-9_-]{8,}\b/g },
    { tag: 'API 키', re: /\bAIza[0-9A-Za-z_-]{10,}\b/g },
    { tag: 'API 키', re: /\bgh[pousr]_[A-Za-z0-9]{10,}\b/g },
    { tag: '토큰', re: /\bBearer\s+[A-Za-z0-9._-]{8,}/g },
    { tag: '주민번호', re: /\b\d{6}-[1-4]\d{6}\b/g },
    { tag: '휴대폰', re: /\b01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}\b/g },
    { tag: '계좌', re: /\b\d{2,6}-\d{2,6}-\d{4,8}\b/g }
  ];
  function sanitize(input) {
    var s = String(input == null ? '' : input), masked = 0, tags = {};
    for (var i = 0; i < SENS.length; i++) {
      (function (rule) {
        s = s.replace(rule.re, function () { masked++; tags[rule.tag] = (tags[rule.tag] || 0) + 1; return '[제외:' + rule.tag + ']'; });
      })(SENS[i]);
    }
    return { text: s, masked: masked, tags: tags };
  }
  function sanitizeDeep(o, acc) {
    if (typeof o === 'string') { var r = sanitize(o); acc.masked += r.masked; for (var k in r.tags) acc.tags[k] = (acc.tags[k] || 0) + r.tags[k]; return r.text; }
    if (Array.isArray(o)) { var a = []; for (var i = 0; i < o.length; i++) a.push(sanitizeDeep(o[i], acc)); return a; }
    if (o && typeof o === 'object') { var out = {}; for (var key in o) if (Object.prototype.hasOwnProperty.call(o, key)) out[key] = sanitizeDeep(o[key], acc); return out; }
    return o;
  }
  function fnv(str) {
    var h = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h + (h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24)) >>> 0; }
    return ('0000000' + h.toString(16)).slice(-8);
  }
  function buildBundle() {
    var acc = { masked: 0, tags: {} };
    var b = sanitizeDeep(KB, acc);
    b.excluded = KB.excluded.slice();
    return { bundle: b, masked: acc.masked, tags: acc.tags };
  }
  function kbCounts() {
    return {
      work: KB.workRules.length, sec: KB.security.length, prog: KB.progress.length, fees: KB.publicFees.items.length,
      needs: KB.approvalPolicy.needs.length, auto: KB.approvalPolicy.auto.length, excluded: KB.excluded.length,
      total: KB.workRules.length + KB.security.length + KB.progress.length
    };
  }
  function syncKB(silent) {
    var built = buildBundle();
    var digest = fnv(JSON.stringify(built.bundle));
    S.kbDigest = digest; S.kbMasked = built.masked; S.kbSyncAt = now(); S.kbSynced++;
    saveJSON(LS_KB, { at: S.kbSyncAt, digest: digest, masked: built.masked, counts: kbCounts(), ver: KB.ver });
    var c = kbCounts();
    if (!silent) toast('레키 지식 묶음 동기화 완료 · 규칙 ' + c.work + ' · 보안 ' + c.sec + ' · 진행 ' + c.prog + ' · 민감 원문 ' + built.masked + '건');
    paintBar();
    if (S.sheetOpen && S.tab === '4') paintSheet();
    return kbSummary();
  }
  function kbSummary() {
    var built = buildBundle(); var c = kbCounts();
    return {
      ver: KB.ver, digest: S.kbDigest, at: S.kbSyncAt, masked: built.masked, tags: built.tags, synced: S.kbSynced,
      work: c.work, sec: c.sec, prog: c.prog, fees: c.fees, total: c.total, excluded: c.excluded,
      file: 'assets/rk-v930-admin244-kb.json'
    };
  }
  function kbNote() {
    return '레키 업무 지식 ' + KB.ver + ': 승인 경계 — 결제·외부 발송(메일/문자/ERP)·영구 삭제·실서버 배포는 사장님 “ㅇ” 승인 후에만 실행. 조회·초안·분석·자체검사·문서작성은 먼저 준비. '
      + '출장정비·출장빵구 잠정 공개요금: 출장기본 15만~20만 원 · 펑크 5만~10만 원 · 응급 10만~15만 원 · 할증(야간·공휴일·악천후) +20~50%(회원 내부 정산 단가는 비공개). 홍보·외부 안내는 20% 맛보기(기본 소개·대표 서비스·일반 안내·https://rekka24h.kr/rekka-24h/talk.html 유입 링크)만 노출하고 나머지 80%(내부 단가·계약·회원 연락처·계좌·API 원본 키·고객 사생활·상세 운영 노하우)는 절대 노출 금지. 보안 — 라이드 API 원본 키·내부 단가·회원 계좌·연락처는 비공개(요청 시 제한 키만), 회원 사생활 접근 금지, 관리자 PIN 미기재. 금액 원화만. 보고는 쉬운 한글·끝난 일 먼저·숫자 정확.';
  }
  function kbForRequest() {
    if (!S.kbDigest) syncKB(true);
    return { ver: KB.ver, v: KB.ver, digest: S.kbDigest, masked: S.kbMasked, needs: KB.approvalPolicy.needs.map(function (x) { return x.label; }), note: kbNote() };
  }

  /* ── 4. 실행 이력(감사 기록) ─────────────────────────────────────────────── */
  function audit() { var a = loadJSON(LS_AUDIT, []); return Array.isArray(a) ? a : []; }
  function rec(kind, cats, text, cardId) {
    try {
      var a = audit();
      a.push({ kind: kind, cats: (cats || []).map(function (c) { return c.key; }), text: String(text || '').slice(0, 160), at: now(), card: cardId || '' });
      if (a.length > 60) a = a.slice(a.length - 60);
      saveJSON(LS_AUDIT, a);
    } catch (e) {}
  }
  function auditCounts() {
    var a = audit(), c = { auto: 0, approve: 0, cancel: 0, draft: 0, 'repair-approve': 0, 'repair-hold': 0 };
    a.forEach(function (r) { if (c[r.kind] != null) c[r.kind]++; });
    return c;
  }
  var KIND_LABEL = { auto: '바로 실행', approve: 'ㅇ 승인 실행', cancel: '취소', draft: '초안만', 'repair-approve': '수리 승인', 'repair-hold': '수리 보류' };
  function auditListHtml() {
    var a = audit().slice(-6).reverse();
    if (!a.length) return '<p class="rk244-note">아직 실행 기록이 없습니다.</p>';
    var h = '<ul class="rk244-list">';
    a.forEach(function (r) {
      h += '<li><b>' + esc(KIND_LABEL[r.kind] || r.kind) + '</b> · ' + esc(hms(r.at)) + ' — ' + esc(String(r.text || '').slice(0, 70)) + '</li>';
    });
    return h + '</ul>';
  }

  /* ── 5. “ㅇ” 승인 판정 — 결제·외부 발송·영구 삭제·실서버 배포만 ─────────── */
  var RX_PAY = /(결제|송금|이체|충전|구매|주문|환불|입금|출금)(\s|[0-9,억만천원]){0,10}(해|해줘|해라|하자|할게|부탁|진행)|(카드로|현금으로)\s*결제/;
  var RX_SEND = /((메일|이메일|문자|카톡|SMS|sms|쪽지|ERP|라이드|자료|파일|문서|견적서|청구서|동의서|회신|답장)[^.!?\n]{0,16}(보내|발송|전송|제출|등록|올려|회신|답장|전달|공유|게시|업로드))|((보내|발송|전송|제출|회신|답장|전달)[^.!?\n]{0,6}(줘|주세요|해라|하자|할게))|(보내줘|보내라|발송해|전송해|제출해|등록해|올려줘|올려라|업로드해|공유해|게시해|회신해|답장해|전달해)/;
  var RX_DEL = /(삭제|초기화|폐기|제거)\s*(해|해줘|해라|하자|할게|해\s*주세요|해주세요)|(지워|지우|비워|없애)|(전부|모두|다)\s*(삭제|지우|제거|초기화)/;
  var RX_DEPLOY = /(배포|푸시)\s*(해|해줘|해라|하자|할게|진행|해\s*주세요|해주세요)|(실서버|라이브|LIVE)\s*[가-힣A-Za-z0-9.\s]{0,8}(올려|반영|푸시|배포)|deploy|push\s*(해|해줘)/;
  var RX_ASK = /(방법|어떻게|뭐야|알려줘|알려\s*주세요|설명해|가능해\?|되나요|돼\?)\s*[?.!]*$/;
  var CAT_LABEL = { pay: '결제·송금', send: '외부 발송(메일·문자·ERP)', del: '영구 삭제', deploy: '실서버 배포' };

  function classify(raw) {
    var t = clean(raw);
    if (!t) return { need: false, cats: [] };
    if (RX_ASK.test(t)) return { need: false, cats: [], asked: true };
    var cats = [];
    if (RX_PAY.test(t)) cats.push({ key: 'pay', label: CAT_LABEL.pay });
    if (RX_SEND.test(t)) cats.push({ key: 'send', label: CAT_LABEL.send });
    if (RX_DEL.test(t)) cats.push({ key: 'del', label: CAT_LABEL.del });
    if (RX_DEPLOY.test(t)) cats.push({ key: 'deploy', label: CAT_LABEL.deploy });
    return { need: cats.length > 0, cats: cats };
  }

  /* admin99 ask() 맨 앞에서 호출 — 승인이 필요하면 카드만 띄우고 {blocked:true} (서버 요청 0건) */
  function gate(rawText, opts) {
    opts = opts || {};
    if (opts.approved) return { blocked: false, approval: opts.approval || null };
    if (opts.draft) return { blocked: false };
    var t = clean(rawText);
    if (!t) return { blocked: false };
    var c = classify(t);
    if (!c.need) { S.auto++; if (!opts.retry) rec('auto', null, t, ''); return { blocked: false }; }
    if (opts.retry && APPR[t]) return { blocked: false, approval: APPR[t].approval || { by: '관리자 ㅇ', at: new Date(APPR[t].at).toISOString(), id: APPR[t].id } };
    S.blocked++;
    var card = openCard(t, c);
    return { blocked: true, cats: c.cats, cardId: card ? card.id : '' };
  }

  /* ── 6. 승인 카드 DOM ───────────────────────────────────────────────────── */
  function chatWrap() { var pg = id('rk99Page'); return pg ? q('#rk99Wrap', pg) : null; }
  function scrollChat() { try { var c = q('#rk99Chat'); if (c) c.scrollTop = c.scrollHeight; } catch (e) {} }
  function openCard(text, c) {
    var wrap = chatWrap();
    if (!wrap) return null;
    var n = ++S.cards;
    var cid = 'rk244c' + n;
    var cats = c.cats.map(function (x) { return x.label; }).join(' · ');
    var el = document.createElement('div');
    el.className = 'rk244-gate';
    el.id = cid;
    el.setAttribute('data-state', 'pending');
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', 'ㅇ 승인 대기 — ' + cats);
    el.innerHTML =
      '<div class="rk244-gbdg">🔒 ㅇ 승인 필요 · ' + esc(cats) + '</div>' +
      '<div class="rk244-card">' +
        '<p class="rk244-req"><small>요청</small>' + esc(text) + '</p>' +
        '<p class="rk244-rule">승인 전에는 아무것도 보내지 않습니다. <b>ㅇ</b>를 누르면 이 요청을 레키에게 실행 요청으로 보냅니다.</p>' +
        '<div class="rk244-acts">' +
          '<button type="button" class="rk244-approve" data-rk244-act="approve" aria-label="ㅇ 승인하고 실행">ㅇ 승인하고 실행</button>' +
          '<button type="button" class="rk244-cancel" data-rk244-act="cancel" aria-label="취소 — 실행하지 않음">✕ 취소</button>' +
        '</div>' +
        '<button type="button" class="rk244-draft" data-rk244-act="draft" aria-label="초안만 먼저 받기 — 실행하지 않음">초안만 먼저 받기 (실행 안 함)</button>' +
        '<div class="rk244-state" aria-live="polite">승인 대기 중 · 아직 실행 안 함</div>' +
      '</div>';
    wrap.appendChild(el);
    CARDS[cid] = { id: cid, text: text, cats: c.cats, el: el, state: 'pending' };
    S.pending++; paintBar(); scrollChat();
    pulse(8);
    return CARDS[cid];
  }
  function setCardState(card, st, msg) {
    if (!card) return;
    card.state = st;
    try { card.el.setAttribute('data-state', st); var s = q('.rk244-state', card.el); if (s && msg) s.textContent = msg; } catch (e) {}
    paintBar();
  }
  function onCardAct(act, btn) {
    var el = btn && btn.closest ? btn.closest('.rk244-gate') : null; if (!el) return;
    var card = CARDS[el.id]; if (!card || card.state !== 'pending') return;
    pulse(8);
    var api = window.__rk906Admin;
    if (!api || typeof api.ask !== 'function') { setCardState(card, 'pending', '관리자 실행이 준비되지 않았어요.'); return; }
    var st = {};
    try { st = api.state() || {}; } catch (e0) {}
    if (st.busy) { setCardState(card, 'pending', '앞 요청을 처리 중이에요. 끝난 뒤에 다시 눌러 주세요. (아직 실행 안 함)'); return; }

    if (act === 'cancel') {
      S.cancels++; S.pending = Math.max(0, S.pending - 1);
      rec('cancel', card.cats, card.text, card.id);
      setCardState(card, 'cancelled', '취소됨 · 실행하지 않음 · ' + hms());
      return;
    }
    if (act === 'draft') {
      S.drafts++;
      rec('draft', card.cats, card.text, card.id);
      var did = card.id;
      setCardState(card, 'pending', '승인 대기 중 · 초안만 요청함 · ' + hms());
      api.ask('실행은 하지 말고 초안만 먼저 준비해 주세요: ' + card.text, { via: 'draft', draft: true }).then(function (r) {
        if (!r || !r.ok) { setCardState(PENDING(did), 'pending', '승인 대기 중 · 초안 요청 실패 — 다시 눌러 주세요.'); return; }
        setCardState(PENDING(did), 'pending', '승인 대기 중 · 초안 도착 — ㅇ 승인하면 실행합니다. (' + hms() + ')');
      });
      return;
    }
    if (act === 'approve') {
      var approval = { by: '관리자 ㅇ', at: new Date().toISOString(), id: card.id };
      S.approvals++; S.pending = Math.max(0, S.pending - 1);
      APPR[card.text] = { id: card.id, at: now(), approval: approval };
      rec('approve', card.cats, card.text, card.id);
      setCardState(card, 'approved', 'ㅇ 승인됨 · 실행 요청 보내는 중… · ' + hms());
      api.ask(card.text, { via: 'text', approved: true, approval: approval }).then(function (r) {
        var c2 = CARDS[el.id] || card;
        if (r && r.ok) setCardState(c2, 'approved', 'ㅇ 승인 실행 요청 완료 · ' + hms());
        else if (r && r.reason === 'busy') setCardState(c2, 'approved', 'ㅇ 승인됨 · 앞 요청 처리 중이라 아직 못 보냄 — ↻ 다시 보내기');
        else if (r && r.reason === 'locked') setCardState(c2, 'approved', 'ㅇ 승인됨 · 관리자 잠금 상태라 못 보냄');
        else setCardState(c2, 'approved', 'ㅇ 승인됨 · 서버 연결 실패 — ↻ 다시 보내기');
      });
    }
  }
  function PENDING(cid) { return CARDS[cid] || null; }

  /* ── 7. 상단 244 바 · 전면 시트 주입 ─────────────────────────────────────── */
  function injectBar() {
    var pg = id('rk99Page'); if (!pg || pg.hidden) return false;
    var hd = q('#rk99Hd', pg); if (!hd) return false;
    if (!q('#rk244Bar', hd)) {
      var bar = document.createElement('div');
      bar.id = 'rk244Bar'; bar.className = 'rk244-bar'; bar.setAttribute('role', 'group');
      bar.setAttribute('aria-label', '244 업무 이식 — ① AI·OCR · ② 초안·승인 · ③ 자체수리 · 지식 동기화');
      bar.innerHTML =
        '<button type="button" class="rk244-chip" data-rk244-open="1" aria-label="1단계 실 AI·CLOVA OCR 현황">① AI·OCR</button>' +
        '<button type="button" class="rk244-chip" data-rk244-open="2" aria-label="2단계 초안·승인 ㅇ 현황">② 초안·승인 ㅇ</button>' +
        '<button type="button" class="rk244-chip" data-rk244-open="3" aria-label="3단계 자체 수리 제안·승인">③ 자체수리</button>' +
        '<button type="button" class="rk244-chip" data-rk244-open="4" id="rk244KbChip" aria-label="레키 업무 지식 묶음 동기화">지식 …</button>';
      hd.appendChild(bar);
      S.barMade++;
      if (!S.kbSyncAt) {
        var saved = loadJSON(LS_KB, null), cur = buildBundle(), dg = fnv(JSON.stringify(cur.bundle));
        if (saved && saved.digest === dg) { S.kbSyncAt = saved.at || 0; S.kbDigest = dg; S.kbMasked = cur.masked; }
        else syncKB(true);
      }
      paintBar();
    }
    if (!q('#rk244Sheet', pg) && S.sheetOpen) { S.sheetOpen = false; stkDropQuiet(KEY_SHEET); }
    return true;
  }
  function paintBar() {
    var pg = id('rk99Page'); if (!pg) return;
    var chip = q('#rk244KbChip', pg);
    var c = kbCounts();
    if (chip) chip.innerHTML = '지식 <b>' + c.total + '</b>' + (S.kbMasked === 0 ? ' ✓' : '');
    var b2 = q('[data-rk244-open="2"]', pg);
    if (b2) b2.setAttribute('data-pending', S.pending > 0 ? '1' : '0');
  }

  /* ── 8. 전면 시트 ─────────────────────────────────────────────────────────── */
  function ensureSheet() {
    var pg = id('rk99Page'); if (!pg) return null;
    var sh = id('rk244Sheet');
    if (sh) return sh;
    sh = document.createElement('div');
    sh.id = 'rk244Sheet'; sh.hidden = true;
    sh.setAttribute('role', 'dialog'); sh.setAttribute('aria-modal', 'true'); sh.setAttribute('aria-label', '업무 이식 244 — 단계·승인·지식');
    sh.innerHTML =
      '<header class="rk244-sh-hd">' +
        '<button type="button" id="rk244ShBack" aria-label="뒤로 — 업무 이식 244 닫기">‹</button>' +
        '<div class="rk244-sh-tt"><b>업무 이식 244</b><i>똑똑이 업무 → 레키 · “ㅇ” 승인 · 지식 동기화</i></div>' +
        '<span class="rk244-sh-ver">v930 · 로컬</span>' +
      '</header>' +
      '<div class="rk244-sh-tabs" role="tablist" aria-label="244 단계 선택">' +
        '<button type="button" role="tab" data-rk244-tab="1" aria-label="1단계 실 AI·CLOVA OCR">① 1단계</button>' +
        '<button type="button" role="tab" data-rk244-tab="2" aria-label="2단계 업무 초안·승인">② 2단계</button>' +
        '<button type="button" role="tab" data-rk244-tab="3" aria-label="3단계 자체 수리">③ 3단계</button>' +
        '<button type="button" role="tab" data-rk244-tab="4" aria-label="업무 지식 동기화">④ 지식</button>' +
      '</div>' +
      '<div class="rk244-sh-body" id="rk244ShBody"><div class="rk244-shw" id="rk244Shw"></div></div>';
    pg.appendChild(sh);
    return sh;
  }
  function openSheet(tab) {
    var sh = ensureSheet(); if (!sh) return false;
    var pg = id('rk99Page'); if (!pg || pg.hidden) return false;
    S.tab = String(tab || '1');
    if (!S.sheetOpen) { S.sheetOpen = true; stkPush(KEY_SHEET, function () { closeSheet(true); }); }
    try { document.documentElement.classList.add('rk244-sheet-on'); } catch (eC0) {}
    sh.hidden = false;
    S.opens++;
    paintSheet();
    pulse(8);
    return true;
  }
  function closeSheet(fromPop) {
    var sh = id('rk244Sheet');
    if (sh) sh.hidden = true;
    try { document.documentElement.classList.remove('rk244-sheet-on'); } catch (eC1) {}
    if (!S.sheetOpen) return false;
    S.sheetOpen = false;
    if (!fromPop) stkRemove(KEY_SHEET);
    paintBar();
    return true;
  }
  function paintSheet() {
    var sh = id('rk244Sheet'); if (!sh) return;
    qa('[data-rk244-tab]', sh).forEach(function (b) {
      var on = b.getAttribute('data-rk244-tab') === S.tab;
      b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    var w = q('#rk244Shw', sh); if (!w) return;
    var h = '';
    if (S.tab === '1') h = stage1Html();
    else if (S.tab === '2') h = stage2Html();
    else if (S.tab === '3') h = stage3Html();
    else h = kbHtml();
    w.innerHTML = h;
    var body = q('#rk244ShBody', sh); if (body) body.scrollTop = 0;
  }
  function stage1Html() {
    return '<section class="rk244-c">' +
      '<h3>1단계 · 실 AI + CLOVA OCR <span class="rk244-pill done">완료 · v928 LIVE</span></h3>' +
      '<p>관리자 실행 방이 진짜 서버에 바로 붙어 있습니다. 지어낸 답변은 0건입니다.</p>' +
      '<ul class="rk244-list">' +
        '<li>실 <b>/api/chat</b>(mode:admin) 직결 — 서버가 답한 글만 말풍선에 올라갑니다.</li>' +
        '<li>CLOVA OCR 실 <b>/api/ocr</b> 직결 — 월 무료 95/100 안전 상한(초과 과금 0원).</li>' +
        '<li>답변마다 담당 AI 이름·모델·걸린 시간을 표시합니다.</li>' +
      '</ul>' +
      '<p class="rk244-note">244 업무 이식의 출발점이고, 이 화면(v930 로컬)에서 2·3단계를 얹었습니다.</p>' +
    '</section>' +
    '<section class="rk244-c">' +
      '<h3>지금 이 화면에서 되는 것</h3>' +
      '<div class="rk244-kv">' +
        '<div><span>① AI·OCR</span><b class="ok">v928 LIVE 완료</b></div>' +
        '<div><span>② 초안·승인</span><b class="ok">v930 로컬 이식 — “ㅇ” 승인 전 실행 0건</b></div>' +
        '<div><span>③ 자체수리</span><b class="ok">v930 로컬 이식 — 제안 승인/보류 기록</b></div>' +
        '<div><span>지식 동기화</span><b class="ok">규칙·보안·진행 묶음 · 민감 원문 자동 제외</b></div>' +
      '</div>' +
    '</section>';
  }
  function stage2Html() {
    var c = auditCounts();
    var pol = KB.approvalPolicy;
    var autoChips = pol.auto.map(function (x) { return '<span class="rk244-pill auto">' + esc(x) + '</span>'; }).join('');
    var needChips = pol.needs.map(function (x) { return '<span class="rk244-pill need">🔒 ' + esc(x.label) + '</span>'; }).join('');
    return '<section class="rk244-c">' +
      '<h3>2단계 · 업무 초안·승인 <span class="rk244-pill done">이식 완료 · v930 로컬</span></h3>' +
      '<p>' + esc(pol.rule) + '</p>' +
      '<span class="rk244-lab">레키가 먼저 준비 (승인 없이 바로)</span>' +
      '<div class="rk244-chips">' + autoChips + '</div>' +
      '<span class="rk244-lab">사장님 “ㅇ” 승인 뒤에만 실행</span>' +
      '<div class="rk244-chips">' + needChips + '</div>' +
      '<p class="rk244-note">승인 전에는 서버로 실행 요청을 <b>0건</b> 보냅니다. “ㅇ 승인하고 실행”을 누르면 그때 승인 기록(시각·id)이 붙은 요청이 나갑니다.</p>' +
    '</section>' +
    '<section class="rk244-c">' +
      '<h3>이 폰 실행 기록</h3>' +
      '<div class="rk244-kbgrid">' +
        '<div><b>' + c.auto + '</b><span>바로 실행</span></div>' +
        '<div><b>' + c.approve + '</b><span>ㅇ 승인 실행</span></div>' +
        '<div><b>' + c.cancel + '</b><span>취소</span></div>' +
        '<div><b>' + c.draft + '</b><span>초안만</span></div>' +
      '</div>' +
      '<span class="rk244-lab">최근 기록</span>' + auditListHtml() +
    '</section>' +
    '<section class="rk244-c">' +
      '<h3>외부 연결 상태</h3>' +
      '<div class="rk244-kv">' +
        '<div><span>승인 게이트</span><b class="ok">이식 완료 — 결제·외부 발송·영구 삭제·실서버 배포</b></div>' +
        '<div><span>Gmail·드라이브·GitHub</span><b class="warn">OAuth 연결 전 — 실서버 배포 승인 뒤 연결</b></div>' +
        '<div><span>라이드 ERP</span><b class="warn">초안·승인 게이트 이식 완료 · 실제 제출은 서버 연결 승인 뒤</b></div>' +
      '</div>' +
      '<p class="rk244-note">아직 안 붙은 것은 된다고 적지 않았습니다. 실제로 이 화면에서 도는 것은 “ㅇ” 승인 게이트와 지식 묶음입니다.</p>' +
    '</section>';
  }
  function decisions() { var d = loadJSON(LS_REPAIR, {}); return (d && typeof d === 'object') ? d : {}; }
  function decide(rid, kind) {
    var d = decisions(); if (d[rid]) return d[rid];
    d[rid] = { kind: kind, at: now() };
    saveJSON(LS_REPAIR, d);
    rec(kind === 'approved' ? 'repair-approve' : 'repair-hold', null, rid, '');
    return d[rid];
  }
  function stage3Html() {
    var d = decisions(), nA = 0, nH = 0, rows = '';
    REPAIRS.forEach(function (r) {
      var dec = d[r.id];
      if (dec) { if (dec.kind === 'approved') nA++; else nH++; }
      var stt = dec ? (dec.kind === 'approved' ? 'approved' : 'held') : 'open';
      rows += '<div class="rk244-propose" data-rid="' + r.id + '" data-state="' + stt + '">' +
        '<div class="t">' + esc(r.title) + '</div>' +
        '<div class="w">' + esc(r.why) + '</div>' +
        '<span class="from">' + esc(r.from) + '</span>' +
        (dec
          ? '<div class="res">' + (dec.kind === 'approved' ? 'ㅇ 승인됨 · 작업 대기열에 기록 · ' + esc(mdhms(dec.at)) : '보류됨 · 기록하지 않음 · ' + esc(mdhms(dec.at))) + '</div>'
          : '<div class="acts">' +
              '<button type="button" class="rk244-papp" data-rk244-prop="approve" data-rid="' + r.id + '" aria-label="' + esc(r.title) + ' 수리 ㅇ 승인">ㅇ 승인</button>' +
              '<button type="button" class="rk244-phold" data-rk244-prop="hold" data-rid="' + r.id + '" aria-label="' + esc(r.title) + ' 수리 보류">✕ 보류</button>' +
            '</div>') +
      '</div>';
    });
    return '<section class="rk244-c">' +
      '<h3>3단계 · 자체 수리 제안·승인 <span class="rk244-pill done">이식 완료 · v930 로컬</span></h3>' +
      '<p>자체검사에서 나온 남은 수리 항목입니다. <b>ㅇ 승인</b>하면 작업 대기열에 기록하고, <b>보류</b>하면 기록하지 않습니다.</p>' +
      rows +
      '<div class="rk244-kv" style="margin-top:2px">' +
        '<div><span>이 폰 결정</span><b>ㅇ 승인 ' + nA + '건 · 보류 ' + nH + '건</b></div>' +
      '</div>' +
    '</section>';
  }
  function kbHtml() {
    var b = kbSummary();
    var maskedTxt = b.masked === 0 ? '0건' : (b.masked + '건 제외');
    return '<section class="rk244-c">' +
      '<h3>업무 지식 동기화 — 레키 지식 묶음 <span class="rk244-pill done">' + esc(KB.ver) + '</span></h3>' +
      '<p>똑똑이와 합의한 업무 규칙·보안 경계(라이드 API 원본 키 비공개 등)·진행 현황을 레키가 같은 기준으로 알게 묶습니다.</p>' +
      '<div class="rk244-kbgrid">' +
        '<div><b>' + b.work + '</b><span>업무 규칙</span></div>' +
        '<div><b>' + b.sec + '</b><span>보안 경계</span></div>' +
        '<div><b>' + b.prog + '</b><span>진행 현황</span></div>' +
        '<div class="' + (b.masked === 0 ? 'is-ok' : 'is-warn') + '"><b>' + esc(maskedTxt) + '</b><span>민감 원문</span></div>' +
      '</div>' +
      '<div class="rk244-kv">' +
        '<div><span>지문</span><b>' + esc(b.digest) + '</b></div>' +
        '<div><span>마지막 동기화</span><b class="ok">' + (b.at ? esc(mdhms(b.at)) : '아직 없음') + '</b></div>' +
        '<div><span>지식 파일</span><b>' + esc(b.file) + '</b></div>' +
      '</div>' +
      '<button type="button" class="rk244-syncbtn" id="rk244Sync" aria-label="레키 지식 묶음 지금 동기화">지금 동기화</button>' +
      '<p class="rk244-note">넣으려는 원본 키·계좌·회원 사생활은 자동으로 [제외:…]로 가리고 건수를 셉니다.</p>' +
    '</section>' +
    '<section class="rk244-c" id="rk244Fees">' +
      '<h3>출장정비·출장빵구 잠정 요금표 <span class="rk244-pill auto">공개 안내용</span></h3>' +
      '<div class="rk244-kbgrid rk244-fees">' + KB.publicFees.items.map(function (f) { return '<div><b>' + esc(f.value) + '</b><span>' + esc(f.label) + '</span></div>'; }).join('') + '</div>' +
      '<p class="rk244-note">' + esc(KB.publicFees.title) + ' · ' + esc(KB.publicFees.note) + '</p>' +
    '</section>' +
    '<section class="rk244-c">' +
      '<h3>업무 규칙 ' + b.work + '개</h3><ul class="rk244-list">' + KB.workRules.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
    '</section>' +
    '<section class="rk244-c">' +
      '<h3>보안 경계 ' + b.sec + '개</h3><ul class="rk244-list">' + KB.security.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
    '</section>' +
    '<section class="rk244-c">' +
      '<h3>진행 현황 ' + b.prog + '개</h3><ul class="rk244-list">' + KB.progress.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<span class="rk244-lab">절대 넣지 않는 것</span>' +
      '<div class="rk244-chips">' + KB.excluded.map(function (x) { return '<span class="rk244-pill wait">🚫 ' + esc(x) + '</span>'; }).join('') + '</div>' +
    '</section>';
  }

  /* ── 9. 클릭 처리 (캡처 — 관리자 실행 버튼과 안 겹치게) ─────────────────── */
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var a = t.closest('[data-rk244-act]');
    if (a) { e.preventDefault(); e.stopPropagation(); onCardAct(a.getAttribute('data-rk244-act'), a); return; }
    var op = t.closest('[data-rk244-open]');
    if (op) { e.preventDefault(); e.stopPropagation(); pulse(8); openSheet(op.getAttribute('data-rk244-open')); return; }
    var tb = t.closest('[data-rk244-tab]');
    if (tb) { e.preventDefault(); e.stopPropagation(); pulse(8); S.tab = tb.getAttribute('data-rk244-tab'); paintSheet(); return; }
    var pr = t.closest('[data-rk244-prop]');
    if (pr) {
      e.preventDefault(); e.stopPropagation(); pulse(8);
      var rid = pr.getAttribute('data-rid'), kind = pr.getAttribute('data-rk244-prop') === 'approve' ? 'approved' : 'held';
      decide(rid, kind);
      toast(kind === 'approved' ? '수리 승인 · 작업 대기열에 기록했어요' : '수리 보류 · 기록하지 않았어요');
      paintSheet(); return;
    }
    if (t.closest('#rk244ShBack')) { e.preventDefault(); e.stopPropagation(); pulse(8); closeSheet(false); return; }
    if (t.closest('#rk244Sync')) { e.preventDefault(); e.stopPropagation(); pulse(8); syncKB(false); paintSheet(); return; }
  }, true);

  /* ── 10. 감시 — 관리자 페이지가 열리거나 다시 그려지면 244 바를 다시 붙인다 ── */
  var ticking = false;
  function tick() {
    if (ticking) return; ticking = true;
    try {
      var pg = id('rk99Page');
      if (!pg || pg.hidden) {
        if (S.sheetOpen) { S.sheetOpen = false; stkDropQuiet(KEY_SHEET); }
        ticking = false; return;
      }
      injectBar();
    } catch (e) { logErr('tick', e); }
    ticking = false;
  }
  setInterval(tick, 300);
  try {
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { tick(); });
      var watch = function () {
        var rt = id('rk99Root');
        if (rt) { try { mo.observe(rt, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: false }); } catch (e0) {} }
        var pg = id('rk99Page');
        if (pg) { try { mo.observe(pg, { childList: true, subtree: false }); } catch (e1) {} }
      };
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch);
      else watch();
      setTimeout(watch, 1200);
    }
  } catch (eM) {}

  /* ── 11. 바깥에 내놓는 API ──────────────────────────────────────────────── */
  function state() {
    return {
      ver: VER, bar: !!id('rk244Bar'), barMade: S.barMade, sheetOpen: S.sheetOpen, tab: S.tab,
      cards: S.cards, pending: S.pending, approvals: S.approvals, cancels: S.cancels, drafts: S.drafts, auto: S.auto, blocked: S.blocked,
      kbDigest: S.kbDigest, kbSyncAt: S.kbSyncAt, kbMasked: S.kbMasked, kbSynced: S.kbSynced, opens: S.opens,
      audit: audit().length, decisions: decisions(), errors: S.errors.slice(),
      activeStack: (function () { var st = stkArr(); return st ? st.map(function (x) { return x.key; }) : []; })()
    };
  }
  window.__rk244Admin244 = {
    ver: VER, opens: function(){ return S.opens; },
    KB: KB, REPAIRS: REPAIRS,
    classify: classify, gate: gate, sanitize: sanitize, buildBundle: buildBundle,
    bundle: function () { return buildBundle().bundle; },
    kbSummary: kbSummary, syncKB: function () { return syncKB(false); }, kbForRequest: kbForRequest,
    openSheet: openSheet, closeSheet: function () { return closeSheet(false); }, state: state,
    audit: audit, decisions: decisions, auditCounts: auditCounts, _S: S
  };
})();
