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
    br=pw.chromium.launch(args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"],env=ENV)
    ctx=br.new_context(viewport={"width":393,"height":852},locale="ko-KR",device_scale_factor=2,
        geolocation={"latitude":37.3904,"longitude":126.8742},permissions=["geolocation"],has_touch=True,is_mobile=True)
    pg=ctx.new_page(); pg.goto(URL,wait_until="domcontentloaded",timeout=60000); pg.wait_for_timeout(5000)
    pg.evaluate("() => { try { rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'}); } catch(e){} }")
    pg.wait_for_timeout(1500)
    for _ in range(25):
        if pg.evaluate("() => (window.rkCctv && rkCctv.items) ? rkCctv.items.length : 0")>=4: break
        pg.wait_for_timeout(1000)
    pg.wait_for_timeout(12000)
    print(json.dumps(pg.evaluate("""() => {
      const out=[];
      document.querySelectorAll('#cctv-sheet video').forEach(v=>{
        if(!v.videoWidth) return;
        const b=v.getBoundingClientRect();
        out.push({id:v.id||v.className, vw:v.videoWidth, vh:v.videoHeight, ar:+(v.videoWidth/v.videoHeight).toFixed(3),
                  fw:+b.width.toFixed(1), fh:+b.height.toFixed(1), far:+(b.width/b.height).toFixed(3)});
      });
      return out;
    }"""),ensure_ascii=False,indent=1))
    br.close()
