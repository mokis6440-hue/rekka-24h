/* ══════════════════════════════════════════════════════════════════════════
   v815u — 2026-12-21 ⑮차 미리보기 (로컬 전용 · 배포 보류 · 커밋/푸시/배포 안 함)
     ① 4번째 화면 «④ 사고대응 · 보험사» + 내 차 가입 보험사 연동
        · [보험사 전화 연결] 1탭(자동 요약 복사 + 해당 보험사 사고접수 번호 tel: 직통 · 전산 자동 접수 미지원 · 향후 API·EDI 제휴 연동 시 가능)
        · 기상·시간 자동 할증 배지(야간 20:00~06:00 +30% · 폭우/대설/태풍 시뮬레이션)
        · 국가지점번호 표지판 촬영/입력
     ② ② 렉카연대 접수 시트 — 현장 사진 1~5장 바로 찍기/첨부 · 미리보기 썸네일
        · 기사 출동 체크리스트(라이드 표준 슬롯: DEPART · ARRIVE · WORK · ODO_START · VIA · ODO_END · DONE)
          localStorage + export JSON(EDI/API 호환 · AHBILL/RCPT)
        · 타임마크 ON/OFF — 원본 유지 · ON일 때만 Canvas 사본에 날짜·시각·GPS 주소
     ③ 관제 양방향 다국어 자동 번역 (KO/EN/ZH/JA/VI · 모의 번역 API 포함)
     ④ 홈 UI 마감 보조 — appbar 우측 페이드(is-more) 토글
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  var LS_INS = 'rk_my_car_ins_v1', LS_LANG = 'rk_815u_lang_v1', LS_DRIVE = 'rk_815u_drive_v1', LS_NP = 'rk_815u_np_v1';
  var TEL = '1599-4984', SMS_TEL = '010-4949-1079';   /* v860n — 개인번호 제거: 문자 수신은 상황실 번호 */
  /* v816e C5 — 보험사 공용 목록 1곳(talk-mode.js window.RK_INSURERS_SHARED) · 가입 폼 #su-ins 와 같은 목록
     기존 9개 + 화물공제조합·AXA손해보험·캐롯손해보험·NH농협손해보험 + 기타(직접 입력) */
  var INSURERS = (typeof window !== 'undefined' && window.RK_INSURERS_SHARED) ? window.RK_INSURERS_SHARED : [
    { name: '삼성화재', tel: '1588-5114' }, { name: '현대해상', tel: '1588-5656' }, { name: 'DB손해보험', tel: '1588-0100' },
    { name: 'KB손해보험', tel: '1544-0114' }, { name: '메리츠화재', tel: '1566-7711' }, { name: '한화손해보험', tel: '1566-8000' },
    { name: '롯데손해보험', tel: '1588-3344' }, { name: '흥국화재', tel: '1688-1688' }, { name: '하나손해보험', tel: '1566-3000' },
    { name: '화물공제조합', tel: '1577-8278' }, { name: 'AXA손해보험', tel: '1566-1566' },
    { name: '캐롯손해보험', tel: '1566-0300' }, { name: 'NH농협손해보험', tel: '1644-9000' },
    { name: '기타', tel: '' }
  ];
  var LANGS = [['ko', 'KO'], ['en', 'EN'], ['zh', 'ZH'], ['ja', 'JA'], ['vi', 'VI']];
  var WX = { rain: { ko: '🌧️ 폭우 특보', en: '🌧️ Heavy rain alert', zh: '🌧️ 暴雨预警', ja: '🌧️ 大雨警報', vi: '🌧️ Cảnh báo mưa lớn' },
    snow: { ko: '❄️ 대설 특보', en: '❄️ Heavy snow alert', zh: '❄️ 大雪预警', ja: '❄️ 大雪警報', vi: '❄️ Cảnh báo tuyết lớn' },
    typhoon: { ko: '🌀 태풍 특보', en: '🌀 Typhoon alert', zh: '🌀 台风预警', ja: '🌀 台風警報', vi: '🌀 Cảnh báo bão' } };

  var I18N = {
    ko: {
      send: '내 위치 전송', nav: '내비 실행', sim: '1차→2차→3차 시뮬레이션',
      step1: '위치·전송', step2: '주변 CCTV', step3: '실시간 관제', step4: '사고대응·보험', step4s: '사고·보험',
      sheetTtl: '내 위치 전송', sheetSub: '누구에게 어떻게 보낼까요?',
      ch1b: '친구·가족에게 보내기', ch1i: '010-XXXX-XXXX 직접 입력 → 위치 + 내비 링크 문자',
      ch2b: '렉카연대 접수 (출동 요청)', ch2i: '비회원 010 필수 · 증상 1탭 · 접수번호·관제 링크 발급',
      ch3b: '공유하기', ch3i: '카톡·문자로 위치 + 관제 링크 한 번에',
      back3: '‹ 3가지 선택으로', subFriend: '① 친구·가족에게 보내기', subRekka: '② 렉카연대 접수 (출동 요청)', subShare: '③ 공유하기',
      lblPhone: '내 연락처 (비회원 010 필수)', lblSym: '출동 증상', lblCar: '차종 / 번호판', lblPhoto: '현장 사진', photoHint: '사고·파손·번호판·계기판',
      reqEm: '필수', submitRekka: '렉카연대 접수하기', submitFriend: '문자로 보내기', submitShare: '공유하기',
      p2hd: '② 주변 도로 CCTV', toP3: '③ 실시간 관제 화면으로 이동 →', backP1: '← ① 위치·전송으로',
      p3hd: '③ 실시간 관제', ctrl: '상황실 4984', backCctv: '← 주변 CCTV', telBtn: '📞 1599-4984 전화',
      emptyT: '아직 접수된 출동이 없어요', emptyS: '① 위치·전송 화면에서 [내 위치 전송] → [렉카연대 접수]로 출동을 요청하세요.', toP1: '① 내 위치 전송으로 이동',
      p4hd: '④ 사고대응 · 보험사', p4sub: '현재 전산 자동 접수 미지원 · 향후 API·EDI 제휴 연동 시 가능',
      insHead: '내 차 가입 보험사', insLbl: '가입 보험사', insGo: '보험사 전화 연결', copySum: '요약 복사', smsBtn: '문자 (대표폰)',
      insNote: '현재 전산 자동 접수 미지원 · 향후 API·EDI 제휴 연동 시 가능 (지금은 전화 연결 + 풀 주소 요약 복사 지원)',
      riseHead: '기상 · 시간 자동 할증', npHead: '국가지점번호', npShot: '📷 표지판', npHint: '표지판을 찍거나 번호를 입력하면 요약·접수에 함께 들어가요',
      drvHead: '출동 체크리스트', drvSub: '라이드 표준 슬롯 · JSON', trHead: '통역', trSub: '',
      trSend: '번역·전송', trInPh: '메시지 입력 (KO/EN/ZH/JA/VI)', trNote: '원문 작은 글씨 + 상대 언어 자동 번역 카드 · 모의 번역 API(미리보기)',
      tm: '타임마크', tmNote: '원본 유지 · 사본에만 날짜·시각·GPS', driveKm: '실주행 km', exportJson: 'JSON 내보내기', reset: '초기화',
      go: '출발', arrive: '도착', done: '완료', done2: '완료됨', goWait: '기사 배정 · 출발', waitAsg: '기사님 배정 대기 중…',
      stIdle: '내 위치 전송으로 접수하세요', stSearch: '기사님 찾는 중', stAssigned: '기사 배정됨 · 출발 대기', stMoving: '기사님이 이동 중',
      stWorking: '도착 · 작업 중', stDone: '출동 완료 · 위치 전송 꺼짐', stCtrl: '상황실 모드 · 대기/출동 건 전체',
      codeIdle: '접수 대기', codeCtrl: '상황실 4984 · 전체 관제', codePrefix: '접수',
      r1: '1차 5km 반경 이내 관제 중', r2: '2차 15km 반경 이내 관제 중', r3: '3차 30km 반경 이내 관제 중',
      nightOn: '🌙 야간 할증 · 20:00~06:00 +30% 적용', nightOff: '☀️ 주간 · 야간 할증 없음 (20:00~06:00 +30%)',
      riseNote: '야간(20:00~06:00) 30% 할증 · 기상 특보(폭우·대설·태풍) 시 자동 배지', wxSimRain: '폭우 시뮬', wxSimSnow: '대설 시뮬', wxSimTyphoon: '태풍 시뮬'
    },
    en: {
      send: 'Send My Location', nav: 'Open Navigation', sim: '1st→2nd→3rd Simulation',
      step1: 'Location', step2: 'CCTV', step3: 'Control', step4: 'Accident·Ins', step4s: 'Insurer',
      sheetTtl: 'Send My Location', sheetSub: 'Who should receive it?',
      ch1b: 'Send to friend / family', ch1i: 'Enter 010 number → location + navigation link by SMS',
      ch2b: 'Request Rekka24h dispatch', ch2i: '010 required for guests · 1-tap symptom · receipt no. + live link',
      ch3b: 'Share', ch3i: 'Location + live link via KakaoTalk or SMS',
      back3: '‹ Back to 3 options', subFriend: '① Send to friend / family', subRekka: '② Request Rekka24h dispatch', subShare: '③ Share',
      lblPhone: 'My phone (010 required for guests)', lblSym: 'Symptom', lblCar: 'Vehicle / Plate', lblPhoto: 'Scene Photos', photoHint: 'Accident · damage · plate · odometer',
      reqEm: 'Required', submitRekka: 'Submit Dispatch Request', submitFriend: 'Send by SMS', submitShare: 'Share',
      p2hd: '② Nearby Road CCTV', toP3: '③ Go to Live Control →', backP1: '← ① Location · Send',
      p3hd: '③ Live Control', ctrl: 'Control 4984', backCctv: '← Nearby CCTV', telBtn: '📞 Call 1599-4984',
      emptyT: 'No dispatch request yet', emptyS: 'On Location · Send, tap [Send My Location] → [Request Rekka24h dispatch].', toP1: '① Go to Send My Location',
      p4hd: '④ Accident Response · Insurer', p4sub: 'No automatic claim submission · possible after API/EDI partnership',
      insHead: 'My Insurer', insLbl: 'Insurance company', insGo: 'Call Insurer', copySum: 'Copy Summary', smsBtn: 'SMS (main phone)',
      insNote: 'Automatic claim submission is not supported yet · possible after API/EDI partnership (now: call + copy full-address summary)',
      riseHead: 'Weather · Time Surcharge', npHead: 'National Grid Number', npShot: '📷 Sign', npHint: 'Photograph the sign or type the number to add it to the summary',
      drvHead: 'Driver Checklist', drvSub: 'Ride standard slots · JSON', trHead: 'Two-way Auto Translate', trSub: 'Customer ↔ Driver · Control · mock API',
      trSend: 'Translate & Send', trInPh: 'Type a message (KO/EN/ZH/JA/VI)', trNote: 'Original in small text + auto-translated card · Mock translation API (preview)',
      tm: 'Time mark', tmNote: 'Keep original clean · stamp on copy only (date · time · GPS)', driveKm: 'Driven km', exportJson: 'Export JSON', reset: 'Reset',
      go: 'Start', arrive: 'Arrived', done: 'Complete', done2: 'Completed', goWait: 'Assign & Start', waitAsg: 'Waiting for a driver…',
      stIdle: 'Send your location to request', stSearch: 'Finding a driver', stAssigned: 'Driver assigned · waiting to start', stMoving: 'Driver is on the way',
      stWorking: 'Arrived · working', stDone: 'Done · location sharing off', stCtrl: 'Control mode · all requests',
      codeIdle: 'No receipt', codeCtrl: 'Control 4984 · All', codePrefix: 'Receipt',
      r1: '1st 5km · finding member drivers', r2: '2nd 15km · expanding search', r3: '3rd 30km · anyone can respond · alerting Control 4984',
      nightOn: '🌙 Night surcharge · +30% (20:00~06:00)', nightOff: '☀️ Daytime · no night surcharge (20:00~06:00 +30%)',
      riseNote: 'Night (20:00~06:00) +30% · weather alert badges (rain · snow · typhoon)', wxSimRain: 'Rain sim', wxSimSnow: 'Snow sim', wxSimTyphoon: 'Typhoon sim'
    },
    zh: {
      send: '发送我的位置', nav: '打开导航', sim: '第1→2→3轮 模拟',
      step1: '位置', step2: '监控', step3: '调度', step4: '事故·保险', step4s: '保险',
      sheetTtl: '发送我的位置', sheetSub: '要发送给谁？',
      ch1b: '发送给朋友·家人', ch1i: '输入010号码 → 短信发送位置与导航链接',
      ch2b: '申请 Rekka24h 救援派遣', ch2i: '非会员必须填010 · 症状一键 · 受理号·调度链接',
      ch3b: '分享', ch3i: '通过KakaoTalk·短信一次发送位置与链接',
      back3: '‹ 返回3个选项', subFriend: '① 发送给朋友·家人', subRekka: '② 申请 Rekka24h 救援派遣', subShare: '③ 分享',
      lblPhone: '我的联系方式（非会员必须填010）', lblSym: '故障情况', lblCar: '车型 / 车牌', lblPhoto: '现场照片', photoHint: '事故·损坏·车牌·里程表',
      reqEm: '必填', submitRekka: '提交救援申请', submitFriend: '短信发送', submitShare: '分享',
      p2hd: '② 周边道路监控', toP3: '③ 进入实时调度 →', backP1: '← ① 位置·发送',
      p3hd: '③ 实时调度', ctrl: '调度室 4984', backCctv: '← 周边监控', telBtn: '📞 拨打1599-4984',
      emptyT: '暂无已受理的救援', emptyS: '在位置·发送画面点 [发送我的位置] → [申请 Rekka24h 救援派遣]。', toP1: '① 前往发送我的位置',
      p4hd: '④ 事故应对 · 保险', p4sub: '暂不支持自动报案 · 今后API·EDI合作对接后可实现',
      insHead: '我的保险公司', insLbl: '保险公司', insGo: '拨打保险公司电话', copySum: '复制摘要', smsBtn: '短信 (主号)',
      insNote: '暂不支持自动报案 · 今后API·EDI合作对接后可实现 (目前: 电话联系 + 复制完整地址摘要)',
      riseHead: '天气 · 时间自动加成', npHead: '国家地点编号', npShot: '📷 标牌', npHint: '拍摄标牌或输入编号，将一并写入摘要',
      drvHead: '司机出勤检查表', drvSub: 'Ride 标准槽位 · JSON', trHead: '双向自动翻译', trSub: '客户 ↔ 司机·调度室 · 模拟API',
      trSend: '翻译并发送', trInPh: '输入消息 (KO/EN/ZH/JA/VI)', trNote: '原文小字 + 对方语言自动翻译卡片 · 模拟翻译API(预览)',
      tm: '时间标记', tmNote: '保留原图 · 仅在副本加上日期·时间·GPS', driveKm: '实际行驶 km', exportJson: '导出 JSON', reset: '重置',
      go: '出发', arrive: '到达', done: '完成', done2: '已完成', goWait: '派车 · 出发', waitAsg: '等待司机接单…',
      stIdle: '发送位置即可申请', stSearch: '正在寻找司机', stAssigned: '已派司机 · 等待出发', stMoving: '司机正在赶来',
      stWorking: '已到达 · 作业中', stDone: '完成 · 已关闭位置共享', stCtrl: '调度模式 · 全部待办/出车',
      codeIdle: '等待受理', codeCtrl: '调度室 4984 · 全部调度', codePrefix: '受理',
      r1: '第1轮 5km · 寻找会员司机', r2: '第2轮 15km · 扩大寻找', r3: '第3轮 30km · 全员可出车 · 通知调度室4984',
      nightOn: '🌙 夜间加成 · 20:00~06:00 +30%', nightOff: '☀️ 白天 · 无夜间加成 (20:00~06:00 +30%)',
      riseNote: '夜间(20:00~06:00) 30% 加成 · 天气预警(暴雨·大雪·台风)时自动徽章', wxSimRain: '暴雨模拟', wxSimSnow: '大雪模拟', wxSimTyphoon: '台风模拟'
    },
    ja: {
      send: '現在地を送信', nav: 'ナビを起動', sim: '1次→2次→3次 シミュレーション',
      step1: '位置', step2: 'CCTV', step3: '管制', step4: '事故・保険', step4s: '保険',
      sheetTtl: '現在地を送信', sheetSub: '誰に送りますか？',
      ch1b: '友人・家族に送る', ch1i: '010番号を入力 → 位置とナビリンクをSMSで送信',
      ch2b: 'Rekka24h 出動依頼', ch2i: '非会員は010必須 ・ 症状1タップ ・ 受付番号・管制リンク発行',
      ch3b: '共有', ch3i: 'KakaoTalk・SMSで位置と管制リンクを一括送信',
      back3: '‹ 3つの選択に戻る', subFriend: '① 友人・家族に送る', subRekka: '② Rekka24h 出動依頼', subShare: '③ 共有',
      lblPhone: '連絡先（非会員は010必須）', lblSym: '出動症状', lblCar: '車種 / ナンバー', lblPhoto: '現場写真', photoHint: '事故・破損・ナンバー・メーター',
      reqEm: '必須', submitRekka: '出動依頼を送信', submitFriend: 'SMSで送る', submitShare: '共有',
      p2hd: '② 周辺道路CCTV', toP3: '③ リアルタイム管制へ →', backP1: '← ① 位置・送信',
      p3hd: '③ リアルタイム管制', ctrl: '管制室 4984', backCctv: '← 周辺CCTV', telBtn: '📞 1599-4984 に電話',
      emptyT: 'まだ受付された出動はありません', emptyS: '位置・送信画面で [現在地を送信] → [Rekka24h 出動依頼] から依頼してください。', toP1: '① 現在地を送信へ',
      p4hd: '④ 事故対応 · 保険', p4sub: '現在 自動受付未対応 · 今後API·EDI提携連携で可能',
      insHead: '加入している保険会社', insLbl: '保険会社', insGo: '保険会社へ電話連絡', copySum: '要約コピー', smsBtn: 'SMS (代表番号)',
      insNote: '現在 自動受付未対応 · 今後API·EDI提携連携で可能 (今は電話連絡 + フル住所要約コピー対応)',
      riseHead: '気象・時間の自動割増', npHead: '国家地点番号', npShot: '📷 標識', npHint: '標識を撮影するか番号を入力すると要約に含まれます',
      drvHead: 'ドライバー出動チェックリスト', drvSub: 'Ride 標準スロット · JSON', trHead: '双方向自動翻訳', trSub: '顧客 ↔ ドライバー・管制室 · 模擬API',
      trSend: '翻訳・送信', trInPh: 'メッセージ入力 (KO/EN/ZH/JA/VI)', trNote: '原文は小さく併記 + 相手言語の自動翻訳カード · 模擬翻訳API(プレビュー)',
      tm: 'タイムマーク', tmNote: '原本はそのまま · コピーだけに日時・GPSを印字', driveKm: '実走行 km', exportJson: 'JSON書き出し', reset: 'リセット',
      go: '出発', arrive: '到着', done: '完了', done2: '完了済み', goWait: '配車・出発', waitAsg: 'ドライバー手配中…',
      stIdle: '位置送信で受付できます', stSearch: 'ドライバー検索中', stAssigned: 'ドライバー配車済 · 出発待ち', stMoving: 'ドライバー移動中',
      stWorking: '到着 · 作業中', stDone: '出動完了 · 位置送信オフ', stCtrl: '管制モード · 全件',
      codeIdle: '受付待ち', codeCtrl: '管制室 4984 · 全体管制', codePrefix: '受付',
      r1: '1次 5km · 会員ドライバー検索中', r2: '2次 15km · 範囲を拡大', r3: '3次 30km · 誰でも出動可 · 管制室4984へ通知',
      nightOn: '🌙 夜間割増 · 20:00~06:00 +30%', nightOff: '☀️ 昼間 · 夜間割増なし (20:00~06:00 +30%)',
      riseNote: '夜間(20:00~06:00) 30% 割増 · 気象警報(大雨・大雪・台風)で自動バッジ', wxSimRain: '大雨シミュ', wxSimSnow: '大雪シミュ', wxSimTyphoon: '台風シミュ'
    },
    vi: {
      send: 'Gửi vị trí của tôi', nav: 'Mở chỉ đường', sim: 'Mô phỏng 1→2→3 vòng',
      step1: 'Vị trí', step2: 'CCTV', step3: 'Điều hành', step4: 'Tai nạn·BH', step4s: 'Bảo hiểm',
      sheetTtl: 'Gửi vị trí của tôi', sheetSub: 'Gửi cho ai?',
      ch1b: 'Gửi cho bạn bè / gia đình', ch1i: 'Nhập số 010 → gửi vị trí + link chỉ đường qua SMS',
      ch2b: 'Yêu cầu Rekka24h điều xe', ch2i: 'Khách vãng lai bắt buộc 010 · 1 chạm triệu chứng · mã tiếp nhận + link điều hành',
      ch3b: 'Chia sẻ', ch3i: 'Gửi vị trí + link qua KakaoTalk hoặc SMS',
      back3: '‹ Quay lại 3 lựa chọn', subFriend: '① Gửi cho bạn bè / gia đình', subRekka: '② Yêu cầu Rekka24h điều xe', subShare: '③ Chia sẻ',
      lblPhone: 'Số điện thoại (010 bắt buộc)', lblSym: 'Tình trạng', lblCar: 'Loại xe / Biển số', lblPhoto: 'Ảnh hiện trường', photoHint: 'Tai nạn · hư hỏng · biển số · đồng hồ km',
      reqEm: 'Bắt buộc', submitRekka: 'Gửi yêu cầu điều xe', submitFriend: 'Gửi SMS', submitShare: 'Chia sẻ',
      p2hd: '② CCTV đường gần đây', toP3: '③ Đến Điều hành trực tiếp →', backP1: '← ① Vị trí · Gửi',
      p3hd: '③ Điều hành trực tiếp', ctrl: 'Phòng điều hành 4984', backCctv: '← CCTV gần đây', telBtn: '📞 Gọi 1599-4984',
      emptyT: 'Chưa có yêu cầu điều xe nào', emptyS: 'Ở màn hình Vị trí · Gửi, nhấn [Gửi vị trí của tôi] → [Yêu cầu Rekka24h điều xe].', toP1: '① Đến Gửi vị trí của tôi',
      p4hd: '④ Xử lý tai nạn · Bảo hiểm', p4sub: 'Chưa hỗ trợ tự động tiếp nhận · khả thi khi hợp tác API/EDI',
      insHead: 'Công ty bảo hiểm của tôi', insLbl: 'Công ty bảo hiểm', insGo: 'Gọi bảo hiểm', copySum: 'Sao chép tóm tắt', smsBtn: 'SMS (số chính)',
      insNote: 'Chưa hỗ trợ tự động tiếp nhận · khả thi khi hợp tác API/EDI (nay: gọi điện + sao chép tóm tắt đầy đủ địa chỉ)',
      riseHead: 'Phụ phí thời tiết · thời gian', npHead: 'Mã điểm quốc gia', npShot: '📷 Biển vị trí', npHint: 'Chụp biển hoặc nhập số để đưa vào tóm tắt',
      drvHead: 'Danh sách kiểm tra tài xế', drvSub: 'Slot chuẩn Ride · JSON', trHead: 'Dịch tự động hai chiều', trSub: 'Khách ↔ Tài xế·Điều hành · API mô phỏng',
      trSend: 'Dịch · Gửi', trInPh: 'Nhập tin nhắn (KO/EN/ZH/JA/VI)', trNote: 'Nguyên văn chữ nhỏ + thẻ dịch tự động · API dịch mô phỏng (xem trước)',
      tm: 'Dấu thời gian', tmNote: 'Giữ nguyên gốc · chỉ đóng dấu lên bản sao (ngày · giờ · GPS)', driveKm: 'Km thực chạy', exportJson: 'Xuất JSON', reset: 'Đặt lại',
      go: 'Xuất phát', arrive: 'Đã đến', done: 'Hoàn tất', done2: 'Hoàn tất', goWait: 'Điều xe · Xuất phát', waitAsg: 'Đang chờ tài xế…',
      stIdle: 'Gửi vị trí để yêu cầu', stSearch: 'Đang tìm tài xế', stAssigned: 'Đã điều tài xế · chờ xuất phát', stMoving: 'Tài xế đang đến',
      stWorking: 'Đã đến · đang làm', stDone: 'Hoàn tất · đã tắt vị trí', stCtrl: 'Chế độ điều hành · tất cả',
      codeIdle: 'Chờ tiếp nhận', codeCtrl: 'Phòng điều hành 4984 · Toàn bộ', codePrefix: 'Tiếp nhận',
      r1: 'Vòng 1 5km · tìm tài xế thành viên', r2: 'Vòng 2 15km · mở rộng tìm kiếm', r3: 'Vòng 3 30km · ai cũng có thể · báo Phòng điều hành 4984',
      nightOn: '🌙 Phụ phí ban đêm · 20:00~06:00 +30%', nightOff: '☀️ Ban ngày · không phụ phí đêm (20:00~06:00 +30%)',
      riseNote: 'Ban đêm (20:00~06:00) +30% · cảnh báo thời tiết (mưa lớn · tuyết · bão)', wxSimRain: 'Mô phỏng mưa', wxSimSnow: 'Mô phỏng tuyết', wxSimTyphoon: 'Mô phỏng bão'
    }
  };
  /* 양방향 메시지 샘플 (고객 외국어 ↔ 기사·상황실 한국어) */
  var TRMSG = {
    ko: { o1: 'My truck broke down near Bugok-dong. Please hurry.', x1: '부곡동 근처에서 트럭이 고장 났어요. 빨리 와 주세요.', o2: '현장에 10분 뒤 도착합니다. 안전삼각대를 세워 주세요.', x2: '현장에 10분 뒤 도착합니다. 안전삼각대를 세워 주세요.' },
    en: { o1: 'My truck broke down near Bugok-dong. Please hurry.', x1: '부곡동 근처에서 트럭이 고장 났어요. 빨리 와 주세요.', o2: '현장에 10분 뒤 도착합니다. 안전삼각대를 세워 주세요.', x2: 'I will arrive at the scene in 10 minutes. Please set up the warning triangle.' },
    zh: { o1: '我的卡车在釜谷洞附近抛锚了，请快点来。', x1: '부곡동 근처에서 트럭이 고장 났어요. 빨리 와 주세요.', o2: '현장에 10분 뒤 도착합니다. 안전삼각대를 세워 주세요.', x2: '我将在10分钟后到达现场。请放置三角警示牌。' },
    ja: { o1: '富谷洞の近くでトラックが故障しました。早く来てください。', x1: '부곡동 근처에서 트럭이 고장 났어요. 빨리 와 주세요.', o2: '현장에 10분 뒤 도착합니다. 안전삼각대를 세워 주세요.', x2: '現場に10分後に到着します。三角停止表示板を置いてください。' },
    vi: { o1: 'Xe tải của tôi bị hỏng gần Bugok-dong. Làm ơn đến nhanh.', x1: '부곡동 근처에서 트럭이 고장 났어요. 빨리 와 주세요.', o2: '현장에 10분 뒤 도착합니다. 안전삼각대를 세워 주세요.', x2: 'Tôi sẽ đến hiện trường sau 10 phút. Vui lòng đặt biển tam giác cảnh báo.' }
  };
  /* 모의 번역 사전 (미리보기용) */
  var TRDICT = {
    '도착': { en: 'Arrived', zh: '到达', ja: '到着', vi: 'Đã đến' },
    '출발': { en: 'Starting now', zh: '出发', ja: '出発します', vi: 'Xuất phát' },
    '도착했습니다': { en: 'I have arrived', zh: '已到达', ja: '到着しました', vi: 'Tôi đã đến' },
    '도착합니다': { en: 'Arriving soon', zh: '马上到达', ja: '到着します', vi: 'Sắp đến' },
    '견인': { en: 'Towing', zh: '拖车', ja: 'レッカー牽引', vi: 'Cẩu kéo' },
    '견인 필요': { en: 'Towing needed', zh: '需要拖车', ja: '牽引が必要', vi: 'Cần cẩu kéo' },
    '사고': { en: 'Accident', zh: '事故', ja: '事故', vi: 'Tai nạn' },
    '사고입니다': { en: 'This is an accident', zh: '发生事故', ja: '事故です', vi: 'Đây là vụ tai nạn' },
    '위치 확인': { en: 'Location confirmed', zh: '位置确认', ja: '位置確認', vi: 'Đã xác nhận vị trí' },
    '전화 주세요': { en: 'Please call me', zh: '请打电话给我', ja: '電話してください', vi: 'Vui lòng gọi cho tôi' },
    '안전삼각대를 세워 주세요': { en: 'Please set up the warning triangle', zh: '请放置三角警示牌', ja: '三角停止表示板を置いてください', vi: 'Vui lòng đặt biển tam giác cảnh báo' },
    '10분 뒤 도착합니다': { en: 'Arriving in 10 minutes', zh: '10分钟后到达', ja: '10分後に到着します', vi: 'Sẽ đến sau 10 phút' },
    '현장에 10분 뒤 도착합니다. 안전삼각대를 세워 주세요.': { en: 'I will arrive at the scene in 10 minutes. Please set up the warning triangle.', zh: '我将在10分钟后到达现场。请放置三角警示牌。', ja: '現場に10分後に到着します。三角停止表示板を置いてください。', vi: 'Tôi sẽ đến hiện trường sau 10 phút. Vui lòng đặt biển tam giác cảnh báo.' },
    'my truck broke down near bugok-dong. please hurry.': { ko: '부곡동 근처에서 트럭이 고장 났어요. 빨리 와 주세요.', zh: '我的卡车在釜谷洞附近抛锚了，请快点来。', ja: '富谷洞の近くでトラックが故障しました。早く来てください。', vi: 'Xe tải của tôi bị hỏng gần Bugok-dong. Làm ơn đến nhanh.' },
    '부곡동 근처에서 트럭이 고장 났어요. 빨리 와 주세요.': { en: 'My truck broke down near Bugok-dong. Please hurry.', zh: '我的卡车在釜谷洞附近抛锚了，请快点来。', ja: '富谷洞の近くでトラックが故障しました。早く来てください。', vi: 'Xe tải của tôi bị hỏng gần Bugok-dong. Làm ơn đến nhanh.' },
    'i need a tow truck at bugok ic': { ko: '부곡IC에서 견인차가 필요해요', zh: '釜谷IC需要拖车', ja: '富谷ICでレッカーが必要です', vi: 'Cần xe cẩu kéo tại Bugok IC' },
    'i need a tow truck': { ko: '견인차가 필요해요', zh: '需要拖车', ja: 'レッカーが必要です', vi: 'Cần xe cẩu kéo' },
    'tow truck': { ko: '견인차', zh: '拖车', ja: 'レッカー', vi: 'xe cẩu kéo' },
    'please hurry': { ko: '빨리 와 주세요', zh: '请快点来', ja: '早く来てください', vi: 'Làm ơn đến nhanh' },
    'help': { ko: '도와주세요', zh: '请帮帮我', ja: '助けてください', vi: 'Xin hãy giúp' },
    'thanks': { ko: '감사합니다', zh: '谢谢', ja: 'ありがとうございます', vi: 'Cảm ơn' }
  };

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function $$(sel, root) { try { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); } catch (e) { return []; } }
  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function stamp(d) { d = d || new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function hhmm(d) { d = d || new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function isNight(d) { d = d || new Date(); var h = d.getHours(); return h >= 20 || h < 6; }
  function t(key) { var L = I18N[U.lang] || I18N.ko; return (L[key] != null ? L[key] : (I18N.ko[key] != null ? I18N.ko[key] : key)); }

  /* ── 상태 ─────────────────────────────────────────────────────────────── */
  var U = {
    built: false, lang: 'ko', wx: '', timeMark: false, photos: [], slotTarget: '',
    drive: { v: 1, code: '', slots: {}, drive_km: null, time_mark: false, updated_at: 0 },
    drvOpen: false, trOpen: false, npFile: '', lastInsCall: null, lastCopy: '', lastSms: '', lastExport: '',
    trLog: [], trSeq: 0, syncing: false, dragOpen: false, appbarOver: false
  };

  function curPos() {
    try { var p = window.__goNowPos; if (p && isFinite(p.lat) && isFinite(p.lng)) return { lat: +p.lat, lng: +p.lng }; } catch (e0) {}
    try { var m = window.__goNowMap; if (m && isFinite(m.lat) && isFinite(m.lng)) return { lat: +m.lat, lng: +m.lng }; } catch (e1) {}
    return { lat: 37.3345, lng: 126.8636 };
  }
  function curAddr() {
    /* v859 — 공용 역지오코딩(도로명 + 번지수) 캐시 우선 */
    try { var p0 = curPos(); if (window.__rk859 && window.__rk859.addrGet) { var a0 = window.__rk859.addrGet(p0.lat, p0.lng); if (a0 && a0.address) return String(a0.address); } } catch (e3) {}
    try { var s = window.__talkCam && window.__talkCam.state; if (s && s.locName && !/일대|확인|권한|낮음/.test(s.locName)) return String(s.locName); } catch (e0) {}
    try { var g = window.__talkCam && window.__talkCam.geoInfo && window.__talkCam.geoInfo(); if (g && g.name && !/일대|확인|권한|낮음/.test(g.name)) return String(g.name); } catch (e1) {}
    try { var n = window.__goNowAddr; if (n) return String(n); } catch (e2) {}
    return '경기 안산시 상록구 부곡동 일대';
  }
  /* v859 — 공용 역지오코딩 주소(번지수 포함) 비동기 조회 → 요약 자동 갱신 */
  function resolveAddr() {
    try {
      if (!window.__rk859 || typeof window.__rk859.addrFetch !== 'function') return;
      /* v926 (212번) — 실제 GPS(__goNowPos)가 없을 때 기본 좌표(부곡동)로 주소를 지어내지 않는다 */
      var _gp = window.__goNowPos;
      if (!(_gp && isFinite(_gp.lat) && isFinite(_gp.lng))) return;
      var p = curPos(); var k = p.lat.toFixed(5) + ',' + p.lng.toFixed(5);
      if (U.addrTried === k) return; U.addrTried = k;
      window.__rk859.addrFetch(p.lat, p.lng).then(function (f) {
        if (f && f.address) { U.addr = f.address; try { window.__goNowAddr = f.address; } catch (e1) {} try { updateSummary(); } catch (e2) {} }
      });
    } catch (e0) {}
  }
  function addrReal(tx) { return !!(tx && tx !== '경기 안산시 상록구 부곡동 일대' && !/위치 확인|권한|확인 불가|낮음/.test(String(tx))); }
  function savedCarObj() { try { return JSON.parse(localStorage.getItem('rk_cust_car_v1') || 'null') || {}; } catch (e) { return {}; } }
  function carInfo() {
    var el = $('dvRekkaCar'); var v = el && el.value ? String(el.value).trim() : '';
    if (v) return v;
    var c = savedCarObj(); var s = [c.model, c.car].filter(Boolean).join(' · ');
    return s || '미등록 (내 차 등록 전)';
  }
  function curSym() { try { return (window.__rk815t && window.__rk815t.state().sym) || '견인'; } catch (e) { return '견인'; } }
  function insSel() {
    var el = $('dvInsSel'); var v = el ? String(el.value || '') : '';
    for (var i = 0; i < INSURERS.length; i++) if (INSURERS[i].name === v) return INSURERS[i];
    return null;
  }
  function npVal() { var el = $('dvNpInput'); return el ? String(el.value || '').trim() : ''; }
  function wxName(k) { return k ? t('wxSim' + k.charAt(0).toUpperCase() + k.slice(1)) : ''; }
  function toast(msg) { try { if (window.__rk815t && window.__rk815t.toast) window.__rk815t.toast(msg, 2200); } catch (e) {} }

  /* ═══════════════════════════════════════════════════════════════════════
     ④ 사고대응 · 보험사 — 요약 · 할증 배지 · 국가지점번호
     ═══════════════════════════════════════════════════════════════════════ */
  function summaryText() {
    var p = curPos(); var ins = insSel(); var sym = curSym(); var np = npVal(); var d = new Date();
    var lines = ['[렉카연대 사고대응 긴급접수]'];
    lines.push('일시 ' + stamp(d));
    var _ad858 = curAddr();
    lines.push('위치 ' + _ad858 + (addrReal(_ad858) ? '' : (' · ' + p.lat.toFixed(5) + ', ' + p.lng.toFixed(5))));
    lines.push('차량 ' + carInfo());
    lines.push('상태 ' + sym + (['견인', '사고', '구난'].indexOf(sym) >= 0 ? ' · 긴급출동 요청' : ' · 출동 요청'));
    lines.push('보험사 ' + (ins ? (ins.name + (ins.tel ? (' (사고접수 ' + ins.tel + ')') : ' (직접 입력 · 번호는 직접 확인)')) : '가입 보험사 미선택'));   /* v860s — 직접 입력(번호 없음) 표시 */
    if (np) lines.push('국가지점번호 ' + np);
    var rises = [];
    if (isNight(d)) rises.push('야간(20~06시) +30%');
    if (U.wx) rises.push(String(WX[U.wx].ko).replace(/^[^\s]+\s*/, '') + '(시뮬)');
    lines.push('할증 ' + (rises.length ? rises.join(' · ') : '없음 (주간·특보 없음)'));
    if (U.photos.length) lines.push('현장사진 ' + U.photos.length + '장' + (U.timeMark ? ' (타임마크 ON)' : ''));
    return lines.join('\n');
  }
  function summaryHtml() {
    return summaryText().split('\n').map(function (l, i) {
      if (i === 0) return '<b>' + esc(l) + '</b>';
      var k = l.indexOf(' ');
      return k > 0 ? ('<b>' + esc(l.slice(0, k)) + '</b> ' + esc(l.slice(k + 1))) : esc(l);
    }).join('\n');
  }
  function updateSummary() { var el = $('dvAccSummary'); if (el) el.innerHTML = summaryHtml(); try { resolveAddr(); } catch (e0) {} }
  function updateRise() {
    var n = new Date(); var nb = $('dvNightBadge'), clk = $('dvRiseClock');
    if (clk) clk.textContent = hhmm(n) + (isNight(n) ? ' · 야간' : ' · 주간');
    if (nb) { nb.textContent = t(isNight(n) ? 'nightOn' : 'nightOff'); nb.className = 'dv-badge is-night' + (isNight(n) ? ' is-on' : ''); }
    var wb = $('dvWxBadge');
    if (wb) {
      if (U.wx) { wb.hidden = false; wb.textContent = WX[U.wx][U.lang] + (U.lang === 'ko' ? ' · 기상 할증 대상 (시뮬)' : ' · surcharge (sim)'); wb.className = 'dv-badge is-wx is-on'; }
      else { wb.hidden = true; }
    }
    $$('#dvWxChips .dv-chip').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-wx') === U.wx); });
    var hint = $('dvRiseHint'); if (hint) hint.textContent = t('riseNote');
    updateSummary();
  }
  function setWx(k) { U.wx = (U.wx === k ? '' : k); updateRise(); try { window.__rk815uWx = U.wx; } catch (e) {} }
  function onInsChange() {
    var s = $('dvInsSel'); var v = s ? s.value : '';
    try { localStorage.setItem(LS_INS, v); } catch (e0) {}
    try { var c = savedCarObj(); if (c && (c.car || c.model || c.tel)) { c.ins = v; localStorage.setItem('rk_cust_car_v1', JSON.stringify(c)); } } catch (e1) {}
    var ins = insSel(); var go = $('dvInsGo');
    if (go) { if (ins && ins.tel) { go.setAttribute('href', 'tel:' + ins.tel.replace(/-/g, '')); go.classList.remove('is-off'); } else if (ins) { go.setAttribute('href', '#'); go.classList.remove('is-off'); } else { go.setAttribute('href', '#'); go.classList.add('is-off'); } }
    updateSummary();
  }
  function loadIns() {
    var v = ''; try { v = localStorage.getItem(LS_INS) || ''; } catch (e0) {}
    if (!v) { var c = savedCarObj(); v = c.ins || ''; }
    var s = $('dvInsSel'); if (s) { s.value = v; if (s.value !== v) s.value = ''; }
    onInsChange();
  }
  function copyText(txt, tag) {
    U.lastCopy = txt;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { var pr = navigator.clipboard.writeText(txt); if (pr && pr.then) pr.then(function () {}, function () {}); return true; } } catch (e) {}
    return false;
  }
  function insGoTap(e) {
    var ins = insSel();
    if (!ins) { if (e) e.preventDefault(); toast(t('insLbl') + ' — ' + (U.lang === 'ko' ? '가입 보험사를 먼저 선택해 주세요' : 'select insurer first')); return false; }
    if (!ins.tel) { if (e) e.preventDefault(); copyText(summaryText(), 'ins'); toast(U.lang === 'ko' ? '기타 보험사 — 사고접수 번호를 직접 확인하거나 요약을 복사해 전달해 주세요' : 'Other insurer — enter hotline yourself or copy summary'); try { window.__rk815uInsOther = { at: Date.now(), summaryCopied: true }; } catch (eO0) {} return false; }
    copyText(summaryText(), 'ins');
    U.lastInsCall = { insurer: ins.name, tel: ins.tel, href: 'tel:' + ins.tel.replace(/-/g, ''), at: Date.now(), summaryCopied: true };
    try { window.__rk815uInsCall = U.lastInsCall; } catch (e0) {}
    toast((U.lang === 'ko' ? ins.name + ' 사고접수 ' + ins.tel + ' 연결 · 요약 복사됨' : ins.name + ' ' + ins.tel + ' · summary copied'));
    return true;
  }
  function accSmsTap(e) {
    if (e) e.preventDefault();
    var body = summaryText();
    var href = 'sms:' + SMS_TEL.replace(/-/g, '') + '?body=' + encodeURIComponent(body);
    U.lastSms = href;
    try { window.__rk815uLastSms = href; } catch (e0) {}
    try { location.href = href; } catch (e1) {}
    toast(U.lang === 'ko' ? '요약 문자를 준비했어요 (' + SMS_TEL + ')' : 'SMS ready (' + SMS_TEL + ')');
  }
  function npChange() {
    var v = npVal(); try { localStorage.setItem(LS_NP, v); } catch (e0) {}
    updateSummary();
  }
  function npFileChange(files) {
    if (!files || !files[0]) return;
    readFileToDataUrl(files[0], function (d) {
      if (!d) return;
      downscale(d, 640, function (out) {
        U.npFile = out;
        var img = $('dvNpThumb'); if (img) { img.src = out; img.hidden = false; }
        try { window.__rk815uNpPhoto = { len: out.length, at: Date.now() }; } catch (e0) {}
      });
    });
  }

  /* ═══════════════════════════════════════════════════════════════════════
     사진 · 타임마크 (원본 유지 · Canvas 사본)
     ═══════════════════════════════════════════════════════════════════════ */
  function readFileToDataUrl(file, cb) {
    try {
      var fr = new FileReader();
      fr.onload = function () { cb(String(fr.result || '')); };
      fr.onerror = function () { cb(''); };
      fr.readAsDataURL(file);
    } catch (e) { cb(''); }
  }
  function downscale(dataUrl, maxSide, cb) {
    try {
      var img = new Image();
      img.onload = function () {
        try {
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var sc = Math.min(1, maxSide / Math.max(w, h));
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(w * sc)); cv.height = Math.max(1, Math.round(h * sc));
          var cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, cv.width, cv.height);
          cb(cv.toDataURL('image/jpeg', 0.88));
        } catch (e0) { cb(dataUrl); }
      };
      img.onerror = function () { cb(dataUrl); };
      img.src = dataUrl;
    } catch (e1) { cb(dataUrl); }
  }
  /* 타임마크 사본 — 날짜·시각·GPS 주소를 Canvas 사본에만 박는다 (원본은 그대로) */
  function makeStamped(src, at, cb) {
    try {
      var d = at ? new Date(at) : new Date();
      var p = curPos();
      var l1 = stamp(d) + ' · ' + curAddr() + (addrReal(curAddr()) ? '' : (' · ' + p.lat.toFixed(5) + ', ' + p.lng.toFixed(5)));
      try { resolveAddr(); } catch (eR858) {}
      var l2 = '렉카연대 24시 사고대응 · 타임마크 ON (원본 유지 · 사본 저장)';
      var img = new Image();
      img.onload = function () {
        try {
          var W = img.naturalWidth || img.width, H = img.naturalHeight || img.height;
          var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
          var cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, W, H);
          var barH = Math.max(46, Math.round(H * 0.17));
          cx.fillStyle = 'rgba(6,16,32,.72)'; cx.fillRect(0, H - barH, W, barH);
          cx.fillStyle = '#fbbf24'; cx.fillRect(0, H - barH, W, Math.max(3, Math.round(barH * 0.06)));
          cx.fillStyle = '#ffffff'; cx.textAlign = 'left';
          cx.font = '900 ' + Math.max(12, Math.round(barH * 0.31)) + 'px "Noto Sans KR", sans-serif';
          cx.fillText(l1, Math.round(W * 0.03), H - barH + Math.round(barH * 0.46));
          cx.fillStyle = '#bae6fd';
          cx.font = '800 ' + Math.max(10, Math.round(barH * 0.24)) + 'px "Noto Sans KR", sans-serif';
          cx.fillText(l2, Math.round(W * 0.03), H - barH + Math.round(barH * 0.82));
          cb(cv.toDataURL('image/jpeg', 0.86));
        } catch (e0) { cb(''); }
      };
      img.onerror = function () { cb(''); };
      img.src = src;
    } catch (e1) { cb(''); }
  }
  function photoItem(orig, at) { return { id: 'ph' + (++U.trSeq), orig: orig, stamped: '', at: at || Date.now() }; }
  function ensureStamped(list, done) {
    var pend = 0; var total = list.length;
    if (!total) { if (done) done(); return; }
    list.forEach(function (p) {
      if (U.timeMark && p.orig && !p.stamped) {
        pend++;
        makeStamped(p.orig, p.at, function (s) { if (s) p.stamped = s; if (--pend === 0 && done) done(); });
      }
    });
    if (pend === 0 && done) done();
  }
  function intakeAddData(origData, cb) {
    downscale(origData, 900, function (clean) {
      if (U.photos.length >= 5) { toast('현장 사진은 최대 5장까지예요'); if (cb) cb(); return; }
      var p = photoItem(clean, Date.now());
      U.photos.push(p);
      var fin = function () { renderIntakePhotos(); updateSummary(); saveDrive(); if (cb) cb(p); };
      if (U.timeMark) makeStamped(p.orig, p.at, function (s) { p.stamped = s || ''; fin(); }); else fin();
    });
  }
  function intakeFiles(files) {
    var arr = Array.prototype.slice.call(files || []);
    if (!arr.length) return;
    arr.slice(0, Math.max(0, 5 - U.photos.length)).forEach(function (f) {
      readFileToDataUrl(f, function (d) { if (d) intakeAddData(d); else toast('사진을 읽지 못했어요'); });
    });
  }
  function renderIntakePhotos() {
    var strip = $('dvPhotoStrip'); var tag = $('dvPhotoTag'); var btn = $('dvPhotoAdd');
    if (tag) { tag.textContent = U.photos.length + ' / 5장'; tag.className = 'opt' + (U.photos.length ? ' ok' : ''); }
    if (btn) btn.disabled = (U.photos.length >= 5);
    if (!strip) return;
    strip.hidden = !U.photos.length;
    strip.innerHTML = U.photos.map(function (p, i) {
      var src = (U.timeMark && p.stamped) ? p.stamped : p.orig;
      return '<span class="dv-ph"><img src="' + esc(src) + '" alt="현장 사진 ' + (i + 1) + '"><b class="' + (U.timeMark && p.stamped ? 'is-tm' : '') + '">' + (U.timeMark && p.stamped ? '⏱ 타임마크' : '📷 원본') + '</b><button type="button" class="dv-ph-x" data-dvphx="' + i + '" aria-label="사진 ' + (i + 1) + ' 삭제">✕</button></span>';
    }).join('');
  }
  function setTimeMark(on) {
    U.timeMark = !!on;
    var cb = $('dvTimeMark'); if (cb) cb.checked = U.timeMark;
    var lab = $('dvTmLab'); if (lab) lab.classList.toggle('is-on', U.timeMark);
    var st = $('dvTmState'); if (st) st.textContent = U.timeMark ? 'ON' : 'OFF';
    var note = $('dvTmNote'); if (note) note.textContent = t('tmNote');
    /* 켜는 순간 기존 사진에도 사본 생성(원본 유지) */
    var all = U.photos.slice();
    Object.keys(U.drive.slots || {}).forEach(function (k) { var sl = U.drive.slots[k]; if (sl && sl.photos) all = all.concat(sl.photos); });
    ensureStamped(all, function () { renderIntakePhotos(); renderDrive(); saveDrive(); });
    renderIntakePhotos(); saveDrive();
    try { window.__rk815uTm = U.timeMark; } catch (e0) {}
  }

  /* ═══════════════════════════════════════════════════════════════════════
     기사 출동 체크리스트 — 라이드 표준 슬롯 (DEPART/ARRIVE/WORK/ODO_START/VIA/ODO_END/DONE)
     ═══════════════════════════════════════════════════════════════════════ */
  var SLOTS = [
    { k: 'DEPART', n: 1, lb: '차고지 출발', hint: '시각 자동' },
    { k: 'ARRIVE', n: 2, lb: '현장 도착', hint: 'ARRIVE 사진 + 시각·GPS' },
    { k: 'WORK', n: 3, lb: '작업 사진', hint: 'WORK 견인·구난·긴출' },
    { k: 'ODO_START', n: 4, lb: '견인 출발 km', hint: '계기판 + 숫자' },
    { k: 'VIA', n: 5, lb: '경유지(선택)', hint: '선택 경유지' },
    { k: 'ODO_END', n: 5, lb: '도착·입고지 km', hint: '실주행 km 자동 계산' },
    { k: 'DONE', n: 6, lb: '완료·서류', hint: 'AHBILL / RCPT JSON' }
  ];
  function newDrive(code) { return { v: 1, api: 'ride-standard-v1', code: code || '', slots: {}, drive_km: null, time_mark: U.timeMark, updated_at: 0 }; }
  function loadDrive() {
    try { var j = JSON.parse(localStorage.getItem(LS_DRIVE) || 'null'); if (j && j.slots) return j; } catch (e0) {}
    return newDrive('');
  }
  function metaDrive() {
    var d = JSON.parse(JSON.stringify(U.drive));
    Object.keys(d.slots || {}).forEach(function (k) {
      var ps = d.slots[k] && d.slots[k].photos;
      if (Array.isArray(ps)) d.slots[k].photos = ps.map(function (p) { return { id: p.id, at: p.at, stamp: !!p.stamped, has_stamp: !!p.stamped }; });
    });
    return d;
  }
  function saveDrive() {
    U.drive.v = 1; U.drive.api = 'ride-standard-v1';
    var dc = driveCode(); if (dc && U.drive.code !== dc) U.drive.code = dc;
    U.drive.time_mark = U.timeMark; U.drive.updated_at = Date.now();
    try { localStorage.setItem(LS_DRIVE, JSON.stringify(metaDrive())); } catch (e0) {}
    try { window.__rk815uDrive = U.drive; } catch (e1) {}
    renderDrive();
  }
  function driveCode() {
    var c = ''; try { c = (window.__rk815t && window.__rk815t.state().receipt || {}).code || ''; } catch (e) {}
    return String(c || U.drive.code || 'PREVIEW');
  }
  function slotRec(k, extra) {
    var dc = driveCode(); if (dc && U.drive.code !== dc) U.drive.code = dc;
    var s = U.drive.slots[k] || {};
    s.at = Date.now(); s.stamp = stamp(); s.gps = curPos(); s.slot = k;
    if (extra) Object.keys(extra).forEach(function (x) { s[x] = extra[x]; });
    U.drive.slots[k] = s;
    if (k === 'ODO_END' || k === 'ODO_START') {
      var a = U.drive.slots.ODO_START, b = U.drive.slots.ODO_END;
      if (a && b && isFinite(Number(a.km)) && isFinite(Number(b.km))) {
        var dk = Math.round((Number(b.km) - Number(a.km)) * 10) / 10;
        U.drive.drive_km = dk >= 0 ? dk : null;
      }
    }
    saveDrive();
    return s;
  }
  function countDone() {
    var n = 0; ['DEPART', 'ARRIVE', 'WORK', 'ODO_START', 'ODO_END', 'DONE'].forEach(function (k) { if (U.drive.slots[k]) n++; });
    return n;
  }
  function exportDriveJson() {
    var out = {
      schema: 'ride-standard-v1', source: 'rekka24h-v815u', edi_compat: true,
      code: driveCode(), vehicle: carInfo(), slot_order: SLOTS.map(function (s) { return s.k; }),
      slots: U.drive.slots, drive_km: U.drive.drive_km, time_mark: U.timeMark,
      ahbill: (U.drive.slots.DONE && U.drive.slots.DONE.docs && U.drive.slots.DONE.docs.AHBILL) || null,
      rcpt: (U.drive.slots.DONE && U.drive.slots.DONE.docs && U.drive.slots.DONE.docs.RCPT) || null,
      photos: { intake: U.photos.length, arrive: ((U.drive.slots.ARRIVE || {}).photos || []).length, work: ((U.drive.slots.WORK || {}).photos || []).length },
      generated_at: new Date().toISOString()
    };
    U.lastExport = JSON.stringify(out);
    try { window.__rk815uExport = out; } catch (e0) {}
    return out;
  }
  function renderDrive() {
    var st = U.drive.slots || {};
    SLOTS.forEach(function (s) {
      var row = document.querySelector('.dv-ds[data-slot="' + s.k + '"]'); if (!row) return;
      var rec = st[s.k]; var v = row.querySelector('.dv-ds-v'); var btn = row.querySelector('.dv-ds-btn');
      var phBox = row.querySelector('.dv-slotph');
      row.classList.toggle('is-done', !!rec);
      if (v) {
        var txt = s.hint;
        if (rec) {
          if (s.k === 'DEPART') txt = '시각 ' + (rec.stamp || hhmm(new Date(rec.at)));
          else if (s.k === 'ARRIVE') txt = '도착 ' + (rec.stamp || '') + ' · GPS ' + ((rec.gps || {}).lat || 0).toFixed(4) + ',' + ((rec.gps || {}).lng || 0).toFixed(4) + ' · 사진 ' + ((rec.photos || []).length) + '장';
          else if (s.k === 'WORK') txt = '작업 ' + ((rec.photos || []).length) + '장 · ' + (rec.stamp || '');
          else if (s.k === 'ODO_START') txt = '출발 ' + (rec.km != null ? rec.km : '—') + ' km';
          else if (s.k === 'VIA') txt = rec.name ? ('경유 ' + rec.name) : '경유지 없음';
          else if (s.k === 'ODO_END') txt = '도착 ' + (rec.km != null ? rec.km : '—') + ' km';
          else if (s.k === 'DONE') txt = '완료 ' + (rec.stamp || '') + ' · AHBILL/RCPT JSON 준비';
        }
        v.textContent = txt;
      }
      if (btn) {
        btn.textContent = s.k === 'ARRIVE' || s.k === 'WORK' ? (rec ? '사진+' : '사진') : (s.k === 'DONE' ? (rec ? '갱신' : '완료') : (s.k === 'VIA' ? '기록' : (rec ? '갱신' : '기록')));
      }
      if (phBox) {
        var arr = ((rec && rec.photos) || []).filter(function (p) { return p && (p.orig || p.stamped); });
        phBox.innerHTML = arr.map(function (p) { var src = (U.timeMark && p.stamped) ? p.stamped : p.orig; return '<img class="' + (U.timeMark && p.stamped ? 'is-tm' : '') + '" src="' + esc(src) + '" alt="' + s.k + ' 사진">'; }).join('');
        phBox.hidden = !arr.length;
      }
    });
    var sum = $('dvDrvSum'); if (sum) sum.textContent = countDone() + ' / 6 ' + (U.lang === 'ko' ? '완료' : 'done');
    var km = $('dvDriveKm'); if (km) km.textContent = (U.drive.drive_km == null ? '—' : String(U.drive.drive_km));
    var tmNote = $('dvTmNote'); if (tmNote) tmNote.textContent = t('tmNote');
  }
  function slotPhotoAdd(slot, origData) {
    downscale(origData, 900, function (clean) {
      var rec = U.drive.slots[slot] || { slot: slot, photos: [] };
      if (!rec.photos) rec.photos = [];
      var p = photoItem(clean, Date.now());
      rec.photos.push(p);
      if (rec.photos.length > 4) rec.photos.shift();
      U.drive.slots[slot] = rec;
      var fin = function () { slotRec(slot, { photos: rec.photos }); };
      if (U.timeMark) makeStamped(p.orig, p.at, function (s) { p.stamped = s || ''; fin(); }); else fin();
    });
  }
  function slotFiles(files) {
    var slot = U.slotTarget; if (!slot) return;
    var f = files && files[0]; if (!f) return;
    readFileToDataUrl(f, function (d) { if (d) slotPhotoAdd(slot, d); else toast('사진을 읽지 못했어요'); });
  }
  function setOdoValues(a, b) {
    var ia = $('dvOdoStart'), ib = $('dvOdoEnd');
    if (ia && a != null) ia.value = a;
    if (ib && b != null) ib.value = b;
    if (ia && ia.value !== '' && isFinite(Number(ia.value))) slotRec('ODO_START', { km: Number(ia.value) });
    if (ib && ib.value !== '' && isFinite(Number(ib.value))) slotRec('ODO_END', { km: Number(ib.value) });
    saveDrive();
  }
  function recordSlot(k) {
    if (k === 'ODO_START' || k === 'ODO_END') {
      var el = $(k === 'ODO_START' ? 'dvOdoStart' : 'dvOdoEnd');
      var n = el ? Number(String(el.value).replace(/[^0-9.]/g, '')) : NaN;
      slotRec(k, { km: isFinite(n) && String(el.value).trim() !== '' ? n : null });
      return;
    }
    if (k === 'VIA') {
      var vi = $('dvViaInput'); slotRec('VIA', { name: vi ? String(vi.value || '').trim() : '' });
      return;
    }
    if (k === 'DONE') {
      var code = driveCode();
      slotRec('DONE', { docs: {
        AHBILL: { bill_no: 'AH-' + code, kind: '견인·구난 표준요금 계산서', at: Date.now() },
        RCPT: { rcpt_no: 'RC-' + code, kind: '현장 수납 영수증', at: Date.now() }
      } });
      exportDriveJson();
      return;
    }
    slotRec(k);
  }
  function setFold(which) {
    U.drvOpen = (which === 'drv'); U.trOpen = (which === 'tr');
    var bd = $('dvDrvBox'), bt = $('dvTrBox'), p3 = $('dvP3');
    if (bd) { bd.classList.toggle('is-open', U.drvOpen); var body = $('dvDrvBody'); if (body) body.hidden = !U.drvOpen; var tg = $('dvDrvToggle'); if (tg) tg.setAttribute('aria-expanded', U.drvOpen ? 'true' : 'false'); }
    if (bt) { bt.classList.toggle('is-open', U.trOpen); var body2 = $('dvTrBody'); if (body2) body2.hidden = !U.trOpen; var tg2 = $('dvTrToggle'); if (tg2) tg2.setAttribute('aria-expanded', U.trOpen ? 'true' : 'false'); }
    if (p3) p3.classList.toggle('expanded', U.drvOpen || U.trOpen);
    try { window.__rk815uFold = { drv: U.drvOpen, tr: U.trOpen }; } catch (e0) {}
  }

  /* ═══════════════════════════════════════════════════════════════════════
     관제 양방향 다국어 자동 번역 (모의 번역 API)
     ═══════════════════════════════════════════════════════════════════════ */
  function detectLang(s) {
    s = String(s || '');
    if (/[가-힣]/.test(s)) return 'ko';
    if (/[\u4e00-\u9fff]/.test(s)) return 'zh';
    if (/[\u3040-\u30ff]/.test(s)) return 'ja';
    if (/[ăâđêôơưàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ]/i.test(s)) return 'vi';
    return 'en';
  }
  function mockTranslate(text, from, to) {
    var key = String(text || '').trim(); var low = key.toLowerCase();
    if (TRDICT[low] && TRDICT[low][to]) return TRDICT[low][to];
    if (TRDICT[key] && TRDICT[key][to]) return TRDICT[key][to];
    if (from === to) return key;
    /* 단어 치환 (모의) */
    var out = key;
    Object.keys(TRDICT).forEach(function (k) {
      if (k.length >= 2 && TRDICT[k][to] && out.indexOf(k) >= 0) out = out.split(k).join(TRDICT[k][to]);
    });
    if (out !== key) return out;
    return '[' + to.toUpperCase() + ' 모의번역] ' + key;
  }
  function mockTranslateApi(text, from, to) {
    return new Promise(function (resolve) {
      setTimeout(function () { resolve({ ok: true, provider: 'mock-v815u', from: from, to: to, text: mockTranslate(text, from, to) }); }, 30);
    });
  }
  function trRenderSample() {
    var m = TRMSG[U.lang] || TRMSG.ko;
    var r1 = $('dvTrRole1'), r2 = $('dvTrRole2'), o1 = $('dvTrOrig1'), x1 = $('dvTrX1'), o2 = $('dvTrOrig2'), x2 = $('dvTrX2');
    if (r1) r1.textContent = '고객(외국어) · ' + U.lang.toUpperCase() + ' → 한국어';
    if (r2) r2.textContent = '기사·상황실 · 한국어 → ' + U.lang.toUpperCase();
    if (o1) o1.textContent = m.o1; if (x1) x1.textContent = m.x1;
    if (o2) o2.textContent = m.o2; if (x2) x2.textContent = m.x2;
    var nt = $('dvTrNote'); if (nt) nt.textContent = t('trNote');
    var inp = $('dvTrInput'); if (inp) inp.placeholder = t('trInPh');
    var sb = $('dvTrSend'); if (sb) sb.textContent = t('trSend');
  }
  function trSendInput() {
    var inp = $('dvTrInput'); if (!inp) return Promise.resolve(null);
    var txt = String(inp.value || '').trim(); if (!txt) return Promise.resolve(null);
    var from = detectLang(txt); var to = (from === 'ko') ? (U.lang === 'ko' ? 'en' : U.lang) : 'ko';
    return mockTranslateApi(txt, from, to).then(function (res) {
      inp.value = '';
      U.trLog.push({ from: from, to: to, orig: txt, text: res.text, provider: res.provider, at: Date.now() });
      try { window.__rk815uTrLog = U.trLog.slice(); } catch (e0) {}
      var log = $('dvTrLog');
      if (log) {
        var d = document.createElement('div');
        d.className = 'dv-tr-msg is-new ' + (from === 'ko' ? 'is-drv' : 'is-cust');
        d.innerHTML = '<span class="dv-tr-role">' + esc((from === 'ko' ? '기사·상황실' : '고객') + ' · ' + from.toUpperCase() + ' → ' + to.toUpperCase() + ' · 모의 번역 API') + '</span>'
          + '<p class="dv-tr-orig">' + esc(txt) + '</p><p class="dv-tr-x">' + esc(res.text) + '</p>';
        log.appendChild(d);
        log.scrollTop = log.scrollHeight;
      }
      return res;
    });
  }
  function applyLang(code) {
    code = I18N[code] ? code : 'ko';
    U.lang = code;
    try { localStorage.setItem(LS_LANG, code); } catch (e0) {}
    $$('#dvLangBar .dv-lang').forEach(function (b) { var on = b.getAttribute('data-dvlang') === code; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    $$('[data-u18n]').forEach(function (el) { var k = el.getAttribute('data-u18n'); var v = t(k); if (el.textContent !== v) el.textContent = v; });
    /* 접근성 라벨 */
    var sb = $('dvSendBtn'); if (sb) sb.setAttribute('aria-label', t('send'));
    var nb = $('dvNavBtn'); if (nb) nb.setAttribute('aria-label', t('nav'));
    var st4 = $('dvSteps'); if (st4) st4.setAttribute('aria-label', (U.lang === 'ko' ? '4단계 마법사 — ' : '4-step wizard — ') + t('step1') + ' → ' + t('step2') + ' → ' + t('step3') + ' → ' + t('step4'));
    /* 단계 바 4번째 버튼 라벨 */
    var s4f = document.querySelector('#dvSteps .dv-s4-full'), s4s = document.querySelector('#dvSteps .dv-s4-short');
    if (s4f) s4f.textContent = t('step4'); if (s4s) s4s.textContent = t('step4s');
    var csw = $('dvCtrlSw'); if (csw) csw.innerHTML = '<i></i>' + esc(t('ctrl'));
    var p4b = $('dvP4Prev'); if (p4b) p4b.textContent = '← ' + String(t('p3hd')).replace(/^[^\s]+\s*/, '');
    var goEl = $('dvGoBtn'); if (goEl) goEl.setAttribute('data-u18n-dyn', 'go');
    updateRise();
    trRenderSample();
    syncDynamicTexts();
    renderDrive();
    try { window.__rk815uLang = code; } catch (e1) {}
  }
  /* v815t 가 동적으로 바꾸는 문구도 선택 언어로 순간이동 */
  var GO_MAP = { '출발': 'go', '도착': 'arrive', '완료': 'done', '완료됨': 'done2', '기사 배정 · 출발': 'goWait', '기사님 배정 대기 중…': 'waitAsg' };
  function syncDynamicTexts() {
    if (U.syncing) return; U.syncing = true;
    try {
      var L = U.lang;
      function set(el, v) { if (el && el.textContent !== v) el.textContent = v; }
      function rev(text) {
        var ks = Object.keys(I18N.ko);
        for (var li = 0; li < ks.length; li++) {
          var key = ks[li]; if (I18N.ko[key] === text) return key;
          for (var lj = 0; lj < LANGS.length; lj++) { var lc = LANGS[lj][0]; if (lc !== 'ko' && I18N[lc] && I18N[lc][key] === text) return key; }
        }
        return '';
      }
      var go = $('dvGoBtn'); if (go) {
        var cur = String(go.textContent || '').trim();
        if (L !== 'ko') { if (GO_MAP[cur]) set(go, t(GO_MAP[cur])); }
        else { var gk = rev(cur); if (gk && GO_MAP[I18N.ko[gk]] === gk) set(go, I18N.ko[gk]); }
      }
      var chip = $('dvStageChip');
      if (chip) {
        var c = String(chip.textContent || '').trim();
        if (L === 'ko') {
          var ck = rev(c); if (ck && ck.indexOf('st') === 0) set(chip, I18N.ko[ck]);
        } else if (L !== 'ko') {
          if (c.indexOf('내 위치 전송으로 접수하세요') === 0) set(chip, t('stIdle'));
          else if (c.indexOf('기사님 찾는 중') === 0) set(chip, t('stSearch'));
          else if (c === '기사 배정됨 · 출발 대기') set(chip, t('stAssigned'));
          else if (c === '기사님이 이동 중') set(chip, t('stMoving'));
          else if (c === '도착 · 작업 중') set(chip, t('stWorking'));
          else if (c === '출동 완료 · 위치 전송 꺼짐') set(chip, t('stDone'));
          else if (c.indexOf('상황실 모드') === 0) set(chip, t('stCtrl'));
        }
      }
      var code = $('dvTrackCode');
      if (code) {
        var ct = String(code.textContent || '').trim();
        if (L === 'ko' && (ct === I18N.en.codeIdle || ct === I18N.zh.codeIdle || ct === I18N.ja.codeIdle || ct === I18N.vi.codeIdle)) set(code, '접수 대기');
        if (L !== 'ko') {
          if (ct === '접수 대기') set(code, t('codeIdle'));
          else if (ct.indexOf('상황실 4984') === 0) set(code, t('codeCtrl'));
          else if (ct.indexOf('접수 #') === 0) set(code, t('codePrefix') + ' #' + ct.slice(4));
        } else {
          if (ct === I18N.en.codeIdle || ct === I18N.zh.codeIdle || ct === I18N.ja.codeIdle || ct === I18N.vi.codeIdle) set(code, '접수 대기');
        }
      }
      var rtx = $('dvRadarTx');
      if (rtx && L === 'ko') {
        var rr = String(rtx.textContent || '');
        if (rr.indexOf(I18N.en.r1) === 0 || rr.indexOf(I18N.zh.r1) === 0 || rr.indexOf(I18N.ja.r1) === 0 || rr.indexOf(I18N.vi.r1) === 0) set(rtx, I18N.ko.r1);
        else if (rr.indexOf(I18N.en.r2) === 0 || rr.indexOf(I18N.zh.r2) === 0 || rr.indexOf(I18N.ja.r2) === 0 || rr.indexOf(I18N.vi.r2) === 0) set(rtx, I18N.ko.r2);
        else if (rr.indexOf(I18N.en.r3) === 0 || rr.indexOf(I18N.zh.r3) === 0 || rr.indexOf(I18N.ja.r3) === 0 || rr.indexOf(I18N.vi.r3) === 0) set(rtx, I18N.ko.r3);
      }
      if (rtx && L !== 'ko') {
        var r = String(rtx.textContent || '');
        if (r.indexOf('1차 5km') === 0) set(rtx, t('r1'));
        else if (r.indexOf('2차 15km') === 0) set(rtx, t('r2'));
        else if (r.indexOf('3차 30km') === 0) set(rtx, t('r3'));
      }
      /* 시트가 새로 열릴 때 v815t 가 한국어로 다시 채우는 제목·부제 */
      var stl = $('dvSheetTtl'), sst = $('dvSheetSubTx');
      if (L !== 'ko') {
        if (stl && stl.textContent === '내 위치 전송') set(stl, t('sheetTtl'));
        if (sst && sst.textContent === '누구에게 어떻게 보낼까요?') set(sst, t('sheetSub'));
        var rsub = $('dvRekkaSubmit');
        if (rsub && rsub.textContent === '렉카연대 접수하기') set(rsub, t('submitRekka'));
      } else {
        if (stl) { var slk = rev(String(stl.textContent || '').trim()); if (slk === 'sheetTtl') set(stl, I18N.ko.sheetTtl); }
        if (sst) { var ssk = rev(String(sst.textContent || '').trim()); if (ssk === 'sheetSub') set(sst, I18N.ko.sheetSub); }
        var rsub2 = $('dvRekkaSubmit');
        if (rsub2) { var rk2 = rev(String(rsub2.textContent || '').trim()); if (rk2 === 'submitRekka') set(rsub2, I18N.ko.submitRekka); }
      }
    } finally { U.syncing = false; }
  }

  /* 공지사항 TV — 공지 없음일 때 빈 패널 박스 숨김 (불필요한 공백 제거) */
  function syncTvPanel() {
    var p = document.getElementById('tvPanel'); if (!p) return 0;
    var empty = !String(p.textContent || '').trim() && !p.querySelector('img,video,button,a,input,iframe');
    if (p.classList.contains('is-empty') !== empty) p.classList.toggle('is-empty', empty);
    return 1;
  }

  /* ── appbar 우측 페이드 마스크 토글 ──────────────────────────────────── */
  function updateAppbarMask() {
    var sc = $('appbarScroll'); if (!sc) return;
    var more = (sc.scrollWidth - sc.scrollLeft - sc.clientWidth) > 4;
    if (more !== U.appbarOver) { U.appbarOver = more; sc.classList.toggle('is-more', more); }
  }

  /* ═══════════════════════════════════════════════════════════════════════
     DOM 생성
     ═══════════════════════════════════════════════════════════════════════ */
  function p4Html() {
    var insOpts = '<option value="">' + esc(t('insLbl')) + ' — ' + (U.lang === 'ko' ? '선택 안 함' : 'none') + '</option>' + INSURERS.map(function (i) { return '<option value="' + esc(i.name) + '">' + esc(i.name) + ' · ' + esc(i.tel || (U.lang === 'ko' ? '직접 입력' : 'custom')) + '</option>'; }).join('');
    return ''
      + '<section class="dv-pane dv-p4" id="dvP4" hidden aria-label="4화면 — 사고대응 · 보험사">'
      + '  <div class="dv-pane-in">'
      + '    <div class="dv-pane-hd"><b data-u18n="p4hd">④ 사고대응 · 보험사</b><span data-u18n="p4sub">현재 전산 자동 접수 미지원 · 향후 API·EDI 제휴 연동 시 가능</span></div>'
      + '    <div class="dv-p4-scroll" id="dvP4Scroll">'
      + '      <div class="dv-card" id="dvInsCard">'
      + '        <div class="dv-card-hd"><b data-u18n="insHead">내 차 가입 보험사</b><span id="dvInsSavedTag">내 차 등록 연동</span></div>'
      + '        <label class="dv-fld"><span data-u18n="insLbl">가입 보험사</span><select id="dvInsSel" aria-label="가입 보험사 선택">' + insOpts + '</select></label>'
      + '        <p class="dv-summary" id="dvAccSummary" aria-live="polite"></p>'
      + '        <a class="dv-ins-go is-off" id="dvInsGo" href="#" role="button"><span data-u18n="insGo">보험사 전화 연결</span></a>'
      + '        <div class="dv-minirow"><button type="button" id="dvAccCopy" data-u18n="copySum">요약 복사</button><button type="button" id="dvAccSms" data-u18n="smsBtn">문자 (대표폰)</button></div>'
      + '        <p class="dv-hint" data-u18n="insNote">현재 전산 자동 접수 미지원 · 향후 API·EDI 제휴 연동 시 가능 (지금은 전화 연결 + 풀 주소 요약 복사 지원)</p>'
      + '      </div>'
      + '      <div class="dv-card" id="dvRiseCard">'
      + '        <div class="dv-card-hd"><b data-u18n="riseHead">기상 · 시간 자동 할증</b><span id="dvRiseClock">--:--</span></div>'
      + '        <div class="dv-badges"><span class="dv-badge is-night" id="dvNightBadge"></span><span class="dv-badge is-wx" id="dvWxBadge" hidden></span></div>'
      + '        <div class="dv-wxchips" id="dvWxChips" role="group" aria-label="기상 특보 시뮬레이션">'
      + '          <button type="button" class="dv-chip" data-wx="rain" data-u18n="wxSimRain">폭우 시뮬</button>'
      + '          <button type="button" class="dv-chip" data-wx="snow" data-u18n="wxSimSnow">대설 시뮬</button>'
      + '          <button type="button" class="dv-chip" data-wx="typhoon" data-u18n="wxSimTyphoon">태풍 시뮬</button>'
      + '        </div>'
      + '        <p class="dv-hint" id="dvRiseHint" data-u18n="riseNote">야간(20:00~06:00) 30% 할증 · 기상 특보(폭우·대설·태풍) 시 자동 배지</p>'
      + '      </div>'
      + '      <div class="dv-card" id="dvNpCard">'
      + '        <div class="dv-card-hd"><b data-u18n="npHead">국가지점번호</b><span>산악·외곽 고속도로 좌표 보조</span></div>'
      + '        <div class="dv-np-row"><input id="dvNpInput" type="text" maxlength="24" placeholder="예) 다사 1234 5678" autocomplete="off" aria-label="국가지점번호">'
      + '          <button type="button" id="dvNpShot" data-u18n="npShot">📷 표지판</button><input id="dvNpFile" type="file" accept="image/*" capture="environment" hidden aria-label="국가지점번호 표지판 촬영"></div>'
      + '        <img class="dv-np-thumb" id="dvNpThumb" alt="국가지점번호 표지판 사진" hidden>'
      + '        <p class="dv-hint" data-u18n="npHint">표지판을 찍거나 번호를 입력하면 요약·접수에 함께 들어가요</p>'
      + '      </div>'
      + '    </div>'
      + '    <div class="dv-p3-foot"><button type="button" id="dvP4Prev">← ' + '실시간 관제</button><a id="dvP4Tel" href="tel:15994984">📞 ' + TEL + '</a></div>'
      + '  </div>'
      + '</section>';
  }
  function photoFieldHtml() {
    return ''
      + '<div class="dv-fld" id="dvPhotoFld"><span><span data-u18n="lblPhoto">현장 사진</span> <em class="opt" id="dvPhotoTag">0 / 5장</em></span>'
      + '  <div class="dv-photo-row"><button type="button" class="dv-photo-btn" id="dvPhotoAdd">📷 찍기 · 첨부</button>'
      + '    <input id="dvPhotoInput" type="file" accept="image/*" capture="environment" multiple hidden aria-label="현장 사진 찍기·첨부">'
      + '    <span class="dv-photo-hint" data-u18n="photoHint">사고·파손·번호판·계기판</span></div>'
      + '  <div class="dv-photo-strip" id="dvPhotoStrip" hidden></div>'
      + '</div>';
  }
  function drvBoxHtml() {
    var rows = SLOTS.map(function (s) {
      var ctl = '';
      if (s.k === 'ODO_START') ctl = '<input class="dv-ds-km" id="dvOdoStart" type="number" inputmode="numeric" placeholder="km" aria-label="견인 출발 km"><button type="button" class="dv-ds-btn" data-drslot="ODO_START">기록</button>';
      else if (s.k === 'ODO_END') ctl = '<input class="dv-ds-km" id="dvOdoEnd" type="number" inputmode="numeric" placeholder="km" aria-label="도착·입고지 km"><button type="button" class="dv-ds-btn" data-drslot="ODO_END">기록</button>';
      else if (s.k === 'VIA') ctl = '<input class="dv-ds-km" id="dvViaInput" type="text" placeholder="경유지" aria-label="경유지 이름" style="width:70px"><button type="button" class="dv-ds-btn" data-drslot="VIA">기록</button>';
      else ctl = '<button type="button" class="dv-ds-btn" data-drslot="' + s.k + '">기록</button>';
      return '<li class="dv-ds" data-slot="' + s.k + '"><span class="dv-ds-n">' + s.n + '</span>'
        + '<div class="dv-ds-mid"><b>' + esc(s.lb) + ' <em>' + s.k + '</em></b><i class="dv-ds-v">' + esc(s.hint) + '</i><div class="dv-slotph" hidden></div></div>'
        + '<span class="dv-ds-ctl">' + ctl + '</span></li>';
    }).join('');
    return ''
      + '<div class="dv-fold" id="dvDrvBox">'
      + '  <button type="button" class="dv-fold-toggle" id="dvDrvToggle" aria-expanded="false"><b data-u18n="drvHead">기사 출동 체크리스트</b><span id="dvDrvSum">0 / 6 완료</span><i aria-hidden="true">▾</i></button>'
      + '  <div class="dv-fold-body" id="dvDrvBody" hidden>'
      + '    <label class="dv-tm" id="dvTmLab"><input type="checkbox" id="dvTimeMark"><span class="dv-tm-sw" aria-hidden="true"></span><b data-u18n="tm">타임마크</b><em id="dvTmState">OFF</em><span class="dv-tm-note" id="dvTmNote">원본 유지 · 사본에만 날짜·시각·GPS</span></label>'
      + '    <ol class="dv-dlist" id="dvDrvList">' + rows + '</ol>'
      + '    <div class="dv-drv-km"><span data-u18n="driveKm">실주행 km</span><b id="dvDriveKm">—</b><span>km · ODO_END − ODO_START</span></div>'
      + '    <div class="dv-drv-acts"><button type="button" id="dvDrvExport" data-u18n="exportJson">JSON 내보내기</button><button type="button" id="dvDrvReset" data-u18n="reset">초기화</button></div>'
      + '    <input type="file" id="dvDrvSlotFile" accept="image/*" capture="environment" hidden aria-label="출동 슬롯 사진 찍기">'
      + '  </div>'
      + '</div>';
  }
  function trBoxHtml() {
    return ''
      + '<div class="dv-fold" id="dvTrBox">'
      + '  <button type="button" class="dv-fold-toggle" id="dvTrToggle" aria-expanded="false"><b data-u18n="trHead">🌐 통역</b><span data-u18n="trSub"></span><i aria-hidden="true">▾</i></button>'
      + '  <div class="dv-fold-body" id="dvTrBody" hidden>'
      + '    <div class="dv-tr-msg is-cust"><span class="dv-tr-role" id="dvTrRole1"></span><p class="dv-tr-orig" id="dvTrOrig1"></p><p class="dv-tr-x" id="dvTrX1"></p></div>'
      + '    <div class="dv-tr-msg is-drv"><span class="dv-tr-role" id="dvTrRole2"></span><p class="dv-tr-orig" id="dvTrOrig2"></p><p class="dv-tr-x" id="dvTrX2"></p></div>'
      + '    <div class="dv-tr-in"><input id="dvTrInput" type="text" autocomplete="off" aria-label="번역할 메시지 입력" placeholder="메시지 입력 (KO/EN/ZH/JA/VI)"><button type="button" id="dvTrSend" data-u18n="trSend">번역·전송</button></div>'
      + '    <div class="dv-tr-log" id="dvTrLog" aria-live="polite"></div>'
      + '    <i class="dv-tr-note" id="dvTrNote"></i>'
      + '  </div>'
      + '</div>';
  }
  function wrapTrailingText(el, key) {
    if (!el) return;
    var last = el.lastChild;
    if (last && last.nodeType === 3 && String(last.nodeValue || '').trim()) {
      var sp = document.createElement('span'); sp.setAttribute('data-u18n', key);
      sp.textContent = String(last.nodeValue).trim();
      el.replaceChild(sp, last);
    } else if (el.querySelector) {
      var ex = el.querySelector('[data-u18n="' + key + '"]'); if (ex) return;
      var sp2 = document.createElement('span'); sp2.setAttribute('data-u18n', key); sp2.textContent = el.textContent.trim(); el.textContent = ''; el.appendChild(sp2);
    }
  }
  function wrapLabelSpan(spanEl, key) {
    if (!spanEl) return;
    var first = spanEl.firstChild;
    if (first && first.nodeType === 3 && String(first.nodeValue || '').trim()) {
      var sp = document.createElement('span'); sp.setAttribute('data-u18n', key);
      sp.textContent = String(first.nodeValue).trim();
      spanEl.replaceChild(sp, first);
    }
  }

  function build() {
    if (U.built) return true;
    var gn = $('goNow'), wrap = $('dvWrap');
    if (!gn || !wrap) return false;
    U.built = true;

    /* 1) 단계 바에 ④ 추가 */
    var steps = $('dvSteps');
    if (steps && !steps.querySelector('[data-dvstep="4"]')) {
      var arrow = steps.querySelector('[data-dvdir="1"]');
      var link = document.createElement('span'); link.className = 'dv-steplink'; link.setAttribute('aria-hidden', 'true'); link.textContent = '→';
      var b4 = document.createElement('button'); b4.type = 'button'; b4.className = 'dv-step'; b4.setAttribute('data-dvstep', '4'); b4.setAttribute('role', 'tab'); b4.setAttribute('aria-selected', 'false');
      b4.setAttribute('aria-label', '④ 사고대응 · 보험사');
      b4.innerHTML = '<i>④</i><span class="dv-s4-full">사고대응·보험</span><span class="dv-s4-short">사고·보험</span>';
      if (arrow) { steps.insertBefore(link, arrow); steps.insertBefore(b4, arrow); } else { steps.appendChild(link); steps.appendChild(b4); }
    }

    /* 2) 언어 바 */
    if (!document.getElementById('dvLangBar')) {
      var lb = document.createElement('div'); lb.id = 'dvLangBar'; lb.className = 'dv-langbar'; lb.setAttribute('role', 'tablist'); lb.setAttribute('aria-label', '관제 언어 — KO · EN · ZH · JA · VI');
      lb.innerHTML = LANGS.map(function (l) { return '<button type="button" class="dv-lang' + (l[0] === U.lang ? ' is-on' : '') + '" data-dvlang="' + l[0] + '" role="tab" aria-pressed="' + (l[0] === U.lang ? 'true' : 'false') + '" aria-label="' + l[0].toUpperCase() + '">' + l[1] + '</button>'; }).join('');
      gn.appendChild(lb);
    }

    /* 3) 4화면 */
    if (!document.getElementById('dvP4')) {
      var host = document.createElement('div'); host.innerHTML = p4Html();
      var p4 = host.firstChild;
      var sheetBd = $('dvSheetBd');
      if (sheetBd && sheetBd.parentNode === wrap) wrap.insertBefore(p4, sheetBd); else wrap.appendChild(p4);
    }

    /* 4) ② 렉카연대 접수 시트 — 현장 사진 */
    var carInp = $('dvRekkaCar');
    if (carInp && !document.getElementById('dvPhotoFld')) {
      var carFld = carInp.closest ? carInp.closest('.dv-fld') : carInp.parentNode;
      if (carFld && carFld.parentNode) {
        var phHost = document.createElement('div'); phHost.innerHTML = photoFieldHtml();
        var phFld = phHost.firstChild;
        carFld.parentNode.insertBefore(phFld, carFld.nextSibling);
        /* 라벨 텍스트 감싸기 — 기존 em(필수) 유지 */
        var rekkaSub = $('dvSubRekka');
        if (rekkaSub) {
          var labels = $$('.dv-fld > span', rekkaSub);
          labels.forEach(function (sp) {
            var tx = sp.textContent.replace(/\s+/g, ' ').trim();
            if (tx.indexOf('내 연락처') === 0) wrapLabelSpan(sp, 'lblPhone');
            else if (tx.indexOf('출동 증상') === 0) wrapLabelSpan(sp, 'lblSym');
            else if (tx.indexOf('차종') === 0) wrapLabelSpan(sp, 'lblCar');
          });
        }
      }
    }

    /* 5) ③ 실시간 관제 — 기사 체크리스트 · 번역 상자 */
    var p3in = document.querySelector('#dvP3 .dv-pane-in');
    if (p3in && !document.getElementById('dvDrvBox')) {
      var spacer = $('dvP3Spacer');
      var fHost = document.createElement('div');
      fHost.innerHTML = drvBoxHtml() + trBoxHtml();
      var dbox = fHost.children[0], tbox = fHost.children[1];
      if (spacer && spacer.parentNode === p3in) { p3in.insertBefore(dbox, spacer); p3in.insertBefore(tbox, spacer); }
      else { p3in.insertBefore(dbox, p3in.querySelector('.dv-p3-foot')); p3in.insertBefore(tbox, p3in.querySelector('.dv-p3-foot')); }
    }

    /* 6) 기존 v815t 버튼 텍스트를 번역 대상으로 등록 */
    wrapTrailingText($('dvSendBtn'), 'send');
    wrapTrailingText($('dvNavBtn'), 'nav');
    wrapTrailingText($('dvSimBtn'), 'sim');
    var st1 = document.querySelector('#dvSteps [data-dvstep="1"] span'); if (st1) st1.setAttribute('data-u18n', 'step1');
    var st2 = document.querySelector('#dvSteps [data-dvstep="2"] span'); if (st2) st2.setAttribute('data-u18n', 'step2');
    var st3 = document.querySelector('#dvSteps [data-dvstep="3"] span'); if (st3) st3.setAttribute('data-u18n', 'step3');
    var sttl = $('dvSheetTtl'); if (sttl) sttl.setAttribute('data-u18n', 'sheetTtl');
    var ssub = $('dvSheetSubTx'); if (ssub) ssub.setAttribute('data-u18n', 'sheetSub');
    var chF = document.querySelector('#dvChoices [data-dvch="friend"]'); if (chF) { chF.querySelector('b').setAttribute('data-u18n', 'ch1b'); chF.querySelector('i').setAttribute('data-u18n', 'ch1i'); }
    var chR = document.querySelector('#dvChoices [data-dvch="rekka"]'); if (chR) { chR.querySelector('b').setAttribute('data-u18n', 'ch2b'); chR.querySelector('i').setAttribute('data-u18n', 'ch2i'); }
    var chS = document.querySelector('#dvChoices [data-dvch="share"]'); if (chS) { chS.querySelector('b').setAttribute('data-u18n', 'ch3b'); chS.querySelector('i').setAttribute('data-u18n', 'ch3i'); }
    $$('[data-dvback]').forEach(function (b) { b.setAttribute('data-u18n', 'back3'); });
    var bf = document.querySelector('#dvSubFriend .dv-backline b'); if (bf) bf.setAttribute('data-u18n', 'subFriend');
    var br = document.querySelector('#dvSubRekka .dv-backline b'); if (br) br.setAttribute('data-u18n', 'subRekka');
    var bs = document.querySelector('#dvSubShare .dv-backline b'); if (bs) bs.setAttribute('data-u18n', 'subShare');
    var rs = $('dvRekkaSubmit'); if (rs) rs.setAttribute('data-u18n', 'submitRekka');
    var fs = $('dvFriendSend'); if (fs) fs.setAttribute('data-u18n', 'submitFriend');
    var sb2 = $('dvShareBtn'); if (sb2) sb2.setAttribute('data-u18n', 'submitShare');
    var p2h = document.querySelector('#dvP2 .dv-pane-hd b'); if (p2h) p2h.setAttribute('data-u18n', 'p2hd');
    var p3h = document.querySelector('#dvP3 .dv-pane-hd b'); if (p3h) p3h.setAttribute('data-u18n', 'p3hd');
    var toP3 = $('dvToP3'); if (toP3) toP3.setAttribute('data-u18n', 'toP3');
    var p2b = $('dvP2Back'); if (p2b) p2b.setAttribute('data-u18n', 'backP1');
    var p3b = $('dvP3Back'); if (p3b) p3b.setAttribute('data-u18n', 'backCctv');
    var tel = $('dvP3Tel'); if (tel) tel.setAttribute('data-u18n', 'telBtn');
    var et = document.querySelector('#dvEmpty b'); if (et) et.setAttribute('data-u18n', 'emptyT');
    var es = document.querySelector('#dvEmpty span'); if (es) es.setAttribute('data-u18n', 'emptyS');
    var eg = $('dvEmptyGo'); if (eg) eg.setAttribute('data-u18n', 'toP1');
    var p4b = $('dvP4Prev'); if (p4b) p4b.textContent = '← ' + t('p3hd').replace(/^③\s*/, '');

    bindEvents();
    return true;
  }

  function bindEvents() {
    var gn = $('goNow');
    if (gn && !gn.__rk815uBound) {
      gn.__rk815uBound = true;
      gn.addEventListener('click', function (e) {
        var tgt = e.target;
        if (!tgt || !tgt.closest) return;
        var lb = tgt.closest('.dv-lang');
        if (lb) { e.preventDefault(); e.stopPropagation(); applyLang(lb.getAttribute('data-dvlang')); return; }
        if (tgt.closest('#dvP4Prev')) { e.preventDefault(); e.stopPropagation(); try { window.__rk815t.setStep(3); } catch (e0) {} return; }
        if (tgt.closest('#dvInsGo')) { insGoTap(e); return; }
        if (tgt.closest('#dvAccCopy')) { e.preventDefault(); copyText(summaryText(), 'summary'); toast(U.lang === 'ko' ? '요약을 복사했어요' : 'Summary copied'); return; }
        if (tgt.closest('#dvAccSms')) { accSmsTap(e); return; }
        var wx = tgt.closest('#dvWxChips [data-wx]');
        if (wx) { e.preventDefault(); setWx(wx.getAttribute('data-wx')); return; }
        if (tgt.closest('#dvNpShot')) { e.preventDefault(); var nf = $('dvNpFile'); if (nf) nf.click(); return; }
        if (tgt.closest('#dvPhotoAdd')) { e.preventDefault(); var pf = $('dvPhotoInput'); if (pf) pf.click(); return; }
        var px = tgt.closest('[data-dvphx]');
        if (px) { e.preventDefault(); U.photos.splice(Number(px.getAttribute('data-dvphx')) || 0, 1); renderIntakePhotos(); updateSummary(); saveDrive(); return; }
        if (tgt.closest('#dvDrvToggle')) { e.preventDefault(); setFold(U.drvOpen ? '' : 'drv'); return; }
        if (tgt.closest('#dvTrToggle')) { e.preventDefault(); setFold(U.trOpen ? '' : 'tr'); return; }
        var ds = tgt.closest('[data-drslot]');
        if (ds) {
          e.preventDefault(); e.stopPropagation();
          var slot = ds.getAttribute('data-drslot');
          if (slot === 'ARRIVE' || slot === 'WORK') { U.slotTarget = slot; var sf = $('dvDrvSlotFile'); if (sf) sf.click(); }
          else { recordSlot(slot); }
          return;
        }
        if (tgt.closest('#dvDrvExport')) { e.preventDefault(); var out = exportDriveJson(); copyText(JSON.stringify(out), 'export'); toast(U.lang === 'ko' ? '출동 JSON 내보내기 · 복사됨' : 'Drive JSON exported'); return; }
        if (tgt.closest('#dvDrvReset')) { e.preventDefault(); U.drive = newDrive(driveCode()); saveDrive(); exportDriveJson(); return; }
        if (tgt.closest('#dvTrSend')) { e.preventDefault(); trSendInput(); return; }
      });
      gn.addEventListener('change', function (e) {
        var tgt = e.target; if (!tgt) return;
        if (tgt.id === 'dvInsSel') { onInsChange(); return; }
        if (tgt.id === 'dvPhotoInput') { intakeFiles(tgt.files); try { tgt.value = ''; } catch (e0) {} return; }
        if (tgt.id === 'dvNpFile') { npFileChange(tgt.files); try { tgt.value = ''; } catch (e1) {} return; }
        if (tgt.id === 'dvDrvSlotFile') { slotFiles(tgt.files); try { tgt.value = ''; } catch (e2) {} return; }
        if (tgt.id === 'dvTimeMark') { setTimeMark(tgt.checked); return; }
      });
      gn.addEventListener('input', function (e) {
        var tgt = e.target; if (!tgt) return;
        if (tgt.id === 'dvNpInput') { npChange(); return; }
        if (tgt.id === 'dvRekkaCar') { updateSummary(); return; }
        if (tgt.id === 'dvOdoStart' || tgt.id === 'dvOdoEnd') {
          var ia = $('dvOdoStart'), ib = $('dvOdoEnd');
          var a = ia && ia.value !== '' && isFinite(Number(ia.value)) ? Number(ia.value) : null;
          var b = ib && ib.value !== '' && isFinite(Number(ib.value)) ? Number(ib.value) : null;
          if (a != null) slotRec('ODO_START', { km: a });
          if (b != null) slotRec('ODO_END', { km: b });
          return;
        }
      });
      gn.addEventListener('keydown', function (e) {
        if (e.target && e.target.id === 'dvTrInput' && e.key === 'Enter') { e.preventDefault(); trSendInput(); }
      });
    }
    var sc = $('appbarScroll');
    if (sc && !sc.__rk815uMask) { sc.__rk815uMask = true; sc.addEventListener('scroll', updateAppbarMask, { passive: true }); }
    window.addEventListener('resize', updateAppbarMask);

    /* 동적 문구 동기화 (v815t 가 텍스트를 바꿀 때) */
    if (!U.obs && window.MutationObserver) {
      var wrap = $('dvWrap');
      if (wrap) {
        U.obs = new MutationObserver(function () {
          if (U.syncing || U.lang === 'ko') { if (U.lang === 'ko') return; }
          requestAnimationFrame(syncDynamicTexts);
        });
        U.obs.observe(wrap, { childList: true, subtree: true, characterData: true });
      }
    }
  }

  /* ── v815t 훅 ─────────────────────────────────────────────────────────── */
  function onOpen() {
    build();
    if (!document.getElementById('dvWrap')) return;
    U.slotTarget = '';
    setFold('');
    loadIns();
    try { var nv = localStorage.getItem(LS_NP); if (nv && $('dvNpInput')) $('dvNpInput').value = nv; } catch (e0) {}
    U.drive = loadDrive();
    var code = driveCode();
    if (U.drive.code !== code) { U.drive = newDrive(code); saveDrive(); }
    renderIntakePhotos();
    applyLang(U.lang);
    updateSummary();
    updateRise();
    updateAppbarMask();
    try { var c = $('dvTimeMark'); if (c) { c.checked = U.timeMark; var lb = $('dvTmLab'); if (lb) lb.classList.toggle('is-on', U.timeMark); var stt = $('dvTmState'); if (stt) stt.textContent = U.timeMark ? 'ON' : 'OFF'; } } catch (e1) {}
    renderDrive();
    exportDriveJson();
    setTimeout(updateAppbarMask, 60);
    try { window.__rk815uOpen = { at: Date.now(), lang: U.lang, step: (window.__rk815t.state() || {}).step }; } catch (e2) {}
  }
  function onClose() { setFold(''); }
  function onStep4() {
    loadIns(); updateRise(); updateSummary();
    try { window.__rk815uStep4 = { at: Date.now(), insurer: (insSel() || {}).name || '', summary: summaryText() }; } catch (e0) {}
  }
  function onStep4Hook() { try { onStep4(); } catch (e) {} }

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }
  function boot() {
    function tryBuild(n) {
      if (build()) { try { var lg = localStorage.getItem(LS_LANG); if (lg && I18N[lg]) U.lang = lg; } catch (e0) {} applyLang(U.lang); onOpen(); updateAppbarMask(); return; }
      if (n < 60) setTimeout(function () { tryBuild(n + 1); }, 120);
    }
    tryBuild(0);
    syncTvPanel();
    setTimeout(function () { updateAppbarMask(); if (build()) { applyLang(U.lang); } syncTvPanel(); }, 900);
    /* 공지 패널 내용이 바뀌면 빈 박스 숨김 상태 갱신 (rAF 디바운스) */
    try {
      var av = document.getElementById('appViews');
      if (av && window.MutationObserver) {
        var tvT = 0;
        new MutationObserver(function () { if (tvT) return; tvT = requestAnimationFrame(function () { tvT = 0; syncTvPanel(); }); }).observe(av, { childList: true, subtree: true, characterData: true });
      }
    } catch (eTv) {}
  }

  window.__rk815uOnOpen = onOpen;
  window.__rk815uOnClose = onClose;
  window.__rk815uOnStep4 = onStep4Hook;
  window.__rk815uPhotoCount = function () { return U.photos.length; };
  window.__rk815u = {
    state: function () {
      return { lang: U.lang, wx: U.wx, timeMark: U.timeMark,
        photos: U.photos.map(function (p) { return { origLen: (p.orig || '').length, stampLen: (p.stamped || '').length, hasStamp: !!p.stamped }; }),
        drive: U.drive, drvOpen: U.drvOpen, trOpen: U.trOpen, np: npVal(), npPhoto: !!U.npFile,
        insurer: (insSel() || {}).name || '', lastInsCall: U.lastInsCall, lastCopy: U.lastCopy, lastSms: U.lastSms,
        summary: summaryText(), trLog: U.trLog.slice(), export: U.lastExport, appbarOver: U.appbarOver };
    },
    setStep: function (n) { try { window.__rk815t.setStep(n); } catch (e) {} },
    setLang: applyLang, setWx: setWx, setTimeMark: setTimeMark, setFold: setFold,
    setSlotTarget: function (s) { U.slotTarget = s || ''; },
    setInsurer: function (name) { var s = $('dvInsSel'); if (s) { s.value = name; onInsChange(); } },
    setNp: function (v) { var i = $('dvNpInput'); if (i) { i.value = v; npChange(); } },
    addIntakePhotoData: function (d, cb) { intakeAddData(d, cb); },
    addSlotPhotoData: function (slot, d, cb) { U.slotTarget = slot; slotPhotoAdd(slot, d); if (cb) setTimeout(cb, 300); },
    addSlotFile: slotFiles, addIntakeFiles: intakeFiles, npFile: npFileChange,
    record: recordSlot, setOdo: setOdoValues, exportDrive: exportDriveJson,
    summary: summaryText, updateSummary: updateSummary, updateRise: updateRise,
    mockTranslate: mockTranslate, mockTranslateApi: mockTranslateApi, detectLang: detectLang,
    sendTr: trSendInput, trSendText: function (txt) { var i = $('dvTrInput'); if (i) i.value = txt; return trSendInput(); },
    updateAppbarMask: updateAppbarMask, syncTvPanel: syncTvPanel, I18N: I18N, INSURERS: INSURERS, SLOTS: SLOTS, TRMSG: TRMSG,
    openSignupIns: function () { try { window.__talk.signupOpen('customer', {}); } catch (e) {} }
  };

  ready(boot);
})();
