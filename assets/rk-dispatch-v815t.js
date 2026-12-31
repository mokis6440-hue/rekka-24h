/* ══════════════════════════════════════════════════════════════════════════
   v815t — ⑭차 미리보기 (로컬 전용 · 배포 보류 · 커밋/푸시/배포 안 함)
   통합 「바로출동」 관제 — 기존 바로출동 지도 엔진(#goNow) 1곳에 통합 (옛 원링크 v614 화면 대신)
     · 3화면 좌우 스와이프 + 단계별 자동 이동 마법사
         ① 위치·전송 : 지도 꽉 채움 + [내 위치 전송] + [내비 실행]
         ② 주변 CCTV  : 내 위치 가장 가까운 도로 CCTV 자동 라이브 + [관제 화면으로 이동]
         ③ 실시간 관제: 기사↔고객 실시간 이동선 · 남은 거리/ETA · [출발]→[도착]→[완료] 1버튼 + 상황실(4984) 모드
     · [내 위치 전송] 3택 시트
         ① 친구·가족에게 보내기 : 010-XXXX-XXXX 직접 입력 → 위치 + 내비 링크 sms:
         ② 렉카연대 접수 (출동 요청): 비회원 010 필수(형식 통과 시에만 활성) + 증상 1탭 + 저장된 내 차 자동 채움 → 접수번호·관제 링크 발급
         ③ 공유하기 : navigator.share (미지원 시 링크 복사 안내)
     · 받은 사람이 링크(?loc=lat,lng) 열면 바로 [길찾기 · 내비 실행] (티맵 · 카카오내비 · 네이버지도 목적지 자동 입력)
     · 3차 자동 반경 확대 레이더 (고객 + 상황실 4984 공통, 이전 선 자동 삭제)
         1차 5km 정회원 우선 = 파랑 고정선 + 파랑 레이더망
         2차 15km 미수락   = 빨강 파장(펄스)선
         3차 30km 누구나 출동 + 상황실 4984 직접 알림 = 주황/보라 펄스선 + 상황실 지역 섹터(권역 경계선)
     · 실시간 GPS 5초 갱신은 출동 중에만 ON · 완료 시 즉시 OFF (추적 링크 자동 만료)
     · 폰 시스템 다크모드(prefers-color-scheme: dark) + 큰글씨(html.rk-big) 대응
     · 백엔드: 기존 /api/dispatch/onelink 구조 호출 (미리보기에서는 모의 응답 + 실패 시 로컬 폴백)
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var API = 'https://rekka-fleet.mokis6440.workers.dev';
  var TEL = '1599-4984', TEL_HREF = 'tel:15994984';
  var SMS_TEL = '1599-4984', SMS_HREF = 'tel:15994984';   /* v860n — 개인번호 제거: 접수 확인은 대표번호 1599-4984 전화 */
  var LS_RECEIPT = 'rk_815t_receipt_v1', LS_FRIEND = 'rk_815t_friend_v1';
  /* v816i ② — 29차 미리보기: 출동 증상 3×3 그리드(9칸) — 1행 견인·사고·구난 / 2행 빵구·방전·정비 / 3행 잠금해제·비상급유·기타 */
  var SYMS = ['견인', '사고', '구난', '빵구', '방전', '정비', '잠금해제', '비상급유', '기타'];
  var RADAR_TX = ['', '1차 5km 반경 이내 관제 중', '2차 15km 반경 이내 관제 중', '3차 30km 반경 이내 관제 중'];
  var AUTO_RADAR_MS = 15000, GPS_MS = 5000, ASSIGN_DELAY_MS = 900;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function $$(sel, root) { try { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function digits(s) { return String(s || '').replace(/\D/g, ''); }
  function fmtTel(s) {
    var d = digits(s).slice(0, 11);
    if (d.length <= 3) return d;
    if (d.length <= 7) return d.slice(0, 3) + '-' + d.slice(3);
    if (d.length <= 10) return d.slice(0, 3) + '-' + d.slice(3, 6) + '-' + d.slice(6);
    return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  }
  function validTel(s) { return /^010\d{8}$/.test(digits(s)); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : d; }
  function isAdminPreview() {
    try { if (localStorage.getItem('rk_admin_key_v1') === '4984') return true; } catch (e) {}
    /* ?dev=4984 는 rk-prelaunch-lock.js 가 주소창 토큰을 지우고 sessionStorage rk_owner_dev_v1='1' 로 남긴다 */
    try { if (sessionStorage.getItem('rk_owner_dev_v1') === '1' || window.__rkOwnerDev === true) return true; } catch (e1) {}
    return /[?&](dev|key)=4984\b/.test(String(location.search || ''));
  }
  function locUrl(lat, lng) {
    return 'https://rekka24h.kr/rekka-24h/talk.html?loc=' + num(lat, 37.3345).toFixed(5) + ',' + num(lng, 126.8636).toFixed(5) + '&nav=1';
  }
  function navUrls(lat, lng, name) {
    var la = num(lat, 37.3345), ln = num(lng, 126.8636), nm = encodeURIComponent(name || '내 위치');
    return {
      tmap: 'tmap://route?goalname=' + nm + '&goalx=' + ln.toFixed(5) + '&goaly=' + la.toFixed(5),
      kakao: 'kakaonavi://navi?destination=' + la.toFixed(5) + ',' + ln.toFixed(5) + '&dest_name=' + nm,
      naver: 'nmap://route/car?dlat=' + la.toFixed(5) + '&dlng=' + ln.toFixed(5) + '&dname=' + nm + '&appname=kr.rekka24h.rekka24h'
    };
  }
  function curPos() {
    try { var p = window.__goNowPos; if (p && isFinite(p.lat) && isFinite(p.lng)) return { lat: Number(p.lat), lng: Number(p.lng) }; } catch (e0) {}
    try { var m = window.__goNowMap; if (m && isFinite(m.lat) && isFinite(m.lng)) return { lat: Number(m.lat), lng: Number(m.lng) }; } catch (e1) {}
    return { lat: 37.3345, lng: 126.8636 };
  }
  /* v848 — 가입 차량등록증(내 차 정보) 불러오기: 개인·화물차·회원 기록에서 본인 차량을 읽어
     출동 접수·관제·기사 배정에 자동 채운다. 현장 피견인차(rk_ds_car_v1)는 내 차가 없을 때만 참고. */
  function savedCarObj() {
    var keys = ['rk_cust_car_v1', 'rk_driver_reg_v1', 'rk_member_reg_v1'];
    for (var i = 0; i < keys.length; i++) {
      try {
        var j = JSON.parse(localStorage.getItem(keys[i]) || 'null');
        if (!j || typeof j !== 'object') continue;
        var v = (j.vals && typeof j.vals === 'object') ? j.vals : j;
        var car = String(v.car || v.plate || v.carNo || '').trim();
        var model = String(v.model || v.carType || '').trim();
        if (!car && !model) continue;
        return { name: String(v.name || '').trim(), tel: String(v.tel || '').trim(), car: car, model: model,
          ins: String(v.ins || '').trim(), member: 1 };
      } catch (e) {}
    }
    return null;
  }
  function savedCar() {
    var mine = savedCarObj();
    if (mine) return [mine.model, mine.car].filter(Boolean).join(' · ');
    try {
      var d = JSON.parse(localStorage.getItem('rk_ds_car_v1') || 'null');
      if (d && (d.carNo || d.carType)) return [d.carType, d.carNo].filter(Boolean).join(' · ');
    } catch (e) {}
    return '';
  }
  function savedTel() { var mine = savedCarObj(); return mine ? mine.tel : ''; }
  function shortCoord(lat, lng) { return num(lat, 0).toFixed(5) + ', ' + num(lng, 0).toFixed(5); }

  /* ── 상태 ─────────────────────────────────────────────────────────────── */
  var V = {
    open: false, built: false, step: 1, sheet: false, sub: '', sym: '견인',
    radar: 0, status: 'idle', control: false, role: 'customer', code: '',
    receipt: null, gpsOn: false, gpsTicks: 0, gpsTimer: 0, moveTimer: 0, moveProg: 0,
    radarTimers: [], assignTimer: 0, autoAdvTimer: 0, toastTimer: 0,
    navOpen: false, lastShare: '', lastSms: '', lastToast: '', toastCount: 0,
    cctvHooked: 0, cctvLiveSeen: 0, lastCtrl: null, lastNav: null, ctrlItems: []
  };
  var gnRoot = $('goNow');

  /* ── DOM 생성 ─────────────────────────────────────────────────────────── */
  var STEPS_HTML = ''
    + '<div class="dv-steps" id="dvSteps" role="tablist" aria-label="3단계 마법사 — ① 위치·전송 → ② 주변 CCTV → ③ 실시간 관제">'
    + '  <button type="button" class="dv-stepar" data-dvdir="-1" aria-label="이전 화면">‹</button>'
    + '  <button type="button" class="dv-step is-on" data-dvstep="1" role="tab"><i>①</i><span>위치·전송</span></button>'
    + '  <span class="dv-steplink" aria-hidden="true">→</span>'
    + '  <button type="button" class="dv-step" data-dvstep="2" role="tab"><i>②</i><span>주변 CCTV</span></button>'
    + '  <span class="dv-steplink" aria-hidden="true">→</span>'
    + '  <button type="button" class="dv-step" data-dvstep="3" role="tab"><i>③</i><span>실시간 관제</span></button>'
    + '  <button type="button" class="dv-stepar" data-dvdir="1" aria-label="다음 화면">›</button>'
    + '</div>';

  var P1_HTML = ''
    + '<div class="dv-p1" id="dvP1" aria-label="1화면 — 내 위치·전송">'
    + '  <div class="dv-radar-wrap" id="dvRadarWrap" aria-hidden="true"><svg id="dvRadarSvg" viewBox="0 0 360 360"></svg></div>'
    + '  <div class="dv-radar-status" id="dvRadarStatus" hidden role="status" aria-live="polite"><i class="dv-dot"></i><span id="dvRadarTx"></span></div>'
    + '  <button type="button" class="dv-sendbtn" id="dvSendBtn" aria-label="내 위치 전송 — 친구·가족 · 렉카연대 접수 · 공유하기">내 위치 전송</button>'
    + '  <div class="dv-p1-actions">'
    + '    <button type="button" class="dv-navbtn" id="dvNavBtn" aria-label="내비 실행 — 티맵·카카오내비·네이버지도"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 3.4 3.4 10.9l7.4 2.4 2.4 7.4z"/><path d="M20.6 3.4 9.6 13"/></svg>내비 실행</button>'
    + '    <button type="button" class="dv-sim" id="dvSimBtn" aria-label="미리보기 — 3차 반경 확대 1차→2차→3차 시뮬레이션">1차→2차→3차 시뮬레이션</button>'
    + '  </div>'
    + '</div>';

  var P2_HTML = ''
    + '<section class="dv-pane dv-p2" id="dvP2" hidden aria-label="2화면 — 주변 도로 CCTV">'
    + '  <div class="dv-pane-in">'
    + '    <div class="dv-pane-hd"><b>② 주변 도로 CCTV</b><span id="dvP2Sub">내 위치 가장 가까운 도로 CCTV</span></div>'
    + '    <div class="dv-cctv-main" id="dvCctvMain" aria-label="내 위치 가장 가까운 도로 CCTV 라이브"></div>'
    + '    <div class="dv-p2-info" id="dvP2Info">가장 가까운 도로 상황을 실시간으로 확인하세요 · 다른 카메라를 톡 하면 그 카메라도 라이브</div>'
    + '    <div class="dv-p2-spacer"></div>'
    + '    <button type="button" class="dv-nextbtn" id="dvToP3">③ 실시간 관제 화면으로 이동 →</button>'
    + '    <button type="button" class="dv-prevbtn" id="dvP2Back">← ① 위치·전송으로</button>'
    + '  </div>'
    + '</section>';

  var P3_HTML = ''
    + '<section class="dv-pane dv-p3" id="dvP3" hidden aria-label="3화면 — 실시간 관제">'
    + '  <div class="dv-pane-in">'
    + '    <div class="dv-pane-hd"><b>③ 실시간 관제</b><button type="button" class="dv-ctrl-sw" id="dvCtrlSw" aria-pressed="false" aria-label="상황실 4984 모드"><i></i>상황실 4984</button></div>'
    + '    <div class="dv-track" id="dvTrack">'
    + '      <svg id="dvTrackSvg" viewBox="0 0 360 320" preserveAspectRatio="xMidYMid meet" aria-label="기사 ↔ 고객 실시간 위치 이동 지도">'
    + '        <g id="dvTrackRadar"></g>'
    + '        <g id="dvCtrlPins"></g>'
    + '        <path class="dv-route-glow" d="M78 96 Q140 70 262 190"></path>'
    + '        <path class="dv-route" d="M78 96 Q140 70 262 190"></path>'
    + '        <g id="dvCustG" transform="translate(262,190)"><circle class="dv-pin-c dv-pin-cust" r="16"></circle><text class="dv-pin-ic" y="6" text-anchor="middle">🚗</text><text class="dv-pin-lb" y="30" text-anchor="middle">고객님</text></g>'
    + '        <g id="dvDrvG" transform="translate(78,96)"><circle class="dv-pin-c dv-pin-drv" r="16"></circle><text class="dv-pin-ic" y="6" text-anchor="middle">🚛</text><text class="dv-pin-lb" y="30" text-anchor="middle">기사님</text></g>'
    + '      </svg>'
    + '      <div class="dv-track-top"><span class="dv-code" id="dvTrackCode">접수 대기</span><span class="dv-stagechip" id="dvStageChip">내 위치 전송으로 접수하세요</span></div>'
    + '      <span class="dv-sector-chip" id="dvSectorChip" hidden>지역 섹터 · 권역 경계선</span>'
    + '    </div>'
    + '    <div class="dv-eta" id="dvEta" hidden>'
    + '      <div class="dv-eta-main"><b id="dvEtaKm">0.0</b><span>km 남음</span></div>'
    + '      <div class="dv-eta-mid" id="dvEtaMin">약 0분</div>'
    + '      <div class="dv-eta-gps"><i class="dv-gpsdot" id="dvGpsDot"></i><span id="dvGpsTx">위치 전송 대기</span></div>'
    + '    </div>'
    + '    <button type="button" class="dv-go" id="dvGoBtn" hidden>출발</button>'
    + '    <div class="dv-empty" id="dvEmpty" hidden>'
    + '      <b>아직 접수된 출동이 없어요</b>'
    + '      <span>① 위치·전송 화면에서 [내 위치 전송] → [렉카연대 접수]로 출동을 요청하세요.</span>'
    + '      <button type="button" class="dv-nextbtn dv-empty-go" id="dvEmptyGo">① 내 위치 전송으로 이동</button>'
    + '    </div>'
    + '    <div class="dv-ctrl-list" id="dvCtrlList" hidden aria-label="상황실 4984 — 전체 대기·출동 건 목록"></div>'
    + '    <div class="dv-p3-spacer" id="dvP3Spacer"></div>'
    + '    <div class="dv-p3-foot">'
    + '      <button type="button" class="dv-p3-back" id="dvP3Back">← 주변 CCTV</button>'
    + '      <a class="dv-p3-tel" id="dvP3Tel" href="' + TEL_HREF + '">📞 ' + TEL + ' 전화</a>'
    + '    </div>'
    + '  </div>'
    + '</section>';

  var SHEET_HTML = ''
    + '<div class="dv-sheet-bd" id="dvSheetBd" hidden aria-hidden="true"></div>'
    + '<div class="dv-sheet" id="dvSheet" hidden role="dialog" aria-modal="true" aria-label="내 위치 전송 — 3가지 방법">'
    + '  <div class="dv-sheet-hd"><b id="dvSheetTtl">내 위치 전송</b><span id="dvSheetSubTx">누구에게 어떻게 보낼까요?</span>'
    + '    <button type="button" class="dv-sheet-x" id="dvSheetX" aria-label="닫기">✕</button></div>'
    + '  <div class="dv-choices" id="dvChoices">'
    + '    <button type="button" class="dv-choice" data-dvch="friend" aria-label="① 친구·가족에게 보내기 — 010 번호로 위치와 내비 링크 문자"><em>1</em><span><b>친구·가족에게 보내기</b><i>010-XXXX-XXXX 직접 입력 → 위치 + 내비 링크 문자</i></span><span class="dv-chgo" aria-hidden="true">›</span></button>'
    + '    <button type="button" class="dv-choice" data-dvch="rekka" aria-label="② 렉카연대 접수 — 출동 요청, 비회원 010 번호 필수"><em>2</em><span><b>렉카연대 접수 (출동 요청)</b><i>비회원 010 필수 · 증상 1탭 · 접수번호·관제 링크 발급</i></span><span class="dv-chgo" aria-hidden="true">›</span></button>'
    + '    <button type="button" class="dv-choice" data-dvch="share" aria-label="③ 공유하기 — 폰 기본 공유 시트로 위치 링크 공유"><em>3</em><span><b>공유하기</b><i>카톡·문자로 위치 + 관제 링크 한 번에</i></span><span class="dv-chgo" aria-hidden="true">›</span></button>'
    + '  </div>'
    + '  <!-- ① 친구·가족 -->'
    + '  <div class="dv-sub" id="dvSubFriend" hidden>'
    + '    <div class="dv-backline"><button type="button" data-dvback="1">‹ 3가지 선택으로</button><b>① 친구·가족에게 보내기</b></div>'
    + '    <label class="dv-fld"><span>받는 사람 번호 <em>010 필수</em></span><input id="dvFriendPhone" type="tel" inputmode="numeric" maxlength="13" placeholder="010-0000-0000" autocomplete="tel"></label>'
    + '    <p class="dv-hint" id="dvFriendHint">위치와 내비 링크(티맵·카카오내비·네이버지도)가 문자로 함께 전송돼요.</p>'
    + '    <button type="button" class="dv-submit" id="dvFriendSend" disabled>문자로 보내기</button>'
    + '  </div>'
    + '  <!-- ② 렉카연대 접수 -->'
    + '  <div class="dv-sub" id="dvSubRekka" hidden>'
    + '    <div class="dv-backline"><button type="button" data-dvback="1">‹ 3가지 선택으로</button><b>② 렉카연대 접수 (출동 요청)</b></div>'
    + '    <label class="dv-fld"><span>내 연락처 (비회원 010 필수) <em>필수</em></span><input id="dvRekkaPhone" type="tel" inputmode="numeric" maxlength="13" placeholder="010-0000-0000" autocomplete="tel" aria-required="true"></label>'
    + '    <div class="dv-fld"><span>출동 증상 <em>1탭</em></span><div class="dv-chips" id="dvSymChips" role="group" aria-label="출동 증상 선택"></div></div>'
    + '    <label class="dv-fld"><span>차종 / 번호판 <em class="opt" id="dvCarTag">선택</em></span><input id="dvRekkaCar" type="text" maxlength="40" placeholder="예: 5톤 메가트럭 · 82가0291" autocomplete="off"></label>'
    + '    <label class="dv-consent" id="dvRekkaConsentLb"><input type="checkbox" id="dvRekkaConsent"><span>개인정보 이용 동의(출동 연결용) — 배정된 담당 기사님 연락 연결에만 실번호 사용 (외부 비공개)</span></label>'
    + '    <p class="dv-hint" id="dvRekkaHint">접수 즉시 <b>접수번호</b>와 <b>관제 링크</b>가 발급돼요 · 접수 확인은 대표 <b>' + TEL + '</b>로 전화해 주세요</p>'
    + '    <button type="button" class="dv-submit" id="dvRekkaSubmit" disabled>렉카연대 접수하기</button>'
    + '  </div>'
    + '  <!-- ③ 공유하기 -->'
    + '  <div class="dv-sub" id="dvSubShare" hidden>'
    + '    <div class="dv-backline"><button type="button" data-dvback="1">‹ 3가지 선택으로</button><b>③ 공유하기</b></div>'
    + '    <p class="dv-hint" id="dvShareHint">폰 기본 공유 시트로 위치 + 관제 링크를 한 번에 보내요. 공유 시트가 없으면 링크를 복사해 드려요.</p>'
    + '    <div class="dv-linkbox"><code id="dvShareLink"></code><button type="button" id="dvShareCopy2">복사</button></div>'
    + '    <button type="button" class="dv-submit" id="dvShareBtn">공유하기</button>'
    + '  </div>'
    + '  <!-- 접수 완료 -->'
    + '  <div class="dv-receipt" id="dvReceipt" hidden>'
    + '    <div class="dv-receipt-ttl">✅ 접수 완료 <span id="dvReceiptCode"></span></div>'
    + '    <p class="dv-receipt-tx" id="dvReceiptTx"></p>'
    + '    <div class="dv-links" id="dvReceiptLinks"></div>'
    + '    <a class="dv-receipt-sms" id="dvReceiptSms" href="tel:15994984" aria-label="1599-4984 전화 — 접수 확인">📞 1599-4984 접수 확인 전화</a>'
    + '    <p class="dv-receipt-smshint">1탭 → 대표번호 1599-4984로 바로 연결돼요 · 접수 내용은 실시간 접수함에 남아요</p>'
    + '    <div class="dv-receipt-btns">'
    + '      <button type="button" class="dv-submit dv-receipt-go" id="dvReceiptGo">③ 실시간 관제 화면 열기 →</button>'
    + '    </div>'
    + '    <p class="dv-hint">잠시 후 자동으로 ② 주변 CCTV 화면으로 이동해요…</p>'
    + '  </div>'
    + '</div>'
    + '<div class="dv-toast" id="dvToast" role="status" aria-live="polite" hidden></div>';

  var NAV_HTML = ''
    + '<div class="dv-nav-bd" id="dvNavBd" hidden aria-hidden="true"></div>'
    + '<div class="dv-navsheet" id="dvNavSheet" hidden role="dialog" aria-modal="true" aria-label="길찾기 · 내비 실행">'
    + '  <div class="dv-sheet-hd"><b id="dvNavTtl">길찾기 · 내비 실행</b><span id="dvNavSub"></span>'
    + '    <button type="button" class="dv-sheet-x" id="dvNavX" aria-label="닫기">✕</button></div>'
    + '  <p class="dv-hint" id="dvNavDest">목적지 자동 입력</p>'
    + '  <a class="dv-navopt is-tmap" id="dvNavTmap" href="#" aria-label="티맵으로 길찾기">티맵<span>티맵 열고 바로 길찾기 →</span></a>'
    + '  <a class="dv-navopt is-kakao" id="dvNavKakao" href="#" aria-label="카카오내비로 길찾기">카카오내비<span>카카오내비로 안내 시작 →</span></a>'
    + '  <a class="dv-navopt is-naver" id="dvNavNaver" href="#" aria-label="네이버지도로 길찾기">네이버지도<span>네이버지도 길찾기 →</span></a>'
    + '  <button type="button" class="dv-prevbtn" id="dvNavClose">닫기</button>'
    + '</div>';

  function dvBuild() {
    if (V.built || !gnRoot) return;
    V.built = true;
    var host = document.createElement('div');
    host.className = 'dv-wrap';
    host.id = 'dvWrap';
    host.innerHTML = STEPS_HTML + P1_HTML + P2_HTML + P3_HTML + SHEET_HTML;
    gnRoot.appendChild(host);
    var navHost = document.createElement('div');
    navHost.id = 'dvNavHost';
    navHost.innerHTML = NAV_HTML;
    document.body.appendChild(navHost);

    /* 증상 칩 */
    var chips = $('dvSymChips');
    if (chips) chips.innerHTML = SYMS.map(function (s) { return '<button type="button" class="dv-chip' + (s === V.sym ? ' on' : '') + '" data-sym="' + s + '">' + s + '</button>'; }).join('');

    /* #gnCctv(2곳)를 2화면으로 옮긴다 — 기존 바로출동 CCTV 렌더러 그대로 재사용 */
    var cctv = $('gnCctv'), main = $('dvCctvMain');
    if (cctv && main) main.appendChild(cctv);

    dvBind();
    dvRenderRadar();
    dvUpdateReceiptUI();
  }

  /* ── 이벤트 바인딩 ───────────────────────────────────────────────────── */
  function dvBind() {
    var steps = $('dvSteps');
    if (steps) steps.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('button') : null; if (!b) return;
      e.preventDefault(); e.stopPropagation();
      if (b.hasAttribute('data-dvstep')) dvSetStep(Number(b.getAttribute('data-dvstep')) || 1);
      else if (b.hasAttribute('data-dvdir')) dvSetStep(V.step + (Number(b.getAttribute('data-dvdir')) || 1));
    });
    var sendBtn = $('dvSendBtn'); if (sendBtn) sendBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); dvOpenSheet(''); });
    var navBtn = $('dvNavBtn'); if (navBtn) navBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); var p = curPos(); dvOpenNav(p.lat, p.lng, '내 위치'); });
    var simBtn = $('dvSimBtn'); if (simBtn) simBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); dvRadarNext(); });
    var toP3 = $('dvToP3'); if (toP3) toP3.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); dvSetStep(3); });
    var p2back = $('dvP2Back'); if (p2back) p2back.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); dvSetStep(1); });
    var p3back = $('dvP3Back'); if (p3back) p3back.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); dvSetStep(2); });
    var emptyGo = $('dvEmptyGo'); if (emptyGo) emptyGo.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); dvSetStep(1); dvOpenSheet('rekka'); });
    var ctrlSw = $('dvCtrlSw'); if (ctrlSw) ctrlSw.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); dvToggleControl(); });
    var goBtn = $('dvGoBtn'); if (goBtn) goBtn.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); dvGoTap(); });

    /* 시트 */
    var sheetBd = $('dvSheetBd'); if (sheetBd) sheetBd.addEventListener('click', function (e) { e.preventDefault(); dvCloseSheet(); });
    var sheetX = $('dvSheetX'); if (sheetX) sheetX.addEventListener('click', function (e) { e.preventDefault(); dvCloseSheet(); });
    var choices = $('dvChoices'); if (choices) choices.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-dvch]') : null; if (!b) return;
      e.preventDefault(); e.stopPropagation();
      dvSheetSub(b.getAttribute('data-dvch'));
    });
    $$('[data-dvback]').forEach(function (b) { b.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); dvSheetSub(''); }); });
    var chips = $('dvSymChips'); if (chips) chips.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.dv-chip') : null; if (!b) return;
      e.preventDefault(); e.stopPropagation();
      V.sym = b.getAttribute('data-sym') || '견인';
      $$('.dv-chip', chips).forEach(function (c) { c.classList.toggle('on', c === b); });
      dvUpdateRekkaBtn();
    });
    var fp = $('dvFriendPhone'); if (fp) fp.addEventListener('input', function () { fp.value = fmtTel(fp.value); dvUpdateFriendBtn(); });
    var rp = $('dvRekkaPhone'); if (rp) rp.addEventListener('input', function () { rp.value = fmtTel(rp.value); dvUpdateRekkaBtn(); });
    var rck = $('dvRekkaConsent'); if (rck) rck.addEventListener('change', function () { try { localStorage.setItem('rk_gonow_consent_v1', rck.checked ? '1' : '0'); } catch (eCk0) {} var gc = document.getElementById('gnConsent'); if (gc) gc.checked = rck.checked; dvUpdateRekkaBtn(); try { window.__rk815tConsent = { on: rck.checked, at: Date.now() }; } catch (eCk1) {} });
    var rc = $('dvRekkaCar'); if (rc) rc.addEventListener('input', function () { var tag = $('dvCarTag'); if (tag && tag.textContent === '내 차 자동 채움') tag.textContent = '직접 입력'; });
    var fsend = $('dvFriendSend'); if (fsend) fsend.addEventListener('click', function (e) { e.preventDefault(); dvSendFriend(); });
    var rsub = $('dvRekkaSubmit'); if (rsub) rsub.addEventListener('click', function (e) { e.preventDefault(); dvSubmitDispatchReal(); });
    var sbtn = $('dvShareBtn'); if (sbtn) sbtn.addEventListener('click', function (e) { e.preventDefault(); dvDoShare(); });
    var scopy = $('dvShareCopy2'); if (scopy) scopy.addEventListener('click', function (e) { e.preventDefault(); var p = curPos(); dvCopyLink(locUrl(p.lat, p.lng), true); });
    var rgo = $('dvReceiptGo'); if (rgo) rgo.addEventListener('click', function (e) { e.preventDefault(); clearTimeout(V.autoAdvTimer); dvCloseSheet(true); dvSetStep(3); });
    var links = $('dvReceiptLinks'); if (links) links.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('[data-dvcopy]') : null; if (!b) return;
      e.preventDefault(); e.stopPropagation(); dvCopyLink(b.getAttribute('data-dvcopy'), true);
    });

    /* 내비 시트 */
    var nb = $('dvNavBd'); if (nb) nb.addEventListener('click', function (e) { e.preventDefault(); dvCloseNav(); });
    var nx = $('dvNavX'); if (nx) nx.addEventListener('click', function (e) { e.preventDefault(); dvCloseNav(); });
    var nc = $('dvNavClose'); if (nc) nc.addEventListener('click', function (e) { e.preventDefault(); dvCloseNav(); });

    /* 스와이프 — 3화면 좌우 (capture · 가로 우세일 때만 가로채고 세로/지도 드래그는 통과) */
    var sw = null;
    gnRoot.addEventListener('touchstart', function (e) {
      if (!V.open || V.sheet || V.navOpen || !e.touches || e.touches.length !== 1) { sw = null; return; }
      /* v860r — 바로출동 탭 전환은 상단 ①②③④ 버튼·양쪽 ‹ › 화살표로만 (스와이프 탭 튐 0) */
      if (!window.__rk860rSwipeOn) { sw = null; return; }
      var tg = e.target;
      /* v860r — 지도 영역 손가락 드래그 = 지도 이동 전용 (스와이프 탭 튐 0) */
      try { if (tg && tg.closest && tg.closest('.dv-sheet,.dv-sheet-bd,.dv-ctrl-list,.dv-chips,#dvTrack,#dvTrackMap,#dvRadarWrap,#gnMap,.gn-map,.gn-map-inner,.leaflet-container')) { sw = null; return; } } catch (e0) {}
      var t = e.touches[0]; sw = { x: t.clientX, y: t.clientY, dx: 0, dy: 0, horiz: null };
    }, true);
    gnRoot.addEventListener('touchmove', function (e) {
      if (!sw || !e.touches || e.touches.length !== 1) return;
      var t = e.touches[0]; sw.dx = t.clientX - sw.x; sw.dy = t.clientY - sw.y;
      if (sw.horiz === null && (Math.abs(sw.dx) > 14 || Math.abs(sw.dy) > 14)) sw.horiz = Math.abs(sw.dx) > Math.abs(sw.dy) * 1.25;
      if (sw.horiz) { try { e.preventDefault(); e.stopPropagation(); } catch (e0) {} }
    }, { passive: false, capture: true });
    gnRoot.addEventListener('touchend', function () {
      if (!sw) return;
      var s = sw; sw = null;
      if (s.horiz && Math.abs(s.dx) >= 56) dvSetStep(V.step + (s.dx < 0 ? 1 : -1));
    }, true);
    gnRoot.addEventListener('touchcancel', function () { sw = null; }, true);
  }

  /* ── 토스트 ──────────────────────────────────────────────────────────── */
  function dvToast(msg, ms) {
    var el = $('dvToast'); if (!el) return;
    V.lastToast = String(msg || ''); V.toastCount++;
    el.textContent = V.lastToast; el.hidden = false;
    try { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; } catch (e0) {}
    clearTimeout(V.toastTimer);
    V.toastTimer = setTimeout(function () { try { el.hidden = true; } catch (e1) {} }, ms || 2600);
  }

  /* ── 단계 전환 ───────────────────────────────────────────────────────── */
  function dvSetStep(n) {
    var maxS = $('dvP4') ? 4 : 3;   /* v815u — ④ 사고대응·보험사 추가(4화면) */
    n = Math.max(1, Math.min(maxS, Number(n) || 1));
    if (V.step === n) { dvSyncStepUi(); return; }
    var dir = n > V.step ? 1 : -1;
    V.step = n;
    dvSyncStepUi(dir);
    if (n === 2) dvEnterCctv();
    if (n === 3) dvEnterTrack();
    if (n === 4) { try { if (window.__rk815uOnStep4) window.__rk815uOnStep4(); } catch (eU4) {} }   /* v815u */
  }
  function dvSyncStepUi(dir) {
    if (!gnRoot) return;
    gnRoot.setAttribute('data-dvstep', String(V.step));
    $$('.dv-step').forEach(function (b) { var on = Number(b.getAttribute('data-dvstep')) === V.step; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on ? 'true' : 'false'); });
    var p1 = $('dvP1'), p2 = $('dvP2'), p3 = $('dvP3'), p4 = $('dvP4');
    if (p1) p1.hidden = (V.step !== 1);
    if (p2) { var was = p2.hidden; p2.hidden = (V.step !== 2); if (was && V.step === 2) dvSlide(p2, dir); }
    if (p3) { var was3 = p3.hidden; p3.hidden = (V.step !== 3); if (was3 && V.step === 3) dvSlide(p3, dir); }
    if (p4) { var was4 = p4.hidden; p4.hidden = (V.step !== 4); if (was4 && V.step === 4) dvSlide(p4, dir); }   /* v815u — 4화면 */
  }
  function dvSlide(el, dir) {
    try {
      var k = (dir || 1) > 0 ? 'dvInR' : 'dvInL';
      el.classList.remove('dvInR', 'dvInL'); void el.offsetWidth; el.classList.add(k);
      setTimeout(function () { try { el.classList.remove(k); } catch (e0) {} }, 320);
    } catch (e1) {}
  }

  /* ── 2화면: 주변 CCTV 자동 라이브 ───────────────────────────────────── */
  function dvEnterCctv() {
    dvKickCctv(0);
  }
  function dvKickCctv(tryN) {
    if (!V.open || V.step !== 2) return;
    var box = $('gnCctv'); if (!box) return;
    var cards = $$('.gn-cctv-card', box);
    if (!cards.length) {
      if ((tryN || 0) < 40) setTimeout(function () { dvKickCctv((tryN || 0) + 1); }, 250);
      return;
    }
    var c0 = cards[0];
    if (c0 && !c0.classList.contains('is-live')) { try { c0.click(); } catch (e0) {} }
    setTimeout(function () {
      try {
        V.cctvLiveSeen = $$('.gn-cctv-card.is-live', box).length;
        var info = $('dvP2Info');
        var n = cards.length, nm = (cards[0].querySelector('.gn-cctv-name') || {}).textContent || '';
        if (info) info.textContent = '가장 가까운 도로 CCTV ' + (nm ? ('「' + nm + '」 ') : '') + '실시간 연결 · 다른 카메라를 톡 하면 그 카메라도 라이브';
      } catch (e1) {}
    }, 650);
  }

  /* ── 레이더 (1차 파랑 → 2차 빨강 → 3차 주황/보라 + 상황실 지역 섹터) ── */
  function sectorMarkup(labels) {
    var h = '<g class="dv-sector">';
    h += '<path class="dv-sector-line" d="M180,180 L46,84"></path>';
    h += '<path class="dv-sector-line alt" d="M180,180 L314,84"></path>';
    h += '<path class="dv-sector-line" d="M180,180 L180,348"></path>';
    h += '<path class="dv-sector-arc" d="M46,84 A152,152 0 0 1 314,84"></path>';
    if (labels) {
      h += '<text class="dv-sector-tx" x="30" y="70">경기 서부권</text>';
      h += '<text class="dv-sector-tx alt" x="266" y="70">경기 동부권</text>';
      h += '<text class="dv-sector-tx" x="152" y="352">경기 남부권</text>';
    }
    return h + '</g>';
  }
  function radarMarkup(level, opts) {
    opts = opts || {};
    if (!level) return '';
    var h = '';
    if (level === 1) {
      h += '<circle class="dv-mesh" cx="180" cy="180" r="22"></circle><circle class="dv-mesh" cx="180" cy="180" r="43"></circle><circle class="dv-mesh" cx="180" cy="180" r="64"></circle>';
      h += '<g class="dv-sweep dv-sweep-1"><path d="M180,180 L180,116 A64,64 0 0 1 225,130 Z"></path></g>';
      h += '<circle class="dv-ring dv-ring-1" cx="180" cy="180" r="64"></circle>';
    } else if (level === 2) {
      h += '<circle class="dv-wave dv-wave-2 w1" cx="180" cy="180" r="110"></circle><circle class="dv-wave dv-wave-2 w2" cx="180" cy="180" r="110"></circle><circle class="dv-wave dv-wave-3 w3" cx="180" cy="180" r="110"></circle>';
      h += '<circle class="dv-ring dv-ring-2" cx="180" cy="180" r="110"></circle>';
    } else {
      h += '<circle class="dv-wave dv-wave-3 w1" cx="180" cy="180" r="152"></circle><circle class="dv-wave dv-wave-3 w2" cx="180" cy="180" r="152"></circle><circle class="dv-wave dv-wave-3 w3" cx="180" cy="180" r="152"></circle>';
      h += '<circle class="dv-ring dv-ring-3b" cx="180" cy="180" r="157"></circle><circle class="dv-ring dv-ring-3" cx="180" cy="180" r="152"></circle>';
      h += sectorMarkup(opts.labels !== false);
    }
    return h;
  }
  function dvRenderRadar() {
    var svg = $('dvRadarSvg'); if (svg) svg.innerHTML = radarMarkup(V.radar, { labels: true });
    var st = $('dvRadarStatus'), tx = $('dvRadarTx');
    /* v906 (105④) — 위치 미연결(GPS 없음)이면 핀·«1차 5km 반경 이내 관제 중» 배지 숨김 */
    var _noLoc = true;
    try { var _gp = window.__goNowPos; _noLoc = !(_gp && isFinite(_gp.lat) && isFinite(_gp.lng)); } catch (eNl) {}
    try { var _gn = $('goNow'); if (_gn) _gn.classList.toggle('rk906-noloc', _noLoc); } catch (eNl2) {}
    if (st) {
      st.hidden = !(V.radar > 0) || _noLoc;
      st.classList.toggle('is-l1', V.radar === 1); st.classList.toggle('is-l2', V.radar === 2); st.classList.toggle('is-l3', V.radar === 3);
    }
    if (tx) tx.textContent = (V.radar > 0 && !_noLoc) ? RADAR_TX[V.radar] : '';
    dvRenderTrackRadar();
    try { window.__rk815tRadarDom = { level: V.radar, r1: document.querySelectorAll('.dv-ring-1').length, r2: document.querySelectorAll('.dv-ring-2').length, r3: document.querySelectorAll('.dv-ring-3').length, sector: document.querySelectorAll('.dv-sector').length }; } catch (e0) {}
  }
  function dvRadarSet(n) {
    V.radar = Math.max(0, Math.min(3, Number(n) || 0));
    dvRenderRadar();
    if (V.receipt) { V.receipt.radar = V.radar; dvSaveReceipt(); }
    if (V.radar > 0 && V.status === 'searching') dvToast(RADAR_TX[V.radar], 2200);
    dvUpdateTrackInfo();
  }
  function dvRadarNext() {
    var nxt = V.radar >= 3 ? 1 : (V.radar + 1);
    dvRadarSet(nxt);
    return nxt;
  }
  function dvStartRadarAuto() {
    dvStopRadarAuto();
    V.radarTimers = [setTimeout(function () {
      if (!V.open || V.status !== 'searching' || V.radar !== 1) return;
      dvRadarSet(2);
      V.radarTimers.push(setTimeout(function () { if (V.open && V.status === 'searching' && V.radar === 2) dvRadarSet(3); }, AUTO_RADAR_MS));
    }, AUTO_RADAR_MS)];
  }
  function dvStopRadarAuto() { (V.radarTimers || []).forEach(function (t) { try { clearTimeout(t); } catch (e) {} }); V.radarTimers = []; }

  /* ── 시트 ────────────────────────────────────────────────────────────── */
  function dvOpenSheet(sub, opts) {
    opts = opts || {};
    dvBuild();
    V.sheet = true;
    if (opts.sym && SYMS.indexOf(opts.sym) >= 0) V.sym = opts.sym;
    var bd = $('dvSheetBd'), sh = $('dvSheet');
    if (bd) bd.hidden = false; if (sh) sh.hidden = false;
    /* 저장된 번호 · 내 차 자동 채움 */
    try {
      var fp = $('dvFriendPhone'); if (fp && !fp.value) fp.value = fmtTel(localStorage.getItem(LS_FRIEND) || savedTel() || '');
      var rp = $('dvRekkaPhone'); if (rp && !rp.value) rp.value = fmtTel(localStorage.getItem('rk_gonow_phone_v1') || savedTel() || '');
      var rck = $('dvRekkaConsent'); if (rck) rck.checked = localStorage.getItem('rk_gonow_consent_v1') === '1';
      var rc = $('dvRekkaCar');
      if (rc) {
        if (!rc.value) rc.value = savedCar() || '';
        var tag = $('dvCarTag'); if (tag) { tag.textContent = rc.value ? '내 차 자동 채움' : '선택'; tag.className = 'opt' + (rc.value ? ' ok' : ''); }
      }
    } catch (e0) {}
    $$('.dv-chip', $('dvSymChips')).forEach(function (c) { c.classList.toggle('on', c.getAttribute('data-sym') === V.sym); });
    dvUpdateFriendBtn(); dvUpdateRekkaBtn();
    dvSheetSub(sub || '', true);
    try { window.__rk815tSheet = { open: true, sub: V.sub, sym: V.sym }; } catch (e1) {}
  }
  function dvCloseSheet(silent) {
    V.sheet = false; V.sub = '';
    var bd = $('dvSheetBd'), sh = $('dvSheet');
    if (bd) bd.hidden = true; if (sh) sh.hidden = true;
    try { window.__rk815tSheet = { open: false, sub: '' }; } catch (e0) {}
  }
  function dvSheetSub(sub, keep) {
    V.sub = sub || '';
    var sh = $('dvSheet');
    var choices = $('dvChoices');
    var subs = { friend: $('dvSubFriend'), rekka: $('dvSubRekka'), share: $('dvSubShare') };
    var rec = $('dvReceipt');
    var ttl = $('dvSheetTtl'), stx = $('dvSheetSubTx');
    if (rec) rec.hidden = true;
    if (choices) choices.hidden = !!V.sub;
    Object.keys(subs).forEach(function (k) { if (subs[k]) subs[k].hidden = (k !== V.sub); });
    if (ttl) ttl.textContent = '내 위치 전송';
    if (stx) stx.textContent = '누구에게 어떻게 보낼까요?';
    if (!keep) { if (sh) sh.scrollTop = 0; }
    if (V.sub === 'share') {
      var p = curPos(); var lk = $('dvShareLink'); if (lk) lk.textContent = locUrl(p.lat, p.lng);
      var shh = $('dvShareHint'); if (shh) shh.textContent = (typeof navigator.share === 'function') ? '폰 기본 공유 시트로 위치 + 관제 링크를 한 번에 보내요.' : '이 브라우저는 공유 시트를 지원하지 않아요 — [공유하기]를 누르면 링크를 복사해 드려요.';
    }
    try { window.__rk815tSheet = { open: V.sheet, sub: V.sub, sym: V.sym }; } catch (e0) {}
  }
  function dvUpdateFriendBtn() {
    var b = $('dvFriendSend'), inp = $('dvFriendPhone');
    if (b && inp) b.disabled = !validTel(inp.value);
  }
  function dvUpdateRekkaBtn() {
    var b = $('dvRekkaSubmit'), inp = $('dvRekkaPhone'), ck = $('dvRekkaConsent');
    if (b && inp) b.disabled = !validTel(inp.value) || !(ck && ck.checked);   /* v860 2b — 접수 동의 체크까지 해야 접수 버튼 활성 */
  }

  /* ① 친구·가족 — 위치 + 내비 링크 sms: */
  function dvSendFriend() {
    var inp = $('dvFriendPhone'); var to = digits(inp ? inp.value : '');
    if (!/^010\d{8}$/.test(to)) { dvUpdateFriendBtn(); dvToast('받는 사람 번호를 010-XXXX-XXXX로 넣어 주세요'); return false; }
    try { localStorage.setItem(LS_FRIEND, fmtTel(to)); } catch (e0) {}
    var p = curPos(); var url = locUrl(p.lat, p.lng);
    var body = '[렉카연대] 내 위치를 보냈어요.' + (window.__goNowAddr ? ('\n주소: ' + window.__goNowAddr) : '') + ' 아래 링크를 누르면 티맵·카카오내비·네이버지도로 바로 길찾기 돼요.\n' + url;
    var href = 'sms:' + to + '?body=' + encodeURIComponent(body);
    V.lastSms = href;
    try { window.__rk815tLastSms = href; } catch (e1) {}
    dvFinishSend('친구·가족에게 위치를 보냈어요 (' + fmtTel(to) + ') — 주변 CCTV로 이동했어요');
    try { location.href = href; } catch (e2) {}
    return true;
  }

  /* ③ 공유하기 — navigator.share · 미지원/실패 시 링크 복사 안내 */
  function dvCopyLink(url, notify) {
    var ok = function () { V.lastShare = 'copy'; if (notify) dvToast('링크가 복사됐어요 — 카톡·문자에 붙여넣기'); return true; };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        var pr = navigator.clipboard.writeText(url);
        if (pr && pr.then) { pr.then(ok)['catch'](function () { V.lastShare = 'manual'; if (notify) dvToast('링크는 아래 칸에 있어요 — 길게 눌러 복사하세요'); }); return true; }
      }
    } catch (e0) {}
    V.lastShare = 'manual'; if (notify) dvToast('링크는 아래 칸에 있어요 — 길게 눌러 복사하세요');
    return false;
  }
  function dvDoShare() {
    var p = curPos(); var url = locUrl(p.lat, p.lng);
    var title = '렉카연대 내 위치', text = '내 위치를 보냈어요. 링크를 누르면 티맵·카카오내비·네이버지도로 바로 길찾기 돼요.';
    V.lastShare = '';
    var ok = function (mode) {
      V.lastShare = mode;
      dvFinishSend(mode === 'copy' ? '위치 링크를 복사했어요 — 카톡·문자에 붙여넣기 · 주변 CCTV로 이동했어요' : '위치 링크를 공유했어요 — 주변 CCTV로 이동했어요');
    };
    if (typeof navigator.share === 'function') {
      try {
        var pr = navigator.share({ title: title, text: text, url: url });
        if (pr && pr.then) {
          pr.then(function () { ok('share'); })['catch'](function (err) {
            if (err && err.name === 'AbortError') { V.lastShare = 'abort'; dvToast('공유를 취소했어요'); }
            else { var done = dvCopyLink(url, false); if (done) ok('copy'); else { dvToast('공유 시트를 열 수 없어 링크를 복사할게요'); } }
          });
          return true;
        }
        ok('share'); return true;
      } catch (e0) {}
    }
    var d2 = dvCopyLink(url, false);
    if (d2) ok('copy');
    return true;
  }
  function dvFinishSend(toastMsg) {
    clearTimeout(V.autoAdvTimer);
    try { if (typeof window.__rk815tCloseSheetOnly !== 'function') {} } catch (e0) {}
    dvCloseSheet(true);
    dvSetStep(2);
    dvToast(toastMsg, 2800);
    try { window.__rk815tLastAdvance = { at: Date.now(), step: V.step, toast: toastMsg }; } catch (e1) {}
  }

  /* ② 렉카연대 접수 — 비회원 010 필수 · 증상 1탭 · 내 차 자동 채움 → 접수번호 + 관제 링크 */
  function dvSubmitDispatch() {
    var inp = $('dvRekkaPhone'); var phone = fmtTel(inp ? inp.value : '');
    if (!validTel(phone)) { dvUpdateRekkaBtn(); dvToast('비회원 접수는 010-XXXX-XXXX 번호가 꼭 필요해요'); return false; }
    var car = ($('dvRekkaCar') && $('dvRekkaCar').value || '').trim();
    var p = curPos();
    var btn = $('dvRekkaSubmit'); if (btn) { btn.disabled = true; btn.textContent = '접수 중…'; }
    try { localStorage.setItem('rk_gonow_phone_v1', phone); } catch (e0) {}
    var photoN = (window.__rk815uPhotoCount ? window.__rk815uPhotoCount() : 0) || 0;
    var mineD = savedCarObj(); var payload = { name: (mineD && mineD.name) || '', phone: phone, service: V.sym, symptom: V.sym, car: car, vehicle_no: (mineD && mineD.car) || car, car_model: (mineD && mineD.model) || '', fee_basis: (mineD && mineD.model) || car, ins: (mineD && mineD.ins) || '', lat: p.lat, lng: p.lng, addr: (window.__goNowAddr || ''), member: mineD ? 1 : 0, src: 'gonow-v816f', photos: photoN, radius_km: 5 };
    try { window.__rk815tLastPost = payload; } catch (e1) {}
    var finish = function (code, mock) {
      if (btn) { btn.disabled = false; btn.textContent = '렉카연대 접수하기'; }
      dvMakeReceipt(code, mock, phone, car, p);
      dvShowReceipt();
      clearTimeout(V.autoAdvTimer);
      if (mock) {
        V.autoAdvTimer = setTimeout(function () {
          if (!V.open || !V.sheet || V.sub !== 'receipt') return;
          dvCloseSheet(true);
          dvSetStep(2);
          dvToast('접수 완료 · 접수번호 ' + V.receipt.code + ' — 주변 CCTV로 이동했어요', 3000);
          try { window.__rk815tLastAdvance = { at: Date.now(), step: V.step, code: V.receipt.code, toast: V.lastToast }; } catch (e2) {}
        }, 1600);
      }
      return true;
    };
    try {
      var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var to = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e0) {} }, 8000);
      fetch(API + '/api/dispatch/onelink', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          clearTimeout(to);
          if (j && j.ok && j.code) finish(String(j.code), false);
          else finish(dvLocalCode(), true);
        })['catch'](function () { clearTimeout(to); finish(dvLocalCode(), true); });
    } catch (e2) { finish(dvLocalCode(), true); }
    return true;
  }
  /* v816f ③ — 실서버 접수함 POST /api/dispatch/request (KV dispatch_requests_v1 · 접수번호 REQ-MMDD-NNN)
     실패(오프라인) 시 기존 onelink → 그래도 안 되면 로컬 모의 접수로 안내(접수번호 815xxx · 미리보기 표시) */
  function dvSubmitDispatchReal() {
    var inp = $('dvRekkaPhone'); var phone = fmtTel(inp ? inp.value : '');
    if (!validTel(phone)) { dvUpdateRekkaBtn(); dvToast('비회원 접수는 010-XXXX-XXXX 번호가 꼭 필요해요'); return false; }
    var ck = $('dvRekkaConsent');
    if (!(ck && ck.checked)) { dvToast('개인정보 이용 동의(출동 연결용)에 체크해 주세요'); try { if (ck) ck.focus(); } catch (eCk2) {} return false; }
    var car = ($('dvRekkaCar') && $('dvRekkaCar').value || '').trim();
    var p = curPos();
    var btn = $('dvRekkaSubmit'); if (btn) { btn.disabled = true; btn.textContent = '접수 중…'; }
    try { localStorage.setItem('rk_gonow_phone_v1', phone); } catch (e0) {}
    var photoN = (window.__rk815uPhotoCount ? window.__rk815uPhotoCount() : 0) || 0;
    var mineD2 = savedCarObj(); var payload = { name: (mineD2 && mineD2.name) || '', phone: phone, symptom: V.sym || '출동', service: V.sym || '출동', car: car, vehicle_no: (mineD2 && mineD2.car) || car, car_model: (mineD2 && mineD2.model) || '', fee_basis: (mineD2 && mineD2.model) || car, ins: (mineD2 && mineD2.ins) || '', lat: p.lat, lng: p.lng,
      addr: (window.__goNowAddr || ''), photos: photoN, member: mineD2 ? 1 : 0, src: 'gonow-v816f', ver: '816f' };
    try { window.__rk815tLastPost = payload; window.__rk816fDispatchPost = payload; } catch (e1) {}
    var finish = function (code, mock) {
      if (btn) { btn.disabled = false; btn.textContent = '렉카연대 접수하기'; }
      dvMakeReceipt(code, mock, phone, car, p);
      dvShowReceipt();
      clearTimeout(V.autoAdvTimer);
      return true;
    };
    var localFallback = function () {
      try {
        var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        var to = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e0) {} }, 6000);
        fetch(API + '/api/dispatch/onelink', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined })
          .then(function (r) { return r.json(); })
          .then(function (j) { clearTimeout(to); if (j && j.ok && j.code) finish(String(j.code), false); else finish(dvLocalCode(), true); })
          ['catch'](function () { clearTimeout(to); finish(dvLocalCode(), true); });
      } catch (e2) { finish(dvLocalCode(), true); }
    };
    try {
      var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
      var to = setTimeout(function () { try { if (ctl) ctl.abort(); } catch (e0) {} }, 8000);
      fetch(API + '/api/dispatch/request', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          clearTimeout(to);
          if (j && j.ok && j.code) finish(String(j.code), false);
          else localFallback();
        })['catch'](function () { clearTimeout(to); localFallback(); });
    } catch (e3) { localFallback(); }
    return true;
  }
  function dvLocalCode() { return '815' + String(100 + (Math.floor(Date.now() / 1000) % 900)); }
  function dvMakeReceipt(code, mock, phone, car, p) {
    V.code = String(code || '');
    V.receipt = { code: V.code, sym: V.sym, phone: phone || '', car: car || '', lat: p.lat, lng: p.lng, at: Date.now(),
      status: 'searching', radar: 1, role: 'customer', mock: !!mock, driver: null, progress: 0 };
    V.status = 'searching'; V.radar = 1; V.control = false; V.role = 'customer'; V.moveProg = 0;
    dvSaveReceipt();
    dvRenderRadar();
    dvStartRadarAuto();
    dvUpdateTrackInfo();
    try { window.__rk815tReceipt = V.receipt; } catch (e0) {}
  }
  function dvSaveReceipt() { try { localStorage.setItem(LS_RECEIPT, JSON.stringify(V.receipt)); } catch (e0) {} }
  function dvLoadReceipt() {
    try {
      var r = JSON.parse(localStorage.getItem(LS_RECEIPT) || 'null');
      if (r && r.code && r.status && r.status !== 'done') return r;
      if (r && r.status === 'done') { localStorage.removeItem(LS_RECEIPT); }
    } catch (e0) {}
    return null;
  }
  function dvShowReceipt() {
    V.sub = 'receipt';
    var choices = $('dvChoices'); if (choices) choices.hidden = true;
    ['dvSubFriend', 'dvSubRekka', 'dvSubShare'].forEach(function (id) { var el = $(id); if (el) el.hidden = true; });
    var rec = $('dvReceipt'); if (rec) rec.hidden = false;
    var ttl = $('dvSheetTtl'), stx = $('dvSheetSubTx');
    if (ttl) ttl.textContent = '접수 완료'; if (stx) stx.textContent = '';
    var r = V.receipt || {};
    var codeEl = $('dvReceiptCode'); if (codeEl) codeEl.textContent = '접수번호 ' + (r.code || '');
    var txEl = $('dvReceiptTx');
    if (txEl) txEl.innerHTML = (r.sym || '출동') + ' 접수됐어요' + (r.mock ? ' <span class="dv-mock">(미리보기 모의 접수)</span>' : '') + '. 배정된 담당 기사님이 <b>' + TEL + '</b>로 연락드려요 · 접수 확인이 필요하면 <b>' + TEL + '</b>로 전화해 주세요';
    /* v816f ③ — v860n: 개인번호 문자 링크 제거 → [📞 1599-4984 접수 확인 전화] tel: 1탭 */
    try {
      var smsA = $('dvReceiptSms');
      if (smsA) {
        var bodySms = '[렉카연대 접수 ' + (r.code || '') + '] ' + (r.sym || '출동')
          + (r.car ? (' · ' + r.car) : '')
          + ' · 연락처 ' + (r.phone || '')
          + ' · 위치 ' + ((window.__goNowAddr) ? window.__goNowAddr : (Number(r.lat || 0).toFixed(5) + ', ' + Number(r.lng || 0).toFixed(5)))
          + (r.mock ? ' · [미리보기 모의]' : '');
        smsA.setAttribute('href', 'tel:15994984');
        smsA.textContent = '📞 1599-4984 접수 확인 전화';
        window.__rk816fReceiptSms = { href: smsA.getAttribute('href'), body: bodySms, code: r.code || '' };
      }
    } catch (eSms0) {}
    try { var hnt = rec && rec.querySelector('.dv-hint'); if (hnt) hnt.textContent = r.mock ? '잠시 후 자동으로 ② 주변 CCTV 화면으로 이동해요…' : '① [📞 1599-4984 접수 확인 전화]를 누르면 바로 연결돼요 · 이 화면은 닫아도 접수는 실시간 접수함에 남아요'; } catch (eH0) {}
    var links = $('dvReceiptLinks');
    if (links) {
      var base = 'https://rekka24h.kr/rekka-24h/talk.html';
      var rows = [
        ['고객 관제', base + '?dispatch=' + encodeURIComponent(r.code || '')],
        ['기사 관제', base + '?driver=' + encodeURIComponent(r.code || '')],
        ['상황실 4984', base + '?control=1']
      ];
      links.innerHTML = rows.map(function (x) {
        return '<div class="dv-linkrow"><b>' + x[0] + '</b><code>' + esc(x[1]) + '</code><button type="button" data-dvcopy="' + esc(x[1]) + '">복사</button></div>';
      }).join('');
    }
    try { window.__rk815tSheet = { open: V.sheet, sub: 'receipt', code: r.code || '' }; window.__rk815tReceiptShown = { code: r.code || '', at: Date.now() }; } catch (e1) {}
  }
  function dvUpdateReceiptUI() { /* reserved */ }

  /* ── 3화면: 실시간 관제 ─────────────────────────────────────────────── */
  function stageToStatus(stage, driver) {
    stage = Number(stage) || 0;
    if (stage >= 4) return 'done';
    if (stage === 1) return 'moving';
    if (stage >= 2) return 'working';
    return driver ? 'assigned' : 'searching';
  }
  function dvEnterTrack() {
    if (V.control) { dvLoadControl(); dvRenderCtrlList(); }
    if (V.receipt) {
      if (V.status === 'searching' && !V.control) {
        clearTimeout(V.assignTimer);
        V.assignTimer = setTimeout(function () { if (V.open && V.step === 3 && V.status === 'searching') dvAssignDriver(); }, ASSIGN_DELAY_MS);
      }
      dvUpdateTrackInfo();
    }
    dvEmptyState();
  }
  function dvEmptyState() {
    var empty = $('dvEmpty'), eta = $('dvEta'), go = $('dvGoBtn'), sp = $('dvP3Spacer'), list = $('dvCtrlList');
    var has = !!V.receipt;
    var showEmpty = !has && !V.control;
    if (empty) empty.hidden = !showEmpty;
    if (eta) eta.hidden = !has;
    if (go) go.hidden = !has;
    if (sp) sp.style.display = (!showEmpty && !(V.control && list && !list.hidden)) ? '' : 'none';
    if (list) list.hidden = !(V.control);
    var tr = $('dvTrack'); if (tr) tr.style.display = showEmpty ? 'none' : '';
  }
  function dvAssignDriver() {
    if (!V.receipt) return;
    V.status = 'assigned';
    if (V.receipt) { V.receipt.status = 'assigned'; V.receipt.driver = V.receipt.driver || { name: '김기사', vehicle_no: '82가0291' }; dvSaveReceipt(); }
    dvStopRadarAuto();
    dvRenderRadar();
    dvUpdateTrackInfo();
    dvToast('기사님이 배정됐어요 — [출발]을 누르면 실시간 이동이 시작돼요', 2400);
  }
  function dvRenderTrackRadar() {
    var g = $('dvTrackRadar'); if (!g) return;
    var lvl = Math.max(V.radar, 0) || 0;
    var inner = radarMarkup(lvl, { labels: false });
    if (V.control && lvl < 3) inner = (inner || '') + sectorMarkup(false);
    g.innerHTML = '<g transform="translate(262,190) scale(0.52) translate(-180,-180)">' + inner + '</g>';
    var sc = $('dvSectorChip'); if (sc) sc.hidden = !(V.control || V.radar >= 3);
  }
  function dvUpdateTrackInfo() {
    var r = V.receipt;
    var code = $('dvTrackCode'), chip = $('dvStageChip');
    if (code) code.textContent = V.control ? '상황실 4984 · 전체 관제' : (r ? ('접수 #' + r.code) : '접수 대기');
    var map = {
      idle: { t: '내 위치 전송으로 접수하세요', c: '' },
      searching: { t: '기사님 찾는 중 · ' + (V.radar ? ([, '1차 5km', '2차 15km', '3차 30km'][V.radar] || '') : ''), c: 'blue' },
      assigned: { t: '기사 배정됨 · 출발 대기', c: 'blue' },
      moving: { t: '기사님이 이동 중', c: 'orange' },
      working: { t: '도착 · 작업 중', c: 'teal' },
      done: { t: '출동 완료 · 위치 전송 꺼짐', c: 'gray' }
    };
    var st = V.control ? { t: '상황실 모드 · 대기/출동 건 전체', c: 'red' } : (map[V.status] || map.idle);
    if (chip) { chip.textContent = st.t; chip.className = 'dv-stagechip' + (st.c ? (' is-' + st.c) : ''); }

    /* 남은 거리 / ETA / GPS */
    var eta = $('dvEta'), kmEl = $('dvEtaKm'), minEl = $('dvEtaMin'), gpsTx = $('dvGpsTx'), dot = $('dvGpsDot');
    var total = 6.0;
    var p = Math.max(0, Math.min(1, V.moveProg));
    var rem = total * (1 - p);
    if (kmEl) kmEl.textContent = rem.toFixed(1);
    if (minEl) minEl.textContent = V.status === 'done' ? '도착 완료' : (V.status === 'working' ? '현장 작업 중' : ('약 ' + Math.max(1, Math.ceil(rem / 45 * 60)) + '분'));
    if (gpsTx) gpsTx.textContent = V.gpsOn ? ('위치 전송 중 · ' + Math.round(GPS_MS / 1000) + '초 갱신') : (V.status === 'done' ? '위치 전송 꺼짐 · 추적 링크 만료' : '위치 전송 대기');
    if (dot) dot.classList.toggle('is-on', !!V.gpsOn);

    var go = $('dvGoBtn');
    if (go) {
      var lbl = { searching: '기사님 배정 대기 중…', assigned: '출발', moving: '도착', working: '완료', done: '완료됨' }[V.status] || '출발';
      if (V.status === 'searching') { lbl = '기사 배정 · 출발'; }
      go.textContent = lbl;
      go.disabled = (V.status === 'done');
      go.classList.toggle('is-arrive', V.status === 'moving');
      go.classList.toggle('is-done', V.status === 'done');
      go.classList.toggle('is-work', V.status === 'working');
    }
    dvUpdateDriverPin();
    dvEmptyState();
    try { window.__rk815tState = dvSnapshot(); } catch (e0) {}
  }
  function dvBezier(p) {
    var x = (1 - p) * (1 - p) * 78 + 2 * (1 - p) * p * 140 + p * p * 262;
    var y = (1 - p) * (1 - p) * 96 + 2 * (1 - p) * p * 70 + p * p * 190;
    return { x: x, y: y };
  }
  function dvUpdateDriverPin() {
    var g = $('dvDrvG'); if (!g) return;
    var pt = dvBezier(V.moveProg);
    g.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ',' + pt.y.toFixed(1) + ')');
  }
  function dvGoTap() {
    if (!V.receipt) return false;
    if (V.status === 'searching' || V.status === 'assigned') {
      /* [출발] → 실시간 관제로 자동 이동 · GPS 5초 ON · 이동 시작 */
      V.status = 'moving'; V.receipt.status = 'moving'; V.step = 3; dvSyncStepUi(1);
      dvStartGps(); dvStartMove();
      dvSaveReceipt(); dvRenderRadar(); dvUpdateTrackInfo();
      dvToast('출발! 기사 위치를 5초마다 전송해요 — 실시간 관제 화면', 2200);
      try { window.__rk815tGoTaps = (window.__rk815tGoTaps || 0) + 1; } catch (e0) {}
      return true;
    }
    if (V.status === 'moving') {
      V.status = 'working'; V.receipt.status = 'working'; V.moveProg = 1; dvStopMove();
      dvSaveReceipt(); dvUpdateTrackInfo();
      dvToast('도착! 현장 작업을 시작해요 — [완료]를 누르면 출동이 끝나요', 2200);
      try { window.__rk815tGoTaps = (window.__rk815tGoTaps || 0) + 1; } catch (e1) {}
      return true;
    }
    if (V.status === 'working') {
      V.status = 'done'; V.receipt.status = 'done'; V.receipt.doneAt = Date.now();
      dvStopGps(); dvStopMove(); dvStopRadarAuto();
      V.radar = 0;
      try { localStorage.removeItem(LS_RECEIPT); } catch (e2) {}
      dvRenderRadar(); dvUpdateTrackInfo();
      dvToast('출동 완료 · 위치 전송을 껐어요 · 추적 링크가 만료됐어요', 2800);
      try { window.__rk815tGoTaps = (window.__rk815tGoTaps || 0) + 1; } catch (e3) {}
      return true;
    }
    return false;
  }
  function dvStartMove() {
    dvStopMove();
    V.moveTimer = setInterval(function () {
      if (!V.open || V.status !== 'moving') return;
      V.moveProg = Math.min(1, V.moveProg + 0.006);
      if (V.receipt) V.receipt.progress = V.moveProg;
      dvUpdateTrackInfo();
    }, 600);
  }
  function dvStopMove() { if (V.moveTimer) { try { clearInterval(V.moveTimer); } catch (e0) {} V.moveTimer = 0; } }
  function dvStartGps() {
    dvStopGps();
    V.gpsOn = true;
    V.gpsTimer = setInterval(function () {
      if (!V.open || !V.gpsOn) return;
      V.gpsTicks++;
      try { window.__rk815tGpsTicks = V.gpsTicks; } catch (e0) {}
      dvUpdateTrackInfo();
      /* 실제 출동 중에는 여기서 navigator.geolocation.getCurrentPosition → /step {lat,lng} 전송 (미리보기에서는 모의 카운트) */
    }, GPS_MS);
  }
  function dvStopGps() { V.gpsOn = false; if (V.gpsTimer) { try { clearInterval(V.gpsTimer); } catch (e0) {} V.gpsTimer = 0; } }

  /* 상황실 4984 모드 */
  function dvToggleControl() {
    V.control = !V.control;
    var sw = $('dvCtrlSw'); if (sw) sw.setAttribute('aria-pressed', V.control ? 'true' : 'false');
    var p3e = $('dvP3'); if (p3e) p3e.classList.toggle('is-ctrl', V.control);
    if (V.control) { dvLoadControl(); } else { V.ctrlItems = []; }
    dvRenderCtrlList(); dvRenderTrackRadar(); dvUpdateTrackInfo();
    if (V.control) dvToast('상황실 4984 모드 — 전체 대기·출동 건과 지역 섹터를 표시해요', 2200);
    return V.control;
  }
  function dvLoadControl() {
    V.ctrlItems = dvMockCtrlItems();
    dvRenderCtrlList();
    try {
      fetch(API + '/api/dispatch/radar?key=4984', { headers: { 'X-Rekka-Key': '4984' } })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || !j.ok || !Array.isArray(j.items) || !j.items.length) return;
          V.lastCtrl = j;
          V.ctrlItems = j.items.map(function (it) {
            return { code: String(it.code || ''), sym: it.service || '출동', region: it.region || it.addr || '위치 확인 중',
              stage: it.stage, stage_name: it.stage_name || '', driver: it.driver, age_s: it.age_s || 0,
              radius_km: it.radius_km || 10, open_to_all: !!it.open_to_all, mine: !!(V.receipt && String(V.receipt.code) === String(it.code)) };
          });
          if (V.receipt) {
            V.ctrlItems = V.ctrlItems.filter(function (x) { return String(x.code) !== String(V.receipt.code); });
            V.ctrlItems.unshift(dvMineCtrlItem());
          }
          dvRenderCtrlList(); dvUpdateTrackInfo();
        })['catch'](function () {});
    } catch (e0) {}
  }
  function dvMineCtrlItem() {
    var r = V.receipt;
    return { code: r.code, sym: r.sym || '출동', region: '내 위치 (부곡동)', stage: (V.status === 'assigned' ? 0 : (V.status === 'moving' ? 1 : (V.status === 'working' ? 2 : 4))),
      stage_name: '', driver: (V.status === 'assigned' || V.status === 'moving' || V.status === 'working') ? { name: '김기사', vehicle_no: '82가0291' } : null,
      age_s: Math.max(1, Math.round((Date.now() - (r.at || Date.now())) / 1000)), radius_km: V.radar ? [0, 5, 15, 30][V.radar] : 5, open_to_all: V.radar >= 3, mine: true };
  }
  function dvMockCtrlItems() {
    var arr = [
      { code: '19390', sym: '견인', region: '경기 화성 팔탄', stage: 0, driver: null, age_s: 95, radius_km: 5, open_to_all: false },
      { code: '19387', sym: '구난', region: '경기 안산 부곡', stage: 2, driver: { name: '이기사', vehicle_no: '경기80사2742' }, age_s: 35, radius_km: 15, open_to_all: false },
      { code: '19385', sym: '방전', region: '경기 수원 권선', stage: 0, driver: null, age_s: 180, radius_km: 15, open_to_all: false },
      { code: '19381', sym: '빵구', region: '경기 시흥 목감', stage: 4, driver: { name: '최기사', vehicle_no: '87노3018' }, age_s: 720, radius_km: 30, open_to_all: true }
    ];
    if (V.receipt && !arr.some(function (x) { return x.code === V.receipt.code; })) arr.unshift(dvMineCtrlItem());
    return arr;
  }
  function dvStageLabel(it) {
    var st = Number(it.stage) || 0;
    var nm = it.stage_name || ['접수', '출발', '도착', '견인중', '완료'][st] || '접수';
    if (st === 0 && !it.driver) nm = '대기';
    var rad = it.open_to_all ? '3차 30km 누구나' : ((Number(it.radius_km) || 0) >= 30 ? '3차 30km' : ((Number(it.radius_km) || 0) >= 15 ? '2차 15km' : '1차 5km'));
    return nm + ' · ' + rad;
  }
  function dvRenderCtrlList() {
    var list = $('dvCtrlList'); if (!list) return;
    dvEmptyState();
    if (!V.control) { list.innerHTML = ''; return; }
    var items = V.ctrlItems.length ? V.ctrlItems : dvMockCtrlItems();
    list.innerHTML = items.map(function (it) {
      var stg = Number(it.stage) || 0;
      var live = stg > 0 && stg < 4;
      var drv = it.driver && (it.driver.name || it.driver.vehicle_no) ? (' · ' + [it.driver.name, it.driver.vehicle_no].filter(Boolean).join(' ')) : ' · 기사 배정 대기';
      return '<div class="dv-ci' + (it.mine ? ' is-mine' : '') + '" data-dvcode="' + esc(it.code) + '">'
        + '<span class="dv-ci-sym">' + esc(it.sym || '출동') + '</span>'
        + '<span class="dv-ci-mid"><b>#' + esc(it.code) + ' · ' + esc(it.region || '') + '</b><i>' + esc(dvStageLabel(it)) + drv + '</i></span>'
        + '<span class="dv-ci-st' + (live ? ' live' : '') + '"><i></i>' + (live ? '출동중' : (stg >= 4 ? '완료' : '대기')) + '</span>'
        + '</div>';
    }).join('');
    /* 상황실 지도: 다건 핀 + 권역 경계선 */
    var pins = $('dvCtrlPins');
    if (pins) {
      if (!V.control) pins.innerHTML = '';
      else {
        var pos = [[70, 210], [300, 70], [120, 60], [300, 250]];
        pins.innerHTML = items.slice(0, 4).map(function (it, i) {
          var xy = pos[i % pos.length];
          var line = 'M' + xy[0] + ',' + xy[1] + ' L262,190';
          return '<g class="dv-ctrl-pin"><path class="dv-ctrl-line" d="' + line + '"></path><circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="7" class="dv-cp-c' + (it.mine ? ' mine' : '') + '"></circle><text x="' + xy[0] + '" y="' + (xy[1] - 11) + '" text-anchor="middle" class="dv-cp-t">#' + esc(it.code) + '</text></g>';
        }).join('');
      }
    }
    try { window.__rk815tCtrl = { on: V.control, count: items.length, codes: items.map(function (x) { return x.code; }) }; } catch (e0) {}
  }

  /* ── 내비 시트 (티맵 · 카카오내비 · 네이버지도 목적지 자동 입력) ────── */
  function dvOpenNav(lat, lng, name) {
    var u = navUrls(lat, lng, name);
    var t = $('dvNavTmap'), k = $('dvNavKakao'), n = $('dvNavNaver');
    if (t) t.setAttribute('href', u.tmap); if (k) k.setAttribute('href', u.kakao); if (n) n.setAttribute('href', u.naver);
    var ttl = $('dvNavTtl'), sub = $('dvNavSub'), dest = $('dvNavDest');
    if (ttl) ttl.textContent = '길찾기 · 내비 실행';
    if (sub) sub.textContent = name || '내 위치';
    if (dest) dest.textContent = '목적지 자동 입력 · ' + (name || '내 위치') + ' (' + shortCoord(lat, lng) + ')';
    V.navOpen = true; V.lastNav = { lat: num(lat, 0), lng: num(lng, 0), name: name || '내 위치', urls: u };
    var bd = $('dvNavBd'), sh = $('dvNavSheet'); if (bd) bd.hidden = false; if (sh) sh.hidden = false;
    try { window.__rk815tNav = V.lastNav; } catch (e0) {}
    return V.lastNav;
  }
  function dvCloseNav() { V.navOpen = false; var bd = $('dvNavBd'), sh = $('dvNavSheet'); if (bd) bd.hidden = true; if (sh) sh.hidden = true; }

  /* ── 받은 위치 링크(?loc=lat,lng) → 바로 [길찾기 · 내비 실행] ─────────── */
  function dvRecvShow(lat, lng) {
    var host = $('dvRecvHost');
    if (!host) {
      host = document.createElement('div'); host.id = 'dvRecvHost';
      host.innerHTML = '<div class="dv-recv" id="dvRecv" role="dialog" aria-modal="true" aria-label="받은 위치 — 길찾기">'
        + '<div class="dv-recv-card">'
        + '  <span class="dv-recv-pin" aria-hidden="true">📍</span>'
        + '  <b class="dv-recv-ttl">위치가 도착했어요</b>'
        + '  <span class="dv-recv-sub">보낸 사람이 내 위치를 보냈어요 — 아래를 누르면 바로 길찾기 돼요</span>'
        + '  <span class="dv-recv-coord" id="dvRecvCoord"></span>'
        + '  <button type="button" class="dv-recv-go" id="dvRecvBtn"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.6 3.4 3.6 10.9l7.2 2.4 2.4 7.2z"/><path d="M20.6 3.4 9.4 13"/></svg>길찾기 · 내비 실행</button>'
        + '  <div class="dv-recv-foot"><a href="' + TEL_HREF + '">📞 ' + TEL + ' 전화</a><button type="button" id="dvRecvX">닫기</button></div>'
        + '</div></div>';
      document.body.appendChild(host);
      $('dvRecvBtn').addEventListener('click', function (e) { e.preventDefault(); dvOpenNav(V.recvLat, V.recvLng, '받은 위치'); });
      $('dvRecvX').addEventListener('click', function (e) { e.preventDefault(); dvRecvClose(); });
    }
    host.hidden = false;
    V.recvLat = num(lat, 0); V.recvLng = num(lng, 0);
    var c = $('dvRecvCoord'); if (c) c.textContent = '받은 위치 좌표 ' + shortCoord(V.recvLat, V.recvLng) + ' · 지도 핀 자동';
    try { window.__rk815tRecv = { shown: true, lat: V.recvLat, lng: V.recvLng }; } catch (e0) {}
  }
  function dvRecvClose() { var host = $('dvRecvHost'); if (host) host.hidden = true; try { window.__rk815tRecv = { shown: false }; } catch (e0) {} }

  /* ── 원링크 코드 자동 진입 (기존 ?dispatch= ?driver= ?control=1 → 옛 v614 대신 통합 지도) ── */
  function dvLoadCode(code, role) {
    var c = String(code || '');
    if (!c) return;
    V.code = c; V.role = role || 'customer';
    var mkLocal = function () {
      V.receipt = { code: c, sym: '견인', phone: savedTel(), car: savedCar(), lat: curPos().lat, lng: curPos().lng, at: Date.now(), status: (V.role === 'driver' ? 'assigned' : 'moving'), radar: 1, role: V.role, mock: true, driver: { name: '김기사', vehicle_no: '82가0291' } };
      V.status = V.receipt.status; V.radar = 1; dvRenderRadar(); dvUpdateTrackInfo();
      try { window.__rk815tReceipt = V.receipt; } catch (e0) {}
    };
    mkLocal();
    try {
      fetch(API + '/api/dispatch/onelink/' + encodeURIComponent(c), { method: 'GET' }).then(function (r) { return r.json(); }).then(function (j) {
        if (!j || !j.ok || !j.view) return;
        var v = j.view;
        V.receipt = { code: v.code || c, sym: v.service || '견인', phone: v.phone || '', car: v.vehicle_no || '', lat: num(v.lat, curPos().lat), lng: num(v.lng, curPos().lng), at: Date.now(),
          status: stageToStatus(v.stage, v.driver), radar: 1, role: V.role, mock: false, driver: v.driver || null, progress: 0 };
        V.status = V.receipt.status; V.radar = (V.status === 'searching' ? Math.max(1, (Number(v.radius_km) || 10) >= 30 ? 3 : ((Number(v.radius_km) || 10) >= 15 ? 2 : 1)) : 1);
        dvRenderRadar(); dvUpdateTrackInfo();
        try { window.__rk815tReceipt = V.receipt; } catch (e1) {}
      })['catch'](function () {});
    } catch (e2) {}
  }

  /* ── 통합 진입/종료 훅 (talk-mode.js 에서 호출) ──────────────────────── */
  function dvOnOpen(opts) {
    dvBuild();
    if (!gnRoot) return;
    gnRoot.classList.add('dv-on');
    /* v815t 배포 가드 — [1차→2차→3차 시뮬레이션] 은 관리자(?dev=4984 · 잠금 해제)에게만 표시, 일반 사용자 숨김 */
    var simG = $('dvSimBtn'); if (simG) simG.hidden = !isAdminPreview();
    V.open = true; V.sheet = false; V.navOpen = false; V.step = 1;
    V.control = false; V.status = 'idle'; V.radar = 0; V.receipt = null; V.code = ''; V.role = 'customer'; V.moveProg = 0;
    V.gpsOn = false; V.gpsTicks = 0; V.lastShare = ''; V.lastSms = ''; V.lastNav = null; V.lastCtrl = null;
    dvStopGps(); dvStopMove(); dvStopRadarAuto(); clearTimeout(V.assignTimer); clearTimeout(V.autoAdvTimer);
    var sw = $('dvCtrlSw'); if (sw) sw.setAttribute('aria-pressed', 'false');
    var p3e0 = $('dvP3'); if (p3e0) p3e0.classList.remove('is-ctrl');
    var ctll = $('dvCtrlList'); if (ctll) { ctll.hidden = true; ctll.innerHTML = ''; }
    var pins = $('dvCtrlPins'); if (pins) pins.innerHTML = '';
    var sh = $('dvSheet'), sbd = $('dvSheetBd'); if (sh) sh.hidden = true; if (sbd) sbd.hidden = true;
    dvCloseNav();
    V.sub = '';
    /* 보관된 진행 중 접수 복원 */
    var pend = window.__rk815tPendingEntry; window.__rk815tPendingEntry = null;
    if (pend && pend.mode) {
      V.step = 3;
      if (pend.mode === 'nc') { V.control = true; V.role = 'control'; var sw2 = $('dvCtrlSw'); if (sw2) sw2.setAttribute('aria-pressed', 'true'); }
      else dvLoadCode(pend.code, pend.mode === 'drv' ? 'driver' : 'customer');
      setTimeout(function () { if (V.open) { dvSetStep(3); dvEnterTrack(); } }, 60);
    } else {
      var rc = dvLoadReceipt();
      if (rc) {
        V.receipt = rc; V.status = rc.status || 'assigned'; V.radar = rc.radar || 1; V.code = rc.code;
        if (V.status === 'moving' || V.status === 'working') { V.gpsOn = true; }
        dvRenderRadar(); dvUpdateTrackInfo();
      }
    }
    setTimeout(function () { if (V.open) dvSyncStepUi(1); }, 0);
    if (opts && opts.sym) { /* openGoNow → gnOpenSheet 훅이 처리 */ }
    try { if (window.__rk815uOnOpen) window.__rk815uOnOpen(); } catch (eU0) {}   /* v815u — 4화면 · 다국어 · 체크리스트 초기화 */
    try { window.__rk815tState = dvSnapshot(); } catch (e0) {}
  }
  function dvOnClose() {
    V.open = false;
    dvStopGps(); dvStopMove(); dvStopRadarAuto(); clearTimeout(V.assignTimer); clearTimeout(V.autoAdvTimer);
    dvCloseNav();
    if (gnRoot) gnRoot.classList.remove('dv-on');
    var sh = $('dvSheet'), sbd = $('dvSheetBd'); if (sh) sh.hidden = true; if (sbd) sbd.hidden = true;
    V.sheet = false; V.sub = '';
    try { if (window.__rk815uOnClose) window.__rk815uOnClose(); } catch (eU1) {}   /* v815u */
    try { window.__rk815tState = dvSnapshot(); } catch (e0) {}
  }
  function dvOpenSheetHook(sym) {
    dvBuild();
    if (SYMS.indexOf(String(sym || '')) >= 0) V.sym = String(sym);
    dvOpenSheet('rekka', { sym: V.sym });
    return true;
  }
  function dvUrlEntryHook(ent) {
    if (!ent || !ent.mode) return false;
    if (ent.mode === 'nc' && !isAdminPreview()) return false;
    window.__rk815tPendingEntry = { mode: ent.mode, code: String(ent.code || '') };
    setTimeout(function () { try { window.__talk.openGoNow({}); } catch (e0) {} }, 0);
    return true;
  }

  function dvSnapshot() {
    var box = $('gnCctv');
    return {
      open: V.open, step: V.step, sheet: V.sheet, sub: V.sub, sym: V.sym,
      radar: V.radar, radarTx: V.radar > 0 ? RADAR_TX[V.radar] : '',
      status: V.status, control: V.control, role: V.role, code: V.code,
      gpsOn: V.gpsOn, gpsTicks: V.gpsTicks, moveProg: Math.round(V.moveProg * 1000) / 1000,
      receipt: V.receipt ? { code: V.receipt.code, status: V.receipt.status, mock: !!V.receipt.mock, sym: V.receipt.sym } : null,
      ring: { l1: document.querySelectorAll('.dv-ring-1').length, l2: document.querySelectorAll('.dv-ring-2').length, l3: document.querySelectorAll('.dv-ring-3').length, sector: document.querySelectorAll('.dv-sector').length },
      cctvLive: box ? box.querySelectorAll('.gn-cctv-card.is-live').length : 0,
      cctvCards: box ? box.querySelectorAll('.gn-cctv-card').length : 0,
      ctrlCount: V.ctrlItems.length || 0,
      lastToast: V.lastToast, lastShare: V.lastShare, lastSms: V.lastSms,
      nav: V.lastNav ? { name: V.lastNav.name, urls: V.lastNav.urls } : null
    };
  }

  /* ── 초기화 ──────────────────────────────────────────────────────────── */
  function dvInit() {
    dvBuild();
    /* 받은 위치 링크 ?loc=lat,lng&nav=1 */
    try {
      var sp = new URLSearchParams(location.search || '');
      var loc = String(sp.get('loc') || '').trim();
      var mm = loc.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
      if (mm) dvRecvShow(Number(mm[1]), Number(mm[2]));
    } catch (e0) {}
  }

  window.__rk815tOnOpen = dvOnOpen;
  window.__rk815tOnClose = dvOnClose;
  window.__rk815tOpenSheet = dvOpenSheetHook;
  window.__rk815tUrlEntry = dvUrlEntryHook;
  window.__rk815t = {
    state: dvSnapshot, setStep: dvSetStep, openSheet: dvOpenSheet, closeSheet: dvCloseSheet,
    radarSet: dvRadarSet, radarNext: dvRadarNext, goTap: dvGoTap, toggleControl: dvToggleControl,
    setReceipt: function (code) { dvBuild(); var p = curPos(); dvMakeReceipt(code || '19390', true, '010-1234-5678', savedCar() || '5톤 메가트럭 · 82가0291', p); V.status = 'assigned'; V.receipt.status = 'assigned'; V.receipt.driver = { name: '김기사', vehicle_no: '82가0291' }; dvSaveReceipt(); dvRenderRadar(); dvUpdateTrackInfo(); return V.receipt; },
    assign: dvAssignDriver, openNav: dvOpenNav, closeNav: dvCloseNav, recvShow: dvRecvShow,
    locUrl: locUrl, navUrls: navUrls, toast: dvToast, validTel: validTel, fmtTel: fmtTel,
    open: dvOpenSheet, SIM: isAdminPreview
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', dvInit);
  else dvInit();
})();
