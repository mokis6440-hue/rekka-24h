import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT="/workspace/work/v789-rekki"; ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL="http://127.0.0.1:%d/index.html?v=789e&cb=%d"%(srv.server_address[1],int(time.time()))
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":440,"height":1000},device_scale_factor=2,is_mobile=True,has_touch=True,
        permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
    pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(7000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ try{ openCalculator(); }catch(e){} }"); pg.wait_for_timeout(3200)
    print(json.dumps(pg.evaluate("""()=>{
      const tabs=[...document.querySelectorAll('.rkc789-tab')].map(b=>b.textContent);
      const g={}; document.querySelectorAll('.rkc789-page').forEach(x=>g[x.getAttribute('data-p')]=x.children.length);
      const opt=document.querySelector('.rkc789-page[data-p=opt]');
      const q=document.getElementById('c-quick');
      return {tabs, pages:g, quickIn: q&&q.closest('.rkc789-page')?q.closest('.rkc789-page').getAttribute('data-p'):null,
              optText: opt?opt.innerText.slice(0,80):null};}"""),ensure_ascii=False))
    for k,f in [('calc','t3-p1.png'),('opt','t3-p21.png'),('fee','t3-p22.png')]:
        pg.evaluate("(k)=>window.rkCalcTab(k)",k); pg.wait_for_timeout(800)
        pg.screenshot(path="/workspace/shots/v789/"+f)
    print("ERR",errs[:3])
    br.close()
