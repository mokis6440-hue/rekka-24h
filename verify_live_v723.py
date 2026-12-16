#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v723 실서버 확인 — https://rekka24h.kr/rekka-24h/ (배포본)
   · 새 파일(rk-mv-v723) 실제 로드 · 1번/2번/3번 터치 · [접기] · [2×2] · pageerror 0
   python3 verify_live_v723.py [m|pc|all]"""
import json, os, sys
from playwright.sync_api import sync_playwright
import _pw
URL = "https://rekka24h.kr/rekka-24h/"
OUT = "/workspace/shots/v723_live"; os.makedirs(OUT, exist_ok=True)
FAIL = []
def check(n, ok, d=""):
    print(("PASS " if ok else "FAIL ") + n + ((" — " + str(d)) if d else ""), flush=True)
    if not ok: FAIL.append(n + " :: " + str(d))
ST = "()=>{ try { return window.rkMV723 ? window.rkMV723.state() : null; } catch(e){ return {err:String(e)}; } }"
G = """()=>{ function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return {l:Math.round(b.left),t:Math.round(b.top),w:Math.round(b.width),h:Math.round(b.height),r:Math.round(b.right),b:Math.round(b.bottom)}; }
 var q=function(s){ return document.querySelector(s); };
 return {bot:R(document.getElementById('rkmv-bot')), t2:R(document.getElementById('rkmv-t2')), top:R(q('.gt-top')), bar:R(q('.gt-bar')),
   hd:R(document.getElementById('rkmv-hd-b')), pages:R(q('#gt-pages')), hosts:[].slice.call(document.body.querySelectorAll('.rkmv-host')).map(function(e){ return e.id||'el'; }),
   wrap:[q('#rk-gate .gt-wrap').scrollHeight, q('#rk-gate .gt-wrap').clientHeight]}; }"""
def run(tag, w, h, mobile):
    print("\n==== %s %d×%d ====" % (tag, w, h), flush=True)
    with sync_playwright() as p:
        br = _pw.launch(p, tries=20, wait=20)
        ua = "Mozilla/5.0 (Linux; Android 13) Chrome/124.0 Mobile Safari/537.36" if mobile else "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/124.0 Safari/537.36"
        ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, is_mobile=mobile, has_touch=mobile, user_agent=ua,
                             geolocation={"latitude": 37.3345, "longitude": 126.8636}, permissions=["geolocation"])
        pg = ctx.new_page(); errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
        pg.goto(URL, wait_until="domcontentloaded")
        for i in range(24):
            pg.wait_for_timeout(800)
            if pg.evaluate("()=>!!window.rkMV723"):
                break
        if pg.locator("#rkp-later").count():
            try: pg.click("#rkp-later")
            except Exception: pass
        pg.wait_for_timeout(700)
        check("%s 실서버 — rk-mv-v723 새 파일 로드" % tag, pg.evaluate("!!window.rkMV723"), pg.evaluate("()=>String(!!window.__rkMV723)"))
        check("%s 실서버 — rkMenuRunKey·rkLayersClose 손잡이" % tag,
              pg.evaluate("()=>typeof window.rkMenuRunKey==='function' && typeof window.rkLayersClose==='function'"))
        pg.evaluate("()=>window.rkMap710.tap('cctv')"); pg.wait_for_timeout(2800)
        check("%s 1번 터치 — 단계 1" % tag, pg.evaluate(ST)["step"] == 1, pg.evaluate(ST)["step"])
        pg.evaluate("()=>window.rkMap710.tap('fee')"); pg.wait_for_timeout(3200)
        s2, g2 = pg.evaluate(ST), pg.evaluate(G)
        check("%s 2번 터치 — 상하 2분할 + 통화면에 메뉴 화면" % tag,
              s2["step"] == 2 and (g2["bot"]["h"] or 0) > 150 and len(g2["hosts"]) >= 1, (s2["step"], g2["bot"], g2["hosts"]))
        check("%s 2번 터치 — 한 화면(스크롤 0)" % tag, g2["wrap"][0] <= g2["wrap"][1] + 1, g2["wrap"])
        pg.screenshot(path=OUT + "/%s_tap2.png" % tag)
        pg.evaluate("()=>window.rkGateLayoutSet('top-2split','cctv')"); pg.wait_for_timeout(3000)
        s3, g3 = pg.evaluate(ST), pg.evaluate(G)
        check("%s 3번 터치 — 위 2분할(모니터 + 오른쪽 칸)" % tag,
              s3["step"] == 3 and (g3["t2"]["w"] or 0) > 100 and len(g3["hosts"]) == 2, (s3["step"], g3["t2"], g3["hosts"]))
        pg.screenshot(path=OUT + "/%s_tap3.png" % tag)
        pg.click("#rkmv-fold"); pg.wait_for_timeout(900)
        check("%s [접기] — 위 모니터 접힘" % tag, pg.evaluate(ST)["fold"], pg.evaluate(ST)["fold"])
        pg.screenshot(path=OUT + "/%s_fold.png" % tag)
        pg.click("#rkmv-show"); pg.wait_for_timeout(700)
        pg.evaluate("()=>window.rkGateLayoutSet('grid')"); pg.wait_for_timeout(1200)
        g4 = pg.evaluate(G)
        check("%s [2×2] 복귀 — 격자 살아남" % tag, pg.evaluate(ST)["step"] == 0 and (g4["pages"]["h"] or 0) > 100 and not g4["hosts"], (pg.evaluate(ST)["step"], g4["pages"], g4["hosts"]))
        check("%s pageerror 0건" % tag, len(errs) == 0, errs[:3])
        br.close()
mode = (sys.argv[1] if len(sys.argv) > 1 else "all").lower()
if mode in ("all", "m"): run("m", 393, 852, True)
if mode in ("all", "pc"): run("pc", 1280, 800, False)
print("\n==== 결과 ====")
if FAIL:
    print("실패 %d건" % len(FAIL))
    for f in FAIL: print(" -", f)
    sys.exit(1)
print("전부 통과")
