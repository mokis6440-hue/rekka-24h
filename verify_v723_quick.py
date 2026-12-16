#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v723 1차 확인 — 2·3단계가 실제로 열리는지 빠르게"""
import functools, http.server, json, os, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright
import _pw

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

ST = """()=>{ try { return window.rkMV723.state(); } catch(e){ return {err:String(e)}; } }"""
GEO = """()=>{
 function r(e){ if(!e) return null; var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]; }
 var g=document.getElementById('rk-gate'), w=g?g.querySelector('.gt-wrap'):null;
 var out={vw:innerWidth, vh:innerHeight, gateHid:g?g.hidden:null, cls:g?g.className:'',
   gateScroll:g?[g.scrollHeight,g.clientHeight]:null, wrapScroll:w?[w.scrollHeight,w.clientHeight]:null};
 ['gt-top','gt-wall','gt-pages','rk-tv611','rkmv-bot','rkmv-t2','rkmv-hd-b','rkmv-hd-t','rkmv-tb','gt-bar'].forEach(function(id){ out[id]=r(document.getElementById(id)); });
 out.hosted=[]; [].slice.call(document.body.querySelectorAll('.rkmv-host')).forEach(function(e){ out.hosted.push((e.id||'el')+' '+JSON.stringify(r(e))+' '+e.getAttribute('data-rkmv-cell')); });
 out.tv=(function(){ try{ var s=window.rkTV611&&window.rkTV611.state?window.rkTV611.state():{}; return {ch:s.ch, open:s.open}; }catch(e){ return String(e); } })();
 return out;
}"""
ERR = "()=>window.__errs||[]"

with sync_playwright() as p:
    br = _pw.launch(p)
    ctx = br.new_context(viewport={"width":393,"height":852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
        geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.add_init_script("window.__errs=[];window.addEventListener('error',function(e){window.__errs.push(String(e.message));});")
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(5000)
    if pg.locator("#rkp-later").count():
        try: pg.click("#rkp-later")
        except Exception: pass
    pg.wait_for_timeout(800)
    def tap(k):
        pg.locator('#gt-pages .gt-ch[data-k="%s"]' % k).first.click()
    def dump(tag):
        print("\n==", tag, "==")
        print("ST:", json.dumps(pg.evaluate(ST), ensure_ascii=False))
        print("GEO:", json.dumps(pg.evaluate(GEO), ensure_ascii=False)[:1200])
        pg.screenshot(path=OUT+"/%s.png" % tag)
    dump("20_gate")
    tap("cctv"); pg.wait_for_timeout(2200); dump("21_tap1")
    tap("fee");  pg.wait_for_timeout(2600); dump("22_tap2")
    pg.click("#rkmv-one"); pg.wait_for_timeout(1400); dump("23_tap3_btn")
    try:
        pg.locator("#rkmv-t2 .rkmv-pickb").first.click(); pg.wait_for_timeout(2600); dump("24_tap3_pick")
    except Exception as e:
        print("pick fail", str(e)[:160])
    pg.click("#rkmv-grid"); pg.wait_for_timeout(1200); dump("25_grid")
    print("\nERRS:", errs[:10])
    br.close()
