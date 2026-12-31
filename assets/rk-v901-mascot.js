/*! rk-v901-mascot.js — v904 v3 활동모션 10종 적용 (75번 · 58 · 63) + v901 통합 패스 (59 · 60 · 64)
   ──────────────────────────────────────────────────────────────────────────────
   v904(75번) — shots/rekki_mascot_motions_v3/ 활동모션 10종 적용:
   58) 홈 «공지사항 TV»(#reelVideo) — 기존 2편(04_cheer_beacon ↔ 08_towing_red_car) 뒤에
       v3 대표 4편(tire_puncture · engine_repair · mud_rescue · rockstar) + 76번 최종 확정
       로봇→트럭 변신( rekki_transform )을 이어 붙여 **총 8편 무한 루프** + 영상 탭 1회 = 다음 클립 스킵!
       · <video autoplay muted loop playsinline> 대신 «ended → 다음 편» 루프(무음 영상)
       · 포스터 = assets/rekki-mascot/tv_poster.webp (첫 프레임 · iOS 폴백)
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

  /* ── 58. 공지사항 TV 재생 목록 — v905: v901 2편 + v3 4편 + 76번 변신 1편 + 80b 물구나무 1편 = 총 8편 무한 루프 ── */
  var TV = {
    clips: [
      BASE + '04_cheer_beacon.mp4?v=905',       /* 0 · v901 응원 경광등 */
      BASE + '08_towing_red_car.mp4?v=905',      /* 1 · v901 빨간 차 견인 */
      BASE + 'tire_puncture.mp4?v=905',          /* 2 · v3 타이어 펑크 긴급 수리 */
      BASE + 'engine_repair.mp4?v=905',          /* 3 · v3 엔진 정비 */
      BASE + 'mud_rescue.mp4?v=905',             /* 4 · v3 진흙탕 구난 */
      BASE + 'rockstar.mp4?v=905',               /* 5 · v3 락스타 */
      BASE + 'rekki_transform.mp4?v=905'         /* 6 · 76번 최종 확정 로봇→트럭 변신(6초) */,
      BASE + '02_handstand_v_polished.mp4?v=905' /* 7 · 80b번 한손 물구나무+손가락 V 2차 완성본(8초) — 8편 순환 */
    ],
    poster: BASE + 'tv_poster.webp?v=901',
    ix: 0, v: null, switches: 0, ends: 0, taps: 0, last: null
  };
  function tvEl() { try { return document.getElementById('reelVideo'); } catch (e) { return null; } }
  function tvMark(why) {
    TV.last = { why: why, ix: TV.ix, src: TV.clips[TV.ix], at: Date.now() };
  }
  function tvApply(force) {
    var v = tvEl(); if (!v) return false;
    /* rk-v890-123.js 가 스틸 고정용으로 남긴 무동작 스텁 복원 */
    if (v.__rk890Stub) {
      try { delete v.__rk890Stub; v.play = HTMLMediaElement.prototype.play; v.pause = HTMLMediaElement.prototype.pause; } catch (eSt) {}
    }
    if (TV.v !== v) {
      TV.v = v;
      if (v.getAttribute('data-rk901') !== '1') TV.ix = 0;
    }
    var want = TV.clips[TV.ix];
    var cur = v.getAttribute('src') || '';
    if (force || cur !== want) {
      try {
        v.setAttribute('data-rk901', '1');
        v.setAttribute('poster', TV.poster);
        v.setAttribute('preload', 'none');
        v.loop = false;
        v.setAttribute('aria-label', '공지사항 TV — 공식 마스코트 레키 영상 (' + (TV.ix + 1) + '/' + TV.clips.length + ') · 탭하면 다음 편');
        v.setAttribute('data-rk901-clip', String(TV.ix));
        v.src = want;
        TV.switches++;
        v.setAttribute('data-rk904-skip', '1');
        tvMark('apply');
      } catch (e0) { return false; }
    }
    return true;
  }
  function tvNext(playNow) {
    var v = tvEl(); if (!v) return '';
    TV.ix = (TV.ix + 1) % TV.clips.length;
    tvApply(true);
    if (playNow !== false) {
      try {
        var p = v.play();
        if (p && p.catch) p.catch(function () {});
      } catch (e1) {}
    }
    tvMark('next');
    return TV.clips[TV.ix];
  }
  /* talk-mode.js 의 reelVideo 'ended' 핸들러가 이 훅을 먼저 부른다 →
     true 를 돌려주면 «닫기(closeReelAd)» 대신 다음 편으로 넘긴다 */
  /* v904 — 공지사항 TV 영상 탭 1회 = 다음 클립 스킵 (공지 유리자막·소리 버튼 탭은 제외) */
  function tvTapSkip(e) {
    try {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest('#tvCastGlass') || t.closest('#reelSoundOn') || t.closest('#rk860ZoomCtl')) return;
      var wrap = t.closest('#reelWrap');
      if (!wrap) return;
      e.preventDefault(); e.stopPropagation();
      TV.taps++;
      tvNext(true);
      tvMark('tap-skip');
    } catch (e0) {}
  }
  window.__rk901Tv = {
    ended: function () {
      TV.ends++;
      var root = document.querySelector('.tr-root');
      var view = root ? (root.getAttribute('data-view') || '') : '';
      if (view !== 'reel') { tvNext(false); return true; }   /* 화면 밖이면 소스만 다음 편 준비 */
      tvNext(true);
      return true;
    },
    next: function () { return tvNext(true); },
    clips: function () { return TV.clips.slice(); },
    state: function () {
      var v = tvEl();
      var root = document.querySelector('.tr-root');
      return {
        ix: TV.ix, total: TV.clips.length, src: TV.clips[TV.ix], switches: TV.switches, ends: TV.ends, taps: TV.taps, last: TV.last,
        has: !!v, attr: v ? (v.getAttribute('data-rk901') || '') : '',
        cur: v ? String(v.currentSrc || v.src || '').split('/').pop().split('?')[0] : '',
        ready: v ? v.readyState : -1, paused: v ? v.paused : null,
        t: v ? Math.round((v.currentTime || 0) * 100) / 100 : 0,
        dur: v ? (isFinite(v.duration) ? Math.round(v.duration * 100) / 100 : 0) : 0,
        w: v ? v.videoWidth : 0, h: v ? v.videoHeight : 0,
        err: v && v.error ? v.error.code : 0,
        poster: v ? (v.getAttribute('poster') || '') : '',
        ratio: root ? (root.getAttribute('data-reel-ratio') || '') : ''
      };
    }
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
    tvApply(false);
    svcApply();
    try {
      var rw = document.getElementById('reelWrap');
      if (rw && !rw.__rk904tap) { rw.__rk904tap = 1; rw.addEventListener('click', tvTapSkip, true); }
    } catch (eT) {}
    try { setInterval(function () { var rw2 = document.getElementById('reelWrap'); if (rw2 && !rw2.__rk904tap) { rw2.__rk904tap = 1; rw2.addEventListener('click', tvTapSkip, true); } }, 700); } catch (eT2) {}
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
    tv: window.__rk901Tv.state,
    nextTv: function () { return tvNext(true); },
    tvClips: function () { return TV.clips.slice(); },
    tvTapSkip: tvTapSkip,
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
