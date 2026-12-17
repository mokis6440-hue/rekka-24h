#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 — 대문 카테고리 칩 줄 vs 🌐 EN 겹침 / 미니 지도 저작권 박스 위치 찾기"""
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
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(9000)
    pg.screenshot(path=os.path.join(OUT, "home-probe.png"))
    print(json.dumps(pg.evaluate("""()=>{
      const vis=(e)=>{if(!e)return false;const r=e.getBoundingClientRect();return r.width>4&&r.height>4&&getComputedStyle(e).display!=='none';};
      const box=(e)=>{const r=e.getBoundingClientRect();return {x:Math.round(r.x),r:Math.round(r.right),y:Math.round(r.y),b:Math.round(r.bottom),w:Math.round(r.width),h:Math.round(r.height)};};
      const out={};
      /* 카테고리 칩 줄 후보 */
      out.chipRows=[...document.querySelectorAll('[class*="chip"],[class*="cat"],[class*="tab"]')].filter(vis).slice(0,40)
        .map(e=>({cls:String(e.className).slice(0,44), id:e.id, box:box(e), txt:(e.textContent||'').replace(/\\s+/g,' ').trim().slice(0,40)}));
      /* EN · 연필 */
      out.en=[...document.querySelectorAll('button,span,a,div')].filter(vis).filter(e=>/^(EN)$/.test((e.textContent||'').trim()))
        .map(e=>({cls:String(e.className).slice(0,40), id:e.id, box:box(e), parent:String(e.parentElement.className).slice(0,40)}));
      /* 리플릿 저작권 박스 */
      out.attr=[...document.querySelectorAll('.leaflet-control-attribution')].filter(vis).map(e=>({box:box(e), parent:(()=>{let p=e.parentElement; let chain=[]; for(let i=0;i<5&&p;i++){chain.push(p.id?('#'+p.id):('.'+String(p.className).split(' ')[0])); p=p.parentElement;} return chain.join('<');})()}));
      return out;}"""), ensure_ascii=False, indent=1)[:6000], flush=True)
    print("ERR", errs[:4], flush=True)
    br.close()
