import os, time, json, threading, functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT="/workspace/work/wt-v791"; OUT="/workspace/shots/v791"
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL="http://127.0.0.1:%d/index.html?v=791&cb=%d"%(srv.server_address[1],int(time.time()))
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    def run(admin):
        ctx=br.new_context(viewport={"width":393,"height":852},device_scale_factor=2,is_mobile=True,has_touch=True,permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},locale="ko-KR",user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
        pg=ctx.new_page(); errs=[]
        pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
        pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(8000)
        pg.evaluate("()=>{var g=document.getElementById('rk-gate'); if(g) g.hidden=true; document.body.classList.remove('rk-gate-on'); rkVsOpen();}")
        pg.wait_for_timeout(1500); pg.evaluate("()=>{var d=document.getElementById('rk-perm'); if(d) d.remove();}"); pg.wait_for_timeout(3500)
        pg.evaluate("(a)=>{ if(a) localStorage.setItem('rk_admin_key_v1','4984'); else localStorage.removeItem('rk_admin_key_v1'); }", admin)
        q = "레키야, 지금 화면 점검해 봐" if admin else "화면 점검해 봐"
        pg.fill("#vt-in", q)
        pg.press("#vt-in","Enter")
        pg.wait_for_timeout(2000)
        res = pg.evaluate("""()=>{ const c=document.getElementById('rk791-insp'); return {cardOn: c?c.classList.contains('on'):false, cardTxt:(c&&c.innerText||'').slice(0,90),
          vt:(document.getElementById('vt-body')||{}).innerText.slice(-160), q: (window.rkInspector?window.rkInspector.queue().length:0)}; }""")
        pg.screenshot(path=OUT+("/local-flow-admin.png" if admin else "/local-flow-cust.png"))
        print("ADMIN" if admin else "CUST", json.dumps(res, ensure_ascii=False)[:500], "errs", errs[:2])
        ctx.close()
    run(True)
    run(False)
    br.close()
