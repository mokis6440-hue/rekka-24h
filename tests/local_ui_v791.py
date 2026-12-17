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
    ctx=br.new_context(viewport={"width":393,"height":852},device_scale_factor=2,is_mobile=True,has_touch=True,permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},locale="ko-KR",user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(9000)
    # home: Naver preview in main monitor
    pg.screenshot(path=OUT+"/local-home.png")
    print("NV:", pg.evaluate("""()=>{const n=document.querySelector('.rkla-live-pane[data-pane="naver"] .rk-nv')||document.querySelector('.rk-nv'); if(!n)return null; const r=n.getBoundingClientRect(); const c=getComputedStyle(n); return {w:Math.round(r.width),h:Math.round(r.height),bg:c.backgroundColor,bd:c.borderWidth,html:n.innerHTML.slice(0,200)};}"""))
    # switch to 레키 TV
    pg.evaluate("()=>{ for(const x of document.querySelectorAll('.rkla-sw-btn')){ if(/레키 TV/.test(x.textContent)) x.click(); } }")
    pg.wait_for_timeout(3500)
    pg.screenshot(path=OUT+"/local-tv.png")
    tv = pg.evaluate("""()=>{
      const hd=document.querySelector('#rkla-live .rkla-live-hd'), tools=document.querySelector('#rkla-live .rkla-live-tools'), ctl=document.getElementById('rks13-ctl');
      const rect=e=>{if(!e)return null; const r=e.getBoundingClientRect(); return [Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom),Math.round(r.width),Math.round(r.height)];};
      const toolsR=rect(tools), ctlR=rect(ctl), hdR=rect(hd);
      const btns=[...document.querySelectorAll('#rkla-live .rkla-live-tool')].map(b=>{const r=b.getBoundingClientRect(); const c=getComputedStyle(b); return {w:Math.round(r.width),h:Math.round(r.height),br:c.borderRadius,bg:c.backgroundColor,txt:(b.textContent||'').trim()};});
      const tabs=[...document.querySelectorAll('.rkla-sw-btn')].map(b=>{const c=getComputedStyle(b); return {t:b.textContent.trim(), color:c.color, bg:c.backgroundImage.slice(0,40), on:b.classList.contains('on')};});
      // overlap between tools and ratio ctl
      let ov=null; if(toolsR&&ctlR){ ov = Math.max(0, Math.min(toolsR[2],ctlR[2]) - Math.max(toolsR[0],ctlR[0])); }
      let hdctl=null; if(hdR&&ctlR){ hdctl = Math.max(0, Math.min(hdR[2],ctlR[2]) - Math.max(hdR[0],ctlR[0])); }
      return {hd:hdR, tools:toolsR, ctl:ctlR, overlapToolsCtl:ov, overlapHdCtl:hdctl, hasRatio: document.getElementById('rkla-live').classList.contains('rk791-has-ratio'), btns, tabs};
    }""")
    print("TV:", json.dumps(tv, ensure_ascii=False)[:1600])
    print("ERR", errs[:5])
    br.close()
