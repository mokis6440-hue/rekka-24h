#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v780 마무리 스크린샷 2 — 사용탭 맨 위(v780 카드) · 영어 대화 인사 · 대문"""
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
    pg.wait_for_timeout(800)
    # 돌발 소식 배너 닫기
    pg.evaluate("()=>{try{ document.querySelectorAll('#rk-ntc-banner button, .rk-ntc-x, #rk-ntc-close').forEach(b=>b.click()); }catch(e){} }")
    pg.wait_for_timeout(400)

    pg.evaluate("()=>{try{ window.openGuideSheet(); }catch(e){} }")
    pg.wait_for_timeout(1800)
    pg.evaluate("""()=>{try{ const c=document.querySelector('#guide-sheet .rg-card'); const n=document.getElementById('gd-new-v780');
        if(c) c.scrollTop = 0; if(n) n.scrollIntoView({block:'start'}); }catch(e){} }""")
    pg.wait_for_timeout(900)
    pg.screenshot(path=os.path.join(OUT, "live-23-guide-v780-top.png"))
    pg.evaluate("()=>{try{ closeGuideSheet(); }catch(e){} }")
    pg.wait_for_timeout(800)

    for _ in range(24):
        if pg.evaluate("()=>typeof window.rkVsOpen === 'function'"):
            break
        pg.wait_for_timeout(500)
    pg.evaluate("()=>window.RK_PUB.setLang('en')")
    pg.wait_for_timeout(700)
    pg.evaluate("()=>{try{ window.rkVsOpen(); }catch(e){} }")
    pg.wait_for_timeout(4500)
    pg.screenshot(path=os.path.join(OUT, "live-24-chat-en.png"))
    print("greet:", pg.evaluate("()=>!!document.querySelector('[data-rkpg-greet]')"))

    # 대화방 닫기 — 헤더 오른쪽 X
    pg.mouse.click(326, 29)
    pg.wait_for_timeout(1200)
    pg.evaluate("()=>window.RK_PUB.setLang('ko')")
    pg.wait_for_timeout(1000)
    pg.mouse.click(326, 29)
    pg.wait_for_timeout(1200)
    pg.screenshot(path=os.path.join(OUT, "live-25-home.png"))
    print("vs hidden:", pg.evaluate("()=>{const v=document.getElementById('rk-vs'); return v?v.hidden:'none'}"))
    br.close()
