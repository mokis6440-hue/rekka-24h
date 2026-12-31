/* ══════════════════════════════════════════════════════════════════════════
   rk-pub-v780.js — 공개 라이브 전국관제 4종 세트 + 🌐 국적 언어 스위치
   사장님 확정 (2026-12-17)

   ① 공개 라이브 전국 관제 — 한 화면 4종 세트(단일 화면 틀 공유)
      · 전국 미니맵(시·도 구분선) — 시·도/권역을 톡 누르면 아래 상세 관제가 그 지역으로 점프
      · 내 주변 상세 관제 — 터치·두 번 톡에 전체화면, 다크/야간 관제판 위 반짝이 불빛 핀
      · 고속도로 CCTV — 고른 지역·핀 근처 CCTV 바로 재생
      · 만능 카메라 — 현장/판독 카메라 바로 연결 (2×2 「4종 한방」 프리셋)
      · 권한 분리 — 고객(가림) · 기사(위치 송출·수락·도착·자동 회수) · 4984(실명·번호판·연락처·실좌표·즉시 배차)
   ② 🌐 국적 스위치 — English · 中文 · 日本語 · Tiếng Việt (기타 국적/미선택 → English)
      · 그 나라 글씨로 메뉴명·버튼·안내 자막 전환 + 레키 1:1 대화 인사말·답변 언어 연동
   ③ 사용탭·신규 업데이트 반영 · 독립 모듈(다른 작업과 충돌 없음)

   이모지 금지 규칙 — 그림문자는 SVG 만 쓴다(🌐 는 사장님 지시 표기라 글자로만 둔다).
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkPub780) return;
  window.__rkPub780 = 1;

  var API = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var FLEET = 'https://rekka-fleet.mokis6440.workers.dev';
  var LOCAPI = 'https://rekka-loc.mokis6440.workers.dev/api/loc';
  var LANG_KEY = 'rk_lang_v1';
  var FEED_KEY = 'rk_pub_feed_v1';
  var RECALL_KEY = 'rk_pub_recall_v1';
  var LOCCODE_KEY = 'rk_pub_loccode_v1';
  var RECALL_MS = 3 * 60 * 1000;      /* 수락 뒤 3분 동안 안 움직이면 자동 회수 */
  var MOVE_M = 60;                    /* 이만큼(60m) 움직이면 '이동'으로 본다 */

  /* ══ 0. 작은 도우미 ══════════════════════════════════════════════════════ */
  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function ce(tag, cls, html) {
    var el = document.createElement(tag);
    if (cls) el.className = cls;
    if (html != null) el.innerHTML = html;
    return el;
  }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function km(lat1, lng1, lat2, lng2) {
    if (lat1 == null || lng1 == null || lat2 == null || lng2 == null) return 1e9;
    var R = 6371, dLa = (lat2 - lat1) * Math.PI / 180, dLn = (lng2 - lng1) * Math.PI / 180;
    var a = Math.sin(dLa / 2) * Math.sin(dLa / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLn / 2) * Math.sin(dLn / 2);
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function distTxt(d) {
    d = Number(d);
    if (!isFinite(d) || d > 9000) return '';
    return d < 1 ? Math.max(10, Math.round(d * 1000 / 10) * 10) + 'm' : d.toFixed(1) + 'km';
  }
  function lsGet(k, d) { try { var v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsJson(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; }
  }
  /* 좌표를 1~2km 흔들어 가린다(같은 입력은 같은 결과 — 새로고침에 지도가 춤추지 않게) */
  function maskSeed(s, salt) {
    var h = 2166136261, str = String(s) + ':' + String(salt || '');
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return h;
  }
  function maskLL(lat, lng, key, minKm, maxKm) {
    var h = maskSeed(key, 'm');
    var a = (h % 360) * Math.PI / 180;
    var r = (minKm == null ? 1 : minKm) + ((h >>> 9) % 1000) / 1000 * ((maxKm == null ? 2 : maxKm) - (minKm == null ? 1 : minKm));
    var dLat = (r / 111) * Math.cos(a), dLng = (r / (111 * Math.cos(lat * Math.PI / 180) || 1)) * Math.sin(a);
    return { lat: +(lat + dLat).toFixed(4), lng: +(lng + dLng).toFixed(4) };
  }

  var SVG = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4.5 7.5 12 15 19.5"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.6"/><path d="M3.6 12h16.8M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6S14.4 18.2 12 20.6c-2.4-2.4-3.6-5.3-3.6-8.6S9.6 5.8 12 3.4Z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14"/></svg>',
    big: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    cctv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.3 9.1 15.1 5.3l1.8 5.6L6.1 14.7z"/><path d="M7.6 14.2 6.4 18M3.2 18h7.2M17.4 12.2c1.6.5 2.6 1.5 2.6 1.5"/></svg>',
    cam: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.4 8.6h3.1l1.4-2h7.2l1.4 2h3.1v10H3.4z"/><circle cx="12" cy="13.2" r="3.1"/></svg>',
    grid: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.6" y="3.6" width="7" height="7" rx="1.6"/><rect x="13.4" y="3.6" width="7" height="7" rx="1.6"/><rect x="3.6" y="13.4" width="7" height="7" rx="1.6"/><rect x="13.4" y="13.4" width="7" height="7" rx="1.6"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.4 4.6 3.6 6.8v12.6l5.8-2.2 5.2 2.2 5.8-2.2V4.6l-5.8 2.2z"/><path d="M9.4 4.6v12.6M14.6 6.8v12.6"/></svg>',
    pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s6.4-6 6.4-11A6.4 6.4 0 0 0 5.6 10c0 5 6.4 11 6.4 11Z"/><circle cx="12" cy="10" r="2.3"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.2 3.7h3l1.5 3.6-2 1.4a11.6 11.6 0 0 0 5.6 5.6l1.4-2 3.6 1.5v3c0 1-.8 1.9-1.9 1.8C10.4 18 6.1 13.7 4.4 5.6c-.1-1 .8-1.9 1.8-1.9Z"/></svg>',
    sms: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 14.4a2.2 2.2 0 0 1-2.2 2.2H8.6L4.6 20V7.2A2.2 2.2 0 0 1 6.8 5h11a2.2 2.2 0 0 1 2.2 2.2z"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.2 20 6v6.2c0 4.4-3.3 8-8 9.6-4.7-1.6-8-5.2-8-9.6V6z"/><path d="M9 12.2l2.2 2.2L15.4 10"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.8 16.4V7.2h10.4v9.2M13.2 10.4h4l3 3v3h-7"/><circle cx="6.6" cy="17.6" r="1.6"/><circle cx="16.6" cy="17.6" r="1.6"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.6 21 19.4H3z"/><path d="M12 9.2v4.2M12 16.4v.1"/></svg>'
  };

  /* ══ 1. 5개 언어 — 관제판·스위치 글씨 ═════════════════════════════════════ */
  var LANGS = [
    { c: 'ko', label: '한국어', sub: 'Korea', short: 'KOR', tts: 'ko-KR' },
    { c: 'en', label: 'English', sub: 'English', short: 'ENG', tts: 'en-US' },
    { c: 'zh', label: '中文', sub: '中文 (中国語)', short: '中文', tts: 'zh-CN' },
    { c: 'ja', label: '日本語', sub: '日本語', short: '日本語', tts: 'ja-JP' },
    { c: 'vi', label: 'Tiếng Việt', sub: 'Vietnamese', short: 'VI', tts: 'vi-VN' }
  ];
  var LANG = 'ko';
  (function () {
    var s = String(lsGet(LANG_KEY, 'ko') || 'ko');
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].c === s) LANG = s;
  })();
  function langMeta(c) {
    for (var i = 0; i < LANGS.length; i++) if (LANGS[i].c === (c || LANG)) return LANGS[i];
    return LANGS[1];
  }
  /* 기타 국적(영·중·일·베가 아닌 나라)은 English 로 받는다 — 사장님 확정 */
  var LANG_ALIAS = { us: 'en', uk: 'en', au: 'en', ca: 'en', ph: 'en', in: 'en', sg: 'en', id: 'en', th: 'en', my: 'en', mn: 'en', ru: 'en', fr: 'en', de: 'en', cn: 'zh', tw: 'zh', hk: 'zh', jp: 'ja', vn: 'vi', kr: 'ko' };

  /* 관제판 글씨 — [ko, en, zh, ja, vi] */
  var T = {
    title: ['공개 라이브 전국관제', 'Live Nationwide Dispatch', '公开实况全国调度', '公開ライブ全国管制', 'Điều hành toàn quốc trực tiếp'],
    sub: ['전국 렉카 관제 · 가림 표시', 'Tow dispatch · data masked', '拖车调度 · 已隐藏信息', 'レッカー管制 · 個人情報は非表示', 'Điều xe · ẩn thông tin'],
    subAdm: ['관리자 — 실명·번호판·연락처·실좌표 (인증 후)', 'Admin · names, plates, GPS (after sign-in)', '管理员 · 实名·车牌·坐标（认证后）', '管理者 · 実名·ナンバー·実座標（認証後）', 'Quản trị · tên, biển số, GPS (sau khi xác thực)'],
    subDrv: ['기사 모드 — 위치 송출 · 수락 · 도착 안내', 'Driver mode · share location, accept, arrive', '司机模式 · 共享位置·接单·到达通知', 'ドライバーモード · 位置送信·受諾·到着案内', 'Chế độ tài xế · chia sẻ vị trí, nhận, đến'],
    rGuest: ['고객', 'Customer', '客户', 'お客様', 'Khách'],
    rDrv: ['기사', 'Driver', '司机', 'ドライバー', 'Tài xế'],
    rAdm: ['관리자', 'Admin', '管理员', '管理者', 'Quản trị'],
    cNation: ['전국', 'Nationwide', '全国', '全国', 'Toàn quốc'],
    cNear: ['내 주변', 'Near me', '我的周边', '現在地周辺', 'Quanh tôi'],
    cCctv: ['고속도로 CCTV', 'Highway CCTV', '高速 CCTV', '高速道路 CCTV', 'CCTV cao tốc'],
    cCam: ['만능 카메라', 'All-purpose camera', '万能相机', '万能カメラ', 'Camera đa năng'],
    cQuad: ['4종 한방', '4-in-1 preset', '四合一', '4種まとめて', 'Bộ 4 trong 1'],
    cNationS: ['전국', 'Nation', '全国', '全国', 'Toàn quốc'],
    cNearS: ['내 주변', 'Near', '周边', '周辺', 'Gần tôi'],
    cCctvS: ['CCTV', 'CCTV', 'CCTV', 'CCTV', 'CCTV'],
    cCamS: ['카메라', 'Camera', '相机', 'カメラ', 'Camera'],
    cQuadS: ['4종', '4-in-1', '四合一', '4種', '4 trong 1'],
    lgIdle: ['출동대기', 'Available', '待命中', '待機中', 'Sẵn sàng'],
    lgBusy: ['출동중', 'On dispatch', '出勤中', '出動中', 'Đang điều'],
    lgMove: ['이동중', 'En route', '移动中', '移動中', 'Đang di chuyển'],
    lgHeavy: ['대형·윙바디', 'Heavy / wing', '大型·厢式', '大型·ウイング', 'Xe lớn / thùng'],
    lgCrane: ['크레인', 'Crane', '起重机', 'クレーン', 'Cần cẩu'],
    lgWarn: ['도로 돌발', 'Road incident', '道路突发', '道路突発', 'Sự cố đường'],
    stLive: ['실시간 송출', 'live now', '实时共享', 'ライブ送信中', 'đang trực tiếp'],
    stNet: ['관제망 거점', 'network hubs', '调度网点', '管制定点', 'điểm mạng'],
    stWarn: ['도로 돌발', 'road alerts', '道路突发', '道路突発', 'sự cố'],
    btnGo: ['바로 출동 부르기', 'Call a tow now', '立即叫拖车', 'すぐ出動を呼ぶ', 'Gọi xe kéo ngay'],
    btnCctv: ['근처 CCTV', 'Nearby CCTV', '附近 CCTV', '近くの CCTV', 'CCTV gần đây'],
    btnAssign: ['즉시 배차', 'Dispatch now', '立即派车', '即時配車', 'Điều xe ngay'],
    btnTel: ['전화', 'Call', '电话', '電話', 'Gọi'],
    btnSms: ['문자', 'SMS', '短信', 'SMS', 'Tin nhắn'],
    btnClose: ['닫기', 'Close', '关闭', '閉じる', 'Đóng'],
    ccTitle: ['고속도로 CCTV', 'Highway CCTV', '高速 CCTV', '高速道路 CCTV', 'CCTV cao tốc'],
    ccNear: ['이 근처 실시간 도로 영상', 'Live road view near here', '此处附近的实时路况', 'この近くのライブ道路映像', 'Hình đường trực tiếp gần đây'],
    ccLoading: ['가까운 CCTV를 찾고 있어요…', 'Looking for nearby cameras…', '正在查找附近的摄像头…', '近くの CCTV を探しています…', 'Đang tìm camera gần đây…'],
    ccEmpty: ['이 근처 CCTV가 지금 비어 있습니다.', 'No camera available near here right now.', '附近暂无可用摄像头。', 'この近くの CCTV は今ありません。', 'Hiện chưa có camera gần đây.'],
    ccQuota: ['국가교통정보센터 한도(이번 달)를 다 써서 새 영상이 잠시 멈췄습니다. 다음 달 1일에 저절로 풀립니다.', 'The national traffic centre monthly quota is used up, so new streams are paused until the 1st.', '国家交通信息中心本月额度已用完，新视频暂停到下月1日。', '国家交通情報センターの今月分の上限に達したため、新しい映像は翌月1日まで止まります。', 'Đã hết hạn mức tháng của trung tâm giao thông, video mới tạm dừng đến ngày 1.'],
    ccOpenApp: ['앱 CCTV로 크게 보기', 'Open full CCTV screen', '在大屏 CCTV 中查看', 'アプリの CCTV で大きく見る', 'Mở CCTV toàn màn hình'],
    cardMasked: ['가림 표시 — 위치는 1~2km 안에서만', 'Masked — location rounded to 1–2 km', '已遮蔽 — 位置仅显示 1~2 公里范围', 'マスク表示 — 位置は1〜2km単位', 'Đã ẩn — vị trí làm tròn 1–2 km'],
    cardHub: ['관제망 거점 — 실시간 대기 확인은 1599-4984', 'Network hub — call 1599-4984 for live availability', '调度网点 — 实时情况请拨 1599-4984', '管制定点 — 空き状況は 1599-4984 へ', 'Điểm mạng — gọi 1599-4984 để biết xe trống'],
    cardLive: ['실시간 송출 중', 'sharing live', '正在实时共享', 'ライブ送信中', 'đang chia sẻ trực tiếp'],
    cardAddr: ['위치', 'Where', '位置', '場所', 'Vị trí'],
    dTitle: ['기사 모드', 'Driver mode', '司机模式', 'ドライバーモード', 'Chế độ tài xế'],
    dOff: ['위치 송출 꺼짐', 'Location sharing off', '位置共享已关闭', '位置送信オフ', 'Đã tắt chia sẻ vị trí'],
    dOn: ['위치 송출 중 · 20초마다 갱신', 'Sharing location · every 20 s', '位置共享中 · 每20秒更新', '位置送信中 · 20秒ごと', 'Đang chia sẻ · mỗi 20 giây'],
    dAccept: ['출동 수락', 'Accept dispatch', '接单', '出動を受ける', 'Nhận điều'],
    dArrive: ['도착 안내', 'Arrived', '到达通知', '到着連絡', 'Đã đến'],
    dBusy: ['출동 중', 'On dispatch', '出勤中', '出動中', 'Đang điều'],
    dRecall: ['수락 후 3분 동안 안 움직여 자동 회수됐습니다.', 'No movement for 3 minutes after accepting — returned automatically.', '接单后3分钟未移动，已自动回收。', '受諾後3分間動かないため自動で戻りました。', 'Không di chuyển 3 phút sau khi nhận — đã tự thu hồi.'],
    toastNoGeo: ['위치를 확인하지 못했습니다. 위치 권한을 허용해 주세요.', 'Could not get your location. Please allow location.', '无法获取位置，请允许定位。', '位置を取得できません。位置情報を許可してください。', 'Không lấy được vị trí. Hãy cho phép vị trí.'],
    /* v790 (사장님 확정 2026-12-18) — 어떤 화면에서도 관리자 비밀번호 숫자를 노출하지 않는다 */
    toastAdmLock: ['관리자 인증이 필요합니다.', 'Admin authentication is required.', '需要管理员认证。', '管理者認証が必要です。', 'Cần xác thực quản trị.'],
    toastAdmOk: ['관리자 — 전체 정보로 전환했습니다.', 'Admin — full details enabled.', '管理员 — 已显示完整信息。', '管理者 — 全体情報を表示します。', 'Quản trị — đã hiện đầy đủ.'],
    toastQuad: ['4종 한방 — 전국·상세·CCTV·카메라', '4-in-1 — nation, detail, CCTV, camera', '四合一 — 全国·详情·CCTV·相机', '4種まとめて — 全国·詳細·CCTV·カメラ', 'Bộ 4 trong 1 — toàn quốc, chi tiết, CCTV, camera'],
    toastFeed: ['이 폰에서 기사 위치를 켰습니다 — 관제판에 바로 뜹니다.', 'Location sharing on — you appear on the board now.', '已开启位置共享 — 调度盘已显示。', '位置送信オン — 管制盤に表示されます。', 'Đã bật chia sẻ — bạn hiện trên bảng điều hành.'],
    lsTitle: ['언어 · 국적', 'Language', '语言 · 国籍', '言語・国籍', 'Ngôn ngữ'],
    lsSub: ['고른 나라 글씨로 메뉴·버튼·안내가 바뀌고, 레키도 그 나라 말로 답합니다.', 'Menus, buttons and guidance switch to that language, and Rekki answers in it.', '菜单、按钮和提示会切换为该语言，Reki 也用该语言回答。', 'メニュー・ボタン・案内がその言語に変わり、レキもその言語で答えます。', 'Menu, nút và hướng dẫn đổi sang ngôn ngữ đó, Reki cũng trả lời bằng ngôn ngữ đó.'],
    lsMore: ['그 밖의 국적(미국·영국·호주·필리핀·인도네시아·태국 등)은 English로 바로 쓰실 수 있습니다.', 'Other nationalities (US, UK, Australia, Philippines, Indonesia, Thailand…) use English.', '其他国家（美国、英国、澳大利亚、菲律宾、印尼、泰国等）可直接使用英语。', 'その他の国（米国・英国・豪州・フィリピン・インドネシア・タイなど）は英語で使えます。', 'Các quốc tịch khác (Mỹ, Anh, Úc, Philippines, Indonesia, Thái Lan…) dùng tiếng Anh.'],
    lsTr: ['통역 열기 (말·글·사진)', 'Open interpreter (voice, text, photo)', '打开翻译（语音·文字·照片）', '通訳を開く（音声·文字·写真）', 'Mở phiên dịch (nói, chữ, ảnh)'],
    gTitle: ['6대 세트 — 이 나라 말로 바로 쓰기', '6 core screens — use them in your language', '六大功能 — 用您的语言直接使用', '6大セット — あなたの言語ですぐ使えます', '6 bộ chính — dùng ngay bằng ngôn ngữ của bạn'],
    gSub: ['관제 · 만능카메라 · 내비 · 표준요금 · 동의서 · 긴급신고 — 위 🌐 스위치로 고른 언어로 열립니다.', 'Dispatch · camera · navigation · standard fare · consent form · emergency call — opened in the language you picked with the 🌐 switch.', '调度 · 万能相机 · 导航 · 标准费用 · 同意书 · 紧急报警 — 以 🌐 所选语言打开。', '管制・万能カメラ・ナビ・標準料金・同意書・緊急通報 — 🌐 で選んだ言語で開きます。', 'Điều hành · camera · dẫn đường · giá chuẩn · giấy đồng ý · báo khẩn — mở theo ngôn ngữ đã chọn ở 🌐.'],
    gDispatch: ['전국 관제', 'Live dispatch', '全国调度', '全国管制', 'Điều hành'],
    gCam: ['만능 카메라', 'All-purpose camera', '万能相机', '万能カメラ', 'Camera đa năng'],
    gNavi: ['내비', 'Navigation', '导航', 'ナビ', 'Dẫn đường'],
    gFee: ['표준요금', 'Standard fare', '标准费用', '標準料金', 'Giá chuẩn'],
    gConsent: ['구난동의서', 'Consent form', '救援同意书', '救難同意書', 'Giấy đồng ý'],
    gSos: ['긴급신고', 'Emergency call', '紧急报警', '緊急通報', 'Báo khẩn'],
    gOpen: ['바로 열기 ›', 'Open ›', '立即打开 ›', 'すぐ開く ›', 'Mở ›']
  };
  function t(key, lang) {
    var row = T[key];
    if (!row) return key;
    var i = 0, c = lang || LANG;
    if (c === 'en') i = 1; else if (c === 'zh') i = 2; else if (c === 'ja') i = 3; else if (c === 'vi') i = 4;
    return row[i] || row[0];
  }

  /* ══ 2. 앱 화면 글씨 사전(메뉴명·버튼·안내 자막) ═══════════════════════════
     한국어 글씨를 그대로 키로 쓴다. 5개 언어 중 고른 언어로 바꾼다.
     (전체 문장이 사전에 있을 때만 바꾼다 — 문장이 깨지지 않는다.) */
  var DICT = {
    /* 대문·메뉴 */
    '전화': ['Phone', '电话', '電話', 'Điện thoại'],
    '문자': ['SMS', '短信', 'SMS', 'Tin nhắn'],
    '전화·비상콜': ['Phone · SOS', '电话·紧急呼叫', '電話・緊急コール', 'Gọi · Khẩn cấp'],
    '업체검색': ['Shops', '商家搜索', '業者検索', 'Tìm cửa hàng'],
    '업체 검색': ['Shop search', '商家搜索', '業者検索', 'Tìm cửa hàng'],
    '만능문서': ['Documents', '万能文档', '万能書類', 'Tài liệu'],
    '만능 문서': ['All-purpose documents', '万能文档', '万能書類', 'Tài liệu đa năng'],
    '만능 문서·동의서': ['Documents · consent', '文档·同意书', '書類・同意書', 'Tài liệu · đồng ý'],
    '세금계산': ['Tax invoice', '税务发票', '税金計算書', 'Hóa đơn thuế'],
    '세금계산서': ['Tax invoice', '税务发票', '税金計算書', 'Hóa đơn thuế'],
    '명함': ['Business card', '名片', '名刺', 'Danh thiếp'],
    '명함 저장': ['Save business card', '保存名片', '名刺を保存', 'Lưu danh thiếp'],
    '유튜브': ['YouTube', 'YouTube', 'YouTube', 'YouTube'],
    '유튜브·네이버 검색': ['YouTube · Naver search', 'YouTube·Naver 搜索', 'YouTube・NAVER 検索', 'YouTube · tìm Naver'],
    '생활기상': ['Weather & life', '生活气象', '生活気象', 'Thời tiết'],
    '생활·기상 정보': ['Weather & life info', '生活·气象信息', '生活・気象情報', 'Thời tiết & đời sống'],
    '이용안내': ['Guide', '使用指南', '利用案内', 'Hướng dẫn'],
    '이용안내·FAQ': ['Guide · FAQ', '指南·FAQ', '案内・FAQ', 'Hướng dẫn · FAQ'],
    '관리자': ['Admin', '管理员', '管理者', 'Quản trị'],
    '공개관제': ['Live dispatch', '公开调度', '公開管制', 'Điều hành công khai'],
    '공개 라이브 전국관제': ['Live nationwide dispatch', '公开实况全国调度', '公開ライブ全国管制', 'Điều hành toàn quốc trực tiếp'],
    '전국 관제 상황실': ['Nationwide dispatch room', '全国调度室', '全国管制室', 'Phòng điều hành toàn quốc'],
    '물류관제': ['Fleet control', '物流调度', '物流管制', 'Điều hành đội xe'],
    '물류 관제': ['Fleet control', '物流调度', '物流管制', 'Điều hành đội xe'],
    '가족모임': ['Family & groups', '家庭·群组', '家族・グループ', 'Gia đình · nhóm'],
    '가족·모임방': ['Family · group room', '家庭·群组房', '家族・グループ', 'Phòng gia đình · nhóm'],
    '위치': ['Location', '位置', '位置', 'Vị trí'],
    '실시간 위치': ['Live location', '实时位置', 'リアルタイム位置', 'Vị trí trực tiếp'],
    '문서': ['Docs', '文档', '書類', 'Tài liệu'],
    '숏폼': ['Shorts', '短视频', 'ショート', 'Video ngắn'],
    '메신저': ['Messenger', '消息', 'メッセンジャー', 'Tin nhắn'],
    '레키 메신저': ['Rekki messenger', 'Reki 消息', 'レキメッセンジャー', 'Tin nhắn Reki'],
    '노래방': ['Karaoke', '卡拉OK', 'カラオケ', 'Karaoke'],
    '레키 노래방': ['Rekki karaoke', 'Reki 卡拉OK', 'レキカラオケ', 'Karaoke Reki'],
    '생활편의': ['Life tools', '生活便利', '生活便利', 'Tiện ích'],
    '레키 TV': ['Rekki TV', 'Reki TV', 'レキ TV', 'Reki TV'],
    '손안의 TV': ['Handheld TV', '掌上电视', '手のひらTV', 'TV trong tay'],
    '내비': ['Navigation', '导航', 'ナビ', 'Dẫn đường'],
    '길찾기 내비': ['Navigation', '导航', 'ナビ', 'Dẫn đường'],
    '대표번호 전화': ['Call main number', '拨打代表号', '代表番号に電話', 'Gọi số chính'],
    '대표번호 문자': ['Text main number', '给代表号发短信', '代表番号にSMS', 'Nhắn số chính'],
    '문자문의': ['Text us', '短信咨询', 'SMS 問合せ', 'Nhắn tin'],
    '홈페이지': ['Website', '网站', 'ホームページ', 'Trang web'],
    '블로그': ['Blog', '博客', 'ブログ', 'Blog'],
    '주차장': ['Parking', '停车场', '駐車場', 'Bãi đỗ'],
    '공영·무료 주차장': ['Public · free parking', '公共·免费停车', '公営・無料駐車場', 'Đỗ xe công · miễn phí'],
    '주유·충전소': ['Fuel · charging', '加油·充电', '給油・充電', 'Xăng · sạc'],
    '최저가 주유·충전소': ['Cheapest fuel · charging', '最低价加油·充电', '最安値の給油・充電', 'Xăng · sạc rẻ nhất'],

    /* 공통 버튼 */
    '닫기': ['Close', '关闭', '閉じる', 'Đóng'],
    '취소': ['Cancel', '取消', 'キャンセル', 'Hủy'],
    '저장': ['Save', '保存', '保存', 'Lưu'],
    '확인': ['OK', '确认', 'OK', 'OK'],
    '뒤로': ['Back', '返回', '戻る', 'Quay lại'],
    '다음': ['Next', '下一步', '次へ', 'Tiếp'],
    '이전': ['Previous', '上一步', '前へ', 'Trước'],
    '검색': ['Search', '搜索', '検索', 'Tìm'],
    '전송': ['Send', '发送', '送信', 'Gửi'],
    '복사': ['Copy', '复制', 'コピー', 'Sao chép'],
    '공유': ['Share', '分享', '共有', 'Chia sẻ'],
    '저장하기': ['Save', '保存', '保存', 'Lưu'],
    '다운로드': ['Download', '下载', 'ダウンロード', 'Tải về'],
    '인쇄': ['Print', '打印', '印刷', 'In'],
    '전화하기': ['Call', '打电话', '電話する', 'Gọi điện'],
    '문자 보내기': ['Send SMS', '发送短信', 'SMS 送信', 'Gửi tin nhắn'],
    '바로 실행하기': ['Run now', '立即执行', 'すぐ実行', 'Chạy ngay'],
    '설명서': ['Guide', '说明书', '説明書', 'Hướng dẫn'],
    '개선 피드백': ['Feedback', '改进反馈', '改善フィードバック', 'Góp ý'],

    /* 만능 카메라 */
    '만능 카메라': ['All-purpose camera', '万能相机', '万能カメラ', 'Camera đa năng'],
    '사고판독': ['Accident scan', '事故判读', '事故判読', 'Đọc tai nạn'],
    '부품·고장코드': ['Parts · fault codes', '零件·故障码', '部品・故障コード', 'Phụ tùng · mã lỗi'],
    '사업자등록증': ['Business licence', '营业执照', '事業者登録証', 'Giấy phép KD'],
    '생활만능': ['Everyday scan', '生活万能', '生活万能', 'Quét đời sống'],
    '타임스탬프': ['Timestamp', '时间戳', 'タイムスタンプ', 'Dấu thời gian'],
    '촬영': ['Capture', '拍摄', '撮影', 'Chụp'],
    '동영상': ['Video', '视频', '動画', 'Video'],
    '사진': ['Photo', '照片', '写真', 'Ảnh'],
    '갤러리': ['Gallery', '相册', 'ギャラリー', 'Thư viện'],
    '전후면 전환': ['Flip camera', '切换前后', '前後切替', 'Đổi camera'],
    '플래시': ['Flash', '闪光灯', 'フラッシュ', 'Đèn flash'],
    '타임마크': ['Time mark', '时间标记', 'タイムマーク', 'Dấu giờ'],
    '녹화 시작': ['Start recording', '开始录制', '録画開始', 'Bắt đầu ghi'],
    '판독': ['Read', '判读', '判読', 'Đọc'],
    '분석': ['Analyse', '分析', '分析', 'Phân tích'],

    /* 내비 */
    '출발': ['Start', '出发', '出発', 'Xuất phát'],
    '도착': ['Arrive', '到达', '到着', 'Đến'],
    '목적지': ['Destination', '目的地', '目的地', 'Điểm đến'],
    '현위치': ['My location', '当前位置', '現在地', 'Vị trí hiện tại'],
    '거리': ['Distance', '距离', '距離', 'Khoảng cách'],
    '예상 시간': ['ETA', '预计时间', '所要時間', 'Thời gian dự kiến'],
    '티맵': ['Tmap', 'Tmap', 'Tmap', 'Tmap'],
    '카카오내비': ['Kakao Navi', 'Kakao 导航', 'Kakao ナビ', 'Kakao Navi'],
    '네이버 지도': ['Naver Map', 'Naver 地图', 'Naver 地図', 'Naver Map'],
    '길안내': ['Directions', '路线指引', 'ルート案内', 'Chỉ đường'],

    /* 표준요금 */
    '표준요금계산서': ['Standard fare sheet', '标准费用计算书', '標準料金計算書', 'Bảng giá chuẩn'],
    '표준요금': ['Standard fare', '标准费用', '標準料金', 'Giá chuẩn'],
    '차종': ['Vehicle type', '车型', '車種', 'Loại xe'],
    '톤수': ['Tonnage', '吨位', 'トン数', 'Tấn'],
    '요금': ['Fare', '费用', '料金', 'Giá'],
    '할증': ['Surcharge', '加价', '割増', 'Phụ phí'],
    '야간': ['Night', '夜间', '夜間', 'Ban đêm'],
    '주간': ['Day', '白天', '昼間', 'Ban ngày'],
    '비고': ['Notes', '备注', '備考', 'Ghi chú'],
    '합계': ['Total', '合计', '合計', 'Tổng'],
    '공급가': ['Subtotal', '供货价', '供給価額', 'Tiền hàng'],
    '부가세': ['VAT', '增值税', '付加税', 'VAT'],
    '청구서': ['Invoice', '账单', '請求書', 'Hóa đơn'],
    '견적서': ['Quotation', '报价单', '見積書', 'Báo giá'],

    /* 구난동의서 */
    '구난동의서': ['Rescue consent form', '救援同意书', '救難同意書', 'Giấy đồng ý cứu hộ'],
    '구난 동의서': ['Rescue consent form', '救援同意书', '救難同意書', 'Giấy đồng ý cứu hộ'],
    '차주': ['Owner', '车主', '車の所有者', 'Chủ xe'],
    '사고차량': ['Accident vehicle', '事故车辆', '事故車両', 'Xe tai nạn'],
    '구난차량': ['Rescue vehicle', '救援车辆', '救難車両', 'Xe cứu hộ'],
    '특이사항': ['Special notes', '特殊情况', '特記事項', 'Ghi chú đặc biệt'],
    '서명': ['Signature', '签名', '署名', 'Chữ ký'],
    '동의': ['Agree', '同意', '同意', 'Đồng ý'],
    '동의서': ['Consent form', '同意书', '同意書', 'Giấy đồng ý'],

    /* 긴급신고 */
    '긴급출동': ['Emergency dispatch', '紧急出勤', '緊急出動', 'Điều khẩn'],
    '긴급 비상콜': ['Emergency call', '紧急呼叫', '緊急コール', 'Gọi khẩn cấp'],
    '비상콜': ['SOS call', '紧急呼叫', '緊急コール', 'Gọi khẩn'],
    '상황실': ['Control room', '调度室', '管制室', 'Phòng điều hành'],
    '상황실 연결': ['Call control room', '接通调度室', '管制室につなぐ', 'Gọi phòng điều hành'],
    '대표번호': ['Main number', '代表号码', '代表番号', 'Số chính'],
    '출동 접수': ['Dispatch request', '出勤受理', '出動受付', 'Tiếp nhận điều xe'],
    '렉카': ['Tow truck', '拖车', 'レッカー', 'Xe kéo'],
    '견인': ['Towing', '拖车', '牽引', 'Kéo xe'],
    '구난': ['Rescue', '救援', '救難', 'Cứu hộ'],
    '사고': ['Accident', '事故', '事故', 'Tai nạn'],
    '고장': ['Breakdown', '故障', '故障', 'Hỏng xe'],
    '배터리': ['Battery', '电池', 'バッテリー', 'Ắc quy'],
    '타이어': ['Tire', '轮胎', 'タイヤ', 'Lốp'],
    '펑크': ['Flat tire', '爆胎', 'パンク', 'Nổ lốp'],
    '방전': ['Dead battery', '没电', 'バッテリー上がり', 'Hết bình'],

    /* 메뉴 64종 — 이름·짧은 이름 (사장님 화면 그대로) */
    '고속도로 CCTV': ['Highway CCTV', '高速 CCTV', '高速道路 CCTV', 'CCTV cao tốc'],
    '표준요금 계산': ['Fare calculator', '标准费用计算', '標準料金計算', 'Tính giá chuẩn'],
    '요금계산': ['Fare', '费用计算', '料金計算', 'Tính giá'],
    '카메라': ['Camera', '相机', 'カメラ', 'Camera'],
    'AI 카메라 판독': ['AI camera scan', 'AI 相机判读', 'AI カメラ判読', 'Camera AI đọc'],
    '레키': ['Rekki', 'Reki', 'レキ', 'Reki'],
    '레키 상담': ['Rekki chat', 'Reki 咨询', 'レキ相談', 'Tư vấn Reki'],
    '내차등록': ['My car', '我的车', '自分の車', 'Xe của tôi'],
    '내 차 등록': ['Register my car', '登记我的车辆', '車を登録', 'Đăng ký xe'],
    '내차정보': ['Car info', '车辆信息', '車の情報', 'Thông tin xe'],
    '내 차 정보': ['My car info', '我的车辆信息', '自分の車の情報', 'Thông tin xe'],
    '업체등록': ['Shop sign-up', '商家注册', '業者登録', 'Đăng ký cửa hàng'],
    '업체·고객 등록': ['Shop · customer registration', '商家·客户注册', '業者・顧客登録', 'Đăng ký cửa hàng · khách'],
    '업체·고객등록': ['Shop · customer registration', '商家·客户注册', '業者・顧客登録', 'Đăng ký cửa hàng · khách'],
    '물류ERS': ['Fleet ERS', '物流 ERS', '物流 ERS', 'ERS đội xe'],
    '법인·물류 ERS': ['Corporate · fleet ERS', '法人·物流 ERS', '法人・物流 ERS', 'ERS doanh nghiệp · đội xe'],
    '가족모임': ['Family', '家庭群组', '家族', 'Gia đình'],
    '가족·모임방': ['Family · group room', '家庭·群组房', '家族・グループ', 'Phòng gia đình · nhóm'],
    '문서': ['Docs', '文档', '書類', 'Tài liệu'],
    '만능 문서·동의서': ['All-purpose documents', '万能文档·同意书', '万能書類・同意書', 'Tài liệu · giấy đồng ý'],
    '세금계산': ['Tax', '税务', '税金', 'Thuế'],
    '명함 저장': ['Save business card', '保存名片', '名刺を保存', 'Lưu danh thiếp'],
    '유튜브·네이버 검색': ['YouTube · Naver search', 'YouTube·Naver 搜索', 'YouTube・NAVER 検索', 'YouTube · tìm Naver'],
    '전화·비상콜': ['Phone · SOS', '电话·紧急呼叫', '電話・緊急コール', 'Gọi · Khẩn cấp'],
    '생활·기상 정보': ['Weather & life info', '生活·气象信息', '生活・気象情報', 'Thời tiết & đời sống'],
    '이용안내·FAQ': ['Guide · FAQ', '指南·FAQ', '案内・FAQ', 'Hướng dẫn · FAQ'],
    '개선·피드백 관리 · 라이드청구': ['Feedback · Ride billing', '改进反馈·Ride 账单', '改善・フィードバック・請求', 'Góp ý · hóa đơn Ride'],
    '레키 숏폼': ['Rekki Shorts', 'Reki 短视频', 'レキショート', 'Reki Shorts'],
    '레키 메신저': ['Rekki Messenger', 'Reki 消息', 'レキメッセンジャー', 'Reki Messenger'],
    '레키 노래방': ['Rekki Karaoke', 'Reki 卡拉OK', 'レキカラオケ', 'Reki Karaoke'],
    '생활편의 통합': ['Life tools', '生活便利', '生活便利', 'Tiện ích đời sống'],
    '네이버': ['Naver', 'Naver', 'NAVER', 'Naver'],
    '네이버 검색': ['Naver search', 'Naver 搜索', 'NAVER 検索', 'Tìm Naver'],
    '유튜브보기': ['YouTube', 'YouTube', 'YouTube', 'YouTube'],
    '유튜브 바로보기': ['Open YouTube', '打开 YouTube', 'YouTube を開く', 'Mở YouTube'],
    '문서함': ['Doc box', '文档箱', '書類箱', 'Hộp tài liệu'],
    '만능 문서함': ['All-purpose doc box', '万能文档箱', '万能書類箱', 'Hộp tài liệu đa năng'],
    '비상콜': ['SOS', '紧急呼叫', '緊急コール', 'Gọi khẩn'],
    '긴급 비상콜': ['Emergency call', '紧急呼叫', '緊急コール', 'Gọi khẩn cấp'],
    '관제상황실': ['Dispatch room', '调度室', '管制室', 'Phòng điều hành'],
    '전국 관제 상황실': ['Nationwide dispatch room', '全国调度室', '全国管制室', 'Phòng điều hành toàn quốc'],
    '광고제휴': ['Ads', '广告合作', '広告提携', 'Quảng cáo'],
    '광고·제휴 안내': ['Ads · partnership', '广告·合作指南', '広告・提携案内', 'Quảng cáo · hợp tác'],
    '라디오': ['Radio', '广播', 'ラジオ', 'Radio'],
    '라디오·음악': ['Radio · music', '广播·音乐', 'ラジオ・音楽', 'Radio · nhạc'],
    '사고증빙': ['Proof', '事故证据', '事故証拠', 'Bằng chứng'],
    '접촉사고 5초 증빙': ['5-second crash proof', '5秒事故取证', '5秒事故証拠', 'Bằng chứng 5 giây'],
    '졸음퀴즈': ['Drowsy quiz', '防困测验', '眠気クイズ', 'Đố chống buồn ngủ'],
    '졸음운전 방지 레키 퀴즈': ['Rekki anti-drowsy quiz', 'Reki 防困测验', 'レキ眠気防止クイズ', 'Đố chống buồn ngủ Reki'],
    '차 가계부': ['Car ledger', '车辆账本', '車家計簿', 'Sổ chi xe'],
    '영수증 내 차 가계부': ['Receipt car ledger', '收据车辆账本', 'レシート車家計簿', 'Sổ chi từ hóa đơn'],
    '응급키트': ['Emergency kit', '应急包', '応急キット', 'Bộ khẩn cấp'],
    '사고·방전 15초 응급키트': ['15-second emergency kit', '15秒应急包', '15秒応急キット', 'Bộ khẩn cấp 15 giây'],
    '견적체크': ['Quote check', '报价核对', '見積チェック', 'Kiểm tra báo giá'],
    '정비 견적서 바가지 체크': ['Check repair quote', '维修报价防宰', '整備見積のぼったくりチェック', 'Kiểm tra giá sửa'],
    '검사일': ['Inspection', '验车日', '検査日', 'Ngày đăng kiểm'],
    '자동차 검사일·리콜·과태료': ['Inspection · recall · fines', '验车·召回·罚款', '検査・リコール・反則金', 'Đăng kiểm · triệu hồi · phạt'],
    '주차메모': ['Parking memo', '停车备忘', '駐車メモ', 'Ghi chú đỗ xe'],
    '지하주차장 기둥 사진 메모': ['Underground pillar memo', '地下车库柱子备忘', '地下駐車場の柱メモ', 'Ghi chú cột hầm xe'],
    '저녁메뉴': ['Dinner', '晚餐', '夕食', 'Bữa tối'],
    '냉장고·영수증 → 저녁 메뉴': ['Fridge → dinner menu', '冰箱→晚餐菜单', '冷蔵庫→夕食メニュー', 'Tủ lạnh → món tối'],
    '약읽기': ['Read medicine', '读药说明', '薬の読み取り', 'Đọc đơn thuốc'],
    '약 봉투·설명서 큰 글씨': ['Medicine leaflet, big text', '药袋·说明书大字', '薬袋・説明書を大きく', 'Đọc to nhãn thuốc'],
    '가정통신문': ['School notice', '家庭通知', '学校便り', 'Thông báo trường'],
    '가정통신문 3초 요약': ['School notice in 3 seconds', '3秒摘要家庭通知', '学校便り3秒要約', 'Tóm tắt thông báo 3 giây'],
    '번역': ['Translate', '翻译', '翻訳', 'Dịch'],
    '메뉴판·표지판 1초 번역': ['Menu · sign translate', '菜单·路牌翻译', 'メニュー・看板翻訳', 'Dịch menu · biển báo'],
    '룰렛': ['Roulette', '转盘', 'ルーレット', 'Vòng quay'],
    '오늘 뭐 먹지 룰렛·밸런스': ['What to eat roulette', '今天吃啥转盘', '今日のごはんルーレット', 'Vòng quay món ăn'],
    '계약체크': ['Contract check', '合同核对', '契約チェック', 'Kiểm tra hợp đồng'],
    '계약서·고지서 3초 체크': ['Contract · bill check', '合同·账单核对', '契約書・請求書チェック', 'Kiểm tra hợp đồng · hóa đơn'],
    '사장홍보': ['Owner promo', '老板宣传', '店主PR', 'Quảng bá chủ shop'],
    '사장님 홍보 문구·마감 장부': ['Promo copy · closing ledger', '宣传文案·结算账本', 'PR文言・締め帳簿', 'Câu quảng bá · sổ cuối ngày'],
    '손안의 TV': ['Handheld TV', '掌上电视', '手のひらTV', 'TV trong tay'],
    '안내영상': ['Guide video', '说明视频', '案内映像', 'Video hướng dẫn'],
    '메뉴 안내 영상': ['Menu guide video', '菜单说明视频', 'メニュー案内映像', 'Video hướng dẫn menu'],
    '렉카연대 홈페이지': ['Rekka Yeondae website', 'Rekka Yeondae 官网', 'レッカー連帯サイト', 'Trang Rekka Yeondae'],
    '렉카연대 블로그': ['Rekka Yeondae blog', 'Rekka Yeondae 博客', 'レッカー連帯ブログ', 'Blog Rekka Yeondae'],
    '길찾기 내비': ['Navigation', '导航', 'ナビ', 'Dẫn đường'],
    '대표번호 전화': ['Call main number', '拨打代表号', '代表番号に電話', 'Gọi số chính'],
    '대표번호 문자': ['Text main number', '给代表号发短信', '代表番号にSMS', 'Nhắn số chính'],
    '문자문의': ['Text us', '短信咨询', 'SMS 問合せ', 'Nhắn tin'],
    '주유·충전소': ['Fuel · charging', '加油·充电', '給油・充電', 'Xăng · sạc'],
    '최저가 주유·충전소': ['Cheapest fuel', '最低价加油', '最安値の給油', 'Xăng rẻ nhất'],
    '주차장': ['Parking', '停车场', '駐車場', 'Bãi đỗ'],
    '공영·무료 주차장': ['Public · free parking', '公共·免费停车', '公営・無料駐車場', 'Đỗ xe công · miễn phí'],
    '소모품·검사일': ['Consumables', '耗材·验车', '消耗品・検査', 'Vật tư · đăng kiểm'],
    '소모품·검사일 D-day': ['Consumables D-day', '耗材·验车 D-day', '消耗品・検査 D-day', 'Vật tư · đăng kiểm D-day'],
    '도로주의보': ['Road alert', '道路预警', '道路注意報', 'Cảnh báo đường'],
    '도로 주의보 — 사고·공사·결빙': ['Road alert — crash, works, ice', '道路预警—事故·施工·结冰', '道路注意報—事故・工事・凍結', 'Cảnh báo — tai nạn, thi công, băng'],
    '운전운세': ['Driving luck', '行车运势', '運転運勢', 'Vận may lái xe'],
    '운전 운세·오늘의 상식': ['Driving luck · tip', '行车运势·今日常识', '運転運勢・豆知識', 'Vận may · mẹo hay'],
    '증거카메라': ['Evidence cam', '证据相机', '証拠カメラ', 'Camera bằng chứng'],
    '사고증거 타임스탬프 카메라': ['Timestamp evidence camera', '时间戳证据相机', 'タイムスタンプ証拠カメラ', 'Camera đóng dấu giờ'],
    '휴게소·쉼터': ['Rest area', '服务区', 'SA・休憩所', 'Trạm nghỉ'],
    '고속도로 휴게소·졸음쉼터': ['Highway rest area', '高速服务区', '高速SA・眠気休憩', 'Trạm nghỉ cao tốc'],
    '보험·연락처': ['Insurance', '保险·联系人', '保険・連絡先', 'Bảo hiểm'],
    '내 보험사·비상연락처 수첩': ['Insurance · emergency contacts', '保险公司·紧急联系人', '保険・緊急連絡先', 'Bảo hiểm · liên hệ khẩn'],
    '세차지수': ['Car wash index', '洗车指数', '洗車指数', 'Chỉ số rửa xe'],
    '오늘 세차해도 될까?': ['Wash the car today?', '今天适合洗车吗？', '今日洗車していい？', 'Hôm nay rửa xe được không?'],
    '내 차 주유·정비 가계부': ['Fuel · service ledger', '加油·保养账本', '給油・整備家計簿', 'Sổ xăng · bảo dưỡng'],

    /* 대문 화면 글씨 */
    '유리 폴더': ['Glass folders', '玻璃文件夹', 'ガラスフォルダ', 'Thư mục kính'],
    '레키 TV': ['Rekki TV', 'Reki TV', 'レキ TV', 'Reki TV'],
    '멀티 모니터': ['Multi monitor', '多屏监视', 'マルチモニター', 'Đa màn hình'],
    '회의': ['Meet', '会议', '会議', 'Họp'],
    '소리': ['Sound', '声音', '音', 'Âm thanh'],
    '확대': ['Zoom', '放大', '拡大', 'Phóng to'],
    '리모컨': ['Remote', '遥控器', 'リモコン', 'Điều khiển'],
    '가득': ['Fill', '充满', 'いっぱい', 'Đầy'],
    '전체화면': ['Full screen', '全屏', '全画面', 'Toàn màn hình'],
    '편집': ['Edit', '编辑', '編集', 'Sửa'],
    '내 바탕': ['My screen', '我的桌面', 'マイ画面', 'Màn hình tôi'],
    '앱 전체': ['All apps', '全部应用', '全アプリ', 'Tất cả app'],
    '새 폴더': ['New folder', '新建文件夹', '新規フォルダ', 'Thư mục mới'],
    '앱 추가': ['Add app', '添加应用', 'アプリ追加', 'Thêm app'],
    '이름 바꾸기': ['Rename', '改名', '名前変更', 'Đổi tên'],
    '편집 끝내기': ['Finish editing', '结束编辑', '編集を終える', 'Xong sửa'],
    '폴더 닫기': ['Close folder', '关闭文件夹', 'フォルダを閉じる', 'Đóng thư mục'],
    '앱 이름·키워드로 찾기': ['Find an app', '按名称搜索应用', 'アプリ名で検索', 'Tìm theo tên app'],
    '개선문의': ['Feedback', '意见反馈', '改善要望', 'Góp ý'],
    '사용방법 · 개선문의': ['How to use · feedback', '使用方法·意见反馈', '使い方・改善要望', 'Cách dùng · góp ý'],
    '레키가 읽어드려요': ['Rekki can read it aloud', 'Reki 为您朗读', 'レキが読み上げます', 'Reki đọc giúp bạn'],

    /* 6대 세트 — 화면 글씨 (표준요금·동의서·내비·카메라·긴급신고) */
    '예상 견인요금 계산기': ['Towing fare estimate', '预计拖车费计算器', '牽引料金の見積計算', 'Tính giá kéo xe'],
    '음성으로 전체 작성': ['Fill all by voice', '语音填写全部', '音声で全部入力', 'Điền tất cả bằng giọng'],
    '말로 한 번에 채우기': ['Voice fill', '语音填写', '音声入力', 'Điền giọng nói'],
    '이 내용으로 계산서 채우기': ['Fill the fare sheet', '用此内容填计算书', 'この内容で計算書を埋める', 'Điền vào bảng giá'],
    '견인거리 산정 (출발지 → 도착지)': ['Towing distance', '拖车距离', '牽引距離', 'Quãng đường kéo'],
    '도로 거리': ['Road distance', '道路距离', '道路距離', 'Khoảng cách đường'],
    '거리 계산': ['Calc distance', '计算距离', '距離計算', 'Tính khoảng cách'],
    '편도 견인 거리(km)': ['One-way distance (km)', '单程拖车距离(km)', '片道牽引距離(km)', 'Quãng đường một chiều (km)'],
    '경유지': ['Via', '途经', '経由地', 'Điểm qua'],
    '출발지': ['Origin', '出发地', '出発地', 'Điểm đi'],
    '+ 경유지 추가 (최대 4곳)': ['+ Add via (max 4)', '+ 添加途经(最多4)', '+ 経由地を追加(最大4)', '+ Thêm điểm qua (tối đa 4)'],
    '도착지': ['Destination', '目的地', '到着地', 'Điểm đến'],
    '계산 조건 입력': ['Conditions', '计算条件', '計算条件', 'Điều kiện tính'],
    '견인·구난 일자 (기본 오늘)': ['Tow date (today)', '拖车日期(今天)', '牽引日(今日)', 'Ngày kéo (hôm nay)'],
    '견인·구난 시각 (선택)': ['Tow time (optional)', '拖车时间(可选)', '牽引時刻(任意)', 'Giờ kéo (tùy chọn)'],
    '차종 (피견인차 · 선택)': ['Vehicle (optional)', '车型(可选)', '車種(任意)', 'Loại xe (tùy chọn)'],
    '빠른 선택 · 차종·구간·적재·할증': ['Quick pick', '快速选择', 'クイック選択', 'Chọn nhanh'],
    '차종·구간·적재·할증 빠르게': ['Quick pick', '快速选择', 'クイック選択', 'Chọn nhanh'],
    '비우기': ['Clear', '清空', 'クリア', 'Xóa'],
    '국산승용·RV': ['Domestic car · RV', '国产轿车·RV', '国産乗用・RV', 'Xe nội · RV'],
    '수입승용': ['Imported car', '进口轿车', '輸入乗用', 'Xe nhập'],
    '국산화물·버스': ['Domestic truck · bus', '国产货车·巴士', '国産貨物・バス', 'Xe tải nội · buýt'],
    '수입화물': ['Imported truck', '进口货车', '輸入貨物', 'Xe tải nhập'],
    '특장·중장비': ['Special · heavy', '特装·重装备', '特装・重機', 'Xe đặc biệt · hạng nặng'],
    '승용차': ['Sedan', '轿车', '乗用車', 'Xe con'],
    '승합차': ['Van', '客车', 'ワゴン', 'Xe khách'],
    '경차': ['Light car', '小型车', '軽自動車', 'Xe cỡ nhỏ'],

    '안내 · 법정 서식(별지 제15호서식)': ['Notice · statutory form', '说明·法定格式', '案内・法定様式', 'Thông báo · mẫu luật định'],
    '법정 서식 [별지 제15호서식] 구난동의서': ['Statutory rescue consent', '法定救援同意书', '法定救難同意書', 'Giấy đồng ý cứu hộ'],
    '이 폰 안에서만': ['Only on this phone', '仅限本机', 'この端末のみ', 'Chỉ trên máy này'],
    '이 내용으로 구난동의서 채우기': ['Fill the consent form', '填入救援同意书', '救難同意書に反映', 'Điền giấy đồng ý'],
    '표준요금계산서 내역 그대로 이어받기': ['Bring in the fare sheet', '沿用标准费用计算书', '標準料金計算書を引き継ぐ', 'Lấy từ bảng giá chuẩn'],
    '계산서로': ['From fare sheet', '用计算书', '計算書から', 'Từ bảng giá'],
    '사업자등록증 찍어 채우기': ['Fill by licence photo', '拍营业执照填入', '事業者証を撮って入力', 'Chụp giấy phép để điền'],
    '자동차등록증 찍어 채우기': ['Fill by car papers', '拍车辆登记证填入', '車検証を撮って入力', 'Chụp giấy xe để điền'],
    '구난 정보 입력': ['Rescue details', '救援信息', '救難情報', 'Thông tin cứu hộ'],
    '사고 차량 번호': ['Accident vehicle no.', '事故车牌号', '事故車番号', 'Biển số xe tai nạn'],
    '차주(운전자) 성명': ['Owner name', '车主姓名', '車の所有者名', 'Tên chủ xe'],
    '사고 장소 (현재 위치 | 견인지 자동)': ['Accident location', '事故地点', '事故場所', 'Vị trí tai nạn'],
    '현재 위치 넣기': ['Use my location', '填入当前位置', '現在地を入れる', 'Dùng vị trí hiện tại'],
    '기상 상태 다시 확인': ['Refresh weather', '重新查天气', '天気を再確認', 'Kiểm tra lại thời tiết'],
    '구난 일자 (기본 오늘)': ['Rescue date', '救援日期', '救難日', 'Ngày cứu hộ'],
    '구난 시각 (기본 지금)': ['Rescue time', '救援时间', '救難時刻', 'Giờ cứu hộ'],
    '기상 상태 (현재 위치 자동)': ['Weather (auto)', '天气(自动)', '天気(自動)', 'Thời tiết (tự động)'],
    '구난형 차량 번호 (기사님 차량)': ['Tow truck no.', '救援车牌号', '救難車番号', 'Biển số xe cứu hộ'],
    '구난 업체 정보': ['Rescue company', '救援公司信息', '救難業者情報', 'Thông tin đơn vị cứu hộ'],
    '미입력': ['Not entered', '未填写', '未入力', 'Chưa nhập'],
    '계산서 사업자 정보 자동': ['From fare sheet', '自动用计算书信息', '計算書から自動', 'Tự lấy từ bảng giá'],
    '업체 정보 입력 | 수정': ['Edit company', '填写/修改公司信息', '業者情報を入力・修正', 'Sửa thông tin đơn vị'],
    '상호': ['Name', '商号', '商号', 'Tên đơn vị'],
    '대표자': ['CEO', '代表人', '代表者', 'Người đại diện'],
    '사업자등록번호': ['Business no.', '营业执照号', '事業者番号', 'Mã số kinh doanh'],
    '담당자': ['Manager', '负责人', '担当者', 'Người phụ trách'],
    '업태': ['Industry', '行业', '業態', 'Ngành'],
    '종목': ['Items', '项目', '業種', 'Lĩnh vực'],
    '사업장 소재지': ['Address', '营业地址', '所在地', 'Địa chỉ'],
    '← 닫기': ['← Close', '← 关闭', '← 閉じる', '← Đóng'],
    '저장 (내 폰에만)': ['Save (this phone)', '保存(仅本机)', '保存(この端末のみ)', 'Lưu (máy này)'],
    '구난 요금 내역': ['Rescue fare', '救援费用明细', '救難料金内訳', 'Chi tiết giá cứu hộ'],
    '총액(원)': ['Total (KRW)', '总额(韩元)', '合計(ウォン)', 'Tổng (KRW)'],
    '특이사항 · 현장 동의 기록': ['Notes · on-site consent', '特殊事项·现场同意记录', '特記事項・現場同意', 'Ghi chú · đồng ý tại chỗ'],
    '없음': ['None', '无', 'なし', 'Không'],
    '특이사항 / 현장 동의 기록': ['Notes / on-site consent', '特殊事项/现场同意', '特記事項/現場同意', 'Ghi chú / đồng ý'],
    '구난 동의 문구 (차주에게 안내)': ['Consent wording', '同意语句(告知车主)', '同意文(車の所有者へ)', 'Lời đồng ý (cho chủ xe)'],
    '펼쳐서 안내': ['Show', '展开显示', '開いて案内', 'Mở ra'],
    '차주(운전자) 서명하기': ['Owner signature', '车主签名', '所有者の署名', 'Chủ xe ký'],
    '지우기': ['Clear', '清除', '消す', 'Xóa'],
    '현장 동의 녹음': ['On-site consent recording', '现场同意录音', '現場同意の録音', 'Ghi âm đồng ý'],
    '현장 동의 녹음 시작': ['Start recording consent', '开始录音', '録音を開始', 'Bắt đầu ghi âm'],
    '녹음 파일 저장': ['Save recording', '保存录音', '録音を保存', 'Lưu ghi âm'],
    '녹음 공유': ['Share recording', '分享录音', '録音を共有', 'Chia sẻ ghi âm'],
    '말한 내용 받아쓰기': ['Transcribe', '转写', '文字起こし', 'Chuyển thành chữ'],
    '구난동의서 이미지 보기 / 저장 / 공유': ['View / save / share', '查看/保存/分享同意书', '画像を見る・保存・共有', 'Xem / lưu / chia sẻ'],

    '내비게이션 실행': ['Navigation', '导航', 'ナビ起動', 'Dẫn đường'],
    '주소를 확인하고 있어요…': ['Checking the address…', '正在确认地址…', '住所を確認中…', 'Đang kiểm tra địa chỉ…'],
    '티맵(TMAP)으로 바로 안내': ['Open Tmap', '用 Tmap 导航', 'Tmap で案内', 'Mở Tmap'],
    '카카오맵 길안내': ['Kakao Map', 'Kakao 地图', 'Kakao マップ', 'Kakao Map'],
    '네이버지도': ['Naver Map', 'Naver 地图', 'NAVER 地図', 'Naver Map'],
    '자동차 길찾기': ['Driving directions', '驾车路线', '車のルート', 'Chỉ đường xe'],
    '구글지도': ['Google Maps', 'Google 地图', 'Google マップ', 'Google Maps'],
    '외국인 · 예비용': ['For foreigners · spare', '外国人·备用', '外国人・予備', 'Cho người nước ngoài'],
    '안 열렸나요?': ['Not opened?', '没打开吗？', '開かない？', 'Không mở?'],
    '다음 내비로 연결': ['Try the next app', '换下一个导航', '次のナビへ', 'Thử app tiếp theo'],

    '현장 카메라': ['Field camera', '现场相机', '現場カメラ', 'Camera hiện trường'],
    '타임마크 ON': ['Time mark ON', '时间标记 开', 'タイムマーク ON', 'Dấu giờ BẬT'],
    '타임마크 OFF': ['Time mark OFF', '时间标记 关', 'タイムマーク OFF', 'Dấu giờ TẮT'],
    '플래시 ON': ['Flash ON', '闪光灯 开', 'フラッシュ ON', 'Flash BẬT'],
    '플래시 OFF': ['Flash OFF', '闪光灯 关', 'フラッシュ OFF', 'Flash TẮT'],
    '자동(만능)': ['Auto (all-round)', '自动(万能)', '自動(万能)', 'Tự động (đa năng)'],
    '사고·차량': ['Crash · vehicle', '事故·车辆', '事故・車両', 'Tai nạn · xe'],
    '간판·사물': ['Sign · object', '招牌·物体', '看板・物', 'Biển hiệu · vật'],
    '문서·등록증': ['Document · licence', '文件·证件', '書類・登録証', 'Giấy tờ · đăng ký'],
    '말로': ['By voice', '语音', '音声で', 'Bằng giọng'],
    '자동촬영 ON': ['Auto capture ON', '自动拍摄 开', '自動撮影 ON', 'Tự chụp BẬT'],
    '자동 초점 · 흐리면 화면 터치': ['Autofocus · tap if blurry', '自动对焦·模糊时点屏幕', 'オートフォーカス・ぼけたら画面タップ', 'Tự lấy nét · chạm nếu mờ'],
    '사진 찍기': ['Take a photo', '拍照', '写真を撮る', 'Chụp ảnh'],
    '기기 카메라로 찍기': ['Use device camera', '用本机相机拍', '端末カメラで撮る', 'Dùng camera máy'],
    '갤러리에서 사진 고르기': ['Choose from gallery', '从相册选照片', 'ギャラリーから選ぶ', 'Chọn từ thư viện'],
    '예약 녹화': ['Scheduled recording', '定时录像', '予約録画', 'Hẹn giờ ghi'],
    '남은 시간': ['Time left', '剩余时间', '残り時間', 'Thời gian còn'],
    '예약 취소·지금 저장': ['Cancel · save now', '取消·立即保存', '取消・今すぐ保存', 'Hủy · lưu ngay'],
    '5분': ['5 min', '5分钟', '5分', '5 phút'],
    '10분': ['10 min', '10分钟', '10分', '10 phút'],
    '15분': ['15 min', '15分钟', '15分', '15 phút'],
    '30분': ['30 min', '30分钟', '30分', '30 phút'],

    '전문상담이 필요하세요?': ['Need an agent?', '需要专员咨询吗？', '専門相談が必要ですか？', 'Cần tư vấn viên?'],
    '네': ['Yes', '是', 'はい', 'Có'],
    '아니오': ['No', '不是', 'いいえ', 'Không'],
    '네 · 전문상담 연결': ['Yes · talk to agent', '是·接通专员', 'はい・専門相談へ', 'Có · gặp tư vấn'],
    '상황실 · 바로출동요청': ['Control room · dispatch now', '调度室·立即派车', '管制室・すぐ出動', 'Phòng điều hành · điều xe ngay'],
    '아니오 · 대표번호 연결': ['No · main number', '不是·拨代表号', 'いいえ・代表番号へ', 'Không · số chính'],

    '타임마크': ['Time mark', '时间标记', 'タイムマーク', 'Dấu giờ'],
    '플래시': ['Flash', '闪光灯', 'フラッシュ', 'Flash'],
    '자동': ['Auto', '自动', '自動', 'Tự động'],
    '전문상담은': ['For an agent press', '专员咨询请按', '専門相談は', 'Tư vấn viên'],
    '지금 바로 출동이 필요하시면': ['Need a dispatch right now press', '需要立即派车请按', 'すぐ出動が必要なら', 'Cần điều xe ngay'],
    '대표번호로 거시려면': ['For the main number press', '拨打代表号请按', '代表番号は', 'Số chính'],
    '를 눌러 주세요.': ['press', '请按', 'を押してください。', 'hãy nhấn'],
    '더보기': ['More', '更多', 'もっと見る', 'Thêm'],
    '펼치기': ['Expand', '展开', '開く', 'Mở rộng'],
    '접기': ['Collapse', '收起', '閉じる', 'Thu gọn'],

    '무엇이든 찍으면 레키가 자동으로 알아보고 분석·번역해 드립니다': ['Point at anything — Rekki reads, analyses and translates', '拍什么都由 Reki 自动识别·分析·翻译', '何でも撮ればレキが自動で見分け・分析・翻訳します', 'Chụp gì Reki cũng tự nhận, phân tích và dịch'],
    '사업자등록증·자동차등록증을 사각 프레임 안에 맞춰 주세요.': ['Fit the licence inside the frame.', '请把证件对准方框。', '証明書を枠に合わせてください。', 'Đưa giấy tờ vào khung.'],
    '등록증을 프레임 안에 맞춰 주세요': ['Fit the licence in the frame', '把证件对准框内', '証明書を枠内に', 'Đưa giấy tờ vào khung'],
    '타임마크 적용 중입니다': ['Time mark is on', '正在应用时间标记', 'タイムマーク適用中', 'Đang áp dấu giờ'],
    '이 기기에서 카메라를 찾지 못했어요.': ['No camera found on this device.', '本机找不到相机。', 'この端末にカメラがありません。', 'Máy này không có camera.'],
    '아래 기기 카메라 버튼으로 폰 카메라 앱을 열어 찍어 주세요.': ['Use the device camera button below.', '请用下方本机相机按钮拍摄。', '下の端末カメラで撮ってください。', 'Dùng nút camera máy bên dưới.'],
    '15분씩 나눠': ['In 15-minute parts', '每15分钟分段', '15分ごとに分割', 'Chia mỗi 15 phút'],
    '마이크 준비 중…': ['Preparing microphone…', '正在准备麦克风…', 'マイク準備中…', 'Đang chuẩn bị mic…'],

    ', 지금 바로 출동이 필요하시면': [', for immediate dispatch press', ', 需要立即派车请按', '、すぐ出動なら', ', cần điều xe ngay nhấn'],
    ', 대표번호로 거시려면': [', for the main number press', ', 拨打代表号请按', '、代表番号は', ', số chính nhấn'],
    '를 눌러 주세요.': [' press.', ' 请按。', ' を押してください。', ' hãy nhấn.'],

    /* 안내 문구 */
    '사용설명서': ['User guide', '使用说明', '取扱説明書', 'Hướng dẫn sử dụng'],
    '사용방법': ['How to use', '使用方法', '使い方', 'Cách dùng'],
    '신규 업데이트': ['What’s new', '新功能', '新機能', 'Cập nhật mới'],
    '내 차 등록': ['Register my car', '登记我的车', '自分の車を登録', 'Đăng ký xe'],
    '업체·고객등록': ['Register shop · customer', '商家·客户注册', '業者・顧客登録', 'Đăng ký cửa hàng'],
    '출동 업체 등록': ['Register dispatch shop', '出勤商家注册', '出動業者登録', 'Đăng ký đơn vị điều xe'],
    '날씨': ['Weather', '天气', '天気', 'Thời tiết'],
    '오늘 날씨': ['Today’s weather', '今天天气', '今日の天気', 'Thời tiết hôm nay'],
    '미세먼지': ['Fine dust', '细颗粒物', '微小粒子状物質', 'Bụi mịn'],
    '고속도로': ['Highway', '高速公路', '高速道路', 'Cao tốc'],
    '정체': ['Traffic jam', '拥堵', '渋滞', 'Ùn tắc'],
    '도로 CCTV': ['Road CCTV', '道路 CCTV', '道路 CCTV', 'CCTV đường'],
    '전국 CCTV': ['Nationwide CCTV', '全国 CCTV', '全国 CCTV', 'CCTV toàn quốc']
  };

  /* ══ 3. 글씨 바꾸기(원래 글씨로 되돌릴 수 있게) ═════════════════════════════ */
  var skipTags = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, INPUT: 1, CODE: 1, PRE: 1, OPTION: 1 };
  var skipSel = '.bub, .rkpb-gcard, #rkpb-root, #rkpb-lang-sheet, [data-rkp-skip]';
  var koMap = new WeakMap();

  function dictHit(txt) {
    if (LANG === 'ko') return '';   /* v794 — 한국어일 때 RK_TXT 가 영어(row[0])를 돌려주던 것 수정(접힘 요약 영어 노출) */
    var key = String(txt || '').replace(/\s+/g, ' ').trim();
    if (!key) return '';
    var row = DICT[key];
    if (!row) return '';
    var i = LANG === 'zh' ? 1 : LANG === 'ja' ? 2 : LANG === 'vi' ? 3 : 0;
    return row[i] || row[0];
  }

  function walkText(root, apply) {
    if (!root || !root.ownerDocument) return;
    var doc = root.ownerDocument;
    var w = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode: function (n) {
        var p = n.parentNode;
        if (!p) return NodeFilter.FILTER_REJECT;
        if (skipTags[p.nodeName]) return NodeFilter.FILTER_REJECT;
        if (p.closest && p.closest(skipSel)) return NodeFilter.FILTER_REJECT;
        var v = n.nodeValue;
        if (!v || !/[가-힣]/.test(v)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });
    var arr = [], n;
    while ((n = w.nextNode())) arr.push(n);
    for (var i = 0; i < arr.length; i++) applyTextNode(arr[i], apply);
  }
  function applyTextNode(node, apply) {
    var cur = node.nodeValue;
    if (apply) {
      if (!koMap.has(node)) koMap.set(node, cur);
      var ko = koMap.get(node);
      var hit = dictHit(ko);
      if (hit && cur !== hit) node.nodeValue = hit;
      else if (!hit && cur !== ko && dictHit(cur)) node.nodeValue = ko;
    } else {
      var orig = koMap.get(node);
      if (orig != null && cur !== orig) node.nodeValue = orig;
    }
  }
  function applyAttrs(root, apply) {
    if (!root || !root.querySelectorAll) return;
    var els = root.querySelectorAll('[placeholder],[aria-label],[title]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.closest && el.closest(skipSel)) continue;
      var names = ['placeholder', 'aria-label', 'title'];
      for (var k = 0; k < names.length; k++) {
        var a = names[k], v = el.getAttribute(a);
        if (!v || !/[가-힣]/.test(v)) continue;
        var st = el.__rkpA || (el.__rkpA = {});
        if (apply) {
          if (!(a in st)) st[a] = v;
          var hit = dictHit(st[a]);
          if (hit) el.setAttribute(a, hit);
        } else if (a in st && v !== st[a]) el.setAttribute(a, st[a]);
      }
    }
  }
  var leafMap = new WeakMap();
  function leafOne(el, apply) {
    if (!el || el.nodeType !== 1) return;
    if (el.childElementCount) return;
    if (el.closest && el.closest(skipSel)) return;
    if (skipTags[el.nodeName]) return;
    var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
    if (!t || !/[가-힣]/.test(t) || t.length > 80) return;
    if (apply) {
      if (!leafMap.has(el)) leafMap.set(el, el.textContent);
      var hit = dictHit(t);
      if (hit) {
        /* 앱이 글자를 자주 다시 써도 보이는 글씨는 그 나라 말로 남게 —
           원래 글씨는 투명(0px)으로 두고 번역 글씨를 ::after 로 보여 준다 */
        try {
          if (el.getAttribute('data-rkpen') !== hit) {
            var fs = '';
            try { fs = getComputedStyle(el).fontSize || ''; } catch (eFs) {}
            el.setAttribute('data-rkpen', hit);
            if (fs) el.style.setProperty('--rkpfs', fs);
            el.classList.add('rkp-l10n');
          }
        } catch (eA) {}
        if (el.textContent !== hit) el.textContent = hit;
      }
    } else {
      try { el.classList.remove('rkp-l10n'); el.removeAttribute('data-rkpen'); } catch (eR) {}
      var o = leafMap.get(el);
      if (o != null && el.textContent !== o) el.textContent = o;
    }
  }
  function walkLeaf(root, apply) {
    if (!root || !root.querySelectorAll) return;
    leafOne(root, apply);                      /* 붙은 그 요소 자체가 글자 하나인 경우 */
    var els = root.querySelectorAll('b,i,span,em,strong,small,button,label,dt,dd,li,h1,h2,h3,h4,h5,p,div,td,th,a');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (el.childElementCount) continue;            /* 안쪽에 그림·아이콘이 있으면 건드리지 않는다 */
      if (el.closest && el.closest(skipSel)) continue;
      if (skipTags[el.nodeName]) continue;
      var t = (el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!t || !/[가-힣]/.test(t) || t.length > 42) continue;
      if (apply) {
        if (!leafMap.has(el)) leafMap.set(el, el.textContent);
        var hit = dictHit(t);
        if (hit && el.textContent !== hit) el.textContent = hit;
      } else {
        var o = leafMap.get(el);
        if (o != null && el.textContent !== o) el.textContent = o;
      }
    }
  }
  function translateAll(apply) {
    var root = document.body;
    if (!root) return;
    try {
      walkText(root, apply);
      walkLeaf(root, apply);
      applyAttrs(root, apply);
    } catch (e) {}
  }

  /* 바뀐 화면(새로 그려진 조각)도 따라 바꾼다 */
  /* 앱이 상태를 다시 그리며 한국어로 되돌리는 라벨(요금 요약·카메라 단추 등)을
     짧은 주기로 다시 맞춘다 — 보이는 판만 훑어 가볍게. */
  var tickTimer = 0;
  function langTick() {
    if (LANG === 'ko') return;
    try {
      var hosts = document.querySelectorAll('.reg-sheet.on, .sheet.on, [role="dialog"]:not([hidden]), #rkla, #calc-box, #consent-box, #cam-sheet, #call-ask, #navi-sheet, .rk-sec, #rk-split');
      for (var i = 0; i < hosts.length; i++) {
        var h = hosts[i];
        if (!h || h.hidden) continue;
        var r = h.getBoundingClientRect();
        if (r.width < 8 || r.height < 8) continue;
        walkLeaf(h, true);
      }
    } catch (e) {}
  }
  function tickStart() { if (!tickTimer) tickTimer = setInterval(langTick, 1500); }

  var mo = null, moT = 0, moQueue = [];
  function moStart() {
    if (mo || !window.MutationObserver) return;
    mo = new MutationObserver(function (muts) {
      if (LANG === 'ko') return;
      for (var i = 0; i < muts.length; i++) {
        var add = muts[i].addedNodes || [];
        for (var j = 0; j < add.length; j++) if (add[j].nodeType === 1) moQueue.push(add[j]);
        var tn = muts[i].type === 'characterData' ? muts[i].target : null;
        if (tn && tn.parentNode) moQueue.push(tn.parentNode);
      }
      if (moQueue.length > 400) moQueue = moQueue.slice(-400);
      if (moT) return;
      moT = setTimeout(function () {
        moT = 0;
        var q = moQueue; moQueue = [];
        for (var k = 0; k < q.length; k++) {
          try {
            if (q[k].nodeType === 1) { walkText(q[k], true); walkLeaf(q[k], true); applyAttrs(q[k], true); }
          } catch (e) {}
        }
      }, 220);
    });
    try { mo.observe(document.body, { childList: true, subtree: true, characterData: true }); } catch (e) { mo = null; }
  }
  function moStop() {
    if (!mo) return;
    try { mo.disconnect(); } catch (e) {}
    mo = null; moQueue = [];
  }

  /* ══ 4. 레키 1:1 대화 — 인사말·답변 언어 연동 ═════════════════════════════ */
  var DIR = {
    en: '\n\n[Language rule] The app language is English. Reply ONLY in English, in short friendly sentences. Keep Korean road names, place names, vehicle numbers and numbers as they are.',
    zh: '\n\n[语言规则] 应用语言为中文。请只用简体中文回答，句子简短友好。韩国的道路名、地名、车牌号和数字保持原样。',
    ja: '\n\n[言語ルール] アプリの言語は日本語です。日本語だけで、短く親しみやすく答えてください。韓国の道路名・地名・車番・数字はそのまま残します。',
    vi: '\n\n[Quy tắc ngôn ngữ] Ngôn ngữ ứng dụng là tiếng Việt. Chỉ trả lời bằng tiếng Việt, câu ngắn và thân thiện. Giữ nguyên tên đường, địa danh Hàn Quốc, biển số và con số.'
  };
  var GREET = {
    en: 'Hi, I am Rekki — the 24-hour dispatch assistant of Rekka Yeondae. Speak or type in English and I will answer in English. If you need a tow right now, just say “tow truck”.',
    zh: '您好，我是 Reki——Rekka Yeondae 24小时调度助手。您可以用中文说或打字，我会用中文回答。现在需要拖车，就说“拖车”。',
    ja: 'こんにちは、レキです。レッカー連帯の24時間管制アシスタントです。日本語で話すか入力してください。日本語でお答えします。今すぐレッカーが必要なら「レッカー」と言ってください。',
    vi: 'Xin chào, tôi là Reki — trợ lý điều hành 24 giờ của Rekka Yeondae. Bạn hãy nói hoặc nhập bằng tiếng Việt, tôi sẽ trả lời bằng tiếng Việt. Cần xe kéo ngay, hãy nói “xe kéo”.'
  };
  var greetDone = '', greetTries = 0;
  function hookFetch() {
    if (window.__rkpFetch780) return;
    window.__rkpFetch780 = 1;
    var of = window.fetch;
    if (typeof of !== 'function') return;
    window.fetch = function (input, opt) {
      try {
        var u = typeof input === 'string' ? input : (input && input.url) || '';
        if (LANG !== 'ko' && DIR[LANG] && opt && opt.method && /^post$/i.test(opt.method) &&
          typeof opt.body === 'string' && /\/api\/chat(\?|$)/.test(u) && opt.body.indexOf('"query"') >= 0) {
          var j = JSON.parse(opt.body);
          if (j && typeof j.query === 'string' && j.query.indexOf('[Language rule]') < 0 && j.query.indexOf('[语言规则]') < 0 && j.query.indexOf('[言語ルール]') < 0 && j.query.indexOf('[Quy tắc') < 0) {
            j.query = j.query + DIR[LANG];
            var o2 = {};
            for (var k in opt) if (Object.prototype.hasOwnProperty.call(opt, k)) o2[k] = opt[k];
            o2.body = JSON.stringify(j);
            return of.call(this || window, input, o2);
          }
        }
      } catch (e) {}
      return of.apply(this || window, arguments);
    };
  }

  function helloCard() {
    /* 6대 세트 — 고른 나라 글씨로 바로 열기 */
    if (LANG === 'ko') return;
    var rows = [
      ['gDispatch', function () { try { openBoard(); } catch (e) {} }],
      ['gCam', function () { try { if (window.rkCamOpen) window.rkCamOpen('photo'); } catch (e) {} }],
      ['gNavi', function () { try { if (window.openNaviSheet) window.openNaviSheet(); } catch (e) {} }],
      ['gFee', function () { try { if (window.openCalc) window.openCalc(); } catch (e) {} }],
      ['gConsent', function () { try { if (window.openConsent) window.openConsent(); } catch (e) {} }],
      ['gSos', function () { try { if (window.openCallAsk) window.openCallAsk(); } catch (e) {} }]
    ];
    var html = '<div class="rkpb-gcard" data-rkp-skip="1"><h4>' + esc(t('gTitle')) + '</h4>'
      + '<p class="rkpb-gsub">' + esc(t('gSub')) + '</p><div class="rkpb-grow">';
    for (var i = 0; i < rows.length; i++) {
      html += '<button type="button" data-rkpg="' + i + '"><b>' + esc(t(rows[i][0])) + '</b><i>' + esc(t('gOpen')) + '</i></button>';
    }
    html += '</div></div>';
    return { html: html, rows: rows };
  }

  function chatGreet(force) {
    if (LANG === 'ko') return;
    if (!force && greetDone === LANG) return;
    var vs = $('rk-vs');
    if (!vs || vs.hidden) return;
    greetDone = LANG;
    var txt = GREET[LANG] || GREET.en;
    var bub = null;
    try { bub = window.addBub ? window.addBub('ai', txt) : null; } catch (e) { bub = null; }
    greetTries++;
    /* 앱의 말풍선 함수가 안 먹는 경우(다른 번들·음성 미연결)에는 내가 직접 한 줄 놓는다 */
    if (!bub || !bub.parentNode) {
      try {
        var log = $('v-log');
        if (log) {
          bub = document.createElement('div');
          bub.className = 'bub ai';
          var tx = document.createElement('span');
          tx.className = 'bub-tx';
          tx.style.whiteSpace = 'pre-wrap';
          tx.textContent = txt;
          bub.appendChild(tx);
          log.appendChild(bub);
          while (log.children.length > 14) { try { log.removeChild(log.firstChild); } catch (eL) { break; } }
        }
      } catch (eF) { bub = null; }
    }
    if (bub) { try { bub.setAttribute('data-rkpg-greet', '1'); } catch (eG) {} }
    try { if (window.speak) window.speak(txt, langMeta().tts); } catch (e) {}
    if (!bub) return;
    try {
      var card = helloCard();
      var wrap = document.createElement('div');
      wrap.innerHTML = card.html;
      var gc = wrap.firstChild;
      bub.appendChild(gc);
      var btns = gc.querySelectorAll('[data-rkpg]');
      for (var i = 0; i < btns.length; i++) {
        (function (b, fn) {
          b.addEventListener('click', function (ev) { ev.preventDefault(); fn(); });
        })(btns[i], card.rows[+btns[i].getAttribute('data-rkpg')][1]);
      }
    } catch (e) {}
  }
  var vsWatch = 0;
  function watchChat() {
    if (vsWatch) return;
    vsWatch = setInterval(function () {
      var vs = $('rk-vs');
      if (!vs) return;
      var open = !vs.hidden;
      if (!open) { greetDone = ''; greetTries = 0; return; }
      if (LANG === 'ko') return;
      /* 앱이 대화방을 다시 그려 내 말풍선이 지워지면 몇 번까지 다시 놓는다 */
      var alive = document.querySelector('[data-rkpg-greet]');
      if (!alive && greetTries < 8) chatGreet(true);
    }, 1200);
  }

  /* ══ 5. 언어 스위치(상단 🌐) ════════════════════════════════════════════════ */
  var langBtn = null, langSheet = null;
  function paintLangBtn() {
    if (!langBtn) return;
    var m = langMeta();
    langBtn.setAttribute('data-lang', LANG);
    langBtn.classList.toggle('on', LANG !== 'ko');
    langBtn.innerHTML = SVG.globe + '<span class="rkpb-lcur">' + (LANG === 'ko' ? 'ENG' : m.short) + '</span>';
    langBtn.setAttribute('aria-label', t('lsTitle'));
    var b2 = $('rkpb-lang');
    if (b2) {
      b2.setAttribute('data-lang', LANG);
      b2.innerHTML = SVG.globe + '<span>' + esc(LANG === 'ko' ? 'ENG' : m.short) + '</span>';
    }
  }
  function buildLangBtn() {
    if (langBtn) return;
    langBtn = ce('button', '');
    langBtn.id = 'rkpb-lang-btn';
    langBtn.type = 'button';
    langBtn.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); openLangSheet(); });
    document.body.appendChild(langBtn);
    placeLangBtn();
    paintLangBtn();
    /* 대문이 늦게 그려지는 경우가 있어 잠깐 지켜본다 */
    var tries = 0;
    var iv = setInterval(function () {
      tries++;
      placeLangBtn();
      if (langBtn.classList.contains('in-hd') || tries > 40) clearInterval(iv);
    }, 500);
  }
  /* 대문 머리줄(전화 단추 왼쪽)에 넣는다 — 화면 조작을 가리지 않게 */
  function placeLangBtn() {
    if (!langBtn) return;
    var host = document.querySelector('#rkla .rkla-hd-r') || document.querySelector('.rkla-hd-r');
    if (host && langBtn.parentNode !== host) {
      try { host.insertBefore(langBtn, host.firstChild); langBtn.classList.add('in-hd'); } catch (e) {}
    }
  }
  function openLangSheet() {
    if (!langSheet) {
      langSheet = ce('div', '');
      langSheet.id = 'rkpb-lang-sheet';
      langSheet.setAttribute('role', 'dialog');
      langSheet.setAttribute('aria-modal', 'true');
      document.body.appendChild(langSheet);
      langSheet.addEventListener('click', function (ev) { if (ev.target === langSheet) closeLangSheet(); });
    }
    langSheet.innerHTML = '<div class="rkpb-ls-card">'
      + '<h3>' + esc(t('lsTitle')) + '</h3><p>' + esc(t('lsSub')) + '</p>'
      + '<div class="rkpb-ls-list">'
      + LANGS.map(function (m) {
        return '<button type="button" class="rkpb-ls-item' + (m.c === LANG ? ' sel' : '') + '" data-lc="' + m.c + '">'
          + '<b>' + esc(m.c === 'ko' ? '🌐 ' + m.label : m.label) + '</b><i>' + esc(m.sub) + '</i></button>';
      }).join('')
      + '</div>'
      + '<div class="rkpb-ls-more">' + esc(t('lsMore')) + '</div>'
      + '<button type="button" class="rkpb-ls-x" data-lx="1">' + esc(t('btnClose')) + '</button>'
      + '</div>';
    langSheet.classList.add('on');
    var bs = langSheet.querySelectorAll('[data-lc]');
    for (var i = 0; i < bs.length; i++) {
      bs[i].addEventListener('click', function (ev) {
        ev.preventDefault();
        setLang(this.getAttribute('data-lc'), true);
        closeLangSheet();
      });
    }
    var x = langSheet.querySelector('[data-lx]');
    if (x) x.addEventListener('click', function (ev) { ev.preventDefault(); closeLangSheet(); });
  }
  function closeLangSheet() { if (langSheet) langSheet.classList.remove('on'); }

  function setLang(code, loud) {
    var next = String(code || 'en');
    if (!langMeta(next) || next === 'ko') next = 'ko';
    LANG = next;
    lsSet(LANG_KEY, LANG);
    try { document.documentElement.setAttribute('lang', langMeta().tts.split('-')[0]); } catch (e) {}
    try { document.documentElement.setAttribute('data-rk-lang', LANG); } catch (e) {}
    if (LANG === 'ko') { translateAll(false); moStop(); }
    else { translateAll(true); moStart(); tickStart(); }
    paintLangBtn();
    paintBoardLang();
    try { window.dispatchEvent(new CustomEvent('rk:lang', { detail: { lang: LANG } })); } catch (e) {}
    if (LANG !== 'ko' && loud) {
      greetDone = '';
      chatGreet(true);
      try { if (window.openLangHint !== 'function') {} } catch (e) {}
    }
    paintGuideCard();
  }

  /* ══ 6. 땅·길·거점 데이터 ══════════════════════════════════════════════════ */
  var GEO = window.RK_PUB_GEO || [];
  var ROADS = window.RK_PUB_ROADS || [];
  var HUBS = [
    { ko: '서울', en: 'Seoul', zh: '首尔', ja: 'ソウル', vi: 'Seoul', lat: 37.5665, lng: 126.9780, g: '11' },
    { ko: '인천', en: 'Incheon', zh: '仁川', ja: '仁川', vi: 'Incheon', lat: 37.4563, lng: 126.7052, g: '23' },
    { ko: '수원', en: 'Suwon', zh: '水原', ja: '水原', vi: 'Suwon', lat: 37.2636, lng: 127.0286, g: '31' },
    { ko: '시흥', en: 'Siheung', zh: '始兴', ja: '始興', vi: 'Siheung', lat: 37.3800, lng: 126.8030, g: '31' },
    { ko: '안산', en: 'Ansan', zh: '安山', ja: '安山', vi: 'Ansan', lat: 37.3219, lng: 126.8309, g: '31' },
    { ko: '화성', en: 'Hwaseong', zh: '华城', ja: '華城', vi: 'Hwaseong', lat: 37.1995, lng: 126.8312, g: '31' },
    { ko: '평택', en: 'Pyeongtaek', zh: '平泽', ja: '平沢', vi: 'Pyeongtaek', lat: 36.9921, lng: 127.1129, g: '31' },
    { ko: '용인', en: 'Yongin', zh: '龙仁', ja: '龍仁', vi: 'Yongin', lat: 37.2411, lng: 127.1776, g: '31' },
    { ko: '성남', en: 'Seongnam', zh: '城南', ja: '城南', vi: 'Seongnam', lat: 37.4200, lng: 127.1267, g: '31' },
    { ko: '의정부', en: 'Uijeongbu', zh: '议政府', ja: '議政府', vi: 'Uijeongbu', lat: 37.7381, lng: 127.0337, g: '31' },
    { ko: '김포', en: 'Gimpo', zh: '金浦', ja: '金浦', vi: 'Gimpo', lat: 37.6153, lng: 126.7156, g: '31' },
    { ko: '파주', en: 'Paju', zh: '坡州', ja: '坡州', vi: 'Paju', lat: 37.7599, lng: 126.7802, g: '31' },
    { ko: '천안', en: 'Cheonan', zh: '天安', ja: '天安', vi: 'Cheonan', lat: 36.8151, lng: 127.1139, g: '34' },
    { ko: '아산', en: 'Asan', zh: '牙山', ja: '牙山', vi: 'Asan', lat: 36.7898, lng: 127.0018, g: '34' },
    { ko: '청주', en: 'Cheongju', zh: '清州', ja: '清州', vi: 'Cheongju', lat: 36.6424, lng: 127.4890, g: '33' },
    { ko: '충주', en: 'Chungju', zh: '忠州', ja: '忠州', vi: 'Chungju', lat: 36.9910, lng: 127.9259, g: '33' },
    { ko: '대전', en: 'Daejeon', zh: '大田', ja: '大田', vi: 'Daejeon', lat: 36.3504, lng: 127.3845, g: '25' },
    { ko: '세종', en: 'Sejong', zh: '世宗', ja: '世宗', vi: 'Sejong', lat: 36.4800, lng: 127.2890, g: '29' },
    { ko: '전주', en: 'Jeonju', zh: '全州', ja: '全州', vi: 'Jeonju', lat: 35.8242, lng: 127.1480, g: '35' },
    { ko: '익산', en: 'Iksan', zh: '益山', ja: '益山', vi: 'Iksan', lat: 35.9483, lng: 126.9576, g: '35' },
    { ko: '군산', en: 'Gunsan', zh: '群山', ja: '群山', vi: 'Gunsan', lat: 35.9678, lng: 126.7369, g: '35' },
    { ko: '광주', en: 'Gwangju', zh: '光州', ja: '光州', vi: 'Gwangju', lat: 35.1595, lng: 126.8526, g: '24' },
    { ko: '목포', en: 'Mokpo', zh: '木浦', ja: '木浦', vi: 'Mokpo', lat: 34.8118, lng: 126.3922, g: '36' },
    { ko: '여수', en: 'Yeosu', zh: '丽水', ja: '麗水', vi: 'Yeosu', lat: 34.7604, lng: 127.6622, g: '36' },
    { ko: '순천', en: 'Suncheon', zh: '顺天', ja: '順天', vi: 'Suncheon', lat: 34.9506, lng: 127.4872, g: '36' },
    { ko: '대구', en: 'Daegu', zh: '大邱', ja: '大邱', vi: 'Daegu', lat: 35.8714, lng: 128.6014, g: '22' },
    { ko: '구미', en: 'Gumi', zh: '龟尾', ja: '亀尾', vi: 'Gumi', lat: 36.1195, lng: 128.3446, g: '37' },
    { ko: '포항', en: 'Pohang', zh: '浦项', ja: '浦項', vi: 'Pohang', lat: 36.0190, lng: 129.3435, g: '37' },
    { ko: '안동', en: 'Andong', zh: '安东', ja: '安東', vi: 'Andong', lat: 36.5684, lng: 128.7294, g: '37' },
    { ko: '경주', en: 'Gyeongju', zh: '庆州', ja: '慶州', vi: 'Gyeongju', lat: 35.8562, lng: 129.2247, g: '37' },
    { ko: '울산', en: 'Ulsan', zh: '蔚山', ja: '蔚山', vi: 'Ulsan', lat: 35.5384, lng: 129.3114, g: '26' },
    { ko: '부산', en: 'Busan', zh: '釜山', ja: '釜山', vi: 'Busan', lat: 35.1796, lng: 129.0756, g: '21' },
    { ko: '창원', en: 'Changwon', zh: '昌原', ja: '昌原', vi: 'Changwon', lat: 35.2280, lng: 128.6811, g: '38' },
    { ko: '김해', en: 'Gimhae', zh: '金海', ja: '金海', vi: 'Gimhae', lat: 35.2342, lng: 128.8894, g: '38' },
    { ko: '진주', en: 'Jinju', zh: '晋州', ja: '晋州', vi: 'Jinju', lat: 35.1800, lng: 128.1076, g: '38' },
    { ko: '춘천', en: 'Chuncheon', zh: '春川', ja: '春川', vi: 'Chuncheon', lat: 37.8813, lng: 127.7300, g: '32' },
    { ko: '원주', en: 'Wonju', zh: '原州', ja: '原州', vi: 'Wonju', lat: 37.3422, lng: 127.9202, g: '32' },
    { ko: '강릉', en: 'Gangneung', zh: '江陵', ja: '江陵', vi: 'Gangneung', lat: 37.7519, lng: 128.8761, g: '32' },
    { ko: '제주', en: 'Jeju', zh: '济州', ja: '済州', vi: 'Jeju', lat: 33.4996, lng: 126.5312, g: '39' }
  ];
  (function () { var d = lsJson('rk_pub_hubs_v1', null); if (d && d.length) { try { HUBS = HUBS.concat(d); } catch (e) {} } })();

  function hubName(h, lang) {
    if (!h) return '';
    return h[lang || LANG] || h.en || h.ko;
  }
  function nearestHub(lat, lng) {
    var best = null, bd = 1e9;
    for (var i = 0; i < HUBS.length; i++) {
      var d = km(lat, lng, HUBS[i].lat, HUBS[i].lng);
      if (d < bd) { bd = d; best = HUBS[i]; }
    }
    return { hub: best, km: bd };
  }
  /* 가장 가까운 고속도로 이름 + 그 선 위에서 가장 가까운 점 */
  function nearestRoad(lat, lng) {
    var best = null, bd = 1e9;
    for (var i = 0; i < ROADS.length; i++) {
      var pts = ROADS[i][1];
      for (var j = 0; j < pts.length - 1; j++) {
        var a = pts[j], b = pts[j + 1];
        for (var k = 0; k <= 8; k++) {
          var la = a[1] + (b[1] - a[1]) * k / 8, ln = a[0] + (b[0] - a[0]) * k / 8;
          var d = km(lat, lng, la, ln);
          if (d < bd) { bd = d; best = { name: ROADS[i][0], lat: la, lng: ln }; }
        }
      }
    }
    return best ? { name: best.name, lat: best.lat, lng: best.lng, km: bd } : null;
  }
  function whereText(lat, lng) {
    var r = nearestRoad(lat, lng), h = nearestHub(lat, lng);
    var hn = hubName(h.hub);
    if (r && r.km < 6) return r.name + ' ' + hn + ' ' + (LANG === 'ko' ? '부근' : LANG === 'zh' ? '附近' : LANG === 'ja' ? '付近' : 'area');
    return hn + (LANG === 'ko' ? ' 부근' : LANG === 'zh' ? '附近' : LANG === 'ja' ? ' 付近' : ' area');
  }

  /* ══ 7. 지금 지도에 뜰 것들(실시간 · 관제망 · 돌발) ══════════════════════════ */
  var S = {
    open: 0, role: 'guest', sel: null, selPrv: '', quad: 0, full: 0, cctvOpen: 0,
    me: null, map: null, layer: null, layerPrv: null, layerRoad: null, marks: [], cctv: [], cams: [],
    inc: [], incAt: 0, feed: [], admItems: [], admAt: 0, admBusy: 0,
    drv: { on: 0, st: 'idle', at: 0, lat: null, lng: null, lastAt: 0, timer: 0, watch: 0 },
    hist: 0, zoom: 11, provLayer: 0, prevView: null, provHist: 0
  };

  /* v914 (149번) — 관리자 사무실(관제 모니터) 모드: 사장님(관리자 4984)이 보는 전국관제 화면 정리.
     · 고객·기사(비관리자) 화면은 그대로 — officeOn() 이 false 면 아무것도 바꾸지 않는다. */
  function officeOn() {
    try { if (typeof window.admKey === 'function' && window.admKey()) return true; } catch (e0) {}
    try { if (localStorage.getItem('rk_admin_key_v1') === '4984') return true; } catch (e1) {}
    return false;
  }

  function meNow(cb) {
    if (S.me && Date.now() - S.me.at < 120000) { cb(S.me); return; }
    try {
      if (window.rkn && rkn.lat != null && rkn.lng != null) {
        S.me = { lat: +rkn.lat, lng: +rkn.lng, at: Date.now() };
        cb(S.me); return;
      }
    } catch (e0) {}
    try {
      var last = lsJson('rk-tv-lastpos-v625', null);
      if (last && last.lat) { S.me = { lat: +last.lat, lng: +last.lng, at: Date.now() }; }
    } catch (e1) {}
    function done(p) { if (p && p.lat) { S.me = { lat: p.lat, lng: p.lng, at: Date.now() }; } cb(S.me); }
    if (!navigator.geolocation) { cb(S.me); return; }
    try {
      navigator.geolocation.getCurrentPosition(function (p) {
        done({ lat: p.coords.latitude, lng: p.coords.longitude });
      }, function () { cb(S.me); }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 180000 });
    } catch (e2) { cb(S.me); }
  }

  /* 기사 실시간 — 이 폰/서버에 올라온 송출만 (지어내지 않는다) */
  function loadFeed() {
    var arr = lsJson(FEED_KEY, []);
    var out = [];
    var now = Date.now();
    for (var i = 0; i < arr.length; i++) {
      var v = arr[i];
      if (!v || v.lat == null || v.lng == null) continue;
      if (v.at && now - v.at > 30 * 60 * 1000) continue;      /* 30분 넘은 송출은 뺀다 */
      out.push(v);
    }
    S.feed = out;
  }
  function saveFeed() {
    var arr = (S.feed || []).slice(-80);
    lsSet(FEED_KEY, JSON.stringify(arr));
  }
  function feedPut(v) {
    if (!v) return;
    var arr = S.feed.slice(), hit = -1;
    for (var i = 0; i < arr.length; i++) if (arr[i].id === v.id) hit = i;
    if (hit >= 0) arr[hit] = v; else arr.push(v);
    S.feed = arr;
    saveFeed();
  }

  /* 4984 — 등록 명부(이름·번호판·연락처) : 관리자 키가 있을 때만 */
  function loadAdm(force) {
    var key = (typeof window.admKey === 'function' && window.admKey()) || '';
    if (!key) { S.admItems = []; return; }
    if (!force && S.admAt && Date.now() - S.admAt < 180000) return;
    if (S.admBusy) return;
    S.admBusy = 1;
    try {
      fetch(FLEET + '/api/partner/list?key=' + encodeURIComponent(key), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          S.admBusy = 0;
          if (j && j.ok && j.items) {
            S.admItems = j.items.map(function (it) {
              var addr = String(it.addr || it.area || '');
              var h = hubFromAddr(addr) || nearestHub(S.me ? S.me.lat : 37.5, S.me ? S.me.lng : 127).hub;
              return {
                id: it.id || it.tel, name: it.name || it.ceo || '', tel: it.tel || it.mobile || '',
                plate: it.vehicle_no || '', kind: it.kind || it.subcat || '', truck: it.truck || '',
                vclass: it.vclass || it.tons || '', addr: addr, is_driver: +it.is_driver || 0,
                hub: h, lat: h ? h.lat : null, lng: h ? h.lng : null
              };
            });
            S.admAt = Date.now();
            if (S.open && S.role === 'adm') paintPins();
          }
        })['catch'](function () { S.admBusy = 0; });
    } catch (e) { S.admBusy = 0; }
  }
  function hubFromAddr(addr) {
    if (!addr) return null;
    for (var i = 0; i < HUBS.length; i++) if (addr.indexOf(HUBS[i].ko) >= 0) return HUBS[i];
    for (var j = 0; j < GEO.length; j++) if (addr.indexOf(GEO[j].ko) >= 0) {
      return { ko: GEO[j].ko, en: GEO[j].en, zh: GEO[j].zh, ja: GEO[j].ja, vi: GEO[j].vi, lat: GEO[j].lat, lng: GEO[j].lng, g: GEO[j].c };
    }
    return null;
  }

  /* 도로 돌발 — 국가교통정보(ITS) 사고·돌발 */
  function loadInc(lat, lng, cb) {
    /* v914 — 관리자 사무실 모드에서는 도로 돌발 핀·통계를 쓰지 않는다 */
    if (officeOn()) { S.inc = []; if (cb) cb(); return; }
    if (S.incAt && Date.now() - S.incAt < 120000) { if (cb) cb(); return; }
    S.incAt = Date.now();
    try {
      fetch(API + '/api/incident?lat=' + Number(lat).toFixed(4) + '&lng=' + Number(lng).toFixed(4) + '&radiusKm=25&_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          S.inc = (j && j.ok && j.items) ? j.items.slice(0, 12).map(function (it) {
            return { id: it.id || (it.title + it.at), title: it.title || '', road: it.road || '', lat: +it.lat, lng: +it.lng, type: it.type || '', at: it.at || 0 };
          }).filter(function (x) { return isFinite(x.lat) && isFinite(x.lng); }) : [];
          if (cb) cb();
        })['catch'](function () { if (cb) cb(); });
    } catch (e) { if (cb) cb(); }
  }

  /* 고속도로 CCTV 목록 */
  function loadCams(lat, lng, cb) {
    var url = API + '/api/cctv?lat=' + Number(lat).toFixed(5) + '&lng=' + Number(lng).toFixed(5) +
      '&radiusKm=20&limit=12&_=' + Date.now();
    try {
      fetch(url, { cache: 'no-store' })
        .then(function (r) { return r.text().then(function (t) { var j = null; try { j = JSON.parse(t); } catch (e) {} return { s: r.status, j: j }; }); })
        .then(function (res) {
          var j = res.j || {};
          var quota = !!(j.quota && j.quota.blocked);
          var items = (j.ok && j.items) ? j.items : [];
          cb(items, quota ? 'quota' : (items.length ? '' : 'empty'), j);
        })['catch'](function () { cb([], 'net', null); });
    } catch (e) { cb([], 'net', null); }
  }

  /* ══ 8. 전국 미니맵(시·도 구분선) SVG ═════════════════════════════════════ */
  var MINI_BOX = { lo0: 124.6, lo1: 131.0, la0: 33.0, la1: 38.75, w: 100, h: 118, pad: 2 };
  function miniPt(lng, lat) {
    var B = MINI_BOX;
    var x = (lng - B.lo0) / (B.lo1 - B.lo0) * (B.w - 2 * B.pad) + B.pad;
    var y = (B.la1 - lat) / (B.la1 - B.la0) * (B.h - 2 * B.pad) + B.pad;
    return [x, y];
  }
  function ringPath(ring) {
    var d = '';
    for (var i = 0; i < ring.length; i++) {
      var p = miniPt(ring[i][0], ring[i][1]);
      d += (i ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2);
    }
    return d + 'Z';
  }
  function miniSvg(big) {
    var B = MINI_BOX;
    var h = '<svg viewBox="0 0 ' + B.w + ' ' + B.h + '" role="img" aria-label="' + esc(t('cNation')) + '">';
    var i, j;
    /* 바다 그라데이션 */
    h += '<defs><radialGradient id="rkpbSea" cx="50%" cy="40%" r="75%"><stop offset="0%" stop-color="#08192e"/><stop offset="100%" stop-color="#04070f"/></radialGradient>'
      + '<filter id="rkpbGlow"><feGaussianBlur stdDeviation="0.7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>';
    h += '<rect x="0" y="0" width="' + B.w + '" height="' + B.h + '" fill="url(#rkpbSea)"/>';
    /* 시·도 경계 */
    for (i = 0; i < GEO.length; i++) {
      var g = GEO[i];
      for (j = 0; j < g.r.length; j++) {
        var on = S.selPrv && S.selPrv === g.c ? ' on' : '';
        h += '<path class="rkpb-prv' + on + '" data-prv="' + g.c + '" d="' + ringPath(g.r[j]) + '"/>';
      }
    }
    /* 주요 고속도로 */
    for (i = 0; i < ROADS.length; i++) {
      var pts = ROADS[i][1], d = '';
      for (j = 0; j < pts.length; j++) { var p = miniPt(pts[j][0], pts[j][1]); d += (j ? 'L' : 'M') + p[0].toFixed(2) + ' ' + p[1].toFixed(2); }
      h += '<path class="rkpb-rd" d="' + d + '"/>';
    }
    /* 거점 불빛 — v914 관리자 사무실(관제 모니터)에서는 뺀다(어지러움 정리) */
    if (!officeOn()) for (i = 0; i < HUBS.length; i++) {
      var hp = miniPt(HUBS[i].lng, HUBS[i].lat);
      var cls = 'rkpb-hub' + (big ? '' : ' dim') + (i % 3 === 0 ? ' rkpb-spark' : '');
      h += '<circle class="' + cls + '" cx="' + hp[0].toFixed(2) + '" cy="' + hp[1].toFixed(2) + '" r="' + (big ? '0.9' : '0.55') + '"/>';
    }
    /* 내 위치 — v914 관리자 사무실에서는 표시하지 않는다 */
    if (!officeOn() && S.me && S.me.lat) {
      var mp = miniPt(S.me.lng, S.me.lat);
      h += '<circle class="rkpb-me" cx="' + mp[0].toFixed(2) + '" cy="' + mp[1].toFixed(2) + '" r="1.35"/>';
    }
    /* 시·도 이름(크게 볼 때만) */
    if (big) {
      for (i = 0; i < GEO.length; i++) {
        var c = miniPt(GEO[i].lng, GEO[i].lat);
        h += '<text class="rkpb-ab" x="' + c[0].toFixed(2) + '" y="' + c[1].toFixed(2) + '" text-anchor="middle">' + esc(hubName(GEO[i])) + '</text>';
      }
    }
    h += '</svg>';
    return h;
  }

  /* ══ 9. 관제판 만들기 ══════════════════════════════════════════════════════ */
  var EL = {};
  function buildBoard() {
    if (EL.root) return;
    var root = ce('div', '');
    root.id = 'rkpb-root';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.innerHTML =
      '<div id="rkpb-map"></div>'
      /* 상단 */
      + '<div class="rkpb-top">'
      + '  <button type="button" class="rkpb-ic" data-act="close" aria-label="' + esc(t('btnClose')) + '">' + SVG.back + '</button>'
      + '  <div class="rkpb-ttl"><b data-k="title">' + esc(t('title')) + '</b><small data-k="sub">' + esc(t('sub')) + '</small></div>'
      + '  <div class="rkpb-roles">'
      + '    <button type="button" data-role="guest" class="on">' + esc(t('rGuest')) + '</button>'
      + '    <button type="button" data-role="drv">' + esc(t('rDrv')) + '</button>'
      + '    <button type="button" data-role="adm">' + esc(t('rAdm')) + '</button>'
      + '  </div>'
      + '  <button type="button" class="rkpb-lang" id="rkpb-lang" data-act="lang" aria-label="' + esc(t('lsTitle')) + '">' + SVG.globe + '</button>'
      + '</div>'
      /* 미니맵 */
      + '<div class="rkpb-mini" id="rkpb-mini"><div class="rkpb-mini-hd"><b>' + esc(t('cNation')) + '</b><span data-k="minihint">' + (LANG === 'ko' ? '톡 → 그 지역' : 'tap → that region') + '</span></div>' + miniSvg(false) + '</div>'
      /* 범례 */
      + '<div class="rkpb-legend">'
      + '  <span><i class="st-idle"></i>' + esc(t('lgIdle')) + '</span>'
      + '  <span><i class="st-busy"></i>' + esc(t('lgBusy')) + '</span>'
      + '  <span><i class="st-move"></i>' + esc(t('lgMove')) + '</span>'
      + '  <span><i class="st-heavy"></i>' + esc(t('lgHeavy')) + '</span>'
      + '  <span><i class="st-crane"></i>' + esc(t('lgCrane')) + '</span>'
      + '  <span><i class="st-warn"></i>' + esc(t('lgWarn')) + '</span>'
      + '</div>'
      + '<div class="rkpb-status" id="rkpb-status"></div>'
      /* 도구 */
      + '<div class="rkpb-tools">'
      + '  <button type="button" data-act="zin" aria-label="+">' + SVG.plus + '</button>'
      + '  <button type="button" data-act="zout" aria-label="-">' + SVG.minus + '</button>'
      + '  <button type="button" data-act="full" aria-label="full">' + SVG.big + '</button>'
      + '  <button type="button" data-act="cctv" aria-label="CCTV">' + SVG.cctv + '</button>'
      + '  <button type="button" data-act="cam" aria-label="camera">' + SVG.cam + '</button>'
      + '</div>'
      /* 핀 카드 */
      + '<div class="rkpb-card" id="rkpb-card"></div>'
      /* 기사 모드 줄 — 송출 · 수락 · 도착 */
      + '<div class="rkpb-drv" id="rkpb-drv">'
      + '  <div class="rkpb-drv-hd"><b data-k="dtitle">' + esc(t('dTitle')) + '</b><small id="rkpb-drvst">' + esc(t('dOff')) + '</small></div>'
      + '  <div class="rkpb-drv-btns">'
      + '    <button type="button" data-act="drvtoggle" id="rkpb-drvbtn" class="off">' + esc(LANG === 'ko' ? '위치 송출' : 'Share') + '</button>'
      + '    <button type="button" data-act="drvaccept" class="acc">' + esc(LANG === 'ko' ? '출동 수락' : 'Accept') + '</button>'
      + '    <button type="button" data-act="drvarrive" class="arr">' + esc(LANG === 'ko' ? '도착 안내' : 'Arrived') + '</button>'
      + '  </div>'
      + '</div>'
      /* 아래 칩 */
      + '<div class="rkpb-bottom">'
      + '  <button type="button" class="rkpb-chip" data-act="nation" aria-label="' + esc(t('cNation')) + '">' + SVG.map + esc(t('cNationS')) + '</button>'
      + '  <button type="button" class="rkpb-chip" data-act="near" aria-label="' + esc(t('cNear')) + '">' + SVG.pin + esc(t('cNearS')) + '</button>'
      + '  <button type="button" class="rkpb-chip" data-act="cctv" aria-label="' + esc(t('cCctv')) + '">' + SVG.cctv + esc(t('cCctvS')) + '</button>'
      + '  <button type="button" class="rkpb-chip" data-act="cam" aria-label="' + esc(t('cCam')) + '">' + SVG.cam + esc(t('cCamS')) + '</button>'
      + '  <button type="button" class="rkpb-chip hot" data-act="quad" aria-label="' + esc(t('cQuad')) + '">' + SVG.grid + esc(t('cQuadS')) + '</button>'
      + '</div>'
      /* CCTV 판 */
      + '<div class="rkpb-cctv" id="rkpb-cctv">'
      + '  <div class="rkpb-cc-hd"><b>' + esc(t('ccTitle')) + '</b><span id="rkpb-ccsub">' + esc(t('ccNear')) + '</span><button type="button" class="rkpb-ic" data-act="cctvclose" aria-label="' + esc(t('btnClose')) + '">' + SVG.x + '</button></div>'
      + '  <div class="rkpb-cc-v"><video id="rkpb-ccv" playsinline muted autoplay preload="metadata"></video><span class="rkpb-cc-tag" id="rkpb-cctag"></span></div>'
      + '  <div class="rkpb-cc-list" id="rkpb-cclist"></div>'
      + '  <div class="rkpb-cc-msg" id="rkpb-ccmsg" hidden></div>'
      + '  <div class="rkpb-cc-foot"><button type="button" class="a" data-act="cctvapp">' + esc(t('ccOpenApp')) + '</button><button type="button" class="b" data-act="cctvclose">' + esc(t('btnClose')) + '</button></div>'
      + '</div>'
      /* 4종 한방 */
      + '<div class="rkpb-quad" id="rkpb-quad">'
      + '  <div class="rkpb-qcell" data-cell="mini"><span class="rkpb-qhd">' + SVG.map + esc(t('cNation')) + '</span></div>'
      + '  <div class="rkpb-qcell" data-cell="cam"><span class="rkpb-qhd">' + SVG.cam + esc(t('cCam')) + '</span>'
      + '    <button type="button" class="rkpb-qcambtn" data-act="cam">' + SVG.cam + '<b>' + esc(t('cCam')) + '</b><span>' + (LANG === 'ko' ? '현장·판독 카메라 열기' : 'Open field camera') + '</span></button></div>'
      + '  <div class="rkpb-qcell" data-cell="map"><span class="rkpb-qhd">' + SVG.pin + (LANG === 'ko' ? '상세 관제' : 'Detail') + '</span></div>'
      + '  <div class="rkpb-qcell" data-cell="cctv"><span class="rkpb-qhd">' + SVG.cctv + 'CCTV</span><video id="rkpb-qv" playsinline muted autoplay preload="metadata"></video><div class="rkpb-qmsg" id="rkpb-qmsg">' + esc(t('ccNear')) + '</div></div>'
      + '</div>'
      + '<div class="rkpb-toast" id="rkpb-toast"></div>';
    document.body.appendChild(root);
    EL.root = root;
    EL.map = root.querySelector('#rkpb-map');
    EL.mini = root.querySelector('#rkpb-mini');
    EL.card = root.querySelector('#rkpb-card');
    EL.status = root.querySelector('#rkpb-status');
    EL.cctv = root.querySelector('#rkpb-cctv');
    EL.quad = root.querySelector('#rkpb-quad');
    EL.toast = root.querySelector('#rkpb-toast');
    EL.miniCell = root.querySelector('[data-cell="mini"]');
    EL.mapCell = root.querySelector('[data-cell="map"]');

    root.addEventListener('click', onBoardClick);
    EL.mini.addEventListener('click', onMiniClick);
    paintBoardLang();
  }

  function paintLegend() {
    if (!EL.root) return;
    var box = EL.root.querySelector('.rkpb-legend');
    if (!box) return;
    if (officeOn()) {
      /* v914 — 빨간 핀(출동) 하나만 설명 */
      box.innerHTML = '<span class="rk914-lg"><i class="st-busy"></i>' + (LANG === 'ko' ? '출동' : (LANG === 'zh' ? '出勤' : LANG === 'ja' ? '出動' : 'Dispatch')) + '</span>';
      return;
    }
    var lk = ['lgIdle', 'lgBusy', 'lgMove', 'lgHeavy', 'lgCrane', 'lgWarn'];
    var cls = ['st-idle', 'st-busy', 'st-move', 'st-heavy', 'st-crane', 'st-warn'];
    var h = '';
    for (var j = 0; j < lk.length; j++) h += '<span><i class="' + cls[j] + '"></i>' + esc(t(lk[j])) + '</span>';
    box.innerHTML = h;
  }
  function applyOffice() {
    if (!EL.root) return;
    var on = officeOn();
    EL.root.classList.toggle('rk914-office', on);
    try { if (S.open && on) document.documentElement.setAttribute('data-rk914-office', '1'); } catch (e0) {}
    var ab = EL.root.querySelector('.rkpb-roles button[data-role="adm"]');
    if (ab) ab.setAttribute('aria-hidden', on ? 'true' : 'false');
  }

  function paintBoardLang() {
    if (!EL.root) return;
    applyOffice();
    var set = function (sel, key) {
      var el = EL.root.querySelector(sel);
      if (el) el.textContent = t(key);
    };
    set('.rkpb-ttl b[data-k="title"]', 'title');
    set('.rkpb-top .rkpb-ttl small', S.role === 'adm' ? 'subAdm' : S.role === 'drv' ? 'subDrv' : 'sub');
    var rb = EL.root.querySelectorAll('.rkpb-roles button');
    if (rb[0]) rb[0].textContent = t('rGuest');
    if (rb[1]) rb[1].textContent = t('rDrv');
    if (rb[2]) rb[2].textContent = t('rAdm');
    var chips = EL.root.querySelectorAll('.rkpb-bottom .rkpb-chip');
    var keys = ['cNationS', 'cNearS', 'cCctvS', 'cCamS', 'cQuadS'];
    for (var i = 0; i < chips.length && i < keys.length; i++) {
      var ic = chips[i].querySelector('svg');
      chips[i].innerHTML = '';
      if (ic) chips[i].appendChild(ic);
      chips[i].appendChild(document.createTextNode(t(keys[i])));
    }
    var lg = EL.root.querySelectorAll('.rkpb-legend span');
    if (!officeOn()) {
      var lk = ['lgIdle', 'lgBusy', 'lgMove', 'lgHeavy', 'lgCrane', 'lgWarn'];
      for (var j = 0; j < lg.length && j < lk.length; j++) {
        var dot = lg[j].querySelector('i');
        lg[j].innerHTML = '';
        if (dot) lg[j].appendChild(dot);
        lg[j].appendChild(document.createTextNode(t(lk[j])));
      }
    } else { paintLegend(); }
    var mh = EL.mini ? EL.mini.querySelector('.rkpb-mini-hd') : null;
    if (mh) {
      var mm = mh.querySelector('b'), ms = mh.querySelector('span');
      if (mm) mm.textContent = t('cNation');
      if (ms) ms.textContent = LANG === 'ko' ? '톡 → 그 지역' : LANG === 'zh' ? '点击→该地区' : LANG === 'ja' ? 'タップ→地域' : 'tap → region';
    }
    set('#rkpb-cctv .rkpb-cc-hd b', 'ccTitle');
    set('#rkpb-cctv .rkpb-cc-foot .a', 'ccOpenApp');
    set('#rkpb-cctv .rkpb-cc-foot .b', 'btnClose');
    paintLangBtn();
    paintPins();
    if (S.drv.on) paintDrv();
  }

  /* ── 9-1. 클릭 처리 ─────────────────────────────────────────────────────── */
  function onBoardClick(ev) {
    var b = ev.target && ev.target.closest ? ev.target.closest('[data-act],[data-role]') : null;
    if (!b) return;
    var role = b.getAttribute('data-role');
    if (role) { ev.preventDefault(); setRole(role); return; }
    var a = b.getAttribute('data-act');
    if (!a) return;
    ev.preventDefault();
    if (a === 'lang') openLangSheet();
    else if (a === 'close') closeBoard();
    else if (a === 'full') toggleFull();
    else if (a === 'zin') zoomBy(1);
    else if (a === 'zout') zoomBy(-1);
    else if (a === 'cctv') openCctv(S.sel && S.sel.lat != null ? S.sel : (S.me || { lat: 37.5, lng: 127 }));
    else if (a === 'cctvclose') closeCctv();
    else if (a === 'cctvapp') openAppCctv();
    else if (a === 'cam') openCamera();
    else if (a === 'quad') toggleQuad();
    else if (a === 'nation') showNation();
    else if (a === 'near') goHere();
    else if (a === 'drvtoggle') drvToggle();
    else if (a === 'drvaccept') drvAccept();
    else if (a === 'drvarrive') drvArrive();
    else if (a === 'cardclose') hideCard();
    else if (a === 'go') callDispatch();
    else if (a === 'assign') assignNow();
    else if (a === 'tel') callTo(S.sel && S.sel.tel);
    else if (a === 'sms') smsTo(S.sel && S.sel.tel);
    else if (a === 'cam') openCamera();
  }

  function toast(msg) {
    if (!EL.toast) return;
    EL.toast.textContent = msg;
    EL.toast.classList.add('on');
    if (toast.t) clearTimeout(toast.t);
    toast.t = setTimeout(function () { try { EL.toast.classList.remove('on'); } catch (e) {} }, 2600);
  }

  /* ── 9-2. 역할 ─────────────────────────────────────────────────────────── */
  function setRole(r) {
    /* v914 — 관리자 사무실 모드에서는 «관리자» 탭이 없다(사장님 지시) — 열리지 않게 고객으로 둔다 */
    if (r === 'adm' && officeOn()) r = 'guest';
    if (r === 'adm' && !(typeof window.admKey === 'function' && window.admKey())) {
      toast(t('toastAdmLock'));
      /* v789 — «관리자» 탭은 무조건 잠금: 인증 창(핀 4자리 / RK 코드)을 띄우고,
         통과해 관리자 키가 생기면 그때 이 화면을 관리자 모드로 바꾼다. */
      try {
        if (typeof window.rkAdminWarn === 'function') window.rkAdminWarn();
        else if (typeof window.openAdminSheet === 'function') window.openAdminSheet();
      } catch (eA) {}
      armAdmWatch();
      return;
    }
    S.role = r === 'adm' ? 'adm' : r === 'drv' ? 'drv' : 'guest';
    var bs = EL.root.querySelectorAll('.rkpb-roles button');
    for (var i = 0; i < bs.length; i++) {
      var on = bs[i].getAttribute('data-role') === (S.role === 'drv' ? 'drv' : S.role === 'adm' ? 'adm' : 'guest');
      bs[i].classList.toggle('on', on);
    }
    EL.root.classList.toggle('rkpb-drvmode', S.role === 'drv');
    var sm = EL.root.querySelector('.rkpb-ttl small');
    if (sm) sm.textContent = S.role === 'adm' ? t('subAdm') : S.role === 'drv' ? t('subDrv') : t('sub');
    S.selPrv = '';
    toggleMiniBig(false);
    clearProvLayer(true);
    if (S.role === 'adm') {
      toast(t('toastAdmOk'));
      loadAdm(true);
      if (S.map) { S.map.setZoom(Math.max(S.map.getZoom(), 11)); }
    }
    if (S.role === 'drv') paintDrv();
    hideCard();
    paintPins();
    paintStatus();
  }

  /* v789 — 관리자 인증을 기다렸다가, 통과하면 그 자리에서 관리자 모드로 */
  var admWatchT = 0;
  function armAdmWatch() {
    if (admWatchT) return;
    var n = 0;
    admWatchT = setInterval(function () {
      n++;
      var k = '';
      try { k = (typeof window.admKey === 'function' && window.admKey()) || ''; } catch (e0) {}
      if (k) {
        try { clearInterval(admWatchT); } catch (e1) {}
        admWatchT = 0;
        setRole('adm');
        return;
      }
      if (n > 150) { try { clearInterval(admWatchT); } catch (e2) {} admWatchT = 0; }
    }, 600);
  }

  /* ── 9-3. 미니맵 톡 → 그 지역으로 점프 ─────────────────────────────────── */
  function onMiniClick(ev) {
    var p = ev.target && ev.target.closest ? ev.target.closest('[data-prv]') : null;
    if (p) {
      ev.preventDefault();
      var code = p.getAttribute('data-prv');
      jumpProv(code);
      return;
    }
    toggleMiniBig();
  }
  function jumpProv(code) {
    var g = null;
    for (var i = 0; i < GEO.length; i++) if (GEO[i].c === code) { g = GEO[i]; break; }
    if (!g) return;
    S.selPrv = code;
    var m = EL.mini.querySelector('svg');
    if (m) {
      var ps = m.querySelectorAll('[data-prv]');
      for (var j = 0; j < ps.length; j++) ps[j].classList.toggle('on', ps[j].getAttribute('data-prv') === code);
    }
    if (S.map) {
      /* v914 (149번 버그수정) — 지역을 누르면 그 지역으로 확대하되, 뒤로가기 1번 = 전국 보기로 되돌아오게
         히스토리 1겹('rkpb-prov')을 쌓아 둔다(LIFO). 이 겹이 없으면 뒤로가기가 곧바로 화면을 닫아
         다른 화면으로 튀었다. */
      if (!S.provLayer) {
        try { S.prevView = { c: S.map.getCenter(), z: S.map.getZoom() }; } catch (e0) { S.prevView = null; }
      }
      S.map.setView([g.lat, g.lng], 9, { animate: true });
      S.zoom = 9;
    }
    if (!S.provLayer) {
      S.provLayer = 1;
      try {
        if (typeof window.rkHistPushFn === 'function') window.rkHistPushFn('rkpb-prov', restoreProv);
        else { history.pushState({ rkpbProv: 1 }, ''); S.provHist = 1; }
      } catch (e1) {}
    } else {
      try { if (typeof window.rkHistPushFn === 'function') window.rkHistPushFn('rkpb-prov', restoreProv); } catch (e2) {}
    }
    hideCard();
    paintPins();
    loadInc(g.lat, g.lng, function () { paintPins(); });
    if (LANG === 'ko') toast(hubName(g) + ' 관제로 이동했습니다');
    else toast(hubName(g) + ' — ' + (LANG === 'zh' ? '已切换到该地区' : LANG === 'ja' ? 'の管制に移動しました' : 'dispatch moved'));
  }
  /* v914 — 지역 확대 1겹을 되돌린다: 선택 해제 + 직전(전국) 보기 복원 */
  function restoreProv() {
    if (!S.open) return;
    S.provLayer = 0; S.provHist = 0;
    S.selPrv = '';
    toggleMiniBig(false);
    if (S.map) {
      var pv = S.prevView;
      try {
        if (pv && pv.c && pv.z != null) { S.map.setView([pv.c.lat, pv.c.lng], pv.z, { animate: true }); S.zoom = pv.z; }
        else { S.map.setView([36.35, 127.8], 7, { animate: true }); S.zoom = 7; }
      } catch (e0) {}
    }
    S.prevView = null;
    hideCard();
    paintPins();
  }
  /* UI 로 전국 보기로 돌아갈 때(전국 버튼 등) — 쌓아 둔 지역 확대 겹도 함께 뺀다 */
  function clearProvLayer(silent) {
    if (!S.provLayer) return;
    S.provLayer = 0; S.prevView = null;
    if (silent) return;
    try {
      if (typeof window.rkHistWithdraw === 'function') window.rkHistWithdraw('rkpb-prov');
      else if (S.provHist) { S.provHist = 0; }
    } catch (e0) {}
  }
  function toggleMiniBig(force) {
    var big = force != null ? !!force : !EL.mini.classList.contains('big');
    if (big) {
      var g = null;
      if (S.selPrv) for (var i = 0; i < GEO.length; i++) if (GEO[i].c === S.selPrv) g = GEO[i];
      if (!big) return;
      EL.mini.innerHTML = '<div class="rkpb-mini-hd"><b>' + esc(t('cNation')) + ' — ' + (LANG === 'ko' ? '시·도를 톡 누르면 그 지역 상세로' : LANG === 'zh' ? '点击道市切换到该地区' : LANG === 'ja' ? '道・市をタップでその地域へ' : 'tap a province to jump') + '</b><span>' + esc(LANG === 'ko' ? '닫기' : 'close') + '</span></div>' + miniSvg(true);
      EL.mini.classList.add('big');
    } else {
      EL.mini.innerHTML = '<div class="rkpb-mini-hd"><b>' + esc(t('cNation')) + '</b><span>' + (LANG === 'ko' ? '톡 → 그 지역' : 'tap → region') + '</span></div>' + miniSvg(false);
      EL.mini.classList.remove('big');
    }
  }
  function showNation() {
    if (S.map) { S.map.setView([36.35, 127.8], 7, { animate: true }); S.zoom = 7; }
    S.selPrv = '';
    clearProvLayer(false);
    toggleMiniBig(true);
    hideCard();
    paintPins();
  }
  function goHere() {
    meNow(function (me) {
      if (!me) { toast(t('toastNoGeo')); return; }
      toggleMiniBig(false);
      if (S.map) { S.map.setView([me.lat, me.lng], 13, { animate: true }); S.zoom = 13; }
      hideCard();
      paintPins();
      loadInc(me.lat, me.lng, function () { paintPins(); paintStatus(); });
    });
  }

  /* ── 9-4. Leaflet 상세 지도 ────────────────────────────────────────────── */
  function loadLeaflet(cb) {
    if (window.L && window.L.map) { cb(true); return; }
    if (loadLeaflet.st === 2) { cb(false); return; }
    if (loadLeaflet.st === 1) { (loadLeaflet.q = loadLeaflet.q || []).push(cb); return; }
    loadLeaflet.st = 1; loadLeaflet.q = [cb];
    function fin(ok) {
      loadLeaflet.st = ok ? 3 : 2;
      var q = loadLeaflet.q || []; loadLeaflet.q = [];
      for (var i = 0; i < q.length; i++) { try { q[i](ok); } catch (e) {} }
    }
    if (!document.getElementById('rkpb-leaflet-css')) {
      var css = document.createElement('link');
      css.id = 'rkpb-leaflet-css'; css.rel = 'stylesheet';
      css.href = 'assets/vendor/leaflet/leaflet.css?v=820';
      document.head.appendChild(css);
    }
    var js = document.createElement('script');
    js.src = 'assets/vendor/leaflet/leaflet.js?v=820';
    js.onload = function () { fin(!!(window.L && window.L.map)); };
    js.onerror = function () { fin(false); };
    document.head.appendChild(js);
    setTimeout(function () { if (loadLeaflet.st === 1) fin(!!(window.L && window.L.map)); }, 8000);
  }

  function ensureMap(cb) {
    if (S.map) { cb(true); return; }
    loadLeaflet(function (ok) {
      if (!ok) { cb(false); return; }
      try {
        var host = EL.map;
        var start = S.me ? [S.me.lat, S.me.lng] : [36.35, 127.8];
        var m = L.map(host, {
          center: start, zoom: S.me ? 12 : 7, zoomControl: false, attributionControl: false,
          doubleClickZoom: false, tap: true, preferCanvas: true, worldCopyJump: true
        });
        /* v859 마무리 — CARTO dark_all 이 이제 API KEY REQUIRED 워터마크(200 · 2.5KB 플레이스홀더)를 돌려줘 지도가 안 보임(실측) →
           키 없는 Esri Canvas/World_Dark_Gray_Base 로 복원(현재 200 정상 확인). 간헐 503 이면 4장 실패 시 OSM 야간 반전으로 자동 폴백 */
        var dark = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}', {
          maxZoom: 18, crossOrigin: true
        }).addTo(m);
        var terrs = 0;
        dark.on('tileerror', function () {
          terrs++;
          if (terrs !== 4) return;
          /* 판이 안 열리면 OSM 사본을 뒤집어 야간으로 쓴다 */
          try {
            host.classList.add('rkpb-osm');
            m.removeLayer(dark);
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true }).addTo(m);
          } catch (eT) {}
        });
        S.map = m;
        S.layerPrv = L.layerGroup().addTo(m);
        S.layerRoad = L.layerGroup().addTo(m);
        S.layer = L.layerGroup().addTo(m);
        drawProv(m);
        drawRoads(m);
        m.on('dblclick', function () { toggleFull(); });
        m.on('zoomend', function () { S.zoom = m.getZoom(); paintStatus(); });
        m.on('moveend', function () { paintStatus(); });
        setTimeout(function () { try { m.invalidateSize(); } catch (e) {} }, 260);
        cb(true);
      } catch (e) { cb(false); }
    });
  }
  function drawRing(m) {
    if (!m) return;
    /* v914 — 관리자 사무실(관제 모니터)에서는 내 위치 핀·동심원을 그리지 않는다 */
    if (officeOn()) {
      try {
        if (S.meMark) { m.removeLayer(S.meMark); S.meMark = null; }
        if (S.ring) { m.removeLayer(S.ring); S.ring = null; }
        if (S.ring2) { m.removeLayer(S.ring2); S.ring2 = null; }
      } catch (e0) {}
      return;
    }
    if (!S.me) return;
    try {
      /* v782 — 내 위치: 하늘색 점 대신 «3D 레키 마커»(LIVE TV → 내 위치 지도와 같은 그림)
         + 어두운 야간 관제판에서 앞 헤드라이트 부채꼴 빍과 경광등 불빍(은은하게) */
      if (S.meMark) { m.removeLayer(S.meMark); S.meMark = null; }
      S.meMark = L.marker([S.me.lat, S.me.lng], {
        icon: L.divIcon({
          className: 'rkpb-mewrap rkh3-mewrap', iconSize: [80, 98], iconAnchor: [40, 84], zIndexOffset: 1200,
          html: '<span class="rkpb-mepin rkh3-mepin">'
            + '<span class="rkh3-cone" aria-hidden="true"></span>'
            + '<img src="assets/rk-v909-pin.svg?v=910" width="160" height="160" alt="" decoding="async" onerror="this.onerror=null;this.src=\'assets/rk-v909-pin.svg?v=910\'">'
            + '<span class="rkh3-beacon" aria-hidden="true"></span>'
            + '<b>' + esc(LANG === 'ko' ? '내 위치' : LANG === 'zh' ? '我的位置' : LANG === 'ja' ? '現在地' : 'You') + '</b>'
            + '</span>'
        })
      }).addTo(m);
      if (S.ring) { m.removeLayer(S.ring); S.ring = null; }
      S.ring = L.circle([S.me.lat, S.me.lng], {
        radius: 2000, color: 'rgba(56,189,248,.9)', weight: 1.7, dashArray: '4 7',
        fillColor: 'rgba(56,189,248,.07)', fillOpacity: 1, interactive: false
      }).addTo(m);
      if (S.ring2) { m.removeLayer(S.ring2); }
      S.ring2 = L.circle([S.me.lat, S.me.lng], {
        radius: 700, color: 'rgba(147,224,255,.78)', weight: 1.4, dashArray: '3 5',
        fillColor: 'rgba(125,211,252,.07)', fillOpacity: 1, interactive: false
      }).addTo(m);
    } catch (e) {}
  }
  function drawProv(m) {
    if (!S.layerPrv) return;
    S.layerPrv.clearLayers();
    for (var i = 0; i < GEO.length; i++) {
      var g = GEO[i];
      for (var j = 0; j < g.r.length; j++) {
        var latlngs = g.r[j].map(function (p) { return [p[1], p[0]]; });
        try {
          L.polygon(latlngs, {
            color: S.selPrv === g.c ? 'rgba(125,211,252,.95)' : 'rgba(56,189,248,.42)',
            weight: S.selPrv === g.c ? 1.6 : 0.8, dashArray: '4 6', fill: false, interactive: false
          }).addTo(S.layerPrv);
        } catch (e) {}
      }
    }
  }
  function drawRoads(m) {
    if (!S.layerRoad) return;
    S.layerRoad.clearLayers();
    for (var i = 0; i < ROADS.length; i++) {
      var pts = ROADS[i][1].map(function (p) { return [p[1], p[0]]; });
      try { L.polyline(pts, { color: 'rgba(148,163,184,.30)', weight: 2.2, interactive: false }).addTo(S.layerRoad); } catch (e) {}
    }
  }

  function pinIcon(status, big) {
    var cls = 'st-' + (status || 'idle');
    return L.divIcon({
      className: 'rkpb-pinwrap',
      iconSize: [0, 0], iconAnchor: [0, 0],
      html: '<span class="rkpb-pin ' + cls + '" style="--s:' + (big ? 1.25 : 1) + '"><i></i><b></b></span>'
    });
  }
  function paintPins() {
    if (!S.map || !S.layer) return;
    S.layer.clearLayers();
    var off = officeOn();
    if (off) drawRing(S.map);   /* office: 내 위치 핀·링 제거 */
    var list = pinsNow();
    for (var i = 0; i < list.length; i++) {
      (function (it) {
        var mk;
        try {
          mk = L.marker([it.lat, it.lng], { icon: pinIcon(it.status, off || it.status !== 'hub'), keyboard: false, riseOnHover: true }).addTo(S.layer);
        } catch (e) { return; }
        mk.on('click', function () { selectPin(it); });
        if ((it.src === 'net' || off) && S.map && (off || S.map.getZoom() >= 10)) {
          try { mk.bindTooltip(it.name || it.where || '', { className: 'rkpb-tip', direction: 'top', offset: [0, -6], opacity: .95 }); } catch (eT) {}
        }
      })(list[i]);
    }
    paintStatus();
  }

  /* 지금 지도에 뜰 핀 목록 — 실시간 · (관리자)명부 · 돌발 · 관제망 */
  function pinsNow() {
    var out = [], i;
    var off = officeOn();   /* v914 관리자 사무실: 빨간 핀(출동)만 남긴다 */
    /* ① 실시간 송출(기사가 위치를 켠 곳) — office는 빨간 핀 하나로 통일 */
    for (i = 0; i < S.feed.length; i++) {
      var v = S.feed[i];
      var st = off ? 'busy' : (v.status || 'idle');
      out.push({
        id: 'live-' + (v.id || i), kind: 'live', src: 'live', lat: +v.lat, lng: +v.lng, status: st,
        name: v.name || '', plate: v.plate || '', tel: v.tel || '', area: v.area || '',
        kindTxt: v.kindTxt || '', at: v.at || 0,
        where: whereText(+v.lat, +v.lng), mine: !!(v.mine)
      });
    }
    if (off) return out;
    /* ② 4984 — 등록 명부(이름·번호판·연락처). 좌표는 등록 주소의 거점 기준 */
    if (S.role === 'adm') {
      for (i = 0; i < S.admItems.length; i++) {
        var a = S.admItems[i];
        if (!a.lat) continue;
        if (S.selPrv) {
          var g = null;
          for (var j = 0; j < GEO.length; j++) if (GEO[j].c === S.selPrv) g = GEO[j];
          if (g && a.hub && a.hub.g && a.hub.g !== g.c && km(a.lat, a.lng, g.lat, g.lng) > 60) continue;
        }
        out.push({
          id: 'reg-' + (a.id || i), kind: 'reg', src: 'reg', lat: a.lat, lng: a.lng,
          status: a.is_driver ? 'heavy' : 'idle', name: a.name, plate: a.plate, tel: a.tel,
          kindTxt: (a.kind || '') + (a.vclass ? ' · ' + a.vclass : ''), area: a.addr,
          where: hubName(a.hub) + ' ' + (LANG === 'ko' ? '등록 거점' : 'registered hub')
        });
      }
    }
    /* ③ 도로 돌발 */
    for (i = 0; i < S.inc.length; i++) {
      var it = S.inc[i];
      out.push({
        id: 'inc-' + i, kind: 'inc', src: 'its', lat: it.lat, lng: it.lng, status: 'warn',
        title: it.title, road: it.road, where: (it.road || '') + ' ' + (it.title || '')
      });
    }
    /* ④ 관제망 거점 — 전국 커버리지(실시간 대기 아님) */
    var near = S.me;
    for (i = 0; i < HUBS.length; i++) {
      var h = HUBS[i];
      if (S.selPrv) {
        var gg = null;
        for (var k = 0; k < GEO.length; k++) if (GEO[k].c === S.selPrv) gg = GEO[k];
        if (gg && h.g && h.g !== gg.c) continue;
      }
      if (!S.selPrv && near && S.zoom >= 11 && km(near.lat, near.lng, h.lat, h.lng) > 60) continue;
      out.push({
        id: 'hub-' + i, kind: 'hub', src: 'net', lat: h.lat, lng: h.lng, status: 'hub',
        name: hubName(h), where: whereText(h.lat, h.lng)
      });
    }
    return out;
  }

  function paintStatus() {
    if (!EL.status) return;
    var live = 0, reg = 0, hb = 0;
    for (var i = 0; i < S.feed.length; i++) live++;
    if (officeOn()) {
      /* v914 — 관리자 사무실: «실시간 출동» 한 칸만 */
      EL.status.innerHTML = '<span class="' + (live ? '' : 'calm') + '">' + (LANG === 'ko' ? '실시간 출동' : t('stLive')) + ' ' + live + '</span>';
      return;
    }
    if (S.role === 'adm') reg = S.admItems.length;
    for (var j = 0; j < HUBS.length; j++) hb++;
    var inc = S.inc.length;
    var parts = [];
    parts.push('<span class="' + (live ? '' : 'calm') + '">' + t('stLive') + ' ' + live + '</span>');
    if (S.role === 'adm') parts.push('<span>' + (LANG === 'ko' ? '등록 회원' : LANG === 'zh' ? '注册会员' : LANG === 'ja' ? '登録会員' : 'members') + ' ' + reg + '</span>');
    parts.push('<span class="calm">' + t('stNet') + ' ' + hb + '</span>');
    if (inc) parts.push('<span class="warn">' + t('stWarn') + ' ' + inc + '</span>');
    EL.status.innerHTML = parts.join('');
  }

  /* ── 9-5. 핀 정보 카드 ─────────────────────────────────────────────────── */
  function selectPin(it) {
    S.sel = it;
    var masked = S.role !== 'adm' && it.src !== 'net';
    var lat = it.lat, lng = it.lng;
    if (masked) { var m2 = maskLL(lat, lng, it.id, 1, 2); lat = m2.lat; lng = m2.lng; }
    var dotCls = it.status === 'warn' ? 'st-warn' : it.status === 'hub' ? 'st-heavy' : 'st-' + it.status;
    var statusTxt = it.status === 'warn' ? t('lgWarn') : it.status === 'hub' ? t('stNet')
      : it.status === 'busy' ? t('lgBusy') : it.status === 'move' ? t('lgMove')
        : it.status === 'heavy' ? t('lgHeavy') : it.status === 'crane' ? t('lgCrane') : t('lgIdle');
    var pinTitle = it.where || hubName(nearestHub(lat, lng).hub);
    if (it.kind === 'inc') {
      var nr = nearestRoad(it.lat, it.lng);
      var nh = nearestHub(it.lat, it.lng).hub;
      pinTitle = (nr && nr.km < 8 ? nr.name + ' ' : '') + hubName(nh) + (LANG === 'ko' ? ' 부근' : LANG === 'zh' ? '附近' : LANG === 'ja' ? ' 付近' : ' area');
    }
    var html = '<div class="rkpb-cd-hd"><span class="rkpb-cd-dot ' + dotCls + '"></span>'
      + '<b>' + esc(pinTitle) + '</b>'
      + '<button type="button" class="rkpb-cd-x" data-act="cardclose" aria-label="' + esc(t('btnClose')) + '">' + SVG.x + '</button></div>'
      + '<p class="rkpb-cd-sub">' + esc(statusTxt) + (it.src === 'net' ? ' · ' + esc(t('stNet')) : '') + '</p>';

    var meta = [];
    if (it.kind === 'inc') {
      meta.push('<span>' + esc(it.road || '') + '</span>');
      if (it.title) meta.push('<span>' + esc(it.title) + '</span>');
    } else if (S.role === 'adm') {
      if (it.name) meta.push((LANG === 'ko' ? '상호·기사 ' : 'Name ') + '<b>' + esc(it.name) + '</b>');
      if (it.plate) meta.push((LANG === 'ko' ? '번호판 ' : 'Plate ') + '<b>' + esc(it.plate) + '</b>');
      if (it.tel) meta.push((LANG === 'ko' ? '연락처 ' : 'Tel ') + '<b>' + esc(it.tel) + '</b>');
      meta.push((LANG === 'ko' ? '실좌표 ' : 'GPS ') + '<b>' + Number(it.lat).toFixed(4) + ', ' + Number(it.lng).toFixed(4) + '</b>');
      if (it.kindTxt) meta.push('<span>' + esc(it.kindTxt) + '</span>');
      if (it.at) meta.push((LANG === 'ko' ? '수신 ' : 'At ') + new Date(it.at).toLocaleTimeString());
    } else {
      if (it.kindTxt) meta.push('<span>' + esc(it.kindTxt) + '</span>');
      meta.push((LANG === 'ko' ? '위치 ' : 'Where ') + '<b>' + esc(hubName(nearestHub(lat, lng).hub)) + ' ' + (LANG === 'ko' ? '부근' : '') + '</b>');
      meta.push('<span>' + (LANG === 'ko' ? '약 ' : '~') + distTxt(nearestHub(lat, lng).km) + '</span>');
    }
    if (meta.length) html += '<div class="rkpb-cd-meta">' + meta.join('') + '</div>';

    if (it.src === 'net') html += '<p class="rkpb-cd-note">' + esc(t('cardHub')) + '</p>';
    else if (masked) html += '<p class="rkpb-cd-note">' + esc(t('cardMasked')) + '</p>';
    else if (it.src === 'reg') html += '<p class="rkpb-cd-note">' + (LANG === 'ko' ? '등록 주소 기준 거점 — 기사님이 위치를 켜면 실제 좌표로 바뀝니다.' : LANG === 'zh' ? '以登记地址为准 — 司机共享位置后显示实际坐标。' : LANG === 'ja' ? '登録住所の拠点 — 位置送信オンで実座標に変わります。' : 'Registered address hub — exact GPS once the driver shares location.') + '</p>';

    var btns = '';
    if (it.kind === 'inc') {
      btns += '<button type="button" class="cam" data-act="cctv">' + SVG.cctv + esc(t('btnCctv')) + '</button>';
      btns += '<button type="button" class="go" data-act="go">' + SVG.phone + esc(t('btnGo')) + '</button>';
    } else if (S.role === 'adm') {
      btns += '<button type="button" class="adm" data-act="assign">' + SVG.shield + esc(t('btnAssign')) + '</button>';
      if (it.tel) {
        btns += '<button type="button" class="ghost" data-act="tel">' + SVG.phone + esc(t('btnTel')) + '</button>';
        btns += '<button type="button" class="ghost" data-act="sms">' + SVG.sms + esc(t('btnSms')) + '</button>';
      }
    } else {
      btns += '<button type="button" class="go" data-act="go">' + SVG.phone + esc(t('btnGo')) + '</button>';
      btns += '<button type="button" class="cam" data-act="cctv">' + SVG.cctv + esc(t('btnCctv')) + '</button>';
    }
    html += '<div class="rkpb-cd-btns">' + btns + '</div>';
    EL.card.innerHTML = html;
    EL.card.classList.add('on');
    if (S.map) {
      try { S.map.panTo([lat, lng], { animate: true, duration: .4 }); } catch (e) {}
    }
  }
  function hideCard() { if (EL.card) EL.card.classList.remove('on'); S.sel = null; }

  function callDispatch() {
    var v = (window.custLoad && window.custLoad()) || {};
    var tel = '15994984';
    try {
      if (window.openCallAsk) { window.openCallAsk(); return; }
    } catch (e) {}
    try { location.href = 'tel:' + tel; } catch (e2) {}
  }
  function callTo(tel) {
    var d = String(tel || '').replace(/[^0-9+]/g, '');
    if (!d) return;
    try { location.href = 'tel:' + d; } catch (e) {}
  }
  function smsTo(tel) {
    var d = String(tel || '').replace(/[^0-9]/g, '');
    if (!d) return;
    try { location.href = 'sms:' + d; } catch (e) {}
  }
  function assignNow() {
    var it = S.sel;
    if (!it) return;
    if (!S.admItems.length) { loadAdm(true); toast(LANG === 'ko' ? '등록 명부를 불러오는 중입니다…' : 'Loading members…'); return; }
    var best = [], i;
    for (i = 0; i < S.admItems.length; i++) {
      var a = S.admItems[i];
      if (!a.tel) continue;
      best.push({ a: a, d: km(it.lat, it.lng, a.lat || it.lat, a.lng || it.lng) });
    }
    best.sort(function (x, y) { return x.d - y.d; });
    best = best.slice(0, 3);
    var html = '<div class="rkpb-cd-hd"><span class="rkpb-cd-dot st-heavy"></span><b>' + esc(LANG === 'ko' ? '즉시 배차 — 가까운 회원' : 'Dispatch — nearest members') + '</b>'
      + '<button type="button" class="rkpb-cd-x" data-act="cardclose">' + SVG.x + '</button></div>';
    for (i = 0; i < best.length; i++) {
      var b = best[i];
      html += '<div class="rkpb-cd-meta" style="align-items:center;gap:8px;padding:5px 0;border-top:1px solid rgba(125,211,252,.14)">'
        + '<b>' + esc(b.a.name || b.a.tel) + '</b><span>' + esc(b.a.plate || '') + '</span><span>' + esc(b.a.tel) + '</span>'
        + '<span style="margin-left:auto;display:flex;gap:4px">'
        + '<button type="button" class="rkpb-chip" style="height:28px" onclick="location.href=\'tel:' + esc(b.a.tel.replace(/[^0-9]/g, '')) + '\'">' + esc(t('btnTel')) + '</button>'
        + '<button type="button" class="rkpb-chip" style="height:28px" onclick="location.href=\'sms:' + esc(b.a.tel.replace(/[^0-9]/g, '')) + '\'">' + esc(t('btnSms')) + '</button>'
        + '</span></div>';
    }
    if (!best.length) html += '<p class="rkpb-cd-note">' + esc(LANG === 'ko' ? '등록된 회원 연락처가 없습니다.' : 'No registered member contact.') + '</p>';
    EL.card.innerHTML = html;
    EL.card.classList.add('on');
  }

  /* ── 9-6. 기사 모드 — 송출·수락·도착·자동 회수 ──────────────────────────── */
  function paintDrv() {
    if (!EL.root) return;
    var st = $('rkpb-drvst'), btn = $('rkpb-drvbtn');
    if (!st || !btn) return;
    if (S.drv.st === 'accepted') st.textContent = LANG === 'ko' ? '출동 수락 — 이동하면 자동으로 「이동중」' : 'Accepted — moves to “en route”';
    else if (S.drv.st === 'arrived') st.textContent = LANG === 'ko' ? '도착 — 다음 출동을 기다립니다' : 'Arrived — waiting for the next job';
    else if (S.drv.st === 'moving') st.textContent = LANG === 'ko' ? '이동중 — 현장으로 가는 중' : 'En route';
    else st.textContent = S.drv.on ? t('dOn') : t('dOff');
    btn.textContent = S.drv.on ? (LANG === 'ko' ? '송출 끄기' : LANG === 'zh' ? '停止共享' : LANG === 'ja' ? '送信停止' : 'Stop') : (LANG === 'ko' ? '위치 송출' : LANG === 'zh' ? '位置共享' : LANG === 'ja' ? '位置送信' : 'Share');
    btn.classList.toggle('off', !S.drv.on);
    var ab = EL.root.querySelector('[data-act="drvaccept"]'), rb = EL.root.querySelector('[data-act="drvarrive"]');
    if (ab) {
      ab.textContent = LANG === 'ko' ? '출동 수락' : LANG === 'zh' ? '接单' : LANG === 'ja' ? '受諾' : 'Accept';
      ab.classList.toggle('on', S.drv.st === 'accepted' || S.drv.st === 'moving');
    }
    if (rb) {
      rb.textContent = LANG === 'ko' ? '도착 안내' : LANG === 'zh' ? '到达' : LANG === 'ja' ? '到着' : 'Arrived';
      rb.classList.toggle('on', S.drv.st === 'arrived');
    }
  }
  function myStatus() {
    if (S.drv.st === 'accepted') return 'move';
    if (S.drv.st === 'arrived') return 'idle';
    if (S.drv.st === 'moving') return 'busy';
    return 'idle';
  }
  function drvToggle() {
    if (S.drv.on) {
      S.drv.on = 0; S.drv.st = 'idle';
      if (S.drv.timer) { clearInterval(S.drv.timer); S.drv.timer = 0; }
      if (S.drv.watch) { clearInterval(S.drv.watch); S.drv.watch = 0; }
      S.feed = S.feed.filter(function (v) { return !v.mine; });
      saveFeed(); paintPins(); paintDrv();
      toast(LANG === 'ko' ? '위치 송출을 껐습니다.' : 'Location sharing stopped.');
      return;
    }
    meNow(function (me) {
      if (!me) { toast(t('toastNoGeo')); return; }
      S.drv.on = 1; S.drv.lat = me.lat; S.drv.lng = me.lng; S.drv.lastAt = Date.now();
      S.drv.at = Date.now();
      drvSend();
      if (S.drv.timer) clearInterval(S.drv.timer);
      S.drv.timer = setInterval(drvSend, 20000);
      if (S.drv.watch) clearInterval(S.drv.watch);
      S.drv.watch = setInterval(drvWatch, 15000);
      if (S.map) { try { S.map.setView([me.lat, me.lng], 14, { animate: true }); } catch (e) {} }
      paintDrv(); paintPins();
      toast(t('toastFeed'));
    });
  }
  function locCode() {
    var c = lsGet(LOCCODE_KEY, '');
    if (!/^[0-9]{4,6}$/.test(c)) {
      c = '';
      for (var i = 0; i < 5; i++) c += String(Math.floor(Math.random() * 10));
      lsSet(LOCCODE_KEY, c);
    }
    return c;
  }
  function drvSend() {
    if (!S.drv.on) return;
    function send(p) {
      if (p && p.lat) {
        var moved = km(S.drv.lat, S.drv.lng, p.lat, p.lng) * 1000;
        if (moved > MOVE_M && S.drv.st === 'accepted') S.drv.st = 'moving';
        if (moved > MOVE_M) S.drv.lastAt = Date.now();
        S.drv.lat = p.lat; S.drv.lng = p.lng;
      }
      if (S.drv.lat == null) return;
      var v = {
        id: 'me-' + locCode(), mine: 1, lat: +S.drv.lat, lng: +S.drv.lng, status: myStatus(),
        name: LANG === 'ko' ? '내 차량' : 'My vehicle', at: Date.now(), src: 'live'
      };
      feedPut(v);
      if (S.role === 'drv' || S.open) paintPins();
      paintDrv();
      try {
        var code = locCode();
        var body = JSON.stringify({ code: code, role: 'driver', lat: v.lat, lng: v.lng, acc: 15, ts: Date.now() });
        fetch(LOCAPI + '/update', { method: 'POST', mode: 'cors', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: body })['catch'](function () {});
      } catch (e) {}
    }
    if (navigator.geolocation) {
      try {
        navigator.geolocation.getCurrentPosition(function (p) {
          send({ lat: p.coords.latitude, lng: p.coords.longitude });
        }, function () { send(null); }, { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 });
      } catch (e) { send(null); }
    } else send(null);
  }
  function drvWatch() {
    if (!S.drv.on || S.drv.st !== 'accepted') return;
    var idle = Date.now() - (S.drv.lastAt || S.drv.at || Date.now());
    if (idle > RECALL_MS) {
      S.drv.st = 'idle';
      feedPut({ id: 'me-' + locCode(), mine: 1, lat: S.drv.lat, lng: S.drv.lng, status: 'idle', name: LANG === 'ko' ? '내 차량' : 'My vehicle', at: Date.now() });
      paintPins(); paintDrv();
      toast(t('dRecall'));
      try {
        var log = lsJson(RECALL_KEY, []);
        log.push({ at: Date.now(), lat: S.drv.lat, lng: S.drv.lng });
        lsSet(RECALL_KEY, JSON.stringify(log.slice(-20)));
      } catch (e) {}
    }
  }
  function drvAccept() {
    S.drv.st = 'accepted'; S.drv.at = Date.now(); S.drv.lastAt = Date.now();
    paintDrv(); drvSend();
    toast(LANG === 'ko' ? '출동을 수락했습니다 — 3분 안에 움직이지 않으면 자동 회수됩니다.' : 'Dispatch accepted — returns automatically if you do not move for 3 minutes.');
  }
  function drvArrive() { S.drv.st = 'arrived'; paintDrv(); drvSend(); toast(LANG === 'ko' ? '도착 안내를 보냈습니다.' : 'Arrival notice sent.'); }

  /* ── 9-7. CCTV ─────────────────────────────────────────────────────────── */
  function openCctv(pt) {
    var p = pt || S.sel || S.me || { lat: 37.5, lng: 127 };
    if (p.lat == null) { toast(t('toastNoGeo')); return; }
    if (!S.role || S.role !== 'adm') { var m = maskLL(p.lat, p.lng, 'cctv', 1, 2); }
    var lat = S.role === 'adm' ? p.lat : maskLL(p.lat, p.lng, 'cctv', 1, 2).lat;
    var lng = S.role === 'adm' ? p.lng : maskLL(p.lat, p.lng, 'cctv', 1, 2).lng;
    EL.cctv.classList.add('on');
    S.cctvOpen = 1;
    var sub = EL.cctv.querySelector('#rkpb-ccsub');
    if (sub) sub.textContent = t('ccNear');
    var msg = EL.cctv.querySelector('#rkpb-ccmsg');
    if (msg) { msg.hidden = false; msg.textContent = t('ccLoading'); }
    var list = EL.cctv.querySelector('#rkpb-cclist');
    if (list) list.innerHTML = '';
    stopVideo();
    loadCams(lat, lng, function (items, why) {
      S.cams = items || [];
      if (msg) {
        if (!items.length) {
          msg.hidden = false;
          msg.textContent = why === 'quota' ? t('ccQuota') : t('ccEmpty');
        } else msg.hidden = true;
      }
      if (list) {
        list.innerHTML = (items || []).slice(0, 12).map(function (it, i) {
          return '<button type="button" class="rkpb-cc-item' + (i === 0 ? ' on' : '') + '" data-ci="' + i + '">'
            + '<b>' + esc(shortCam(it.name)) + '</b><i>' + (it.distKm != null ? distTxt(it.distKm) : '') + '</i></button>';
        }).join('');
      }
      if (items && items.length) playCam(items[0]);
      /* 4분할 CCTV 칸도 같은 목록을 쓴다 */
      var qv = $('rkpb-qv'), qm = $('rkpb-qmsg');
      if (qv && S.quad) {
        if (items && items.length) { if (qm) qm.hidden = true; playQuadCam(items[0]); }
        else if (qm) { qm.hidden = false; qm.textContent = why === 'quota' ? t('ccQuota') : t('ccEmpty'); }
      }
    });
  }
  function shortCam(n) {
    var s = String(n || '').replace(/\s*\(.*?\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
    return s.length > 18 ? s.slice(0, 18) + '…' : s;
  }
  function closeCctv() {
    EL.cctv.classList.remove('on');
    S.cctvOpen = 0;
    stopVideo();
  }
  var HLSQ = 0;
  function loadHls(cb) {
    if (window.Hls) { cb(); return; }
    if (HLSQ) { HLSQ.push(cb); return; }
    HLSQ = [cb];
    var s = document.createElement('script');
    s.src = 'assets/hls.min.js?v=557';
    s.onload = function () { var q = HLSQ; HLSQ = 0; for (var i = 0; i < q.length; i++) { try { q[i](); } catch (e) {} } };
    s.onerror = function () { HLSQ = 0; };
    document.head.appendChild(s);
  }
  var VIDS = { main: null, quad: null };
  function playCam(it) {
    var v = $('rkpb-ccv');
    if (!v || !it) return;
    stopVideo();
    var tag = $('rkpb-cctag');
    if (tag) tag.textContent = shortCam(it.name);
    startStream(v, it, 'main');
    var bs = EL.cctv.querySelectorAll('[data-ci]');
    for (var i = 0; i < bs.length; i++) {
      bs[i].classList.toggle('on', +bs[i].getAttribute('data-ci') === S.cams.indexOf(it));
      (function (b, ix) {
        b.onclick = function (ev) { ev.preventDefault(); var c = S.cams[ix]; if (c) playCam(c); };
      })(bs[i], +bs[i].getAttribute('data-ci'));
    }
  }
  function playQuadCam(it) {
    var v = $('rkpb-qv');
    if (!v || !it) return;
    try { if (VIDS.quad && VIDS.quad.hls) { VIDS.quad.hls.destroy(); } } catch (e) {}
    VIDS.quad = { hls: null };
    startStream(v, it, 'quad');
  }
  function startStream(v, it, key) {
    var stream = it.stream || (API + '/api/cctv/stream?url=' + encodeURIComponent(it.url || ''));
    try { v.muted = true; v.pause(); v.removeAttribute('src'); v.load(); } catch (e) {}
    if (it.kind && it.kind !== 'hls') {
      try { v.src = stream; var p = v.play(); if (p && p.catch) p.catch(function () {}); } catch (e2) {}
      return;
    }
    loadHls(function () {
      if (!window.Hls || !Hls.isSupported()) {
        try { v.src = stream; var p3 = v.play(); if (p3 && p3.catch) p3.catch(function () {}); } catch (e4) {}
        return;
      }
      try {
        var h = new Hls({ enableWorker: true, maxBufferLength: 20, liveSyncDurationCount: 4, manifestLoadingTimeOut: 12000, fragLoadingTimeOut: 20000 });
        VIDS[key] = { hls: h };
        h.on(Hls.Events.MANIFEST_PARSED, function () { try { v.play(); } catch (e5) {} });
        h.attachMedia(v);
        h.loadSource(stream);
      } catch (e6) {
        try { v.src = stream; v.play().catch(function () {}); } catch (e7) {}
      }
    });
  }
  function stopVideo() {
    var v = $('rkpb-ccv');
    if (v) { try { if (VIDS.main && VIDS.main.hls) VIDS.main.hls.destroy(); } catch (e) {} try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e2) {} }
    VIDS.main = null;
  }
  function openAppCctv() {
    closeBoard();
    setTimeout(function () {
      try {
        if (window.rkCctvCh && window.rkCctvCh.open) { window.rkCctvCh.open(); return; }
        if (window.rkCctvOpen) { window.rkCctvOpen({}); return; }
        if (window.rkCctvGuide) { window.rkCctvGuide(); return; }
      } catch (e) {}
    }, 240);
  }

  /* ── 9-8. 만능 카메라 ──────────────────────────────────────────────────── */
  function openCamera() {
    closeBoard();
    setTimeout(function () {
      try { if (window.rkCamOpen) { window.rkCamOpen('photo'); return; } } catch (e) {}
      try { if (window.openVisionSheet) window.openVisionSheet(); } catch (e2) {}
    }, 240);
  }

  /* ── 9-9. 4종 한방(2×2) ───────────────────────────────────────────────── */
  function toggleQuad(force) {
    var on = force != null ? !!force : !S.quad;
    S.quad = on ? 1 : 0;
    EL.root.classList.toggle('rkpb-quadmode', on);
    if (on) {
      hideCard(); closeCctv();
      if (EL.miniCell && !EL.miniCell.querySelector('.rkpb-mini')) {
        var mini = ce('div', 'rkpb-mini q');
        mini.innerHTML = '<div class="rkpb-mini-hd"><b>' + esc(t('cNation')) + '</b></div>' + miniSvg(false);
        mini.addEventListener('click', function (ev) {
          var p = ev.target.closest ? ev.target.closest('[data-prv]') : null;
          if (p) { ev.preventDefault(); jumpProv(p.getAttribute('data-prv')); }
        });
        EL.miniCell.appendChild(mini);
      }
      /* 상세 지도 칸으로 지도를 옮긴다 */
      ensureMap(function (ok) {
        if (!ok) return;
        try {
          if (EL.mapCell && EL.map.parentNode !== EL.mapCell) EL.mapCell.appendChild(EL.map);
          setTimeout(function () {
            try {
              S.map.invalidateSize({ pan: false });
              var c = S.me ? [S.me.lat, S.me.lng] : [36.35, 127.8];
              S.map.setView(c, 12, { animate: false });
              S.map.invalidateSize({ pan: false });
            } catch (e) {}
          }, 140);
          setTimeout(function () { try { S.map.invalidateSize({ pan: false }); } catch (e) {} }, 700);
        } catch (e) {}
      });
      quadCams();
      toast(t('toastQuad'));
    } else {
      try {
        if (EL.map && EL.map.parentNode !== EL.root) { EL.root.insertBefore(EL.map, EL.root.firstChild); }
        setTimeout(function () { try { S.map.invalidateSize(); } catch (e) {} }, 120);
      } catch (e) {}
      stopQuadVideo();
      paintPins();
    }
  }
  function quadCams() {
    var p = S.sel || S.me || { lat: 37.5, lng: 127 };
    var lat = S.role === 'adm' ? p.lat : maskLL(p.lat, p.lng, 'qtv', 1, 2).lat;
    var lng = S.role === 'adm' ? p.lng : maskLL(p.lat, p.lng, 'qtv', 1, 2).lng;
    var qm = $('rkpb-qmsg');
    if (qm) { qm.hidden = false; qm.textContent = t('ccLoading'); }
    loadCams(lat, lng, function (items, why) {
      S.cams = items || [];
      var qv = $('rkpb-qv');
      if (items && items.length && qv) {
        if (qm) qm.hidden = true;
        playQuadCam(items[0]);
      } else if (qm) {
        qm.hidden = false;
        qm.textContent = why === 'quota' ? t('ccQuota') : t('ccEmpty');
      }
    });
    /* 칸에 옮긴 지도 크기 다시 재기 */
    [140, 420, 900].forEach(function (ms) {
      setTimeout(function () { try { if (S.map) S.map.invalidateSize(); } catch (e) {} }, ms);
    });
  }
  function stopQuadVideo() {
    var v = $('rkpb-qv');
    if (v) { try { if (VIDS.quad && VIDS.quad.hls) VIDS.quad.hls.destroy(); } catch (e) {} try { v.pause(); v.removeAttribute('src'); v.load(); } catch (e2) {} }
    VIDS.quad = null;
  }
  function toggleFull(force) {
    var on = force != null ? !!force : !S.full;
    S.full = on ? 1 : 0;
    EL.root.classList.toggle('rkpb-full', on);
    setTimeout(function () { try { S.map.invalidateSize(); } catch (e) {} }, 180);
    if (on && LANG === 'ko') toast('전체화면 — 지도만 가득');
  }
  function zoomBy(d) {
    if (!S.map) return;
    try { S.map.setZoom(Math.max(4, Math.min(17, S.map.getZoom() + d))); } catch (e) {}
  }

  /* ══ 10. 열기 · 닫기 ═════════════════════════════════════════════════════ */
  function openBoard(opts) {
    buildBoard();
    var o = opts || {};
    if (o.lang) setLang(o.lang, false);
    if (officeOn()) { o = Object.assign({}, o); if (o.role === 'adm') o.role = 'guest'; }
    S.selPrv = ''; S.provLayer = 0; S.prevView = null;
    if (o.role === 'adm' || o.role === 'drv' || o.role === 'guest') setRole(o.role);
    S.open = 1;
    loadFeed();
    applyOffice();
    EL.root.classList.add('on');
    try { document.body.classList.add('rkpb-lock'); } catch (e) {}
    if (!S.hist) {
      /* 앱의 「한 칸 뒤로」 관리에 얹는다(폰 < 로 닫히게). 없으면 그냥 연다. */
      try {
        if (typeof window.rkHistPush === 'function') { window.rkHistPush('rkpb-root'); S.hist = 1; }
        else { history.pushState({ rkpb: 1 }, ''); S.hist = 1; }
      } catch (e2) {}
    }
    meNow(function (me) {
      paintPins();
      ensureMap(function (ok) {
        if (ok) {
          if (officeOn()) {
            /* v914 — 관리자 사무실: 전국 보기로 열고 내 위치 핀은 그리지 않는다 */
            try { S.map.setView([36.35, 127.8], 7); S.zoom = 7; } catch (e3o) {}
            drawRing(S.map);
            paintPins();
          } else {
            var c = me ? [me.lat, me.lng] : [36.35, 127.8];
            try { S.map.setView(c, me ? 11 : 7); } catch (e3) {}
            drawRing(S.map);
            paintPins();
          }
        }
        paintStatus();
      });
      loadInc(me ? me.lat : 36.35, me ? me.lng : 127.8, function () { paintPins(); paintStatus(); });
    });
    paintBoardLang();
    if (o.quad) setTimeout(function () { toggleQuad(true); }, 260);
    if (o.cctv) setTimeout(function () { openCctv(o.cctv); }, 420);
    if (S.role === 'adm') loadAdm(true);
    return true;
  }
  function closeBoard() {
    if (!EL.root) return;
    S.open = 0; S.quad = 0; S.full = 0;
    clearProvLayer(false);
    EL.root.classList.remove('on', 'rkpb-quadmode', 'rkpb-full');
    closeCctv(); stopQuadVideo(); hideCard();
    try { if (EL.map && EL.map.parentNode !== EL.root) EL.root.insertBefore(EL.map, EL.root.firstChild); } catch (e) {}
    if (S.drv.timer) { clearInterval(S.drv.timer); S.drv.timer = 0; }
    if (S.drv.watch) { clearInterval(S.drv.watch); S.drv.watch = 0; }
    if (S.hist) {
      S.hist = 0;
      try {
        if (typeof window.rkHistWithdraw === 'function') window.rkHistWithdraw('rkpb-root');
        else history.back();
      } catch (e2) {}
    }
    return true;
  }
  window.addEventListener('popstate', function (e) {
    var st = e && e.state;
    /* v914 — talk.html 공통 LIFO(rkStack)가 내는 popstate 는 talk-mode rkOnPop 이 관리한다 */
    if (st && st.rkTalk) return;
    if (!S.open) return;
    /* v914 — 지역 확대 1겹: 뒤로가기 1번 = 전국 보기로 되돌아옴 */
    if (S.provLayer) {
      if (st && st.rkpbProv) return;
      restoreProv();
      return;
    }
    if (st && st.rkpbProv) return;
    {
      S.hist = 0;
      S.open = 0;
      try { if (typeof window.rkHistForget === 'function') window.rkHistForget('rkpb-root'); } catch (eF) {}
      if (EL.root) {
        EL.root.classList.remove('on', 'rkpb-quadmode', 'rkpb-full');
        closeCctv(); stopQuadVideo(); hideCard();
      }
    }
  });

  /* ══ 11. 사용탭(이용안내) — 고른 국적의 6대 세트 카드 ═════════════════════ */
  function paintGuideCard() {
    var sheet = $('guide-sheet');
    if (!sheet) return;
    var old = sheet.querySelector('.rkpb-gcard');
    if (LANG === 'ko') { if (old) old.parentNode.removeChild(old); return; }
    var card = helloCard();
    var wrap = document.createElement('div');
    wrap.innerHTML = card.html;
    var gc = wrap.firstChild;
    var host = sheet.querySelector('#gd-all-list') ? sheet.querySelector('#gd-all-list').parentNode : sheet.firstElementChild;
    if (old) old.parentNode.removeChild(old);
    if (host) host.insertBefore(gc, host.firstChild);
    var btns = gc.querySelectorAll('[data-rkpg]');
    for (var i = 0; i < btns.length; i++) {
      (function (b, fn, s) {
        b.addEventListener('click', function (ev) {
          ev.preventDefault();
          try { if (window.closeGuideSheet) window.closeGuideSheet(); } catch (e) {}
          fn();
        });
      })(btns[i], card.rows[+btns[i].getAttribute('data-rkpg')][1]);
    }
  }

  /* ══ 11-2. 대문 「내 위치」 지도 — 기본 초록 핀을 3D 레키 마커로 ═══════════
     사장님 실기기 확인 (2026-12-17 16:58)
       ① OSM embed iframe 의 기본 초록 핀 → 레키 3D 마커(내위치 레키)
       ② 주소 배지 "경기도 시흥시 목감동 목감동" → 같은 이름은 한 번만 */
  var NM = { map: null, mark: null, lat: null, lng: null, addr: '', pane: null };
  function addrClean(parts) {
    var out = [], seen = {};
    for (var i = 0; i < parts.length; i++) {
      var v = String(parts[i] || '').replace(/\s+/g, ' ').trim();
      if (!v) continue;
      if (seen[v]) continue;                 /* 같은 이름(목감동·목감동)은 한 번만 */
      /* 앞 조각이 뒤 조각에 들어 있으면(시흥시 ⊃ 시흥) 짧은 쪽은 버린다 */
      var dup = false;
      for (var j = 0; j < out.length; j++) {
        if (out[j].indexOf(v) >= 0 && out[j].length > v.length) { dup = true; break; }
        if (v.indexOf(out[j]) >= 0 && v.length > out[j].length) { out.splice(j, 1); j--; }
      }
      if (dup) continue;
      seen[v] = 1;
      out.push(v);
    }
    return out.join(' ').trim();
  }
  function addrNorm(txt) {
    var parts = String(txt || '').split(/\s+/);
    return addrClean(parts);
  }
  function nowAddr(lat, lng) {
    try {
      fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=19&accept-language=ko&addressdetails=1&lat=' + lat + '&lon=' + lng)
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          var ad = (j && j.address) || {};
          /* v859 — 도로명 + 번지수(house_number)까지 한 줄로 */
          var roadNum = [ad.road || ad.pedestrian || '', ad.house_number || ''].filter(Boolean).join(' ');
          var parts = [ad.province || ad.state || '', ad.city || ad.municipality || '',
            ad.city_district || ad.borough || ad.county || ad.town || '',
            ad.suburb || ad.quarter || ad.neighbourhood || ad.village || ad.hamlet || '', roadNum].filter(Boolean);
          var nm = addrClean(parts);
          if (!nm && j && j.display_name) nm = addrClean(String(j.display_name).split(',').slice(0, 4).reverse());
          if (!nm) return;
          NM.addr = nm;
          var a = $('rkla-live-addr');
          if (a) a.textContent = nm;
        })['catch'](function () {});
    } catch (e) {}
  }
  function nowMapSwap() {
    var box = $('rkla-live-map');
    if (!box) return;
    if (!box.offsetWidth && !box.offsetHeight) return;
    var fr = box.querySelector('iframe');
    if (!fr && box.querySelector('#rkpb-nowmap')) return;   /* 이미 우리 지도 */
    if (fr) { try { fr.parentNode.removeChild(fr); } catch (e) {} }
    var host = box.querySelector('#rkpb-nowmap');
    if (!host) {
      host = ce('div', '');
      host.id = 'rkpb-nowmap';
      host.style.cssText = 'position:absolute;inset:0;border-radius:inherit;overflow:hidden;background:#e8eef6;';
      box.insertBefore(host, box.firstChild);
      var msg = box.querySelector('#rkla-live-mapmsg');
      if (msg) msg.hidden = true;
    }
    if (NM.map) { try { NM.map.invalidateSize(); } catch (e) {} return; }
    loadLeaflet(function (ok) {
      if (!ok) {                                 /* 지도 판이 안 뜨면 예전 방식(핀 대신 레키 얼굴) */
        host.style.background = 'linear-gradient(160deg,#e0f2fe,#bae6fd)';
        return;
      }
      meNow(function (me) {
        var la = me && me.lat != null ? me.lat : 37.5665, ln = me && me.lng != null ? me.lng : 126.978;
        NM.lat = la; NM.lng = ln;
        try {
          var m = L.map(host, {
            center: [la, ln], zoom: 16, zoomControl: false, attributionControl: false,
            doubleClickZoom: false, dragging: true, scrollWheelZoom: false, preferCanvas: true
          });
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, crossOrigin: true }).addTo(m);
          NM.map = m;
          NM.mark = L.marker([la, ln], {
            icon: L.divIcon({
              className: 'rkpb-nowmark-w', iconSize: [56, 64], iconAnchor: [28, 54], zIndexOffset: 900,
              html: '<span class="rkpb-nowmark"><i></i>'
                + '<img src="assets/rk-v909-pin.svg?v=910" width="160" height="160" alt="" decoding="async" onerror="this.onerror=null;this.src=\'assets/rk-v909-pin.svg?v=910\'">'
                + '</span>'
            })
          }).addTo(m);
          L.circle([la, ln], { radius: 60, color: 'rgba(14,165,233,.65)', weight: 1.2, dashArray: '3 5',
            fillColor: 'rgba(56,189,248,.10)', fillOpacity: 1 }).addTo(m);
          m.on('dblclick', function () { try { if (window.rklaLive && window.rklaLive.state) {} } catch (e) {} });
          setTimeout(function () { try { m.invalidateSize(); } catch (e) {} }, 200);
          /* 앱이 주소를 따로 넣어도 같은 이름이 두 번이면 한 번으로 */
          var a = $('rkla-live-addr');
          if (a) {
            var t0 = (a.textContent || '').trim();
            if (/동\s+.*동$/.test(t0) || /(시|군|구)\s+\S+\s+\S+$/.test(t0)) a.textContent = addrNorm(t0);
          }
          nowAddr(la, ln);
        } catch (e) {}
      });
    });
  }
  function nowMapWatch() {
    setInterval(function () {
      var box = $('rkla-live-map');
      if (!box || box.hidden) return;
      var pane = box.closest ? box.closest('.rkla-live-pane') : null;
      if (pane && pane.hidden) return;
      nowMapSwap();
      /* 주소 배지 중복은 언제 바뀌어도 한 번으로 */
      var a = $('rkla-live-addr');
      if (a) {
        var t = (a.textContent || '').trim();
        if (t && t.indexOf(' ') > 0) {
          var c = addrNorm(t);
          if (c && c !== t) a.textContent = c;
        }
      }
    }, 1500);
  }

  /* ══ 12. 바깥에 내주는 것 ═════════════════════════════════════════════════ */
  window.RK_PUB = {
    open: openBoard,
    close: closeBoard,
    /* v782 — 바깥(첫 화면 2분할·4분할)에서 «내 위치» 지도가 빈 화면이 되지 않게 판 크기를 다시 잡을 수 있게 내준다 */
    nowMap: function () { return NM.map; },
    nowMapFix: function () { try { if (NM.map) NM.map.invalidateSize({ pan: false }); } catch (e) {} return !!NM.map; },
    lang: function () { return LANG; },
    setLang: function (c) { setLang(c, true); },
    state: function () {
      return {
        open: !!S.open, role: S.role, lang: LANG, quad: !!S.quad, full: !!S.full,
        office: officeOn(), provLayer: !!S.provLayer, selPrv: S.selPrv || '',
        sel: S.sel, cctvOpen: !!S.cctvOpen, cams: S.cams.length, feed: S.feed.length,
        inc: S.inc.length, hubs: HUBS.length, adm: S.admItems.length,
        drv: { on: !!S.drv.on, st: S.drv.st }, me: S.me ? { lat: S.me.lat, lng: S.me.lng } : null,
        zoom: S.map ? S.map.getZoom() : 0
      };
    },
    /* 다른 화면·서버에서 기사 위치를 밀어 넣는 자리(형식은 느슨하게 받는다) */
    feed: function (list) {
      if (!list) return 0;
      var arr = list.items || list;
      if (!arr || !arr.length) return 0;
      var n = 0;
      for (var i = 0; i < arr.length; i++) {
        var v = arr[i];
        if (!v) continue;
        var lat = v.lat != null ? +v.lat : (v.latitude != null ? +v.latitude : null);
        var lng = v.lng != null ? +v.lng : (v.lon != null ? +v.lon : (v.longitude != null ? +v.longitude : null));
        if (lat == null || lng == null || !isFinite(lat) || !isFinite(lng)) continue;
        feedPut({
          id: v.id || (lat + ',' + lng), lat: lat, lng: lng, status: v.status || 'idle',
          name: v.name || v.driver || '', plate: v.plate || v.vehicle_no || v.no || '',
          tel: v.tel || v.phone || '', kindTxt: v.kind || v.vclass || '', at: v.at || Date.now()
        });
        n++;
      }
      if (S.open) paintPins();
      return n;
    },
    preset4: function () { return openBoard({ quad: true }); },
    /* 지금 지도에 뜬 핀 목록 · 하나 고르기(다른 화면·시험에서 부른다) */
    pins: function () {
      return pinsNow().map(function (p) {
        return { id: p.id, kind: p.kind, src: p.src, lat: p.lat, lng: p.lng, status: p.status, where: p.where, name: p.name || '' };
      });
    },
    select: function (id) {
      var list = pinsNow();
      for (var i = 0; i < list.length; i++) if (list[i].id === id) { selectPin(list[i]); return true; }
      return false;
    },
    greet: function () { greetDone = ''; chatGreet(true); return LANG; }
  };
  window.rkPublicOpen = function (o) { return openBoard(o || {}); };
  window.rkPublicPreset4 = function () { return openBoard({ quad: true }); };
  window.rkPublicLang = function (c) { if (c) setLang(c, true); return LANG; };
  window.rkPublicLangSheet = function () { openLangSheet(); return true; };
  /* 다른 화면이 스스로 글자를 다시 쓸 때도 그 나라 말로 쓰게 — 사전을 열어 준다 */
  window.RK_TXT = function (t) { return dictHit(t) || t; };
  /* 시험용 — 사전 대조·건너뛰기 확인 */
  window.__rkpT = function (t) { return dictHit(t); };
  window.__rkpTick = function () { langTick(); return { on: !!tickTimer, sec: document.querySelectorAll('.rk-sec').length, hosts: document.querySelectorAll('.reg-sheet.on, .sheet.on, [role="dialog"]:not([hidden]), #rkla, #calc-box, #consent-box, #cam-sheet, #call-ask, #navi-sheet, .rk-sec, #rk-split').length }; };
  window.__rkpTrans = function () {
    var n0 = 0, n1 = 0;
    try {
      var els = document.querySelectorAll('span,button,b,i,div,p');
      for (var i = 0; i < els.length; i++) {
        var t = (els[i].textContent || '').replace(/\s+/g, ' ').trim();
        if (t && dictHit(t) && !els[i].childElementCount) { n0++; if (els[i].textContent !== dictHit(t)) n1++; }
      }
      translateAll(true);
      return { candid: n0, pending: n1 };
    } catch (e) { return 'ERR ' + e.message; }
  };
  window.__rkpWhy = function (el) {
    if (!el) return 'none';
    if (el.closest && el.closest(skipSel)) return 'skip:' + (el.closest(skipSel).className || el.closest(skipSel).id);
    if (skipTags[el.nodeName]) return 'tag:' + el.nodeName;
    return 'leaf=' + el.childElementCount + ' text=' + JSON.stringify((el.textContent || '').slice(0, 20));
  };

  /* ══ 13. 시작 ═════════════════════════════════════════════════════════════ */
  function boot() {
    buildLangBtn();
    hookFetch();
    watchChat();
    if (LANG !== 'ko') { translateAll(true); moStart(); tickStart(); }
    try { document.documentElement.setAttribute('data-rk-lang', LANG); } catch (e) {}
    nowMapWatch();
    /* 말로도 열기 — 기존 명령 엔진이 window.rkPublicOpen 을 찾을 수 있게 둔다 */
    var tick = setInterval(function () {
      if (document.getElementById('rkla')) { clearInterval(tick); }
    }, 800);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
