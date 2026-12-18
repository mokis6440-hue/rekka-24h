#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""유리 폴더 2분할 탐침 — 왼쪽 3D 레키 · 오른쪽 내 위치 지도 상태"""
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
    pg.wait_for_timeout(10000)
    info = pg.evaluate("""() => {
      const panes = document.getElementById('rkla-live-panes');
      const out = { panes: null, kids: [] };
      if (panes) {
        const r = panes.getBoundingClientRect();
        out.panes = { w: Math.round(r.width), h: Math.round(r.height), cls: String(panes.className) };
        [...panes.children].forEach(p => {
          const rr = p.getBoundingClientRect();
          out.kids.push({ id: p.id, cls: String(p.className).slice(0,120), w: Math.round(rr.width), h: Math.round(rr.height),
            html: p.innerHTML.replace(/\\s+/g,' ').slice(0, 260) });
        });
      }
      const mm = document.getElementById('rk-mmap');
      if (mm) {
        const r = mm.getBoundingClientRect();
        const lc = mm.querySelector('.leaflet-container');
        const tiles = mm.querySelectorAll('img.leaflet-tile');
        out.mmap = { w: Math.round(r.width), h: Math.round(r.height), hidden: mm.hidden,
          display: getComputedStyle(mm).display, lc: !!lc,
          lcSize: lc ? [Math.round(lc.getBoundingClientRect().width), Math.round(lc.getBoundingClientRect().height)] : null,
          tiles: tiles.length, tileLoaded: [...tiles].filter(t => t.complete && t.naturalWidth > 0).length,
          zoom: lc && lc._leaflet_id ? 'has-id' : '', map: !!(window.rkMapCh && window.rkMapCh.state ? 1 : 0) };
      }
      out.mapApi = { rkMapCh: !!window.rkMapCh, state: window.rkMapCh && window.rkMapCh.state ? JSON.stringify(window.rkMapCh.state()).slice(0,200) : '',
        cmap: !!(window.rkCmap && window.rkCmap.map), rkn: !!(window.rkn && window.rkn.lat) };
      const dock = document.querySelector('#rkla-dock, .rkla-dock');
      out.dock = dock ? { n: dock.children.length, html: dock.innerHTML.replace(/\\s+/g,' ').slice(0,400) } : null;
      return out;
    }""")
    print(json.dumps(info, ensure_ascii=False, indent=1)[:7000], flush=True)
    br.close()      const dockish = [...document.querySelectorAll('[id*="batter"],[id*="home3"],[id*="tab3"],[class*="rkh3-bat"],[class*="rk-bat"]')].map(e => ({id:e.id, cls:String(e.className).slice(0,90),
        html: e.innerHTML.replace(/\s+/g,' ').slice(0, 1800)}));
      out.docks = dockish;
      return out;
    }""")
    print(json.dumps(info, ensure_ascii=False, indent=1)[:7000], flush=True)
    br.close()
