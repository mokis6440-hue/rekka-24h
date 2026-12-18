import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio'])
        ctx=await b.new_context(viewport={'width':440,'height':1000})
        pg=await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('https://rekka24h.kr/rekka-24h/?nogate=1&v=801w', wait_until='domcontentloaded', timeout=90000)
        await pg.wait_for_timeout(9000)
        c = await pg.evaluate("() => ({daily: !!window.rkDaily, date: window.rkDaily && rkDaily.data().date, bizLen: (typeof rkBizSummaryForAi==='function') ? String((()=>{try{return rkBizSummaryForAi()}catch(e){return 'ERR '+e}})()).length : -1})")
        print('NORMAL', json.dumps(c, ensure_ascii=False), 'ERRS', errs[:5])
        await b.close()
asyncio.run(main())
