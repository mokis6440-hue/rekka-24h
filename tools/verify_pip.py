#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v724 검증 — 미니 떠있는 창(PIP)

   폰 393×852 : 카드 터치 → CCTV → [미니창] → 끌어 옮기기 → 계산기 동시 사용
                → [중간] → [크게] 복귀 → 다시 띄워 [닫기]
   PC 1280×800: [메인 모니터] → CCTV → [미니창] → 끌어 옮기기 → 메뉴 동시 사용 → [크게] → [닫기]
"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright
import _pw, _srv

BASE = "/workspace/work/wt-pip"
OUT = "/workspace/shots/v724"
os.makedirs(OUT, exist_ok=True)
srv, URL = _srv.serve(BASE)

FAIL = []
def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name + ((" — " + str(detail)) if detail else ""), flush=True)
    if not ok: FAIL.append(name + " :: " + str(detail))

ST = """()=>{
 function R(e){ if(!e) return null; var b=e.getBoundingClientRect(); return [Math.round(b.left),Math.round(b.top),Math.round(b.width),Math.round(b.height)]; }
 var p=document.getElementById('rkpip');
 var o={pip:window.rkPip?window.rkPip.state():null, pipHidden:p?p.hidden:null, pipRect:R(p),
   tvParent:(function(){var t=document.getElementById('rk-tv611');return t&&t.parentNode?(t.parentNode.id||t.parentNode.className):null;})(),
   tvHidden:(function(){var t=document.getElementById('rk-tv611');return t?t.hidden:null;})(),
   tv:(function(){try{var s=window.rkTV611.state();return {ch:s.ch,open:s.open};}catch(e){return String(e);}})(),
   gateCls:(function(){var g=document.getElementById('rk-gate');return g?g.className:'';})(),
   gateHid:(function(){var g=document.getElementById('rk-gate');return g?g.hidden:null;})(),
   gtTop:R(document.querySelector('#rk-gate .gt-top')), wall:R(document.querySelector('#rk-gate .gt-wall')),
   rktv:(function(){var v=document.getElementById('rkt-v');return v?(!v.paused&&v.readyState>1):null;})(),
   rktvT:(function(){var v=document.getElementById('rkt-v');return v?(v.currentTime||0):0;})(),
   bot:R(document.getElementById('rkmv-bot')), botHid:(function(){var b=document.getElementById('rkmv-bot');return b?b.hidden:null;})(),
   host:(function(){var h=document.querySelector('.rkmv-host');return h?(h.id||'el'):'';})(),
   cctvPlay:(function(){var v=document.getElementById('rkc-v');return v?(!v.paused&&v.readyState>1):null;})(),
   mv:(function(){try{return window.rkMV723.state();}catch(e){return String(e);}})(),
   overlays:(function(){var a=[],k=document.body.children;for(var i=0;i<k.length;i++){var e=k[i];if(!e.id||e.hidden)continue;var cs=getComputedStyle(e);if(cs.display==='none')continue;var r=e.getBoundingClientRect();if(r.width*r.height<4000)continue;a.push(e.id+' z='+cs.zIndex);}return a;})()
 };
 return o;
}"""

def perm(pg):
    for _ in range(3):
        if pg.locator("#rkp-later").count():
            try: pg.click("#rkp-later", timeout=2500)
            except Exception: pass
        pg.wait_for_timeout(500)

def drag(pg, x0, y0, x1, y1):
    pg.mouse.move(x0, y0)
    pg.mouse.down()
    for i in range(1, 11):
        pg.mouse.move(x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10)
        pg.wait_for_timeout(16)
    pg.mouse.up()
    pg.wait_for_timeout(300)

