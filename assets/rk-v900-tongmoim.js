/*! rk-v900-tongmoim.js — 💬 레키톡톡방(레키톡) 톡방 체계 · v900
   ───────────────────────────────────────────────────────────────────────────────
   · 하단 4탭 «모임» → «레키톡톡방»(#224002 확정 · 아이콘·톤 유지, 글자만 변경) · 헤더 이름 «레키톡톡방» · 방 이름 «레키톡»
   · 카카오톡 + 밴드 합산형 톡방: 목록 → 톡방 → 1:1 비밀 대화 → 안심 지도 → 영상 전체화면 → 방 전체 통화
   · 톡방: 참석자 레일(5~6명 + +N · 온라인 초록/오프라인 회색/발화·입력 펄스 · 1탭 1:1 비밀 대화) ·
     공지 상글(× 닫기) · 인용 답장 + ↳ 댓글 N · 레키 환영 봇 · 사진·영상(20초)·음성·파일 ·
     누구나 방장 초대·차단 · 16:9 미니 영상창(알약 접기) · 살아 움직이는 배차 카드(대기→수락→이동→4/4 완료) ·
     선택적 위치 공유(기본 OFF · 켤 때만 동·구 + [지도 보기]) · 내부 단가·계약 0% 차단
   · 방 생성 1탭 모듈: 일반/동호회 · 렉카/출동 · 중고차/트럭 매매 · 물류/회사 · 가족 안심(가족·안심 위치 이관)
   · 방 전체 통화: 기존 음성 파이프라인/로컬 마이크 레벨까지 «미리보기» — 실제 상대방 음성(WebRTC·시그널링)은
     서버 배포 후 연결(화면에 «미리보기» 표기)
   검증 API: window.__rk900tm = { version, state(), open(), close(), openRoom(id), backRoom(), openDm(mid), backDm(),
             toggleLoc(), openMap(mid), closeMap(), openVideo(), closeVideo(), startCall(dm), endCall(), togglePtt(),
             pttDown(), pttUp(), minCall(), restoreCall(), openAttach(), closeAttach(), sendText(t), setReply(ctx,id),
             openMsgAct(ctx,id), closeMsgAct(), toggleHost(), toggleCohost(), toggleBlock(), setMini(s), dismissNotice(),
             openCreate(), closeCreate(), selectModule(k), createRoom(), dispatchNext(), rooms(), addDemoPhoto() }
   ─────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk900tm && window.__rk900tm.version === '900') return;

  var V = '900';
  var LS_KEY = 'rk900_tm_v1', LS_VER = 1;
  var H = document.documentElement;

  /* ── 기본 유틸 ──────────────────────────────────────────────────────────── */
  function id(x) { try { return document.getElementById(x); } catch (e) { return null; } }
  function q(s, r) { try { return (r || document).querySelector(s); } catch (e) { return null; } }
  function qa(s, r) { try { return Array.prototype.slice.call((r || document).querySelectorAll(s)); } catch (e) { return []; } }
  function now() { return Date.now(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function hhmm(d) { d = d || new Date(); return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function fmtDur(sec) { sec = Math.max(0, Math.floor(sec || 0)); return pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60); }
  function fmtSize(b) { b = Number(b) || 0; return b >= 1048576 ? (Math.round(b / 104857.6) / 10) + 'MB' : Math.max(1, Math.round(b / 1024)) + 'KB'; }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lighten(hex, f) {
    try {
      var h = String(hex || '#0ea5e9').replace('#', '');
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
      f = f == null ? 0.35 : f;
      r = Math.round(r + (255 - r) * f); g = Math.round(g + (255 - g) * f); b = Math.round(b + (255 - b) * f);
      return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
    } catch (e) { return '#7dd3fc'; }
  }

  /* ── 라인 SVG 아이콘 (이모지 0) ─────────────────────────────────────────── */
  function sv(inner, sw) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="' + (sw || 2) + '" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var IC = {
    home: sv('<path d="M3.5 11.2 12 4l8.5 7.2v8.3a1.5 1.5 0 0 1-1.5 1.5h-4.2v-6.2H9.2V21H5a1.5 1.5 0 0 1-1.5-1.5z"/>', 1.9),
    plus: sv('<path d="M12 5v14M5 12h14"/>', 2.3),
    x: sv('<path d="M6 6l12 12M18 6 6 18"/>', 2.5),
    back: sv('<path d="M15 5l-7 7 7 7"/>', 2.5),
    phone: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M6.6 3.4c.9-.1 1.8.4 2.1 1.3l1.2 3.1c.3.8.1 1.7-.5 2.3L8.1 11.4c1.2 2.2 3.1 4.1 5.3 5.3l1.3-1.3c.6-.6 1.5-.8 2.3-.5l3.1 1.2c.9.3 1.4 1.2 1.3 2.1l-.3 2.4c-.1.9-.9 1.6-1.8 1.5C10.9 21.2 2.8 13.1 1.9 4.7c-.1-.9.6-1.7 1.5-1.8z"/></svg>',
    hang: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 9c-1.6 0-3.15.25-4.6.72v3.1c0 .39-.23.74-.56.9-.98.49-1.87 1.12-2.66 1.85-.18.18-.43.28-.7.28-.28 0-.53-.11-.71-.29L.29 13.08c-.18-.17-.29-.42-.29-.7 0-.28.11-.53.29-.71C3.34 8.78 7.46 7 12 7s8.66 1.78 11.71 4.67c.18.18.29.43.29.71 0 .28-.11.53-.29.71l-2.48 2.48c-.18.18-.43.29-.71.29-.27 0-.52-.11-.7-.28-.79-.74-1.69-1.36-2.67-1.85-.33-.16-.56-.5-.56-.9v-3.1C15.15 9.25 13.6 9 12 9z" transform="rotate(135 12 12)"/></svg>',
    video: sv('<rect x="3" y="6" width="12.5" height="12" rx="2.6"/><path d="M15.5 10.6 21 7.6v8.8l-5.5-3z"/>', 1.9),
    pin: sv('<path d="M12 21s-6.4-5.6-6.4-10.6a6.4 6.4 0 1 1 12.8 0C18.4 15.4 12 21 12 21z"/><circle cx="12" cy="10.2" r="2.3"/>', 1.9),
    bell: sv('<path d="M18 16.5H6l1.4-2.1V10a4.6 4.6 0 0 1 9.2 0v4.4z"/><path d="M10 19.5a2 2 0 0 0 4 0"/>', 1.9),
    crown: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M3 18h18l-1.8-10-4.7 4.4L12 5.5 9.5 12.4 4.8 8z"/></svg>',
    cohost: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M2.4 11.4h2.5v8H2.4zM6.6 11.9 9.4 6.5a1.35 1.35 0 0 1 2.45 1l-.6 2.9h2.9a1.25 1.25 0 0 1 1.2 1.6l-1.35 4.4a1.9 1.9 0 0 1-1.8 1.3H6.6zM15.6 12.2l1.6-3a1.1 1.1 0 0 1 1.95.8l-.42 2.1h1.12a1 1 0 0 1 .95 1.28l-1 3.24a1.55 1.55 0 0 1-1.48 1.08h-.72z"/></svg>',
    block: sv('<circle cx="12" cy="12" r="8.4"/><path d="M6.2 17.8 17.8 6.2"/>', 1.9),
    lock: sv('<rect x="5.4" y="10.4" width="13.2" height="9.6" rx="2.4"/><path d="M8.4 10.4V7.8a3.6 3.6 0 0 1 7.2 0v2.6"/>', 2),
    users: sv('<circle cx="9" cy="8.4" r="3.4"/><path d="M2.8 19.4c0-3.4 2.8-5.6 6.2-5.6s6.2 2.2 6.2 5.6"/><circle cx="17.2" cy="9.4" r="2.6"/><path d="M15.6 14.2c2.9.2 5.2 2.1 5.2 5.2"/>', 1.9),
    tow: sv('<circle cx="7" cy="18.4" r="2"/><circle cx="16.5" cy="18.4" r="2"/><path d="M3 16.5v-4.8l4.6-2 1 4.4h5.2V16.5H5M13.8 10.4h4.4l2.6 3v3.1h-3M13.8 6.2l3-2.4 2.2 2.2 2.6-.4"/>', 1.8),
    car: sv('<path d="M4 15.5l1.6-4.6a2.4 2.4 0 0 1 2.3-1.6h8.2a2.4 2.4 0 0 1 1.9.9l2 2.7h1a1.4 1.4 0 0 1 1.4 1.4v1.2H4z"/><circle cx="8.4" cy="16.4" r="1.8"/><circle cx="16.8" cy="16.4" r="1.8"/>', 1.8),
    truck: sv('<path d="M2.6 16.5V7.4h11.2v9.1H2.6M13.8 10.4h3.8l3 3.2v2.9h-2.2"/><circle cx="7" cy="17.4" r="1.8"/><circle cx="16.6" cy="17.4" r="1.8"/>', 1.8),
    heart: sv('<path d="M12 20.2S4.2 15.4 4.2 9.8a4.3 4.3 0 0 1 7.8-2.6 4.3 4.3 0 0 1 7.8 2.6c0 5.6-7.8 10.4-7.8 10.4z"/>', 1.9),
    mic: sv('<rect x="9" y="3.4" width="6" height="10.2" rx="3"/><path d="M5.6 11.4a6.4 6.4 0 0 0 12.8 0M12 17.8v3"/>', 1.9),
    send: sv('<path d="M12 19V5M6 11l6-6 6 6"/>', 2.5),
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 5.2v13.6L19 12z"/></svg>',
    chevD: sv('<path d="M5 9l7 7 7-7"/>', 2.4),
    expand: sv('<path d="M4 9.5V4h5.5M20 9.5V4h-5.5M4 14.5V20h5.5M20 14.5V20h-5.5"/>', 2),
    cam: sv('<path d="M3.6 8.4h3l1.4-2h8l1.4 2h3v10H3.6z"/><circle cx="12" cy="13.2" r="3.2"/>', 1.8),
    photo: sv('<rect x="3.4" y="4.6" width="17.2" height="14.8" rx="2.6"/><circle cx="8.6" cy="9.6" r="1.6"/><path d="M4.6 17.4l4.8-4.4 3.4 3.2 3-2.6 3.8 3.6"/>', 1.8),
    film: sv('<rect x="3.4" y="5" width="17.2" height="14" rx="2.4"/><path d="M8 5v14M16 5v14M3.4 9.4h4.6M3.4 14.6h4.6M16 9.4h4.6M16 14.6h4.6"/>', 1.7),
    file: sv('<path d="M6.4 3.4h7.6l4.2 4.4v12.8H6.4z"/><path d="M14 3.4V8h4.2"/>', 1.9),
    speaker: sv('<path d="M4 9.4h3.2l4.3-3.6v12.4L7.2 14.6H4z"/><path d="M15.2 9a4.2 4.2 0 0 1 0 6"/><path d="M17.8 6.6a7.6 7.6 0 0 1 0 10.8"/>', 1.9),
    reply: sv('<path d="M9.4 7 4.4 12l5 5M5 12h8.2a5.4 5.4 0 0 1 5.4 5.4V19"/>', 2),
    copy: sv('<rect x="8.4" y="8.4" width="11.2" height="11.2" rx="2.2"/><path d="M15.6 8.4V6.6a2.2 2.2 0 0 0-2.2-2.2H6.6a2.2 2.2 0 0 0-2.2 2.2v6.8a2.2 2.2 0 0 0 2.2 2.2h1.8"/>', 1.9),
    trash: sv('<path d="M4.6 7h14.8M9.4 7V4.8h5.2V7M6.6 7l.9 12.4h9l.9-12.4M10 10.6v5.6M14 10.6v5.6"/>', 1.9),
    check: sv('<path d="M5 12.6l4.4 4.4L19 6.6"/>', 2.6),
    map: sv('<path d="M3.6 6.4 9 4.4l6 2 5.4-2v13.2l-5.4 2-6-2-5.4 2z"/><path d="M9 4.4v13.2M15 6.4v13.2"/>', 1.9),
    down: sv('<path d="M12 5v13M6 12.6l6 6 6-6"/>', 2.2),
    circle: sv('<circle cx="12" cy="12" r="8"/>', 1.9),
    sticker: sv('<path d="M12 3.4a8.6 8.6 0 1 0 8.6 8.6c0-4.7-3.9-8.6-8.6-8.6Z"/><path d="M8.2 9.6h.1M15.8 9.6h.1"/><path d="M8 13.6c1 1.5 2.3 2.3 4 2.3s3-.8 4-2.3"/>', 1.9)
  };
  function MODIC(svgStr) { return svgStr; }

  /* ── 아바타 실루엣 (흰 픽토그램 · 48 viewBox) ───────────────────────────── */
  function avs(inner) { return '<svg viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false">' + inner + '</svg>'; }
  var AVSVG = {
    man: avs('<circle cx="24" cy="17" r="8" fill="#fff"/><path d="M8 42.5c.5-9.2 7.4-14.8 16-14.8s15.5 5.6 16 14.8z" fill="#fff"/>'),
    woman: avs('<path d="M11.6 21.5C11.6 13 16.9 7.2 24 7.2s12.4 5.8 12.4 14.3v9.2c0 2.3-1.8 4.1-4.1 4.1H15.7c-2.3 0-4.1-1.8-4.1-4.1z" fill="rgba(10,26,50,.32)"/><circle cx="24" cy="19" r="7.4" fill="#fff"/><path d="M8.4 42.5c.6-8 7-13 15.6-13s15 5 15.6 13z" fill="#fff"/>'),
    elder: avs('<circle cx="24" cy="8.6" r="3.2" fill="rgba(10,26,50,.32)"/><circle cx="24" cy="19" r="7.8" fill="#fff"/><circle cx="20.5" cy="19.4" r="3" fill="none" stroke="rgba(10,26,50,.5)" stroke-width="1.6"/><circle cx="27.5" cy="19.4" r="3" fill="none" stroke="rgba(10,26,50,.5)" stroke-width="1.6"/><path d="M8 42.5c.5-8.7 7.4-14.2 16-14.2s15.5 5.5 16 14.2z" fill="#fff"/>'),
    kid: avs('<circle cx="24" cy="20" r="6.6" fill="#fff"/><path d="M20.8 10.8c1.2-2.6 5.2-2.6 6.4 0" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/><path d="M10.2 42.5c.6-7 6-11.2 13.8-11.2s13.2 4.2 13.8 11.2z" fill="#fff"/>'),
    driver: avs('<circle cx="24" cy="19.4" r="7.4" fill="#fff"/><path d="M14.4 16.4c.8-4.8 4.3-8 9.6-8s8.8 3.2 9.6 8z" fill="rgba(10,26,50,.4)"/><rect x="12.6" y="15.4" width="22.8" height="2.4" rx="1.2" fill="rgba(10,26,50,.5)"/><path d="M7.4 42.5c.5-8.7 7.4-14.2 16.6-14.2s16.1 5.5 16.6 14.2z" fill="#fff"/>'),
    tow: avs('<rect x="6" y="24" width="22" height="12" rx="2.6" fill="#fff"/><path d="M28 26h5l5.4 5.4V36H28z" fill="#fff"/><circle cx="13" cy="37.5" r="3.6" fill="#fff"/><circle cx="32" cy="37.5" r="3.6" fill="#fff"/><path d="M9 24l6-8h12l3 5" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>'),
    truck: avs('<rect x="5" y="19" width="24" height="15" rx="2.6" fill="#fff"/><path d="M29 23h5.4l5.2 5.4V34H29z" fill="#fff"/><circle cx="12" cy="36.5" r="3.6" fill="#fff"/><circle cx="31" cy="36.5" r="3.6" fill="#fff"/>'),
    car: avs('<path d="M7 31l2.6-8.2a4 4 0 0 1 3.8-2.8h13.2a4 4 0 0 1 3.1 1.5L33.4 26H37a3 3 0 0 1 3 3v3H7z" fill="#fff"/><circle cx="14.5" cy="34.5" r="4.2" fill="#fff"/><circle cx="31.5" cy="34.5" r="4.2" fill="#fff"/>'),
    wrench: avs('<path d="M29.4 6.8a10.6 10.6 0 0 0-9.8 14.6L7.4 33.6a4.4 4.4 0 0 0 6.2 6.2l12.2-12.2a10.6 10.6 0 0 0 14.6-9.8l-6 6-5.2-5.2z" fill="#fff"/>'),
    shield: avs('<path d="M24 5.6 10.8 10.8v9.6c0 8 5.4 15 13.2 17.4 7.8-2.4 13.2-9.4 13.2-17.4v-9.6z" fill="#fff"/><path d="m18.8 23.8 3.8 3.8 7-7.4" fill="none" stroke="rgba(10,30,60,.5)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>'),
    star: avs('<path d="M24 6.4l5.1 10.4 11.5 1.7-8.3 8.1 2 11.4L24 32.6 13.7 38l2-11.4-8.3-8.1 11.5-1.7z" fill="#fff"/>'),
    heart: avs('<path d="M24 40S8.6 31 8.6 20.6a8 8 0 0 1 15.4-3 8 8 0 0 1 15.4 3C39.4 31 24 40 24 40z" fill="#fff"/>'),
    rekkitruck: avs('<rect x="9" y="16" width="30" height="20" rx="8" fill="#fff"/><circle cx="19" cy="24.6" r="3.4" fill="rgba(10,30,60,.78)"/><circle cx="29" cy="24.6" r="3.4" fill="rgba(10,30,60,.78)"/><rect x="19.6" y="10" width="8.8" height="4.2" rx="2.1" fill="#fbbf24"/>')
  };
  var PF_AV_MAP = { man: 'man', woman: 'woman', elder: 'elder', kid: 'kid', driver: 'driver', rekki: 'rekkitruck', rekkitruck: 'truck', rekkihook: 'tow', rekkilight: 'truck', rekkistar: 'star', tow: 'tow', truck: 'truck', car: 'car', wrench: 'wrench', shield: 'shield' };

  /* ── 모듈 (방 생성 1탭 선택) ─────────────────────────────────────────────── */
  var MODULES = {
    general: { t: '일반/동호회', s: '일반', desc: '친목·동호회·취미 모임', icon: 'users', c: '#38bdf8', c2: '#0284c7', bg: '#eff8ff', br: 'rgba(56,189,248,.32)', ring: 'rgba(56,189,248,.28)' },
    tow: { t: '렉카/출동', s: '렉카/출동', desc: '출동·견인·배차 상황 공유', icon: 'tow', c: '#fb923c', c2: '#ea580c', bg: '#fff7ed', br: 'rgba(249,115,22,.32)', ring: 'rgba(249,115,22,.26)' },
    trade: { t: '중고차/트럭 매매', s: '중고차/트럭', desc: '매물·문의·거래', icon: 'car', c: '#a78bfa', c2: '#7c3aed', bg: '#f5f3ff', br: 'rgba(139,92,246,.32)', ring: 'rgba(139,92,246,.26)' },
    logistics: { t: '물류/회사', s: '물류/회사', desc: '배송·작업·회사 공지', icon: 'truck', c: '#2dd4bf', c2: '#0d9488', bg: '#f0fdfa', br: 'rgba(20,184,166,.32)', ring: 'rgba(20,184,166,.26)' },
    family: { t: '가족 안심', s: '가족 안심', desc: '가족 위치·안심·약속', icon: 'heart', c: '#f472b6', c2: '#db2777', bg: '#fdf2f8', br: 'rgba(236,72,153,.3)', ring: 'rgba(236,72,153,.25)' }
  };
  var MOD_KEYS = ['general', 'tow', 'trade', 'logistics', 'family'];

  /* ── v904(75번) 레키톡톡방 움직이는 스티커 — v3 활동모션 5종 (320×320 애니 WebP) ──
     트레이에서 1탭 → 채팅방 말풍선으로 바로 전송 */
  var STK_BASE = 'assets/rekki-mascot/';
  var STICKERS = [
    { id: 'hand_heart', file: 'hand_heart_love.webp', lb: '손하트' },
    { id: 'sunglasses', file: 'sunglasses_cool.webp', lb: '선글라스' },
    { id: 'thinking',   file: 'thinking.webp', lb: '생각 중' },
    { id: 'headphones', file: 'headphones_listen.webp', lb: '헤드폰 경청' },
    { id: 'rockstar',   file: 'rockstar.webp', lb: '락스타' }
  ];
  function stickerOf(id) { for (var i = 0; i < STICKERS.length; i++) if (STICKERS[i].id === id) return STICKERS[i]; return null; }

  /* ── 상태 ──────────────────────────────────────────────────────────────── */
  var S = {
    open: false, view: 'list', roomId: null, dmMid: null,
    mapOpen: false, mapMid: null, vidOpen: false,
    mini: { roomId: null, state: 'closed' },
    reply: null, actCtx: null, actId: null,
    attachOpen: false, createOpen: false, createModule: 'general', stickerOpen: false,
    threads: {}, draft: '', forceScroll: false,
    rooms: [], seq: 1, hap: 0, lastToast: '', lastAct: null, lastBlocked: '',
    ev: { opens: 0, rooms: 0, dms: 0, sends: 0, blocked: 0, calls: 0, maps: 0, minis: 0, hosts: 1, blocks: 0, loc: 0, saves: 0, photos: 0, stickers: 0 },
    call: { on: false, min: false, state: 'idle', dm: false, mid: null, muted: false, spk: true, ptt: false, pttDown: false, joined: 0, level: 0, start: 0, ringT: 0, tickT: 0, stream: null, ac: null, raf: 0 },
    rec: { active: false, t0: 0, mr: null, stream: null, timer: 0, chunks: [] }
  };
  var built = false, dispatchTimer = 0, toastT = 0;
  var root, roomEl, dmEl, mapEl, vidEl, callEl, attachEl, actEl, toastEl, emptyEl, listEl, sideEl, mainEl;

  /* ── 시드 데이터 ─────────────────────────────────────────────────────────── */
  function seedTime(minAgo) { return hhmm(new Date(now() - (minAgo || 0) * 60000)); }
  function makeSeed() {
    var P = [
      { id: 'm_jeonghun', name: '정훈', av: 'driver', color: '#2563eb', host: true, online: true, typing: true, dong: '역삼동', gu: '강남구', lat: 37.5006, lng: 127.0366, age: 0 },
      { id: 'm_taesik', name: '태식', av: 'tow', color: '#f59e0b', cohost: true, online: true, dong: '서초동', gu: '서초구', lat: 37.4920, lng: 127.0077, age: 2 },
      { id: 'm_minsu', name: '민수', av: 'truck', color: '#10b981', online: true, dong: '잠실동', gu: '송파구', lat: 37.5133, lng: 127.1001, age: 4 },
      { id: 'm_youngchul', name: '영철', av: 'car', color: '#8b5cf6', online: false, dong: '합정동', gu: '마포구', lat: 37.5495, lng: 126.9137, age: 12 },
      { id: 'm_subin', name: '수빈', av: 'woman', color: '#ec4899', online: false, dong: '역삼동', gu: '강남구', lat: 37.4992, lng: 127.0345, age: 8 },
      { id: 'm_gijun', name: '기준', av: 'man', color: '#14b8a6', online: true, dong: '여의도동', gu: '영등포구', lat: 37.5219, lng: 126.9245, age: 1 }
    ];
    function cp(list) { return JSON.parse(JSON.stringify(list)); }

    var rooms = [];

    /* ① 렉카/출동 — 배차 카드 + 영상 + 음성 + 인용 답장 + 댓글 */
    rooms.push({
      id: 'r_tow', name: '렉카출동 강남권', module: 'tow', at: now() - 6 * 60000, unread: 2,
      notice: '오늘 18시까지 강남·서초 출동 4건 완료 · 안전운전', noticeClosed: false, locOn: false,
      dispatch: { no: '244552', from: '역삼동', to: '당진IC', step: 2 },
      members: cp(P), dms: {},
      msgs: [
        { id: 's1', who: 'rekki', type: 'text', bot: true, text: '수빈 님이 들어왔어요. 레키톡에서 반가워요!', time: seedTime(52) },
        { id: 's2', who: 'm_jeonghun', type: 'text', text: '사장님, 역삼 현장 도착 10분 남았어요.', time: seedTime(44) },
        { id: 's3', who: 'me', type: 'text', text: '확인! 안전하게 와요. 윈치 체크도 부탁해요.', time: seedTime(41), quote: { who: 'm_jeonghun', text: '역삼 현장 도착 10분 남았어요.' }, replies: [{ who: 'm_jeonghun', text: '윈치랑 크레인 둘 다 준비됐습니다.', time: seedTime(40) }] },
        { id: 's4', who: 'm_jeonghun', type: 'photo', photos: [0, 1], text: '현장 사진 먼저 올려요.', time: seedTime(38) },
        { id: 's5', who: 'm_taesik', type: 'voice', dur: 7, time: seedTime(34) },
        { id: 's6', who: 'm_jeonghun', type: 'video', dur: 20, videoUrl: 'assets/mini-tv-drive.mp4', text: '작업 영상 20초예요.', time: seedTime(30) },
        { id: 's7', who: 'm_taesik', type: 'text', text: '당진IC 방향 정체 없어요. 40분이면 갑니다.', time: seedTime(6) }
      ]
    });

    /* ② 가족 안심 — 기존 가족 모임·안심 위치 이관 */
    rooms.push({
      id: 'r_family', name: '우리 가족 안심', module: 'family', at: now() - 18 * 60000, unread: 1,
      notice: '지민이 17시 학원 하원 · 엄마가 데리러 가요', noticeClosed: false, locOn: false, dispatch: null,
      members: [
        { id: 'f_mom', name: '엄마', av: 'woman', color: '#ec4899', host: true, online: true, dong: '역삼동', gu: '강남구', lat: 37.5012, lng: 127.0352, age: 0 },
        { id: 'f_dad', name: '아빠', av: 'man', color: '#0ea5e9', cohost: true, online: true, dong: '역삼동', gu: '강남구', lat: 37.5020, lng: 127.0380, age: 1 },
        { id: 'f_jimin', name: '지민', av: 'kid', color: '#f59e0b', online: true, typing: false, dong: '역삼동', gu: '강남구', lat: 37.4980, lng: 127.0300, age: 0 },
        { id: 'f_grand', name: '할머니', av: 'elder', color: '#8b5cf6', online: false, dong: '합정동', gu: '마포구', lat: 37.5485, lng: 126.9150, age: 25 }
      ], dms: {},
      msgs: [
        { id: 'f1', who: 'rekki', type: 'text', bot: true, text: '지민 님이 들어왔어요. 가족 안심 톡방이에요!', time: seedTime(70) },
        { id: 'f2', who: 'f_mom', type: 'text', text: '지민아 오늘 몇 시에 끝나?', time: seedTime(66) },
        { id: 'f3', who: 'f_jimin', type: 'text', text: '4시 반이요! 친구랑 떡볶이 먹고 갈래요', time: seedTime(64), replies: [{ who: 'f_mom', text: '18시까지 집에!', time: seedTime(63) }] },
        { id: 'f4', who: 'f_dad', type: 'text', text: '퇴근길에 강남역 들러서 데려올게.', time: seedTime(18) }
      ]
    });

    /* ③ 중고차/트럭 매매 */
    rooms.push({
      id: 'r_trade', name: '중고 화물차 직거래', module: 'trade', at: now() - 95 * 60000, unread: 0,
      notice: '계좌 이체 전 계기판·등록증 대조 필수', noticeClosed: false, locOn: false, dispatch: null,
      members: [
        { id: 't_yongsik', name: '용식', av: 'truck', color: '#7c3aed', online: true, dong: '서초동', gu: '서초구', lat: 37.4930, lng: 127.0100, age: 3 },
        { id: 't_seungwoo', name: '승우', av: 'driver', color: '#0ea5e9', online: true, dong: '역삼동', gu: '강남구', lat: 37.5000, lng: 127.0375, age: 0 },
        { id: 't_daeho', name: '대호', av: 'man', color: '#10b981', online: false, dong: '여의도동', gu: '영등포구', lat: 37.5225, lng: 126.9260, age: 20 },
        { id: 't_mikyoung', name: '미경', av: 'woman', color: '#ec4899', online: false, dong: '잠실동', gu: '송파구', lat: 37.5140, lng: 127.1020, age: 33 }
      ], dms: {},
      msgs: [
        { id: 't1', who: 'rekki', type: 'text', bot: true, text: '승우 님이 들어왔어요. 반가워요!', time: seedTime(120) },
        { id: 't2', who: 't_yongsik', type: 'photo', photos: [1, 0], text: '2019년 5톤 윙바디 · 12만km 실물 사진이에요.', time: seedTime(112) },
        { id: 't3', who: 't_seungwoo', type: 'text', text: '시운전 가능한가요? 강남 쪽입니다.', time: seedTime(104) },
        { id: 't4', who: 't_yongsik', type: 'text', text: '네, 서초에서 보시면 돼요. 매물 1,850만 원입니다.', time: seedTime(98) }
      ]
    });

    /* ④ 물류/회사 — 배차 카드 + 7명(레일 6 + +1) */
    rooms.push({
      id: 'r_logi', name: '강남 물류 배송팀', module: 'logistics', at: now() - 40 * 60000, unread: 0,
      notice: '오늘 2차 배송 13시 출발 · 차량 점검 완료', noticeClosed: false, locOn: false,
      dispatch: { no: 'L-3318', from: '강남 물류센터', to: '송파 잠실', step: 1 },
      members: [
        { id: 'l_giseok', name: '기석', av: 'driver', color: '#0d9488', online: true, dong: '역삼동', gu: '강남구', lat: 37.5008, lng: 127.0390, age: 0 },
        { id: 'l_jaeyoung', name: '재영', av: 'truck', color: '#0ea5e9', online: true, dong: '역삼동', gu: '강남구', lat: 37.4985, lng: 127.0355, age: 1 },
        { id: 'l_sora', name: '소라', av: 'woman', color: '#ec4899', online: true, dong: '잠실동', gu: '송파구', lat: 37.5125, lng: 127.1010, age: 2 },
        { id: 'l_hyunwoo', name: '현우', av: 'man', color: '#f59e0b', online: false, dong: '여의도동', gu: '영등포구', lat: 37.5210, lng: 126.9255, age: 18 },
        { id: 'l_byeongcheol', name: '병철', av: 'driver', color: '#8b5cf6', online: true, dong: '합정동', gu: '마포구', lat: 37.5500, lng: 126.9140, age: 5 },
        { id: 'l_mina', name: '민아', av: 'woman', color: '#14b8a6', online: false, dong: '서초동', gu: '서초구', lat: 37.4910, lng: 127.0060, age: 22 }
      ], dms: {},
      msgs: [
        { id: 'l1', who: 'rekki', type: 'text', bot: true, text: '민아 님이 들어왔어요. 반가워요!', time: seedTime(58) },
        { id: 'l2', who: 'l_giseok', type: 'text', text: '2차 배송 13시 출발, 지금 출차합니다.', time: seedTime(46) },
        { id: 'l3', who: 'l_sora', type: 'text', text: '송파 잠실 도착 30분 전 연락 주세요.', time: seedTime(43) },
        { id: 'l4', who: 'me', type: 'text', text: '확인했습니다!', time: seedTime(40) }
      ]
    });

    /* ⑤ 일반/동호회 */
    rooms.push({
      id: 'r_club', name: '동호회 주말 산행', module: 'general', at: now() - 300 * 60000, unread: 0,
      notice: '토요일 06:30 서울역 3번 출구 집결 · 등산화 필수', noticeClosed: false, locOn: false, dispatch: null,
      members: [
        { id: 'c_namgyu', name: '남규', av: 'man', color: '#0ea5e9', online: true, dong: '역삼동', gu: '강남구', lat: 37.5015, lng: 127.0340, age: 4 },
        { id: 'c_hyerin', name: '혜린', av: 'woman', color: '#ec4899', online: true, dong: '서초동', gu: '서초구', lat: 37.4925, lng: 127.0085, age: 2 },
        { id: 'c_doyoon', name: '도윤', av: 'man', color: '#10b981', online: false, dong: '서울역', short: '서울역', gu: '용산구', lat: 37.5410, lng: 126.9710, age: 30 },
        { id: 'c_sera', name: '세라', av: 'woman', color: '#8b5cf6', online: false, dong: '잠실동', gu: '송파구', lat: 37.5150, lng: 127.0990, age: 40 },
        { id: 'c_woojin', name: '우진', av: 'driver', color: '#f59e0b', online: true, dong: '역삼동', gu: '강남구', lat: 37.4998, lng: 127.0410, age: 1 }
      ], dms: {},
      msgs: [
        { id: 'c1', who: 'rekki', type: 'text', bot: true, text: '우진 님이 들어왔어요. 반가워요!', time: seedTime(320) },
        { id: 'c2', who: 'c_namgyu', type: 'text', text: '이번 주 토요일 관악산 코스 어때요?', time: seedTime(310) },
        { id: 'c3', who: 'c_hyerin', type: 'text', text: '좋아요! 06:30 서울역 3번 출구요.', time: seedTime(305), replies: [{ who: 'c_doyoon', text: '등산화 꼭 챙겨요', time: seedTime(304) }, { who: 'c_namgyu', text: '점심은 김밥 조촐히!', time: seedTime(302) }] }
      ]
    });

    return rooms;
  }

  /* ── 저장/불러오기 ───────────────────────────────────────────────────────── */
  function strip(o) {
    return JSON.parse(JSON.stringify(o, function (k, v) {
      if (k === 'audioUrl' || k === 'videoUrl' || k === 'photoSrc' || k.indexOf('_rt') === 0) return undefined;
      return v;
    }));
  }
  function save() {
    try { localStorage.setItem(LS_KEY, JSON.stringify({ ver: LS_VER, rooms: strip(S.rooms), seq: S.seq })); S.ev.saves++; } catch (e) {}
  }
  /* v905(84번) — 레키톡톡방 직급(방장 금색 레키 · 부방장 레드 쌍따봉 레키) 기본값 이관:
     저장된 방에 방장/부방장 표시가 하나도 없으면(이전 버전 저장분) 기본 방에만 부여한다 */
  function ensureRoles() {
    var any = false;
    (S.rooms || []).forEach(function (r) { (r.members || []).forEach(function (m) { if (m.host || m.cohost) any = true; }); });
    if (any) return;
    (S.rooms || []).forEach(function (r) {
      if (r.id === 'r_tow') { (r.members || []).forEach(function (m) { if (m.id === 'm_jeonghun') m.host = true; if (m.id === 'm_taesik') m.cohost = true; }); }
      if (r.id === 'r_family') { (r.members || []).forEach(function (m) { if (m.id === 'f_mom') m.host = true; if (m.id === 'f_dad') m.cohost = true; }); }
    });
  }
  function load() {
    try {
      var j = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
      if (j && j.ver === LS_VER && Array.isArray(j.rooms) && j.rooms.length) {
        S.rooms = j.rooms; S.seq = j.seq || 1;
        S.rooms.forEach(function (r) { if (!r.dms) r.dms = {}; });
        ensureRoles();
        return;
      }
    } catch (e) {}
    S.rooms = makeSeed(); save();
  }

  /* ── 공용 헬퍼 ───────────────────────────────────────────────────────────── */
  function profile() {
    try { if (window.__rk101 && typeof window.__rk101.profile === 'function') return window.__rk101.profile() || {}; } catch (e) {}
    return {};
  }
  function meMember() {
    var p = profile();
    return {
      id: 'me', name: (p.nick || '나').slice(0, 12), av: PF_AV_MAP[p.icon] || 'man', color: p.color || '#0ea5e9',
      online: true, dong: '역삼동', short: '역삼동', gu: '강남구', lat: 37.5006, lng: 127.0366, age: 0, mine: true
    };
  }
  var REKKI = { id: 'rekki', name: '레키', av: 'rekkitruck', color: '#2563eb' };
  function roomById(rid) { for (var i = 0; i < S.rooms.length; i++) if (S.rooms[i].id === rid) return S.rooms[i]; return null; }
  function room() { return roomById(S.roomId); }
  function memberOf(r, mid) { if (!r) return null; for (var i = 0; i < r.members.length; i++) if (r.members[i].id === mid) return r.members[i]; return null; }
  function allMembers(r) { return [meMember()].concat(r.members || []); }
  function shortLoc(m) { return m.short || m.dong || m.gu || ''; }
  function avHtml(m, cls) {
    var c = m.color || '#0ea5e9';
    var rk = m && m.host ? ' is-host' : (m && m.cohost ? ' is-cohost' : '');
    return '<span class="rk900-av ' + (cls || '') + rk + '" style="--c1:' + lighten(c, 0.38) + ';--c2:' + c + '">' + (AVSVG[m.av] || AVSVG.man) + '</span>';
  }
  function modAvHtml(mod) {
    var M = MODULES[mod] || MODULES.general;
    return '<span class="rk900-av" style="--c1:' + lighten(M.c, 0.3) + ';--c2:' + M.c2 + '">' + (IC[M.icon] || IC.users) + '</span>';
  }
  function whoOf(who, getM) {
    if (who === 'me') return meMember();
    if (who === 'rekki') return REKKI;
    return (getM && getM(who)) || { id: who, name: '알 수 없음', av: 'man', color: '#64748b' };
  }
  function nextId(p) { S.seq++; return p + now().toString(36) + S.seq.toString(36); }

  /* ── LIFO 히스토리 스택 (talk-mode rkStack 공유) ─────────────────────────── */
  function rkSt() { try { return (window.__talk && window.__talk.rkStack) || null; } catch (e) { return null; } }
  function histPush(key, closeFn) {
    var st = rkSt(); if (!Array.isArray(st)) return false;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) { st[i].closeFn = closeFn; return true; }
    st.push({ key: key, closeFn: closeFn });
    try { history.pushState({ rkTalk: 1, d: st.length, k: key }, '', location.href); } catch (e0) {}
    try { window.__talkNavDepth = st.length; } catch (e1) {}
    return true;
  }
  function histRemove(key) {
    var st = rkSt(); if (!Array.isArray(st)) return false;
    var idx = -1;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) idx = i;
    if (idx < 0) return false;
    var wasTop = (idx === st.length - 1);
    st.splice(idx, 1);
    if (wasTop) { try { history.back(); } catch (e0) {} }
    try { window.__talkNavDepth = st.length; } catch (e1) {}
    return true;
  }
  function histHas(key) {
    var st = rkSt(); if (!Array.isArray(st)) return false;
    for (var i = 0; i < st.length; i++) if (st[i] && st[i].key === key) return true;
    return false;
  }

  /* ── 토스트 · 진동 · 톡 소리 ─────────────────────────────────────────────── */
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = String(msg || '');
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(function () { try { toastEl.classList.remove('is-on'); } catch (e) {} }, 2300);
    S.lastToast = String(msg || '');
  }
  var AC = null;
  function tick() {
    S.hap++;
    try { if (navigator && typeof navigator.vibrate === 'function') navigator.vibrate(8); } catch (e0) {}
    try {
      var C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      if (!AC) AC = new C();
      if (AC.state === 'suspended') { try { AC.resume(); } catch (e1) {} }
      var t0 = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(1150, t0); o.frequency.exponentialRampToValueAtTime(620, t0 + 0.045);
      g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.04, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
      o.connect(g); g.connect(AC.destination); o.start(t0); o.stop(t0 + 0.07);
    } catch (e2) {}
  }
  function act(name, extra) { S.lastAct = { a: name, at: now() }; if (extra) S.lastAct.x = extra; }

  /* ── DOM 만들기 ──────────────────────────────────────────────────────────── */
  function buildDom() {
    if (built) return;
    var wrap = document.createElement('div');
    wrap.innerHTML =
      '<div id="rk900Root" hidden aria-label="레키톡톡방 · 레키톡">' +
        '<div class="rk900-app">' +
          '<aside class="rk900-side" id="rk900Side">' +
            '<header class="rk900-lhd">' +
              '<button type="button" class="rk900-icb" id="rk900HomeBtn" data-a="home" aria-label="홈으로 — 레키톡톡방 닫기">' + IC.home + '</button>' +
              '<div class="rk900-lhd-tx"><h1>레키톡톡방</h1><p>레키톡 · 톡방 <b id="rk900RoomCount">0</b>개</p></div>' +
              '<button type="button" class="rk900-newbtn" id="rk900NewBtn" data-a="new" aria-label="새 톡방 만들기 — 1탭 모듈 선택">' + IC.plus + '<span>새 톡방</span></button>' +
            '</header>' +
            '<div class="rk900-lmeta"><span class="rk900-lchip">카톡 + 밴드 합산 톡방</span><span class="rk900-lchip is-safe">내부 단가·계약 0% 차단</span></div>' +
            '<div id="rk900Rooms" class="rk900-rooms" role="list" aria-label="톡방 목록"></div>' +
            '<div id="rk900Create" class="rk900-create" hidden>' +
              '<div class="rk900-csheet" role="dialog" aria-modal="true" aria-label="새 톡방 만들기">' +
                '<header class="rk900-chd"><b>새 톡방 만들기</b><button type="button" class="rk900-icb" data-a="create-x" aria-label="방 만들기 닫기">' + IC.x + '</button></header>' +
                '<p class="rk900-clb">1탭으로 방 종류를 고르세요</p>' +
                '<div class="rk900-modgrid" id="rk900ModGrid"></div>' +
                '<input id="rk900CreateName" class="rk900-cinput" type="text" maxlength="24" placeholder="톡방 이름 (예: 강남 렉카 출동방)" aria-label="톡방 이름">' +
                '<button type="button" class="rk900-cbtn" id="rk900CreateGo" data-a="create-go">톡방 만들기</button>' +
              '</div>' +
            '</div>' +
          '</aside>' +
          '<main class="rk900-main" id="rk900Main">' +
            '<div id="rk900Empty" class="rk900-empty">' + modAvHtml('general') + '<b>톡방을 선택해 주세요</b><span>왼쪽 목록에서 톡방을 누르거나 + 새 톡방으로 만들어요</span></div>' +
            '<section id="rk900Room" class="rk900-rm" hidden aria-label="레키톡 톡방"></section>' +
            '<section id="rk900Dm" class="rk900-dm" hidden aria-label="1:1 비밀 대화"></section>' +
            '<section id="rk900Map" class="rk900-map" hidden aria-label="안심 위치 지도"></section>' +
            '<section id="rk900VidFs" class="rk900-vidfs" hidden aria-label="공유 영상 전체화면"></section>' +
          '</main>' +
        '</div>' +
        '<section id="rk900Call" class="rk900-call" hidden aria-label="방 전체 통화"></section>' +
        '<div id="rk900Attach" class="rk900-sheetwrap" hidden></div>' +
        '<div id="rk900MsgAct" class="rk900-sheetwrap" hidden></div>' +
        '<div id="rk900Toast" role="status" aria-live="polite"></div>' +
        '<input id="rk900FileImg" type="file" accept="image/*" hidden aria-hidden="true">' +
        '<input id="rk900FileCam" type="file" accept="image/*" capture="environment" hidden aria-hidden="true">' +
        '<input id="rk900FileVid" type="file" accept="video/*" hidden aria-hidden="true">' +
        '<input id="rk900FileAny" type="file" hidden aria-hidden="true">' +
      '</div>';
    while (wrap.firstChild) document.body.appendChild(wrap.firstChild);
    root = id('rk900Root'); roomEl = id('rk900Room'); dmEl = id('rk900Dm'); mapEl = id('rk900Map'); vidEl = id('rk900VidFs');
    callEl = id('rk900Call'); attachEl = id('rk900Attach'); actEl = id('rk900MsgAct'); toastEl = id('rk900Toast');
    emptyEl = id('rk900Empty'); listEl = id('rk900Rooms'); sideEl = id('rk900Side'); mainEl = id('rk900Main');
    built = true;
  }

  /* ── 하단 4탭 «모임» → «레키톡톡방» 패치 + 클릭 가로채기 (#224002 확정) ──── */
  function patchTab() {
    try {
      var b = q('#rk101Tab .rk101-tb[data-tab="meet"]');
      if (!b) return;
      var lb = q('.rk101-tb-lb', b);
      if (lb && lb.textContent !== '레키톡톡방') lb.textContent = '레키톡톡방';
      if (b.getAttribute('aria-label') !== '레키톡톡방 — 레키톡 톡방') b.setAttribute('aria-label', '레키톡톡방 — 레키톡 톡방');
    } catch (e) {}
  }
  function installTabHook() {
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('#rk101Tab .rk101-tb[data-tab="meet"]') : null;
      if (!b) return;
      e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
      tick(); openRoot();
    }, true);
    try {
      if (window.MutationObserver) {
        var t = id('rk101Tab');
        if (t) new MutationObserver(patchTab).observe(t, { childList: true, subtree: true, characterData: true });
      }
    } catch (e1) {}
  }

  /* ── root 열기/닫기 · view 반영 ──────────────────────────────────────────── */
  function applyView() {
    if (!root) return;
    root.hidden = !S.open;
    H.classList.toggle('rk900-on', S.open);
    root.setAttribute('data-rk900v', S.view);
    H.setAttribute('data-rk900v', S.view);
    emptyEl.hidden = S.view !== 'list';
    roomEl.hidden = S.view !== 'room';
    dmEl.hidden = S.view !== 'dm';
    mapEl.hidden = !S.mapOpen;
    vidEl.hidden = !S.vidOpen;
    callEl.hidden = !(S.call.on && !S.call.min);
    patchTab();
  }
  function openRoot() {
    if (S.open) return true;
    S.open = true; S.view = 'list'; S.roomId = null; S.dmMid = null; S.mapOpen = false; S.vidOpen = false;
    S.mini = { roomId: null, state: 'closed' }; S.reply = null; S.attachOpen = false; S.createOpen = false; S.stickerOpen = false; S.threads = {};
    histPush('rk900', function () { doCloseRoot(); });
    applyView(); paintList(); S.ev.opens++; act('open');
    return true;
  }
  function doCloseRoot() {
    if (!S.open) return;
    closeAttach(true); closeMsgAct(true); doEndCall(true);
    S.stickerOpen = false;
    S.open = false; S.view = 'list'; S.roomId = null; S.dmMid = null; S.mapOpen = false; S.vidOpen = false;
    applyView(); H.removeAttribute('data-rk900v'); act('close');
  }
  function closeRootUI() {
    if (!S.open) return;
    if (histHas('rk900')) { doCloseRoot(); histRemove('rk900'); }
    else doCloseRoot();
  }

  /* ── 목록 ────────────────────────────────────────────────────────────────── */
  function lastPreview(r) {
    var blocked = {};
    r.members.forEach(function (m) { if (m.blocked) blocked[m.id] = 1; });
    for (var i = r.msgs.length - 1; i >= 0; i--) {
      var m = r.msgs[i];
      if (blocked[m.who]) continue;
      var nm = m.who === 'me' ? '나' : (whoOf(m.who, function (x) { return memberOf(r, x); }).name);
      var body = m.type === 'photo' ? '사진' : m.type === 'video' ? ('영상 0:' + (m.dur || 20)) : m.type === 'voice' ? ('음성 0:' + pad2(m.dur || 0)) : m.type === 'file' ? (m.fileName || '파일') : m.text;
      return nm + ': ' + String(body || '').replace(/\s+/g, ' ');
    }
    return '아직 대화가 없어요';
  }
  function roomLastTime(r) {
    var m = r.msgs[r.msgs.length - 1]; return m ? m.time : '';
  }
  function paintList() {
    if (!listEl) return;
    var rooms = S.rooms.slice().sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
    id('rk900RoomCount').textContent = String(rooms.length);
    if (!rooms.length) { listEl.innerHTML = '<div class="rk900-rooms-empty">아직 톡방이 없어요.<br>+ 새 톡방을 눌러 첫 톡방을 만들어 보세요.</div>'; return; }
    var h = '';
    rooms.forEach(function (r) {
      var M = MODULES[r.module] || MODULES.general;
      var others = r.members.filter(function (m) { return !m.blocked; }).sort(function (a, b) { return (b.online ? 1 : 0) - (a.online ? 1 : 0); });
      var a1 = others[0] || { av: M.icon, color: M.c2 };
      var a2 = others[1] || null;
      var on = (S.view === 'room' && S.roomId === r.id);
      h += '<button type="button" class="rk900-rcard' + (on ? ' is-on' : '') + '" data-a="room" data-id="' + esc(r.id) + '" role="listitem" aria-label="' + esc(r.name) + ' 톡방 열기">' +
        '<span class="rk900-rcl">' + avHtml(a1) + (a2 ? avHtml(a2, 'is-b') : '') + '</span>' +
        '<span class="rk900-rtx">' +
          '<span class="rk900-rrow1"><span class="rk900-rname">' + esc(r.name) + '</span><span class="rk900-mchip" style="--mc:' + M.c2 + ';--mb:' + M.bg + ';--ml:' + M.br + '">' + esc(M.s) + '</span>' + (r.locOn ? '<span class="rk900-mchip" style="--mc:#047857;--mb:rgba(209,250,229,.9);--ml:rgba(16,185,129,.3)">위치 ON</span>' : '') + '</span>' +
          '<span class="rk900-rlast">' + esc(lastPreview(r)) + '</span>' +
        '</span>' +
        '<span class="rk900-rside"><span class="rk900-rtime">' + esc(roomLastTime(r)) + '</span>' + (r.unread ? '<span class="rk900-unread">' + r.unread + '</span>' : '') + '</span>' +
      '</button>';
    });
    listEl.innerHTML = h;
  }

  /* ── 방 만들기 (1탭 모듈) ────────────────────────────────────────────────── */
  function openCreate() {
    S.createOpen = true; S.createModule = 'general';
    id('rk900CreateName').value = '';
    id('rk900Create').hidden = false;
    try { toastEl.classList.remove('is-on'); } catch (eT) {}
    paintCreate(); act('create-open');
  }
  function closeCreate(silent) {
    S.createOpen = false; var c = id('rk900Create'); if (c) c.hidden = true;
    if (!silent) act('create-close');
  }
  function selectModule(k) {
    if (!MODULES[k]) return;
    S.createModule = k; paintCreate(); act('module ' + k);
  }
  function paintCreate() {
    var g = id('rk900ModGrid'); if (!g) return;
    var h = '';
    MOD_KEYS.forEach(function (k) {
      var M = MODULES[k];
      h += '<button type="button" class="rk900-mod' + (k === 'family' ? ' is-wide' : '') + (S.createModule === k ? ' is-on' : '') + '" data-a="module" data-m="' + k + '" aria-pressed="' + (S.createModule === k) + '" style="--c1:' + M.c + ';--c2:' + M.c2 + ';--bg:' + M.bg + ';--ring:' + M.ring + '">' +
        '<span class="rk900-mod-ic">' + IC[M.icon] + '</span>' +
        '<span class="rk900-mod-tx"><b>' + M.t + '</b><span>' + M.desc + '</span></span>' +
        '<span class="rk900-mod-check">' + IC.check + '</span>' +
      '</button>';
    });
    g.innerHTML = h;
    var inp = id('rk900CreateName');
    if (inp) {
      var M = MODULES[S.createModule];
      inp.placeholder = '톡방 이름 (예: ' + ({ general: '주말 등산 모임', tow: '강남 렉카 출동방', trade: '5톤 윙바디 직거래', logistics: '물류 배송팀', family: '우리 가족' }[S.createModule]) + ')';
    }
  }
  function createRoom() {
    var k = S.createModule; var M = MODULES[k] || MODULES.general;
    var inp = id('rk900CreateName'); var nm = (inp && inp.value || '').trim().slice(0, 24) || ({ general: '새 동호회 톡방', tow: '새 렉카 출동방', trade: '새 중고차 톡방', logistics: '새 물류 팀방', family: '우리 가족' }[k]);
    var pool = S.rooms.length ? S.rooms[(S.rooms.length - 1)].members.slice(0, 4) : [];
    var pem = [];
    (function () {
      var src = roomById(k === 'family' ? 'r_family' : k === 'tow' ? 'r_tow' : k === 'trade' ? 'r_trade' : k === 'logistics' ? 'r_logi' : 'r_club');
      if (src) src.members.slice(0, 4).forEach(function (m) { var c = JSON.parse(JSON.stringify(m)); c.online = true; c.typing = false; c.blocked = false; c.host = false; pem.push(c); });
    })();
    var nr = {
      id: nextId('r'), name: nm, module: k, at: now(), unread: 0,
      notice: ({ family: '가족 안심 위치는 [위치 공유 켜기]를 누른 사람만 동 단위로 보여요', tow: '출동 전 안전장비 · 윈치 체크', trade: '계좌 이체 전 계기판·등록증 대조 필수', logistics: '오늘 배차 일정은 공지에 고정돼요', general: '새 톡방 공지 — 첫 공지를 고정해 보세요' }[k] || ''),
      noticeClosed: false, locOn: false,
      dispatch: (k === 'tow' || k === 'logistics') ? { no: (k === 'tow' ? 'N' : 'L-') + (3000 + Math.floor(Math.random() * 900)), from: '대기 중', to: '미정', step: 0 } : null,
      members: pem, dms: {},
      msgs: [{ id: nextId('s'), who: 'rekki', type: 'text', bot: true, text: '새 톡방이 열렸어요. ' + (k === 'family' ? '가족 안심 위치를 켜면 동 단위로 서로 확인해요.' : '참석자 아이콘을 누르면 1:1 비밀 대화가 열려요.'), time: hhmm() }]
    };
    S.rooms.push(nr); save(); closeCreate(true); paintList();
    toast('톡방을 만들었어요 · ' + M.t);
    openRoom(nr.id);
    act('create ' + k + ' ' + nr.id);
    return nr.id;
  }

  /* ── 톡방(그룹) ──────────────────────────────────────────────────────────── */
  function openRoom(rid) {
    var r = roomById(rid); if (!r) return false;
    if (S.view === 'dm' && histHas('rk900dm')) { doCloseDm(); histRemove('rk900dm'); }
    if (S.mapOpen) { doCloseMap(); if (histHas('rk900map')) histRemove('rk900map'); }
    if (S.vidOpen) { doCloseVideo(); if (histHas('rk900vid')) histRemove('rk900vid'); }
    r.unread = 0;
    S.roomId = rid; S.view = 'room'; S.reply = null; S.draft = ''; S.forceScroll = true; S.stickerOpen = false;
    if (S.mini.roomId !== rid) S.mini = { roomId: rid, state: 'closed' };
    if (!histHas('rk900room')) histPush('rk900room', function () { doCloseRoom(); });
    applyView(); paintRoom(); paintList();
    S.ev.rooms++; act('room-open ' + rid);
    return true;
  }
  function doCloseRoom() {
    if (S.view !== 'room') return;
    if (S.rec.active) stopVoiceRec(true);
    S.view = 'list'; S.roomId = null; S.mini = { roomId: null, state: 'closed' }; S.reply = null; S.draft = '';
    S.mapOpen = false; S.vidOpen = false; S.attachOpen = false; S.stickerOpen = false; S.threads = {};
    applyView(); paintList(); act('room-close');
  }
  function closeRoomUI() {
    if (S.view !== 'room') return;
    if (histHas('rk900room')) { doCloseRoom(); histRemove('rk900room'); }
    else doCloseRoom();
  }

  function locSummary(r) {
    var seen = {}, n = 0, first = '';
    allMembers(r).forEach(function (m) {
      if (m.blocked) return; var d = shortLoc(m); if (!d) return;
      if (!seen[d]) { seen[d] = 1; n++; if (!first) first = d; }
    });
    return n > 1 ? (first + ' 외 ' + (n - 1) + '곳') : first;
  }

  function railHtml(r) {
    var mem = allMembers(r);
    var sorted = mem.slice().sort(function (a, b) {
      if (!!a.mine !== !!b.mine) return a.mine ? -1 : 1;
      var ao = (!a.blocked && a.online) ? 0 : 1, bo = (!b.blocked && b.online) ? 0 : 1;
      return ao - bo;
    });
    var MAX = 6, show = sorted.slice(0, MAX), rest = sorted.length - show.length;
    var locOn = !!r.locOn;
    var h = '<div class="rk900-rail"><div class="rk900-rail-row">';
    show.forEach(function (m) {
      var pulse = (!m.mine && (m.typing || m.speaking) && !m.blocked);
      var dong = locOn && !m.blocked ? shortLoc(m) : '';
      h += '<button type="button" class="rk900-pav' + (pulse ? ' is-pulse' : '') + (m.host ? ' is-host' : (m.cohost ? ' is-cohost' : '')) + (m.blocked ? ' is-blocked' : '') + '" data-a="pav" data-mid="' + esc(m.id) + '" aria-label="' + esc(m.mine ? '나' : m.name) + (dong ? ' · ' + esc(dong) : '') + (m.mine ? '' : ' — 1:1 비밀 대화') + '">' +
        '<span class="rk900-pav-av" style="--c1:' + lighten(m.color, 0.38) + ';--c2:' + m.color + '">' + (AVSVG[m.av] || AVSVG.man) +
          '<i class="dot' + ((m.online && !m.blocked) ? ' on' : '') + '"></i><i class="host" aria-hidden="true">' + IC.crown + '</i><i class="cohost" aria-hidden="true">' + IC.cohost + '</i></span>' +
        '<span class="rk900-pav-n' + (m.mine ? ' is-me' : '') + (m.host ? ' is-host' : (m.cohost ? ' is-cohost' : '')) + '">' + esc(m.mine ? '나' : (m.blocked ? m.name + ' 차단' : m.name)) + '</span>' +
        (dong ? '<span class="rk900-pav-d">' + esc(dong) + '</span>' : '') +
      '</button>';
    });
    if (rest > 0) h += '<button type="button" class="rk900-pav rk900-pav-plus" data-a="pav-plus" data-n="' + rest + '" aria-label="참석자 ' + rest + '명 더 있어요"><span class="rk900-pav-av">+' + rest + '</span><span class="rk900-pav-n">더</span></button>';
    h += '</div><div class="rk900-locrow">';
    h += '<button type="button" class="rk900-loctog' + (locOn ? ' is-on' : '') + '" data-a="loc" aria-pressed="' + (locOn ? 'true' : 'false') + '">' + IC.pin + '<span>' + (locOn ? '위치 공유 켬' : '위치 공유 켜기') + '</span></button>';
    if (locOn) {
      h += '<span class="rk900-locsum">' + esc(locSummary(r) || '위치 공유 중') + '</span>';
      h += '<button type="button" class="rk900-mapbtn" data-a="map">' + IC.map + '<span>지도 보기</span></button>';
    } else {
      h += '<span class="rk900-locsum">기본 OFF · 켤 때만 동·구 표시</span>';
    }
    h += '</div></div>';
    return h;
  }

  function dispatchHtml(d) {
    var STEPS = ['대기', '수락', '이동', '4/4 완료'];
    var step = clamp(d.step | 0, 0, 3);
    var pct = Math.round(step / 3 * 1000) / 10;
    var stTxt = step >= 3 ? '4/4 완료' : step === 2 ? '이동 중' : step === 1 ? '수락됨' : '대기 중';
    var h = '<div class="rk900-dc' + (step >= 3 ? ' is-done' : '') + '" data-dc="1" aria-label="배차 카드 ' + esc(d.no) + ' · ' + stTxt + '">' +
      '<div class="rk900-dc-top"><b class="rk900-dc-no">배차 #' + esc(d.no) + '</b><span class="rk900-dc-route">' + esc(d.from) + ' → ' + esc(d.to) + '</span><i class="rk900-dc-state">' + stTxt + '</i></div>' +
      '<div class="rk900-dcs"><div class="rk900-dcline"><i style="width:' + pct + '%"></i><b class="rk900-dcdot" style="left:' + pct + '%"></b></div><div class="rk900-dsteps">';
    STEPS.forEach(function (s, i) {
      h += '<span class="rk900-dstep' + (i < step ? ' is-done' : i === step ? ' is-on' : '') + '"><i></i><em>' + s + '</em></span>';
    });
    h += '</div></div></div>';
    return h;
  }
  function dispatchNext() {
    var r = room(); if (!r || !r.dispatch) return false;
    if (r.dispatch.step >= 3) return false;
    r.dispatch.step++; save();
    if (S.view === 'room' && roomEl) {
      var el = q('.rk900-dc', roomEl);
      if (el) {
        var tmp = document.createElement('div');
        tmp.innerHTML = dispatchHtml(r.dispatch);
        if (tmp.firstChild) el.parentNode.replaceChild(tmp.firstChild, el);
      }
    }
    act('dispatch-step ' + r.dispatch.step);
    return true;
  }

  function familyHtml(r) {
    var h = '<div class="rk900-fam" data-fam="1">';
    if (!r.locOn) {
      h += '<div class="rk900-fam-top"><b>가족 안심 위치</b><span>위치 공유를 켜면 가족 동 위치가 보여요</span></div>' +
        '<div class="rk900-fam-off">[위치 공유 켜기]를 누른 사람만 · 끄면 즉시 멈춰요</div>';
    } else {
      var mem = allMembers(r).filter(function (m) { return !m.blocked; }).slice(0, 4);
      h += '<div class="rk900-fam-top"><b>가족 안심 위치</b><span>동 단위 · 방금 업데이트</span></div><div class="rk900-fam-row">';
      mem.forEach(function (m) {
        h += '<span class="rk900-fam-chip">' + avHtml(m) + esc(m.mine ? '나' : m.name) + ' <em>' + esc(shortLoc(m)) + '</em></span>';
      });
      h += '</div>';
    }
    h += '</div>';
    return h;
  }

  /* ── 메시지 렌더 ─────────────────────────────────────────────────────────── */
  var PHOTO_SVG = [
    '<svg viewBox="0 0 160 120" aria-hidden="true"><defs><linearGradient id="rk900pg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ec5f8"/><stop offset="1" stop-color="#e8f3ff"/></linearGradient></defs><rect width="160" height="120" fill="url(#rk900pg1)"/><rect y="84" width="160" height="36" fill="#475569"/><path d="M0 96h160" stroke="#cbd5e1" stroke-width="2" stroke-dasharray="10 7"/><g transform="translate(30 36)"><rect x="4" y="22" width="38" height="21" rx="4" fill="#1d4ed8"/><path d="M42 26h10l10 10v7H42z" fill="#1d4ed8"/><circle cx="16" cy="46" r="6.5" fill="#0f172a" stroke="#cbd5e1" stroke-width="2"/><circle cx="50" cy="46" r="6.5" fill="#0f172a" stroke="#cbd5e1" stroke-width="2"/><rect x="10" y="11" width="15" height="5" rx="2.5" fill="#fbbf24"/><path d="M6 22l-6-9h7" stroke="#1d4ed8" stroke-width="3" fill="none" stroke-linecap="round"/></g><rect x="7" y="7" width="46" height="16" rx="8" fill="rgba(2,6,23,.62)"/><text x="30" y="19" font-size="10" font-weight="800" fill="#fff" text-anchor="middle">현장 16:06</text></svg>',
    '<svg viewBox="0 0 160 120" aria-hidden="true"><defs><linearGradient id="rk900pg2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b7d9f7"/><stop offset="1" stop-color="#f1f7fd"/></linearGradient></defs><rect width="160" height="120" fill="url(#rk900pg2)"/><rect y="88" width="160" height="32" fill="#334155"/><g transform="translate(34 34)"><path d="M6 38l6-18a8 8 0 0 1 7.4-5h30a8 8 0 0 1 6.6 3.5l10 14H80a6 6 0 0 1 6 6v5H6z" fill="#e2e8f0"/><circle cx="26" cy="44" r="7" fill="#0f172a"/><circle cx="62" cy="44" r="7" fill="#0f172a"/><path d="M24 20h24l4 8H20z" fill="#60a5fa" opacity=".85"/><rect x="30" y="54" width="30" height="4" rx="2" fill="#f97316"/></g><rect x="107" y="7" width="46" height="16" rx="8" fill="rgba(2,6,23,.62)"/><text x="130" y="19" font-size="10" font-weight="800" fill="#fff" text-anchor="middle">현장 16:06</text></svg>'
  ];
  function photoTile(m, idx) {
    var src = (m.photosSrc && m.photosSrc[idx]) || '';
    if (src) return '<button type="button" class="rk900-photo" data-a="photo" data-id="' + esc(m.id) + '" aria-label="사진 보기"><img src="' + esc(src) + '" alt="현장 사진"></button>';
    return '<button type="button" class="rk900-photo" data-a="photo" data-id="' + esc(m.id) + '" aria-label="사진 보기">' + PHOTO_SVG[(m.photos && m.photos[idx]) === 1 ? 1 : 0] + '</button>';
  }
  function msgHtml(m, getM, ctx, blocked) {
    if (blocked && blocked[m.who]) return '';
    var mine = m.who === 'me', rekki = m.who === 'rekki';
    var u = whoOf(m.who, getM);
    var body = '';
    if (m.quote) {
      var qn = whoOf(m.quote.who, getM).name;
      body += '<div class="rk900-quote"><b>↳ ' + esc(qn) + '</b><span>' + esc(m.quote.text) + '</span></div>';
    }
    if (m.type === 'photo') {
      var ph = (m.photos || [0, 1]);
      body += '<div class="rk900-photos">' + ph.map(function (p, i) { return photoTile(m, i); }).join('') + '</div>';
      if (m.text) body += '<div class="rk900-mtxt" style="margin-top:4px">' + esc(m.text) + '</div>';
    } else if (m.type === 'video') {
      body += '<button type="button" class="rk900-vmsg" data-a="vmsg" data-id="' + esc(m.id) + '" aria-label="공유 영상 ' + (m.dur || 20) + '초 — 미니 영상창 열기">' +
        '<video muted playsinline preload="metadata" src="' + esc(m.videoUrl || 'assets/mini-tv-drive.mp4') + '#t=0.1" tabindex="-1"></video>' +
        '<span class="rk900-vplay"><i>' + IC.play + '</i></span><span class="rk900-vdur">0:' + pad2(m.dur || 20) + '</span></button>';
      if (m.text) body += '<div class="rk900-mtxt" style="margin-top:4px">' + esc(m.text) + '</div>';
    } else if (m.type === 'voice') {
      body += '<div class="rk900-voi" data-voi="' + esc(m.id) + '"><button type="button" class="rk900-voi-play" data-a="voice-play" data-id="' + esc(m.id) + '" aria-label="음성 메시지 ' + (m.dur || 7) + '초 듣기">' + IC.play + '</button>' +
        '<span class="rk900-vbars">' + new Array(14).join('<i></i>') + '</span><span class="rk900-voi-dur">0:' + pad2(m.dur || 7) + '</span></div>';
    } else if (m.type === 'file') {
      body += '<div class="rk900-file">' + IC.file + '<div><b>' + esc(m.fileName || '파일') + '</b><span>' + esc(fmtSize(m.fileSize)) + '</span></div></div>';
    } else if (m.type === 'sticker') {
      var stk = stickerOf(m.stk);
      if (stk) body += '<div class="rk900-stkmsg" data-stk="' + stk.id + '"><img class="rk900-stkmsg-img" src="' + STK_BASE + stk.file + '?v=904" alt="' + esc(stk.lb) + ' 스티커" draggable="false" decoding="async"></div>';
      else body += esc(m.text || '');
    } else {
      body += esc(m.text || '');
    }
    var rep = '';
    if (m.replies && m.replies.length) {
      var open = !!S.threads[m.id];
      rep += '<button type="button" class="rk900-replylink" data-a="replylink" data-id="' + esc(m.id) + '" aria-expanded="' + (open ? 'true' : 'false') + '">↳ 댓글 ' + m.replies.length + (open ? ' 접기' : '') + '</button>';
      if (open) {
        rep += '<div class="rk900-thread">' + m.replies.map(function (rp) {
          var rn = whoOf(rp.who, getM).name;
          return '<div class="rk900-tline"><b>' + esc(rn) + '</b> ' + esc(rp.text) + '<em>' + esc(rp.time || '') + '</em></div>';
        }).join('') + '</div>';
      }
    }
    return '<div class="rk900-msg' + (mine ? ' is-me' : '') + (rekki ? ' is-rekki' : '') + '" data-mid="' + esc(m.id) + '" data-ctx="' + ctx + '">' +
      (mine ? '' : '<span class="rk900-mav' + (u.host ? ' is-host' : (u.cohost ? ' is-cohost' : '')) + '" style="--c1:' + lighten(u.color, 0.38) + ';--c2:' + u.color + '">' + (AVSVG[u.av] || AVSVG.man) + '</span>') +
      '<div class="rk900-mcol">' +
        (mine ? '' : '<span class="rk900-mname">' + esc(u.name) + '</span>') +
        '<div class="rk900-mrow"><div class="rk900-bub' + (rekki ? ' is-bot' : '') + (m.type === 'sticker' ? ' is-stk' : '') + '">' + body + '</div><span class="rk900-mtime">' + esc(m.time || '') + '</span></div>' +
        rep +
      '</div>' +
    '</div>';
  }
  function roomBlockedSet(r) { var o = {}; r.members.forEach(function (m) { if (m.blocked) o[m.id] = 1; }); return o; }
  function msgsHtml(r) {
    var blocked = roomBlockedSet(r);
    var getM = function (x) { return memberOf(r, x); };
    var h = '';
    var blockedList = r.members.filter(function (m) { return m.blocked; });
    var linesDone = {};
    r.msgs.forEach(function (m) {
      if (blocked[m.who]) {
        if (!linesDone[m.who]) { linesDone[m.who] = 1; h += '<div class="rk900-sysline">' + esc(memberOf(r, m.who).name) + ' 님을 차단했어요 · 이 방에서 ' + esc(memberOf(r, m.who).name) + ' 님의 메시지는 보이지 않아요</div>'; }
        return;
      }
      h += msgHtml(m, getM, 'room', blocked);
    });
    if (blockedList.length && !Object.keys(linesDone).length) {
      blockedList.forEach(function (m) { h += '<div class="rk900-sysline">' + esc(m.name) + ' 님을 차단했어요</div>'; });
    }
    return h;
  }

  /* ── 미니 영상창 ─────────────────────────────────────────────────────────── */
  function videoMsgOf(r) {
    if (!r) return null;
    for (var i = r.msgs.length - 1; i >= 0; i--) if (r.msgs[i].type === 'video' && !((memberOf(r, r.msgs[i].who) || {}).blocked)) return r.msgs[i];
    return null;
  }
  function miniHtml(r) {
    var vm = videoMsgOf(r);
    if (!vm || S.mini.state === 'closed' || S.mini.roomId !== r.id) return '';
    if (S.mini.state === 'pill') {
      return '<button type="button" class="rk900-minipill" data-a="mini-expand" aria-label="공유 영상 미니창 펼치기">' + IC.play + '<span>현장 영상 · 0:' + pad2(vm.dur || 20) + ' · 펼치기</span></button>';
    }
    return '<div class="rk900-mini" data-a="mini-full" role="button" aria-label="현장 영상 16:9 미니창 — 누르면 전체화면">' +
      '<video src="' + esc(vm.videoUrl || 'assets/mini-tv-drive.mp4') + '" muted loop autoplay playsinline preload="metadata"></video>' +
      '<div class="rk900-mini-top"><span class="rk900-mini-lb">현장 영상 · 0:' + pad2(vm.dur || 20) + '</span>' +
      '<button type="button" data-a="mini-pill" aria-label="알약으로 접기">' + IC.chevD + '</button>' +
      '<button type="button" data-a="mini-close" aria-label="미니 영상 닫기">' + IC.x + '</button></div>' +
    '</div>';
  }
  function syncMini() {
    try { var v = q('#rk900Room .rk900-mini video'); if (v) { v.muted = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); } } catch (e) {}
  }

  /* ── 톡방 paint ──────────────────────────────────────────────────────────── */
  function callBarHtml() {
    if (!(S.call.on && S.call.min)) return '';
    return '<div class="rk900-callbar" id="rk900CallBar"><b>● 통화 중 · <span id="rk900CallTime2">' + fmtDur(callElapsed()) + '</span></b>' +
      '<button type="button" data-a="callbar-open">돌아가기</button><button type="button" class="is-end" data-a="callbar-end">종료</button></div>';
  }
  function replyBarHtml(ctx) {
    if (!S.reply || S.reply.ctx !== ctx) return '';
    return '<div class="rk900-replybar" id="rk900ReplyBar"><span>' + esc(S.reply.label) + '</span><button type="button" data-a="reply-x" aria-label="답장 취소">' + IC.x + '</button></div>';
  }
  /* v904(75번) — 움직이는 스티커 트레이 (입력창 위 · 1탭 전송) */
  function stickerTrayHtml() {
    if (!S.stickerOpen) return '';
    var h = '<div class="rk900-stktray" id="rk900StkTray" role="group" aria-label="레키 움직이는 스티커 — 한 번 누르면 바로 전송">' +
      '<div class="rk900-stkhead"><b>레키 스티커</b><span>1탭이면 바로 보내요</span>' +
      '<button type="button" class="rk900-stkx" data-a="sticker-close" aria-label="스티커 트레이 닫기">' + IC.x + '</button></div>' +
      '<div class="rk900-stkrow">';
    for (var i = 0; i < STICKERS.length; i++) {
      var st = STICKERS[i];
      h += '<button type="button" class="rk900-stk" data-a="sticker" data-stk="' + st.id + '" aria-label="' + esc(st.lb) + ' 스티커 보내기">' +
        '<img class="rk900-stkimg" src="' + STK_BASE + st.file + '?v=904" alt="" draggable="false" decoding="async">' +
        '<span>' + esc(st.lb) + '</span></button>';
    }
    h += '</div></div>';
    return h;
  }
  function roomHtml(r) {
    var M = MODULES[r.module] || MODULES.general;
    var mem = allMembers(r);
    var online = mem.filter(function (m) { return m.online && !m.blocked; }).length;
    var h = '<header class="rk900-rhd">' +
      '<button type="button" class="rk900-icb" data-a="room-back" aria-label="뒤로 — 톡방 목록">' + IC.back + '</button>' +
      modAvHtml(r.module) +
      '<div class="rk900-rhd-tx"><div class="rk900-rhd-r1"><span class="rk900-rhd-name">' + esc(r.name) + '</span></div>' +
      '<div class="rk900-rhd-sub"><span class="rk900-mchip" style="--mc:' + M.c2 + ';--mb:' + M.bg + ';--ml:' + M.br + '">' + esc(M.s) + '</span><span class="rk900-rhd-subtx"><i></i>' + online + '명 온라인 · ' + mem.length + '명</span></div></div>' +
      '<button type="button" class="rk900-callbtn" id="rk900CallBtn" data-a="call" aria-label="방 전체 통화 — 참석자 모두와 말하기">' + IC.phone + '<span>통화</span></button>' +
      '<button type="button" class="rk900-icb" data-a="vid-toggle" aria-label="공유 영상 16:9 미니창">' + IC.video + '</button>' +
    '</header>' + callBarHtml();
    if (r.notice && !r.noticeClosed) {
      h += '<div class="rk900-notice" id="rk900Notice">' + IC.pin + '<span class="rk900-notice-tx">공지 · ' + esc(r.notice) + '</span><button type="button" class="rk900-notice-x" data-a="notice-x" aria-label="공지 닫기">' + IC.x + '</button></div>';
    }
    h += railHtml(r);
    if (r.dispatch) h += dispatchHtml(r.dispatch);
    if (r.module === 'family') h += familyHtml(r);
    h += '<div class="rk900-mwrap"><div class="rk900-msgs" id="rk900Msgs" aria-live="polite">' + msgsHtml(r) + '</div>' + miniHtml(r) + '</div>';
    h += replyBarHtml('room');
    h += stickerTrayHtml();
    h += '<div class="rk900-comp">' +
      '<button type="button" class="rk900-cbtn2" data-a="attach" aria-label="첨부 — 카메라 · 사진 · 동영상 · 음성 · 파일">' + IC.plus + '</button>' +
      '<button type="button" class="rk900-cbtn2 rk900-stkbtn' + (S.stickerOpen ? ' is-on' : '') + '" id="rk900StkBtn" data-a="sticker-toggle" aria-label="레키 스티커 — 움직이는 이모지 트레이" aria-pressed="' + (S.stickerOpen ? 'true' : 'false') + '">' + IC.sticker + '</button>' +
      '<input class="rk900-input" id="rk900Input" type="text" maxlength="300" placeholder="메시지 보내기" autocomplete="off" enterkeyhint="send" aria-label="메시지 입력" value="' + esc(S.draft) + '">' +
      '<button type="button" class="rk900-cbtn2" data-a="mic" aria-label="음성 메시지 녹음">' + IC.mic + '</button>' +
      '<button type="button" class="rk900-cbtn2 is-send" data-a="send" aria-label="보내기">' + IC.send + '</button>' +
    '</div>';
    return h;
  }
  function paintRoom() {
    if (!roomEl) return;
    var r = room(); if (!r) return;
    var oldMs = q('#rk900Msgs', roomEl);
    var oldTop = oldMs ? oldMs.scrollTop : 0, oldSh = oldMs ? oldMs.scrollHeight : 0, oldCh = oldMs ? oldMs.clientHeight : 0;
    var wasBottom = oldMs ? (oldSh - oldTop - oldCh < 48) : true;
    var inp0 = q('#rk900Input', roomEl); if (inp0) { if (S._clearDraft) { S.draft = ''; } else { S.draft = inp0.value; } }
    S._clearDraft = false;
    roomEl.innerHTML = roomHtml(r);
    var ms = q('#rk900Msgs', roomEl);
    if (ms) ms.scrollTop = (S.forceScroll || wasBottom) ? ms.scrollHeight : oldTop;
    S.forceScroll = false;
    syncMini();
  }

  /* ── 1:1 비밀 대화 ──────────────────────────────────────────────────────── */
  var DM_SEED = {
    m_jeonghun: '사장님, 현장 도착하면 바로 연락드릴게요.', f_mom: '지민이 하원 시간 확인했어?', f_dad: '오늘 몇 시에 들어와?',
    t_yongsik: '시운전 언제 오실래요? 매송에서 기다릴게요.', l_giseok: '2차 배차 출발 준비됐습니다.'
  };
  function ensureDm(r, m) {
    if (!r.dms) r.dms = {};
    if (!r.dms[m.id]) {
      r.dms[m.id] = { msgs: [
        { id: nextId('d'), who: 'rekki', type: 'text', bot: true, text: '단톡과 완전히 분리된 1:1 비밀 대화예요. ' + m.name + ' 님만 볼 수 있어요.', time: hhmm(new Date(now() - 32 * 60000)) },
        { id: nextId('d'), who: m.id, type: 'text', text: DM_SEED[m.id] || '무슨 일이세요? 편하게 말씀하세요.', time: hhmm(new Date(now() - 30 * 60000)) }
      ] };
      if (S.view === 'dm' && !S.draft) save();
    }
    return r.dms[m.id];
  }
  function openDm(mid) {
    var r = room(); if (!r) return false;
    if (mid === 'me') { toast('내 아이콘이에요 — 내 정보에서 프로필을 바꿀 수 있어요'); return false; }
    var m = memberOf(r, mid); if (!m) return false;
    ensureDm(r, m);
    if (S.mapOpen) { doCloseMap(); if (histHas('rk900map')) histRemove('rk900map'); }
    if (S.vidOpen) { doCloseVideo(); if (histHas('rk900vid')) histRemove('rk900vid'); }
    S.dmMid = mid; S.view = 'dm'; S.reply = null; S.draft = ''; S.forceScroll = true;
    if (!histHas('rk900dm')) histPush('rk900dm', function () { doCloseDm(); });
    applyView(); paintDm(); S.ev.dms++; act('dm-open ' + mid);
    return true;
  }
  function doCloseDm() {
    if (S.view !== 'dm') return;
    S.dmMid = null; S.reply = null; S.draft = ''; S.threads = {};
    S.view = S.roomId ? 'room' : 'list';
    applyView();
    if (S.view === 'room') { S.forceScroll = false; paintRoom(); }
    act('dm-close');
  }
  function closeDmUI() {
    if (S.view !== 'dm') return;
    if (histHas('rk900dm')) { doCloseDm(); histRemove('rk900dm'); }
    else doCloseDm();
  }
  function dmHtml() {
    var r = room(); var m = memberOf(r, S.dmMid); if (!m) return '';
    var dm = ensureDm(r, m);
    var dmBlocked = m.blocked;
    var h = '<header class="rk900-rhd">' +
      '<button type="button" class="rk900-icb" data-a="dm-back" aria-label="뒤로 — 단톡방으로">' + IC.back + '</button>' +
      avHtml(m) +
      '<div class="rk900-rhd-tx"><div class="rk900-rhd-r1"><span class="rk900-rhd-name">' + esc(m.name) + '</span><span class="rk900-dmchip">' + IC.lock + '비밀 대화</span></div>' +
      '<div class="rk900-rhd-sub">' + (m.online ? '● 온라인' : '○ 오프라인') + (m.host ? ' · 방장' : (m.cohost ? ' · 부방장' : '')) + (r.locOn ? ' · ' + esc(shortLoc(m)) : '') + '</div></div>' +
      '<button type="button" class="rk900-callbtn" data-a="dm-call" aria-label="' + esc(m.name) + ' 님 1:1 호출">' + IC.phone + '<span>호출</span></button>' +
    '</header>' + callBarHtml();
    h += '<div class="rk900-dmact">' +
      '<button type="button" class="is-go" data-a="dm-call">' + IC.bell + '호출</button>' +
      '<button type="button" data-a="dm-host">' + IC.crown + (m.host ? '방장 해제' : '방장 초대') + '</button>' +
      '<button type="button" data-a="dm-cohost">' + IC.cohost + (m.cohost ? '부방장 해제' : '부방장 임명') + '</button>' +
      '<button type="button" class="' + (dmBlocked ? 'is-safe' : 'is-warn') + '" data-a="dm-block">' + IC.block + (dmBlocked ? '차단 해제' : '차단') + '</button>' +
      '<button type="button" class="' + (r.locOn ? 'is-safe' : '') + '" data-a="dm-map">' + IC.map + '지도 보기</button>' +
    '</div>';
    h += '<div class="rk900-dminfo">' + IC.lock + '<span>단톡방과 분리된 1:1 비밀 대화 · 나와 ' + esc(m.name) + ' 님만 볼 수 있어요</span></div>';
    if (dmBlocked) {
      h += '<div class="rk900-dmblocked">' + avHtml(m) + '<b>' + esc(m.name) + ' 님을 차단했어요</b><span>서로의 메시지가 보이지 않아요 · 필요하면 차단을 풀 수 있어요</span>' +
        '<button type="button" data-a="dm-block">차단 해제</button></div>';
    } else {
      var getM = function (x) { return x === m.id ? m : memberOf(r, x); };
      h += '<div class="rk900-mwrap"><div class="rk900-msgs" id="rk900DmMsgs" aria-live="polite">' + dm.msgs.map(function (x) { return msgHtml(x, getM, 'dm', null); }).join('') + '</div></div>';
      h += replyBarHtml('dm');
      h += stickerTrayHtml();
      h += '<div class="rk900-comp">' +
        '<button type="button" class="rk900-cbtn2" data-a="attach" aria-label="첨부 — 사진 · 음성">' + IC.plus + '</button>' +
        '<button type="button" class="rk900-cbtn2 rk900-stkbtn' + (S.stickerOpen ? ' is-on' : '') + '" data-a="sticker-toggle" aria-label="레키 스티커 — 움직이는 이모지 트레이" aria-pressed="' + (S.stickerOpen ? 'true' : 'false') + '">' + IC.sticker + '</button>' +
        '<input class="rk900-input" id="rk900DmInput" type="text" maxlength="300" placeholder="' + esc(m.name) + ' 님에게 귓속말" autocomplete="off" enterkeyhint="send" aria-label="비밀 대화 입력" value="' + esc(S.draft) + '">' +
        '<button type="button" class="rk900-cbtn2 is-send" data-a="send" aria-label="보내기">' + IC.send + '</button>' +
      '</div>';
    }
    return h;
  }
  function paintDm() {
    if (!dmEl) return;
    var oldMs = q('#rk900DmMsgs', dmEl);
    var oldTop = oldMs ? oldMs.scrollTop : 0, oldSh = oldMs ? oldMs.scrollHeight : 0, oldCh = oldMs ? oldMs.clientHeight : 0;
    var wasBottom = oldMs ? (oldSh - oldTop - oldCh < 48) : true;
    var inp0 = q('#rk900DmInput', dmEl); if (inp0) { if (S._clearDraft) { S.draft = ''; } else { S.draft = inp0.value; } }
    S._clearDraft = false;
    dmEl.innerHTML = dmHtml();
    var ms = q('#rk900DmMsgs', dmEl);
    if (ms) ms.scrollTop = (S.forceScroll || wasBottom) ? ms.scrollHeight : oldTop;
    S.forceScroll = false;
  }

  /* ── 위치 공유 · 안심 지도 ──────────────────────────────────────────────── */
  function toggleLoc() {
    var r = room(); if (!r) return false;
    r.locOn = !r.locOn; save(); S.ev.loc++;
    if (S.view === 'room') paintRoom();
    paintList();
    toast(r.locOn ? '위치 공유를 켰어요 — 이 방 참석자에게만 동 단위로 보여요' : '위치 공유를 껐어요');
    act('loc ' + (r.locOn ? 'on' : 'off'));
    return r.locOn;
  }
  function mercX(lng, w) { return (lng + 180) / 360 * w; }
  function mercY(lat, w) { var s = Math.sin(lat * Math.PI / 180); s = clamp(s, -0.9999, 0.9999); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * w; }
  function openMap(mid) {
    var r = room(); if (!r) return false;
    if (!r.locOn) { toast('위치 공유를 켜야 지도를 볼 수 있어요'); return false; }
    S.mapMid = mid || null; S.mapOpen = true;
    if (!histHas('rk900map')) histPush('rk900map', function () { doCloseMap(); });
    applyView(); paintMap(); S.ev.maps++; act('map-open' + (mid ? ' ' + mid : ''));
    return true;
  }
  function doCloseMap() { S.mapOpen = false; S.mapMid = null; applyView(); }
  function closeMapUI() {
    if (!S.mapOpen) return;
    if (histHas('rk900map')) { doCloseMap(); histRemove('rk900map'); }
    else doCloseMap();
  }
  function mapMembers(r) {
    return allMembers(r).filter(function (m) { return !m.blocked && isFinite(m.lat) && isFinite(m.lng); });
  }
  function paintMap() {
    var r = room(); if (!r) return;
    var mem = mapMembers(r);
    var h = '<header class="rk900-rhd">' +
      '<button type="button" class="rk900-icb" data-a="map-back" aria-label="뒤로 — 톡방으로">' + IC.back + '</button>' +
      '<div class="rk900-rhd-tx"><div class="rk900-rhd-r1"><span class="rk900-rhd-name">안심 위치 지도</span><span class="rk900-mchip" style="--mc:#047857;--mb:rgba(209,250,229,.9);--ml:rgba(16,185,129,.3)">동 단위</span></div>' +
      '<span class="rk900-rhd-sub">위치 공유를 켠 참석자만 표시돼요</span></div>' +
    '</header>' +
    '<div class="rk900-mapbody" id="rk900MapBody"><span class="rk900-mapattr">© OpenStreetMap</span></div>' +
    '<div class="rk900-mapfoot"><div class="rk900-maplist">' +
      mem.map(function (m) {
        return '<span class="rk900-mchip2">' + avHtml(m) + esc(m.mine ? '나' : m.name) + ' · <em>' + esc(shortLoc(m)) + '</em> · ' + (m.age ? m.age + '분 전' : '방금') + '</span>';
      }).join('') +
    '</div><div class="rk900-mapnote">' + esc(r.name) + ' · 위치 공유 ON · 동·구 단위로만 보여요</div></div>';
    mapEl.innerHTML = h;
    try { requestAnimationFrame(function () { try { drawMap(); } catch (e0) {} }); } catch (e1) {}
  }
  function drawMap() {
    var body = id('rk900MapBody'); if (!body) return;
    var r = room(); if (!r) return;
    var W = body.clientWidth, Hh = body.clientHeight; if (W < 20 || Hh < 20) return;
    var mem = mapMembers(r);
    var focus = S.mapMid ? memberOf(r, S.mapMid) : null;
    var cLat = focus ? focus.lat : 37.395, cLng = focus ? focus.lng : 126.855;
    var z = 13, world = 256 * Math.pow(2, z);
    var cx = mercX(cLng, world), cy = mercY(cLat, world);
    var left = cx - W / 2, top = cy - Hh / 2;
    var tx0 = Math.floor(left / 256), tx1 = Math.floor((left + W) / 256), ty0 = Math.floor(top / 256), ty1 = Math.floor((top + Hh) / 256);
    var n = Math.pow(2, z), h = '', ty, tx;
    for (ty = ty0; ty <= ty1; ty++) {
      for (tx = tx0; tx <= tx1; tx++) {
        var xx = ((tx % n) + n) % n;
        h += '<img class="rk900-mtile" alt="" draggable="false" src="https://tile.openstreetmap.org/' + z + '/' + xx + '/' + ty + '.png" style="left:' + Math.round(tx * 256 - left) + 'px;top:' + Math.round(ty * 256 - top) + 'px" onerror="this.style.display=\'none\'">';
      }
    }
    var pts = [];
    mem.forEach(function (m) {
      var x = mercX(m.lng, world) - left, y = mercY(m.lat, world) - top;
      if (x < -30 || x > W + 30 || y < -40 || y > Hh + 40) return;
      pts.push({ x: x, y: y, m: m });
    });
    /* 같은 동 핀 겹침 방지 — 짧은 밀쳐내기 반복 */
    for (var it = 0; it < 14; it++) {
      for (var i = 0; i < pts.length; i++) {
        for (var j = i + 1; j < pts.length; j++) {
          var dx = pts[j].x - pts[i].x, dy = pts[j].y - pts[i].y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          var minD = 62;
          if (dist < minD) {
            if (dist < 0.5) { dx = 1; dy = 0; dist = 1; }
            var push = (minD - dist) / 2;
            pts[i].x -= dx / dist * push; pts[i].y -= dy / dist * push * 0.7;
            pts[j].x += dx / dist * push; pts[j].y += dy / dist * push * 0.7;
          }
        }
      }
      pts.forEach(function (p) { p.x = clamp(p.x, 28, W - 28); p.y = clamp(p.y, 46, Hh - 14); });
    }
    pts.sort(function (a, b) { return (a.m.mine ? 1 : 0) - (b.m.mine ? 1 : 0); });
    pts.forEach(function (p) {
      var m = p.m;
      h += '<span class="rk900-pin' + (m.mine ? ' is-me' : '') + '" style="left:' + Math.round(p.x) + 'px;top:' + Math.round(p.y) + 'px">' +
        '<span class="rk900-av" style="--c1:' + lighten(m.color, 0.38) + ';--c2:' + m.color + '">' + (AVSVG[m.av] || AVSVG.man) + '</span><i></i><span class="rk900-plb">' + esc(m.mine ? '나' : m.name) + ' · ' + esc(shortLoc(m)) + '</span></span>';
    });
    body.innerHTML = h + '<span class="rk900-mapattr">© OpenStreetMap</span>';
    S.mapTiles = (tx1 - tx0 + 1) * (ty1 - ty0 + 1);
  }

  /* ── 영상 전체화면 ──────────────────────────────────────────────────────── */
  function openVideo() {
    var r = room(); var vm = videoMsgOf(r); if (!vm) { toast('이 방에 공유된 영상이 없어요'); return false; }
    S.vidOpen = true;
    if (!histHas('rk900vid')) histPush('rk900vid', function () { doCloseVideo(); });
    paintVidFs(); applyView(); act('video-open'); return true;
  }
  function doCloseVideo() { S.vidOpen = false; applyView(); }
  function closeVideoUI() {
    if (!S.vidOpen) return;
    if (histHas('rk900vid')) { doCloseVideo(); histRemove('rk900vid'); }
    else doCloseVideo();
  }
  function paintVidFs() {
    var r = room(); var vm = videoMsgOf(r); if (!vm) return;
    var who = whoOf(vm.who, function (x) { return memberOf(r, x); }).name;
    vidEl.innerHTML = '<header class="rk900-rhd">' +
      '<button type="button" class="rk900-icb" data-a="vid-back" aria-label="뒤로 — 톡방으로">' + IC.back + '</button>' +
      '<div class="rk900-rhd-tx"><div class="rk900-rhd-r1"><span class="rk900-rhd-name">현장 영상</span><span class="rk900-mchip" style="--mc:#0369a1;--mb:rgba(224,242,254,.9);--ml:rgba(56,189,248,.3)">0:' + pad2(vm.dur || 20) + ' MP4</span></div>' +
      '<span class="rk900-rhd-sub">' + esc(who) + ' 님이 공유 · 16:9</span></div>' +
    '</header>' +
    '<div class="rk900-vidbody"><video src="' + esc(vm.videoUrl || 'assets/mini-tv-drive.mp4') + '" controls autoplay muted loop playsinline></video>' +
    '<div class="rk900-vidcap">20초 MP4 · 알약으로 접어도 톡방에서 계속 볼 수 있어요</div></div>';
  }

  /* ── 방 전체 통화 (미리보기) ────────────────────────────────────────────── */
  function callElapsed() { return S.call.on && S.call.start ? Math.floor((now() - S.call.start) / 1000) : 0; }
  function buildCall() {
    var r = room(); var C = S.call;
    var dmMode = !!C.dm; var m = dmMode && r ? memberOf(r, C.mid) : null;
    var name = dmMode && m ? m.name + ' 님' : (r ? r.name : '톡방');
    var av = dmMode && m ? avHtml(m) : modAvHtml(r ? r.module : 'general');
    var join = dmMode ? [meMember(), m] : allMembers(r).filter(function (x) { return !x.blocked; }).slice(0, 6);
    var h = '<div class="rk900-ctop"><button type="button" class="rk900-icb" data-a="call-min" aria-label="통화 접기 — 톡방으로 돌아가기">' + IC.chevD + '</button>' +
      '<b>' + (dmMode ? '1:1 호출' : '방 전체 통화') + '</b><span id="rk900CallTime">' + fmtDur(callElapsed()) + '</span></div>' +
      '<div class="rk900-cstage">' +
        '<div class="rk900-cring">' + av + '</div>' +
        '<div class="rk900-cname">' + esc(name) + '</div>' +
        '<div class="rk900-cstat" id="rk900CallStat"></div>' +
        '<div class="rk900-cjoin" id="rk900CallJoin">' + join.map(function (x, i) { return avHtml(x, i >= (dmMode ? 2 : C.joined) ? 'is-off' : ''); }).join('') + '</div>' +
        '<div class="rk900-cwave" id="rk900CallWave">' + new Array(16).join('<i></i>') + '</div>' +
        '<button type="button" class="rk900-ptt" id="rk900Ptt" data-a="call-ptt" hidden aria-label="누르고 말하기 — 무전기 모드">' + IC.mic + '<span>누르고 말해요</span></button>' +
        '<div class="rk900-ptthint" id="rk900PttHint" hidden>운전 중엔 말로 ‘수락’ · ‘패스’ 해도 돼요</div>' +
      '</div>' +
      '<div class="rk900-cctl">' +
        '<button type="button" class="rk900-callctl is-on" id="rk900CallMicBtn" data-a="call-mic" aria-label="마이크 켜기·끄기" aria-pressed="true">' + IC.mic + '<span>마이크</span></button>' +
        '<button type="button" class="rk900-callctl is-on" id="rk900CallSpkBtn" data-a="call-spk" aria-label="스피커" aria-pressed="true">' + IC.speaker + '<span>스피커</span></button>' +
        '<button type="button" class="rk900-callctl" id="rk900CallPttBtn" data-a="call-ptt-toggle" aria-label="무전기 모드" aria-pressed="false">' + IC.bell + '<span>무전기</span></button>' +
        '<button type="button" class="rk900-callctl is-end" data-a="call-end" aria-label="통화 종료">' + IC.hang + '<span>종료</span></button>' +
      '</div>' +
      '<div class="rk900-cnote">미리보기 · 지금은 내 마이크만 반응해요 (상대방 음성은 서버 배포 후)</div>';
    callEl.innerHTML = h;
  }
  function syncCallUI() {
    if (!S.call.on) return;
    var C = S.call;
    var stat = id('rk900CallStat'); if (stat) {
      if (C.state === 'ringing') stat.textContent = (C.dm ? '호출 중… · 말로 ‘수락’ 하면 1초 만에 연결' : '참석자에게 연결 중… · 말로 ‘수락’ 하면 바로 연결');
      else stat.textContent = (C.dm ? '연결됨 · 1:1 통화 중' : ('통화 중 · ' + C.joined + '명 참여'));
    }
    var tm = id('rk900CallTime'); if (tm) tm.textContent = fmtDur(callElapsed());
    var tm2 = id('rk900CallTime2'); if (tm2) tm2.textContent = fmtDur(callElapsed());
    var ptt = id('rk900Ptt'); if (ptt) { ptt.hidden = !C.ptt; ptt.classList.toggle('is-down', !!C.pttDown); }
    var hint = id('rk900PttHint'); if (hint) hint.hidden = !C.ptt;
    var mb = id('rk900CallMicBtn'); if (mb) { mb.classList.toggle('is-on', !C.muted); mb.classList.toggle('is-off', C.muted); mb.setAttribute('aria-pressed', C.muted ? 'false' : 'true'); }
    var sb = id('rk900CallSpkBtn'); if (sb) { sb.classList.toggle('is-on', C.spk); sb.classList.toggle('is-off', !C.spk); sb.setAttribute('aria-pressed', C.spk ? 'true' : 'false'); }
    var pb = id('rk900CallPttBtn'); if (pb) { pb.classList.toggle('is-on', C.ptt); pb.setAttribute('aria-pressed', C.ptt ? 'true' : 'false'); }
    var wv = id('rk900CallWave'); if (wv) wv.classList.toggle('is-talk', !!(C.state === 'live' && (C.pttDown || (!C.muted && C.level > 0.24))));
    var jn = id('rk900CallJoin');
    if (jn && C.state === 'live') {
      var r = room();
      var join = C.dm && r ? [meMember(), memberOf(r, C.mid)] : (r ? allMembers(r).filter(function (x) { return !x.blocked; }).slice(0, 6) : []);
      jn.innerHTML = join.map(function (x, i) { return avHtml(x, i >= C.joined ? 'is-off' : ''); }).join('');
    }
  }
  function startCall(fromDm, mid) {
    var r = room(); if (!r) return false;
    if (S.call.on) { restoreCallUI(); return true; }
    var C = S.call;
    C.on = true; C.min = false; C.state = 'ringing'; C.dm = !!fromDm; C.mid = fromDm ? (mid || S.dmMid) : null;
    C.muted = false; C.spk = true; C.ptt = false; C.pttDown = false; C.joined = 1; C.level = 0; C.start = 0;
    histPush('rk900call', function () { doEndCall(true); });
    buildCall(); syncCallUI(); applyView(); S.ev.calls++; act('call-start' + (fromDm ? ' dm' : ''));
    C.ringT = setTimeout(function () {
      if (!C.on || C.state !== 'ringing') return;
      C.state = 'live'; C.start = now(); C.joined = C.dm ? 2 : Math.min(4, allMembers(r).filter(function (x) { return x.online && !x.blocked; }).length + 1);
      syncCallUI(); startCallMic();
      if (S.view === 'room' && C.min) paintRoom();
    }, 1100);
    C.tickT = setInterval(function () { if (C.on) syncCallUI(); }, 500);
    return true;
  }
  function stopCallMic() {
    var C = S.call;
    try { if (C.raf) cancelAnimationFrame(C.raf); } catch (e0) {}
    C.raf = 0;
    try { if (C.stream) C.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e1) {} }); } catch (e2) {}
    C.stream = null;
    try { if (C.ac && C.ac.close) C.ac.close(); } catch (e3) {}
    C.ac = null; C.level = 0;
  }
  function startCallMic() {
    var C = S.call;
    if (C.muted) return;
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
        if (!C.on) { try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e0) {} return; }
        C.stream = stream;
        var ACtx = window.AudioContext || window.webkitAudioContext; if (!ACtx) return;
        C.ac = new ACtx();
        var src = C.ac.createMediaStreamSource(stream);
        var an = C.ac.createAnalyser(); an.fftSize = 512;
        src.connect(an);
        var buf = new Uint8Array(an.fftSize);
        var loop = function () {
          if (!C.on) return;
          try {
            an.getByteTimeDomainData(buf);
            var sum = 0; for (var i = 0; i < buf.length; i++) { var d = (buf[i] - 128) / 128; sum += d * d; }
            C.level = Math.sqrt(sum / buf.length);
          } catch (e1) {}
          C.raf = requestAnimationFrame(loop);
        };
        loop();
      }).catch(function () {});
    } catch (e) {}
  }
  function doEndCall(fromPop) {
    var C = S.call;
    if (C.ringT) { clearTimeout(C.ringT); C.ringT = 0; }
    if (C.tickT) { clearInterval(C.tickT); C.tickT = 0; }
    stopCallMic();
    var was = C.on;
    C.on = false; C.min = false; C.state = 'idle'; C.pttDown = false;
    applyView();
    if (was && !fromPop) { paintRoom(); }
    if (was) { act('call-end'); }
    if (was && S.view === 'room' && !roomEl.hidden) { /* room repaint without losing scroll */ paintRoom(); }
  }
  function endCallUI() {
    if (!S.call.on) return;
    doEndCall(false);
    if (histHas('rk900call')) histRemove('rk900call');
  }
  function minCallUI() {
    if (!S.call.on) return;
    S.call.min = true; applyView(); if (S.view === 'room') paintRoom();
    act('call-min');
  }
  function restoreCallUI() {
    if (!S.call.on) return;
    S.call.min = false; applyView(); syncCallUI(); if (S.view === 'room') paintRoom();
    act('call-restore');
  }
  function togglePtt() {
    if (!S.call.on) return false;
    S.call.ptt = !S.call.ptt; S.call.pttDown = false; syncCallUI(); act('ptt ' + (S.call.ptt ? 'on' : 'off'));
    return S.call.ptt;
  }
  function pttDown() {
    if (!S.call.on || !S.call.ptt) return false;
    S.call.pttDown = true; syncCallUI(); act('ptt-down'); return true;
  }
  function pttUp() {
    if (!S.call.on) return false;
    if (S.call.pttDown) { S.call.pttDown = false; syncCallUI(); act('ptt-up'); }
    return true;
  }

  /* ── 첨부 시트 · 사진/영상/음성/파일 ────────────────────────────────────── */
  function openAttach() {
    if (!S.roomId) return;
    S.attachOpen = true; paintAttach(); attachEl.hidden = false; act('attach-open');
  }
  function closeAttach(silent) {
    if (S.rec.active) stopVoiceRec(true);
    S.attachOpen = false; if (attachEl) attachEl.hidden = true;
    if (!silent) act('attach-close');
  }
  function paintAttach() {
    if (!attachEl) return;
    var recTxt = S.rec.active ? ('녹음 중 ' + fmtDur(Math.floor((now() - S.rec.t0) / 1000))) : '음성';
    var item = function (a, ic, lb, c1, c2) {
      return '<button type="button" data-a="' + a + '"><i style="--c1:' + c1 + ';--c2:' + c2 + '">' + ic + '</i><span>' + lb + '</span></button>';
    };
    attachEl.innerHTML = '<div class="rk900-sheet" role="dialog" aria-label="첨부 — 카메라 · 사진 · 동영상 · 음성 · 파일">' +
      '<div class="rk900-agrid">' +
        item('att-cam', IC.cam, '카메라', '#38bdf8', '#0284c7') +
        item('att-photo', IC.photo, '사진', '#34d399', '#059669') +
        item('att-video', IC.film, '동영상', '#a78bfa', '#7c3aed') +
        item('att-voice', IC.mic, recTxt, '#fb923c', '#ea580c') +
        item('att-file', IC.file, '파일', '#94a3b8', '#475569') +
      '</div>' +
      '<p class="rk900-agnote">' + (S.rec.active ? '● 녹음 중 ' + fmtDur(Math.floor((now() - S.rec.t0) / 1000)) + ' · 최대 20초 · 눌러서 끝내기' : '동영상은 20초까지 · 20초 MP4 로 올라가요 · 사진은 고른 것만 올라가요') + '</p>' +
    '</div>';
  }
  function startVoiceRec() {
    if (S.rec.active) { stopVoiceRec(false); return; }
    if (!navigator.mediaDevices || !window.MediaRecorder) { toast('이 기기에서는 음성 녹음이 안 돼요'); return; }
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var mr; try { mr = new MediaRecorder(stream); } catch (e0) { toast('녹음을 시작하지 못했어요'); try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e1) {} return; }
      S.rec = { active: true, t0: now(), mr: mr, stream: stream, timer: 0, chunks: [] };
      mr.ondataavailable = function (e) { if (e.data && e.data.size) S.rec.chunks.push(e.data); };
      mr.onstop = function () {
        var dur = Math.max(1, Math.min(20, Math.round((now() - S.rec.t0) / 1000)));
        var chunks = S.rec.chunks.slice();
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e2) {}
        clearInterval(S.rec.timer);
        S.rec.active = false;
        if (S.rec.cancel) { S.rec.cancel = false; if (S.attachOpen) paintAttach(); return; }
        var blob = null, url = '';
        try { blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' }); url = URL.createObjectURL(blob); } catch (e3) {}
        addMsg('me', { type: 'voice', dur: dur, audioUrl: url || '', _audioBlob: blob });
        toast(dur + '초 음성 메시지를 보냈어요');
        if (S.attachOpen) closeAttach(true);
      };
      try { mr.start(); } catch (e4) { toast('녹음을 시작하지 못했어요'); S.rec.active = false; return; }
      S.rec.timer = setInterval(function () {
        if (!S.rec.active) return;
        var el = now() - S.rec.t0;
        if (el >= 20000) { stopVoiceRec(false); return; }
        if (S.attachOpen) paintAttach();
      }, 500);
      if (S.attachOpen) paintAttach();
      act('voice-rec-start');
    }).catch(function () { toast('마이크 권한이 필요해요'); });
  }
  function stopVoiceRec(cancel) {
    if (!S.rec.active) return;
    if (cancel) S.rec.cancel = true;
    try { S.rec.mr.stop(); } catch (e) { S.rec.active = false; }
  }
  function handleFile(kind, file) {
    if (!file) return;
    if (kind === 'img') {
      var r = new FileReader();
      r.onload = function () {
        addMsg('me', { type: 'photo', photosSrc: [String(r.result), String(r.result)], photos: [0, 0], text: (file.name || '사진').slice(0, 26) });
        toast('사진을 올렸어요'); S.ev.photos++;
      };
      try { r.readAsDataURL(file); } catch (e) { addMsg('me', { type: 'photo', photos: [0, 1], text: '사진' }); }
      return;
    }
    if (kind === 'vid') {
      var url = '';
      try { url = URL.createObjectURL(file); } catch (e0) {}
      var v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; v.src = url;
      var done = function (ok) {
        var dur = isFinite(v.duration) ? v.duration : 0;
        if (ok && dur > 20.4) { toast('동영상은 20초까지예요 · 잘라서 올려 주세요'); try { URL.revokeObjectURL(url); } catch (e1) {} return; }
        var d = Math.max(1, Math.round(dur || 20));
        addMsg('me', { type: 'video', dur: d, videoUrl: url, text: (file.name || '동영상').slice(0, 26) });
        S.mini = { roomId: S.roomId, state: 'mini' };
        if (S.view === 'room') paintRoom();
        toast('동영상(0:' + pad2(d) + ')을 올렸어요 · 미니 영상창으로 열었어요');
      };
      v.onloadedmetadata = function () { done(true); };
      v.onerror = function () { done(false); };
      setTimeout(function () { if (!v.duration) done(false); }, 1500);
      return;
    }
    addMsg('me', { type: 'file', fileName: (file.name || '파일').slice(0, 40), fileSize: file.size || 0 });
    toast('파일을 올렸어요');
  }

  /* ── 메시지 동작 (길게 누르기 → 답장 · 복사 · 삭제) ─────────────────────── */
  function ctxList(ctx) {
    if (ctx === 'dm') { var r0 = room(); var m0 = memberOf(r0, S.dmMid); return m0 ? ensureDm(r0, m0).msgs : []; }
    var r = room(); return r ? r.msgs : [];
  }
  function findMsg(ctx, mid) { var l = ctxList(ctx); for (var i = 0; i < l.length; i++) if (l[i].id === mid) return l[i]; return null; }
  function msgPlain(m) {
    if (!m) return '';
    if (m.type === 'photo') return '[사진] ' + (m.text || '');
    if (m.type === 'video') return '[영상 0:' + pad2(m.dur || 20) + '] ' + (m.text || '');
    if (m.type === 'voice') return '[음성 0:' + pad2(m.dur || 7) + ']';
    if (m.type === 'file') return '[파일] ' + (m.fileName || '');
    if (m.type === 'sticker') return '[스티커] ' + (m.text || '');
    return m.text || '';
  }
  function openMsgAct(ctx, mid) {
    var m = findMsg(ctx, mid); if (!m) return;
    var r = room(); var getM = ctx === 'dm' ? function (x) { return x === S.dmMid ? memberOf(r, x) : memberOf(r, x); } : function (x) { return memberOf(r, x); };
    var nm = whoOf(m.who, getM).name;
    S.actCtx = ctx; S.actId = mid;
    actEl.innerHTML = '<div class="rk900-sheet" role="dialog" aria-label="메시지 동작"><div class="rk900-act">' +
      '<div class="rk900-act-q"><b>' + esc(nm) + ' · ' + esc(m.time || '') + '</b>' + esc(msgPlain(m)).slice(0, 120) + '</div>' +
      '<div class="rk900-actrow">' +
        '<button type="button" data-a="act-reply">' + IC.reply + '답장</button>' +
        '<button type="button" data-a="act-copy">' + IC.copy + '복사</button>' +
        '<button type="button" class="is-del" data-a="act-del">' + IC.trash + '삭제</button>' +
      '</div>' +
      '<button type="button" class="rk900-actcancel" data-a="act-x">취소</button>' +
    '</div></div>';
    actEl.hidden = false; act('msg-act ' + mid);
  }
  function closeMsgAct(silent) { S.actCtx = null; S.actId = null; if (actEl) actEl.hidden = true; if (!silent) act('msg-act-close'); }
  function copyText(t) {
    var ok = false;
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).catch(function () {}); ok = true; } } catch (e0) {}
    if (!ok) {
      try {
        var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-999px'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); ok = true;
      } catch (e1) {}
    }
    return ok;
  }

  /* ── 답장 · 보내기 · 단가/계약 차단 ─────────────────────────────────────── */
  function isRateBlocked(t) {
    if (!/[0-9０-９]/.test(t)) return false;
    return /(단가|계약\s*(?:금|서|단가)?|정산|수수료|마진|원가|도급비)/.test(t);
  }
  function setReply(ctx, mid) {
    var m = findMsg(ctx, mid); if (!m) return;
    var r = room(); var getM = function (x) { return memberOf(r, x); };
    var nm = whoOf(m.who, getM).name;
    if (ctx === 'dm' && m.who !== 'me' && m.who !== 'rekki') nm = nm + ' 님';
    S.reply = { ctx: ctx, parentId: null, who: m.who, text: msgPlain(m).slice(0, 80), label: nm + ' 님에게 답장' };
    closeMsgAct(true);
    if (S.view === 'room') paintRoom(); else if (S.view === 'dm') paintDm();
    toast('답장을 준비했어요');
  }
  function replyAsThread(ctx, mid) {
    var m = findMsg(ctx, mid); if (!m) return;
    var r = room(); var nm = whoOf(m.who, function (x) { return memberOf(r, x); }).name;
    S.reply = { ctx: ctx, parentId: mid, who: m.who, text: msgPlain(m).slice(0, 80), label: '↳ ' + nm + ' 댓글에 답글 달기' };
    S.threads[mid] = true;
    if (S.view === 'room') paintRoom(); else if (S.view === 'dm') paintDm();
  }
  function addMsg(who, opts, ctx) {
    ctx = ctx || S.view;
    var r = room(); if (!r) return null;
    var m = { id: nextId('m'), who: who, time: hhmm() };
    if (opts) for (var k in opts) m[k] = opts[k];
    var list = ctx === 'dm' ? ensureDm(r, memberOf(r, S.dmMid)).msgs : r.msgs;
    var rep = S.reply;
    if (rep && rep.ctx === ctx) {
      if (rep.parentId) {
        var parent = findMsg(ctx, rep.parentId);
        if (parent) { parent.replies = parent.replies || []; parent.replies.push({ who: who, text: msgPlain(m), time: m.time }); S.threads[parent.id] = true; }
      } else if (who === 'me') {
        m.quote = { who: rep.who, text: rep.text };
      }
      S.reply = null;
    }
    list.push(m);
    r.at = now(); S.ev.sends++; S.draft = ''; S._clearDraft = true; S.forceScroll = true;
    save(); act('send ' + ctx);
    if (ctx === 'dm') paintDm(); else { paintRoom(); paintList(); }
    return m;
  }
  function sendText(text) {
    text = String(text == null ? '' : text).trim();
    if (!text) return false;
    if (isRateBlocked(text)) {
      S.ev.blocked++; S.lastBlocked = text;
      toast('내부 단가·계약 정보는 톡방에 올릴 수 없어요 (0% 차단)');
      act('blocked-rate'); return false;
    }
    if (S.view === 'dm') addMsg('me', { type: 'text', text }, 'dm');
    else if (S.view === 'room') addMsg('me', { type: 'text', text }, 'room');
    else return false;
    return true;
  }
  /* v904(75번) — 움직이는 스티커 1탭 전송: 지금 보고 있는 톡방(또는 1:1 방) 말풍선으로 */
  function sendSticker(stkId) {
    var st = stickerOf(stkId); if (!st) return false;
    if (S.view !== 'room' && S.view !== 'dm') return false;
    var ctx = S.view === 'dm' ? 'dm' : 'room';
    var m = addMsg('me', { type: 'sticker', stk: st.id, text: st.lb }, ctx);
    if (!m) return false;
    S.ev.stickers++;
    act('sticker-send ' + st.id);
    toast(st.lb + ' 스티커를 보냈어요');
    return true;
  }
  function toggleSticker(force) {
    S.stickerOpen = (typeof force === 'boolean') ? force : !S.stickerOpen;
    if (S.view === 'room') paintRoom(); else if (S.view === 'dm') paintDm();
    act('sticker-tray ' + (S.stickerOpen ? 'open' : 'close'));
    return S.stickerOpen;
  }
  function sendFromInput() {
    if (S.view === 'dm') {
      var di = id('rk900DmInput'); if (!di) return false;
      var t = di.value; if (sendText(t)) di.value = '';
      return true;
    }
    var i = id('rk900Input'); if (!i) return false;
    var v = i.value; if (sendText(v)) { i.value = ''; S.draft = ''; }
    return true;
  }
  function dismissNotice() {
    var r = room(); if (!r) return;
    r.noticeClosed = true; save(); paintRoom(); toast('공지를 접었어요'); act('notice-x');
  }
  function toggleHost() {
    var r = room(); var m = memberOf(r, S.dmMid); if (!m) return;
    if (m.blocked) { toast('차단한 사람은 방장으로 모실 수 없어요'); return; }
    m.host = !m.host;
    if (m.host) { m.cohost = false; S.ev.hosts++; }   /* 방장 = 전체 금색 레키(부방장은 자동 해제) */
    save();
    paintDm();
    toast(m.host ? m.name + ' 님을 방장으로 모셨어요' : m.name + ' 님 방장을 해제했어요');
    act('host ' + (m.host ? 'on' : 'off'));
  }
  /* v905(84번) — 부방장 = 레드 쌍따봉 레키 */
  function toggleCohost() {
    var r = room(); var m = memberOf(r, S.dmMid); if (!m) return;
    if (m.blocked) { toast('차단한 사람은 부방장으로 임명할 수 없어요'); return; }
    m.cohost = !m.cohost;
    if (m.cohost) { m.host = false; S.ev.hosts++; }
    save();
    paintDm();
    toast(m.cohost ? m.name + ' 님을 부방장으로 임명했어요' : m.name + ' 님 부방장을 해제했어요');
    act('cohost ' + (m.cohost ? 'on' : 'off'));
  }
  function toggleBlock() {
    var r = room(); var m = memberOf(r, S.dmMid); if (!m) return;
    m.blocked = !m.blocked; if (m.blocked) { m.host = false; m.cohost = false; } save();
    if (m.blocked) S.ev.blocks++;
    paintDm();
    toast(m.blocked ? m.name + ' 님을 차단했어요' : m.name + ' 님 차단을 풀었어요');
    act('block ' + (m.blocked ? 'on' : 'off'));
  }
  function setMini(state) {
    var r = room(); if (!r) return;
    if (!videoMsgOf(r)) { toast('이 방에 공유된 영상이 없어요'); return; }
    S.mini = { roomId: r.id, state: state || 'mini' };
    if (state !== 'closed') S.ev.minis++;
    if (S.view === 'room') paintRoom();
    act('mini ' + state);
  }

  /* ── 이벤트 위임 ─────────────────────────────────────────────────────────── */
  function onAction(a, el, e) {
    var r = room();
    switch (a) {
      case 'home': closeRootUI(); return;
      case 'new': openCreate(); return;
      case 'create-x': closeCreate(); return;
      case 'module': selectModule(el.getAttribute('data-m')); return;
      case 'create-go': createRoom(); return;
      case 'room': openRoom(el.getAttribute('data-id')); return;
      case 'room-back': closeRoomUI(); return;
      case 'call': startCall(false); return;
      case 'vid-toggle':
        if (!r) return;
        if (!videoMsgOf(r)) { toast('이 방에 공유된 영상이 없어요'); return; }
        setMini(S.mini.state === 'closed' || S.mini.state === 'pill' ? 'mini' : (S.mini.state === 'mini' ? 'pill' : 'mini'));
        return;
      case 'notice-x': dismissNotice(); return;
      case 'pav': openDm(el.getAttribute('data-mid')); return;
      case 'pav-plus': toast('참석자 ' + (el.getAttribute('data-n') || '') + '명이 더 있어요'); return;
      case 'loc': toggleLoc(); return;
      case 'map': openMap(null); return;
      case 'map-back': closeMapUI(); return;
      case 'pav-close': return;
      case 'vmsg': setMini('mini'); return;
      case 'photo': toast('사진 크게 보기는 미리보기예요'); return;
      case 'voice-play': {
        var vEl = el.closest ? el.closest('.rk900-voi') : null;
        var vm = findMsg(S.view === 'dm' ? 'dm' : 'room', el.getAttribute('data-id'));
        if (vm && vm.audioUrl) { try { new Audio(vm.audioUrl).play().catch(function () {}); } catch (eA) {} }
        if (vEl) { var on = vEl.classList.toggle('is-play'); setTimeout(function () { try { vEl.classList.remove('is-play'); } catch (eB) {} }, 1800); }
        return;
      }
      case 'mini-pill': setMini('pill'); return;
      case 'mini-expand': setMini('mini'); return;
      case 'mini-close': setMini('closed'); return;
      case 'mini-full': openVideo(); return;
      case 'vid-back': closeVideoUI(); return;
      case 'dm-back': closeDmUI(); return;
      case 'dm-call': startCall(true, S.dmMid); return;
      case 'dm-host': toggleHost(); return;
      case 'dm-cohost': toggleCohost(); return;
      case 'dm-block': toggleBlock(); return;
      case 'dm-map':
        if (!r || !r.locOn) { toast('위치 공유를 켜야 지도를 볼 수 있어요'); return; }
        openMap(S.dmMid); return;
      case 'attach': openAttach(); return;
      case 'sticker-toggle': toggleSticker(); return;
      case 'sticker-close': toggleSticker(false); return;
      case 'sticker': sendSticker(el.getAttribute('data-stk')); return;
      case 'att-cam': try { id('rk900FileCam').click(); } catch (e1) {} return;
      case 'att-photo': try { id('rk900FileImg').click(); } catch (e2) {} return;
      case 'att-video': try { id('rk900FileVid').click(); } catch (e3) {} return;
      case 'att-file': try { id('rk900FileAny').click(); } catch (e4) {} return;
      case 'att-voice': startVoiceRec(); return;
      case 'mic': openAttach(); return;
      case 'send': sendFromInput(); return;
      case 'reply-x': S.reply = null; if (S.view === 'room') paintRoom(); else if (S.view === 'dm') paintDm(); act('reply-cancel'); return;
      case 'replylink': {
        var mid = el.getAttribute('data-id');
        S.threads[mid] = !S.threads[mid];
        replyAsThread(S.view === 'dm' ? 'dm' : 'room', mid);
        return;
      }
      case 'act-reply': setReply(S.actCtx, S.actId); return;
      case 'act-copy': {
        var mc = findMsg(S.actCtx, S.actId);
        if (mc && copyText(msgPlain(mc))) { toast('복사했어요'); S.ev.copy = (S.ev.copy || 0) + 1; }
        closeMsgAct(); return;
      }
      case 'act-del': {
        var lst = ctxList(S.actCtx);
        for (var i = 0; i < lst.length; i++) if (lst[i].id === S.actId) { lst.splice(i, 1); break; }
        save(); closeMsgAct(true);
        if (S.view === 'room') paintRoom(); else if (S.view === 'dm') paintDm();
        toast('삭제했어요'); act('msg-del'); return;
      }
      case 'act-x': closeMsgAct(); return;
      case 'call-min': minCallUI(); return;
      case 'call-end': endCallUI(); return;
      case 'callbar-open': restoreCallUI(); return;
      case 'callbar-end': endCallUI(); return;
      case 'call-mic':
        S.call.muted = !S.call.muted;
        if (S.call.muted) stopCallMic(); else if (S.call.state === 'live') startCallMic();
        syncCallUI(); act('call-mic ' + (S.call.muted ? 'off' : 'on')); return;
      case 'call-spk': S.call.spk = !S.call.spk; syncCallUI(); act('call-spk ' + (S.call.spk ? 'on' : 'off')); return;
      case 'call-ptt-toggle': togglePtt(); return;
      default: return;
    }
  }
  function bind() {
    /* 버튼 진동·톡 소리 */
    root.addEventListener('pointerdown', function (e) {
      try { var t = e.target; if (t && t.closest && t.closest('button,[data-a]')) tick(); } catch (e0) {}
    }, true);

    /* 클릭 위임 */
    root.addEventListener('click', function (e) {
      if (lp.fired && now() - lp.fired < 700) { lp.fired = 0; e.preventDefault(); e.stopPropagation(); return; }
      var el = e.target && e.target.closest ? e.target.closest('[data-a]') : null;
      if (!el) {
        /* 바깥 어두운 영역 탭 → 시트 닫기 */
        if (e.target === attachEl) closeAttach();
        else if (e.target === actEl) closeMsgAct();
        else if (e.target && e.target.id === 'rk900Create') closeCreate();
        return;
      }
      var a = el.getAttribute('data-a');
      if (a === 'call-ptt') return;   /* PTT 은 pointerdown/up 전용 */
      e.preventDefault();
      onAction(a, el, e);
    });

    /* 입력 Enter 전송 */
    root.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var t = e.target;
      if (t && t.classList && t.classList.contains('rk900-input')) { e.preventDefault(); sendFromInput(); }
      else if (t && t.id === 'rk900CreateName') { e.preventDefault(); createRoom(); }
    });

    /* 무전기 PTT 누르고 말하기 */
    root.addEventListener('pointerdown', function (e) {
      var el = e.target && e.target.closest ? e.target.closest('[data-a="call-ptt"]') : null;
      if (!el) return;
      e.preventDefault(); pttDown();
    });
    document.addEventListener('pointerup', function () { if (S.call.pttDown) pttUp(); }, true);
    document.addEventListener('pointercancel', function () { if (S.call.pttDown) pttUp(); }, true);

    /* 메시지 길게 누르기 → 답장·복사·삭제 (사진·영상·음성 버튼 위에서도 동작) */
    var lp = { t: 0, x: 0, y: 0, fired: 0 };
    root.addEventListener('pointerdown', function (e) {
      try {
        if (e.target.closest('a,input')) return;
        var mEl = e.target.closest('.rk900-msg'); if (!mEl) return;
        lp.x = e.clientX; lp.y = e.clientY;
        var ctx = mEl.getAttribute('data-ctx') || 'room'; var mid = mEl.getAttribute('data-mid');
        clearTimeout(lp.t);
        lp.t = setTimeout(function () { lp.t = 0; lp.fired = now(); tick(); openMsgAct(ctx, mid); }, 480);
      } catch (e0) {}
    }, true);
    root.addEventListener('pointerup', function () { if (lp.t) { clearTimeout(lp.t); lp.t = 0; } }, true);
    root.addEventListener('pointermove', function (e) {
      if (lp.t && (Math.abs(e.clientX - lp.x) > 9 || Math.abs(e.clientY - lp.y) > 9)) { clearTimeout(lp.t); lp.t = 0; }
    }, true);

    /* 파일 입력 */
    try {
      id('rk900FileImg').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; closeAttach(true); handleFile('img', f); });
      id('rk900FileCam').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; closeAttach(true); handleFile('img', f); });
      id('rk900FileVid').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; closeAttach(true); handleFile('vid', f); });
      id('rk900FileAny').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; e.target.value = ''; closeAttach(true); handleFile('file', f); });
    } catch (eF) {}

    window.addEventListener('resize', function () { if (S.mapOpen) { try { drawMap(); } catch (e0) {} } });
  }

  /* ── 자동 배차 진행 (살아 움직이는 카드) ────────────────────────────────── */
  function dispatchTick() {
    if (!S.open || S.view !== 'room' || S.call.on || S.mapOpen || S.vidOpen) return;
    dispatchNext();
  }

  /* ── 상태 API ────────────────────────────────────────────────────────────── */
  function state() {
    var r = room();
    var ms = q('#rk900Msgs', roomEl);
    return {
      open: S.open, view: S.view, roomId: S.roomId, dmMid: S.dmMid, mapOpen: S.mapOpen, mapMid: S.mapMid, vidOpen: S.vidOpen,
      locOn: r ? !!r.locOn : false, mini: { roomId: S.mini.roomId, state: S.mini.state },
      reply: S.reply ? { ctx: S.reply.ctx, parentId: S.reply.parentId, label: S.reply.label } : null,
      attachOpen: S.attachOpen, createOpen: S.createOpen, createModule: S.createModule, stickerOpen: !!S.stickerOpen,
      call: { on: S.call.on, min: S.call.min, state: S.call.state, dm: S.call.dm, ptt: S.call.ptt, pttDown: S.call.pttDown, muted: S.call.muted, spk: S.call.spk, joined: S.call.joined, level: Math.round(S.call.level * 100) / 100, elapsed: callElapsed() },
      threads: Object.keys(S.threads).filter(function (k) { return S.threads[k]; }),
      ev: JSON.parse(JSON.stringify(S.ev)), hap: S.hap, lastToast: S.lastToast, lastAct: S.lastAct, lastBlocked: S.lastBlocked,
      stack: (function () { try { return (window.__talk.rkStack || []).map(function (x) { return x.key; }); } catch (e) { return []; } })(),
      msgs: ms ? { sh: ms.scrollHeight, ch: ms.clientHeight, st: Math.round(ms.scrollTop) } : null,
      rec: { active: S.rec.active }
    };
  }
  function roomsSummary() {
    return S.rooms.map(function (r) {
      return { id: r.id, name: r.name, module: r.module, locOn: !!r.locOn, noticeClosed: !!r.noticeClosed, msgs: r.msgs.length, members: r.members.length, dispatch: r.dispatch ? r.dispatch.step : null };
    });
  }

  /* ── 초기화 ──────────────────────────────────────────────────────────────── */
  function init() {
    if (built) return;
    load(); buildDom(); bind(); patchTab(); installTabHook(); applyView();
    try {
      dispatchTimer = setInterval(dispatchTick, 8000);
    } catch (e0) {}
  }

  window.__rk900tm = {
    version: V,
    state: state, rooms: roomsSummary,
    open: openRoot, close: closeRootUI,
    openRoom: openRoom, backRoom: closeRoomUI,
    openDm: openDm, backDm: closeDmUI,
    toggleLoc: toggleLoc, openMap: openMap, closeMap: closeMapUI,
    openVideo: openVideo, closeVideo: closeVideoUI,
    startCall: startCall, endCall: endCallUI, minCall: minCallUI, restoreCall: restoreCallUI,
    togglePtt: togglePtt, pttDown: pttDown, pttUp: pttUp,
    openAttach: openAttach, closeAttach: closeAttach,
    sendText: sendText, sendSticker: sendSticker, toggleSticker: toggleSticker,
    stickers: function () { return STICKERS.map(function (s) { return { id: s.id, lb: s.lb, src: STK_BASE + s.file + '?v=904' }; }); },
    setReply: setReply, openMsgAct: openMsgAct, closeMsgAct: closeMsgAct,
    toggleHost: toggleHost, toggleBlock: toggleBlock, setMini: setMini, dismissNotice: dismissNotice,
    openCreate: openCreate, closeCreate: closeCreate, selectModule: selectModule, createRoom: createRoom,
    dispatchNext: dispatchNext, toggleBlockBy: function (rid, mid) { var rr = roomById(rid); var mm = memberOf(rr, mid); if (mm) { mm.blocked = !mm.blocked; save(); return mm.blocked; } },
    patchTab: patchTab,
    _debug: { S: S, moduleOf: function (k) { return MODULES[k]; } }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  /* vault101 탭 바가 늦게 그려지는 경우 대비 재시도 */
  try { setTimeout(function () { init(); patchTab(); }, 400); setTimeout(patchTab, 1500); } catch (eL) {}
})();
