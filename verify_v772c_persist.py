#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v772c — 볼륨 값이 폰에 남는지(새로 고침 뒤에도 40%) 실서버 확인."""
import os
import time

from playwright.sync_api import sync_playwright

ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs:/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
A = ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu", "--disable-software-rasterizer",
     "--disable-features=VizDisplayCompositor", "--renderer-process-limit=1",
     "--autoplay-policy=no-user-gesture-required"]
URL = "https://rekka24h.kr/rekka-24h/index.html"


def run():
    with sync_playwright() as p:
        b = p.chromium.launch(args=A, env=ENV)
        ctx = b.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True, locale="ko-KR")
        pg = ctx.new_page()
        pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
        pg.wait_for_timeout(6000)
        try:
            l = pg.query_selector("#rkp-later")
            if l and l.is_visible():
                l.click()
        except Exception:
            pass
        pg.evaluate("()=>{try{window.rklaSetStyle('fan')}catch(e){}}")
        pg.wait_for_timeout(2200)
        rail = pg.query_selector("#rkla-live-vol-rail").bounding_box()
        cx = rail["x"] + rail["width"] / 2
        pg.mouse.move(cx, rail["y"] + rail["height"] * 0.6)
        pg.mouse.down()
        pg.mouse.move(cx, rail["y"] + rail["height"] * 0.6, steps=2)
        pg.mouse.up()
        pg.wait_for_timeout(300)
        v1 = pg.evaluate("()=>document.getElementById('rkla-live-vol').getAttribute('aria-valuenow')")
        ls = pg.evaluate("()=>localStorage.getItem('rk-tv-vol-v621')")
        pg.reload(wait_until="domcontentloaded")
        pg.wait_for_timeout(6000)
        try:
            l = pg.query_selector("#rkp-later")
            if l and l.is_visible():
                l.click()
        except Exception:
            pass
        pg.evaluate("()=>{try{window.rklaSetStyle('fan')}catch(e){}}")
        pg.wait_for_timeout(2200)
        v2 = pg.evaluate("()=>document.getElementById('rkla-live-vol').getAttribute('aria-valuenow')")
        print("set", v1, "saved", ls, "after reload", v2, flush=True)
        print("PASS" if v2 == v1 else "FAIL", flush=True)
        b.close()


for i in range(3):
    try:
        run()
        break
    except Exception as e:
        print("retry", i, str(e)[:120], flush=True)
        time.sleep(3)
