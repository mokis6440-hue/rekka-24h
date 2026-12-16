#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v723 탐색2 — 대문 전체 배치 + 1·2번 터치 뒤 화면"""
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

LAY = """()=>{
 function r(e){ if(!e) return null; var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]; }
 var g=document.getElementById('rk-gate'), w=document.querySelector('#rk-gate .gt-wrap');
 var out={vw:innerWidth, vh:innerHeight, scrollY:window.scrollY,
  gate:r(g), gateScroll:[g.scrollHeight, g.clientHeight], wrap:r(w), wrapScroll:[w.scrollHeight,w.clientHeight],
  wrapKids:[], bodyKids:[], wallKids:[], pagesKids:[]};
 if(w) out.wrapKids=[].slice.call(w.children).map(function(e){ return (e.id||e.className)+' '+JSON.stringify(r(e))+' sh='+e.scrollHeight; });
 var body=document.querySelector('#rk-gate .gt-body');
 if(body) out.bodyKids=[].slice.call(body.children).map(function(e){ return (e.id||e.className)+' '+JSON.stringify(r(e))+' sh='+e.scrollHeight; });
 var wall=document.querySelector('#rk-gate .gt-wall');
 if(wall) out.wallKids=[].slice.call(wall.children).map(function(e){ return (e.id||e.className)+' '+JSON.stringify(r(e))+' sh='+e.scrollHeight; });
 var pages=document.getElementById('gt-pages');
 if(pages) out.pagesKids=[].slice.call(pages.children).map(function(e){ return (e.id||e.className)+' '+JSON.stringify(r(e))+' hidden='+e.hidden; });
 var tv=document.getElementById('rk-tv611'); out.tv = tv? {rect:r(tv), cls:tv.className}:null;
 return out;
}"""

OVER = """()=>{
 function r(e){ var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]; }
 var vis=[];
 [].slice.call(document.body.children).forEach(function(e){
   if(!/^(DIV|SECTION|ASIDE|MAIN)$/.test(e.tagName)) return;
   var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||e.hidden) return;
   var b=e.getBoundingClientRect(); if(b.width<20||b.height<20) return;
   vis.push({id:e.id, cls:(e.className||'').toString().slice(0,70), rect:r(e), pos:cs.position, z:cs.zIndex,
     kids:[].slice.call(e.children).slice(0,5).map(function(k){return (k.tagName+'#'+(k.id||'')+'.'+(k.className||'')).slice(0,58)+' '+JSON.stringify(r(k));})});
 });
 return vis;
}"""

def dump(pg, tag, full=False):
    print("\n== "+tag+" ==")
    print(json.dumps(pg.evaluate(LAY), ensure_ascii=False)[:3000])
    print("OVER:", json.dumps(pg.evaluate(OVER), ensure_ascii=False)[:2500])
    pg.screenshot(path=OUT+"/"+tag+".png", full_page=full)

with sync_playwright() as p:
    br = p.chromium.launch(args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width":393,"height":852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
        geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(5000)
    if pg.locator("#rkp-later").count():
        try: pg.click("#rkp-later")
        except Exception as e: print("perm click fail", e)
    pg.wait_for_timeout(1200)
    dump(pg, "10_gate")
    # 1st tap on card 'cctv'
    card = pg.locator('#gt-pages .gt-ch[data-k="cctv"]')
    print("card count", card.count())
    card.first.click()
    pg.wait_for_timeout(2600)
    dump(pg, "11_tap1")
    card.first.click()
    pg.wait_for_timeout(2600)
    dump(pg, "12_tap2")
    print("ERRS:", errs[:8])
    br.close()
