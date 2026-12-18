#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v791d 대조 시험 — 같은 로컬 빌드에서 «수정 전 감지기(v791c)» 만 갈아 끼우면
   「방송·즐길거리6 ↔ EN」 과 「톡 하면 레키와 1:1 대화 ↔ 오늘의 레키」 가 겹침으로 잡히고,
   «수정 후 감지기(v791d)» 로는 0건인지 같은 조건에서 확인한다."""
import os, json, threading, functools, http.server, socketserver, sys, subprocess

ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
ROOT = "/workspace/work/wt-v791"
from playwright.sync_api import sync_playwright

class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), Q)
srv.daemon_threads = True
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

BASE = subprocess.check_output(["git", "-C", ROOT, "rev-parse", "HEAD~1"]).decode().strip()
OLD = subprocess.check_output(["git", "-C", ROOT, "show", BASE + ":assets/rk-inspector-v791.js"]).decode("utf-8")
print("old inspector bytes:", len(OLD), flush=True)

def run(old):
    with sync_playwright() as p:
        br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
        ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
        ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort() if r.request.method == "POST" else r.continue_())
        if old:
            ctx.route("**/assets/rk-inspector-v791.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=OLD))
        pg = ctx.new_page()
        pg.goto("http://127.0.0.1:%d/index.html" % PORT, wait_until="domcontentloaded", timeout=90000)
        pg.wait_for_timeout(9000)
        pg.evaluate("""() => { var d=document.getElementById('rk-perm'); if(d&&d.parentNode) d.parentNode.removeChild(d);
                               var x=document.getElementById('rk791-insp'); if(x&&x.parentNode) x.parentNode.removeChild(x); }""")
        pg.wait_for_timeout(500)
        rep = pg.evaluate("() => window.rkInspector.scan()")
        br.close()
        return rep

old = run(True)
new = run(False)
def brief(rep):
    return [i["label"] + " | " + i["detail"] for i in rep["items"] if i["type"] == "overlap"][:6]
print("수정 전(v791c) 표:", rep_old := brief(old), " counts:", old["counts"], flush=True)
print("수정 후(v791d) 표:", brief(new), " counts:", new["counts"], flush=True)
ok = len(rep_old) > 0 and len(brief(new)) == 0
print("RESULT:", "PASS" if ok else "FAIL")
sys.exit(0 if ok else 1)
