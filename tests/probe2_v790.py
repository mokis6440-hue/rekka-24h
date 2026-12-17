#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 준비 2 — 계산기 2-1/2-2 안쪽 실제 내용(요금표 위치)을 본다."""
import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = "/workspace/work/wt-v790"
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright


class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html?v=790probe2&cb=%d" % (srv.server_address[1], int(time.time()))

DUMP = r"""() => {
  const out = {};
  const panel = document.querySelector('#fold-view[data-panel="calc"]');
  if (panel) {
    ['opt','fee','calc'].forEach(k=>{
      const pg = panel.querySelector('.rkc789-page[data-p="'+k+'"]');
      out[k] = pg ? [...pg.children].map(e=>({tag:e.tagName.toLowerCase(), id:e.id||'',
        cls:String(e.className||'').slice(0,50), open:e.open===true,
        sum:(e.querySelector(':scope > summary')||{}).textContent||'',
        txt:String(e.textContent||'').replace(/\s+/g,' ').trim().slice(0,90),
        len:(e.innerHTML||'').length, tables:e.querySelectorAll('table').length,
        h:Math.round(e.getBoundingClientRect().height)})) : null;
    });
    const fold = panel.querySelector('details.fold-head');
    out.foldHtml = fold ? fold.innerHTML.slice(0, 700) : null;
    const feeSec = document.getElementById('fee');
    out.feeSec = feeSec ? {cls:feeSec.className, parent:feeSec.parentNode.getAttribute('data-p')||feeSec.parentNode.tagName,
      kids:[...feeSec.children].map(e=>e.tagName+'.'+String(e.className||'').slice(0,30)),
      len:(feeSec.innerHTML||'').length, txt:String(feeSec.textContent||'').replace(/\s+/g,' ').trim().slice(0,160)} : null;
  }
  const fv = document.getElementById('fold-view');
  out.fvBodyKids = fv ? [...document.getElementById('fv-body').children].map(e=>e.tagName+'.'+String(e.className||'').slice(0,40)) : null;
  return out;
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 440, "height": 1000}, is_mobile=True, has_touch=True,
                         permissions=["geolocation", "camera", "microphone"],
                         geolocation={"latitude": 37.3345, "longitude": 126.8636},
                         user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 "
                                    "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(6000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}")
        pg.wait_for_timeout(200)
    pg.evaluate("()=>{ try{ if(window.openCalculator) openCalculator(); }catch(e){} }")
    pg.wait_for_timeout(2500)
    print(json.dumps(pg.evaluate(DUMP), ensure_ascii=False, indent=1), flush=True)
    print("ERR", errs[:5], flush=True)
    br.close()
