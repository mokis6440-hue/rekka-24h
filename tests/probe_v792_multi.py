import os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from lib_v792 import serve, newpage, ENV
from playwright.sync_api import sync_playwright
port = serve()
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    ctx, pg, errs = newpage(br, port)
    pg.evaluate("() => { var b=document.querySelector('.rkla-sw-btn[data-style=\"multi\"]'); if(b) b.click(); }")
    pg.wait_for_timeout(9000)
    box = pg.evaluate("""() => { var e=document.getElementById('rkux-multi'); if(!e) return null; var r=e.getBoundingClientRect();
      return {x:Math.max(0,r.left-4), y:Math.max(0,r.top-4), width:Math.min(r.width+8, innerWidth), height:Math.min(r.height+8, innerHeight-r.top+4)}; }""")
    if box:
        pg.screenshot(path="/workspace/shots/v792/multi-monitor.png", clip=box)
        print("box", box)
    print(json.dumps(pg.evaluate("""() => {
      var o={};
      [].slice.call(document.querySelectorAll('#rkux-multi .mx-cell')).forEach(function(c){
        var k=c.getAttribute('data-uxk'); var v=c.querySelector('video');
        o[k]= v? {rs:v.readyState,w:v.videoWidth,paused:v.paused, h:Math.round(v.getBoundingClientRect().height)} :
          (c.querySelector('.rk792-inc')? 'inc'+((c.querySelector('.big b')||{}).textContent) : c.textContent.trim().slice(0,20));
      });
      return o;
    }"""), ensure_ascii=False))
    br.close()
