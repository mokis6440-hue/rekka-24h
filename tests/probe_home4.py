import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT="/workspace/work/v789-rekki"; ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL="http://127.0.0.1:%d/index.html?v=789&cb=%d"%(srv.server_address[1],int(time.time()))
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":440,"height":1000},device_scale_factor=1,is_mobile=True,has_touch=True,
        permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(6000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)
    print(json.dumps(pg.evaluate("""()=>{
      const els=document.elementFromPoint(40,180), e2=document.elementFromPoint(70,200), e3=document.elementFromPoint(215,190);
      const path=(e)=>{const o=[];while(e&&e!==document.body){o.unshift((e.id?'#'+e.id:e.tagName.toLowerCase())+((typeof e.className==='string'&&e.className)?('.'+e.className.trim().split(/\\s+/).slice(0,3).join('.')):''));e=e.parentElement;}return o.join(' > ');};
      return {at40180: els?path(els):null, at70200: e2?path(e2):null, at215190: e3?path(e3):null};
    }"""),ensure_ascii=False,indent=1)[:2500])
    br.close()
