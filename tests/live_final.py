import os, time, json
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
OUT="/workspace/shots/v789"
from playwright.sync_api import sync_playwright
URL="https://mokis6440-hue.github.io/rekka-24h/?v=789c&cb=%d"%int(time.time())
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    ctx=br.new_context(viewport={"width":440,"height":1000},device_scale_factor=2,is_mobile=True,has_touch=True,
      permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},
      user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:130]))
    pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(9000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove(); const t=document.getElementById('rk-idle-tip'); if(t)t.remove();}"); pg.wait_for_timeout(250)
    print("SYNC", pg.evaluate("()=>{ try{ return window.rkDaily && window.rkDaily.history? 'ok':'?' }catch(e){return 'err'} }"))
    print("MEM has ERP rule:", pg.evaluate("()=>window.rkMemSummary? String(window.rkMemSummary()).includes('계기판')||String(window.rkBizSummaryForAi()).includes('계기판'):null"))
    print("HOME badge:", pg.evaluate("()=>{const b=document.getElementById('rkd-home'); return b? b.innerText.replace('\\n',' · '):null;}"))
    pg.screenshot(path=os.path.join(OUT,"final-789-home.png"))
    pg.evaluate("()=>window.rkDaily.open()"); pg.wait_for_timeout(2600)
    print("SHEET:", pg.evaluate("""()=>{const v=document.getElementById('rkd-vid'); const s=document.getElementById('rkd-sheet');
      return {open:!s.hidden, play:v?(!v.paused&&v.currentTime>0):null, t:v?Math.round(v.currentTime*10)/10:null};}"""))
    pg.screenshot(path=os.path.join(OUT,"final-789-sheet.png"))
    pg.evaluate("()=>window.rkDaily.close()"); pg.wait_for_timeout(400)
    # 관리자 경고
    pg.evaluate("()=>{ try{ window.rkPublicOpen({}); }catch(e){} }"); pg.wait_for_timeout(5000)
    pg.evaluate("()=>{const bs=document.querySelectorAll('#rkpb-root .rkpb-roles button'); if(bs[2]) bs[2].click();}")
    pg.wait_for_timeout(400)
    print("WARN:", pg.evaluate("""()=>{const w=document.getElementById('rk-adm-warn'), v=document.getElementById('rkaw-v');
      return w?{on:w.classList.contains('on'), video: v?(!v.paused&&v.currentTime>=0):null,
                txt:w.innerText.replace(/\\n/g,' | ').slice(0,80)}:null;}"""))
    pg.screenshot(path=os.path.join(OUT,"final-789-admin3.png"))
    print("ERR", errs[:5])
    br.close()
