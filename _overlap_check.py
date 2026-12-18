# -*- coding: utf-8 -*-
import asyncio, json
from playwright.async_api import async_playwright
URL = 'https://rekka24h.kr/rekka-24h/?nogate=1&v=801t'
UA = 'Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage','--mute-audio'])
        ctx = await b.new_context(viewport={'width':440,'height':1000}, device_scale_factor=1.5, user_agent=UA, is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        await pg.goto(URL, wait_until='domcontentloaded', timeout=90000)
        await pg.wait_for_function("window.rkDaily && window.rkDaily.data().date === '2026-12-19'", timeout=40000)
        await pg.evaluate("window.rkDaily.open()")
        await pg.wait_for_timeout(1500)
        res = await pg.evaluate("""() => {
          const sels = ['#rkd-sheet .rkd-hd', '#rkd-badge', '#rkd-now', '#rkd-cap', '#rkd-checks', '#rkd-vid', '#rkd-hist-list', '#rkd-sheet .rkd-note'];
          const boxes = sels.map(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return {s, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height)}; }).filter(Boolean);
          const overlaps = [];
          for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
            const a = boxes[i], b2 = boxes[j];
            const ox = Math.min(a.x + a.w, b2.x + b2.w) - Math.max(a.x, b2.x);
            const oy = Math.min(a.y + a.h, b2.y + b2.h) - Math.max(a.y, b2.y);
            if (ox > 1 && oy > 1) overlaps.push([a.s, b2.s, ox, oy]);
          }
          const sh = document.getElementById('rkd-sheet').getBoundingClientRect();
          const chips = Array.from(document.querySelectorAll('#rkd-checks .rkd-ck')).map(e => { const r = e.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y)}; });
          return {boxes, overlaps, sheet: {x: Math.round(sh.x), y: Math.round(sh.y), w: Math.round(sh.width), h: Math.round(sh.height)},
            chips, innerW: innerWidth, scrollW: document.documentElement.scrollWidth};
        }""")
        print(json.dumps(res, ensure_ascii=False))
        await b.close()
asyncio.run(main())
