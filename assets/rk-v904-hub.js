/*! rk-v904-hub.js — v904 70~74번 통합 음성 명령 허브 (로컬 미리보기 전용 · 푸시·배포 없음)
   ───────────────────────────────────────────────────────────────────────────────
   70번 (#227316) «CCTV 10개 틀어» — 말로 개수 지정 멀티뷰
     · 음성/채팅 «CCTV 4개 / 6개 / 10개 틀어 줘» → 내 주변 실영상 CCTV N개(1~12) 자동 그리드
       2개=1×2 · 4개=2×2 · 6개=2×3 · 10개=2×5(세로 스크롤) · 넓은 화면은 열 수 자동 확장
     · 발열·디코더 보호: IntersectionObserver 로 «화면에 보이는 칸만» 실영상 재생(동시 상한 4/6),
       화면 밖 칸은 마지막 프레임 «대기 스냅샷» + 기존 window.__rk900Glitch 보라 세로줄 가드 유지
     · 칸 1탭 = 그 칸 100% 전체화면(다시 1탭/뒤로 = 그리드) · LIFO 뒤로가기
   71번 (#227333) «수원역 로드뷰 열어 줘» · «정재로1길14 길안내»
     · 즉시 레키로드뷰 오픈 → 주소 띄어쓰기 자동 보정(__rk891.norm) → 검색 → 경로 노선 표시 →
       «[지금 TMAP 열기 →]» 원터치 버튼 노출(v902 보강 재사용)
   72번 (#227362) «동의서 싸인 띄워 줘» → 122번 3/3 전자서명란 직행(__rk122.openSign)
     · «내역표/견적표/청구서 만들어 줘» → window.__rk903Docs.runByVoice({type, autoSubmit:true, autoDelaySec:3}) 직결
       (없으면 호환 스텁: __rk877.openAnnex/openInvoice)
   73번 (#227379 · #227422) 네이버 검색식 통합 음성 명령 허브 + «단일 조각 분리 팝업»
     · «요금표에 구간 체크창만 띄워 줘» → 전체 페이지가 아니라 딱 한 조각만 분리 팝업
       ① 요금표 구간 체크창(국토부 10km 기본 · 거리 슬라이더/입력 · 차종 5구간 · 야간/휴일 30% 실시간 원화)
       ② 동의서 서명란만(캔버스 서명 · 다시 쓰기 · 서명 완료 → 동의서 3/3 이어가기)
       ③ 견적 금액 계산기만(금액 · 할증 % · 부가세 별도/포함 실시간 합계)
       ④ 내 정보 차량/전화번호 칸만(차량번호·모델·톤수·전화번호 → 내 정보 저장)
     · 통합 라우터 window.__rk904Hub.run(text) · tryHandle(text) — talk-mode.js handleUserText 훅으로
       채팅·음성(«말로 다 한다» 포함) 한 줄 입력 → 즉시 매칭·실행
   74번 (#227479 · #227519) 자체 보관함 «사진 본문 탭 = 100% 풀스크린 라이트박스»
     · 더블탭/핀치 확대(1~4×) · 좌우 스와이프 이전/다음 · 하단 폰에 저장·공유·견적서·동의서·삭제 · LIFO 뒤로가기
     · 우상단 체크 원 탭 = 기존 다중 선택 토글 그대로(가로채지 않음)
     · #227519 근본 수리: 기존 상세 팝업은 CSS(display)가 [hidden] 을 덮어 placeholder 가 사진을 가리던 것 →
       rk-v896-vault101.css `#rk101Detail [hidden]{display:none!important}` + renderDetail blob 우선 표시
   검증 API: window.__rk904Hub = { version, run(text), tryHandle(text), parse(text),
              openCctv(n), closeCctv(), cctvState(), openSlice(kind), closeSlice(), sliceState(),
              openLightbox(id), closeLightbox(), lightboxState(), openRoadview(q), state() }
   ─────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk904Hub && window.__rk904Hub.version === '906') return;

  var VER = '906';
  var API = String(window.RK44_API_BASE || 'https://rekka-ai-proxy.mokis6440.workers.dev').replace(/\/+$/, '');
  var H = document.documentElement;
  var STK = { cctv: 'rk904cctv', slice: 'rk904slice', lb: 'rk904lb', fs: 'rk904cvfs' };

  /* 국토교통부 표준 견인요금 (10km 기본 · 초과 10km마다) — rk-v903 과 동일 골든 표 */
  var TIERS = [
    { k: 1, lb: '1구간', sub: '2.5톤 미만', base: 72200, per10: 23500 },
    { k: 2, lb: '2구간', sub: '2.5~4톤', base: 100300, per10: 33500 },
    { k: 3, lb: '3구간', sub: '4~8톤', base: 128000, per10: 39200 },
    { k: 4, lb: '4구간', sub: '8~12톤', base: 154400, per10: 50000 },
    { k: 5, lb: '5구간', sub: '12톤 이상', base: 174500, per10: 61500 }
  ];
  var KL = { photo: '사진', video: '영상', voice: '음성', doc: '서류' };

  /* ── 0. 작은 도구 ─────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function clean(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }
  function digits(v) { return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }
  function num(v) { var n = Number(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; }
  function clamp(v, a, b) { v = Number(v); if (!isFinite(v)) v = a; return Math.max(a, Math.min(b, v)); }
  function money(n) { return Math.round(Number(n) || 0).toLocaleString('en-US'); }
  function won(n) { n = Math.round(Number(n) || 0); return money(n) + '원'; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function pulse(ms) { try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(ms || 8); } catch (e) {} try { if (typeof window.__rk816fSfx === 'function') window.__rk816fSfx('tap'); } catch (e2) {} }
  function toast(msg) {
    try { if (window.__rk71Chat && typeof window.__rk71Chat.toast === 'function') { window.__rk71Chat.toast(msg); return; } } catch (e0) {}
    try { if (window.__rk101 && typeof window.__rk101.toast === 'function') { window.__rk101.toast(msg); return; } } catch (e1) {}
    try { if (typeof window.setToast === 'function') { window.setToast(msg); return; } } catch (e2) {}
    try { console.log('[rk904] ' + msg); } catch (e3) {}
  }
  function fmtBytes(b) {
    b = Number(b) || 0;
    if (b >= 1024 * 1024) return (Math.round(b / (1024 * 1024) * 10) / 10) + 'MB';
    if (b >= 1024) return Math.round(b / 1024) + 'KB';
    return b + 'B';
  }
  function fmtWhen(ts) {
    try { var d = new Date(Number(ts) || now()); return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
    catch (e) { return ''; }
  }
  function href() { try { return String(location.href); } catch (e) { return ''; } }

  /* 배경 영상 잠시 멈춤 — CCTV 멀티뷰·라이트박스가 열려 있는 동안 뒤 화면(홈 모션 webm 등)의 디코더를
     함께 잡아 두지 않게 (발열·디코더 크래시 방지). 닫을 때 원래 재생하던 것만 다시 재생. */
  var SUSP = [];
  function suspendBgMedia(hostId) {
    try {
      qa('video').forEach(function (v) {
        if (hostId && v.closest && v.closest('#' + hostId)) return;
        try { if (!v.paused && !v.ended) { SUSP.push(v); v.pause(); } } catch (e0) {}
      });
    } catch (e1) {}
  }
  function resumeBgMedia() {
    try { SUSP.forEach(function (v) { try { var p = v.play(); if (p && p['catch']) p['catch'](function () {}); } catch (e0) {} }); } catch (e1) {}
    SUSP = [];
  }

  /* ── 공통 LIFO 스택 (talk-mode rkStack 배열 · 뒤로가기 1번 = 맨 위 1겹) ── */
  function stk() { try { var s = window.__talk && window.__talk.rkStack; return (s && typeof s.push === 'function') ? s : null; } catch (e) { return null; } }
  function stkIdx(key) { var st = stk(); if (!st) return -1; for (var i = st.length - 1; i >= 0; i--) if (st[i] && st[i].key === key) return i; return -1; }
  function stkHas(key) { return stkIdx(key) >= 0; }
  function stkPush(key, closeFn) {
    var st = stk(); if (!st) return false;
    var i = stkIdx(key);
    if (i >= 0) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e) {}
    return true;
  }
  function stkRemove(key) {
    var st = stk(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    var wasTop = (i === st.length - 1);
    st.splice(i, 1);
    if (wasTop) { try { history.back(); } catch (e) {} }
    return true;
  }
  function stkDropQuiet(key) {
    var st = stk(); if (!st) return false;
    var i = stkIdx(key); if (i < 0) return false;
    st.splice(i, 1); return true;
  }

  var HUB = window.__rk904Hub = {
    version: VER,
    lastRoadview: null, lastSign: '', lastAction: null, errors: [],
    glitch: { n: 0, last: null }
  };

  /* ══════════════════════════════════════════════════════════════════════════
     1. 통합 라우터 — 네이버 검색식 «한 줄» 매칭
     ══════════════════════════════════════════════════════════════════════════ */
  function cctvCountOf(t) {
    var m = t.match(/(\d{1,2})\s*(?:개|분할|화면|채널|칸)/);
    if (m) return clamp(parseInt(m[1], 10), 1, 12);
    var KO = [[/열두\s*개|열두개/, 12], [/열한\s*개|열한개/, 11], [/열\s*개|열개/, 10], [/아홉\s*개|아홉개/, 9], [/여덟\s*개|여덟개/, 8],
      [/일곱\s*개|일곱개/, 7], [/여섯\s*개|여섯개/, 6], [/다섯\s*개|다섯개/, 5], [/네\s*개|네개/, 4], [/세\s*개|세개/, 3], [/두\s*개|두개/, 2], [/한\s*개|한개/, 1]];
    for (var i = 0; i < KO.length; i++) if (KO[i][0].test(t)) return KO[i][1];
    return 0;
  }
  function roadviewQuery(raw) {
    var s = clean(raw).replace(/^(레키야|레키|렉키야|렉키)[,]?\s*/, '');
    s = s.replace(/(레키\s*로드뷰|로드\s*뷰|로드뷰|길\s*안내|길\s*찾기|길찾기|경로\s*안내)/g, ' ');
    s = s.replace(/(열어\s*줘요|열어\s*줘|열어주세요|열어|보여\s*줘|보여줘|보여|띄워\s*줘|띄워줘|띄워|켜\s*줘|켜줘|켜|해\s*줘|해줘|보여\s*주세요|해|줘|좀|부탁해|부탁|가자|가줘|출발|안내해\s*줘|안내)/g, ' ');
    s = s.replace(/(까지|으로|로|에)\s*$/, ' ');
    s = s.replace(/[.!?~…]+/g, ' ').replace(/\s+/g, ' ').trim();
    return s;
  }
  /* 반환: { kind, n?, q?, doc?, slice? } | null */
  function parse(text) {
    var raw = clean(text); if (!raw) return null;
    var t = raw.replace(/\s+/g, '');
    var stopVerb = /(끄|꺼|닫|치워|숨겨|지워|멈춰|정지|그만)/.test(t) && !/(열어|보여|켜|띄|틀어|틀)/.test(t);
    if (stopVerb) return null;
    /* v943 309번 — 차종·톤수 + 노선/구난·크레인 등 조건이 붙은 복합 견적 문의는 기본값 요금표(rateTable)로 가로채지 않고 Worker AI 견적(303·304)으로 넘긴다 */
    if (/(\d+(?:\.\d+)?\s*(?:톤|[tT](?![가-힣a-zA-Z])))/.test(raw) && /(출발|도착|에서|까지|구난|견인|크레인|윈치|전도|전복)/.test(raw)) return null;

    /* 70번 — CCTV N개 멀티뷰 */
    var hasCctv = /(cctv|씨씨티브이|씨씨티비|씨시티비|시씨티비|씨티비|시티비|씨씨tv)/i.test(t);
    if (hasCctv && !/(설치|지역|지도|어디|위치|핀|분포|알림|문자)/.test(t) && /(틀어|틀|보여|켜|열어|띄|깔|펼|줘|화면|보자|볼래)/.test(t)
      && !/(상황실|관제실|모니터\s*월|비디오\s*월|녹화|검색)/.test(t)) {
      var cn = cctvCountOf(t);
      if (cn) return { kind: 'cctvN', n: cn };
    }

    /* 71번 — 레키로드뷰 + 도착지 */
    if (/(로드뷰|로드\s*뷰|길\s*안내|길\s*찾기|길찾기|길찾아)/.test(t) && !hasCctv && !/(유튜브|노래방)/.test(t)) {
      var rq = roadviewQuery(raw);
      if (rq) return { kind: 'roadview', q: rq };
      if (/(로드뷰|로드\s*뷰)/.test(t)) return { kind: 'roadview', q: '' };
    }

    /* 73번 ② — 동의서 «서명란만» 분리 조각 */
    if (/(서명란|사인란|싸인란)/.test(t) && /만/.test(t)) return { kind: 'slice', slice: 'sign' };

    /* 72번 — 동의서 싸인·서명 직행 */
    if (/(싸인|사인|서명)/.test(t) && /(띄워|띄우|열어|보여|창|화면|줘|부탁|올려|해)/.test(t) && !/(견적|청구|내역|별첨|요금)/.test(t)) {
      return { kind: 'consentSign' };
    }

    /* 86번 — 구난동의서 «보여줘·열어줘» → 122번 4단계 1/4 직행 (옛 docset 3장 세트 우회 제거) */
    if (/(구난\s*동의서|동의서)/.test(t) && /(보여|열어|띄워|켜|꺼내|줘|보자|볼래|시작|작성)/.test(t) && !/(견적|청구|내역|별첨|요금|계산서|서명|싸인|사인)/.test(t)) {
      return { kind: 'consentOpen' };
    }

    /* 72번 — 내역표·견적표·청구서 자동 생성 (스캔 포함) */
    if (/(만들|생성|작성|자동으로|자동\s*으로|뽑아)/.test(t) && !/(유튜브|노래|영상|사진)/.test(t)) {
      if (/(서류\s*스캔|스캔)/.test(t)) return { kind: 'docsMake', doc: 'scan' };
      if (/(내역표|내역\s*표|별첨)/.test(t)) return { kind: 'docsMake', doc: 'annex' };
      if (/(견적표|견적서|견적)/.test(t)) return { kind: 'docsMake', doc: 'estimate' };
      if (/(청구서|청구표|청구)/.test(t)) return { kind: 'docsMake', doc: 'invoice' };
      if (/(출동.{0,2}보고서|사고\s*보고서|보고서)/.test(t)) return { kind: 'docsMake', doc: 'report' };
      if (/(표준\s*요금\s*계산서|표준요금계산서|요금\s*계산서)/.test(t)) return { kind: 'docsMake', doc: 'fare' };
    }

    /* 85·86번 — «서류 스캔해줘» 음성 누락 보완 + 문서 «보여줘·열어줘» → rk903 1/3 직행 */
    if (/(서류\s*스캔|스캔\s*해|스캔\s*찍|스캔\s*돌|스캔\s*보여|스캔\s*열|스캔\s*시작)/.test(t)) return { kind: 'docsOpen', doc: 'scan' };
    if (/(보여|열어|띄워|켜|꺼내|보자|볼래|줘)/.test(t) && !/(유튜브|노래|영상|사진|cctv|로드뷰)/i.test(t)) {
      if (/(표준\s*요금\s*계산서|표준요금\s*계산서|표준요금계산서|운임\s*계산서|요금\s*계산서|표준\s*계산서)/.test(t)) return { kind: 'docsOpen', doc: 'fare' };
      if (/(내역표|내역\s*표|별첨)/.test(t)) return { kind: 'docsOpen', doc: 'annex' };
      if (/(출동.{0,2}보고서|사고\s*보고서|보고서)/.test(t)) return { kind: 'docsOpen', doc: 'report' };
      if (/(청구서|청구표)/.test(t)) return { kind: 'docsOpen', doc: 'invoice' };
      if (/(견적서|견적표)/.test(t)) return { kind: 'docsOpen', doc: 'estimate' };
    }
    /* 85번 ⑤ — «표준 요금표 보여줘» 원터치(요금표 구간 체크 조각 직행 · 부가세 포함) */
    if (/(표준\s*요금표|요금표|운임표|견인\s*요금표|구난\s*요금표)/.test(t) && /(보여|열어|띄워|켜|꺼내|보자|볼래|줘)/.test(t)) {
      return { kind: 'rateTable' };
    }

    /* 73번 ① — 요금표 구간 체크창만 */
    if (/(요금표|표준\s*요금|요금\s*계산|구간\s*체크|견인\s*요금|요금\s*체크)/.test(t) && !/(견적서|청구서|동의서|유튜브)/.test(t)
      && /(구간|체크|계산|만|조각|창)/.test(t) && !/(지도|경로|까지|출발|검색)/.test(t)) {
      return { kind: 'slice', slice: 'fare' };
    }
    /* 73번 ③ — 견적 금액 계산기만 */
    if (/(견적\s*금액|금액\s*계산|견적\s*계산|금액\s*계산기|견적\s*계산기)/.test(t) && !/(동의서|요금표|내역표)/.test(t)) {
      return { kind: 'slice', slice: 'quote' };
    }
    /* 73번 ④ — 내 정보 차량/전화번호 칸만 */
    if (/(차량|차번호|번호판|전화번호|연락처)/.test(t) && /(칸|만|입력)/.test(t) && !/(지도|로드뷰|유튜브|cctv)/i.test(t) && /(내\s*정보|내정보|칸|만)/.test(t)) {
      return { kind: 'slice', slice: 'info' };
    }
    return null;
  }

  var SLICE_META = {
    fare: { title: '요금표 구간 체크', sub: '국토교통부 표준 · 10km 기본 · 부가세 포함 · 야간/휴일 30%' },
    sign: { title: '동의서 서명란', sub: '손가락으로 서명해 주세요' },
    quote: { title: '견적 금액 계산기', sub: '금액 · 할증 · 부가세 실시간 원화 계산' },
    info: { title: '내 차량 · 전화번호', sub: '내 정보에 저장돼요' }
  };
  var DOC_LABEL = { annex: '별첨 내역표', estimate: '견적서', invoice: '청구서', report: '출동·사고 보고서', scan: '서류 스캔', fare: '표준 요금 계산서' };
  function replyOf(p) {
    if (!p) return '';
    if (p.kind === 'cctvN') return '네! 가까운 도로 CCTV ' + p.n + '개를 한 화면 그리드로 펼칠게요. 보이는 칸부터 바로 재생하고, 화면 밖 칸은 대기 스냅샷으로 멈춰 둘게요.';
    if (p.kind === 'roadview') return p.q ? ('네! 레키로드뷰에서 ‘' + p.q + '’ 목적지를 찾아 경로를 띄우고 [지금 TMAP 열기 →] 버튼까지 준비할게요.') : '네! 레키로드뷰를 바로 열었어요.';
    if (p.kind === 'consentSign') return '네! 구난동의서 4/4 전자서명란을 바로 띄웠어요.';
    if (p.kind === 'consentOpen') return '네! 구난동의서 1/4 차량·현장·작업내역부터 원터치로 열었어요.';
    if (p.kind === 'docsOpen') return '네! ' + (DOC_LABEL[p.doc] || '문서') + ' 원터치 1/3부터 열었어요.';
    if (p.kind === 'rateTable') return '네! 국토부 표준 요금표를 열었어요. 구간·거리·할증을 1탭으로 계산해요. (부가세 포함)';
    if (p.kind === 'docsMake') return '네! ' + (DOC_LABEL[p.doc] || '문서') + '를 자동으로 만들어 미리보기까지 띄웠어요. 3초 뒤 자동 저장돼요.';
    if (p.kind === 'slice') {
      if (p.slice === 'fare') return '네! 요금표 전체가 아니라 «요금표 구간 체크» 한 조각만 띄웠어요. 거리·차종·야간/휴일을 넣으면 바로 계산돼요.';
      if (p.slice === 'sign') return '네! 동의서 서명란 한 조각만 띄웠어요. 손가락으로 서명해 주세요.';
      if (p.slice === 'quote') return '네! 견적 금액 계산기 한 조각만 띄웠어요. 금액·할증·부가세를 넣으면 바로 합계가 나와요.';
      if (p.slice === 'info') return '네! 내 차량·전화번호 칸만 띄웠어요. 고치고 저장하면 내 정보에 들어가요.';
    }
    return '네!';
  }

  /* ── 실행 ─────────────────────────────────────────────────────────────── */
  function execute(p, text) {
    HUB.lastAction = { kind: p.kind, slice: p.slice || '', doc: p.doc || '', n: p.n || 0, q: p.q || '', text: clean(text || ''), at: now() };
    try { window.__rk904Last = HUB.lastAction; } catch (e) {}
    if (p.kind === 'cctvN') { HUB.suppressCctvUntil = now() + 1600; guardOpenView(); try { openCctv(p.n); } catch (e) { HUB.errors.push('cctv:' + e); } return replyOf(p); }
    if (p.kind === 'roadview') { try { openRoadview(p.q); } catch (e2) { HUB.errors.push('rv:' + e2); } return replyOf(p); }
    if (p.kind === 'consentSign') { try { openConsentSign(); } catch (e3) { HUB.errors.push('sign:' + e3); } return replyOf(p); }
    if (p.kind === 'consentOpen') { try { openConsentStart(); } catch (e3a) { HUB.errors.push('consent:' + e3a); } return replyOf(p); }
    if (p.kind === 'docsOpen') { try { openDocStep(p.doc); } catch (e3b) { HUB.errors.push('docopen:' + e3b); } return replyOf(p); }
    if (p.kind === 'rateTable') { try { openSlice('fare'); } catch (e3c) { HUB.errors.push('rate:' + e3c); } return replyOf(p); }
    if (p.kind === 'docsMake') { try { docsMake(p.doc); } catch (e4) { HUB.errors.push('docs:' + e4); } return replyOf(p); }
    if (p.kind === 'slice') { try { openSlice(p.slice); } catch (e5) { HUB.errors.push('slice:' + e5); } return replyOf(p); }
    return replyOf(p);
  }

  /* talk-mode.js handleUserText 훅용 — 매칭 없으면 null */
  function tryHandle(text, opts) {
    var p = parse(text);
    if (!p) return null;
    return { reply: replyOf(p), intent: 'rk904', command: 'rk904:' + p.kind + (p.slice ? (':' + p.slice) : (p.doc ? (':' + p.doc) : (p.n ? (':' + p.n) : ''))), run: function () { execute(p, text); return p; } };
  }
  /* 직접 실행 (테스트·API) */
  function run(text) {
    var p = parse(text);
    if (!p) return { ok: false, kind: '', reply: '' };
    var reply = execute(p, text);
    return { ok: true, kind: p.kind, slice: p.slice || '', doc: p.doc || '', n: p.n || 0, q: p.q || '', reply: reply };
  }
  /* 이 한 줄은 허브가 맡는다 — rk-v816l «말로 제어» 옛 경로가 같은 말에 또 열지 않게 */
  function ownsText(text) { try { return !!parse(text); } catch (e) { return false; } }
  /* 옛 모듈이 같은 틱에 openView('cctv') 를 불러도 허브 그리드와 겹쳐 열리지 않게 잠시 막는다 */
  function guardOpenView() {
    try {
      var T = window.__talk; if (!T || T.__rk904GuardOpenView || typeof T.openView !== 'function') return;
      var orig = T.openView;
      T.openView = function (name, ctx) {
        if (name === 'cctv' && now() < (HUB.suppressCctvUntil || 0)) { HUB.suppressed = (HUB.suppressed || 0) + 1; return false; }
        return orig.apply(this, arguments);
      };
      T.__rk904GuardOpenView = 1;
    } catch (e) {}
  }

  /* ══════════════════════════════════════════════════════════════════════════
     2. 72번 — 동의서 서명 직행 · 문서 자동 생성
     ══════════════════════════════════════════════════════════════════════════ */
  function openConsentSign() {
    if (window.__rk122 && typeof window.__rk122.openSign === 'function') { window.__rk122.openSign({ from: 'voice904' }); return true; }
    if (window.__rk122 && typeof window.__rk122.open === 'function') {
      window.__rk122.open({ from: 'voice904' });
      try { if (window.__rk122.next) { window.__rk122.next(); window.__rk122.next(); window.__rk122.next(); } } catch (e) {}
      return true;
    }
    toast('동의서를 찾지 못했어요');
    return false;
  }
  /* v906 (86번) — 구난동의서 1/4 · 문서 1/3 원터치 직행 */
  function openConsentStart() {
    if (window.__rk122 && typeof window.__rk122.open === 'function') { window.__rk122.open({ from: 'voice906' }); return true; }
    toast('동의서를 찾지 못했어요');
    return false;
  }
  function openDocStep(doc) {
    if (window.__rk903 && typeof window.__rk903.open === 'function') { window.__rk903.open(doc || 'estimate', { from: 'voice906' }); return true; }
    toast('문서 엔진을 찾지 못했어요');
    return false;
  }
  function docsMake(doc) {
    var D = window.__rk903Docs;
    if (D && typeof D.runByVoice === 'function') {
      try {
        var job = { type: doc, autoSubmit: true, autoDelaySec: 3 };
        Promise.resolve(D.runByVoice(job)).then(function (st) { HUB.lastDocs = { doc: doc, at: now(), step: st && st.step, saved: st && st.saved }; }, function () {});
        return true;
      } catch (e) { HUB.errors.push('903:' + e); }
    }
    /* 호환 스텁 — v903 문서 엔진이 없는 환경 */
    try {
      if (doc === 'annex' && window.__rk877 && typeof window.__rk877.openAnnex === 'function') { window.__rk877.openAnnex(); return true; }
      if ((doc === 'invoice' || doc === 'estimate') && window.__rk877 && typeof window.__rk877.openInvoice === 'function') { window.__rk877.openInvoice(); return true; }
    } catch (e2) {}
    toast('문서 엔진을 찾지 못했어요');
    return false;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     3. 71번 — 레키로드뷰 즉시 오픈 + 도착지 자동 설정 + [지금 TMAP 열기 →]
     ══════════════════════════════════════════════════════════════════════════ */
  function openRoadview(qq) {
    var rk872 = window.__rk872, rk891 = window.__rk891;
    if (!rk872 || typeof rk872.open !== 'function') { toast('레키로드뷰를 찾지 못했어요'); return false; }
    /* 66번 TMAP 보강 재사용 — 내비 앱을 따로 고른 적이 없으면 음성 길안내 기본은 TMAP([지금 TMAP 열기 →]) */
    try { if (!localStorage.getItem('rk872_nav_app_v1') && typeof rk872.selectNav === 'function') rk872.selectNav('tmap'); } catch (eN0) {}
    try { rk872.open(); } catch (e) {}
    var job = { q: clean(qq || ''), norm: '', at: now(), dest: null, nowShown: false, fail: false };
    HUB.lastRoadview = job;
    if (!job.q) return true;
    try { if (rk891 && typeof rk891.norm === 'function') job.norm = rk891.norm(job.q); } catch (e1) {}
    if (!job.norm) job.norm = job.q;
    var inp = id('rk891Q'); if (inp) { try { inp.value = job.norm; } catch (e2) {} }
    try { if (rk891 && typeof rk891.clear === 'function' && false) rk891.clear(); } catch (e3) {}
    if (!rk891 || typeof rk891.search !== 'function') return false;
    Promise.resolve().then(function () { return rk891.search(job.norm); }).then(function (d) {
      if (!d || !isFinite(Number(d.lat)) || !isFinite(Number(d.lng))) { job.fail = true; return; }
      job.dest = { name: d.name, lat: Number(d.lat), lng: Number(d.lng) };
      /* 경로 노선이 그려진 뒤 v902 «[지금 TMAP 열기 →]» 원터치 버튼 노출 */
      setTimeout(function () {
        try {
          var st = rk891.state ? rk891.state() : null;
          if (!st || !st.dest) return;
          if (typeof rk891.showNowBtn === 'function') {
            var ok = rk891.showNowBtn('rk904');
            job.nowShown = !!ok;
          }
        } catch (e4) { HUB.errors.push('now:' + e4); }
      }, 800);
    })['catch'](function (e5) { job.fail = true; HUB.errors.push('search:' + e5); });
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     4. 73번 — 단일 조각 분리 팝업 (요금표 구간 체크 / 서명란 / 견적 계산기 / 내 정보 칸)
     ══════════════════════════════════════════════════════════════════════════ */
  var SL = { open: false, kind: '', fare: { tier: 1, km: 10, night: false, holiday: false }, quote: { amt: '', pct: 0, vat: 'ex' }, sign: { has: false }, info: {}, canvas: null };

  function ensureSliceDom() {
    if (id('rk904Slice')) return id('rk904Slice');
    var el = document.createElement('div');
    el.id = 'rk904Slice'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'rk904SlTitle');
    el.innerHTML =
      '<div class="rk904sl-card" id="rk904SlCard">' +
        '<header class="rk904sl-hd">' +
          '<span class="rk904sl-ic" id="rk904SlIc" aria-hidden="true"></span>' +
          '<div class="rk904sl-tt"><b id="rk904SlTitle"></b><em id="rk904SlSub"></em></div>' +
          '<button type="button" class="rk904sl-x" id="rk904SlX" aria-label="분리 팝업 닫기"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
        '</header>' +
        '<div class="rk904sl-body" id="rk904SlBody"></div>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', onSliceClick);
    el.addEventListener('input', onSliceInput);
    el.addEventListener('change', onSliceInput);
    return el;
  }
  var SL_IC = {
    fare: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
    sign: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h16"/><path d="M5 15c3-6 6-9 8-7s-2 6 1 6 4-4 5-6"/></svg>',
    quote: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9h8M8 13h4M8 17h8"/></svg>',
    info: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="3"/><path d="M7 10h4M7 14h8"/></svg>'
  };

  function sliceBodyHtml(kind) {
    if (kind === 'fare') {
      var t = TIERS[SL.fare.tier - 1] || TIERS[0];
      var chips = TIERS.map(function (x) {
        return '<button type="button" class="rk904-chip' + (x.k === SL.fare.tier ? ' is-on' : '') + '" data-tier="' + x.k + '" aria-pressed="' + (x.k === SL.fare.tier ? 'true' : 'false') + '">' +
          '<b>' + x.lb + '</b><em>' + x.sub + '</em></button>';
      }).join('');
      return '<div class="rk904-fare">' +
        '<div class="rk904-total"><em>총 요금</em><b id="rk904FareTotal">0원</b><span>부가세 포함 · 국토교통부 표준</span></div>' +
        '<div class="rk904-sec"><b>차종</b><span>' + t.lb + ' · ' + t.sub + '</span></div>' +
        '<div class="rk904-chips rk904-tiers" role="group" aria-label="차종 구간">' + chips + '</div>' +
        '<div class="rk904-sec"><b>견인 거리</b><span>10km 기본 포함 · 1km 단위 정밀 (최대 500km)</span></div>' +
        '<div class="rk904-kmrow"><input id="rk904FareKm" class="rk904-kmnum" type="number" inputmode="numeric" min="0" max="500" step="1" value="' + SL.fare.km + '" aria-label="거리 km"><span>km</span>' +
          '<input id="rk904FareRange" class="rk904-range" type="range" min="0" max="500" step="1" value="' + Math.min(500, SL.fare.km) + '" aria-label="거리 슬라이더"></div>' +
        '<div class="rk904-sec"><b>할증</b><span>각 30%</span></div>' +
        '<div class="rk904-chips" role="group" aria-label="할증 선택">' +
          '<button type="button" class="rk904-chip rk904-sur' + (SL.fare.night ? ' is-on' : '') + '" data-s903sur="night" aria-pressed="' + (SL.fare.night ? 'true' : 'false') + '"><b>야간</b><em>30%</em></button>' +
          '<button type="button" class="rk904-chip rk904-sur' + (SL.fare.holiday ? ' is-on' : '') + '" data-s903sur="holiday" aria-pressed="' + (SL.fare.holiday ? 'true' : 'false') + '"><b>휴일</b><em>30%</em></button>' +
        '</div>' +
        '<div class="rk904-rows" id="rk904FareRows"></div>' +
      '</div>';
    }
    if (kind === 'sign') {
      return '<div class="rk904-sign">' +
        '<p class="rk904-signhint" id="rk904SignHint">아래 칸에 손가락으로 서명해 주세요.</p>' +
        '<div class="rk904-sigwrap"><canvas id="rk904Sig" aria-label="전자 서명란"></canvas></div>' +
        '<div class="rk904-row2">' +
          '<button type="button" class="rk904-btn ghost" id="rk904SigClear">다시 쓰기</button>' +
          '<button type="button" class="rk904-btn primary" id="rk904SigDone">서명 완료</button>' +
        '</div>' +
        '<button type="button" class="rk904-btn wide" id="rk904SigGo" hidden>동의서 3/3 서명란으로 이어가기 →</button>' +
      '</div>';
    }
    if (kind === 'quote') {
      return '<div class="rk904-quote">' +
        '<div class="rk904-total"><em>견적 합계</em><b id="rk904QuoteTotal">0원</b><span id="rk904QuoteVatNote">부가세 별도</span></div>' +
        '<div class="rk904-sec"><b>금액</b><span>원</span></div>' +
        '<input id="rk904QuoteAmt" class="rk904-input" type="number" inputmode="numeric" min="0" step="1000" placeholder="예: 350000" value="' + esc(SL.quote.amt) + '" aria-label="금액 원">' +
        '<div class="rk904-sec"><b>할증</b><span>기본 금액에 가산</span></div>' +
        '<div class="rk904-chips" role="group" aria-label="할증 비율">' +
          [0, 10, 20, 30].map(function (p) {
            return '<button type="button" class="rk904-chip rk904-pct' + (SL.quote.pct === p ? ' is-on' : '') + '" data-pct="' + p + '" aria-pressed="' + (SL.quote.pct === p ? 'true' : 'false') + '"><b>' + (p ? p + '%' : '없음') + '</b></button>';
          }).join('') +
        '</div>' +
        '<div class="rk904-sec"><b>부가세</b><span>10%</span></div>' +
        '<div class="rk904-chips" role="group" aria-label="부가세 포함 여부">' +
          '<button type="button" class="rk904-chip rk904-vat' + (SL.quote.vat === 'ex' ? ' is-on' : '') + '" data-vat="ex" aria-pressed="' + (SL.quote.vat === 'ex' ? 'true' : 'false') + '"><b>별도</b><em>+10%</em></button>' +
          '<button type="button" class="rk904-chip rk904-vat' + (SL.quote.vat === 'in' ? ' is-on' : '') + '" data-vat="in" aria-pressed="' + (SL.quote.vat === 'in' ? 'true' : 'false') + '"><b>포함</b><em>총액 기준</em></button>' +
        '</div>' +
        '<div class="rk904-rows" id="rk904QuoteRows"></div>' +
      '</div>';
    }
    if (kind === 'info') {
      var inf = SL.info;
      return '<div class="rk904-info">' +
        '<label class="rk904-fld"><span>차량번호</span><input id="rk904InfoPlate" type="text" maxlength="16" placeholder="예: 82가 0293" value="' + esc(inf.plate || '') + '"></label>' +
        '<label class="rk904-fld"><span>차량(모델)</span><input id="rk904InfoModel" type="text" maxlength="24" placeholder="예: 윙바디" value="' + esc(inf.model || '') + '"></label>' +
        '<label class="rk904-fld"><span>톤수</span><input id="rk904InfoTon" type="text" inputmode="decimal" maxlength="6" placeholder="예: 5" value="' + esc(inf.ton || '') + '"></label>' +
        '<label class="rk904-fld"><span>전화번호</span><input id="rk904InfoTel" type="tel" maxlength="16" placeholder="010-0000-0000" value="' + esc(inf.tel || '') + '"></label>' +
        '<button type="button" class="rk904-btn primary wide" id="rk904InfoSave">저장</button>' +
      '</div>';
    }
    return '';
  }

  function paintFare() {
    var f = SL.fare, t = TIERS[f.tier - 1] || TIERS[0];
    /* v926 (실폰 추가지시) — 최대 100 → 500km · 초과거리 1km 단위 정밀 계산(표준 요금 계산서와 동일 기준) */
    var km = clamp(f.km, 0, 500);
    var extraKm = km <= 10 ? 0 : Math.round(km - 10);
    var steps = extraKm / 10;                       /* 10km 구간 환산(표시용) */
    var base = t.base, extra = extraKm > 0 ? Math.round((extraKm * t.per10) / 10) : 0, sub = base + extra;
    var nAdd = f.night ? Math.round(sub * 0.3) : 0;
    var hAdd = f.holiday ? Math.round(sub * 0.3) : 0;
    var total = sub + nAdd + hAdd;
    var tt = id('rk904FareTotal'); if (tt) tt.textContent = won(total);
    var rows = id('rk904FareRows');
    if (rows) {
      rows.innerHTML =
        '<div><span>' + t.lb + ' · 10km 기본요금</span><b>' + won(base) + '</b></div>' +
        (extraKm > 0
          ? '<div><span>추가 ' + extraKm + 'km (총 ' + km + 'km · 10km당 ' + won(t.per10) + ')</span><b>' + won(extra) + '</b></div>'
          : '<div><span>추가 거리 없음 (기본 10km 포함)</span><b>+0원</b></div>') +
        (f.night ? '<div><span>야간 30% 할증</span><b>+' + won(nAdd) + '</b></div>' : '') +
        (f.holiday ? '<div><span>휴일 30% 할증</span><b>+' + won(hAdd) + '</b></div>' : '') +
        '<div class="is-sum"><span>합계 (부가세 포함)</span><b>' + won(total) + '</b></div>';
    }
    SL.fareOut = { tier: f.tier, km: km, extraKm: extraKm, steps: steps, base: base, extra: extra, night: nAdd, holiday: hAdd, total: total, vatIncluded: true, supply: Math.round(total / 1.1), vat: total - Math.round(total / 1.1), maxKm: 500 };
    return SL.fareOut;
  }
  function paintQuote() {
    var q2 = SL.quote, amt = Math.max(0, Math.round(num(q2.amt)));
    var sur = Math.round(amt * (q2.pct || 0) / 100), sub = amt + sur;
    var vat = q2.vat === 'ex' ? Math.round(sub * 0.1) : Math.round(sub - sub / 1.1);
    var total = q2.vat === 'ex' ? sub + vat : sub;
    var tt = id('rk904QuoteTotal'); if (tt) tt.textContent = won(total);
    var vn = id('rk904QuoteVatNote'); if (vn) vn.textContent = q2.vat === 'ex' ? '부가세 별도' : '부가세 포함';
    var rows = id('rk904QuoteRows');
    if (rows) {
      rows.innerHTML =
        '<div><span>기본 금액</span><b>' + won(amt) + '</b></div>' +
        (q2.pct ? '<div><span>할증 ' + q2.pct + '%</span><b>+' + won(sur) + '</b></div>' : '<div><span>할증 없음</span><b>+0원</b></div>') +
        '<div><span>부가세 10% (' + (q2.vat === 'ex' ? '별도' : '포함') + ')</span><b>' + won(vat) + '</b></div>' +
        '<div class="is-sum"><span>합계 (' + (q2.vat === 'ex' ? '부가세 별도' : '부가세 포함') + ')</span><b>' + won(total) + '</b></div>';
    }
    SL.quoteOut = { amt: amt, pct: q2.pct, sur: sur, vat: vat, total: total };
    return SL.quoteOut;
  }
  function initSignCanvas() {
    var cv = id('rk904Sig'); if (!cv) return false;
    var wrap = cv.parentNode; if (!wrap) return false;
    var w = Math.max(200, Math.round(wrap.clientWidth || 300));
    var h = Math.max(120, Math.round(wrap.clientHeight || 170));
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    var ctx = cv.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineWidth = 3.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0b2a45';
    var drawing = false, last = null;
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    cv.addEventListener('pointerdown', function (e) {
      e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (e0) {}
      drawing = true; last = pos(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(last.x + 0.01, last.y + 0.01); ctx.stroke();
      SL.sign.has = true;
      var hint = id('rk904SignHint'); if (hint) { hint.textContent = '서명하고 있어요…'; hint.classList.remove('is-miss'); }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!drawing) return; e.preventDefault();
      var p = pos(e);
      ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      last = p; SL.sign.has = true;
    });
    var end = function () { drawing = false; last = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end); cv.addEventListener('pointerleave', end);
    SL.canvas = cv;
    return true;
  }
  function clearSign() {
    var cv = id('rk904Sig'); if (!cv) return;
    try { var ctx = cv.getContext('2d'); ctx.clearRect(0, 0, cv.width, cv.height); } catch (e) {}
    SL.sign.has = false; HUB.lastSign = '';
    var hint = id('rk904SignHint'); if (hint) { hint.textContent = '아래 칸에 손가락으로 서명해 주세요.'; hint.classList.remove('is-miss', 'is-ok'); }
    var go = id('rk904SigGo'); if (go) go.hidden = true;
  }
  function signDone() {
    if (!SL.sign.has) {
      var hint = id('rk904SignHint'); if (hint) { hint.textContent = '먼저 아래 칸에 서명해 주세요.'; hint.classList.add('is-miss'); }
      pulse(12); return false;
    }
    var cv = id('rk904Sig');
    try { HUB.lastSign = cv ? cv.toDataURL('image/png') : ''; } catch (e) { HUB.lastSign = ''; }
    var hint2 = id('rk904SignHint'); if (hint2) { hint2.textContent = '서명 완료 — 동의서 3/3 서명란으로 바로 이어갈 수 있어요.'; hint2.classList.add('is-ok'); hint2.classList.remove('is-miss'); }
    var go = id('rk904SigGo'); if (go) go.hidden = false;
    pulse(); return true;
  }
  function prefillInfo() {
    var veh = {}, tel = '';
    try { if (window.__rk101 && typeof window.__rk101.getAutoFill === 'function') { var af = window.__rk101.getAutoFill(); veh = (af && af.vehicle) || {}; tel = af.tel || af.phone || ''; } } catch (e) {}
    SL.info = { plate: veh.plate || '', model: veh.model || '', ton: veh.ton || '', tel: tel || '' };
  }
  function saveInfo() {
    var plate = clean((id('rk904InfoPlate') || {}).value || '');
    var model = clean((id('rk904InfoModel') || {}).value || '');
    var ton = clean((id('rk904InfoTon') || {}).value || '').replace(/[^0-9.]/g, '');
    var tel = clean((id('rk904InfoTel') || {}).value || '');
    var ok = false;
    try {
      if (window.__rk101 && typeof window.__rk101.applyScan === 'function') {
        if (plate || model || ton) ok = window.__rk101.applyScan('car', { plate: plate, model: model, ton: ton }) || ok;
        if (tel) ok = window.__rk101.applyScan('card', { phone: tel }) || ok;
      }
    } catch (e) { HUB.errors.push('info:' + e); }
    SL.info = { plate: plate, model: model, ton: ton, tel: tel };
    SL.infoSaved = { at: now(), ok: !!ok, plate: plate, model: model, ton: ton, tel: tel };
    toast(ok ? '내 정보에 저장했어요' : '저장할 내용을 확인해 주세요');
    pulse();
    return SL.infoSaved;
  }

  function onSliceInput(e) {
    var t = e.target; if (!t) return;
    if (t.id === 'rk904FareKm') {
      SL.fare.km = clamp(parseInt(digits(t.value) || '0', 10), 0, 500);
      var rg = id('rk904FareRange'); if (rg) rg.value = String(Math.min(500, SL.fare.km));
      paintFare(); return;
    }
    if (t.id === 'rk904FareRange') {
      SL.fare.km = clamp(parseInt(t.value, 10) || 0, 0, 500);
      var kn = id('rk904FareKm'); if (kn) kn.value = String(SL.fare.km);
      paintFare(); return;
    }
    if (t.id === 'rk904QuoteAmt') {
      SL.quote.amt = digits(t.value); paintQuote(); return;
    }
  }
  function onSliceClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t === id('rk904Slice') || t.closest('#rk904SlX')) { e.preventDefault(); closeSlice(false); return; }
    var tier = t.closest('[data-tier]');
    if (tier) {
      SL.fare.tier = clamp(parseInt(tier.getAttribute('data-tier'), 10) || 1, 1, 5);
      qa('#rk904Slice .rk904-chip[data-tier]').forEach(function (b) { var on = parseInt(b.getAttribute('data-tier'), 10) === SL.fare.tier; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      var subEl = q('#rk904Slice .rk904-sec span'); if (subEl) { var tt = TIERS[SL.fare.tier - 1]; subEl.textContent = tt.lb + ' · ' + tt.sub; }
      paintFare(); pulse(); return;
    }
    var sur = t.closest('[data-s903sur]');
    if (sur) {
      var k = sur.getAttribute('data-s903sur');
      if (k === 'night' || k === 'holiday') { SL.fare[k] = !SL.fare[k]; sur.classList.toggle('is-on', SL.fare[k]); sur.setAttribute('aria-pressed', SL.fare[k] ? 'true' : 'false'); paintFare(); pulse(); }
      return;
    }
    if (t.closest('#rk904SigClear')) { e.preventDefault(); clearSign(); pulse(); return; }
    if (t.closest('#rk904SigDone')) { e.preventDefault(); signDone(); return; }
    if (t.closest('#rk904SigGo')) {
      e.preventDefault();
      closeSlice(false);
      setTimeout(function () { openConsentSign(); }, 90);
      return;
    }
    var pct = t.closest('[data-pct]');
    if (pct) {
      SL.quote.pct = parseInt(pct.getAttribute('data-pct'), 10) || 0;
      qa('#rk904Slice .rk904-pct').forEach(function (b) { var on = parseInt(b.getAttribute('data-pct'), 10) === SL.quote.pct; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      paintQuote(); pulse(); return;
    }
    var vat = t.closest('[data-vat]');
    if (vat) {
      SL.quote.vat = vat.getAttribute('data-vat') === 'in' ? 'in' : 'ex';
      qa('#rk904Slice .rk904-vat').forEach(function (b) { var on = b.getAttribute('data-vat') === SL.quote.vat; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      paintQuote(); pulse(); return;
    }
    if (t.closest('#rk904InfoSave')) { e.preventDefault(); saveInfo(); return; }
  }

  function openSlice(kind) {
    if (!SLICE_META[kind]) kind = 'fare';
    var el = ensureSliceDom();
    SL.open = true; SL.kind = kind;
    id('rk904SlTitle').textContent = SLICE_META[kind].title;
    id('rk904SlSub').textContent = SLICE_META[kind].sub;
    id('rk904SlIc').innerHTML = SL_IC[kind] || '';
    if (kind === 'fare') SL.fare.km = clamp(SL.fare.km || 10, 0, 500);
    if (kind === 'info') prefillInfo();
    id('rk904SlBody').innerHTML = sliceBodyHtml(kind);
    el.hidden = false;
    el.setAttribute('data-kind', kind);
    H.classList.add('rk904sl-on');
    stkPush(STK.slice, function () { closeSlice(true); });
    if (kind === 'fare') paintFare();
    if (kind === 'quote') paintQuote();
    if (kind === 'sign') { SL.sign.has = false; SL.canvas = null; requestAnimationFrame(function () { initSignCanvas(); }); }
    SL.lastOpenAt = now();
    try { window.__rk904SliceLast = { kind: kind, at: now() }; } catch (e) {}
    pulse();
    return true;
  }
  function closeSlice(fromPop) {
    var el = id('rk904Slice'); if (!el || el.hidden) { SL.open = false; return false; }
    el.hidden = true; SL.open = false;
    H.classList.remove('rk904sl-on');
    if (!fromPop) stkRemove(STK.slice);
    return true;
  }

  /* ══════════════════════════════════════════════════════════════════════════
     5. 70번 — 말로 CCTV 개수 지정 멀티뷰 그리드
     ══════════════════════════════════════════════════════════════════════════ */
  var CV = {
    open: false, n: 0, cols: 2, seq: 0, point: null, items: [], pool: [], used: {},
    tiles: [], io: null, live: {}, pending: {}, fsIdx: -1, glitchN: 0, swaps: 0, retries: 0,
    tick: 0, status: 'idle', cap: 4, lastMsg: ''
  };
  function isWide() { return (window.innerWidth || 400) >= 900; }
  function cvCap() { return isWide() ? 6 : 4; }
  function cvCols(n) {
    if (n <= 1) return 1;                      /* 1개 = 한 칸 가득 */
    if (!isWide()) return 2;                    /* 2개=1×2 · 4개=2×2 · 6개=2×3 · 10개=2×5 */
    if (n <= 2) return 2;
    if (n <= 4) return 2;
    if (n <= 6) return 3;
    return 4;
  }
  function ensureCctvDom() {
    if (id('rk904Cctv')) return id('rk904Cctv');
    var el = document.createElement('div');
    el.id = 'rk904Cctv'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'CCTV 여러 화면 보기');
    el.innerHTML =
      '<header class="rk904cv-hd">' +
        '<button type="button" class="rk904cv-hbtn" id="rk904CvBack" aria-label="CCTV 그리드 닫기"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
        '<div class="rk904cv-tt"><b id="rk904CvTitle">CCTV 멀티뷰</b><em id="rk904CvSub">내 주변 실시간 도로 CCTV 찾는 중…</em></div>' +
        '<button type="button" class="rk904cv-hbtn" id="rk904CvRe" aria-label="CCTV 다시 불러오기"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 6.3"/><path d="M20 4v7h-7"/></svg></button>' +
      '</header>' +
      '<div class="rk904cv-grid" id="rk904CvGrid"></div>' +
      '<div class="rk904cv-empty" id="rk904CvEmpty" hidden>' +
        '<b id="rk904CvEmptyT">주변 실시간 도로 CCTV를 찾지 못했어요</b>' +
        '<p id="rk904CvEmptyS">위치 권한과 통신 상태를 확인한 뒤 다시 시도해 주세요.</p>' +
        '<button type="button" id="rk904CvEmptyRe" class="rk904-btn primary">↻ 다시 시도</button>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', onCctvClick);
    return el;
  }
  function onCctvClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk904CvBack')) { e.preventDefault(); if (CV.fsIdx >= 0) exitTileFs(); else closeCctv(false); return; }
    if (t.closest('#rk904CvRe') || t.closest('#rk904CvEmptyRe')) { e.preventDefault(); CV.retries++; startCctvLoad(CV.n); return; }
    if (t.closest('.rk904cv-re')) { e.preventDefault(); var rb = t.closest('.rk904cv-re'); var ti = parseInt(rb.getAttribute('data-re'), 10); if (ti >= 0) { deactivateTile(ti, false); activateTile(ti); } return; }
    if (t.closest('.rk904cv-fsx')) { e.preventDefault(); exitTileFs(); return; }
    var tile = t.closest('.rk904cv-tile');
    if (tile) { e.preventDefault(); var ix = parseInt(tile.getAttribute('data-i'), 10); if (ix >= 0) enterTileFs(ix); return; }
  }

  function geoPoint(cb) {
    try {
      var C = window.rkCctv;
      if (C && C.point && isFinite(Number(C.point.lat)) && isFinite(Number(C.point.lng)) && Math.abs(C.point.lat) > 0.001) { cb({ lat: Number(C.point.lat), lng: Number(C.point.lng) }); return; }
    } catch (e0) {}
    try {
      var st = window.__rk872 && window.__rk872.state ? window.__rk872.state() : null;
      var pos = st && st.pos ? st.pos : null;
      if (pos && isFinite(Number(pos.lat)) && isFinite(Number(pos.lng)) && Math.abs(pos.lat) > 0.001) { cb({ lat: Number(pos.lat), lng: Number(pos.lng) }); return; }
    } catch (e1) {}
    if (!navigator.geolocation) { cb(null); return; }
    var done = false;
    var fin = function (p) { if (done) return; done = true; cb(p); };
    var tm = setTimeout(function () { fin(null); }, 7000);
    try {
      navigator.geolocation.getCurrentPosition(function (pos) {
        clearTimeout(tm);
        var la = Number(pos.coords.latitude), ln = Number(pos.coords.longitude);
        if (isFinite(la) && isFinite(ln) && Math.abs(la) > 0.001) {
          try { var C2 = window.rkCctv; if (C2) C2.point = { lat: la, lng: ln, label: '현위치', fresh: 1 }; } catch (e2) {}
          fin({ lat: la, lng: ln });
        } else fin(null);
      }, function () { clearTimeout(tm); fin(null); }, { enableHighAccuracy: true, timeout: 6500, maximumAge: 20000 });
    } catch (e3) { clearTimeout(tm); fin(null); }
  }
  function fetchRoad(road, p, radius, seq) {
    var url = API + '/api/cctv?lat=' + encodeURIComponent(Number(p.lat).toFixed(5)) + '&lng=' + encodeURIComponent(Number(p.lng).toFixed(5)) +
      '&radiusKm=' + radius + '&limit=12&road=' + road + '&rk904=1&_=' + now();
    var ctl = null; try { if (typeof AbortController === 'function') ctl = new AbortController(); } catch (e) {}
    var tm = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e1) {} }, 12000);
    return fetch(url, { cache: 'no-store', signal: ctl ? ctl.signal : undefined }).then(function (r) {
      clearTimeout(tm); return r && r.ok ? r.json() : null;
    }).then(function (j) {
      if (seq !== CV.seq) return [];
      var arr = (j && j.ok !== false && Array.isArray(j.items)) ? j.items : [];
      return arr.filter(function (it) { return it && it.stream && it.name; }).map(function (it) {
        return { name: String(it.name), road: String(it.road || road), lat: Number(it.lat), lng: Number(it.lng), distKm: (it.distKm != null ? Number(it.distKm) : null), kind: (it.kind || (it.format === 'HLS' ? 'hls' : 'img')), stream: String(it.stream) };
      });
    })['catch'](function () { clearTimeout(tm); return []; });
  }
  function mergeItems(lists) {
    var seen = {}, out = [], i, j;
    for (j = 0; j < lists.length; j++) {
      var arr = lists[j] || [];
      for (i = 0; i < arr.length; i++) {
        var it = arr[i]; if (!it || seen[it.name]) continue;
        seen[it.name] = 1; out.push(it);
      }
    }
    out.sort(function (a, b) { var da = a.distKm == null ? 1e9 : a.distKm, db = b.distKm == null ? 1e9 : b.distKm; return da - db; });
    return out;
  }
  function paintCctvSub() {
    var sub = id('rk904CvSub');
    if (sub) sub.textContent = (CV.status === 'loading') ? '내 주변 실시간 도로 CCTV 찾는 중…' : (CV.status === 'empty' ? '주변에 실시간 도로 CCTV가 없어요' : ('내 주변 CCTV ' + CV.items.length + '곳 · 보이는 칸부터 재생 · 동시 최대 ' + CV.cap + '개'));
  }
  function startCctvLoad(n) {
    var seq = ++CV.seq;
    CV.status = 'loading'; CV.items = []; CV.pool = []; CV.used = {};
    var grid = id('rk904CvGrid'); if (grid) grid.innerHTML = '';
    CV.tiles = []; CV.live = {}; CV.pending = {}; CV.fsIdx = -1;
    var em = id('rk904CvEmpty'); if (em) em.hidden = true;
    paintCctvSub();
    geoPoint(function (p) {
      if (seq !== CV.seq) return;
      if (!p) { CV.status = 'empty'; CV.lastMsg = 'needloc'; paintCctvSub(); showCctvEmpty('위치를 확인할 수 없어요', '위치 권한을 허용하거나 잠시 뒤 다시 시도해 주세요.'); return; }
      CV.point = p;
      Promise.all([fetchRoad('hw', p, 15, seq), fetchRoad('rd', p, 15, seq)]).then(function (res) {
        if (seq !== CV.seq) return;
        var pool = mergeItems(res);
        var next = function () {
          if (seq !== CV.seq) return;
          if (pool.length < n) {
            /* 반경을 넓혀 더 모은다 (30km → 45km) */
            var r2 = pool.length ? 30 : 30;
            return Promise.all([fetchRoad('hw', p, r2, seq), fetchRoad('rd', p, r2, seq)]).then(function (res2) {
              if (seq !== CV.seq) return;
              pool = mergeItems([pool, res2[0] || [], res2[1] || []]);
              if (pool.length < n && pool.length > 0) {
                return Promise.all([fetchRoad('hw', p, 45, seq), fetchRoad('rd', p, 45, seq)]).then(function (res3) {
                  pool = mergeItems([pool, res3[0] || [], res3[1] || []]);
                });
              }
            });
          }
        };
        return Promise.resolve().then(next).then(function () {
          if (seq !== CV.seq) return;
          CV.pool = pool.slice();
          if (!pool.length) { CV.status = 'empty'; CV.lastMsg = 'empty'; paintCctvSub(); showCctvEmpty('주변 실시간 도로 CCTV를 찾지 못했어요', '잠시 뒤 [↻ 다시 시도]를 눌러 주세요.'); return; }
          CV.items = pool.slice(0, Math.min(n, pool.length));
          CV.status = 'ok';
          renderCctvTiles();
          paintCctvSub();
        });
      });
    });
  }
  function showCctvEmpty(t, s) {
    var e = id('rk904CvEmpty'); if (!e) return;
    e.hidden = false;
    var tt = id('rk904CvEmptyT'), ss = id('rk904CvEmptyS');
    if (tt) tt.textContent = t; if (ss) ss.textContent = s;
  }
  function shortName(n) {
    var s = String(n || '').replace(/^\[[^\]]*\]\s*/, '').trim();
    return s || String(n || 'CCTV');
  }
  function roadLabel(it) {
    var nm = String(it.name || '');
    var m = nm.match(/^\[([^\]]+)\]/);
    var rd = it.road === 'rd' || /국도/.test(nm) ? '국도' : '고속도로';
    return rd + (m ? (' · ' + m[1]) : '');
  }
  function renderCctvTiles() {
    var grid = id('rk904CvGrid'); if (!grid) return;
    CV.cap = cvCap();
    CV.cols = cvCols(CV.items.length || CV.n);
    grid.style.gridTemplateColumns = 'repeat(' + CV.cols + ', minmax(0, 1fr))';
    var h = '';
    for (var i = 0; i < CV.items.length; i++) {
      var it = CV.items[i];
      h += '<div class="rk904cv-tile" data-i="' + i + '" role="button" tabindex="0" aria-label="' + esc(shortName(it.name) + ' · ' + (it.distKm != null ? it.distKm + 'km' : '') + ' — 누르면 크게 보기') + '">' +
        '<video class="rk904cv-v" playsinline muted preload="none" aria-hidden="true"></video>' +
        '<img class="rk904cv-snap" alt="" hidden draggable="false">' +
        '<div class="rk904cv-top"><em class="rk904cv-road">' + esc(roadLabel(it)) + '</em><span class="rk904cv-dist">' + (it.distKm != null ? esc(it.distKm + 'km') : '') + '</span></div>' +
        '<b class="rk904cv-nm">' + esc(shortName(it.name)) + '</b>' +
        '<span class="rk904cv-st">보이면 자동 연결</span>' +
        '<span class="rk904cv-num" aria-hidden="true">' + (i + 1) + '</span>' +
        '<button type="button" class="rk904cv-re" data-re="' + i + '" hidden aria-label="이 칸 다시 연결">↻ 다시 시도</button>' +
        '<button type="button" class="rk904cv-fsx" aria-label="크게 보기 닫기">✕</button>' +
      '</div>';
    }
    grid.innerHTML = h;
    CV.tiles = qa('.rk904cv-tile', grid).map(function (el, i) {
      return { i: i, el: el, v: q('.rk904cv-v', el), snap: q('.rk904cv-snap', el), st: q('.rk904cv-st', el), re: q('.rk904cv-re', el), nm: q('.rk904cv-nm', el),
        item: CV.items[i], h: null, live: false, retryT: 0, errN: 0, queued: 0, hasSnap: false, dead: false };
    });
    CV.live = {}; CV.pending = {};
    installCctvIo();
    if (!CV.tick) CV.tick = setInterval(cctvTick, 1500);
    setTimeout(applyLive, 60);
  }
  function installCctvIo() {
    if (CV.io) { try { CV.io.disconnect(); } catch (e0) {} CV.io = null; }
    var grid = id('rk904CvGrid'); if (!grid || !window.IntersectionObserver) return;
    try {
      CV.io = new IntersectionObserver(function () { scheduleApply(); }, { root: grid, rootMargin: '0px', threshold: [0, 0.35, 0.7] });
      CV.tiles.forEach(function (t) { try { CV.io.observe(t.el); } catch (e1) {} });
    } catch (e2) { CV.io = null; }
  }
  var applyT = 0;
  function scheduleApply() {
    if (applyT) return;
    applyT = setTimeout(function () { applyT = 0; applyLive(); }, 60);
  }
  function visibleTileIdx() {
    var grid = id('rk904CvGrid'); if (!grid) return [];
    var gr = grid.getBoundingClientRect();
    var out = [];
    for (var i = 0; i < CV.tiles.length; i++) {
      var t = CV.tiles[i]; if (!t || !t.el) continue;
      var r = t.el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) continue;
      var visH = Math.min(gr.bottom, r.bottom) - Math.max(gr.top, r.top);
      var ratio = visH / Math.max(1, r.height);
      if (ratio >= 0.35) out.push({ i: i, top: r.top });
    }
    out.sort(function (a, b) { return a.top - b.top; });
    return out.map(function (x) { return x.i; });
  }
  function applyLive() {
    if (!CV.open) return;
    var cap = cvCap(); CV.cap = cap;
    var vis = visibleTileIdx();
    if (CV.fsIdx >= 0) vis = [CV.fsIdx];
    var want = vis.slice(0, cap), wm = {}, vm = {};
    want.forEach(function (i) { wm[i] = 1; });
    vis.forEach(function (i) { vm[i] = 1; });
    Object.keys(CV.live).forEach(function (k) { var i = Number(k); if (!wm[i]) deactivateTile(i, true); });
    /* 대기 문구 정직하게: 보이지만 차례 밖 = «대기 · 차례 오면 연결» / 화면 밖 = «보이면 자동 연결» */
    CV.tiles.forEach(function (t, i) {
      if (!t || t.live || wm[i] || t.retryT) return;
      if (t.st) {
        var tx = vm[i] ? '대기 · 차례 오면 연결' : (t.hasSnap ? '화면 밖 · 대기' : '보이면 자동 연결');
        if (t.st.textContent !== tx) t.st.textContent = tx;
        if (t.st.hidden) t.st.hidden = false;
      }
    });
    want.forEach(function (i) { if (!CV.live[i] && !CV.pending[i]) { CV.pending[i] = 1; setTimeout(function () { CV.pending[i] = 0; if (CV.open && want.indexOf(i) >= 0) activateTile(i); }, 120); } });
  }
  function tileSet(it, state) {
    var t = CV.tiles[it]; if (!t) return;
    if (t.st) { if (state.text) { t.st.textContent = state.text; t.st.hidden = false; } else t.st.hidden = true; }
    try { t.el.classList.toggle('is-live', !!state.live); t.el.classList.toggle('is-wait', !state.live); t.el.classList.toggle('is-dead', !!state.dead); } catch (e) {}
    if (t.re) t.re.hidden = !state.dead;
  }
  function attachStream(t) {
    var it = t.item; if (!it || !it.stream) { tileSet(t.i, { text: '영상 없음', live: false, dead: true }); return; }
    tileSet(t.i, { text: '영상 연결 중…', live: false, dead: false });
    if (t.snap) t.snap.hidden = true;
    if (it.kind === 'img' || /\.(jpe?g|png|gif)(\?|$)/i.test(it.stream)) {
      /* 스틸 이미지형 스트림 */
      if (!t.snap) return;
      t.snap.onload = function () { t.live = true; CV.live[t.i] = 1; tileSet(t.i, { text: '', live: true }); };
      t.snap.onerror = function () { t.errN++; CV.live[t.i] = 0; delete CV.live[t.i]; tileSet(t.i, { text: '영상이 나오지 않아요 · 다시 연결', live: false, dead: true }); scheduleRetry(t.i, 2600); };
      t.snap.src = it.stream + (it.stream.indexOf('?') >= 0 ? '&' : '?') + 't=' + now();
      return;
    }
    var v = t.v; if (!v) return;
    try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e0) {}
    if (t.h) { try { t.h.destroy(); } catch (e1) {} t.h = null; }
    if (!t.hooked) {
      t.hooked = 1;
      v.addEventListener('playing', function () { t.live = true; t.errN = 0; t.dead = false; CV.live[t.i] = 1; tileSet(t.i, { text: '', live: true }); });
      v.addEventListener('error', function () { t.errN++; CV.live[t.i] = 0; t.dead = true; tileSet(t.i, { text: '영상이 나오지 않아요 · 다시 연결', live: false, dead: true }); scheduleRetry(t.i, 2600); });
    }
    function tryPlay() { try { v.loop = true; var pr = v.play(); if (pr && pr['catch']) pr['catch'](function () {}); } catch (e2) {} }
    var src = it.stream;
    if (it.kind !== 'hls') { try { v.src = src + (src.indexOf('?') >= 0 ? '&' : '?') + 't=' + now(); tryPlay(); } catch (e3) {} return; }
    if (v.canPlayType && v.canPlayType('application/vnd.apple.mpegurl')) { try { v.src = src; tryPlay(); } catch (e4) {} return; }
    function withHls(cb) {
      if (window.Hls) { cb(); return; }
      var s = document.createElement('script'); s.src = 'assets/hls.min.js?v=557'; s.async = true; s.onload = cb; s.onerror = cb; document.head.appendChild(s);
    }
    withHls(function () {
      if (!CV.open || !CV.tiles[t.i] || CV.tiles[t.i].item !== it) return;
      if (!window.Hls || !window.Hls.isSupported()) { try { v.src = src; tryPlay(); } catch (e5) {} return; }
      try {
        var h = new window.Hls({ enableWorker: true, lowLatencyMode: false, maxBufferLength: 14, backBufferLength: 10, liveSyncDurationCount: 4, liveMaxLatencyDurationCount: 14, manifestLoadingTimeOut: 12000, fragLoadingTimeOut: 18000, manifestLoadingMaxRetry: 1, fragLoadingMaxRetry: 2 });
        t.h = h;
        h.on(window.Hls.Events.ERROR, function (ev, d) {
          if (!(d && d.fatal)) return;
          t.errN++; t.dead = true; CV.live[t.i] = 0;
          tileSet(t.i, { text: '영상이 나오지 않아요 · 다시 연결', live: false, dead: true });
          scheduleRetry(t.i, 2600);
        });
        h.on(window.Hls.Events.MANIFEST_PARSED, function () { tryPlay(); });
        h.attachMedia(v); h.loadSource(src); h.startLoad(); tryPlay();
      } catch (e6) { try { v.src = src; tryPlay(); } catch (e7) {} }
    });
  }
  function scheduleRetry(i, ms) {
    var t = CV.tiles[i]; if (!t) return;
    if (t.retryT) clearTimeout(t.retryT);
    t.retryT = setTimeout(function () {
      t.retryT = 0;
      if (!CV.open || !CV.tiles[i] || CV.tiles[i] !== t) return;
      var vis = CV.fsIdx >= 0 ? [CV.fsIdx] : visibleTileIdx();
      if (vis.indexOf(i) < 0) return;     /* 화면 밖이면 재연결하지 않는다 */
      deactivateTile(i, false);
      activateTile(i);
    }, ms || 6000);
  }
  function activateTile(i) {
    var t = CV.tiles[i]; if (!t || !t.item) return false;
    if (CV.live[i] || t.live) return false;
    if (t.retryT) { clearTimeout(t.retryT); t.retryT = 0; }
    attachStream(t);
    return true;
  }
  function captureSnap(t) {
    try {
      var v = t.v;
      if (!v || v.readyState < 2 || !v.videoWidth) return false;
      var w = 320, h = Math.round(320 * (v.videoHeight / v.videoWidth)) || 180;
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(v, 0, 0, w, h);
      var url = cv.toDataURL('image/jpeg', 0.6);
      if (url && url.length > 200 && t.snap) { t.snap.src = url; t.snap.hidden = false; t.hasSnap = true; return true; }
    } catch (e) {}
    return false;
  }
  function deactivateTile(i, snap) {
    var t = CV.tiles[i]; if (!t) return;
    if (t.retryT) { clearTimeout(t.retryT); t.retryT = 0; }
    if (snap && t.live) { try { captureSnap(t); } catch (e0) {} }
    if (t.h) { try { t.h.destroy(); } catch (e1) {} t.h = null; }
    try { if (t.v) { t.v.pause(); t.v.removeAttribute('src'); t.v.load(); } } catch (e2) {}
    if (t.snap && t.snap.onload) { t.snap.onload = null; t.snap.onerror = null; }
    t.live = false; delete CV.live[i];
    if (t.snap && !t.hasSnap) t.snap.hidden = true;
    if (t.hasSnap) tileSet(t.i, { text: '화면 밖 · 대기', live: false });
    else tileSet(t.i, { text: '보이면 자동 연결', live: false });
  }
  function cctvTick() {
    if (!CV.open) return;
    var G = window.__rk900Glitch;
    if (typeof G !== 'function') return;
    /* 한 번에 한 칸씩 순환 점검 — drawImage 가 여러 칸 동시에 돌지 않게(발열·디코더 부담 최소) */
    var liveKeys = Object.keys(CV.live).filter(function (k) { return CV.live[k]; });
    if (!liveKeys.length) return;
    CV.tickI = ((CV.tickI || 0) + 1) % liveKeys.length;
    var i = Number(liveKeys[CV.tickI]);
    {
      var t = CV.tiles[i]; if (!t || !t.live) return;
      if (!t.v || t.item.kind === 'img') return;
      if (t.v.readyState < 2 || !t.v.videoWidth) return;
      var gf = null; try { gf = G(t.v); } catch (e0) {}
      if (gf && gf.glitch) {
        CV.glitchN++; HUB.glitch.n++; HUB.glitch.last = { i: i, from: t.item.name, at: now(), info: gf };
        try { window.__rk904Glitch = { n: CV.glitchN, from: t.item.name, info: gf, at: now() }; } catch (e1) {}
        deactivateTile(i, false);
        /* 보라 세로줄 카메라 → 다음 후보로 교체 (없으면 같은 카메라 2초 뒤 재시도) */
        var next = nextCandidate(t.item.name);
        if (next) { CV.swaps++; t.item = next; if (t.nm) t.nm.textContent = shortName(next.name);
          try { var rdE = t.el.querySelector('.rk904cv-road'); if (rdE) rdE.textContent = roadLabel(next); var dsE = t.el.querySelector('.rk904cv-dist'); if (dsE) dsE.textContent = next.distKm != null ? (next.distKm + 'km') : ''; } catch (eR) {}
          tileSet(i, { text: '보라색 줄 감지 → 다른 카메라 연결', live: false }); scheduleRetry(i, 400); }
        else scheduleRetry(i, 2000);
      }
    }
  }
  function nextCandidate(badName) {
    for (var i = 0; i < CV.pool.length; i++) {
      var it = CV.pool[i];
      if (!it || it.name === badName) continue;
      var used = false;
      for (var j = 0; j < CV.tiles.length; j++) if (CV.tiles[j] && CV.tiles[j].item && CV.tiles[j].item.name === it.name) { used = true; break; }
      if (!used) return it;
    }
    return null;
  }
  function enterTileFs(i) {
    var t = CV.tiles[i]; if (!t) return;
    CV.fsIdx = i;
    var root = id('rk904Cctv'); if (root) root.classList.add('is-fs');
    CV.tiles.forEach(function (x) { x.el.classList.toggle('is-fs', x.i === i); });
    var grid = id('rk904CvGrid'); if (grid) grid.style.gridTemplateColumns = 'minmax(0, 1fr)';
    stkPush(STK.fs, function () { exitTileFs(true); });
    var sub = id('rk904CvSub'); if (sub) sub.textContent = shortName(t.item.name) + ' · 크게 보기';
    pulse();
    setTimeout(applyLive, 40);
  }
  function exitTileFs(fromPop) {
    if (CV.fsIdx < 0) return false;
    CV.fsIdx = -1;
    var root = id('rk904Cctv'); if (root) root.classList.remove('is-fs');
    CV.tiles.forEach(function (x) { x.el.classList.remove('is-fs'); });
    var grid = id('rk904CvGrid'); if (grid) grid.style.gridTemplateColumns = 'repeat(' + CV.cols + ', minmax(0, 1fr))';
    if (!fromPop) { stkRemove(STK.fs); if (stkHas(STK.cctv)) { /* 그리드 겹은 그대로 */ } }
    paintCctvSub();
    setTimeout(applyLive, 40);
    return true;
  }
  function openCctv(n) {
    n = clamp(parseInt(n, 10) || 4, 1, 12);
    ensureCctvDom();
    var el = id('rk904Cctv');
    if (CV.open && CV.n === n && CV.status === 'ok') { return true; }
    CV.open = true; CV.n = n; CV.fsIdx = -1;
    el.hidden = false; H.classList.add('rk904cv-on');
    suspendBgMedia('rk904Cctv');
    var root = id('rk904Cctv'); root.classList.remove('is-fs');
    id('rk904CvTitle').textContent = 'CCTV ' + n + '개 멀티뷰';
    id('rk904CvGrid').style.gridTemplateColumns = 'repeat(' + cvCols(n) + ', minmax(0, 1fr))';
    stkPush(STK.cctv, function () { closeCctv(true); });
    if (CV.tick) { clearInterval(CV.tick); CV.tick = 0; }
    startCctvLoad(n);
    pulse();
    try { window.__rk904CctvOpen = { n: n, at: now() }; } catch (e) {}
    return true;
  }
  function closeCctv(fromPop) {
    if (!CV.open) return false;
    for (var i = 0; i < CV.tiles.length; i++) deactivateTile(i, false);
    if (CV.io) { try { CV.io.disconnect(); } catch (e0) {} CV.io = null; }
    if (CV.tick) { clearInterval(CV.tick); CV.tick = 0; }
    CV.seq++; CV.open = false; CV.status = 'idle'; CV.fsIdx = -1;
    var el = id('rk904Cctv'); if (el) el.hidden = true;
    H.classList.remove('rk904cv-on');
    resumeBgMedia();
    if (!fromPop) { stkDropQuiet(STK.fs); stkRemove(STK.cctv); }
    else { stkDropQuiet(STK.fs); }
    return true;
  }
  function cctvState() {
    return {
      open: CV.open, n: CV.n, cols: CV.cols, cap: CV.cap, status: CV.status, point: CV.point, fsIdx: CV.fsIdx,
      items: CV.items.length, pool: CV.pool.length, glitchN: CV.glitchN, swaps: CV.swaps, retries: CV.retries, lastMsg: CV.lastMsg,
      liveCount: Object.keys(CV.live).filter(function (k) { return CV.live[k]; }).length,
      tiles: CV.tiles.map(function (t) { return { i: t.i, name: t.item ? t.item.name : '', live: !!t.live, hasSnap: !!t.hasSnap, st: t.st ? t.st.textContent : '', stHidden: t.st ? !!t.st.hidden : null, cls: t.el.className, rs: t.v ? t.v.readyState : -1, w: t.v ? t.v.videoWidth : 0 }; }),
      gridCols: (function () { var g = id('rk904CvGrid'); return g ? getComputedStyle(g).gridTemplateColumns.split(' ').length : 0; })()
    };
  }

  /* ══════════════════════════════════════════════════════════════════════════
     6. 74번 — 자체 보관함 100% 풀스크린 라이트박스
     ══════════════════════════════════════════════════════════════════════════ */
  var LB = { open: false, ids: [], idx: 0, scale: 1, tx: 0, ty: 0, blobUrl: '', zs: [], zw: 0, zh: 0, lastTap: 0, openedAt: 0 };
  var ACT_LBL = { download: '폰에 저장', share: '공유', est: '견적서', consent: '동의서', del: '삭제' };
  function ensureLbDom() {
    if (id('rk904Lb')) return id('rk904Lb');
    var el = document.createElement('div');
    el.id = 'rk904Lb'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '보관함 사진 전체 보기');
    el.innerHTML =
      '<div class="rk904lb-hd">' +
        '<button type="button" class="rk904lb-x" id="rk904LbX" aria-label="전체 보기 닫기"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
        '<div class="rk904lb-tt"><b id="rk904LbName">사진</b><em id="rk904LbCount">1 / 1</em></div>' +
        '<span class="rk904lb-zoom" id="rk904LbZoom" hidden>2.5×</span>' +
      '</div>' +
      '<div class="rk904lb-stage" id="rk904LbStage">' +
        '<img id="rk904LbImg" alt="" draggable="false" hidden>' +
        '<video id="rk904LbVid" playsinline controls hidden></video>' +
        '<audio id="rk904LbAud" controls hidden></audio>' +
        '<div class="rk904lb-ph" id="rk904LbPh" hidden><span class="rk904lb-phic" id="rk904LbPhIc"></span><em id="rk904LbPhLb"></em></div>' +
        '<button type="button" class="rk904lb-nav prev" id="rk904LbPrev" aria-label="이전 항목"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button>' +
        '<button type="button" class="rk904lb-nav next" id="rk904LbNext" aria-label="다음 항목"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '</div>' +
      '<div class="rk904lb-ft">' +
        '<div class="rk904lb-meta" id="rk904LbMeta"></div>' +
        '<div class="rk904lb-acts" role="group" aria-label="이 사진으로 할 일">' +
          '<button type="button" class="rk904lb-act" data-act="download">폰에 저장</button>' +
          '<button type="button" class="rk904lb-act" data-act="share">공유</button>' +
          '<button type="button" class="rk904lb-act" data-act="est">견적서</button>' +
          '<button type="button" class="rk904lb-act" data-act="consent">동의서</button>' +
          '<button type="button" class="rk904lb-act is-del" data-act="del">삭제</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(el);
    el.addEventListener('click', onLbClick);
    var stage = id('rk904LbStage');
    bindLbGestures(stage);
    document.addEventListener('keydown', onLbKey);
    window.addEventListener('resize', function () { if (LB.open) { clampLbTransform(); applyLbTransform(false); } });
    return el;
  }
  function gridIds() { return qa('#rk101Grid .rk101-card').map(function (c) { return c.getAttribute('data-id'); }).filter(Boolean); }
  function revokeLbUrl() { if (LB.blobUrl) { try { URL.revokeObjectURL(LB.blobUrl); } catch (e) {} LB.blobUrl = ''; } }
  function lbItem() { try { return window.__rk101 && window.__rk101.getItem ? window.__rk101.getItem(LB.ids[LB.idx]) : null; } catch (e) { return null; } }
  function renderLb() {
    var it = lbItem();
    if (!it) { afterLbGone(); return; }
    var el = id('rk904Lb');
    var img = id('rk904LbImg'), vid = id('rk904LbVid'), aud = id('rk904LbAud'), ph = id('rk904LbPh');
    revokeLbUrl();
    try { vid.pause(); vid.removeAttribute('src'); vid.load(); } catch (e0) {}
    try { aud.pause(); aud.removeAttribute('src'); aud.load(); } catch (e1) {}
    img.hidden = true; vid.hidden = true; aud.hidden = true; ph.hidden = true;
    img.removeAttribute('src');
    LB.scale = 1; LB.tx = 0; LB.ty = 0; LB.zw = 0; LB.zh = 0;
    setLbZoomBadge();
    applyLbTransform(false);
    var kind = it.kind || 'doc', mime = String(it.mime || '');
    var src = it.thumb || '';
    if (it.blob) { try { LB.blobUrl = URL.createObjectURL(it.blob); src = LB.blobUrl; } catch (e2) {} }
    var isImg = (kind === 'photo') || /^image\//.test(mime) || (!it.blob && it.thumb && kind !== 'video' && kind !== 'voice' && kind !== 'doc');
    if (isImg && src) {
      img.src = src; img.hidden = false;
    } else if (it.blob && (kind === 'video' || /^video\//.test(mime))) {
      vid.src = LB.blobUrl || src; vid.hidden = false;
    } else if (it.blob && (kind === 'voice' || /^audio\//.test(mime))) {
      aud.src = LB.blobUrl || src; aud.hidden = false;
    } else if (src && kind !== 'doc') {
      img.src = src; img.hidden = false;
    } else {
      ph.hidden = false;
      var ic = id('rk904LbPhIc'), lb = id('rk904LbPhLb');
      if (ic) ic.textContent = KL[kind] || '파일';
      if (lb) lb.textContent = it.name + ' · [폰에 저장]을 누르면 폰으로 내려받아요.';
    }
    var nm = id('rk904LbName'); if (nm) nm.textContent = it.name || (KL[kind] || '파일');
    var ct = id('rk904LbCount'); if (ct) ct.textContent = (LB.idx + 1) + ' / ' + LB.ids.length;
    var meta = id('rk904LbMeta');
    if (meta) {
      var chips = [KL[kind] || '파일', fmtWhen(it.ts), fmtBytes(it.bytes)];
      if (it.w && it.h) chips.push(it.w + '×' + it.h);
      if (it.event) chips.push(it.event);
      meta.innerHTML = chips.map(function (c) { return '<span>' + esc(c) + '</span>'; }).join('');
    }
    var prev = id('rk904LbPrev'), next = id('rk904LbNext');
    if (prev) prev.hidden = (LB.idx <= 0);
    if (next) next.hidden = (LB.idx >= LB.ids.length - 1);
    el.setAttribute('data-kind', kind);
  }
  function setLbZoomBadge() { var z = id('rk904LbZoom'); if (z) { if (LB.scale > 1.02) { z.hidden = false; z.textContent = Math.round(LB.scale * 10) / 10 + '×'; } else z.hidden = true; } }
  function lbStageSize() {
    var st = id('rk904LbStage'); if (!st) return { w: 0, h: 0 };
    return { w: st.clientWidth || 0, h: st.clientHeight || 0 };
  }
  function clampLbTransform() {
    var sz = lbStageSize(); var mw = sz.w, mh = sz.h;
    if (LB.scale <= 1.001) { LB.scale = 1; LB.tx = 0; LB.ty = 0; return; }
    var sz2 = LB.sz || sz; var bw = sz2.w || mw, bh = sz2.h || mh;  /* 기준 박스(맞춤 크기) */
    var mx = Math.max(0, (bw * LB.scale - mw) / 2), my = Math.max(0, (bh * LB.scale - mh) / 2);
    LB.tx = clamp(LB.tx, -mx, mx); LB.ty = clamp(LB.ty, -my, my);
  }
  function applyLbTransform(anim) {
    var img = id('rk904LbImg');
    if (!img) return;
    img.style.transition = anim ? 'transform .18s ease-out' : 'none';
    img.style.transform = 'translate(' + Math.round(LB.tx) + 'px,' + Math.round(LB.ty) + 'px) scale(' + (Math.round(LB.scale * 1000) / 1000) + ')';
    img.style.willChange = LB.scale > 1 ? 'transform' : 'auto';
    setLbZoomBadge();
  }
  function measureLbFit() {
    var img = id('rk904LbImg'); if (!img || img.hidden) { LB.sz = null; return; }
    var st = id('rk904LbStage'); if (!st) return;
    var nw = img.naturalWidth || 0, nh = img.naturalHeight || 0;
    var sw = st.clientWidth || 0, sh = st.clientHeight || 0;
    if (!nw || !nh || !sw || !sh) { LB.sz = null; return; }
    /* object-fit: contain 으로 그려진 실제 박스 크기 */
    var sc = Math.min(sw / nw, sh / nh);
    LB.sz = { w: Math.round(nw * sc), h: Math.round(nh * sc) };
  }
  function lbZoomAt(scale, px, py) {
    var prev = LB.scale;
    LB.scale = clamp(scale, 1, 4);
    var k = LB.scale / prev;
    /* 포인터 지점(스테이지 중심 기준) 아래 지점 고정 */
    LB.tx = px - (px - LB.tx) * k;
    LB.ty = py - (py - LB.ty) * k;
    clampLbTransform();
    applyLbTransform(true);
  }
  function bindLbGestures(stage) {
    if (!stage) return;
    var ptrs = {}, start = null, pinch = null, moved = false, lastTapAt = 0, lastTapPos = null;
    function rel(x, y) { var r = stage.getBoundingClientRect(); return { x: x - (r.left + r.width / 2), y: y - (r.top + r.height / 2) }; }
    stage.addEventListener('pointerdown', function (e) {
      if (e.target && e.target.closest && e.target.closest('.rk904lb-nav')) return;
      var img = id('rk904LbImg'); if (img && !img.hidden) { try { img.setPointerCapture(e.pointerId); } catch (e0) {} }
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var n = Object.keys(ptrs).length;
      if (n === 1) {
        moved = false;
        start = { x: e.clientX, y: e.clientY, tx: LB.tx, ty: LB.ty, scale: LB.scale };
      } else if (n === 2) {
        var ks = Object.keys(ptrs);
        var a = ptrs[ks[0]], b = ptrs[ks[1]];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, scale: LB.scale, mid: rel((a.x + b.x) / 2, (a.y + b.y) / 2), tx: LB.tx, ty: LB.ty };
      }
    });
    stage.addEventListener('pointermove', function (e) {
      if (!ptrs[e.pointerId]) return;
      ptrs[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ks = Object.keys(ptrs);
      if (ks.length >= 2 && pinch) {
        e.preventDefault();
        var a = ptrs[ks[0]], b = ptrs[ks[1]];
        var d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        var mid = rel((a.x + b.x) / 2, (a.y + b.y) / 2);
        var ns = clamp(pinch.scale * (d / pinch.d), 1, 4);
        var k = ns / pinch.scale;
        LB.scale = ns;
        LB.tx = mid.x - (pinch.mid.x - pinch.tx) * k;
        LB.ty = mid.y - (pinch.mid.y - pinch.ty) * k;
        clampLbTransform();
        applyLbTransform(false);
        moved = true;
        return;
      }
      if (!start) return;
      var dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.abs(dx) > 6 || Math.abs(dy) > 6) moved = true;
      if (LB.scale > 1.01) {
        LB.tx = start.tx + dx; LB.ty = start.ty + dy;
        clampLbTransform(); applyLbTransform(false);
      }
    });
    function up(e) {
      if (!ptrs[e.pointerId]) return;
      delete ptrs[e.pointerId];
      var ks = Object.keys(ptrs);
      if (ks.length < 2) pinch = null;
      if (ks.length === 0 && start) {
        var dx = e.clientX - start.x, dy = e.clientY - start.y;
        var ax = Math.abs(dx), ay = Math.abs(dy);
        if (!moved && ax <= 8 && ay <= 8) {
          /* 탭(더블탭 확대) */
          var t = now();
          if (t - lastTapAt < 320 && lastTapPos && Math.hypot(e.clientX - lastTapPos.x, e.clientY - lastTapPos.y) < 36) {
            var p = rel(e.clientX, e.clientY);
            if (LB.scale > 1.01) { LB.scale = 1; LB.tx = 0; LB.ty = 0; applyLbTransform(true); }
            else lbZoomAt(2.5, p.x, p.y);
            lastTapAt = 0;
          } else { lastTapAt = t; lastTapPos = { x: e.clientX, y: e.clientY }; }
        } else if (LB.scale <= 1.01 && ax > 56 && ax > ay * 1.3) {
          if (dx < 0) lbGo(LB.idx + 1); else lbGo(LB.idx - 1);
        }
        start = null;
      }
    }
    stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', up);
    stage.addEventListener('wheel', function (e) {
      if (!e.ctrlKey) return; e.preventDefault();
      var p = rel(e.clientX, e.clientY);
      lbZoomAt(LB.scale * (e.deltaY < 0 ? 1.15 : 0.87), p.x, p.y);
    }, { passive: false });
  }
  function lbGo(i) {
    if (i < 0 || i >= LB.ids.length) return false;
    LB.idx = i; renderLb(); pulse();
    return true;
  }
  function openLightbox(itemId, ids) {
    ensureLbDom();
    if (!ids) ids = gridIds();
    ids = (ids || []).slice();
    var ix = ids.indexOf(itemId);
    if (ix < 0) { ids = [itemId]; ix = 0; }
    LB.ids = ids; LB.idx = ix; LB.open = true; LB.openedAt = now();
    var el = id('rk904Lb'); el.hidden = false;
    H.classList.add('rk904lb-on');
    suspendBgMedia('rk904Lb');
    stkPush(STK.lb, function () { closeLightbox(true); });
    renderLb();
    pulse();
    try { window.__rk904LbOpen = { id: itemId, idx: ix, count: ids.length, at: now() }; } catch (e) {}
    return true;
  }
  function closeLightbox(fromPop) {
    if (!LB.open) return false;
    LB.open = false; LB.scale = 1; LB.tx = 0; LB.ty = 0;
    var img = id('rk904LbImg'); if (img) { img.style.transition = 'none'; img.style.transform = ''; }
    var el = id('rk904Lb'); if (el) el.hidden = true;
    H.classList.remove('rk904lb-on');
    resumeBgMedia();
    try { var v = id('rk904LbVid'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); } } catch (e0) {}
    try { var a = id('rk904LbAud'); if (a) { a.pause(); a.removeAttribute('src'); a.load(); } } catch (e1) {}
    revokeLbUrl();
    if (!fromPop) stkRemove(STK.lb);
    LB.ids = []; LB.idx = 0;
    return true;
  }
  function afterLbGone() {
    /* 현재 항목이 목록에서 사라졌다(삭제 등) — 다음 항목으로 이동하거나 닫기 */
    var ids = gridIds();
    if (!ids.length) { closeLightbox(false); return; }
    LB.ids = ids; LB.idx = Math.min(LB.idx, ids.length - 1);
    renderLb();
  }
  function afterDelete(oldId) {
    var ids = gridIds();
    if (ids.indexOf(oldId) >= 0) { /* 아직 삭제 반영 전 */ return; }
    if (!ids.length) { closeLightbox(false); return; }
    LB.ids = ids;
    LB.idx = Math.min(LB.idx, ids.length - 1);
    renderLb();
  }
  function lbAct(kind) {
    var cur = LB.ids[LB.idx]; if (!cur) return;
    var api = window.__rk101;
    if (!api || typeof api.act !== 'function') { toast('보관함을 찾지 못했어요'); return; }
    if (kind === 'est' || kind === 'consent') {
      closeLightbox(false);
      setTimeout(function () { try { api.act(kind, [cur]); } catch (e) {} }, 80);
      return;
    }
    if (kind === 'del') {
      try { api.act('del', [cur]); } catch (e2) {}
      setTimeout(function () { afterDelete(cur); }, 520);
      setTimeout(function () { if (LB.open) afterDelete(cur); }, 1200);
      return;
    }
    try { api.act(kind, [cur]); } catch (e3) {}
  }
  function onLbClick(e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#rk904LbX')) { e.preventDefault(); closeLightbox(false); return; }
    if (t.closest('#rk904LbPrev')) { e.preventDefault(); lbGo(LB.idx - 1); return; }
    if (t.closest('#rk904LbNext')) { e.preventDefault(); lbGo(LB.idx + 1); return; }
    var b = t.closest('.rk904lb-act');
    if (b) { e.preventDefault(); var k = b.getAttribute('data-act'); if (k) lbAct(k); return; }
  }
  function onLbKey(e) {
    if (!LB.open) return;
    if (e.key === 'Escape') { try { e.preventDefault(); closeLightbox(false); } catch (e0) {} }
    else if (e.key === 'ArrowLeft') { lbGo(LB.idx - 1); }
    else if (e.key === 'ArrowRight') { lbGo(LB.idx + 1); }
  }
  function lightboxState() {
    var img = id('rk904LbImg');
    var it = lbItem();
    return {
      open: LB.open, idx: LB.idx, count: LB.ids.length, id: LB.ids[LB.idx] || '', item: it ? { id: it.id, kind: it.kind, name: it.name, w: it.w, h: it.h, mime: it.mime } : null,
      imgHidden: img ? !!img.hidden : null, src: img ? String(img.getAttribute('src') || '').slice(0, 24) : '',
      natW: img ? img.naturalWidth : 0, natH: img ? img.naturalHeight : 0, complete: img ? !!img.complete : false,
      scale: LB.scale, tx: Math.round(LB.tx), ty: Math.round(LB.ty),
      countText: (id('rk904LbCount') || {}).textContent || '', name: (id('rk904LbName') || {}).textContent || '',
      zoomBadge: (id('rk904LbZoom') || { hidden: true }).hidden === false ? (id('rk904LbZoom') || {}).textContent : '',
      prevHidden: (id('rk904LbPrev') || {}).hidden, nextHidden: (id('rk904LbNext') || {}).hidden,
      rect: (function () { var el = id('rk904Lb'); if (!el || el.hidden) return null; var r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })(),
      stageRect: (function () { var st = id('rk904LbStage'); if (!st || !LB.open) return null; var r = st.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height) }; })()
    };
  }

  /* 74번 — 보관함 카드 «본문 탭» 가로채기 (우상단 체크 원은 기존 다중 선택 그대로) */
  function wireVaultGrid() {
    var grid = id('rk101Grid');
    if (!grid) return false;
    if (grid.__rk904lb) return true;
    grid.__rk904lb = 1;
    grid.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-chk]')) return;                      /* 체크 원 = 기존 다중 선택 토글 유지 */
      var card = t.closest('.rk101-card'); if (!card) return;
      e.preventDefault(); e.stopPropagation();
      openLightbox(card.getAttribute('data-id'));
    }, true);
    return true;
  }
  function watchVault() {
    if (wireVaultGrid()) return;
    try {
      var mo = new MutationObserver(function () { if (wireVaultGrid()) { try { mo.disconnect(); } catch (e0) {} } });
      mo.observe(document.body, { childList: true, subtree: true });
    } catch (e1) {}
    var tries = 0, iv = setInterval(function () { tries++; if (wireVaultGrid() || tries > 100) clearInterval(iv); }, 300);
  }
  /* 라이트박스 이미지 로드 계측(핏 박스) */
  document.addEventListener('load', function (e) {
    try { if (e.target && e.target.id === 'rk904LbImg') { measureLbFit(); applyLbTransform(false); } } catch (e0) {}
  }, true);

  /* ══════════════════════════════════════════════════════════════════════════
     7. 열기 · 상태 · 시작
     ══════════════════════════════════════════════════════════════════════════ */
  HUB.parse = parse;
  HUB.replyOf = replyOf;
  HUB.ownsText = ownsText;
  HUB.tryHandle = tryHandle;
  HUB.run = run;
  HUB.execute = execute;
  HUB.openCctv = openCctv; HUB.closeCctv = function () { return closeCctv(false); }; HUB.cctvState = cctvState;
  HUB.openSlice = openSlice; HUB.closeSlice = function () { return closeSlice(false); };
  HUB.sliceState = function () {
    return { open: SL.open, kind: SL.kind, title: (id('rk904SlTitle') || {}).textContent || '', sub: (id('rk904SlSub') || {}).textContent || '',
      fare: SL.fareOut ? JSON.parse(JSON.stringify(SL.fareOut)) : null, quote: SL.quoteOut ? JSON.parse(JSON.stringify(SL.quoteOut)) : null,
      fareIn: JSON.parse(JSON.stringify(SL.fare)), quoteIn: JSON.parse(JSON.stringify(SL.quote)), signHas: !!SL.sign.has, signDataLen: (HUB.lastSign || '').length,
      info: JSON.parse(JSON.stringify(SL.info || {})), infoSaved: SL.infoSaved ? JSON.parse(JSON.stringify(SL.infoSaved)) : null,
      rect: (function () { var el = id('rk904SlCard'); if (!el || !SL.open) return null; var r = el.getBoundingClientRect(); return { l: Math.round(r.left), t: Math.round(r.top), r: Math.round(r.right), b: Math.round(r.bottom), w: Math.round(r.width), h: Math.round(r.height) }; })(),
      bodyOverflowX: (function () { var b = id('rk904SlBody'); return b ? (b.scrollWidth - b.clientWidth) : 0; })(),
      docH: (function () { return document.documentElement.scrollHeight - window.innerHeight; })() };
  };
  HUB.openLightbox = openLightbox; HUB.closeLightbox = function () { return closeLightbox(false); }; HUB.lightboxState = lightboxState;
  HUB.lightboxGo = lbGo; HUB.lightboxZoom = function (s, px, py) { lbZoomAt(s, px || 0, py || 0); return LB.scale; };
  HUB.openRoadview = openRoadview; HUB.openConsentSign = openConsentSign; HUB.openConsentStart = openConsentStart; HUB.openDocStep = openDocStep; HUB.docsMake = docsMake;
  HUB.wireVaultGrid = wireVaultGrid;
  HUB.state = function () {
    return { version: VER, slice: { open: SL.open, kind: SL.kind }, cctv: { open: CV.open, n: CV.n, status: CV.status }, lb: { open: LB.open, idx: LB.idx, count: LB.ids.length },
      lastAction: HUB.lastAction ? JSON.parse(JSON.stringify(HUB.lastAction)) : null, lastRoadview: HUB.lastRoadview ? JSON.parse(JSON.stringify(HUB.lastRoadview)) : null,
      glitch: JSON.parse(JSON.stringify(HUB.glitch)), errors: HUB.errors.slice(-6) };
  };

  function boot() {
    guardOpenView();
    watchVault();
    /* v906 (85번 ⑤) — «+» 서랍 «표준 요금표» 1탭 = 요금표 구간 체크 직행(옛 정적 카드 2탭 제거) */
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      var it = t.closest('.rk71-plus-item[data-kind="fee"]'); if (!it) return;
      e.preventDefault(); e.stopPropagation();
      try { if (window.__rk71Chat && typeof window.__rk71Chat.closePlus === 'function') window.__rk71Chat.closePlus(); } catch (e0) {}
      openSlice('fare');
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (LB.open) return;                     /* 라이트박스가 자기 keydown 에서 처리 */
      if (SL.open) { try { e.preventDefault(); closeSlice(false); } catch (e0) {} return; }
      if (CV.open) { try { e.preventDefault(); if (CV.fsIdx >= 0) exitTileFs(); else closeCctv(false); } catch (e1) {} }
    }, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
