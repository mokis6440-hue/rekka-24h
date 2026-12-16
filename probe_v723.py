#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v723 칸별 점검 — 메뉴마다 아래 통화면에 얹었을 때 모양·겹침을 본다
   python3 probe_v723.py cctv fee talk ...
"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright
import _pw
BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v723/keys2"
os.makedirs(OUT, exist_ok=True)
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class TServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True; daemon_threads = True
srv = TServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

CHK = """()=>{
 function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),t:Math.round(b.top),w:Math.round(b.width),h:Math.round(b.height),r:Math.round(b.right),b:Math.round(b.bottom)}; }
 var wall=document.querySelector('.gt-wall'), bot=document.getElementById('rkmv-bot'), bar=document.querySelector('.gt-bar'),
     top=document.querySelector('.gt-top'), hd=document.getElementById('rkmv-hd-b'),
     w=document.querySelector('#rk-gate .gt-wrap'), g=document.getElementById('rk-gate');
 var P=R(bot), B=R(bar), T=R(top), H=R(hd), W=R(w);
 var hosts=[]; [].slice.call(document.body.querySelectorAll('.rkmv-host')).forEach(function(e){
   var r=R(e); var inside = P ? (r.t>=P.t-2 && r.b<=P.b+2 && r.l>=P.l-2 && r.r<=P.r+2) : null;
   hosts.push({id:e.id||'el', rect:r, cell:e.getAttribute('data-rkmv-cell'), insideBot:inside});
 });
 var btns=[]; if(hd) [].slice.call(hd.querySelectorAll('.rkmv-btn')).forEach(function(b){ var r=R(b); btns.push({id:b.id, rect:r, bare:b.textContent.trim()}); });
 var bOver=[]; for(var i=0;i<btns.length;i++) for(var j=i+1;j<btns.length;j++){ var a=btns[i].rect,c=btns[j].rect;
   if(Math.min(a.r,c.r)-Math.max(a.l,c.l)>1 && Math.min(a.b,c.b)-Math.max(a.t,c.t)>1) bOver.push(btns[i].id+'x'+btns[j].id); }
 var hOver=[]; btns.forEach(function(x){ var a=x.rect; if(H && (a.r>H.r+1||a.l<H.l-1||a.b>H.b+1||a.t<H.t-1)) hOver.push(x.id); });
 return {step:(window.rkMV723?window.rkMV723.state().step:-1),
   panel:P, dock:B, top:T, hd:H, wrap:W,
   gapTop: (P&&T)? P.t-T.b : null, gapDock: (P&&B)? B.t-P.b : null,
   scroll:[w.scrollHeight, w.clientHeight], winScroll:window.scrollY, gateScroll:[g.scrollHeight,g.clientHeight],
   hosts:hosts, btnOverlap:bOver, btnOutOfHead:hOver, gateHidden:g.hidden};
}"""
with sync_playwright() as p:
    br = _pw.launch(p)
    ctx = br.new_context(viewport={"width":393,"height":852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (Linux; Android 13) Chrome/124.0 Mobile Safari/537.36",
        geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(URL, wait_until="domcontentloaded"); pg.wait_for_timeout(4500)
    if pg.locator("#rkp-later").count():
        try: pg.click("#rkp-later")
        except Exception: pass
    pg.wait_for_timeout(500)
    for k in (sys.argv[1:] or ["cctv"]):
        try:
            pg.evaluate("(k)=>{ window.rkMV723.set('grid'); window.rkMV723.set('bottom-full', k); }", k)
            pg.wait_for_timeout(2600)
            info = pg.evaluate(CHK)
            print("##", k, json.dumps(info, ensure_ascii=False)[:700], flush=True)
            pg.screenshot(path=OUT+"/%s.png" % k)
        except Exception as e:
            print("##", k, "ERR", str(e)[:160], flush=True)
    print("ERRS:", errs[:8])
    br.close()
