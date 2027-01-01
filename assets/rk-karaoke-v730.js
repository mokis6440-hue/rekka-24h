/* ══════════════════════════════════════════════════════════════════════════
   v730 — 레키 노래방 (유튜브 MR · 마이크 에코 · 레키 응원 · 점수 채점 · 노래 녹음 · 효과음 · 자체곡 슬롯)
   v795 — 레키 패밀리 총출동 무대: 반투명 유리 + 네온/스포트라이트 위 아빠·엄마·아들·막내 딸 4인 가족
          (리듬 바운스 · 마이크 볼륨/고음 반응 · 별빛·음표 응원 버스트 · 재생 중 미니 응원단)

   사장님 지시: "노래방 모드 만들자"
     · 20번 라디오·음악 패널 안 [노래방] 단추 + 유튜브 전용 모니터 머리줄 [노래방] 단추
     · 대문·대화방에서 말로: "노래방 켜줘" · "OOO 노래방 틀어줘" · "OOO 반주 틀어줘"
       → 바로 노래방 모드 + 유튜브에서 "<곡명> 노래방 MR" 검색·재생
     · 마이크 켜기/끄기 + 에코(울림) 세기 슬라이더 (끄기 / 약 / 중 / 강)
       — Web Audio API: DelayNode 피드백 에코 + ConvolverNode 가벼운 리버브
       — 하울링 주의 안내(이어폰·차량 블루투스 권장)
       — 마이크 권한을 거부해도 반주 감상·가사 보기는 그대로
     · 노래방 모드 동안 레키가 리듬 타며 응원, [노래 끝 · 점수 보기] 또는 곡이 끝나면
       팡파레·박수 효과와 함께 94~100점(랜덤 + 마이크 입력 반영) + 레키의 한마디
     · 노래 녹음: [녹음] / [녹음 끝] — MediaRecorder 로 에코(리버브)가 적용된 Web Audio
       출력 스트림(MediaStreamAudioDestinationNode)을 그대로 녹음한다. 자체곡 반주가
       재생 중이면 같은 AudioContext 버스에 섞인 반주까지 함께 담긴다(유튜브 반주일 때는
       마이크+에코 목소리). 녹음이 끝나면 [다시 듣기] 오디오 플레이어와 [저장] 다운로드.
     · 인기 노래방 바로 부르기 칩(트로트 애창곡·7080 발라드·신나는 댄스·고속도로 메들리·팝송 애창곡)
       + 곡 제목 직접 검색창 · 말로 곡 제목 찾기(음성 호출) — 누르면 "<곡명> 노래방 MR" 검색·재생
     · 분위기 효과음 4종: [박수] [탬버린] [얼씨구!] [렉카 에어혼] — Web Audio 합성,
       유튜브 반주 위에 겹쳐 울린다(브라우저 자동재생 정책상 한 번 누른 뒤 재생).
     · 자체곡 슬롯: window.RKKARAOKE.addOwnSong({ id, title, artist, audio, lyrics })
       — 렉카연대 응원가 같은 창작곡의 오디오·가사(JSON)를 그대로 얹을 수 있다.
   다른 소리와 겹치지 않게: 라디오는 잠시 멈추고, 유튜브 iframe 1개만 재생하는
   rk-audiolock / rk-audiosolo 규칙을 그대로 따른다(우리는 <video>/<audio>/iframe 을 새로 만들지 않는다).
   이모지 금지 — 그림문자 대신 SVG 만 쓴다.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkKaraoke730) return;
  window.__rkKaraoke730 = 1;

  var ECHO_NAMES = ['끄기', '약', '중', '강'];
  var ECHO_PCT = [0, 2, 5, 8];   /* v818-fix(steering) — 에코 퍼센트: 끄기 0% · 약 2% · 중 5% · 강 8% (최대 8%로 낮춤) */
  /* 에코 세기: delay(초) · feedback(0~1) · wet(에코 양) · rev(리버브) · dry(원음 양) · mix(화면 표시)
     v818-fix (사장님 2026-12-23 22:16) — «에코 버튼이 너무 세다» → 기본 5%→2% · 한 칸 오르는 폭 5%→3% · 최대 15%→8% */
  var ECHO_CFG = [
    { d: 0.12, fb: 0.00, wet: 0.00, rev: 0.000, dry: 1.00, pct: 0, mix: '원음 10 : 에코 0 (0%)' },
    { d: 0.13, fb: 0.01, wet: 0.02, rev: 0.000, dry: 0.98, pct: 2, mix: '원음 9.8 : 에코 0.2 (2%)' },
    { d: 0.16, fb: 0.02, wet: 0.05, rev: 0.005, dry: 0.95, pct: 5, mix: '원음 9.5 : 에코 0.5 (5%)' },
    { d: 0.20, fb: 0.03, wet: 0.08, rev: 0.010, dry: 0.92, pct: 8, mix: '원음 9.2 : 에코 0.8 (8%)' }
  ];
  var ECHO_DEFAULT = 1;   /* v818-fix — 기본 = 약 = 2% (원음 9.8 : 에코 0.2) */
  var ECHO_KEY = 'rk_karaoke_echo_v1';
  var MR_VOL_KEY = 'rk_karaoke_mrvol_v1';   /* v757 — 노래방 반주(MR) 볼륨 (기본 35%) */
  var MR_VOL_DEFAULT = 35;
  var MIC_VOL_KEY = 'rk_karaoke_micvol_v1';   /* v760 — 마이크 음량(목소리 크기) */
  var MIC_VOL_DEFAULT = 80;                   /* v816d — 하울링 방지 기본 80% (예전 100% · 사장님 폰 200% 저장값은 1회 80%로 정리) */
  var MIC_VOL_SAFE = 80;
  var MIC_VOL_MIGR_KEY = 'rk_karaoke_micvol_v816d';
  var MON_KEY = 'rk_karaoke_mon_v1';          /* v760 — 스피커 모니터링(이어폰·블루투스 전용) 기본 꺼짐 */
  var MIC_GAIN_DEFAULT = 3.6;              /* v760 — 내 목소리 증폭(한 단계 더) — 리미터가 찌그러짐을 막는다 */
  var MIC_POST_GAIN = 2.1;                 /* v760 — 컴프레서 뒤 후증폭 */
  var DEFAULTS = '유튜브 검색 — 교통·뉴스·노래·렉카';
  var KARAOKE_PH = '곡명·가수 — 예: 이선희 소녀의 기도 (노래방 MR 자동 검색)';

  var CHEERS = [
    '노래방 오픈! 가자~ 한 곡 신나게 불러 보세요!',
    '박자에 맞춰 흔들흔들~ 레키가 응원할게요!',
    '목소리 좋아요! 자신감 있게 크게!',
    '후렴은 힘차게! 하나 둘 셋~',
    '레키가 박수 칠 준비 완료! 짝짝짝!',
    '오늘의 무대 주인공은 바로 사장님이에요!',
    '어깨 들썩~ 흥이 올라오네요!'
  ];
  /* 점수별 재치 있는 한마디 (94~100) */
  var PRAISE = {
    100: '100점! 레키가 반했어요 — 앙코르 한 곡 더!',
    99: '99점! 무대의 주인공은 바로 사장님이에요!',
    98: '98점! 레키가 박수 치다 손이 아프겠어요!',
    97: '97점! 앵콜 소리가 절로 나오네요!',
    96: '96점! 노래방 기계가 깜짝 놀랐어요!',
    95: '95점! 감성 한 스푼 더하면 완벽해요!',
    94: '94점! 박수 짝짝 — 다음 곡은 100점 가자고요!'
  };
  function gradeOf(n) {
    if (n >= 100) return '전설의 가창력!';
    if (n >= 97) return '빛나는 가창력!';
    return '훌륭한 노래 실력!';
  }

  /* 인기 노래방 바로 부르기 칩 — 누르면 유튜브에서 "<주제> 노래방 MR" 를 찾아 바로 틀어 준다 */
  var QUICK = [
    { k: 'trot', t: '트로트 애창곡', q: '트로트 애창곡 노래방 MR' },
    { k: 'm7080', t: '7080 발라드', q: '7080 발라드 노래방 MR' },
    { k: 'dance', t: '신나는 댄스', q: '신나는 댄스 노래방 MR' },
    { k: 'medley', t: '고속도로 메들리', q: '고속도로 메들리 노래방 MR' },
    { k: 'pop', t: '팝송 애창곡', q: '팝송 애창곡 노래방 MR' }
  ];

  /* 분위기 효과음 4종 — Web Audio 로 가볍게 합성해 유튜브 반주 위에 겹쳐 울린다 */
  var FX = [
    { k: 'clap', t: '박수' },
    { k: 'tamb', t: '탬버린' },
    { k: 'eol', t: '얼씨구!' },
    { k: 'horn', t: '렉카 에어혼' }
  ];
  var FX_SVG = {
    clap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7.2 11.4 9.7 4.9a1.4 1.4 0 0 1 2.6 1l-1.6 5.1"/><path d="M10.5 10.7 13 4a1.4 1.4 0 0 1 2.6 1l-2 5.9"/><path d="M13.5 11 15.5 6.4a1.4 1.4 0 0 1 2.6 1.1l-3.3 8.1a5.2 5.2 0 0 1-7.6 2.3l-2.6-2a1.4 1.4 0 0 1 1.7-2.2l1.8 1.1"/><path d="M5.4 4.6 4.4 3.4M3.8 8.8H2.2M17.4 3.4l1-1.2"/></svg>',
    tamb: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="8.2"/><circle cx="12" cy="12" r="3.3"/><circle cx="12" cy="7.3" r=".9" fill="currentColor"/><circle cx="16.3" cy="12" r=".9" fill="currentColor"/><circle cx="12" cy="16.7" r=".9" fill="currentColor"/><circle cx="7.7" cy="12" r=".9" fill="currentColor"/></svg>',
    eol: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 5.4h12.4a1.6 1.6 0 0 1 1.6 1.6v7.2a1.6 1.6 0 0 1-1.6 1.6H10l-3.6 3v-3H4A1.6 1.6 0 0 1 2.4 14.2V7A1.6 1.6 0 0 1 4 5.4Z"/><path d="M7.8 9.2v3.2M11.8 9.2v3.2"/><path d="M19.4 8.6 21.4 7M20 12h2M19.4 15.4l2 1.6"/></svg>',
    horn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M3 10.2v3.6l6 1.2V9z"/><path d="M9 9.6 18.4 5.4v13.2L9 14.4z"/><path d="M18.4 9.2a3.6 3.6 0 0 1 0 5.6"/><path d="M21 7.4a6.6 6.6 0 0 1 0 9.2"/></svg>'
  };
  function fxHtml() {
    var h = '';
    for (var i = 0; i < FX.length; i++) {
      h += '<button type="button" class="rkk-fx-btn" data-fx="' + FX[i].k + '" aria-label="' + esc(FX[i].t) + ' 효과음">' + FX_SVG[FX[i].k] + '<span>' + esc(FX[i].t) + '</span></button>';
    }
    return h;
  }

  var K = {
    on: false, built: false,
    mic: false, micBusy: false, micErr: '',
    echo: ECHO_DEFAULT,
    actx: null, bus: null, out: null, mon: null, recDest: null, ownNode: null,
    stream: null, src: null, dry: null, delay: null, fb: null, wet: null, conv: null, rev: null, lim: null, analyser: null, buf: null,
    micFrames: 0, singFrames: 0, energy: 0,
    rec: { on: false, mr: null, chunks: [], mime: '', url: '', t0: 0, timer: 0, secs: 0, blob: null, size: 0 },
    scored: false, lastScore: 0, scoreShown: false,
    nowSeen: '', song: '',
    cheerT: 0, cheerIdx: 0,
    own: [], ownIx: -1,
    sfx: null,
    sr: null, srOn: false, chipQ: '',
    mrVol: MR_VOL_DEFAULT, micVol: MIC_VOL_DEFAULT, monOn: false,
    lvlSeg: -1, lvlTx: '', micReq: 0, micGain: null, comp: null, post: null
  };
  try {
    var e0 = parseInt(localStorage.getItem(ECHO_KEY) || '', 10);
    if (isFinite(e0) && e0 >= 0 && e0 <= 3) K.echo = e0;
  } catch (eRd) {}
  try {
    var mv0 = parseInt(localStorage.getItem(MR_VOL_KEY) || '', 10);
    if (isFinite(mv0) && mv0 >= 0 && mv0 <= 100) K.mrVol = mv0;
  } catch (eRm) {}
  try {
    var micv0 = parseInt(localStorage.getItem(MIC_VOL_KEY) || '', 10);
    if (isFinite(micv0) && micv0 >= 20 && micv0 <= 200) K.micVol = micv0;
  } catch (eRmv) {}
  /* v816d — 하울링 방지: 예전 판에서 200% 등으로 저장된 마이크 음량은 이번 판에서 «한 번만» 80%로 내린다
     (그 뒤 사용자가 슬라이더로 올린 값은 그대로 기억한다) */
  try {
    if (localStorage.getItem(MIC_VOL_MIGR_KEY) !== '1') {
      if (K.micVol > MIC_VOL_SAFE) { K.micVol = MIC_VOL_SAFE; localStorage.setItem(MIC_VOL_KEY, String(MIC_VOL_SAFE)); }
      localStorage.setItem(MIC_VOL_MIGR_KEY, '1');
    }
  } catch (eMig) {}
  /* v813 (steering) — 모니터링 기본 꺼짐: 저장값이 '1' 일 때만 켜짐(안내 문구 «끄고(기본)» 와 상태 일치) */
  try { var _mv = localStorage.getItem(MON_KEY); K.monOn = (_mv === '1'); } catch (eRmon) {}

  function $(id) { return document.getElementById(id); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function toast(t) { try { if (typeof window.setToast === 'function') window.setToast(t); } catch (e) {} }
  function roomOpen() {
    var v = $('rk-vs');
    return !!(v && !v.hidden && v.classList.contains('on'));
  }

  /* ── SVG 아이콘 ─────────────────────────────────────────────────────── */
  var SVG_MIC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'
    + '<rect x="9" y="2.6" width="6" height="11" rx="3" fill="currentColor" fill-opacity=".24"/>'
    + '<path d="M5.6 11.4a6.4 6.4 0 0 0 12.8 0"/><path d="M12 17.8v3.2M8.6 21h6.8"/></svg>';
  var SVG_STAR = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false">'
    + '<path d="M12 2.6l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9z"/></svg>';
  var SVG_INFO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true" focusable="false">'
    + '<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><path d="M12 7.4v.4"/></svg>';
  var SVG_NOTE = '<svg class="rkk-note n1" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M9 17.5V6.2l10-2v9.6a3.2 3.2 0 1 1-1.8-2.9V7.4l-6.4 1.3v8.2A3.2 3.2 0 1 1 9 17.5Z"/></svg>'
    + '<svg class="rkk-note n2" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M9 17.5V6.2l10-2v9.6a3.2 3.2 0 1 1-1.8-2.9V7.4l-6.4 1.3v8.2A3.2 3.2 0 1 1 9 17.5Z"/></svg>';
  var SVG_REC = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="7"/></svg>';
  var SVG_STOP = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>';
  var SVG_DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 4v11"/><path d="m7.4 10.6 4.6 4.6 4.6-4.6"/><path d="M5 19.4h14"/></svg>';
  var SVG_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="11" cy="11" r="6.4"/><path d="m16 16 4.4 4.4"/></svg>';
  var SVG_SPK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M11 5 6.5 9H3v6h3.5L11 19z" fill="currentColor" fill-opacity=".2"/><path d="M15.6 8.4a5 5 0 0 1 0 7.2"/><path d="M18.4 5.8a9 9 0 0 1 0 12.4"/></svg>';

  /* ── 라디오 패널 [레키 노래방] 단추 ─────────────────────────────────── */
  function radioBtnInner() {
    return '<span class="rkkb-ico" aria-hidden="true">' + SVG_MIC + '</span>'
      + '<span class="rkkb-tx"><b>레키 노래방</b><span>유튜브 반주(MR) · 마이크 에코 · 레키 응원 · 점수 · 녹음 · 효과음</span></span>'
      + '<span class="rkkb-go" aria-hidden="true">›</span>';
  }
  function ensureRadioBtn() {
    var sh = $('radio-sheet');
    if (!sh) return;
    if ($('rad-karaoke-btn')) return;
    var card = sh.querySelector('.rad-card');
    if (!card) return;
    var b = document.createElement('button');
    b.type = 'button';
    b.id = 'rad-karaoke-btn';
    b.className = 'rad-karaoke-btn';
    b.setAttribute('aria-label', '레키 노래방 열기 — 유튜브 반주(MR)와 마이크 에코, 레키 응원, 점수, 녹음, 효과음');
    b.innerHTML = radioBtnInner();
    b.addEventListener('click', function (e) {
      try { e.preventDefault(); } catch (x) {}
      try { window.rkKaraokeOpen(); } catch (x2) {}
    });
    var sub = card.querySelector('.rg-sub');
    if (sub && sub.parentNode) sub.parentNode.insertBefore(b, sub.nextSibling);
    else card.insertBefore(b, card.firstChild);
  }

  /* ── 유튜브 모니터(#rkyo) 안에 노래방 막대·점수 판·[노래방] 단추 만들기 ── */
  function barHtml() {
    return ''
      + '<div class="rkk-top">'
      +   '<div class="rkk-rekki" aria-hidden="true"><img src="assets/rekki-mascot/rekki_hair_official.webp" alt="">' + SVG_NOTE + '</div>'
      +   '<div class="rkk-say" id="rkk-say" role="status" aria-live="polite">노래방 오픈! 가자~ 한 곡 신나게 불러 보세요!</div>'
      + '</div>'
      + '<div class="rkk-ctl">'
      +   '<button type="button" id="rkk-mic" aria-pressed="false">' + SVG_MIC + '<span id="rkk-mic-tx">마이크 켜기</span></button>'
      +   '<div class="rkk-echo">'
      +     '<div class="rkk-echo-top"><span>에코</span><b id="rkk-echo-lv">' + ECHO_NAMES[K.echo] + ' · ' + (ECHO_CFG[K.echo] || ECHO_CFG[0]).mix + '</b></div>'
      +     '<input type="range" id="rkk-echo-range" min="0" max="3" step="1" value="' + K.echo + '" aria-label="에코 세기 — 끄기(0%), 약(2%), 중(5%), 강(8%)">'
      +     '<div class="rkk-echo-ticks" aria-hidden="true"><span>끄기</span><span>약</span><span>중</span><span>강</span></div>'
      +   '</div>'
      +   '<button type="button" id="rkk-score-btn">' + SVG_STAR + '<span>노래 끝 · 점수</span></button>'
      + '</div>'
      + '<div class="rkk-mix" id="rkk-mix">'
      +   '<div class="rkk-lvlbox">'
      +     '<span class="rkk-mix-lb">마이크</span>'
      +     '<span class="rkk-lvl" id="rkk-lvl" role="meter" aria-label="마이크 입력 레벨"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span>'
      +     '<b class="rkk-lvl-tx" id="rkk-lvl-tx">꺼짐</b>'
      +   '</div>'
      +   '<div class="rkk-volbox">'
      +     '<span class="rkk-mix-lb">반주</span>'
      +     '<input type="range" id="rkk-mr-vol" min="0" max="100" step="5" value="' + K.mrVol + '" aria-label="노래방 반주 볼륨 — 낮추면 내 목소리가 더 잘 들려요">'
      +     '<b class="rkk-mr-vol-n" id="rkk-mr-vol-n">' + K.mrVol + '%</b>'
      +   '</div>'
      + '</div>'
      /* v760 — 마이크 음량(목소리 크기) + 스피커 모니터링(기본 꺼짐) */
      + '<div class="rkk-mix2" id="rkk-mix2">'
      +   '<div class="rkk-micvol">'
      +     '<span class="rkk-mix-lb">마이크 음량</span>'
      +     '<input type="range" id="rkk-mic-vol" min="20" max="200" step="10" value="' + K.micVol + '" aria-label="마이크 음량 — 내 목소리가 담기는 크기">'
      +     '<b class="rkk-mic-vol-n" id="rkk-mic-vol-n">' + K.micVol + '%</b>'
      +   '</div>'
      +   '<button type="button" class="rkk-mon-btn" id="rkk-mon" aria-pressed="false" aria-label="스피커 모니터링 켜기 — 이어폰·블루투스에서만 권장">' + SVG_SPK + '<span id="rkk-mon-tx">모니터링 꺼짐</span></button>'
      + '</div>'
      /* v816d — 마이크를 켰는데 모니터링이 꺼져 있으면 짧은 안내 칩(누르면 모니터링 켜기 + 스피커 사용 시 음량 80%) */
      + '<button type="button" class="rkk-mon-hint" id="rkk-mon-hint" hidden aria-label="내 목소리를 들으려면 모니터링 켜기 — 스피커 사용 시 음량 80% 권장">'
      +   '<span class="rkk-mh-ico" aria-hidden="true">' + SVG_SPK + '</span>'
      +   '<span class="rkk-mh-tx">내 목소리를 들으려면 <b>[모니터링 켜기]</b> (스피커 사용 시 음량 80% 권장)</span>'
      + '</button>'
      + '<div class="rkk-rec" id="rkk-rec-row">'
      +   '<button type="button" id="rkk-rec-btn" aria-pressed="false" aria-label="노래 녹음 시작"><span class="rkk-rec-ic" id="rkk-rec-ic" aria-hidden="true">' + SVG_REC + '</span><span id="rkk-rec-tx">녹음</span></button>'
      +   '<span class="rkk-rec-st" id="rkk-rec-st" hidden><i aria-hidden="true"></i><span id="rkk-rec-time">0:00</span></span>'
      +   '<span class="rkk-rec-hint" id="rkk-rec-hint">에코 넣은 내 목소리(+자체곡 반주)를 그대로 녹음해요</span>'
      +   '<audio id="rkk-rec-audio" controls preload="metadata" hidden aria-label="녹음한 노래 다시 듣기 — 방금 녹음한 소리"></audio>'
      +   '<a id="rkk-rec-save" class="rkk-save-btn" href="#" download="렉카연대-노래방.webm" hidden aria-label="녹음한 노래 파일 저장 — 다운로드">' + SVG_DOWN + '<span>저장</span></a>'
      + '</div>'
      + '<div class="rkk-quick" id="rkk-quick">'
      +   '<div class="rkk-chips" id="rkk-chips" role="group" aria-label="인기 노래방 바로 부르기 — 누르면 바로 검색·재생">' + chipsHtml() + '</div>'
      +   '<div class="rkk-qsearch">'
      +     '<input id="rkk-song-q" type="search" maxlength="60" placeholder="곡 제목·가수 직접 검색 — 예: 소녀의 기도" autocomplete="off" enterkeyhint="search" aria-label="곡 제목·가수 직접 검색">'
      +     '<button type="button" id="rkk-song-go" aria-label="곡 검색">' + SVG_SEARCH + '</button>'
      +     '<button type="button" id="rkk-song-mic" aria-label="곡 제목 말로 찾기 — 음성 호출" aria-pressed="false">' + SVG_MIC + '</button>'
      +   '</div>'
      + '</div>'
      + '<div class="rkk-fx" id="rkk-fx" role="group" aria-label="분위기 효과음 — 유튜브 반주 위에 겹쳐 울려요">' + fxHtml() + '</div>'
      + '<p class="rkk-warn" id="rkk-warn">' + SVG_INFO + '<span>이어폰이나 차량 블루투스를 권장해요 — 스피커 가까이에서 마이크를 켜면 하울링이 생길 수 있어요.</span></p>'
      + '<div class="rkk-own" id="rkk-own" hidden></div>'
      + '<div class="rkk-lyr" id="rkk-lyr" hidden></div>'
      + '<audio id="rkk-own-audio" preload="none" playsinline></audio>';
  }
  function scoreHtml() {
    return ''
      + '<div class="rkk-score-dim"></div>'
      + '<div class="rkk-score-card" role="document" aria-label="레키 노래방 점수">'
      +   '<div class="rkk-score-rekki"><img src="assets/rekki-mascot/rekki_hair_official.webp" alt=""></div>'
      +   '<div class="rkk-score-num"><b id="rkk-score-n">94</b><span>점</span></div>'
      +   '<div class="rkk-score-grade" id="rkk-score-g"></div>'
      +   '<p class="rkk-score-say" id="rkk-score-say"></p>'
      +   '<div class="rkk-score-act">'
      +     '<button type="button" class="go" id="rkk-score-again">한 곡 더</button>'
      +     '<button type="button" id="rkk-score-close">닫기</button>'
      +   '</div>'
      + '</div>';
  }

  function bindBar(bar) {
    var mb = $('rkk-mic'); if (mb) mb.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} micToggle(); });
    var rg = $('rkk-echo-range'); if (rg) rg.addEventListener('input', function () { setEcho(rg.value); });
    var mvr = $('rkk-mr-vol'); if (mvr) mvr.addEventListener('input', function () { setMrVol(mvr.value); });
    var micv = $('rkk-mic-vol'); if (micv) micv.addEventListener('input', function () { setMicVol(micv.value); });
    var monb = $('rkk-mon'); if (monb) monb.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} toggleMon(); });
    var monh = $('rkk-mon-hint'); if (monh) monh.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} hintMonOn(); });
    var sb = $('rkk-score-btn'); if (sb) sb.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} showScore(true); });
    var rcb = $('rkk-rec-btn'); if (rcb) rcb.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} recToggle(); });
    var rcv = $('rkk-rec-audio'); if (rcv) rcv.addEventListener('error', function () { if (K.rec.url) setBubble('녹음한 소리를 불러오지 못했어요 — 다시 녹음해 보세요.'); });
    var chips = $('rkk-chips'); if (chips) chips.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.rkk-chip') : null;
      if (!t) return;
      try { e.preventDefault(); } catch (x) {}
      chipPick(t.getAttribute('data-q'));
    });
    var sq = $('rkk-song-q'); if (sq) sq.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      try { e.preventDefault(); e.stopPropagation(); } catch (x) {}
      songSearch(sq.value);
      try { sq.blur(); } catch (eB) {}      /* v760 — 검색하면 키보드를 내렸서 결과 카드를 보여 준다 */
    });
    /* v760(사장님 제보 "키패드에 안보임") — 키패드가 올라오면 입력창 + 바로 아래 검색 결과가
       키패드 위로 보이게: 화면 높이를 보이는 영역(visualViewport)에 맞추고 무대를 잠시 접은 뒤
       검색 카드를 가운데로 끌어올린다. */
    if (sq && !sq.__rkkKb) {
      sq.__rkkKb = 1;
      sq.addEventListener('focus', function () {
        var root = $('rkyo');
        if (root) { try { root.classList.add('rkk-kb'); } catch (e0) {} }
        try { if (window.rkYtVvFit) window.rkYtVvFit(); } catch (e1) {}
        setTimeout(function () {
          try { sq.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
          catch (e2) { try { sq.scrollIntoView(); } catch (e3) {} }
          var card = $('rkk-quick');
          if (card) { try { card.scrollIntoView({ block: 'center' }); } catch (e4) {} }
          try { if (window.rkYtVvFit) window.rkYtVvFit(); } catch (e5) {}
        }, 300);
      });
      sq.addEventListener('blur', function () {
        var root = $('rkyo');
        if (root) { try { root.classList.remove('rkk-kb'); } catch (e6) {} }
        setTimeout(function () { try { if (window.rkYtVvFit) window.rkYtVvFit(); } catch (e7) {} }, 180);
      });
    }
    var sg = $('rkk-song-go'); if (sg) sg.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} songSearch(($('rkk-song-q') || {}).value); var q0 = $('rkk-song-q'); if (q0) { try { q0.blur(); } catch (eB) {} } });
    var sm = $('rkk-song-mic'); if (sm) sm.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} songVoice(); });
    var fx = $('rkk-fx'); if (fx) fx.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('.rkk-fx-btn') : null;
      if (!t) return;
      try { e.preventDefault(); } catch (x) {}
      playFx(t.getAttribute('data-fx'));
    });
    var own = $('rkk-own'); if (own) own.addEventListener('click', function (e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-own-ix]') : null;
      if (!t) return;
      try { e.preventDefault(); } catch (x) {}
      playOwn(parseInt(t.getAttribute('data-own-ix'), 10));
    });
    var au = $('rkk-own-audio'); if (au) {
      au.addEventListener('timeupdate', function () {
        var s = K.own[K.ownIx];
        if (s) paintLyrics(s, au.currentTime || 0);
      });
      au.addEventListener('ended', function () {
        if (K.on && !K.scored) showScore(false);
      });
      au.addEventListener('error', function () {
        if (K.ownIx >= 0) setBubble('자체곡 오디오를 재생하지 못했어요 — 파일 주소를 확인해 주세요.');
      });
    }
  }
  function bindScore(ov) {
    var ag = $('rkk-score-again'); if (ag) ag.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} replay(); });
    var cl = $('rkk-score-close'); if (cl) cl.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} hideScore(); });
    if (ov) ov.addEventListener('click', function (e) { if (e.target === ov) hideScore(); });
  }

  /* ── 노래방 무대(대기 화면) — 곡을 고르기 전까지 홍보·채널 영상 대신 보여 주는 노래방 타입 무대 ── */
  var SVG_BALL = '<svg viewBox="0 0 64 86" aria-hidden="true" focusable="false">'
    + '<defs><radialGradient id="rkkBallG" cx="36%" cy="28%" r="78%"><stop offset="0%" stop-color="#ffffff"/><stop offset="36%" stop-color="#d8b4fe"/><stop offset="70%" stop-color="#7c3aed"/><stop offset="100%" stop-color="#31107a"/></radialGradient></defs>'
    + '<path d="M32 0v11" stroke="#f9a8d4" stroke-width="2.2" stroke-linecap="round"/>'
    + '<rect x="26" y="9" width="12" height="6" rx="2.4" fill="#f9a8d4"/>'
    + '<circle cx="32" cy="40" r="26" fill="url(#rkkBallG)"/>'
    + '<g fill="none" stroke="#2e1065" stroke-opacity=".42" stroke-width="1.1">'
    +   '<path d="M6 40h52M32 14v52"/>'
    +   '<ellipse cx="32" cy="40" rx="12" ry="26"/><ellipse cx="32" cy="40" rx="20" ry="26"/>'
    +   '<path d="M11 26c11 8 31 8 42 0M11 54c11-8 31-8 42 0"/>'
    + '</g>'
    + '<g fill="#fff" fill-opacity=".9"><circle cx="21" cy="30" r="2.2"/><circle cx="40" cy="23" r="1.7"/><circle cx="46" cy="46" r="2.1"/><circle cx="25" cy="51" r="1.5"/><circle cx="34" cy="35" r="1.9"/><circle cx="40" cy="56" r="1.4"/></g>'
    + '</svg>';
  var SVG_STNOTE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M9 17.5V6.2l10-2v9.6a3.2 3.2 0 1 1-1.8-2.9V7.4l-6.4 1.3v8.2A3.2 3.2 0 1 1 9 17.5Z"/></svg>';
  /* ══ v795 — 레키 패밀리 총출동 무대 (아빠·엄마·아들·막내 딸 4인) ══════════
     사장님 지시(2026-12-18): 노래방 모드를 열면 반투명 유리 + 네온/스포트라이트
     무대 위에 레키 패밀리 4인 가족이 모두 등장한다.
     · 마이크 입력 볼륨 · 재생 박자(리듬 타이머)에 맞춰 4인이 각기 다른 리듬으로
       까딱까딱 바운스(아빠=묵직한 바운스 · 엄마=우아한 스웨이 · 아들=신난 홉 ·
       막내 딸=통통 튀는 스킵) — --rkf-amp 값 하나로 무대 전체가 함께 들썩인다
     · 고음(주파수 분석)·박수/탬버린/얼씨구 효과음·점수 순간엔 별빛·음표가
       반짝 쏟아지는 응원 버스트(김나는 모드)
     · 곡이 재생되는 동안에도 무대 위에 작은 «레키 패밀리 응원단» 줄이 함께 뛴다
     이모지 금지 — SVG(별·음표)만 쓴다. */
  var FAM_IMG = {
    dad: 'assets/rekki-mascot/rekki_hair_official.webp',
    mom: 'assets/rekki-mascot/rekki_hair_official.webp',
    son: 'assets/rekki-mascot/rekki_hair_official.webp',
    daughter: 'assets/rekki-mascot/rekki_hair_official.webp'
  };
  var FAM_NAME = { dad: '아빠 레키', mom: '엄마 레키', son: '아들 레키', daughter: '막내 딸 레키' };
  var FAM_ORD = ['dad', 'mom', 'son', 'daughter'];
  var SVG_FSTAR = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M12 2.4l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17l-5.7 2.9 1.2-6.4L2.8 9.1l6.4-.8z"/></svg>';
  var SVG_FNOTE = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" focusable="false"><path d="M9 17.5V6.2l10-2v9.6a3.2 3.2 0 1 1-1.8-2.9V7.4l-6.4 1.3v8.2A3.2 3.2 0 1 1 9 17.9V17.5Z"/></svg>';

  var F = { raf: 0, amp: 0.42, lvl: 0, bpm: 96, last: 0, lastHigh: 0, lastCheer: 0, beatN: 0, lastBeatIx: -1, cheerT: 0, seq: 0, hi: 0, hiRatio: 0, playing: false, cheeers: 0 };

  function famMembersHtml() {
    var h = '', i;
    for (i = 0; i < FAM_ORD.length; i++) {
      var k = FAM_ORD[i];
      h += '<div class="rkkf-mem ' + k + '">'
        + '<span class="rkkf-pod"><img src="' + FAM_IMG[k] + '" alt="" draggable="false" decoding="async"></span>'
        + '<b class="rkkf-nm">' + FAM_NAME[k] + '</b>'
        + '</div>';
    }
    return h;
  }
  function famMiniHtml() {
    var h = '<span class="rkkm-lb" aria-hidden="true">레키 패밀리 응원단</span>';
    for (var i = 0; i < FAM_ORD.length; i++) {
      var k = FAM_ORD[i];
      h += '<span class="rkkm rkkm-' + k + '"><img src="' + FAM_IMG[k] + '" alt="" draggable="false" decoding="async"></span>';
    }
    return h;
  }
  function famRoots() {
    var a = [];
    var s = $('rkk-stage'); if (s) a.push(s);
    var m = $('rkk-fam-mini'); if (m) a.push(m);
    return a;
  }
  function famVar(name, val) {
    var rs = famRoots();
    for (var i = 0; i < rs.length; i++) { try { rs[i].style.setProperty(name, val); } catch (e0) {} }
  }
  function famBurst(kind) {
    var st = $('rkk-stage');
    if (!st || st.hidden) return;
    var fx = $('rkkf-fx');
    if (!fx) return;
    var n = (kind === 'clap' || kind === 'tamb' || kind === 'eol' || kind === 'score' || kind === 'horn') ? 22 : (kind === 'high' ? 15 : 12);
    var cols = ['#fde68a', '#f9a8d4', '#7dd3fc', '#c4b5fd', '#ffffff'];
    var pts = [[8, 58], [16, 46], [26, 62], [36, 50], [46, 64], [56, 52], [66, 64], [76, 50], [86, 60], [8, 72], [22, 78], [34, 74], [50, 80], [64, 76], [78, 78], [92, 70], [12, 36], [88, 38]];
    var seq = ++F.seq;
    var h = '';
    for (var i = 0; i < n; i++) {
      var p = pts[(i * 3 + (F.seq % 5)) % pts.length];
      var dx = Math.round((Math.random() - 0.55) * 150);
      var dy = Math.round(-50 - Math.random() * 130);
      var rot = Math.round((Math.random() - 0.5) * 420);
      var sc = (0.85 + Math.random() * 0.95).toFixed(2);
      var col = cols[i % cols.length];
      var svg = (i % 3 === 2) ? SVG_FNOTE : SVG_FSTAR;
      h += '<i class="rkkf-bit" data-seq="' + seq + '" style="left:' + (p[0] + Math.floor(Math.random() * 9 - 4)) + '%;top:' + (p[1] + Math.floor(Math.random() * 7 - 3))
        + '%;color:' + col + ';--dx:' + dx + 'px;--dy:' + dy + 'px;--r:' + rot + 'deg;--sc:' + sc + ';animation-delay:' + (i * 28) + 'ms">' + svg + '</i>';
    }
    try {
      var olds = fx.querySelectorAll('.rkkf-bit');
      for (var o = 0; o < olds.length; o++) { try { fx.removeChild(olds[o]); } catch (e1) {} }
      fx.insertAdjacentHTML('beforeend', h);
      setTimeout(function () {
        try {
          var bs = fx.querySelectorAll('.rkkf-bit[data-seq="' + seq + '"]');
          for (var b = 0; b < bs.length; b++) { try { bs[b].parentNode.removeChild(bs[b]); } catch (e2) {} }
        } catch (e3) {}
      }, 1750);
    } catch (e4) {}
  }
  function famCheer(kind) {
    if (!K.on) return false;
    var now = Date.now();
    if (now - F.lastCheer < 260) return false;
    F.lastCheer = now;
    F.cheeers++;
    var st = $('rkk-stage');
    if (st && !st.hidden) {
      try {
        st.classList.remove('rkkf-cheer');
        void st.offsetWidth;
        st.classList.add('rkkf-cheer');
      } catch (e0) {}
      if (F.cheerT) { try { clearTimeout(F.cheerT); } catch (e0b) {} }
      F.cheerT = setTimeout(function () { try { st.classList.remove('rkkf-cheer'); } catch (e1) {} F.cheerT = 0; }, 900);
    }
    var mn = $('rkk-fam-mini');
    if (mn && !$('rkyo').classList.contains('rkk-wait')) {
      try { mn.classList.add('on'); } catch (e2) {}
      if (F.cheerT2) { try { clearTimeout(F.cheerT2); } catch (e2b) {} }
      F.cheerT2 = setTimeout(function () { try { mn.classList.remove('on'); } catch (e3) {} }, 900);
    }
    famBurst(kind);
    return true;
  }
  function famFrame(ts) {
    F.raf = 0;
    if (!K.on) return;
    var ms = (typeof ts === 'number') ? ts : ((window.performance && performance.now) ? performance.now() : Date.now());
    if (F.last && ms - F.last < 26) { F.raf = requestAnimationFrame(famFrame); return; }
    var dt = F.last ? Math.min(0.1, (ms - F.last) / 1000) : 0.033;
    F.last = ms;
    var lvlRaw = K.mic ? micLevel() : 0;
    F.lvl += (lvlRaw - F.lvl) * Math.min(1, dt * 7);
    var ys = null; try { ys = window.rkYtState ? window.rkYtState() : null; } catch (e0) {}
    var playing = !!(ys && ys.playing);
    F.playing = playing;
    var target = 0.40 + 0.34 * F.lvl + (playing ? 0.16 : 0) + ((K.mic && lvlRaw > 0.22) ? 0.18 : 0);
    if (target > 1) target = 1;
    F.amp += (target - F.amp) * Math.min(1, dt * 3.2);
    var bpmT = (K.mic && lvlRaw > 0.16) ? 128 : (playing ? 114 : 92);
    F.bpm += (bpmT - F.bpm) * Math.min(1, dt * 2.2);
    var per = 60 / F.bpm;
    var ph = ((ms / 1000) % per) / per;
    var pulse = Math.pow(1 - ph, 2.4);
    var bIx = Math.floor((ms / 1000) / per);
    if (bIx !== F.lastBeatIx) {
      F.lastBeatIx = bIx; F.beatN++;
      /* 재생 중에는 두 박자마다 한 번, 별빛 응원 버스트 */
      if (playing && (F.beatN % 2 === 0)) { try { if (Date.now() - F.lastCheer > 3300) famCheer('beat'); } catch (eB) {} }
    }
    /* 고음 감지 — 마이크 파형의 영교차율(높은 음일수록 파형이 자주 0을 넘는다) +
       주파수 윗대역 에너지. 고음이 0.1초 넘게 이어지면 별빛 응원 버스트! */
    var hi = 0, zcr = 0, nowMs = Date.now();
    if (K.mic && K.analyser) {
      try {
        var an = K.analyser, nb = an.frequencyBinCount;
        if (!K.freqBuf || K.freqBuf.length !== nb) K.freqBuf = new Uint8Array(nb);
        if (!K.famBuf || K.famBuf.length !== an.fftSize) K.famBuf = new Uint8Array(an.fftSize);
        an.getByteFrequencyData(K.freqBuf);
        var fb = K.freqBuf, s = 0, c = 0, i;
        var i0 = Math.floor(nb * 0.09), i1 = Math.floor(nb * 0.44);
        for (i = i0; i < i1; i++) { s += fb[i]; c++; }
        hi = c ? (s / c) / 255 : 0;
        var lo = 0, lc = 0, ie = Math.max(2, Math.floor(nb * 0.07));
        for (i = 1; i < ie; i++) { lo += fb[i]; lc++; }
        F.hi = hi; F.hiRatio = hi / ((lo / Math.max(1, lc)) / 255 + 0.07);
        an.getByteTimeDomainData(K.famBuf);
        var tb = K.famBuf, tn = tb.length, zc = 0, tsum = 0, ti, prev = tb[0] - 128;
        for (ti = 1; ti < tn; ti++) {
          var cur = tb[ti] - 128;
          tsum += (cur / 128) * (cur / 128);
          if ((prev < 0 && cur >= 0) || (prev >= 0 && cur < 0)) zc++;
          prev = cur;
        }
        zcr = zc / tn;
        var trms = Math.sqrt(tsum / tn);
        F.rms = F.rms ? (F.rms * 0.72 + trms * 0.28) : trms;
        F.zcr = zcr;
      } catch (eF) {}
    } else { F.hi = 0; F.hiRatio = 0; F.zcr = 0; F.rms = 0; }
    if (K.mic && F.lvl > 0.14) {
      var highNow = (zcr > 0.034 && (F.rms || 0) > 0.025) || (hi > 0.26 && F.hiRatio > 0.9);
      if (highNow) {
        if (!F.hiSince) F.hiSince = nowMs;
        else if (nowMs - F.hiSince > 100 && nowMs - F.lastHigh > 1500) { F.lastHigh = nowMs; F.hiSince = 0; famCheer('high'); }
      } else F.hiSince = 0;
    } else F.hiSince = 0;
    famVar('--rkf-amp', F.amp.toFixed(3));
    famVar('--rkf-lvl', F.lvl.toFixed(3));
    famVar('--rkf-pulse', pulse.toFixed(3));
    famVar('--rkf-hi', Math.min(1, hi * 2.2).toFixed(3));
    var tempo = 118 / F.bpm;
    if (!F.tempo || Math.abs(tempo - F.tempo) > 0.015) { F.tempo = tempo; famVar('--rkf-tempo', tempo.toFixed(3)); }
    try { F.raf = requestAnimationFrame(famFrame); } catch (eR) {}
  }
  function famStart() {
    if (!K.on) return;
    if (F.raf) return;
    F.last = 0;
    try { F.raf = requestAnimationFrame(famFrame); } catch (e0) {}
  }
  function famStop() {
    if (F.raf) { try { cancelAnimationFrame(F.raf); } catch (e0) {} F.raf = 0; }
    var st = $('rkk-stage'); if (st) { try { st.classList.remove('rkkf-cheer'); } catch (e1) {} }
    var mn = $('rkk-fam-mini'); if (mn) { try { mn.classList.remove('on'); } catch (e2) {} }
  }

  function stageHtml() {
    var eq = '', i;
    for (i = 0; i < 9; i++) eq += '<i></i>';
    var TW = [[6, 20, 1.9, 0.2], [17, 34, 2.4, 0.8], [29, 13, 2.1, 1.4], [42, 26, 1.7, 0.4], [56, 16, 2.6, 1.1], [69, 29, 2.0, 0.6], [81, 18, 2.2, 1.6], [90, 40, 1.8, 0.9], [9, 48, 2.3, 1.2], [93, 54, 2.0, 0.3], [22, 62, 1.6, 1.8], [77, 46, 2.5, 0.5]];
    var tw = '';
    for (i = 0; i < TW.length; i++) tw += '<i class="rkkf-tw" style="left:' + TW[i][0] + '%;top:' + TW[i][1] + '%;animation-duration:' + TW[i][2] + 's;animation-delay:' + TW[i][3] + 's"></i>';
    return ''
      + '<div class="rkk-st-beams" aria-hidden="true"></div>'
      + '<div class="rkkf-glass" aria-hidden="true"></div>'
      + '<div class="rkk-st-spot s1" aria-hidden="true"></div>'
      + '<div class="rkk-st-spot s2" aria-hidden="true"></div>'
      + '<div class="rkkf-cones" aria-hidden="true"><i class="c1"></i><i class="c2"></i><i class="c3"></i><i class="c4"></i></div>'
      + '<div class="rkkf-led" aria-hidden="true"><img src="assets/rekki-mascot/rekki_hair_official.webp" alt="" draggable="false" decoding="async"></div>'
      + '<div class="rkk-st-ball" aria-hidden="true">' + SVG_BALL + '</div>'
      + '<div class="rkk-st-notes" aria-hidden="true"><span class="sn1">' + SVG_STNOTE + '</span><span class="sn2">' + SVG_STNOTE + '</span></div>'
      + '<div class="rkkf-floor" aria-hidden="true"></div>'
      + '<div class="rkkf-fam" aria-hidden="true">' + famMembersHtml() + '</div>'
      + '<div class="rkkf-fx" id="rkkf-fx" aria-hidden="true">' + tw + '</div>'
      + '<div class="rkk-st-mid">'
      +   '<span class="rkk-st-badge"><i aria-hidden="true"></i><span id="rkk-st-badge-tx">레키 패밀리 총출동 · 노래방 무대</span></span>'
      +   '<b class="rkkf-marquee">레키 패밀리 총출동 무대</b>'
      +   '<b class="rkk-st-ttl" id="rkk-st-ttl">곡을 선택해 주세요</b>'
      +   '<span class="rkk-st-sub" id="rkk-st-sub">곡 제목을 검색하거나 인기 칩을 눌러 주세요</span>'
      + '</div>'
      + '<div class="rkk-st-eq" aria-hidden="true">' + eq + '</div>';
  }
  /* 무대 상태 — 노래방 모드이고 노래방 반주(kp)가 무대에 없으면 대기 무대를 보여 준다 */
  function paintStage() {
    var root = $('rkyo');
    var st = $('rkk-stage');
    if (!root || !st) return;
    var ys = null;
    try { ys = window.rkYtState ? window.rkYtState() : null; } catch (e0) {}
    var wait = !!K.on && !(ys && ys.kp);
    if (st.hidden === !!wait) st.hidden = !wait;
    try { root.classList.toggle('rkk-wait', wait); } catch (e1) {}
    if (!wait) return;
    var msg = (ys && ys.kmsg) || '';
    var ttl = $('rkk-st-ttl'), sub = $('rkk-st-sub'), bd = $('rkk-st-badge-tx');
    var searching = /찾고/.test(msg);
    if (ttl) ttl.textContent = searching ? '곡을 찾고 있어요…' : (msg ? '이 곡은 무대에 못 올렸어요' : '곡을 선택해 주세요');
    if (sub) sub.textContent = searching ? '잠시만요 — 노래방 반주(MR)를 찾는 중이에요' : (msg || '곡 제목을 검색하거나 인기 칩을 눌러 주세요');
    if (bd) bd.textContent = searching ? '노래방 무대 · 곡 찾는 중' : (msg ? '노래방 무대 · 대기 중' : '레키 패밀리 총출동 · 노래방 무대');
  }
  function build() {
    var root = $('rkyo');
    if (!root) return false;
    var hd = root.querySelector('.rkyo-hd');
    var kb = $('rkyo-karaoke');
    if (hd && !kb) {
      kb = document.createElement('button');
      kb.type = 'button';
      kb.id = 'rkyo-karaoke';
      kb.setAttribute('aria-label', '레키 노래방');
      kb.setAttribute('aria-pressed', 'false');
      kb.innerHTML = SVG_MIC + '<span>레키 노래방</span>';
      kb.addEventListener('click', function (e) { try { e.preventDefault(); } catch (x) {} toggle(); });
      var ttl = hd.querySelector('.rkyo-ttl');
      if (ttl && ttl.parentNode) ttl.parentNode.insertBefore(kb, ttl);
      else hd.insertBefore(kb, hd.firstChild);
    }
    var stageEl = root.querySelector('.rkyo-stage');
    if (stageEl && !$('rkk-stage')) {
      var stg = document.createElement('div');
      stg.id = 'rkk-stage';
      stg.className = 'rkk-stage';
      stg.hidden = true;
      stg.setAttribute('role', 'status');
      stg.setAttribute('aria-live', 'polite');
      stg.setAttribute('aria-label', '레키 노래방 무대 — 곡을 고르기 전 대기 화면');
      stg.innerHTML = stageHtml();
      stageEl.appendChild(stg);
    }
    if (stageEl && !$('rkk-fam-mini')) {
      var fmn = document.createElement('div');
      fmn.id = 'rkk-fam-mini';
      fmn.setAttribute('aria-hidden', 'true');
      fmn.innerHTML = famMiniHtml();
      stageEl.appendChild(fmn);
    }
    var bar = $('rkk-bar');
    if (!bar) {
      var ctl = root.querySelector('.rkyo-ctl');
      if (!ctl) return false;
      bar = document.createElement('div');
      bar.id = 'rkk-bar';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', '레키 노래방');
      bar.hidden = !K.on;
      bar.innerHTML = barHtml();
      ctl.parentNode.insertBefore(bar, ctl.nextSibling);
      bindBar(bar);
    }
    var ov = $('rkk-score');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'rkk-score';
      ov.hidden = true;
      ov.innerHTML = scoreHtml();
      root.appendChild(ov);
      bindScore(ov);
    }
    if (!root.__rkkWatch) {
      root.__rkkWatch = 1;
      try {
        new MutationObserver(function () {
          if (root.hidden) {
            if (K.on) setKaraoke(false);
            stopOwn();
            hideScore();
          }
        }).observe(root, { attributes: true, attributeFilter: ['hidden'] });
      } catch (e0) {}
      try {
        root.addEventListener('click', onSearchClick, true);
        root.addEventListener('keydown', onSearchKey, true);
      } catch (e1) {}
    }
    K.built = true;
    paintAll();
    renderOwn();
    return true;
  }

  /* ── 검색어: "<곡명> 노래방 MR" 자동 변환 ─────────────────────────────── */
  function mrQuery(name) {
    var q = String(name == null ? '' : name).replace(/\s+/g, ' ').trim();
    if (!q) return '';
    if (/(노래방|반주|karaoke|엠알|(^|[^a-z])mr([^a-z]|$))/i.test(q)) return q;
    return q + ' 노래방 MR';
  }
  function doSearch(q) {
    var inp = $('rkyo-q');
    if (!inp || !window.rkYt622 || typeof window.rkYt622.search !== 'function') return false;
    inp.value = q;
    K.chipQ = String(q || '').trim();
    try { paintQuick(); } catch (eQ) {}
    try { window.rkYt622.search(); } catch (e) { return false; }
    return true;
  }
  function chipsHtml() {
    var h = '';
    for (var i = 0; i < QUICK.length; i++) {
      var on = QUICK[i].q === K.chipQ;
      h += '<button type="button" class="rkk-chip' + (on ? ' on' : '') + '" data-q="' + esc(QUICK[i].q) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(QUICK[i].t) + '</button>';
    }
    return h;
  }
  function paintQuick() {
    var chips = $('rkk-chips');
    if (chips) {
      var bs = chips.querySelectorAll('.rkk-chip');
      for (var i = 0; i < bs.length; i++) {
        var on = bs[i].getAttribute('data-q') === K.chipQ;
        bs[i].classList.toggle('on', on);
        bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }
    var sm = $('rkk-song-mic');
    if (sm) {
      sm.classList.toggle('on', !!K.srOn);
      sm.setAttribute('aria-pressed', K.srOn ? 'true' : 'false');
      sm.setAttribute('aria-label', K.srOn ? '곡 제목 듣는 중 — 다시 누르면 멈춤' : '곡 제목 말로 찾기 — 음성 호출');
    }
    var sq = $('rkk-song-q');
    if (sq) sq.setAttribute('placeholder', K.srOn ? '듣고 있어요… 곡 제목을 말씀하세요' : '곡 제목·가수 직접 검색 — 예: 소녀의 기도');
  }
  /* 곡 제목 직접 검색 — "<곡명> 노래방 MR" 로 바로 찾아 첫 곡 재생 */
  function songSearch(name) {
    var q = String(name == null ? '' : name).replace(/\s+/g, ' ').trim();
    if (!q) { toast('곡 제목이나 가수를 적어 주세요.'); return false; }
    var inp = $('rkk-song-q'); if (inp && inp.value !== q) { try { inp.value = q; } catch (e0) {} }
    return doSearch(mrQuery(q));
  }
  /* 인기 노래방 바로 부르기 칩 — 누르면 바로 검색·재생 */
  function chipPick(q) {
    var v = String(q || '').trim();
    if (!v) return false;
    setBubble('인기 곡을 찾아 바로 틀어 드려요!');
    return doSearch(mrQuery(v));
  }
  /* 곡 제목 음성 호출 — 말한 곡 제목을 직접 검색창에 담고 바로 찾는다 */
  function songVoice() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      toast('이 브라우저는 음성 검색을 지원하지 않아요 — 곡 제목을 직접 적어 주세요.');
      var inp0 = $('rkk-song-q'); if (inp0) { try { inp0.focus(); } catch (eF) {} }
      return false;
    }
    if (K.sr) {
      try { K.sr.onend = null; K.sr.stop(); } catch (e0) {}
      K.sr = null; K.srOn = false; paintQuick();
      return false;
    }
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e1) {}
    try { if (window.rkRtActive && typeof window.rkVsEnd === 'function') window.rkVsEnd(); } catch (e2) {}
    var r;
    try { r = new SR(); } catch (e3) { toast('음성 검색을 시작하지 못했어요 — 곡 제목을 직접 적어 주세요.'); return false; }
    r.lang = 'ko-KR'; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
    var got = '', done = false;
    function finish(t) {
      if (done) return;
      done = true;
      K.sr = null; K.srOn = false;
      try { paintQuick(); } catch (eP) {}
      var q = String(t == null ? got : t).trim();
      var inp = $('rkk-song-q'); if (inp && q) { try { inp.value = q; } catch (eI) {} }
      if (q) songSearch(q);
      else toast('곡 제목을 듣지 못했어요 — 다시 눌러 주세요.');
    }
    r.onstart = function () { K.srOn = true; paintQuick(); setBubble('듣고 있어요 — 부르고 싶은 곡 제목을 말씀하세요.'); };
    r.onresult = function (ev) {
      var t = '';
      try { for (var i = ev.resultIndex; i < ev.results.length; i++) t += ev.results[i][0].transcript; } catch (eR) { t = got; }
      got = t;
      var inp = $('rkk-song-q'); if (inp) { try { inp.value = t; } catch (eI2) {} }
    };
    r.onerror = function (ev) {
      var code = String((ev && ev.error) || '');
      if (code === 'not-allowed' || code === 'service-not-allowed') toast('마이크 권한이 꺼져 있어요 — 곡 제목을 직접 적어 주세요.');
      else if (code !== 'aborted') toast('말을 듣지 못했어요 — 다시 눌러 주세요.');
      setTimeout(function () { finish(got); }, 200);
    };
    r.onend = function () { finish(got); };
    try { r.start(); K.sr = r; K.srOn = true; paintQuick(); } catch (e4) {
      K.sr = null; K.srOn = false; paintQuick();
      toast('음성 검색을 시작하지 못했어요 — 곡 제목을 직접 적어 주세요.');
      return false;
    }
    return true;
  }
  function onSearchClick(e) {
    if (!K.on) return;
    var t = e.target && e.target.closest ? e.target.closest('#rkyo-go') : null;
    if (!t) return;
    try { e.preventDefault(); e.stopPropagation(); } catch (x) {}
    var inp = $('rkyo-q');
    var v = String((inp && inp.value) || '').trim();
    if (!v) { toast('곡명이나 가수를 적어 주세요.'); return; }
    doSearch(mrQuery(v));
  }
  function onSearchKey(e) {
    if (!K.on) return;
    if (e.key !== 'Enter') return;
    var tg = e.target;
    if (!tg || tg.id !== 'rkyo-q') return;
    try { e.preventDefault(); e.stopPropagation(); } catch (x) {}
    var v = String(tg.value || '').trim();
    if (!v) return;
    doSearch(mrQuery(v));
  }

  /* ── 켜기 / 끄기 ─────────────────────────────────────────────────────── */
  function setKaraoke(flag) {
    K.on = !!flag;
    var root = $('rkyo');
    if (root) { try { root.classList.toggle('rkk-on', K.on); } catch (e0) {} }
    /* v751 — 레키 3D 상태 감독이 '노래방' 클립으로 바꿀 수 있게 몸통에도 표시한다 */
    try { if (document.body) document.body.classList.toggle('rk-karaoke', K.on); } catch (eK7) {}
    var btn = $('rkyo-karaoke');
    if (btn) {
      btn.classList.toggle('on', K.on);
      btn.setAttribute('aria-pressed', K.on ? 'true' : 'false');
      btn.setAttribute('aria-label', K.on ? '레키 노래방 닫기' : '레키 노래방');
    }
    var bar = $('rkk-bar');
    if (bar) bar.hidden = !K.on;
    var inp = $('rkyo-q');
    if (inp) inp.setAttribute('placeholder', K.on ? KARAOKE_PH : DEFAULTS);
    setHeaderTitle(K.on);
    if (K.on) {
      /* v730b — 노래방 모드 진입 즉시: 재생 중인 홍보·채널 영상 소리를 끊고 노래방 무대를 보여 준다 */
      try { if (window.rkTVSilence) window.rkTVSilence(); } catch (eTS) {}
      try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (eSS) {}
      /* v757 — 레키 음성 대화·음성 인식·핸즈프리가 마이크를 잡고 있으면 놓게 한다 */
      try { releaseMicHolders(); } catch (eRm) {}
      try { if (window.rkYt622 && typeof window.rkYt622.setKaraokeVol === 'function') window.rkYt622.setKaraokeVol(K.mrVol); } catch (eMv) {}
      try { if (window.rkYt622 && typeof window.rkYt622.karaokeEnter === 'function') window.rkYt622.karaokeEnter(); } catch (eKE) {}
      startCheer();
      paintAll();
      try { paintQuick(); } catch (eQ0) {}
      try { paintStage(); } catch (ePS) {}
      try { paintLevel(); } catch (ePl) {}
      try { famStart(); } catch (eFam0) {}
    } else {
      try { if (window.rkYt622 && typeof window.rkYt622.karaokeLeave === 'function') window.rkYt622.karaokeLeave(); } catch (eKL) {}
      try { var stgOff = $('rkk-stage'); if (stgOff) stgOff.hidden = true; } catch (eSG) {}
      if (root) { try { root.classList.remove('rkk-wait'); } catch (eRW) {} }
      stopCheer();
      if (K.sr) { try { K.sr.onend = null; K.sr.stop(); } catch (eSr) {} K.sr = null; K.srOn = false; }
      if (K.rec.on) { try { recStop(true); } catch (eRc) {} }
      micStop();
      hideScore();
      stopOwn();
      try { famStop(); } catch (eFam1) {}
    }
    try { if (window.__rkStat) window.__rkStat('karaoke_mode', K.on ? 'on' : 'off'); } catch (e2) {}
  }

  function openKaraoke(opts) {
    opts = opts || {};
    var song = String(opts.q || opts.song || '').trim();
    if (!window.rkYtOpen) { toast('유튜브 모니터를 아직 불러오지 못했어요 — 잠시 뒤 다시 눌러 주세요.'); return false; }
    /* 라디오·다른 소리가 겹치지 않게: 라디오는 잠시 멈추고 라디오 창은 닫는다 */
    try { if (window.rkRadPause) window.rkRadPause(true); } catch (e0) {}
    try {
      var rs = $('radio-sheet');
      if (rs && !rs.hidden && typeof window.closeRadioSheet === 'function') window.closeRadioSheet();
    } catch (e1) {}
    var ytOpen = false;
    try { ytOpen = !!(window.rkYtIsOpen && window.rkYtIsOpen()); } catch (e2) {}

    if (!ytOpen) {
      /* v730b — 노래방 모드로 유튜브 모니터를 연다. 곡이 있으면 그 곡부터, 없으면 노래방 대기 무대 */
      try { window.rkYtOpen(song ? { q: mrQuery(song), karaoke: 1 } : { karaoke: 1 }); } catch (e3) {}
    } else {
      /* 이미 열린 모니터에서 누른 경우 — 재생 중인 홍보·채널 영상 소리부터 즉시 끊는다 */
      try { if (window.rkYt622 && typeof window.rkYt622.karaokeEnter === 'function') window.rkYt622.karaokeEnter(); } catch (e4) {}
      if (song) doSearch(mrQuery(song));
    }
    build();
    setKaraoke(true);
    if (song) K.song = song;
    if (typeof opts.reply === 'string' && opts.reply) voiceReply(opts.reply);
    return true;
  }

  function toggle() {
    if (K.on) { setKaraoke(false); return false; }
    openKaraoke({});
    return true;
  }

  function closeKaraoke() {
    if (K.on) setKaraoke(false);
    return true;
  }
  function setHeaderTitle(on) {
    /* 머리줄 제목 — 레키 노래방 모드일 때 "레키 노래방" (끄면 원래 "유튜브 전용 모니터") */
    try {
      var root = $('rkyo'); if (!root) return;
      var ttl = root.querySelector('.rkyo-ttl'); if (!ttl) return;
      var tb = ttl.querySelector('b'), te = ttl.querySelector('em');
      if (!tb) return;
      if (on) {
        /* v813 — 「레키 노래방」 제목 중복 정리: 상단 [🎤 레키 노래방] 버튼 하나만 남기고 머리줄 제목은 숨긴다 */
        if (!tb.__rkkOrig) { tb.__rkkOrig = tb.textContent; if (te) te.__rkkOrig = te.textContent; }
        ttl.style.display = 'none';
      } else {
        ttl.style.display = '';
        if (tb.__rkkOrig) {
          tb.textContent = tb.__rkkOrig;
          if (te && te.__rkkOrig != null) te.textContent = te.__rkkOrig;
          tb.__rkkOrig = ''; if (te) te.__rkkOrig = '';
        }
      }
    } catch (eT) {}
  }

  /* ── 레키 응원 말풍선 ───────────────────────────────────────────────── */
  function setBubble(t) {
    var el = $('rkk-say');
    if (el) el.textContent = String(t == null ? '' : t);
  }
  function voiceReply(t) {
    var s = String(t || '').trim();
    if (!s) return;
    setBubble(s);
    try { if (window.rkVsSub) window.rkVsSub('[ai] ' + s); } catch (e0) {}
    try { if (window.rkSpeakMark) window.rkSpeakMark(9000); } catch (e1) {}
    try { if (typeof window.say === 'function') window.say(s); } catch (e2) {}
    try { if (typeof window.addBub === 'function' && !roomOpen()) window.addBub('ai', s); } catch (e3) {}
  }
  function startCheer() {
    if (K.cheerT) return;
    K.cheerIdx = 0;
    setBubble(CHEERS[0]);
    K.cheerT = setInterval(function () {
      if (!K.on || K.scoreShown) return;
      K.cheerIdx = (K.cheerIdx + 1) % CHEERS.length;
      setBubble(CHEERS[K.cheerIdx]);
    }, 4200);
  }
  function stopCheer() {
    if (K.cheerT) { try { clearInterval(K.cheerT); } catch (e) {} K.cheerT = 0; }
  }

  /* ── 마이크 + 에코 (Web Audio API) ─────────────────────────────────── */
  function makeImpulse(ctx, sec, decay) {
    var rate = ctx.sampleRate || 44100;
    var len = Math.max(1, Math.floor(rate * sec));
    var buf = ctx.createBuffer(2, len, rate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  function echoPctOf(lv) { var c = ECHO_CFG[Math.max(0, Math.min(3, (lv | 0)))] || ECHO_CFG[0]; return c.pct; }
  function nearestEchoLevel(pct) {
    var p = Number(pct); if (!isFinite(p)) p = 0;
    if (p <= 0) return 0;
    var best = 1, bd = 1e9;
    for (var i = 0; i < ECHO_PCT.length; i++) { var d = Math.abs(ECHO_PCT[i] - p); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  function setEchoPct(pct) { return setEcho(nearestEchoLevel(pct)); }
  function applyEcho() {
    var lv = Math.max(0, Math.min(3, K.echo | 0));
    var c = ECHO_CFG[lv] || ECHO_CFG[0];
    if (K.delay) { try { K.delay.delayTime.value = c.d; } catch (e0) {} }
    if (K.fb) { try { K.fb.gain.value = c.fb; } catch (e1) {} }
    if (K.wet) { try { K.wet.gain.value = c.wet; } catch (e2) {} }
    if (K.rev) { try { K.rev.gain.value = c.rev; } catch (e3) {} }
    if (K.dryG) { try { K.dryG.gain.value = c.dry; } catch (e4) {} }
    var lb = $('rkk-echo-lv');
    if (lb) lb.textContent = ECHO_NAMES[lv] + ' · ' + c.mix;
    var rg = $('rkk-echo-range');
    if (rg && String(rg.value) !== String(lv)) { try { rg.value = String(lv); } catch (e4) {} }
  }
  function setEcho(v) {
    var n = parseInt(v, 10);
    if (!isFinite(n)) n = 0;
    K.echo = Math.max(0, Math.min(3, n));
    try { localStorage.setItem(ECHO_KEY, String(K.echo)); } catch (e0) {}
    applyEcho();
    paintAll();
    try {
      var cm = ECHO_CFG[K.echo] || ECHO_CFG[0];
      if (cm) { cm = { d: cm.d, fb: cm.fb, wet: cm.wet, rev: cm.rev, dry: cm.dry, mix: cm.mix }; }
      window.__rkKaraEchoMix = { level: K.echo, pct: echoPctOf(K.echo), name: ECHO_NAMES[K.echo], wet: (ECHO_CFG[K.echo] || ECHO_CFG[0]).wet, dry: (ECHO_CFG[K.echo] || ECHO_CFG[0]).dry, mix: (ECHO_CFG[K.echo] || ECHO_CFG[0]).mix, at: Date.now() };
    } catch (eMix0) {}
    if (K.mic) setBubble('에코 ' + ECHO_NAMES[K.echo] + ' — ' + (ECHO_CFG[K.echo] || ECHO_CFG[0]).mix + (K.echo === 0 ? ' — 마이크 목소리만 나와요.' : ' 로 맞췄어요.'));
  }
  /* ── v757 — 반주 볼륨(기본 35%) · 마이크 입력 레벨 · 음성 점유 해제 ──────── */
  function setMrVol(v) {
    var n = parseInt(v, 10);
    if (!isFinite(n)) n = MR_VOL_DEFAULT;
    K.mrVol = Math.max(0, Math.min(100, n));
    try { localStorage.setItem(MR_VOL_KEY, String(K.mrVol)); } catch (e0) {}
    var lb = $('rkk-mr-vol-n'); if (lb) lb.textContent = K.mrVol + '%';
    var rg = $('rkk-mr-vol'); if (rg && String(rg.value) !== String(K.mrVol)) { try { rg.value = String(K.mrVol); } catch (e1) {} }
    try { if (window.rkYt622 && typeof window.rkYt622.setKaraokeVol === 'function') window.rkYt622.setKaraokeVol(K.mrVol); } catch (e2) {}
    if (K.on) setBubble('반주 볼륨 ' + K.mrVol + '%' + (K.mrVol <= 20 ? ' — 내 목소리가 잘 들려요.' : ''));
    return K.mrVol;
  }
  /* 레키 음성 대화(RTCPeerConnection·speechRecognition·핸즈프리·미리 열어 둔 마이크)가
     마이크를 잡고 있으면 모두 놓게 한다 — 안드로이드 크롬에서 노래방 마이크가 열리지 않던 원인 */
  function releaseMicHolders() {
    var did = false;
    try { if (K.sr) { try { K.sr.onend = null; K.sr.stop(); } catch (eS0) {} K.sr = null; K.srOn = false; } } catch (eS1) {}
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e0) {}
    try { if (typeof window.stopSpeaking === 'function') window.stopSpeaking(); } catch (e1) {}
    try {
      var vs = $('rk-vs');
      var rt = !!(window.rkRtActive || (typeof rkRtActive !== 'undefined' && rkRtActive));
      var hf = !!(window.rkHfOn || (typeof rkHfOn !== 'undefined' && rkHfOn));
      if (rt || hf || (vs && !vs.hidden)) {
        if (typeof window.rkVsEnd === 'function') window.rkVsEnd();
        else {
          try { if (typeof window.rkRtStop === 'function') window.rkRtStop(true); } catch (eR0) {}
          try { if (typeof window.rkHfSet === 'function') window.rkHfSet(false); } catch (eH0) {}
        }
        did = true;
      }
    } catch (e2) {}
    try { if (typeof window.rkRtStop === 'function' && (window.rkRtActive || window.rkRtStream || window.rkRtPc)) { window.rkRtStop(true); did = true; } } catch (e3) {}
    try { if (typeof window.rkHfStopRec === 'function') window.rkHfStopRec(); } catch (e4) {}
    try { if (typeof window.rkHfBargeStop === 'function') window.rkHfBargeStop(); } catch (e5) {}
    try { if (typeof window.rkHfSet === 'function' && (window.rkHfOn || (typeof rkHfOn !== 'undefined' && rkHfOn))) { window.rkHfSet(false); did = true; } } catch (e6) {}
    try { if (typeof window.stopListening === 'function') window.stopListening(); } catch (e7) {}
    try { if (typeof window.rkStandbyStop === 'function') window.rkStandbyStop(); } catch (e8) {}
    try { if (typeof window.rkChatAskStop === 'function') window.rkChatAskStop(); } catch (e9) {}
    /* 미리 열어 둔(prewarm) 마이크 스트림이 있으면 그것도 장치를 놓게 정리 */
    try {
      var preAt = window._rkMicPrewarmMs || 0;
      if (preAt && Date.now() - preAt < 25000 && typeof window.rkMicTake === 'function') {
        var pp = window.rkMicTake();
        if (pp && pp.then) pp.then(function (st) {
          try { if (st && st.getTracks) st.getTracks().forEach(function (t) { try { t.stop(); } catch (e10) {} }); } catch (e11) {}
        })['catch'](function () {});
      }
    } catch (e12) {}
    return did;
  }
  /* 입력 레벨 0~1 — 조용한 말소리도 막대가 움직이게 (rms 0.004 ~ 0.18) */
  function micLevel() {
    if (!K.mic) return 0;
    var e = Math.max(0, K.energy || 0);
    var l = (e - 0.004) / 0.18;
    if (l < 0) l = 0;
    if (l > 1) l = 1;
    return l;
  }
  function paintLevel() {
    var box = $('rkk-lvl');
    if (!box) return;
    var segs = box.children, n = segs.length;
    var on = Math.round(micLevel() * n);
    if (on !== K.lvlSeg) {
      K.lvlSeg = on;
      for (var i = 0; i < n; i++) { try { segs[i].classList.toggle('on', i < on); } catch (e0) {} }
    }
    var tx = !K.mic ? (K.micBusy ? '여는 중' : (K.micErr ? (/권한|자물쇠/.test(K.micErr) ? '권한 필요' : '마이크 오류') : '꺼짐'))
      : (on > 0 ? '입력 있음' : '듣는 중');
    if (tx !== K.lvlTx) {
      K.lvlTx = tx;
      var el = $('rkk-lvl-tx'); if (el) el.textContent = tx;
    }
  }
  function micFail(msg) {
    K.micBusy = false;
    K.mic = false;
    K.micErr = msg;
    paintAll();
    paintLevel();
    setBubble(msg);
    toast(msg);
  }
  function micStart() {
    if (K.mic || K.micBusy) return false;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      micFail('이 브라우저는 마이크를 지원하지 않아요 — 반주와 가사는 그대로 즐길 수 있어요.');
      return false;
    }
    K.micBusy = true;
    var tok = (K.micReq = (K.micReq || 0) + 1);
    /* 사용자 터치 때 바로 AudioContext 를 열어 둔다(소리와 녹음이 같은 버스로 흐른다) */
    try { ensureActx(); } catch (ePre) {}
    /* 레키 음성 대화·낭독·핸즈프리·미리 열어 둔 마이크가 마이크를 잡고 있으면 먼저 정리 */
    var freed = false;
    try { freed = releaseMicHolders(); } catch (e0) {}
    paintLevel();
    var tries = 0;
    function dead() { return tok !== K.micReq || (!K.on && !K.rec.on); }
    function openMic() {
      if (dead()) { if (tok === K.micReq) K.micBusy = false; return; }
      var p = null;
      try {
        p = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
      } catch (e2) { micFail('마이크를 열지 못했어요 — 반주와 가사는 그대로 즐길 수 있어요.'); return; }
      if (!p || !p.then) { micFail('마이크를 열지 못했어요 — 반주와 가사는 그대로 즐길 수 있어요.'); return; }
      p.then(function (stream) {
        if (dead()) { try { stream.getTracks().forEach(function (t) { try { t.stop(); } catch (eTs) {} }); } catch (eT2) {} K.micBusy = false; return; }
        K.micBusy = false;
        try {
          var ctx = ensureActx();
          var bus = K.bus;
          if (!ctx || !bus) throw new Error('no-webaudio');
          K.stream = stream;
          var src = ctx.createMediaStreamSource(stream);
          K.src = src;
          /* 마이크 입력 분석기(레벨 미터·점수용) — 원음 그대로 */
          var an = ctx.createAnalyser();
          an.fftSize = 512; an.smoothingTimeConstant = 0.6;
          K.analyser = an; K.buf = new Uint8Array(an.fftSize);
          src.connect(an);
          /* v768(사장님 제보 "마이크 레벨 미터가 전혀 안 올라감") —
             AnalyserNode 는 출력이 «destination 까지» 이어져야 브라우저가 AudioGraph 를 돌린다.
             (연결이 끊긴 분석기는 128(무음)만 돌려줘 레벨이 0 으로 굳었다)
             → 소리가 새지 않게 «게인 0» 통로로 destination 에 연결한다(귀엔 안 들린다). */
          try {
            if (!K.anOut) { K.anOut = ctx.createGain(); K.anOut.gain.value = 0; K.anOut.connect(ctx.destination); }
            an.connect(K.anOut);
          } catch (eAn0) {}
          /* v760 — 마이크 목소리: 마이크 음량(기본 100%) × 3.6배 → 다이내믹 컴프레서 → 후증압(2.1) → 리미터
             · 「반주 35%」보다 목소리가 확실히 크고 짱짱하게 · 큰 소리는 리미터가 눌러 찌그러짐·하울링을 줄인다
             · 버스(녹음)로는 항상 들어가고, 스피커 모니터링(mon)은 기본 꺼짐 */
          var mg = ctx.createGain(); mg.gain.value = micGainNow(); K.micGain = mg;
          src.connect(mg);
          var comp = null;
          try {
            comp = ctx.createDynamicsCompressor();
            comp.threshold.value = -24; comp.knee.value = 24; comp.ratio.value = 6;
            comp.attack.value = 0.004; comp.release.value = 0.22;
            mg.connect(comp); K.comp = comp;
          } catch (eCp) { K.comp = null; comp = mg; }
          var post = ctx.createGain(); post.gain.value = MIC_POST_GAIN; K.post = post;
          (comp || mg).connect(post);
          /* v760 — 찌그러짐 방지 리미터(마지막 단) */
          var lim = null;
          try {
            lim = ctx.createDynamicsCompressor();
            lim.threshold.value = -2; lim.knee.value = 0; lim.ratio.value = 20;
            lim.attack.value = 0.002; lim.release.value = 0.12;
            post.connect(lim); K.lim = lim;
          } catch (eLim) { K.lim = null; lim = post; }
          var tail = lim || post;
          /* v816d — 원음(dry)·에코(wet) 게인을 따로 둔다: 기본(약) = 원음 80% : 에코 20% (원음 8 : 에코 2) */
          var cEcho0 = ECHO_CFG[Math.max(0, Math.min(3, K.echo | 0))] || ECHO_CFG[0];
          var dryG = ctx.createGain(); dryG.gain.value = cEcho0.dry;
          tail.connect(dryG);                   /* 원음 → dry 게인 → 녹음 버스(항상) + 모니터링 */
          dryG.connect(bus);
          if (K.mon) { try { dryG.connect(K.mon); } catch (eMon0) {} }  /* 모니터링은 mon 게인(기본 0)이 막는다 */
          /* 에코: 후증압 → delay → wet → (녹음 버스 + 모니터링), delay → fb → delay (피드백) */
          var delay = ctx.createDelay(1.2); delay.delayTime.value = 0.13;
          var fb = ctx.createGain(); fb.gain.value = cEcho0.fb;
          var wet = ctx.createGain(); wet.gain.value = cEcho0.wet;
          post.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(wet); wet.connect(bus);
          if (K.mon) { try { wet.connect(K.mon); } catch (eMon1) {} }
          K.delay = delay; K.fb = fb; K.wet = wet; K.dryG = dryG;
          /* 가벼운 리버브(ConvolverNode) — 중/강에서만 */
          try {
            var conv = ctx.createConvolver();
            conv.buffer = makeImpulse(ctx, 1.1, 2.6);
            var rev = ctx.createGain(); rev.gain.value = 0;
            post.connect(conv); conv.connect(rev); rev.connect(bus);
            if (K.mon) { try { rev.connect(K.mon); } catch (eMon2) {} }
            K.conv = conv; K.rev = rev;
          } catch (eCv) { K.conv = null; K.rev = null; }
          applyEcho();
          applyMon(true);
          if (ctx.state === 'suspended' && ctx.resume) { try { ctx.resume(); } catch (eR) {} }
          K.mic = true; K.micErr = '';
          K.micFrames = 0; K.singFrames = 0;
          paintAll();
          paintLevel();
          setBubble('마이크 켰어요! 내 목소리를 들으려면 아래 [모니터링 켜기]를 누르세요 — 스피커 사용 시 음량 80% 권장.');
        } catch (eBuild) {
          try { if (stream && stream.getTracks) stream.getTracks().forEach(function (t) { t.stop(); }); } catch (eSt) {}
          micFail('마이크를 열지 못했어요 — 반주와 가사는 그대로 즐길 수 있어요.');
        }
      })['catch'](function (err) {
        var nm = String((err && err.name) || '');
        /* 다른 앱·이전 음성 세션이 장치를 아직 놓지 않은 경우 — 잠깐 뒤 한 번 더 시도 */
        if ((nm === 'NotReadableError' || nm === 'TrackStartError' || nm === 'AbortError') && tries < 2) {
          tries++;
          try { releaseMicHolders(); } catch (eRl) {}
          setTimeout(openMic, 420);
          return;
        }
        K.micBusy = false;
        var msg = (nm === 'NotAllowedError' || nm === 'SecurityError' || nm === 'PermissionDeniedError')
          ? '마이크 권한이 꺼져 있어요 — 주소창 옆 자물쇠(사이트 설정)에서 마이크를 허용한 뒤 다시 눌러 주세요.'
          : ((nm === 'NotFoundError' || nm === 'DevicesNotFoundError')
            ? '마이크를 찾지 못했어요 — 이어폰 마이크나 차량 블루투스를 확인해 주세요.'
            : ((nm === 'NotReadableError' || nm === 'TrackStartError')
              ? '마이크를 다른 앱이나 레키 음성 대화가 쓰고 있어요 — 통화·음성 기능을 끄고 다시 눌러 주세요.'
              : '마이크를 열지 못했어요 — 반주와 가사는 그대로 즐길 수 있어요.'));
        micFail(msg);
      });
    }
    paintLevel();
    /* 음성 세션이 마이크를 놓을 틈을 아주 잠깐 준다 */
    setTimeout(openMic, freed ? 260 : 40);
    return true;
  }
  function micStop() {
    K.micBusy = false;
    K.micReq = (K.micReq || 0) + 1;
    if (K.stream) {
      try { K.stream.getTracks().forEach(function (t) { try { t.stop(); } catch (e0) {} }); } catch (e1) {}
      K.stream = null;
    }
    /* AudioContext 는 닫지 않는다 — 자체곡 오디오·녹음 버스가 같은 ctx 를 계속 쓴다 */
    K.src = null; K.dry = null; K.delay = null; K.fb = null; K.wet = null; K.dryG = null;
    K.micGain = null; K.comp = null; K.post = null; K.lim = null;
    K.conv = null; K.rev = null; K.analyser = null; K.buf = null;
    K.energy = 0;
    var was = K.mic;
    K.mic = false;
    if (was) { K.micErr = ''; paintAll(); }
    try { paintLevel(); } catch (e2) {}
  }
  function micToggle() {
    if (K.mic) { micStop(); setBubble('마이크를 껐어요. 반주는 그대로 이어져요.'); return false; }
    micStart();
    return true;
  }
  function micSample() {
    if (!K.mic || !K.analyser || !K.buf) return;
    try {
      /* v768 — 오디오가 잠들어(suspended) 있으면 깨워서 샘플링 */
      if (K.actx && K.actx.state === 'suspended') { try { K.actx.resume(); } catch (eRs) {} }
      /* 스트림 트랙이 살아 있는지 — 죽은 트랙이면 다시 연결을 시도한다 */
      if (K.stream && K.stream.getAudioTracks) {
        var tr = K.stream.getAudioTracks()[0];
        if (!tr || tr.readyState === 'ended') {
          if (!K.micDeadAt) K.micDeadAt = Date.now();
          if (Date.now() - K.micDeadAt > 800 && !K.micBusy) { K.micDeadAt = 0; try { micStop(); micStart(); } catch (eMt) {} }
          return;
        }
      }
      K.analyser.getByteTimeDomainData(K.buf);
      var sum = 0, n = K.buf.length, i;
      for (i = 0; i < n; i++) { var v = (K.buf[i] - 128) / 128; sum += v * v; }
      var rms = Math.sqrt(sum / n);
      K.energy = K.energy * 0.7 + rms * 0.3;
      K.micFrames++;
      if (rms > 0.025) K.singFrames++;
      /* v768 — 3초 넘게 완전 무음이면 안내(모니터링 OFF 상태에서 
         마이크가 다른 앱·권한에 막혔는지 알려 준다) */
      if (rms < 0.0008) { K.silentMs = (K.silentMs || 0) + 400; } else K.silentMs = 0;
      try { window.__rkkMicDbg = { rms: rms, energy: K.energy, state: K.actx ? K.actx.state : '', tr: K.stream ? K.stream.getAudioTracks()[0].readyState : '' }; } catch (eDbg) {}
    } catch (e0) {}
  }

  /* ── 소리 버스(AudioContext) — 마이크·에코·자체곡·녹음이 같은 버스로 흐른다 ──
     한 번 만든 ctx 는 닫지 않는다(MediaElementSource 는 요소마다 한 번만 만들 수 있어
     다시 만들면 자체곡 소리가 끊길 수 있다). */
  function ensureActx() {
    if (K.actx) {
      if (K.actx.state === 'suspended') { try { K.actx.resume(); } catch (e0) {} }
      return K.actx;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      var ctx = new AC();
      /* v760 — 소리 길을 셋으로 나눈다:
         · bus  = 녹음 버스(MediaRecorder 으로 그대로 들어간다) — 스피커로 나가지 않는다
         · out  = 항상 들리는 소리(자체곡 반주·효과음)
         · mon  = 내 목소리(마이크)를 스피커로 듣는 모니터링 — 기본 꺼짐(하울링 방지) */
      var bus = ctx.createGain();
      bus.gain.value = 1;
      var out = ctx.createGain();
      out.gain.value = 1;
      out.connect(ctx.destination);
      var mon = ctx.createGain();
      mon.gain.value = K.monOn ? 0.72 : 0;
      mon.connect(ctx.destination);
      K.actx = ctx; K.bus = bus; K.out = out; K.mon = mon;
      if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e1) {} }
      return ctx;
    } catch (e2) { return null; }
  }

  /* ── v760 — 마이크 음량 · 스피커 모니터링(기본 꺼짐) ─────────────────── */
  function micGainNow() {
    var p = Math.max(20, Math.min(200, K.micVol || MIC_VOL_DEFAULT));
    return MIC_GAIN_DEFAULT * (p / 100);
  }
  function paintMicVol() {
    var lb = $('rkk-mic-vol-n');
    if (lb) lb.textContent = (K.micVol || MIC_VOL_DEFAULT) + '%';
    var rg = $('rkk-mic-vol');
    if (rg && String(rg.value) !== String(K.micVol)) { try { rg.value = String(K.micVol); } catch (e0) {} }
  }
  function setMicVol(v) {
    var n = parseInt(v, 10);
    if (!isFinite(n)) n = MIC_VOL_DEFAULT;
    K.micVol = Math.max(20, Math.min(200, n));
    try { localStorage.setItem(MIC_VOL_KEY, String(K.micVol)); } catch (e0) {}
    if (K.micGain) { try { K.micGain.gain.value = micGainNow(); } catch (e1) {} }
    paintMicVol();
    if (K.on) setBubble('마이크 음량 ' + K.micVol + '% — 목소리가 ' + (K.micVol >= 130 ? '아주 크게' : (K.micVol >= 80 ? '크게' : '작게')) + ' 담겨요.');
    return K.micVol;
  }
  function paintMon() {
    var b = $('rkk-mon');
    if (b) {
      b.classList.toggle('on', !!K.monOn);
      b.setAttribute('aria-pressed', K.monOn ? 'true' : 'false');
      b.setAttribute('aria-label', K.monOn ? '스피커 모니터링 끄기 — 내 목소리가 스피커로 들립니다' : '스피커 모니터링 켜기 — 이어폰·블루투스에서만 권장');
      var tx = $('rkk-mon-tx');
      if (tx) tx.textContent = K.monOn ? '모니터링 ON' : '모니터링 꺼짐';
    }
    paintMonHint();
  }
  /* v816d — 마이크를 켰는데 «모니터링 꺼짐»이면 안내 칩 표시: 내 목소리를 들으려면 [모니터링 켜기] (스피커 사용 시 음량 80% 권장) */
  function paintMonHint() {
    var h = $('rkk-mon-hint');
    if (!h) return;
    var show = !!(K.on && K.mic && !K.monOn);
    if (h.hidden === show) h.hidden = !show;
    try { window.__rkKaraMonHint = { show: show, mic: !!K.mic, monOn: !!K.monOn, micVol: K.micVol, at: Date.now() }; } catch (e0) {}
  }
  function hintMonOn() {
    var did = false;
    if (!K.monOn) { toggleMon(); did = true; }
    if (K.micVol > MIC_VOL_SAFE) { setMicVol(MIC_VOL_SAFE); did = true; }
    if (did && K.on) setBubble('모니터링을 켰어요 — 스피커 사용 시 음량 80%를 권장해요. 이어폰·차량 블루투스가 더 안전해요.');
    return true;
  }
  function applyMon() {
    var on = !!K.monOn;
    if (K.mon) { try { K.mon.gain.value = on ? 0.9 : 0; } catch (e0) {} }
    paintMon();
    return on;
  }
  function toggleMon() {
    K.monOn = !K.monOn;
    try { localStorage.setItem(MON_KEY, K.monOn ? '1' : '0'); } catch (e0) {}
    applyMon(true);
    if (K.on) {
      setBubble(K.monOn
        ? '모니터링 켜짐 — 이어폰·차량 블루투스에서만 권장해요. 스피커에서는 음량 80% 이하로 낮춰 주세요.'
        : '모니터링 꺼짐 — 내 목소리는 녹음에만 담기고 스피커로는 나오지 않아요. 들으려면 [모니터링 켜기]를 누르세요.');
    }
    return K.monOn;
  }

  /* ── 노래 녹음 (MediaRecorder · MediaStreamAudioDestinationNode) ───────
     에코·리버브가 적용된 출력 버스를 그대로 받아 녹음한다.
     · 유튜브 반주일 때: 마이크 + 에코(+리버브) 목소리
     · 자체곡 반주일 때: 같은 버스에 섞인 반주 + 마이크 목소리 */
  function recFmt(secs) {
    var s = Math.max(0, Math.floor(secs || 0));
    var m = Math.floor(s / 60); s = s % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function pickMime() {
    try {
      var MR = window.MediaRecorder;
      if (!MR) return '';
      var list = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
      for (var i = 0; i < list.length; i++) { try { if (MR.isTypeSupported && MR.isTypeSupported(list[i])) return list[i]; } catch (e0) {} }
    } catch (e1) {}
    return '';
  }
  function recPaint() {
    var b = $('rkk-rec-btn');
    if (b) {
      b.classList.toggle('on', !!K.rec.on);
      b.setAttribute('aria-pressed', K.rec.on ? 'true' : 'false');
      b.setAttribute('aria-label', K.rec.on ? '녹음 끝' : (K.rec.url ? '다시 녹음 시작' : '노래 녹음 시작'));
      var tx = $('rkk-rec-tx'); if (tx) tx.textContent = K.rec.on ? '녹음 끝' : '녹음';
      var ic = $('rkk-rec-ic'); if (ic) ic.innerHTML = K.rec.on ? SVG_STOP : SVG_REC;
    }
    var st = $('rkk-rec-st'); if (st) st.hidden = !K.rec.on;
    var has = !!K.rec.url;
    var ad = $('rkk-rec-audio'); if (ad) ad.hidden = !has;
    var sv = $('rkk-rec-save'); if (sv) sv.hidden = !has;
    var hn = $('rkk-rec-hint'); if (hn) hn.hidden = !!K.rec.on || has;
    var tm = $('rkk-rec-time'); if (tm && K.rec.on) tm.textContent = recFmt(K.rec.secs);
  }
  function recStart() {
    if (K.rec.on) return true;
    if (typeof window.MediaRecorder !== 'function') {
      setBubble('이 브라우저는 녹음을 지원하지 않아요 — 반주와 가사는 그대로 즐길 수 있어요.');
      toast('이 브라우저는 녹음을 지원하지 않아요.');
      return false;
    }
    var ctx = ensureActx();
    if (!ctx || !K.bus) { setBubble('녹음을 시작하지 못했어요 — 잠시 뒤 다시 눌러 주세요.'); return false; }
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e0) {} }
    if (!K.recDest) {
      try { K.recDest = ctx.createMediaStreamDestination(); K.bus.connect(K.recDest); } catch (e1) { K.recDest = null; }
    }
    if (!K.recDest) { setBubble('녹음을 시작하지 못했어요 — 잠시 뒤 다시 눌러 주세요.'); return false; }
    /* 마이크가 꺼져 있으면 함께 켜 준다 — 권한이 없어도 들리는 소리(자체곡 반주)는 녹음된다 */
    if (!K.mic && !K.micBusy && !K.micErr) { try { micStart(); } catch (e2) {} }
    if (K.rec.url) { try { URL.revokeObjectURL(K.rec.url); } catch (e3) {} K.rec.url = ''; }
    K.rec.chunks = []; K.rec.blob = null; K.rec.size = 0;
    var mime = pickMime();
    var mr = null;
    try { mr = mime ? new MediaRecorder(K.recDest.stream, { mimeType: mime }) : new MediaRecorder(K.recDest.stream); }
    catch (e4) { try { mr = new MediaRecorder(K.recDest.stream); } catch (e5) { mr = null; } }
    if (!mr) { setBubble('녹음을 시작하지 못했어요 — 잠시 뒤 다시 눌러 주세요.'); return false; }
    K.rec.mr = mr;
    K.rec.mime = mime || 'audio/webm';
    mr.ondataavailable = function (ev) { try { if (ev && ev.data && ev.data.size) K.rec.chunks.push(ev.data); } catch (e6) {} };
    mr.onerror = function () { setBubble('녹음 중 문제가 생겼어요 — 다시 시도해 주세요.'); };
    mr.onstop = onRecStop;
    try { mr.start(250); } catch (e7) {
      try { mr.start(); } catch (e8) { K.rec.mr = null; setBubble('녹음을 시작하지 못했어요 — 잠시 뒤 다시 눌러 주세요.'); return false; }
    }
    K.rec.on = true;
    K.rec.t0 = Date.now();
    K.rec.secs = 0;
    if (K.rec.timer) { try { clearInterval(K.rec.timer); } catch (e9) {} }
    K.rec.timer = setInterval(function () {
      if (!K.rec.on) return;
      K.rec.secs = Math.round((Date.now() - K.rec.t0) / 1000);
      var tmEl = $('rkk-rec-time'); if (tmEl) tmEl.textContent = recFmt(K.rec.secs);
    }, 300);
    recPaint();
    setBubble('녹음 시작! 잘 부르고 계세요 — [녹음 끝]을 누르면 바로 다시 들을 수 있어요.');
    try { if (window.__rkStat) window.__rkStat('karaoke_rec', 'start'); } catch (e10) {}
    return true;
  }
  function recStop(quiet) {
    if (!K.rec.on) return false;
    K.rec.on = false;
    if (K.rec.timer) { try { clearInterval(K.rec.timer); } catch (e0) {} K.rec.timer = 0; }
    K.rec.secs = Math.max(K.rec.secs, Math.round((Date.now() - K.rec.t0) / 1000));
    try { if (K.rec.mr && K.rec.mr.state !== 'inactive') K.rec.mr.stop(); } catch (e1) {}
    recPaint();
    if (!quiet) setBubble('녹음을 마쳤어요 — [다시 듣기]로 들어 보고 [저장]으로 간직하세요.');
    try { if (window.__rkStat) window.__rkStat('karaoke_rec', 'stop'); } catch (e2) {}
    return true;
  }
  function onRecStop() {
    var blob = null;
    try { blob = new Blob(K.rec.chunks || [], { type: (K.rec.mr && K.rec.mr.mimeType) || K.rec.mime || 'audio/webm' }); } catch (e0) { blob = null; }
    K.rec.blob = blob;
    K.rec.size = blob ? blob.size : 0;
    if (blob && blob.size > 0) {
      try {
        if (K.rec.url) { try { URL.revokeObjectURL(K.rec.url); } catch (e1) {} }
        K.rec.url = URL.createObjectURL(blob);
      } catch (e2) { K.rec.url = ''; }
    }
    var au = $('rkk-rec-audio');
    if (au && K.rec.url) { try { au.src = K.rec.url; au.load(); } catch (e3) {} }
    var sv = $('rkk-rec-save');
    if (sv && K.rec.url) {
      var ext = 'webm';
      try { var mt = String(blob.type || ''); if (/mp4/.test(mt)) ext = 'm4a'; else if (/ogg/.test(mt)) ext = 'ogg'; } catch (e4) {}
      var d = new Date();
      var p2 = function (n) { return (n < 10 ? '0' : '') + n; };
      sv.setAttribute('download', '렉카연대-노래방-' + d.getFullYear() + p2(d.getMonth() + 1) + p2(d.getDate()) + '-' + p2(d.getHours()) + p2(d.getMinutes()) + '.' + ext);
      sv.setAttribute('href', K.rec.url);
    }
    K.rec.mr = null;
    recPaint();
    if (!blob || !blob.size) setBubble('녹음된 소리가 비어 있어요 — 마이크를 켜고 다시 녹음해 보세요.');
    else setBubble('녹음 완료! [다시 듣기]로 들어 보고 [저장]으로 간직하세요.');
  }
  function recToggle() {
    if (K.rec.on) return recStop();
    return recStart();
  }

  /* ── 점수 ───────────────────────────────────────────────────────────── */
  function computeScore() {
    var base = 94 + Math.floor(Math.random() * 5);       /* 94~98 */
    var bonus = 0;
    if (K.mic) {
      if (K.singFrames >= 8) bonus = 1 + Math.floor(Math.random() * 2);  /* 노래 부른 소리 감지 → 1~2 */
      else bonus = Math.floor(Math.random() * 2);                         /* 0~1 */
    }
    var n = base + bonus;
    if (n > 100) n = 100;
    if (n < 94) n = 94;
    return n;
  }
  function sfxCtx() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!K.sfx) { try { K.sfx = new AC(); } catch (e0) { return null; } }
    if (K.sfx.state === 'suspended') { try { K.sfx.resume(); } catch (e1) {} }
    return K.sfx;
  }
  /* 팡파레 + 박수 — 짧은 합성음(오디오 파일 없음) */
  function playFanfare() {
    var ac = sfxCtx();
    if (!ac) return;
    try {
      var t0 = ac.currentTime + 0.02;
      var seq = [[523.25, 0.00], [659.25, 0.13], [783.99, 0.26], [1046.5, 0.39], [1046.5, 0.62], [1318.5, 0.62]];
      for (var i = 0; i < seq.length; i++) {
        var f = seq[i][0], at = t0 + seq[i][1];
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = (i >= 4) ? 'triangle' : 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.15, at + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.5);
        o.connect(g); g.connect(ac.destination);
        o.start(at); o.stop(at + 0.55);
      }
      /* 박수 — 노이즈를 띠통과 필터로 */
      var sec = 1.8, rate = ac.sampleRate || 44100, len = Math.floor(rate * sec);
      var buf = ac.createBuffer(1, len, rate), d = buf.getChannelData(0);
      for (var k = 0; k < len; k++) {
        var t = k / len;
        var burst = Math.pow(Math.abs(Math.sin(k * 0.085)), 6);
        d[k] = (Math.random() * 2 - 1) * burst * (1 - t) * 0.55;
      }
      var ns = ac.createBufferSource(); ns.buffer = buf;
      var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1400; bp.Q.value = 0.8;
      var ng = ac.createGain(); ng.gain.value = 0.5;
      ns.connect(bp); bp.connect(ng); ng.connect(ac.destination);
      try { ns.start(t0 + 0.5); } catch (eS) {}
    } catch (e0) {}
  }
  /* ── 분위기 효과음 4종 — Web Audio 합성 (오디오 파일 없음) ──────────── */
  function fxNoise(ac, sec) {
    var rate = ac.sampleRate || 44100;
    var len = Math.max(1, Math.floor(rate * sec));
    var buf = ac.createBuffer(1, len, rate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  /* 박수 — 짝짝짝! 노이즈 띠통과 필터 짧은 박수 5번 */
  function fxClapAt(ac, t0) {
    var buf = fxNoise(ac, 1.2);
    for (var n = 0; n < 5; n++) {
      var at = t0 + n * 0.16 + (n === 4 ? 0.04 : 0);
      var src = ac.createBufferSource(); src.buffer = buf;
      var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1300 + (n % 2) * 500; bp.Q.value = 0.9;
      var g = ac.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(n === 4 ? 0.2 : 0.16, at + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, at + (n === 4 ? 0.3 : 0.12));
      src.connect(bp); bp.connect(g); g.connect(ac.destination);
      try { src.start(at, (n * 0.13) % 0.4, 0.45); } catch (e0) {}
    }
  }
  /* 탬버린 — 짤랑짤랑! 높은 대역 노이즈 4번 */
  function fxTambAt(ac, t0) {
    var buf = fxNoise(ac, 1.0);
    var offs = [0.0, 0.13, 0.26, 0.42], durs = [0.13, 0.13, 0.13, 0.42];
    for (var n = 0; n < offs.length; n++) {
      var at = t0 + offs[n];
      var src = ac.createBufferSource(); src.buffer = buf;
      var hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5200;
      var g = ac.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(n === 3 ? 0.17 : 0.13, at + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, at + durs[n]);
      src.connect(hp); hp.connect(g); g.connect(ac.destination);
      try { src.start(at, (n * 0.11) % 0.4, 0.5); } catch (e1) {}
    }
  }
  /* 얼씨구! — 톱니파 3음절(얼-씨-구) 입모양 필터로 가볍게 */
  function fxEolAt(ac, t0) {
    var syl = [
      { at: 0.00, f0: 300, f1: 380, dur: 0.16 },
      { at: 0.17, f0: 400, f1: 500, dur: 0.16 },
      { at: 0.35, f0: 520, f1: 760, dur: 0.34 }
    ];
    for (var i = 0; i < syl.length; i++) {
      var s = syl[i], at = t0 + s.at;
      var o = ac.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(s.f0, at);
      o.frequency.linearRampToValueAtTime(s.f1, at + s.dur * 0.8);
      var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = i === 2 ? 1100 : 800; bp.Q.value = 1.6;
      var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600;
      var g = ac.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(0.16, at + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, at + s.dur);
      o.connect(bp); bp.connect(lp); lp.connect(g); g.connect(ac.destination);
      try { o.start(at); o.stop(at + s.dur + 0.03); } catch (e0) {}
    }
  }
  /* 렉카 에어혼 — 낮게 물린 톱니파 두 겹으로 빠-빠-빠아아 */
  function fxHornAt(ac, t0) {
    var blasts = [[0.00, 0.17], [0.215, 0.17], [0.43, 0.55]];
    for (var b = 0; b < blasts.length; b++) {
      var at = t0 + blasts[b][0], dur = blasts[b][1];
      for (var oi = 0; oi < 2; oi++) {
        var o = ac.createOscillator(); o.type = 'sawtooth';
        var base = oi ? 277.2 : 220;
        o.frequency.setValueAtTime(base * 0.88, at);
        o.frequency.linearRampToValueAtTime(base, at + 0.04);
        var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800;
        var g = ac.createGain();
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.15, at + 0.025);
        g.gain.setValueAtTime(0.15, Math.max(at + 0.026, at + dur - 0.05));
        g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
        o.connect(lp); lp.connect(g); g.connect(ac.destination);
        try { o.start(at); o.stop(at + dur + 0.02); } catch (e0) {}
      }
    }
  }
  function playFx(kind) {
    /* v768 — 에어혼 등 효과음은 «레키 노래방 창이 열려 있고 노래방 모드일 때만» —
       평소 화면·메신저·대화방에서 뜻하지 않게 울리지 않게 */
    var ry = $('rkyo');
    if (!K.on || !ry || ry.hidden) return false;
    var ac = sfxCtx();
    if (!ac) { toast('이 브라우저는 효과음을 낼 수 없어요.'); return false; }
    var t0 = ac.currentTime + 0.01;
    try {
      if (kind === 'clap') fxClapAt(ac, t0);
      else if (kind === 'tamb') fxTambAt(ac, t0);
      else if (kind === 'eol') fxEolAt(ac, t0);
      else if (kind === 'horn') fxHornAt(ac, t0);
      else return false;
    } catch (e0) { return false; }
    try {
      var btn = document.querySelector('#rkk-fx [data-fx="' + kind + '"]');
      if (btn) { btn.classList.add('hit'); setTimeout(function () { try { btn.classList.remove('hit'); } catch (e1) {} }, 260); }
    } catch (e2) {}
    try { if (kind === 'clap' || kind === 'tamb' || kind === 'eol' || kind === 'horn') famCheer(kind); } catch (eFx795) {}
    try { if (window.__rkStat) window.__rkStat('karaoke_fx', kind); } catch (e3) {}
    return true;
  }

  function hideScore() {
    var ov = $('rkk-score');
    if (ov) ov.hidden = true;
    K.scoreShown = false;
  }
  function showScore(manual) {
    if (!K.built) build();
    var ov = $('rkk-score');
    if (!ov) return false;
    if (!K.scored) {
      K.lastScore = computeScore();
      K.scored = true;
      playFanfare();
    } else if (!manual && K.scoreShown) {
      return false;
    }
    var n = K.lastScore;
    var elN = $('rkk-score-n'); if (elN) elN.textContent = String(n);
    var elG = $('rkk-score-g'); if (elG) elG.textContent = gradeOf(n);
    var line = PRAISE[n] || PRAISE[94];
    var elS = $('rkk-score-say');
    if (elS) elS.textContent = line + (K.mic ? '' : '\n마이크를 켜고 부르면 점수에 목소리가 반영돼요!');
    ov.hidden = false;
    K.scoreShown = true;
    setBubble(line);
    try { famCheer('score'); } catch (eSc795) {}
    try { if (window.__rkStat) window.__rkStat('karaoke_score', String(n)); } catch (e0) {}
    return true;
  }
  function replay() {
    hideScore();
    K.scored = false; K.micFrames = 0; K.singFrames = 0;
    var s = K.own[K.ownIx];
    var au = $('rkk-own-audio');
    if (s && au && au.getAttribute('src')) {
      try { au.currentTime = 0; au.play(); } catch (e0) {}
      return;
    }
    try {
      var yt = window.rkYt622;
      if (yt && yt.S && typeof yt.playAt === 'function') { yt.playAt(yt.S.ix); return; }
    } catch (e1) {}
    try { var pb = $('rkyo-play'); if (pb) pb.click(); } catch (e2) {}
  }

  /* ── 자체곡 슬롯 ────────────────────────────────────────────────────────
     구조: { id, title, artist, audio: 'assets/karaoke/xxx.mp3', lyrics }
     · lyrics — "첫째 줄\n둘째 줄" 문자열 또는 [{ t: 0, text: '첫째 줄' }, ...] 시간표 배열
     · audio 를 비우면 가사만 보여 준다.
     · 예) window.RKKARAOKE.addOwnSong({
             id: 'rekka-cheer', title: '렉카연대 응원가', artist: '레키',
             audio: 'assets/karaoke/rekka-cheer.mp3',
             lyrics: '렉카연대 레키와 함께\n미래를 보다, 미래를 산다!\n…'
           });
     미리 여러 곡을 한 번에: window.RKKARAOKE.loadOwn([ {...}, {...} ])           */
  function addOwnSong(song) {
    if (!song || !song.title) return false;
    var rows = normLyrics(song.lyrics);
    K.own.push({
      id: song.id ? String(song.id) : ('own-' + (K.own.length + 1)),
      title: String(song.title),
      artist: song.artist ? String(song.artist) : '',
      audio: song.audio ? String(song.audio) : '',
      lyrics: rows
    });
    renderOwn();
    return true;
  }
  function loadOwn(list) {
    if (!Array.isArray(list)) return 0;
    for (var i = 0; i < list.length; i++) addOwnSong(list[i]);
    return K.own.length;
  }
  function normLyrics(lyr) {
    var out = [], i;
    if (!lyr) return out;
    if (typeof lyr === 'string') {
      var lines = lyr.split(/\r?\n/);
      for (i = 0; i < lines.length; i++) out.push({ t: null, text: lines[i] });
      return out;
    }
    if (Array.isArray(lyr)) {
      for (i = 0; i < lyr.length; i++) {
        var it = lyr[i];
        if (it == null) continue;
        if (typeof it === 'string') out.push({ t: null, text: it });
        else if (typeof it === 'object') {
          var tt = (it.t != null) ? Number(it.t) : (it.time != null ? Number(it.time) : null);
          out.push({ t: (tt != null && isFinite(tt)) ? tt : null, text: String(it.text != null ? it.text : (it.line != null ? it.line : '')) });
        }
      }
    }
    return out;
  }
  function renderOwn() {
    var box = $('rkk-own');
    if (!box) return;
    if (!K.own.length) { box.hidden = true; box.innerHTML = ''; return; }
    var h = '<span class="rkk-own-hd">자체곡</span>';
    for (var i = 0; i < K.own.length; i++) {
      var s = K.own[i];
      h += '<button type="button" class="rkk-own-chip' + (i === K.ownIx ? ' on' : '') + '" data-own-ix="' + i + '" aria-pressed="' + (i === K.ownIx ? 'true' : 'false') + '">'
        + esc((s.artist ? s.artist + ' · ' : '') + s.title) + '</button>';
    }
    box.innerHTML = h;
    box.hidden = false;
  }
  function paintLyrics(song, curT) {
    var box = $('rkk-lyr');
    if (!box) return;
    var rows = (song && song.lyrics) ? song.lyrics : [];
    if (!rows.length) { box.hidden = true; box.innerHTML = ''; return; }
    var hasT = false, on = -1, i;
    for (i = 0; i < rows.length; i++) {
      if (rows[i].t != null) { hasT = true; if (curT >= rows[i].t) on = i; }
    }
    var h = '';
    for (i = 0; i < rows.length; i++) {
      h += '<div class="rkk-lt' + (hasT && i === on ? ' on' : '') + '">' + esc(rows[i].text) + '</div>';
    }
    box.innerHTML = h;
    box.hidden = false;
    if (hasT && on >= 0) {
      try { var el = box.querySelectorAll('.rkk-lt')[on]; if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); } catch (e0) {}
    }
  }
  function stopOwn() {
    var au = $('rkk-own-audio');
    if (au) { try { au.pause(); } catch (e0) {} }
    K.ownIx = -1;
    var box = $('rkk-lyr');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    renderOwn();
  }
  function playOwn(ix) {
    var s = K.own[ix];
    if (!s) return false;
    /* 유튜브 반주가 나오고 있으면 잠시 멈춘다(소리는 하나만) */
    try {
      if (window.rkYt622 && window.rkYt622.S && window.rkYt622.S.playing) {
        var pb = $('rkyo-play');
        if (pb) pb.click();
      }
    } catch (e0) {}
    hideScore();
    K.scored = false; K.micFrames = 0; K.singFrames = 0;
    K.ownIx = ix; K.song = s.title;
    renderOwn();
    paintLyrics(s, 0);
    var au = $('rkk-own-audio');
    if (!au) return false;
    if (!s.audio) {
      try { au.pause(); au.removeAttribute('src'); } catch (e1) {}
      setBubble('가사만 준비된 자체곡 "' + s.title + '" 이에요 — 오디오를 얹으면 바로 반주가 흘러요.');
      return true;
    }
    /* 자체곡 반주도 같은 소리 버스로 — 녹음할 때 목소리(에코)와 함께 섞여 담긴다 */
    try {
      var octx = ensureActx();
      if (octx && K.bus) {
        if (!K.ownNode) { try { K.ownNode = octx.createMediaElementSource(au); } catch (eN) { K.ownNode = null; } }
        if (K.ownNode) {
          /* v760 — 자체곡 반주는 «항상 들리는» out 으로, 녹음에도 담기게 bus 로 */
          try { K.ownNode.connect(K.bus); } catch (eC) {}
          if (K.out) { try { K.ownNode.connect(K.out); } catch (eC2) {} }
        }
        if (octx.state === 'suspended') { try { octx.resume(); } catch (eR) {} }
      }
    } catch (eO) {}
    try {
      au.setAttribute('src', s.audio);
      au.load();
      var p = au.play();
      if (p && p['catch']) p['catch'](function () { setBubble('자체곡 오디오를 재생하지 못했어요 — 파일 주소를 확인해 주세요.'); });
    } catch (e2) {
      setBubble('자체곡 오디오를 재생하지 못했어요 — 파일 주소를 확인해 주세요.');
    }
    setBubble('자체곡 "' + s.title + '" 시작합니다!');
    return true;
  }

  /* ── 상태 그리기 ─────────────────────────────────────────────────────── */
  function paintAll() {
    var mb = $('rkk-mic');
    if (mb) {
      mb.classList.toggle('on', !!K.mic);
      mb.setAttribute('aria-pressed', K.mic ? 'true' : 'false');
      mb.setAttribute('aria-label', K.mic ? '마이크 끄기' : '마이크 켜기');
      var tx = $('rkk-mic-tx');
      if (tx) tx.textContent = K.mic ? '마이크 끄기' : '마이크 켜기';
    }
    applyEcho();
    paintMicVol();
    paintMon();
    recPaint();
  }

  /* ── 유튜브 모니터 메시지 — 곡이 끝나면 점수 자동, 새 곡이 시작되면 초기화 ── */
  function onYtMessage(ev) {
    if (!K.on) return;
    var o = String((ev && ev.origin) || '');
    if (o.indexOf('youtube') < 0) return;
    var frameBox = $('rkyo-frame');
    var f = frameBox ? frameBox.querySelector('iframe') : null;
    if (!f || ev.source !== f.contentWindow) return;
    var d = null;
    try { d = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (e0) { return; }
    if (!d) return;
    if (d.event === 'onStateChange') {
      if (d.info === 1) {
        /* 유튜브가 새로 재생되면 자체곡 소리는 잠시 멈춘다(소리는 하나만) */
        var au = $('rkk-own-audio');
        if (au && !au.paused) { try { au.pause(); } catch (e1) {} K.ownIx = -1; renderOwn(); var lb = $('rkk-lyr'); if (lb) lb.hidden = true; }
      } else if (d.info === 0 && !K.scored) {
        showScore(false);
      }
    }
  }

  /* ── 주기 점검: 막대 만들기 · 마이크 입력 세기 · 곡 바뀜 감지 ──────────── */
  function tick() {
    try { ensureRadioBtn(); } catch (e0) {}
    try { if (window.rkSmartCmd && !window.rkSmartCmd.__rkKaraoke730) hookSmart(); } catch (eSm) {}
    try { if ($('rkyo') && !$('rkk-bar')) build(); } catch (e1) {}
    try { paintStage(); } catch (eSt) {}
    if (K.mic) micSample();
    if (K.on) {
      try {
        var st = (window.rkYtState && window.rkYtState()) || null;
        var now = st && st.now ? String(st.now) : '';
        if (now && now !== K.nowSeen) {
          K.nowSeen = now;
          if (K.ownIx < 0) {
            K.song = now;
            K.scored = false; K.micFrames = 0; K.singFrames = 0;
            hideScore();
            if (K.on) setBubble(CHEERS[K.cheerIdx % CHEERS.length] || CHEERS[0]);
          }
        }
      } catch (e2) {}
      try {
        var ryx = $('rkyo'), lyx = $('rkk-lyr');
        if (ryx) ryx.classList.toggle('rkk-lyr-on', !!(lyx && !lyx.hidden));
      } catch (eLyr795) {}
      try { if (!K.mic && F.raf === 0) famStart(); } catch (eSt795) {}
    }
  }

  /* ── 말로 시키기: "노래방 켜줘" · "OOO 노래방 틀어줘" · "OOO 반주 틀어줘" ── */
  var WAKE = /^(?:레키야|레키|렉키야|렉키|렉카야|레카야|레카|네키야|네키|내키야|내키|내가|래키야|래키|리키야|리키|레끼야|레끼|렉끼|레기|백희야|백희|백기야|백이야|배기야|내거야|내꺼야|내거|내꺼)\s*/;
  var PLACE = /(근처|주변|가까운|가까|내주변|어디|위치|추천|싼|비싼|싸게|비싸|영업|몇시|예약|번호|전화|주소|찾아가|가는길|길찾|어떻게가)/;
  var PLAY = /(틀어|틀|켜|열어|시작|재생|들려|불러|부를|부르|가자|갈래|갈까|모드|준비|해줘|해|들어가|오픈|놀자|한곡|부탁)/;
  var VERB_TAIL = /(?:\s*(?:틀어\s*줘요|틀어\s*줘|틀어\s*주세요|틀어\s*봐|틀어라|틀어|틀|켜\s*줘요|켜\s*줘|켜\s*주세요|켜봐|켜|열어\s*줘|열어\s*주세요|열어|열기|시작해\s*줘|시작해|시작\s*해|시작|재생\s*해\s*줘|재생\s*해|재생|들려\s*줘|들려\s*주세요|들려|불러\s*줘|불러\s*줘요|불러|부를\s*래|부를게|부르자|가자|갈래|갈까|해\s*줘|해\s*주세요|해|주세요|줘|좀|부탁\s*해|부탁|놀자|모드|준비|검색\s*해\s*줘|검색\s*해|검색|찾아\s*줘|찾아|한\s*곡|한곡|들어가|오픈|시작해요))+\s*$/i;

  function extractSong(lowOrig) {
    var t = ' ' + String(lowOrig || '') + ' ';
    t = t.replace(/[.!?,~"'“”‘’()\[\]]/g, ' ');
    /* 노래방·반주·MR 낱말 제거 */
    t = t.replace(/노래방\s*(?:모드|에서|에|로|으로)?/g, ' ');
    t = t.replace(/(?:노래방\s*)?(?:반주|엠알)(?:\s*mr)?/gi, ' ');
    t = t.replace(/(^|[^a-z])mr([^a-z]|$)/gi, ' ');
    /* 꼬리 동사·조각 반복 제거 */
    for (var k = 0; k < 5; k++) {
      var t2 = t.replace(VERB_TAIL, '').replace(/\s+/g, ' ').trim();
      if (t2 === t.trim()) break;
      t = t2;
    }
    t = t.trim();
    /* 앞 조사·머리말 */
    t = t.replace(/^(에서|에|로|으로|의|을|를|은|는|좀|곡|제목)\s*/g, '').trim();
    /* 끝 조사 (를·을·은·는·의·에서 만 — '이/가/로' 는 곡 제목을 망가뜨릴 수 있어 떼지 않는다) */
    t = t.replace(/\s*(을|를|은|는|의|에서)$/g, '').trim();
    /* 남은 것이 일반 낱말뿐이면 곡명 없음 */
    if (/^(모드|노래|곡|반주|엠알|mr|한곡|한\s*곡|노래방|틀어|켜|해|줘|요|좀|가자|준비|시작|틀어줘)$/i.test(t)) t = '';
    return t.slice(0, 60);
  }

  function karaokeVoice(raw) {
    var orig = String(raw == null ? '' : raw).trim();
    if (!orig) return false;
    var low = orig.replace(/[.!?,~"'“”‘’()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
    low = low.replace(WAKE, '').trim();
    if (!low) return false;
    var compact = low.replace(/\s+/g, '').toLowerCase();
    var hasKB = /노래방/.test(compact);
    var hasMR = /(반주|엠알|(^|[^a-z])mr([^a-z]|$))/.test(compact);
    if (!hasKB && !hasMR) return false;
    /* 장소 검색("주변 노래방 찾아줘")은 노래방 모드가 아니다 */
    if (hasKB && PLACE.test(compact) && !/(틀어|틀|켜|재생|들려|불러|부를|부르|반주|mr|모드)/.test(compact)) return false;
    if (hasMR && !hasKB && !PLAY.test(compact)) return false;
    if (hasKB && !PLAY.test(compact) && !/^노래방/.test(compact) && !/노래방$/.test(compact)) return false;

    var song = extractSong(low);
    if (song) {
      openKaraoke({ q: song });
      voiceReply('레키 노래방 — "' + song + '" 반주 틀어 드릴게요. 마이크를 켜면 에코도 넣어 드려요.');
      return true;
    }
    openKaraoke({});
    voiceReply('레키 노래방 열었어요. 인기 칩을 누르거나 곡명을 말해 주세요.');
    return true;
  }

  /* rkSmartCmd 사슬 맨 앞에 끼운다 — 다른 모듈(rk-laser·rk-map·rk-room)이 위로 다시 감싸지 못하게
     그들의 '감싼 표시'를 이어받는다(사슬은 닫힌 함수 f 로 그대로 이어진다) */
  function hookSmart() {
    var f = window.rkSmartCmd;
    if (typeof f !== 'function' || f.__rkKaraoke730) return false;
    var w = function (raw) {
      try { if (karaokeVoice(raw)) return true; } catch (e0) {}
      return f.apply(this, arguments);
    };
    w.__rkKaraoke730 = 1;
    w.__rkl675 = 1; w.__rkMap710 = 1; w.__rkRoom678 = 1;
    window.rkSmartCmd = w;
    return true;
  }

  /* ── 바깥에 내주는 손잡이 ────────────────────────────────────────────── */
  window.rkKaraokeOpen = function (o) { return openKaraoke(o || {}); };
  window.rkKaraokeClose = function () { return closeKaraoke(); };
  window.rkKaraokeToggle = function () { return toggle(); };
  /* v813b — 검색 → 뒤로가기로 노래방 무대 복귀할 때 선택 칩·검색어 하이라이트 정리 */
  window.__rkKaraChipClear = function () {
    K.chipQ = ''; K.song = '';
    try { paintQuick(); } catch (e0) {}
    try { var inp = $('rkk-song-q'); if (inp) inp.value = ''; } catch (e1) {}
    return true;
  };
  window.rkKaraokeState = function () {
    return {
      on: !!K.on, mic: !!K.mic, micBusy: !!K.micBusy, micErr: K.micErr || '',
      echo: K.echo, echoPct: echoPctOf(K.echo), echoName: ECHO_NAMES[K.echo] || '',
      song: K.song, now: K.nowSeen, scored: !!K.scored, score: K.lastScore, scoreShown: !!K.scoreShown,
      own: K.own.length, ownIx: K.ownIx, micFrames: K.micFrames, singFrames: K.singFrames, energy: Math.round(K.energy * 1000) / 1000,
      recOn: !!K.rec.on, recSecs: K.rec.secs || 0, recSize: K.rec.size || 0, recUrl: K.rec.url || '', recMime: K.rec.mime || '',
      recHas: !!K.rec.url, ownRouted: !!K.ownNode, actxState: K.actx ? K.actx.state : '',
      chipQ: K.chipQ, srOn: !!K.srOn,
      level: Math.round(micLevel() * 100) / 100, mrVol: K.mrVol, micGain: K.micGain ? K.micGain.gain.value : 0,
      micVol: K.micVol, monOn: !!K.monOn, monGain: K.mon ? K.mon.gain.value : -1,
      wet: K.wet ? K.wet.gain.value : -1, dry: K.dryG ? K.dryG.gain.value : -1, echoMix: (ECHO_CFG[K.echo] || ECHO_CFG[0]).mix,
      fb: K.fb ? K.fb.gain.value : -1, rev: K.rev ? K.rev.gain.value : -1,
      echoDelay: K.delay ? K.delay.delayTime.value : -1,
      comp: !!K.comp, compThreshold: K.comp ? K.comp.threshold.value : 0,
      postGain: K.post ? K.post.gain.value : 0, limiter: !!K.lim,
      fam: { amp: Math.round(F.amp * 100) / 100, lvl: Math.round(F.lvl * 100) / 100, bpm: Math.round(F.bpm), hi: Math.round(F.hi * 100) / 100, hiRatio: Math.round(F.hiRatio * 100) / 100, playing: !!F.playing, cheeers: F.cheeers, raf: !!F.raf },
      built: !!K.built
    };
  };
  window.rkkFam795 = {
    cheer: famCheer,
    start: famStart,
    stop: famStop,
    state: function () { return { amp: F.amp, lvl: F.lvl, bpm: F.bpm, hi: F.hi, hiRatio: F.hiRatio, zcr: F.zcr || 0, rms: F.rms || 0, playing: F.playing, cheeers: F.cheeers, raf: !!F.raf, seq: F.seq, beatN: F.beatN }; }
  };
  window.RKKARAOKE = {
    version: 'v730',
    open: openKaraoke,
    close: closeKaraoke,
    toggle: toggle,
    state: window.rkKaraokeState,
    addOwnSong: addOwnSong,
    loadOwn: loadOwn,
    ownSongs: K.own,
    searchSong: function (title) { return openKaraoke({ q: title }); },
    setEcho: setEcho,
    setEchoPct: setEchoPct,
    echoPcts: ECHO_PCT.slice(),
    echoDefault: ECHO_DEFAULT,
    setMicVol: setMicVol,
    toggleMon: toggleMon,
    micOn: micStart,
    micOff: micStop,
    micToggle: micToggle,
    recStart: recStart,
    recStop: recStop,
    recToggle: recToggle,
    showScore: function () { return showScore(true); },
    hideScore: hideScore,
    score: function () { return { value: computeScore(), mic: !!K.mic, singFrames: K.singFrames }; },
    mrQuery: mrQuery,
    say: karaokeVoice,
    chips: QUICK,
    chipPick: chipPick,
    songSearch: songSearch,
    songVoice: songVoice,
    fx: FX,
    playFx: playFx
  };

  /* ── 부팅: rkSmartCmd 사슬 걸기 · 주기 점검 시작 ──────────────────────── */
  try {
    if (!hookSmart()) {
      var tries = 0;
      var hT = setInterval(function () { tries++; if (hookSmart() || tries > 40) { try { clearInterval(hT); } catch (e) {} } }, 250);
    }
    var hT2 = setInterval(function () { if (window.rkSmartCmd && window.rkSmartCmd.__rkKaraoke730) { try { clearInterval(hT2); } catch (e2) {} } }, 1000);
  } catch (eH) {}
  try {
    if (Array.isArray(window.RK_KARAOKE_OWN_SONGS)) loadOwn(window.RK_KARAOKE_OWN_SONGS);
  } catch (eOwn) {}
  try { window.addEventListener('message', onYtMessage, false); } catch (eM) {}
  try { setInterval(tick, 400); } catch (eT) {}
  try { setInterval(paintLevel, 90); } catch (eLv) {}
  try {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { try { ensureRadioBtn(); } catch (e) {} });
    else ensureRadioBtn();
  } catch (eD) {}
})();
