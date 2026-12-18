import os, threading, http.server, socketserver, json
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
ROOT="/workspace/work/wt-v791"
from playwright.sync_api import sync_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*a,**k): super().__init__(*a,directory=ROOT,**k)
    def log_message(self,*a): pass
srv=socketserver.ThreadingTCPServer(("127.0.0.1",0),Q); srv.daemon_threads=True
PORT=srv.server_address[1]; threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":393,"height":852},is_mobile=True,has_touch=True,locale="ko-KR")
    ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort() if r.request.method=="POST" else r.continue_())
    pg=ctx.new_page()
    pg.goto("http://127.0.0.1:%d/index.html"%PORT,wait_until="domcontentloaded",timeout=90000)
    pg.wait_for_timeout(9000)
    print(pg.evaluate("""() => {
      var a=document.createElement('div'); a.id='synthA'; a.textContent='가짜겹침테스트A';
      a.style.cssText='position:fixed;left:60px;top:260px;width:180px;height:26px;color:#c00;font-size:14px;z-index:99999';
      var b=document.createElement('div'); b.id='synthB'; b.textContent='가짜겹침테스트B';
      b.style.cssText='position:fixed;left:130px;top:262px;width:180px;height:26px;color:#06c;font-size:14px;z-index:99999';
      var host=(window.rkInspector.activeScreen()||{}).el||document.body;
      host.appendChild(a); host.appendChild(b);
      var out={host:host.id||host.tagName, screen:(window.rkInspector.activeScreen()||{}).id};
      out.rects=[a.getBoundingClientRect().toJSON(), b.getBoundingClientRect().toJSON()];
      out.hitA=(document.elementFromPoint(100,272)||{}).id||(document.elementFromPoint(100,272)||{}).tagName;
      out.hitB=(document.elementFromPoint(200,272)||{}).id||(document.elementFromPoint(200,272)||{}).tagName;
      var rep=window.rkInspector.scan();
      out.counts=rep.counts; out.items=rep.items.filter(function(i){return i.type==='overlap';}).map(function(i){return i.label+' | '+i.detail;});
      return out;
    }"""))
    br.close()