def mobile():
    with sync_playwright() as p:
        br = _pw.launch(p)
        ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
            user_agent="Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
            geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
        pg.goto(URL, wait_until="domcontentloaded")
        pg.wait_for_timeout(6500); perm(pg)
        pg.screenshot(path=OUT + "/m_00_gate.png")

        # ① CCTV 채널 올리기
        pg.locator('#gt-pages .gt-ch[data-k="cctv"]').first.click()
        pg.wait_for_timeout(4500); perm(pg)
        st = pg.evaluate(ST)
        check("폰 · CCTV 채널이 1번 모니터에 떴다", st["tv"]["open"] is True, st["tv"])
        check("폰 · 1번 모니터에 «내 주변 도로 CCTV» 판이 떴다", "rk-cctv" in (st["tvParent"] or "") or st["tv"]["ch"] == "cctv", st["tvParent"])
        preCctv = st["cctvPlay"] is True
        check("폰 · [미니창] 단추가 모니터 머리줄에 있다", pg.locator("#rkt-pip").count() == 1, pg.locator("#rkt-pip").count())
        pg.screenshot(path=OUT + "/m_01_tv.png")

        # ② 미니창으로 띄우기
        pg.locator("#rkt-pip").first.click()
        pg.wait_for_timeout(900); perm(pg)
        st = pg.evaluate(ST)
        pg.screenshot(path=OUT + "/m_02_pip.png")
        check("폰 · 미니창이 떴다", st["pipHidden"] is False and st["pip"]["on"] is True, st["pip"])
        r = st["pipRect"] or [0,0,0,0]
        check("폰 · 미니창 크기 164×108", abs(r[2]-164) <= 2 and abs(r[3]-108) <= 2, r)
        check("폰 · 미니창이 오른쪽 아래 구석", r[0] > 393*0.5 and r[1] > 852*0.5, r)
        check("폰 · 채널 화면이 미니창 안으로 들어갔다", st["tvParent"] == "rkpip-vp", st["tvParent"])
        check("폰 · 채널은 계속 켜져 있다", st["tv"]["open"] is True, st["tv"])
        # 시험 환경에서는 도로공사 CCTV 스트림이 안 붙는 때가 있다 — 붙어 있던 경우에만 «계속»을 본다
        if preCctv:
            check("폰 · CCTV 영상 계속 재생", st["cctvPlay"] is True, st["cctvPlay"])
        else:
            print("SKIP 폰 · CCTV 영상 계속 재생 (시험 환경에 스트림 없음)", flush=True)
        check("폰 · 대문 2×2 카드는 그대로 보인다", st["wall"] is not None and st["wall"][3] > 150, st["wall"])

        # ③ 끌어서 왼쪽 위로
        drag(pg, r[0] + 40, r[1] + 9, 60, 90)
        st = pg.evaluate(ST); r2 = st["pipRect"]
        pg.screenshot(path=OUT + "/m_03_drag.png")
        check("폰 · 끌어서 자리를 옮겼다", abs(r2[0]-r[0]) > 20 and abs(r2[1]-r[1]) > 20, (r, r2))
        check("폰 · 화면 밖으로 나가지 않는다", r2[0] >= 0 and r2[1] >= 0 and r2[0]+r2[2] <= 393 and r2[1]+r2[3] <= 852, r2)
        drag(pg, r2[0] + 40, r2[1] + 9, -300, -300)
        st = pg.evaluate(ST); r3 = st["pipRect"]
        check("폰 · 왼쪽 위 끝에서도 잘리지 않고 붙는다", r3[0] == 0 and r3[1] == 0, r3)

        # ④ 다른 메뉴(표준요금 계산)를 함께 쓰기
        pg.locator('#gt-pages .gt-ch[data-k="fee"]').first.click()
        pg.wait_for_timeout(3200); perm(pg)
        st = pg.evaluate(ST)
        pg.screenshot(path=OUT + "/m_04_menu.png")
        check("폰 · 계산기 화면이 열렸다", st["botHid"] is False and bool(st["host"]), (st["botHid"], st["host"]))
        check("폰 · 계산기를 쓰는 동안 미니창이 그대로 있다", st["pipHidden"] is False and st["pip"]["on"] is True, st["pip"])
        check("폰 · 계산기를 쓰는 동안 채널도 살아 있다", st["tv"]["open"] is True and st["tvParent"] == "rkpip-vp", (st["tv"], st["tvParent"]))
        check("폰 · 미니창이 계산기 화면 위에 떠 있다", bool([o for o in st["overlays"] if o.startswith("rkpip")]), st["overlays"])

        # ⑤ 크기 2단
        pg.locator("#rkpip-size").first.click(); pg.wait_for_timeout(600)
        st = pg.evaluate(ST); r4 = st["pipRect"]
        pg.screenshot(path=OUT + "/m_05_mid.png")
        check("폰 · [중간]으로 커진다", r4[2] > r3[2] + 20, (r3, r4))
        check("폰 · [중간]도 화면 안에 들어온다", r4[0]+r4[2] <= 393 and r4[1]+r4[3] <= 852, r4)
        pg.locator("#rkpip-size").first.click(); pg.wait_for_timeout(500)

        # ⑥ [크게] 원래 메인 모니터로 복귀
        pg.locator("#rkpip-big").first.click(); pg.wait_for_timeout(1500); perm(pg)
        st = pg.evaluate(ST)
        pg.screenshot(path=OUT + "/m_06_restore.png")
        check("폰 · [크게]로 미니창이 닫혔다", st["pipHidden"] is True and st["pip"]["on"] is False, st["pip"])
        check("폰 · 채널이 1번 모니터로 돌아왔다", st["tvParent"] in ("gt-stage", "gt-scr") or st["tvParent"] == "gt-stage", st["tvParent"])
        check("폰 · 위 모니터가 다시 보인다", st["gtTop"] is not None and st["gtTop"][3] > 40, st["gtTop"])

        # ⑥-2 홍보영상(로컬 mp4)으로 «재생이 끊기지 않는지» 확인
        pg.evaluate("()=>{try{window.rkTV611.open('promo');window.rkTV611.play('promo');}catch(e){}}")
        for _ in range(6):
            pg.wait_for_timeout(900)
            if pg.evaluate(ST)["rktv"]: break
        st = pg.evaluate(ST)
        check("폰 · 홍보영상이 재생 중", st["rktv"] is True, st["rktv"])
        pg.locator("#rkt-pip").first.click(); pg.wait_for_timeout(1100)
        st = pg.evaluate(ST)
        pg.screenshot(path=OUT + "/m_06b_promo_pip.png")
        check("폰 · 미니창으로 옮겨도 홍보영상이 계속 재생된다", st["rktv"] is True and st["tvParent"] == "rkpip-vp", (st["rktv"], st["tvParent"]))
        pg.locator("#rkpip-big").first.click(); pg.wait_for_timeout(1200); perm(pg)

        # ⑦ 다시 띄워 [닫기]
        pg.wait_for_timeout(800)
        if pg.locator("#rkt-pip").count():
            pg.locator("#rkt-pip").first.click(); pg.wait_for_timeout(900)
            st = pg.evaluate(ST)
            check("폰 · 다시 띄웠다", st["pip"]["on"] is True, st["pip"])
            pg.locator("#rkpip-x").first.click(); pg.wait_for_timeout(1200)
            st = pg.evaluate(ST)
            pg.screenshot(path=OUT + "/m_07_close.png")
            check("폰 · [닫기]로 미니창이 사라졌다", st["pipHidden"] is True and st["pip"]["on"] is False, st["pip"])
            check("폰 · [닫기]는 보던 채널(CCTV)도 껐다", st["tv"]["ch"] != "cctv", st["tv"])

        print("\nPAGEERRORS:", errs[:8])
        check("폰 · pageerror 0건", len(errs) == 0, errs[:3])
        br.close()

