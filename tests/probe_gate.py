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
      const g=document.getElementById('rk-gate');
      const pill=document.getElementById('rkd-pill');
      const h3=document.getElementById('rkh3')||document.querySelector('.rkh3')||document.body.querySelector('[id^=rkh3]');
      const r=(e)=>e?{y:Math.round(e.getBoundingClientRect().y),h:Math.round(e.getBoundingClientRect().height),w:Math.round(e.getBoundingClientRect().width),disp:getComputedStyle(e).display}:null;
      return {gate:r(g), gateHidden:g?g.hidden:null, pill:r(pill), pillInGate: !!(g&&pill&&g.contains(pill)),
        home3: r(document.querySelector('#rkh3-wins')||document.querySelector('#rk-home3')||document.querySelector('.rkh3')),
        firstScreen: (document.querySelector('.rkh3-2d,.rkh3-win,#rkh3-pf')||{}).id||'',
        bodyFirst: [...document.body.children].slice(0,8).map(e=>e.id||e.className).join('|')};
    }"""),ensure_ascii=False))
    pg.screenshot(path="/workspace/shots/v789/v789-home.png")
    br.close()
