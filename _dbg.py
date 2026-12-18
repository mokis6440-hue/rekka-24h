import asyncio, json
from playwright.async_api import async_playwright
URL='https://rekka24h.kr/rekka-24h/?nogate=1&v=801u'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio'])
        ctx=await b.new_context(viewport={'width':440,'height':1000})
        pg=await ctx.new_page()
        await pg.goto(URL, wait_until='domcontentloaded', timeout=90000)
        await pg.wait_for_function("window.rkDaily && window.rkDaily.data().date==='2026-12-19'", timeout=40000)
        r = await pg.evaluate("""() => {
          const out = {};
          try { const v = window.rkBizSummaryForAi(); out.type = typeof v; out.len = v && v.length; out.head = String(v).slice(0,200); out.tail = String(v).slice(-200); }
          catch (e) { out.err = String(e); out.stack = e && e.stack ? String(e.stack).slice(0,800) : ''; }
          return out;
        }""")
        print(json.dumps(r, ensure_ascii=False)[:2000])
        r2 = await pg.evaluate("""() => { try { const v = window.rkRtCtxNote(); return {len: v.length, tail: v.slice(-200)}; } catch(e) { return {err: String(e), stack: e.stack && e.stack.slice(0,500)}; } }""")
        print(json.dumps(r2, ensure_ascii=False)[:1200])
        await b.close()
asyncio.run(main())
