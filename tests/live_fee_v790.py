#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 실서버 마무리 — ① 요금계산 타일 직행 확인 ② 꺼내기 제목 정리 확인"""
import os, time, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
OUT = "/workspace/shots/v790live"; os.makedirs(OUT, exist_ok=True)
from playwright.sync_api import sync_playwright
URL = "https://rekka24h.kr/rekka-24h/?v=790&cb=%d" % int(time.time())
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(9000)
    # 유리 폴더 바둑판 「요금계산」 칸
    how = pg.evaluate("""()=>{const vis=(e)=>{const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&getComputedStyle(e).display!=='none';};
      const c=[...document.querySelectorAll('[data-uxk="fee"]')].filter(vis)[0]; if(c){c.click(); return 'cell';}
      return 'run:'+(window.rklaRunApp?!!window.rklaRunApp('fee'):'no');}""")
    pg.wait_for_timeout(2600)
    st = pg.evaluate("""()=>{const vis=(e)=>{if(!e)return false;const r=e.getBoundingClientRect();return r.width>4&&r.height>4;};
      return {intro:vis(document.getElementById('rkm')), calc:vis(document.getElementById('fold-view')),
        tabs: [...document.querySelectorAll('.rkc789-tab')].map(b=>b.textContent.trim())};}""")
    print("FEE-DIRECT", how, json.dumps(st, ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "m-calc-open.png"))
    # 꺼내기 → 제목
    b = pg.query_selector('.rkc789-page[data-p="opt"] .rk3-mdf')
    if b:
        b.evaluate("el=>el.click()"); pg.wait_for_timeout(1000)
        print("DOCK-TITLE", pg.evaluate("()=>{const d=document.querySelector('#rk3-dock-calc .rk3-dk b'); return d?d.textContent:null;}"), flush=True)
        pg.screenshot(path=os.path.join(OUT, "m-calc-pull2.png"))
    print("ERR", errs[:4], flush=True)
    br.close()
