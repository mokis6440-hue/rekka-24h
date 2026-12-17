#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 — 첫 화면 미니 카드 확인: 미니 지도 저작권 박스 / 네이버 검색창 프리뷰 / 카테고리 칩 겹침"""
import os, time, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
OUT = "/workspace/shots/v790live"
from playwright.sync_api import sync_playwright
URL = "https://rekka24h.kr/rekka-24h/?v=790&cb=%d" % int(time.time())
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(9500)
    print(json.dumps(pg.evaluate("""()=>{const vis=(e)=>{if(!e)return false;const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&getComputedStyle(e).display!=='none';};
      const box=(e)=>{const r=e.getBoundingClientRect();return {x:Math.round(r.x),r:Math.round(r.right),y:Math.round(r.y),b:Math.round(r.bottom)};};
      const nv=[...document.querySelectorAll('.rk-nv')].filter(vis).map(e=>box(e));
      const mini=[...document.querySelectorAll('.rk3-minimap')].filter(vis).length;
      const tabs=document.getElementById('rk-dock-tabs'), tr=document.getElementById('rk-dock-tr');
      return {nv:nv, mini:mini, tabs: tabs?box(tabs):null, tr: tr?box(tr):null,
        overlap: (tabs&&tr)? Math.max(0, Math.round(tabs.getBoundingClientRect().right - tr.getBoundingClientRect().left)) : null};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "home-mini.png"))
    print("ERR", errs[:4], flush=True)
    br.close()
