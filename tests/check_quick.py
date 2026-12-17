import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT="/workspace/work/v789-rekki"; ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL="http://127.0.0.1:%d/index.html?v=789c&cb=%d"%(srv.server_address[1],int(time.time()))
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":440,"height":1000},device_scale_factor=2,is_mobile=True,has_touch=True,
        permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
    pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(6500)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ try{ openCalculator(); }catch(e){} }"); pg.wait_for_timeout(3000)
    print(json.dumps(pg.evaluate("""()=>{
      const q=document.getElementById('c-quick'); const r=q?q.getBoundingClientRect():null;
      const fb=document.querySelector('#fold-view[data-panel="calc"] .sheet-fb');
      const fbr=fb?fb.getBoundingClientRect():null;
      const openDs=[...document.querySelectorAll('#fold-view[data-panel="calc"] details')].filter(d=>d.open)
        .map(d=>(d.querySelector('summary')||{}).textContent.trim().slice(0,16));
      return {quick:{y:r?Math.round(r.y):null,h:r?Math.round(r.height):null},
              quickOpen: [...document.querySelectorAll('#fold-view details')].filter(d=>d.open && /빠른 선택/.test((d.querySelector('summary')||{}).textContent||'')).length,
              openDs, fb:{pos:fb?getComputedStyle(fb).position:null, y:fbr?Math.round(fbr.y):null}};}"""),ensure_ascii=False))
    pg.screenshot(path="/workspace/shots/v789/calc-quick.png")
    print("ERR",errs[:3])
    br.close()
