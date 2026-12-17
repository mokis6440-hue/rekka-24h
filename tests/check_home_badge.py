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
    pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(6000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)
    pg.evaluate("()=>{const t=document.getElementById('rk-idle-tip'); if(t)t.remove();}")
    pg.wait_for_timeout(400)
    info=pg.evaluate("""()=>{const b=document.getElementById('rkd-home'); if(!b) return {home:false};
      const r=b.getBoundingClientRect(); const pane=b.parentElement.getBoundingClientRect();
      return {home:true, txt:b.innerText, box:{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)},
              pane:{x:Math.round(pane.x),y:Math.round(pane.y),w:Math.round(pane.width),h:Math.round(pane.height)},
              inside:(r.left>=pane.left-1&&r.right<=pane.right+1&&r.top>=pane.top-1&&r.bottom<=pane.bottom+1)}; }""")
    print(json.dumps(info,ensure_ascii=False), flush=True)
    pg.screenshot(path="/workspace/shots/v789/v789-home-badge2.png")
    # 배지 톡 → 시트
    pg.evaluate("()=>document.getElementById('rkd-home').click()")
    pg.wait_for_timeout(2500)
    st=pg.evaluate("""()=>{const s=document.getElementById('rkd-sheet'); const v=document.getElementById('rkd-vid');
      return {open: s&&!s.hidden, playing: v?(!v.paused&&v.currentTime>0):null, t:v?v.currentTime:null, w:v?v.videoWidth:null};}""")
    print("SHEET",json.dumps(st), flush=True)
    pg.screenshot(path="/workspace/shots/v789/v789-sheet-home2.png")
    print("ERR",errs[:3])
    br.close()
