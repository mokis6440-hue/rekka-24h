#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v723 디버그2 — 칸에 얹힌 화면의 속 구조(어디가 남는지)"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright
import _pw
BASE = os.path.dirname(os.path.abspath(__file__))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class TServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True; daemon_threads = True
srv = TServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

TREE = """(id)=>{
 function walk(e, d){
   if(!e || d>3) return [];
   var b=e.getBoundingClientRect(); var cs=getComputedStyle(e);
   var row=(e.tagName.toLowerCase()+'#'+(e.id||'')+'.'+(typeof e.className==='string'?e.className.split(' ').filter(function(c){return c&&c.indexOf('rkmv')!==0;}).join('.'):'')).slice(0,52)
     +' ['+Math.round(b.left)+','+Math.round(b.top)+','+Math.round(b.width)+','+Math.round(b.height)+'] pos='+cs.position+' f='+cs.flex+' h='+cs.height+' pb='+cs.paddingBottom;
   var out=[row];
   [].slice.call(e.children).slice(0,4).forEach(function(c){ out=out.concat(walk(c,d+1)); });
   return out;
 }
 var el=document.getElementById(id); if(!el) return ['none'];
 return walk(el,0);
}"""
BAR = """()=>{
 function r(sel){ var e=document.querySelector(sel); if(!e) return null; var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]; }
 return {bar:r('.gt-bar'), dock:r('#rkl-dock'), wall:r('.gt-wall'), bot:r('#rkmv-bot'), top:r('.gt-top'), body:r('.gt-body'), hello:r('.gt-hello'), stage:r('.gt-stage')};
}"""
with sync_playwright() as p:
    br = _pw.launch(p)
    ctx = br.new_context(viewport={"width":393,"height":852}, device_scale_factor=1, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (Linux; Android 13) Chrome/124.0 Mobile Safari/537.36",
        geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
    pg = ctx.new_page()
    pg.goto(URL, wait_until="domcontentloaded"); pg.wait_for_timeout(4500)
    if pg.locator("#rkp-later").count():
        try: pg.click("#rkp-later")
        except Exception: pass
    pg.wait_for_timeout(500)
    print("BARS(gate):", json.dumps(pg.evaluate(BAR), ensure_ascii=False))
    pg.locator('#gt-pages .gt-ch[data-k="cctv"]').first.click(); pg.wait_for_timeout(2300)
    pg.locator('#gt-pages .gt-ch[data-k="fee"]').first.click(); pg.wait_for_timeout(2800)
    print("BARS(step2):", json.dumps(pg.evaluate(BAR), ensure_ascii=False))
    for ln in pg.evaluate(TREE, "fold-view"): print("  ", ln)
    br.close()
