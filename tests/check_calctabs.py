import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT="/workspace/work/v789-rekki"; ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Q,directory=ROOT)); threading.Thread(target=srv.serve_forever,daemon=True).start()
URL="http://127.0.0.1:%d/index.html?v=789c&cb=%d"%(srv.server_address[1],int(time.time()))
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":440,"height":1000},device_scale_factor=2,is_mobile=True,has_touch=True,
        permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:130]))
    pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(7000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)
    # 사용 설명서 → 계산기 패널 열기
    opened = pg.evaluate("()=>{ try{ if(window.openBfGuide) openBfGuide('calc'); if(window.rkFoldOpen) rkFoldOpen('calc'); if(window.openCalculator) openCalculator(); return true; }catch(e){ return 'err '+e; } }")
    pg.wait_for_timeout(3000)
    st = pg.evaluate("""()=>{const p=document.getElementById('fold-view'); const t=document.querySelectorAll('.rkc789-tab');
      const pgs={}; document.querySelectorAll('.rkc789-page').forEach(g=>{pgs[g.getAttribute('data-p')]=g.children.length;});
      return {panel: p?p.getAttribute('data-p'):null, tabs:[...t].map(b=>b.textContent), pages:pgs,
              fbIn: (()=>{const f=document.querySelector('#fold-view[data-panel="calc"] .sheet-fb'); if(!f) return null;
                     const r=f.getBoundingClientRect(); const pgEl=f.closest('.rkc789-page');
                     return {page: pgEl?pgEl.getAttribute('data-p'):null, pos:getComputedStyle(f).position, y:Math.round(r.y)};})()};}""")
    print(json.dumps(st,ensure_ascii=False))
    pg.screenshot(path="/workspace/shots/v789/calc-p1.png")
    for k,f in [("fee","calc-p21.png"),("guide","calc-p22.png")]:
        pg.evaluate("(k)=>window.rkCalcTab(k)", k)
        pg.wait_for_timeout(700)
        pg.screenshot(path="/workspace/shots/v789/"+f)
    print("ERR", errs[:4])
    br.close()
