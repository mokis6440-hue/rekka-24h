#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v789 — 1:1 대화방 상단 빈 흰 화면 진단(권한 창 닫고 촬영)"""
import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = "/workspace/work/v789-rekki"
OUT = "/workspace/shots/v789"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
PORT = srv.server_address[1]
URL = "http://127.0.0.1:%d/index.html?v=789&cb=%d" % (PORT, int(time.time()))

PROBE = r"""() => {
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {id:el.id||'', cls:String(el.className||'').slice(0,34),
            x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height),
            disp:cs.display, pos:cs.position, flex:cs.flex, ov:cs.overflow}; };
  const vs = document.getElementById('rk-vs');
  const out = {win:{w:innerWidth,h:innerHeight}, vs: box(vs), st: vs && vs.getAttribute('data-st'),
               kids: []};
  if (vs) { out.kids = [...vs.children].map(box); }
  const sc = document.querySelector('#rk-vs .vs-scroll');
  out.scrollKids = sc ? [...sc.children].map(box) : null;
  out.permOpen = !!document.getElementById('rk-perm');
  return out;
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                         is_mobile=True, has_touch=True,
                         permissions=["geolocation", "camera", "microphone"],
                         geolocation={"latitude": 37.3345, "longitude": 126.8636},
                         user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 "
                                    "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("pageerror:" + str(e)[:180]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(5000)
    for _ in range(3):
        pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }")
        pg.wait_for_timeout(400)
    pg.screenshot(path=os.path.join(OUT, "v789-first.png"))
    print("FIRST", json.dumps(pg.evaluate(PROBE), ensure_ascii=False)[:1800], flush=True)

    pg.evaluate("() => { const f = window.rkVsOpen || window.rkEnterChat || window.openVoice; if (f) f.call(window); }")
    pg.wait_for_timeout(4000)
    pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }")
    pg.wait_for_timeout(600)
    print("ROOM", json.dumps(pg.evaluate(PROBE), ensure_ascii=False)[:2600], flush=True)
    pg.screenshot(path=os.path.join(OUT, "v789-room-before.png"))
    print("ERRORS", errs[:6], flush=True)
    br.close()
