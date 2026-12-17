#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v789 — CCTV 창 단독 검수([이 지역 CCTV 더 보기] 지도 아래 줄)"""
import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT = "/workspace/work/v789-rekki"; OUT = "/workspace/shots/v789"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html?v=789&cb=%d" % (srv.server_address[1], int(time.time()))
PROBE = r"""() => {
  const b=document.getElementById('cctv-more'), map=document.getElementById('cctv-map');
  if(!b||!map) return {found:false};
  b.classList.add('show','hot');
  const br=b.getBoundingClientRect(), mr=map.getBoundingClientRect();
  return {found:true, parent:b.parentNode&&(b.parentNode.id||b.parentNode.className), pos:getComputedStyle(b).position,
    box:{y:Math.round(br.y),h:Math.round(br.height),w:Math.round(br.width)}, map:{y:Math.round(mr.y),b:Math.round(mr.bottom)},
    belowMap: br.y >= mr.bottom - 1, disp:getComputedStyle(b).display};
}"""
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 440, "height": 1000}, device_scale_factor=2, is_mobile=True, has_touch=True,
                         permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
                         user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:140]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(5000)
    for _ in range(3):
        pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }"); pg.wait_for_timeout(250)
    pg.evaluate("() => { if (window.rkCctvOpen) rkCctvOpen({}); }")
    pg.wait_for_timeout(7000)
    pg.evaluate("() => { document.querySelectorAll('#rk-ask-bar,.rk-helper,.rk-hint,.rk-bub-hint').forEach(e=>e.remove()); try{ if(window.rkHelperClose) rkHelperClose(); }catch(e){} }")
    pg.wait_for_timeout(600)
    print(json.dumps(pg.evaluate(PROBE), ensure_ascii=False), flush=True)
    try:
        el = pg.query_selector('#cctv-mapbox')
        el.scroll_into_view_if_needed(); pg.wait_for_timeout(400)
        el.screenshot(path=os.path.join(OUT, "v789-cctv-map2.png"))
    except Exception as e:
        print("shot err", str(e)[:120])
    pg.screenshot(path=os.path.join(OUT, "v789-cctv2.png"))
    print("ERR", errs[:4], flush=True)
    br.close()
