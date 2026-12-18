#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""내 위치 작은 모니터가 어둡게 보이는 원인 탐침"""
import functools, http.server, json, os, socketserver, threading
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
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

with sync_playwright() as pw:
    br = pw.chromium.launch(args=["--no-sandbox"], env=ENV)
    ctx = br.new_context(viewport={"width": 393, "height": 852}, locale="ko-KR", is_mobile=True, has_touch=True,
                         geolocation={"latitude": 37.3904, "longitude": 126.8742}, permissions=["geolocation"])
    pg = ctx.new_page()
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(12000)
    info = pg.evaluate("""() => {
      const box = document.getElementById('rkla-live-map');
      if (!box) return {none: true};
      const r = box.getBoundingClientRect();
      const host = box.querySelector('#rkpb-nowmap');
      const hr = host ? host.getBoundingClientRect() : null;
      const tiles = host ? host.querySelectorAll('img.leaflet-tile') : [];
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const top = document.elementFromPoint(cx, cy);
      const chain = [];
      let e = top;
      for (let i = 0; i < 6 && e; i++) {
        const cs = getComputedStyle(e);
        chain.push({ tag: e.tagName, id: e.id, cls: String(e.className).slice(0, 90),
                     bg: cs.backgroundColor, bgImg: cs.backgroundImage.slice(0, 70), op: cs.opacity, z: cs.zIndex,
                     w: Math.round(e.getBoundingClientRect().width), h: Math.round(e.getBoundingClientRect().height) });
        e = e.parentElement;
      }
      return {
        box: { w: Math.round(r.width), h: Math.round(r.height), bg: getComputedStyle(box).backgroundColor },
        host: hr ? { w: Math.round(hr.width), h: Math.round(hr.height), cls: String(host.className).slice(0,120) } : null,
        tiles: tiles.length, loaded: [...tiles].filter(t => t.complete && t.naturalWidth > 0).length,
        src0: tiles[0] ? tiles[0].src.slice(0, 80) : '',
        map: !!(window.RK_PUB && window.RK_PUB.__nm),
        chain: chain, panesCls: String(document.getElementById('rkla-live-panes').className),
        paneCls: [...document.querySelectorAll('#rkla-live-panes > *')].map(p => String(p.className).slice(0, 90))
      };
    }""")
    print(json.dumps(info, ensure_ascii=False, indent=1)[:5000], flush=True)
    br.close()
