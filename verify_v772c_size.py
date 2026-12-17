#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v772c 보기 — 확대(모니터 가득) 화면과 360px 좁은 폰에서 볼륨 바 자리 확인."""
import functools
import http.server
import json
import os
import socketserver
import threading
import time

from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v772c"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs:/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
A = ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--disable-software-rasterizer",
     "--disable-features=VizDisplayCompositor", "--renderer-process-limit=1",
     "--autoplay-policy=no-user-gesture-required"]
FAIL = []


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class T(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


srv = T(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

RECT = r"""()=>{
  const R=e=>{if(!e)return null;const b=e.getBoundingClientRect();return {l:+b.left.toFixed(1),t:+b.top.toFixed(1),r:+b.right.toFixed(1),b:+b.bottom.toFixed(1),w:+b.width.toFixed(1),h:+b.height.toFixed(1)};};
  const ov=(a,b)=>{if(!a||!b)return null;const ix=Math.min(a.r,b.r)-Math.max(a.l,b.l),iy=Math.min(a.b,b.b)-Math.max(a.t,b.t);return (ix>0&&iy>0)?+Math.min(ix,iy).toFixed(1):0;};
  const vol=R(document.getElementById('rkla-live-vol'));
  return {vw:innerWidth, stage:R(document.getElementById('rkla-live-stage')), vol,
          zoomx:R(document.querySelector('.rkla-live-zoomx')), exp:R(document.querySelector('.rkla-live-exp')),
          ovZoom:ov(vol,R(document.querySelector('.rkla-live-zoomx'))), ovExp:ov(vol,R(document.querySelector('.rkla-live-exp'))),
          zoom:document.getElementById('rkla-live').classList.contains('is-zoom')};
}"""


def check(n, ok, d=""):
    print(("PASS " if ok else "FAIL ") + n + ((" — " + str(d)) if d else ""), flush=True)
    if not ok:
        FAIL.append(n + " :: " + str(d))


def run(w, h, tag):
    with sync_playwright() as p:
        b = p.chromium.launch(args=A, env=ENV)
        pg = b.new_context(viewport={"width": w, "height": h}, is_mobile=True, has_touch=True).new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(5000)
        try:
            l = pg.query_selector("#rkp-later")
            if l and l.is_visible():
                l.click()
        except Exception:
            pass
        pg.wait_for_timeout(400)
        pg.evaluate("()=>{try{window.rklaSetStyle('fan')}catch(e){}}")
        pg.wait_for_timeout(1800)
        a = pg.evaluate(RECT)
        print(tag, "base", json.dumps(a, ensure_ascii=False), flush=True)
        check("%s — 영상 폭 %d 이상" % (tag, min(340, w - 33)), a["stage"]["w"] >= min(340, w - 33), a["stage"]["w"])
        check("%s — 볼륨 바 ↔ 확대 단추 겹침 0" % tag, a["ovExp"] == 0, a["ovExp"])
        pg.screenshot(path=os.path.join(OUT, "size-%s.png" % tag))
        # 확대(모니터 가득)
        pg.evaluate("()=>document.querySelector('[data-rkl=zoom]').click()")
        pg.wait_for_timeout(900)
        z = pg.evaluate(RECT)
        print(tag, "zoom", json.dumps(z, ensure_ascii=False), flush=True)
        check("%s — 가득 보기에서 바가 보인다" % tag, z["vol"] and z["vol"]["h"] > 80 and z["zoom"], z["vol"])
        check("%s — 가득 보기 — 바 ↔ 닫기 단추 겹침 0" % tag, z["ovZoom"] == 0, z["ovZoom"])
        pg.screenshot(path=os.path.join(OUT, "size-%s-zoom.png" % tag))
        # 가득 보기에서 드래그
        rail = pg.query_selector("#rkla-live-vol-rail").bounding_box()
        hit = pg.evaluate("(p)=>{const e=document.elementFromPoint(p.x,p.y);return e?(e.tagName+'.'+(e.className||'')):null;}", {"x": rail["x"] + rail["width"] / 2, "y": rail["y"] + rail["height"] * 0.2})
        print(tag, "zoom rail hit", rail, hit, flush=True)
        cx = rail["x"] + rail["width"] / 2
        pg.mouse.move(cx, rail["y"] + rail["height"] * 0.2)
        pg.mouse.down()
        pg.mouse.move(cx, rail["y"] + rail["height"] * 0.65, steps=6)
        pg.mouse.up()
        pg.wait_for_timeout(200)
        v = pg.evaluate("()=>document.getElementById('rkla-live-vol').getAttribute('aria-valuenow')")
        check("%s — 가득 보기에서도 드래그로 조절" % tag, v is not None and 25 <= int(v) <= 45, v)
        print(tag, "errors", errs[:2], flush=True)
        check("%s — 페이지 오류 0" % tag, len([e for e in errs if "WebGL" not in e]) == 0, errs[:2])
        b.close()


for i in range(3):
    try:
        run(393, 852, "393")
        run(360, 780, "360")
        break
    except Exception as e:
        print("retry", i, str(e)[:120], flush=True)
        time.sleep(3)
print("FAIL:", json.dumps(FAIL, ensure_ascii=False) if FAIL else "0", flush=True)
