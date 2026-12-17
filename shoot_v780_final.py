#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v780 마무리 스크린샷 — 사용탭(v780 카드) · 영어 대화 인사 · 대문(🌐 단추)"""
import os, time
from playwright.sync_api import sync_playwright

URL = "https://rekka24h.kr/rekka-24h/index.html"
OUT = "/workspace/shots/pub-v780"

with sync_playwright() as p:
    br = None
    for i in range(8):
        try:
            br = p.chromium.launch(args=["--no-sandbox", "--disable-gpu", "--renderer-process-limit=1", "--disable-dev-shm-usage"])
            break
        except Exception:
            time.sleep(20)
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                         geolocation={"latitude": 37.3868, "longitude": 126.8636},
                         permissions=["geolocation"], locale="ko-KR")
    pg = ctx.new_page()
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(5200)
    pg.evaluate("()=>{try{const d=document.getElementById('rk-perm');if(d) d.remove()}catch(e){}}")
    pg.wait_for_timeout(600)

    # 사용탭 (v780 카드)
    pg.evaluate("()=>{try{ window.openGuideSheet(); }catch(e){} }")
    pg.wait_for_timeout(1600)
    pg.evaluate("()=>{try{ const n=document.getElementById('gd-new-v780'); if(n) n.scrollIntoView({block:'center'}); }catch(e){} }")
    pg.wait_for_timeout(900)
    pg.screenshot(path=os.path.join(OUT, "live-20-guide-v780.png"))
    pg.evaluate("()=>{try{ closeGuideSheet(); }catch(e){} }")
    pg.wait_for_timeout(700)

    # 영어 대화 인사
    for _ in range(24):
        if pg.evaluate("()=>typeof window.rkVsOpen === 'function'"):
            break
        pg.wait_for_timeout(500)
    pg.evaluate("()=>window.RK_PUB.setLang('en')")
    pg.wait_for_timeout(800)
    pg.evaluate("()=>{try{ window.rkVsOpen(); }catch(e){} }")
    pg.wait_for_timeout(4200)
    pg.screenshot(path=os.path.join(OUT, "live-21-chat-en.png"))
    print("greet:", pg.evaluate("()=>!!document.querySelector('[data-rkpg-greet]')"))

    # 한국어로 되돌리고 대문
    pg.evaluate("()=>window.RK_PUB.setLang('ko')")
    pg.evaluate("""()=>{ try{ const x=document.querySelector('#rk-vs .vs-x, #rk-vs [data-vs="close"]'); if(x) x.click(); }catch(e){}
        try{ if(window.rkVsExit) window.rkVsExit(); }catch(e){}
        try{ const v=document.getElementById('rk-vs'); if(v){ v.hidden=true; v.setAttribute('data-st','idle'); } }catch(e){} }""")
    pg.wait_for_timeout(1200)
    pg.screenshot(path=os.path.join(OUT, "live-22-home.png"))
    br.close()
