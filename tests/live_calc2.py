import os, time, json
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
URL="https://mokis6440-hue.github.io/rekka-24h/?v=789e&cb=%d"%int(time.time())
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":440,"height":1000},device_scale_factor=2,is_mobile=True,has_touch=True,
      permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},
      user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:120]))
    pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(9000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ try{ openCalculator(); }catch(e){} }"); pg.wait_for_timeout(3500)
    print(json.dumps(pg.evaluate("""()=>{
      const tabs=[...document.querySelectorAll('.rkc789-tab')].map(b=>b.textContent);
      const pages={}; document.querySelectorAll('.rkc789-page').forEach(g=>pages[g.getAttribute('data-p')]=g.children.length);
      const q=document.getElementById('c-quick'); const r=q?q.getBoundingClientRect():null;
      const fee=document.getElementById('fee');
      return {tabs, pages, quickY:r?Math.round(r.y):null, quickH:r?Math.round(r.height):null,
              feePage: fee && fee.closest('.rkc789-page') ? fee.closest('.rkc789-page').getAttribute('data-p') : null};}"""),ensure_ascii=False))
    pg.screenshot(path="/workspace/shots/v789/live-calc-p1.png")
    pg.evaluate("()=>window.rkCalcTab('fee')"); pg.wait_for_timeout(900)
    pg.screenshot(path="/workspace/shots/v789/live-calc-p21.png")
    pg.evaluate("()=>window.rkCalcTab('guide')"); pg.wait_for_timeout(900)
    print("guide ok:", pg.evaluate("()=>{const g=document.querySelector('.rkc789-page[data-p=guide]'); return g? g.innerText.slice(0,60):null;}"))
    pg.screenshot(path="/workspace/shots/v789/live-calc-p22.png")
    print("ERR",errs[:4])
    br.close()
