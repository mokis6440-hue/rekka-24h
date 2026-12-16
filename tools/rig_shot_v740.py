#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v740 레키 손·발·입 붙임 점검 — 로컬(작업 폴더) 무대 3곳 × 주요 모션 스크린샷.

  python3 tools/rig_shot_v740.py [outdir] [--only=gate,vs,ch4] [--motions=rest,wave]
"""
import functools
import http.server
import os
import sys
import threading
import time

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


def serve():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, "http://127.0.0.1:%d/index.html" % srv.server_address[1]


def wait_js(pg, js, timeout=25):
    t0 = time.time()
    while time.time() - t0 < timeout:
        try:
            if pg.evaluate(js):
                return True
        except Exception:
            pass
        pg.wait_for_timeout(60)
    return False


def main():
    out = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "/workspace/shots/rig_v740"
    only = ""
    motions = ["rest", "wave", "wipe", "explain", "run", "handstand", "somersault", "salute", "sit", "alert", "foot", "hand"]
    for a in sys.argv[1:]:
        if a.startswith("--only="):
            only = a.split("=", 1)[1]
        if a.startswith("--motions="):
            motions = [m for m in a.split("=", 1)[1].split(",") if m]
    os.makedirs(out, exist_ok=True)

    from playwright.sync_api import sync_playwright
    srv, url = serve()
    with sync_playwright() as p:
        b = None
        for _ in range(20):
            try:
                b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
                                                     "--renderer-process-limit=1", "--autoplay-policy=no-user-gesture-required"])
                break
            except Exception:
                time.sleep(4)
        ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True,
                            has_touch=True, locale="ko-KR", permissions=["geolocation", "microphone"],
                            geolocation={"latitude": 37.3345, "longitude": 126.8636})
        pg = ctx.new_page()
        pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
        pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
        pg.goto(url, wait_until="domcontentloaded", timeout=120000)
        pg.wait_for_timeout(5000)
        ok = wait_js(pg, "()=>!!window.rkLive && !!document.getElementById('rk-gate')", 40)
        print("boot ok", ok, flush=True)
        pg.wait_for_timeout(1500)

        def shot(el, name):
            try:
                el.screenshot(path=os.path.join(out, name + ".png"))
                print("shot", name, flush=True)
            except Exception as e:
                print("shot fail", name, str(e)[:120], flush=True)

        def rect(sel):
            return pg.evaluate("(s)=>{var e=document.querySelector(s);if(!e)return null;var r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}", sel)

        # ── A) 대문 ─────────────────────────────────────────────
        if not only or "gate" in only:
            box = pg.query_selector("#rk-gate .gt-rk-box") or pg.query_selector("#rk-gate")
            if box:
                shot(box, "gate_rest")
                print("gate rect", rect("#rk-gate .gt-rk-box"), flush=True)
                for m in motions:
                    pg.evaluate("(m)=>{try{window.rkLive.play(m, 60000)}catch(e){}}", m)
                    pg.wait_for_timeout(900)
                    shot(box, "gate_" + m)
                pg.evaluate("()=>{try{window.rkLive.play('rest',1)}catch(e){}}")

        # ── B) 1:1 상담방 ───────────────────────────────────────
        if not only or "vs" in only:
            pg.evaluate("()=>{try{window.rkVsOpen('talk')}catch(e){}}")
            pg.wait_for_timeout(2500)
            wait_js(pg, "()=>{var v=document.getElementById('rk-vs');return v && !v.hidden}", 15)
            face = pg.query_selector("#vs-face")
            if face:
                shot(pg.query_selector("#vs-hero") or face, "vs_rest")
                print("vs rect", rect("#vs-face"), flush=True)
                for m in motions:
                    pg.evaluate("(m)=>{try{window.rkLive.play(m, 60000)}catch(e){}}", m)
                    pg.wait_for_timeout(900)
                    shot(pg.query_selector("#vs-hero") or face, "vs_" + m)
                pg.evaluate("()=>{try{window.rkLive.play('rest',1)}catch(e){}}")

        # ── C) 4채널 1번(레키 AI) ───────────────────────────────
        if not only or "ch4" in only:
            pg.evaluate("()=>{try{window.rkSplit.ch4()}catch(e){}}")
            pg.wait_for_timeout(3500)
            info = pg.evaluate("""()=>{
              var v=document.getElementById('rk-vs');
              return {lay: v&&v.getAttribute('data-rklay'), hidden: v&&v.hidden};
            }""")
            print("ch4 state", info, flush=True)
            shot(pg, "ch4_rest")
            cell = pg.query_selector("#vs-face")
            if cell:
                shot(pg.query_selector("#vs-hero") or cell, "ch4_face_rest")
                for m in motions[:6]:
                    pg.evaluate("(m)=>{try{window.rkLive.play(m, 60000)}catch(e){}}", m)
                    pg.wait_for_timeout(900)
                    shot(pg.query_selector("#vs-hero") or cell, "ch4_face_" + m)
        ctx.close()
        b.close()
    srv.shutdown()
    print("done ->", out, flush=True)


if __name__ == "__main__":
    main()
