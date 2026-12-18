#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""수정한 JS 파일들 구문 검사 — new Function 으로 파싱"""
import functools, http.server, json, os, socketserver, threading
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
FILES = ["assets/rk-kara-v796.js", "assets/rk-room-v773.js", "assets/rk-incident-v773.js",
         "assets/rk-guide-v793.js", "assets/rk-v794.js", "assets/rk-upd-v711.js", "sw.js"]


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class T(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


srv = T(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

with sync_playwright() as pw:
    br = pw.chromium.launch(args=["--no-sandbox"], env=ENV)
    pg = br.new_context(viewport={"width": 800, "height": 600}).new_page()
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    out = pg.evaluate("""async (files) => {
        const res = {};
        for (const f of files) {
          const t = await (await fetch(f, {cache:'no-store'})).text();
          try { new Function(t); res[f] = 'OK'; }
          catch (e) { res[f] = String(e); }
        }
        return res;
    }""", FILES)
    print(json.dumps(out, ensure_ascii=False, indent=1), flush=True)
    br.close()
