#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""말하는 동안 입이 가장 크게 벌어진 순간을 잡아 스크린샷 — 입 자리 검증용.

  python3 tools/lip_shot_v740.py <out.png> [--motion=rest] [--n=14]
"""
import functools, http.server, os, sys, threading, time
import numpy as np
from PIL import Image

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
OUT = sys.argv[1] if len(sys.argv) > 1 else "/workspace/shots/lip_best.png"
MOT = "rest"
N = 14
for a in sys.argv[2:]:
    if a.startswith("--motion="): MOT = a.split("=", 1)[1]
    if a.startswith("--n="): N = int(a.split("=", 1)[1])


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


from playwright.sync_api import sync_playwright
srv, url = serve()
pw = None
for a in range(25):
    try:
        pw = sync_playwright().start(); break
    except Exception:
        time.sleep(10)
p = pw
b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--renderer-process-limit=1"])
ctx = b.new_context(viewport={"width": 700, "height": 820}, device_scale_factor=2,
                    permissions=["geolocation", "microphone"], geolocation={"latitude": 37.3345, "longitude": 126.8636})
pg = ctx.new_page()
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
  #rk-vs .vs-talk,#rk-vs .vs-dock,#rk-vs .vs-hi,#rk-vs #vs-modes,#rk-vs #vs-nav,#rk-vs #rk-vs-nav,#rk-vs .vs-wall>*:not(.vs-hero){display:none !important}
""")
pg.evaluate("(m)=>{try{window.rkLive.play(m,60000)}catch(e){}}", MOT)
pg.evaluate("()=>{var v=document.getElementById('rk-vs');if(v)v.setAttribute('data-st','answer');}")
tmp = "/workspace/tmp/lipframes"
os.makedirs(tmp, exist_ok=True)
for f in os.listdir(tmp):
    os.remove(os.path.join(tmp, f))
bb = pg.evaluate("()=>{var r=document.querySelector('#vs-hero').getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}")
best = []
for i in range(N):
    pg.wait_for_timeout(120)
    path = os.path.join(tmp, "f%02d.png" % i)
    pg.screenshot(path=path, clip={"x": max(0, bb["x"]), "y": max(0, bb["y"]), "width": bb["width"], "height": bb["height"]})
    im = Image.open(path).convert("RGB")
    a = np.array(im).astype(int)
    h, w = a.shape[:2]
    # 입 자리(그림 512×380 기준 x138~258, y192~270) → 비율로 자른다
    y0, y1 = int(h * 192 / 380), int(h * 270 / 380)
    x0, x1 = int(w * 138 / 512), int(w * 258 / 512)
    reg = a[y0:y1, x0:x1]
    red = ((reg[:, :, 0] > 110) & (reg[:, :, 0] - reg[:, :, 2] > 40)).sum()
    best.append((red, path))
    print("frame", i, "red", red, flush=True)
best.sort(reverse=True)
print("best", best[0][1], best[0][0], flush=True)
Image.open(best[0][1]).save(OUT)
ctx.close(); b.close(); pw.stop(); srv.shutdown()
