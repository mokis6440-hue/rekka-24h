#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v786 실서버 — 3D 레키 클립 순환(가만히 있어도 몇 초마다 바뀌는지) 확인."""
import json, os
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
from playwright.sync_api import sync_playwright
URL = "https://rekka24h.kr/rekka-24h/?v=786&cb=%d" % os.getpid()

with sync_playwright() as p:
    b = p.chromium.launch(env=ENV)
    ctx = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
                        locale="ko-KR", permissions=["geolocation"], service_workers="block",
                        geolocation={"latitude": 37.3345, "longitude": 126.8636})
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="load", timeout=120000)
    pg.wait_for_timeout(3200)
    pg.evaluate("""()=>{try{const bs=[...document.querySelectorAll('button,a,div[role="button"]')];
      const b2=bs.find(x=>/나중에/.test((x.textContent||'').trim())); if(b2)b2.click();}catch(e){}}""")
    pg.evaluate("()=>{try{window.rkGateHide&&window.rkGateHide()}catch(e){}}")
    pg.wait_for_timeout(1500)
    seen = []
    for i in range(12):          # 24초
        k = pg.evaluate("""()=>{const v=document.getElementById('rkh3-v');
            return v? {k: v.getAttribute('data-k'), src:(v.currentSrc||v.src||'').split('/').pop().split('?')[0], paused:v.paused} : null;}""")
        seen.append(k)
        pg.wait_for_timeout(2000)
    clips = []
    for s in seen:
        if s and s.get("src") and (not clips or clips[-1] != s["src"]):
            clips.append(s["src"])
    print(json.dumps({"samples": seen, "distinct": clips, "count": len(clips), "errs": errs[:3]}, ensure_ascii=False, indent=1))
    pg.screenshot(path="/workspace/shots/v786/80-live-clip-cycle.png")
    b.close()
