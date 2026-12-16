#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v723 탐색3 — 20개 카드의 개별 화면(오버레이) 정체·기하 파악 (배치 실행)"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright
import _pw

BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v723/keys"
os.makedirs(OUT, exist_ok=True)

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class TServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True; daemon_threads = True
srv = TServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

OVER = """()=>{
 function r(e){ var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]; }
 var vis=[];
 [].slice.call(document.body.children).forEach(function(e){
   if(!/^(DIV|SECTION|ASIDE|MAIN)$/.test(e.tagName)) return;
   var cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||e.hidden) return;
   if(e.id==='rk-gate') return;
   var b=e.getBoundingClientRect(); if(b.width<20||b.height<20) return;
   var f=e.firstElementChild; var fc=f?getComputedStyle(f):null;
   vis.push({id:e.id, cls:(e.className||'').toString().slice(0,55), rect:r(e), pos:cs.position, z:cs.zIndex,
     inner: f? ((f.tagName+'.'+(f.className||'')).slice(0,50)+' '+JSON.stringify(r(f))+' pos='+fc.position+' h='+fc.height+' mh='+fc.maxHeight) : ''});
 });
 var gate=document.getElementById('rk-gate');
 return {vis:vis, gateCls:gate?gate.className:'', gateHidden:gate?gate.hidden:null, bodyCls:document.body.className.slice(0,120)};
}"""

KEYS = sys.argv[1:] or ["cctv","fee","cam","talk","carreg","carinfo","reg","search","erp","meet","grp","now","docs","tax","card","search2","call","life","faq","bill"]

with sync_playwright() as p:
    br = _pw.launch(p)
    ctx = br.new_context(viewport={"width":393,"height":852}, device_scale_factor=1, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
        geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:150]))
    for k in KEYS:
        try:
            pg.goto(URL, wait_until="domcontentloaded", timeout=30000)
            pg.wait_for_timeout(4200)
            if pg.locator("#rkp-later").count():
                try: pg.click("#rkp-later")
                except Exception: pass
            pg.wait_for_timeout(300)
            r0 = pg.evaluate("(k)=>{ try{ if(!window.rkMap710) return 'no-mapch'; if(!window.rkMap710.individual) return 'no-individual'; return String(window.rkMap710.individual(k)); }catch(e){ return 'EX '+e.message; } }", k)
            print("   call:", r0, "rkm:", pg.evaluate("()=>{var e=document.getElementById('rkm'); return e? (e.hidden?'hidden':'VISIBLE'):'none';}"), flush=True)
            pg.wait_for_timeout(2000)
            info = pg.evaluate(OVER)
            print("###", k, json.dumps(info, ensure_ascii=False)[:1000], flush=True)
            pg.screenshot(path=OUT+"/"+k+".png")
        except Exception as e:
            print("###", k, "ERR", str(e)[:200], flush=True)
            break
    print("ERRS:", errs[:10])
    br.close()
