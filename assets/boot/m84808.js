/* m84808 — index.html L84808 에서 분리 (v621) */
var RK_VS_HERO_IMG = {
  greet: 'assets/rekki-mascot/rekki_hair_official.webp',
  listen: 'assets/rekki-mascot/rekki_hair_official.webp',
  /* v584(#80436) — 말할 때는 원래 입을 지운 같은 포즈 그림을 쓴다(뒷그림 입 비침 0) */
  talk: 'assets/rekki-mascot/rekki_hair_official.webp?v=786'
};
function rkVsHeroImg(st) {
  var img = document.getElementById('vs-hero-img');
  if (!img) return;
  var key = (st === 'listen' || st === 'hear') ? 'listen' : ((st === 'answer' || st === 'speak') ? 'talk' : 'greet');
  if (img.getAttribute('data-st-img') === key) return;
  img.setAttribute('data-st-img', key);
  img.src = RK_VS_HERO_IMG[key];
}
function rkVsHeroRise() {
  var box = document.getElementById('rk-vs');
  if (!box) return;
  box.classList.remove('vs-rise');
  try { void box.offsetWidth; } catch (e0) {}
  box.classList.add('vs-rise');
  try { rkVsHeroImg(box.getAttribute('data-st') || 'idle'); } catch (e1) {}
}
try { window.rkVsHeroImg = rkVsHeroImg; window.rkVsHeroRise = rkVsHeroRise; } catch (eHv) {}
try {
  setTimeout(function () {
    for (var k in RK_VS_HERO_IMG) { try { var im = new Image(); im.src = RK_VS_HERO_IMG[k]; } catch (e2) {} }
  }, 2500);
} catch (ePv) {}