import os, time
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
BASE="https://rekka24h.kr/rekka-24h/"; CB=int(time.time())
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":1280,"height":800},device_scale_factor=3,locale="ko-KR")
    ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort() if r.request.method=="POST" else r.continue_())
    pg=ctx.new_page()
    pg.goto(BASE+"?v=791d&cb=%d"%CB, wait_until="domcontentloaded", timeout=120000)
    pg.wait_for_timeout(10000)
    pg.evaluate("""() => { var d=document.getElementById('rk-perm'); if(d&&d.parentNode) d.parentNode.removeChild(d);
                           ['rk-boot-veil','rk791-insp'].forEach(function(i){var x=document.getElementById(i); if(x&&x.parentNode) x.parentNode.removeChild(x);}); }""")
    pg.evaluate("() => window.rklaSetStyle('fan')")
    pg.wait_for_timeout(2600)
    pg.screenshot(path="/workspace/shots/v791d-live/pc-fan-topleft.png", clip={"x":95,"y":108,"width":470,"height":80})
    # 셀 머리줄이 실제로 그려지는지 — 그 자리 픽셀과 겹치는 요소 확인
    print(pg.evaluate("""() => { var c=document.querySelectorAll('.rkux-cell')[0];
      var cs=getComputedStyle(c); var st=document.getElementById('rkla-live-stage'); var s=getComputedStyle(st);
      var hd=document.querySelector('.rkla-live-hd'); var h=getComputedStyle(hd);
      return {cellPos:cs.position, cellZ:cs.zIndex, stagePos:s.position, stageTop:s.top, stageInset:s.inset,
              hdPos:h.position, hdZ:h.zIndex, hdBg:h.backgroundColor, hdBgImg:h.backgroundImage.slice(0,40),
              hdMargin:h.margin, hdPad:h.padding, stageMargin:s.marginTop, hdTransform:h.transform}; }"""))
    br.close()
