import os, time, json
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
OUT="/workspace/shots/v791"
URL="https://rekka24h.kr/rekka-24h/?v=791&cb=%d"%int(time.time())
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox","--autoplay-policy=no-user-gesture-required"])
    ctx=br.new_context(viewport={"width":393,"height":852},device_scale_factor=2,is_mobile=True,has_touch=True,permissions=["geolocation","camera","microphone"],geolocation={"latitude":37.3345,"longitude":126.8636},locale="ko-KR",user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg=ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(URL,wait_until="domcontentloaded",timeout=90000); pg.wait_for_timeout(9000)
    # YouTube text-only mini card fixer check (DOM-level)
    yt = pg.evaluate("""()=>{
      const c=document.createElement('div'); c.className='rkux-cell'; c.setAttribute('data-uxk','yt'); c.style.cssText='position:fixed;left:10px;top:300px;width:180px;height:100px;z-index:99999;background:#0c1e33';
      c.innerHTML='<span class="rkux-cell-bd"><div class="rkux-tx"><b>유튜브</b><span>영상 · 검색</span><small>톡 하면 열림</small></div></span>';
      document.body.appendChild(c);
      window.rkMini790(); const h=c.querySelector('.rkux-cell-bd').innerHTML; c.remove(); return h.slice(0,220);
    }""")
    print("YT-CARD:", yt)
    # open chat room for clean greet chips screenshot
    pg.evaluate("()=>{var g=document.getElementById('rk-gate'); if(g) g.hidden=true; document.body.classList.remove('rk-gate-on'); try{ if(window.rkVsOpen) rkVsOpen(); }catch(e){} }")
    pg.wait_for_timeout(1500); pg.evaluate("()=>{var d=document.getElementById('rk-perm'); if(d) d.remove();}"); pg.wait_for_timeout(4500)
    # dismiss nudge toast if any
    pg.evaluate("""()=>{ try{ const n=document.getElementById('rk-nudge'); if(n&&n.classList.contains('on')){ const x=n.querySelector('button,.rn-x,.rk-nudge-x'); if(x) x.click(); } }catch(e){} }""")
    pg.wait_for_timeout(900)
    # if still visible, hide nudge for clean screenshot
    pg.evaluate("()=>{ try{ const n=document.getElementById('rk-nudge'); if(n) n.style.display='none'; }catch(e){} }")
    pg.wait_for_timeout(300)
    pg.screenshot(path=OUT+"/live-room-chips.png")
    # admin broken detection on live
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){} }")
    chk = pg.evaluate("""()=>{
      const box=document.createElement('div'); box.id='rk791-testbad'; box.style.cssText='position:fixed;left:20px;top:400px;z-index:99999';
      box.innerHTML='<span style="display:block;width:120px;height:20px;overflow:hidden;">이 글자는 아주 길어서 넘쳐서 잘릴 것입니다</span><span style="position:absolute;left:0;top:0;width:120px;">겹치는 글자 테스트</span><button style="width:40px;height:20px;overflow:hidden;white-space:nowrap;display:block;">아주 긴 버튼 글씨 잘림</button>';
      (document.getElementById('rk-vs')||document.body).appendChild(box);
      const r=window.rkInspector.scan();
      box.remove(); return r.counts;
    }""")
    print("BROKEN-SCAN:", json.dumps(chk))
    # real admin command via input
    pg.fill("#vt-in", "레키야, 지금 화면 점검해 봐"); pg.press("#vt-in","Enter"); pg.wait_for_timeout(1800)
    print("ADMIN:", pg.evaluate("()=>{const c=document.getElementById('rk791-insp'); return c&&c.classList.contains('on')?c.innerText.slice(0,90):'off';}"))
    pg.screenshot(path=OUT+"/live-admin-check.png")
    print("ERRS:", errs[:4])
    br.close()
