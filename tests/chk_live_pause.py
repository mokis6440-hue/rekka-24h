import os, sys, json, time
sys.path.insert(0, os.path.dirname(__file__))
from lib_v792 import ENV, DISMISS
from playwright.sync_api import sync_playwright
URL = "https://rekka24h.kr/rekka-24h/?t=%d" % int(time.time())
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width":393,"height":852}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    pg = ctx.new_page()
    pg.goto(URL, wait_until="domcontentloaded", timeout=120000)
    pg.wait_for_timeout(12000)
    pg.evaluate(DISMISS)
    pg.evaluate("() => { var b=document.querySelector('.rkla-sw-btn[data-style=\"fan\"]'); if(b) b.click(); }")
    for i in range(4):
        pg.wait_for_timeout(2500)
        print(i, pg.evaluate("""() => {
          var st=document.getElementById('rkla-live'); var r=st?st.getBoundingClientRect():null;
          var v=document.querySelector('#rkux-grid .rkux-cell[data-uxk="rk3d"] video');
          return {hidden:document.hidden, top:r?Math.round(r.top):0, bottom:r?Math.round(r.bottom):0, ih:innerHeight,
                  paused:v?v.paused:null, t:v?+v.currentTime.toFixed(2):null, rs:v?v.readyState:null, user:v?!!v.__rk792user:null,
                  body:document.body.className};
        }"""))
    br.close()
