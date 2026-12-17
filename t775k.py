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
    br=pw.chromium.launch(args=["--no-sandbox","--disable-dev-shm-usage","--autoplay-policy=no-user-gesture-required"],env=ENV)
    ctx=br.new_context(viewport={"width":393,"height":852},locale="ko-KR",device_scale_factor=2,
        geolocation={"latitude":37.3904,"longitude":126.8742},permissions=["geolocation"],has_touch=True,is_mobile=True)
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror",lambda e: errs.append(str(e)))
    pg.goto(URL,wait_until="domcontentloaded",timeout=60000); pg.wait_for_timeout(5000)
    pg.evaluate("() => { try { rkCctvOpen({lat:37.3904, lng:126.8742, label:'시흥시 목감동'}); } catch(e){} }")
    pg.wait_for_timeout(1500)
    for _ in range(20):
        if pg.evaluate("() => (window.rkCctv && rkCctv.items) ? rkCctv.items.length : 0")>=4: break
        pg.wait_for_timeout(1000)
    pg.wait_for_timeout(8000)
    print(json.dumps(pg.evaluate("""() => {
      const p=document.getElementById('cctv-player'), st=document.getElementById('cctv-stage'), v=document.getElementById('cctv-video');
      const cs=getComputedStyle(st);
      return {varAr:p.style.getPropertyValue('--rkc-ar'), cls:p.className, arCss:cs.aspectRatio, h:cs.height,
              vw:v.videoWidth, vh:v.videoHeight, hasFn:typeof window.rkV775, err:null};
    }"""),ensure_ascii=False))
    print("ERR",errs[:5])
    br.close()
