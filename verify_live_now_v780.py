#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v780 실서버 확인 — ① 대문 머리줄 🌐 ② LIVE TV 「내 위치」 3D 레키 마커 · 주소 중복 정리"""
import os, time
from playwright.sync_api import sync_playwright

URL = "https://rekka24h.kr/rekka-24h/index.html"
OUT = "/workspace/shots/pub-v780"
os.makedirs(OUT, exist_ok=True)
errs = []

with sync_playwright() as p:
    br = None
    for i in range(8):
        try:
            br = p.chromium.launch(args=["--no-sandbox", "--disable-gpu", "--renderer-process-limit=1", "--disable-dev-shm-usage"])
            break
        except Exception as e:
            print("retry", i, str(e)[:60], flush=True)
            time.sleep(20)
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                         geolocation={"latitude": 37.3868, "longitude": 126.8636},
                         permissions=["geolocation"], locale="ko-KR")
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(5200)
    pg.evaluate("()=>{try{const d=document.getElementById('rk-perm');if(d) d.remove()}catch(e){}}")
    for sel in ["#rkp-later", "#rk-welcome-x", "#rk-guide-x"]:
        try:
            el = pg.query_selector(sel)
            if el and el.is_visible():
                el.click(timeout=1000)
                pg.wait_for_timeout(250)
        except Exception:
            pass
    pg.wait_for_timeout(700)
    h = pg.evaluate("""()=>{const b=document.getElementById('rkpb-lang-btn'); const t=document.querySelector('#rkla .rkla-tel');
        if(!b) return {ok:false}; const rb=b.getBoundingClientRect(), rt=t?t.getBoundingClientRect():null;
        const ov = rt? !(rb.right<=rt.left+1||rb.left>=rt.right-1||rb.bottom<=rt.top+1||rb.top>=rt.bottom-1) : false;
        return {ok:true, inHd:b.classList.contains('in-hd'), overlap:ov, txt:b.textContent.trim()};}""")
    print("HEADER:", h, flush=True)
    pg.screenshot(path=os.path.join(OUT, "live-0-home.png"))

    # 내 위치 채널 열기
    pg.evaluate("""()=>{const bs=[...document.querySelectorAll('#rkla-live button, #rkla-live [role=button]')];
        const b=bs.find(e=>e.textContent.trim()==='내 위치'); if(b) b.click();}""")
    pg.wait_for_timeout(5200)
    n = pg.evaluate("""()=>{const box=document.getElementById('rkla-live-map');
        return {hasIframe: !!(box&&box.querySelector('iframe')), hasOur: !!document.getElementById('rkpb-nowmap'),
          marker: !!document.querySelector('.rkpb-nowmark img'),
          img: (document.querySelector('.rkpb-nowmark img')||{}).src||'',
          addr: (document.getElementById('rkla-live-addr')||{}).textContent||'',
          coord: (document.getElementById('rkla-live-coord')||{}).textContent||''};}""")
    print("NOWMAP:", n, flush=True)
    pg.screenshot(path=os.path.join(OUT, "live-0b-nowmap.png"))
    print("ERRS:", errs[:4], flush=True)
    br.close()
