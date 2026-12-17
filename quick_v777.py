#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v777 빠른 점검 — 30초 안에 «막대바가 떴는지 · 탭/칩 수 · 통역·글쓰기 단추 · JS 오류» 만 본다."""
import functools, http.server, os, socketserver, sys, threading, time, json
from playwright.sync_api import sync_playwright
BASE = os.path.dirname(os.path.abspath(__file__))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
LIVE = "live" in sys.argv
URL = "https://rekka24h.kr/rekka-24h/" if LIVE else "http://127.0.0.1:8991/index.html"

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def main():
    if not LIVE:
        h = functools.partial(Q, directory=BASE)
        socketserver.TCPServer.allow_reuse_address = True
        srv = socketserver.ThreadingTCPServer(("127.0.0.1", 8991), h)
        threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        br = None
        for i in range(8):
            try:
                br = pw.chromium.launch(args=["--no-sandbox", "--use-fake-ui-for-media-stream"], env=ENV)
                ctx = br.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True, locale="ko-KR",
                                     geolocation={"latitude": 37.39, "longitude": 126.87}, permissions=["geolocation", "microphone", "camera"])
                pg = ctx.new_page()
                break
            except Exception as e:
                print("retry", i, str(e)[:60], flush=True); time.sleep(12)
        errs = []
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.on("console", lambda m: errs.append("console.error: " + m.text) if (m.type == "error" and "Failed to load resource" not in m.text and "AudioContext" not in m.text) else None)
        pg.goto(URL, wait_until="domcontentloaded")
        pg.wait_for_timeout(6000)
        info = pg.evaluate("""() => {
          const q = s => document.querySelector(s);
          const st = window.rkDock ? window.rkDock.state() : null;
          return {
            dock: !!q('#rk-dock'), tabs: document.querySelectorAll('#rk-dock-tabs .rkdb-tab').length,
            chips: document.querySelectorAll('#rk-dock-bar .rkdb-item').length,
            tr: !!q('#rk-dock-tr'), pen: !!q('#rk-dock-pen'), find: !!q('#rk-dock-find'),
            cats: st ? st.cats.map(c => c.t + ':' + c.n) : null, all: st ? st.all : null,
            trLabel: q('#rk-dock-tr') ? q('#rk-dock-tr').innerText.trim() : '',
            ovX: Math.round(document.documentElement.scrollWidth - document.documentElement.clientWidth)
          }; }""")
        print(json.dumps(info, ensure_ascii=False, indent=1))
        pg.screenshot(path="/workspace/shots/dockbar-v777/quick-%s.png" % ("live" if LIVE else "local"))
        print("ERRS", errs[:5])
        br.close()
    return 0

os.makedirs("/workspace/shots/dockbar-v777", exist_ok=True)
sys.exit(main())
