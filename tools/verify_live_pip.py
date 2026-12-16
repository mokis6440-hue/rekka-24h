#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v732 실서버 검증 — 미니 떠있는 창(PIP)

   https://mokis6440-hue.github.io/rekka-24h/  (실서버 · GitHub Pages)
   폰 393×852 : CCTV → [미니창] → 끌어 옮기기 → 계산기 함께 → 크기 2단 → [크게] → 다시 띄워 [닫기]
   PC 1280×800: [메인 모니터] → 홍보영상 → [미니창] → 끌어 옮기기 → 메뉴 함께 → [크게] → [닫기]
"""
import json, os, sys
from playwright.sync_api import sync_playwright
import _pw

URL = "https://mokis6440-hue.github.io/rekka-24h/"
OUT = "/workspace/shots/v732live"
os.makedirs(OUT, exist_ok=True)

FAIL = []
def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok: FAIL.append(name + " :: " + str(detail))

ST = """()=>{
 function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]; }
 var p=document.getElementById('rkpip');
 return {pip:window.rkPip?window.rkPip.state():null, pipHidden:p?p.hidden:null, pipRect:R(p),
   loaded:!!window.__rkPip732,
   tvParent:(function(){var t=document.getElementById('rk-tv611');return t&&t.parentNode?(t.parentNode.id||t.parentNode.className):null;})(),
   tv:(function(){try{var s=window.rkTV611.state();return {ch:s.ch,open:s.open};}catch(e){return String(e);}})(),
   rktv:(function(){var v=document.getElementById('rkt-v');return v?(!v.paused&&v.readyState>1):null;})(),
   rktvT:(function(){var v=document.getElementById('rkt-v');return v?(v.currentTime||0):0;})(),
   mv:(function(){try{return window.rkMV723.state();}catch(e){return String(e);}})(),
   btns:{tv:!!document.getElementById('rkt-pip'), bot:!!document.getElementById('rkmv-pip'), wall:!!document.getElementById('gtw-pip')},
   overlays:(function(){var a=[],k=document.body.children;for(var i=0;i<k.length;i++){var e=k[i];if(!e.id||e.hidden)continue;var cs=getComputedStyle(e);if(cs.display==='none')continue;var r=e.getBoundingClientRect();if(r.width*r.height<4000)continue;a.push(e.id+' z='+cs.zIndex);}return a;})()
 };}"""

def perm(pg):
    for _ in range(3):
        if pg.locator("#rkp-later").count():
            try: pg.click("#rkp-later", timeout=2500)
            except Exception: pass
        pg.wait_for_timeout(500)

def drag(pg, x0, y0, x1, y1):
    pg.mouse.move(x0, y0); pg.mouse.down()
    for i in range(1, 11):
        pg.mouse.move(x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10)
        pg.wait_for_timeout(16)
    pg.mouse.up(); pg.wait_for_timeout(320)

def mobile():
    with sync_playwright() as p:
        br = _pw.launch(p)
        ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
            user_agent="Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
            geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(URL, wait_until="domcontentloaded")
        pg.wait_for_timeout(8000); perm(pg)
        st = pg.evaluate(ST)
        check("폰 · 실서버에 v732(PIP)가 올라왔다", st["loaded"] is True and pg.locator("#rkpip").count() == 1, st["loaded"])
        pg.screenshot(path=OUT + "/m_00_gate.png")

        pg.locator('#gt-pages .gt-ch[data-k="cctv"]').first.click()
        pg.wait_for_timeout(5000); perm(pg)
        st = pg.evaluate(ST)
        check("폰 · CCTV 채널이 1번 모니터에 떴다", st["tv"]["open"] is True, st["tv"])
        check("폰 · [미니창] 단추가 모니터 머리줄에 있다", st["btns"]["tv"] is True, st["btns"])
        pg.screenshot(path=OUT + "/m_01_tv.png")

        pg.locator("#rkt-pip").first.click(); pg.wait_for_timeout(1200); perm(pg)
        st = pg.evaluate(ST); r = st["pipRect"] or [0,0,0,0]
        pg.screenshot(path=OUT + "/m_02_pip.png")
        check("폰 · 미니창이 떴다(164×108)", st["pip"]["on"] is True and abs(r[2]-164) <= 3 and abs(r[3]-108) <= 3, (st["pip"], r))
        check("폰 · 채널이 미니창 안으로 들어갔다", st["tvParent"] == "rkpip-vp" and st["tv"]["open"] is True, (st["tvParent"], st["tv"]))
        check("폰 · 채널이 빠진 1번 모니터에 안내 판이 섰다",
              pg.evaluate("()=>{var s=document.getElementById('rkpip-stage');var g=document.getElementById('rk-gate');return !!(g&&g.classList.contains('rkpip-tvaway')&&s);}") is True)

        drag(pg, r[0] + 40, r[1] + 9, 60, 95)
        st = pg.evaluate(ST); r2 = st["pipRect"]
        pg.screenshot(path=OUT + "/m_03_drag.png")
        check("폰 · 끌어서 자리를 옮겼다", abs(r2[0]-r[0]) > 20 and abs(r2[1]-r[1]) > 20, (r, r2))
        drag(pg, r2[0] + 40, r2[1] + 9, -400, -400)
        st = pg.evaluate(ST); r3 = st["pipRect"]
        check("폰 · 화면 밖으로 나가지 않고 왼쪽 위에 붙는다", r3[0] == 0 and r3[1] == 0, r3)

        pg.locator('#gt-pages .gt-ch[data-k="fee"]').first.click()
        pg.wait_for_timeout(3500); perm(pg)
        st = pg.evaluate(ST)
        pg.screenshot(path=OUT + "/m_04_menu.png")
        check("폰 · 계산기를 함께 쓴다 — 미니창이 위에 그대로", st["pip"]["on"] is True and st["tvParent"] == "rkpip-vp"
              and bool([o for o in st["overlays"] if o.startswith("rkpip")]), (st["pip"], st["overlays"]))

        pg.locator("#rkpip-size").first.click(); pg.wait_for_timeout(700)
        st = pg.evaluate(ST); r4 = st["pipRect"]
        pg.screenshot(path=OUT + "/m_05_mid.png")
        check("폰 · [중간]으로 커진다", r4[2] > r3[2] + 20 and r4[0]+r4[2] <= 393 and r4[1]+r4[3] <= 852, r4)
        pg.locator("#rkpip-size").first.click(); pg.wait_for_timeout(500)

        pg.locator("#rkpip-big").first.click(); pg.wait_for_timeout(1600); perm(pg)
        st = pg.evaluate(ST)
        pg.screenshot(path=OUT + "/m_06_restore.png")
        check("폰 · [크게]로 원래 1번 모니터로 복귀", st["pip"]["on"] is False and st["tvParent"] == "gt-stage", (st["pip"], st["tvParent"]))

        pg.wait_for_timeout(900)
        if pg.locator("#rkt-pip").count():
            pg.locator("#rkt-pip").first.click(); pg.wait_for_timeout(1000)
            pg.locator("#rkpip-x").first.click(); pg.wait_for_timeout(1300)
            st = pg.evaluate(ST)
            pg.screenshot(path=OUT + "/m_07_close.png")
            check("폰 · [닫기]로 미니창이 닫히고 채널도 꺼진다", st["pip"]["on"] is False and st["tv"]["ch"] != "cctv", (st["pip"], st["tv"]))

        print("\nPAGEERRORS:", errs[:6])
        check("폰 · pageerror 0건", len(errs) == 0, errs[:2])
        br.close()

def pc():
    with sync_playwright() as p:
        br = _pw.launch(p)
        ctx = br.new_context(viewport={"width": 1280, "height": 800},
            geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
        pg.goto(URL, wait_until="domcontentloaded")
        pg.wait_for_timeout(8000); perm(pg)
        st = pg.evaluate(ST)
        check("PC · 실서버에 v732(PIP)가 올라왔다", st["loaded"] is True, st["loaded"])
        pg.screenshot(path=OUT + "/pc_00_gate.png")
        pg.locator("#rkl-hdtv").first.click(); pg.wait_for_timeout(3500); perm(pg)
        pg.evaluate("()=>{try{window.rkMap710&&window.rkMap710.auto&&window.rkMap710.auto(false);}catch(e){}}")
        pg.evaluate("()=>{try{window.rkTV611.play('promo');}catch(e){}}")
        pg.wait_for_timeout(2500); perm(pg)
        for i in range(14):
            st = pg.evaluate(ST)
            if st["rktv"] and st["rktvT"] > 0.2: break
            try:
                if pg.locator("#rkt-play").is_visible(): pg.locator("#rkt-play").first.click()
                elif i == 2: pg.locator("#rk-tv611 .rkt-screen").first.click()
            except Exception: pass
            pg.wait_for_timeout(1200)
        st = pg.evaluate(ST)
        check("PC · 1번 모니터에서 홍보영상 재생 중", st["rktv"] is True, (st["rktv"], st["rktvT"]))
        pg.screenshot(path=OUT + "/pc_01_tv.png")

        check("PC · [미니창] 단추가 있다", pg.locator("#rkt-pip").count() == 1)
        pg.locator("#rkt-pip").first.click(); pg.wait_for_timeout(1100); perm(pg)
        st = pg.evaluate(ST); r = st["pipRect"] or [0,0,0,0]
        pg.screenshot(path=OUT + "/pc_02_pip.png")
        check("PC · 미니창이 떴다(280×180)", st["pip"]["on"] is True and abs(r[2]-280) <= 3 and abs(r[3]-180) <= 3, r)
        t0 = st["rktvT"] or 0
        for _ in range(10):
            pg.wait_for_timeout(900)
            st = pg.evaluate(ST)
            if st["rktv"] and st["rktvT"] > t0 + 0.3: break
        check("PC · 미니창에서도 영상이 계속 흐른다", st["rktv"] is True and st["rktvT"] > t0 + 0.3, (st["rktv"], t0, st["rktvT"]))

        drag(pg, r[0] + 60, r[1] + 9, 220, 150)
        st = pg.evaluate(ST); r2 = st["pipRect"]
        pg.screenshot(path=OUT + "/pc_03_drag.png")
        check("PC · 끌어서 옮겼다", abs(r2[0]-r[0]) > 20 and abs(r2[1]-r[1]) > 20, (r, r2))

        pg.locator('#gt-pages .gt-ch[data-k="fee"]').first.click()
        pg.wait_for_timeout(3500); perm(pg)
        st = pg.evaluate(ST)
        pg.screenshot(path=OUT + "/pc_04_menu.png")
        check("PC · 메뉴를 함께 써도 미니창이 위에 있다", st["pip"]["on"] is True and bool([o for o in st["overlays"] if o.startswith("rkpip")]), (st["pip"], st["overlays"]))
        check("PC · 그동안 채널도 살아 있다", st["tv"]["open"] is True and st["tvParent"] == "rkpip-vp", (st["tv"], st["tvParent"]))
        pg.locator("#rkpip-x").first.click(); pg.wait_for_timeout(1400)
        st = pg.evaluate(ST)
        pg.screenshot(path=OUT + "/pc_05_close.png")
        check("PC · [닫기]로 닫힌다", st["pip"]["on"] is False, st["pip"])

        print("\nPAGEERRORS:", errs[:6])
        check("PC · pageerror 0건", len(errs) == 0, errs[:2])
        br.close()

which = sys.argv[1] if len(sys.argv) > 1 else "both"
if which in ("both", "m"): mobile()
if which in ("both", "pc"): pc()
print("\n=== FAIL ===" if FAIL else "\n=== ALL PASS ===")
for f in FAIL: print(" -", f)
