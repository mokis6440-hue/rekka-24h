from playwright.sync_api import sync_playwright
import _pw, json
with sync_playwright() as p:
    br=_pw.launch(p,tries=20,wait=20)
    ctx=br.new_context(viewport={"width":393,"height":852},is_mobile=True,has_touch=True,
      user_agent="Mozilla/5.0 (Linux; Android 13) Chrome/124.0 Mobile Safari/537.36")
    pg=ctx.new_page(); logs=[]
    pg.on("pageerror", lambda e: logs.append("PAGEERROR "+str(e)[:200]))
    pg.on("console", lambda m: logs.append(m.type+": "+m.text[:200]) if m.type in ("error","warning") else None)
    pg.on("requestfailed", lambda r: logs.append("REQFAIL "+r.url[-60:]+" "+str(r.failure)))
    pg.goto("https://rekka24h.kr/rekka-24h/", wait_until="domcontentloaded"); pg.wait_for_timeout(9000)
    print("scripts:", pg.evaluate("()=>[].slice.call(document.querySelectorAll('script[src*=\"rk-mv\"]')).map(s=>s.src)"))
    print("mv:", pg.evaluate("()=>typeof window.rkMV723"), "flag:", pg.evaluate("()=>window.__rkMV723||0"))
    print("eager ver:", pg.evaluate("()=>{var s=[].slice.call(document.querySelectorAll('script[src*=\"rkb-eager\"]'));return s.map(x=>x.src)}"))
    print("logs:", json.dumps(logs[:10], ensure_ascii=False))
    br.close()
