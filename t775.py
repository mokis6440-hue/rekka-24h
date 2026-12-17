#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v775 빠른 눈검사 — 로컬 393×852 : CCTV 3단 + 고무줄 + 지도 탭 + LIVE TV"""
import functools, http.server, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/cctv-v775"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


class T(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


srv = T(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

MEASURE = """() => {
  const R = el => { if(!el) return null; const b = el.getBoundingClientRect();
    return {l:+b.left.toFixed(1), t:+b.top.toFixed(1), r:+b.right.toFixed(1), b:+b.bottom.toFixed(1),
            w:+b.width.toFixed(1), h:+b.height.toFixed(1)}; };
  const q = s => document.querySelector(s);
  const st = q('#cctv-stage'), v = q('#cctv-video'), room = q('#cctv-room'),
        map = q('#cctv-map'), grip = q('#cctv-grip'), vbar = q('#cctv-vbar'),
        maptabs = q('#cctv-map > .cctv-maptabs'), tabs = q('#cctv-tabs'),
        card = q('#cctv-sheet .rg-card'), player = q('#cctv-player');
  const fit = v ? getComputedStyle(v).objectFit : null;
  return {vw: innerWidth, vh: innerHeight, fit,
    card: R(card), player: R(player), room: R(room), st: R(st), v: R(v), map: R(map),
    grip: R(grip), vbar: R(vbar), tabs: R(tabs), maptabs: R(maptabs),
    mapInside: !!(map && maptabs && map.contains(maptabs)),
    state: window.rkV774 ? window.rkV774.state() : null,
    videoSize: v ? {w:v.videoWidth, h:v.videoHeight, cw:v.clientWidth, ch:v.clientHeight} : null,
    sheet: !document.getElementById('cctv-sheet').hidden};
}"""

LIVE = """() => {
  const R = el => { if(!el) return null; const b = el.getBoundingClientRect();
    return {l:+b.left.toFixed(1), t:+b.top.toFixed(1), w:+b.width.toFixed(1), h:+b.height.toFixed(1)}; };
  const card = document.querySelector('#rkla-live');
  return {mounted: !!card, cls: card ? card.className : null,
    stage: R(document.querySelector('#rkla-live-stage')),
    vol: getComputedStyle(document.querySelector('.rkla-live-vol')).display,
    sizebar: !!document.querySelector('.rkla-sizebar'),
    exp: getComputedStyle(document.querySelector('.rkla-live-exp') || document.body).display,
    state: window.rklaLive ? window.rklaLive.state() : null};
}"""


def main():
    errs = []
    with sync_playwright() as pw:
        br = pw.chromium.launch(args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"], env=ENV)
        ctx = br.new_context(viewport={"width": 393, "height": 852}, locale="ko-KR", timezone_id="Asia/Seoul",
                             device_scale_factor=2, geolocation={"latitude": 37.3904, "longitude": 126.8742},
                             permissions=["geolocation"], has_touch=True, is_mobile=True)
        pg = ctx.new_page()
        pg.on("console", lambda m: errs.append("console." + m.type + ": " + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
        pg.wait_for_timeout(5000)
        try:
            l = pg.query_selector('#rkp-later')
            if l and l.is_visible():
                l.click(); pg.wait_for_timeout(300)
        except Exception:
            pass
        pg.screenshot(path=os.path.join(OUT, "1-gate.png"))

        # LIVE TV 카드 (유리 폴더)
        try:
            pg.evaluate("() => { try { rkLauncherOpen && rkLauncherOpen(); } catch(e){} }")
            pg.wait_for_timeout(1800)
            pg.screenshot(path=os.path.join(OUT, "2-folder.png"))
            print("LIVE:", LIVE and pg.evaluate(LIVE))
        except Exception as e:
            print("live err", e)

        # CCTV
        pg.evaluate("() => { try { rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'}); } catch(e){} }")
        pg.wait_for_timeout(1500)
        for _ in range(30):
            if pg.evaluate("() => (window.rkCctv && rkCctv.items) ? rkCctv.items.length : 0") >= 4:
                break
            pg.wait_for_timeout(1000)
        pg.wait_for_timeout(8000)
        pg.evaluate("() => { const p=document.getElementById('cctv-player'); if(p) p.scrollIntoView({block:'start'}); }")
        pg.wait_for_timeout(700)
        pg.screenshot(path=os.path.join(OUT, "3-cctv.png"))
        print("CCTV:", pg.evaluate(MEASURE))
        # 지도 쪽도
        pg.evaluate("() => { const m=document.getElementById('cctv-mapbox'); if(m) m.scrollIntoView({block:'start'}); }")
        pg.wait_for_timeout(600)
        pg.screenshot(path=os.path.join(OUT, "4-map.png"))
        print("ERRS:", errs[:10])
        br.close()


main()
