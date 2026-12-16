import functools, http.server, json, os, socketserver, threading
from playwright.sync_api import sync_playwright
import _pw
BASE = os.path.dirname(os.path.abspath(__file__))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class T(socketserver.ThreadingTCPServer):
    allow_reuse_address=True; daemon_threads=True
srv=T(("127.0.0.1",0), functools.partial(Q, directory=BASE)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL="http://127.0.0.1:%d/index.html"%srv.server_address[1]
PICK="""()=>{

 function at(x,y){ return document.elementsFromPoint(x,y).slice(0,6).map(function(e){ var cs=getComputedStyle(e); return (e.tagName+'#'+(e.id||'')+'.'+(typeof e.className==='string'?e.className.slice(0,40):''))+' z='+cs.zIndex+' p='+cs.position; }); }
 return {p620: at(196,620), p640: at(196,640), p700: at(130,700)};
}"""
with sync_playwright() as p:
    br=_pw.launch(p)
    ctx=br.new_context(viewport={"width":393,"height":852}, is_mobile=True, has_touch=True,
      user_agent="Mozilla/5.0 (Linux; Android 13) Chrome/124.0 Mobile Safari/537.36",
      geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
    pg=ctx.new_page(); pg.goto(URL, wait_until="domcontentloaded"); pg.wait_for_timeout(4500)
    if pg.locator("#rkp-later").count():
        try: pg.click("#rkp-later")
        except Exception: pass
    pg.wait_for_timeout(400)
    pg.evaluate("()=>{ window.rkMV723.set('bottom-full','talk'); }"); pg.wait_for_timeout(2600)
    print(json.dumps(pg.evaluate(PICK), ensure_ascii=False, indent=1)[:2200])
    br.close()
