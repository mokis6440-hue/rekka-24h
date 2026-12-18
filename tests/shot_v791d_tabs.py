#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v791d 탭 줄 그림 확인 — #rk-dock 사각형만 잘라 저장(모바일·PC, 수정 전/후 CSS)"""
import os, threading, http.server, socketserver, subprocess, sys
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
ROOT = "/workspace/work/wt-v791"
OUT = "/workspace/shots/v791d"
os.makedirs(OUT, exist_ok=True)
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), Q)
srv.daemon_threads = True
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

OLD_CSS = subprocess.check_output(["git", "-C", ROOT, "show", "HEAD:assets/rk-dockbar-v777.css"]).decode("utf-8")

VIEWS = [("mobile", 393, 852, True), ("pc", 1280, 800, False)]
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    for tag, w, h, mobile in VIEWS:
        for mode in ("before", "after"):
            ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=3, is_mobile=mobile, has_touch=mobile, locale="ko-KR")
            ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort() if r.request.method == "POST" else r.continue_())
            ctx.route("**://dev.ridewithu.com/**", lambda r: r.abort())
            if mode == "before":
                ctx.route("**/assets/rk-dockbar-v777.css*", lambda r: r.fulfill(status=200, content_type="text/css", body=OLD_CSS))
            pg = ctx.new_page()
            pg.goto("http://127.0.0.1:%d/index.html" % PORT, wait_until="domcontentloaded", timeout=90000)
            pg.wait_for_timeout(8500)
            pg.evaluate("""() => { var d=document.getElementById('rk-perm'); if(d&&d.parentNode) d.parentNode.removeChild(d);
                                   ['rk791-insp','rk-boot-veil'].forEach(function(i){var x=document.getElementById(i); if(x&&x.parentNode) x.parentNode.removeChild(x);}); }""")
            pg.wait_for_timeout(700)
            box = pg.evaluate("""() => { var d=document.getElementById('rk-dock'); if(!d) return null; var r=d.getBoundingClientRect();
              return {x:Math.max(0,r.left-2), y:Math.max(0,r.top-2), width:Math.min(r.width+4, innerWidth), height:r.height+4}; }""")
            if not box:
                print(tag, mode, "no #rk-dock"); ctx.close(); continue
            pg.screenshot(path="%s/%s-%s-tabs.png" % (OUT, tag, mode), clip=box)
            # 오른쪽 끝까지 쓸어 넘긴 상태
            pg.evaluate("() => { var t=document.getElementById('rk-dock-tabs'); if(t) t.scrollLeft = t.scrollWidth; }")
            pg.wait_for_timeout(400)
            pg.screenshot(path="%s/%s-%s-tabs-end.png" % (OUT, tag, mode), clip=box)
            print(tag, mode, "ok", box, flush=True)
            ctx.close()
    br.close()
