/* m25209c — index.html L25209 에서 분리 (v621) */
/* v800 — 2~3m 원거리 인식(VAD 문턱 0.5 · 프리롤 350ms) + 첫 응답 1초 목표(말끝 무음 350ms) */
var RK_VAD = { threshold: 0.5, prefix_padding_ms: 350, silence_duration_ms: 350 };
/* v800 — 1단계 받아쓰기 힌트(키워드 목록만 — 문장형 프롬프트는 전사에 새어 나오므로 금지, 구 v538) */
var RK800_STT_PROMPT = '렉카연대 24시 긴급출동, 레키, 렉카, 견인, 구난, 구난동의서, 표준요금계산서, 요금, 견적, 출동, 윈치, 크레인, 하체작업, 프로펠러, 액슬, 적재, 캠프 하차, 할증, 야간, 톤, 트레일러, 윙바디, 냉동탑차, 탱크로리, 특장차, 고속도로, CCTV, 나들목, 매송IC, 봉담, 팔탄, 목감, 시흥, 안산, 네이버, 유튜브, 카메라, 번호판, 차종, 사진 분석, 내 위치, 날씨, 미세먼지, 지도, 길안내, 1599-4984';
var rkRtTrModel = 'gpt-4o-transcribe';
function rkVadJson(create) {
  var tr = { model: rkRtTrModel };
  if (rkRtTrModel !== 'gpt-4o-mini-transcribe') { tr.language = 'ko'; tr.prompt = RK800_STT_PROMPT; }
  return JSON.stringify({ type: 'session.update', session: { type: 'realtime', audio: {
    input: {
      turn_detection: {
        type: 'server_vad',
        threshold: RK_VAD.threshold,
        prefix_padding_ms: RK_VAD.prefix_padding_ms,
        silence_duration_ms: RK_VAD.silence_duration_ms,
        create_response: !!create,
        interrupt_response: true
      },
      transcription: tr
    },
    output: { voice: 'marin' }
  } } });
}
var RK_NOISE_WORDS = {
  '어': 1, '아': 1, '음': 1, '으': 1, '에': 1, '그': 1, '저': 1, '더': 1, '뭐': 1, '허': 1,
  '야': 1, '쩝': 1, '킁': 1, '하': 1, '훗': 1, '흠': 1, '아이고': 1, '어어': 1, '아아': 1,
  '음음': 1, '으으': 1, '그그': 1, '어어어': 1, '아아아': 1, '읍': 1
};
function rkRtNoiseTurn(raw, fixed) {
  var t = String(raw || '').replace(/[\s.,!?~…·"'`()\[\]{}<>-]/g, '');
  if (!t) return true;                                  /* 전사가 비었으면 소음 */
  if (t.length <= 1) return !/^[네예응옳맞좋켜꺼해]$/.test(t);   /* v800 — 한 글자: 뜻있는 대답·명령(켜·꺼·해)도 통과 */
  if (RK_NOISE_WORDS[t] === 1) return true;
  if (t.length <= 3 && /^(?:어|아|음|으|그|에|저)+$/.test(t)) return true;   /* 늘어진 신음 */
  var f = String(fixed || '').trim();
  if (f && f.length <= 1) return true;
  return false;
}
function rkRtNoiseCancel(dc) {
  window._rkNoiseDrop = (window._rkNoiseDrop || 0) + 1;
  window._rkNoiseSuppress = Date.now();
  try { setTimeout(function () { window._rkNoiseSuppress = 0; }, 2500); } catch (eNS) {}
  try { dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (e1) {}
  try { dc.send(JSON.stringify({ type: 'output_audio_buffer.clear' })); } catch (e2) {}
  try { dc.send(JSON.stringify({ type: 'input_audio_buffer.clear' })); } catch (e3) {}
  try { rkRtSubClear(); } catch (e4) {}
  try { if (window.rkVsHeard) window.rkVsHeard(''); } catch (e5) {}
  try { rkRtAudioPaint(false); } catch (e6) {}
}
var rkRtPc = null, rkRtStream = null, rkRtAudio = null, rkRtActive = false, rkRtDc = null;
function rkBizSummaryForAi() {
  try {
    var t = '';
    var nm = [];
    if (typeof window.adiMembers === 'function') {
      try {
        var ms = window.adiMembers() || [];
        for (var j = 0; j < ms.length; j++) {
          var mm = ms[j] || {};
          if (!mm.name) continue;
          nm.push(String(mm.name) + (mm.cars ? '(' + String(mm.cars) + ')' : ''));
        }
      } catch (eM) {}
    }
    if (!nm.length) {
      var r = JSON.parse(localStorage.getItem('rk_inv_rates_v1') || 'null');
      var mem = (r && r.members) ? r.members : [];
      for (var i = 0; i < mem.length; i++) {
        var m = mem[i] || {};
        if (!m.name) continue;
        nm.push(String(m.name) + (m.cars ? '(' + String(m.cars) + ')' : ''));
      }
    }
    if (nm.length) t += '라이드·쿠팡 등록 회원 ' + nm.length + '명: ' + nm.slice(0, 24).join(', ') + '. ';
    var a = JSON.parse(localStorage.getItem('rk_inv_entries_v1') || '[]');
    if (a && a.length) {
      t += '이 앱 장부 ' + a.length + '건. 최근: ';
      t += a.slice(0, 3).map(function (e) {
        e = e || {};
        return String(e.plate || '') + ' ' + String(e.date || '') + ' ' + String(e.work || '')
          + (e.total ? (' 청구 ' + Number(e.total).toLocaleString('ko-KR') + '원') : '')
          + (e.payout ? (' 회원지급 ' + Number(e.payout).toLocaleString('ko-KR') + '원') : '');
      }).join(' / ');
    }
    /* v787 — 업체별 계약단가 · 교정 사전 · 생활 규칙도 레키가 알고 답한다 */
    try {
      if (window.rkRate) {
        t += ' [업체별 단가표] ' + window.rkRate.list() + '. ';
        var ac = window.rkRate.active();
        if (ac) {
          if (ac.kind === 'standard') t += '지금 기준 ' + ac.name + ' — 국토교통부 표준요금 그대로. ';
          else {
            var s5 = (ac.sec && ac.sec['5']) || {};
            t += '지금 기준 ' + ac.name + ' — 5구간 기본 ' + (s5.base || 0) + '원·km당 ' + (s5.km || 0)
              + '원, 출동 10km 초과 ' + (ac.emptyKm || 0) + '원·km, 적재 ' + (ac.loadTon || 0) + '원/톤, 할증 상한 '
              + (ac.surMax || 0) + '%(긴출 예외), 공급가 ' + (ac.supplyOff || 0) + '% 공제 후 만 원 반올림. ';
          }
        }
        var ct = window.rkRate.corr() || [], cs = [], rs = [], i2;
        for (i2 = 0; i2 < ct.length; i2++) {
          if (ct[i2].kind === 'custom_rules') { if (rs.length < 6) rs.push('[' + (ct[i2].domain || 'any') + '] ' + ct[i2].from + '→' + ct[i2].to); }
          else if (cs.length < 10) cs.push('"' + ct[i2].from + '"→"' + ct[i2].to + '"');
        }
        if (cs.length) t += '사장님이 바로잡은 말(' + cs.join(', ') + ')은 고쳐서 알아듣기. ';
        if (rs.length) t += '사장님 규칙: ' + rs.join(' / ') + '. ';
        /* v789 — 라이드 ERP 등록 사진 규칙(사장님 지시 2026-12-18): 계기판 4장 전부 필수 */
        t += '[라이드 ERP 등록] 등록 사진은 계기판 4장이 전부 필수입니다 — 출동 시작 0km · 현장 도착 · 경유·견인 · 입고 도착. '
          + '하나라도 빠지면 등록이 막히므로, 사진을 물으면 네 장을 차례로 짚어 안내하세요. ';
      }
    } catch (e787r) {}
    return t.replace(/\s+/g, ' ').trim().slice(0, 1400);
  } catch (e0) { return ''; }
}
var rkRtPrefetch = { tok: '', at: 0, promise: null };
function rkRtFetchSecret() {
  if (rkRtPrefetch.tok && (Date.now() - rkRtPrefetch.at) < 420000) {
    return Promise.resolve({ ok: true, client_secret: rkRtPrefetch.tok });
  }
  if (rkRtPrefetch.promise) return rkRtPrefetch.promise;
  var locNm = (typeof lastPlace !== 'undefined' && lastPlace) ? lastPlace : '';
  var wTxt = '';
  try { var wel = document.getElementById('tv-wx-t'); if (wel) wTxt = wel.textContent || ''; } catch (ew) {}
  rkRtPrefetch.promise = fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/realtime-session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      appMode: (typeof RK_MODE === 'string' ? RK_MODE : 'daily'),   /* v537 — 일상/견인차 모드 지침 */
      locationName: locNm,
      lat: (typeof lastLat !== 'undefined' && lastLat) ? lastLat : '',
      lng: (typeof lastLng !== 'undefined' && lastLng) ? lastLng : '',
      weatherText: wTxt,
      bizText: rkBizSummaryForAi()                                  /* v602e — 회원·계약단가·장부를 레키가 알고 답한다 */
    })
  }).then(function (r) { return r.json(); }).then(function (j) {
    rkRtPrefetch.promise = null;
    if (j && j.ok && j.client_secret) {
      rkRtPrefetch.tok = j.client_secret;
      rkRtPrefetch.at = Date.now();
    }
    return j;
  }).catch(function (err) {
    rkRtPrefetch.promise = null;
    return { ok: false };
  });
  return rkRtPrefetch.promise;
}
try { setTimeout(function () { if (window.RTCPeerConnection) rkRtFetchSecret(); }, 800); } catch (ePf) {}
function rkLoudBoost(el) {
  try {
    if (!el || el._rkBoost) return false;
    /* v565 — 실시간 대화 목소리(#rk-rt-audio)는 이 부스트 그래프에 절대 물리지 않는다.
       한 번 물리면 MediaElementSource 는 되돌릴 수 없고, 안드로이드 크롬에서 AudioContext 가
       잠들면 그 그래프로 들어간 소리가 통째로 무음이 된다(#음성 무음 제보). */
    if (el.id === 'rk-rt-audio' && window._rkRtNoBoost) return false;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    if (!window._rkAC) window._rkAC = new AC();
    var ac = window._rkAC;
    try { if (ac.state !== 'running') ac.resume(); } catch (e0) {}
    /* v845 (#177523) — Android Chrome 에서 AudioContext 가 suspended 인 상태로 <audio> 를 createMediaElementSource
       에 연결하면 소리가 통째로 무음 재생된다. running 일 때만 그래프에 연결하고, 그 외에는 기본 <audio> 직접 재생.
       (아직 잠들어 있으면 실시간 목소리·TTS 모두 그래프에 넣지 않고 요소 그대로 재생한다) */
    if (ac.state !== 'running') return false;
    if (el.id === 'rk-rt-audio' && ac.state !== 'running') return false;
    var src = ac.createMediaElementSource(el);
    /* v578 — 안드로이드 크롬에서 실시간 목소리가 수화기 쪽에서 새어 나오는 것처럼 작게 들리던 문제:
       100% 이득을 2.0 → 2.8배로 올리고, 말소리가 또렷하게 들리도록 2.8kHz 를 살짝 살린 뒤(존재감)
       컴프레서로 클리핑만 막는다. 순서: src → 프레즌스 → 이득 → 컴프레서 → 스피커 */
    var pres = null, hp = null, mud = null;
    try {
      /* v794 — 폰 스피커폰 출력 튜닝: 저음 웅웅거림(90Hz 이하)과 중저역 먹먹함(420Hz)을 걷어내고
         말소리 존재감(3kHz)을 살려 작은 스피커에서도 또렷하게 들리게 한다 */
      hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90; hp.Q.value = 0.7;
      mud = ac.createBiquadFilter(); mud.type = 'peaking'; mud.frequency.value = 420; mud.Q.value = 0.9; mud.gain.value = -2.2;
      pres = ac.createBiquadFilter();
      pres.type = 'highshelf';
      pres.frequency.value = 3000;
      pres.gain.value = 3.4;
    } catch (ePre) { pres = null; }
    var gain = ac.createGain();
    gain.gain.value = rkVolGain(rkGetVoiceVol()); /* 100% = 약 +10dB, 0% = 무음 */
    var comp = ac.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 3.2;
    comp.attack.value = 0.004; comp.release.value = 0.2;
    if (hp && mud && pres) { src.connect(hp); hp.connect(mud); mud.connect(pres); pres.connect(gain); }
    else if (pres) { src.connect(pres); pres.connect(gain); } else { src.connect(gain); }
    gain.connect(comp); comp.connect(ac.destination);
    el._rkBoost = gain;
    /* v557 — 같은 소리를 이퀄라이저가 함께 읽도록 분석 노드를 붙여 둔다
       (MediaElementSource 는 한 번만 만들 수 있어 이 노드가 없으면 AI 말할 때 막대가 죽었다) */
    try {
      var an = ac.createAnalyser();
      an.fftSize = 512; an.smoothingTimeConstant = 0.75;
      src.connect(an);
      el.__rkAn = an;
    } catch (eAn) {}
    return true;
  } catch (e1) { return false; }
}
try { window.rkLoudBoost = rkLoudBoost; } catch (eLB) {}
function rkVolGain(v) {
  v = Number(v);
  if (!isFinite(v) || v <= 0) return 0;
  if (v > 1) v = 1;
  return Math.pow(v, 1.6) * 3.15;   /* v794 — 스피커폰 출력 이득 2.8 → 3.15배 */
}
function rkVolApplyNow() {
  try {
    var v = rkGetVoiceVol();
    var els = [window._rkTtsAudio, document.getElementById('rk-rt-audio')];
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el) continue;
      try { el.volume = 1; } catch (e0) {}
      if (el._rkBoost) { try { el._rkBoost.gain.value = rkVolGain(v); } catch (e1) {} }
      else if (!el.srcObject) { try { el.volume = v; } catch (e2) {} }
    }
  } catch (e) {}
}
try { window.rkVolApplyNow = rkVolApplyNow; window.rkVolGain = rkVolGain; } catch (eVA) {}
function rkRtAudioEl() {
  var a = null;
  try { a = document.getElementById('rk-rt-audio'); } catch (e0) {}
  if (!a) {
    try {
      a = document.createElement('audio');
      a.id = 'rk-rt-audio';
      a.autoplay = true;
      a.setAttribute('playsinline', '');
      a.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;';
      (document.body || document.documentElement).appendChild(a);
    } catch (e1) { a = null; }
  }
  return a;
}
function rkRtPlay(quiet) {
  var a = (typeof rkRtAudio !== 'undefined') ? rkRtAudio : null;
  if (!a) return false;
  try { a.muted = false; } catch (e0) {}
  if (!a.srcObject) return false;
  /* v565 — 소리가 나가기 전에 부스트 그래프의 AudioContext 를 먼저 깨운다 */
  try { if (window._rkAC && window._rkAC.state !== 'running') window._rkAC.resume(); } catch (eWk) {}
  try { rkLoudBoost(a); } catch (eB0) {}
  /* v578 — 안드로이드 크롬은 MediaStream 소리에서 el.volume 을 무시하므로 실제 크기는 그래프 이득이 맡는다.
     그래프에 물렸으면 el.volume 은 1 로 둬서 두 번 줄어들지 않게 하고, 아니면 손님 볼륨을 그대로 쓴다. */
  try { a.volume = a._rkBoost ? 1 : rkGetVoiceVol(); } catch (e1) {}
  var p = null;
  try { p = a.play(); } catch (e2) { p = null; }
  if (p && p.then) {
    p.then(function () {
      window._rkRtPlayBlocked = false;
      window._rkRtPlayErr = '';
      /* v565 — 재생은 됐는데 그래프가 잠들어 무음이면 그래프 없이 새 요소로 다시 튼다 */
      try {
        if (a._rkBoost && window._rkAC && window._rkAC.state !== 'running') {
          window._rkAcStuck = (window._rkAcStuck || 0) + 1;
          if (window._rkAcStuck >= 2) { window._rkAcStuck = 0; rkRtRebuildAudio(); }
        } else window._rkAcStuck = 0;
      } catch (eVp) {}
    }).catch(function (err) {
      window._rkRtPlayBlocked = true;
      window._rkRtPlayErr = String((err && err.name) || err || '');
      if (!quiet) rkRtAudioHint();
      rkRtUnlockArm();
    });
  }
  return true;
}
function rkRtAudioHint() {
  if (window._rkRtHintAt && (Date.now() - window._rkRtHintAt) < 20000) return;
  window._rkRtHintAt = Date.now();
  try { setToast(' 소리가 잠겨 있어요 — 화면을 한 번 누르면 바로 들려요.'); } catch (e) {}
}
function rkRtUnlockArm() {
  if (window._rkRtUnlockArmed) return;
  window._rkRtUnlockArmed = 1;
  var kick = function () {
    try { if (window._rkAC && window._rkAC.state !== 'running') window._rkAC.resume(); } catch (eK2) {}
    try {
      if (typeof rkRtActive !== 'undefined' && rkRtActive && rkRtAudio) rkRtPlay(true);
    } catch (e) {}
  };
  ['pointerdown', 'touchstart', 'keydown', 'click'].forEach(function (ev) {
    try { document.addEventListener(ev, kick, true); } catch (e2) {}
  });
  try { document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); }); } catch (e3) {}
}
function rkRtAudioWatch(on) {
  if (window._rkRtAudT) { try { clearInterval(window._rkRtAudT); } catch (e) {} window._rkRtAudT = 0; }
  if (!on) return;
  window._rkRtAudT = setInterval(function () {
    try {
      if (typeof rkRtActive === 'undefined' || !rkRtActive) {
        clearInterval(window._rkRtAudT); window._rkRtAudT = 0; return;
      }
      var a = rkRtAudio;
      if (!a || !a.srcObject) return;
      if (a.muted) a.muted = false;
      /* v578 — 1.5초마다 volume=1 · muted=false 를 다시 못 박는다(다른 코드·화면 잠금이 건드려도 되돌린다) */
      try {
        var want = a._rkBoost ? 1 : rkGetVoiceVol();
        if (a.volume !== want) a.volume = want;
      } catch (eVolW) {}
      if (a.paused) rkRtPlay(true);
      /* v565 — 부스트 그래프가 잠들어 무음이면 깨우고, 두 번 실패하면 그래프 없이 다시 재생 */
      if (a._rkBoost && window._rkAC) {
        if (window._rkAC.state !== 'running') {
          try { window._rkAC.resume(); } catch (eR2) {}
          window._rkAcStuck = (window._rkAcStuck || 0) + 1;
          if (window._rkAcStuck >= 2) { window._rkAcStuck = 0; rkRtRebuildAudio(); }
        } else window._rkAcStuck = 0;
      }
    } catch (e2) {}
  }, 1500);
}
function rkRtCtxNote(d) {
  d = d || new Date();
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  var y, mo, dd, hh, mi, wd;
  try {
    var parts = {};
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short'
    }).formatToParts(d).forEach(function (x) { parts[x.type] = x.value; });
    y = parts.year; mo = parts.month; dd = parts.day;
    hh = (parts.hour === '24' ? '00' : parts.hour); mi = parts.minute; wd = parts.weekday;
  } catch (e) {
    var k = new Date(d.getTime() + 9 * 3600 * 1000);
    y = String(k.getUTCFullYear()); mo = pad(k.getUTCMonth() + 1); dd = pad(k.getUTCDate());
    hh = pad(k.getUTCHours()); mi = pad(k.getUTCMinutes());
    wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][k.getUTCDay()];
  }
  var WD = { Sun: '일', Mon: '월', Tue: '화', Wed: '수', Thu: '목', Fri: '금', Sat: '토' };
  var wdKo = WD[wd] || wd;
  var h = parseInt(hh, 10);
  var seg;
  if (h >= 22 || h < 6) seg = '심야 22~06시';
  else if (h >= 20) seg = '야간 20~22시';
  else seg = '주간 06~20시';
  var weekend = (wd === 'Sat' || wd === 'Sun');
  var addr = '', la = '', lo = '';
  try { addr = (typeof lastPlace !== 'undefined' && lastPlace) ? String(lastPlace).trim() : ''; } catch (e0) {}
  try {
    la = (typeof lastLat !== 'undefined' && lastLat) ? String(lastLat) : '';
    lo = (typeof lastLng !== 'undefined' && lastLng) ? String(lastLng) : '';
  } catch (e1) {}
  var loc = addr
    ? (addr + ((la && lo) ? (' (위도 ' + la + ', 경도 ' + lo + ')') : ''))
    : ((la && lo) ? ('위도 ' + la + ', 경도 ' + lo + ' — 주소 확인 중') : '아직 확인되지 않음(연결 직후 자동 확인)');
  return '[현재 시각·위치] 지금 한국 시각은 ' + y + '-' + mo + '-' + dd + ' (' + wdKo + ') ' + hh + ':' + mi
    + ' 이고, 요금 구간은 ' + seg + (weekend ? ' · 주말(공휴일 요금표 함께 적용)' : '') + ' 입니다.'
    + ' 손님의 현재 위치는 ' + loc + ' 입니다.'
    + ' 손님이 "현재 위치에서", "지금 여기서", "지금 시간"이라고 말하면 위 시각·위치를 그대로 출발지·출동시각으로 사용해 바로 견적·안내를 진행하고, 현재 위치를 되묻지 마세요. '
    + rkWeatherMoodNote();
}
function rkWeatherMoodNote() {
  var t = null;
  try { if (typeof rkThemeNow === 'function') t = rkThemeNow(); } catch (e0) { t = null; }
  var bits = [];
  try {
    if (t && t.part === 'night') bits.push('지금은 밤');
    else if (t && t.part === 'sunset') bits.push('지금은 해질 무렵');
    if (t && t.wx === 'rain') bits.push('지금 비가 내리는 중');
    else if (t && t.wx === 'snow') bits.push('지금 눈이 내리는 중');
  } catch (e1) { return ''; }
  if (!bits.length) return '';
  return ' [지금 분위기] ' + bits.join('이고 ') + '입니다. 첫 인사나 대답 끝에 '
    + (t.wx === 'rain' ? '빗길 안전운전을 부탁하는 ' : (t.wx === 'snow' ? '눈길 미끄럼·안전운전을 부탁하는 ' : (t.part === 'night' ? '늦은 시간 따뜻하게 조심하라는 ' : '')))
    + '짧은 한마디를 딱 한 번만 가볍게 덧붙이세요. 인사가 길어지거나 매번 붙이지는 마세요. ';
}
function rkRtCtxSend(dc, tag) {
  try {
    if (!dc || dc.readyState !== 'open') return false;
    dc.send(JSON.stringify({ type: 'conversation.item.create', item: { type: 'message', role: 'system', content: [{ type: 'input_text', text: (tag || '') + rkRtCtxNote() }] } }));
    window._rkCtxAt = Date.now();
    return true;
  } catch (e) { return false; }
}
function rkRtCtxRefresh(dc) {
  if (!dc) return;
  if (window._rkCtxAt && (Date.now() - window._rkCtxAt) < 240000) return;
  rkRtCtxSend(dc, '');
}
function rkRtCtxArm(dc) {
  var has = false;
  try { has = !!(typeof lastLat !== 'undefined' && lastLat && typeof lastPlace !== 'undefined' && lastPlace); } catch (e) {}
  if (has) return;
  var done = false;
  var revGeo = function (la, lo) {
    fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + encodeURIComponent(la) + '&lon=' + encodeURIComponent(lo) + '&accept-language=ko')
      .then(function (r) { return r.json(); })
      .then(function (gj) {
        var ad = (gj && gj.address) || {};
        var ps = [ad.province || ad.city || '', ad.borough || ad.county || ad.city_district || '',
                  ad.quarter || ad.suburb || ad.neighbourhood || ad.village || ad.town || '', ad.road || ''].filter(Boolean);
        var rs = ps.length ? ps.join(' ') : (gj && gj.display_name ? String(gj.display_name).split(',').slice(0, 3).reverse().join(' ').trim() : '');
        if (rs) { try { lastPlace = rs; } catch (e2) {} }
        rkRtCtxSend(dc, '[현재 위치 업데이트] ');
      })
      .catch(function () { rkRtCtxSend(dc, '[현재 위치 업데이트] '); });
  };
  var push = function () {
    if (done) return; done = true;
    var a = '', la = '', lo = '';
    try { a = (typeof lastPlace !== 'undefined' && lastPlace) ? String(lastPlace).trim() : ''; } catch (e0) {}
    try {
      la = (typeof lastLat !== 'undefined' && lastLat) ? String(lastLat) : '';
      lo = (typeof lastLng !== 'undefined' && lastLng) ? String(lastLng) : '';
    } catch (e1) {}
    if (!a && la && lo) { revGeo(la, lo); return; }
    rkRtCtxSend(dc, '[현재 위치 업데이트] ');
  };
  try {
    if (typeof findMyLocation === 'function') {
      findMyLocation(function () { setTimeout(push, 900); });
      setTimeout(push, 7000);      /* 위치 응답이 늦어도 한 번은 보낸다 */
    } else push();
  } catch (e) { push(); }
}
function rkRtAudioBroken() {
  var a = (typeof rkRtAudio !== 'undefined') ? rkRtAudio : null;
  if (!a || !a.srcObject) return true;
  if (a.paused || a.muted) return true;
  if (!(a.volume > 0)) return true;
  if (window._rkRtPlayBlocked) return true;
  if (a._rkBoost && window._rkAC && window._rkAC.state !== 'running') return true;
  return false;
}
function rkRtRebuildAudio() {
  try {
    var old = (typeof rkRtAudio !== 'undefined') ? rkRtAudio : null;
    if (!old || !old.srcObject) return false;
    var st = old.srcObject;
    var neu = document.createElement('audio');
    neu.id = 'rk-rt-audio';
    neu.autoplay = true;
    neu.setAttribute('playsinline', '');
    neu.muted = false;
    neu.style.cssText = 'position:fixed;left:0;bottom:0;width:1px;height:1px;opacity:0;pointer-events:none;';
    if (old.parentNode) old.parentNode.replaceChild(neu, old);
    else (document.body || document.documentElement).appendChild(neu);
    try { old.pause(); } catch (e0) {}
    try { old.srcObject = null; } catch (e1) {}
    neu.srcObject = st;
    window._rkRtNoBoost = 1;                 /* 다시는 그래프에 물리지 않는다 */
    rkRtAudio = neu;
    try { neu.volume = Math.max(0.05, rkGetVoiceVol() || 1); } catch (e2) {}
    try { if (window.rkEqSync) window.rkEqSync(); } catch (e3) {}
    var p = neu.play();
    if (p && p.catch) p.catch(function () {});
    return true;
  } catch (e) { return false; }
}
var RK_VF_API = 'https://rekka-ai-proxy.mokis6440.workers.dev/api/tts';
var rkVfState = { last: '', playing: null };
function rkVoiceSpeakFallback(text) {
  var t = String(text || '').trim();
  if (!t) return false;
  if (rkVfState.last === t) return false;              /* 같은 답변을 두 번 읽지 않는다 */
  rkVfState.last = t;
  var chunks = [];
  try { chunks = (typeof rkReadChunks === 'function') ? rkReadChunks(t) : [t]; } catch (e0) { chunks = [t]; }
  if (!chunks.length) return false;
  var i = 0;
  var browserSay = function (s) {
    try {
      if (!window.speechSynthesis) return;
      var u = new SpeechSynthesisUtterance(String(s || t));
      u.lang = 'ko-KR'; u.rate = 1.06; u.pitch = 1.1;
      u.volume = Math.max(0.05, rkGetVoiceVol() || 1);
      try { var v = pickKoVoice(); if (v) u.voice = v; } catch (eV) {}
      window.speechSynthesis.speak(u);
    } catch (e1) {}
  };
  var next = function () {
    if (i >= chunks.length) return;
    var body = chunks[i++];
    fetch(RK_VF_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: body, voice: 'marin', model: 'gpt-4o-mini-tts',
        instructions: rkTtsTone().instructions, speed: rkTtsTone().speed
      })
    }).then(function (r) {
      if (!r.ok) throw new Error('tts_' + r.status);
      return r.blob();
    }).then(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = new Audio(url);
      a.volume = Math.max(0.05, rkGetVoiceVol() || 1);
      rkVfState.playing = a;
      window._rkTtsAudio = a;
      a.onended = function () { try { URL.revokeObjectURL(url); } catch (e2) {} next(); };
      a.onerror = function () { try { URL.revokeObjectURL(url); } catch (e3) {} browserSay(body); };
      var p = a.play();
      if (p && p.catch) p.catch(function () { browserSay(body); });
    }).catch(function () { browserSay(body); });
  };
  next();
  return true;
}
function rkRtAudioPaint(speaking) {
  try {
    var live = (typeof rkRtActive !== 'undefined' && rkRtActive);
    var orb = document.getElementById('orb');
    if (orb) {
      if (live) orb.classList.add('listening');
      orb.classList.toggle('speaking', !!speaking && live);
    }
    var tl = document.querySelector('.talk-label');
    var bar = document.getElementById('rk-talk-bar');
    if (bar) { bar.classList.toggle('live', !!live); bar.classList.toggle('speaking', !!speaking && !!live); }
    if (tl && live) tl.textContent = speaking ? '답변을 말하고 있어요… (누르면 종료)' : '실시간 대화 중… (누르면 종료)';
    /* v538(#66794) — 볼륨 바 이퀄라이저도 같은 상태로 움직인다 */
    var vv = document.getElementById('rk-vvol');
    if (vv) { vv.classList.toggle('speaking', !!speaking && live); vv.classList.toggle('rec', !!live && !speaking); }
    try { if (window.rkVsSpeak) window.rkVsSpeak(!!speaking); } catch (eVs1) {}   /* v547 */
  } catch (e) {}
}
function rkRtAiSpokenPush(t) {
  try {
    var s = String(t || '').replace(/[\s.,!?~]/g, '');
    if (!s) return;
    window._rkAiSpoken = (window._rkAiSpoken || []).concat([s]).slice(-4);
  } catch (e) {}
}
function rkRtEchoOfSelf(t) {
  try {
    var a = String(t || '').replace(/[\s.,!?~]/g, '');
    if (a.length < 8) return false;                     /* '네'·'예' 같은 짧은 대답은 에코가 아니다 */
    var sp = window._rkAiSpoken || [];
    for (var i = 0; i < sp.length; i++) {
      var b = sp[i];
      if (!b || b.length < 8) continue;
      if (a === b || a.indexOf(b) >= 0 || b.indexOf(a) >= 0) return true;
      /* 열에 일곱 이상 같은 말이면 같은 문장으로 본다(받아쓰기 오차) */
      var same = 0, n = Math.min(a.length, b.length);
      for (var k = 0; k < n; k++) { if (a.charAt(k) === b.charAt(k)) same++; }
      if (n >= 12 && (same / n) >= 0.72) return true;
    }
  } catch (e2) {}
  return false;
}
var RK_RT_LEAK = /(들린\s*언어\s*그대로|받아쓰기\s*\(|렉카연대\s*24시\s*긴급출동|화물차\s*톤수\s*,?\s*하체작업|긴급출동\s*견인\s*구난\s*요금\s*상담|출발지\s*도착지)/;
var RK_RT_STOPW = /^(?:그만|종료|취소|완전종료|음성꺼|음성꺼줘|나중에얘기하자|나중에봐|다음에봐|대화종료|대화그만|얘기그만|이제그만|그만하자)$/;
function rkRtEchoStrong(t) {
  try {
    var a = String(t || '').replace(/[\s.,!?~·'"“”‘’()-]/g, '');
    if (a.length < 6) return false;
    var at = Number(window._rkAiSpeakAt || 0);
    if (!at || Date.now() - at > 3200) return false;
    var said = String(window._rkAiLastText || '').replace(/[\s.,!?~·'"“”‘’()-]/g, '');
    if (!said) return false;
    if (said.indexOf(a) >= 0 || a.indexOf(said) >= 0) return true;
    for (var i = 0; i + 8 <= a.length; i++) {
      if (said.indexOf(a.slice(i, i + 8)) >= 0) return true;
    }
  } catch (e) {}
  return false;
}
function rkRtEchoLock(ms) { try { window._rkRtEchoLockUntil = Date.now() + (ms || 700); } catch (e) {} }
function rkRtEchoLocked() { try { return Date.now() < (window._rkRtEchoLockUntil || 0); } catch (e) { return false; } }
function rkRtEchoFragment(t) {
  try {
    var a = String(t || '').replace(/[\s.,!?~·]/g, '');
    if (a.length < 6) return false;
    var pool = (window._rkAiSpoken || []).concat(window._rkAiLastText ? [window._rkAiLastText] : []);
    for (var i = 0; i < pool.length; i++) {
      var b = String(pool[i] || '').replace(/[\s.,!?~·]/g, '');
      if (b.length < 6) continue;
      if (a === b || b.indexOf(a) >= 0 || a.indexOf(b) >= 0) return true;
      /* 앞뒤가 잘린 형태(예: "떤 걸 알고 싶으신지 …") — 같은 부분이 6글자 이상이면 에코 */
      var n = Math.min(a.length, b.length), same = 0, near = false;
      for (var k = 0; k + 5 < n; k++) {
        if (a.substr(k, 6) && b.indexOf(a.substr(k, 6)) >= 0) { near = true; break; }
      }
      if (near) {
        for (var q = 0; q < n; q++) { if (a.charAt(a.length - n + q) === b.charAt(b.length - n + q)) same++; }
        if (n >= 8 && same / n >= 0.6) return true;
      }
    }
    return false;
  } catch (e) { return false; }
}
var rkVsAsr = { rec: null, on: false, tries: 0 };
function rkVsAsrStop() {
  rkVsAsr.on = false;
  try { if (rkVsAsr.rec) { rkVsAsr.rec.onend = null; rkVsAsr.rec.onerror = null; rkVsAsr.rec.onresult = null; rkVsAsr.rec.stop(); } } catch (e0) {}
  rkVsAsr.rec = null;
}
function rkVsAsrStart() {
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR || rkVsAsr.on) return;
  try {
    var r = new SR();
    r.lang = 'ko-KR';
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.onresult = function (ev) {
      try {
        if (!rkRtActive) return;
        if (window._rkAiSpeakAt && Date.now() - window._rkAiSpeakAt < 900) return;      /* 레키 목소리 에코 무시 */
        if (window._rkSrvMeAt && Date.now() - window._rkSrvMeAt < 1400) return;         /* 서버 전사가 쓰는 중이면 양보 */
        var txt = '';
        for (var i = ev.resultIndex; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
        txt = String(txt || '').replace(/\s+/g, ' ').trim();
        if (!txt) return;
        if (window.rkVsSub) window.rkVsSub('[me] ' + txt);     /* '나' 자막 + 듣는 중 상태 */
      } catch (e1) {}
    };
    r.onerror = function (e) {
      rkVsAsr.tries++;
      if (rkVsAsr.tries > 3) rkVsAsrStop();
    };
    r.onend = function () {
      if (!rkVsAsr.on || !rkRtActive || rkVsAsr.tries > 3) return;
      try { r.start(); } catch (e2) { rkVsAsrStop(); }
    };
    rkVsAsr.rec = r;
    rkVsAsr.on = true;
    rkVsAsr.tries = 0;
    r.start();
  } catch (e3) { rkVsAsr.on = false; rkVsAsr.rec = null; }
}
function rkRtSubClear() {
  try {
    var inp = document.getElementById('v-input');
    if (inp && window._rkSubOwned) inp.value = '';
    window._rkSubOwned = false;
    var ab = document.getElementById('ask-box');
    if (ab) ab.classList.toggle('has-text', !!(inp && String(inp.value || '').trim()));
  } catch (e) {}
}
function rkRtCaptionClear(text) {
  try {
    if (window._rkCapT) { clearTimeout(window._rkCapT); window._rkCapT = 0; }
    var ms = Math.min(14000, 900 + String(text || '').length * 95);
    window._rkCapT = setTimeout(function () {
      window._rkCapT = 0;
      try { rkRtSubClear(); } catch (e) {}
      try { rkRtAudioPaint(false); } catch (e2) {}
    }, ms);
  } catch (e3) {}
}
function rkRtStop(silent) {
  rkRtActive = false;
  try { if (typeof rk800OnStop === 'function') rk800OnStop(); } catch (e800x) {}
  rkRtDc = null;
  try { clearTimeout(window._rkAsrT); } catch (eAsr0) {}
  try { rkVsAsrStop(); } catch (eAsr1) {}
  try { window._rkVoiceStandby = false; } catch (eSb0) {}   /* v518 — 세션이 끝나면 대기 표시도 지운다 */
  try { rkHfPaint(); } catch (ehfp) {}
  try { if (rkHfOn) rkHfSet(false); } catch (ehf) {}
  try { if (rkRtPc) { rkRtPc.close(); rkRtPc = null; } } catch (e) {}
  try { if (rkRtStream) { rkRtStream.getTracks().forEach(function (t) { t.stop(); }); rkRtStream = null; } } catch (e2) {}
  try { rkRtAudioWatch(false); } catch (eAw) {}
  try { if (window._rkCapT) { clearTimeout(window._rkCapT); window._rkCapT = 0; } } catch (eCap0) {}
  try { window._rkAiSpeakAt = 0; window._rkSubOwned = false; } catch (eAt0) {}
  try { var orbS = document.getElementById('orb'); if (orbS) orbS.classList.remove('listening', 'speaking'); } catch (eOrb0) {}
  try { if (rkRtAudio) { try { rkRtAudio.pause(); } catch (ePz) {} rkRtAudio.srcObject = null; rkRtAudio = null; } } catch (e3) {}
  try {
    var tl = document.querySelector('.talk-label');
    if (tl) tl.textContent = '실시간 반응형 이제 말로 다한다';
    var vi = document.getElementById('v-input');
    if (vi) vi.value = '';
    var eq0 = document.getElementById('rk-rt-eq');
    if (eq0) eq0.style.display = 'none';
  } catch (e4) {}
  try { if (window.rkVsSet) rkVsSet('idle'); } catch (eVs3) {}   /* v547 — 전체화면 음성 창은 '대기 중'으로 */
  if (!silent) try { setToast('실시간 음성 대화를 마쳤어요.'); } catch (e5) {}
}
window.rkRtStop = rkRtStop;
var rkMicPre = null, rkMicPreAt = 0, rkMicPreP = false;
function rkMicPrewarm() {
  try {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
    if (rkMicPre || rkMicPreP) return true;
    rkMicPreP = true;
    var t0 = Date.now();
    navigator.mediaDevices.getUserMedia(rkMicAudio()).then(function (st) {
      rkMicPreP = false;
      rkMicPre = st;
      rkMicPreAt = Date.now();
      try { window._rkMicPrewarmMs = rkMicPreAt - t0; } catch (e0) {}
      setTimeout(function () {
        try {
          if (rkMicPre === st) {
            st.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} });
            rkMicPre = null;
          }
        } catch (e1) {}
      }, 20000);
    }).catch(function () { rkMicPreP = false; });
    try { rkRtFetchSecret(); } catch (e2) {}
    return true;
  } catch (e3) { return false; }
}
function rkMicTake() {
  if (rkMicPre) {
    var st = rkMicPre;
    rkMicPre = null;
    var alive = false;
    try { alive = st.getAudioTracks().some(function (t) { return t.readyState === 'live'; }); } catch (e0) {}
    if (alive && Date.now() - rkMicPreAt < 20000) return Promise.resolve(st);
    try { st.getTracks().forEach(function (t) { try { t.stop(); } catch (e1) {} }); } catch (e2) {}
  }
  return navigator.mediaDevices.getUserMedia(rkMicAudio());
}
try { window.rkMicPrewarm = rkMicPrewarm; } catch (eMp) {}
function rkRtStart() {
  /* v529(#64368) — 카메라 창이 열려 있으면 실시간 통화를 새로 열지 않는다(마이크 충돌 방지) */
  try { if (typeof rkCamIsOpen === 'function' && rkCamIsOpen()) return; } catch (eCam3) {}
  if (typeof fbHold !== 'undefined' && fbHold) {   /* v478 — 피드백 음성 입력이 마이크를 쓰는 중 */
    try { setToast(' 피드백 음성 입력 중이에요. 먼저 마치거나 취소해 주세요.'); } catch (eFb0) {}
    return;
  }
  if (rkRtActive) { rkRtStop(false); return; }
  if (!window.RTCPeerConnection || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    startListeningLegacy();
    return;
  }
  rkRtActive = true;
  window._rkQuickFired = 0;            /* v552 — 세션이 새로 열리면 "전화" 한 마디 즉시 실행도 다시 살린다 */
  try { window._rkRtTuned = 0; } catch (eTn2) {}
  /* v785 — 연결이 끊겨 '다시 연결'(link) 중이면 듣기로 바꾸지 않는다.
     (곧바로 'listen' 으로 바꿔 버려 「다시 연결」과 「듣고 있어요」가 겹쳐 보였다) */
  try { if (window.rkVsOpen) { rkVsOpen(); rkVsSet(window._rkVsBooting ? 'boot' : (window._rkLinking ? 'link' : 'listen')); } } catch (eVs2) {}   /* v547 — 전체화면 음성 창 · v557 연결 전에는 대기 자막 */
  /* v562 — 서버 전사와 별개로, 내 말이 바로 글로 찍히도록 브라우저 음성인식을 보조로 켠다 */
  try { clearTimeout(window._rkAsrT); } catch (eAst0) {}
  try { window._rkAsrT = setTimeout(function () { try { if (rkRtActive) rkVsAsrStart(); } catch (eAst) {} }, 1800); } catch (eAst1) {}
  try { rkRtUnlockArm(); } catch (eUa0) {}
  try { rkRtAudioWatch(true); } catch (eAw1) {}
  try { window._rkRtPlayBlocked = false; window._rkAiSpeakAt = 0; } catch (ePb0) {}
  try { var orbSt = document.getElementById('orb'); if (orbSt) orbSt.classList.add('listening'); } catch (eOrb1) {}
  try { if (rkHfOn) rkHfSet(false); rkHfStopRec(); rkHfBargeStop(); if (typeof rkChatAskStop === 'function') rkChatAskStop(); if (typeof rkStandbyStop === 'function') rkStandbyStop(); rkHfPaint(); } catch (ehf2) {}
  try { if (typeof enterChat === 'function') enterChat(); } catch (eEc0) {}
  try {
    var tl = document.querySelector('.talk-label');
    if (tl) tl.textContent = ' 실시간 음성 연결 중… (누르면 종료)';
    var vi0 = document.getElementById('v-input');
    if (vi0) vi0.value = ' 바로 듣고 있어요…';
  } catch (e0) {}
  try { if (typeof rkStandbyStop === 'function') rkStandbyStop(); } catch (eSb) {}
  try { if (typeof stopListening === 'function') stopListening(); } catch (eSl) {}
  /* v366 — 실시간 음성 시작 시 앱 자체 비프음(660Hz) 제거 */
  var fallback = function () {
    rkRtStop(true);
    try { if (window.rkVsReady) window.rkVsReady(); } catch (eVsF) {}
    startListeningLegacy();
  };
  var sendSession = function () {
    var sessP = rkRtFetchSecret();
    rkRtPrefetch.tok = ''; rkRtPrefetch.at = 0;
    var micP = rkMicTake();   /* v547 — 모드 창에서 미리 열어 둔 마이크를 그대로 쓴다(권한·장치 준비 지연 제거) */
    Promise.all([sessP, micP]).then(function (pair) {
      var j = pair[0], stream = pair[1];
      if (!j || !j.ok || !j.client_secret) {
        try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {}
        fallback(); return;
      }
      var tok = j.client_secret;
      if (!rkRtActive) { try { stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} return; }
      (function (stream) {
        rkRtStream = stream;
        try { var _mt = stream.getAudioTracks()[0]; var _ms = (_mt && _mt.getSettings) ? _mt.getSettings() : {}; window._rkMicInfo = { sampleRate: _ms.sampleRate || 0, channelCount: _ms.channelCount || 0, echoCancellation: _ms.echoCancellation, noiseSuppression: _ms.noiseSuppression, autoGainControl: _ms.autoGainControl }; } catch (e800mi) {}
        try { rk800OnSessionOpen(); } catch (e800o) {}
        var pc = new RTCPeerConnection();
        rkRtPc = pc;
        /* v536 — 화면에 붙어 있는 #rk-rt-audio 를 쓴다. 붙지 않은 new Audio() 는
           안드로이드 크롬이 자동 재생을 막아 소리가 조용히 죽는다(#65808). */
        var aud = rkRtAudioEl();
        if (!aud) { try { aud = new Audio(); } catch (eA0) { aud = null; } }
        if (aud) {
          aud.autoplay = true;
          aud.muted = false;
          try { aud.volume = rkGetVoiceVol(); } catch(eVv) {}
        }
        rkRtAudio = aud;
        pc.ontrack = function (ev) {
          try {
            var rSt = (ev && ev.streams && ev.streams[0]) || (ev && ev.track ? new MediaStream([ev.track]) : null);
            if (!rSt || !aud) return;
            aud.srcObject = rSt;
            aud.muted = false;
            try { aud.volume = rkGetVoiceVol(); } catch (eVv2) {}
            window._rkRtTrackAt = Date.now();
            rkRtPlay(true);          /* play() 를 직접 불러야 막힌 경우도 풀린다 */
            try { if (window.rkVsReady) window.rkVsReady(); } catch (eVsR0) {}   /* v557 — 들리는 순간 듣기 시작 */
          } catch (eOt) {}
        };
        stream.getTracks().forEach(function (tr) { pc.addTrack(tr, stream); });
        var dc = pc.createDataChannel('oai-events');
        rkRtDc = dc;
        var curAiText = '', curUserText = '', rkRtSpeakingNow = false;
        var rtSubEl = document.getElementById('v-input');
        var rkRtMeterT = 0;
        try {
          var ACm = window.AudioContext || window.webkitAudioContext;
          if (ACm) {
            var acM = new ACm(), srcM = acM.createMediaStreamSource(stream), anM = acM.createAnalyser();
            anM.fftSize = 256;
            srcM.connect(anM);
            var bufM = new Uint8Array(anM.frequencyBinCount);
            rkRtMeterT = setInterval(function () {
              if (!rkRtActive) { clearInterval(rkRtMeterT); try { acM.close(); } catch (eAc) {} return; }
              if (!rkRtSpeakingNow || curUserText) return;
              try {
                anM.getByteTimeDomainData(bufM);
                var sum = 0;
                for (var mi = 0; mi < bufM.length; mi++) { var dv = (bufM[mi] - 128) / 128; sum += dv * dv; }
                var rms = Math.sqrt(sum / bufM.length);
                var eq = document.getElementById("rk-rt-eq");
                if (eq) {
                  eq.style.display = "inline-flex";
                  var hs = eq.children;
                  var amp = Math.min(1, Math.max(0.15, rms * 8));
                  var pat = [0.55, 0.9, 1.0, 0.85, 0.6];
                  for (var bi = 0; bi < hs.length; bi++) {
                    var j = 0.7 + ((Date.now() + bi * 73) % 5) * 0.12;
                    hs[bi].style.height = Math.round(4 + 14 * amp * pat[bi] * j) + "px";
                  }
                }
                setRtSub("[mic] 녹음 중… (말씀하세요)");
              } catch (eM) {}
            }, 120);
          }
        } catch (eM0) {}
        function setRtSub(txt) {
          try { if (window.rkVsSub) window.rkVsSub(txt); } catch (eVs0) {}   /* v547 — 전체화면 음성 창 상태·큰 글씨 */
          if (!rtSubEl) rtSubEl = document.getElementById('v-input');
          if (rtSubEl) {
            rtSubEl.value = txt;
            window._rkSubOwned = !!String(txt || '').trim();   /* v536 — 우리가 적은 자막만 지울 수 있게 */
            try {
              var ab = document.getElementById('ask-box');
              if (ab) ab.classList.toggle('has-text', !!String(txt || '').trim());
              rtSubEl.scrollLeft = rtSubEl.scrollWidth;
            } catch (eSc) {}
          }
        }
        dc.onmessage = function (ev) {
          try {
            var m = JSON.parse(ev.data || '{}');
            /* v518 — 닫꾼 세션·조용히 대기 중에는 서버 응답·도구 호출을 절대 실행하지 않는다 */
            if (!rkRtActive || !rkRtDc) return;
            /* v547 — 세션이 열리면 목소리를 하나(coral)로 고정하고, 대화 방식 지침을 한 번 넣는다 */
            if (!window._rkRtTuned && /^session\.(?:created|updated)$/.test(String(m.type || ''))) {
              window._rkRtTuned = 1;
              try {
                /* v562 — 목소리만 보내면 입력 전사(자막) 설정이 덮여 사라질 수 있어, 서버가 준
                   turn_detection·transcription 을 같은 값으로 함께 실어 보낸다(내 말 자막 유지). */
                /* v578 — 손님 목소리가 아닌 소리(방 안 잡음·TV)로 레키가 혼자 대답하던 것을 막는다:
                   문턱 0.80 · 앞 여백 350ms · 말 끝 기다림 1500ms */
                dc.send(rkVadJson(true));
              } catch (eTn0) {}
              try {
                var rkIdNote = '[정체성] 당신은 24시 긴급출동 서비스 렉카연대의 출동비서 "레키"입니다. 1:1 대화를 처음 시작할 때의 첫 인사에서만 "안녕하세요, 24시 레키입니다!"라고 한 번 말하고, 그 다음부터는 재인사·자기 지칭에 절대 "24시"·"출동비서"를 다시 붙이지 말고 그냥 "레키"라고만 하세요(예: "네, 레키! 말씀하세요!", "레키가 바로 확인해 드릴게요!"). 손님이 "레키"·"레키야"·"렉키"·"렉카야"·"레카야"·"레카"·"네키"·"내키"·"백희야"·"백희"·"내 거야"·"내꺼야"처럼 뭉개 부르거나 잘못 받아 적히더라도 모두 자기 이름을 부른 것으로 알아듣고 "네, 레키! 말씀하세요!"처럼 즉시 반갑게 답하세요. 이름만 부르고 다른 말이 없으면 다른 질문으로 넘겨짚지 마세요. 톤은 장난기 많고 씩씩하게 통통 튀는 말괄량이 캐릭터지만, 요금·위치·안전 안내는 친절하고 정확하게 전합니다. ';
                window._rkRtLastHeard = '';
                /* v566 — 지금 시각·요금 구간·현재 위치를 함께 넣는다(되묻지 않게) */
                var rkCtx = '';
                try { rkCtx = rkRtCtxNote(); } catch (eCtx0) { rkCtx = ''; }
                var rkStyleNote = rkIdNote + rkCtx + ((typeof RK_MODE === 'string' && RK_MODE === 'tow')
                  ? '[대화 방식] 지금은 견인 모드입니다. 통화하듯 짧고 또렷하게(한 번에 한두 문장, 25~60자) 말하세요. 먼저 안심시키고("지금 바로 갑니다. 안전한 곳으로 이동해 계세요") 필요한 것만 한 가지씩 물으세요. 사고·고장·견인·구난·요금은 도구 결과만 근거로 정확히 답하고, 같은 말 반복과 "죄송해요" 남발은 금지입니다. 차 구매·중고차 시세·연비·기름값 같은 일반 이야기는 생활 모드로 넘기세요. [견인 모드 전용] 지금은 현장 출동 접수 창구입니다 — 사고·고장·방전·펑크·구난·견인 접수, 톤수별(1톤~25톤) 가능 여부, 표준요금계산서·구난동의서·보험 청구 서류, 출동 접수와 기사 연결을 맡습니다. 날씨·뉴스·번역 같은 일반 질문은 짧게 답하고 바로 출동 이야기로 돌아오세요.'
                  : '[대화 방식] 지금은 생활 모드입니다. 사람과 통화하듯 입말로 답하세요. ① 한 번에 한두 문장(25~60자)만 말하고 상대 반응을 기다리세요. ② 안내문 낭독체(습니다 나열) 대신 "네, 걸어 드릴게요" "잠시만요, 확인해 볼게요"처럼 말하세요. ③ 같은 말 반복과 "죄송해요" 남발 금지(정말 잘못했을 때 한 번만). ④ 고객이 말하면 먼저 받아 주고("아, 사고셨군요") 그다음 할 일을 말하세요. ⑤ 이미 들은 정보는 다시 묻지 말고, 꼭 필요할 때 한 가지만 물으세요. ⑥ 존댓말, 다급하면 짧고 또렷하게. ⑦ "아·네·그럼요" 같은 맞장구를 자연스럽게. 차 구매·중고차 시세·연비·기름값·정비 상식·보험료·자동차 뉴스는 출동·요금 안내 없이 일반 상식으로 답하고, 사고·고장·견인 이야기가 나오면 그때 견인 안내로 넘어가세요. [생활 모드 전용] 지금은 견인 접수가 아니라 일상 도우미입니다 — 오늘 날씨·미세먼지, 뉴스 브리핑, 길찾기·교통·정체, 도로 CCTV, 5개국어 번역, 생활 상식·잡담을 맡습니다. 요금·출동 안내는 꺼내지 말고, 물어보면 "그건 견인 모드에서 바로 도와드릴게요"라고 한 마디만 하세요. "안전한 곳으로 이동해 계세요"처럼 출동·대피를 안내하는 말은 이 모드에서 절대 하지 마세요.');
                dc.send(JSON.stringify({ type: 'conversation.item.create', item: { type: 'message', role: 'system', content: [{ type: 'input_text', text: rkStyleNote }] } }));
                window._rkCtxAt = Date.now();
                try { rkRtCtxArm(dc); } catch (eCtx1) {}   /* 위치가 없으면 확인 뒤 [현재 위치 업데이트] */
              } catch (eTn1) {}
            }
            if (window._rkVoiceStandby && /^response\./.test(m.type)) return;
            if (m.type === 'input_audio_buffer.speech_started') {
              /* v538(#66730) — 응답을 끊어 transcript.done 이 오지 않아도, 하던 말을 에코 비교용으로 남긴다 */
              try { if (curAiText) { rkRtAiSpokenPush(curAiText); window._rkAiLastText = curAiText; } } catch (eSpS) {}
              try { rkRtEchoLock(700); } catch (eLk0) {}
              window._rkQuickFired = 0;            /* v552 — 말을 시작할 때마다 다시 살린다(한 번 쓰고 안 풀리던 문제) */
              try { rk800OnSpeechStart(); } catch (e800s) {}
              try { rkRtCtxRefresh(rkRtDc); } catch (eCtx2) {}   /* v566 — 시각이 넘어갔으면 새 시각·위치 */
              curAiText = ''; curUserText = ''; rkRtSpeakingNow = true;
              /* v344 — 고객이 말을 시작하면 만들던 응답만 끊는다(이중 응답·목소리 겹침 방지) */
              try { dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (eC1) {}
              try { dc.send(JSON.stringify({ type: 'output_audio_buffer.clear' })); } catch (eC2) {}
              try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (eC3) {}
              window._rkAiSpeakAt = 0;
              try { rkRtAudioPaint(false); } catch (eAp0) {}
              try { if (!curAiText && window.rkVsHeard) window.rkVsHeard(''); } catch (eVsH0) {}
              setRtSub('[mic] 듣는 중…');
            } else if (m.type === 'input_audio_buffer.speech_stopped') {
              rkRtSpeakingNow = false;
              try { rk800OnSpeechStop(); } catch (e800st) {}
              try { var eq1 = document.getElementById("rk-rt-eq"); if (eq1) eq1.style.display = "none"; } catch (eEq1) {}
              if (!curUserText) setRtSub('[wait] 알아듣는 중…');
            } else if (m.type === 'conversation.item.input_audio_transcription.delta' && m.delta) {
              /* v538(#66730) — 서버 전사 프롬프트가 새어 나온 문장은 자막에도 적지 않는다 */
              curUserText += String(m.delta);
              window._rkRtLastHeard = curUserText;
              /* v591(#85382·#85384) — 잡음이 벵골어·아랍어 같은 제3외국어로 환각 전사되면 자막·말풍선에 절대 띄우지 않는다 */
              if (rkRtForeignHalluc(curUserText)) {
                window._rkForeignDrop = 1; curUserText = '';
                try { rkRtSubClear(); } catch (eFD0) {}
                try { if (window.rkVsHeard) window.rkVsHeard(''); } catch (eFD1) {}
                return;
              }
              if (RK_RT_LEAK.test(curUserText)) {
                window._rkLeakDrop = true; curUserText = '';
                try { rkRtSubClear(); } catch (eLk1) {}
                return;
              }
              if (rkRtEchoLocked() || rkRtEchoFragment(curUserText)) { try { rkRtSubClear(); } catch (eLk2) {} return; }
              try { window._rkSrvMeAt = Date.now(); } catch (eSrvAt) {}
              setRtSub('[me] ' + curUserText);
              try { rk800OnPartial(curUserText); } catch (e800p) {}
              /* v601 — 말이 끝나기 전에도 확실한 티비 명령은 한 번만 바로 실행(0.1초 직통) */
              try {
                if (!window._rkQuickFired && window.rkTvVoiceStrong && rkTvVoiceStrong(curUserText)) {
                  window._rkQuickFired = 1;
                  try { dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (eQ601a) {}
                  try { if (window.rkTvVoiceCmd) rkTvVoiceCmd(curUserText); } catch (eQ601b) {}
                  try { dc.send(JSON.stringify({ type: 'input_audio_buffer.clear' })); } catch (eQ601c) {}
                  return;
                }
              } catch (eQ601d) {}
              /* v547 — 확정 전이라도 "전화 걸어"처럼 확실한 한 마디는 바로 창을 연다(1회) */
              try {
                if (!window._rkQuickFired && (typeof rkPhoneIntent === 'function')) {
                  var _pq = rkPhoneIntent(curUserText);
                  if (_pq) {
                    window._rkQuickFired = 1;
                    try { dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (eQ0) {}
                    try { if (typeof enterChat === 'function') enterChat(); } catch (eQ1) {}
                    try { addBub('user', curUserText); } catch (eQ2) {}
                    try { rkPhoneAskGo(_pq.num); } catch (eQ3) {}
                    try { dc.send(JSON.stringify({ type: 'input_audio_buffer.clear' })); } catch (eQ4) {}
                    return;
                  }
                }
              } catch (eQ5) {}
            } else if (m.type === 'conversation.item.input_audio_transcription.completed' && m.transcript) {
              rkRtSpeakingNow = false; curUserText = '';
              window._rkQuickFired = 0;            /* v552 — 다음 말에서도 "전화" 즉시 실행이 된다 */
              /* v591(#85382·#85384) — 숨소리·잡음이 제3외국어로 환각 전사된 것은 고객 말이 아니다.
                 자막·말풍선을 남기지 않고, 레키가 혼자 대답하지 않게 응답까지 취소한다. */
              if (window._rkForeignDrop || rkRtForeignHalluc(m.transcript)) {
                window._rkForeignDrop = 0;
                try { rkRtNoiseCancel(dc); } catch (eFD2) {}
                return;
              }
              /* v538(#66730) — Whisper 전사 프롬프트 누출 문장은 고객 말이 아니다 — 말풍선으로 절대 띄우지 않는다 */
              if (window._rkLeakDrop || RK_RT_LEAK.test(String(m.transcript || ''))) {
                window._rkLeakDrop = false;
                try { dc.send(JSON.stringify({ type: 'input_audio_buffer.clear' })); } catch (eLk3) {}
                try { rkRtSubClear(); } catch (eLk4) {}
                return;
              }
              /* v344 — 자막·기록만 남긴다. 앱 기능은 run_app_action 도구가 불렀을 때만 1회 실행한다 */
              var ut = rkRtFixHeard(m.transcript);
              window._rkRtLastHeard = String(ut || '');
              /* v538(#66730) — 레키 가 방금 한 말(조각 포함)이거나, 말하는 중·끝난 뒤 0.7초 안에 되돌아온 소리는
                 고객 발화로 받지 않는다(입력칸에 "떤 걸 알고 싶으신지…" 처럼 레키 말이 남던 문제). */
              var _utStop = String(ut || '').replace(/[\s.,!?]/g, '');
              if (!RK_RT_STOPW.test(_utStop) && (rkRtEchoLocked() || rkRtEchoFragment(ut))) {
                try { dc.send(JSON.stringify({ type: 'input_audio_buffer.clear' })); } catch (eLk5) {}
                try { rkRtSubClear(); } catch (eLk6) {}
                return;
              }
              /* ══ v536 — 레키 자기 목소리(에코) 차단 ══
                 스피커로 나간 답변 목소리가 마이크로 되돌아와 고객 말로 다시 적히면
                 입력칸에 그대로 남고 앱이 자기 답변을 다시 질문으로 삼켜 대화가 맴돈다.
                 방금 레키 가 말한 문장과 같은 말이면 고객 발화로 받지 않고 버퍼를 비운다. */
              if (rkRtEchoOfSelf(ut) || rkRtEchoStrong(ut)) {
                try { dc.send(JSON.stringify({ type: 'input_audio_buffer.clear' })); } catch (eEc1) {}
                try { dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (eEc2) {}
                try { rkRtSubClear(); } catch (eEc3) {}
                return;
              }
              /* v578 (#77368) — 전사가 비었거나 1글자 이하·잡음(어/음/아 …)이면 레키가 혼자 대답하지 않는다.
                 VAD 가 걸렸어도 이 순간 대답을 취소하고 자막·말풍선을 남기지 않는다. */
              if (rkRtNoiseTurn(m.transcript, ut)) {
                try { rkRtNoiseCancel(dc); } catch (eNz) {}
                return;
              }
              /* v800 — 2단계 이해·의도 파이프라인 시작(비동기 · 실패하면 기존 Realtime 흐름 그대로) */
              try { rk800OnFinal(m.transcript, ut); } catch (e800f) {}
              /* v513 — 번호 변조 방지용: 고객이 실제로 말한 자막 원문을 남긴다 */
              try { window._rkUserHeard = (window._rkUserHeard || []).concat([String(m.transcript)]).slice(-4); } catch (eHd) {}
              if (ut && ((ut.split(',').length >= 5 && /IC|톤|요금/.test(ut)) || /표준요금계산서.*구난동의서.*매송IC/.test(ut))) { ut = ''; }
              if (ut) {
                try { window._rkSrvMeAt = Date.now(); } catch (eSrvAt2) {}
                setRtSub('[me] ' + ut);
                /* v608 (#94429) — 표정·동작 명령은 화면 상태와 상관없이 모든 레키에 즉시 연출 */
                try {
                  var _mHitRt = window.rkMoodNote ? window.rkMoodNote(ut) : null;
                  if (_mHitRt) {
                    try { dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (eMR0) {}
                    try { addBub('user', ut); } catch (eMR1) {}
                    try { if (window.rkMoodReply) window.rkMoodReply(_mHitRt.tx); } catch (eMR2) {}
                    try { dc.send(JSON.stringify({ type: 'input_audio_buffer.clear' })); } catch (eMR3) {}
                    return;
                  }
                } catch (eMRx) {}
                /* v601 — 손안의 티비앱: 서류·분할·지도·카메라·찍어·버려 같은 말은 모델을 거치지 않고 즉시 실행 */
                try {
                  if (window.rkTvVoiceCmd && rkTvVoiceCmd(ut)) {
                    try { dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (eV601a) {}
                    try { dc.send(JSON.stringify({ type: 'input_audio_buffer.clear' })); } catch (eV601b) {}
                    return;
                  }
                } catch (eV601c) {}
                /* v601 — 카메라 채널이 켜져 있으면 그 순간의 화면을 읽어 레키가 바로 답한다(양방향) */
                try {
                  if (window.rkTvCamAsk && rkTvCamAsk(ut)) {
                    try { dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (eC601a) {}
                    try { dc.send(JSON.stringify({ type: 'input_audio_buffer.clear' })); } catch (eC601b) {}
                    return;
                  }
                } catch (eC601c) {}
                /* v547 — 생활↔견인 모드 자동 전환(확실한 신호에서만, 음성 방송 후 전환) */
                try { if (window.rkModeAutoScan) rkModeAutoScan(ut); } catch (eMs0) {}
                /* v546 — "전화 걸기"·"010-... 연결" 이면 묻지 않고 즉시 말로 전화걸기(+tel:) */
                try {
                  var pv0 = rkPhoneIntent(ut);
                  if (pv0) {
                    try { dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (eP0) {}
                    try { addBub('user', ut); } catch (eP1) {}
                    try { rkPhoneAskGo(pv0.num); } catch (eP2) {}
                    try { dc.send(JSON.stringify({ type: 'input_audio_buffer.clear' })); } catch (eP3) {}
                    return;
                  }
                } catch (eP4) {}
                /* v542 — 실시간 대화에서도 날씨·미세먼지 질문은 앱의 실제 날씨 조회로 직행한다
                   (모델이 음식점·기온을 지어내는 것을 막는다) */
                try {
                  if (typeof isWeatherAsk === 'function' && isWeatherAsk(ut)) {
                    try { dc.send(JSON.stringify({ type: 'response.cancel' })); } catch (eW0) {}
                    try { if (typeof enterChat === 'function') enterChat(); } catch (eW1) {}
                    try { addBub('user', ut); } catch (eW2) {}
                    try { if (typeof rkAiHistPush === 'function') rkAiHistPush('user', ut); } catch (eW3) {}
                    try {
                      if (typeof replyWeather === 'function') replyWeather(String(ut).toLowerCase());
                      else if (typeof ask === 'function') ask(ut);
                    } catch (eW4) {}
                    try { dc.send(JSON.stringify({ type: 'input_audio_buffer.clear' })); } catch (eW5) {}
                    return;
                  }
                } catch (eWx) {}
                /* v496 — 볼륨·음소거 명령은 실시간 음성대화에서도 모델 도구 호출을 기다리지 않고 바로 실행 */
                try {
                  if (typeof rkVolCmdRunLive === 'function' && rkVolCmdRunLive(ut, true)) {
                    try { if (typeof enterChat === 'function') enterChat(); } catch (eVC0) {}
                    addBub('user', ut);
                    try { if (typeof rkAiHistPush === 'function') rkAiHistPush('user', ut); } catch (eVC1) {}
                    rkVolCmdRunLive(ut, false);
                    return;
                  }
                } catch (eVolLive) {}
                var heardCmd = (typeof rkCmdOf === 'function') ? rkCmdOf(ut) : '';
                if (!heardCmd) {
                  try { if (typeof enterChat === 'function') enterChat(); } catch (eEn) {}
                  addBub('user', ut);
                }
                try { if (typeof rkAiHistPush === 'function') rkAiHistPush('user', ut); } catch (eHst) {}
                try { rkKoBridge(ut); } catch (eKo1) {}
                var _utClean = ut.replace(/[\s.,!?]/g, '');
                if (/^(?:그만|종료|취소|완전종료|음성꺼|음성꺼줘|나중에얘기하자|나중에봐|나중에보자|다음에얘기하자|다음에봐|대화종료|대화그만|대화그만해|대화끝|얘기그만|이제그만|그만하자)$/.test(_utClean)) {
                  window._rkVoiceStandby = false;
                  rkRtStop(false);
                  try { if (typeof rkHfSet === 'function') rkHfSet(false); } catch (eHf0) {}
                  return;
                }
                if (!window._rkVoiceStandby && /^(?:대기|음성대기|잠깐|잠깐만|잠시만|조용히|조용)$/.test(_utClean)) {
                  window._rkVoiceStandby = true;
                  try {
                    dc.send(JSON.stringify({ type: 'response.cancel' }));
                    dc.send(JSON.stringify({ type: 'session.update', session: { type: 'realtime', audio: { input: { turn_detection: { type: 'server_vad', threshold: RK_VAD.threshold, prefix_padding_ms: 280, silence_duration_ms: RK_VAD.silence_duration_ms, create_response: false, interrupt_response: true } } } } }));
                  } catch (eSb1) {}
                  addBub('ai', ' 조용히 대기 중이에요. "말하자" · "다시실행"이라고 말씀하시면 바로 다시 대답할게요.');
                  try { setToast(' 음성 대기 모드 — "말하자"라고 하시면 다시 시작해요'); } catch (eTb1) {}
                  return;
                }
                if (window._rkVoiceStandby) {
                  if (/^(?:다시실행|다시시작|말하자|대화하자|대화해|얘기하자|얘기해|이야기하자|이야기해|음성나와|음성켜|말로하자|말로해|말해|응|네)$/.test(_utClean)) {
                    window._rkVoiceStandby = false;
                    try {
                      dc.send(rkVadJson(true));
                      dc.send(JSON.stringify({ type: 'response.create', response: { instructions: '고객이 다시 말하자고 불렀습니다. "네, 말씀하세요!"라고 밝고 짧게 한 마디만 대답하세요.' } }));
                    } catch (eSb2) {}
                    try { setToast(' 음성 대화를 다시 시작합니다'); } catch (eTb2) {}
                  }
                  return;
                }
              }
            } else if (m.type === 'response.function_call_arguments.done') {
              /* 도구 인자가 완성된 순간 정확히 1회 실행 */
              rkRtToolRun(m.name, m.call_id, m.arguments);
            } else if (m.type === 'response.output_item.done' && m.item && m.item.type === 'function_call') {
              /* 인자 이벤트를 놓쳤을 때만 — call_id 로 중복 실행을 막는다 */
              rkRtToolRun(m.item.name, m.item.call_id, m.item.arguments);
            } else if (/^response\.(?:output_)?audio\.delta$/.test(m.type) && m.delta) {
              /* v562 — 답변 음성이 실제로 나오기 시작하면 카드가 곧바로 반응하게 한다.
                 (전사 delta 가 늦거나 비어 있어도 "말하고 있어요"가 먼저 떠 멈춘 것처럼 보이지 않는다) */
              window._rkAiSpeakAt = Date.now();
              try { rk800OnFirstSound(); } catch (e800fs) {}
              try { rkRtAudioPaint(true); } catch (eApA) {}
              try { rkRtPlay(true); } catch (ePlA) {}
              if (!curAiText) { try { setRtSub('[ai] 레키가 말하고 있어요…'); } catch (eAiA) {} }
            } else if (/^response\.(?:output_)?(?:audio_)?transcript\.delta$/.test(m.type) && m.delta) {
              /* GA 는 response.output_audio_transcript.delta, 옛 베타는 response.audio_transcript.delta */
              curAiText += m.delta;
              window._rkAiSpeakAt = Date.now();
              window._rkAiLastText = curAiText;          /* v538 — 에코 비교용 */
              try { rkRtEchoLock(700); } catch (eLk7) {}  /* v538 — 말하는 동안은 고객 전사를 받지 않는다 */
              try { rkRtAudioPaint(true); } catch (eAp1) {}
              try { rkRtPlay(true); } catch (ePl1) {}
              setRtSub('[ai] ' + curAiText.trim());
            } else if (m.type === 'response.output_text.delta' && m.delta) {
              curAiText += m.delta;
              window._rkAiSpeakAt = Date.now();
              window._rkAiLastText = curAiText;          /* v538 — 에코 비교용 */
              try { rkRtEchoLock(700); } catch (eLk8) {}
              try { rkRtAudioPaint(true); } catch (eAp1b) {}
              setRtSub('[ai] ' + curAiText.trim());
            } else if (/^response\.(?:output_)?(?:audio_)?transcript\.done$/.test(m.type) || m.type === 'response.output_text.done') {
              /* v578 — 잡음으로 취소한 응답은 말풍선·자막으로 남기지 않는다(혼잣말 차단의 마무리) */
              if (window._rkNoiseSuppress && (Date.now() - window._rkNoiseSuppress) < 2500) {
                window._rkNoiseSuppress = 0;
                curAiText = '';
                try { rkRtSubClear(); } catch (eNz1) {}
                try { rkRtAudioPaint(false); } catch (eNz2) {}
                return;
              }
              var at = String(m.transcript || m.text || curAiText || '').trim();
              curAiText = '';
              /* v785 — 답변이 끝까지 왔다는 표시(끊긴 답변과 구분하기 위해) */
              try { window._rkAiDoneAt = Date.now(); } catch (eDn0) {}
              if (at) {
                try { rkRtAiSpokenPush(at); } catch (eSp0) {}
                try { window._rkAiLastText = at; rkRtEchoLock(700); } catch (eLk9) {}   /* v538 — 말이 끝난 뒤 0.7초까지 잠금 */
                setRtSub('[ai] ' + at);
                try { if (window.rkCapFinish) rkCapFinish(at); } catch (eCF2) {}
                /* v565 — 자막만 뜨고 소리가 안 나오면 같은 문장을 TTS 로 즉시 읽어 준다 */
                try { if (rkRtAudioBroken()) rkVoiceSpeakFallback(at); } catch (eVf) {}
                try { if (window.rkVsSuggest) rkVsSuggest(at); } catch (eVsS) {}   /* v547 — 필요할 때만 뜨는 정보 칩 */
                try { rk800OnAiDone(at); } catch (e800d) {}
                var keepHome = false;
                try { keepHome = !!window._rkRtKeepHome; window._rkRtKeepHome = false; } catch (eKh1) {}
                /* v513 — 문자는 창만 열린다. "전송했습니다" 자막은 사실로 고쳐 보여 준다 */
                at = (typeof rkSmsTruthFix === 'function') ? rkSmsTruthFix(at) : at;
                if (!keepHome) {
                  try { if (typeof enterChat === 'function') enterChat(); } catch (eEn2) {}
                  addBub('ai', at);
                } else {
                  try { setToast(at); } catch (eTsKh) {}
                }
                try { rkKoBridge(at); } catch (eKo2) {}
                /* v536 — 답변을 다 말한 뒤 입력칸에 레키 문장이 남지 않게 지운다
                   (남으면 보낼 때 레키 말이 그대로 질문으로 들어간다) */
                rkRtCaptionClear(at);
              } else {
                try { rkRtAudioPaint(false); } catch (eAp2) {}
              }
            } else if (m.type === 'error') {
              var em = String((m.error && m.error.message) || '');
              if (/quota|billing|limit|insufficient/i.test(em)) fallback();
              /* v800 — 전사 모델·language·prompt 를 세션이 거부하면 옛 mini 전사(프롬프트 없음)로 즉시 폴백 */
              try {
                if (rkRtTrModel !== 'gpt-4o-mini-transcribe' && /transcri|prompt|language|model|invalid|unsupported/i.test(em)) {
                  rkRtTrModel = 'gpt-4o-mini-transcribe';
                  try { dc.send(rkVadJson(true)); } catch (e800trf) {}
                  try { rk800Log('stt_fallback_mini', { em: em.slice(0, 80) }); } catch (e800l) {}
                }
              } catch (e800er) {}
            }
          } catch (eDc) {}
        };
        pc.createOffer().then(function (offer) {
          return pc.setLocalDescription(offer).then(function () { return offer; });
        }).then(function (offer) {
          return fetch('https://api.openai.com/v1/realtime/calls', {
            method: 'POST',
            headers: {
              'Authorization': 'Bearer ' + tok,
              'Content-Type': 'application/sdp'
            },
            body: offer.sdp
          });
        }).then(function (ansRes) {
          if (!ansRes.ok) throw new Error('sdp_' + ansRes.status);
          return ansRes.text();
        }).then(function (ansSdp) {
          if (!rkRtActive) return;
          return pc.setRemoteDescription({ type: 'answer', sdp: ansSdp });
        }).then(function () {
          if (!rkRtActive) return;
          try {
            var tl2 = document.querySelector('.talk-label');
            if (tl2) tl2.textContent = '실시간 대화 중… (누르면 종료)';
          } catch (eL) {}
          /* v557 — 서버 연결(SDP 교환)이 끝난 순간 대기 자막을 걷고 듣기 시작 */
          try { if (window.rkVsReady) window.rkVsReady(); } catch (eVsR1) {}
        }).catch(function () { fallback(); });
      })(stream);
    }).catch(function () { fallback(); });
  };
  if (typeof lastLat === 'undefined' || !lastLat || typeof lastPlace === 'undefined' || !lastPlace) {
    try { if (typeof findMyLocation === 'function') findMyLocation(function () {}); } catch (eFL) {}
  }
  sendSession();
}
function rkShowMyLocationChat() {
  try { if (typeof enterChat === 'function') enterChat(); } catch (e) {}
  /* v542 — 카드 안 이모지 대신 앱 SVG 아이콘 */
  var rkIcoHtml = function (name, px) {
    return '<svg class="rk-ico" width="' + (px || 13) + '" height="' + (px || 13) + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"/></svg>';
  };
  var showCard = function (addr, lat, lng) {
    var cleanAddr = String(addr || '').trim();
    var mapUrl = cleanAddr
      ? ('https://map.naver.com/v5/search/' + encodeURIComponent(cleanAddr))
      : ((lat && lng) ? ('https://map.naver.com/v5/search/' + encodeURIComponent(lat + ',' + lng)) : '');
    var smsText = '[렉카연대 현재 위치]\n' + (cleanAddr ? ('주소: ' + cleanAddr + '\n') : '') + (mapUrl ? ('지도: ' + mapUrl) : '');
    var msg = cleanAddr
      ? (cleanAddr + '\n필요한 항목을 선택해 주세요.')
      : '현재 위치 확인 완료 · 필요한 항목을 선택해 주세요.';
    var bub = addBub('ai', msg);
    if (bub) {
      try {
        var head = document.createElement('div');
        head.style.cssText = 'display:flex;align-items:center;gap:5px;font-weight:900;color:#be185d;margin:0 0 3px;font-size:12.5px;';
        head.innerHTML = rkIcoHtml('pin', 14) + '<span>현재 위치</span>';
        bub.insertBefore(head, bub.firstChild);
      } catch (eHd) {}
      /* v542 — 카드 안 지도·버튼을 오른쪽 끝까지 꽉 차게: 말풍선 오른쪽 여백( 자리 30px)만큼 넓혀 붙인다 */
      var cardBody = document.createElement('div');
      cardBody.style.cssText = 'display:flex;flex-direction:column;width:calc(100% + 16px);margin:0 -16px 0 0;';
      if (lat && lng) {
        var nLat = Number(lat), nLng = Number(lng);
        if (!isNaN(nLat) && !isNaN(nLng)) {
          var ifr = document.createElement('iframe');
          var d = 0.0045;
          ifr.src = 'https://www.openstreetmap.org/export/embed.html?bbox='
            + (nLng - d).toFixed(5) + '%2C' + (nLat - d).toFixed(5) + '%2C'
            + (nLng + d).toFixed(5) + '%2C' + (nLat + d).toFixed(5)
            + '&layer=mapnik&marker=' + nLat.toFixed(5) + '%2C' + nLng.toFixed(5);
          ifr.style.cssText = 'display:block;width:100%;max-width:none;height:190px;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:12px;margin:6px 0 0;background:#e2e8f0;';
          ifr.loading = 'lazy';
          ifr.title = '현재 위치 지도';
          cardBody.appendChild(ifr);
        }
      }
      var bar = document.createElement('div');
      bar.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:7px;';
      var bMap = document.createElement('button');
      bMap.type = 'button';
      bMap.innerHTML = rkIcoHtml('map', 13) + ' 지도 바로 열기';
      bMap.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:1 1 0;min-width:0;padding:5px 8px;border:none;border-radius:9px;background:#0284c7;color:#fff;font-weight:800;font-size:11.5px;line-height:1.25;cursor:pointer;';
      bMap.onclick = function () {
        if (typeof openLocTrack === 'function') openLocTrack();
        else if (mapUrl) window.open(mapUrl, '_blank');
      };
      var bWalk = document.createElement('button');
      bWalk.type = 'button';
      bWalk.innerHTML = rkIcoHtml('nav', 13) + ' 도보·내비 길안내';
      bWalk.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:1 1 0;min-width:0;padding:5px 8px;border:none;border-radius:9px;background:#0f766e;color:#fff;font-weight:800;font-size:11.5px;line-height:1.25;cursor:pointer;';
      bWalk.onclick = function () {
        if (typeof openNaviSheet === 'function') openNaviSheet({});
        else if (mapUrl) window.open(mapUrl, '_blank');
      };
      var bCtrl = document.createElement('button');
      bCtrl.type = 'button';
      bCtrl.innerHTML = rkIcoHtml('siren', 14) + ' 010-4949-1079 상황실 전송';
      bCtrl.style.cssText = 'display:inline-flex;align-items:center;justify-content:center;gap:6px;width:100%;padding:6px 10px;border:1.5px solid #16a34a;border-radius:9px;background:#f0fdf4;color:#15803d;font-weight:900;font-size:12px;line-height:1.25;cursor:pointer;';
      bCtrl.onclick = function () {
        try { window.location.href = 'sms:01049491079?body=' + encodeURIComponent(smsText); } catch (eS) {}
      };
      var dirRow = document.createElement('div');
      dirRow.style.cssText = 'display:flex;gap:6px;width:100%;margin-top:2px;';
      var dInp = document.createElement('input');
      dInp.type = 'search';
      dInp.autocomplete = 'off';
      dInp.name = 'rk_loc_recipient_' + Date.now();
      dInp.placeholder = '이름(홍길동) · 번호 입력';
      dInp.style.cssText = 'flex:1;min-width:0;padding:9px 11px;border:1.5px solid #cbd5e1;border-radius:10px;font-size:13px;font-weight:700;background:#fff;color:#0f172a;';
      var dBtn = document.createElement('button');
      dBtn.type = 'button';
      dBtn.innerHTML = rkIcoHtml('send', 13) + ' 보내기';
      dBtn.style.cssText = 'display:inline-flex;align-items:center;gap:5px;padding:9px 12px;border:none;border-radius:10px;background:#db2777;color:#fff;font-weight:800;font-size:13px;white-space:nowrap;cursor:pointer;';
      var sendDir = function () {
        var q = String(dInp.value || '').trim();
        if (!q) { if (typeof openSmsTo === 'function') openSmsTo(smsText); return; }
        var dg = q.replace(/[^0-9]/g, '');
        if (dg.length >= 8) { try { window.location.href = 'sms:' + dg + '?body=' + encodeURIComponent(smsText); } catch (e1) {} return; }
        try {
          if (typeof rkContactFind === 'function') {
            var arr = rkContactFind(q);
            if (arr && arr.length && (arr[0].tel || arr[0].phone)) {
              var tl = String(arr[0].tel || arr[0].phone).replace(/[^0-9]/g, '');
              if (tl) { window.location.href = 'sms:' + tl + '?body=' + encodeURIComponent(smsText); return; }
            }
          }
        } catch (e2) {}
        if (typeof openSmsTo === 'function') openSmsTo(smsText);
      };
      dBtn.onclick = sendDir;
      dInp.onkeydown = function (ev) { if (ev && ev.key === 'Enter') { ev.preventDefault(); sendDir(); } };
      dirRow.appendChild(dInp);
      dirRow.appendChild(dBtn);
      bar.appendChild(bMap);
      bar.appendChild(bWalk);
      bar.appendChild(bCtrl);
      bar.appendChild(dirRow);
      cardBody.appendChild(bar);
      bub.appendChild(cardBody);    /* v542 — 지도·버튼 묶음을 오른쪽 끝까지 */
    }
  };
  var renderLoc = function () {
    var addr = (typeof lastPlace !== 'undefined' && lastPlace) ? String(lastPlace).trim() : '';
    var lat = (typeof lastLat !== 'undefined' && lastLat) ? String(lastLat).trim() : '';
    var lng = (typeof lastLng !== 'undefined' && lastLng) ? String(lastLng).trim() : '';
    if (!addr && lat && lng) {
      fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=' + encodeURIComponent(lat) + '&lon=' + encodeURIComponent(lng) + '&accept-language=ko')
        .then(function (r) { return r.json(); })
        .then(function (gj) {
          var ad = (gj && gj.address) || {};
          var parts = [ad.province || ad.city || '', ad.borough || ad.county || ad.city_district || '', ad.quarter || ad.suburb || ad.neighbourhood || ad.village || ad.town || '', ad.road || ''].filter(Boolean);
          var resAddr = parts.length ? parts.join(' ') : (gj && gj.display_name ? String(gj.display_name).split(',').slice(0, 3).reverse().join(' ').trim() : '');
          if (resAddr) try { lastPlace = resAddr; } catch (eP) {}
          showCard(resAddr, lat, lng);
        })
        .catch(function () { showCard('', lat, lng); });
      return;
    }
    showCard(addr, lat, lng);
  };
  if ((typeof lastLat === 'undefined' || !lastLat) && typeof findMyLocation === 'function') {
    try { findMyLocation(function () { renderLoc(); }); return; } catch (eF) {}
  }
  renderLoc();
}
function startListening() {
  rkRtStart();
}
function startListeningLegacy() {
  if (typeof rkRtActive !== 'undefined' && rkRtActive) return;
  /* v529(#64368) — 카메라 창이 열려 있으면 메인 음성 인식은 시작하지 않는다(마이크는 카메라가 쓴다) */
  try { if (typeof rkCamIsOpen === 'function' && rkCamIsOpen()) return; } catch (eCam2) {}
  try { rkAudioKill(); } catch (eAK) {}    /* v75 — 말하기 시작하면 TV 소리부터 걷는다 */
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) {
    vsState('이 브라우저는 음성 인식을 지원하지 않아요. 아래에 글로 적어 주세요.');
    var inp = document.getElementById('v-input');
    if (inp) inp.focus();
    return;
  }
  stopSpeaking();
  /* v725 — resetSpeakButtons 는 뒤에 따로 불러오는 조각(m95274)에 있다. 그 조각이 아직 없을 때
     여기서 그냥 부르면 ReferenceError 로 startListening 이 통째로 멈춰 마이크가 안 켜졌다. */
  try { if (typeof window.resetSpeakButtons === 'function') window.resetSpeakButtons(); } catch (eRSB) {}
  try { rkChatAskStop(); } catch (eA77) {}   /* v77 — '서로 대화할까요?' 대기 중이었으면 그만 */
  stopListening();
  try { rkHfYield(); } catch (e) {}   /* v65 — 말하기 버튼이 눌리면 계속 듣기는 잠시 양보 */
  cancelPendingAnswer();
  rkEnterChat();              /* 음성 상담 화면으로 — 하단 전화 | 계산서 | 상세 안내를 걷고 대화 칸을 아래까지 넓힌다 */
  setLiveCaption('', true);   /* 입력 칸을 비우고 '듣는 중' 표시 — 말하는 즉시 자막이 적힌다 */
  vsConnecting('연결하고 있어요…');
  var connAt = Date.now();
  var seq = voiceSessionId;
  var heard = '';          /* 이번 질문의 문장 버퍼 — 시작할 때마다 비운다 */
  var firstAt = 0;         /* v531 — 이번 발화에서 말이 처음 들린 시각 */
  var maxT = null;         /* v531 — 잡음으로 확정이 안 와도 1.5초 뒤 강제로 넘긴다 */
  var maxN = 0;            /* v531 — 확정이 이어질 때 늘려 준 횟수 */
  var lastFinAt = 0;       /* v531 — 마지막으로 확정(isFinal)이 온 시각 */
  var done = false;
  var rec = new SR();
  recog = rec;
  rec.lang = 'ko-KR';
  rec.interimResults = true;
  rec.continuous = true;              /* v74 — 이어 말하는 문장을 붙여 듣는다 */
  rec.maxAlternatives = 1;

  function finish(text, msg) {
    if (done || seq !== voiceSessionId) return;
    done = true;
    clearTimeout(silenceTimer);
    if (maxT) { try { clearTimeout(maxT); } catch (eMT) {} maxT = null; }
    firstAt = 0;
    listening = false;
    try { rec.onresult = null; rec.onend = null; rec.onerror = null; } catch (e) {}
    try { rec.stop(); } catch (e) {}
    try { rec.abort(); } catch (e) {}
    if (recog === rec) recog = null;
    setLiveCaption('', false);   /* 자막 닫기 — 확정된 문장은 곧바로 질문 말풍선으로 */
    var q = String(text || '').trim();
    if (msg) { vsState(msg); rkDropChat(); return; }
    if (!q) { vsState('잘 못 들었어요. 로고를 다시 누르거나 글로 적어 주세요.'); rkDropChat(); return; }
    vsState('');
    /* v59(#26918) — 방금 말한 문장을 하단 입력 칸(키판)에 자막으로 남긴다 */
    rkAskEcho(q);
    handleUser(q, true);
  }

  /* v531 — 확정된 말은 0.55초, 중간말만 왔으면 0.95초 조용하면 그때 답한다.
     그 사이 말이 이어지면 타이머를 다시 감는다(2.5초는 반응이 너무 늦었다 — #64579). */
  function armSilence(fin) {
    clearTimeout(silenceTimer);
    silenceTimer = setTimeout(function () {
      if (done || seq !== voiceSessionId) return;
      finish(heard);
    }, fin ? RK_HOLD_FINAL_MS : RK_HOLD_INTERIM_MS);
  }
  /* v531 — 첫 발화 뒤 1.5초가 지나면 잡음이 섞여 isFinal 이 안 와도 들은 대로 넘긴다.
     확정이 최근에 계속 들어와 말이 이어지고 있으면 1초씩 더 기다린다(최대 3번). */
  function armMaxWait() {
    if (maxT) return;
    var left;
    if (maxN > 0) left = 1000;
    else {
      left = RK_HOLD_MAX_MS - (Date.now() - (firstAt || Date.now()));
      if (left < 150) left = 150;
    }
    maxT = setTimeout(function () {
      maxT = null;
      if (done || seq !== voiceSessionId) return;
      var q = String(heard || '').replace(/\s+/g, ' ').trim();
      if (!q) return;
      if (lastFinAt && (Date.now() - lastFinAt) < 1100 && maxN < 3) { maxN++; armMaxWait(); return; }
      finish(q);
    }, left);
  }

  rec.onstart = function () {
    if (seq !== voiceSessionId) return;
    listening = true;
    var wait = Math.max(0, 250 - (Date.now() - connAt));
    setTimeout(function () { if (listening && !done && seq === voiceSessionId) vsState('듣고 있어요… 말씀해 주세요', true); }, wait);
  };

  rec.onresult = function (e) {
    if (done || seq !== voiceSessionId) return;
    var all = '', fin = false, i, r;
    for (i = 0; i < e.results.length; i++) {
      r = e.results[i];
      all += r[0].transcript;
      if (r.isFinal) fin = true;
    }
    heard = all;
    setLiveCaption(all, true);           /* 말하는 즉시 입력 칸에 자막 */
    vsState('듣고 있어요… 말씀해 주세요', true);   /* 자막은 입력 칸에만 — 같은 문장을 두 번 보이지 않게 */
    /* v531 — 확정을 기다리지 않는다. 짧은 제어·실행 명령(카메라·분석·읽어줘 …)이면 그 자리에서 실행하고,
       아니면 0.55·0.95초만 더 듣는다. 잡음으로 확정이 안 와도 1.5초 뒤에는 강제로 넘긴다. */
    if (!firstAt) firstAt = Date.now();
    if (fin) lastFinAt = Date.now();
    armMaxWait();
    if (rkHoldImmediate(heard) || rkHoldFast(heard)) { finish(heard); return; }
    armSilence(fin);
  };

  rec.onerror = function (e) {
    if (done || seq !== voiceSessionId) return;
    if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
      finish('', '마이크 권한을 허용해 주세요. 글로 적어도 바로 답해 드려요.');
    } else if (e.error === 'no-speech') {
      finish('', '잘 못 들었어요. 로고를 다시 누르거나 글로 적어 주세요.');
    } else if (e.error === 'aborted') {
      /* 브라우저가 현재 세션을 임의로 닫은 경우 — 다음 말을 받을 수 있게 대기 상태로 되돌린다 */
      listening = false;
      setLiveCaption('', false);
      vsState('');
      rkDropChatIfEmpty();   /* 넓힌 음성 화면에 대화가 없으면 첫 화면으로 */
    } else {
      finish('', '음성 인식이 잠시 안 돼요. 글로 적어 주시면 바로 답해 드립니다.');
    }
  };

  rec.onend = function () {
    if (done || seq !== voiceSessionId) return;
    if (heard) {
      /* v74 — 마이크가 닫혀도 0.6초만 더 기다렸다가 답한다(이어 말하는 말을 놓치지 않게) */
      clearTimeout(silenceTimer);
      silenceTimer = setTimeout(function () {
        if (done || seq !== voiceSessionId) return;
        finish(heard);
      }, 600);
      return;
    }
    listening = false;
    setLiveCaption('', false);   /* 무음으로 닫히면 자막도 함께 정리 */
    var t = document.getElementById('v-state-txt');
    var txt = t ? t.textContent : '';
    if (/연결하고 있어요|듣고 있어요|^“/.test(txt)) vsState('');
  };

  /* 이전 세션을 abort 한 직후 골바로 start 하면 안드로이드 크롬이 새 세션을 바로 닫아 버린다.
     한 박자(120ms) 띄운 뒤 시작하고, 그 사이에 새 세션이 열렸으면 시작하지 않는다. */
  setTimeout(function () {
    if (seq !== voiceSessionId || done) return;
    try { rec.start(); }
    catch (err) {
      listening = false;
      if (seq === voiceSessionId) vsState('음성 인식을 시작하지 못했어요. 글로 적어 주세요.');
    }
  }, 120);
}
var photoFiles = [];
function photoLine() {
  return photoFiles.length ? ('[현장 사진 ' + photoFiles.length + '장 촬영 | 첨부 예정]') : '';
}
function togglePhotoMenu(ev) {
  if (ev) { try { ev.preventDefault(); } catch (e) {} }
  var m = document.getElementById('photo-menu');
  if (!m) return;
  m.hidden = !m.hidden;
  if (!m.hidden) {
    setTimeout(function () {
      try { document.addEventListener('click', closePhotoMenu, true); } catch (e) {}
    }, 0);
  } else {
    /* v496 —  를 다시 눌러 닫을 때는 바깥클릭 감시도 함께 걷는다 */
    try { document.removeEventListener('click', closePhotoMenu, true); } catch (e2) {}
  }
}
function closePhotoMenu(ev) {
  var m = document.getElementById('photo-menu');
  if (!m || m.hidden) return;
  if (ev && m.contains(ev.target)) return;   /* 메뉴 안을 누른 것은 그대로 둔다 */
  /* v496 —  Enter 버튼은 스스로 열고 닫는다(캡처 단계에서 먼저 닫아 다시 열리던 문제 방지) */
  try {
    var t = ev && ev.target;
    if (t && t.closest && (t.closest('#v-send') || t.closest('.ask-send'))) return;
  } catch (e3) {}
  m.hidden = true;
  try { document.removeEventListener('click', closePhotoMenu, true); } catch (e) {}
}
function pickFromCam() {
  closePhotoMenu();
  var i = document.getElementById('v-photo-cam');
  if (i) i.click();
}
function pickFromGallery() {
  closePhotoMenu();
  var i = document.getElementById('v-photo');
  if (i) i.click();
}
var RK_CAM_MAX_MS = 120000;
var rkCam = {
  mode: 'photo',                         /* photo | video */
  purpose: '',                           /* v497 — accident | object | doc (만능 카메라 1차 선택) */
  nextPurpose: '',                       /* v497 — rkCamOpenPurpose()가 열기 직전에 넣어 둔다 */
  stream: null,
  audioOn: false,
  facing: 'environment',
  starting: false,
  noStream: false,
  standby: false,                        /* 사진 모드 '잠깐' 대기 */
  shot: null,                            /* {kind, file, blob, url, name, stamped, mime, durMs, stamp} */
  rawShot: null,                         /* v70 — 타임마크 없는 원본 사본 {url(dataURL), w, h} */
  rec: null,
  chunks: [],
  recT: null,
  recAt: 0,
  pausedAt: 0,
  pausedTotal: 0,
  bub: null,
  tries: 0,
  seq: 0
};
var rkCamVoice = { on: false, rec: null, sid: 0, timer: null, last: 0, fails: 0, soft: 0, switching: false, note: '', wd: null, hearT: null };
var rkCamReg = { on: false, at: 0 };
function rkCamRegOn() { rkCamReg.on = true; rkCamReg.at = Date.now(); }
function rkCamRegOff() { rkCamReg.on = false; }
function rkCamRegLive() { return !!rkCamReg.on && (Date.now() - rkCamReg.at) < 240000; }
var RK_CAM_CLOSE_RX = /(^|\s)(닫아|닫아줘|닫아요|닫아라|닫아버려|닫어|닫어줘|닫자|닫기|닫을|닫는다|창닫|창닫아|창닫기|창닫아줘|나가|나가기|나가줘|나갈|나갈래|뒤로|뒤로가|뒤로가기|이전|이전으로|홈|홈으로|꺼|꺼줘|끄|끄기|그만둬|그만둘래)(\s|$)/;
function rkCamHear(txt) {
  var el = rkCamEl('cam-hear');
  if (!el) return;
  var t = String(txt || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!t) return;
  if (rkCamVoice.hearT) { clearTimeout(rkCamVoice.hearT); rkCamVoice.hearT = null; }
  el.textContent = ' “' + t + '”';
  el.hidden = false;
  rkCamVoice.hearT = setTimeout(function () {
    rkCamVoice.hearT = null;
    var e2 = rkCamEl('cam-hear');
    if (e2) { e2.hidden = true; e2.textContent = ''; }
  }, 2600);
}
var RK_CAM_IDLE_MS = 45000;
var rkCamIdle = { t: null, last: 0 };
function rkCamTouch() {
  rkCamIdle.last = Date.now();
  if (rkCamIdle.t) { clearTimeout(rkCamIdle.t); rkCamIdle.t = null; }
  if (!rkCamIsOpen()) return;
  rkCamIdle.t = setTimeout(rkCamIdleCheck, RK_CAM_IDLE_MS);
}
function rkCamIdleClear() {
  if (rkCamIdle.t) { clearTimeout(rkCamIdle.t); rkCamIdle.t = null; }
  rkCamIdle.last = 0;
}
function rkCamIdleCheck() {
  rkCamIdle.t = null;
  if (!rkCamIsOpen()) return;
  /* 녹화·일시정지 중에는 조작이 없어도 닫지 않고 계속 지켜본다 */
  if (rkCam.rec && rkCam.rec.state !== 'inactive') { rkCamTouch(); return; }
  var left = RK_CAM_IDLE_MS - (Date.now() - (rkCamIdle.last || 0));
  if (left > 1200) { rkCamIdle.t = setTimeout(rkCamIdleCheck, left); return; }
  try { rkCamClose(); } catch (e) {}
  setToast(' 45초 동안 조작이 없어 카메라를 닫았어요.');
}
function rkCamEl(id) { return document.getElementById(id); }
var rkCamWm = {t: null, place: '', at: 0};
function rkCamWmPaint() {
  /* v797 — 정통 타임마크 미리보기: 큰 시간(HH:MM) · 날짜(DD/MM/YYYY) · 요일 · 주소 */
  var box = rkCamEl('cam-wm'), tm = rkCamEl('cam-wm-time'), inf = rkCamEl('cam-wm-info');
  var dte = rkCamEl('cam-wm-date'), day = rkCamEl('cam-wm-day');
  var flag = rkCamEl('cam-wm-flag');
  var live = rkCamIsOpen() && !rkCam.shot;
  if (flag) {
    /* v69(#29385) — 타임마크가 켜졌는지 화면 위쪽에 작게 알려 준다(저장물에는 안 들어간다) */
    flag.hidden = !live;
    flag.textContent = wmOn ? ' 타임마크 적용 중입니다' : ' 타임마크 해제됨';
    try { flag.classList.toggle('off', !wmOn); } catch (ef) {}
  }
  if (!box) return;
  var show = live && wmOn;
  try { box.hidden = !show; } catch (e) {}
  if (!show) return;
  var d = new Date();
  var two = function (n) { return (n < 10 ? '0' : '') + n; };
  if (tm) tm.textContent = two(d.getHours()) + ':' + two(d.getMinutes());
  if (dte) dte.textContent = two(d.getDate()) + '/' + two(d.getMonth() + 1) + '/' + d.getFullYear();
  if (day) day.textContent = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'][d.getDay()];
  var p = String(rkCamWm.place || '').replace(/\s+/g, ' ').trim();
  if (inf) { inf.textContent = p || '위치 확인 중…'; try { inf.hidden = false; } catch (e2) {} }
}
function rkCamWmStart() {
  rkCamWmStop();
  try { wmPaintBtn(); } catch (e) {}
  var k = wmKnown();
  /* 위치 이름은 한 번만 확인해 두고, 날씨는 그 자리 것으로 한 번 더 조회한다 */
  try {
    wmPlaceName(k.lat, k.lng, function (p) {
      if (p) rkCamWm.place = wmPlaceKo(p);
      rkCamWmPaint();
    });
  } catch (e) {}
  try {
    if (k.lat && k.lng) wxHeroWeather(Number(k.lat), Number(k.lng));
  } catch (e) {}
  rkCamWmPaint();
  rkCamWm.t = setInterval(rkCamWmPaint, 1000);
}
function rkCamWmStop() {
  if (rkCamWm.t) { try { clearInterval(rkCamWm.t); } catch (e) {} rkCamWm.t = null; }
  var box = rkCamEl('cam-wm');
  if (box) box.hidden = true;
}
var rkCamComp = {cv: null, ctx: null, raf: 0, stream: null, w: 0, h: 0, on: false};
function rkCamCompStart() {
  rkCamCompStop();
  var v = rkCamEl('cam-video');
  if (!v || !v.videoWidth || !v.captureStream) return null;
  try {
    var sc = Math.min(1, 1280 / Math.max(1, v.videoWidth));
    var cw = Math.max(2, Math.round(v.videoWidth * sc)), ch = Math.max(2, Math.round(v.videoHeight * sc));
    var cv = document.createElement('canvas');
    cv.width = cw; cv.height = ch;
    var ctx = cv.getContext('2d');
    if (!ctx) return null;
    rkCamComp.cv = cv; rkCamComp.ctx = ctx; rkCamComp.w = cw; rkCamComp.h = ch; rkCamComp.on = true;
    var draw = function () {
      if (!rkCamComp.on || !rkCamComp.ctx) return;
      try {
        ctx.drawImage(v, 0, 0, cw, ch);
        if (wmOn) wmDrawMark(ctx, cw, ch, rkCamWm.place);
      } catch (e) {}
      try { rkCamComp.raf = requestAnimationFrame(draw); } catch (e2) { rkCamComp.raf = 0; }
    };
    draw();
    var stream = cv.captureStream(24);
    rkCamComp.stream = stream;
    try {
      var auds = rkCam.stream ? rkCam.stream.getAudioTracks() : [];
      for (var i = 0; i < auds.length; i++) if (auds[i]) stream.addTrack(auds[i]);
    } catch (e3) {}
    return stream;
  } catch (e4) { rkCamCompStop(); return null; }
}
function rkCamCompStop() {
  rkCamComp.on = false;
  if (rkCamComp.raf) { try { cancelAnimationFrame(rkCamComp.raf); } catch (e) {} rkCamComp.raf = 0; }
  try {
    if (rkCamComp.stream) {
      var ts = rkCamComp.stream.getVideoTracks();
      for (var i = 0; i < ts.length; i++) { try { ts[i].stop(); } catch (e2) {} }
    }
  } catch (e3) {}
  rkCamComp.cv = null; rkCamComp.ctx = null; rkCamComp.stream = null;
}
function rkCamP2(n) { return (n < 10 ? '0' : '') + String(n); }
function rkCamStamp() {
  var d = new Date();
  return '' + d.getFullYear() + rkCamP2(d.getMonth() + 1) + rkCamP2(d.getDate()) + '_'
    + rkCamP2(d.getHours()) + rkCamP2(d.getMinutes()) + rkCamP2(d.getSeconds());
}
function rkCamDur(ms) {
  var t = Math.max(0, Math.round(ms / 1000));
  return rkCamP2(Math.floor(t / 60)) + ':' + rkCamP2(t % 60);
}
var rkCamSaveT = null;
function rkCamSaveName(ext) { return 'rekka_' + rkCamStamp() + (ext || '.jpg'); }
function rkCamSaveChip(msg) {
  var el = rkCamEl('cam-save-toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  if (rkCamSaveT) { clearTimeout(rkCamSaveT); rkCamSaveT = null; }
  setTimeout(function () { try { el.classList.add('on'); } catch (e) {} }, 20);
  rkCamSaveT = setTimeout(function () {
    rkCamSaveT = null;
    try { el.classList.remove('on'); } catch (e) {}
    setTimeout(function () {
      if (rkCamSaveT) return;
      try { el.hidden = true; el.textContent = ''; } catch (e2) {}
    }, 260);
  }, 2400);
}
function rkCamAutoSave(blob, ext) {
  if (!blob) return '';
  var name = rkCamSaveName(ext);
  var url = '';
  try {
    url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.rel = 'noopener';
    a.style.cssText = 'position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0';
    (document.body || document.documentElement).appendChild(a);
    a.click();
    setTimeout(function () {
      try { if (a.parentNode) a.parentNode.removeChild(a); } catch (e) {}
      try { URL.revokeObjectURL(url); } catch (e2) {}
    }, 8000);
  } catch (e) { return ''; }
  rkCamSaveChip(' 갤러리(다운로드)에 자동 저장되었습니다');
  if (!rkCamIsOpen()) { try { setToast(' 갤러리(다운로드)에 자동 저장되었습니다'); } catch (e3) {} }
  return name;
}
function rkCamIsOpen() { var sh = rkCamEl('cam-sheet'); return !!(sh && !sh.hidden); }
function rkCamIntent(text) {
  var s = String(text || '').toLowerCase().replace(/[.!?~,]+$/g, '').replace(/\s+/g, '');
  if (!s || s.length > 22) return '';
  /* 다른 뜻으로 쓰이는 말 — 손대지 않는다 */
  if (/단속|블랙박스|블박|cctv|감시|교통|설치|고장|수리|렌즈|기기|화질|메모리|통화|재생|편집|송출|방송|앱|어플|어플리케이션|녹음|음성|마이크|문의|요금|가격/.test(s)) return '';
  /* v521 — "카메라 실행방법 알려줘"·"카메라 사용법"은 여는 명령이 아니라 '설명해 달라'는 말이다 */
  if (/방법|사용법|설명|알려|뭐야|뭔가요|무엇|가이드|도움말/.test(s)) return '';
  var x = s.replace(/(카메라|캠)(로|를|을|은|는)/g, '$1');
  /* 꼬리말을 떼어 낸다 — ① 부탁말(해 줘 · 주세요 · 좀) ② 동작말(열어 · 켜 · 찍어 …)
     통째로 비어 버리는 단계는 건너뛴다 — "녹화"·"촬영"처럼 그 말 자체가 명령일 때 */
  var polite = /(해주세요|해줘|주세요|줘요|줄래|줘|좀|볼래|봐)$/;
  var verb = /(열어|열|켜|띄워|보여|실행|시작|가동|찍어|찍|촬영|녹화|찍자|열자|가자)$/;
  for (var i = 0; i < 4; i++) {
    var nx = x.replace(polite, '');
    if (nx && nx !== x) x = nx;
    var nv = x.replace(verb, '');
    if (nv && nv !== x) x = nv; else break;
  }
  x = x.replace(/^(좀|지금|바로|빨리|어서|여기|현장|긴급|아니|어|음|아|저기|그|이제|잠깐|혹시)/, '');
  if (!x) return '';
  /* 동영상 — "동영상" | "영상" | "비디오" | "녹화" | "동영상 촬영" | "영상 찍기" */
  if (/^(동영상|영상|비디오|녹화|동영상촬영|영상촬영|비디오촬영|동영상찍|영상찍|동영상녹화|영상녹화|동영상모드|영상모드)$/.test(x)) return 'video';
  if (/^(동영상|영상|비디오)(을|를)?(찍|촬영|녹화)/.test(x)) return 'video';
  /* 사진 · 카메라 — "카메라" | "캠" | "사진" | "사진 촬영" | "찰칵" | "현장 사진" | "만능 카메라" */
  if (/^(카메라|캠|카메라창|카메라모달|현장카메라|사진|사진첨부|사진촬영|사진찍|현장사진|찰칵|셔터|사진모드|촬영|찍|찍어|컷)$/.test(x)) return 'photo';
  if (/^(만능|현장|매장|차량|부품|간판|문서)?(카메라|캠)$/.test(x)) return 'photo';
  if (/^현장사진/.test(x)) return 'photo';
  if (/^(카메라|캠)(열|켜|실행|시작|찍|보여|띄)/.test(x)) return 'photo';
  if (/^(사진|셀카)(을|를)?(찍|촬영)/.test(x)) return 'photo';
  /* v531 — 잡음·주변 사람 말이 앞뒤에 붙어도("아니 카메라 좀 켜봐"·"어 카메라실행") 카메라 핵심어가
     보이면 그 자리에서 연다. 다른 뜻(단속·블랙박스·매장 기록 …)과 설명 요청은 위에서 이미 걸러졌다. */
  if (/(카메라|캠)/.test(x) && /(열|켜|실행|시작|띄|보여|찍|촬영)/.test(x) && x.length <= 24) return 'photo';
  return '';
}
function rkCamModeSay(text) {
  if (typeof rkCamIsOpen !== 'function' || !rkCamIsOpen()) return false;
  var s = String(text == null ? '' : text).toLowerCase().replace(/[.!?~,、]/g, '').replace(/\s+/g, '');
  if (!s || s.length > 32) return false;
  var hasYt = /유튜브|youtube/.test(s);
  var vid = /(동영상|영상|비디오|비데오|녹화|녹화영상)/.test(s);
  var pho = /(사진|카메라|포토|스틸)/.test(s);
  if (!vid && !pho) return false;
  if (hasYt && /(검색|찾아|찾아줘)/.test(s)) return false;   /* "유튜브에서 ○○ 검색"만 예외 */
  var target = vid ? 'video' : 'photo';
  try { rkCamTouch(); } catch (eT) {}
  if (rkCam.mode !== target) {
    try { rkCamMode(target); } catch (eM) {}
  }
  /* "녹화 시작"·"찍어"까지 말했으면 바로 녹화 시작 */
  if (target === 'video' && /(녹화시작|시작|찍어|찍자|녹화해|녹음시작|시작해)/.test(s)) {
    try { if (!(rkCam.rec && rkCam.rec.state !== 'inactive')) rkCamRecStart(); } catch (eR) {}
  }
  try { setToast(target === 'video' ? ' 동영상 촬영 모드로 전환했어요 —  녹화 시작을 누르세요.' : ' 사진 모드로 전환했어요 —  사진 찍기를 누르세요.'); } catch (eS) {}
  try { if (typeof rkCamVoiceFlash === 'function') rkCamVoiceFlash(text); } catch (eF) {}
  return true;
}
function rkCamVoiceAutoOn(ms) {
  try {
    setTimeout(function () {
      try { if (rkCamIsOpen() && !rkCamVoice.on) rkCamVoiceOn(); } catch (e) {}
    }, ms || 0);
  } catch (e) {}
}
function rkCamVoiceSwitchHint() {
  rkCamVoice.switching = true;
  try {
    var b = rkCamEl('cam-vbtn');
    if (b) {
      b.disabled = false;
      b.classList.add('on');
      b.setAttribute('aria-pressed', 'true');
      b.textContent = ' 마이크 전환 중…';
    }
  } catch (e) {}
  try { rkCamVoiceHint(' 음성으로 실행을 끄고 마이크를 카메라로 넘기는 중이에요…'); } catch (e) {}
}
function rkCamOpen(mode) {
  var sh = rkCamEl('cam-sheet');
  if (!sh) return false;
  /* v529(#64368) — 카메라를 열기 직전에 메인 음성(말하기 버튼·음성으로 실행·실시간 통화)이 마이크를 쓰고 있었는지 기억한다 */
  var wasVoice = false;
  try {
    wasVoice = !!(listening || recog ||
      (typeof rkHfOn !== 'undefined' && rkHfOn) ||
      (typeof rkRtActive !== 'undefined' && rkRtActive) ||
      (typeof rkRtConnecting !== 'undefined' && rkRtConnecting) ||
      (typeof rkHfRec !== 'undefined' && rkHfRec) ||
      (typeof rkHfArm !== 'undefined' && rkHfArm));
  } catch (eVW) {}
  try { if (listening || recog) stopListening(); } catch (e) {}
  try { stopSpeaking(); } catch (e) {}
  try { closePhotoMenu(); } catch (e) {}
  rkCamClearShot();
  rkCam.mode = (mode === 'video') ? 'video' : 'photo';
  /* v497 — 용도(사고현장·건물·사물·문서)를 고르고 열었으면 그 용도 틀을 적용한다 */
  rkCam.purpose = rkCam.nextPurpose || '';
  rkCam.nextPurpose = '';
  rkCam.noStream = false;
  rkCam.starting = false;
  rkCam.standby = false;
  rkCam.pausedAt = 0;
  rkCam.pausedTotal = 0;
  sh.hidden = false;
  try { document.body.classList.add('cam-open'); } catch (e) {}
  try { rkCamTorchSet(false, true); } catch (eTQ) {}   /* v553 — 카메라는 늘 플래시 꺼진 상태로 시작 */
  try { rkHfYield(); } catch (e) {}   /* v65 — 카메라 음성 촬영과 마이크가 겹치지 않게 메인 듣기는 양보 */
  /* v518 — 카메라를 열면 실시간 상담 세션은 닫는다. 카메라 안에서는  음성 촬영 대기만 듣는다.
     (상담 세션이 살아 있으면 "동영상 전환"을 유튜브 검색으로 잘못 해석했다) */
  try { if (typeof rkRtActive !== 'undefined' && rkRtActive) rkRtStop(true); } catch (eRt0) {}
  try { if (typeof rkHfOn !== 'undefined' && rkHfOn) rkHfSet(false, true); } catch (eHf0) {}
  try { if (typeof rkChatAskWait !== 'undefined' && rkChatAskWait) rkChatAskStop(); } catch (eCa0) {}
  rkCamMsg('');
  rkCamPaint();
  /* v520 — 사진 모드는 카메라 스트림을 기다리지 않고 마이크부터 0ms 에 켠다.
     카메라가 열리는 0.1~0.5초 사이에 말한 첫마디도 놓치지 않게. */
  try { rkCamVoice.greeted = 0; rkCamVoice.ready = false; rkCamVoice.soft = 0; } catch (eV0) {}
  /* v529(#64368) — 이전 음성이 살아 있었다면 마이크가 풀릴 때까지(260ms) 기다렸다 켠다 */
  if (wasVoice) { try { rkCamVoiceSwitchHint(); } catch (eVH) {} }
  rkCamVoiceAutoOn(wasVoice ? 260 : 0);
  rkCamStart();
  /* rkCamStart/rkCamPaint 가 버튼·안내줄을 기본값으로 되돌리므로 전환 중 표시를 다시 채운다 */
  if (wasVoice && !rkCamVoice.on) { try { rkCamVoiceSwitchHint(); } catch (eVH2) {} }
  try { if (typeof rkCamApplyPurpose === 'function') rkCamApplyPurpose(); } catch (eP) {}
  try { rkCamWmStart(); } catch (eW) {}          /* v69 — 화면 안 타임마크 미리보기 시작 */
  try { if (typeof rkCamDocStart === 'function') rkCamDocStart(); } catch (eD) {}   /* v514 — 문서 인식·자동촬영 */
  rkCamTouch();                                  /* v64(#28065) — 45초 무반응 자동 닫기 시작 */
  try { if (window.__rkStat) window.__rkStat('cam_open', rkCam.mode === 'video' ? '동영상' : '사진'); } catch (e) {}
  return true;
}
var rkCamTorch = { on: false };
function rkCamLiveTrack() {
  try {
    var v = rkCamEl('cam-video');
    var s = v && v.srcObject;
    if (!s || !s.getVideoTracks) return null;
    var t = s.getVideoTracks()[0];
    return t || null;
  } catch (e) { return null; }
}
function rkCamTorchPaint() {
  var b = rkCamEl('cam-torch-btn');
  if (!b) return;
  var on = !!rkCamTorch.on;
  try { b.classList.toggle('on', on); } catch (e0) {}
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  b.setAttribute('aria-label', on ? '플래시(손전등) 끄기 — 지금 켜져 있습니다' : '플래시(손전등) 켜기 — 기본 꺼짐, 누를 때만 켜집니다');
  b.innerHTML = rkIcoUse('i-flash', 12, '') + (on ? ' 플래시 ON' : ' 플래시 OFF');
}
function rkCamTorchSet(on, quiet) {
  on = !!on;
  var t = rkCamLiveTrack();
  var why = '';
  if (!t) why = 'camera';
  else {
    try {
      var caps = (t.getCapabilities && t.getCapabilities()) || {};
      if (caps.torch !== true) why = 'unsupported';
    } catch (eC) { why = 'unsupported'; }
  }
  if (why) {
    rkCamTorch.on = false;
    try { rkCamTorchPaint(); } catch (eP0) {}
    if (!quiet) {
      var msg = (why === 'camera')
        ? '카메라 화면이 아직 준비되지 않았어요. 화면을 본 뒤 다시 눌러 주세요.'
        : '이 폰(또는 앞면 카메라)은 앱에서 플래시를 켤 수 없어요. 폰 손전등을 켜 두고 찍어 주세요.';
      try { setToast(msg); } catch (eT0) {}
      try { rkCamVoiceHint(msg); } catch (eT1) {}
    }
    return false;
  }
  var ok = false;
  try {
    var p = t.applyConstraints({ advanced: [{ torch: on }] });
    ok = true;
    if (p && p['catch']) p['catch'](function () { rkCamTorch.on = false; try { rkCamTorchPaint(); } catch (eX) {} });
  } catch (eA) {
    try { t.applyConstraints({ torch: on }); ok = true; } catch (eB) { ok = false; }
  }
  rkCamTorch.on = ok ? on : false;
  try { rkCamTorchPaint(); } catch (eP1) {}
  if (!quiet) {
    if (ok) { try { setToast(on ? '플래시를 켰어요.' : '플래시를 껐어요.'); } catch (eT2) {} }
    else { try { setToast('플래시를 바꾸지 못했어요. 폰 손전등을 켜 두고 찍어 주세요.'); } catch (eT3) {} }
  }
  return ok;
}
function rkCamTorchToggle() {
  return rkCamTorchSet(!rkCamTorch.on, false);
}
window.rkCamTorchToggle = rkCamTorchToggle;
window.rkCamTorchSet = rkCamTorchSet;
function rkCamZoomStep(dir) {
  var t = rkCamLiveTrack();
  if (!t) return 0;
  var caps = {}, st = {};
  try { caps = (t.getCapabilities && t.getCapabilities()) || {}; } catch (e0) { return 0; }
  if (caps.zoom === undefined || caps.zoom === null) return 0;
  try { st = (t.getSettings && t.getSettings()) || {}; } catch (e1) {}
  var mn = Number(caps.zoom.min), mx = Number(caps.zoom.max);
  if (!isFinite(mn)) mn = 1;
  if (!isFinite(mx) || mx <= mn) return 0;
  var cur = Number(st.zoom);
  if (!isFinite(cur)) cur = mn;
  var step = Math.max((mx - mn) / 8, 0.1);
  var next = Math.min(mx, Math.max(mn, cur + (dir > 0 ? step : -step)));
  next = Math.round(next * 100) / 100;
  try {
    var p = t.applyConstraints({ advanced: [{ zoom: next }] });
    if (p && p['catch']) p['catch'](function () {});
  } catch (e2) {
    try { t.applyConstraints({ zoom: next }); } catch (e3) { return 0; }
  }
  return next;
}
function rkCamClose() {
  if (!rkCamIsOpen()) { rkCamRegOff(); return; }
  /* v557 — 예약 녹화 중이면 닫기 전에 지금까지를 파일로 저장한다 */
  var schedCam = false;
  try { schedCam = !!(window.RK_SCHED && RK_SCHED.on && RK_SCHED.kind === 'cam'); } catch (eSc) {}
  if (schedCam) { window._rkSchedQuietShot = true; try { rkSchedFinish(); } catch (eSf) {} }
  rkCamRegOff();
  rkCam.purpose = '';
  rkCam.nextPurpose = '';
  try { if (typeof rkCamApplyPurpose === 'function') rkCamApplyPurpose(); } catch (eP0) {}
  try { rkCamIdleClear(); } catch (e) {}
  try { rkCamVoiceStop(); } catch (e) {}
  try {
    if (rkCam.rec && rkCam.rec.state !== 'inactive') { if (!schedCam) rkCam.rec.onstop = null; rkCam.rec.stop(); }
  } catch (e) {}
  if (!schedCam) { rkCam.rec = null; rkCam.chunks = []; }   /* v557 — 예약 녹화 저장 중이면 마무리(onstop)에 맡긴다 */
  try { rkCamWmStop(); } catch (eW0) {}
  try { rkCamTorchSet(false, true); } catch (eTorch0) {}   /* v553 — 플래시 정리(닫으면 저절로 꺼짐) */
  try { if (typeof rkCamDocStop === 'function') rkCamDocStop(); } catch (eD0) {}   /* v514 — 문서 인식 중지 */
  try { rkCamCompStop(); } catch (eW1) {}        /* v69 — 합성 캔버스·스트림 정리 */
  if (rkCam.recT) { clearInterval(rkCam.recT); rkCam.recT = null; }
  rkCamStopStream();
  rkCamClearShot();
  var sh = rkCamEl('cam-sheet');
  if (sh) sh.hidden = true;
  try { document.body.classList.remove('cam-open'); } catch (e) {}
  rkCam.mode = 'photo';
  rkCam.noStream = false;
  rkCam.starting = false;
  rkCam.standby = false;
  try { window._rkCamAutoTranslate = false; } catch (eAT) {}   /* v505 — 찍지 않고 닫으면 다음 일반 촬영에 번역이 걸리지 않게 */
  try { rkCamVoice.autoAsk = false; } catch (eAQ) {}          /* v519 — "찍어서 분석" 대기 플래그도 함께 비운다 */
  rkCamMsg('');
  try { rkBgmDuck('rec', false); } catch (e0) {}   /* v66 — 카메라를 닫으면 배경음악 복귀 */
  try { rkHfLater(700); } catch (e) {}   /* v65 — 카메라를 닫으면 계속 듣기로 복귀 */
}
function rkCamPaint() {
  var recSt = rkCam.rec ? rkCam.rec.state : '';
  var recOn = (recSt === 'recording');
  var paused = (recSt === 'paused');
  var tp = rkCamEl('cam-tab-photo'), tv = rkCamEl('cam-tab-video');
  if (tp) { tp.classList.toggle('on', rkCam.mode === 'photo'); tp.setAttribute('aria-selected', rkCam.mode === 'photo' ? 'true' : 'false'); }
  if (tv) { tv.classList.toggle('on', rkCam.mode === 'video'); tv.setAttribute('aria-selected', rkCam.mode === 'video' ? 'true' : 'false'); }
  var shSheet = rkCamEl('cam-sheet');
  if (shSheet) {
    shSheet.classList.toggle('reg', (rkCamRegLive() || rkCam.purpose === 'doc') && rkCam.mode === 'photo');
    shSheet.classList.toggle('trans', !rkCamRegLive() && rkCam.purpose === 'trans' && rkCam.mode === 'photo');
    shSheet.classList.toggle('acc', !rkCamRegLive() && rkCam.purpose === 'accident' && rkCam.mode === 'photo');
    shSheet.classList.toggle('vid', rkCam.mode === 'video');
    shSheet.classList.toggle('reglive', rkCamRegLive());
  }
  /* v505 — 상단 용도 칩 중 지금 모드를 하나만 켜 둔다 */
  try {
    var _mc = document.querySelectorAll('#cam-modes .cam-mode');
    var _cp = rkCamRegLive() ? 'doc' : (rkCam.purpose || '');
    for (var _mi = 0; _mi < _mc.length; _mi++) {
      var _on = (_mc[_mi].getAttribute('data-p') || '') === _cp;
      _mc[_mi].classList.toggle('on', _on);
      _mc[_mi].setAttribute('aria-pressed', _on ? 'true' : 'false');
    }
  } catch (eMC) {}
  var ttl = rkCamEl('cam-title');
  if (ttl) ttl.textContent = rkCam.mode === 'video' ? ' 현장 동영상'
    : (rkCamRegLive() ? ' 등록증 카메라 — 말로 찍기'
    : (rkCam.purpose === 'doc' ? ' 문서 카메라 — 말로 찍기'
    : (rkCam.purpose === 'trans' ? ' 외국어·부품 번역 카메라'
    : (rkCam.purpose === 'object' ? ' 건물·사물 카메라'
    : (rkCam.purpose === 'accident' ? ' 사고현장 카메라' : ' 현장 카메라')))));
  var pre = !!rkCam.shot;
  /* v502 — 서류·등록증 카메라에서만 하단 자동초점·터치 안내 · v505 — 번역 카메라도 같은 안내 */
  var afh = rkCamEl('cam-af-hint');
  if (afh) afh.hidden = !((rkCam.purpose === 'doc' || rkCam.purpose === 'trans' || rkCamRegLive()) && rkCam.mode === 'photo' && !pre && !rkCam.noStream);
  var ctl = rkCamEl('cam-ctl');
  if (ctl) ctl.hidden = pre || rkCam.noStream;
  var sh = rkCamEl('cam-shutter');
  if (sh) {
    sh.disabled = !!rkCam.starting || !!rkCam.noStream;
    sh.classList.toggle('rec', recOn);
    sh.classList.toggle('wait', paused || !!rkCam.standby);
    if (rkCam.mode === 'video') sh.textContent = paused ? '▶ 계속 녹화' : (recOn ? ' 정지' : ' 녹화 시작');
    else sh.textContent = rkCam.starting ? '카메라 여는 중…' : ' 사진 찍기';
    sh.setAttribute('aria-label', rkCam.mode === 'video'
      ? (paused ? '일시정지한 녹화를 이어서 찍기' : (recOn ? '동영상 녹화 정지' : '동영상 녹화 시작'))
      : '사진 찍기');
  }
  var fl = rkCamEl('cam-flip');
  if (fl) fl.disabled = recOn || paused;
  var badge = rkCamEl('cam-rec-badge');
  if (badge) {
    badge.hidden = !(recOn || paused);
    badge.classList.toggle('paused', paused);
    var cap = rkCamEl('cam-rec-cap');
    if (cap) cap.textContent = paused ? ' 일시정지 · ' : '';
  }
  var vb = rkCamEl('cam-vbtn');
  if (vb) {
    vb.classList.toggle('on', !!rkCamVoice.on);
    vb.setAttribute('aria-pressed', rkCamVoice.on ? 'true' : 'false');
    /* v520 — 마이크가 실제로 열리기 전에는 '준비 중', 열린 뒤에는 '듣는 중' */
    vb.textContent = rkCamVoice.on
      ? (rkCamVoice.ready ? ' 듣는 중 · 지금 말씀하세요' : ' 마이크 준비 중…')
      : (rkCamVoice.switching ? ' 마이크 전환 중…' : ' 음성 촬영 대기');
  }
  rkCamActs(pre ? rkCam.shot.kind : (rkCam.noStream ? 'fallback' : ''));
  rkCamVoiceHint('');
  try { if (typeof rkCamDocPaintPill === 'function') rkCamDocPaintPill(); } catch (eDp) {}   /* v514 */
}
function rkCamMsg(ttl, tx, ico) {
  var box = rkCamEl('cam-msg'), t = rkCamEl('cam-msg-ttl'), x = rkCamEl('cam-msg-tx'), i = rkCamEl('cam-msg-ico');
  if (!box) return;
  if (!ttl) { box.hidden = true; return; }
  if (t) t.textContent = ttl;
  if (x) x.textContent = tx || '';
  if (i) i.textContent = ico || '';
  box.hidden = false;
  box.style.background = '';
}
function rkCamFallback(ttl, tx) {
  rkCam.noStream = true;
  rkCam.starting = false;
  var v = rkCamEl('cam-video');
  if (v) { try { v.pause(); } catch (e) {} }
  rkCamMsg(ttl, tx, '');
  rkCamPaint();
}
var rkCamAf = {mode: '', at: 0, back: 0, bound: false};
function rkCamAfTrack() {
  try {
    var st = rkCam.stream;
    var ts = (st && st.getVideoTracks) ? st.getVideoTracks() : [];
    return (ts && ts.length) ? ts[0] : null;
  } catch (e) { return null; }
}
function rkCamAfModes(t) {
  try {
    if (!t || !t.getCapabilities) return null;
    var c = t.getCapabilities();
    var f = c && c.focusMode;
    return (f && f.length) ? f : null;
  } catch (e) { return null; }
}
function rkCamAfApply(mode, pt) {
  var t = rkCamAfTrack();
  var modes = rkCamAfModes(t);
  if (!t || !modes || modes.indexOf(mode) < 0) return false;
  var adv = {focusMode: mode};
  if (pt) { try { adv.pointsOfInterest = [pt]; } catch (e0) {} }
  var plain = function () {
    try {
      var p2 = t.applyConstraints({advanced: [{focusMode: mode}]});
      if (p2 && p2['catch']) p2['catch'](function () {});
      rkCamAf.mode = mode; rkCamAf.at = Date.now();
    } catch (e2) {}
  };
  try {
    var p = t.applyConstraints({advanced: [adv]});
    if (p && p.then) {
      p.then(function () { rkCamAf.mode = mode; rkCamAf.at = Date.now(); })['catch'](function () { if (pt) plain(); });
    } else { rkCamAf.mode = mode; rkCamAf.at = Date.now(); }
    return true;
  } catch (e) { if (pt) plain(); return false; }
}
function rkCamAfAuto() {
  if (rkCamAf.back) { try { clearTimeout(rkCamAf.back); } catch (e) {} rkCamAf.back = 0; }
  return rkCamAfApply('continuous');
}
function rkCamAfRing(lx, ly) {
  var st = rkCamEl('cam-stage');
  if (!st) return;
  try {
    var d = document.createElement('span');
    d.className = 'cam-af-ring';
    d.style.left = Math.round(lx) + 'px';
    d.style.top = Math.round(ly) + 'px';
    st.appendChild(d);
    setTimeout(function () { try { st.removeChild(d); } catch (e) {} }, 1000);
  } catch (e) {}
}
function rkCamAfTap(lx, ly, nx, ny) {
  var pt = {x: Math.min(1, Math.max(0, nx)), y: Math.min(1, Math.max(0, ny))};
  var hit = rkCamAfApply('single-shot', pt);
  /* single-shot 을 지원하지 않는 기기 — 연속 자동초점을 한 번 다시 걸어 초점을 잡게 한다 */
  if (!hit) hit = rkCamAfApply('continuous', pt);
  if (hit) rkCamAfRing(lx, ly);
  if (rkCamAf.back) { try { clearTimeout(rkCamAf.back); } catch (e) {} }
  /* 한 번 잡은 초점은 3.5초 뒤 연속 자동초점으로 되돌린다 */
  if (rkCamAfModes(rkCamAfTrack())) {
    rkCamAf.back = setTimeout(function () { rkCamAf.back = 0; rkCamAfApply('continuous'); }, 3500);
  }
  return hit;
}
function rkCamAfBind() {
  var st = rkCamEl('cam-stage');
  if (!st || rkCamAf.bound) return;
  rkCamAf.bound = true;
  st.addEventListener('click', function (ev) {
    if (!rkCamIsOpen() || rkCam.shot || rkCam.starting || rkCam.noStream) return;
    if (rkCam.rec && rkCam.rec.state === 'recording') return;
    try { rkCamTouch(); } catch (e0) {}   /* 터치도 활동으로 쳐서 45초 자동 닫기로 끊기지 않게 */
    var r = st.getBoundingClientRect();
    if (!r.width || !r.height) return;
    var lx = ev.clientX - r.left, ly = ev.clientY - r.top;
    rkCamAfTap(lx, ly, lx / r.width, ly / r.height);
  }, {passive: true});
}
function rkCamStopStream() {
  var st = rkCam.stream;
  rkCam.stream = null;
  if (st) {
    try { st.getTracks().forEach(function (t) { try { t.stop(); } catch (e) {} }); } catch (e) {}
  }
  var v = rkCamEl('cam-video');
  if (v) { try { v.pause(); v.srcObject = null; } catch (e) {} }
}
function rkCamStart(noAudio) {
  var vidi = rkCamEl('cam-video');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    rkCamFallback('이 브라우저는 카메라를 직접 열 수 없어요.', '아래  기기 카메라로 폰 카메라 앱을 열어 찍으시면 됩니다.');
    return;
  }
  /* 음성 촬영 대기 중에는 마이크를 녹화에 잡지 않는다 — SpeechRecognition 과 충돌하지 않게 */
  var wantAudio = (rkCam.mode === 'video' && !rkCamVoice.on && !noAudio);
  if (rkCam.stream && rkCam.audioOn === wantAudio && !rkCam.noStream) return;
  rkCamStopStream();
  rkCam.starting = true;
  rkCam.noStream = false;
  rkCam.audioOn = wantAudio;
  if (vidi) vidi.hidden = false;
  rkCamPaint();
  /* v64(#28100) — 카메라가 늦게 열려도 셔터가 잠긴 채로 남지 않게 4.5초 뒤 풀어 준다 */
  (function () {
    var s0 = rkCam.starting;
    setTimeout(function () {
      if (rkCam.starting === s0 && rkCam.starting) { rkCam.starting = false; rkCamPaint(); }
    }, 4500);
  })();
  var c = { video: { facingMode: { ideal: rkCam.facing } }, audio: wantAudio ? RK_MIC_CONSTRAINTS : false };
  var ok = function (st) {
    rkCam.stream = st;
    rkCam.starting = false;
    rkCam.noStream = false;
    if (vidi) {
      vidi.hidden = false;
      try {
        vidi.srcObject = st;
        var p = vidi.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e) {}
    }
    rkCamMsg('');
    rkCamPaint();
    try { rkCamAfBind(); } catch (eB) {}
    try { rkCamAfAuto(); } catch (eAf) {}   /* v502 — 카메라가 열리면 연속 자동초점 */
  };
  var fail = function (err) {
    if (wantAudio) { rkCamStart(true); return; }   /* 마이크가 막혔으면 소리 없이 다시 */
    rkCam.starting = false;
    rkCam.stream = null;
    var n = (err && err.name) || '';
    var ic = (rkCam.mode === 'video') ? '' : '';   /* 동영상 모드면 기기 카메라도  */
    if (n === 'NotAllowedError' || n === 'SecurityError' || n === 'PermissionDeniedError') {
      rkCamFallback('카메라 권한이 꺼져 있어요.', '브라우저 주소창 옆 자물쇠(사이트 설정)에서 카메라를 허용한 뒤 다시 열어 주세요. 바로 찍으시려면 아래 ' + ic + ' 기기 카메라 버튼을 쓰셔도 됩니다.');
    } else if (n === 'NotFoundError' || n === 'DevicesNotFoundError' || n === 'OverconstrainedError') {
      rkCamFallback('이 기기에서 카메라를 찾지 못했어요.', '아래 ' + ic + ' 기기 카메라 버튼으로 폰 카메라 앱을 열어 찍어 주세요.');
    } else if (n === 'NotReadableError' || n === 'TrackStartError') {
      rkCamFallback('카메라를 다른 앱이 쓰고 있어요.', '카메라·영상통화 앱을 닫고 다시 열어 보시거나, 아래 ' + ic + ' 기기 카메라 버튼을 눌러 주세요.');
    } else {
      rkCamFallback('카메라를 열지 못했어요.', '앱 안(미니앱)에서는 실시간 카메라가 막혀 있을 수 있어요. 아래 ' + ic + ' 기기 카메라 버튼으로 찍어 주세요.');
    }
  };
  try {
    var pr = navigator.mediaDevices.getUserMedia(c);
    if (pr && pr.then) pr.then(ok).catch(fail);
    else ok(pr);
  } catch (e) { fail(e); }
}
function rkCamFlip() {
  if (rkCam.rec && (rkCam.rec.state === 'recording' || rkCam.rec.state === 'paused')) {
    setToast('녹화 중에는 카메라를 바꿀 수 없어요.  정지 후 바꿔 주세요.');
    return;
  }
  rkCam.facing = (rkCam.facing === 'environment') ? 'user' : 'environment';
  rkCam.stream = null;
  rkCamStart();
  setToast(rkCam.facing === 'user' ? ' 전면 카메라' : ' 후면 카메라');
}
function rkCamMode(mode) {
  var m = (mode === 'video') ? 'video' : 'photo';
  if (rkCam.rec && (rkCam.rec.state === 'recording' || rkCam.rec.state === 'paused')) {
    setToast('녹화 중에는 모드를 바꿀 수 없어요.  정지 후 바꿔 주세요.');
    return;
  }
  var wasShot = !!rkCam.shot;
  /* v64(#28100) — 미리보기 중이면 먼저 방금 컷을 닫고 라이브 화면으로 되돌린다 */
  if (wasShot) { try { rkCamClearShot(); } catch (e) {} }
  if (rkCam.mode === m && !wasShot) return;
  rkCam.mode = m;
  rkCam.standby = false;
  rkCam.starting = false;
  rkCamPaint();
  /* v64(#28100) — 모드를 바꿀 때 카메라를 껐다 켜지 않는다(권한 팝업·검은 화면 없이 바로 전환).
     동영상에서 소리도 함께 담으려면 지금 화면에 마이크만 얹는다(실패하면 소리 없이 녹화). */
  if (!rkCam.stream || rkCam.noStream) {
    rkCamStart();
  } else {
    var vv = rkCamEl('cam-video');
    if (vv) {
      try { vv.hidden = false; } catch (e) {}
      try { var pp = vv.play(); if (pp && pp['catch']) pp['catch'](function () {}); } catch (e) {}
    }
    if (m === 'video') { try { rkCamTryAddAudio(); } catch (e) {} }
  }
  rkCamVoiceHint('');
  try { rkCamTouch(); } catch (e) {}
  setToast(m === 'video' ? ' 동영상 모드 —  녹화 시작을 누르세요.' : ' 사진 모드 —  사진 찍기를 누르세요.');
}
function rkCamTryAddAudio() {
  if (!rkCam.stream || rkCamVoice.on) return;
  var has = false;
  try { has = rkCam.stream.getAudioTracks().length > 0; } catch (e) {}
  if (has) { rkCam.audioOn = true; return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
  try {
    navigator.mediaDevices.getUserMedia(rkMicAudio()).then(function (st) {
      if (!rkCam.stream) { try { st.getTracks().forEach(function (t) { t.stop(); }); } catch (e) {} return; }
      try {
        st.getAudioTracks().forEach(function (t) { rkCam.stream.addTrack(t); });
        rkCam.audioOn = true;
      } catch (e) {}
    })['catch'](function () { rkCam.audioOn = false; });
  } catch (e) {}
}
function rkCamFlash() {
  var st = rkCamEl('cam-stage');
  if (!st) return;
  try {
    var fl = document.createElement('span');
    fl.style.cssText = 'position:absolute;inset:0;background:#fff;opacity:.85;pointer-events:none;transition:opacity .28s ease;z-index:5';
    st.appendChild(fl);
    setTimeout(function () { fl.style.opacity = '0'; }, 30);
    setTimeout(function () { try { st.removeChild(fl); } catch (e) {} }, 380);
  } catch (e) {}
}
function rkCamShoot() {
  rkCamTouch();                                  /* v64(#28065) — 촬영도 활동으로 친다 */
  if (rkCam.standby) { rkCam.standby = false; rkCamPaint(); }
  if (rkCam.mode === 'video') {
    var st = rkCam.rec ? rkCam.rec.state : '';
    if (st === 'recording') { rkCamRecStop(); return; }
    if (st === 'paused') { rkCamRecResume(); return; }
    rkCamRecStart();
    return;
  }
  if (rkCam.shot) return;
  if (rkCam.noStream) { setToast('카메라가 열리지 않아  기기 카메라로 찍어 주세요.'); return; }
  var v = rkCamEl('cam-video');
  if (!v || !v.videoWidth) { setToast('카메라 화면을 준비하고 있어요. 잠시 후 다시 눌러 주세요.'); return; }
  var cv = rkCamEl('cam-canvas');
  if (!cv) return;
  var w = v.videoWidth, h = v.videoHeight, max = 1600;
  var sc = Math.min(1, max / Math.max(w, h));
  w = Math.max(1, Math.round(w * sc));
  h = Math.max(1, Math.round(h * sc));
  cv.width = w; cv.height = h;
  var ctx = cv.getContext('2d');
  if (!ctx) { setToast('사진을 담지 못했어요. 다시 찍어 주세요.'); return; }
  try { ctx.drawImage(v, 0, 0, w, h); } catch (e) { setToast('사진을 담지 못했어요. 다시 찍어 주세요.'); return; }
  /* v70(#29681 보너스) — 타임마크가 없는 깨끗한 원본도 함께 담아 둔다.
     미리보기에서 타임마크를 켜고 끄면 다시 찍지 않고 이 원본에서 바로 다시 만든다. */
  try { rkCam.rawShot = { url: cv.toDataURL('image/jpeg', 0.92), w: w, h: h }; } catch (eRaw) { rkCam.rawShot = null; }
  /* v69(#29348) — 타임마크 ON 이면 여기서 바로 새긴다(저장·공유·문자 모두 박힌 채로 나간다) */
  var stamped = false;
  if (wmOn && !rkCamRegLive()) {
    try { wmDrawMark(ctx, w, h, rkCamWm.place); stamped = true; } catch (eW) { stamped = false; }
  }
  rkCamFlash();
  try { if (navigator.vibrate) navigator.vibrate(20); } catch (e) {}
  var name = '렉카연대_현장사진_' + rkCamStamp() + '.jpg';
  var take = function (blob) {
    if (!blob) { setToast('사진을 담지 못했어요. 다시 찍어 주세요.'); return; }
    var file = null;
    try { file = new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() }); } catch (e) { file = null; }
    if (!file) { try { blob.name = name; file = blob; } catch (e2) { file = blob; } }
    /* v510 — 촬영 즉시 폰 갤러리(다운로드)에도 한 벌 저장한다 (기본 동작, 끄는 토글 없음) */
    try { rkCamAutoSave(blob, '.jpg'); } catch (eS) {}
    rkCamUsePhoto(file, name, stamped);
  };
  if (cv.toBlob) cv.toBlob(take, 'image/jpeg', 0.9);
  else {
    try {
      var d = cv.toDataURL('image/jpeg', 0.9);
      var bin = atob(d.split(',')[1]), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      take(new Blob([arr], { type: 'image/jpeg' }));
    } catch (e) { setToast('사진을 담지 못했어요. 다시 찍어 주세요.'); }
  }
}
var RK_CRF = { l: 0.04, r: 0.04, t: 0.09, b: 0.16 };
var RK_DOC_WARM_MS = 2500;
var RK_DOC_MIN_MEAN = 28;
var RK_DOC_MIN_CONTRAST = 24;
var RK_DOC_MIN_STRONG = 0.012;
var RK_DOC_MIN_CENTER = 96;
var RK_DOC_MIN_BRIGHT = 0.42;
var RK_DOC_MIN_CENTER_DIFF = 12;
var RK_DOC_MIN_STRONG_C = 0.020;
var RK_DOC_MIN_INK = 0.004;
var RK_DOC_MAX_INK = 0.30;
var RK_DOC_MAX_CHROMA = 58;
var RK_DOC_MAX_MOTION = 0.025;
var RK_DOC_STABLE_N = 6;
var rkCamDoc = {
  t: null, cv: null, ctx: null, prev: null,
  auto: true, ready: false, stab: 0, cd: 0, busy: false, shots: 0, warmAt: 0,
  mean: 0, contrast: 0, edges: 0, strong: 0, motion: 1,
  centerMean: 0, bright: 0, centerDiff: 0, strongC: 0, chroma: 0, why: ''
};
try { rkCamDoc.auto = (localStorage.getItem('rk24_cam_auto') !== '0'); } catch (eCA) {}
function rkCamDocOn() {
  try {
    if (!rkCamIsOpen() || rkCam.mode !== 'photo') return false;
    if (rkCam.shot || rkCam.noStream || rkCam.starting) return false;
    if (rkCam.rec && rkCam.rec.state !== 'inactive') return false;
    return !!(rkCamRegLive() || rkCam.purpose === 'doc');
  } catch (e) { return false; }
}
function rkCamDocStart() {
  rkCamDocStop();
  /* v578 — 카메라를 켜자마자(초점·노출이 잡히기 전 어둡거나 흔들린 화면) 바로 찍히던 문제: 2.5초 워밍업 */
  rkCamDoc.warmAt = Date.now() + RK_DOC_WARM_MS;
  try { rkCamDoc.t = setInterval(rkCamDocTick, 150); } catch (e) { rkCamDoc.t = null; }
  rkCamDocPaintPill();
}
function rkCamDocStop() {
  if (rkCamDoc.t) { try { clearInterval(rkCamDoc.t); } catch (e) {} rkCamDoc.t = null; }
  rkCamDocReset();
  rkCamDocPaintPill();
}
function rkCamDocReset() {
  rkCamDoc.stab = 0;
  rkCamDoc.prev = null;
  rkCamDoc.motion = 1;
  if (rkCamDoc.ready || rkCamDoc.stab) rkCamDocSetReady(false);
}
function rkCamDocSetReady(on) {
  on = !!on;
  if (rkCamDoc.ready === on) return;   /* 이미 그 상태 — 150ms 마다 화면을 다시 쓰지 않는다 */
  rkCamDoc.ready = on;
  var f = rkCamEl('cam-reg-frame');
  if (f) { try { f.classList.toggle('ready', !!on); } catch (e) {} }
  var tx = rkCamEl('cam-frame-tx');
  if (tx) {
    if (on) tx.textContent = ' 문서 인식됨 · 흔들리지 않게 잠깐 고정!';
    else { try { rkCamApplyPurpose(); } catch (e2) { tx.textContent = '등록증을 프레임 안에 맞춰 주세요'; } }
  }
}
function rkCamAutoToggle(quiet) {
  rkCamDoc.auto = !rkCamDoc.auto;
  try { localStorage.setItem('rk24_cam_auto', rkCamDoc.auto ? '1' : '0'); } catch (e) {}
  rkCamDocReset();
  rkCamDocPaintPill();
  if (!quiet) {
    try {
      setToast(rkCamDoc.auto
        ? ' 자동촬영 ON — 서류를 프레임에 맞추고 1초만 가만히 있으면 초록 테두리와 함께 자동으로 찍힙니다.'
        : ' 자동촬영 OFF —  사진 찍기 또는 “사진 찍어”·“찰칵”으로 찍으세요.');
    } catch (e2) {}
  }
  return rkCamDoc.auto;
}
function rkCamDocPaintPill() {
  var b = rkCamEl('cam-auto-pill');
  var on = false;
  try { on = rkCamDocOn(); } catch (e) { on = false; }
  if (b) {
    b.hidden = !on;
    b.classList.toggle('on', !!rkCamDoc.auto);
    b.setAttribute('aria-pressed', rkCamDoc.auto ? 'true' : 'false');
    b.textContent = rkCamDoc.auto ? ' 자동촬영 ON' : ' 자동촬영 OFF';
  }
  if (!on && rkCamDoc.ready) rkCamDocSetReady(false);
  return on;
}
function rkCamDocSample() {
  var v = rkCamEl('cam-video'), st = rkCamEl('cam-stage');
  if (!v || !st || !v.videoWidth || !v.videoHeight) return null;
  var W = 160, H = 120;
  if (!rkCamDoc.cv) {
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var c1 = null;
    try { c1 = cv.getContext('2d', { willReadFrequently: true }); } catch (e0) { c1 = null; }
    if (!c1) { try { c1 = cv.getContext('2d'); } catch (e1) { c1 = null; } }
    if (!c1) return null;
    rkCamDoc.cv = cv; rkCamDoc.ctx = c1;
  }
  var ctx = rkCamDoc.ctx;
  if (!ctx) return null;
  var sr = null;
  try { sr = st.getBoundingClientRect(); } catch (e2) { sr = null; }
  if (!sr || !sr.width || !sr.height) return null;
  var vw = v.videoWidth, vh = v.videoHeight;
  /* 영상은 object-fit: cover 로 잘려 보인다 — 화면 좌표를 영상 픽셀로 되돌린다 */
  var sc = Math.max(sr.width / vw, sr.height / vh);
  if (!sc || !isFinite(sc)) return null;
  var ox = (sr.width - vw * sc) / 2, oy = (sr.height - vh * sc) / 2;
  var x0 = (sr.width * RK_CRF.l - ox) / sc, y0 = (sr.height * RK_CRF.t - oy) / sc;
  var x1 = (sr.width * (1 - RK_CRF.r) - ox) / sc, y1 = (sr.height * (1 - RK_CRF.b) - oy) / sc;
  x0 = Math.max(0, Math.min(vw - 4, x0)); y0 = Math.max(0, Math.min(vh - 4, y0));
  x1 = Math.min(vw, Math.max(x0 + 4, x1)); y1 = Math.min(vh, Math.max(y0 + 4, y1));
  try { ctx.drawImage(v, x0, y0, x1 - x0, y1 - y0, 0, 0, W, H); } catch (e3) { return null; }
  var img = null;
  try { img = ctx.getImageData(0, 0, W, H); } catch (e4) { return null; }
  var d = img.data, n = W * H, i, g = new Uint8ClampedArray(n), sum = 0;
  for (i = 0; i < n; i++) {
    var p = i * 4;
    var y = (d[p] * 77 + d[p + 1] * 151 + d[p + 2] * 28) >> 8;
    g[i] = y; sum += y;
  }
  /* 흔들림 — 직전 프레임과의 평균 차이(픽셀을 하나 건너 계산해 가볍게) */
  var motion = 1;
  if (rkCamDoc.prev && rkCamDoc.prev.length === n) {
    var s2 = 0, c2 = 0;
    for (i = 0; i < n; i += 2) { s2 += Math.abs(g[i] - rkCamDoc.prev[i]); c2++; }
    motion = c2 ? (s2 / c2 / 255) : 1;
  }
  rkCamDoc.prev = g;
  var st2 = rkCamDocStats(g, W, H, d);
  st2.motion = motion;
  return st2;
}
function rkCamDocStats(g, W, H, d) {
  var n = W * H, i;
  var sum = 0;
  for (i = 0; i < n; i++) sum += g[i];
  var mean = sum / n, vsum = 0;
  for (i = 0; i < n; i++) { var dv = g[i] - mean; vsum += dv * dv; }
  var contrast = Math.sqrt(vsum / n);
  var eSum = 0, strong = 0, cnt = 0;
  for (var yy = 0; yy < H - 1; yy++) {
    var row = yy * W;
    for (var xx = 0; xx < W - 1; xx++) {
      var k = row + xx;
      var gm = Math.abs(g[k] - g[k + 1]) + Math.abs(g[k] - g[k + W]);
      eSum += gm; cnt++;
      if (gm > 40) strong++;
    }
  }
  var edges = cnt ? (eSum / cnt / 255) : 0;
  var strongFrac = cnt ? (strong / cnt) : 0;
  /* 가운데 영역(가로·세로 각 18~82%)과 그 바타리 — 초점이 맞은 곳은 거의 항상 가운데다 */
  var cx0 = Math.round(W * 0.18), cx1 = Math.round(W * 0.82);
  var cy0 = Math.round(H * 0.18), cy1 = Math.round(H * 0.82);
  var cSum = 0, cN = 0, bSum = 0, bN = 0, bright = 0, chroma = 0, cEdgeStrong = 0, cEdgeN = 0;
  var cList = new Int32Array(n), cLen = 0;
  for (var y2 = 0; y2 < H - 1; y2++) {
    for (var x2 = 0; x2 < W - 1; x2++) {
      var k2 = y2 * W + x2, v = g[k2];
      var inC = (x2 >= cx0 && x2 < cx1 && y2 >= cy0 && y2 < cy1);
      if (inC) {
        cSum += v; cN++;
        cList[cLen++] = k2;
        if (v >= 118) bright++;
        if (d) {
          var pp = k2 * 4, r = d[pp], gg = d[pp + 1], bb = d[pp + 2];
          chroma += Math.max(r, gg, bb) - Math.min(r, gg, bb);
        }
        var gm2 = Math.abs(v - g[k2 + 1]) + Math.abs(v - g[k2 + W]);
        cEdgeN++;
        if (gm2 > 40) cEdgeStrong++;
      } else { bSum += v; bN++; }
    }
  }
  var centerMean = cN ? (cSum / cN) : 0;
  var borderMean = bN ? (bSum / bN) : centerMean;
  /* 글자·선(잉크) — 종이 바탕에서 확실히 어두운 화소의 비율. 종이는 바탕이 밝고 글씨만 어둡고,
     이부·천은 무늬가 전반적으로 비슷해서 이 비율이 0에 가깝다(바탕 밝기에 따라 기준을 따라가게 잡았다). */
  var inkCut = Math.max(55, centerMean - 72), ink = 0;
  for (var ci = 0; ci < cLen; ci++) { if (g[cList[ci]] <= inkCut) ink++; }
  ink = cN ? (ink / cN) : 0;
  return {
    mean: mean, contrast: contrast, edges: edges, strong: strongFrac,
    centerMean: centerMean, borderMean: borderMean, centerDiff: centerMean - borderMean,
    bright: cN ? (bright / cN) : 0, chroma: cN ? (chroma / cN) : 0,
    strongC: cEdgeN ? (cEdgeStrong / cEdgeN) : 0, ink: ink
  };
}
function rkCamDocDecide(s) {
  var why = [];
  if (!s) return { hasDoc: false, why: 'no-sample' };
  if (s.mean < RK_DOC_MIN_MEAN) why.push('어두움');
  if (s.contrast < RK_DOC_MIN_CONTRAST) why.push('무늬없음');
  if (s.strong < RK_DOC_MIN_STRONG) why.push('선없음');
  if (s.centerMean < RK_DOC_MIN_CENTER) why.push('가운데어두움');
  if (s.bright < RK_DOC_MIN_BRIGHT) why.push('밝은용지적음');
  if (s.strongC < RK_DOC_MIN_STRONG_C) why.push('가운데글자없음');
  if (s.ink < RK_DOC_MIN_INK) why.push('글자없음');
  if (s.ink > RK_DOC_MAX_INK) why.push('어두운곳많음');
  if (s.chroma > RK_DOC_MAX_CHROMA) why.push('색강함');
  /* 가운데가 테두리보다 밝아야 한다 — 단, 용지가 프레임을 거의 채웠으면(밝은 비율 66% 이상) 테두리도 용지라
     차이가 거의 0 이므로 통과시킨다 */
  if (s.centerDiff < RK_DOC_MIN_CENTER_DIFF && s.bright < 0.66) why.push('배경과구분안됨');
  return { hasDoc: why.length === 0, why: why.join('·') };
}
function rkCamDocTick() {
  if (!rkCamDocPaintPill()) { rkCamDocReset(); return; }   /* 화면이 문서·등록증 카메라가 아니면 쉰다 */
  if (!rkCamDoc.auto) { rkCamDocReset(); return; }
  if (rkCamDoc.busy || (rkCamDoc.cd && Date.now() < rkCamDoc.cd)) return;
  try {
    if (document.hidden) { rkCamDocReset(); return; }
  } catch (eh) {}
  /* v578 — 카메라를 켜고 2.5초는 워밍업(초점·노출이 잡히기 전) — 이 동안은 재지도 찍지도 않는다 */
  if (rkCamDoc.warmAt && Date.now() < rkCamDoc.warmAt) {
    rkCamDoc.stab = 0;
    rkCamDocSetReady(false);
    return;
  }
  var s = rkCamDocSample();
  if (!s) { rkCamDocReset(); return; }
  rkCamDoc.mean = s.mean; rkCamDoc.contrast = s.contrast;
  rkCamDoc.edges = s.edges; rkCamDoc.strong = s.strong; rkCamDoc.motion = s.motion;
  rkCamDoc.centerMean = s.centerMean; rkCamDoc.bright = s.bright;
  rkCamDoc.centerDiff = s.centerDiff; rkCamDoc.strongC = s.strongC; rkCamDoc.chroma = s.chroma;
  var judge = rkCamDocDecide(s);
  var hasDoc = judge.hasDoc;
  rkCamDoc.why = judge.why;
  var still = (s.motion <= RK_DOC_MAX_MOTION);
  /* 문서가 보이면 곧바로 초록 테두리(아직 흔들려도 “인식됨”은 보여 준다)
     아주 짧은 흔들림(손떨림 한 번)에 처음부터 다시 세지 않게 두 칸만 깎는다 */
  rkCamDocSetReady(hasDoc);
  if (hasDoc && still) rkCamDoc.stab++;
  else rkCamDoc.stab = hasDoc ? Math.max(0, rkCamDoc.stab - 2) : 0;
  if (rkCamDoc.stab >= RK_DOC_STABLE_N) {
    rkCamDoc.stab = 0;
    rkCamDocFire();
  }
}
function rkCamDocFire() {
  if (rkCamDoc.busy) return;
  rkCamDoc.busy = true;
  rkCamDoc.cd = Date.now() + 2600;
  rkCamDoc.shots++;
  rkCamDocSetReady(false);
  try { rkCamDoc.stab = 0; rkCamDoc.prev = null; } catch (e) {}
  try {
    if (navigator.vibrate) navigator.vibrate([12, 40, 18]);
  } catch (e2) {}
  try { rkCamShoot(); } catch (e3) {}
  setTimeout(function () {
    rkCamDoc.busy = false;
    rkCamDoc.prev = null;
    rkCamDocPaintPill();
  }, 900);
}
function rkCamUsePhoto(file, name, stamped) {
  /* v496 — '사진 한 장으로 업체·고객등록'으로 연 카메라면 사진을 등록증 OCR 로 바로 넘긴다 */
  if (rkCamRegLive()) {
    rkCamRegOff();
    try { rkCamVoiceStop(); } catch (eR0) {}
    try { rkCamClose(); } catch (eR1) {}
    try { setToast(' 사진을 읽어 등록증을 자동으로 채우는 중…'); } catch (eR2) {}
    try { rkOcrRun(file, 'partner', 'auto'); } catch (eR3) {}
    return;
  }
  var url = '';
  try { url = URL.createObjectURL(file); } catch (e) {}
  var seq = ++rkCam.seq;
  rkCamShot({ kind: 'photo', file: file, blob: file, url: url, name: name || '현장사진.jpg', stamped: !!stamped });
  /* 이미 캔버스에 타임마크를 새겼으면(또는 타임마크 OFF) 다시 새기지 않는다 */
  if (stamped) {
    photoFiles = [file];
    try { rkCam.bub = showPhotoBubble([file], true); } catch (e2) {}
    try { stopSpeaking(); } catch (e3) {}
    setToast(' 타임마크를 새겨 담았어요.');
    rkCamPaint();
    return;
  }
  if (!wmOn) {
    photoFiles = [file];
    try { rkCam.bub = showPhotoBubble([file], false); } catch (e2b) {}
    try { stopSpeaking(); } catch (e3b) {}
    setToast(' 사진을 담았어요.');
    rkCamPaint();
    return;
  }
  setToast('사진에 촬영 시각·위치를 새기는 중…');
  try {
    wmStampPhotos([file], function (out) {
      if (seq !== rkCam.seq) return;                /* 그사이 삭제·다시 찍기 — 말풍선을 만들지 않는다 */
      var got = 0;
      for (var i = 0; i < out.length; i++) if (out[i]) got++;
      try { if (rkCam.shot) rkCam.shot.stamped = got > 0; } catch (eSt) {}
      photoFiles = out;
      try { rkCam.bub = showPhotoBubble(out, got > 0, got < out.length); } catch (e) {}
      try { stopSpeaking(); } catch (e) {}          /* 창이 떠 있으니 읽지 않는다 */
      setToast(got > 0 ? ' 사진에 촬영 시각·위치를 새겼어요.' : ' 사진을 담았어요.');
      rkCamPaint();
    });
  } catch (e) {
    photoFiles = [file];
    try { rkCam.bub = showPhotoBubble([file], false); } catch (e2) {}
    setToast(' 사진을 담았어요.');
  }
}
var rkCamWmSeq = 0;
function rkCamWmRestamp() {
  var shot = rkCam.shot, raw = rkCam.rawShot;
  if (!shot || shot.kind !== 'photo' || !raw || !raw.url) return false;
  if (!!shot.stamped === !!wmOn) return false;         /* 이미 그 상태 — 다시 만들지 않는다 */
  var id = ++rkCamWmSeq;
  var img = new Image();
  img.onload = function () {
    if (id !== rkCamWmSeq || rkCam.shot !== shot) return;
    var cvs = document.createElement('canvas');
    cvs.width = Math.max(1, raw.w); cvs.height = Math.max(1, raw.h);
    var ctx = cvs.getContext('2d');
    if (!ctx) return;
    try { ctx.drawImage(img, 0, 0, cvs.width, cvs.height); } catch (e) { return; }
    if (wmOn) { try { wmDrawMark(ctx, cvs.width, cvs.height, rkCamWm.place); } catch (e2) {} }
    var done = function (blob) {
      if (!blob || id !== rkCamWmSeq || rkCam.shot !== shot) return;
      var name = shot.name || ('렉카연대_현장사진_' + rkCamStamp() + '.jpg');
      var file = null;
      try { file = new File([blob], name, { type: 'image/jpeg', lastModified: Date.now() }); } catch (e3) { file = blob; }
      var oldUrl = shot.url, url = '';
      try { url = URL.createObjectURL(file); } catch (e4) {}
      shot.file = file; shot.blob = file; shot.stamped = !!wmOn;
      if (url) shot.url = url;
      var pi = rkCamEl('cam-shot-img');
      if (pi && url) pi.src = url;
      photoFiles = [file];
      var b = rkCam.bub;
      if (b) {
        try { b._photoFiles = [file]; } catch (e5) {}
        var im = b.querySelector ? b.querySelector('.ph-strip img') : null;
        if (im && url) im.src = url;
        var nt = b.querySelector ? b.querySelector('.ph-note') : null;
        if (nt) {
          nt.textContent = '현장 사진 1장 준비 완료!\n'
            + (wmOn ? ' 촬영 시각·위치·렉카연대 번호를 사진에 새겼어요.'
                    : ' 타임마크 없이 깨끗한 원본 그대로 담았어요.')
            + '\n차종·현장 상황을 적으면 사진과 함께 전송돼요.';
        }
        try { rkMediaRemember({ kind: 'photo', file: file, name: name, bub: b }); } catch (e6) {}
      }
      if (oldUrl && url && oldUrl !== url) {
        setTimeout(function () { try { URL.revokeObjectURL(oldUrl); } catch (e7) {} }, 5000);
      }
      try { rkCamTouch(); } catch (e8) {}
      setToast(wmOn ? ' 타임마크를 켜서 사진을 다시 담았어요 — 다시 찍지 않아도 돼요.'
                    : ' 타임마크를 꺼서 깨끗한 원본으로 바꿨어요 — 다시 찍지 않아도 돼요.');
    };
    if (cvs.toBlob) cvs.toBlob(done, 'image/jpeg', 0.9);
    else {
      try {
        var d = cvs.toDataURL('image/jpeg', 0.9), bin = atob(d.split(',')[1]), arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        done(new Blob([arr], { type: 'image/jpeg' }));
      } catch (e9) {}
    }
  };
  img.src = raw.url;
  return true;
}
function rkCamRecMime() {
  var list = ['video/mp4;codecs=avc1.42E01E', 'video/mp4', 'video/webm;codecs=vp9,opus',
              'video/webm;codecs=vp8,opus', 'video/webm'];
  if (!window.MediaRecorder) return '';
  if (!window.MediaRecorder.isTypeSupported) return '';
  for (var i = 0; i < list.length; i++) {
    try { if (window.MediaRecorder.isTypeSupported(list[i])) return list[i]; } catch (e) {}
  }
  return '';
}
function rkCamVideoExt(mime) {
  var m = String(mime || '').split(';')[0].toLowerCase();
  if (/mp4/.test(m)) return '.mp4';
  if (/ogg/.test(m)) return '.ogv';
  return '.webm';
}
function rkCamRecStart() {
  rkCamTouch();
  if (!rkCam.stream) { setToast('카메라가 열리지 않아  기기 카메라로 녹화해 주세요.'); return; }
  if (!window.MediaRecorder) { setToast('이 브라우저는 동영상 녹화를 지원하지 않아요.  기기 카메라로 찍어 주세요.'); return; }
  if (rkCam.shot) rkCamClearShot();
  var mime = rkCamRecMime(), mr = null;
  /* v69(#29348) — 타임마크 ON 이면 합성 캔버스(captureStream)로 녹화해 영상 자체에 새긴다 */
  var comp = null;
  try { if (wmOn) comp = rkCamCompStart(); } catch (eC) { comp = null; }
  var recStream = comp || rkCam.stream;
  rkCam.stamped = !!comp;
  try { mr = mime ? new MediaRecorder(recStream, { mimeType: mime }) : new MediaRecorder(recStream); }
  catch (e) { try { mr = new MediaRecorder(recStream); } catch (e2) { mr = null; } }
  if (!mr && comp) {                                   /* 합성 스트림이 안 되면 원본으로 되돌린다 */
    try { rkCamCompStop(); } catch (e3c) {}
    recStream = rkCam.stream; rkCam.stamped = false;
    try { mr = mime ? new MediaRecorder(recStream, { mimeType: mime }) : new MediaRecorder(recStream); }
    catch (e4c) { try { mr = new MediaRecorder(recStream); } catch (e5c) { mr = null; } }
  }
  if (!mr) { setToast('녹화를 시작하지 못했어요.  기기 카메라로 찍어 주세요.'); return; }
  rkCam.chunks = [];
  rkCam.rec = mr;
  rkCam.recAt = Date.now();
  rkCam.pausedAt = 0;
  rkCam.pausedTotal = 0;
  rkCam.standby = false;
  mr.ondataavailable = function (ev) { if (ev && ev.data && ev.data.size) rkCam.chunks.push(ev.data); };
  mr.onstop = function () { rkCamRecDone(); };
  try { mr.start(1000); } catch (e3) { try { mr.start(); } catch (e4) {} }
  rkCamPaint();
  rkCamRecTick();
  try { rkBgmDuck('rec', true); } catch (e0) {}   /* v66 — 녹화 중에는 배경음악을 낮춘다 */
  try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) {}
  setToast((rkCam.audioOn ? ' 녹화를 시작했어요.' : ' 소리 없이 녹화를 시작했어요.')
    + '  정지 · “정지”·“잠깐”·“오케이”로도 조작');
}
function rkCamRecPause() {
  var mr = rkCam.rec;
  if (!mr || mr.state !== 'recording') return false;
  try { mr.pause(); } catch (e) { return false; }
  rkCam.pausedAt = Date.now();
  rkCamPaint();
  rkCamVoiceHint('');
  setToast(' 잠깐 멈췄어요. “계속”·“이어서”라고 말하거나 ▶ 버튼을 누르면 이어서 찍어요.');
  return true;
}
function rkCamRecResume() {
  var mr = rkCam.rec;
  if (!mr || mr.state !== 'paused') return false;
  try { mr.resume(); } catch (e) { return false; }
  if (rkCam.pausedAt) { rkCam.pausedTotal += (Date.now() - rkCam.pausedAt); rkCam.pausedAt = 0; }
  rkCamPaint();
  rkCamVoiceHint('');
  setToast('▶ 이어서 녹화하고 있어요.');
  return true;
}
function rkCamElapsed() {
  var end = rkCam.pausedAt ? rkCam.pausedAt : Date.now();
  return Math.max(0, end - rkCam.recAt - rkCam.pausedTotal);
}
function rkCamRecTick() {
  if (rkCam.recT) { clearInterval(rkCam.recT); rkCam.recT = null; }
  var tick = function () {
    var el = rkCamEl('cam-rec-time');
    var ms = rkCamElapsed();
    if (el) el.textContent = rkCamDur(ms);
    if (!rkCam.pausedAt && ms >= RK_CAM_MAX_MS && !(window.RK_SCHED && RK_SCHED.on && RK_SCHED.kind === 'cam')) {
      setToast('동영상은 한 번에 최대 2분까지 찍을 수 있어요.');
      rkCamRecStop();
    }
  };
  tick();
  rkCam.recT = setInterval(tick, 250);
}
function rkCamRecStop() {
  var mr = rkCam.rec;
  if (!mr) return;
  if (rkCam.recT) { clearInterval(rkCam.recT); rkCam.recT = null; }
  try { if (mr.state !== 'inactive') mr.stop(); } catch (e) {}
  setTimeout(function () { try { rkCamCompStop(); } catch (e2) {} }, 400);   /* v69 — 합성 정지 */
}
function rkCamRecDone() {
  if (rkCam.recT) { clearInterval(rkCam.recT); rkCam.recT = null; }
  var ms = rkCamElapsed();
  var mime = (rkCam.rec && rkCam.rec.mimeType) || rkCamRecMime() || 'video/webm';
  rkCam.rec = null;
  var blob = null;
  try { blob = new Blob(rkCam.chunks, { type: String(mime).split(';')[0] || 'video/webm' }); } catch (e) { blob = null; }
  rkCam.chunks = [];
  rkCam.pausedAt = 0;
  rkCam.pausedTotal = 0;
  rkCamPaint();
  try { rkBgmDuck('rec', false); } catch (e0) {}   /* v66 — 녹화가 끝나면 배경음악 복귀 */
  if (!blob || !blob.size) { setToast('녹화된 영상이 없어요. 다시 찍어 주세요.'); return; }
  var ext = rkCamVideoExt(mime);
  var name = '렉카연대_현장영상_' + rkCamStamp() + ext;
  var file = null;
  try { file = new File([blob], name, { type: String(mime).split(';')[0] || 'video/webm', lastModified: Date.now() }); }
  catch (e) { file = blob; }
  var url = '';
  try { url = URL.createObjectURL(blob); } catch (e) {}
  /* v510 — 녹화가 끝나면 영상도 폰 갤러리(다운로드)에 자동 저장한다 */
  try { rkCamAutoSave(blob, ext); } catch (eS) {}
  /* v557 — 예약 녹화의 중간 조각은 미리보기 창을 띄우지 않고 조용히 저장하고 이어서 찍는다 */
  var quietSeg = !!window._rkSchedQuietShot;
  if (quietSeg) {
    try { if (window.__rkStat) window.__rkStat('cam_video', '예약 녹화'); } catch (eQt) {}
    try { rkCamCompStop(); } catch (eQc) {}
    setToast(' 예약 녹화 — ' + rkCamDur(ms) + ' 조각을 저장했습니다. 이어서 녹화합니다.');
    return;
  }
  rkCamShot({ kind: 'video', file: file, blob: blob, url: url, name: name, mime: mime, durMs: ms });
  try { if (window.__rkStat) window.__rkStat('cam_video', '동영상'); } catch (e) {}
  try { rkCamCompStop(); } catch (eC) {}
  setToast(' 촬영 완료 · ' + rkCamDur(ms) + (rkCam.stamped ? ' · 타임마크 새김' : '')
    + ' —  영상 저장 |  공유로 보내세요.');
}
function rkCamShot(shot) {
  rkCam.shot = shot;
  try { rkMediaRemember(shot); } catch (e) {}   /* v65 — 방금 찍은 사진·영상을 기억해 둔다 */
  if (window._rkCamAutoTranslate && shot && shot.kind === 'photo' && shot.file) {
    window._rkCamAutoTranslate = false;
    setTimeout(function () { try { rkCamClose(); rkTranslateLastPhoto(shot.file); } catch (eTr) {} }, 250);
  }
  var wrap = rkCamEl('cam-shot-view');
  var img = rkCamEl('cam-shot-img');
  var vid = rkCamEl('cam-playback');
  var live = rkCamEl('cam-video');
  if (live) live.hidden = true;
  if (wrap) wrap.hidden = false;
  if (shot.kind === 'photo') {
    if (vid) { vid.hidden = true; try { vid.pause(); } catch (e) {} vid.removeAttribute('src'); }
    if (img) { img.hidden = false; img.src = shot.url; }
  } else {
    if (img) { img.hidden = true; img.removeAttribute('src'); }
    if (vid) {
      vid.hidden = false;
      try { vid.src = shot.url; vid.load(); } catch (e) {}
    }
  }
  rkCamMsg('');
  rkCamPaint();
  /* v519(#61408) — "찍어서 분석"처럼 촬영+분석을 한 번에 말했으면 미리보기가 준비된 지금 바로 레키 판독으로 넘어간다 */
  if (rkCamVoice.autoAsk) {
    rkCamVoice.autoAsk = false;
    if (shot && shot.kind === 'photo') {
      setTimeout(function () {
        try { if (rkCam.shot === shot) rkCamAskPhoto(); } catch (eA) {}
      }, 400);
    }
  }
}
function rkCamClearShot() {
  var shot = rkCam.shot;
  rkCam.shot = null;
  rkCam.rawShot = null;                 /* v70 — 원본 사본도 함께 버린다 */
  var wrap = rkCamEl('cam-shot-view');
  var img = rkCamEl('cam-shot-img');
  var vid = rkCamEl('cam-playback');
  var live = rkCamEl('cam-video');
  if (wrap) wrap.hidden = true;
  if (img) { img.hidden = true; img.removeAttribute('src'); }
  if (vid) { vid.hidden = true; try { vid.pause(); } catch (e) {} vid.removeAttribute('src'); }
  if (live) live.hidden = false;
  if (shot && shot.url) { try { URL.revokeObjectURL(shot.url); } catch (e) {} }
}
function rkCamDiscard(quiet) {
  var b = rkCam.bub;
  rkCam.seq++;                                   /* 스탬프가 늦게 끝나도 말풍선을 만들지 않는다 */
  if (b) {
    try {
      var bf = b._photoFiles || [];
      if (photoFiles && bf.length && photoFiles.length === bf.length && photoFiles[0] === bf[0]) photoFiles = [];
    } catch (e) {}
    try { b.remove(); } catch (e) {}
    rkCam.bub = null;
  }
  rkCamClearShot();
  rkCam.standby = false;
  if (!rkCam.stream && !rkCam.noStream) rkCamStart();
  rkCamPaint();
  rkCamVoiceHint('');
  if (!quiet) setToast(' 방금 찍은 것을 지우고 다시 찍을 준비가 됐어요.');
}
function rkCamRetake() { rkCamDiscard(false); }
function rkCamActs(kind) {
  var box = rkCamEl('cam-acts');
  if (!box) return;
  var h = '';
  if (kind === 'photo') {
    h = '<button type="button" class="cam-act save" onclick="rkCamSaveFile()"> 사진 저장</button>'
      + '<button type="button" class="cam-act share" onclick="rkCamShare()"> 공유</button>'
      + '<button type="button" class="cam-act ask" onclick="rkCamAskPhoto()"> 사진 분석 문의</button>'
      + '<button type="button" class="cam-act send" onclick="rkCamSendRoom()"> 상황실 전송</button>'
      + '<button type="button" class="cam-act wide del" onclick="rkCamDiscard()"> 삭제 (다시 찍기)</button>';
  } else if (kind === 'video') {
    h = '<button type="button" class="cam-act save" onclick="rkCamSaveFile()"> 영상 저장</button>'
      + '<button type="button" class="cam-act share" onclick="rkCamShare()"> 공유 / 상황실 전송</button>'
      + '<button type="button" class="cam-act wide del" onclick="rkCamDiscard()"> 삭제 (다시 찍기)</button>';
  } else if (kind === 'fallback') {
    if (rkCam.mode === 'video') {
      h = '<button type="button" class="cam-act wide save" onclick="rkCamDeviceCam()"> 기기 카메라로 동영상 촬영</button>'
        + '<button type="button" class="cam-act wide share" onclick="rkCamDeviceGalleryVideo()"> 갤러리에서 동영상 고르기</button>';
    } else {
      h = '<button type="button" class="cam-act wide save" onclick="rkCamDeviceCam()"> 기기 카메라로 찍기</button>'
        + '<button type="button" class="cam-act wide share" onclick="rkCamDeviceGallery()"> 갤러리에서 사진 고르기</button>';
    }
  }
  box.innerHTML = h;
  box.hidden = !h;
}
function rkCamSaveFile() {
  var s = rkCam.shot;
  if (!s) return;
  var name = s.name || ('렉카연대_현장' + (s.kind === 'video' ? '영상_' + rkCamStamp() + rkCamVideoExt(s.mime) : '사진_' + rkCamStamp() + '.jpg'));
  try {
    var a = document.createElement('a');
    a.href = s.url;
    a.download = name;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setToast(' ' + name + ' — 내 폰(사진첩 | 다운로드)에 저장했어요.');
  } catch (e) {
    setToast('이 브라우저에서는 바로 저장이 안 돼요.  공유를 눌러 주세요.');
  }
}
function rkCamVideoBody(name) {
  var t = '[렉카연대 현장 영상] 촬영 ' + new Date().toLocaleString('ko-KR') + '\n';
  try {
    if (typeof lastLat !== 'undefined' && lastLat && typeof lastLng !== 'undefined' && lastLng) {
      t += '• 위치: 위도 ' + lastLat + ' | 경도 ' + lastLng + '\n';
      t += '• 카카오맵: https://map.kakao.com/link/map/내위치,' + lastLat + ',' + lastLng + '\n';
      t += '• 네이버지도: https://map.naver.com/?lng=' + lastLng + '&lat=' + lastLat + '&title=내위치\n';
    }
  } catch (e) {}
  t += '• 상황실 010-4949-1079';
  return t;
}
function rkCamShare() {
  var s = rkCam.shot;
  if (!s) return;
  var file = s.file;
  var fell = function () {
    rkCamSaveFile();
    setToast('이 브라우저는 바로 공유가 안 돼 내 폰(다운로드)에 저장했어요! 문자·카톡에서 [파일 첨부]로 방금 저장된 '
      + (s.kind === 'video' ? '영상' : '사진') + '을 골라 보내 주세요.');
  };
  if (!file) { fell(); return; }
  var data = { files: [file], title: s.kind === 'video' ? '렉카연대 현장 영상' : '렉카연대 현장 사진' };
  if (s.kind === 'video') data.text = rkCamVideoBody(s.name);
  if (navigator.share) {
    try {
      var pr = navigator.share(data);
      if (pr && pr.then) {
        pr.then(function () { setToast(' 공유 창에서 보낼 곳을 골라 주세요.'); },
          function (err) { if (!err || err.name !== 'AbortError') fell(); });
      } else setToast(' 공유 창에서 보낼 곳을 골라 주세요.');
    } catch (e) { fell(); }
  } else fell();
}
window.openVisionSheet = function () {
  var sh = document.getElementById('vision-sheet');
  if (!sh) return;
  try { if (typeof rkCloseOtherSheets === 'function') rkCloseOtherSheets('vision-sheet'); } catch (e0) {}
  sh.hidden = false;
  vsRenderThumbs();
  try {
    var cn = document.getElementById('cam-note-input');
    var vn = document.getElementById('vs-note-inp');
    if (cn && vn && cn.value && !vn.value) vn.value = cn.value;
    var rbox = document.getElementById('vs-result-box');
    var raw = localStorage.getItem('rk-vision-ctx-v1');
    if (raw) {
      var st = JSON.parse(raw);
      if (vn && !vn.value && st && st.note) vn.value = st.note;
      if (rbox && st && st.summary) {
        rbox.hidden = false; rbox.textContent = st.summary;
      }
      if (st && st.tier) window._vsLastTier = st.tier;
    }
    vsRenderHistory();
  } catch (e1) {}
};
window.closeVisionSheet = function () {
  var sh = document.getElementById('vision-sheet');
  if (sh) sh.hidden = true;
};
window.vsSyncNote = function (val) {
  try {
    var cn = document.getElementById('cam-note-input');
    if (cn) cn.value = val;
    var cnote = document.getElementById('c-note');
    if (cnote) cnote.value = val;
  } catch (e) {}
};
window.vsNoteVoice = function () {
  var inp = document.getElementById('vs-note-inp');
  var btn = document.getElementById('vs-note-mic');
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { setToast('이 브라우저는 음성 입력을 지원하지 않아요.'); return; }
  try {
    var rec = new SR();
    rec.lang = 'ko-KR'; rec.interimResults = false; rec.maxAlternatives = 1;
    if (btn) { btn.textContent = ' 듣는중'; btn.style.background = '#fee2e2'; }
    rec.onresult = function (ev) {
      var txt = String((ev && ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '').trim();
      if (txt && inp) {
        inp.value = inp.value ? (inp.value + ', ' + txt) : txt;
        vsSyncNote(inp.value);
        setToast(' 특이사항에 추가했어요: ' + txt);
      }
    };
    rec.onend = function () { if (btn) { btn.textContent = ' 말로'; btn.style.background = '#f1f5f9'; } };
    rec.start();
  } catch (e) { if (btn) { btn.textContent = ' 말로'; btn.style.background = '#f1f5f9'; } }
};
window.vsPickCamera = function () { var el = document.getElementById('vs-cam-inp'); if (el) { el.value = ''; el.click(); } };
window.vsPickGallery = function () { var el = document.getElementById('vs-gal-inp'); if (el) { el.value = ''; el.click(); } };
window.vsClearShots = function () {
  window._rkSceneShots = [];
  try { rkSaveSceneShotsToDb([]); } catch (e) {}
  vsRenderThumbs();
  var box = document.getElementById('vs-result-box');
  if (box) { box.hidden = true; box.textContent = ''; }
};
window.vsGetHist = function () {
  try {
    var arr = JSON.parse(localStorage.getItem('rk-vision-hist-v1') || '[]');
    return Array.isArray(arr) ? arr : [];
  } catch (e) { return []; }
};
window.vsPushHist = function (entry) {
  try {
    var arr = vsGetHist();
    arr.unshift(entry);
    if (arr.length > 50) arr = arr.slice(0, 50);
    localStorage.setItem('rk-vision-hist-v1', JSON.stringify(arr));
    vsRenderHistory();
  } catch (e) {}
};
window.vsDeleteHistItem = function (idx) {
  try {
    var arr = vsGetHist();
    arr.splice(idx, 1);
    localStorage.setItem('rk-vision-hist-v1', JSON.stringify(arr));
    vsRenderHistory();
    setToast('선택한 기록 1건을 지웠어요.');
  } catch (e) {}
};
window.vsResumeHistItem = function (idx) {
  try {
    var arr = vsGetHist();
    var it = arr[idx];
    if (!it) return;
    var rbox = document.getElementById('vs-result-box');
    if (rbox) { rbox.hidden = false; rbox.textContent = it.summary || ''; }
    var vn = document.getElementById('vs-note-inp');
    if (vn && it.note !== undefined) { vn.value = it.note || ''; vsSyncNote(vn.value); }
    window._vsLastTier = it.tier || 0;
    try {
      var c = qctx();
      if (it.tier) c.tier = it.tier;
      if (it.km) c.km = it.km;
      c.hb = !!it.under; c.hbN = it.under ? 1 : 0; c.load = 0;
      if (it.plate) { var cc = document.getElementById('c-car'); if (cc) cc.value = it.plate; }
    } catch (eC) {}
    setToast(' 선택한 기록을 불러왔어요. 바로 계산서/요금표를 열 수 있습니다.');
  } catch (e) {}
};
window.vsRenderHistory = function () {
  var list = document.getElementById('vs-hist-list');
  var cnt = document.getElementById('vs-hist-cnt');
  var arr = vsGetHist();
  if (cnt) cnt.textContent = String(arr.length);
  if (!list) return;
  list.innerHTML = '';
  if (!arr.length) { list.textContent = '아직 누적된 판독 기록이 없어요.'; return; }
  arr.forEach(function (it, idx) {
    var card = document.createElement('div');
    card.style.cssText = 'padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;display:flex;flex-direction:column;gap:5px;';
    var top = document.createElement('div');
    top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px;';
    var title = document.createElement('b');
    title.style.cssText = 'font-size:12px;color:#0f172a;';
    title.textContent = (it.time || '') + ' · ' + (it.carType || (it.tier ? (it.tier + '구간') : '현장 사진')) + (it.km ? (' · ' + it.km + 'km') : '');
    var acts = document.createElement('div');
    acts.style.cssText = 'display:flex;gap:4px;flex-shrink:0;';
    var bRes = document.createElement('button');
    bRes.type = 'button'; bRes.textContent = ' 이어하기';
    bRes.style.cssText = 'padding:3px 7px;border-radius:6px;border:1px solid #93c5fd;background:#eff6ff;color:#1d4ed8;font-size:11px;font-weight:700;cursor:pointer;';
    bRes.onclick = function () { vsResumeHistItem(idx); };
    var bDel = document.createElement('button');
    bDel.type = 'button'; bDel.textContent = '× 삭제';
    bDel.style.cssText = 'padding:3px 7px;border-radius:6px;border:1px solid #fecaca;background:#fef2f2;color:#b91c1c;font-size:11px;font-weight:700;cursor:pointer;';
    bDel.onclick = function () { vsDeleteHistItem(idx); };
    acts.appendChild(bRes); acts.appendChild(bDel);
    top.appendChild(title); top.appendChild(acts);
    var sub = document.createElement('div');
    sub.style.cssText = 'font-size:11.5px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
    sub.textContent = (it.air ? '에어공급 포함' : (it.under ? '하체작업 포함' : '하체 없음')) + (it.handle ? ' · 핸들고정 필수' : '') + (it.note ? (' ·  ' + it.note) : '') + (it.shotsCount ? (' ·  ' + it.shotsCount + '장') : '');
    card.appendChild(top); card.appendChild(sub);
    list.appendChild(card);
  });
};
window.vsClearAll = function () {
  window._rkSceneShots = [];
  window._vsLastTier = 0;
  try { rkSaveSceneShotsToDb([]); } catch (e) {}
  try { localStorage.removeItem('rk-vision-ctx-v1'); } catch (e2) {}
  try { localStorage.removeItem('rk-vision-hist-v1'); } catch (e3) {}
  try { var vn = document.getElementById('vs-note-inp'); if (vn) vn.value = ''; } catch (e4) {}
  try { var cn = document.getElementById('cam-note-input'); if (cn) cn.value = ''; } catch (e5) {}
  var box = document.getElementById('vs-result-box');
  if (box) { box.hidden = true; box.textContent = ''; }
  vsRenderThumbs();
  vsRenderHistory();
  setToast(' 사진·특이사항·누적 기록을 모두 싹 지웠어요.');
};
function rkOpenShotDb(cb) {
  try {
    if (!window.indexedDB) { cb(null); return; }
    var req = indexedDB.open('rk-vision-shots-db', 1);
    req.onupgradeneeded = function (ev) {
      var db = ev.target.result;
      if (!db.objectStoreNames.contains('shots')) db.createObjectStore('shots');
    };
    req.onsuccess = function (ev) { cb(ev.target.result); };
    req.onerror = function () { cb(null); };
  } catch (e) { cb(null); }
}
function rkSaveSceneShotsToDb(list) {
  rkOpenShotDb(function (db) {
    if (!db) return;
    try {
      var tx = db.transaction('shots', 'readwrite');
      tx.objectStore('shots').put(list || [], 'latest');
    } catch (e) {}
  });
}
function rkLoadSceneShotsFromDb(cb) {
  rkOpenShotDb(function (db) {
    if (!db) { if (cb) cb([]); return; }
    try {
      var tx = db.transaction('shots', 'readonly');
      var req = tx.objectStore('shots').get('latest');
      req.onsuccess = function () {
        var arr = Array.isArray(req.result) ? req.result : [];
        if (arr.length) window._rkSceneShots = arr.slice(0, 20);
        if (cb) cb(window._rkSceneShots || []);
      };
      req.onerror = function () { if (cb) cb([]); };
    } catch (e) { if (cb) cb([]); }
  });
}
setTimeout(function () {
  if (!window._rkSceneShots || !window._rkSceneShots.length) {
    rkLoadSceneShotsFromDb(function () { try { vsRenderThumbs(); } catch (e) {} });
  }
}, 250);
window.vsFilesAdded = function (fileList) {
  if (!fileList || !fileList.length) return;
  window._rkSceneShots = window._rkSceneShots || [];
  for (var i = 0; i < fileList.length; i++) {
    if (window._rkSceneShots.length >= 20) break;
    window._rkSceneShots.push(fileList[i]);
  }
  try { rkSaveSceneShotsToDb(window._rkSceneShots); } catch (e) {}
  vsRenderThumbs();
};
window.vsRenderThumbs = function () {
  var shots = window._rkSceneShots || [];
  var cnt = document.getElementById('vs-cnt');
  var box = document.getElementById('vs-thumbs');
  if (cnt) cnt.textContent = String(shots.length);
  if (!box) return;
  box.innerHTML = '';
  if (!shots.length) {
    box.style.justifyContent = 'center';
    box.textContent = '아직 등록된 사진이 없어요. 아래 버튼으로 찍거나 불러와 주세요.';
    return;
  }
  box.style.justifyContent = 'flex-start';
  shots.forEach(function (f, idx) {
    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:relative;width:60px;height:60px;border-radius:8px;overflow:hidden;border:1px solid #cbd5e1;background:#fff;';
    var im = document.createElement('img');
    im.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
    try { im.src = URL.createObjectURL(f); } catch (e) {}
    var del = document.createElement('button');
    del.type = 'button'; del.textContent = '×';
    del.style.cssText = 'position:absolute;top:2px;right:2px;width:18px;height:18px;border-radius:50%;border:none;background:rgba(15,23,42,.75);color:#fff;font-size:12px;line-height:18px;padding:0;cursor:pointer;';
    del.onclick = function () {
      window._rkSceneShots.splice(idx, 1);
      try { rkSaveSceneShotsToDb(window._rkSceneShots); } catch (e) {}
      vsRenderThumbs();
    };
    wrap.appendChild(im); wrap.appendChild(del);
    box.appendChild(wrap);
  });
};
window.vsVoiceHandle = function (raw) {
  var t = String(raw || '').trim();
  if (!t) return false;
  var s = t.replace(/\s+/g, '');
  if (/^(?:닫아|닫기|창닫아|창닫기|취소|그만|이전|이전으로)$/.test(s)) { closeVisionSheet(); return true; }
  if (/전체\s*삭제|싹\s*지워|모두\s*지워|기록\s*삭제/.test(t)) { vsClearAll(); return true; }
  if (/사진\s*비우|사진\s*삭제/.test(t)) { vsClearShots(); return true; }
  if (/판독|분석|견적\s*계산|계산\s*해/.test(t)) { vsRunAnalysis(); return true; }
  if (/계산서/.test(t)) { vsOpenCalc(); return true; }
  if (/요금표|간단\s*표|표로/.test(t)) { vsOpenTable(); return true; }
  if (/특이사항/.test(t)) {
    var rest = t.replace(/.*특이사항(?:은|에|:)?\s*/, '').trim();
    var vn = document.getElementById('vs-note-inp');
    if (vn && rest) { vn.value = vn.value ? (vn.value + ', ' + rest) : rest; vsSyncNote(vn.value); setToast(' 특이사항 추가: ' + rest); }
    return true;
  }
  return false;
};
window.vsVoiceCmd = function () {
  var btn = document.getElementById('vs-voice-btn');
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { setToast('이 브라우저는 음성 명령을 지원하지 않아요.'); return; }
  try {
    var rec = new SR();
    rec.lang = 'ko-KR'; rec.interimResults = false; rec.maxAlternatives = 1;
    if (btn) { btn.textContent = ' 듣는중'; btn.style.background = '#fee2e2'; btn.style.color = '#b91c1c'; }
    rec.onresult = function (ev) {
      var txt = String((ev && ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '').trim();
      if (!txt) return;
      if (!vsVoiceHandle(txt)) {
        var vn = document.getElementById('vs-note-inp');
        if (vn) { vn.value = vn.value ? (vn.value + ', ' + txt) : txt; vsSyncNote(vn.value); setToast(' 특이사항에 추가했어요: ' + txt); }
      }
    };
    rec.onend = function () { if (btn) { btn.textContent = ' 말로'; btn.style.background = '#eff6ff'; btn.style.color = '#1d4ed8'; } };
    rec.start();
  } catch (e) { if (btn) { btn.textContent = ' 말로'; btn.style.background = '#eff6ff'; btn.style.color = '#1d4ed8'; } }
};
window.vsOpenCalc = function () {
  closeVisionSheet();
  try {
    if (typeof window.openCalculator === 'function') window.openCalculator(window._vsLastTier || 0);
    else {
      var cbtn = document.getElementById('calc-open-btn');
      if (cbtn) cbtn.click();
    }
  } catch (e) {}
};
window.vsOpenTable = function () {
  closeVisionSheet();
  try {
    if (typeof window.ask === 'function') { window.ask('표로 보여줘'); return; }
    var qi = document.getElementById('q');
    var sb = document.getElementById('send');
    if (qi && sb) { qi.value = '표로 보여줘'; sb.click(); }
  } catch (e) {}
};
window.vsRunAnalysis = function () {
  var shots = window._rkSceneShots || [];
  if (!shots.length) {
    setToast('먼저  사진 찍기 또는  갤러리 추가로 사진을 1장 이상 등록해 주세요.');
    return;
  }
  var rbox = document.getElementById('vs-result-box');
  if (shots.length === 1) {
    if (rbox) { rbox.hidden = false; rbox.textContent = ' 등록된 사진(1장)을 레키로 판독하고 있어요…'; }
    rkAnalyzeLastPhoto(shots[0], { keepCamera: true, resultBoxId: 'vs-result-box', hideButtons: true });
    return;
  }
  var targets = shots.slice(0, 8);
  if (rbox) { rbox.hidden = false; rbox.textContent = ' 등록된 사진 ' + shots.length + '장을 종합 판독하고 있어요… (차종·하체·계기판 거리)'; }
  var tasks = targets.map(function (f) {
    return new Promise(function (resolve) {
      rkImgToDataUrlBig(f, function (dataUrl) {
        if (!dataUrl) { resolve(null); return; }
        fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/vision', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ image: dataUrl })
        }).then(function (r) { return r.json(); }).then(function (j) {
          resolve(j && j.ok && j.result ? j.result : null);
        }).catch(function () { resolve(null); });
      });
    });
  });
  Promise.all(tasks).then(function (arr) {
    /* v489 — 여러 장 중 차량이 아닌 사진(간판·꽃·문서)이 섞여 있으면 그 사진부터 카드로 */
    var other = null;
    for (var oi = 0; oi < arr.length; oi++) {
      if (arr[oi] && rkVisionCat(arr[oi]) !== 'vehicle') { other = arr[oi]; break; }
    }
    if (other) {
      rkVisionOther(other, {box: document.getElementById('vs-result-box'), keepCamera: false});
      return;
    }
    var bestTier = 0, bestCar = '', maxCranes = 0, anyUnder = false, underDetails = [], sums = [], odos = [], bestPlate = '', plateWarn = '';
    /* v541 — 견인차 에어호스가 피견인차에 연결됐으면 에어공급(하체작업), 후방(후면) 견인이면 핸들고정작업 필수 */
    var anyAir = false, anyRear = false, anyFront = false, anySpecial = false;
    /* v542 — 특수장비(토잉바·크레인) 사용 감지 · 하체 세부 부품명 */
    var anyRigKind = '', anyRigDetail = '', anyRigLift = false, anyWinch = false, partNames = [];
    /* v518 — 사진에서 실제로 보이는 현장 작업 형태(타이어 펑크·지렁이 수리·휠 파손·배터리 방전·사고 파손·견인·구난 …) */
    var workTypes = [], workDetail = '', towedDesc = '', rescueSigs = [];
    for (var i = 0; i < arr.length; i++) {
      var res = arr[i];
      if (!res) continue;
      var t = parseInt(res.tier, 10) || 0;
      var cr = parseInt(res.cranes, 10) || 0;
      var wt = String(res.workType || '').replace(/\s+/g, ' ').trim();
      if (wt && wt !== '기타' && wt !== '일반 견인' && workTypes.indexOf(wt) < 0) workTypes.push(wt);
      if (Object.prototype.toString.call(res.rescueSignals) === '[object Array]') {
        for (var rz = 0; rz < res.rescueSignals.length; rz++) {
          var rsx = String(res.rescueSignals[rz] || '').trim();
          if (rsx && rescueSigs.indexOf(rsx) < 0) rescueSigs.push(rsx);
        }
      }
      if (!workDetail && res.workDetail) workDetail = String(res.workDetail).replace(/\s+/g, ' ').trim().slice(0, 90);
      if (!towedDesc && res.towedVehicle) towedDesc = String(res.towedVehicle).replace(/\s+/g, ' ').trim().slice(0, 60);
      var odo = parseInt(res.odometerKm, 10) || 0;
      var pl = String(res.plateNumber || '').replace(/\s+/g, '').trim();
      if (pl && !bestPlate) bestPlate = pl;
      if (odo > 100 && odo < 9999999) odos.push(odo);
      if (t > bestTier) { bestTier = t; bestCar = res.carType || bestCar; }
      else if (t === bestTier && !bestCar && res.carType) { bestCar = res.carType; }
      if (cr > maxCranes) maxCranes = cr;
      var air = rkAirSupplyOk(res, wt);
      if (air) anyAir = true;
      if (res.specialEquip) anySpecial = true;
      /* v542 — 토잉바(인양바)·크레인 인양은 사진에서 명확히 구분해 표시한다 */
      if (String(res.rigKind || '') === 'towing_bar') { anyRigKind = 'towing_bar'; anyRigLift = true; }
      else if (String(res.rigKind || '') === 'crane_lift' && anyRigKind !== 'towing_bar') { anyRigKind = 'crane_lift'; anyRigLift = true; }
      if (res.rigLift === true || res.rigLift === 'true') anyRigLift = true;
      if (!anyRigDetail && res.rigDetail) anyRigDetail = String(res.rigDetail).replace(/\s+/g, ' ').trim().slice(0, 120);
      if (res.winchVisible) anyWinch = true;
      if (Object.prototype.toString.call(res.underParts) === '[object Array]') {
        for (var _pz = 0; _pz < res.underParts.length; _pz++) {
          var _pn = String(res.underParts[_pz] || '').replace(/\s+/g, ' ').trim();
          if (_pn && partNames.indexOf(_pn) < 0) partNames.push(_pn);
        }
      }
      if (/^rear$/i.test(String(res.towDirection || '')) || res.handleFix) anyRear = true;
      else if (/^front$/i.test(String(res.towDirection || ''))) anyFront = true;
      if (res.undercar || air) {
        anyUnder = true;
        var ud = res.undercarDetail || (air ? '에어공급(에어호스 연결)' : '');
        if (ud && underDetails.indexOf(ud) < 0) underDetails.push(ud);
      }
      if (res.summary && sums.length < 4) sums.push('[' + (i + 1) + '] ' + res.summary);
      if (!plateWarn && res.plateWarn) plateWarn = String(res.plateWarn).slice(0, 120);
    }
    var driveKm = 0;
    if (odos.length >= 2) {
      var minOdo = Math.min.apply(null, odos), maxOdo = Math.max.apply(null, odos);
      if (maxOdo > minOdo && (maxOdo - minOdo) <= 1500) driveKm = maxOdo - minOdo;
    }
    var vn = document.getElementById('vs-note-inp');
    var camNoteEl = document.getElementById('cam-note-input');
    var camNote = (vn && vn.value.trim()) || (camNoteEl && camNoteEl.value.trim()) || '';
    var lines = [' 현장 사진 ' + shots.length + '장 종합 판독 결과'];
    if (towedDesc) lines.push('• 피견인 차량: ' + towedDesc);
    if (bestCar || bestTier) lines.push('• 추정 차종·톤수: ' + (bestCar || (bestTier + '구간')) + (bestTier >= 1 && bestTier <= 5 ? ' (' + bestTier + '구간)' : ''));
    else lines.push('• 추정 차종·톤수: 확인된 사고차 없음');
    if (bestPlate) lines.push('• 피견인차 차량번호: ' + bestPlate + ' (계산서 자동 입력)');
    if (plateWarn) lines.push('•  ' + plateWarn);
    lines.push('• 작업 형태: ' + (workTypes.length
      ? (workTypes.join(' · ') + (workDetail ? (' — ' + workDetail) : ''))
      : (maxCranes > 1 ? ('대형 렉카 ' + maxCranes + '대 확인') : '사진상 특이 작업 미감지 (견인 기준)')));
    if (rescueSigs.length) lines.push('• 특수 구난: ' + rescueSigs.join(' · ') + ' → 현장 확인 후 별도 협의');
    /* v542 — 특수장비(토잉바·크레인) 감지 줄 */
    var _rigL2 = rkVisionRigLines({rigKind: anyRigKind, rigDetail: anyRigDetail, rigLift: anyRigLift, winchVisible: anyWinch});
    for (var _rl2 = 0; _rl2 < _rigL2.length; _rl2++) lines.push(_rigL2[_rl2]);
    var _spM = rkVisionSpecialLines({specialEquip: anySpecial, carType: bestCar, towedVehicle: towedDesc});
    for (var _spj = 0; _spj < _spM.length; _spj++) lines.push(_spM[_spj]);
    lines.push('• 적재 여부: 공차 (적재 없음)');
    lines.push('• 하체작업(챔버·에어·샤프트): ' + (anyUnder ? ('필요/감지 — ' + (underDetails.join(', ') || '샤프트/하체작업')) : '특이 부위 미감지'));
    if (partNames.length) lines.push('• 하체 세부 부품: ' + partNames.join(' · '));
    if (anyAir) lines.push('• 에어공급: 견인차 에어호스가 피견인차에 연결됨 → 하체작업(에어공급) 포함');
    if (anyRear) lines.push('• 견인 방식: 후방(후면) 견인 → 핸들고정작업 필수 (하체작업 1건 단가 합산)');
    else if (anyFront) lines.push('• 견인 방식: 전방(앞) 견인 → 핸들고정작업 해당 없음');
    if (driveKm > 0) lines.push('•  계기판 이동거리: ' + driveKm + 'km (ODO ' + Math.min.apply(null, odos).toLocaleString() + ' → ' + Math.max.apply(null, odos).toLocaleString() + 'km)');
    else if (odos.length === 1) lines.push('•  계기판 ODO: ' + odos[0].toLocaleString() + 'km (전·후 2장 시 자동 거리 산출)');
    if (sums.length) lines.push('• 현장 요약:\n  ' + sums.join('\n  '));
    if (camNote) {
      lines.push('•  특이사항: ' + camNote);
      var extraWon = 0;
      camNote.replace(/(\d+(?:\.\d+)?)\s*만\s*원/g, function (_, n) { extraWon += Math.round(parseFloat(n) * 10000); return _; });
      camNote.replace(/(\d{1,3}(?:,\d{3})+|\d{4,})\s*원/g, function (_, n) { extraWon += parseInt(String(n).replace(/,/g, ''), 10) || 0; return _; });
      if (extraWon > 0 && typeof krw === 'function') lines.push('  ↳ 별도 정산 비용 합계: ' + krw(extraWon));
    }
    if (bestTier >= 1 && bestTier <= 5 && typeof TOW_BASE !== 'undefined' && typeof TOW_PER_KM !== 'undefined' && typeof hbFee === 'function') {
      try {
        var useKm = driveKm > 0 ? driveKm : 10;
        var base10 = TOW_BASE[bestTier - 1] || 0;
        var addKmFee = useKm > 10 ? (useKm - 10) * (TOW_PER_KM[bestTier - 1] || 0) : 0;
        var _hbBill2 = (anyUnder || anyRear);
        var hb1 = _hbBill2 ? hbFee(bestTier) : 0;
        var tot = base10 + addKmFee + hb1;
        lines.push('');
        lines.push(' 국토부 표준 견적 (' + bestTier + '구간 · ' + useKm + 'km 견인): ' + krw(tot) + (_hbBill2 ? ' (하체작업 1건 ' + krw(hb1) + ' 포함' + ((anyRear && !anyUnder) ? ' — 후방견인 핸들고정작업' : '') + ')' : ''));
        if (_hbBill2) lines.push('  · ' + RK_HB_NOTICE);
        var c = qctx();
        c.tier = bestTier; c.km = useKm; c.hb = anyUnder; c.hbN = anyUnder ? 1 : 0; c.load = 0;
        c.air = anyAir; c.handle = anyRear; c.towDirection = anyRear ? 'rear' : '';
        window._vsLastTier = bestTier;
        try { rkSetHandleFix(anyRear); } catch (eHd) {}
        try { rkSetSpecial(anySpecial); } catch (eSp) {}
        if (typeof rkVehSaid !== 'undefined' && bestCar) { rkVehSaid.car = bestCar + (anyUnder ? ' 하체작업 1건' : ''); rkVehSaid.at = Date.now(); }
      } catch (eCalc) {}
    }
    var outTxt = lines.join('\n');
    if (bestPlate) { try { var cCar = document.getElementById('c-car'); if (cCar) cCar.value = bestPlate; } catch (ePl) {} }
    try {
      localStorage.setItem('rk-vision-ctx-v1', JSON.stringify({
        tier: bestTier, km: (driveKm || 10), carType: bestCar || '', plate: bestPlate, cranes: maxCranes, under: anyUnder,
        air: anyAir, handle: anyRear, towDirection: anyRear ? 'rear' : '',
        undercarDetail: underDetails.join(', '), note: camNote, summary: outTxt, at: Date.now()
      }));
      var dNow = new Date();
      var tm = String(dNow.getMonth() + 1).padStart(2, '0') + '-' + String(dNow.getDate()).padStart(2, '0') + ' ' + String(dNow.getHours()).padStart(2, '0') + ':' + String(dNow.getMinutes()).padStart(2, '0');
      vsPushHist({
        time: tm, tier: bestTier, km: (driveKm || 10), carType: bestCar || '', plate: bestPlate, cranes: maxCranes,
        under: anyUnder, air: anyAir, handle: anyRear, note: camNote, shotsCount: shots.length, summary: outTxt
      });
    } catch (eSt) {}
    if (camNote) { try { var cn = document.getElementById('c-note'); if (cn && !cn.value) cn.value = camNote; } catch (eCn) {} }
    if (rbox) {
      rbox.hidden = false;
      rbox.textContent = outTxt;
      /* v518 — 결과 마지막 줄이 아래 고정 피드백 배너에 가리지 않게 끝까지 내려 준다 */
      try {
        var card = rbox.closest('.cam-card') || rbox.parentNode;
        if (card && card.scrollTo) card.scrollTo({top: card.scrollHeight, behavior: 'smooth'});
        else if (card) card.scrollTop = card.scrollHeight;
      } catch (eSc) {}
    }
    try { say(bestCar ? (bestCar + (driveKm > 0 ? (', ' + driveKm + '킬로미터 ') : ' ') + '종합 판독을 마쳤습니다.') : '사진 종합 판독을 마쳤습니다.'); } catch (eSay) {}
    /* v542 — 종합 판독에서도 크레인·토잉바 구난이면 "특수장비를 이용해서 구난작업을 하셨나요?" */
    try {
      rkVisionSpecialAskIf({
        rigKind: anyRigKind, rigDetail: anyRigDetail, rigLift: anyRigLift, winchVisible: anyWinch,
        workType: workTypes.join(' '), rescueSignals: rescueSigs, tier: bestTier
      }, {tier: bestTier});
    } catch (eSq2) {}
  });
};
window.rkCamNoteVoice = function () {
  var inp = document.getElementById('cam-note-input');
  var btn = document.getElementById('cam-note-mic');
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { setToast('이 브라우저는 음성 입력을 지원하지 않아요. 직접 입력해 주세요.'); return; }
  try {
    var rec = new SR();
    rec.lang = 'ko-KR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    if (btn) { btn.textContent = ' 듣는중'; btn.style.background = '#fee2e2'; }
    setToast(' 출장빵구·산소절단·추가인력·비용 등 특이사항을 말씀하세요.');
    rec.onresult = function (ev) {
      var txt = (ev && ev.results && ev.results[0] && ev.results[0][0] && ev.results[0][0].transcript) || '';
      txt = String(txt).trim();
      if (txt && inp) {
        inp.value = inp.value ? (inp.value + ', ' + txt) : txt;
        try {
          var cn = document.getElementById('c-note');
          if (cn) cn.value = inp.value;
        } catch (eCn) {}
        setToast(' 특이사항에 추가했어요: ' + txt);
      }
    };
    rec.onerror = function () { setToast('음성을 듣지 못했어요. 다시 눌러 주세요.'); };
    rec.onend = function () {
      if (btn) { btn.textContent = ' 말로'; btn.style.background = '#f1f5f9'; }
    };
    rec.start();
  } catch (e) {
    if (btn) { btn.textContent = ' 말로'; btn.style.background = '#f1f5f9'; }
    setToast('음성 입력을 시작하지 못했어요.');
  }
};
function rkImgToDataUrl(imgOrFile, cb, maxPx) {
  var MAX = maxPx || 768;   /* v541 — 현장 사진 판독은 896px로 보낸다(768px에서는 에어줄 같은 가는 줄이 사라져 판독이 빠짐) */
  var finishImg = function (im) {
    try {
      var w = im.naturalWidth || im.width || 640;
      var h = im.naturalHeight || im.height || 480;
      if (w > MAX || h > MAX) {
        if (w >= h) { h = Math.round(h * MAX / w); w = MAX; }
        else { w = Math.round(w * MAX / h); h = MAX; }
      }
      var cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      var ctx = cv.getContext('2d');
      ctx.drawImage(im, 0, 0, w, h);
      cb(cv.toDataURL('image/jpeg', 0.82));
    } catch (e) { cb(''); }
  };
  if (imgOrFile && imgOrFile instanceof Blob) {
    var fr = new FileReader();
    fr.onload = function () {
      var im = new Image();
      im.onload = function () { finishImg(im); };
      im.onerror = function () { cb(''); };
      im.src = fr.result;
    };
    fr.onerror = function () { cb(''); };
    fr.readAsDataURL(imgOrFile);
    return;
  }
  if (imgOrFile && imgOrFile.src) {
    if (imgOrFile.complete && imgOrFile.naturalWidth) finishImg(imgOrFile);
    else {
      imgOrFile.onload = function () { finishImg(imgOrFile); };
      imgOrFile.onerror = function () { cb(''); };
    }
    return;
  }
  cb('');
}
function rkImgToDataUrlBig(imgOrFile, cb) { rkImgToDataUrl(imgOrFile, cb, 1024); }
window.rkTranslateLastPhoto = function (srcOpt) {
  var src = srcOpt || (rkCam && rkCam.shot && rkCam.shot.file) || null;
  if (!src && window._rkSceneShots && window._rkSceneShots.length) src = window._rkSceneShots[window._rkSceneShots.length - 1];
  if (!src) {
    var imgs = document.querySelectorAll('#v-log .ph-bub img');
    if (imgs && imgs.length) src = imgs[imgs.length - 1];
  }
  if (!src) {
    window._rkCamAutoTranslate = true;
    try {
      if (typeof rkCamOpen === 'function') {
        /* v505 — 번역 전용 카메라 모드로 연다(사고차 안내·특이사항 대신 번역 안내) */
        try { if (typeof rkCamOpenPurpose === 'function') { rkCamOpenPurpose('trans'); }
              else { rkCam.nextPurpose = 'trans'; rkCamOpen('photo'); } }
        catch (eP0) { rkCamOpen('photo'); }
        setToast(' 번역할 간판·메뉴판·부품·문서를 비추고 촬영해 주세요! 찍으면 바로 번역해 드릴게요.');
        return;
      }
    } catch (e0) {}
    try { if (typeof enterChat === 'function') enterChat(); } catch (e1) {}
    addBub('ai', ' 번역할 간판·문장·메뉴판 사진을 먼저 찍거나 갤러리에서 올려 주세요!');
    try { togglePhotoMenu(); } catch (eM) {}
    return;
  }
  try { if (typeof enterChat === 'function') enterChat(); } catch (e1) {}
  var waitB = addBub('ai', ' 사진 속 글자를 읽어서 한국어로 번역하고 있어요…');
  rkImgToDataUrl(src, function (dataUrl) {
    if (!dataUrl) {
      if (waitB && waitB.parentNode) waitB.parentNode.removeChild(waitB);
      addBub('ai', '사진을 읽지 못했어요. 다시 올려 주세요.');
      return;
    }
    fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/vision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: dataUrl, mode: 'translate' })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (waitB && waitB.parentNode) waitB.parentNode.removeChild(waitB);
      if (!j || !j.ok || !j.result) {
        addBub('ai', '사진 번역에 실패했어요. 글자가 잘 보이게 한 번 더 찍어 주세요.');
        return;
      }
      var res = j.result;
      var msg = ' 사진 글자 번역' + (res.language ? ' (' + res.language + ' → 한국어)' : '')
        + (res.originalText ? '\n\n 원문:\n' + res.originalText : '')
        + '\n\n 번역:\n' + (res.translatedText || '번역할 글자를 찾지 못했어요.');
      var bTr = addBub('ai', msg);
      if (bTr) {
        var trRow = document.createElement('div');
        trRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;';
        var bImg = document.createElement('button');
        bImg.type = 'button'; bImg.textContent = ' 번역 이미지 저장';
        bImg.style.cssText = 'flex:1;min-width:110px;padding:8px 8px;border-radius:10px;border:none;background:#0f172a;color:#fff;font-size:12px;font-weight:700;cursor:pointer;';
        bImg.onclick = function () {
          try {
            var cv = document.createElement('canvas'); cv.width = 900; cv.height = 680;
            var ctx = cv.getContext('2d');
            ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 900, 680);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 900, 88);
            ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px sans-serif';
            ctx.fillText(' 사진 글자 번역' + (res.language ? ' (' + res.language + ' → 한국어)' : ''), 34, 55);
            var wrapText = function (txt, x, y, maxW, lh, maxL) {
              var words = String(txt || '').split(/\n/);
              var drawn = 0;
              for (var wi = 0; wi < words.length && drawn < maxL; wi++) {
                var line = '', chars = words[wi].split('');
                for (var ci = 0; ci < chars.length; ci++) {
                  var test = line + chars[ci];
                  if (ctx.measureText(test).width > maxW && line) {
                    ctx.fillText(line, x, y); y += lh; line = chars[ci]; drawn++;
                    if (drawn >= maxL) break;
                  } else line = test;
                }
                if (line && drawn < maxL) { ctx.fillText(line, x, y); y += lh; drawn++; }
              }
              return y;
            };
            ctx.fillStyle = '#64748b'; ctx.font = 'bold 22px sans-serif';
            ctx.fillText(' 원문', 36, 136);
            ctx.fillStyle = '#334155'; ctx.font = '22px sans-serif';
            var y2 = wrapText(res.originalText || '-', 36, 174, 828, 32, 6);
            ctx.strokeStyle = '#e2e8f0'; ctx.beginPath(); ctx.moveTo(36, y2 + 12); ctx.lineTo(864, y2 + 12); ctx.stroke();
            ctx.fillStyle = '#1d4ed8'; ctx.font = 'bold 24px sans-serif';
            ctx.fillText(' 한국어 번역', 36, y2 + 54);
            ctx.fillStyle = '#0f172a'; ctx.font = 'bold 26px sans-serif';
            wrapText(res.translatedText || '', 36, y2 + 96, 828, 38, 8);
            ctx.fillStyle = '#94a3b8'; ctx.font = '18px sans-serif';
            ctx.fillText('렉카연대 24시 · 1599-4984', 36, 650);
            var u = cv.toDataURL('image/png');
            var a = document.createElement('a'); a.href = u; a.download = '사진번역_' + Date.now() + '.png';
            document.body.appendChild(a); a.click(); document.body.removeChild(a);
            setToast(' 번역 이미지를 저장했어요!');
          } catch (eImg) {}
        };
        var bSms = document.createElement('button');
        bSms.type = 'button'; bSms.textContent = ' 문자 보내기';
        bSms.style.cssText = 'flex:1;min-width:100px;padding:8px 8px;border-radius:10px;border:none;background:#1d4ed8;color:#fff;font-size:12px;font-weight:700;cursor:pointer;';
        bSms.onclick = function () {
          try {
            var bodyTxt = '[사진 번역]\n' + (res.translatedText || '') + (res.originalText ? ('\n\n(원문: ' + res.originalText + ')') : '');
            location.href = 'sms:?body=' + encodeURIComponent(bodyTxt);
          } catch (eSm) {}
        };
        var bCp = document.createElement('button');
        bCp.type = 'button'; bCp.textContent = ' 복사';
        bCp.style.cssText = 'padding:8px 12px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:12px;font-weight:700;cursor:pointer;';
        bCp.onclick = function () {
          try { navigator.clipboard.writeText(res.translatedText || msg); setToast(' 번역글을 복사했어요!'); } catch (eCp) {}
        };
        trRow.appendChild(bImg); trRow.appendChild(bSms); trRow.appendChild(bCp);
        bTr.appendChild(trRow);
      }
      try {
        if (res.translatedText) {
          if (typeof rkRtActive !== 'undefined' && rkRtActive) {
            rkRtSpeakNow('다음 한국어 번역 내용을 자연스럽고 또렷한 한국어 목소리로 그대로 읽어 주세요: ' + res.translatedText);
          } else {
            say(res.translatedText);
          }
        }
      } catch (eS) {}
    }).catch(function () {
      if (waitB && waitB.parentNode) waitB.parentNode.removeChild(waitB);
      addBub('ai', '네트워크 오류로 사진 번역을 하지 못했어요.');
    });
  });
};
function rkAirSupplyOk(res, workTypeTx) {
  if (!res) return false;
  var rig = String(res.rigKind || '');
  var liftTx = /크레인|인양|들어 ?올|어부바/.test(String(workTypeTx || '') + ' ' + String(res.workType || '') + ' ' + String(res.rigDetail || ''));
  var isLift = (rig === 'crane_lift' || rig === 'towing_bar' || res.rigLift === true || res.rigLift === 'true' || !!liftTx);
  var airTx = String(res.airSupplyDetail || res.airDetail || '');
  var underTx = String(res.undercarDetail || '');
  var proof = /(에어\s*호스|에어\s*줄|코일\s*호스|호스[^.]{0,8}연결|연결[^.]{0,8}호스|커플러|에어\s*커넥터)/.test(airTx);
  var air = !!res.airSupply || (!!res.undercar && /에어/.test(underTx));
  if (!air) return false;
  if (isLift && !proof) return false;   /* 인양 사진인데 호스가 넘어간 흔적이 없으면 에어공급 아님 */
  return true;
}
function rkVisionCat(res) {
  var c = String((res && res.category) || '').toLowerCase().trim();
  if (c === 'building' || c === 'building_shop') return 'building';
  if (c === 'card' || c === 'namecard' || c === 'name_card' || c === 'business_card' || c === 'contact') return 'card';
  if (c === 'document' || c === 'doc') return 'document';
  if (c === 'general' || c === 'object') return 'general';
  return 'vehicle';
}
function rkNowPlaceName() {
  try { if (wxHero && wxHero.area) return String(wxHero.area); } catch (e1) {}
  try { if (wmGeo && wmGeo.place) return String(wmGeo.place); } catch (e2) {}
  try { if (typeof lastPlace !== 'undefined' && lastPlace) return String(lastPlace); } catch (e3) {}
  return '';
}
function rkNowLatLng() {
  try { if (typeof lastLat === 'number' && typeof lastLng === 'number') return {lat: lastLat, lng: lastLng}; } catch (e) {}
  try { if (wmGeo && wmGeo.lat && wmGeo.lng) return {lat: parseFloat(wmGeo.lat), lng: parseFloat(wmGeo.lng)}; } catch (e2) {}
  return null;
}
function rkGeoRows(j) {
  if (Array.isArray(j)) return j;
  if (j && Array.isArray(j.results)) return j.results;
  if (j && Array.isArray(j.elements)) return j.elements;
  return [];
}
function rkDistTxt(km) {
  if (km == null || !isFinite(km)) return '';
  if (km < 1) return '약 ' + Math.max(10, Math.round(km * 1000 / 10) * 10) + 'm';
  return '약 ' + (Math.round(km * 10) / 10) + 'km';
}
function rkVisionBtn(label, style, action) {
  var b = document.createElement('button');
  b.type = 'button';
  b.textContent = label;
  b.style.cssText = 'padding:8px 10px;border-radius:10px;font-size:12.5px;font-weight:800;cursor:pointer;' + (style || 'border:1px solid #cbd5e1;background:#fff;color:#0f172a;');
  b.onclick = action || function () {};
  return b;
}
function rkVisionLink(label, style, href) {
  var a = document.createElement('a');
  a.textContent = label;
  a.href = href;
  a.target = '_blank';
  a.rel = 'noopener';
  a.style.cssText = 'text-decoration:none;text-align:center;padding:8px 10px;border-radius:10px;font-size:12.5px;font-weight:800;' + (style || 'border:1px solid #cbd5e1;background:#fff;color:#0f172a;');
  return a;
}
function rkVcfEsc(v) {
  return String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n').trim();
}
function rkVcfText(one) {
  one = one || {};
  var name = String(one.name || '').replace(/\s+/g, ' ').trim();
  var tels = (Array.isArray(one.tels) ? one.tels : [one.phone]).map(function (x) { return String(x || '').replace(/[^0-9+]/g, ''); }).filter(Boolean);
  if (!name) name = one.company ? String(one.company) : '연락처';
  var L = ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + rkVcfEsc(one.family || '') + ';' + rkVcfEsc(name) + ';;;', 'FN:' + rkVcfEsc(name)];
  if (one.company) L.push('ORG:' + rkVcfEsc(one.company) + (one.title ? ';' + rkVcfEsc(one.title) : ''));
  if (one.title && !one.company) L.push('TITLE:' + rkVcfEsc(one.title));
  for (var i = 0; i < tels.length; i++) {
    var t0 = String(tels[i] || '').trim();
    var dig = t0.replace(/[^0-9]/g, '');
    if (!dig) continue;
    L.push('TEL;TYPE=' + (i === 0 ? 'CELL' : 'WORK') + ':' + (t0.charAt(0) === '+' ? ('+' + dig) : dig));
  }
  if (one.email) L.push('EMAIL;TYPE=WORK:' + rkVcfEsc(one.email));
  if (one.address) L.push('ADR;TYPE=WORK:;;' + rkVcfEsc(one.address) + ';;;;');
  var note = [one.extra, one.memo].filter(Boolean).join(' / ');
  if (note) L.push('NOTE:' + rkVcfEsc(note));
  L.push('REV:' + new Date().toISOString(), 'END:VCARD');
  return L.join('\r\n') + '\r\n';
}
window.rkVcfSaveContact = function (one) {
  try {
    var txt = rkVcfText(one);
    var nm = String((one && (one.name || one.company)) || '연락처').replace(/[\\/:*?"<>|]/g, '').slice(0, 24) || '연락처';
    var blob = new Blob([txt], { type: 'text/vcard;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = nm + '.vcf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { try { URL.revokeObjectURL(url); } catch (e) {} }, 3000);
    try { setToast(' ' + nm + '.vcf 를 내려받았어요. 알림·내 파일에서 누르면 연락처 앱으로 바로 저장됩니다.'); } catch (e2) {}
    return true;
  } catch (e3) {
    try { setToast('연락처 파일을 만들지 못했어요. 번호를 복사해 직접 저장해 주세요.'); } catch (e4) {}
    return false;
  }
};
window.rkDownloadContactVcf = function () {
  return window.rkVcfSaveContact({
    name: '렉카연대 24시',
    company: '렉카연대 긴급출동',
    title: '전국 24시 견인·구난',
    tels: ['15994984', '01049491079', '01087534982'],
    extra: '대표 1599-4984 · 상황실 010-4949-1079 · 직통 010-8753-4982'
  });
};
function rkVisionContact(res) {
  res = res || {};
  var nm = String(res.cardName || res.businessName || res.signText || '').split('/')[0].trim();
  var co = String(res.cardCompany || res.businessName || '').trim();
  var ph = String(res.cardPhone || res.phone || '').replace(/[^0-9+\-\s]/g, '').trim();
  return {
    name: nm || co,
    company: co,
    title: String(res.cardTitle || res.businessKind || '').trim(),
    tels: ph ? ph.split(/[\/·,]/).map(function (x) { return x.trim(); }).filter(Boolean) : [],
    email: String(res.cardEmail || '').trim(),
    address: String(res.cardAddress || res.addressHint || '').trim(),
    extra: String(res.cardExtra || '').trim()
  };
}
function rkVisionContactRow(res, row) {
  var c = rkVisionContact(res);
  var tel0 = (c.tels && c.tels[0]) ? String(c.tels[0]).replace(/[^0-9]/g, '') : '';
  if (!(c.name || tel0)) return false;
  if (c.name || tel0) {
    row.appendChild(rkVisionBtn(' 연락처 저장', 'border:none;background:#1d4ed8;color:#fff;', function () {
      window.rkVcfSaveContact(c);
    }));
  }
  if (tel0) {
    row.appendChild(rkVisionLink(' 전화 연결', 'border:none;background:#dc2626;color:#fff;', 'tel:' + tel0));
    row.appendChild(rkVisionLink(' 문자 보내기', 'border:1px solid #93c5fd;background:#eff6ff;color:#1d4ed8;', 'sms:' + tel0));
  }
  if (c.address) {
    row.appendChild(rkVisionLink(' 지도', 'border:1px solid #86efac;background:#ecfdf5;color:#15803d;', 'https://map.naver.com/p/search/' + encodeURIComponent([c.name, c.address].filter(Boolean).join(' '))));
  }
  return true;
}
function rkVisionNaviBtns(box, name, lat, lng) {
  var q = String(name || '').trim();
  if (!q) return;
  var enc = encodeURIComponent;
  var row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;';
  var tmap, kakao, naver;
  if (lat && lng) {
    var me = rkNowLatLng();
    tmap = 'tmap://route?goalname=' + enc(q) + '&goalx=' + lng + '&goaly=' + lat
      + (me ? ('&startname=' + enc('내 위치') + '&startx=' + me.lng + '&starty=' + me.lat) : '');
    kakao = 'kakaonavi://navigate?name=' + enc(q) + '&x=' + lng + '&y=' + lat + '&coord_type=wgs84';
    naver = 'nmap://route/car?dlat=' + lat + '&dlng=' + lng + '&dname=' + enc(q) + '&appname=kr.uriweb.rekka24h';
  } else {
    tmap = 'tmap://search?name=' + enc(q);
    kakao = 'kakaomap://search?q=' + enc(q);
    naver = 'nmap://search?query=' + enc(q) + '&appname=kr.uriweb.rekka24h';
  }
  row.appendChild(rkVisionLink(' 티맵', 'border:1px solid #93c5fd;background:#eff6ff;color:#1d4ed8;', tmap));
  row.appendChild(rkVisionLink(' 카카오내비', 'border:1px solid #fde047;background:#fefce8;color:#713f12;', kakao));
  row.appendChild(rkVisionLink(' 네이버지도', 'border:1px solid #86efac;background:#ecfdf5;color:#15803d;', naver));
  box.appendChild(row);
}
function rkVisionPng(title, sub, lines, fnamePrefix) {
  try {
    var W = 1000, PAD = 46, IH = 118;
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = 400;
    var ctx = cv.getContext('2d');
    var bodyW = W - PAD * 2;
    function font(pt, bold) { return (bold ? 'bold ' : '') + pt + 'px "Noto Sans KR", "Malgun Gothic", sans-serif'; }
    function wrap(txt, pt, bold, maxW) {
      ctx.font = font(pt, bold);
      var out = [], line = '';
      String(txt == null ? '' : txt).split('\n').forEach(function (para) {
        var chars = para.split('');
        line = '';
        for (var i = 0; i < chars.length; i++) {
          var test = line + chars[i];
          if (ctx.measureText(test).width > maxW && line) { out.push(line); line = chars[i]; }
          else line = test;
        }
        if (line) { out.push(line); line = ''; }
      });
      return out.length ? out : [''];
    }
    var plan = [], y = IH + 34;
    var subRows = wrap(String(sub || '').slice(0, 120), 25, true, bodyW);
    plan.push({rows: subRows, pt: 25, bold: true, lineH: 34, color: '#1e3a8a', top: 0});
    y += subRows.length * 34 + 16;
    var arr = Array.isArray(lines) ? lines : [];
    for (var i = 0; i < arr.length; i++) {
      var raw = String(arr[i] == null ? '' : arr[i]);
      if (!raw) { y += 12; plan.push({sp: 12}); continue; }
      var isHead = raw.slice(0, 2) === '# ';
      var txt = isHead ? raw.slice(2) : raw;
      var pt = isHead ? 25 : 23;
      var lh = isHead ? 36 : 33;
      var rows = wrap(txt, pt, isHead, bodyW);
      plan.push({rows: rows, pt: pt, bold: isHead, lineH: lh, color: isHead ? '#0f172a' : '#334155', top: isHead ? 10 : 0});
      y += rows.length * lh + (isHead ? 10 : 0);
    }
    var H = Math.max(520, y + 118);
    cv.height = H;
    ctx = cv.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, IH);
    g.addColorStop(0, '#1e3a8a'); g.addColorStop(1, '#0f172a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, IH);
    ctx.fillStyle = '#ffffff'; ctx.font = font(36, true);
    ctx.fillText(String(title || '렉카연대 레키 정리').slice(0, 30), PAD, 62);
    ctx.fillStyle = '#bfdbfe'; ctx.font = font(20, false);
    var d = new Date();
    ctx.fillText('렉카연대 24시 · ' + d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), PAD, 96);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, IH, W, H - IH);
    var cy = IH + 34;
    for (var p = 0; p < plan.length; p++) {
      var it = plan[p];
      if (it.sp) { cy += it.sp; continue; }
      cy += it.top || 0;
      ctx.font = font(it.pt, it.bold);
      ctx.fillStyle = it.color || '#334155';
      for (var r = 0; r < it.rows.length; r++) { ctx.fillText(it.rows[r], PAD, cy + 24); cy += it.lineH; }
    }
    ctx.strokeStyle = '#e2e8f0'; ctx.beginPath(); ctx.moveTo(PAD, H - 78); ctx.lineTo(W - PAD, H - 78); ctx.stroke();
    ctx.fillStyle = '#64748b'; ctx.font = font(20, true);
    ctx.fillText('렉카연대 24시 긴급출동 · 대표번호 1599-4984', PAD, H - 42);
    var name = (fnamePrefix || '렉카연대_AI정리') + '_' + Date.now() + '.png';
    var save = function (blob) {
      try {
        if (blob && navigator.canShare && navigator.share) {
          var file = new File([blob], name, {type: 'image/png'});
          if (navigator.canShare({files: [file]})) {
            navigator.share({files: [file], title: String(title || '레키 정리'), text: String(sub || '')}).then(function () {
              setToast(' 정리 이미지를 공유했어요.');
            })['catch'](function () {});
            return;
          }
        }
      } catch (eSh) {}
      try {
        var a = document.createElement('a');
        a.href = cv.toDataURL('image/png');
        a.download = name;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setToast(' 정리 이미지를 저장했어요! (다운로드 폴더)');
      } catch (eD) { setToast('이 브라우저에서는 이미지 저장이 안 됩니다. 길게 눌러 저장해 주세요.'); }
    };
    if (cv.toBlob) cv.toBlob(function (b) { save(b); }, 'image/png');
    else save(null);
  } catch (e) { setToast('정리 이미지를 만들지 못했어요.'); }
}
function rkVisionLines(res, cat) {
  var out = [];
  if (cat === 'general') {
    out.push(' 레키 사물 분석 결과');
    var nm = String(res.name || '').trim();
    var kd = String(res.kind || '').trim();
    out.push('• 이름: ' + (nm || '확인되지 않음') + (kd ? ' (' + kd + ')' : ''));
    var fe = Array.isArray(res.features) ? res.features.filter(Boolean) : [];
    if (fe.length) { out.push('• 눈에 보이는 특징'); fe.slice(0, 6).forEach(function (x) { out.push('   · ' + x); }); }
    var care = Array.isArray(res.care) ? res.care.filter(Boolean) : [];
    if (care.length) { out.push('• 관리·이용법'); care.slice(0, 5).forEach(function (x) { out.push('   · ' + x); }); }
    if (res.notes) out.push('•  참고: ' + res.notes);
    if (res.summary) out.push(' ' + res.summary);
  } else if (cat === 'building') {
    out.push(' 간판·건물 레키 분석');
    if (res.signText) out.push('• 간판 글자: ' + String(res.signText).slice(0, 160));
    var bn = String(res.businessName || '').trim(), bk = String(res.businessKind || '').trim();
    if (bn || bk) out.push('• 상호·업종: ' + [bn, bk].filter(Boolean).join(' · '));
    if (res.addressHint) out.push('• 주소 단서: ' + res.addressHint);
    if (res.phone) out.push('• 전화(사진에서 읽음): ' + res.phone);
    var here = rkNowPlaceName();
    if (here) out.push(' 내 위치 기준: ' + here);
    if (res.summary) out.push(' ' + res.summary);
  } else if (cat === 'card') {
    out.push(' 명함·연락처 정리 결과');
    var cn = String(res.cardName || '').trim(), cc = String(res.cardCompany || res.businessName || '').trim();
    var ct = String(res.cardTitle || res.businessKind || '').trim();
    if (cn || cc) out.push('• 이름·상호: ' + [cn, cc].filter(Boolean).join(' · ') + (ct ? ' (' + ct + ')' : ''));
    var cp = String(res.cardPhone || res.phone || '').trim();
    if (cp) out.push('• 전화: ' + cp);
    if (res.cardEmail) out.push('• 이메일: ' + res.cardEmail);
    if (res.cardAddress || res.addressHint) out.push('• 주소: ' + String(res.cardAddress || res.addressHint));
    if (res.cardExtra) out.push('• 기타: ' + res.cardExtra);
    if (res.summary) out.push(' ' + res.summary);
  } else if (cat === 'document') {
    out.push(' 문서 정리 결과');
    var ttl = String(res.docTitle || '문서').trim();
    out.push('• 문서 종류: ' + ttl + (res.docDate ? ' · ' + res.docDate : ''));
    if (res.docAmount) out.push('• 금액: ' + res.docAmount);
    var its = Array.isArray(res.docItems) ? res.docItems : [];
    var goodIts = its.filter(function (x) { return x && (x.k || x.v); });
    if (goodIts.length) {
      out.push('• 핵심 항목');
      goodIts.slice(0, 12).forEach(function (x) { out.push('   · ' + String(x.k || '') + ': ' + String(x.v || '')); });
    }
    if (res.summary) out.push(' 요약: ' + res.summary);
    var todo = Array.isArray(res.docTodo) ? res.docTodo.filter(Boolean) : [];
    if (todo.length) { out.push('•  해야 할 일'); todo.slice(0, 5).forEach(function (x) { out.push('   · ' + x); }); }
    /* v619 — 사업자등록증이면 읽힌 사업자 정보를 한 줄로 짚어 준다 */
    if (rkVisionCertLike(res)) {
      var ci = rkVisionCertInfo(res);
      out.push('• 사업자 정보: ' + [ci.name, ci.no, ci.ceo].filter(Boolean).join(' · ') + ' → 세금계산서에 바로 넣기');
    }
  }
  return out;
}
function rkVisionSavePng(res, cat) {
  if (cat === 'document') {
    var lines = [];
    var its = (Array.isArray(res.docItems) ? res.docItems : []).filter(function (x) { return x && (x.k || x.v); });
    if (its.length) lines.push('# 핵심 항목\n' + its.slice(0, 12).map(function (x) { return String(x.k || '') + ': ' + String(x.v || ''); }).join('\n'));
    if (res.summary) lines.push('# 요약\n' + res.summary);
    var todo = (Array.isArray(res.docTodo) ? res.docTodo : []).filter(Boolean);
    if (todo.length) lines.push('# 해야 할 일\n' + todo.slice(0, 6).map(function (x, i) { return (i + 1) + '. ' + x; }).join('\n'));
    var subTxt = [res.docAmount ? ('금액 ' + res.docAmount) : '', res.docDate || ''].filter(Boolean).join(' · ');
    rkVisionPng(' ' + String(res.docTitle || '문서 정리'), subTxt, lines, '문서정리');
    return;
  }
  var lines2 = [];
  if (res.name || res.kind) lines2.push('# 이름\n' + [res.name, res.kind ? '(' + res.kind + ')' : ''].filter(Boolean).join(' '));
  var fe = (Array.isArray(res.features) ? res.features : []).filter(Boolean);
  if (fe.length) lines2.push('# 특징\n' + fe.slice(0, 6).map(function (x) { return '· ' + x; }).join('\n'));
  var care = (Array.isArray(res.care) ? res.care : []).filter(Boolean);
  if (care.length) lines2.push('# 관리·이용법\n' + care.slice(0, 5).map(function (x) { return '· ' + x; }).join('\n'));
  if (res.notes) lines2.push('# 참고\n' + res.notes);
  if (res.summary) lines2.push('# 요약\n' + res.summary);
  rkVisionPng(' 레키 사물 분석', String(res.name || res.kind || ''), lines2, '레키사물분석');
}
function rkVisionPlaceLookup(res, putText, host) {
  var name = String(res.businessName || '').trim();
  if (!name) {
    var st = String(res.signText || '').split('/')[0].trim();
    name = st.replace(/[0-9]{2,4}-[0-9]{3,4}-[0-9]{4}/g, '').trim();
  }
  if (!name) { putText(null, null); return; }
  var kind = String(res.businessKind || '').trim();
  var area = rkNowPlaceName();
  var me = rkNowLatLng();
  var q = (name + (kind ? ' ' + kind : '')).trim();
  var got = {items: null, geo: null}, left = 2;
  function finish() {
    if (--left > 0) return;
    var items = got.items || [], geo = got.geo;
    var lines = [];
    if (geo && geo.km != null) {
      lines.push(' 내 위치에서 ' + rkDistTxt(geo.km) + (geo.addr ? (' · ' + geo.addr) : ''));
    }
    if (items.length) {
      lines.push(' 지도·검색으로 확인한 장소');
      items.slice(0, 3).forEach(function (it, i) {
        var who = (i === 0 && geo && geo.km != null) ? rkDistTxt(geo.km) : '';
        lines.push('   ' + (i + 1) + '. ' + String(it.name || '') + (it.kind ? ' (' + it.kind + ')' : '')
          + (it.address ? ' — ' + it.address : '') + (it.phone ? ' · ' + it.phone : '') + (i > 0 && it.note ? ' · ' + it.note : ''));
      });
    } else if (!geo) {
      lines.push(' 지도 앱에서 ‘' + q + '’으로 바로 확인하실 수 있어요.');
    }
    putText(lines, {items: items, geo: geo, q: q});
  }
  try {
    fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/place-search', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({appMode: (window.rkEffMode ? rkEffMode(q) : 'daily'), query: q, area: area, want: 'place', near: me ? (me.lat + ',' + me.lng) : ''})
    }).then(function (r) { return r && r.ok ? r.json() : null; }).then(function (j) {
      if (j && j.ok) {
        if (Array.isArray(j.items) && j.items.length) got.items = j.items;
        else if (j.text && !/^[\s`]*[\[{]/.test(String(j.text))) got.items = [{name: String(j.text).split('\n')[0].slice(0, 60), kind: '', address: '', phone: '', note: ''}];
      }
      finish();
    }).catch(function () { finish(); });
  } catch (e) { finish(); }
  if (me) {
    try {
      nearbyJson('search', {lat: me.lat, lng: me.lng, q: name}, 3500, function (j) {
        var rows = rkGeoRows(j), best = null;
        for (var i = 0; i < rows.length; i++) {
          var e = rows[i] || {}, tg = e.tags || {};
          var nm2 = String(tg['name:ko'] || tg.name || e.name || (e.display_name ? String(e.display_name).split(',')[0] : '')).trim();
          var la = (typeof e.lat === 'number') ? e.lat : (e.center && e.center.lat);
          var lo = (typeof e.lon === 'number') ? e.lon : (e.center && e.center.lon);
          la = parseFloat(la); lo = parseFloat(lo);
          if (!isFinite(la) || !isFinite(lo)) continue;
          var km = haversineKm(me.lat, me.lng, la, lo);
          if (!best || km < best.km) best = {name: nm2, km: km, lat: la, lng: lo, addr: e.display_name ? String(e.display_name).split(',').slice(0, 3).join(' ') : ''};
        }
        got.geo = best;
        finish();
      });
    } catch (e2) { finish(); }
  } else { finish(); }
}
var rkLastVision = { text: '', spoken: '', res: null, cat: '', at: 0, q: '' };
function rkVisionRemember(text, res, cat, spoken) {
  try {
    rkLastVision = {
      text: String(text || ''), spoken: String(spoken || '').slice(0, 600),
      res: res || null, cat: cat || '', at: Date.now(), q: ''
    };
  } catch (e) {}
}
function rkVisionSpokenOf(res, cat) {
  res = res || {};
  var nm = String(res.name || '').trim(), kd = String(res.kind || '').trim();
  var fe = Array.isArray(res.features) ? res.features.filter(Boolean) : [];
  var sm = String(res.summary || '').replace(/\s+/g, ' ').trim();
  if (cat === 'general') {
    return ['사진 분석 결과입니다.', nm ? (nm + (kd ? ' (' + kd + ')' : '') + '입니다.') : '',
      fe.slice(0, 2).join('. '), sm].filter(Boolean).join(' ').slice(0, 320);
  }
  if (cat === 'building') {
    var bn = String(res.businessName || res.signText || '').trim();
    return ['간판·건물 분석 결과입니다.', bn ? (bn + '입니다.') : '', sm].filter(Boolean).join(' ').slice(0, 320);
  }
  if (cat === 'card') {
    var cn = String(res.cardName || '').trim(), cc = String(res.cardCompany || res.businessName || '').trim();
    var cp = String(res.cardPhone || res.phone || '').trim();
    return ['명함을 읽었습니다.', [cn, cc].filter(Boolean).join(' '), cp ? ('전화 ' + cp + '.') : '', sm].filter(Boolean).join(' ').slice(0, 320);
  }
  if (cat === 'document') {
    return ['문서 정리 결과입니다.', String(res.docTitle || '').trim(),
      res.docAmount ? ('금액 ' + res.docAmount + '.') : '', sm].filter(Boolean).join(' ').slice(0, 320);
  }
  if (cat === 'ask') return String((res && res.answer) || sm || '').slice(0, 600);
  return sm.slice(0, 320);
}
function rkVisionSpeak(t) {
  var txt = String(t || '').trim();
  if (!txt) return false;
  try { stopSpeaking(); } catch (e0) {}
  try {
    if (typeof speak === 'function') speak(txt, 'ko');
    else say(txt);
  } catch (e1) {
    try { say(txt); } catch (e2) {}
  }
  try { setToast(' 분석 결과를 소리로 읽어 드립니다.'); } catch (e3) {}
  return true;
}
function rkVisionAutoSay(t) {
  var txt = String(t || '').trim();
  if (!txt) return false;
  var voice = false;
  try { voice = (Date.now() - (window._rkCamVoiceAskAt || 0) < 45000); } catch (e0) {}
  if (!voice) { try { voice = (typeof rkHfTalkOn === 'function' && rkHfTalkOn()); } catch (e1) {} }
  if (!voice) { try { voice = (typeof rkRtActive !== 'undefined' && rkRtActive); } catch (e2) {} }
  if (!voice) {
    try {
      voice = !!(typeof rkCamVoice !== 'undefined' && rkCamVoice && rkCamVoice.on &&
        typeof rkCamIsOpen === 'function' && rkCamIsOpen());
    } catch (e3) {}
  }
  if (voice) return rkVisionSpeak(txt);
  try { say(txt); } catch (e4) {}
  return false;
}
function rkVisionReadAloud() {
  var t = (rkLastVision && (rkLastVision.spoken || rkLastVision.text)) || '';
  /* v529(#64402) — 분석 결과는 화면(#cam-res · #cam-vision-box · #vision-sheet)에 보이는데
     rkLastVision 이 비어 있는 경우(다른 경로로 그려졌거나 새로고침 후)에도 그 글을 읽는다. */
  if (!t) {
    try {
      var _boxIds = ['cam-res', 'cam-vision-box', 'vision-res', 'vision-sheet'];
      for (var _bi = 0; _bi < _boxIds.length && !t; _bi++) {
        var _bx = document.getElementById(_boxIds[_bi]);
        if (!_bx) continue;
        if (_boxIds[_bi] === 'vision-sheet' && _bx.hidden) continue;
        var _bt = String(_bx.textContent || '').replace(/\s+/g, ' ').trim();
        if (_bt.length > 4 && !/찾고 있어요|기다려|준비 중|판독하고 있어요|분석하고 있어요|읽지 못했어요|받지 못했어요/.test(_bt)) t = _bt.slice(0, 600);
      }
    } catch (eBox) {}
  }
  if (t) { rkVisionSpeak(t); return true; }
  var shot = (typeof rkCam !== 'undefined' && rkCam) ? rkCam.shot : null;
  if (shot && shot.kind === 'photo') {
    window._rkCamVoiceAskAt = Date.now();
    rkCamVoice.autoAsk = false;
    try { rkCamAskPhoto(); } catch (e0) {}
    try { if (typeof rkCamVoiceHint === 'function') rkCamVoiceHint(' 사진을 분석해서 결과를 말로 알려 드릴게요.'); } catch (e1) {}
    return true;
  }
  rkVisionSpeak('아직 사진 분석 결과가 없습니다. 카메라로 사진을 찍고 “분석해 줘”라고 말해 주세요.');
  return false;
}
function rkVisionOther(res, opts) {
  opts = opts || {};
  var cat = rkVisionCat(res);
  var lines = rkVisionLines(res, cat);
  var text = lines.join('\n');
  var host = null, bub = null;
  try { rkVehLeft = 0; } catch (e0) {}
  if (opts.box) {
    opts.box.hidden = false;
    opts.box.style.whiteSpace = 'pre-line';
    opts.box.textContent = text;
    host = opts.box;
  } else {
    bub = addBub('ai', text);
    host = bub || null;
  }
  if (!host) return;
  var row = document.createElement('div');
  row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:9px;';
  if (cat === 'card') {
    rkVisionContactRow(res, row);
    row.appendChild(rkVisionBtn(' 복사', 'border:1px solid #cbd5e1;background:#fff;color:#0f172a;', function () {
      try { navigator.clipboard.writeText(text); setToast(' 연락처 내용을 복사했어요.'); } catch (e) {}
    }));
  } else if (cat === 'document') {
    row.appendChild(rkVisionBtn(' 정리 이미지로 저장(PNG)', 'border:none;background:#0f172a;color:#fff;', function () { rkVisionSavePng(res, 'document'); }));
    row.appendChild(rkVisionBtn(' 문자로 보내기', 'border:1px solid #93c5fd;background:#eff6ff;color:#1d4ed8;', function () {
      var t = [String(res.docTitle || '문서'), res.docDate || '', res.docAmount ? ('금액 ' + res.docAmount) : '', res.summary || ''].filter(Boolean).join('\n');
      try { location.href = 'sms:?body=' + encodeURIComponent('[문서 정리]\n' + t); } catch (e) {}
    }));
    row.appendChild(rkVisionBtn(' 복사', 'border:1px solid #cbd5e1;background:#fff;color:#0f172a;', function () {
      try { navigator.clipboard.writeText(text); setToast(' 문서 정리 내용을 복사했어요.'); } catch (e) {}
    }));
    if (rkVisionCertLike(res)) rkVisionCertRow(res, row, opts);
  } else if (cat === 'general') {
    row.appendChild(rkVisionBtn(' 정리 이미지로 저장(PNG)', 'border:none;background:#0f172a;color:#fff;', function () { rkVisionSavePng(res, 'general'); }));
    var qq = [res.name, res.kind].filter(Boolean).join(' ');
    if (qq) row.appendChild(rkVisionLink(' 자세히 검색', 'border:1px solid #86efac;background:#ecfdf5;color:#15803d;', 'https://search.naver.com/search.naver?query=' + encodeURIComponent(qq)));
    row.appendChild(rkVisionBtn(' 복사', 'border:1px solid #cbd5e1;background:#fff;color:#0f172a;', function () {
      try { navigator.clipboard.writeText(text); setToast(' 분석 내용을 복사했어요.'); } catch (e) {}
    }));
  } else if (cat === 'building') {
    var nm = String(res.businessName || res.signText || '').trim();
    var bCon = rkVisionContact(res);
    if (bCon.name || (bCon.tels && bCon.tels.length)) {
      row.appendChild(rkVisionBtn(' 연락처 저장', 'border:none;background:#1d4ed8;color:#fff;', function () { window.rkVcfSaveContact(bCon); }));
    }
    if (res.phone) {
      row.appendChild(rkVisionLink(' ' + res.phone, 'border:none;background:#dc2626;color:#fff;', 'tel:' + String(res.phone).replace(/[^0-9+]/g, '')));
    }
    if (nm) row.appendChild(rkVisionLink(' 네이버 검색', 'background:#ecfdf5;border:1px solid #10b981;color:#065f46;', 'https://search.naver.com/search.naver?query=' + encodeURIComponent(nm)));
  }
  if (row.children.length) host.appendChild(row);
  if (cat === 'building') {
    var navHost = document.createElement('div');
    host.appendChild(navHost);
    rkVisionNaviBtns(navHost, String(res.businessName || res.signText || '').split('/')[0].trim(), null, null);
    var extra = document.createElement('div');
    extra.style.cssText = 'margin-top:8px;font-size:12.5px;line-height:1.55;color:#0f172a;white-space:pre-line;';
    extra.textContent = ' 실제 장소·전화·거리를 확인하고 있어요…';
    host.appendChild(extra);
    rkVisionPlaceLookup(res, function (moreLines, info) {
      if (!moreLines || !moreLines.length) { if (extra.parentNode) extra.parentNode.removeChild(extra); return; }
      extra.textContent = moreLines.join('\n');
      /* 1번 장소가 실제 주소를 알려 주면 티맵·카카오·네이버를 길안내(좌표)로 다시 깐다 */
      var first = (info && info.items && info.items[0]) || null;
      var geo = info && info.geo;
      if (geo && geo.lat && geo.lng) {
        navHost.innerHTML = '';
        rkVisionNaviBtns(navHost, (first && first.name) || geo.name || String(res.businessName || ''), geo.lat, geo.lng);
      }
      if (first && first.phone && !res.phone) {
        var callRow = document.createElement('div');
        callRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;';
        callRow.appendChild(rkVisionLink(' ' + first.phone, 'border:none;background:#dc2626;color:#fff;', 'tel:' + String(first.phone).replace(/[^0-9+]/g, '')));
        callRow.appendChild(rkVisionLink(' 지도에서 보기', 'border:1px solid #93c5fd;background:#eff6ff;color:#1d4ed8;', 'https://map.naver.com/p/search/' + encodeURIComponent(first.name + (first.address ? ' ' + first.address : ''))));
        extra.appendChild(callRow);
      }
    }, host);
  }
  /* 다시 찍기 — 카메라 창이 열려 있으면 그 자리에서, 아니면 카메라를 연다 */
  if (opts.keepCamera) {
    var row2 = document.createElement('div');
    row2.style.cssText = 'display:flex;gap:6px;margin-top:6px;';
    row2.appendChild(rkVisionBtn(' 다음 사진 찍기', 'border:none;background:#0284c7;color:#fff;', function () { try { rkCamRetake(); } catch (e) {} }));
    row2.appendChild(rkVisionBtn(' 갤러리 사진 추가', 'border:1px solid #94a3b8;background:#fff;color:#0f172a;', function () { try { if (typeof rkCamDeviceGallery === 'function') rkCamDeviceGallery(); else if (typeof pickFromGallery === 'function') pickFromGallery(); } catch (e) {} }));
    host.appendChild(row2);
  }
  try {
    var _sp = rkVisionSpokenOf(res, cat);
    rkVisionRemember(text, res, cat, _sp);
    rkVisionAutoSay(_sp || String(res.summary || ('분석을 마쳤습니다. ' + (res.name || ''))).slice(0, 160));
  } catch (eSay) {}
  try { var lg = document.getElementById('v-log'); if (lg && bub) scrollBubIntoRead(lg, bub); } catch (eSc) {}
}
function rkVisionCertInfo(res) {
  res = res || {};
  var o = { name: '', no: '', ceo: '', addr: '', email: '' };
  var nm = String(res.businessName || res.cardCompany || '').replace(/\s+/g, ' ').trim();
  if (nm) o.name = nm;
  var its = Object.prototype.toString.call(res.docItems) === '[object Array]' ? res.docItems : [];
  for (var i = 0; i < its.length; i++) {
    var row = its[i] || {};
    var k = String(row.k || '').replace(/\s+/g, '');
    var v = String(row.v || '').replace(/\s+/g, ' ').trim();
    if (!k || !v) continue;
    if (!o.no && /사업자(등록)?번호/.test(k)) {
      var dg = v.replace(/[^0-9]/g, '');
      if (dg.length === 10) o.no = dg.slice(0, 3) + '-' + dg.slice(3, 5) + '-' + dg.slice(5);
      continue;
    }
    if (!o.ceo && /(대표자|대표|성명)/.test(k)) { o.ceo = v; continue; }
    if (!o.addr && /(주소|소재지|사업장)/.test(k)) { o.addr = v; continue; }
    if (!o.email && /(이메일|메일|전자우편)/.test(k)) { o.email = v; continue; }
    if (!o.name && /(상호|법인명|업체명|회사명|명칭)/.test(k)) { o.name = v; }
  }
  return o;
}
function rkVisionCertLike(res) {
  if (!res) return false;
  if (/사업자\s*등록증|사업자등록증명/.test(String(res.docTitle || ''))) return true;
  if (String(res.category || '') !== 'document') return false;
  var its = Object.prototype.toString.call(res.docItems) === '[object Array]' ? res.docItems : [];
  var hasNo = false, hasNm = false;
  for (var i = 0; i < its.length; i++) {
    var k = String((its[i] && its[i].k) || '').replace(/\s+/g, '');
    if (/사업자(등록)?번호/.test(k)) hasNo = true;
    if (/(상호|법인명|업체명|회사명)/.test(k)) hasNm = true;
  }
  return hasNo && hasNm;
}
function rkVisionCertAsk(info, cb) {
  try { if (window.rkBizCertApply) { cb(window.rkBizCertApply(info, {})); return; } } catch (e) {}
  cb(null);
}
function rkVisionCertRow(res, row, opts) {
  opts = opts || {};
  var info = rkVisionCertInfo(res);
  var st = document.createElement('div');
  st.style.cssText = 'flex:1 1 100%;margin-top:6px;padding:8px 10px;border-radius:10px;background:#eff6ff;border:1px solid #93c5fd;'
    + 'font-size:12px;font-weight:800;line-height:1.5;color:#0b3a53;white-space:pre-line;';
  st.textContent = '사업자등록증입니다 — 사업자 정보를 읽어 자동 등록하는 중입니다…';
  row.appendChild(rkVisionBtn('세금계산서 공급받는자에 넣기', 'border:none;background:#0f172a;color:#fff;', function () {
    try { if (window.rkTaxOpenCert) window.rkTaxOpenCert(info, 'b'); } catch (e) {}
  }));
  row.appendChild(rkVisionBtn('내 공급자로 등록', 'border:none;background:#0284c7;color:#fff;', function () {
    try { if (window.rkTaxCertMine) window.rkTaxCertMine(info); } catch (e) {}
  }));
  row.appendChild(st);

  var done = function (inf) {
    rkVisionCertAsk(inf, function (reg) {
      var whereMine = !!(reg && reg.where === 'mine');
      st.textContent = '사업자등록증이 자동 등록됐습니다 — 부족한 부분만 수정하세요.\n'
        + (whereMine ? '내 사업자(공급자)로 저장' : '거래처(공급받는자)로 저장')
        + ' · ' + [inf.name, inf.no].filter(Boolean).join(' · ')
        + (inf.ceo ? '\n대표자 ' + inf.ceo : '') + (inf.addr ? '\n' + inf.addr : '');
      try { if (typeof setToast === 'function') setToast('사업자등록증이 자동 등록됐습니다 — 부족한 부분만 수정하세요'); } catch (eT) {}
    });
  };
  var fallback = function () {
    if (info.name || info.no) { done(info); return; }
    st.textContent = '사업자등록증은 확인됐지만 상호·사업자등록번호를 읽지 못했습니다 — 글자가 잘 보이게 다시 찍거나 [내 공급자로 등록]을 눌러 직접 고쳐 주세요.';
  };
  if (opts.dataUrl) {
    var api = (typeof RK_AI_URL === 'string' ? RK_AI_URL : 'https://rekka-ai-proxy.mokis6440.workers.dev') + '/api/vision';
    var q = (typeof window.rkTaxCertPrompt === 'function') ? window.rkTaxCertPrompt()
      : '이 사진은 사업자등록증입니다. 상호, 사업자등록번호, 대표자, 주소, 이메일에 해당하는 값을 찾아 주세요.';
    fetch(api, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: opts.dataUrl, mode: 'ask', appMode: 'life', q: q })
    }).then(function (r) { return r.json(); }).then(function (j) {
      var ans = (j && j.ok && j.result) ? String(j.result.answer || '') : '';
      var parsed = (typeof window.rkTaxParseCert === 'function') ? window.rkTaxParseCert(ans) : null;
      if (parsed && (parsed.name || parsed.no)) {
        ['ceo', 'addr', 'email'].forEach(function (k) { if (!parsed[k] && info[k]) parsed[k] = info[k]; });
        if (!parsed.name && info.name) parsed.name = info.name;
        if (!parsed.no && info.no) parsed.no = info.no;
        done(parsed);
      } else { fallback(); }
    })['catch'](function () { fallback(); });
  } else {
    fallback();
  }
  return true;
}
window.rkAnalyzeLastPhoto = function (srcOpt, opts) {
  opts = opts || {};
  var keepCam = !!opts.keepCamera;
  var src = srcOpt || (rkCam && rkCam.shot && rkCam.shot.file) || null;
  if (!src) {
    var imgs = document.querySelectorAll('#v-log .ph-bub img');
    if (imgs && imgs.length) src = imgs[imgs.length - 1];
  }
  if (!src) {
    try { if (!keepCam && typeof enterChat === 'function') enterChat(); } catch (e0) {}
    var msgNo = ' 현장 사진을 찍거나 갤러리에서 불러와 주시면 바로 차종·렉카 대수·하체작업을 판독해 드릴게요!\n\n 레키 판독 잘 되는 촬영 기준 (행동지침)\n① 사고 차량 전체가 렉카에 가리지 않게 대각선·측면에서 1장\n② 현장에 투입된 대형 렉카(최고 5대)가 모두 한 컷에 들어오게\n③ 챔버·에어라인·액슬/프로펠러 샤프트 하체작업은 따로 근접 1장\n④ 어두운 야간엔 라이트 켜고 흔들림 없이 선명하게';
    try {
      var bNo = addBub('ai', msgNo);
      if (bNo) {
        var row = document.createElement('div');
        row.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;';
        var btns = [
          [' 사진 찍기', function () { try { rkCamOpen('photo'); } catch (e) {} }],
          [' 동영상으로', function () { try { rkCamOpen('video'); } catch (e) {} }],
          [' 갤러리 불러오기', function () { try { pickFromGallery(); } catch (e) {} }]
        ];
        btns.forEach(function (it) {
          var bt = document.createElement('button');
          bt.type = 'button';
          bt.textContent = it[0];
          bt.style.cssText = 'flex:1 1 auto;padding:8px 10px;border-radius:10px;border:1px solid #cbd5e1;background:#f8fafc;font-size:13px;font-weight:700;cursor:pointer;';
          bt.onclick = it[1];
          row.appendChild(bt);
        });
        bNo.appendChild(row);
      }
      say(msgNo);
    } catch (e1) {}
    setTimeout(function () {
      try {
        var pm = document.getElementById('photo-menu');
        if (pm && pm.hidden && typeof togglePhotoMenu === 'function') togglePhotoMenu();
      } catch (e2) {}
    }, 200);
    return;
  }
  try { if (!keepCam && typeof enterChat === 'function') enterChat(); } catch (e2) {}
  setToast(' 레키가 현장 사진(차종·렉카 대수·하체작업)을 판독 중이에요…');
  var camBox = null;
  if (keepCam) {
    camBox = document.getElementById(opts.resultBoxId || 'cam-vision-box');
    if (!camBox) {
      var acts = document.getElementById('cam-acts');
      if (acts && acts.parentNode) {
        camBox = document.createElement('div');
        camBox.id = 'cam-vision-box';
        camBox.style.cssText = 'margin:8px 12px 4px;padding:10px 12px;border-radius:12px;background:#f0f9ff;border:1px solid #bae6fd;font-size:12.5px;line-height:1.5;color:#0f172a;white-space:pre-line;';
        acts.parentNode.insertBefore(camBox, acts);
      }
    }
    if (camBox) { camBox.hidden = false; camBox.textContent = ' 레키가 현장 사진을 판독하고 있어요… (카메라는 닫히지 않으니 계속 이어서 찍으실 수 있어요)'; }
  }
  var waitB = null;
  try { waitB = addBub('ai', ' 현장 사진을 레키로 판독하고 있어요… 잠시만 기다려 주세요.'); } catch (e3) {}
  rkImgToDataUrlBig(src, async function (dataUrl) {
    if (!dataUrl) {
      if (waitB && waitB.parentNode) waitB.parentNode.removeChild(waitB);
      if (camBox) camBox.textContent = '사진을 읽지 못했어요. 다시 한 번 찍어 주세요.';
      addBub('ai', '사진을 읽지 못했어요. 다시 한 번 찍어 올려 주세요.');
      return;
    }
    /* v199 — 견적서·계산서 공유 시 현장 사진도 한 번에 같이 보낼 수 있도록 보관 */
    try {
      window._rkSceneShots = window._rkSceneShots || [];
      if (src instanceof File) {
        if (window._rkSceneShots.indexOf(src) < 0) window._rkSceneShots.push(src);
      } else {
        var bParts = dataUrl.split(',');
        var bBin = atob(bParts[1] || '');
        var bArr = new Uint8Array(bBin.length);
        for (var bi = 0; bi < bBin.length; bi++) bArr[bi] = bBin.charCodeAt(bi);
        var shotF = new File([bArr], '현장사진_' + (window._rkSceneShots.length + 1) + '.jpg', { type: 'image/jpeg' });
        window._rkSceneShots.push(shotF);
      }
      if (window._rkSceneShots.length > 20) window._rkSceneShots = window._rkSceneShots.slice(-20);
    } catch (eShot) {}
    /* v541 — 차종·번호판은 더 큰 사진(1536px)으로 따로 확인해 함께 보낸다 */
    var hiUrl = '';
    try { hiUrl = await new Promise(function (res) { rkImgToDataUrl(src, function (u) { res(u || ''); }, 1536); }); } catch (eHi) {}
    fetch('https://rekka-ai-proxy.mokis6440.workers.dev/api/vision', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ image: dataUrl, imageHi: hiUrl || '' })
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (waitB && waitB.parentNode) waitB.parentNode.removeChild(waitB);
      if (!j || !j.ok || !j.result) {
        if (camBox) camBox.textContent = '판독 응답이 잠시 지연됐어요. 한 번 더 눌러 주세요.';
        addBub('ai', '사진 판독 서버 응답이 잠시 지연됐어요. 차종이나 상황을 말씀해 주시면 바로 계산해 드릴게요.');
        return;
      }
      var res = j.result;
      /* v489 — 차량이 아닌 사진(간판·꽃·물건·문서)은 전용 카드로 */
      if (rkVisionCat(res) !== 'vehicle') {
        rkVisionOther(res, {box: camBox, keepCamera: keepCam, bubHint: true, dataUrl: dataUrl});
        return;
      }
      var tier = parseInt(res.tier, 10) || 0;
      var cranes = parseInt(res.cranes, 10) || 0;
      var under = !!res.undercar;
      /* v541 — 에어호스가 피견인차에 연결됐으면 에어공급(하체작업), 후방(후면) 견인이면 핸들고정작업 필수 */
      var air = rkAirSupplyOk(res, '');
      if (air) under = true;
      var rearTow = /^rear$/i.test(String(res.towDirection || '')) || !!res.handleFix;
      window._rkRearTow = !!rearTow;
      var camNoteEl = document.getElementById('cam-note-input');
      var camNote = camNoteEl ? String(camNoteEl.value || '').trim() : '';
      var lines = [' 현장 사진 레키 판독 결과'];
      if (res.towedVehicle) lines.push('• 피견인 차량: ' + String(res.towedVehicle).replace(/\s+/g, ' ').trim());
      if (res.carType) lines.push('• 추정 차종·톤수: ' + res.carType + (tier >= 1 && tier <= 5 ? ' (' + tier + '구간)' : ''));
      if (cranes > 0) lines.push('• 현장 대형 렉카(크레인): ' + cranes + '대 확인');
      /* v518 — 사진에 보이는 작업 형태(타이어 펑크·지렁이 수리·휠 파손·배터리 방전·사고 파손…)를 그대로 짚어 준다 */
      var _wt1 = String(res.workType || '').replace(/\s+/g, ' ').trim();
      var _wd1 = String(res.workDetail || '').replace(/\s+/g, ' ').trim();
      if (_wt1) lines.push('• 작업 형태: ' + _wt1 + (_wd1 ? (' — ' + _wd1) : ''));
      var _rs1 = (Object.prototype.toString.call(res.rescueSignals) === '[object Array]') ? res.rescueSignals.filter(Boolean).slice(0, 5) : [];
      if (_rs1.length) lines.push('• 특수 구난: ' + _rs1.join(' · ') + ' → 현장 확인 후 별도 협의');
      var _sp1 = rkVisionSpecialLines(res);
      for (var _spi = 0; _spi < _sp1.length; _spi++) lines.push(_sp1[_spi]);
      /* v541 — 판독이 안 되거나 불확실한 항목만 골라서 안내한다 */
      /* v542 — 판독 안 된 항목만 부수 설명 없이 짧은 한 줄로 */
      var _unclear = [];
      var _dmg = (String(res.workType || '').indexOf('사고 파손') >= 0) || (Object.prototype.toString.call(res.damaged_parts) === '[object Array]' && res.damaged_parts.length > 0);
      if (!(tier >= 1 && tier <= 5) || !String(res.carType || '').trim()) {
        _unclear.push(_dmg ? '톤수 미확인(파손) — 계산서 직접 입력' : '톤수 미확인 — 사진 추가');
      }
      if (res.specialEquip) _unclear.push('특장 공차중량 — 등록증 확인');
      if (!String(res.plateNumber || '').trim()) _unclear.push('번호판 미확인 — 직접 입력');
      if (String(res.workType || '').indexOf('견인') >= 0 && !String(res.towDirection || '').trim()) _unclear.push('견인 방향 미확인 — 핸들고정 확인');
      var _lifted = String(res.rigKind || '') === 'towing_bar' || String(res.rigKind || '') === 'crane_lift' || res.rigLift === true;
      if ((parseInt(res.cranes, 10) || 0) >= 1 && !res.winchVisible && !_lifted && String(res.workType || '').indexOf('구난') >= 0) _unclear.push('윈치 미확인 — 사진 추가');
      var _unsure = _unclear.length > 0;
      if (_unsure) lines.push(' 확인 필요: ' + _unclear.join(' · '));
      if (res.plateNumber) lines.push('• 피견인차 차량번호: ' + String(res.plateNumber).replace(/\s+/g, '') + ' (계산서 자동 입력)');
      if (res.plateWarn) lines.push('•  ' + String(res.plateWarn).slice(0, 120));
      lines.push('• 하체작업(챔버·에어·샤프트): ' + (under ? ('필요/감지 — ' + (res.undercarDetail || (air ? '에어공급(에어호스 연결)' : '하체작업'))) : '특이 부위 미감지'));
      /* v542 — 하체 세부 부품명 · 특수장비(토잉바·크레인) 감지 줄 */
      var _partL1 = rkVisionPartLines(res);
      for (var _pli1 = 0; _pli1 < _partL1.length; _pli1++) lines.push(_partL1[_pli1]);
      var _rigL1 = rkVisionRigLines(res);
      for (var _rli1 = 0; _rli1 < _rigL1.length; _rli1++) lines.push(_rigL1[_rli1]);
      if (air) lines.push('• 에어공급: 견인차 에어호스가 피견인차에 연결됨 → 하체작업(에어공급) 포함');
      if (rearTow) lines.push('• 견인 방식: 후방(후면) 견인 → 핸들고정작업 필수 (하체작업 1건 단가 합산)');
      else if (/^front$/i.test(String(res.towDirection || ''))) lines.push('• 견인 방식: 전방(앞) 견인 → 핸들고정작업 해당 없음');
      if (res.summary) lines.push('• 현장 요약: ' + res.summary);
      if (camNote) {
        lines.push('•  특이사항: ' + camNote);
        var extraWon = 0;
        camNote.replace(/(\d+(?:\.\d+)?)\s*만\s*원/g, function (_, n) { extraWon += Math.round(parseFloat(n) * 10000); return _; });
        camNote.replace(/(\d{1,3}(?:,\d{3})+|\d{4,})\s*원/g, function (_, n) { extraWon += parseInt(String(n).replace(/,/g, ''), 10) || 0; return _; });
        if (extraWon > 0 && typeof krw === 'function') lines.push('  ↳ 별도 정산 비용 합계: ' + krw(extraWon));
      }
      /* v541 — TOW_BASE 가 없는 빌드에서도 에어공급·핸들고정 문맥은 반드시 남도록 FEE5 로 계산한다 */
      if (tier >= 1 && tier <= 5) {
        try {
          var base10 = (typeof FEE5 !== 'undefined' && FEE5[0]) ? (FEE5[0][1][tier - 1] || 0) : 0;
          /* v542 — 후방(후면) 견인 핸들고정작업도 하체작업 1건 단가로 합산(중복 없음) */
          var _hbBill = (under || rearTow);
          var hb1 = (typeof hbFee === 'function' && _hbBill) ? hbFee(tier) : 0;
          var tot = base10 + hb1;
          if (base10 > 0) {
            lines.push('');
            lines.push(' 국토부 표준 10km 기본 견적 (' + tier + '구간): ' + krw(tot) + (_hbBill ? ' (하체작업 1건 ' + krw(hb1) + ' 포함' + ((rearTow && !under) ? ' — 후방견인 핸들고정작업' : '') + ')' : ''));
            if (_hbBill && typeof RK_HB_NOTICE === 'string') lines.push('  · ' + RK_HB_NOTICE);
            if (cranes > 1) lines.push('※ 대형 렉카 ' + cranes + '대 투입 시 크레인·구난장비 사용료가 별도 협의됩니다.');
          }
          window._vsLastTier = tier;
          window._rkRearTow = !!rearTow;
          try { rkSetHandleFix(rearTow); } catch (eHd) {}
          try { rkSetSpecial(!!res.specialEquip); } catch (eSp) {}
          /* 다음 질문("발안에서 팔탄까지")과 이어지도록 문맥 반영 + 별도 삭제 전까지 영구 저장 */
          var c = qctx();
          c.tier = tier; c.km = c.km || 10; c.hb = under; c.hbN = under ? 1 : 0;
          c.air = air; c.handle = rearTow; c.towDirection = rearTow ? 'rear' : '';
          if (typeof rkVehSaid !== 'undefined' && res.carType) { rkVehSaid.car = res.carType + (under ? ' 하체작업 1건' : ''); rkVehSaid.at = Date.now(); }
          try {
            localStorage.setItem('rk-vision-ctx-v1', JSON.stringify({
              tier: tier, carType: res.carType || '', cranes: cranes, under: under,
              air: air, handle: rearTow, towDirection: rearTow ? 'rear' : '',
              undercarDetail: res.undercarDetail || '', note: camNote, at: Date.now()
            }));
          } catch (eSt) {}
          if (camNote) {
            try { var cn = document.getElementById('c-note'); if (cn && !cn.value) cn.value = camNote; } catch (eCn) {}
          }
        } catch (eCalc) {}
      } else {
        try { rkSetHandleFix(rearTow); } catch (eH2) {}
      }
      lines.push('');
      lines.push('사진 등록을 마치셨으면, 표준요금계산서로 뽑을까요, 아니면 간단요금표로 뽑을까요?');
      var outTxt = lines.join('\n');
      var bRes = addBub('ai', outTxt);
      if (bRes) {
        var docRow = document.createElement('div');
        docRow.style.cssText = 'display:flex;gap:6px;margin-top:8px;';
        var b1 = document.createElement('button');
        b1.type = 'button';
        b1.textContent = ' 표준요금계산서 뽑기';
        b1.style.cssText = 'flex:1;padding:8px 8px;border-radius:10px;border:none;background:#0f172a;color:#fff;font-size:12.5px;font-weight:700;cursor:pointer;';
        b1.onclick = function () { try { if (typeof openCalculator === 'function') openCalculator(tier || 0); } catch (e) {} };
        var b2 = document.createElement('button');
        b2.type = 'button';
        b2.textContent = ' 간단요금표 뽑기';
        b2.style.cssText = 'flex:1;padding:8px 8px;border-radius:10px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-size:12.5px;font-weight:700;cursor:pointer;';
        b2.onclick = function () { try { if (typeof ask === 'function') ask('표로 보여줘'); } catch (e) {} };
        docRow.appendChild(b1);
        docRow.appendChild(b2);
        bRes.appendChild(docRow);
      }
      if (camBox) {
        camBox.hidden = false;
        camBox.textContent = outTxt;
        if (!opts.hideButtons) {
          var btnRow = document.createElement('div');
          btnRow.style.cssText = 'display:flex;gap:6px;margin-top:8px;';
          var nextBtn = document.createElement('button');
          nextBtn.type = 'button';
          nextBtn.textContent = ' 다음 사진 찍기';
          nextBtn.style.cssText = 'flex:1;padding:8px 8px;border-radius:10px;border:none;background:#0284c7;color:#fff;font-size:12.5px;font-weight:700;cursor:pointer;';
          nextBtn.onclick = function () { try { rkCamRetake(); } catch (e) {} };
          var galBtn = document.createElement('button');
          galBtn.type = 'button';
          galBtn.textContent = ' 갤러리 사진 추가';
          galBtn.style.cssText = 'flex:1;padding:8px 8px;border-radius:10px;border:1px solid #94a3b8;background:#fff;color:#0f172a;font-size:12.5px;font-weight:700;cursor:pointer;';
          galBtn.onclick = function () { try { if (typeof rkCamDeviceGallery === 'function') rkCamDeviceGallery(); else if (typeof pickFromGallery === 'function') pickFromGallery(); } catch (e) {} };
          btnRow.appendChild(nextBtn);
          btnRow.appendChild(galBtn);
          camBox.appendChild(btnRow);

          var outRow = document.createElement('div');
          outRow.style.cssText = 'display:flex;gap:6px;margin-top:6px;';
          var cBtn1 = document.createElement('button');
          cBtn1.type = 'button';
          cBtn1.textContent = _unsure ? ' 표준요금계산서 직접 작성' : ' 표준요금계산서';
          cBtn1.style.cssText = 'flex:1;padding:8px 8px;border-radius:10px;border:none;background:#0f172a;color:#fff;font-size:12.5px;font-weight:700;cursor:pointer;';
          cBtn1.onclick = function () { try { rkCamClose(); if (typeof window.openCalculator === 'function') window.openCalculator(tier || 0); } catch (e) {} };
          var cBtn2 = document.createElement('button');
          cBtn2.type = 'button';
          cBtn2.textContent = ' 간단요금표';
          cBtn2.style.cssText = 'flex:1;padding:8px 8px;border-radius:10px;border:1px solid #94a3b8;background:#fff;color:#0f172a;font-size:12.5px;font-weight:700;cursor:pointer;';
          cBtn2.onclick = function () { try { rkCamClose(); if (typeof window.ask === 'function') window.ask('표로 보여줘'); } catch (e) {} };
          outRow.appendChild(cBtn1);
          outRow.appendChild(cBtn2);
          camBox.appendChild(outRow);
        }
      }
      try {
        var _vsp = (res.carType ? res.carType + '으로 보이며, ' : '') + (cranes > 0 ? '렉카 ' + cranes + '대, ' : '')
          + (air ? '에어공급(에어호스 연결)이 확인됐어요. ' : '') + (rearTow ? '후방(후면) 견인이라 핸들고정작업을 필수로 넣었어요. ' : '')
          + (under ? '하체작업 부위가 확인됐어요. ' : '')
          + (_unsure ? (_unclear.join(' ')) + ' ' : '')
          + '표준요금계산서로 뽑을까요, 간단요금표로 뽑을까요?';
        rkVisionRemember(outTxt, res, 'vehicle', _vsp);
        rkVisionAutoSay(_vsp);
        /* v542 — 크레인·토잉바 등 특수장비 구난 감지 → "특수장비를 이용해서 구난작업을 하셨나요?" */
        try { rkVisionSpecialAskIf(res, {tier: tier, camBox: keepCam ? camBox : null}); } catch (eSq) {}
      } catch (eSay) {}
    }).catch(function () {
      if (waitB && waitB.parentNode) waitB.parentNode.removeChild(waitB);
      if (camBox) camBox.textContent = '네트워크 연결이 원활하지 않아 판독하지 못했어요. 다시 시도해 주세요.';
      addBub('ai', '네트워크 연결이 원활하지 않아 판독하지 못했어요. 다시 시도해 주세요.');
    });
  });
};
function rkCamAskPhoto() {
  var shotFile = (rkCam && rkCam.shot && rkCam.shot.file) || null;
  /* v195 — 카메라 창을 닫지 않고 그 자리에서 판독하고 계속 이어서 추가 촬영할 수 있게 한다 */
  rkAnalyzeLastPhoto(shotFile, { keepCamera: true });
}
function rkCamAskPhotoQ(q) {
  var shot = (rkCam && rkCam.shot && rkCam.shot.file) || null;
  var qq = String(q || '').replace(/\s+/g, ' ').trim().slice(0, 200);
  if (!shot || !qq) { try { rkCamVoiceHint('사진을 찍은 뒤 질문해 주세요.'); } catch (e) {} return false; }
  var camBox = document.getElementById('cam-vision-box');
  if (camBox) { camBox.hidden = false; camBox.textContent = ' ' + qq + '\n 사진을 보며 레키가 답을 찾고 있어요…'; }
  var waitB = null;
  try { waitB = addBub('ai', ' ' + qq + '\n 사진을 보며 답을 찾고 있어요…'); } catch (e0) {}
  rkImgToDataUrl(shot, function (dataUrl) {
    if (!dataUrl) {
      if (waitB && waitB.parentNode) waitB.parentNode.removeChild(waitB);
      if (camBox) camBox.textContent = '사진을 읽지 못했어요. 다시 찍고 질문해 주세요.';
      return;
    }
    var api = (typeof RK_AI_URL === 'string' ? RK_AI_URL : 'https://rekka-ai-proxy.mokis6440.workers.dev') + '/api/vision';
    try { if (window.rkSlowStart) window.rkSlowStart('photo'); } catch (eSlowP0) {}
    fetch(api, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
      body: JSON.stringify({ image: dataUrl, mode: 'ask', q: qq, appMode: 'tow' })
    }).then(function (r) { return r.json(); }).then(function (j) {
      try { if (window.rkSlowDone) window.rkSlowDone('photo'); } catch (eSlowP1) {}
      if (waitB && waitB.parentNode) waitB.parentNode.removeChild(waitB);
      var ans = (j && j.ok && j.result) ? String(j.result.answer || '').trim() : '';
      if (!ans) {
        var fail = '답을 받지 못했어요. 잠시 뒤 다시 질문해 주세요.';
        if (camBox) camBox.textContent = ' ' + qq + '\n' + fail;
        try { addBub('ai', ' ' + qq + '\n' + fail); } catch (eF) {}
        try { rkVisionSpeak(fail); } catch (eF2) {}
        return;
      }
      var txt = ' ' + qq + '\n ' + ans;
      if (camBox) camBox.textContent = txt;
      try { addBub('ai', txt); } catch (eB) {}
      rkVisionRemember(txt, { answer: ans }, 'ask', ans);
      rkVisionSpeak(ans);
    })['catch'](function () {
      try { if (window.rkSlowDone) window.rkSlowDone('photo'); } catch (eSlowP2) {}
      if (waitB && waitB.parentNode) waitB.parentNode.removeChild(waitB);
      var fail = '인터넷 연결이 원활하지 않아 답을 받지 못했어요.';
      if (camBox) camBox.textContent = ' ' + qq + '\n' + fail;
      try { addBub('ai', ' ' + qq + '\n' + fail); } catch (eC) {}
    });
  });
  return true;
}
function rkCamSendRoom() {
  rkCam.tries = 0;
  var go = function () {
    var b = rkCam.bub;
    if (!b) {
      rkCam.tries++;
      if (rkCam.tries < 5) { setToast('사진을 준비하고 있어요…'); setTimeout(go, 350); return; }
      rkCamClose();
      setToast('사진 준비가 늦어지고 있어요. 대화 창의  상황실전송을 눌러 주세요.');
      return;
    }
    rkCamClose();
    setTimeout(function () { try { sendPhotosSms(b); } catch (e) {} }, 90);
  };
  go();
}
function rkCamDeviceCam() {
  var id = (rkCam.mode === 'video') ? 'cam-file-video' : 'v-photo-cam';
  var i = rkCamEl(id);
  if (!i) { rkCamClose(); return; }
  try {
    i.addEventListener('change', function once() {
      i.removeEventListener('change', once);
      setTimeout(function () { rkCamClose(); }, 150);
    });
  } catch (e) {}
  try { i.click(); } catch (e) {}
}
function rkCamDeviceGallery() {
  var i = rkCamEl('v-photo');
  if (i) {
    try {
      i.addEventListener('change', function once() {
        i.removeEventListener('change', once);
        setTimeout(function () { rkCamClose(); }, 150);
      });
    } catch (e) {}
    try { i.click(); return; } catch (e) {}
  }
  rkCamClose();
}
function rkCamDeviceGalleryVideo() {
  var i = rkCamEl('cam-file-video-pick');
  if (i) { try { i.click(); } catch (e) {} }
}
function rkCamPickVideo(ev) {
  var inp = (ev && ev.target) ? ev.target : rkCamEl('cam-file-video');
  var f = (inp && inp.files) ? inp.files[0] : null;
  if (inp) inp.value = '';
  if (!f) return;
  if (!/^video\//.test(f.type || '')) { setToast('동영상 파일만 담을 수 있어요.'); return; }
  var url = '';
  try { url = URL.createObjectURL(f); } catch (e) {}
  rkCamShot({ kind: 'video', file: f, blob: f, url: url, name: f.name || ('렉카연대_현장영상_' + rkCamStamp() + '.webm'), mime: f.type, durMs: 0 });
  rkCamPaint();
  setToast(' 영상을 담았어요.  영상 저장 |  공유로 보내세요.');
}
var RK_TV_SCENES = [
  { f: 'xcient-0-orbit.mp4?v=100',  bgm: 'heavy', badge: ' 360° · 드론뷰' },
  { f: 'xcient-1-dusk.mp4?v=85',    bgm: 'drive', badge: ' 노을출동' },
  { f: 'xcient-2-rain.mp4?v=85',    bgm: 'rain',  badge: ' 빗길출동', beam: [10, 26, 67], beamAt: [1.5, 4.5] },
  { f: 'xcient-3-spring.mp4?v=85',  bgm: 'drive', badge: ' 봄 벚꽃' },
  { f: 'xcient-4-summer.mp4?v=85',  bgm: 'drive', badge: ' 여름 해안 · 드론뷰' },
  { f: 'xcient-5-autumn.mp4?v=85',  bgm: 'drive', badge: ' 가을 단풍' },
  { f: 'xcient-6-winter.mp4?v=85',  bgm: 'drive', badge: ' 겨울 눈길', siren: 1, sirenAt: [1.8] },
  { f: 'xcient-7-traffic.mp4?v=85', bgm: 'drive', badge: ' 정체 긴급출동', horn: 1, hornAt: [1.2] },
  { f: 'xcient-8-reverse.mp4?v=138', bgm: 'idle',  badge: ' 현장 도착 · 드론뷰 마무리' }
];
var RK_BGM_FILES = { heavy: 'bgm-heavy-engine.mp3?v=106', drive: 'bgm-drive.mp3?v=106', rain: 'bgm-rain.mp3?v=106', idle: 'bgm-idle.mp3?v=106' };
var RK_TV_BASE = 'assets/';
var RK_TV_STEP = 0.01;
var RK_TV_VOLMIN = 0.01;
var RK_BGM_KEY = 'rk-bgm-v6';
var RK_BGM_ON = true;
var RK_TV_OUT_SCALE = 0.5;
var RK_TV_FADE = 600;
var RK_TV_LEAD = 0.65;
var RK_BGM_FADE = 250;
var rkTv = { mode: 'tv', fails: 0, i: 0, bad: 0, dir: '', dirAt: 0, act: 0, xfade: 0, wait: 0, preBad: 0, turn: 0 };
var rkBgm = { vol: 0.01, off: false, mood: '', el: null, els: [null, null], act: 0, blocked: false, duck: 0, fade: null, ready: false, started: false };
function rkTvLayers() {
  var out = [], a = document.getElementById('tv-vid-a'), b = document.getElementById('tv-vid-b');
  if (a) out.push(a);
  if (b) out.push(b);
  return out;
}
function rkTvVideo() { var l = rkTvLayers(); return l[rkTv.act] || l[0] || null; }
function rkTvNum(v, d) { v = parseFloat(v); return isFinite(v) ? v : d; }
function rkTvSrc(sc) {
  var f = String((sc && sc.f) || '');
  if (/^(data:|blob:|https?:|\/)/.test(f)) return f;
  return RK_TV_BASE + f;
}
function rkBgmEls() {
  var out = [], a = document.getElementById('tv-bgm-a'), b = document.getElementById('tv-bgm-b');
  if (a) out.push(a);
  if (b) out.push(b);
  if (!out.length) {
    var one = document.getElementById('tv-bgm');            /* 옛 화면(한 장) 호환 */
    if (one) out.push(one);
  }
  return out;
}
function rkBgmSync() {
  var els = rkBgmEls();
  if (!els.length) return;
  var at = els.indexOf(rkBgm.el);
  rkBgm.els = els;
  if (at >= 0) rkBgm.act = at;
  else { rkBgm.act = 0; rkBgm.el = els[0]; }
}
function rkTvChip() {
  var c = document.getElementById('tv-chip');
  if (!c) return;
  var tv = (rkTv.mode !== 'sky');
  c.textContent = tv ? ' 하늘' : ' TV 영상';
  c.setAttribute('aria-pressed', tv ? 'true' : 'false');
  c.setAttribute('aria-label', tv ? '실제 하늘·캐릭터 무대로 보기' : '실사 영상 TV 화면으로 보기');
}
function rkBgmLoad() {
  try {
    var raw = localStorage.getItem(RK_BGM_KEY);
    if (!raw) return;
    var o = JSON.parse(raw) || {};
    if (o.off) rkBgm.off = true;
    if (o.vol != null) rkBgm.vol = Math.min(1, Math.max(RK_TV_VOLMIN, rkTvNum(o.vol, 0.03)));
  } catch (e) {}
}
function rkBgmSave() {
  try { localStorage.setItem(RK_BGM_KEY, JSON.stringify({ vol: rkBgm.vol, off: !!rkBgm.off })); } catch (e) {}
}
function rkBgmPaint() {
  var frame = document.getElementById('tv-frame');
  if (frame) { try { frame.classList.toggle('no-bgm', !RK_BGM_ON); } catch (e) {} }
  var b = document.getElementById('tv-snd');
  var p = document.getElementById('tv-pct');
  if (b) {
    /* v557 — 상태 때문에 아이콘을 지우지 않는다. 끄면 소리끔(#i-mute), 켜면 소리(#i-sound) */
    try {
      b.innerHTML = '<svg class="rk-ico" width="13" height="13" aria-hidden="true" focusable="false"><use href="' + ((rkBgm.off || !RK_BGM_ON) ? '#i-mute' : '#i-sound') + '"/></svg>';
    } catch (eSndIco) {}
    b.setAttribute('aria-pressed', rkBgm.off ? 'true' : 'false');
    b.setAttribute('aria-label', rkBgm.off ? '배경음악 켜기' : '배경음악 끄기');
    /* v71(#30329) — 스피커 단추에 파장 링을 켠다
       v498 — OFF(음소거) 상태에서도 파장 애니메이션은 그대로 유지한다(실제 소리만 끈다) */
    try { b.classList.toggle('snd-on', !!RK_BGM_ON); } catch (eWave) {}
  }
  if (p) p.textContent = (!RK_BGM_ON || rkBgm.off) ? 'OFF' : (Math.round(rkBgm.vol * 100) + '%');
}
function rkBgmTarget() {
  var base = rkBgm.duck ? Math.min(rkBgm.vol, 0.04) : rkBgm.vol;
  /* v561 — 첫 화면 영상·사이렌 소리는 사용자 지시로 실제 출력을 절반(50%)으로 낮춘다.
     음성 대화·TTS 볼륨(rkGetVoiceVol)은 건드리지 않는다. */
  return base * RK_TV_OUT_SCALE;
}
function rkBgmElFade(el, to, ms, after) {
  if (!el) { if (after) { try { after(); } catch (e) {} } return; }
  try { if (el.__rkFade) { clearInterval(el.__rkFade); el.__rkFade = null; } } catch (e0) {}
  var from = rkTvNum(el.volume, 0);
  var target = Math.min(1, Math.max(0, rkTvNum(to, 0)));
  var dur = Math.max(0, rkTvNum(ms, 500));
  if (dur <= 0 || Math.abs(target - from) < 0.004) {
    try { el.volume = target; } catch (e1) {}
    if (after) { try { after(); } catch (e2) {} }
    return;
  }
  var t0 = Date.now();
  el.__rkFade = setInterval(function () {
    var k = Math.min(1, (Date.now() - t0) / dur);
    var e = 1 - (1 - k) * (1 - k);              /* 끝에서 부드럽게 멎는 곡선 */
    try { el.volume = Math.min(1, Math.max(0, from + (target - from) * e)); } catch (e3) {}
    if (k >= 1) {
      clearInterval(el.__rkFade); el.__rkFade = null;
      if (after) { try { after(); } catch (e4) {} }
    }
  }, 40);
}
function rkBgmFadeTo(v, ms, after) { rkBgmElFade(rkBgm.el, v, ms, after); }
function rkBgmCross(key, url) {
  rkBgmSync();
  var els = rkBgm.els || [];
  var from = rkBgm.el;
  var to = els.length > 1 ? els[1 - rkBgm.act] : from;
  rkBgm.mood = key;
  if (!to) return;
  if (to === from) {
    /* 오디오가 한 장뿐인 화면 — 그 자리에서 볼륨만 0에서 올린다 */
    try { if (to.getAttribute('src') !== url) { to.setAttribute('src', url); to.load(); } } catch (e0) {}
    try { to.volume = 0; } catch (e1) {}
    try { to.currentTime = 0; } catch (e2) {}
    var p0 = null;
    try { p0 = to.play(); } catch (e3) { p0 = null; }
    if (p0 && p0.then) p0['catch'](function () { rkBgm.blocked = true; });
    else rkBgm.blocked = false;
    rkBgmElFade(to, rkBgmTarget(), RK_BGM_FADE);
    return;
  }
  try { to.loop = true; } catch (e4) {}
  try { if (to.getAttribute('src') !== url) { to.setAttribute('src', url); to.load(); } } catch (e5) {}
  try { to.volume = 0; } catch (e6) {}
  try { to.currentTime = 0; } catch (e7) {}
  var go = function () {
    var first = !rkBgm.started;
    rkBgm.el = to;
    rkBgm.act = (els.indexOf(to) >= 0) ? els.indexOf(to) : rkBgm.act;
    rkBgm.blocked = false; rkBgm.ready = true; rkBgm.started = true;
    rkBgmElFade(to, rkBgmTarget(), first ? 0 : RK_BGM_FADE);
    rkBgmElFade(from, 0, first ? 0 : RK_BGM_FADE, function () {
      try { if (from && from !== rkBgm.el) from.pause(); } catch (e8) {}
      try { if (from && from !== rkBgm.el) from.currentTime = 0; } catch (e9) {}
    });
  };
  var p = null;
  try { p = to.play(); } catch (e10) { p = null; }
  if (p && p.then) {
    p.then(go)['catch'](function () {
      /* 아직 소리를 막고 있으면(첫 터치 전) — 새 트랙 자리에만 두고 기다린다 */
      rkBgm.blocked = true;
      rkBgm.el = to;
      rkBgm.act = (els.indexOf(to) >= 0) ? els.indexOf(to) : rkBgm.act;
      try { to.volume = 0; } catch (e11) {}
      try { if (from && from !== to) from.pause(); } catch (e12) {}
    });
  } else go();
}
function rkBgmPauseAll() {
  var els = [];
  try { rkBgmSync(); } catch (e0) {}
  try { els = (rkBgm.els && rkBgm.els.length) ? rkBgm.els.slice(0) : (rkBgmEls() || []); } catch (e1) { els = []; }
  var extra = ['tv-bgm-a', 'tv-bgm-b', 'tv-bgm'];
  for (var i = 0; i < extra.length; i++) {
    var el2 = document.getElementById(extra[i]);
    if (el2 && els.indexOf(el2) < 0) els.push(el2);
  }
  if (rkBgm.el && els.indexOf(rkBgm.el) < 0) els.push(rkBgm.el);
  for (var k = 0; k < els.length; k++) {
    var a = els[k];
    if (!a) continue;
    try { if (a.__rkFade) { clearInterval(a.__rkFade); a.__rkFade = null; } } catch (e2) {}
    try { if (!a.paused) a.pause(); } catch (e3) {}
    try { a.volume = 0; } catch (e4) {}
  }
  try { rkBgm.started = false; } catch (e5) {}
  return true;
}
window.rkBgmPauseAll = rkBgmPauseAll;
function rkBgmPlay(mood, soft) {
  if (!RK_BGM_ON) return;
  if (rkStageHold) return;                   /* v75 — 첫 화면을 떠나 있으면 배경음악도 내지 않는다 */
  if (rkBgm.userOff) return;                 /* v75 — 버튼·음성으로 걷어 둔 뒤에는 첫 화면 복귀 전까지 조용히 */
  rkBgmSync();
  var el = rkBgm.el || document.getElementById('tv-bgm-a') || document.getElementById('tv-bgm');
  if (!el) return;
  rkBgm.el = el;
  var key = RK_BGM_FILES[mood] ? mood : 'heavy';
  var url = RK_TV_BASE + RK_BGM_FILES[key];

  /* 꺼 두었거나, 읽기·녹화로 낮춘 동안이거나, 하늘 무대일 때는
     트랙만 바꿔 두고 소리는 내지 않는다 — 다시 켤 때 이 트랙부터 */
  if (rkBgm.off || rkBgm.duck || rkTv.mode !== 'tv') {
    if (rkBgm.mood !== key) {
      rkBgm.mood = key;
      try { if (el.getAttribute('src') !== url) { el.setAttribute('src', url); el.load(); el.volume = 0; } } catch (e0) {}
    }
    return;
  }
  if (rkBgm.mood !== key) { rkBgmCross(key, url); return; }
  var ms = rkBgm.started ? 220 : 0;
  if (!el.paused) { rkBgmElFade(el, rkBgmTarget(), ms); return; }
  var p = null;
  try { p = el.play(); } catch (e) { p = null; }
  if (p && p.then) {
    p.then(function () {
      rkBgm.blocked = false; rkBgm.ready = true; rkBgm.started = true;
      rkBgmElFade(el, rkBgmTarget(), ms);
    })['catch'](function () { rkBgm.blocked = true; });
  } else {
    rkBgm.started = true;
    rkBgmElFade(el, rkBgmTarget(), ms);
  }
}
function rkBgmDuck(reason, on) {
  if (!RK_BGM_ON) return;
  var bit = (reason === 'rec') ? 1 : (reason === 'chat') ? 4 : (reason === 'sheet') ? 8 : 2;   /* v69(#29475) 대화·음성 4 | v71(#30466) 창 열림 8 */
  var before = rkBgm.duck;
  if (on) rkBgm.duck = rkBgm.duck | bit;
  else rkBgm.duck = rkBgm.duck & ~bit;
  if (rkBgm.duck === before) return;
  rkBgmSync();
  var els = rkBgm.els || [];
  if (rkBgm.duck) {
    for (var k = 0; k < els.length; k++) {
      rkBgmElFade(els[k], 0, 240, (function (e) {
        return function () { try { if (rkBgm.duck && e) e.pause(); } catch (err) {} };
      })(els[k]));
    }
    rkSirenHalt(); rkHornHalt();         /* v69 — 읽기·녹화 중에는 사이렌·에어혼을 울리지 않는다 */
  } else if (!rkBgm.off && rkTv.mode === 'tv') {
    rkBgmPlay(rkBgm.mood || 'heavy', true);
  }
}
function rkBgmSetOff(off, quiet) {
  off = !!off;
  if (!RK_BGM_ON) { if (!quiet) { try { setToast(' 배경음악은 웹 버전에서 들려 드려요.'); } catch (e) {} } return false; }
  if (rkBgm.off === off) {
    if (!quiet) { try { setToast(off ? ' 배경음악은 이미 꺼져 있어요.' : ' 배경음악이 이미 나오고 있어요.'); } catch (e) {} }
    return !off;
  }
  rkBgm.off = off;
  if (!off) { try { rkBgm.userOff = false; } catch (eU1) {} }     /* v75 —  로 직접 켜면 다시 낸다 */
  if (!rkBgm.off && rkBgm.vol < RK_TV_VOLMIN) rkBgm.vol = 0.02;   /* v69 — 다시 켤 때 아주 작게부터 */
  rkBgmSave();
  rkBgmPaint();
  rkBgmSync();
  var els = rkBgm.els || [];
  if (rkBgm.off) {
    for (var k = 0; k < els.length; k++) {
      (function (el) {
        try { if (el.__rkFade) { clearInterval(el.__rkFade); el.__rkFade = null; } } catch (e0) {}
        try { el.pause(); } catch (e1) {}
      })(els[k]);
    }
    rkSirenHalt(); rkHornHalt();         /* v69 — 음소거하면 사이렌·에어혼도 함께 걷는다 */
    if (!quiet) { try { setToast(' 배경음악을 껐어요.  를 누르면 다시 나와요.'); } catch (e) {} }
  } else {
    rkBgmPlay(rkBgm.mood || 'heavy', true);
    if (!quiet) { try { setToast(' 배경음악 ' + Math.round(rkBgm.vol * 100) + '% 로 켰어요.'); } catch (e) {} }
  }
  return !rkBgm.off;
}
function rkTvMute(quiet) { return rkBgmSetOff(!rkBgm.off, quiet); }
function rkFitLegalRow() {
  try {
    var row = document.querySelector('.legal-row');
    if (!row) return;
    row.style.fontSize = '';
    var cs = getComputedStyle(row);
    var size = parseFloat(cs.fontSize) || 12.5;
    var pad = (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0);
    var gap = parseFloat(cs.columnGap || cs.gap) || 0;
    var kids = row.children;
    var guard = 0;
    while (guard < 40 && size > 8.5) {
      var need = gap * Math.max(0, kids.length - 1);
      for (var i = 0; i < kids.length; i++) need += kids[i].getBoundingClientRect().width;
      var avail = row.clientWidth - pad;
      if (!avail || need <= avail) break;
      size -= 0.25;
      row.style.fontSize = size + 'px';
      guard++;
    }
  } catch (e) {}
}
try { window.addEventListener('resize', function () { setTimeout(rkFitLegalRow, 80); }); } catch (eLr) {}
function rkPageFit() {
  try {
    var p = document.querySelector('.page');
    if (!p) return;
    var b = document.body;
    p.classList.remove('rk-pscroll');
    p.style.overflowY = '';
    if (b.classList.contains('chatting') || b.classList.contains('bf-panel-open')) return;
    if ((p.scrollHeight - p.clientHeight) > 6) { p.classList.add('rk-pscroll'); p.style.overflowY = 'auto'; }
    else p.style.overflowY = 'hidden';   /* 한 화면에 들어가면 손대고 밀어도 0px도 움직이지 않는다 */
  } catch (e) {}
}
try { window.rkPageFit = rkPageFit; } catch (ePF0) {}
try { window.addEventListener('resize', function () { setTimeout(rkPageFit, 80); }); } catch (ePF1) {}
try { window.addEventListener('orientationchange', function () { setTimeout(rkPageFit, 220); }); } catch (ePF2) {}
try { document.addEventListener('DOMContentLoaded', function () { setTimeout(rkPageFit, 300); setTimeout(rkPageFit, 1300); }); } catch (ePF3) {}
try { window.addEventListener('load', function () { setTimeout(rkPageFit, 200); setTimeout(rkPageFit, 1500); }); } catch (ePF4) {}
try { setTimeout(rkPageFit, 2600); } catch (ePF5) {}
try {
  document.addEventListener('DOMContentLoaded', function () {
    try {
      var _pfObs = new MutationObserver(function () { setTimeout(rkPageFit, 70); });
      _pfObs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    } catch (ePF6) {}
  });
} catch (ePF7) {}
function toggleBelowFold(forceOpen, fromPop, noPush) {
  var fold = document.getElementById('below-fold');
  var btn = document.getElementById('below-toggle');
  if (!fold || !btn) return;
  var open = (typeof forceOpen === 'boolean') ? forceOpen : fold.hasAttribute('hidden');
  if (open) {
    fold.removeAttribute('hidden');
    document.body.classList.add('below-open');
    document.body.classList.add('bf-panel-open');      /* v496 — 화면 중앙 오버레이 패널 */
    /* v518 — 폰의 < 가 앱을 닫지 않고 패널만 닫도록 히스토리 한 칸을 쌓는다 */
    if (!noPush) { try { rkBfPushHist(); } catch (eH0) {} }
    window._rkBfClosedAt = 0;
    try { var grid = document.getElementById('bf-grid'); if (grid) grid.scrollTop = 0; } catch (e0) {}
    btn.setAttribute('aria-expanded', 'true');
    var tx1 = btn.querySelector('.bt-tx'); if (tx1) tx1.textContent = '접기';
    var ar1 = btn.querySelector('.bt-arw'); if (ar1) ar1.textContent = '▴';
    try { rkBgmDuck('panel', true); } catch (e1) {}
    /* v524 — 폰 글씨 크기 설정이 커도 이용약관 줄이 두 줄로 꺾이지 않게 폭에 맞춰 글씨를 줄인다 */
    try { rkFitLegalRow(); setTimeout(rkFitLegalRow, 60); } catch (eFit0) {}
  } else {
    /* v562 — 메뉴판을 닫으면 레키가 읽던 소리도 바로 멈춘다 */
    try { if (rkRead && rkRead.on && rkRead.id === 'below-fold') rkReadStop(); } catch (eRdBf) {}
    fold.setAttribute('hidden', '');
    document.body.classList.remove('below-open');
    document.body.classList.remove('bf-panel-open');
    window._rkBfClosedAt = Date.now();
    /* v518 — 패널을 닫으면 그 위에 올렸던 시트도 원래 층으로 내린다 */
    try {
      var above = document.querySelectorAll('.rk-above');
      for (var ai = 0; ai < above.length; ai++) above[ai].classList.remove('rk-above');
    } catch (eAb) {}
    btn.setAttribute('aria-expanded', 'false');
    var tx2 = btn.querySelector('.bt-tx'); if (tx2) tx2.textContent = '더보기';
    var ar2 = btn.querySelector('.bt-arw'); if (ar2) ar2.textContent = '▾';
    /* v518 —  로 닫을 때만 쌔아 둔 히스토리 칸을 스스로 물린다(< 로 닫힌 경우는 그대로) */
    if (!fromPop) { try { rkBfWithdrawHist(); } catch (eH1) {} }
  }
}
var rkBfPushed = false;
function rkBfPushHist() {
  if (rkBfPushed) return;
  var framed = false;
  try { framed = window.self !== window.top; } catch (e) { framed = true; }
  if (framed) return;
  try { history.pushState({rkView: (typeof rkView !== 'undefined' ? rkView : 'home'), rkBf: 1}, ''); rkBfPushed = true; } catch (e2) { rkBfPushed = false; }
}
function rkBfWithdrawHist() {
  /* v518 — 여기서 history.back() 을 부르면, 팝업을 닫으면서 바로 열린 안내 카드·창까지 popstate가 닫아 버렀다.
     그래서 칸을 물리지 않고 표시만 내린다( 남은 칸은 popstate 에서 한 번 쉬고 지나간다). */
  rkBfPushed = false;
}
(function rkInitAutoMuteTouch() {
  var _rkTouchMuted = false;
  function muteOnAction(ev) {
    if (_rkTouchMuted) return;
    var t = ev && ev.target;
    if (t && t.closest) {
      if (t.closest('#tv-snd, .tv-vol, #tv-vol-up, #tv-vol-dn')) return;
      if (t.closest('.tv-frame') && !t.closest('button, a, input, textarea')) return;
    }
    _rkTouchMuted = true;
    try { if (typeof rkBgm !== 'undefined' && !rkBgm.off) rkBgmSetOff(true, true); } catch (e) {}
    try { rkSirenHalt(); rkHornHalt(); } catch (e2) {}
  }
  document.addEventListener('pointerdown', muteOnAction, { capture: true, passive: true });
  document.addEventListener('focusin', function (ev) {
    var t = ev && ev.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) muteOnAction(ev);
  }, true);
})();
function rkTvVolSyncVideo() {
  try {
    var els = rkTvLayers();
    var v = els[rkTv.act] || els[0];
    var adOn = !!(window.rkAd && rkAd.on);
    var vol = Math.min(1, Math.max(0, Number(rkBgm.vol) || 0)) * RK_TV_OUT_SCALE;   /* v561 — 영상 소리 50% */
    for (var k = 0; k < els.length; k++) {
      var el = els[k];
      if (!el) continue;
      if (adOn && el === v) {
        try { el.muted = false; } catch (e0) {}
        try { el.volume = vol; } catch (e1) {}
      } else {
        try { el.muted = true; } catch (e2) {}
      }
    }
  } catch (e) {}
  return true;
}
function rkTvVolSet(v, quiet) {
  if (!RK_BGM_ON) return 0;
  rkBgm.vol = Math.min(1, Math.max(RK_TV_VOLMIN, Math.round(v * 100) / 100));
  if (rkBgm.off) rkBgm.off = false;
  try { rkBgm.userOff = false; } catch (eU2) {}                   /* v75 — 볼륨을 직접 올리면 다시 낸다 */
  rkBgmSave();
  rkBgmPaint();
  /* v557 — 광고·2·3·4번 영상 중에는 기본영상 배경음을 다시 겹치지 않고 그 영상 소리만 맞춘다 */
  if (window.rkAd && rkAd.on) {
    try { rkBgmPauseAll(); } catch (eBgmP) {}
    rkTvVolSyncVideo();
  } else {
    rkBgmPlay(rkBgm.mood || 'heavy', true);
  }
  if (!quiet) {
    var pct = Math.round(rkBgm.vol * 100) + '%';
    try { setToast((window.rkAd && rkAd.on ? ' 영상 소리 ' : ' 배경음악 ') + pct); } catch (e) {}
  }
  return rkBgm.vol;
}
function rkTvStepSize(vol) {
  if (vol < 0.30) return 0.05;
  return 0.10;
}
function rkTvVolStep(dir, quiet) {
  rkTv.dir = dir > 0 ? 'up' : 'down';
  rkTv.dirAt = Date.now();
  var cur = Number(rkBgm.vol || 0);
  var step = rkTvStepSize(cur);
  var next;
  if (dir > 0 && cur < 0.05) next = 0.05;
  else if (dir < 0 && cur <= 0.05) next = 0.01;
  else next = cur + (dir > 0 ? step : -step);
  next = Math.round(next * 100) / 100;
  return rkTvVolSet(next, quiet);
}
var _rkVolDoneAt = 0;
function rkVolDupSkip() {
  if (_rkVolDoneAt && (Date.now() - _rkVolDoneAt) < 4000) { _rkVolDoneAt = 0; return true; }
  return false;
}
function rkVoiceVolCmd(text, dry) {
  var low = String(text == null ? '' : text).toLowerCase().replace(/\s+/g, ' ');
  var s = low.replace(/\s+/g, '');
  if (!s) return false;
  if (/(영상|동영상|비디오|티비|tv|video|엔진|배경음|브금|음악|노래|스피커|bgm)/.test(s)) return false;
  if (/견인|구난|까지|요금|거리|톤/.test(s)) return false;
  if (/(화면|글씨|글자|확대|보여|지도|목록|창|업체|다운로드)/.test(s)) return false;
  var topic = /(소리|볼륨|음량|목소리|음성|안내|ai|에이아이|volume|sound|voice)/.test(s);
  var bareMute = /^(무음|음소거|음소거해|음소거해줘|무음모드|소리없이|mute)$/.test(s);
  var mute = /(볼륨|음량|소리|목소리|음성안내|ai|에이아이)(?:를|을|좀|다|싹|아예|완전히)?(?:꺼|끄|꺼줘|꺼라|끄어|끄기|오프|off)/.test(s);
  var on = /(볼륨|음량|소리|목소리|음성안내|음성|ai|에이아이)(?:를|을|좀|다|다시)?(?:켜|켜줘|켜라|켜기|온|on|살려|재생)/.test(s);
  var up = /(크게|키워|키우|올려|올리|늘려|높여|높이|최대|만땅|최고|더크)/.test(s) || /(volume)?up/.test(s);
  var down = /(작게|줄여|줄이|낮춰|낮추|내려|내리|최소|제일작게|반으로|절반)/.test(s) || /(volume)?down/.test(s);
  var max = /(최대|만땅|최고|100%)/.test(s);
  var min = /(최소|제일작게)/.test(s);
  var pct = rkVolPctOf(s);
  if (!(bareMute || (topic && (mute || on || up || down || pct)))) return false;
  /* “음성 켜” 같은 대화 시작 명령은 볼륨 명령이 아니다 */
  if (/^(음성켜|음성켜줘|음성나와|말하자|다시실행|말로해|말해)$/.test(s)) return false;
  if (dry) return true;
  if (rkVolDupSkip()) return true;      /* 방금 음성 대화에서 이미 조절함 */
  awaiting = '';
  var msg = '', sayMsg = '';
  if (bareMute) {
    rkSetVoiceMute(true);
    try { if (typeof rkBgmSetOff === 'function') rkBgmSetOff(true, true); } catch (eVM1) {}
    msg = ' 음소거 — 레키 음성과 영상 소리를 모두 끄었습니다.\n다시 들으려면 “소리 켜줘”라고 말해 주세요. (휴대폰 전화 볼륨은 그대로)';
    sayMsg = '';
  } else if (mute && !up) {
    rkSetVoiceMute(true);
    msg = ' 레키 음성 안내를 끄었습니다(음소거).\n다시 들으려면 “소리 켜줘” 또는 “볼륨 올려”라고 말해 주세요.\n(영상 소리·휴대폰 전화 볼륨은 그대로입니다)';
    sayMsg = '';
  } else if (on && !up && !down && !pct) {
    rkSetVoiceMute(false);
    msg = ' 레키 음성 안내를 켰습니다 — 현재 ' + Math.round(rkVoiceLevel() * 100) + '%.\n(원하는 크기는 “볼륨 70%”처럼 말해도 됩니다)';
    sayMsg = '레키 음성 안내를 켰습니다.';
  } else if (pct) {
    var nvP = rkSetVoiceVol(pct / 100);
    msg = ' 레키 음성 볼륨을 ' + Math.round(nvP * 100) + '%로 맞췄습니다.\n(휴대폰 전화 볼륨·영상 소리와는 별개입니다)';
    sayMsg = '레키 음성 볼륨을 ' + Math.round(nvP * 100) + '퍼센트로 맞췄습니다.';
  } else if (max) {
    var nvX = rkSetVoiceVol(1);
    msg = ' 레키 음성 볼륨을 최대(' + Math.round(nvX * 100) + '%)로 키웠습니다.\n(휴대폰 전화 볼륨·영상 소리와는 별개입니다)';
    sayMsg = '레키 음성 볼륨을 최대 ' + Math.round(nvX * 100) + '퍼센트로 키웠습니다.';
  } else if (min) {
    var nvN = rkSetVoiceVol(0.1);
    msg = ' 레키 음성 볼륨을 최소(' + Math.round(nvN * 100) + '%)로 줄였습니다.\n(휴대폰 전화 볼륨·영상 소리와는 별개입니다)';
    sayMsg = '레키 음성 볼륨을 최소로 줄였습니다.';
  } else {
    var nvS = rkVoiceVolStep(up ? 1 : -1);
    msg = ' 레키 음성 볼륨을 ' + Math.round(nvS * 100) + '%로 ' + (up ? '키웠습니다.' : '줄였습니다.') + '\n(휴대폰 전화 볼륨·영상 소리와는 별개입니다)';
    sayMsg = '레키 음성 볼륨을 ' + Math.round(nvS * 100) + '퍼센트로 맞췄습니다.';
  }
  addBub('ai', msg);
  if (sayMsg) say(sayMsg);
  return true;
}
function rkVolCmdRunLive(text, dry) {
  var t = String(text == null ? '' : text);
  var ok = false;
  try {
    if (rkTvSoundCmd(t, dry)) ok = true;
    else if (rkVoiceVolCmd(t, dry)) ok = true;
  } catch (eL) { ok = false; }
  if (ok && !dry) _rkVolDoneAt = Date.now();
  return ok;
}
function rkTvSoundCmd(text, dry) {
  if (!RK_BGM_ON) return false;
  var s = String(text == null ? '' : text).toLowerCase().replace(/[\s.,!?~"'“”‘’·…\-_\/]+/g, '');
  if (!s || s.length > 34) return false;
  var hasVideo = /(영상|동영상|비디오|티비|tv)/.test(s);
  var hasMedia = hasVideo || /(음악|엔진|배경음|브금|노래|스피커|bgm)/.test(s);
  if (!hasMedia) return false;
  if (/(카메라|촬영|녹화|마이크|듣기|벨|전화|문자|알림|렉카|견인|구난|요금|톤)/.test(s)) return false;
  var pct = rkVolPctOf(s);
  var up = /(키워|키우|크게|올려|올리|높여|높이|최대|만땅|최고)/.test(s) || /(volume)?up/.test(s);
  var down = /(줄여|줄이|작게|낮춰|낮추|내려|내리|최소)/.test(s) || /(volume)?down/.test(s);
  var off = /(꺼|끄|꺼줘|꺼라|끄어|끄기|오프|off|음소거|무음)/.test(s);
  var on = /(켜|켜줘|켜라|켜기|재생|틀어|플레이|play|살려)/.test(s);
  if (!(pct || off || on || up || down)) return false;
  if (dry) return true;
  if (rkVolDupSkip()) return true;      /* 방금 음성 대화에서 이미 조절함 */
  var msg = '', sayMsg = '';
  if (pct) {
    var nvP = rkTvVolSet(pct / 100, true);
    msg = ' 영상(엔진) 소리를 ' + Math.round(nvP * 100) + '%로 맞췄습니다.\n(레키 음성 볼륨·휴대폰 전화 볼륨과는 별개입니다)';
    sayMsg = '영상 소리를 ' + Math.round(nvP * 100) + '퍼센트로 맞췄습니다.';
  } else if (off && !up) {
    rkBgmSetOff(true, true);
    msg = ' 영상(엔진) 소리를 끄었습니다. 다시 켜려면 “영상 소리 켜줘”라고 말해 주세요.\n(레키 음성 안내는 그대로 들립니다)';
    sayMsg = '영상 소리를 끄었습니다.';
  } else if (on && !up && !down) {
    if (rkBgm.off) rkBgmSetOff(false, true);
    else rkTvVolStep(1, true);
    msg = ' 영상(엔진) 소리를 켰습니다 — 현재 ' + Math.round(Number(rkBgm.vol || 0) * 100) + '%.\n(레키 음성 볼륨과는 별개입니다)';
    sayMsg = '영상 소리를 켰습니다.';
  } else if (up) {
    var nvU = rkTvVolStep(1, true);
    msg = ' 영상(엔진) 소리를 ' + Math.round(Number(nvU || rkBgm.vol || 0) * 100) + '%로 키웠습니다.\n(레키 음성 볼륨과는 별개입니다)';
    sayMsg = '영상 소리를 키웠습니다.';
  } else {
    var nvD = rkTvVolStep(-1, true);
    msg = ' 영상(엔진) 소리를 ' + Math.round(Number(nvD || rkBgm.vol || 0) * 100) + '%로 줄였습니다.\n(레키 음성 볼륨과는 별개입니다)';
    sayMsg = '영상 소리를 줄였습니다.';
  }
  try { setToast(msg.split('\n')[0]); } catch (e1) {}
  try { addBub('ai', msg); } catch (e2) {}
  if (sayMsg) { try { say(sayMsg); } catch (e3) {} }
  return true;
}
function rkTvMusicCmd(text) {
  if (!RK_BGM_ON) return false;
  var t = String(text == null ? '' : text).toLowerCase().replace(/[\s.,!?~"'“”‘’·…\-_\/]+/g, '');
  if (!t || t.length > 22) return false;
  var bareQuiet = /^(무음|음소거|조용히|무음모드|소리없이)$/.test(t);
  var bareDown = /^(조금|좀|더|한단계|한칸){0,2}(작게|작게해|작게해줘|줄여|줄여줘|낮춰|낮춰줘)$/.test(t);
  var bareUp = /^(조금|좀|더|한단계|한칸){0,2}(크게|크게해|크게해줘|키워|키워줘|높여|높여줘)$/.test(t);
  var bareMore = /^(더|조금더|좀더|한단계더|한칸더|더더)$/.test(t);
  if (bareMore && rkTv.dir && (Date.now() - rkTv.dirAt) < 180000) {
    rkTvVolStep(rkTv.dir === 'up' ? 1 : -1);
    return true;
  }
  if (bareQuiet) { rkBgmSetOff(true, false); return true; }
  if (bareDown) { rkTvVolStep(-1); return true; }
  if (bareUp) { rkTvVolStep(1); return true; }
  /* 음악을 가리키는 말이 있어야 나머지 명령으로 본다 — “카메라 꺼” 같은 다른 명령을 가로채지 않게 */
  if (!/(음악|배경음악|브금|뮤직|소리|스피커|볼륨|노래)/.test(t)) return false;
  if (/(카메라|촬영|녹화|영상|마이크|듣기|벨|전화|문자|알림)/.test(t)) return false;
  if (/(꺼|끄|끔|정지|중지|멈춰|무음|오프|off)/.test(t)) { rkBgmSetOff(true, false); return true; }
  if (/(켜|재생|틀어|플레이|play|시작)/.test(t)) { rkBgmSetOff(false, false); return true; }
  if (/(줄|작게|낮|다운|down)/.test(t)) { rkTvVolStep(-1); return true; }
  if (/(키|크게|높|업|up)/.test(t)) { rkTvVolStep(1); return true; }
  return false;
}
var RK_SIREN_ON = true;
var RK_SIREN_GAIN = 0.55;
var RK_SIREN_LEN = 2.5;
var rkSiren = { ctx: null, master: null, nodes: [], timers: [], at: 0 };
function rkSirenCtx() {
  if (rkSiren.ctx) return rkSiren.ctx;
  try {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;                       /* 아이폰 앱 화면 등 — 조용히 넘어간다 */
    rkSiren.ctx = new AC();
  } catch (e) { rkSiren.ctx = null; }
  return rkSiren.ctx;
}
function rkSirenUnlock() {
  var ctx = rkSirenCtx();
  if (!ctx) return;
  try {
    if (ctx.state !== 'running' && ctx.resume) {
      var p = ctx.resume();
      if (p && p.then) {
        p.then(function () {
          try {
            var sc0 = RK_TV_SCENES[rkTv.i] || RK_TV_SCENES[0];
            if (sc0 && !rkHorn._bootPlayed) {
              rkHorn._bootPlayed = 1;
              if (sc0.siren) rkSirenPlay(sc0, [0]);
              if (sc0.horn) rkHornPlay(sc0, [0.8]);
            }
          } catch (eU) {}
        })['catch'](function () {});
      }
    }
  } catch (e) {}
}
function rkSirenAllow() {
  if (!RK_SIREN_ON || !RK_BGM_ON) return false;
  if (rkStageHold) return false;             /* v75 — 다음 화면에서는 사이렌·에어혼을 울리지 않는다 */
  if (document.body.classList.contains('chatting') || document.body.classList.contains('stage-off')) return false;
  if (document.querySelector('.reg-sheet:not([hidden]), .modal:not([hidden])')) return false;
  if (rkBgm.off || rkBgm.duck) return false;                       /* 음소거 | 읽기·녹화 중 */
  if (!(rkTvNum(rkBgm.vol, 0) > 0.001)) return false;              /* 볼륨 0 */
  if (rkTv.mode !== 'tv' || document.hidden) return false;         /* 하늘 무대 | 화면 꺼짐 */
  return true;
}
function rkSirenHalt() {
  var ts = rkSiren.timers || [], i0;
  for (i0 = 0; i0 < ts.length; i0++) { try { clearTimeout(ts[i0]); } catch (e0t) {} }
  rkSiren.timers = [];
  rkSirenStopSound();
}
function rkSirenStopSound() {
  var ctx = rkSiren.ctx, m = rkSiren.master, list = rkSiren.nodes || [];
  rkSiren.master = null;
  rkSiren.nodes = [];
  if (!ctx || !m) return;
  var t = ctx.currentTime;
  try { m.gain.cancelScheduledValues(t); } catch (e0) {}
  try { m.gain.setValueAtTime(Math.max(0.0001, rkTvNum(m.gain.value, 0.05)), t); } catch (e1) {}
  try { m.gain.setTargetAtTime(0, t, 0.06); } catch (e2) {}
  setTimeout(function () {
    for (var i = 0; i < list.length; i++) {
      try { list[i].stop(0); } catch (e3) {}
      try { list[i].disconnect(); } catch (e4) {}
    }
    try { m.disconnect(); } catch (e5) {}
  }, 320);
}
function rkSirenTone(ctx, level) {
  rkSirenStopSound();                             /* 겹쳐 울리지 않게 이전 소리만 걷는다(반복 예약은 유지) */
  level = Math.max(0.045, Math.min(0.28, rkTvNum(level, 0.12) * 1.4));
  var t0 = ctx.currentTime + 0.04;
  var len = RK_SIREN_LEN;
  var master = ctx.createGain();
  var lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1650, t0);
  lp.Q.setValueAtTime(0.6, t0);
  var hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(300, t0);
  lp.connect(hp);
  hp.connect(master);
  master.connect(ctx.destination);
  master.gain.setValueAtTime(0, t0);
  master.gain.linearRampToValueAtTime(level, t0 + 0.02);       /* 뾱 첫 타부터 바로 또렷하게 */
  master.gain.setValueAtTime(level, t0 + 0.78);
  master.gain.linearRampToValueAtTime(0, t0 + 0.86);           /* 뾱뾱뾱뾱뾱 5번 후 깔끔히 종료 */
  var oscs = [];
  function voice(mul, g, type) {
    var o = ctx.createOscillator();
    try { o.type = type; } catch (e) {}
    o.__mul = mul;
    var vg = ctx.createGain();
    vg.gain.setValueAtTime(g, t0);
    o.connect(vg);
    vg.connect(lp);
    o.frequency.setValueAtTime(920 * mul, t0);
    try { o.start(t0); o.stop(t0 + 0.90); } catch (e2) {}
    oscs.push(o);
  }
  voice(1, 1, 'triangle');        /* 본음 — 부드러운 삼각파 */
  voice(2, 0.22, 'sine');         /* 한 옥타브 위 — 뾱! 공기감 */
  function sweep(at, dur, f1, f2) {
    for (var i = 0; i < oscs.length; i++) {
      var o = oscs[i], mul = o.__mul || 1;
      try {
        o.frequency.setValueAtTime(f1 * mul, t0 + at);
        o.frequency.linearRampToValueAtTime(f2 * mul, t0 + at + dur);
      } catch (e) {}
    }
  }
  /* 뾱! 뾱! 뾱! 뾱! 뾱! — 눈길 주행 시 경쾌한 경찰 싸이렌 5연타 chirp */
  sweep(0.00, 0.11, 920, 1580);
  sweep(0.16, 0.11, 920, 1580);
  sweep(0.32, 0.11, 920, 1580);
  sweep(0.48, 0.11, 920, 1580);
  sweep(0.64, 0.11, 920, 1580);
  rkSiren.master = master;
  rkSiren.nodes = oscs;
}
var RK_HORN_ON = true;
var RK_HORN_GAIN = 0.75;
var rkHorn = { timers: [], master: null, nodes: [], at: 0 };
function rkHornHalt() {
  var ts = rkHorn.timers || [], i0;
  for (i0 = 0; i0 < ts.length; i0++) { try { clearTimeout(ts[i0]); } catch (e0t) {} }
  rkHorn.timers = [];
  rkHornStopSound();
}
function rkHornStopSound() {
  var ctx = rkSiren.ctx, m = rkHorn.master, list = rkHorn.nodes || [];
  rkHorn.master = null;
  rkHorn.nodes = [];
  if (!ctx || !m) return;
  var t = ctx.currentTime;
  try { m.gain.cancelScheduledValues(t); } catch (e0) {}
  try { m.gain.setValueAtTime(Math.max(0.0001, rkTvNum(m.gain.value, 0.04)), t); } catch (e1) {}
  try { m.gain.setTargetAtTime(0, t, 0.07); } catch (e2) {}
  setTimeout(function () {
    for (var i = 0; i < list.length; i++) {
      try { list[i].stop(0); } catch (e3) {}
      try { list[i].disconnect(); } catch (e4) {}
    }
    try { m.disconnect(); } catch (e5) {}
  }, 360);
}
function rkHornTone(ctx, level) {
  rkHornStopSound();
  level = Math.max(0.005, Math.min(0.55, rkTvNum(level, 0.12)));
  var t0 = ctx.currentTime + 0.03;
  var master = ctx.createGain();
  master.gain.setValueAtTime(level, t0);
  var lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(1250, t0);         /* 묵직한 트럭 혼 — 높은 쇳소리는 걷는다 */
  lp.Q.setValueAtTime(0.9, t0);
  var hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.setValueAtTime(120, t0);
  lp.connect(hp);
  hp.connect(master);
  master.connect(ctx.destination);
  var oscs = [];
  /* 빠~~~~앙 여운 있게 길게 울리고 서서히 사라진다 [시작(초), 길이(초), 세기] */
  var plan = [[0, 2.35, 1.08]];
  var tones = [[185, 1], [233, 0.92], [277, 0.78]];
  for (var b = 0; b < plan.length; b++) {
    var start = t0 + plan[b][0], dur = plan[b][1], amp = plan[b][2];
    var tail = Math.min(0.95, dur * 0.42);
    var bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, start);
    bg.gain.linearRampToValueAtTime(0.65 * amp, start + 0.025);      /* 공기 밸브가 확 열리는 순간 */
    bg.gain.setValueAtTime(0.65 * amp, start + dur - tail);
    bg.gain.exponentialRampToValueAtTime(0.0001, start + dur);       /* 여운 있게 서서히 사라진다 */
    bg.connect(lp);
    for (var v = 0; v < tones.length; v++) {
      for (var d = 0; d < 2; d++) {                                  /* 미세하게 어긋난 두 겹 — 공간감 */
        var o = ctx.createOscillator();
        try { o.type = (d === 0) ? 'sawtooth' : 'square'; } catch (eo) {}
        var base = tones[v][0] * (d === 0 ? 1 : 1.004);
        o.frequency.setValueAtTime(base, start);
        if (dur > 0.6) {                                             /* 끝 여운에서 살짝 처지며 멀어진다 */
          o.frequency.setValueAtTime(base, start + dur - tail);
          o.frequency.linearRampToValueAtTime(base * 0.978, start + dur);
        }
        var og = ctx.createGain();
        og.gain.setValueAtTime(tones[v][1] * (d === 0 ? 0.55 : 0.28), start);
        o.connect(og);
        og.connect(bg);
        try { o.start(start); o.stop(start + dur + 0.03); } catch (e2) {}
        oscs.push(o);
      }
    }
  }
  rkHorn.master = master;
  rkHorn.nodes = oscs;
}
function rkHornPlay(sc, delay) {
  if (!sc || !sc.horn || !RK_HORN_ON) return false;
  if (!rkSirenAllow()) return false;
  var ctx = rkSirenCtx();
  if (!ctx || ctx.state !== 'running') return false;
  var turn = rkTv.turn;
  var list = Object.prototype.toString.call(delay) === '[object Array]' ? delay : [delay];
  for (var n = 0; n < list.length; n++) {
    (function (d) {
      var wait = Math.max(0, rkTvNum(d, 0)) * 1000;
      var go = function () {
        var k = rkHorn.timers.indexOf(tid);
        if (k >= 0) rkHorn.timers.splice(k, 1);
        if (turn !== rkTv.turn) return;
        if (!rkSirenAllow()) return;
        var now = Date.now();
        if (now - rkHorn.at < 1000) return;
        rkHorn.at = now;
        try { rkHornTone(ctx, Math.max(0.09, rkTvNum(rkBgm.vol, 0.25)) * RK_HORN_GAIN * RK_TV_OUT_SCALE); } catch (e) {}
      };
      var tid = 0;
      if (wait > 0) { try { tid = setTimeout(go, wait); } catch (e) { tid = 0; } }
      if (tid) rkHorn.timers.push(tid); else go();
    })(list[n]);
  }
  return true;
}
function rkSirenPlay(sc, delay) {
  if (!sc || !sc.siren || !RK_SIREN_ON) return false;
  if (!rkSirenAllow()) return false;
  var ctx = rkSirenCtx();
  if (!ctx || ctx.state !== 'running') return false;       /* 아직 첫 터치 전 — 조용히 넘어간다 */
  var turn = rkTv.turn;
  var list = Object.prototype.toString.call(delay) === '[object Array]' ? delay : [delay];
  for (var n = 0; n < list.length; n++) {
    (function (d) {
      var wait = Math.max(0, rkTvNum(d, 0)) * 1000;
      var go = function () {
        var k = rkSiren.timers.indexOf(tid);
        if (k >= 0) rkSiren.timers.splice(k, 1);
        if (turn !== rkTv.turn) return;                    /* 그 사이 다음 편으로 넘어갔으면 울리지 않는다 */
        if (!rkSirenAllow()) return;
        var now = Date.now();
        if (now - rkSiren.at < 1000) return;               /* 겹쳐 울리지 않게 */
        rkSiren.at = now;
        try { rkSirenTone(ctx, Math.max(0.09, rkTvNum(rkBgm.vol, 0.25)) * RK_SIREN_GAIN * RK_TV_OUT_SCALE); } catch (e) {}
      };
      var tid = 0;
      if (wait > 0) { try { tid = setTimeout(go, wait); } catch (e) { tid = 0; } }
      if (tid) rkSiren.timers.push(tid); else go();
    })(list[n]);
  }
  return true;
}
var RK_BEAM_DEFAULT = [60, 67, 74];
var rkBeam = { key: '', done: false, timer: 0, lastCt: 0 };
function rkBeamFire(sc) {
  var el = document.getElementById('tv-beam');
  if (!el) return false;
  var p = (sc && sc.beam) || RK_BEAM_DEFAULT;
  try {
    el.style.setProperty('--x1', rkTvNum(p[0], 60) + '%');
    el.style.setProperty('--x2', rkTvNum(p[1], 67) + '%');
    el.style.setProperty('--y', rkTvNum(p[2], 74) + '%');
    el.classList.remove('on');
    void el.offsetWidth;                          /* 애니메이션을 처음부터 다시 */
    el.classList.add('on');
  } catch (e) { return false; }
  if (rkBeam.timer) { try { clearTimeout(rkBeam.timer); } catch (e2) {} }
  rkBeam.timer = setTimeout(function () {
    rkBeam.timer = 0;
    try { el.classList.remove('on'); } catch (e3) {}
  }, 300);
  return true;
}
function rkBeamTick() {
  if (rkTv.mode !== 'tv') return;
  try { if (document.body.classList.contains('stage-off')) return; } catch (e0) {}
  var els = rkTvLayers(), v = els[rkTv.act];
  if (!v) return;
  var sc = RK_TV_SCENES[rkTv.i];
  if (!sc || !sc.beamAt) return;
  var ct = rkTvNum(v.currentTime, 0);
  var key = rkTv.turn + '|' + String(sc.f || '');
  if (rkBeam.key !== key) { rkBeam.key = key; rkBeam.idx = 0; }
  if (rkBeam.lastCt > 1 && ct < 0.4) rkBeam.idx = 0;         /* 한 편이 처음으로 돌아갔을 때 */
  var list = Object.prototype.toString.call(sc.beamAt) === '[object Array]' ? sc.beamAt : [rkTvNum(sc.beamAt, 2.2)];
  var idx = rkBeam.idx || 0;
  if (idx < list.length && ct >= rkTvNum(list[idx], 0)) {
    while (idx < list.length && ct >= rkTvNum(list[idx], 0)) idx++;
    rkBeam.idx = idx;
    rkBeamFire(sc);
  }
  rkBeam.lastCt = ct;
}
var RK_HAZ_SIZE = [7.4, 6.4, 3.6, 3.4, 3.2];
var RK_HAZ_N = RK_HAZ_SIZE.length;
var RK_HAZ_PER = RK_HAZ_N * 2;
var RK_TV_HAZ = [
  '93.8 60.9 69.4 73.3 22.3 79.2 33.6 79.6 45.0 80.0 92.5 60.9 68.5 73.3 22.1 79.2 33.3 79.6 44.5 80.0 90.1 58.3 66.5 70.1 20.8 75.7 31.8 76.0 42.8 76.4 87.7 57.3 64.2 68.9 18.8 74.3 29.8 74.6 40.7 75.0 85.3 54.7 62.5 65.7 18.5 70.8 29.1 71.1 39.8 71.5 82.9 53.8 60.8 64.5 18.2 69.5 28.5 69.8 38.8 70.1 80.5 53.1 59.2 64.1 17.9 69.2 27.9 69.6 37.8 69.9 78.1 51.8 57.5 63.4 17.6 68.8 27.3 69.1 36.9 69.5 75.7 52.5 55.8 63.8 17.4 69.0 26.6 69.4 35.9 69.7 78.1 53.8 57.5 64.5 17.6 69.5 27.3 69.8 36.9 70.1 79.3 53.8 58.7 64.5 18.8 69.5 28.5 69.8 38.1 70.1',
  '92.2 65.6 68.3 74.9 17.3 78.4 28.4 78.8 39.6 79.2 90.6 65.6 67.2 74.9 17.2 78.4 28.1 78.8 39.1 79.2 90.6 65.6 67.2 74.9 17.2 78.4 28.1 78.8 39.1 79.2 89.4 65.6 66.3 74.9 17.1 78.4 27.9 78.8 38.6 79.2 87.5 65.6 65.0 74.9 17.0 78.4 27.5 78.8 38.0 79.2 85.1 64.0 64.0 72.3 19.1 75.5 28.9 75.8 38.8 76.2 82.7 62.5 62.9 70.0 20.8 72.8 30.0 73.2 39.2 73.5 80.3 61.3 61.8 67.9 22.5 70.4 31.1 70.6 39.7 70.9 77.9 62.5 60.2 68.6 22.3 70.9 30.6 71.2 38.9 71.4 75.5 62.8 58.5 68.8 22.2 71.0 30.1 71.3 38.1 71.5 74.3 62.8 57.6 68.8 22.1 71.0 29.9 71.3 37.7 71.5',
  '90.6 71.8 65.6 76.5 17.2 78.8 28.1 79.2 39.1 79.6 90.6 72.2 65.6 76.8 17.2 79.0 28.1 79.4 39.1 79.8 88.2 73.1 64.4 77.4 18.2 79.6 28.6 79.9 39.0 80.3 87.5 72.4 64.7 76.4 20.4 78.3 30.4 78.7 40.4 79.0 85.1 70.3 62.9 73.8 19.8 75.6 29.5 75.9 39.2 76.2 84.4 71.1 62.4 74.4 19.7 76.1 29.4 76.4 39.0 76.6 83.2 70.2 62.3 73.8 21.9 75.6 31.0 75.9 40.2 76.2 80.8 70.3 61.0 73.8 22.5 75.6 31.2 75.9 39.9 76.2 78.4 71.1 59.3 74.4 22.4 76.1 30.7 76.4 39.1 76.6 76.0 72.0 58.4 75.1 24.4 76.6 32.1 76.9 39.8 77.1 76.6 72.4 59.2 75.4 25.6 76.9 33.2 77.1 40.8 77.4',
  '17.4 73.3 41.8 78.0 64.5 82.7 75.9 81.9 87.3 81.1 18.4 73.7 42.1 78.3 64.1 82.8 75.2 82.1 86.2 81.3 20.5 71.3 42.7 75.4 63.5 79.4 73.8 78.8 84.2 78.1 22.7 70.0 43.4 74.0 62.8 78.0 72.5 77.3 82.2 76.6 24.9 70.0 44.9 74.0 63.5 78.0 72.8 77.3 82.2 76.6 27.2 70.0 46.4 74.0 64.4 78.0 73.4 77.3 82.4 76.6 29.3 70.0 47.1 74.0 63.7 78.0 72.0 77.3 80.3 76.6 31.4 70.0 47.9 74.0 63.4 78.0 71.1 77.3 78.8 76.6 33.5 68.8 48.8 72.5 62.9 76.3 70.0 75.7 77.1 75.0 35.4 66.7 50.0 70.0 63.7 73.4 70.5 72.8 77.3 72.2 36.6 66.7 50.8 70.0 64.1 73.4 70.8 72.8 77.4 72.2',
  '92.2 68.7 68.3 74.9 18.9 78.8 30.0 79.2 41.2 79.6 90.6 68.7 67.2 74.9 18.7 78.8 29.7 79.2 40.6 79.6 90.6 68.7 67.2 74.9 18.7 78.8 29.7 79.2 40.6 79.6 89.4 68.2 66.7 74.0 19.8 77.6 30.4 77.9 41.0 78.3 87.0 66.0 65.6 71.3 21.3 74.6 31.3 75.0 41.3 75.3 84.6 66.5 63.9 71.7 21.1 74.9 30.8 75.2 40.4 75.5 82.2 67.4 62.9 72.3 23.1 75.4 32.1 75.7 41.1 76.0 79.8 67.4 62.0 72.3 25.2 75.4 33.5 75.7 41.8 76.0 77.4 67.4 61.0 72.3 27.2 75.4 34.8 75.7 42.5 76.0 75.0 66.9 60.1 71.9 29.2 75.1 36.2 75.4 43.1 75.7 73.8 66.4 58.9 71.6 28.0 74.8 35.0 75.2 41.9 75.5',
  '92.2 68.7 68.3 74.9 18.9 78.8 30.0 79.2 41.2 79.6 90.6 68.7 67.2 74.9 18.7 78.8 29.7 79.2 40.6 79.6 89.4 69.2 66.3 75.3 18.7 79.0 29.4 79.4 40.2 79.8 87.5 70.2 64.3 76.0 16.3 79.6 27.1 79.9 38.0 80.3 85.1 71.3 62.4 76.7 15.5 80.1 26.1 80.4 36.7 80.8 82.7 70.1 60.7 75.3 15.3 78.5 25.5 78.8 35.8 79.1 81.2 67.4 60.0 72.3 16.2 75.4 26.1 75.7 36.0 76.0 78.8 66.9 58.3 71.9 16.1 75.1 25.6 75.4 35.2 75.7 78.1 66.9 57.5 71.9 14.9 75.1 24.5 75.4 34.1 75.7 76.9 67.9 56.6 72.7 14.8 75.6 24.2 75.9 33.7 76.2 75.7 68.5 56.2 73.0 15.8 75.9 24.9 76.2 34.0 76.4',
  '92.2 65.6 69.9 76.5 20.5 78.8 33.2 78.8 46.0 78.8 90.6 65.6 68.7 76.5 20.3 78.8 32.8 78.8 45.3 78.8 90.6 65.6 68.7 76.5 20.3 78.8 32.8 78.8 45.3 78.8 89.4 64.2 68.2 74.8 21.3 77.0 33.4 77.0 45.5 77.0 87.5 62.8 67.5 72.4 23.2 74.4 34.7 74.4 46.1 74.4 87.5 63.3 68.2 72.6 25.4 74.6 36.4 74.6 47.5 74.6 85.1 61.1 67.1 69.6 27.3 71.4 37.6 71.4 47.9 71.4 82.7 61.1 66.1 68.9 29.2 70.6 38.7 70.6 48.2 70.6 84.4 61.1 68.0 68.9 31.6 70.6 41.0 70.6 50.4 70.6 84.4 61.1 68.6 68.9 33.7 70.6 42.7 70.6 51.7 70.6 84.4 61.1 69.3 68.9 35.9 70.6 44.5 70.6 53.1 70.6 83.2 59.7 69.1 67.2 37.9 68.8 46.0 68.8 54.0 68.8 82.0 59.2 68.6 66.6 38.9 68.1 46.6 68.1 54.2 68.1',
  '93.8 71.0 73.1 72.6 58.7 77.2 65.1 78.0 81.0 78.8 92.5 71.5 72.7 73.0 59.1 77.5 65.1 78.3 80.3 79.0 90.6 69.3 72.0 70.7 59.1 74.7 64.8 75.4 79.1 76.1 90.6 69.0 72.6 70.2 60.1 74.0 65.7 74.6 79.5 75.2 90.6 69.9 73.2 71.1 61.2 74.6 66.5 75.2 79.9 75.7 90.6 67.5 73.8 68.5 62.2 71.6 67.4 72.1 80.3 72.6 88.2 66.3 72.7 67.3 61.9 70.3 66.7 70.8 78.6 71.3 86.3 66.3 71.9 67.3 61.9 70.3 66.4 70.8 77.4 71.3 83.9 67.2 70.7 68.1 61.6 70.9 65.7 71.4 75.8 71.8 81.5 64.5 69.6 65.3 61.3 67.7 65.0 68.1 74.2 68.5 82.5 63.3 71.0 64.0 63.0 66.4 66.5 66.8 75.4 67.1 84.4 64.2 73.0 64.9 65.1 67.0 68.6 67.3 77.4 67.7 84.4 66.3 73.0 67.2 65.1 69.8 68.6 70.2 77.4 70.6 82.0 66.6 71.2 67.6 63.8 70.5 67.1 71.0 75.4 71.5 81.2 66.3 70.3 67.3 62.8 70.3 66.2 70.8 74.5 71.3 82.5 65.4 70.8 66.5 62.7 69.7 66.3 70.2 75.3 70.8 84.4 68.1 72.2 69.3 63.8 72.9 67.5 73.5 76.9 74.1 84.4 69.7 72.2 70.9 63.8 74.4 67.5 75.0 76.9 75.6 84.4 70.6 72.2 71.7 63.8 75.0 67.5 75.6 76.9 76.1 84.4 71.5 72.2 72.6 63.8 75.6 67.5 76.1 76.9 76.7 84.4 71.8 72.2 72.8 63.8 75.8 67.5 76.3 76.9 76.8',
];

/* ══ v800 — 🎙 레키 음성 2단계 파이프라인 (받아쓰기 강화 → 이해·의도 → 즉답) ══════════
   1단계: Realtime 입력 전사 gpt-4o-transcribe(language ko + 렉카 용어 힌트)
          · 부분 전사(delta)가 오면 디바운스 후 2단계 이해를 미리 호출(스페큘러티브)
          · 확정 전사가 부분과 비슷하면 그 결과를 재사용(추가 호출 0)
   2단계: Worker /api/intent(gpt-5.4-nano · reasoning none — 가장 빠른 등급)
          → 오인식 보정 · 의도 · 도구 · 정규화 명령 · confidence · candidates · needs_confirm
          → 최근 대화 맥락(지시어 해결)
   즉답  : 빈출 확인 멘트는 세션 시작 때 /api/tts(marin)로 미리 받아 둔 선응답 캐시로 즉시 재생
   되묻기: 확신이 낮으면 추측 실행 대신 "혹시 ○○요, △△요?" 한 번만 → 같은 발화 또 흐리면
          "잘 못 들었어요, 한 번만 다시 말해 주세요." 후 대기(2회 이상 반복 금지)
   카메라: camera_analyze → 기존 만능 카메라 촬영·분석(rkCamOpen→rkCamShoot→rkAnalyzeLastPhoto /
          rkCamAskPhotoQ) → 결과를 rkVisionAutoSay 로 말로 답한다(카메라 UI·레이아웃은 그대로)
   폴백  : /api/intent 가 1.2초 안에 답하지 않거나 실패하면 아무것도 가로채지 않는다 →
          기존 Realtime 단독 대화가 그대로 이어진다.
   기억  : 세션 id 로 /api/mem/turn 에 턴당 1회 저장(최근 8턴 · 1시간 TTL · Worker KV · 마스킹)
*/
var RK800_WORKER = 'https://rekka-ai-proxy.mokis6440.workers.dev';
var RK800_WARM_TEXT = {
  app_open_naver: '네, 네이버 열어드릴게요.',
  app_open_youtube: '네, 유튜브 열어드릴게요.',
  app_open_cctv: '네, 고속도로 CCTV 보여드릴게요.',
  app_open_general: '네, 바로 열어드릴게요.',
  camera: '네, 카메라 켜드릴게요.',
  camera_analyze: '네, 카메라로 확인해 드릴게요.',
  quote: '네, 요금 확인해 드릴게요.',
  weather: '네, 날씨 확인해 드릴게요.',
  maps: '네, 경로 확인해 드릴게요.',
  dispatch: '네, 출동 접수 도와드릴게요. 대표번호는 일오구구 사구팔사입니다.',
  track: '네, 현재 위치 확인해 드릴게요.',
  screen: '네, 바로 바꿔드릴게요.',
  route_map: '네, 경로 지도에 띄워드릴게요.',
  fee_table: '네, 표준 요금표 전체 화면으로 띄워드릴게요.',
  open_doc: '네, 서류함에서 찾아 화면에 띄워드릴게요.',
  open_screen: '네, 바로 띄워드릴게요.',
  general: '네, 바로 확인해 드릴게요.',
  _clarify_ny: '혹시 네이버요, 유튜브요?',
  _clarify_retry: '잘 못 들었어요, 한 번만 다시 말해 주세요.',
  _clarify_again: '잘 못 들었어요. 다시 한 번 말씀해 주세요.'
};
var RK800_ACK = RK800_WARM_TEXT;
var RK800_CONTROL = { app_open: 1, camera: 1, camera_analyze: 1, quote: 1, weather: 1, maps: 1, cctv: 1, dispatch: 1, call: 1, sms: 1, track: 1, screen: 1, route_map: 1, open_doc: 1, open_screen: 1 };
var RK800_CFG = { controlThr: 0.78, clarifyThr: 0.65, intentTimeout: 1200, partialTimeout: 1700, partialDelay: 140 };

var rk800Seq = 0;
var rk800Warm = { on: false, map: {}, byText: {} };
var rk800Spec = { timer: 0, promise: null, forId: 0, text: '', res: null };
window._rk800Log = [];
window._rk800Stats = { turns: 0, executed: 0, clarify: 0, specHits: 0, fallbacks: 0, memSaved: 0 };
window._rk800Clar = { count: 0, at: 0, raw: '', question: '', options: [] };

function rk800Log(ev, d) {
  try {
    var o = d && typeof d === 'object' ? d : {};
    o.ev = ev; o.at = Date.now();
    window._rk800Log.push(o);
    if (window._rk800Log.length > 200) window._rk800Log.shift();
  } catch (e) {}
}
function rk800SidGet() {
  try {
    var s = sessionStorage.getItem('rk800_sid');
    if (!s) { s = 'v8' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); sessionStorage.setItem('rk800_sid', s); }
    return s;
  } catch (e) {
    if (!window._rk800Sid) window._rk800Sid = 'v8' + Math.random().toString(36).slice(2, 10);
    return window._rk800Sid;
  }
}
function rk800OpenApp() {
  try {
    var vs = document.getElementById('rk-vs');
    if (vs && !vs.hidden) {
      var w = document.getElementById('vs-wall');
      if (w) {
        var ps = w.querySelectorAll('.vs-tv');
        for (var i = 0; i < ps.length; i++) {
          if (!ps[i].hidden) return ps[i].getAttribute('data-app') || '';
        }
      }
    }
  } catch (e) {}
  return '';
}
function rk800Strip(s) { return String(s == null ? '' : s).toLowerCase().replace(/\s+/g, '').replace(/[.,!?~"'“”‘’()\-]/g, ''); }
function rk800Sim(a, b) {
  var x = rk800Strip(a), y = rk800Strip(b);
  if (!x || !y) return 0;
  if (x === y) return 1;
  if (x.indexOf(y) >= 0 || y.indexOf(x) >= 0) {
    var l = Math.min(x.length, y.length), L = Math.max(x.length, y.length);
    return L ? (0.6 + 0.4 * l / L) : 0;
  }
  var m = 0, n = Math.min(x.length, y.length);
  while (m < n && x.charAt(m) === y.charAt(m)) m++;
  return m / Math.max(x.length, y.length);
}

/* ── 발화 생명주기 ──────────────────────────────────────────────────────── */
function rk800OnSpeechStart() {
  window._rk800SpeechStopAt = 0;
  window._rk800Turn = null;
  window._rk800ClarQ = window._rk800ClarQ || '';
}
function rk800OnSpeechStop() {
  window._rk800SpeechStopAt = Date.now();
  window._rk800FirstSoundLogged = 0;
  rk800Log('speech_stop', {});
}
function rk800OnFirstSound() {
  try {
    var t = window._rk800Turn;
    var st = window._rk800SpeechStopAt || (t && t.speechStoppedAt) || 0;
    if (!st) return;
    if (t) {
      if (!t.firstSoundAt) {
        t.firstSoundAt = Date.now(); t.firstSoundKind = 'rt';
        rk800Log('first_sound', { ms: t.firstSoundAt - st, kind: 'rt' });
        if (window._rk800Turn === t) window._rk800FirstSoundLogged = 1;
      }
    } else if (!window._rk800FirstSoundLogged) {
      window._rk800FirstSoundLogged = 1;
      rk800Log('first_sound', { ms: Date.now() - st, kind: 'rt' });
    }
  } catch (e) {}
}

function rk800TurnMake(text) {
  rk800Seq++;
  var t = {
    id: rk800Seq, raw: String(text || ''), fixed: String(text || ''), at: Date.now(),
    completed: false, done: false, executed: false, memSaved: false,
    speechStoppedAt: window._rk800SpeechStopAt || 0, firstSoundAt: 0
  };
  window._rk800Turn = t;
  window._rk800Stats.turns++;
  return t;
}

/* ── 1단계 부분 전사 → 2단계 선행 호출(스페큘러티브) ───────────────────────── */
function rk800OnPartial(text) {
  if (typeof rkRtActive === 'undefined' || !rkRtActive) return;
  var cur = String(text || '').replace(/\s+/g, ' ').trim();
  if (!cur || cur.length < 3) return;
  try { if (typeof rkRtForeignHalluc === 'function' && rkRtForeignHalluc(cur)) return; } catch (e0) {}
  var t = window._rk800Turn;
  if (!t || t.completed || t.done) t = rk800TurnMake(cur);
  else t.raw = cur;
  if (rk800Spec.timer) clearTimeout(rk800Spec.timer);
  var myId = t.id, myText = cur;
  rk800Spec.timer = setTimeout(function () {
    rk800Spec.timer = 0;
    try {
      if (typeof rkRtActive === 'undefined' || !rkRtActive) return;
      var tt = window._rk800Turn;
      if (!tt || tt.id !== myId || tt.completed) return;
      if (rk800Spec.promise && rk800Spec.forId === myId) return;
      rk800Spec.forId = myId; rk800Spec.text = myText; rk800Spec.res = null;
      rk800Spec.promise = rk800IntentCall(myText, true).then(function (res) {
        if (res && res.ok && rk800Spec.forId === myId) { rk800Spec.res = res; rk800Spec.resText = myText; }
        return res;
      });
    } catch (e1) {}
  }, RK800_CFG.partialDelay);
}

/* ── 즉답 로컬 매칭(빈출 제어 명령은 모델 응답을 기다리지 않고 바로 — 선응답 캐시와 함께) ── */
function rk800FastIntent(raw) {
  var s0 = String(raw || '').toLowerCase().replace(/[.,!?~"'“”‘’()\-]/g, ' ').replace(/\s+/g, ' ').trim();
  var s = s0.replace(/\s+/g, '');
  if (!s || s.length > 30) return null;
  s = s.replace(/^(?:레키야|레키|렉키야|렉키|렉카야|레카야)[ ,]?/, '');
  if (!s) return null;
  /* 카메라 분석(제어보다 먼저) */
  if (/(이거|이게|이것|사진|찍은거|현장|방금).*(뭐야|뭐지|뭔가요|뭔데|무슨차|차종|번호판|분석|판독|고장|파손|부품|상태)/.test(s)
      || /^(차종|번호판|사진)?(봐봐|읽어줘|읽어|분석해줘?|판독해줘?)$/.test(s)
      || /^(차종|번호판)(봐봐|읽어줘|읽어|봐)$/.test(s)) {
    var q = '사진 분석';
    if (/번호판/.test(s)) q = '사진 분석: 번호판 읽어줘';
    else if (/차종|무슨차/.test(s)) q = '사진 분석: 차종 봐줘';
    else if (/고장|파손/.test(s)) q = '사진 분석: ' + s0;
    return { ok: true, fast: true, corrected: s0, intent: 'camera_analyze', tool: 'camera_analyze', command: q, confidence: 0.97, needs_confirm: false, candidates: [] };
  }
  /* 앱 열기 — 네이버·유튜브 */
  if (/^(네이버)(열어줘?|열어|켜줘?|켜|보여줘?|보여|띄워줘?|띄워|화면)?$|^네이버(열어|켜|보여|띄워)/.test(s) && s.length <= 14) {
    return { ok: true, fast: true, corrected: '네이버 열어줘', intent: 'app_open', tool: 'app_open', command: '네이버 열어줘', confidence: 0.97, needs_confirm: false, candidates: [] };
  }
  if (/^(유튜브|유투브)(열어줘?|열어|켜줘?|켜|보여줘?|보여|띄워줘?|띄워|화면)?$|^(유튜브|유투브)(열어|켜|보여|띄워)/.test(s) && s.length <= 14) {
    return { ok: true, fast: true, corrected: '유튜브 열어줘', intent: 'app_open', tool: 'app_open', command: '유튜브 열어줘', confidence: 0.97, needs_confirm: false, candidates: [] };
  }
  /* 도로 CCTV */
  if (/(cctv|씨씨티브이|씨시티비)/.test(s) && /(열어|켜|보여|틀어|띄워|봐|화면)/.test(s) && s.length <= 24) {
    var cc = /고속도로/.test(s) ? '고속도로 CCTV 보여줘' : 'CCTV 열어줘';
    return { ok: true, fast: true, corrected: s0, intent: 'cctv', tool: 'cctv', command: cc, confidence: 0.96, needs_confirm: false, candidates: [] };
  }
  /* 카메라 열기 */
  if (/^(카메라|캠)(켜줘?|켜|열어줘?|열어|실행|틀어)$/.test(s) || (/카메라/.test(s) && /(켜|열어)/.test(s) && s.length <= 14)) {
    return { ok: true, fast: true, corrected: '카메라 켜줘', intent: 'camera', tool: 'camera', command: '카메라 켜줘', confidence: 0.96, needs_confirm: false, candidates: [] };
  }
  if (/^(사진|찰칵|셔터)(찍어줘?|찍어|찍)$/.test(s)) {
    return { ok: true, fast: true, corrected: '사진 찍어', intent: 'camera', tool: 'camera', command: '사진 찍어', confidence: 0.95, needs_confirm: false, candidates: [] };
  }
  /* 내 위치 */
  if (/^(지금)?어디야$|^지금어디|^내위치|^현재위치|^나지금어디|^여기어디|실시간위치/.test(s) && s.length <= 14) {
    return { ok: true, fast: true, corrected: '지금 어디야', intent: 'track', tool: 'track', command: '실시간 위치', confidence: 0.96, needs_confirm: false, candidates: [] };
  }
  /* 화면 제어 */
  if (/^(창닫아|닫아|닫아줘|첫화면|처음화면|처음으로|홈으로|싹지워|다닫아|다지워)$/.test(s)) {
    var sc = /싹지워|다닫아|다지워/.test(s) ? '싹 지워' : (/첫화면|처음|홈/.test(s) ? '첫화면' : '닫아');
    return { ok: true, fast: true, corrected: s0, intent: 'screen', tool: 'screen', command: sc, confidence: 0.95, needs_confirm: false, candidates: [] };
  }
  /* 화면 하나 열기 — 전국 관제·레키 TV·유리 폴더 */
  if (/(전국관제|관제화면|관제상황실|레키tv|멀티모니터|유리폴더|1:1대화방|대화방)/.test(s) && /(틀어|열어|켜|보여|띄워|화면|틀면)/.test(s) && s.length <= 26) {
    return { ok: true, fast: true, corrected: s0, intent: 'open_screen', tool: 'open_screen', command: s0, confidence: 0.95, needs_confirm: false, candidates: [] };
  }
  /* 서류함 열기 */
  if (/(분할동의서|분할작업동의서|분활동의서|구난동의서|구난서|동의서|견적서|청구서|사업자등록증|약정서)/.test(s) && /(열어|보여|띄워|전체화면|화면에|꺼내|써|사인)/.test(s) && s.length <= 28 && !/(만들|작성|뽑|보내|문자)/.test(s)) {
    return { ok: true, fast: true, corrected: s0, intent: 'open_doc', tool: 'open_doc', command: s0, confidence: 0.96, needs_confirm: false, candidates: [] };
  }
  /* 표준 요금표 전체 화면 */
  if (/(표준요금표|요금표|표준요금|견인요금표|구난요금표)/.test(s) && /(띄워|보여|열어|열|켜|전체|크게|화면|보자|보기|봐|줘)/.test(s) && !/(견적|계산서|청구|이미지|뽑|만들|보내|문자)/.test(s)) {
    return { ok: true, fast: true, corrected: '표준 요금표 띄워줘', intent: 'app_open', tool: 'app_open', command: '표준 요금표 띄워줘', confidence: 0.97, needs_confirm: false, candidates: [] };
  }
  /* 말로 경로 지도 — "A에서 B까지" */
  if (/(에서|부터).+까지/.test(s) && /(ic|나들목|톨게이트|역|터미널|공항|휴게소|해수욕장|까지|경로|지도|거리|얼마나|몇킬로|몇km|가는길)/.test(s) && s.length <= 40) {
    return { ok: true, fast: true, corrected: s0, intent: 'route_map', tool: 'route_map', command: s0 + ' 경로', confidence: 0.9, needs_confirm: false, candidates: [] };
  }
  /* 요금 — "5톤 견인 얼마야"·"5톤 견인이요" 같은 단순 한 줄 질문 */
  var numMap = { '이점오': '2.5', '삼점오': '3.5', '일': '1', '이': '2', '삼': '3', '사': '4', '오': '5', '육': '6', '칠': '7', '팔': '8', '구': '9', '십': '10', '십이': '12', '십오': '15', '이십오': '25' };
  var tonM = s.match(/([0-9]+(?:\.[0-9]+)?|이점오|삼점오|이십오|십이|십오|일|이|삼|사|오|육|칠|팔|구|십)톤(짜리|급)?/);
  var kindM = s.match(/(견인|구난|크레인)/);
  var askM = /(얼마|요금|비용|견적|궁금|알려)/.test(s);
  var qstyle = /^([0-9.]+|이점오|삼점오|이십오|십이|십오|일|이|삼|사|오|육|칠|팔|구|십)톤?(윙바디|윙|트레일러|추레라|덤프|탑차|냉동탑차|카고|트럭|특장|리프트)?(견인|구난|크레인)(이요|요|이에요|예요)?$/.test(s);
  if (tonM && kindM && (askM || qstyle)) {
    var tn = numMap[tonM[1]] || tonM[1];
    var specialM = s.match(/(윙바디|윙|트레일러|추레라|덤프|탑차|냉동탑차|카고|트럭|특장|리프트)/);
    var sp = specialM ? specialM[1] : '';
    sp = sp === '윙' ? '윙바디' : (sp === '추레라' ? '트레일러' : sp);
    var cmd = tn + '톤 ' + (sp ? sp + ' ' : '') + kindM[1] + ' 요금';
    return { ok: true, fast: true, corrected: s0, intent: 'quote', tool: 'quote', command: cmd, confidence: 0.92, needs_confirm: false, candidates: [] };
  }
  return null;
}

/* ── 확정 전사 → 2단계 적용 ──────────────────────────────────────────────── */
function rk800OnFinal(raw, ut) {
  if (typeof rkRtActive === 'undefined' || !rkRtActive) return;
  var cur = String(raw || '').replace(/\s+/g, ' ').trim();
  var fixed = String(ut || cur).replace(/\s+/g, ' ').trim();
  if (!cur) return;
  var t = window._rk800Turn;
  if (!t || t.completed || t.done) t = rk800TurnMake(cur);
  t.raw = cur; t.fixed = fixed; t.completed = true; t.completedAt = Date.now(); t.at = Date.now();
  if (!t.speechStoppedAt) t.speechStoppedAt = window._rk800SpeechStopAt || t.completedAt;
  t.localAt = window._rk800LocalTakenAt || 0;
  rk800Log('final', { raw: cur, fixed: fixed, waitMs: t.completedAt - (t.speechStoppedAt || t.completedAt) });
  /* v800 즉답: 빈출 제어 명령은 모델 응답을 기다리지 않고 로컬 매칭으로 바로 실행 */
  try {
    var fast = rk800FastIntent(cur);
    if (fast) { rk800Log('fast_intent', { intent: fast.intent, cmd: fast.command }); rk800Apply(fast, t); return; }
  } catch (e800fi) {}
  // 스페큘러티브 결과가 이미 있고 비슷하면 추가 호출 없이 적용
  if (rk800Spec.res && rk800Spec.forId === t.id && rk800Sim(rk800Spec.resText || '', cur) >= 0.66) {
    window._rk800Stats.specHits++;
    rk800Log('spec_hit', { ms: t.completedAt - (t.speechStoppedAt || t.completedAt) });
    rk800Apply(rk800Spec.res, t);
    return;
  }
  // 진행 중인 스페큘러티브 호출이 있으면 그 결과를 기다렸다가 재사용/재호출
  if (rk800Spec.promise && rk800Spec.forId === t.id && rk800Spec.text && rk800Sim(rk800Spec.text, cur) >= 0.66) {
    var sp = rk800Spec.promise;
    sp.then(function (res) {
      if (res && res.ok) { window._rk800Stats.specHits++; rk800Log('spec_hit_late', {}); rk800Apply(res, t); }
      else rk800IntentCall(cur, false).then(function (r2) { rk800Apply(r2, t); });
    });
    return;
  }
  rk800IntentCall(cur, false).then(function (res) { rk800Apply(res, t); });
}

function rk800IntentCall(text, isPartial) {
  var t0 = Date.now();
  var body = {
    text: String(text || '').slice(0, 400),
    sid: rk800SidGet(),
    appMode: (typeof RK_MODE === 'string' ? RK_MODE : 'daily'),
    openApp: rk800OpenApp(),
    hasPhoto: !!(typeof rkCam !== 'undefined' && rkCam && rkCam.shot && rkCam.shot.kind === 'photo')
  };
  var cl = window._rk800Clar;
  if (cl && cl.question && (Date.now() - (cl.at || 0)) < 20000) {
    body.clarify = { question: cl.question, options: (cl.options || []).slice(0, 3) };
  }
  var ctl = (window.AbortController) ? new AbortController() : null;
  var tm = 0;
  if (ctl) tm = setTimeout(function () { try { ctl.abort(); } catch (e) {} }, isPartial ? RK800_CFG.partialTimeout : RK800_CFG.intentTimeout);
  rk800Log(isPartial ? 'intent_req_partial' : 'intent_req', { text: body.text });
  return fetch(RK800_WORKER + '/api/intent', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined
  }).then(function (r) { return r.json(); }).then(function (j) {
    if (tm) clearTimeout(tm);
    var ms = Date.now() - t0;
    if (j && j.ok) rk800Log(isPartial ? 'intent_res_partial' : 'intent_res', { ms: ms, net: j.ms || 0, intent: j.intent, conf: j.confidence, cmd: j.command || '', needs: !!j.needs_confirm, cand: j.candidates || [], ctx: j.context_turns || 0, model: j.model || '' });
    else rk800Log('intent_fail', { ms: ms, err: (j && j.error) || 'bad' });
    return j || { ok: false };
  }).catch(function () {
    if (tm) clearTimeout(tm);
    window._rk800Stats.fallbacks++;
    rk800Log('intent_fail', { ms: Date.now() - t0, err: 'net_or_timeout' });
    return { ok: false };
  });
}

function rk800Apply(res, turn) {
  try {
    if (!turn || turn.done) return;
    if (window._rk800Turn && turn.id < window._rk800Turn.id) return;   /* 지난 턴 결과는 버린다 */
    turn.done = true; turn.res = res;
    if (!res || !res.ok) { rk800Log('apply_skip_fail', {}); return; }
    var intent = String(res.intent || 'unknown');
    var conf = Number(res.confidence);
    if (!isFinite(conf)) conf = 0;
    var needs = !!res.needs_confirm;
    turn.intent = intent; turn.confidence = conf;
    turn.corrected = String(res.corrected || turn.fixed || turn.raw || '').trim();
    turn.cmd = String(res.command || '').trim();
    rk800Log('apply', { intent: intent, conf: conf, needs: needs, cmd: turn.cmd });
    /* 기존 즉시 처리(날씨·전화·TV·표정 등)가 이 발화를 가져간 경우엔 두 번 실행하지 않는다 */
    if (turn.localAt && turn.localAt >= turn.at - 10) { rk800Log('apply_skip_local', { intent: intent }); return; }
    if (intent === 'chat' || intent === 'smalltalk' || intent === 'unknown') {
      if (intent === 'unknown' && conf < 0.45) { rk800Clarify(res, turn); return; }
      return;   /* chat·smalltalk·일반 질문은 Realtime 레키가 자연스럽게 답한다 */
    }
    if (!RK800_CONTROL[intent]) return;
    /* open_doc(서류 열기)는 화면만 열고 지출·전송이 없어 낮은 확신도에서도 우선 실행(사장님 지시) */
    if (intent === 'open_doc') { rk800Execute(res, turn); return; }
    if (needs || conf < RK800_CFG.controlThr) { rk800Clarify(res, turn); return; }
    rk800Execute(res, turn);
  } catch (e) { rk800Log('apply_err', { e: String(e && e.message || e) }); }
}

/* ── 되묻기(낮은 확신) ─────────────────────────────────────────────────── */
function rk800CandWord(c) {
  var s = String(c || '').replace(/^[\s"'“”‘’]+|[\s"'“”‘’]+$/g, '').trim();
  s = s.replace(/(?:열어줘|열어|보여줘|보여|켜줘|켜|해줘|해|틀어줘|틀어|가자)$/g, '').trim();
  if (!s) s = String(c || '').trim();
  return s;
}
function rk800Clarify(res, turn) {
  var cur = rk800Strip(turn.raw || turn.fixed || '');
  var cl = window._rk800Clar || { count: 0, at: 0, raw: '', question: '', options: [] };
  if (Date.now() - (cl.at || 0) > 25000) { cl.count = 0; cl.raw = ''; }
  var same = cl.raw && rk800Sim(cl.raw, cur) >= 0.6;
  if (same) cl.count++; else { cl.count = 1; cl.raw = cur; }
  cl.at = Date.now();
  if (cl.count > 2) { rk800Log('clarify_wait', {}); return; }   /* 2회 실패 후엔 되묻지 않고 대기 */
  var cands = (res && res.candidates && res.candidates.length) ? res.candidates.slice(0, 3) : [];
  var q = '';
  if (!same && cands.length >= 2) {
    q = '혹시 ' + cands.map(rk800CandWord).join('요, ') + '요?';
  } else if (!same && cands.length === 1) {
    q = '혹시 ' + rk800CandWord(cands[0]) + '요?';
  } else if (cl.count <= 1 && (!res || res.confidence >= 0.3)) {
    q = '잘 못 들었어요. 다시 한 번 말씀해 주세요.';
  } else {
    q = '잘 못 들었어요, 한 번만 다시 말해 주세요.';
  }
  cl.question = q; cl.options = cands;
  window._rk800Clar = cl;
  turn.clarifiedAt = Date.now();
  rk800Log('clarify', { count: cl.count, q: q, opts: cands });
  window._rk800Stats.clarify++;
  try { rk800CancelRealtime(); } catch (e0) {}
  try { addBub('user', turn.corrected || turn.fixed || turn.raw); } catch (e1) {}
  try { addBub('ai', q); } catch (e2) {}
  rk800SpeakText(q, turn);
  rk800MemSend({ sid: rk800SidGet(), user: turn.corrected || turn.fixed || turn.raw, assistant: q, intent: (res && res.intent) || 'unknown', command: '' });
  turn.memSaved = true;
}

/* ── 즉답 스피치·선응답 캐시 ─────────────────────────────────────────────── */
function rk800CancelRealtime() {
  try { if (rkRtDc && rkRtDc.readyState === 'open') { rkRtDc.send(JSON.stringify({ type: 'response.cancel' })); rkRtDc.send(JSON.stringify({ type: 'output_audio_buffer.clear' })); } } catch (e) {}
}
function rk800PlayWarmUrl(url, turn) {
  try {
    var prev = window._rk800AckAudio;
    if (prev) { try { prev.pause(); } catch (e0) {} }
    var a = new Audio(url);
    try { a.volume = (typeof rkGetVoiceVol === 'function') ? rkGetVoiceVol() : 1; } catch (e1) {}
    try { if (typeof rkLoudBoost === 'function') rkLoudBoost(a); } catch (e2) {}
    window._rk800AckAudio = a;
    try { window._rkAiSpeakAt = Date.now(); } catch (e3) {}
    try { if (typeof rkRtAudioPaint === 'function') rkRtAudioPaint(true); } catch (e4) {}
    a.onended = function () {
      try { if (window._rk800AckAudio === a) window._rk800AckAudio = null; } catch (e5) {}
      try { if (typeof rkRtAudioPaint === 'function') rkRtAudioPaint(false); } catch (e6) {}
    };
    var p = a.play();
    if (p && p.catch) p.catch(function () { rk800Log('warm_play_blocked', {}); });
    if (turn) { turn.firstSoundAt = Date.now(); turn.firstSoundKind = 'warm'; rk800Log('first_sound', { ms: turn.firstSoundAt - (turn.speechStoppedAt || turn.firstSoundAt), kind: 'warm' }); }
    return true;
  } catch (e7) { return false; }
}
function rk800PlayWarm(key, text, turn) {
  var u = rk800Warm.map[key];
  if (!u && text && rk800Warm.byText[text]) u = rk800Warm.map[rk800Warm.byText[text]];
  if (!u) return false;
  return rk800PlayWarmUrl(u, turn);
}
function rk800SpeakText(text, turn) {
  var t = String(text || '').trim();
  if (!t) return false;
  var w = rk800Warm.byText[t];
  if (w && rk800Warm.map[w]) { rk800Log('speak_warm', { text: t }); return rk800PlayWarmUrl(rk800Warm.map[w], turn); }
  if (typeof rkRtSpeakNow === 'function' && typeof rkRtActive !== 'undefined' && rkRtActive) {
    if (rkRtSpeakNow(t)) { try { window._rkAiSpeakAt = Date.now(); } catch (e0) {} rk800Log('speak_rt', { text: t }); return true; }
  }
  try { if (typeof speak === 'function') { speak(t, 'ko'); rk800Log('speak_local', { text: t }); return true; } } catch (e1) {}
  return false;
}
function rk800QueueSpeak(text) {
  var a = window._rk800AckAudio;
  if (a && !a.ended && !a.paused) {
    try { a.addEventListener('ended', function () { rk800SpeakText(text); }, { once: true }); return; } catch (e0) {}
    setTimeout(function () { rk800SpeakText(text); }, 1200); return;
  }
  rk800SpeakText(text);
}

/* ── 확정 실행 ──────────────────────────────────────────────────────────── */
function rk800AckKey(intent, cmd) {
  var c = String(cmd || '');
  if (intent === 'route_map') return 'route_map';
  if (intent === 'open_doc') return 'open_doc';
  if (intent === 'open_screen') return 'open_screen';
  if (intent === 'app_open') {
    if (/요금표/.test(c)) return 'fee_table';
    if (/네이버/.test(c)) return 'app_open_naver';
    if (/유튜브/.test(c)) return 'app_open_youtube';
    if (/cctv|씨씨/i.test(c)) return 'app_open_cctv';
    return 'app_open_general';
  }
  if (intent === 'cctv') return 'app_open_cctv';
  if (intent === 'camera_analyze') return 'camera_analyze';
  if (intent === 'camera') return 'camera';
  if (intent === 'quote') return 'quote';
  if (intent === 'weather') return 'weather';
  if (intent === 'maps') return 'maps';
  if (intent === 'dispatch') return 'dispatch';
  if (intent === 'track') return 'track';
  if (intent === 'screen') return 'screen';
  return 'general';
}
function rk800Execute(res, turn) {
  if (!turn || turn.executed) return;
  if (turn.toolRan) { rk800Log('exec_skip_toolran', {}); return; }
  turn.executed = true; turn.execAt = Date.now();
  var intent = String(res.intent || '');
  var cmd = String(res.command || '').trim() || String(res.corrected || turn.fixed || '').trim();
  var corrected = String(res.corrected || turn.fixed || turn.raw || '').trim();
  turn.corrected = corrected; turn.cmd = cmd;
  window._rk800Clar = { count: 0, at: 0, raw: '', question: '', options: [] };
  try { rk800CancelRealtime(); } catch (e0) {}
  var ackKey = rk800AckKey(intent, cmd);
  var ackText = RK800_ACK[ackKey] || RK800_ACK.general;
  var spokeWarm = rk800PlayWarm(ackKey, ackText, turn);
  if (!spokeWarm) { rk800SpeakText(ackText, turn); }
  window._rk800Stats.executed++;
  rk800Log('execute', { intent: intent, cmd: cmd, ack: ackKey, warm: !!spokeWarm, afterStopMs: Date.now() - (turn.speechStoppedAt || Date.now()) });
  try { addBub('user', corrected); } catch (e1) {}
  rk800MemSend({ sid: rk800SidGet(), user: corrected, assistant: ackText, intent: intent, command: cmd });
  turn.memSaved = true;
  if (intent === 'camera_analyze') { rk800CamAnalyze(cmd, turn); return; }
  if (intent === 'route_map') {
    try { if (typeof rk800RouteOpenFromCmd === 'function') { rk800RouteOpenFromCmd(cmd, { speak: true }); return; } } catch (eRt0) {}
    try { if (typeof respond === 'function') respond(cmd); } catch (eRt1) {}
    return;
  }
  if (intent === 'open_doc') {
    try { if (typeof rk800DocOpen === 'function') { rk800DocOpen(cmd); return; } } catch (eDc0) {}
    try { if (typeof respond === 'function') respond(cmd); } catch (eDc1) {}
    return;
  }
  if (intent === 'open_screen') {
    try { if (typeof respond === 'function') respond(cmd || corrected); } catch (eSc1) {}
    return;
  }
  if (intent === 'app_open' || intent === 'screen' || intent === 'camera') {
    try { if (typeof respond === 'function') respond(cmd); } catch (e2) {}
    return;
  }
  rk800RunRespond(cmd, turn, ackKey);
}
function rk800WrapCap() {
  if (window._rk800CapWrapped) return;
  if (typeof rkRtCapAdd !== 'function') return;
  var orig = rkRtCapAdd;
  rkRtCapAdd = function (t) {
    var r = orig.apply(this, arguments);
    try { if (window._rk800Capture && window._rk800Capture.on) rk800OnCapture(t); } catch (e0) {}
    return r;
  };
  window._rk800CapWrapped = 1;
}
function rk800RunRespond(cmd, turn) {
  rk800WrapCap();
  window._rk800Capture = { on: true, turn: turn, parts: [], timer: 0, spoken: false };
  try { if (typeof rkRtCapStart === 'function') rkRtCapStart(); } catch (e0) {}
  try { if (typeof respond === 'function') respond(cmd); } catch (e1) {}
  setTimeout(function () { if (window._rk800Capture && window._rk800Capture.turn === turn) window._rk800Capture.on = false; }, 2200);
}
function rk800OnCapture(t) {
  var cap = window._rk800Capture;
  if (!cap || !cap.turn || cap.spoken) return;
  var s = String(t || '').replace(/\s+/g, ' ').trim();
  if (!s) return;
  if (cap.parts.indexOf(s) < 0) cap.parts.push(s);
  if (cap.timer) clearTimeout(cap.timer);
  cap.timer = setTimeout(function () {
    if (cap.spoken) return;
    var txt = cap.parts.join(' ').trim();
    if (!txt) return;
    cap.spoken = true; cap.on = false;
    try { if (typeof rkRtCapTake === 'function') rkRtCapTake(); } catch (e0) {}
    var brief = (typeof briefSpeech === 'function') ? briefSpeech(txt) : txt;
    cap.turn.detailSpokenAt = Date.now();
    rk800Log('detail_speak', { text: String(txt).slice(0, 120) });
    rk800QueueSpeak(brief.slice(0, 300));
  }, 260);
}

/* ── 말로 카메라 분석 (카메라 UI·레이아웃은 손대지 않고 기존 함수만 호출) ────── */
function rk800CamAnalyze(cmd, turn) {
  var q = String(cmd || '').replace(/^\s*사진\s*분석\s*:?\s*/, '').trim();
  var askQ = /[?？]|뭐|뭔|무슨|어때|얼마|왜|어디|맞아|인가|이야|알려|고장|파손|상태/.test(q) && !/^(이거|이게|이것)?\s*뭐야$/.test(q);
  window._rkCamVoiceAskAt = Date.now();
  try { rkCamVoice.autoAsk = false; } catch (e0) {}
  var analyzeNow = function () {
    try {
      var shot = (typeof rkCam !== 'undefined' && rkCam && rkCam.shot) ? rkCam.shot : null;
      if (shot && shot.kind === 'photo') {
        if (askQ && typeof rkCamAskPhotoQ === 'function') rkCamAskPhotoQ(q);
        else if (typeof rkCamAskPhoto === 'function') rkCamAskPhoto();
      }
    } catch (e1) {}
  };
  if (typeof rkCamIsOpen === 'function' && rkCamIsOpen()) {
    var shot0 = rkCam && rkCam.shot;
    if (shot0 && shot0.kind === 'photo') { analyzeNow(); return; }
    try { rkCamShoot(); } catch (e2) {}
    setTimeout(analyzeNow, 500);
    return;
  }
  try { if (typeof rkCamOpen === 'function') rkCamOpen('photo'); } catch (e3) {}
  var tries = 0;
  var iv = setInterval(function () {
    tries++;
    var v = document.getElementById('cam-video');
    var ready = !!(v && v.videoWidth > 0);
    if (ready || tries > 44) {
      clearInterval(iv);
      if (ready) {
        try { rkCamVoice.autoAsk = false; rkCamShoot(); } catch (e4) {}
        setTimeout(function () {
          var s2 = rkCam && rkCam.shot;
          if (s2 && s2.kind === 'photo') analyzeNow();
          else setTimeout(analyzeNow, 600);
        }, 700);
      } else {
        try { if (typeof rkVisionSpeak === 'function') rkVisionSpeak('카메라를 열지 못했어요. 카메라 권한을 확인해 주세요.'); } catch (e5) {}
      }
    }
  }, 150);
}

/* ── 기억 저장(턴당 1회) ─────────────────────────────────────────────────── */
function rk800MemSend(payload) {
  try {
    var body = JSON.stringify(payload || {});
    if (navigator.sendBeacon) {
      try { var b = new Blob([body], { type: 'application/json' }); if (navigator.sendBeacon(RK800_WORKER + '/api/mem/turn', b)) { window._rk800Stats.memSaved++; return; } } catch (e0) {}
    }
    fetch(RK800_WORKER + '/api/mem/turn', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true }).then(function () { window._rk800Stats.memSaved++; }).catch(function () {});
  } catch (e1) {}
}
function rk800OnAiDone(text) {
  try {
    var t = window._rk800Turn;
    if (!t || t.memSaved) return;
    var a = String(text || '').replace(/\s+/g, ' ').trim();
    if (!a) return;
    var u = (t.res && t.res.corrected) || t.corrected || t.fixed || t.raw || '';
    rk800MemSend({ sid: rk800SidGet(), user: u, assistant: a.slice(0, 300), intent: (t.res && t.res.intent) || t.intent || '', command: (t.res && t.res.command) || t.cmd || '' });
    t.memSaved = true;
    rk800Log('mem_saved_ai', { intent: (t.res && t.res.intent) || t.intent || '' });
  } catch (e) {}
}

/* ── 세션 시작·종료 ──────────────────────────────────────────────────────── */
function rk800WarmStart() {
  if (rk800Warm.on) return;
  rk800Warm.on = true;
  try { fetch(RK800_WORKER + '/api/warm', { cache: 'no-store' }).catch(function () {}); } catch (e0) {}
  var tone = null;
  try { tone = (typeof rkTtsTone === 'function') ? rkTtsTone() : null; } catch (e1) {}
  var keys = Object.keys(RK800_WARM_TEXT);
  keys.forEach(function (k) {
    if (rk800Warm.map[k]) return;
    var text = RK800_WARM_TEXT[k];
    var body = { text: text, voice: 'marin', model: 'gpt-4o-mini-tts', speed: (tone && tone.speed) || 1.05 };
    if (tone && tone.instructions) body.instructions = tone.instructions;
    fetch(RK800_WORKER + '/api/tts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { if (!r.ok) throw new Error('tts'); return r.blob(); })
      .then(function (b) {
        if (!b || !b.size) return;
        var u = URL.createObjectURL(b);
        rk800Warm.map[k] = u; rk800Warm.byText[text] = k;
        rk800Log('warm_ok', { k: k });
      })
      .catch(function () { rk800Log('warm_fail', { k: k }); });
  });
}
function rk800OnSessionOpen() {
  try { rk800WarmStart(); } catch (e) {}
  rk800Log('session_open', { mic: window._rkMicInfo || null });
}
function rk800OnStop() {
  window._rk800Turn = null;
  window._rk800SpeechStopAt = 0;
  window._rk800Clar = { count: 0, at: 0, raw: '', question: '', options: [] };
  window._rk800Capture = null;
  try { if (window._rk800AckAudio) { window._rk800AckAudio.pause(); window._rk800AckAudio = null; } } catch (e0) {}
}

/* ── Realtime 도구 호출과 중복 실행 방지 ─────────────────────────────────── */
function rk800ToolGate(name, callId, rawArgs) {
  var t = window._rk800Turn;
  if (!t) return false;
  if (t.executed) {
    rk800Log('tool_skip_executed', { name: String(name || '') });
    return true;   /* 이미 파이프라인이 실행했다 — 도구 결과를 돌려주지 않아 Realtime 이 두 번 말하지 않게 */
  }
  t.toolRan = true;
  rk800Log('tool_pass', { name: String(name || '') });
  return false;
}
(function rk800WrapGlobals() {
  try {
    if (typeof rkRtToolRun === 'function' && !rkRtToolRun.__v800) {
      var origRun = rkRtToolRun;
      var wRun = function (name, callId, rawArgs) {
        try { if (rk800ToolGate(name, callId, rawArgs)) return; } catch (e0) {}
        return origRun(name, callId, rawArgs);
      };
      wRun.__v800 = 1;
      rkRtToolRun = wRun;
    }
  } catch (e1) {}
  /* 기존 즉시 처리 함수가 발화를 가져가면 기록(2단계가 같은 발화를 두 번 실행하지 않게) */
  try {
    ['rkTvVoiceCmd', 'rkTvVoiceStrong', 'rkTvCamAsk', 'isWeatherAsk', 'rkPhoneIntent', 'rkMoodNote', 'rkCamModeSay'].forEach(function (n) {
      try {
        var f = window[n];
        if (typeof f === 'function' && !f.__v800w) {
          var w = function () {
            var r = f.apply(this, arguments);
            try { if (r) window._rk800LocalTakenAt = Date.now(); } catch (eT) {}
            return r;
          };
          w.__v800w = 1;
          window[n] = w;
        }
      } catch (eN) {}
    });
  } catch (e2) {}
})();
try { window.rk800OnPartial = rk800OnPartial; window.rk800OnFinal = rk800OnFinal; window.rk800Apply = rk800Apply; window.rk800Execute = rk800Execute; window.rk800SpeakText = rk800SpeakText; window.rk800CamAnalyze = rk800CamAnalyze; } catch (eX) {}