def pc():
    with sync_playwright() as p:
        br = _pw.launch(p)
        ctx = br.new_context(viewport={"width": 1280, "height": 800},
            geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
        pg = ctx.new_page()
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:300]))
        pg.goto(URL, wait_until="domcontentloaded")
        pg.wait_for_timeout(6500); perm(pg)
        pg.screenshot(path=OUT + "/pc_00_gate.png")
        check("PC · 헤더에 [메인 모니터] 단추가 있다", pg.locator("#rkl-hdtv").count() == 1)
        pg.locator("#rkl-hdtv").first.click()
        pg.wait_for_timeout(3200); perm(pg)
        # PC 대문은 아래 메뉴가 알아서 다음 채널로 넘어간다 — 시험 동안은 자동 순환을 멈춘다
        pg.evaluate("()=>{try{window.rkMap710&&window.rkMap710.auto&&window.rkMap710.auto(false);}catch(e){}}")
        pg.evaluate("()=>{try{window.rkTV611.play('promo');}catch(e){}}")
        pg.wait_for_timeout(2200); perm(pg)
        st = pg.evaluate(ST)
        check("PC · 홍보영상 채널이 떴다", st["tv"]["open"] is True, st["tv"])
        for i in range(14):
            st0 = pg.evaluate(ST)
            if st0["rktv"] and st0["rktvT"] > 0.2: break
            try:
                if pg.locator("#rkt-play").is_visible():
                    pg.locator("#rkt-play").first.click()
                elif i == 2:
                    pg.locator("#rk-tv611 .rkt-screen").first.click()
            except Exception: pass
            pg.wait_for_timeout(1200)
        st0 = pg.evaluate(ST)
        check("PC · 1번 모니터에서 재생 중", st0["rktv"] is True, (st0["rktv"], st0["rktvT"]))
        pg.screenshot(path=OUT + "/pc_01_tv.png")

        # ① 미니창
        check("PC · [미니창] 단추가 있다", pg.locator("#rkt-pip").count() == 1)
        pg.locator("#rkt-pip").first.click(); pg.wait_for_timeout(1000); perm(pg)
        st = pg.evaluate(ST); r = st["pipRect"] or [0,0,0,0]
        pg.screenshot(path=OUT + "/pc_02_pip.png")
        check("PC · 미니창이 떴다", st["pipHidden"] is False, st["pip"])
        check("PC · 미니창 크기 280×180", abs(r[2]-280) <= 2 and abs(r[3]-180) <= 2, r)
        check("PC · 채널이 창 안에 있다", st["tvParent"] == "rkpip-vp", st["tvParent"])
        t0 = pg.evaluate(ST)["rktvT"] or 0
        for _ in range(10):
            pg.wait_for_timeout(900)
            st = pg.evaluate(ST)
            if st["rktv"] and st["rktvT"] > t0 + 0.3: break
        check("PC · 영상이 미니창에서도 계속 재생된다", st["rktv"] is True and st["rktvT"] > t0 + 0.3, (st["rktv"], t0, st["rktvT"]))

        # ② 끌어 옮기기
        drag(pg, r[0] + 60, r[1] + 9, 200, 140)
        st = pg.evaluate(ST); r2 = st["pipRect"]
        pg.screenshot(path=OUT + "/pc_03_drag.png")
        check("PC · 끌어서 옮겼다", abs(r2[0]-r[0]) > 20, (r, r2))
        drag(pg, r2[0] + 60, r2[1] + 9, 2000, 2000)
        st = pg.evaluate(ST); r3 = st["pipRect"]
        check("PC · 오른쪽 아래 끝에서도 화면 안에 붙는다", r3[0]+r3[2] <= 1280 and r3[1]+r3[3] <= 800, r3)

        # ③ 크기 2단 → 크게 복귀
        pg.locator("#rkpip-size").first.click(); pg.wait_for_timeout(500)
        st = pg.evaluate(ST); r4 = st["pipRect"]
        check("PC · [중간]으로 커진다", r4[2] > r3[2] + 20, (r3, r4))
        pg.locator("#rkpip-size").first.click(); pg.wait_for_timeout(400)
        pg.locator("#rkpip-big").first.click(); pg.wait_for_timeout(1400); perm(pg)
        st = pg.evaluate(ST)
        pg.screenshot(path=OUT + "/pc_04_restore.png")
        check("PC · [크게]로 복귀", st["pipHidden"] is True and st["pip"]["on"] is False, st["pip"])
        check("PC · 채널이 1번 모니터로 돌아왔다", st["tvParent"] == "gt-stage", st["tvParent"])

        # ④ 다시 띄워 → 다른 메뉴(표준요금 계산)를 함께 → [닫기]
        pg.wait_for_timeout(700)
        check("PC · [크게] 뒤에도 [미니창] 단추가 그대로 있다", pg.locator("#rkt-pip").count() == 1)
        pg.locator("#rkt-pip").first.click(); pg.wait_for_timeout(900); perm(pg)
        st = pg.evaluate(ST)
        check("PC · 다시 띄웠다", st["pip"]["on"] is True, st["pip"])
        pg.locator('#gt-pages .gt-ch[data-k="fee"]').first.click()
        pg.wait_for_timeout(3200); perm(pg)
        st = pg.evaluate(ST)
        pg.screenshot(path=OUT + "/pc_06_menu.png")
        check("PC · 다른 메뉴를 여는 동안 미니창이 위에 떠 있다",
              st["pip"]["on"] is True and bool([o for o in st["overlays"] if o.startswith("rkpip")]), (st["pip"], st["overlays"]))
        check("PC · 그동안 채널도 살아 있다", st["tv"]["open"] is True and st["tvParent"] == "rkpip-vp", (st["tv"], st["tvParent"]))
        pg.locator("#rkpip-x").first.click(); pg.wait_for_timeout(1200)
        st = pg.evaluate(ST)
        pg.screenshot(path=OUT + "/pc_07_close.png")
        check("PC · [닫기]로 미니창이 사라졌다", st["pipHidden"] is True and st["pip"]["on"] is False, st["pip"])

        print("\nPAGEERRORS:", errs[:8])
        check("PC · pageerror 0건", len(errs) == 0, errs[:3])
        br.close()

which = sys.argv[1] if len(sys.argv) > 1 else "both"
if which in ("both", "m"): mobile()
if which in ("both", "pc"): pc()
print("\n=== FAIL ===" if FAIL else "\n=== ALL PASS ===")
for f in FAIL: print(" -", f)
