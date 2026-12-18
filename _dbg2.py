import asyncio, json
from playwright.async_api import async_playwright
URL='https://rekka24h.kr/rekka-24h/?nogate=1&v=801v'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio'])
        ctx=await b.new_context(viewport={'width':440,'height':1000}, user_agent='Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', is_mobile=True, has_touch=True)
        pg=await ctx.new_page(); errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL, wait_until='domcontentloaded', timeout=90000)
        await pg.wait_for_function("window.rkDaily && window.rkDaily.data().date==='2026-12-19'", timeout=40000)
        # early call (heavy modules maybe not loaded yet)
        r0 = await pg.evaluate("""() => { try { const v = window.rkBizSummaryForAi(); return {t: typeof v, isPromise: !!(v&&v.then), len: v&&v.length}; } catch(e) { return {err:String(e)}; } }""")
        print('EARLY', json.dumps(r0, ensure_ascii=False))
        for k in range(10):
            await pg.wait_for_timeout(1500)
            r = await pg.evaluate("""() => { try { const v = window.rkBizSummaryForAi(); return {t: typeof v, isPromise: !!(v&&v.then), len: v && v.length, has87: typeof v==='string' && v.includes('87노3018'), hasShush: typeof v==='string' && v.includes('쉿'), hooked: !!(window.rkBizSummaryForAi && window.rkBizSummaryForAi.__rkdHook)}; } catch(e) { return {err:String(e)}; } }""")
            print(k, json.dumps(r, ensure_ascii=False), flush=True)
            if r.get('has87'): break
        r2 = await pg.evaluate("""() => { try { const v = window.rkRtCtxNote(); return {t: typeof v, len: v && v.length, has87: typeof v==='string' && v.includes('87노3018')}; } catch(e) { return {err:String(e)}; } }""")
        print('RTC', json.dumps(r2, ensure_ascii=False))
        r3 = await pg.evaluate("""() => { try { const v = window.rkMemSummary(); return {t: typeof v, len: v && v.length, hasEdu: typeof v==='string' && v.includes('[레키 교육]'), has87: typeof v==='string' && v.includes('87노3018')}; } catch(e) { return {err:String(e)}; } }""")
        print('MEM', json.dumps(r3, ensure_ascii=False))
        print('ERRS', errs[:3])
        await b.close()
asyncio.run(main())
