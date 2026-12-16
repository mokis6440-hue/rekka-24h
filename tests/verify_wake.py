#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v672 호출어 보강 확인 — 「백희야」·「내 거야」로 불러도 레키 명령으로 처리되는가."""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = "/workspace/work/wt-rekkifix"
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


CASES = ["백희야 지도 열어줘", "내거야 지도 열어줘", "내 꺼야 지도 열어줘", "백희 지도 열어줘",
         "레키야 지도 열어줘", "백희야"]


def main():
    srv, url = serve()
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV)
        pg = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True).new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(url, wait_until="domcontentloaded")
        pg.wait_for_timeout(2500)
        out = {}
        for c in CASES:
            r = pg.evaluate("""(t) => { try { return !!window.rkSmartCmd(t, 'test'); } catch (e) { return 'ERR:' + e.message; } }""", c)
            out[c] = r
        print(json.dumps(out, ensure_ascii=False, indent=1))
        print("pageerror:", errs[:3])
        ok = all(v is True for k, v in out.items() if k != "백희야")
        print("결과:", ok)
        b.close()
    sys.exit(0 if ok else 1)


main()
