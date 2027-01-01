/* m85240 — index.html L85240 에서 분리 (v621) */
var RK_VS_FACE = {
  greet:  { w: 480, h: 373, eye: [[167, 121.5, 36, 37], [215.5, 107.5, 39, 41]], mouth: null },
  listen: { w: 478, h: 446, eye: [[182, 111.5, 60, 62], [252.5, 101.5, 59, 63]], mouth: null },
  /* v583(#79831) — 말할 때(talk)는 앞바퀴를 얼굴 앞으로 올린 그림 대신 greet 포즈를 쓴다.
     앞바퀴가 바닥에 있고 오른손만 옆으로 펼친 자세라 입과 절대 겹치지 않는다.
     눈 좌표는 greet 원본(480×373)에서 잰 값.
     v584(#80436) — 그림은 입을 지운 rekki-mascot/rekki_hair_official.webp 를 쓴다(뒷그림 입 비침 0).
     v585(#80625) — 검은 그릴을 지운 자리(150,236 · 98×64)에 진짜 웃는 입 스프라이트를 앉힌다.
     그림이 이미 원근을 맞춰 그려져 있어 돌리지 않는다(rotate 0°). */
  talk:   { w: 480, h: 373, eye: [[167, 121.5, 36, 37], [215.5, 107.5, 39, 41]], mouth: [150, 236, 98, 64] }
};
function rkVsFaceKey(st) {
  return (st === 'listen' || st === 'hear') ? 'listen' : ((st === 'answer' || st === 'speak') ? 'talk' : 'greet');
}
function rkVsFaceLayout(key) {
  key = RK_VS_FACE[key] ? key : 'greet';
  var f = RK_VS_FACE[key], face = document.getElementById('vs-face');
  if (!face) return;
  face.setAttribute('data-face', key);
  function put(id, b) {
    var el = document.getElementById(id);
    if (!el) return;
    if (!b) { el.style.display = 'none'; return; }
    el.style.display = '';
    el.style.left = (b[0] / f.w * 100).toFixed(3) + '%';
    el.style.top = (b[1] / f.h * 100).toFixed(3) + '%';
    el.style.width = (b[2] / f.w * 100).toFixed(3) + '%';
    el.style.height = (b[3] / f.h * 100).toFixed(3) + '%';
  }
  put('vs-eye-l', f.eye[0]);
  put('vs-eye-r', f.eye[1]);
  put('vs-mouth', f.mouth);
}
try {
  var _rkVsFaceImgOld = window.rkVsHeroImg;
  window.rkVsHeroImg = function (st) {
    if (typeof _rkVsFaceImgOld === 'function') _rkVsFaceImgOld(st);
    try { rkVsFaceLayout(rkVsFaceKey(st)); } catch (e0) {}
  };
  var _hvImg = document.getElementById('vs-hero-img');
  if (_hvImg) {
    _hvImg.addEventListener('load', function () {
      try {
        var k = _hvImg.getAttribute('data-st-img');
        if (k) rkVsFaceLayout(k);
      } catch (e1) {}
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { try { rkVsFaceLayout('greet'); } catch (e2) {} });
  else { try { rkVsFaceLayout(document.getElementById('vs-face') ? (document.getElementById('vs-face').getAttribute('data-face') || 'greet') : 'greet'); } catch (e3) {} }
  window.rkVsFaceLayout = rkVsFaceLayout; window.rkVsFaceKey = rkVsFaceKey;
} catch (eF) {}