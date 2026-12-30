/*! rk-v901-mascot.js — v901 공식 마스코트 통합 패스 (58 · 59 · 60 · 63 · 64)
   ──────────────────────────────────────────────────────────────────────────────
   58) 홈 «공지사항 TV»(#reelVideo) — v890(124번) 정지 스틸에서 살아 움직이는
       공식 마스코트 모션으로 복귀: 04_cheer_beacon.mp4(4.0s) ↔ 08_towing_red_car.mp4(9.9s)
       · <video autoplay muted loop playsinline> 대신 «ended → 다음 편» 루프(무음 영상)
       · 포스터 = assets/rekki-mascot/tv_poster.webp (첫 프레임 · iOS 폴백)
       · 재생/정지·비율(syncReelAspect)은 기존 talk-mode 로직 그대로 사용
   63) 출동접수 「어떤 증상인가요?」 9칸(#rk67SymGrid) + 렉카연대 접수 증상 칩(#dvSymChips)
       → 5대 서비스(고장·정비 / 배터리 / 타이어 펑크 / 연료·급유 / 견인)를
         흰 배경 공식 마스코트 320×320 WebP(assets/rekki-mascot/svc_*.webp)로 교체
       · 이모지/SVG 아이콘 대신 공식 레키 이미지 · 나머지 4칸(사고·잠김·구난·기타)은 기존 유지
   64) 프로필 아바타 레일(#rk101PfIcons)은 rk-v896-vault101.js 가 3D 50종 + 레키 31종을 직접 그림
   59·60) 홈 «말로 다 한다» 배지·음성 화면 후광 정리는 rk-v901-mascot.css 담당
   검증 API: window.__rk901 = { ver, tv(), svc(), weather(), nextTv() }
   ────────────────────────────────────────────────────────────────────────────── */
(function () {
  'use strict';
  if (window.__rk901 && window.__rk901.ver === '901') return;
  var VER = '901';
  var BASE = 'assets/rekki-mascot/';

  /* ── 58. 공지사항 TV 재생 목록 ─────────────────────────────────────────── */
  var TV = {
    clips: [BASE + '04_cheer_beacon.mp4?v=901', BASE + '08_towing_red_car.mp4?v=901'],
    poster: BASE + 'tv_poster.webp?v=901',
    ix: 0, v: null, switches: 0, ends: 0, last: null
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
        v.setAttribute('aria-label', '공지사항 TV — 공식 마스코트 레키 영상');
        v.setAttribute('data-rk901-clip', String(TV.ix));
        v.src = want;
        TV.switches++;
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
    state: function () {
      var v = tvEl();
      var root = document.querySelector('.tr-root');
      return {
        ix: TV.ix, src: TV.clips[TV.ix], switches: TV.switches, ends: TV.ends, last: TV.last,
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

  /* ── 63. 5대 서비스 메뉴 — 흰 배경 공식 마스코트 ─────────────────────── */
  var SVC = {
    '정비': BASE + 'svc_repair.webp?v=901',     /* 고장·정비 */
    '방전': BASE + 'svc_battery.webp?v=901',    /* 배터리 */
    '빵구': BASE + 'svc_tire.webp?v=901',       /* 타이어 펑크 */
    '비상급유': BASE + 'svc_fuel.webp?v=901',   /* 연료·급유 */
    '견인': BASE + 'svc_tow.webp?v=901'         /* 견인 */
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
