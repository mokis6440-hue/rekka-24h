#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v787 4984 [계약단가] 업체별 단가표 화면만 깨끗하게 캡처 (로컬)"""
import os, sys, threading, functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import time

OUT = "/workspace/shots/v787"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/v786-ux"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
PORT = srv.server_address[1]
URL = "http://127.0.0.1:%d/index.html?v=787&cb=%d" % (PORT, os.getpid())

with sync_playwright() as p:
    br = None
    for i in range(12):
        try:
            br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
            break
        except Exception:
            time.sleep(10)
    ctx = br.new_context(viewport={"width": 412, "height": 900}, device_scale_factor=2, is_mobile=True, has_touch=True)
    ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort())
    pg = ctx.new_page()
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(4500)
    pg.evaluate("""() => {
      var d = document.getElementById('rk-perm'); if (d && d.parentNode) d.parentNode.removeChild(d);
      try { localStorage.setItem('rk_admin_key_v1','4984'); } catch(e) {}
    }""")
    pg.evaluate("""() => { try { openAdminSheet(); admTab('inv'); } catch(e) { console.log('ERR '+e.message); } }""")
    pg.wait_for_timeout(1500)
    pg.evaluate("""() => { try { window.rkRate.pick('ride'); } catch(e) {} }""")
    pg.wait_for_timeout(800)
    n = pg.evaluate("""() => { var x = document.getElementById('rk78-panel'); return x ? x.getBoundingClientRect().toJSON() : null; }""")
    print("panel box", n, flush=True)
    # 다른 고정 창은 잠시 숨기고 단가표만 담는다
    pg.evaluate("""() => {
      var keep = document.getElementById('rk78-panel');
      var all = document.querySelectorAll('body *');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el === keep || (keep && keep.contains(el))) continue;
        var st = getComputedStyle(el);
        if ((st.position === 'fixed' || st.position === 'sticky') && el.offsetHeight > 200 && !el.contains(keep)) {
          el.style.visibility = 'hidden';
        }
      }
      var admin = document.getElementById('admin-sheet');
      if (admin) { admin.style.visibility = 'visible'; }
    }""")
    pg.wait_for_timeout(300)
    pg.screenshot(path=OUT + "/admin-rate-panel2.png")
    pg.screenshot(path=OUT + "/admin-rate-panel2-full.png", full_page=False)
    br.close()

srv.shutdown()
print("saved", OUT + "/admin-rate-panel2.png")
