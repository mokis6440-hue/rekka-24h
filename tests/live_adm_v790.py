#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 최종 실서버 — 관리자 2-1 카드 정리 확인 + 폰 3단 전체 컷"""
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
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(8000)
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){}; try{ openAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(2600)
    pg.evaluate("()=>{ try{ rk3admPage('21'); }catch(e){} }"); pg.wait_for_timeout(700)
    print("CHIPS", json.dumps(pg.evaluate("""()=>[...document.querySelectorAll('#rk3adm .rk3adm-col[data-g="21"] .cr-tab')].map(b=>{
      const r=b.getBoundingClientRect(); return {t:b.textContent.trim().slice(0,8), w:Math.round(r.width), h:Math.round(r.height), pins:b.querySelectorAll('.rk3-mdf').length};})"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "m-adm-p21.png"))
    # 카드 톡 → 1페이지 작업대
    pg.evaluate("""()=>{const b=document.querySelector('#rk3adm .rk3adm-col[data-g="21"] .cr-tab'); if(b) b.click();}""")
    pg.wait_for_timeout(1800)
    print("PULL", json.dumps(pg.evaluate("""()=>{const w=document.getElementById('rk3adm'); const d=document.getElementById('rk3adm-dk');
      return {page:w?w.getAttribute('data-page'):null, dock:!!d, title:d?d.querySelector('b').textContent:null,
        listIn:(document.getElementById('adm-list')||{}).parentNode?.className};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "m-adm-pull.png"))
    pg.evaluate("()=>{const b=document.querySelector('#rk3adm-dk button[data-a=\"close\"]'); if(b) b.click();}"); pg.wait_for_timeout(1200)
    print("CLOSE", json.dumps(pg.evaluate("""()=>{const d=document.getElementById('rk3adm-dk'); return {dock:!!d};}"""), ensure_ascii=False), flush=True)
    print("ERR", errs[:4], flush=True)
    br.close()
