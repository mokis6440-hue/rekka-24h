/* ══════════════════════════════════════════════════════════════════════════
   v787 — CCTV 화면 실기기 캡처(2026-12-18 05:27) 수정
   ① 지도 위 «탐색 반경 15km» 이름표가 «내 위치 탐색 반경 15km · 카메라 20곳» 과 겹침
      → 이름표(.cctv-ringlab)는 숨기고 안내 줄 하나만 남긴다
   ② 위 1번 창만 검은 화면 + «다시 연결 중…» + 회색 캐스트 아이콘 (아래 4분할은 정상)
      → 메인 창 영상에 ①포스터(썸네일) ②자동 재생 재시도 ③여러 번 실패하면 썸네일로 대체
   ══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (window.__rkCctvFix787) return;
  window.__rkCctvFix787 = 1;

  function $(id) { try { return document.getElementById(id); } catch (e) { return null; } }
  function toast(t) { try { if (window.setToast) window.setToast(t); } catch (e) {} }

  /* ① 중복 이름표 제거 — 안내 줄(내 위치 탐색 반경 … 카메라 N곳) 하나만 남긴다 */
  function addCss() {
    if ($('rk-cctv787-css')) return;
    var st = document.createElement('style');
    st.id = 'rk-cctv787-css';
    st.textContent = '.cctv-ringlab{display:none!important;}\n'
      /* v813 — 폴백 안내문: 하단 버튼 줄과 겹치던 바닥 자리 → 무대 «가운데 상단» + 실제 [다시 찾기] 버튼 */
      + '.cctv-pane1-fallback{position:absolute;inset:0;display:block;background:rgba(4,16,31,.62);color:#e2f3ff;font-size:11px;font-weight:800;text-align:center;line-height:1.35;z-index:3;overflow:hidden;}\n'
      + '.cctv-pane1-fallback img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:.26;}\n'
      + '.cctv-pane1-fallback .rk813-fb-box{position:absolute;left:8px;right:8px;top:30px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 9px;border-radius:11px;background:rgba(3,12,26,.9);border:1px solid rgba(148,214,255,.55);box-shadow:0 4px 12px rgba(0,0,0,.35);pointer-events:auto;}\n'
      + '.cctv-pane1-fallback .rk813-fb-box p{margin:0;font-size:10px;font-weight:800;line-height:1.35;color:#e2f3ff;}\n'
      + '.cctv-pane1-fallback .rk813-fb-again{height:24px;min-height:24px;padding:0 13px;border-radius:999px;border:1px solid rgba(125,211,252,.95);background:linear-gradient(135deg,#38bdf8,#0284c7);color:#fff;font-family:inherit;font-size:10.5px;font-weight:900;letter-spacing:-.2px;cursor:pointer;display:inline-flex;align-items:center;gap:3px;}\n'
      + '.cctv-pane1-fallback .rk813-fb-again:active{transform:scale(.96);}\n'
      + '#cctv-stage:has(.cctv-pane1-fallback) > .cctv-tools,#cctv-stage:has(.cctv-pane1-fallback) > #cctv-zoomin,#cctv-stage:has(.cctv-pane1-fallback) > .cctv-rotbtn,#cctv-stage:has(.cctv-pane1-fallback) > .cctv-nav{opacity:0!important;pointer-events:none!important;}';
    (document.head || document.documentElement).appendChild(st);
  }

  /* ② 메인 창 영상 — 포스터·재생 재시도·썸네일 대체 */
  var tries = {}, watch = null;
  function mainVideo() {
    var p = $('cctv-pane1');
    if (!p) return null;
    return p.querySelector('video') || p.querySelector('.cctv-v');
  }
  function thumbOf(pane) {
    if (!pane) return '';
    /* v800u — 레키 마스코트 그림은 «썸네일»이 아니다. 다시 연결 중일 때
       메인 모니터에 레키가 크게 비치던 것 → 진짜 CCTV 썸네일(rkc-thumb)만 쓴다 */
    function ok(im) {
      if (!im || !im.src) return false;
      return !/rekki|mascot|logo/i.test(String(im.getAttribute('src') || im.src || ''));
    }
    var img = pane.querySelector('img.rkc-thumb') || pane.querySelector('img');
    if (ok(img)) return img.src;
    var top = $('cctv-mv') || pane;
    var im2 = top.querySelector && top.querySelector('img.rkc-thumb');
    if (ok(im2)) return im2.src;
    return '';
  }
  function fallbackToThumb(pane, msg) {
    if (!pane || pane.querySelector('.cctv-pane1-fallback')) return;
    var t = thumbOf(pane);
    var d = document.createElement('div');
    d.className = 'cctv-pane1-fallback';
    d.innerHTML = (t ? ('<img src="' + t + '" alt="">') : '')
      + '<div class="rk813-fb-box"><p>' + (msg || '실시간 영상이 지금은 어렵습니다') + '</p>'
      + '<button type="button" class="rk813-fb-again" aria-label="실시간 영상 다시 찾기 — 주변 CCTV를 다시 요청합니다" onclick="try{if(typeof rkCctvAgain===\'function\')rkCctvAgain();}catch(e){}return false;">↻ 다시 찾기</button></div>';
    /* v812 — 폴백은 «1번 창 영상 무대(#cctv-stage) 안»에만 붙인다.
       예전엔 2-1 의 #cctv-pane1 바로 밑에 붙어, 2-2 설명서로 arrange() 가 옮겨 가
       설명서 화면을 까맣게 덮었다(실폰 09:48 캡처 버그). */
    var host = $('cctv-stage') || null;
    if (host && pane.contains(host)) host.appendChild(d); else pane.appendChild(d);
  }
  function clearFallback() {
    try {
      var fb = document.querySelector('.cctv-pane1-fallback');
      if (fb && fb.parentNode) fb.parentNode.removeChild(fb);
      if (window.rkCctvState) rkCctvState('');
    } catch (e) {}
  }
  function heal() {
    addCss();
    var sh = $('cctv-sheet');
    if (!sh || sh.hidden) { tries = {}; return; }
    var p = $('cctv-pane1');
    var v = mainVideo();
    if (!p || !v) return;
    /* v818b — 4+1 방 칸과 같은 CCTV 를 «공유(미러)» 중이거나 그 칸을 기다리는 중이면
       메인의 자체 <video> 는 멈춰 있는 게 정상 → 폴백 카드를 만들지 않고, 이미 있으면 치운다 */
    if (window.__rkRoomMirror && (window.__rkRoomMirror.on || window.__rkRoomMirror.waiting)) {
      tries = {};
      if (p.querySelector('.cctv-pane1-fallback')) clearFallback();
      return;
    }
    /* 포스터가 없으면 채널 썸네일을 깔아 «검은 화면» 대신 장면이 보이게
       v800u — 레키 그림이 포스터로 박혀 있으면 지운다(다크 모니터 바탕 + 안내문만) */
    try {
      var curP = v.getAttribute('poster') || '';
      if (curP && /rekki|mascot|logo/i.test(curP)) v.removeAttribute('poster');
    } catch (eP) {}
    if (!v.getAttribute('poster')) {
      var t = thumbOf(p);
      if (t) { try { v.setAttribute('poster', t); } catch (e0) {} }
    }
    try { v.muted = true; v.playsInline = true; } catch (e1) {}
    /* v815f — 정지영상(img) 소스(#cctv-still 표시 중)는 이미지 로드로 정상 판정(폴백 카드/재연결 문구 금지) */
    var si787 = document.getElementById('cctv-still');
    if (v && v.style && v.style.display === 'none' && si787 && si787.style.display !== 'none' && si787.getAttribute('src')) {
      if (si787.complete && si787.naturalWidth > 0) { tries = {}; if (p.querySelector('.cctv-pane1-fallback') || ($('cctv-state') && !$('cctv-state').hidden)) clearFallback(); }
      return;
    }
    var key = String(v.currentSrc || v.src || '') + '|' + (v.readyState || 0);
    var st = v.readyState || 0;
    /* v812 — 영상이 정상(readyState≥2)으로 돌아오면 즉시 폴백·에러 문구 해제 */
    if (st >= 2) { tries = {}; if (p.querySelector('.cctv-pane1-fallback') || ($('cctv-state') && !$('cctv-state').hidden)) clearFallback(); return; }
    tries[key] = (tries[key] || 0) + 1;
    if (tries[key] === 2) {
      /* 한 번은 조용히 다시 붙여 본다 */
      try { v.load(); } catch (e2) {}
      try { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } catch (e3) {}
    } else if (tries[key] >= 4) {
      fallbackToThumb(p, '');
      try { if (window.rkCctvState) rkCctvState('1번 창 영상이 응답하지 않아 대표 화면으로 보여 드립니다 — [다시 찾기]를 눌러 주세요.'); } catch (e4) {}
    }
  }
  function start() {
    addCss();
    if (watch) return;
    watch = setInterval(heal, 1800);
    try { document.addEventListener('visibilitychange', function () { tries = {}; }); } catch (e) {}
  }
  try { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start(); } catch (e) { setTimeout(start, 1200); }
  window.rkCctv787Heal = heal;
})();
