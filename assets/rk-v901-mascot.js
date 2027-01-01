/*! rk-v901-mascot.js — v904 v3 활동모션 10종 적용 (75번 · 58 · 63) + v901 통합 패스 (59 · 60 · 64)
   ──────────────────────────────────────────────────────────────────────────────
   v904(75번) — shots/rekki_mascot_motions_v3/ 활동모션 10종 적용:
   58) 홈 «공지사항 TV»(#reelVideo) — v930(256번): 사장님 지정 «레키-사계절-전천후-60초-무자막-web.mp4»
       한 편만 loop 재생(단일 소스 고정). 8편 clips 순환·탭 스킵 제거.
       · 포스터 = assets/rekki-mascot/tv_poster.webp
   63) 출동접수 「어떤 증상인가요?」 9칸(#rk67SymGrid) + 렉카연대 접수 증상 칩(#dvSymChips)
       → v3 정지컷 320×320 WebP: 고장·정비 engine_repair · 타이어 펑크 tire_puncture ·
         연료·급유 fuel_delivery · 전복·구난 mud_rescue (배터리·견인은 v2 svc_battery/svc_tow 유지)
       · 나머지 3칸(사고 accident_scene · 잠금·키 lock_key · 기타 etc_toolbox)도 공식 정지컷으로 채워 **9/9 풀하우스**
       · 이모지/SVG 아이콘 대신 공식 레키 이미지
   64) 프로필 아바타 레일(#rk101PfIcons)은 rk-v896-vault101.js 가 3D 50종 + 레키 31종을 직접 그림
   59·60) 홈 «말로 다 한다» 배지·음성 화면 후광 정리는 rk-v901-mascot.css 담당
   검증 API: window.__rk901 = { ver, tv(), svc(), weather(), nextTv(), nextOnTap }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk901 && window.__rk901.ver === '904') return;
  var VER = '904';
  var BASE = 'assets/rekki-mascot/';

  /* ── 58. 공지사항 TV — v930(256번): 사장님 지정 단일 영상 고정 ───────────
     «downloads/레키-사계절-전천후-60초-무자막-web.mp4» 한 편만 재생한다.
     · v901~v929 의 8편 clips 순환(tvApply·tvNext·tvTapSkip·ended 훅)은 전부 제거 —
       rk-v890(포스터 덮음)·rk-v889(홈 카드 소스)·talk-mode(ended 훅)의 덮어쓰기도 함께 걷어냈다.
     · 여기서는 «혹시 다른 소스로 바뀌면 지정 영상으로 되돌리는» 안전망만 남긴다. */
  var TV = {
    clip: BASE + 'rekki-season-60s-web.mp4?v=930',
    poster: BASE + 'tv_poster.webp?v=930',
    v: null, fixes: 0, last: null
  };
  function tvEl() { try { return document.getElementById('reelVideo'); } catch (e) { return null; } }
  function tvArm() {
    var v = tvEl(); if (!v) return false;
    if (TV.v !== v) TV.v = v;
    var cur = v.getAttribute('src') || '';
    if (cur !== TV.clip) {
      try { v.setAttribute('src', TV.clip); TV.fixes++; TV.last = { src: TV.clip, at: Date.now() }; } catch (e1) {}
    }
    if (v.getAttribute('poster') !== TV.poster) { try { v.setAttribute('poster', TV.poster); } catch (e2) {} }
    if (v.getAttribute('data-rk930-tv') !== '1') {
      try {
        v.setAttribute('data-rk930-tv', '1');
        v.loop = true;
        v.setAttribute('aria-label', '공지사항 TV — 레키 사계절 전천후 60초 영상');
      } catch (e3) {}
    }
    return true;
  }
  window.__rk930Tv = {
    src: function () { return TV.clip; },
    isPinned: function () { var v = tvEl(); return !!(v && (v.getAttribute('src') || '') === TV.clip); },
    state: function () {
      var v = tvEl();
      return {
        pinned: !!(v && (v.getAttribute('src') || '') === TV.clip),
        src: TV.clip, fixes: TV.fixes, last: TV.last,
        has: !!v, attr: v ? (v.getAttribute('data-rk930-tv') || '') : '',
        cur: v ? String(v.currentSrc || v.src || '').split('/').pop().split('?')[0] : '',
        ready: v ? v.readyState : -1, paused: v ? v.paused : null,
        t: v ? Math.round((v.currentTime || 0) * 100) / 100 : 0,
        dur: v ? (isFinite(v.duration) ? Math.round(v.duration * 100) / 100 : 0) : 0,
        w: v ? v.videoWidth : 0, h: v ? v.videoHeight : 0,
        loop: v ? !!v.loop : false, poster: v ? (v.getAttribute('poster') || '') : ''
      };
    }
  };
  /* 예전 이름 호환(다른 스크립트가 참조해도 소스를 바꿀 수 없게 고정) */
  window.__rk901Tv = {
    ended: function () { return true; },          /* 끝나도 닫지 않음 — loop 로 같은 영상 반복 */
    next: function () { return TV.clip; },
    clips: function () { return [TV.clip]; },
    state: window.__rk930Tv.state
  };

  /* ── 63. 5대 서비스 메뉴 — v904: v3 활동모션 정지컷 + v2 유지 2종 ──────── */
  var SVC = {
    '정비': BASE + 'rekki_wrench_hero.webp?v=914',   /* 고장·정비 — v914 (#237775 «배경없는거로»): 사진 배경 있던 engine_repair → 배경 없는(투명) 레키 렌치 히어로 */
    '방전': BASE + 'svc_battery.webp?v=901',        /* 배터리 — v2 유지 */
    '빵구': BASE + 'tire_puncture.webp?v=904',      /* 타이어 펑크 — v3 타이어 펑크 */
    '비상급유': BASE + 'fuel_delivery.webp?v=904',  /* 연료·급유 — v3 비상 급유 */
    '구난': BASE + 'rekki_crane_lift.webp?v=914',    /* 전복·구난 — v914 (#237775 «배경없는거로»): 초록 산·도로 배경 mud_rescue → 배경 없는(투명) 레키 크레인 인양 */
    '견인': BASE + 'svc_tow.webp?v=901',            /* 견인 — v2 유지 */
    '사고': BASE + 'accident_scene.webp?v=904',     /* 사고 — 사고 현장 안전삼각대·손짓 레키 */
    '잠금해제': BASE + 'lock_key.webp?v=904',       /* 잠금·키 — 문 열어 주는 레키 */
    '기타': BASE + 'etc_toolbox.webp?v=904'         /* 기타 — 공구함 든 레키 */
  };
  var SV = { sym67: 0, dv: 0, ticks: 0, last: null };
  function svcApply() {
    SV.ticks++;
    try {
      /* ① 출동접수 3단계 — 2/3 «어떤 증상인가요?» 9칸 */
      var g = document.getElementById('rk67SymGrid');
      if (g) {
        var btns = g.querySelectorAll('button[data-rk67sym]');
        for (var i = 0; i < btns.length; i++) {
          var b = btns[i];
          var code = b.getAttribute('data-rk67sym');
          var src = SVC[code]; if (!src) continue;
          var ico = b.querySelector('i'); if (!ico) continue;
          if (ico.getAttribute('data-rk901') === '1' && ico.querySelector('img.rk901-symimg')) continue;
          ico.setAttribute('data-rk901', '1');
          ico.setAttribute('data-rk8681', '1');   /* rk-v8681-hotfix 의 SVG 덮어쓰기 차단 */
          ico.classList.add('rk901-symic');
          ico.innerHTML = '<img class="rk901-symimg" src="' + src + '" alt="" draggable="false" decoding="async">';
          b.setAttribute('data-rk901', '1');
          SV.sym67++;
          SV.last = { where: 'rk67', code: code, at: Date.now() };
        }
      }
      /* ② 렉카연대 접수 시트 — 출동 증상 칩 */
      var d = document.getElementById('dvSymChips');
      if (d) {
        var chips = d.querySelectorAll('.dv-chip[data-sym]');
        for (var j = 0; j < chips.length; j++) {
          var c = chips[j];
          var ccode = c.getAttribute('data-sym');
          var csrc = SVC[ccode]; if (!csrc) continue;
          if (c.getAttribute('data-rk901') === '1' && c.querySelector('img.rk901-symimg')) continue;
          c.setAttribute('data-rk901', '1');
          c.classList.add('rk901-svcchip');
          var im = document.createElement('img');
          im.className = 'rk901-symimg'; im.src = csrc; im.alt = '';
          im.setAttribute('draggable', 'false'); im.setAttribute('decoding', 'async');
          c.insertBefore(im, c.firstChild);
          SV.dv++;
          SV.last = { where: 'dv', code: ccode, at: Date.now() };
        }
      }
    } catch (e0) {}
  }

  /* ── 날씨(비/눈) 감지 — rk-v846 이 html[data-rk846-wx] 로 알려준다 ───── */
  function weather() {
    var fx = '';
    try { fx = (document.documentElement.getAttribute('data-rk846-wx') || '').trim(); } catch (e0) {}
    if (!fx) { try { var w = document.getElementById('talkWx'); if (w) fx = (w.getAttribute('data-fx') || '').trim(); } catch (e1) {} }
    if (!fx) { try { var st = window.__rk846 && window.__rk846.state ? window.__rk846.state() : null; fx = (st && st.say && st.say.fx) || ''; } catch (e2) {} }
    if (!fx) { try { fx = (window.__talkBgFx && window.__talkBgFx.fx) || ''; } catch (e3) {} }
    return (fx === 'rain' || fx === 'snow') ? fx : '';
  }

  function init() {
    tvArm();
    svcApply();
    /* v930(256번) — 공지 TV 는 지정 영상 1편 고정: 탭 스킵·다음 편 넘김 리스너 없음 */
    try { setInterval(tvArm, 1200); } catch (eT2) {}
    try { setInterval(svcApply, 450); } catch (e0) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
  try { setTimeout(init, 400); } catch (e1) {}

  window.__rk901 = {
    ver: VER,
    BASE: BASE,
    SVC: SVC,
    weather: weather,
    tv: window.__rk930Tv.state,
    nextTv: function () { return TV.clip; },
    tvClips: function () { return [TV.clip]; },
    tvTapSkip: function () {},
    svc: function () {
      var g = document.getElementById('rk67SymGrid');
      var d = document.getElementById('dvSymChips');
      return {
        sym67: g ? g.querySelectorAll('i.rk901-symic img.rk901-symimg').length : 0,
        sym67Total: g ? g.querySelectorAll('button[data-rk67sym]').length : 0,
        sym67Codes: g ? Array.prototype.map.call(g.querySelectorAll('button[data-rk901="1"]'), function (b) { return b.getAttribute('data-rk67sym'); }) : [],
        dv: d ? d.querySelectorAll('.dv-chip .rk901-symimg').length : 0,
        dvTotal: d ? d.querySelectorAll('.dv-chip').length : 0,
        built: SV.sym67, dvBuilt: SV.dv, ticks: SV.ticks, last: SV.last
      };
    }
  };
})();
