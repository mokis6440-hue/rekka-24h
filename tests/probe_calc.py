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
    ctx=br.new_context(viewport={"width":440,"height":1000},is_mobile=True,has_touch=True,
        permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(6000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ try{ if(window.openCalculator) openCalculator(); }catch(e){} }"); pg.wait_for_timeout(2500)
    print(json.dumps(pg.evaluate("""()=>{
      const vis=(e)=>{if(!e) return null; const r=e.getBoundingClientRect(); const cs=getComputedStyle(e);
        return {w:Math.round(r.width),h:Math.round(r.height),disp:cs.display,vis:cs.visibility,op:cs.opacity};};
      const q=document.getElementById('c-quick');
      const sign=[...document.querySelectorAll('button,a')].filter(b=>/손글씨|서명/.test(b.textContent||''));
      return {quick: vis(q), pfq: vis(document.querySelector('#c-quick .pfq')),
              quickParent: q? (q.closest('details')? (q.closest('details').querySelector('summary')||{}).textContent : 'none') : null,
              signBtns: sign.map(b=>({t:(b.textContent||'').trim().slice(0,20), v:vis(b)})),
              sections: [...document.querySelectorAll('#fold-view details > summary')].map(s=>(s.textContent||'').trim().slice(0,24)).slice(0,10)};
    }"""),ensure_ascii=False))
    br.close()
