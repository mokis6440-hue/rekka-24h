#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""레키가 도는 동안(구르기·덤블링·물구나무) + 좌우로 고개 돌릴 때 납작해지는지 확인하는 연속 촬영.

  python3 tools/rig_spin_v740.py <outdir>
"""
import functools, http.server, json, os, sys, threading, time

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
OUT = sys.argv[1] if len(sys.argv) > 1 else "/workspace/shots/rig_spin"
os.makedirs(OUT, exist_ok=True)


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


from playwright.sync_api import sync_playwright
srv, url = serve()
pw = None
for a in range(30):
    try:
        pw = sync_playwright().start(); break
    except Exception:
        time.sleep(10)
p = pw
b = None
for a in range(30):
    try:
        b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--renderer-process-limit=1"])
        break
    except Exception:
        time.sleep(10)
ctx = b.new_context(viewport={"width": 700, "height": 820}, device_scale_factor=1,
                    permissions=["geolocation", "microphone"], geolocation={"latitude": 37.3345, "longitude": 126.8636})
pg = ctx.new_page()
errs = []
pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
pg.goto(url, wait_until="domcontentloaded", timeout=120000)
pg.wait_for_timeout(4500)
pg.evaluate("()=>{try{window.rkVsOpen('talk')}catch(e){}}")
pg.wait_for_timeout(2500)
pg.add_style_tag(content="""
  #rk-vs .vs-hero,#rk-vs #vs-hero{width:512px !important;height:380px !important;max-width:none !important;margin:0 auto !important;}
  #vs-face,#vs-hero-in{width:512px !important;height:380px !important;}
  #rk-vs .vs-talk,#rk-vs .vs-dock,#rk-vs .vs-hi,#rk-vs #vs-modes,#rk-vs #rk-vs-nav,#rk-vs .vs-wall>*:not(.vs-hero){display:none !important}
""")
pg.evaluate("()=>{try{window.rkLip677.expr('clear')}catch(e){}}")
bb = pg.evaluate("()=>{var r=document.querySelector('#vs-hero').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}")
print("hero", bb, flush=True)


def snap(name):
    pg.screenshot(path=os.path.join(OUT, name + ".png"),
                  clip={"x": max(0, bb["x"]), "y": max(0, bb["y"]), "width": bb["width"], "height": bb["height"]})


# ① 구르기·덤블링·물구나무 — 도는 도중 8장
for g in ["flip", "somersault", "sideroll", "handstand"]:
    pg.evaluate("(m)=>{try{window.rkLive.play(m, 2600)}catch(e){}}", g)
    for i in range(8):
        pg.wait_for_timeout(110)
        snap("%s_%d" % (g, i))
    st = pg.evaluate("()=>{try{return window.rkLive._E.body}catch(e){return null}}")
    print(g, json.dumps(st), flush=True)

# ② 좌우로 고개 돌리기 — 화면 양 끝으로 포인터
for tag, fx in (("yawL", 0.02), ("yawR", 0.98)):
    pg.evaluate("()=>{try{window.rkLive.play('rest',1)}catch(e){}}")
    pg.wait_for_timeout(500)
    pg.mouse.move(bb["x"] + bb["width"] * fx, bb["y"] + bb["height"] * 0.5)
    pg.wait_for_timeout(900)
    st = pg.evaluate("()=>{try{return window.rkLive._E.body}catch(e){return null}}")
    snap(tag)
    print(tag, json.dumps(st), flush=True)
print("errors", json.dumps(errs, ensure_ascii=False), flush=True)
ctx.close(); b.close(); pw.stop(); srv.shutdown()
