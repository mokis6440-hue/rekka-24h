#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 — 뒤로가기 역순 검증 (실서버)
   계산기: 1 → 2-1 → 2-2 → Back(2-1) → Back(1)
   CCTV : 1 → 2-1 → 2-2 → Back(2-1) → Back(1)
   관리자: 1 → 2-1 → 2-2 → Back(2-1) → Back(1)
"""
import os, time, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
URL = "https://rekka24h.kr/rekka-24h/?v=790&cb=%d" % int(time.time())

CALC_P = "()=>{ try{ return window.rkCalcTabNow?rkCalcTabNow():'?'; }catch(e){ return 'err'; } }"
CCTV_P = "()=>{ try{ return window.rkCctvPageNow?rkCctvPageNow():'?'; }catch(e){ return 'err'; } }"
ADM_P = "()=>{ const w=document.getElementById('rk3adm'); return w?w.getAttribute('data-page'):'?'; }"

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(9000)

    def seq(name, open_js, p2_js, p3_js, state_js):
        pg.evaluate(open_js); pg.wait_for_timeout(3000)
        print(name, "1:", pg.evaluate(state_js), flush=True)
        pg.evaluate(p2_js); pg.wait_for_timeout(1400)
        print(name, "2-1:", pg.evaluate(state_js), flush=True)
        pg.evaluate(p3_js); pg.wait_for_timeout(1400)
        print(name, "2-2:", pg.evaluate(state_js), flush=True)
        pg.go_back(); pg.wait_for_timeout(1500)
        print(name, "BACK1:", pg.evaluate(state_js), flush=True)
        pg.go_back(); pg.wait_for_timeout(1500)
        print(name, "BACK2:", pg.evaluate(state_js), flush=True)
        # 정리
        pg.evaluate("()=>{ try{ if(window.closeCalculator) closeCalculator(); }catch(e){}; var f=document.getElementById('fold-view'); if(f) f.hidden=true; try{ if(window.rkCctvClose) rkCctvClose(); }catch(e){}; try{ if(window.closeAdminSheet) closeAdminSheet(); }catch(e){} }")
        pg.wait_for_timeout(1200)

    seq("CALC",
        "()=>{ try{ openCalculator(); }catch(e){} }",
        "()=>{ try{ rkCalcTab('opt'); }catch(e){} }",
        "()=>{ try{ rkCalcTab('fee'); }catch(e){} }",
        CALC_P)
    seq("CCTV",
        "()=>{ try{ rkCctvOpen({}); }catch(e){} }",
        "()=>{ try{ rkCctvPage(2); }catch(e){} }",
        "()=>{ try{ rkCctvPage(3); }catch(e){} }",
        CCTV_P)
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){} }")
    seq("ADM",
        "()=>{ try{ openAdminSheet(); }catch(e){} }",
        "()=>{ try{ rk3admPage('21'); }catch(e){} }",
        "()=>{ try{ rk3admPage('22'); }catch(e){} }",
        ADM_P)
    print("ERR", errs[:6], flush=True)
    br.close()
