import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio'])
        ctx=await b.new_context(viewport={'width':440,'height':1000})
        pg=await ctx.new_page()
        await pg.goto('https://rekka24h.kr/rekka-24h/?nogate=1&v=801v', wait_until='domcontentloaded', timeout=90000)
        await pg.wait_for_function("window.rkDaily", timeout=40000)
        r = await pg.evaluate("""() => { const out={};
          for (const n of ['rkRtFetchSecret','rkBizSummaryForAi']) { const f=window[n]; out[n]={t:typeof f, own:Object.prototype.hasOwnProperty.call(f,'__rkb'), hasin:'__rkb' in f, hook: f&&f.__rkdHook, str:String(f).slice(0,90)}; }
          return out; }""")
        print(json.dumps(r, ensure_ascii=False)[:1500])
        await b.close()
asyncio.run(main())
