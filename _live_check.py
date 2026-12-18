# -*- coding: utf-8 -*-
import asyncio, json, sys
from playwright.async_api import async_playwright

URL = 'https://rekka24h.kr/rekka-24h/?nogate=1&v=801u'
OUT = '/workspace/shots/v801t/'
UA = 'Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox', '--disable-dev-shm-usage', '--mute-audio'])
        ctx = await b.new_context(viewport={'width': 440, 'height': 1000}, device_scale_factor=1.5,
                                  user_agent=UA, is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(URL, wait_until='domcontentloaded', timeout=90000)
        await pg.wait_for_timeout(5000)
        try:
            await pg.wait_for_function("window.rkDaily && window.rkDaily.data && window.rkDaily.data().date === '2026-12-19'", timeout=30000)
        except Exception as e:
            print('WAIT_ERR', e)
        await pg.screenshot(path=OUT + 'live-801t-home.png')

        data = await pg.evaluate("""() => {
          const d = window.rkDaily ? rkDaily.data() : null;
          const h = window.rkDaily ? rkDaily.history() : null;
          const vis = (sel) => { const e = document.querySelector(sel); if (!e) return null; const cs = getComputedStyle(e); return {display: cs.display, visible: e.offsetParent !== null}; };
          const safe = (fn) => { try { return typeof window[fn] === 'function' ? String(window[fn]()).slice(0, 1200) : null; } catch (e) { return 'ERR ' + e; } };
          return { d, vers: window.rkDaily ? rkDaily.version : null,
            hcount: h && h.items ? h.items.length : 0, dates: h && h.items ? h.items.map(i => i.date) : [],
            pill: vis('#rkd-pill'), home: vis('#rkd-home'), chip: vis('#rkd-chip'),
            mem: safe('rkMemSummary'), biz: safe('rkBizSummaryForAi') };
        }""")
        open('/workspace/work/v801t/_live_data.json','w').write(json.dumps(data, ensure_ascii=False)); print('DATA', json.dumps({'vers':data.get('vers'),'date':(data.get('d') or {}).get('date'),'hcount':data.get('hcount'),'dates':data.get('dates'),'pill':data.get('pill'),'chip':data.get('chip')}, ensure_ascii=False))

        opened = await pg.evaluate("() => { try { window.rkDaily.open(); return 'opened'; } catch (e) { return 'ERR ' + e; } }")
        print('OPEN', opened)
        await pg.wait_for_timeout(1800)
        st = await pg.evaluate("""() => {
          const v = document.getElementById('rkd-vid'), s = document.getElementById('rkd-sheet');
          const t = (id) => (document.getElementById(id) || {}).textContent || '';
          return s ? { hidden: s.hidden, badge: t('rkd-badge'), date: t('rkd-hd-date'), cap: t('rkd-cap'),
            checks: Array.from(document.querySelectorAll('#rkd-checks .rkd-ck')).map(x => x.textContent.trim()),
            hist: Array.from(document.querySelectorAll('#rkd-hist-list .rkd-hi')).map(x => x.textContent.trim()),
            histcnt: t('rkd-hist-cnt'),
            histImgs: Array.from(document.querySelectorAll('#rkd-hist-list .rkd-hi img')).map(x => x.getAttribute('src')),
            vid: v ? { paused: v.paused, t: v.currentTime, vw: v.videoWidth, vh: v.videoHeight, ready: v.readyState,
                       src: (v.querySelector('source') || {}).src || v.currentSrc, poster: v.poster } : null,
            img: (document.getElementById('rkd-shot') || {}).src,
            rect: (() => { const r = s.getBoundingClientRect(); return {x: r.x, y: r.y, w: r.width, h: r.height}; })(),
            scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth
          } : null;
        }""")
        print('SHEET', json.dumps(st, ensure_ascii=False))
        await pg.screenshot(path=OUT + 'live-801t-sheet.png')
        await pg.wait_for_timeout(2600)
        st2 = await pg.evaluate("""() => { const v = document.getElementById('rkd-vid'); return v ? {paused: v.paused, t: v.currentTime} : null; }""")
        print('VIDEO_LATER', st2)
        await pg.screenshot(path=OUT + 'live-801t-sheet-2.png')
        print('PAGE_ERRORS', errs[:5])
        await b.close()

asyncio.run(main())
