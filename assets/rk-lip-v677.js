/* ══════════════════════════════════════════════════════════════════════════
   v677 — 레키 「입·얼굴·전신이 살아 움직인다」 통합 레이어
     · 사장님 제보 #103293 "안녕하세요 하고 입은 다물고 있어"
       → 어떤 상태(말하기·TTS·실시간·첫 인사·먼저 말 걸기)에서도 입이 크게 열렸다 닫힌다.
       → 눈 닦기(비)·목도리(눈)·입김(추위)·털기·오픈카 중에도 입은 맨 위(z 40)에서 움직인다.
     · #103414/#103425 — 얼굴 빨개짐(blush)·인상 쓰기(frown)·기쁨/윙크, 눈동자 좌우·위 굴리기,
       깜빡임, 땡그르르 구르기(roll), 달리기(run), 날씨 4종(비·눈·추위·더위) 강화.
     · #103436/#103447 — 폭염·한여름·해변 = 오픈카 변신(지붕 열림 + 선글라스 + 햇살/파도 + 달리기).
       부채·선풍기 소품은 쓰지 않는다.
     · #103468 — 겨울·눈·추위엔 앞유리 가장자리에 하얀 성에.
     · #103496 — 대문(#rk-gate)의 작은 레키에도 똑같이 적용(입 크게·얼굴 움직임·얼굴 색 변화).
     · 스티어링 — 대화방(#rk-vs)이 열려 있으면 하단 토스트(#rk-nudge)가 레키·말풍선을 덮지 않는다.
   · 그림·음성 API 비용 0 — CSS/JS 오버레이만으로 동작.
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkLip677) return;
  window.__rkLip677 = 1;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function now() { return Date.now(); }
  function perf() { return (window.performance && performance.now) ? performance.now() : now(); }

  var FX_HTML =
      '<span class="rk-crane"><img src="assets/rekki-crane-v677.png?v=677" alt="" decoding="async"></span>'
    + '<span class="rk-wheel f"><img src="assets/rekki-wheel-f-v677.png?v=677" alt="" decoding="async"></span>'
    + '<span class="rk-wheel r"><img src="assets/rekki-wheel-r-v677.png?v=677" alt="" decoding="async"></span>'
    + '<span class="rk-tone"></span>'
    + '<span class="rk-blush l"></span><span class="rk-blush r"></span>'
    + '<span class="rk-eyes"><span class="rk-eye l"><i class="rk-p"></i></span><span class="rk-eye r"><i class="rk-p"></i></span></span>'
    + '<i class="rk-brow l"></i><i class="rk-brow r"></i>'
    + '<span class="rk-shades"><i class="l"></i><i class="r"></i><b></b></span>'
    + '<span class="rk-roof"><i class="cabin"></i><i class="lid"></i></span>'
    + '<span class="rk-speed"><i></i><i></i><i></i><i></i></span>'
    + '<span class="rk-frost"><i class="tl"></i><i class="tr"></i><i class="bl"></i><i class="br"></i></span>'
    + '<span class="rk-sweat"><i></i></span>'
    + '<span class="rk-dumbm"></span>'
    + '<span class="rk-stars"><i></i><i></i><i></i></span>'
    + '<span class="rk-grin" aria-hidden="true"><svg viewBox="0 0 120 54" focusable="false">'
    +   '<path d="M8 8 Q60 1 112 8 Q108 44 60 50 Q12 44 8 8Z" fill="#3a1220" stroke="#12335f" stroke-width="3"/>'
    +   '<path d="M16 11 Q60 6 104 11 L102 23 Q60 19 18 23Z" fill="#ffffff"/>'
    +   '<path d="M21 13 L21 21 M30 12 L30 21 M40 11 L40 20 M50 11 L50 20 M60 10 L60 20 M70 11 L70 20 M80 11 L80 20 M90 12 L90 21 M99 13 L99 21" stroke="#c8d6e6" stroke-width="1.2" opacity=".7"/>'
    +   '<path d="M41 42 Q60 29 79 42 Q73 48 60 48 Q47 48 41 42Z" fill="#ff8fb0"/>'
    +   '<path d="M50 37 Q60 33 70 37" fill="none" stroke="#e0567f" stroke-width="1.4" stroke-linecap="round" opacity=".6"/>'
    + '</svg></span>'
    + '<span class="rk-lights" aria-hidden="true">'
    +   '<i class="hl l"></i><i class="hl r"></i>'
    +   '<i class="sig l"></i><i class="sig r"></i>'
    +   '<i class="brk l"></i><i class="brk r"></i>'
    + '</span>'
    + '<span class="rk-lip"><i><span class="rk-teeth"></span><span class="rk-tongue"></span></i></span>';

  var FX = [];   /* { host, el, lip, room, cur, lipOn, seed } */

  function mkFx(host, room) {
    if (!host) return null;
    for (var i = 0; i < FX.length; i++) {
      if (FX[i].host === host && document.body.contains(host)) return FX[i];
    }
    var el = host.querySelector(':scope > .rk-face-fx');
    if (!el) {
      el = document.createElement('span');
      el.className = 'rk-face-fx';
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = FX_HTML;
      host.appendChild(el);
    }
    /* 바닥 그림자 — 회전하는 컨테이너 '밖'에 둔다(차가 돌아도 바닥에 남는다) */
    try {
      var holder = null;
      if (room) holder = document.getElementById('vs-hero') || host.parentElement;
      else {
        var box = host.closest ? host.closest('.gt-rk-box') : null;
        holder = box || host.parentElement;
      }
      if (holder && !holder.querySelector(':scope > .rk-ground-shadow')) {
        var gs = document.createElement('span');
        gs.className = 'rk-ground-shadow';
        gs.setAttribute('aria-hidden', 'true');
        holder.appendChild(gs);
      }
    } catch (egs) {}
    var o = {
      host: host, el: el, room: !!room,
      lip: el.querySelector('.rk-lip > i'),
      cur: 0.14, lipOn: false, seed: Math.random() * 10
    };
    FX.push(o);
    return o;
  }

  function mount() {
    var face = $('vs-face');
    if (face) mkFx(face, true);
    var gt = document.querySelector('#rk-gate .gt-rk-box > .rkl-gt');
    if (gt) mkFx(gt, false);
    /* 해변·폭염 햇살 층 — 대화방 하늘·대문 하늘에 한 번만 */
    try {
      var sk = document.querySelector('#rk-vs .vs-sky');
      if (sk && !sk.querySelector('.rk-heat-amb')) {
        var a = document.createElement('span'); a.className = 'rk-heat-amb'; a.setAttribute('aria-hidden', 'true');
        sk.appendChild(a);
      }
      var gk = document.querySelector('#rk-gate .gt-sky');
      if (gk && !gk.querySelector('.rk-heat-amb')) {
        var b = document.createElement('span'); b.className = 'rk-heat-amb'; b.setAttribute('aria-hidden', 'true');
        gk.appendChild(b);
      }
    } catch (e) {}
    /* 대화방이 닫히면 숨겨져 있던 토스트를 정리 */
    try {
      var v = $('rk-vs');
      if (v && v.hidden) {
        var n = $('rk-nudge');
        if (n && n.classList.contains('on')) n.classList.remove('on');
      }
    } catch (e0) {}
  }
  setInterval(mount, 500);
  mount();

  /* ══ ① 표정 상태(홍조·인상·윙크·기쁨·눈동자·깜빡임·추위·오픈카·달리기) ═════ */
  var EXPR = { blush: 0, frown: 0, wink: 0, happy: 0, eyes: 0, cold: 0, run: 0, dumb: 0, sleep: 0, pope: 0, lick: 0 };
  var DIZZY = 0;   /* 구르기 직후 어지러움 연출 만료 시각 */
  var WX = { cold: false, snow: false, lock: false };
  var HEAT = { manualUntil: 0, until: 0 };
  var LG = { on: false, haz: false, brakeUntil: 0 };   /* v691 전조등 · 비상등 · 브레이크등 */
  var SLV = ['sl-black', 'sl-brown', 'sl-sunset', 'sl-navy'];   /* 오픈카 선글라스 색상 순환 */
  var SLI = -1;
  var exprTimer = 0;

  function applyClasses() {
    var t = now();
    var heatOn = (t < HEAT.until);
    var blush = (t < EXPR.blush) || heatOn;
    var frown = t < EXPR.frown;
    var cold = (t < EXPR.cold) || WX.cold;
    var frost = cold || WX.snow;
    var run = (t < EXPR.run) || heatOn;
    var dumb = t < EXPR.dumb;
    var wink = t < EXPR.wink;
    var happy = t < EXPR.happy;
    var eyes = t < EXPR.eyes;
    var sleepOn = t < EXPR.sleep;
    var brakeOn = t < LG.brakeUntil;
    var slCls = SLV[SLI < 0 ? 0 : (SLI % SLV.length)];
    for (var i = 0; i < FX.length; i++) {
      var o = FX[i], cl = o.el.classList;
      cl.toggle('blush', blush);
      cl.toggle('frown', frown);
      cl.toggle('heat', heatOn);
      cl.toggle('sleep', sleepOn);
      cl.toggle('lights-on', LG.on);
      cl.toggle('haz-on', LG.haz);
      cl.toggle('brake-on', brakeOn);
      cl.toggle('pope', t < EXPR.pope);
      cl.toggle('lick', t < EXPR.lick);
      for (var vi = 0; vi < SLV.length; vi++) cl.toggle(SLV[vi], SLV[vi] === slCls);
      if (sleepOn) cl.toggle('eyes-on', true);
      if (t < EXPR.pope) cl.toggle('eyes-on', true);
      cl.toggle('cold', cold);
      cl.toggle('run', run);
      cl.toggle('wink', wink);
      cl.toggle('dumb', dumb);
      cl.toggle('dizzy', t < DIZZY);
      cl.toggle('happy', happy);
      cl.toggle('eyes-on', eyes || o.blink);
      cl.toggle('eyes-dart', eyes && !o._dartDone);
      cl.toggle('frost', frost);
      cl.toggle('blink', !!o.blink);
      if (!eyes) o._dartDone = false;
    }
    try {
      var v = $('rk-vs'); if (v) v.classList.toggle('rk-heat', heatOn);
      var g = $('rk-gate'); if (g) g.classList.toggle('rk-heat', heatOn);
    } catch (e) {}
  }

  function setExpr(name, ms) {
    ms = ms || 3600;
    if (name === 'clear') { EXPR.blush = EXPR.frown = EXPR.wink = EXPR.happy = EXPR.eyes = EXPR.cold = EXPR.run = EXPR.dumb = 0; applyClasses(); return; }
    if (name === 'eyes') {
      EXPR.eyes = Math.max(EXPR.eyes, now() + ms);
      for (var i = 0; i < FX.length; i++) {
        var o = FX[i];
        o._dartDone = false;
        try { o.el.classList.remove('eyes-on', 'eyes-dart'); void o.el.offsetWidth; } catch (e) {}
      }
      applyClasses();
      try { if (window.rkLive && rkLive.play) rkLive.play('think', Math.min(ms, 2600)); } catch (e1) {}
    } else if (EXPR.hasOwnProperty(name)) {
      EXPR[name] = Math.max(EXPR[name] || 0, now() + ms);
      applyClasses();
      if (name === 'dumb') { try { if (window.rkLive && rkLive.play) rkLive.play('play', Math.min(ms, 2600)); } catch (e2) {} }
    }
    tickTimer(ms);
  }

  function tickTimer(ms) {
    clearTimeout(exprTimer);
    exprTimer = setTimeout(function () {
      applyClasses();
      var t = now();
      if (t < EXPR.blush || t < EXPR.frown || t < EXPR.wink || t < EXPR.happy || t < EXPR.eyes || t < EXPR.cold || t < EXPR.run || t < EXPR.dumb || t < DIZZY || t < HEAT.until || t < EXPR.sleep || t < EXPR.pope || t < EXPR.lick || t < LG.brakeUntil) {
        tickTimer(500);
      }
    }, Math.max(200, Math.min(ms, 500)));
  }

  /* 오픈카 변신 */
  function heatOn(ms) {
    ms = ms || 45000;
    var wasOn = now() < HEAT.until;
    if (!wasOn) { SLI = (SLI + 1) % SLV.length; }   /* 다시 오픈카 될 때마다 선글라스 색을 바꿔 낀다 */
    HEAT.until = Math.max(HEAT.until, now() + ms);
    if (ms >= 45000) HEAT.manualUntil = now() + ms;
    applyClasses();
    tickTimer(400);
    try { if (window.rkLive && rkLive.play) rkLive.play('heat_open', 5200); } catch (e) {}
    setExpr('run', ms);
  }
  function heatOff() { HEAT.until = 0; HEAT.manualUntil = 0; applyClasses(); }

  /* v691 — 전조등 · 비상등 깜빡이 · 브레이크등 */
  function setLights(on) { LG.on = !!on; applyClasses(); tickTimer(400); }
  function setHazard(on) { LG.haz = !!on; applyClasses(); tickTimer(400); }
  function brakePulse(ms) { LG.brakeUntil = now() + (ms || 2600); applyClasses(); tickTimer(400); }

  function doRoll() {
    try { if (window.rkLive && rkLive.play) rkLive.play('flip', 2600); } catch (e) {}
    setExpr('happy', 2400);
    dizzySoon(2750, 2000);
  }

  /* 구르기가 끝나 원래 자세로 돌아온 직후 — 어지러움(휘청) + 얼굴이 붉었다 창백해진다 */
  var dizzyT = 0;
  function dizzySoon(afterMs, holdMs) {
    clearTimeout(dizzyT);
    dizzyT = setTimeout(function () {
      DIZZY = now() + (holdMs || 1900);
      EXPR.blush = Math.max(EXPR.blush, now() + 900);
      EXPR.eyes = Math.max(EXPR.eyes, now() + 900);
      for (var i = 0; i < FX.length; i++) { FX[i]._dartDone = false; }
      applyClasses();
      try { if (window.rkLive && rkLive.play) rkLive.play('play', holdMs || 1900); } catch (e0) {}
      tickTimer(400);
    }, afterMs);
  }
  function doRun(ms) {
    ms = ms || 4600;
    setExpr('run', ms);
    try { if (window.rkLive && rkLive.play) rkLive.play('run', ms); } catch (e) {}
  }

  /* ══ ② 글·말에서 상황을 읽어 표정·모션 자동 전환 ═════════════════════════ */
  var RE = {
    heat: /(폭염|한여름|오픈카|뚜껑\s*열|지붕\s*열|해변|해수욕장|물놀이|선글라스|썬글라스|찜통|무더위|바다\s*보|바다\s*가)/,
    cool: /(춥|추워|한파|영하|성에|서리|눈\s*와|눈이\s*와|폭설|함박눈)/,
    roll: /(땡그르|데굴|구르기|구르|한\s*바퀴\s*돌|뒹굴)/,
    run: /(달려|달리기|질주|뛰어\s*봐|해변\s*달|바다\s*달|출동\s*달려)/,
    blush: /(고마워|고맙|감사|칭찬|잘했|최고(?:야|예요|입니다)?|귀여워|귀엽|예뻐|이뻐|멋져|멋있|대단|천재|훌륭|부끄|쑥스|당황|민망|뻘개|빨개|칭찬해)/,
    frown: /(긴급|위험|경고|사고|화재|전복|추돌|조심|긴장|진지|집중|걱정|답답|왜\s*안|안\s*돼|안돼|안되|누락|빠졌|틀렸|잘못|에러|오류|실패|인상|찡그|짜증|화나|화내|한숨)/,
    dart: /(글쎄|어디\s*보자|어디보자|잠시만|잠깐만|생각|음…|음~|궁금|혹시|알아볼게|확인해\s*볼게|찾아볼게|분석|검색해\s*볼게|\?|？)/,
    wink: /(윙크|눈\s*감아|눈감아|한쪽\s*눈)/,
    dumb: /(헐|대박|진짜야|말도\s*안|어이없|어의없|황당|세상에|설마|미쳤|뭐라고|장난해|헛소리|기가\s*막혀|기가\s*차|어이가)/,
    happy: /(신나|기뻐|기쁨|행복|좋아요|해냈|성공|축하|만세|신난다)/,
    offHeat: /(춥|추워|한파|오픈카\s*닫|지붕\s*닫|뚜껑\s*닫|원래대로|추워졌)/
  };

  /* ══ v691 — 말로 시키는 모션: 바퀴·눈감기·찡그림·크레인·경례·일어서·앉아·물구나무·덤블링·옆으로 굴러·손·발·토끼점프·라이트·깜빡이·브레이크 ══ */
  function rrLive(name, ms) { try { if (window.rkLive && window.rkLive.play) window.rkLive.play(name, ms || 3000); } catch (e) {} }
  function gestNow() { try { return (window.rkLive && rkLive.state) ? (rkLive.state().gest || '') : ''; } catch (e) { return ''; } }
  function strongBusy() { return /^(salute|stand|sit|somersault|sideroll|bunny|hand|foot|handstand|run|flip|sleep|craneup)$/.test(gestNow()); }

  function cmdNow(body) {
    var s = String(body || '').replace(/\s+/g, ' ').trim();
    if (!s) return '';
    /* 라이트 · 깜빡이 · 브레이크 */
    if (/(라이트|전조등|헤드라이트|쌍라이트|불)\s*(을|좀)?\s*(꺼|꺼줘|꺼봐|꺼라|끄|오프)/.test(s)) { setLights(false); return 'lights-off'; }
    if (/(라이트|전조등|헤드라이트|쌍라이트|불)\s*(을|좀)?\s*(켜|켜줘|켜봐|켜라|온)/.test(s)) { setLights(true); return 'lights-on'; }
    if (/(깜빡이|깜박이|비상등)/.test(s)) {
      if (/(꺼|꺼줘|꺼봐|끄|오프)/.test(s)) { setHazard(false); return 'haz-off'; }
      if (/(켜|켜줘|켜봐|점멸|깜빡)/.test(s)) { setHazard(true); return 'haz-on'; }
    }
    if (/(브레이크|뒤돌아|후진|뒤로\s*가)/.test(s)) { brakePulse(3000); rrLive('reverse', 2800); return 'brake'; }
    /* 몸짓 */
    if (/옆으로\s*굴러|옆구르기|데굴데굴/.test(s)) { rrLive('sideroll', 3600); return 'sideroll'; }
    if (/덤블링|공중제비|한\s*바퀴\s*돌아|공중\s*한\s*바퀴/.test(s)) { rrLive('somersault', 2800); setExpr('happy', 2200); return 'somersault'; }
    if (/물구나무/.test(s)) { rrLive('handstand', 3200); return 'handstand'; }
    if (/(토끼|깡총|점프)/.test(s)) { rrLive('bunny', 2800); setExpr('happy', 2600); return 'bunny'; }
    if (/(바퀴|타이어)\s*(를|를요|좀)?\s*(굴|돌)|바퀴\s*굴려|바퀴\s*돌려|굴려\s*봐|굴려\s*줘|다시\s*돌려|달려\s*봐|질주/.test(s)) { doRun(3400); rrLive('run', 3400); return 'run'; }
    if (/눈\s*(을|좀)?\s*(감|가려|닫)|눈감아|눈\s*감아|잘\s*자|쿨쿨/.test(s)) { setExpr('sleep', 3600); rrLive('sleep', 3600); return 'sleep'; }
    if (/찡그|인상\s*써|찌푸|화나|짜증/.test(s)) { setExpr('frown', 3800); rrLive('frown', 3800); return 'frown'; }
    if (/윙크|눈\s*한쪽/.test(s)) { setExpr('wink', 2200); return 'wink'; }
    if (/크레인\s*(을)?\s*(올|들|올려|들어|올려봐|들어봐|올려줘)/.test(s)) { rrLive('craneup', 3800); return 'craneup'; }
    if (/경례|거수경례|충성/.test(s)) { rrLive('salute', 3000); setExpr('happy', 3000); return 'salute'; }
    if (/일어서|일어나\s*봐|일어나줘|기립/.test(s)) { rrLive('stand', 3200); return 'stand'; }
    if (/^(앉아|앉아줘|앉아봐|앉자|편히\s*앉아|앉아\s*줘)/.test(s)) { rrLive('sit', 3200); return 'sit'; }
    if (/^(손|손\s*줘|손\s*줘봐|손\s*내밀.*|악수|악수해.*)$/.test(s)) { rrLive('hand', 3000); return 'hand'; }
    if (/^(발|발\s*줘|발\s*줘봐|발\s*내밀.*|뒷\s*타이어.*)$/.test(s)) { rrLive('foot', 3000); return 'foot'; }
    if (/(오픈카|지붕\s*열|뚜껑\s*열|썬루프)/.test(s)) { heatOn(45000); return 'heat'; }
    if (/(눈\s*(이|좀)?\s*빠|눈이\s*빠|놀라\s*봐|띠용)/.test(s)) { setExpr('pope', 1500); rrLive('alert', 1500); return 'pope'; }
    if (/(입맛|냠냠|맛있겠|군침|혀\s*낼름|맛\s*보)/.test(s)) { setExpr('lick', 2800); return 'lick'; }
    return '';
  }

  /* 대화 내용·감정·상황에 맞춰 자연스럽게 동작을 자동 매칭 (v691) */
  function autoMatch(body, isMe) {
    if (strongBusy()) return;
    var g = gestNow();
    if (/안녕하세요[,\s]*24시\s*레키입니다|안녕하세요.*레키입니다/.test(body)) { rrLive('salute', 2800); setExpr('happy', 3000); return; }
    if (!isMe && /(권한|차단|거부|오류|에러|실패|안\s*되|안\s*돼|불가|관리자)/.test(body)) { setExpr('frown', 3600); setExpr('blush', 3600); rrLive('craneup', 3200); return; }
    if (!isMe && /(출동|접수|완료|처리했|해냈|성공|축하|만세)/.test(body)) { rrLive('salute', 2600); setExpr('happy', 2800); return; }
    if (!isMe && /(설명|안내|요금|견적|절차|방법|알려\s*드|드립니다)/.test(body)) { if (!g || g === 'rest' || g === 'think' || g === 'listen') rrLive('explain', 3600); return; }
    if (/(농담|ㅋㅋ|웃겨|귀여|예뻐|잘생|설렌)/.test(body)) { setExpr('blush', 3600); setExpr('wink', 1800); }
  }

  function onText(raw) {
    var s = String(raw == null ? '' : raw).trim();
    if (!s) return;
    if (/^\s*\[(mic|wait|idle)\b/i.test(s)) return;
    var isMe = /^\s*\[me\]/i.test(s);
    var body = s.replace(/^\s*\[(ai|me|user)\]\s*/i, '').trim();
    if (!body) return;
    body = body.slice(0, 400);
    /* 말로 시킨 몸짓이 도는 중이면 AI 응답 속 단어(?, 데굴 등)가 그 몸짓을 덮지 않게 */
    if (!isMe && strongBusy()) return;
    var cm = isMe ? cmdNow(body) : '';
    if (!cm) {
      if (RE.offHeat.test(body)) heatOff();
      if (RE.heat.test(body)) heatOn(45000);
      if (RE.cool.test(body)) setExpr('cold', 8000);
      if (RE.roll.test(body)) doRoll();
      else if (RE.run.test(body)) doRun(4600);
      if (RE.blush.test(body)) setExpr('blush', 4200);
      if (!RE.dumb.test(body)) {
        if (RE.frown.test(body)) setExpr('frown', 4200);
        if (RE.dart.test(body)) { if (now() > EXPR.eyes) setExpr('eyes', 2800); }
      }
      if (RE.dumb.test(body)) {
        /* 황당 표정이 우선 — 같은 문장의 '안 돼'(인상)·'?'(눈동자)와 겹치지 않게 정리한다 */
        EXPR.frown = 0; EXPR.eyes = 0;
        setExpr('dumb', 4600);
      } else {
        if (RE.wink.test(body)) setExpr('wink', 1800);
        else if (RE.happy.test(body)) setExpr('happy', 2600);
      }
    }
    try { autoMatch(body, isMe); } catch (eAM) {}
  }

  /* ══ ③ 기존 통로에 갈고리 걸기(글·말·표정·토스트) ══════════════════════════ */
  function hook() {
    var sub = window.rkVsSub;
    if (typeof sub === 'function' && !sub.__rkLip677) {
      var w = function (t) { try { onText(t); } catch (e) {} return sub.apply(this, arguments); };
      w.__rkLip677 = 1; window.rkVsSub = w;
    }
    var heard = window.rkVsHeard;
    if (typeof heard === 'function' && !heard.__rkLip677) {
      var w2 = function (t) { try { onText('[me] ' + t); } catch (e) {} return heard.apply(this, arguments); };
      w2.__rkLip677 = 1; window.rkVsHeard = w2;
    }
    var mood = window.rkSetRekkiMood;
    if (typeof mood === 'function' && !mood.__rkLip677) {
      var w3 = function (m, a) {
        var r = mood.apply(this, arguments);
        try {
          var k = String(a || m || '').toLowerCase();
          if (/blush|shy|부끄/.test(k)) setExpr('blush', 3600);
          if (/frown|serious|찡그|인상/.test(k)) setExpr('frown', 3600);
          if (/wink/.test(k)) setExpr('wink', 1800);
          if (/dumb|wtf|sweat|황당/.test(k)) setExpr('dumb', 4200);
          if (/happy|joy|smile|기쁨/.test(k)) setExpr('happy', 2600);
          if (/roll|flip/.test(k) && !/sideroll/.test(k)) doRoll();
          if (/run|beach|달리/.test(k)) doRun();
          if (/open|heat|오픈/.test(k)) heatOn();
          /* v691 — 새 모션 이름은 정확히 그 이름일 때만(handstand 가 hand·stand 로 오인되지 않게) */
          if (/salute|경례|충성/.test(k)) setExpr('happy', 2800);
          if (/sleep|잘\s*자/.test(k)) setExpr('sleep', 3400);
          if (/somersault|bunny|sideroll/.test(k)) setExpr('happy', 2400);
          if (/reverse|브레이크|뒤돌아|후진/.test(k)) brakePulse(2800);
          if (/pop_eyes|pope|눈\s*빠|놀라/.test(k)) setExpr('pope', 1500);
          if (/lick|입맛|맛있|냠냠/.test(k)) setExpr('lick', 2800);
        } catch (e0) {}
        return r;
      };
      w3.__rkLip677 = 1; window.rkSetRekkiMood = w3;
    }
    /* 대화방이 열려 있으면 하단 선제 안내 토스트는 띄우지 않는다(오른쪽 말풍선으로 이미 보인다) */
    var nud = window.rkNudge;
    if (typeof nud === 'function' && !nud.__rkLip677) {
      var w4 = function () {
        try { var v = $('rk-vs'); if (v && !v.hidden) { var n = $('rk-nudge'); if (n) n.classList.remove('on'); return false; } } catch (e) {}
        return nud.apply(this, arguments);
      };
      w4.__rkLip677 = 1; window.rkNudge = w4;
    }
  }
  setInterval(hook, 700);
  hook();

  /* ══ ④ 립싱크 — 발화 중이면 언제나 입이 크게 열리고 닫힌다 ══════════════ */
  var LIP = { anCtx: null, an: null, anEl: null, buf: null, peakAt: 0, last: 0 };

  function roomVisible() {
    var v = $('rk-vs'); if (!v || v.hidden) return false;
    try { var r = v.getBoundingClientRect(); return r.width > 0 && r.height > 0; } catch (e) { return true; }
  }
  function gateVisible() {
    var g = $('rk-gate'); if (!g || g.hidden) return false;
    try { var r = g.getBoundingClientRect(); return r.height > 0; } catch (e) { return false; }
  }
  function synthSpeaking() { try { return !!(window.speechSynthesis && window.speechSynthesis.speaking); } catch (e) { return false; } }
  function ttsPlaying() { try { var a = window._rkTtsAudio; return !!(a && !a.paused && !a.ended && a.currentTime > 0); } catch (e) { return false; } }
  function aiRecent() { try { var at = window._rkAiSpeakAt || 0; return !!(at && now() - at < 1500); } catch (e) { return false; } }
  var ROOM_ST = { st: '', at: 0 };
  function roomSpeaking() {
    if (!roomVisible()) return false;
    var v = $('rk-vs'); var st = v ? (v.getAttribute('data-st') || '') : '';
    if (st !== ROOM_ST.st) { ROOM_ST.st = st; ROOM_ST.at = now(); }
    if (synthSpeaking() || ttsPlaying() || aiRecent()) return true;
    /* 상태가 'answer'로 남아 있어도 실제로 6.5초 넘게 소리가 없으면 다문 입으로 돌아간다 */
    if (st === 'answer' || st === 'speak') return (now() - ROOM_ST.at) < 6500;
    return false;
  }
  function gateSpeaking() {
    if (!gateVisible()) return false;
    if (synthSpeaking() || ttsPlaying()) return true;
    var rk = document.querySelector('#rk-gate .gt-rk');
    return !!(rk && rk.classList.contains('rk-talk'));
  }

  function rmsOf(an) {
    try {
      var n = an.fftSize || 256;
      if (!LIP.buf || LIP.buf.length !== n) LIP.buf = new Uint8Array(n);
      an.getByteTimeDomainData(LIP.buf);
      var sum = 0, d;
      for (var i = 0; i < n; i++) { d = (LIP.buf[i] - 128) / 128; sum += d * d; }
      var rms = Math.sqrt(sum / n);
      var v = Math.max(0, Math.min(1, (rms - 0.008) * 9));
      return Math.pow(v, 0.72);
    } catch (e) { return -1; }
  }
  function ensureRtAnalyser() {
    try {
      var a = window.rkRtAudio;
      if (!a || !a.srcObject) return null;
      if (a.__rkLipAn) return a.__rkLipAn;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!LIP.anCtx) LIP.anCtx = new AC();
      var ac = LIP.anCtx;
      try { if (ac.state === 'suspended') ac.resume(); } catch (e0) {}
      var src = ac.createMediaStreamSource(a.srcObject);
      var an = ac.createAnalyser();
      an.fftSize = 256; an.smoothingTimeConstant = 0.55;
      src.connect(an);        /* 소리 출력에는 연결하지 않는다 — 재생에는 손대지 않는다 */
      a.__rkLipAn = an;
      return an;
    } catch (e) { return null; }
  }
  function audioOpen() {
    try {
      var a = window._rkTtsAudio;
      if (a && !a.paused && !a.ended && a.currentTime > 0) {
        var an = a.__rkAn;
        if (an) { var v = rmsOf(an); if (v >= 0) return v; }
      }
      var rt = window.rkRtAudio;
      if (rt && rt.srcObject && !rt.muted) {
        var an2 = ensureRtAnalyser();
        if (an2) { var v2 = rmsOf(an2); if (v2 >= 0) return v2; }
      }
    } catch (e) {}
    return -1;
  }

  /* 소리 크기를 잴 수 없을 때도 사람이 말하듯 자연스럽게 크게 벌렸다 오므린다 */
  function fakeOpen(t, seed) {
    var a = Math.sin(t * 6.4 + seed) * 0.5 + Math.sin(t * 10.3 + seed * 1.9) * 0.28 + Math.sin(t * 2.8 + seed * 0.6) * 0.14;
    var gate = 0.5 + 0.5 * Math.sin(t * 1.9 + seed * 0.7);
    return Math.max(0.16, Math.min(0.98, 0.62 + a * (0.45 + 0.3 * gate)));
  }

  var SPIN = { on: false };
  function spinCheck() {
    var spin = 0, lift = 0;
    try { var stt = (window.rkLive && rkLive.state) ? rkLive.state() : null; if (stt && stt.body) { spin = Math.abs(stt.body.spin || 0); lift = stt.body.lift || 0; } } catch (e) {}
    var gest = '';
    try { gest = (rkLive && rkLive.state) ? (rkLive.state().gest || '') : ''; } catch (e) {}
    try {
      var hb = document.querySelector('#rk-gate .gt-rk-box'), hv = $('vs-hero');
      if (hb) { hb.classList.toggle('rk-bunny', gest === 'bunny'); hb.classList.toggle('rk-sideroll', gest === 'sideroll'); }
      if (hv) { hv.classList.toggle('rk-bunny', gest === 'bunny'); hv.classList.toggle('rk-sideroll', gest === 'sideroll'); }
    } catch (eHG) {}
    var air = (spin > 4) || (gest === 'flip' || gest === 'handstand' || gest === 'somersault' || gest === 'sideroll' || gest === 'bunny');
    if (air !== SPIN.on) {
      SPIN.on = air;
      for (var i = 0; i < FX.length; i++) {
        var o = FX[i];
        try { o.host.classList.toggle('rk-spin', air); } catch (e0) {}
        if (!air) {
          /* 착지 — 그림자를 원래 크기로 되돌린다 */
          var hold = o.host.parentElement;
          var gs = hold && hold.querySelector(':scope > .rk-ground-shadow');
          if (gs) { gs.style.animation = 'none'; void gs.offsetWidth; gs.style.animation = ''; }
        }
      }
      try {
        var hero = $('vs-hero'); if (hero) hero.classList.toggle('rk-air', air);
        var box = document.querySelector('#rk-gate .gt-rk-box'); if (box) box.classList.toggle('rk-air', air);
      } catch (e1) {}
    }
  }

  function lipLoop() {
    requestAnimationFrame(lipLoop);
    var t = perf() / 1000;
    spinCheck();
    var roomSpk = roomSpeaking();
    var gateSpk = gateSpeaking();
    var lvl = -1;
    if (roomSpk) {
      lvl = audioOpen();
      if (lvl > 0.08) LIP.peakAt = now();
    }
    for (var i = 0; i < FX.length; i++) {
      var o = FX[i];
      if (!o.lip) continue;
      var on = o.room ? roomSpk : gateSpk;
      if (on !== o.lipOn) { o.lipOn = on; try { o.el.classList.toggle('lip-on', on); if (!on) o.lip.style.setProperty('--rko', '0'); } catch (e0) {} }
      if (!on) continue;
      var tgt;
      if (o.room && lvl >= 0 && (lvl > 0.08 || now() - LIP.peakAt < 1800)) {
        tgt = Math.max(0.16, Math.min(0.98, 0.2 + lvl * 0.95));
      } else {
        tgt = fakeOpen(t, o.seed);
      }
      /* 벌릴 때는 빠르게, 오므릴 때는 살짝 느리게 */
      var k = tgt > o.cur ? 0.5 : 0.3;
      o.cur += (tgt - o.cur) * k;
      var sx = 1 + Math.max(0, o.cur - 0.6) * 0.16;
      try { o.lip.style.transform = 'scale(' + sx.toFixed(3) + ',' + o.cur.toFixed(3) + ')'; o.lip.style.setProperty('--rko', o.cur.toFixed(3)); } catch (e1) {}
    }
  }
  requestAnimationFrame(lipLoop);

  /* ══ ⑤ 깜빡임 + 생각 중 눈동자 + 온도·날씨 자동(성에·오픈카) ══════════════ */
  var blinkAt = now() + 2400;
  function tickSlow() {
    try {
      mount(); hook();
      var t = now();
      /* 깜빡임 — 눈동자·표정 레이어가 안 떠 있을 때 잠깐 감는다 */
      if (t > blinkAt) {
        blinkAt = t + 3200 + Math.random() * 1800;
        if (t > EXPR.eyes && t > EXPR.wink && t > EXPR.happy) {
          for (var i = 0; i < FX.length; i++) {
            (function (o) {
              o.blink = true; applyClasses();
              setTimeout(function () { o.blink = false; applyClasses(); }, 140);
            })(FX[i]);
          }
        }
      }
      /* 대화방 '알아듣는 중(think)' 이면 눈동자 굴리기 */
      var v = $('rk-vs');
      if (v && !v.hidden && v.getAttribute('data-st') === 'think' && t > EXPR.eyes && !strongBusy()) {
        setExpr('eyes', 1600);
      }
      /* 온도·날씨 — 30℃ 이상이면 오픈카(폭염), 눈·5℃ 이하이면 성에 */
      var temp = null, wx = '', gest = '';
      try {
        if (window.rkLive && rkLive.state) { var stt = rkLive.state(); temp = stt.temp; wx = stt.wx || ''; gest = stt.gest || ''; }
      } catch (e0) {}
      /* v691 — 몸짓 이름을 오버레이 클래스·표정에 연결(크레인 들기·손 흔들기·발 내밀기·잠·찡그림) */
      try {
        for (var fi = 0; fi < FX.length; fi++) {
          var fcl = FX[fi].el.classList;
          fcl.toggle('craneup', gest === 'craneup');
          fcl.toggle('hand', gest === 'hand');
          fcl.toggle('foot', gest === 'foot');
        }
        if (gest === 'sleep') EXPR.sleep = Math.max(EXPR.sleep, t + 1200);
        if (gest === 'frown') EXPR.frown = Math.max(EXPR.frown, t + 1200);
      } catch (eG) {}
      if (temp === null) {
        var wxe = $('gt-wx') || $('vs-wx-chip-tx');
        if (wxe) { var m = String(wxe.textContent || '').match(/(-?\d{1,2})\s*℃/); if (m) temp = parseInt(m[1], 10); }
      }
      if (temp !== null && isFinite(temp)) { if (temp >= 30) heatOn(8000); }
      /* 겨울·눈·한파(입김 모션) 때만 서늘한 톤·성에 — 보통 날엔 얼굴을 그대로 둔다 */
      var dwx = '';
      try { var vv = $('rk-vs'); dwx = String((vv && !vv.hidden ? vv.getAttribute('data-wx') : '') || document.documentElement.getAttribute('data-rkwx') || ''); } catch (e1) {}
      var isSnow = (wx === 'snow') || /snow|눈/.test(dwx);
      var isCold = isSnow || (temp !== null && temp <= 5) || gest === 'breath';
      if (!WX.lock) { WX.cold = isCold; WX.snow = isSnow; }
      applyClasses();
    } catch (e) {}
  }
  setInterval(tickSlow, 600);

  /* ══ ⑥ 평상시 자율 라이브 루프 — 4~5초마다 손 흔들기·손짓(대문·대화방 공통) ══════
     크레인·바퀴·깜빡임은 CSS 가 계속 살랑살랑 움직이고, 여기서는 팔·몸짓을 번갈아 얹는다. */
  var IDLE_G = [['wave', 2400], ['play', 2800], ['thumbs', 2400], ['explain', 3600], ['wave', 2200], ['play', 2600]];
  var idleIx = 0;
  setInterval(function () {
    try {
      if (document.hidden) return;
      if (!window.rkLive || !rkLive.state) return;
      var st = rkLive.state();
      if (!st) return;
      /* 날씨·긴급·달리기·오픈카·물구나무 같은 우선 동작이 도는 중이면 건드리지 않는다 */
      if (/wipe|scarf|breath|shh|heat_open|run|flip|handstand|alert|shake|thumbs|wave|play|explain|salute|stand|sit|somersault|sideroll|bunny|hand|foot|craneup|sleep|frown|reverse/.test(st.gest || '')) return;
      if (st.st === 'answer' || st.st === 'speak' || st.st === 'think') return;
      if (HEAT.until > now()) return;
      if (synthSpeaking() || ttsPlaying()) return;
      var v = $('rk-vs'); var vsSt = v ? (v.getAttribute('data-st') || '') : '';
      if (vsSt === 'answer' || vsSt === 'speak' || vsSt === 'think') return;
      var pick = IDLE_G[idleIx++ % IDLE_G.length];
      rkLive.play(pick[0], pick[1]);
    } catch (e) {}
  }, 4300);

  /* 메인 화면(대문)의 레키가 심심하지 않게 — 가끔 눈동자를 굴려 둘러본다 */
  setInterval(function () {
    try {
      if (!gateVisible() || gateSpeaking() || now() < EXPR.eyes) return;
      if (Math.random() < 0.35) setExpr('eyes', 2400);
    } catch (e) {}
  }, 9000);

  /* 바깥 손잡이(검증·다른 모듈) */
  window.rkLip677 = {
    expr: setExpr,
    heat: heatOn,
    heatOff: heatOff,
    lights: setLights,
    hazard: setHazard,
    brake: brakePulse,
    cmd: function (s) { return cmdNow(s); },
    sunglass: function (i) { SLI = (i == null ? SLI : i); applyClasses(); return SLV[SLI < 0 ? 0 : (SLI % SLV.length)]; },
    roll: doRoll,
    dizzy: function (ms) { DIZZY = now() + (ms || 1900); applyClasses(); tickTimer(400); },
    run: doRun,
    text: function (s) { onText('[ai] ' + s); },
    wx: function (cold, snow, lock) { WX.cold = !!cold; WX.snow = !!snow; WX.lock = !!lock; applyClasses(); },
    state: function () {
      var out = { wx: { cold: WX.cold, snow: WX.snow }, ext: { blush: EXPR.blush > now(), frown: EXPR.frown > now(), wink: EXPR.wink > now(), happy: EXPR.happy > now(), eyes: EXPR.eyes > now(), cold: EXPR.cold > now(), run: EXPR.run > now(), dumb: EXPR.dumb > now(), dizzy: DIZZY > now(), heat: HEAT.until > now(), sleep: EXPR.sleep > now(), lights: LG.on, haz: LG.haz, brake: LG.brakeUntil > now(), sunglass: SLV[SLI < 0 ? 0 : (SLI % SLV.length)] }, fx: [] };
      for (var i = 0; i < FX.length; i++) out.fx.push({ room: FX[i].room, cls: FX[i].el.className, lipOn: FX[i].lipOn, cur: FX[i].cur });
      return out;
    }
  };
})();
