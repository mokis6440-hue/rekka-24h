import os, time, json
ENV={**os.environ,"LD_LIBRARY_PATH":"/workspace/.local/chromelibs","PLAYWRIGHT_BROWSERS_PATH":"/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
BASE="https://rekka24h.kr/rekka-24h/"; CB=int(time.time())
LOCAL=open("/workspace/work/wt-v791/assets/rk-inspector-v791.js").read()
with sync_playwright() as p:
    br=p.chromium.launch(env=ENV,args=["--no-sandbox"])
    for tag,vp in [("pc",{"width":1280,"height":800}),("mobile",{"width":393,"height":852})]:
        ctx=br.new_context(viewport=vp, device_scale_factor=2, is_mobile=(tag=="mobile"), has_touch=(tag=="mobile"), locale="ko-KR")
        ctx.route("**/rekka-ai-proxy.mokis6440.workers.dev/**", lambda r: r.abort() if r.request.method=="POST" else r.continue_())
        ctx.route("**/assets/rk-inspector-v791.js*", lambda r: r.fulfill(status=200, content_type="application/javascript", body=LOCAL))
        pg=ctx.new_page()
        pg.goto(BASE+"?v=791d&cb=%d"%CB, wait_until="domcontentloaded", timeout=120000)
        pg.wait_for_timeout(10000)
        pg.evaluate("""() => { var d=document.getElementById('rk-perm'); if(d&&d.parentNode) d.parentNode.removeChild(d);
                               ['rk-boot-veil','rk791-insp'].forEach(function(i){var x=document.getElementById(i); if(x&&x.parentNode) x.parentNode.removeChild(x);}); }""")
        for st in ("folders","fan","multi"):
            pg.evaluate("(s)=>window.rklaSetStyle(s)", st)
            pg.wait_for_timeout(2400)
            rep=pg.evaluate("() => window.rkInspector.scan()")
            ov=[i for i in rep["items"] if i["type"]=="overlap"]
            print(tag, st, "ver", rep["ver"], "overlaps", len(ov), json.dumps([o["label"] for o in ov], ensure_ascii=False), flush=True)
        ctx.close()
    br.close()
