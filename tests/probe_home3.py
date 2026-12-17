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
      const isVisible=(e)=>{const r=e.getBoundingClientRect(); return r.width>40&&r.height>30;};
      const out=[];
      document.querySelectorAll('.page *').forEach(e=>{ if(!isVisible(e)) return; const cs=getComputedStyle(e);
        if(cs.display==='none') return; const r=e.getBoundingClientRect();
        if(r.y<400 && r.height>60) out.push({id:e.id||'', cls:String(e.className||'').slice(0,46), y:Math.round(r.y), h:Math.round(r.height), w:Math.round(r.width)});
      });
      return out.slice(0,40);
    }"""),ensure_ascii=False,indent=0)[:4000])
    br.close()
