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
    pg.evaluate("()=>{const t=document.getElementById('rk-idle-tip'); if(t)t.remove();}")
    pg.wait_for_timeout(300)
    print("call open():", pg.evaluate("()=>{ try{ window.rkDaily.open(); }catch(e){return 'err '+e;} const s=document.getElementById('rkd-sheet'); return {hidden:s.hidden, disp:getComputedStyle(s).display}; }"))
    pg.wait_for_timeout(300)
    print("after open:", pg.evaluate("()=>{const s=document.getElementById('rkd-sheet'); return {hidden:s.hidden, disp:getComputedStyle(s).display, z:getComputedStyle(s).zIndex};}"))
    pg.evaluate("()=>window.rkDaily.close()")
    pg.wait_for_timeout(200)
    print("click badge:", pg.evaluate("()=>{ const b=document.getElementById('rkd-home'); b.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true})); const s=document.getElementById('rkd-sheet'); return {hidden:s.hidden}; }"))
    pg.wait_for_timeout(500)
    print("after click:", pg.evaluate("()=>{const s=document.getElementById('rkd-sheet'); const vs=document.getElementById('rk-vs'); return {sheetHidden:s.hidden, vsOpen: vs?!vs.hidden:null};}"))
    br.close()
