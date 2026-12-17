#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT = "/workspace/work/wt-v790"
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html?v=790zz&cb=%d" % (srv.server_address[1], int(time.time()))
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page()
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(6000)
    pg.evaluate("()=>{ try{ openCalculator(); }catch(e){} }"); pg.wait_for_timeout(2500)
    print(json.dumps(pg.evaluate("""()=>{const el=document.getElementById('rf-sec-quick'); const sm=el.querySelector(':scope > summary');
      const raw = sm ? sm.textContent : '';
      let t = String(raw||'').replace(/\\s+/g,' ').trim();
      const step1 = t.replace(/\\s*(Quick pick|Voice fill|Not entered|None|비우기|펼치기|접기)\\b[\\s\\S]*$/gi,'').trim();
      return {raw: raw, norm:t, step1: step1, jsver: (window.RK3? 'ok':'none')};}"""), ensure_ascii=False), flush=True)
    br.close()
