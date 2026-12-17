#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import os, time, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
URL = "https://rekka24h.kr/rekka-24h/?v=790&cb=%d" % int(time.time())
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(8000)
    pg.evaluate("()=>{ try{ localStorage.removeItem('rk_admin_key_v1'); }catch(e){} }")
    pg.evaluate("()=>{ try{ window.rkPublicOpen && rkPublicOpen({}); }catch(e){} }"); pg.wait_for_timeout(4500)
    pg.evaluate("()=>{const bs=document.querySelectorAll('#rkpb-root .rkpb-roles button'); if(bs[2]) bs[2].click();}")
    for i in range(10):
        pg.wait_for_timeout(600)
        print(i, json.dumps(pg.evaluate("""()=>{const vis=(e)=>{if(!e)return null;const r=e.getBoundingClientRect();const cs=getComputedStyle(e);return r.width>4&&r.height>4&&cs.display!=='none';};
          const s=document.getElementById('admin-sheet'), inp=document.getElementById('adm-key-inp');
          return {sheetHidden:s?s.hidden:null, lock:vis(document.getElementById('adm-lock')), input:vis(inp),
            warn:vis(document.getElementById('rk-adm-warn')), pin:vis(document.getElementById('rk-pin-ask'))};}"""), ensure_ascii=False), flush=True)
    print("ERR", errs[:5], flush=True)
    br.close()
