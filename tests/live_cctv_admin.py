import os, time, json
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
OUT="/workspace/shots/v789"; os.makedirs(OUT,exist_ok=True)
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
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(250)
    # CCTV
    pg.evaluate("()=>{ if(window.rkCctvOpen) rkCctvOpen({}); }")
    pg.wait_for_timeout(7000)
    pg.evaluate("()=>{const t=document.getElementById('rk-idle-tip'); if(t)t.remove(); const b=document.getElementById('cctv-more'); if(b) b.classList.add('show','hot');}")
    pg.wait_for_timeout(600)
    el=pg.query_selector('#cctv-mapbox')
    el.scroll_into_view_if_needed(); pg.wait_for_timeout(500)
    el.screenshot(path=os.path.join(OUT,"live-789-cctv-map2.png"))
    print("CCTV", json.dumps(pg.evaluate("""()=>{const b=document.getElementById('cctv-more'),m=document.getElementById('cctv-map');
      const br=b.getBoundingClientRect(), mr=m.getBoundingClientRect();
      return {belowMap:br.y>=mr.bottom-1, moreY:Math.round(br.y), moreH:Math.round(br.height), mapB:Math.round(mr.bottom)};}"""),ensure_ascii=False))
    # 관리자 경고 — 공개 관제
    pg.evaluate("()=>{ try{ rkCctvClose&&rkCctvClose(); }catch(e){} }")
    pg.wait_for_timeout(800)
    opened = pg.evaluate("()=>{ const f=window.rkPubOpen||window.rkPub; try{ if(typeof f==='function'){ f(); return 'called'; } }catch(e){ return 'err'; } return 'none'; }")
    print("PUB", opened)
    pg.wait_for_timeout(5000)
    role = pg.evaluate("""()=>{const bs=document.querySelectorAll('#rkpb-root .rkpb-roles button');
      return [...bs].map(b=>b.textContent.trim());}""")
    print("ROLES", role)
    if role:
        pg.evaluate("""()=>{const bs=document.querySelectorAll('#rkpb-root .rkpb-roles button'); if(bs[2]) bs[2].click();}""")
        pg.wait_for_timeout(400)
        warn = pg.evaluate("""()=>{const w=document.getElementById('rk-adm-warn');
          return w?{on:w.classList.contains('on'), txt:w.innerText.replace('\\n',' | ')}:null;}""")
        print("WARN", json.dumps(warn,ensure_ascii=False))
        pg.screenshot(path=os.path.join(OUT,"live-789-admin-warn.png"))
        pg.wait_for_timeout(1500)
        lock = pg.evaluate("""()=>{const s=document.getElementById('admin-sheet'), l=document.getElementById('adm-lock');
          return {sheet: s?!s.hidden:null, lock: l?!l.hidden:null};}""")
        print("LOCK", lock)
    print("ERR",errs[:4])
    br.close()
