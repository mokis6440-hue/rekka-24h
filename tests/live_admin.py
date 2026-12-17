import os, time, json
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
OUT="/workspace/shots/v789"
from playwright.sync_api import sync_playwright
URL="https://mokis6440-hue.github.io/rekka-24h/?v=789&cb=%d"%int(time.time())
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox"])
    ctx=br.new_context(viewport={"width":440,"height":1000},device_scale_factor=2,is_mobile=True,has_touch=True,
      permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},
      user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:140]))
    pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(8000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove(); const t=document.getElementById('rk-idle-tip'); if(t)t.remove();}"); pg.wait_for_timeout(250)
    print("OPEN", pg.evaluate("()=>{ try{ return window.rkPublicOpen? String(window.rkPublicOpen({})) : 'none'; }catch(e){ return 'err '+e; } }"))
    pg.wait_for_timeout(6000)
    print("ROLES", pg.evaluate("()=>[...document.querySelectorAll('#rkpb-root .rkpb-roles button')].map(b=>b.textContent.trim())"))
    pg.evaluate("()=>{const bs=document.querySelectorAll('#rkpb-root .rkpb-roles button'); if(bs[2]) bs[2].click();}")
    pg.wait_for_timeout(300)
    print("WARN", pg.evaluate("""()=>{const w=document.getElementById('rk-adm-warn');
      return w?{on:w.classList.contains('on'), txt:w.innerText.replace(/\\n/g,' | ')}:null;}"""))
    pg.screenshot(path=os.path.join(OUT,"live-789-admin-warn.png"))
    pg.wait_for_timeout(1600)
    print("LOCK", pg.evaluate("""()=>{const s=document.getElementById('admin-sheet'), l=document.getElementById('adm-lock');
      return {sheetOpen: s?!s.hidden:null, lockShown: l?!l.hidden:null,
              admRoleOn: !!(document.querySelector('#rkpb-root .rkpb-roles button.on')||{}).textContent};}"""))
    print("ERR", errs[:4])
    br.close()
