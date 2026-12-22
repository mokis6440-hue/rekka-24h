/* v816c — 23차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋/푸시 안 함 · worker.js 무수정)
   · ①~⑤ 구현 본체는 talk-mode.js (4갈래 가입 탭 색 · 내 차 정보 1줄 · 긴급출동 경광등 단일 · 공지 TV 썸네일 · 카메라 안내 가이드)
     와 rk-v816c.css 에 있다.
   · 이 파일은 버전 표식과 «공지사항 TV» 사이드 카드 썸네일 상태(캡처·검증용)만 남긴다.
*/
(function () {
  'use strict';
  try {
    window.__rk816c = {
      version: '816c',
      at: Date.now(),
      features: ['tab-colors', 'title-nowrap', 'dispatch-siren-only', 'notice-tv-side-thumb', 'cam-guide', 'photo-persist', 'bizno-format', 'addr-email-optional']
    };
  } catch (e0) {}
  function markHome() {
    try {
      var root = document.getElementById('talkRoot');
      if (root) root.setAttribute('data-rk816c', '1');
    } catch (e1) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', markHome);
  else markHome();
})();
