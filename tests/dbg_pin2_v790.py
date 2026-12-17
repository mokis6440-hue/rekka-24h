#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 — [꺼내기] 단추가 엉뚱한 자리에 뜨는지 확인 (계산기 2-2 활성)"""
import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT = "/workspace/work/wt-v790"
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html?v=790&cb=%d" % (srv.server_address[1], int(time.time()))
JS = """()=>{
  const out=[];
  document.querySelectorAll('#fold-view .rk3-mdf').forEach(b=>{
    const r=b.getBoundingClientRect(); if(!(r.width>1)) return;
    const p=b.parentElement; const pr=p.getBoundingClientRect(); const cs=getComputedStyle(p);
    out.push({pin:{x:Math.round(r.x),y:Math.round(r.y)}, parent:{tag:p.tagName.toLowerCase(), id:p.id||'', cls:String(p.className).slice(0,34), pos:cs.position, x:Math.round(pr.x), y:Math.round(pr.y), w:Math.round(pr.width), h:Math.round(pr.height)}, page:(p.closest('.rkc789-page')||{getAttribute:()=>''}).getAttribute('data-p')});
  });
  return out;}"""
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(6500)
    pg.evaluate("()=>{ try{ openCalculator(); }catch(e){} }"); pg.wait_for_timeout(2600)
    pg.evaluate("()=>{ try{ window.rkCalcTab && window.rkCalcTab('fee'); }catch(e){} }"); pg.wait_for_timeout(1000)
    for row in pg.evaluate(JS):
        print("PIN", json.dumps(row, ensure_ascii=False), flush=True)
    print("ERR", errs[:4], flush=True)
    br.close()
