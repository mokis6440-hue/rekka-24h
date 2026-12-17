/* ══════════════════════════════════════════════════════════════════════════
   v791 — 권한 분리(RBAC) + 관리자 전용 «화면 점검» 명령 + 고객 불편 제보 접수
     (사장님 확정 2026-12-18 08:48~08:49 —
      "지금 얘기하는 부분들은 고객들이 얘기해도 가능해야 될까, 아니면 관리자인 나만 가능하게 해야 될까"
      → 관리자 전용 / 고객용을 딱 나눠 둔다)

     · 관리자(관리자 인증 완료 — localStorage rk_admin_key_v1):
         "레키야, 지금 화면 점검해 봐" · "화면 점검" · "뭐가 이상한지 점검해 봐"
         → 그 자리에서 현재 화면을 전수 스캔해 말 + 카드로 보고 · 수정 대기열 등록
     · 일반 고객(미인증):
         같은 점검·수정·단가 변경·ERP·매출 명령 → 관리자 잠금으로 정중히 거절
         "여기 글자가 잘렸어" · "안 눌려" 같은 불편 → 감사 인사 + 자동 불편 제보 로그만 접수
     · 고객이 "가족 나들이 / 산책 / 우리 식구" → 레키 패밀리 가족 나들이 컷(rk-stage-v791)
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.rkRbac && window.rkRbac.v === '791') return;

  function isAdmin() {
    try { return !!String(localStorage.getItem('rk_admin_key_v1') || '').trim(); } catch (e) { return false; }
  }
  function norm(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); }
  function toast(t) { try { if (typeof window.setToast === 'function') window.setToast(t); } catch (e) {} }
  function speak(t) {
    try { if (window.rkSpeakLang) { window.rkSpeakLang(t, 'ko-KR'); return; } } catch (e0) {}
    try {
      if (window.speechSynthesis) {
        var u = new SpeechSynthesisUtterance(t); u.lang = 'ko-KR';
        window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
      }
    } catch (e1) {}
  }
  function reply(text) {
    try { if (typeof window.rkVsPaintAns === 'function') window.rkVsPaintAns(text); } catch (e0) {}
    try { if (typeof window.addBub === 'function') window.addBub('ai', text); } catch (e1) {}
    speak(text);
  }

  /* ── 명령 규칙 ────────────────────────────────────────────────────────── */
  var RE_INSPECT = [
    /(?:화면|앱|레이아웃|페이지)\s*(?:을|를|이|가|은|는|좀|전체|전수|지금|현재|한\s*번|다|한)?\s*(?:점검|검사|진단|살펴|훑어)/,
    /(?:뭐가|뭔가|어디가|어디)\s*(?:이상한지|잘못됐는지|잘못된\s*게|문제인지|문제가)\s*.*(?:점검|확인|봐|보고|찾아|알려)/,
    /(?:화면|앱)\s*(?:전체\s*)?(?:이상한|잘못된)\s*(?:거|것|부분|게)?\s*(?:없는지|있나|찾아|점검|확인|봐)/,
    /(?:레이아웃|화면)\s*(?:오류|에러|버그)\s*(?:점검|확인|봐|찾아)/,
    /(?:지금|현재)\s*(?:화면|앱)\s*(?:상태|구성)\s*(?:점검|확인|분석|어때|어떤지)/
  ];
  var RE_ADMIN_ONLY = [
    /(?:단가|요금표|계약\s*단가|정산\s*단가|청구\s*단가)\s*(?:을|를|좀)?\s*(?:변경|수정|바꿔|바꾸|고쳐|고치|올려|내려|적용|등록)/,
    /(?:ERP|이알피)\s*(?:에|로|를)?\s*(?:등록|변경|수정|연동|올려|넣어|처리)/i,
    /(?:매출|정산|장부|미수금|분배금)\s*(?:을|를|좀)?\s*(?:변경|수정|조회|보여|열어|확인|처리|올려|정리)/,
    /(?:화면|앱|글자|버튼|디자인|기능|코드|데이터|오류|버그)\s*(?:을|를|좀)?\s*(?:수정|고쳐|고치|변경|바꿔|바꾸|적용|패치)/,
    /(?:관리자|관리자\s*모드|관리자\s*권한)\s*(?:으로|로)?\s*(?:들어|열어|보여|변경|접속)/,
    /(?:회원\s*정산|업체\s*단가|라이드\s*ERP).*(?:변경|수정|등록|처리)/,
    /(?:단가|요금)\s*(?:변경|수정|인상|인하)/
  ];
  var RE_COMPLAINT = /(?:글자|글씨|버튼|화면|창|메뉴|아이콘|제목|칸)\s*(?:가|이|은|는|도)?\s*(?:잘려|잘렸|잘림|겹쳐|겹침|가려|가림|안\s*보여|안\s*보임|깨져|깨짐|넘쳐|넘침|밀려|빠져|작아서)|(?:안\s*눌려|안\s*눌리|먹통|터치가\s*안\s*돼|터치가\s*안\s*되|화면이\s*안\s*나와|화면이\s*안\s*보여|빈\s*화면이야|화면이\s*깨져)/;

  function matches(list, t) {
    for (var i = 0; i < list.length; i++) { try { if (list[i].test(t)) return true; } catch (e) {} }
    return false;
  }
  /* 명령 분류 — 'inspect' | 'admin-only' | 'complaint' | 'family' | '' */
  function classify(raw) {
    var t = norm(raw);
    if (!t) return '';
    if (matches(RE_INSPECT, t)) return 'inspect';
    if (matches(RE_ADMIN_ONLY, t)) return 'admin-only';
    if (RE_COMPLAINT.test(t)) return 'complaint';
    try { if (window.rkFamilyMatch && window.rkFamilyMatch(t)) return 'family'; } catch (e) {}
    return '';
  }

  var LOCK_TX = '그 기능은 관리자 전용이에요. 화면 점검과 수정은 관리자 인증을 마친 분만 쓸 수 있어요. 불편하신 점이 있으면 "여기 글자가 잘렸어"처럼 말씀해 주시면 제보로 접수해 바로 전달할게요.';
  var ADMIN_TX = '단가 변경·ERP·매출 정산·앱 수정은 관리자 인증이 필요한 전용 기능이에요. 요금 계산·표준요금계산서·출동 접수·길 안내·CCTV는 지금 바로 도와드릴 수 있어요.';

  function handle(raw, src) {
    var t = norm(raw);
    if (!t) return false;
    var kind = classify(t);
    if (!kind) return false;
    var admin = isAdmin();

    if (kind === 'inspect') {
      if (admin) {
        try {
          if (window.rkInspector && window.rkInspector.runReport) { window.rkInspector.runReport({ source: 'admin-cmd' }); return true; }
        } catch (e0) {}
        reply('화면 점검 도구를 아직 불러오지 못했어요. 잠시 뒤 다시 말씀해 주세요.');
        return true;
      }
      reply(LOCK_TX);
      toast('관리자 전용 기능이에요 — 불편 사항은 제보로 접수해 드릴게요.');
      return true;
    }

    if (kind === 'admin-only') {
      if (admin) {
        /* 관리자는 기존 업무 흐름(관리자 창·AI)으로 그대로 — 가로채지 않는다 */
        return false;
      }
      reply(ADMIN_TX);
      toast('관리자 인증이 필요한 기능이에요.');
      return true;
    }

    if (kind === 'complaint') {
      if (admin) {
        try {
          if (window.rkInspector && window.rkInspector.runReport) {
            window.rkInspector.runReport({ source: 'admin-cmd' });
            return true;
          }
        } catch (e1) {}
      }
      var entry = null;
      try { if (window.rkInspector && window.rkInspector.logComplaint) entry = window.rkInspector.logComplaint(t); } catch (e2) {}
      var where = (entry && entry.screenLb) ? (' (' + entry.screenLb + ' 화면)') : '';
      reply('불편을 말씀해 주셔서 감사합니다! 소중한 제보' + where + '를 접수해서 담당자에게 바로 전달했어요. 더 나은 앱으로 보답할게요.');
      toast('불편 제보가 접수됐어요 — 감사합니다.');
      return true;
    }

    if (kind === 'family') {
      try { if (window.rkFamilyReply) { window.rkFamilyReply(); return true; } } catch (e3) {}
      return false;
    }
    return false;
  }

  /* ── rkSmartCmd 사슬 맨 앞에 끼우기 (다른 모듈이 다시 감싸면 주기적으로 맨 앞) ── */
  function hookSmart() {
    var f = window.rkSmartCmd;
    if (typeof f !== 'function' || f.__rkRbac791) return false;
    var w = function (raw, src) {
      try { if (handle(raw, src || 'smart')) return true; } catch (e0) {}
      return f.apply(this, arguments);
    };
    w.__rkRbac791 = 1;
    try { window.rkSmartCmd = w; } catch (e1) {}
    return true;
  }

  /* ── handleUser 직접 호출(음성)도 같은 규칙으로 ───────────────────────── */
  function hookHandleUser() {
    var f = window.handleUser;
    if (typeof f !== 'function' || f.__rkRbac791) return false;
    var w = function (raw, fromVoice) {
      try { if (handle(raw, 'handleUser')) return; } catch (e0) {}
      return f.apply(this, arguments);
    };
    w.__rkRbac791 = 1;
    try { window.handleUser = w; } catch (e1) {}
    return true;
  }

  function hookAll() {
    try { hookSmart(); } catch (e0) {}
    try { hookHandleUser(); } catch (e1) {}
  }
  hookAll();
  var tries = 0;
  var ht = setInterval(function () { tries++; hookAll(); if (tries > 40) { try { clearInterval(ht); } catch (e) {} } }, 250);
  setInterval(hookAll, 700);

  window.rkRbac = {
    v: '791',
    isAdmin: isAdmin,
    classify: classify,
    handle: handle,
    lockText: LOCK_TX,
    adminText: ADMIN_TX,
    _wrapSmart: hookSmart,
    _wrapHandle: hookHandleUser
  };
})();
