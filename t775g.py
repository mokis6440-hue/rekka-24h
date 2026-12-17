import functools,http.server,json,os,socketserver,threading
from playwright.sync_api import sync_playwright
BASE=os.path.dirname(os.path.abspath(__file__))
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
class S(socketserver.ThreadingTCPServer):
    allow_reuse_address=True; daemon_threads=True
srv=S(("127.0.0.1",0),functools.partial(Q,directory=BASE)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL="http://127.0.0.1:%d/index.html"%srv.server_address[1]
with sync_playwright() as pw:
    br=pw.chromium.launch(args=["--no-sandbox"],env=ENV)
    ctx=br.new_context(viewport={"width":393,"height":852},locale="ko-KR",device_scale_factor=2,
        geolocation={"latitude":37.3904,"longitude":126.8742},permissions=["geolocation"],has_touch=True,is_mobile=True)
    pg=ctx.new_page(); pg.goto(URL,wait_until="domcontentloaded",timeout=60000); pg.wait_for_timeout(5000)
    pg.evaluate("() => { try { rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'}); } catch(e){} }")
    pg.wait_for_timeout(3000)
    out=pg.evaluate("""() => {
      const card=document.querySelector('#cctv-sheet .rg-card');
      const bar=card.querySelector('.rk-read-bar'), chip=card.querySelector('.rktog-chip');
      return {bar: bar? bar.outerHTML.slice(0,700):null, chip: chip? chip.outerHTML.slice(0,400):null};
    }""")
    print(json.dumps(out,ensure_ascii=False,indent=1))
    br.close()
