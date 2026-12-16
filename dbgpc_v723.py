import functools, http.server, json, os, socketserver, threading
from playwright.sync_api import sync_playwright
import _pw
BASE=os.path.dirname(os.path.abspath(__file__))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
class T(socketserver.ThreadingTCPServer):
    allow_reuse_address=True; daemon_threads=True
srv=T(("127.0.0.1",0), functools.partial(Q, directory=BASE)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL="http://127.0.0.1:%d/index.html"%srv.server_address[1]
G="""()=>{
 function R(s){ var e=typeof s==='string'?document.querySelector(s):s; if(!e) return null; var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]; }
 var g=document.getElementById('rk-gate');
 var out={cls:g.className, stage:R('.gt-stage'), scr:R('#gt-scr'), tv:R('#rk-tv611'), t2:R('#rkmv-t2'), pick:R('#rkmv-t2 .rkmv-pick'), bot:R('#rkmv-bot'), top:R('.gt-top'), wall:R('.gt-wall'), hd:R('#rkmv-hd-b')};
 out.st=window.rkMV723.state();
 out.tvs=(function(){ try { return window.rkTV611.state(); } catch(e){ return String(e); } })();
 return out;
}"""
with sync_playwright() as p:
    br=_pw.launch(p)
    ctx=br.new_context(viewport={"width":1280,"height":800})
    pg=ctx.new_page(); pg.goto(URL, wait_until="domcontentloaded"); pg.wait_for_timeout(5000)
    if pg.locator("#rkp-later").count():
        try: pg.click("#rkp-later")
        except Exception: pass
    pg.wait_for_timeout(600)
    print("BASE:", json.dumps(pg.evaluate(G), ensure_ascii=False)[:800])
    pg.locator('#gt-pages .gt-ch[data-k="cctv"]').first.click(); pg.wait_for_timeout(2600)
    print("TAP1:", json.dumps(pg.evaluate(G), ensure_ascii=False)[:800])
    pg.evaluate("()=>window.rkMV723.set('bottom-full','fee')"); pg.wait_for_timeout(2600)
    print("STEP2:", json.dumps(pg.evaluate(G), ensure_ascii=False)[:900])
    pg.evaluate("()=>window.rkMV723.set('top-2split')"); pg.wait_for_timeout(900)
    print("STEP3:", json.dumps(pg.evaluate(G), ensure_ascii=False)[:900])
    br.close()
