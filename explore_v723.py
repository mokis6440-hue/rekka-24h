#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v723 탐색 — 대문 구조·2번째 터치 뒤 열리는 개별 화면(시트) DOM 확인"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v723"
os.makedirs(OUT, exist_ok=True)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class TServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True; daemon_threads = True

srv = TServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]
print(URL)

GEOM = """()=>{
 function r(e){ if(!e) return null; var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]; }
 var out={};
 ['rk-gate','gt-top','gt-stage','gt-scr','rk-tv611','gt-wall','gt-pages','gt-bar','gt-foot','gt-phone','rkl-chips','k'].forEach(function(id){ out[id]=r(document.getElementById(id)); });
 out.q = function(s){ return r(document.querySelector(s)); };
 var wall=document.getElementById('gt-wall');
 out.wallKids = wall? [].slice.call(wall.children).map(function(e){ return e.className+' '+JSON.stringify(r(e)); }):[];
 var body=document.querySelector('#rk-gate .gt-body');
 out.bodyKids = body? [].slice.call(body.children).map(function(e){ return e.className+' '+JSON.stringify(r(e)); }):[];
 out.gateKids = (function(){ var g=document.getElementById('rk-gate'); return g? [].slice.call(g.querySelectorAll(':scope > *')).map(function(e){ return e.className+' '+JSON.stringify(r(e)); }):[]; })();
 return out;
}"""

OVER = """()=>{
 function r(e){ var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]; }
 var vis=[];
 [].slice.call(document.body.children).forEach(function(e){
   if(e.tagName!=='DIV'&&e.tagName!=='SECTION'&&e.tagName!=='ASIDE') return;
   var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||e.hidden) return;
   var b=e.getBoundingClientRect(); if(b.width<20||b.height<20) return;
   vis.push({id:e.id, cls:(e.className||'').toString().slice(0,60), rect:r(e), pos:cs.position, z:cs.zIndex, kids:[].slice.call(e.children).slice(0,4).map(function(k){return (k.tagName+'.'+(k.className||'')).slice(0,50)+' '+JSON.stringify(r(k));})});
 });
 return vis;
}"""

with sync_playwright() as p:
    br = p.chromium.launch(args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width":393,"height":852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
        geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append("CONSOLE "+m.type+": "+m.text) if m.type=="error" else None)
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(6000)
    print("GEOM:", json.dumps(pg.evaluate(GEOM), ensure_ascii=False)[:2500])
    pg.screenshot(path=OUT+"/01_gate.png")
    print("OVER0:", json.dumps(pg.evaluate(OVER), ensure_ascii=False)[:1200])
    print("ERRS:", errs[:6])
    br.close()
