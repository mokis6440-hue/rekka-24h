import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT="/workspace/work/v789-rekki"; ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL="http://127.0.0.1:%d/index.html?v=789&cb=%d"%(srv.server_address[1],int(time.time()))
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    ctx=br.new_context(viewport={"width":440,"height":1000},device_scale_factor=2,is_mobile=True,has_touch=True,
        permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
    pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(7000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ document.getElementById('rk-idle-tip')&&document.getElementById('rk-idle-tip').remove(); window.rkAdminWarn(); }")
    pg.wait_for_timeout(700)
    print(json.dumps(pg.evaluate("""()=>{const w=document.getElementById('rk-adm-warn'), v=document.getElementById('rkaw-v');
      const cs=w?getComputedStyle(w):null; const vr=v?v.getBoundingClientRect():null;
      return {on:w?w.classList.contains('on'):null, txt:w?w.innerText.replace(/\\n/g,' | '):null,
              video: v?{playing:!v.paused&&v.currentTime>0,t:Math.round(v.currentTime*10)/10,w:v.videoWidth,h:Math.round(vr.height)}:null,
              shadow:cs?cs.boxShadow.slice(0,60):null, anim:cs?cs.animationName:null};}"""),ensure_ascii=False))
    pg.screenshot(path="/workspace/shots/v789/v789-admin-warn2.png")
    print("ERR",errs[:3])
    br.close()
