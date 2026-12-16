#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""레키 무대 확대 + 관절 표시(디버그) 스크린샷 — 손·팔꿈치·어깨가 그림 어디에 붙는지 눈으로 본다."""
import functools, http.server, os, sys, threading, time

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def wait_js(pg, js, timeout=25):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            if pg.evaluate(js): return True
        except Exception: pass
        pg.wait_for_timeout(60)
    return False


OUT = sys.argv[1] if len(sys.argv) > 1 else "/workspace/shots/rig_dbg"
MOT = [m for m in (sys.argv[2].split(",") if len(sys.argv) > 2 else ["rest"]) if m]
DEBUG = "--lines" in sys.argv
os.makedirs(OUT, exist_ok=True)

from playwright.sync_api import sync_playwright
srv, url = serve()
with sync_playwright() as p:
    b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--renderer-process-limit=1"])
    ctx = b.new_context(viewport={"width": 900, "height": 900}, device_scale_factor=2,
                        permissions=["geolocation", "microphone"], geolocation={"latitude": 37.3345, "longitude": 126.8636})
    pg = ctx.new_page()
    pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
    pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
    pg.goto(url, wait_until="domcontentloaded", timeout=120000)
    pg.wait_for_timeout(4500)
    pg.evaluate("()=>{try{window.rkVsOpen('talk')}catch(e){}}")
    pg.wait_for_timeout(2200)
    wait_js(pg, "()=>!!window.rkLive && !!document.querySelector('.rkl-arm.l .rkl-hand img')", 25)
    # 무대를 크게 고정(512×380), 주변 UI 숨김 — 그림 좌표 1:1
    pg.add_style_tag(content="""
      #rk-vs .vs-hero{width:512px !important;height:380px !important;max-width:none !important;margin:0 auto !important;}
      #rk-vs .vs-hero-in,.rk-vs-stage{perspective:none !important}
      #vs-face{width:512px !important;height:380px !important;}
      #rk-vs .vs-talk,#rk-vs .vs-dock,#rk-vs .vs-hi,#rk-vs #vs-modes,#rk-vs #rk-vs-nav,#rk-vs .vs-wall>*:not(.vs-hero){display:none !important}
      .rkl-ua,.rkl-fa{outline:1px solid rgba(255,0,0,.85)}
      .rkl-cuff{outline:1px solid rgba(0,255,0,.9)} .rkl-elb{outline:1px solid rgba(255,255,0,.95)}
      .rkl-wrist{outline:1px solid rgba(255,0,255,.95)} .rkl-hand{outline:1px solid rgba(0,0,0,.9)}
    """)
    pg.wait_for_timeout(600)
    face = pg.query_selector("#vs-face")
    print("face box", pg.evaluate("()=>{var r=document.getElementById('vs-face').getBoundingClientRect();return [r.x,r.y,r.width,r.height]}"), flush=True)
    for m in MOT:
        pg.evaluate("(m)=>{try{window.rkLive.play(m, 60000)}catch(e){}}", m)
        pg.wait_for_timeout(1400)
        bb = pg.evaluate("()=>{var r=document.getElementById('vs-face').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}")
        pg.screenshot(path=os.path.join(OUT, "face_" + m + ".png"),
                      clip={"x": max(0, bb["x"]), "y": max(0, bb["y"]), "width": bb["width"], "height": bb["height"]})
        print("shot", m, flush=True)
    ctx.close(); b.close()
srv.shutdown()
