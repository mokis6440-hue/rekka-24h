import functools, http.server, os, socketserver, threading, time, json
from playwright.sync_api import sync_playwright
BASE = os.path.dirname(os.path.abspath(__file__))
OUT = "/workspace/shots/v655/probe"; os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}

def serve():
    h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=BASE)
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.TCPServer(("127.0.0.1", 0), h)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return "http://127.0.0.1:%d/index.html" % srv.server_address[1]

url = serve()
with sync_playwright() as p:
    b = p.chromium.launch(env=ENV, args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--disable-dev-shm-usage"])
    ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True, locale="ko-KR")
    pg = ctx.new_page()
    pg.route("**/*", lambda r: r.continue_() if "127.0.0.1" in r.request.url else r.abort())
    pg.goto(url, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(3500)
    print(pg.evaluate("""()=>{
      var g=document.getElementById('rk-gate'); var bb=document.getElementById('rk-gate-back');
      var out={gateHidden:g?g.hidden:null, backHidden:bb?bb.hidden:null, backCls:bb?bb.className:null,
        backDisp: bb?getComputedStyle(bb).display:null, bodyCls:document.body.className};
      g.hidden=true;
      return out;
    }"""))
    pg.wait_for_timeout(800)
    print(pg.evaluate("""()=>{
      var bb=document.getElementById('rk-gate-back'); var mic=document.getElementById('rk-all-mic');
      var r=bb?bb.getBoundingClientRect():null; var m=mic?mic.getBoundingClientRect():null;
      return {backHidden:bb.hidden, backDisp:getComputedStyle(bb).display, backRect:r?r.toJSON():null,
        micDisp: mic?getComputedStyle(mic).display:null, micRect:m?m.toJSON():null, bodyCls:document.body.className};
    }"""))
    pg.screenshot(path=OUT+"/state0.png")
    b.close()
