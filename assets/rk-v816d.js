/* v816d — 24차 미리보기 보조 (로컬 전용 · 배포 보류 · 커밋/푸시 안 함 · worker.js 무수정)
   · 구현 본체:
       ① 레키 노래방 상단 바 밀착·영상 16:9 꽉 채움·하단 문장 잘림 0 → rk-v816d.css
       ② 에코 기본 «원음 8 : 에코 2 (20%)» · 모니터링 안내 칩 · 마이크 음량 기본 80% → assets/rk-karaoke-v730.js
       ③ 4갈래 가입 AI OCR 우선(rkCamOcrAsk) → Tesseract 폴백 · 차주·기사/물류·법인 훅 → assets/talk-mode.js
          · assets/rk-field-v793.js(CAR_Q) · assets/rk-docscan-v655.js(fillInto 4탭 분배)
   · 이 파일은 버전 표식과 검증용 스냅샷만 남긴다.
*/
(function () {
  'use strict';
  try {
    window.__rk816d = {
      version: '816d',
      at: Date.now(),
      features: ['karaoke-head-tight', 'karaoke-video-fill-16x9', 'karaoke-bottom-safe', 'echo-8-2', 'mic-vol-80', 'monitoring-hint', 'ai-ocr-first-fallback', 'signup-4tab-fill']
    };
  } catch (e0) {}
  function mark() {
    try {
      var root = document.getElementById('talkRoot');
      if (root) root.setAttribute('data-rk816d', '1');
    } catch (e1) {}
    try { window.__rkVersion = window.__rkVersion || '816d'; } catch (e2) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mark);
  else mark();
})();
