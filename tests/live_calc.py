import os, time, json
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
URL="https://mokis6440-hue.github.io/rekka-24h/?v=789c&cb=%d"%int(time.time())
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":440,"height":1000},device_scale_factor=2,is_mobile=True,has_touch=True,
      permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},
      user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
    pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(8000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ try{ openCalculator(); }catch(e){} }"); pg.wait_for_timeout(3500)
    print(json.dumps(pg.evaluate("""()=>{
      const q=document.getElementById('c-quick'); const r=q?q.getBoundingClientRect():null;
      const fb=document.querySelector('#fold-view .sheet-fb');
      return {quickY:r?Math.round(r.y):null, quickH:r?Math.round(r.height):null,
              fbPos: fb?getComputedStyle(fb).position:null, fbY: fb?Math.round(fb.getBoundingClientRect().y):null};}"""),ensure_ascii=False))
    pg.screenshot(path="/workspace/shots/v789/live-calc.png")
    print("ERR",errs[:3])
    br.close()
