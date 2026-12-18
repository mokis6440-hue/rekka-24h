#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""멀티 모니터 화면에서 형광 라임 칩(회의 모드/조용히) 찾기"""
import functools, http.server, json, os, socketserver, threading
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v796"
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
    pg.wait_for_timeout(11000)
    pg.evaluate("() => { try { window.rklaSetStyle && window.rklaSetStyle('multi'); } catch(e){} }")
    pg.wait_for_timeout(6000)
    pg.screenshot(path=os.path.join(OUT, "multi-1.png"))
    info = pg.evaluate("""() => {
      const out = [];
      document.querySelectorAll('body *').forEach(e => {
        const cs = getComputedStyle(e);
        const bg = (cs.backgroundImage || '') + ' ' + (cs.backgroundColor || '');
        if (!/(242, 255, 60|200, 255, 0|155, 255, 74|#F2FF3C|#C8FF00|#9BFF4A|lime)/i.test(bg)) return;
        const t = (e.textContent || '').replace(/\\s+/g, ' ').trim().slice(0, 40);
        if (!t) return;
        const r = e.getBoundingClientRect();
        if (r.width < 4 || r.height < 4) return;
        out.push({ tag: e.tagName, id: e.id, cls: String(e.className).slice(0, 80), t: t, color: cs.color,
                   w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top),
                   fw: cs.fontWeight, bg: bg.slice(0, 90) });
      });
      const sign = document.getElementById('rkc-sign');
      const kids = sign ? [...sign.querySelectorAll('*')].map(e => ({ tag:e.tagName, cls:String(e.className).slice(0,50),
        t:(e.textContent||'').trim().slice(0,20), color:getComputedStyle(e).color, fw:getComputedStyle(e).fontWeight,
        fill:getComputedStyle(e).fill, stroke:getComputedStyle(e).stroke })) : [];
      return { lime: out, signHtml: sign ? sign.outerHTML.slice(0, 500) : '', kids: kids };
    }""")
    print(json.dumps(info, ensure_ascii=False, indent=1)[:4000], flush=True)
    br.close()
