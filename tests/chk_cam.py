import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from lib_v792 import serve, newpage, ENV
from playwright.sync_api import sync_playwright
port = serve()
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    ctx, pg, errs = newpage(br, port)
    pg.evaluate("() => { var b=document.querySelector('.rkla-sw-btn[data-style=\"fan\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(8000)
    print(json.dumps(pg.evaluate("""() => {
      var c=document.querySelector('#rkux-grid .rkux-cell[data-uxk="cctv"]');
      return {videos:c? c.querySelectorAll('video').length:0, hold:c?!!c.querySelector('canvas.rk792-hold'):false,
              map:c?!!c.querySelector('img.rk792-cammap'):false, hls:!!(window.Hls&&window.Hls.__rk792)};
    }"""), ensure_ascii=False))
    br.close()
