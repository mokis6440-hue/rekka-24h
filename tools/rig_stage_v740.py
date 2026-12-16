#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""레키 무대 확대(512×380) + 레이어 목록/좌표 실측 스크린샷.

  사용: python3 tools/rig_stage_v740.py <outdir> rest,wave,...  [--sel=#vs-hero]
"""
import functools, http.server, json, os, sys, threading, time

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


OUT = sys.argv[1] if len(sys.argv) > 1 else "/workspace/shots/rig_stage"
MOT = [m for m in (sys.argv[2].split(",") if len(sys.argv) > 2 else ["rest"]) if m]
SEL = "#vs-hero"
for a in sys.argv[3:]:
    if a.startswith("--sel="): SEL = a.split("=", 1)[1]
os.makedirs(OUT, exist_ok=True)

LAYERS = r"""
() => {
  const hero = document.querySelector('%s');
  const hb = hero.getBoundingClientRect();
  const out = [];
  hero.querySelectorAll('*').forEach(el => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return;
    const r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    const tag = el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.className && typeof el.className === 'string' ? '.' + el.className.trim().split(/\s+/).join('.') : '');
    out.push({sel: tag.slice(0, 70),
              x: +(((r.x - hb.x) / hb.width) * 512).toFixed(1),
              y: +(((r.y - hb.y) / hb.height) * 380).toFixed(1),
              w: +((r.width / hb.width) * 512).toFixed(1),
              h: +((r.height / hb.height) * 380).toFixed(1)});
  });
  return {hero: [hb.width, hb.height], layers: out};
}
""" % SEL

from playwright.sync_api import sync_playwright
srv, url = serve()
with sync_playwright() as p:
    b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage", "--renderer-process-limit=1"])
    ctx = b.new_context(viewport={"width": 700, "height": 800}, device_scale_factor=2,
                        permissions=["geolocation", "microphone"], geolocation={"latitude": 37.3345, "longitude": 126.8636})
    pg = ctx.new_page()
    pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
    pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
    pg.goto(url, wait_until="domcontentloaded", timeout=120000)
    pg.wait_for_timeout(4500)
    pg.evaluate("()=>{try{window.rkVsOpen('talk')}catch(e){}}")
    pg.wait_for_timeout(2500)
    wait_js(pg, "()=>!!window.rkLive && !!document.querySelector('.rkl-arm.l .rkl-hand img')", 25)
    pg.add_style_tag(content="""
      #rk-vs .vs-hero,#rk-vs #vs-hero{width:512px !important;height:380px !important;max-width:none !important;}
      #vs-face,#vs-hero-in{width:512px !important;height:380px !important;}
      #rk-vs .vs-hero-in{perspective:none !important}
      #rk-vs .vs-talk,#rk-vs .vs-dock,#rk-vs .vs-hi,#rk-vs #vs-modes,#rk-vs #rk-vs-nav,#rk-vs .vs-wall>*:not(.vs-hero){display:none !important}
      #rk-vs .vs-hero-glow{display:none !important}
    """)
    pg.wait_for_timeout(800)
    for a in sys.argv[3:]:
        if a.startswith("--play="):
            pass
    for m in MOT:
        pg.evaluate("(m)=>{try{window.rkLive.play(m, 60000)}catch(e){}}", m)
        pg.wait_for_timeout(1500)
        bb = pg.evaluate("(s)=>{var r=document.querySelector(s).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}", SEL)
        pg.screenshot(path=os.path.join(OUT, "stage_" + m + ".png"),
                      clip={"x": max(0, bb["x"]), "y": max(0, bb["y"]), "width": bb["width"], "height": bb["height"]})
        info = pg.evaluate(LAYERS)
        open(os.path.join(OUT, "layers_" + m + ".json"), "w").write(json.dumps(info, ensure_ascii=False, indent=1))
        print("shot", m, "hero", info["hero"], "layers", len(info["layers"]), flush=True)
    ctx.close(); b.close()
srv.shutdown()
