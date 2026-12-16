#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""레키 전 몸짓 전수 점검 — 512×380 무대에서 모든 GEST 를 차례로 찍고 한 장의 몫타주로 묶는다.

  python3 tools/rig_all_v740.py [--out=/workspace/shots/rig_all] [--expr=clear]
"""
import functools, http.server, json, os, sys, threading, time

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
OUT = "/workspace/shots/rig_all"
EXPR = ""
for a in sys.argv[1:]:
    if a.startswith("--out="): OUT = a.split("=", 1)[1]
    if a.startswith("--expr="): EXPR = a.split("=", 1)[1]
os.makedirs(OUT, exist_ok=True)

GEST = ["rest", "wave", "alert", "explain", "wipe", "scarf", "breath", "shh", "heat_open", "run",
        "thumbs", "think", "listen", "shake", "play", "handstand", "flip", "salute", "stand", "sit",
        "somersault", "sideroll", "bunny", "hand", "foot", "craneup", "sleep", "frown", "reverse"]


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
  #rk-vs .vs-hero-in{perspective:none !important}
  #rk-vs .vs-talk,#rk-vs .vs-dock,#rk-vs .vs-hi,#rk-vs #vs-modes,#rk-vs #rk-vs-nav,#rk-vs .vs-wall>*:not(.vs-hero){display:none !important}
""")
if EXPR:
    pg.evaluate("(x)=>{try{window.rkLip677.expr(x, 600000)}catch(e){}}", EXPR)
else:
    pg.evaluate("()=>{try{window.rkLip677.expr('clear')}catch(e){}}")
bb = pg.evaluate("()=>{var r=document.querySelector('#vs-hero').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}")
print("hero", bb, flush=True)
for g in GEST:
    pg.evaluate("(m)=>{try{window.rkLive.play(m, 60000)}catch(e){}}", g)
    pg.wait_for_timeout(1100)
    if EXPR:
        pg.evaluate("(x)=>{try{window.rkLip677.expr(x, 600000)}catch(e){}}", EXPR)
    else:
        pg.evaluate("()=>{try{window.rkLip677.expr('clear')}catch(e){}}")
    pg.wait_for_timeout(120)
    pg.screenshot(path=os.path.join(OUT, g + ".png"),
                  clip={"x": max(0, bb["x"]), "y": max(0, bb["y"]), "width": bb["width"], "height": bb["height"]})
    print("shot", g, flush=True)
print("errors", json.dumps(errs, ensure_ascii=False), flush=True)
ctx.close(); b.close(); pw.stop(); srv.shutdown()

# 몫타주
from PIL import Image, ImageDraw
files = [g for g in GEST if os.path.exists(os.path.join(OUT, g + ".png"))]
if files:
    tw, th = 256, 190
    cols = 4
    rows = (len(files) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw, rows * (th + 16)), (245, 247, 250))
    d = ImageDraw.Draw(sheet)
    for i, f in enumerate(files):
        im = Image.open(os.path.join(OUT, f + ".png")).convert("RGB").resize((tw, th), Image.LANCZOS)
        x, y = (i % cols) * tw, (i // cols) * (th + 16)
        sheet.paste(im, (x, y + 16))
        d.text((x + 4, y + 3), f, fill=(10, 30, 60))
    sheet.save(os.path.join(OUT, "_sheet.png"))
    print("sheet", os.path.join(OUT, "_sheet.png"), flush=True)
