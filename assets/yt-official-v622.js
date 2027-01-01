/* ══════════════════════════════════════════════════════════════════════════
   v622 (사장님 지시) — 「유튜브 전용 모니터」

   왜 만들었나
     · 대문 모니터 안 작은 판(359×168)에서는 유튜브 영상이 15px 로 짜부라져
       «검은 빈 화면»만 보였다(실기기 캡처 2026-12-16).
     · 유튜브로 바꿔도 처음 보던 홍보영상 소리가 뒤에서 계속 났다.

   이 화면이 하는 일
     ① 대문 채널바 [유튜브] · 유튜브 검색/카테고리 · 음성 "유튜브에서 ○○ 틀어줘"
        어느 길로 들어와도 «유튜브 전용 모니터»가 열리고,
        그 순간 대문 TV·홍보영상 소리는 즉시 정지 + 음소거된다(rkTVSilence).
     ② 위에서부터: [< 대문으로] [✕ 닫기] · 크게 재생되는 영상 · [이전][재생/일시정지][다음]
        [음량 −/+][음소거][전체화면] · 검색창 · [우리 공식 채널][교통][뉴스][음악][렉카]
     ③ [우리 공식 채널] 탭 — 영상 아래에 원터치 반응(도움돼요·최고·공유) ·
        [긴급 사고제보 올리기](기존 사고제보 창 직통) · 한 줄 댓글([음성 댓글] + 0.3초 스팸 차단)
     ④ 일반 유튜브 탭/검색 — 영상 아래에 결과·추천 목록(누르면 그 자리에서 다음 영상 재생)
     ⑤ 임베드가 막히거나 플레이어가 응답하지 않으면 채널의 다른 업로드 영상 →
        대표 홍보영상(앱 안 mp4) 순서로 자동 폴백한다 — 검은 빈 화면 0건.
   이모지 금지 규칙 — 그림문자 대신 SVG 만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkYt622) return;
  window.__rkYt622 = 1;

  var AI = 'https://rekka-ai-proxy.mokis6440.workers.dev';
  var RK = 'https://rekka-fleet.mokis6440.workers.dev';
  var CH = 'UCwPx1RBFwzeQbdFEMNn_jIQ';              /* 렉카연대 (전국네트워크) 서비스 */
  var CHNAME = '렉카연대 · 레키와 24시';
  var CHURL = 'https://www.youtube.com/channel/' + CH;
  var CM_ID = 'TV622OFFICIAL';                      /* Worker KV 댓글 키(고정) */
  var CM_KEY = 'rk-yt622-cm';
  var RX_KEY = 'rk-yt622-rx';
  var VOL_KEY = 'rk-tv-vol-v621';                   /* 대문 TV 리모컨과 같은 음량 기억 */
  var MUTE_KEY = 'rk-tv-mute-v621';
  var KR_VOL_KEY = 'rk-karaoke-mrvol-v1';           /* 노래방 반주(YouTube MR) 볼륨 — 기본 35 */

  /* v769(사장님 지시 2026-12-17 「유튜브채널 기존꺼 싹지워」) — 이 화면의 「홍보영상」 목록에는
     사장님이 최종 승인한 올인원 v16b 합본(1분 54초 · 플레이스토어 안내 엔딩) 한 편만 올린다.
     지난 홍보영상(올인원 v14·구 v16b·v17·v18·v21·v734·플레이스토어 v3~v5·히어로 v5)은 앱 파일에서도,
     이 목록에서도 모두 내렸다. 최종본은 앱 안 mp4 로 틀어 임베드 차단과 무관하게 재생된다. */
  var OFFICIAL = [
    { local: 1, src: 'assets/rekki-mascot/08_towing_red_car.mp4', thumb: 'assets/rekki-mascot/rekki_hair_official.webp',
      title: '레키 패밀리 모니터 홍보영상 (18초)', ch: CHNAME }
  ];
  var TABS = [
    { k: 'official', t: '홍보영상' },
    { k: 'traffic', t: '교통', q: '교통 정보 사고 영상' },
    { k: 'news', t: '뉴스', q: '오늘 뉴스' },
    { k: 'music', t: '음악', q: '인기 가요' },
    { k: 'reka', t: '렉카', q: '렉카 견인 현장' }
  ];
  /* 임베드가 막혔을 때 이어서 틀 대표 영상 — 앱 안에 있는 mp4(검은 화면 0건 보장)
     v769 — 최종 승인본(올인원 v16b 합본) 하나만. 지난 판본 파일은 모두 지웠다. */
  var LOCAL_FALLBACK = ['assets/rekki-mascot/08_towing_red_car.mp4'];

  var SVG = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M14.6 5 8 12l6.6 7"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    yt: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8Z"/><path d="M10.2 15.1V8.9L15.4 12z" fill="#04121f"/></svg>',
    prev: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M11 5.5v13L2.5 12z"/><path d="M21 5.5v13L12.5 12z"/></svg>',
    next: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M13 5.5v13L21.5 12z"/><path d="M3 5.5v13L11.5 12z"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M7 4.6v14.8L19.5 12z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><rect x="6.2" y="4.8" width="4" height="14.4" rx="1.2"/><rect x="13.8" y="4.8" width="4" height="14.4" rx="1.2"/></svg>',
    vdn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" fill-opacity=".2"/><path d="M15.5 12h5"/></svg>',
    vup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" fill-opacity=".2"/><path d="M15.5 12h5M18 9.5v5"/></svg>',
    snd: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="M15.6 8.4a5 5 0 0 1 0 7.2"/><path d="M18.4 5.8a9 9 0 0 1 0 12.4"/></svg>',
    mute: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z"/><path d="m16 9 5 6"/><path d="m21 9-5 6"/></svg>',
    big: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 9V5.6A1.6 1.6 0 0 1 5.6 4H9"/><path d="M20 15v3.4A1.6 1.6 0 0 1 18.4 20H15"/><path d="M20 9V5.6A1.6 1.6 0 0 0 18.4 4H15"/><path d="M4 15v3.4A1.6 1.6 0 0 0 5.6 20H9"/></svg>',
    sh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 4v3.4A1.6 1.6 0 0 1 7.4 9H4"/><path d="M15 20v-3.4A1.6 1.6 0 0 1 16.6 15H20"/><path d="M15 4v3.4A1.6 1.6 0 0 0 16.6 9H20"/><path d="M9 20v-3.4A1.6 1.6 0 0 0 7.4 15H4"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.4"/><path d="m16 16 4.4 4.4"/></svg>',
    mic: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="9" y="2.6" width="6" height="11" rx="3" fill="currentColor" fill-opacity=".24"/><path d="M5.6 11.4a6.4 6.4 0 0 0 12.8 0"/><path d="M12 17.8v3.6"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7 21V10l5.2-7.2A1.6 1.6 0 0 1 15 4.2l-1.2 5.6H19a2 2 0 0 1 2 2.4l-1.3 7A2 2 0 0 1 17.7 21Z" fill="currentColor" fill-opacity=".16"/></svg>',
    fire: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 21c3.6 0 6-2.4 6-5.6 0-4-3.4-5.6-3.4-9.4 0-.8-.6-1.4-1.4-1.4-1.6 4-4.2 4.6-5.6 8.2-.5 1.3-.6 2.4-.6 3.2C7 20 9.4 21 12 21Z" fill="currentColor" fill-opacity=".18"/><path d="M12 21c1.7 0 2.8-1.2 2.8-2.8 0-1.9-1.6-2.6-1.6-4.4-1.2 1-2.4 2.4-2.4 4.4 0 1.6 1.2 2.8 1.2 2.8Z" fill="currentColor" fill-opacity=".3"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="18" cy="5.6" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="18.4" r="2.6"/><path d="m8.4 10.7 7.2-3.8M8.4 13.3l7.2 3.8"/></svg>',
    siren: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 17v-3.6a6 6 0 0 1 12 0V17" fill="currentColor" fill-opacity=".18"/><path d="M3.4 20h17.2"/><path d="M12 3v1.6M4.6 6.4l1.2 1.2M19.4 6.4l-1.2 1.2"/></svg>',
    chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4.5 5.5h15v9.4h-8.6L7 18.4v-3.5H4.5z" fill="currentColor" fill-opacity=".12"/></svg>',
    send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 12 20.5 4.5 14 20l-2.6-6.4z"/></svg>',
    film: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><rect x="3" y="4.6" width="18" height="14.8" rx="2.4"/><path d="M7.6 4.6v14.8M16.4 4.6v14.8M3 12h18"/></svg>',
    spin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M12 3.4a8.6 8.6 0 1 1-6.1 2.5"/></svg>'
  };

  var S = {
    built: 0, open: 0, tab: 'official', q: '', ix: -1, items: [], cache: {}, official: OFFICIAL.slice(),
    ytReady: 0, usingLocal: 0, tries: 0, playing: 1, muted: 0, vol: 80, full: 0,
    now: '', nowCh: '', wd: 0, frameEl: null, rec: null, rx: null, cm: [], syncT: 0, prevTv: null,
    karaoke: 0, karaokePlaying: 0, karaokeMsg: '', karaokeSaved: null, krVol: 35,
    needTap: 0,
    events: []
  };
  try {
    var v0 = localStorage.getItem(VOL_KEY);
    if (v0 != null && v0 !== '' && !isNaN(+v0)) S.vol = Math.max(0, Math.min(100, Math.round(+v0)));
    S.muted = localStorage.getItem(MUTE_KEY) === '1' ? 1 : 0;
    /* v757 — 노래방 반주(MR)는 기본 35% — 마이크 목소리가 묻히지 않게 */
    var kv0 = localStorage.getItem(KR_VOL_KEY);
    if (kv0 != null && kv0 !== '' && !isNaN(+kv0)) S.krVol = Math.max(0, Math.min(100, Math.round(+kv0)));
  } catch (e0) {}

  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(m) { try { if (typeof window.setToast === 'function') window.setToast(m); } catch (e) {} }
  function oq() {
    var o = '';
    try { if (location.origin && location.origin !== 'null') o = '&origin=' + encodeURIComponent(location.origin); } catch (e) {}
    return o;
  }
  function lsGet(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? d : v; } catch (e) { return d; }
  }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  /* ── 화면 만들기 ─────────────────────────────────────────────────────── */
  function css() {
    if ($('rkyo-css')) return;
    var st = document.createElement('style');
    st.id = 'rkyo-css';
    st.textContent = ''
      + '#rkyo{position:fixed;inset:0;z-index:9600;display:flex;flex-direction:column;background:#04121f;color:#e0f2fe;'
      + 'font-family:"Pretendard","Noto Sans KR",-apple-system,BlinkMacSystemFont,system-ui,sans-serif;'
      + 'padding-bottom:env(safe-area-inset-bottom)}'
      + '#rkyo[hidden]{display:none!important}'
      + 'html.rk-yt-on,html.rk-yt-on body{overflow:hidden!important}'
      /* 폰마다(안드로이드 크롬·삼성인터넷·아이폰 사파리) 같은 손놀림: 더블탭 확대·회색 터치 잔상 없이 */
      + '#rkyo,#rkyo *{-webkit-tap-highlight-color:transparent;touch-action:manipulation}'
      + '#rkyo input{touch-action:auto;-webkit-appearance:none;appearance:none}'
      + '.rkyo-hd{flex:0 0 auto;display:flex;align-items:center;gap:6px;padding:calc(9px + env(safe-area-inset-top)) 10px 9px;background:#0b253c;border-bottom:1px solid #1e3a5f}'
      + '.rkyo-hd button{font-family:inherit;font-size:11.5px;font-weight:900;color:#e0f2fe;background:#173a5e;border:1px solid #2b5a86;'
      + 'border-radius:9px;padding:6px 9px;cursor:pointer;display:inline-flex;align-items:center;gap:4px}'
      + '.rkyo-hd button svg{width:13px;height:13px}'
      + '.rkyo-hd button:active{transform:scale(.96)}'
      + '.rkyo-ttl{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:6px;justify-content:center}'
      + '.rkyo-ttl svg{width:20px;height:20px;flex:0 0 auto;color:#ff4d4d}'
      + '.rkyo-ttl b{font-size:12.5px;font-weight:900;letter-spacing:-.3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rkyo-ttl em{font-style:normal;font-size:9px;font-weight:900;color:#7dd3fc;border:1px solid #2b5a86;border-radius:999px;padding:1px 5px;white-space:nowrap}'
      + '.rkyo-stage{position:relative;flex:0 0 auto;width:100%;aspect-ratio:16/9;max-height:46vh;background:#000;overflow:hidden}'
      + '.rkyo-stage iframe{position:absolute;inset:0;width:100%;height:100%;border:0;display:block;background:#000}'
      /* v622c — 빈 로컬 <video> 가 유튜브 화면을 덮어 ‘0:00 + 깨진 아이콘’이 보이던 문제:
         폴백으로 재생할 때만(.on) 보인다. */
      + '.rkyo-stage video{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000;object-fit:contain}'
      + '#rkyo-loc{display:none}'
      + '#rkyo-loc.on{display:block}'
      + '#rkyo-loc[hidden]{display:none!important}'
      /* aspect-ratio 를 모르는 옛 사파리 — 16:9 높이를 직접 준다 */
      + '@supports not (aspect-ratio: 16 / 9){.rkyo-stage{height:56.25vw;max-height:46vh}}'
      /* 넓은 화면(태블릿·PC)은 가운데 기둥으로 */
      + '@media (min-width:760px){#rkyo{max-width:820px;margin:0 auto;left:0;right:0;border-left:1px solid #14304d;border-right:1px solid #14304d}'
      + '.rkyo-stage{max-height:52vh}.rkyo-list{grid-template-columns:repeat(auto-fill,minmax(220px,1fr))}}'
      + '.rkyo-load{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;gap:6px;'
      + 'font-size:10.5px;font-weight:900;color:#bae6fd;background:rgba(2,12,23,.72);border:1px solid #1e3a5f;border-radius:999px;padding:6px 11px}'
      + '.rkyo-load svg{width:13px;height:13px;animation:rkyoSpin 1s linear infinite}'
      + '@keyframes rkyoSpin{to{transform:rotate(360deg)}}'
      + '.rkyo-load[hidden]{display:none!important}'
      /* v760 — 폰이 소리 있는 자동재생을 막았을 때: 영상은 그대로 두고 «한 번 터치» 안내만 얹는다.
         안내는 손가락을 막지 않는다(pointer-events:none) — 터치는 그대로 유튜브 화면(▶)에 닿는다. */
      + '.rkyo-tap{position:absolute;left:50%;bottom:9px;transform:translateX(-50%);z-index:8;display:flex;align-items:center;gap:5px;'
      + 'max-width:92%;box-sizing:border-box;padding:6px 11px;border-radius:999px;pointer-events:none;'
      + 'background:rgba(2,12,23,.82);border:1px solid #38bdf8;color:#e0f2fe;font-size:10.5px;font-weight:900;letter-spacing:-.2px;'
      + 'box-shadow:0 3px 12px rgba(0,0,0,.45);animation:rkyoTapPulse 1.6s ease-in-out infinite}'
      + '.rkyo-tap svg{width:14px;height:14px;flex:0 0 auto;color:#7dd3fc}'
      + '.rkyo-tap b{font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rkyo-tap[hidden]{display:none!important}'
      + '@keyframes rkyoTapPulse{0%,100%{opacity:.92}50%{opacity:1;transform:translateX(-50%) scale(1.02)}}'
      + '.rkyo-stage:fullscreen{aspect-ratio:auto;width:100vw;height:100vh}'
      + '.rkyo-now{flex:0 0 auto;display:flex;align-items:center;gap:5px;padding:6px 10px;background:#082037;border-bottom:1px solid #14304d;'
      + 'font-size:10.5px;font-weight:800;color:#cfe8ff;min-height:26px}'
      + '.rkyo-now i{flex:0 0 auto;width:5px;height:5px;border-radius:50%;background:#38bdf8;box-shadow:0 0 6px #38bdf8}'
      + '.rkyo-now span{flex:1 1 auto;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rkyo-now em{font-style:normal;flex:0 0 auto;font-size:9px;font-weight:900;color:#7dd3fc}'
      + '.rkyo-ctl{flex:0 0 auto;display:flex;align-items:center;gap:4px;padding:5px 7px;background:#0b253c;border-bottom:1px solid #1e3a5f}'
      + '.rkyo-ctl button{flex:0 0 auto;font-family:inherit;font-size:10.5px;font-weight:900;color:#e0f2fe;background:#173a5e;border:1px solid #2b5a86;'
      + 'border-radius:9px;min-width:34px;height:31px;padding:0 8px;display:inline-flex;align-items:center;justify-content:center;gap:3px;cursor:pointer}'
      + '.rkyo-ctl button:active{transform:scale(.95)}'
      + '.rkyo-ctl button svg{width:14px;height:14px}'
      + '.rkyo-ctl button.on{background:#0ea5e9;border-color:#7dd3fc;color:#04121f}'
      + '.rkyo-ctl .rkyo-sp{flex:1 1 auto}'
      + '.rkyo-vol{flex:0 0 auto;min-width:26px;text-align:center;font-size:10px;font-weight:900;color:#7dd3fc}'
      + '.rkyo-search{flex:0 0 auto;display:flex;gap:5px;padding:6px 8px;background:#082037}'
      + '.rkyo-search input{flex:1 1 auto;min-width:0;font-family:inherit;font-size:11.5px;font-weight:800;padding:8px 11px;border-radius:999px;'
      + 'border:1px solid #2b5a86;background:#0e2a44;color:#e0f2fe}'
      + '.rkyo-search button{flex:0 0 auto;font-family:inherit;font-size:11px;font-weight:900;padding:8px 12px;border-radius:999px;border:0;'
      + 'background:linear-gradient(180deg,#38bdf8,#0369a1);color:#fff;cursor:pointer;display:inline-flex;align-items:center;gap:4px}'
      + '.rkyo-search button svg{width:13px;height:13px}'
      + '.rkyo-tabs{flex:0 0 auto;display:flex;gap:4px;padding:5px 8px;overflow-x:auto;background:#082037;border-bottom:1px solid #14304d}'
      + '.rkyo-tabs button{flex:0 0 auto;font-family:inherit;font-size:10.5px;font-weight:900;padding:6px 10px;border-radius:999px;'
      + 'border:1px solid #2b5a86;background:#0e2a44;color:#cfe8ff;cursor:pointer;white-space:nowrap}'
      + '.rkyo-tabs button.on{background:#0ea5e9;color:#04121f;border-color:#0ea5e9}'
      + '.rkyo-body{flex:1 1 auto;min-height:0;overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;'
      + 'padding:8px 9px calc(16px + env(safe-area-inset-bottom));background:#04121f}'
      + '.rkyo-hint{font-size:10px;font-weight:800;color:#7dd3fc;line-height:1.5;margin:0 0 8px}'
      + '.rkyo-hint a{color:#bae6fd;font-weight:900}'
      + '.rkyo-rx{display:flex;gap:6px;margin:0 0 8px}'
      + '.rkyo-rx button{flex:1 1 0;min-width:0;font-family:inherit;font-size:11px;font-weight:900;color:#e0f2fe;background:#0b253c;'
      + 'border:1.5px solid #2b5a86;border-radius:12px;padding:9px 6px;display:flex;align-items:center;justify-content:center;gap:4px;cursor:pointer}'
      + '.rkyo-rx button svg{width:15px;height:15px;color:#7dd3fc}'
      + '.rkyo-rx button b{font-size:10px;color:#7dd3fc}'
      + '.rkyo-rx button.on{background:#0c4a6e;border-color:#38bdf8}'
      + '.rkyo-rx button.on svg{color:#fbbf24}'
      + '.rkyo-report{width:100%;font-family:inherit;font-size:12px;font-weight:900;color:#fff;border:0;border-radius:12px;padding:12px;'
      + 'background:linear-gradient(135deg,#f43f5e,#b91c1c);display:flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;'
      + 'box-shadow:0 6px 16px rgba(190,18,60,.32)}'
      + '.rkyo-report svg{width:16px;height:16px}'
      + '.rkyo-report:active{transform:scale(.98)}'
      + '.rkyo-sec{display:flex;align-items:center;gap:5px;margin:12px 0 6px;font-size:11px;font-weight:900;color:#7dd3fc}'
      + '.rkyo-sec svg{width:13px;height:13px}'
      + '.rkyo-sec b{font-size:10px;color:#bae6fd;background:#0c4a6e;border-radius:999px;padding:1px 6px}'
      + '.rkyo-cm-list{display:flex;flex-direction:column;gap:5px;max-height:190px;overflow-y:auto;padding-right:2px}'
      + '.rkyo-cm-i{background:#0b253c;border:1px solid #1e3a5f;border-radius:10px;padding:6px 8px;display:flex;flex-direction:column;gap:2px}'
      + '.rkyo-cm-i b{font-size:10px;font-weight:900;color:#bae6fd}'
      + '.rkyo-cm-i span{font-size:11px;font-weight:700;color:#e0f2fe;line-height:1.45;word-break:break-word}'
      + '.rkyo-cm-i em{font-style:normal;font-size:8.5px;font-weight:800;color:#64748b}'
      + '.rkyo-cm-empty{font-size:10.5px;font-weight:800;color:#64748b;padding:8px 2px}'
      + '.rkyo-cm-in{display:flex;gap:5px;margin:0 0 6px}'
      + '.rkyo-cm-in input{flex:1 1 auto;min-width:0;font-family:inherit;font-size:11.5px;font-weight:800;padding:9px 11px;border-radius:999px;'
      + 'border:1px solid #2b5a86;background:#0e2a44;color:#e0f2fe}'
      + '.rkyo-cm-in button{flex:0 0 auto;font-family:inherit;font-size:11px;font-weight:900;padding:9px 11px;border-radius:999px;border:0;'
      + 'background:linear-gradient(180deg,#38bdf8,#0369a1);color:#fff;cursor:pointer;display:inline-flex;align-items:center;gap:4px}'
      + '.rkyo-cm-in button svg{width:13px;height:13px}'
      + '.rkyo-cm-in button.mic{background:#173a5e;border:1px solid #2b5a86;color:#bae6fd}'
      + '.rkyo-cm-in button.mic.on{background:#0ea5e9;color:#04121f;border-color:#7dd3fc}'
      + '.rkyo-cm-in button.send{background:linear-gradient(180deg,#38bdf8,#0369a1);color:#fff;padding:9px 12px}'
      + '.rkyo-cm-in button.send span{font-size:11px;font-weight:900}'
      /* v622e — 듣는 중 표시(버튼 빨간 파동 + “듣고 있어요…” 줄) */
      + '.rkyo-cm-in button.mic.rec{background:linear-gradient(180deg,#ef4444,#b91c1c);border-color:#fecaca;color:#fff;animation:rkyoRec 1.1s ease-in-out infinite}'
      + '@keyframes rkyoRec{0%,100%{box-shadow:0 0 0 0 rgba(239,68,68,.6)}50%{box-shadow:0 0 0 7px rgba(239,68,68,0)}}'
      + '.rkyo-cm-st{display:flex;align-items:center;gap:5px;margin:0 0 6px;font-size:10.5px;font-weight:900;color:#fca5a5}'
      + '.rkyo-cm-st i{width:6px;height:6px;border-radius:50%;background:#ef4444;animation:rkyoBlink .9s ease-in-out infinite}'
      + '@keyframes rkyoBlink{0%,100%{opacity:1}55%{opacity:.25}}'
      + '.rkyo-cm-st[hidden]{display:none!important}'
      + '.rkyo-mic-inline{display:inline-flex;align-items:center;gap:4px;margin-top:5px;font-family:inherit;font-size:11px;font-weight:900;'
      + 'color:#bae6fd;background:#173a5e;border:1px solid #2b5a86;border-radius:999px;padding:6px 11px;cursor:pointer}'
      + '.rkyo-mic-inline svg{width:13px;height:13px}'
      + '.rkyo-mic-inline.rec{background:linear-gradient(180deg,#ef4444,#b91c1c);border-color:#fecaca;color:#fff;animation:rkyoRec 1.1s ease-in-out infinite}'
      /* v622d — 키보드가 올라오면 글쓰는 칸에게 화면을 내준다(영상·검색·탭은 잠시 접고)
         입력줄은 목록 위에 붙어 있어 키보드에 가려지지 않는다. */
      + '#rkyo.rkyo-kb .rkyo-stage,#rkyo.rkyo-kb .rkyo-now,#rkyo.rkyo-kb .rkyo-search,#rkyo.rkyo-kb .rkyo-tabs{display:none}'
      + '#rkyo.rkyo-kb .rkyo-body{padding-bottom:calc(84px + env(safe-area-inset-bottom))}'
      + '#rkyo.rkyo-kb .rkyo-cm-in{position:sticky;top:0;z-index:6;background:#04121f;padding:3px 0 4px}'
      + '.rkyo-list{display:grid;grid-template-columns:1fr 1fr;gap:6px}'
      + '.rkyo-card{border:1.5px solid #1e3a5f;border-radius:11px;overflow:hidden;background:#0b253c;cursor:pointer;padding:0;'
      + 'text-align:left;font-family:inherit;color:#e0f2fe;display:flex;flex-direction:column}'
      + '.rkyo-card.on{border-color:#38bdf8;box-shadow:0 0 0 2px rgba(56,189,248,.28)}'
      + '.rkyo-card img{width:100%;height:auto;display:block;aspect-ratio:16/9;object-fit:cover;background:#0b3a53}'
      + '.rkyo-card b{display:block;font-size:9.5px;font-weight:900;line-height:1.32;padding:4px 5px;max-height:2.7em;overflow:hidden}'
      + '.rkyo-card em{display:block;font-style:normal;font-size:8.5px;font-weight:800;color:#7dd3fc;padding:0 5px 4px}'
      + '.rkyo-card .rkyo-live{position:absolute;margin:4px;background:#dc2626;color:#fff;font-size:8px;font-weight:900;border-radius:4px;padding:1px 4px}'
      + '.rkyo-msg{font-size:11px;font-weight:800;color:#7dd3fc;padding:10px 2px;text-align:center}'
      /* 사고제보·비상콜 창(.rkr, z 9500)이 이 화면 위로 오도록 잠시 내려 둔다 */
      + '#rkyo.rkyo-under{z-index:9300}';
    document.head.appendChild(st);
  }

  function build() {
    if (S.built) return true;
    css();
    var box = document.createElement('div');
    box.id = 'rkyo';
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '유튜브 전용 모니터 — 우리 공식 채널과 일반 유튜브');
    box.innerHTML =
      '<div class="rkyo-hd">'
      + '<button type="button" id="rkyo-back" aria-label="대문으로 돌아가기">' + SVG.back + '<span>대문으로</span></button>'
      + '<div class="rkyo-ttl">' + SVG.yt + '<b>유튜브</b><em>전용 모니터</em></div>'
      + '<button type="button" id="rkyo-x" aria-label="닫기">' + SVG.x + '</button>'
      + '</div>'
      + '<div class="rkyo-stage" id="rkyo-stage">'
      + '<div id="rkyo-frame"></div>'
      + '<video id="rkyo-loc" playsinline webkit-playsinline x5-playsinline preload="none" controls'
      + ' poster="assets/rekki-mascot/rekki_hair_official.webp" aria-label="렉카연대 대표 홍보영상"></video>'
      + '<div class="rkyo-load" id="rkyo-load" hidden>' + SVG.spin + '<span>영상 준비 중…</span></div>'
      + '<div class="rkyo-tap" id="rkyo-tap" hidden role="status" aria-live="polite">' + SVG.play + '<b>화면을 한 번 터치하면 바로 재생돼요</b></div>'
      + '</div>'
      + '<div class="rkyo-now"><i></i><span id="rkyo-now-t">영상을 고르면 이 자리에서 바로 재생됩니다</span><em id="rkyo-now-c"></em></div>'
      + '<div class="rkyo-ctl">'
      + '<button type="button" id="rkyo-prev" aria-label="이전 영상">' + SVG.prev + '</button>'
      + '<button type="button" id="rkyo-play" aria-label="일시정지">' + SVG.pause + '</button>'
      + '<button type="button" id="rkyo-next" aria-label="다음 영상">' + SVG.next + '</button>'
      + '<span class="rkyo-sp"></span>'
      + '<button type="button" id="rkyo-vdn" aria-label="음량 줄이기">' + SVG.vdn + '</button>'
      + '<span class="rkyo-vol" id="rkyo-vol">80</span>'
      + '<button type="button" id="rkyo-vup" aria-label="음량 높이기">' + SVG.vup + '</button>'
      + '<button type="button" id="rkyo-mute" aria-label="음소거" aria-pressed="false">' + SVG.snd + '</button>'
      + '<button type="button" id="rkyo-big" aria-label="전체화면" aria-pressed="false">' + SVG.big + '</button>'
      + '</div>'
      + '<div class="rkyo-search">'
      + '<input id="rkyo-q" type="search" maxlength="60" placeholder="유튜브 검색 — 교통·뉴스·노래·렉카" autocomplete="off" enterkeyhint="search">'
      + '<button type="button" id="rkyo-go" aria-label="검색">' + SVG.search + '<span>검색</span></button>'
      + '</div>'
      + '<div class="rkyo-tabs" id="rkyo-tabs">'
      + TABS.map(function (t) {
        return '<button type="button" data-tab="' + t.k + '" class="' + (t.k === 'official' ? 'on' : '') + '">' + esc(t.t) + '</button>';
      }).join('')
      + '</div>'
      + '<div class="rkyo-body" id="rkyo-body"></div>';
    document.body.appendChild(box);
    S.built = 1;
    bind();
    return true;
  }

  function bind() {
    var b = $('rkyo-back'); if (b) b.addEventListener('click', function (e) { e.preventDefault(); if (window.rkKaraokeBackStage && window.rkKaraokeBackStage()) return; close('back'); });
    var x = $('rkyo-x'); if (x) x.addEventListener('click', function (e) { e.preventDefault(); close('x'); });
    var pv = $('rkyo-prev'); if (pv) pv.addEventListener('click', function (e) { e.preventDefault(); step(-1); });
    var nx = $('rkyo-next'); if (nx) nx.addEventListener('click', function (e) { e.preventDefault(); step(1); });
    var pl = $('rkyo-play'); if (pl) pl.addEventListener('click', function (e) { e.preventDefault(); togglePlay(); });
    var vd = $('rkyo-vdn'); if (vd) vd.addEventListener('click', function (e) { e.preventDefault(); setVol(S.vol - 10); });
    var vu = $('rkyo-vup'); if (vu) vu.addEventListener('click', function (e) { e.preventDefault(); setVol(S.vol + 10); });
    var mu = $('rkyo-mute'); if (mu) mu.addEventListener('click', function (e) { e.preventDefault(); toggleMute(); });
    var bg = $('rkyo-big'); if (bg) bg.addEventListener('click', function (e) { e.preventDefault(); toggleFull(); });
    var go = $('rkyo-go'); if (go) go.addEventListener('click', function (e) { e.preventDefault(); runSearch(); });
    var q = $('rkyo-q');
    if (q) q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); runSearch(); } });
    var tabs = $('rkyo-tabs');
    if (tabs) tabs.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('button[data-tab]') : null;
      if (!t) return;
      e.preventDefault();
      setTab(t.getAttribute('data-tab'), true);
    });
    var root = $('rkyo');
    if (root) root.addEventListener('pointerdown', function () { try { unmuteTouch(); } catch (e) {} }, true);
    var body = $('rkyo-body');
    if (body) {
      /* v813b — 레키 노래방 검색 결과 카드 터치 즉시 재생: 탭 순간(rkk-kb 해제·무대 재등장) 레이아웃이 바뀌어 click 이 사라지는 버그 수정
         pointerdown → pointerup 이 안 움직였으면(스크롤 아님) 바로 karaokePick(ix) */
      body.addEventListener('pointerdown', function (e) {
        if (!S.karaoke) return;
        var card = e.target && e.target.closest ? e.target.closest('.rkyo-card') : null;
        if (!card) return;
        /* v813b — 탭 순간 입력칸 blur → rkk-kb 해제로 레이아웃이 튀어 click 이 사라지지 않게 기본 포커스 이동을 막는다 */
        try { e.preventDefault(); } catch (x9) {}
        S.tap = { ix: parseInt(card.getAttribute('data-ix'), 10), x: e.clientX, y: e.clientY, at: Date.now() };
      }, true);
      body.addEventListener('pointerup', function (e) {
        if (!S.karaoke || !S.tap) return;
        var t = S.tap; S.tap = null;
        var card = e.target && e.target.closest ? e.target.closest('.rkyo-card') : null;
        var ix = card ? parseInt(card.getAttribute('data-ix'), 10) : t.ix;
        if (!isFinite(ix) || ix < 0) return;
        if (Math.abs(e.clientX - t.x) > 16 || Math.abs(e.clientY - t.y) > 16) return;   /* 쓱 밀어 스크롤 */
        if (Date.now() - t.at > 900) return;
        try { e.preventDefault(); e.stopPropagation(); } catch (x0) {}
        S.tapPickedAt = Date.now();
        karaokePick(ix);
      }, true);
      body.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-act]') : null;
      if (!t) return;
      var act = t.getAttribute('data-act');
      if (act === 'ix') {
        e.preventDefault();
        var ixC = parseInt(t.getAttribute('data-ix'), 10);
        if (S.karaoke) {
          if (S.tapPickedAt && Date.now() - S.tapPickedAt < 800) { S.tapPickedAt = 0; return; }
          karaokePick(ixC); return;
        }
        playAt(ixC); return;
      }
      if (act === 'rx') { e.preventDefault(); pressRx(t.getAttribute('data-rx')); return; }
      if (act === 'report') { e.preventDefault(); openReport(); return; }
      if (act === 'send') { e.preventDefault(); sendComment(); return; }
      if (act === 'mic') { e.preventDefault(); micComment(); return; }
      });
    }
    document.addEventListener('keydown', function (e) {
      if (!S.open) return;
      if (e.key === 'Escape') { e.preventDefault(); if (S.full) exitFull(); else close('esc'); }
    }, true);
    document.addEventListener('fullscreenchange', function () {
      S.full = !!(document.fullscreenElement && document.fullscreenElement.id === 'rkyo-stage');
      paint();
    }, false);
    window.addEventListener('message', onMessage, false);
  }

  /* ── 유튜브 플레이어(IFrame API postMessage) ──────────────────────────── */
  function iframeEl() { var f = $('rkyo-frame'); return f ? f.querySelector('iframe') : null; }
  /* 플레이어를 걷어낼 때는 먼저 멈추고 빈 문서로 바꾼 뒤 지운다(유튜브 내부 오류 방지) */
  function killFrame() {
    var fbox = $('rkyo-frame');
    if (!fbox) return;
    var cur = fbox.querySelector('iframe');
    S.frameEl = null;
    if (!cur) { try { fbox.innerHTML = ''; } catch (e00) {} return; }
    /* v813b — 교차 출처 iframe 을 about:blank 로 옮기면 Chrome 히스토리에 끼어들어 다음 뒤로가기 1번이 먹힌다
       → src 변경 없이 바로 제거(iframe 히스토리 엔트리도 함께 라짐 · 소리 즉시 정지) */
    try { if (cur.parentNode === fbox) fbox.removeChild(cur); } catch (e1) {}
    try { if (fbox.querySelector('iframe') === cur) fbox.innerHTML = ''; } catch (e2) {}
  }
  function ytCmd(func, args) {
    var f = S.frameEl || iframeEl();
    if (!f || !f.contentWindow) return false;
    try {
      f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: func, args: args || [] }), '*');
      try {
        S.lastCmd = func + (args && args.length ? ':' + args.join(',') : ''); S.cmdAt = Date.now();
        S.cmdHist = S.cmdHist || []; S.cmdHist.push(S.lastCmd); if (S.cmdHist.length > 30) S.cmdHist.shift();
      } catch (eLog) {}
      return true;
    } catch (e) { return false; }
  }
  function ytHandshake() {
    var f = S.frameEl || iframeEl();
    if (!f || !f.contentWindow) return;
    try { f.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), '*'); } catch (e) {}
  }
  function onMessage(ev) {
    if (!S.open) return;
    var o = String(ev.origin || '');
    if (o.indexOf('youtube.com') < 0 && o.indexOf('youtube-nocookie.com') < 0) return;
    var mine = S.frameEl && S.frameEl.contentWindow;
    if (mine && ev.source && ev.source !== mine) return;
    var d = null;
    try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (e0) { return; }
    if (!d) return;
    var e = String(d.event || '');
    try { S.events.push(e + (d.info != null ? ':' + d.info : '') + '@' + Math.round(performance.now() / 100) / 10); if (S.events.length > 40) S.events.shift(); } catch (eEv) {}
    if (e === 'onReady') {
      S.ytReady = 1;
      clearWatch();
      hideLoad();
      ytHandshake();
      applyApi();
      kickPlay();
      return;
    }
    if (e === 'infoDelivery') {
      /* 플레이어가 살아 있다는 가장 확실한 신호 — 상태값도 같이 온다 */
      S.ytReady = 1;
      clearWatch();
      var pst = d.info && d.info.playerState;
      if (pst != null) S.pstate = pst;
      if (d.info && typeof d.info.currentTime === 'number' && d.info.currentTime > 0.2) S.ct = d.info.currentTime;
      if (S.karaoke && !S.karaokePlaying) {
        /* v730b — 노래방 대기 무대: 플레이어가 스스로 소리를 내지 못하게 계속 잠근다 */
        if (pst === 1 || pst === 3 || S.ct > 0.2) { try { ytCmd('mute'); ytCmd('pauseVideo'); } catch (eKK) {} }
        S.playing = 0;
        paint();
        return;
      }
      if (S.ct > 0.2) { S.ytReady = 1; S.playing = 1; hideLoad(); clearNoStart(); hideTap(); }
      if (pst === 1 || pst === 3) { S.playing = 1; hideLoad(); clearNoStart(); hideTap(); }
      else if (pst === 2 || pst === 5) { S.playing = 0; }
      if (S.pstate !== 1 && S.pstate !== 3) kickPlay();
      paint();
      return;
    }
    if (e === 'onStateChange') {
      if (d.info != null) S.pstate = d.info;
      if (S.karaoke && !S.karaokePlaying) {
        if (d.info === 1 || d.info === 3) { try { ytCmd('mute'); ytCmd('pauseVideo'); } catch (eKK2) {} }
        S.playing = 0;
        paint();
        return;
      }
      if (d.info === 1) { S.ytReady = 1; S.playing = 1; hideLoad(); hideTap(); }
      else if (d.info === 2) { S.playing = 0; }
      else if (d.info === 0) { S.playing = 0; }
      else if (d.info === 3) { S.ytReady = 1; hideLoad(); }
      else if (d.info === 5 || d.info === -1) { S.playing = 0; kickPlay(); }
      paint();
      return;
    }
    if (e === 'onError') {
      /* 이 영상은 앱 안에서 못 튼다(임베드 금지 150 등) — 표시해 두고 같은 목록의 다음 영상으로 넘어간다.
         v730b: 노래방에서는 대표 홍보영상으로 떨어지지 않고 다음 곡을 찾는다(다 없으면 무대 안내).
         v760: 이 «진짜 오류»일 때만 스킵한다. 자동재생이 안 붙었을 뿐인 영상(무응답)은 스킵하지 않는다. */
      var codeE = (d.info && typeof d.info === 'object')
        ? (d.info.errorCode != null ? d.info.errorCode : (d.info.code != null ? d.info.code : '')) : d.info;
      try { S.lastErr = String(codeE); } catch (eLE) {}
      hideTap();
      var listE = curList();
      var curE = listE[S.ix];
      if (curE) curE.embed = false;
      S.tries++;
      var nIxE = -1;
      for (var kE = 1; kE < listE.length; kE++) {
        var iE = ((S.ix + kE) % listE.length + listE.length) % listE.length;
        if (listE[iE] && listE[iE].embed !== false) { nIxE = iE; break; }
      }
      if (S.tab === 'search') { try { paintGeneral(S.q); } catch (ePG) {} }
      if (nIxE >= 0) {
        toast(S.tab === 'official' ? '이 영상이 막혀 다음 업로드 영상으로 넘어갑니다.' : (S.karaoke ? '이 영상은 앱 안에서 재생되지 않아 다음 곡으로 넘어갑니다.' : '이 영상은 앱 안에서 재생되지 않아 다음 결과로 넘어갑니다.'));
        playAt(nIxE, true);
        return;
      }
      if (S.karaoke) { karaokeNoPlay(); return; }
      localFallback();
    }
  }
  function showLoad(msg) {
    var l = $('rkyo-load');
    if (!l) return;
    l.hidden = false;
    var s = l.querySelector('span');
    if (s) s.textContent = msg || '영상 준비 중…';
  }
  function hideLoad() { var l = $('rkyo-load'); if (l) l.hidden = true; }
  /* v760 — "한 번 터치하면 재생" 안내(자동재생이 막힌 폰) */
  function showTap(msg) {
    var t = $('rkyo-tap');
    if (!t) return;
    var b = t.querySelector('b');
    if (b) b.textContent = msg || '화면을 한 번 터치하면 바로 재생돼요';
    t.hidden = false;
  }
  function hideTap() {
    var t = $('rkyo-tap');
    if (t) t.hidden = true;
    S.needTap = 0;
  }
  function clearWatch() { if (S.wd) { clearTimeout(S.wd); S.wd = 0; } }
  function clearNoStart() { if (S.noStart) { clearTimeout(S.noStart); S.noStart = 0; } }
  /* v760 — «자동재생이 안 붙었을 뿐»인 영상을 임베드 불가로 오판해 전 곡을 스킵하던 문제 수정.
     이제 8초 동안 재생이 안 붙으면 스킵하지 않고 유튜브 화면을 그대로 보여 주며
     "화면을 한 번 터치하면 바로 재생돼요" 안내만 띄운다(사용자가 ▶를 직접 누르면 재생).
     진짜 임베드 금지(onError 100/101/150)일 때만 다음 곡으로 넘어간다. */
  function karaokeNeedsTap() {
    if (!S.open || S.usingLocal) return;
    if (!S.karaokePlaying) return;
    S.needTap = 1;
    showTap('화면을 한 번 터치하면 바로 재생돼요');
    try { ytCmd('playVideo'); } catch (eP) {}
    paint();
  }
  /* 12초가 지나도 «한 프레임도» 재생되지 않으면 막힌 것으로 본다 — 대표 홍보영상으로 이어서(검은 화면 0건) */
  function watchNoStart() {
    clearNoStart();
    var seq = (S.seq = (S.seq || 0) + 1);
    S.noStart = setTimeout(function () {
      if (seq !== S.seq || !S.open || S.usingLocal) return;
      if (S.karaoke && !S.karaokePlaying) return;
      if (S.pstate === 1 || S.pstate === 3 || S.ct > 0.2) { hideTap(); return; }
      if (S.karaoke) { karaokeNeedsTap(); return; }
      localFallback();
    }, (S.karaoke ? 8000 : 12000));
  }
  function watch() {
    clearWatch();
    var seq = (S.seq = (S.seq || 0) + 1);
    S.wd = setTimeout(function () {
      if (seq !== S.seq || !S.open || S.usingLocal) return;
      if (S.karaoke && !S.karaokePlaying) return;
      if (S.ytReady) return;
      /* 9초 안에 플레이어가 아무 말도 없으면 «검은 화면»으로 두지 않는다 */
      if (S.karaoke) { try { ytHandshake(); } catch (eH) {} karaokeNeedsTap(); return; }
      if (S.tab === 'official' && S.official.length > 1) {
        var nIx = ((S.ix + 1) % S.official.length + S.official.length) % S.official.length;
        playAt(nIx, true);
        return;
      }
      localFallback();
    }, 9000);
  }

  /* 자동재생이 폰 정책에 막혔을 때도 «화면은 반드시 나오게» — 한 번 무음으로 틀고,
     손가락이 한 번 닿으면 소리를 켜 준다(검은 화면 0건). */
  function kickPlay() {
    /* v730b — 노래방 대기 무대(곡 선택 전)에서는 절대 다시 틀지 않는다 */
    if (S.karaoke && !S.karaokePlaying) return;
    var now = Date.now();
    if (S.lastKick && now - S.lastKick < 3500) return;
    S.lastKick = now;
    if (S.kickT) clearTimeout(S.kickT);
    S.kickT = setTimeout(function () {
      if (!S.open || S.usingLocal) return;
      if (S.pstate === 1 || S.pstate === 3) return;
      try { ytCmd('playVideo'); } catch (e) {}
      S.kickT = setTimeout(function () {
        if (!S.open || S.usingLocal) return;
        if (S.pstate === 1 || S.pstate === 3) return;
        /* 폰이 소리 있는 자동재생을 막았을 때 — 무음으로라도 화면부터 튼다 */
        S.autoMuted = 1;
        try { ytCmd('mute'); ytCmd('playVideo'); } catch (e2) {}
        showLoad('화면부터 재생합니다 — 한 번 누르면 소리가 켜집니다');
        setTimeout(hideLoad, 3200);
      }, 2000);
    }, 1400);
  }
  function unmuteTouch() {
    if (!S.autoMuted) return;
    S.autoMuted = 0;
    if (S.muted) return;               /* 사용자가 직접 음소거를 눌렀으면 그대로 */
    try { ytCmd('unMute'); ytCmd('setVolume', [S.vol]); } catch (e) {}
  }

  function applyApi() {
    var f = S.frameEl || iframeEl();
    if (!f) return;
    /* v730b — 노래방 대기 무대 동안은 무음·정지 잠금 */
    if (S.karaoke && !S.karaokePlaying) { try { ytCmd('mute'); ytCmd('pauseVideo'); } catch (eKA) {} return; }
    /* v757 — 노래방 반주는 krVol(기본 35%). 일반 유튜브 모니터는 S.vol 그대로 */
    var useVol = (S.karaoke && S.karaokePlaying) ? S.krVol : S.vol;
    if (S.muted) ytCmd('mute');
    else ytCmd('unMute');
    ytCmd('setVolume', [useVol]);
    if (S.playing) ytCmd('playVideo');
    var v = $('rkyo-loc');
    if (v) { try { v.muted = !!S.muted; v.volume = Math.max(0, Math.min(1, useVol / 100)); } catch (e) {} }
  }

  function playYt(id) {
    if (!S.open) return;   /* 닫힌 뒤 늦게 도착한 검색 응답으로 소리가 나지 않게 */
    hideTap();
    S.usingLocal = 0;
    S.ytReady = 0;
    S.playing = 1;
    S.pstate = null;
    S.ct = 0;
    S.autoMuted = 0;
    S.lastKick = 0;
    var loc = $('rkyo-loc');
    if (loc) { try { loc.pause(); loc.muted = true; loc.removeAttribute('src'); loc.hidden = true; loc.classList.remove('on'); } catch (e0) {} }
    var fbox = $('rkyo-frame');
    if (!fbox) return;
    fbox.hidden = false;
    try { ytCmd('pauseVideo'); } catch (ePre) {}
    fbox.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id)
      + '?autoplay=1&playsinline=1&rel=0&modestbranding=1&enablejsapi=1' + oq() + '" '
      + 'title="렉카연대 유튜브 영상" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" '
      + 'allowfullscreen referrerpolicy="strict-origin-when-cross-origin" loading="eager"></iframe>';
    S.frameEl = iframeEl();
    var f = S.frameEl;
    if (f) {
      f.addEventListener('load', function () { ytHandshake(); setTimeout(ytHandshake, 500); setTimeout(function () { applyApi(); }, 900); });
    }
    showLoad('유튜브 영상 준비 중…');
    setTimeout(ytHandshake, 300);
    setTimeout(ytHandshake, 1100);
    watch();
    watchNoStart();
    paint();
  }

  function localFallback(it) {
    /* v730b — 노래방에서는 대표 홍보영상(소리 있는 mp4)으로 절대 떨어지지 않는다 */
    if (S.karaoke) { karaokeNoPlay(); return; }
    clearWatch();
    clearNoStart();
    S.usingLocal = 1;
    var fbox = $('rkyo-frame');
    killFrame();
    if (fbox) fbox.hidden = true;
    var v = $('rkyo-loc');
    if (!v) return;
    v.hidden = false;
    v.classList.add('on');
    var want = (it && it.src) || LOCAL_FALLBACK[0];
    if (v.getAttribute('src') !== want) v.setAttribute('src', want);
    try { v.muted = !!S.muted; v.volume = Math.max(0, Math.min(1, S.vol / 100)); v.loop = true; } catch (e) {}
    /* 아이폰 사파리·삼성인터넷은 소리 있는 자동재생을 막는다 — 무음으로라도 화면부터 틀고,
       그것도 막히면 재생 단추를 눌러 달라고 알려 준다(깨진 아이콘·검은 화면 0건). */
    try {
      var p = v.play();
      if (p && p.catch) p.catch(function () {
        try {
          v.muted = true;
          var p2 = v.play();
          if (p2 && p2.catch) p2.catch(function () {
            showLoad('재생 단추를 한 번 눌러 주세요');
            setTimeout(hideLoad, 4000);
          });
        } catch (e3) {}
      });
    } catch (e2) {}
    hideLoad();
    if (it && it.local) {
      /* 우리 최종 홍보영상을 일부러 트는 경우 — 막힘 안내를 띄우지 않는다 */
      S.now = it.title || '렉카연대 올인원 홍보영상 최종본';
      S.nowCh = it.ch || CHNAME;
    } else {
      S.now = '대표 홍보영상 — 유튜브 영상이 이 기기에서 막혀 이어서 재생 중';
      S.nowCh = '렉카연대';
      toast('유튜브 임베드가 막혀 대표 홍보영상을 이어서 재생합니다.');
    }
    paint();
  }

  /* ── 목록 / 탭 ───────────────────────────────────────────────────────── */
  /* ── 키보드(보이는 영역) 대응 — 안드로이드 크롬·삼성인터넷·아이폰 사파리 공통 ── */
  function vvFit() {
    var root = $('rkyo');
    if (!root) return;
    var vv = window.visualViewport;
    if (!vv || !vv.height) {
      root.style.top = ''; root.style.height = ''; root.style.bottom = '';
      return;
    }
    var h = Math.round(vv.height), top = Math.round(vv.offsetTop || 0);
    root.style.top = top + 'px';
    root.style.height = h + 'px';
    root.style.bottom = 'auto';
  }
  function focusInView(el) {
    if (!el) return;
    setTimeout(function () {
      try { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
      catch (e) { try { el.scrollIntoView(); } catch (e2) {} }
      vvFit();
    }, 260);
  }
  function watchKeyboard() {
    try {
      var vv = window.visualViewport;
      if (!vv || window.__rkyoKB) return;
      window.__rkyoKB = 1;
      var on = function () { if (S.open) vvFit(); };
      vv.addEventListener('resize', on);
      vv.addEventListener('scroll', on);
      window.addEventListener('orientationchange', function () { setTimeout(function () { if (S.open) vvFit(); }, 260); });
    } catch (e) {}
  }

  function curList() { return S.tab === 'official' ? S.official : S.items; }

  function tabQuery(k) {
    for (var i = 0; i < TABS.length; i++) if (TABS[i].k === k) return TABS[i].q || '';
    return '';
  }

  function setTab(k, autoplay) {
    S.tab = k || 'official';
    S.tries = 0;
    var tabs = $('rkyo-tabs');
    if (tabs) {
      [].slice.call(tabs.querySelectorAll('button[data-tab]')).forEach(function (b) {
        b.classList.toggle('on', b.getAttribute('data-tab') === S.tab);
        b.setAttribute('aria-pressed', b.getAttribute('data-tab') === S.tab ? 'true' : 'false');
      });
    }
    paint();
    if (S.tab === 'official') {
      paintOfficial();
      if (autoplay) playAt(S.ix >= 0 && S.ix < S.official.length ? S.ix : 0);
      return;
    }
    var q = tabQuery(S.tab);
    var cached = S.cache[S.tab];
    if (cached && cached.length) {
      S.items = cached;
      paintGeneral(q);
      if (autoplay) playAt(0);
      return;
    }
    S.items = [];
    paintGeneral(q, '찾는 중…');
    search(q, function (items) {
      if (S.tab !== k) return;
      S.items = items;
      S.cache[k] = items;
      paintGeneral(q);
      if (autoplay && items.length) playAt(0);
      else if (!items.length) localFallback();
    });
  }

  function paint() {
    var pb = $('rkyo-play');
    if (pb) {
      pb.innerHTML = S.playing ? SVG.pause : SVG.play;
      pb.setAttribute('aria-label', S.playing ? '일시정지' : '재생');
      pb.classList.toggle('on', !!S.playing);
    }
    var mb = $('rkyo-mute');
    if (mb) {
      mb.innerHTML = S.muted ? SVG.mute : SVG.snd;
      mb.classList.toggle('on', !!S.muted);
      mb.setAttribute('aria-pressed', S.muted ? 'true' : 'false');
      mb.setAttribute('aria-label', S.muted ? '음소거 해제' : '음소거');
    }
    var bb = $('rkyo-big');
    if (bb) {
      bb.innerHTML = S.full ? SVG.sh : SVG.big;
      bb.classList.toggle('on', !!S.full);
      bb.setAttribute('aria-pressed', S.full ? 'true' : 'false');
    }
    var vl = $('rkyo-vol'); if (vl) vl.textContent = String((S.karaoke && S.karaokePlaying) ? S.krVol : S.vol);
    var nt = $('rkyo-now-t'); if (nt) nt.textContent = S.now || '영상을 고르면 이 자리에서 바로 재생됩니다';
    var nc = $('rkyo-now-c');
    if (nc) { var nct = S.nowCh || (S.karaoke ? '' : (S.tab === 'official' ? CHNAME : 'YouTube')); nc.textContent = nct; nc.style.display = nct ? '' : 'none'; }
  }

  function setNow(it) {
    S.now = (it && it.title) || '';
    S.nowCh = (it && (it.ch || it.channel)) || (S.tab === 'official' ? CHNAME : 'YouTube');
    paint();
  }

  function paintOfficial() {
    var body = $('rkyo-body');
    if (!body) return;
    var rx = loadRx();
    body.innerHTML =
      '<p class="rkyo-hint"><b>렉카연대 최신 홍보영상</b> 한 편이 이 화면에서 바로 재생됩니다. '
      + '<a href="https://rekka24h.kr/#video" target="_blank" rel="noopener">홈페이지에서 크게 보기</a></p>'
      + '<div class="rkyo-rx">'
      + '<button type="button" data-act="rx" data-rx="help" class="' + (rx.mine.help ? 'on' : '') + '" aria-pressed="' + (rx.mine.help ? 'true' : 'false') + '">'
      + SVG.up + '<span>도움돼요</span><b data-rx-n="help">' + rx.help + '</b></button>'
      + '<button type="button" data-act="rx" data-rx="best" class="' + (rx.mine.best ? 'on' : '') + '" aria-pressed="' + (rx.mine.best ? 'true' : 'false') + '">'
      + SVG.fire + '<span>최고</span><b data-rx-n="best">' + rx.best + '</b></button>'
      + '<button type="button" data-act="rx" data-rx="share" class="' + (rx.mine.share ? 'on' : '') + '">'
      + SVG.share + '<span>공유</span><b data-rx-n="share">' + rx.share + '</b></button>'
      + '</div>'
      + '<button type="button" class="rkyo-report" data-act="report">' + SVG.siren + '<span>긴급 사고제보 올리기</span></button>'
      + '<div class="rkyo-sec">' + SVG.chat + '한 줄 댓글<b id="rkyo-cm-n">' + S.cm.length + '</b></div>'
      /* v622c(사장님 지시) — 입력칸을 목록 «위»로: 화면을 열자마자 바로 쓸 수 있게 */
      + '<div class="rkyo-cm-in">'
      + '<input id="rkyo-cm-in-t" type="text" maxlength="120" placeholder="한 줄 댓글 입력… (로그인 없이)" autocomplete="off" enterkeyhint="send">'
      + '<button type="button" class="mic' + (S.rec ? ' on' : '') + '" data-act="mic" id="rkyo-mic" aria-label="음성 댓글">' + SVG.mic + '</button>'
      + '<button type="button" class="send" data-act="send" aria-label="댓글 등록">' + SVG.send + '<span>등록</span></button>'
      + '</div>'
      + '<div class="rkyo-cm-st" id="rkyo-cm-st" hidden><i></i><span>듣고 있어요… 말씀하세요</span></div>'
      + '<div class="rkyo-cm-list" id="rkyo-cm-list">' + cmHtml(S.cm) + '</div>'
      + '<div class="rkyo-sec">' + SVG.film + '홍보영상 (최종본)<b>' + S.official.length + '</b></div>'
      + '<div class="rkyo-list">' + S.official.map(function (it, ix) {
        return '<button type="button" class="rkyo-card' + (ix === S.ix ? ' on' : '') + '" data-act="ix" data-ix="' + ix + '" aria-label="' + esc(it.title || '영상') + ' 재생">'
          + (it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy">' : '<img src="https://i.ytimg.com/vi/' + esc(it.id || '') + '/mqdefault.jpg" alt="" loading="lazy">')
          + '<b>' + esc(it.title || '영상') + '</b><em>' + esc(it.ch || CHNAME) + '</em></button>';
      }).join('') + '</div>';
    bindCommentInput();
  }

  /* v622d(사장님 실기기) — 입력칸을 터치해 키보드가 올라오면 입력칸·[음성]·[등록]이
     키보드 바로 위에 또렷이 보이게: 영상·검색·탭은 잠시 접고, 화면을 «보이는 영역»에 맞춘 뒤
     입력줄을 가운데로 끌어올린다. (안드로이드 크롬·삼성인터넷·아이폰 사파리 공통) */
  function bindCommentInput() {
    var cmin = $('rkyo-cm-in-t');
    if (!cmin || cmin.__rkyoBound) return;
    cmin.__rkyoBound = 1;
    cmin.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sendComment(); } });
    cmin.addEventListener('focus', function () {
      var root = $('rkyo');
      if (root) root.classList.add('rkyo-kb');
      vvFit();
      focusInView(cmin);
      var row = root && root.querySelector('.rkyo-cm-in');
      if (row) focusInView(row);
    });
    cmin.addEventListener('blur', function () {
      var root = $('rkyo');
      if (root) root.classList.remove('rkyo-kb');
      setTimeout(vvFit, 140);
    });
  }

  function paintGeneral(q, note) {
    var body = $('rkyo-body');
    if (!body) return;
    if (note) { body.innerHTML = '<div class="rkyo-msg">' + esc(note) + '</div>'; return; }
    if (!S.items.length) { body.innerHTML = '<div class="rkyo-msg">결과가 없습니다 — 다른 말로 검색해 보세요.</div>'; return; }
    body.innerHTML = '<div class="rkyo-sec">' + SVG.search + (q ? '“' + esc(q) + '” 결과' : '추천 영상') + '<b>' + S.items.length + '</b></div>'
      + '<div class="rkyo-list">' + S.items.map(function (it, ix) {
        return '<button type="button" class="rkyo-card' + (ix === S.ix ? ' on' : '') + '" data-act="ix" data-ix="' + ix + '" aria-label="' + esc(it.title || '영상') + ' 재생">'
          + (it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy">' : '<span></span>')
          + '<b>' + esc(it.title || '영상') + '</b><em>' + esc((it.ch || it.channel || '') + (it.dur ? ' · ' + it.dur : '') + (it.embed === false ? ' · 다른 앱' : '')) + '</em></button>';
      }).join('') + '</div>';
  }

  function paintList() {
    if (S.tab === 'official') paintOfficial(); else paintGeneral(tabQuery(S.tab));
    // 주의: paintOfficial 은 댓글 입력값을 새로 그리므로, 댓글만 다시 칠할 때는 refreshCm 사용
  }
  function markCards() {
    var body = $('rkyo-body');
    if (!body) return;
    [].slice.call(body.querySelectorAll('.rkyo-card')).forEach(function (b) {
      b.classList.toggle('on', parseInt(b.getAttribute('data-ix'), 10) === S.ix);
    });
  }

  /* ── v730b — 노래방 무대: 대기 중에는 재생 중인 영상(홍보·공식 채널·검색 영상)을
     즉시 멈추고 음소거한다. 노래방 반주는 곡을 고른 뒤에만 무대에 올린다. ── */
  function karaokePlayStart() {
    /* playAt 으로 노래방 반주를 무대에 올리는 순간 — 잠금을 풀고 소리를 되살린다 */
    S.karaokePlaying = 1;
    S.karaokeMsg = '';
    S.playing = 1;
    /* 노래방 반주는 항상 들리게(모니터를 음소거해 둔 상태였더라도) — 끄면 karaokeLeave 가 원래대로 돌린다 */
    S.muted = 0;
    var fbox = $('rkyo-frame'); if (fbox) { try { fbox.hidden = false; } catch (eF) {} }
    var v = $('rkyo-loc');
    if (v) { try { v.pause(); v.muted = true; v.hidden = true; v.classList.remove('on'); } catch (eV) {} }
  }
  /* v757 — 노래방 반주(MR) 볼륨 낮추기/조절 (기본 35%) */
  function setKaraokeVol(v) {
    var n = Math.round(+v);
    if (!isFinite(n)) n = 35;
    S.krVol = Math.max(0, Math.min(100, n));
    try { localStorage.setItem(KR_VOL_KEY, String(S.krVol)); } catch (e0) {}
    if (S.karaoke && S.karaokePlaying) {
      try {
        if (S.krVol > 0 && S.muted) { S.muted = 0; ytCmd('unMute'); }
        ytCmd('setVolume', [S.krVol]);
      } catch (e1) {}
      paint();
    }
    return S.krVol;
  }
  function karaokeNoPlay(msg) {
    /* 무대에 올릴 수 있는 곡이 없을 때 — 홍보영상 대신 노래방 무대로 돌아간다 */
    clearWatch(); clearNoStart();
    hideTap();
    if (S.kickT) { try { clearTimeout(S.kickT); } catch (e0) {} S.kickT = 0; }
    S.usingLocal = 0;
    S.karaokePlaying = 0;
    S.playing = 0;
    S.karaokeMsg = msg || '앱 안에서 재생할 수 없는 영상이에요 — 다른 곡을 검색해 보세요.';
    try { killFrame(); } catch (e1) {}
    var fbox = $('rkyo-frame'); if (fbox) { try { fbox.hidden = true; } catch (e2) {} }
    var v = $('rkyo-loc');
    if (v) { try { v.pause(); v.muted = true; v.hidden = true; v.classList.remove('on'); } catch (e3) {} }
    hideLoad();
    S.now = '곡을 검색하거나 인기 칩을 눌러 주세요';
    S.nowCh = '';
    paint();
    histSync();
  }
  function karaokeSkip(msg) {
    /* 지금 곡이 응답하지 않거나 막혔을 때 — 다음 재생 가능한 곡으로 */
    var list = curList();
    if (S.ix >= 0 && list[S.ix]) list[S.ix].embed = false;
    var nIx = -1;
    for (var k = 1; k < list.length; k++) {
      var i = ((S.ix + k) % list.length + list.length) % list.length;
      if (list[i] && list[i].embed !== false) { nIx = i; break; }
    }
    if (S.tab === 'search') { try { paintGeneral(S.q); } catch (e0) {} }
    if (nIx >= 0) {
      if (msg) toast(msg);
      playAt(nIx, true);
      return true;
    }
    karaokeNoPlay(msg);
    return false;
  }
  function karaokeEnter() {
    /* 노래방 모드로 들어오는 즉시 — 지금 나오고 있는 영상(홍보·공식 채널·일반 검색)의
       소리를 끊고 일시정지한다. 이미 노래방 반주가 무대에 있으면 그대로 둔다. */
    if (!S.open) return;
    if (!S.karaoke) {
      S.karaoke = 1;
      S.karaokePlaying = 0;
      S.karaokeMsg = '';
      S.karaokeSaved = { muted: S.muted, playing: S.playing, vol: S.vol };
      S.muted = 1;
      S.playing = 0;
    }
    if (!S.karaokePlaying) {
      clearWatch(); clearNoStart();
      hideTap();
      if (S.kickT) { try { clearTimeout(S.kickT); } catch (e0) {} S.kickT = 0; }
      try { ytCmd('pauseVideo'); } catch (e1) {}
      try { ytCmd('mute'); } catch (e2) {}
      var v = $('rkyo-loc');
      if (v) { try { v.pause(); v.muted = true; v.hidden = true; v.classList.remove('on'); } catch (e3) {} }
      if (!S.karaokeMsg) {
        S.now = '곡을 검색하거나 인기 칩을 눌러 주세요';
        S.nowCh = '';
      }
    }
    paint();
    histSync();
  }
  function karaokeLeave() {
    /* 노래방 모드 끄기 — 보던 영상의 소리·재생 상태를 원래대로 되돌린다 */
    if (!S.karaoke) return;
    S.karaoke = 0; S.karaokePlaying = 0; S.karaokeMsg = '';
    var sv = S.karaokeSaved;
    S.karaokeSaved = null;
    if (sv) { S.muted = sv.muted ? 1 : 0; S.playing = sv.playing ? 1 : 0; }
    if (S.open) {
      try { if (S.usingLocal) { var v = $('rkyo-loc'); if (v) { v.muted = !!S.muted; if (S.playing) v.play(); } } } catch (eL1) {}
      applyApi();
      if (S.playing && !S.usingLocal) { try { ytCmd('playVideo'); } catch (e9) {} }
    }
    paint();
    histSync();
  }

  /* ══ v813b — 레키 노래방 마감(① 카드 터치 즉시 재생 · ② 무대 1겹 복귀 · ③ 재생/검색 상태를 talk 히스토리와 동기화) ══ */
  function histSync() { try { if (window.__talkSyncHistory) window.__talkSyncHistory(); } catch (e0) {} }
  function karaokeLayerOpen() { return !!(S.open && S.karaoke && (S.karaokePlaying || S.tab === 'search' || S.q)); }
  /* 검색 결과 카드 탭 → ① 키보드 자동 blur/닫기 ② 해당 영상 즉시 재생 ③ 노래방 무대로 부드럽게 자동 스크롤 */
  function karaokePick(ix) {
    ix = parseInt(ix, 10);
    if (!isFinite(ix) || ix < 0) return false;
    var sq = $('rkk-song-q');
    try {
      if (sq && document.activeElement === sq) sq.blur();
      else if (document.activeElement && document.activeElement !== document.body && document.activeElement.blur) document.activeElement.blur();
    } catch (e0) {}
    var q2 = $('rkyo-q'); try { if (q2 && document.activeElement === q2) q2.blur(); } catch (e1) {}
    var root = $('rkyo');
    if (root) { try { root.classList.remove('rkk-kb'); } catch (e2) {} }
    try { if (window.rkYtVvFit) window.rkYtVvFit(); } catch (e3) {}
    var ok = playAt(ix, true);
    /* 노래방 무대로 부드럽게 자동 스크롤 */
    try {
      var body = $('rkyo-body');
      if (body) { if (body.scrollTo) body.scrollTo({ top: 0, behavior: 'smooth' }); else body.scrollTop = 0; }
      if (root) { if (root.scrollTo) root.scrollTo({ top: 0, behavior: 'smooth' }); else root.scrollTop = 0; }
      try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e4) {}
    } catch (e5) {}
    histSync();
    try { window.__rkKaraPick = { ix: ix, at: Date.now(), ok: !!ok, blurred: !(sq && document.activeElement === sq), kbOpen: !!(root && root.classList.contains('rkk-kb')) }; } catch (e6) {}
    return ok;
  }
  /* 뒤로가기(뒤로가기 버튼/popstate) 1겹: 검색 결과·재생 중 → 노래방 무대(대기)로 복귀 (메인으로 튕김 0) */
  function karaokeBackStage() {
    if (!S.open || !S.karaoke) return false;
    if (!karaokeLayerOpen()) return false;
    var sq = $('rkk-song-q'); try { if (sq) sq.blur(); } catch (e0) {}
    var q2 = $('rkyo-q'); try { if (q2) q2.blur(); } catch (e1) {}
    var root = $('rkyo'); if (root) { try { root.classList.remove('rkk-kb'); } catch (e2) {} }
    S.tab = 'official'; S.q = ''; S.items = []; S.ix = -1; S.tap = null;
    try { var body = $('rkyo-body'); if (body) body.innerHTML = ''; } catch (e3) {}
    karaokeNoPlay('');
    try { if (window.__rkKaraChipClear) window.__rkKaraChipClear(); } catch (e4) {}
    try { if (window.rkYtVvFit) window.rkYtVvFit(); } catch (e5) {}
    try { window.__rkKaraBack = (window.__rkKaraBack || 0) + 1; } catch (e6) {}
    histSync();
    return true;
  }

  function playAt(ix, keepBody) {
    var list = curList();
    if (!list.length || !isFinite(ix)) return false;
    ix = ((ix % list.length) + list.length) % list.length;
    /* 앱 안 재생이 확실히 막힌 영상(embed:false)은 건너뛰고 다음 것을 튼다 */
    var guard = 0;
    while (list[ix] && list[ix].embed === false && guard < list.length) { ix = (ix + 1) % list.length; guard++; }
    if (list[ix] && list[ix].embed === false) {
      /* 목록의 모든 영상이 앱 안에서 못 트는 영상 — 노래방은 무대 안내, 아니면 대표 홍보영상 */
      if (S.karaoke) { karaokeNoPlay(); return false; }
      S.ix = ix; S.tries = 0; setNow(list[ix]);
      localFallback();
      return false;
    }
    if (S.karaoke) karaokePlayStart();
    S.ix = ix;
    S.tries = 0;
    var it = list[ix];
    setNow(it);
    if (it.id) playYt(it.id); else if (S.karaoke) { karaokeNoPlay(); return false; } else localFallback(it);
    if (keepBody) markCards(); else markCards();
    histSync();
    return true;
  }

  function step(dir) {
    var list = curList();
    if (!list.length) return;
    dir = dir < 0 ? -1 : 1;
    var i = S.ix < 0 ? (dir > 0 ? -1 : 0) : S.ix;
    playAt(i + dir);
  }

  function togglePlay() {
    S.playing = S.playing ? 0 : 1;
    if (S.usingLocal) {
      var v = $('rkyo-loc');
      if (v) { try { if (S.playing) v.play(); else v.pause(); } catch (e) {} }
    } else if (S.playing) { ytCmd('playVideo'); } else { ytCmd('pauseVideo'); }
    paint();
  }

  function setVol(v) {
    /* v757 — 노래방 반주가 도는 중의 음량 버튼은 반주 볼륨(krVol)을 조절한다 */
    if (S.karaoke && S.karaokePlaying) { setKaraokeVol(v); toast('반주 음량 ' + S.krVol + '%'); return; }
    S.vol = Math.max(0, Math.min(100, Math.round(v)));
    if (S.vol > 0 && S.muted) S.muted = 0;
    try { localStorage.setItem(VOL_KEY, String(S.vol)); } catch (e) {}
    try { localStorage.setItem(MUTE_KEY, S.muted ? '1' : '0'); } catch (e2) {}
    applyApi();
    paint();
    toast(S.vol === 0 ? '음량 0%' : '음량 ' + S.vol + '%');
  }
  function toggleMute() {
    S.muted = S.muted ? 0 : 1;
    try { localStorage.setItem(MUTE_KEY, S.muted ? '1' : '0'); } catch (e) {}
    applyApi();
    paint();
    var uv = (S.karaoke && S.karaokePlaying) ? S.krVol : S.vol;
    toast(S.muted ? '소리를 껐습니다 — 음소거' : '소리를 켰습니다 — 음량 ' + uv + '%');
  }
  function toggleFull() {
    var stage = $('rkyo-stage');
    if (!stage) return;
    if (document.fullscreenElement) { exitFull(); return; }
    try {
      if (stage.requestFullscreen) {
        var p = stage.requestFullscreen();
        if (p && p.catch) p.catch(function () { S.full = 1; stage.classList.add('rkyo-fs'); paint(); });
        return;
      }
    } catch (e) {}
    S.full = S.full ? 0 : 1;
    stage.classList.toggle('rkyo-fs', !!S.full);
    paint();
  }
  function exitFull() {
    try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) {}
    S.full = 0;
    var stage = $('rkyo-stage'); if (stage) stage.classList.remove('rkyo-fs');
    paint();
  }

  /* ── 검색(Worker /api/yt-search) ─────────────────────────────────────── */
  /* v760 — 노래방 검색 결과 순서: 앱 안 재생이 막히는 채널(TJ노래방·금영 등)은 뒤로 미루고,
     여기MR·은성반주기·트로트MR 같이 반주(MR)를 바로 틀 수 있는 결과를 앞에 둔다.
     v813b — 은성반주기(실폰에서 앱 안 재생 확인) 최우선 · 임베드 금지 채널은 제목까지 보고 맨 뒤로 */
  var KARA_BLOCK_CH = /(TJ\s*노래방|태진|금영|KY\s*노래방|KY\s*Karaoke|금영노래방|노래방\s*기계)/i;
  var KARA_GOOD_CH = /(은성\s*반주기|여기\s*MR|트로트\s*MR|MR\s*tv|Karaoke|노래방\s*MR|반주기)/i;
  function karaokeRank(items, q) {
    if (!items || !items.length) return items;
    /* v824 (#166071·#166080) — 사용자가 남자키/여자키를 명시하지 않으면 키 변형 MR(남자키G/-7·+3·반음 등)은 뒤로 미루고
       원키·일반 반주(금영/TJ/노래방 MR)를 우선 정렬·선택한다 */
    var wantKey = /(남자키|여자키|남키|여키|원키|반음|[+-]\s*\d+\s*(?:키|key)|\d+\s*키)/i.test(String(q || ''));
    var KEYVAR = /(남자키|여자키|남키|여키|남자\s*키|여자\s*키|올림키|내림키|반음\s*(?:올|내|▲|▼)|[+-]\s*\d+\s*(?:키|key)?\b|[A-G]\s*[/\-]\s*[+-]?\d+\s*\))/i;
    var NORMAL = /(원키|일반\s*(?:키|반주|MR)|금영|TJ|태진|노래방\s*MR)/i;
    var scored = items.map(function (it, i) {
      var ch = String((it && (it.ch || it.channel)) || '');
      var tt = String((it && it.title) || '');
      var s = 0;
      if (KARA_BLOCK_CH.test(ch) || (KARA_BLOCK_CH.test(tt) && !NORMAL.test(tt))) s -= 200;   /* 임베드 금지로 알려진 채널 — 맨 뒤로 (제목에 원키·일반·금영/TJ 표기된 일반 반주는 예외) */
      if (/은성\s*반주기/.test(ch)) s += 120;                          /* v813b — 앱 안 재생 가능 채널 최우선 */
      else if (KARA_GOOD_CH.test(ch)) s += 40;
      if (/(MR|반주|노래방|Karaoke|가사)/i.test(tt)) s += 20;
      if (!wantKey) {
        if (KEYVAR.test(tt)) s -= 34;                                   /* 키 변형 MR — 명시 안 했으면 뒤로 */
        if (NORMAL.test(tt)) s += 16;                                   /* 원키·일반·금영/TJ 우선 */
        if (/(원키|일반)/.test(tt)) s += 8;
      } else {
        if (KEYVAR.test(tt)) s += 12;
      }
      if (/(피아노|클래식|piano)/i.test(tt) && !/(MR|반주|노래방)/i.test(tt)) s -= 12;  /* 반주 아닌 연주곡 뒤로 */
      return { it: it, s: s, i: i };
    });
    scored.sort(function (a, b) { return (b.s - a.s) || (a.i - b.i); });
    return scored.map(function (o) { return o.it; });
  }
  function search(q, cb) {
    q = String(q || '').trim();
    if (!q) { cb([]); return; }
    try {
      fetch(AI + '/api/yt-search?q=' + encodeURIComponent(q) + '&n=10', { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) { cb((j && Array.isArray(j.items)) ? j.items : []); })
        ['catch'](function () { cb([]); });
    } catch (e) { cb([]); }
  }
  function runSearch() {
    var q = String(($('rkyo-q') || {}).value || '').trim();
    if (!q) { toast('찾을 말을 적어 주세요.'); return false; }
    hideTap();
    S.tab = 'search';
    S.q = q;
    histSync();   /* v813b — 검색 결과는 노래방 무대 위 1겹(뒤로가기 → 무대 복귀) */
    var tabs = $('rkyo-tabs');
    if (tabs) [].slice.call(tabs.querySelectorAll('button[data-tab]')).forEach(function (b) { b.classList.remove('on'); });
    S.items = [];
    if (S.karaoke) {
      /* 노래방 — 곡을 찾는 동안은 무대를 대기로 돌리고 이전 반주 소리도 바로 끊는다 */
      hideTap();
      S.karaokePlaying = 0;
      S.karaokeMsg = '곡을 찾고 있어요…';
      S.playing = 0;
      clearWatch(); clearNoStart();
      try { ytCmd('pauseVideo'); } catch (eKP) {}
      try { ytCmd('mute'); } catch (eKM) {}
      S.now = '“' + q + '” 찾는 중…';
      S.nowCh = '';
      paint();
    }
    paintGeneral(q, '찾는 중…');
    search(q, function (items) {
      if (!S.open) return;                       /* 닫힌 화면에 늦게 온 응답은 버린다 */
      if (S.tab !== 'search' || S.q !== q) return;  /* 그새 다른 곡을 검색했으면 옛 결과로 덮지 않는다 */
      if (S.karaoke) items = karaokeRank(items, q);   /* 노래방 — 막힌 채널 뒤로, 반주(MR)·원키 앞으로, 키 변형 MR 뒤로 */
      S.items = items;
      paintGeneral(q);
      if (items.length) playAt(0);
      else if (S.karaoke) karaokeNoPlay('검색 결과가 없어요 — 다른 곡 제목으로 검색해 보세요.');
      else localFallback();
    });
    return true;
  }

  /* ── 공식 채널 업로드 새로 고침(RSS 대신 Worker 검색에서 우리 채널만 골라 합친다) */
  function refreshOfficial() {
    try {
      fetch(AI + '/api/yt-search?q=' + encodeURIComponent('렉카연대 레키') + '&n=10', { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          var items = (j && Array.isArray(j.items)) ? j.items : [];
          var mine = items.filter(function (it) {
            var ch = String(it.ch || it.channel || '');
            return it && it.id && /렉카\s*연대/.test(ch) && /전국네트워크|레키|렉카연대/.test(ch);
          });
          if (!mine.length) return;
          var seen = {}, out = [];
          mine.concat(S.official).forEach(function (it) {
            if (!it || !it.id || seen[it.id]) return;
            seen[it.id] = 1;
            out.push({ id: it.id, title: it.title || '', ch: it.ch || it.channel || CHNAME, thumb: it.thumb || '' });
          });
          S.official = out.slice(0, 12);
          if (S.tab === 'official') markCards();
        })['catch'](function () {});
    } catch (e) {}
  }

  /* ── 반응(도움돼요·최고·공유) — 이 기기에 기억 ───────────────────────── */
  function loadRx() {
    var r = lsGet(RX_KEY, null);
    if (!r || typeof r !== 'object') r = { help: 12, best: 7, share: 3, mine: {} };
    if (!r.mine) r.mine = {};
    return r;
  }
  function saveRx(r) { lsSet(RX_KEY, r); }
  function pressRx(k) {
    var r = loadRx();
    if (k === 'share') {
      var id = (curList()[S.ix] || {}).id;
      var url = id ? ('https://youtu.be/' + id) : CHURL;
      var ok = false;
      try {
        if (navigator.share) { navigator.share({ title: '렉카연대 공식 유튜브 — ' + (S.now || CHNAME), text: S.now || '', url: url }); ok = true; }
      } catch (e) {}
      if (!ok) {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url);
        } catch (e2) {}
        toast('주소를 복사했습니다 — ' + url);
      }
      r.share = (r.share || 0) + 1;
      r.mine.share = 1;
      saveRx(r);
      refreshRxBtns();
      return;
    }
    if (r.mine[k]) { toast(k === 'help' ? '이미 도움돼요를 누르셨습니다.' : '이미 최고를 누르셨습니다.'); return; }
    r.mine[k] = 1;
    r[k] = (r[k] || 0) + 1;
    saveRx(r);
    refreshRxBtns();
    toast(k === 'help' ? '도움돼요 — 고맙습니다!' : '최고 — 고맙습니다!');
  }
  function refreshRxBtns() {
    var r = loadRx();
    var body = $('rkyo-body');
    if (!body) return;
    [].slice.call(body.querySelectorAll('[data-rx]')).forEach(function (b) {
      var k = b.getAttribute('data-rx');
      var n = b.querySelector('[data-rx-n]');
      if (n) n.textContent = String(r[k] || 0);
      if (k !== 'share') {
        b.classList.toggle('on', !!r.mine[k]);
        b.setAttribute('aria-pressed', r.mine[k] ? 'true' : 'false');
      } else if (r.mine.share) { b.classList.add('on'); }
    });
  }

  /* ── 긴급 사고제보 — 기존 사고제보 창 직통 ──────────────────────────── */
  function openReport() {
    var ok = false;
    /* 제보 창이 위로 오도록 영상은 잠시 멈추고 화면을 아래층으로 내린다 */
    try { if (!S.usingLocal) ytCmd('pauseVideo'); else { var v0 = $('rkyo-loc'); if (v0) v0.pause(); } } catch (e0) {}
    S.playing = 0;
    paint();
    var root = $('rkyo');
    if (root) root.classList.add('rkyo-under');
    try { if (window.rkReportOpen) { window.rkReportOpen(); ok = true; } } catch (e) {}
    if (!ok) {
      if (root) root.classList.remove('rkyo-under');
      toast('사고제보 창을 열지 못했습니다 — [전체 메뉴]의 실시간 사고제보를 눌러 주세요.');
      return;
    }
    watchReport();
  }
  /* 제보·비상콜 창을 닫으면 영상을 다시 이어서 */
  function watchReport() {
    if (window.__rkyoRptWatch) return;
    window.__rkyoRptWatch = 1;
    var seen = 0, t0 = Date.now();
    var tick = setInterval(function () {
      var sheet = $('rkr-sheet'), sos = $('rkr-sos');
      var on = (sheet && !sheet.hidden) || (sos && !sos.hidden);
      if (on) { seen = 1; return; }
      if (!seen && Date.now() - t0 < 2500) return;   /* 아직 제보 창이 뜨는 중 */
      if (!S.open) { clearInterval(tick); window.__rkyoRptWatch = 0; return; }
      var root = $('rkyo');
      if (!root || !root.classList.contains('rkyo-under')) { clearInterval(tick); window.__rkyoRptWatch = 0; return; }
      root.classList.remove('rkyo-under');
      S.playing = 1;
      if (!S.usingLocal) ytCmd('playVideo'); else { var v = $('rkyo-loc'); if (v) { try { v.play(); } catch (e2) {} } }
      paint();
      clearInterval(tick);
      window.__rkyoRptWatch = 0;
    }, 700);
  }

  /* ── 한 줄 댓글 — 로컬 캐시 + Worker KV(0.3초 유해·스팸 차단) ─────────── */
  function cmHtml(items) {
    if (!items || !items.length) return '<div class="rkyo-cm-empty">첫 댓글을 남겨 보세요 — 로그인 없이 한 줄이면 됩니다.</div>';
    return items.slice(-30).map(function (c) {
      return '<div class="rkyo-cm-i"><b>' + esc(c.n || '렉카연대 팬') + '</b><span>' + esc(c.t || '') + '</span><em>' + esc(c.at || '') + '</em></div>';
    }).join('');
  }
  function paintCm() {
    var l = $('rkyo-cm-list'), n = $('rkyo-cm-n');
    if (n) n.textContent = String(S.cm.length);
    if (l) { l.innerHTML = cmHtml(S.cm); l.scrollTop = l.scrollHeight; }
  }
  function loadLocalCm() {
    var a = lsGet(CM_KEY, []);
    if (Array.isArray(a)) S.cm = a.slice(-40);
  }
  function saveLocalCm() { lsSet(CM_KEY, S.cm.slice(-40)); }

  function loadCm() {
    loadLocalCm();
    paintCm();
    try {
      fetch(RK + '/api/report/comment?id=' + encodeURIComponent(CM_ID) + '&_=' + Date.now(), { cache: 'no-store' })
        .then(function (r) { return r.json(); })
        .then(function (j) {
          if (!j || !j.ok || !Array.isArray(j.items) || !j.items.length) return;
          S.cm = j.items.slice(-40);
          saveLocalCm();
          if (S.tab === 'official') paintCm();
        })['catch'](function () {});
    } catch (e) {}
  }

  /* 클라이언트 1차 필터 — 0.3초 안에 «등록 전»에 막는다(서버도 같은 필터 + OpenAI Moderation) */
  var BAD_WORDS = /(씨\s*[발바빨벌팔]|시\s*[발바빨]|ㅅ\s*ㅂ|좆|병\s*신|지\s*랄|개\s*새\s*끼|개\s*자\s*식|미\s*친\s*놈|닥\s*쳐|꺼\s*져|창\s*녀|걸\s*레|야\s*동|섹\s*스|포\s*르\s*노|바\s*카\s*라|카\s*지\s*노|토\s*토|도\s*박|먹\s*튀|대\s*출\s*광\s*고|리\s*딩|성\s*인\s*사\s*이\s*트)/i;
  var SPAM_PAT = /(https?:\/\/|www\.|\.com|\.net|\.kr|\.xyz|텔레\s*그램|카\s*톡\s*오\s*픈|오\s*픈\s*채\s*팅|0\d{1,2}[-.\s]?\d{3,4}[-.\s]?\d{4})/i;
  function commentBad(t) {
    var x = String(t || '');
    if (BAD_WORDS.test(x)) return '욕설·비방';
    if (SPAM_PAT.test(x)) return '광고·스팸(링크·전화번호)';
    if (/(.)\1{9,}/.test(x)) return '같은 글자 도배';
    if (x.replace(/\s/g, '').length < 2) return '너무 짧은 글';
    return '';
  }

  function sendComment() {
    var inp = $('rkyo-cm-in-t');
    var t = String((inp || {}).value || '').trim();
    if (!t) { toast('한 줄 댓글을 적어 주세요.'); return false; }
    var why = commentBad(t);
    if (why) {
      toast('자동 차단되었습니다 — ' + why + '. 다른 말로 남겨 주세요.');
      return false;
    }
    var ent = { n: '손님', t: t, at: nowStamp() };
    S.cm = S.cm.concat([ent]).slice(-40);
    saveLocalCm();
    paintCm();
    if (inp) inp.value = '';
    try {
      fetch(RK + '/api/report/comment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: CM_ID, name: '손님', text: t })
      }).then(function (r) { return r.json(); })
        .then(function (j) {
          if (j && j.ok) { toast('댓글을 올렸습니다.'); loadCm(); return; }
          if (j && j.blocked) {
            /* 서버(0.3초 유해성 검사)가 막으면 방금 넣은 것을 지운다 */
            S.cm = S.cm.filter(function (c) { return c !== ent; });
            saveLocalCm();
            paintCm();
            toast('유해·광고 댓글로 자동 차단되었습니다.');
            return;
          }
          toast('댓글을 서버에 올리지 못해 이 기기에만 남겼습니다.');
        })['catch'](function () { toast('이 기기에 남겼습니다 — 연결되면 함께 올라갑니다.'); });
    } catch (e) { toast('이 기기에 남겼습니다.'); }
    return true;
  }

  function nowStamp() {
    try {
      var d = new Date();
      var p = function (n) { return (n < 10 ? '0' : '') + n; };
      return (d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    } catch (e) { return ''; }
  }

  /* ── 음성 댓글 ──────────────────────────────────────────────────────── */
  /* ── 마이크 공통 — 대문 레키 음성(실시간 STT)이 마이크를 잡고 있으면 먼저 놓게 한다 ── */
  function releaseVoice() {
    var did = false;
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e0) {}
    try {
      var vs = document.getElementById('rk-vs');
      var busy = !!(window.rkRtActive || window.rkHfOn || (vs && !vs.hidden));
      if (busy && typeof window.rkVsEnd === 'function') { window.rkVsEnd(); did = true; }
    } catch (e1) {}
    return did;
  }
  function srErrorText(code) {
    var c = String(code || '');
    if (c === 'not-allowed' || c === 'service-not-allowed') return '마이크 권한이 꺼져 있습니다 — 주소창 옆 자물쇠에서 마이크를 허용해 주세요.';
    if (c === 'audio-capture') return '마이크를 찾지 못했습니다 — 다른 앱이 쓰고 있지 않은지 확인해 주세요.';
    if (c === 'no-speech') return '소리가 들리지 않았습니다 — 다시 눌러 말씀해 주세요.';
    if (c === 'network') return '음성 인식 서버에 연결하지 못했습니다 — 잠시 뒤 다시 눌러 주세요.';
    if (c === 'aborted') return '';
    return '음성을 듣지 못했습니다 — 다시 눌러 주세요.';
  }
  /* 음성 인식 시작 — handlers: start/result/error/end/unsupported */
  function startSR(handlers) {
    handlers = handlers || {};
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { if (handlers.unsupported) handlers.unsupported(); return null; }
    var freed = releaseVoice();          /* 레키 음성·낭독이 마이크/소리를 잡고 있으면 먼저 정리 */
    if (freed) toast('레키 음성 대화를 잠시 멈추고 마이크를 열었습니다.');
    var r = new SR();
    r.lang = 'ko-KR';
    r.interimResults = true;
    r.continuous = false;
    r.maxAlternatives = 1;
    var got = '', done = false, killT = 0;
    function finish(t) {
      if (done) return;
      done = true;
      if (killT) clearTimeout(killT);
      if (handlers.end) handlers.end(String(t == null ? got : t).trim());
    }
    /* 음성 서비스가 응답하지 않으면 버튼이 「듣고 있어요」에멈춰 있지 않게 12초 뒤 스스로 정리 */
    killT = setTimeout(function () {
      try { r.stop(); } catch (e0) {}
      setTimeout(function () { finish(got); }, 700);
    }, 12000);
    r.onstart = function () { if (handlers.start) handlers.start(); };
    r.onresult = function (ev) {
      var txt = '';
      try {
        for (var i = ev.resultIndex; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
      } catch (e) { txt = got; }
      got = txt;
      if (handlers.result) handlers.result(String(txt || '').trim());
    };
    r.onerror = function (ev) {
      if (handlers.error) handlers.error(String((ev && ev.error) || ''));
      setTimeout(function () { finish(got); }, 220);
    };
    r.onend = function () { finish(got); };
    try { r.start(); } catch (e) { if (handlers.error) handlers.error('start_failed'); return null; }
    return r;
  }
  function paintRec(on) {
    var mb = $('rkyo-mic');
    if (mb) { mb.classList.toggle('rec', !!on); mb.classList.toggle('on', !!on); mb.setAttribute('aria-pressed', on ? 'true' : 'false'); }
    var st = $('rkyo-cm-st');
    if (st) st.hidden = !on;
    var inp = $('rkyo-cm-in-t');
    if (inp) inp.setAttribute('placeholder', on ? '듣고 있어요… 말씀하세요' : '한 줄 댓글 입력… (로그인 없이)');
  }

  function micComment() {
    if (S.rec) { try { S.rec.stop(); } catch (e0) {} return true; }
    var inp = $('rkyo-cm-in-t');
    var r = startSR({
      unsupported: function () {
        toast('이 브라우저는 음성 입력을 지원하지 않습니다 — 글로 적어 주세요.');
        if (inp) inp.focus();
      },
      start: function () { paintRec(1); },
      result: function (t) { if (inp) inp.value = t; },
      error: function (code) {
        S.rec = null;
        paintRec(0);
        var msg = srErrorText(code);
        if (msg) toast(msg);
      },
      end: function (t) {
        S.rec = null;
        paintRec(0);
        if (t) {
          if (inp) { inp.value = t; try { inp.focus(); } catch (e) {} }
          toast('말한 내용을 적었습니다 — [등록]을 눌러 주세요.');
        } else {
          toast('못 들었습니다 — [음성]을 다시 눌러 주세요.');
        }
      }
    });
    if (!r) return false;
    S.rec = r;
    paintRec(1);
    try { scrollCmIntoView(); } catch (e) {}
    return true;
  }
  function scrollCmIntoView() {
    var row = document.querySelector('#rkyo-body .rkyo-cm-in');
    if (row) focusInView(row);
  }

  /* ── 열기 / 닫기 ────────────────────────────────────────────────────── */
  function open(opts) {
    opts = opts || {};
    if (!build()) return false;
    var root = $('rkyo');
    if (!root) return false;
    /* 이전에 보던 대문 TV 상태를 기억해 두었다가, 닫을 때 그 자리로 돌려준다 */
    if (!S.open) {
      try {
        var st = window.rkTV611 && window.rkTV611.state ? window.rkTV611.state() : null;
        S.prevTv = st ? { open: !!st.open, ch: st.ch || 'promo' } : null;
      } catch (e) { S.prevTv = null; }
      /* ① 대문 TV·홍보영상 소리는 그 순간 즉시 정지 + 음소거 */
      try { if (window.rkTVSilence) window.rkTVSilence(); } catch (e2) {}
      S.open = 1;
      root.hidden = false;
      try { document.documentElement.classList.add('rk-yt-on'); } catch (e3) {}
      watchKeyboard();
      vvFit();
      loadLocalCm();
      loadCm();
      /* v769 — 유튜브 채널의 지난 영상을 다시 끌어와 목록에 섞지 않는다(최종본 한 편만) */
    }
    if (opts.karaoke) {
      /* v730b — 노래방 모드로 바로 열기: 홍보·공식 영상을 틀지 않고 대기 무대에서 시작 */
      if (!S.karaoke) {
        S.karaokeSaved = { muted: S.muted, playing: S.playing, vol: S.vol };
        S.karaoke = 1;
        S.karaokePlaying = 0;
        S.karaokeMsg = '';
        S.muted = 1;
        S.playing = 0;
        S.now = '곡을 검색하거나 인기 칩을 눌러 주세요';
        S.nowCh = '';
        try { ytCmd('pauseVideo'); } catch (eK0) {}
        try { ytCmd('mute'); } catch (eK1) {}
        var vK = $('rkyo-loc');
        if (vK) { try { vK.pause(); vK.muted = true; vK.hidden = true; } catch (eK2) {} }
      }
    }
    if (opts.q) {
      var q0 = String(opts.q).trim();
      if (q0) { var qi = $('rkyo-q'); if (qi) qi.value = q0; runSearch(); }
      else if (S.karaoke) { paintOfficial(); }
      else setTab('official', true);
    } else if (opts.tab) {
      setTab(opts.tab === 'official' ? 'official' : opts.tab, true);
    } else if (S.karaoke) {
      /* 노래방 대기 무대 — 목록만 그려 두고 영상은 틀지 않는다(곡을 고를 때만 재생) */
      if (S.tab === 'search' && S.q) { paintGeneral(S.q); }
      else { S.tab = 'official'; paintOfficial(); }
    } else if (S.tab === 'official') {
      /* 닫았다 다시 열어도 보던 영상이 바로 이어지게(플레이어는 닫을 때 지운다) */
      paintOfficial();
      playAt(S.ix >= 0 && S.ix < S.official.length ? S.ix : 0);
    } else if (S.tab === 'search') {
      paintGeneral(S.q);
      if (S.items.length) playAt(S.ix >= 0 && S.ix < S.items.length ? S.ix : 0);
      else if (S.q) runSearch();
    } else {
      setTab(S.tab, true);
    }
    paint();
    return true;
  }

  function close(why) {
    if (!S.open) return false;
    S.open = 0;
    S.tap = null; S.tapPickedAt = 0;
    if (S.karaoke) { S.karaoke = 0; S.karaokePlaying = 0; S.karaokeMsg = ''; S.karaokeSaved = null; }
    var root = $('rkyo');
    if (root) {
      root.hidden = true;
      root.classList.remove('rkyo-kb');
      root.style.top = ''; root.style.height = ''; root.style.bottom = '';
    }
    try { document.documentElement.classList.remove('rk-yt-on'); } catch (e) {}
    /* 이 화면의 모든 소리를 끊는다 */
    killFrame();
    var v = $('rkyo-loc');
    if (v) { try { v.pause(); v.muted = true; v.removeAttribute('src'); v.load(); v.hidden = true; } catch (e2) {} }
    clearWatch();
    clearNoStart();
    hideLoad();
    try { if (S.rec) { S.rec.stop(); S.rec = null; } } catch (e3) {}
    if (S.full) exitFull();
    /* 대문으로 돌아간다 — 이전에 TV 를 보고 있었다면 TV 를 닫고 대문 홍보영상으로 */
    try {
      if (S.prevTv && S.prevTv.open && window.rkTV611 && window.rkTV611.close) window.rkTV611.close();
      else {
        var gv = $('gt-vid');
        if (gv) {
          var gnMute = false;
          try { gnMute = !!(window.rk607Muted && window.rk607Muted()); } catch (eM) {}
          try { gv.muted = gnMute; gv.volume = 0.9; var gp = gv.play(); if (gp && gp.catch) gp.catch(function () {}); } catch (e4) {}
        }
      }
    } catch (e5) {}
    S.prevTv = null;
    if (why === 'back') {
      try { if (window.rkGateShow && (($('rk-gate') || {}).hidden)) window.rkGateShow(); } catch (e6) {}
    }
    histSync();
    return true;
  }

  /* ── 음성·메뉴에서 들어오는 손잡이 ──────────────────────────────────── */
  /* ── 사고제보 화면의 「사고 내용」에도 말로 적기 — 같은 마이크 손잡이 ─────
     사장님 제보: 유튜브에서 음성 제보할 때 마이크가 안 열리던 문제 — 제보 창도 같은 길로 잡는다. */
  function injectMemoMic() {
    var memo = document.getElementById('rkr-memo');
    if (!memo || document.getElementById('rkr-mic')) return;
    css();
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'rkr-mic';
    b.className = 'rkyo-mic-inline';
    b.setAttribute('aria-label', '사고 내용을 말로 적기 — 음성 인식');
    b.innerHTML = SVG.mic + '<span>말로 제보</span>';
    if (memo.parentNode) memo.parentNode.insertBefore(b, memo.nextSibling);
    b.addEventListener('click', function (ev) {
      ev.preventDefault();
      if (b.__rec) { try { b.__rec.stop(); } catch (e0) {} return; }
      var r = startSR({
        unsupported: function () { toast('이 브라우저는 음성 입력을 지원하지 않습니다 — 글로 적어 주세요.'); },
        start: function () { b.classList.add('rec'); var s = b.querySelector('span'); if (s) s.textContent = '듣고 있어요…'; },
        result: function (t) { if (t) memo.value = t; },
        error: function (code) { var m = srErrorText(code); if (m) toast(m); },
        end: function (t) {
          b.classList.remove('rec'); b.__rec = null;
          var s = b.querySelector('span'); if (s) s.textContent = '말로 제보';
          if (t) {
            memo.value = (memo.value ? memo.value + ' ' : '') + t;
            toast('말한 내용을 사고 내용에 적었습니다 — 확인하고 [제보 올리기]를 눌러 주세요.');
          } else {
            toast('못 들었습니다 — [말로 제보]를 다시 눌러 주세요.');
          }
        }
      });
      if (r) b.__rec = r;
    });
  }
  (function wrapReportOpen() {
    var prev = window.rkReportOpen;
    window.rkReportOpen = function () {
      var ok = false;
      try { ok = prev ? prev.apply(null, arguments) : false; } catch (e) { ok = false; }
      try { injectMemoMic(); } catch (e2) {}
      return ok;
    };
  })();

  window.rkYtOpen = open;
  window.rkYtClose = close;
  window.rkYtIsOpen = function () { return !!S.open; };
  window.rkYtState = function () {
    return {
      open: !!S.open, tab: S.tab, ix: S.ix, n: curList().length, now: S.now,
      ytReady: !!S.ytReady, usingLocal: !!S.usingLocal, muted: !!S.muted, vol: S.vol,
      playing: !!S.playing, full: !!S.full, comments: S.cm.length,
      karaoke: !!S.karaoke, kp: !!S.karaokePlaying, kmsg: S.karaokeMsg || '', krVol: S.krVol,
      needTap: !!S.needTap, lastErr: S.lastErr || '',
      lastCmd: S.lastCmd || '', cmdAt: S.cmdAt || 0, cmdHist: (S.cmdHist || []).slice(-14),
      pstate: S.pstate, ct: S.ct || 0,
      frame: S.frameEl ? String(S.frameEl.getAttribute('src') || '') : ''
    };
  };
  window.rkYt622 = { S: S, open: open, close: close, setTab: setTab, playAt: playAt, search: runSearch, karaokeEnter: karaokeEnter, karaokeLeave: karaokeLeave, setKaraokeVol: setKaraokeVol };
  /* v813b — 레키 노래방 마감: 카드 터치 즉시 재생 · 무대 1겹 복귀 · talk 히스토리 연동 */
  window.rkKaraokeLayerOpen = karaokeLayerOpen;
  window.rkKaraokeBackStage = karaokeBackStage;
  window.rkKaraokePick = karaokePick;
  window.rkKaraokeRank = karaokeRank;
  window.rkYtVvFit = function () { try { vvFit(); } catch (e) {} };   /* v760 — 노래방 검색창 키보드 대응에서 재사용 */

  /* 음성 "유튜브에서 ○○ 틀어줘" — 앱이 이미 부르는 손잡이를 감싼다.
     · 7번 채널 TV 가 열려 있으면 그 동작을 그대로 두고,
     · 그 밖(대문·메뉴·음성)에서는 앱 밖으로 나가지 않고 이 전용 모니터를 연다. */
  var prevYt = window.rkTvOpenYt;
  window.rkTvOpenYt = function (q) {
    var ok = false;
    try { if (typeof prevYt === 'function') ok = !!prevYt(q); } catch (e) { ok = false; }
    if (ok) return true;
    try { return !!open({ q: String(q || '').trim() }); } catch (e2) { return false; }
  };
})();
