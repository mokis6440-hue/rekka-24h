#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v672 회귀 — 대화방에서 「뒤로가기」·「대문으로」로 나가면 다시 열리지 않는가."""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = "/workspace/work/wt-rekkifix"
OUT = "/workspace/shots/v672"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
SIL = "/tmp/rk_silence_v674.wav"
ARGS = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream",
        "--use-file-for-fake-audio-capture=" + SIL, "--autoplay-policy=no-user-gesture-required"]


def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


ST = """() => ({room: !document.getElementById('rk-vs').hidden,
  gate: !document.getElementById('rk-gate').hidden,
  want: window.rkIdle674 ? window.rkIdle674.state().wantOpen : null})"""


def main():
    srv, url = serve()
    ok = {"back_ok": False, "gate_ok": False, "no_error": True}
    errs = []
    with sync_playwright() as p:
        b = p.chromium.launch(env=ENV, args=ARGS)
        ctx = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
                            locale="ko-KR", permissions=["geolocation", "microphone"],
                            geolocation={"latitude": 37.3868, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(url, wait_until="domcontentloaded")
        pg.wait_for_timeout(2500)

        # ① 방 열기 → 폰 < (뒤로가기)
        pg.evaluate("() => { var g=document.getElementById('rk-gate'); if(g) g.hidden=true; document.body.classList.remove('rk-gate-on'); window.rkVsOpen(); }")
        pg.wait_for_timeout(3000)
        pg.evaluate("() => { history.back(); }")
        pg.wait_for_timeout(3500)
        st = pg.evaluate(ST)
        ok["back_ok"] = (not st["room"])
        print("① 뒤로가기 뒤:", st)

        # ② 방을 닫은 채로 앱의 「창 닫으면 대문 복귀」가 그대로인지
        pg.evaluate("() => { if (window.rkGateShow) window.rkGateShow(); }")
        pg.wait_for_timeout(1200)
        st2 = pg.evaluate(ST)
        ok["gate_ok"] = bool(st2["gate"])
        print("② 대문 복귀:", st2)
        pg.screenshot(path=os.path.join(OUT, "nav.png"))
        ok["no_error"] = not errs
        b.close()
    print("=== 결과 ===", json.dumps(ok, ensure_ascii=False), errs[:3])
    sys.exit(0 if all(ok.values()) else 1)


main()
