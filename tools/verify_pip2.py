#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v724 검증 ② — 대문 2×2 머리줄 단추 · 통화면 [미니창](메뉴 화면 담기) · 말로 시키기"""
import json, os, sys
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
 return {pip:window.rkPip?window.rkPip.state():null, pipHidden:p?p.hidden:null, pipRect:R(p),
   tvParent:(function(){var t=document.getElementById('rk-tv611');return t&&t.parentNode?(t.parentNode.id||t.parentNode.className):null;})(),
   tv:(function(){try{var s=window.rkTV611.state();return {ch:s.ch,open:s.open};}catch(e){return String(e);}})(),
   mv:(function(){try{return window.rkMV723.state();}catch(e){return String(e);}})(),
   hostIn:(function(){var h=document.querySelector('#rkpip-vp .rkpip-sheet');return h?(h.id||h.className):'';})(),
   hostCell:(function(){var h=document.querySelector('.rkmv-host');return h?(h.id||'el'):'';})(),
   sheetRect:(function(){var h=document.querySelector('#rkpip-vp > .rkpip-sheet');return R(h);})(),
   vpKids:(function(){var v=document.getElementById('rkpip-vp');var a=[];if(!v)return a;for(var i=0;i<v.children.length;i++){var e=v.children[i];a.push((e.id||e.className)+' '+JSON.stringify(R(e)));}return a;})(),
   btns:{tv:!!document.getElementById('rkt-pip'), bot:!!document.getElementById('rkmv-pip'),
         wall:!!document.getElementById('gtw-pip'), top:!!document.getElementById('rkmv-pip-t')},
   toast:(function(){var t=document.getElementById('rk-toast');return t&&!t.hidden?(t.textContent||'').slice(0,90):'';})()
 };}"""

def perm(pg):
    for _ in range(3):
        if pg.locator("#rkp-later").count():
            try: pg.click("#rkp-later", timeout=2500)
            except Exception: pass
        pg.wait_for_timeout(450)

with sync_playwright() as p:
    br = _pw.launch(p)
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36",
        geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs = []
    def _pe(e):
        try:
            errs.append((str(e)[:200] + ' || ' + str(getattr(e, 'stack', ''))[:400]))
        except Exception:
            errs.append('?')
    pg.on("pageerror", _pe)
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(7000); perm(pg)

    st = pg.evaluate(ST)
    check("① 1번 모니터 [미니창] 단추", st["btns"]["tv"] is True, st["btns"])
    check("① 대문 2×2 「상황별 멀티 모니터」 머리줄 [미니창] 단추", st["btns"]["wall"] is True, st["btns"])
    pg.screenshot(path=OUT + "/m2_00_gate.png")

    # ② 2×2 머리줄 단추 — 지금 1번 모니터 채널을 창으로
    pg.locator("#gtw-pip").first.click(); pg.wait_for_timeout(1000); perm(pg)
    st = pg.evaluate(ST)
    pg.screenshot(path=OUT + "/m2_01_wallpip.png")
    check("② 2×2 머리줄 단추로 지금 채널이 미니창에 떴다", st["pip"]["on"] is True and st["pip"]["kind"] == "tv", st["pip"])
    pg.locator("#rkpip-x").first.click(); pg.wait_for_timeout(900); perm(pg)

    # ③ CCTV 채널 → 아래 통화면에 계산기 → 통화면 머리줄 [미니창]
    pg.locator('#gt-pages .gt-ch[data-k="cctv"]').first.click(); pg.wait_for_timeout(4200); perm(pg)
    pg.locator('#gt-pages .gt-ch[data-k="fee"]').first.click(); pg.wait_for_timeout(3200); perm(pg)
    st = pg.evaluate(ST)
    check("③ 아래 통화면에 계산기가 떴다", st["mv"]["step"] >= 2 and bool(st["hostCell"]), (st["mv"], st["hostCell"]))
    check("③ 통화면 머리줄에 [미니창] 단추가 붙었다", st["btns"]["bot"] is True, st["btns"])
    pg.screenshot(path=OUT + "/m2_02_split.png")
    pg.locator("#rkmv-pip").first.click(); pg.wait_for_timeout(1200); perm(pg)
    st = pg.evaluate(ST)
    pg.screenshot(path=OUT + "/m2_03_sheetpip.png")
    check("③ 통화면 머리줄 [미니창]으로 메뉴 화면이 창에 담겼다", st["pip"]["kind"] == "sheet" and st["pip"]["on"] is True, st["pip"])
    check("③ 담긴 메뉴 화면이 미니창 안에 있다", bool(st["hostIn"]), st["hostIn"])
    check("③ 미니창 안에서 화면이 작게 줄어 들어간다(넘치지 않음)",
          st["sheetRect"] is not None and st["sheetRect"][0] >= 218 and st["sheetRect"][1] >= 693
          and st["sheetRect"][2] <= 170 and st["sheetRect"][3] <= 110, (st["sheetRect"], st["vpKids"]))

    # ④ [크게] → 원래 크기로
    pg.locator("#rkpip-big").first.click(); pg.wait_for_timeout(1300); perm(pg)
    st = pg.evaluate(ST)
    pg.screenshot(path=OUT + "/m2_04_sheetbig.png")
    check("④ [크게]로 메뉴 화면이 원래 크기로 돌아왔다", st["pipHidden"] is True and st["pip"]["on"] is False, st["pip"])
    check("④ 메뉴 화면이 다시 화면에 보인다",
          pg.evaluate("()=>{var e=document.querySelector('.rkpip-sheet');if(e)return 'still';var a=document.querySelector('#fold-view');if(!a)return 'no';var r=a.getBoundingClientRect();return r.width>300&&r.height>280;}") is True)

    # ⑤ 말로 «미니창으로 띄워» / «중간으로 키워» / «미니창 닫아»
    if pg.locator("#rkmv-grid").count():
        try: pg.locator("#rkmv-grid").first.click()
        except Exception: pass
    pg.wait_for_timeout(1200); perm(pg)
    pg.evaluate("()=>{try{window.rkTV611.open('promo');}catch(e){}}")
    pg.wait_for_timeout(1800); perm(pg)
    said = pg.evaluate("()=>{try{return window.rkGateSay('미니창으로 띄워')===true;}catch(e){return String(e);}}")
    pg.wait_for_timeout(1100)
    st = pg.evaluate(ST)
    pg.screenshot(path=OUT + "/m2_05_voice.png")
    check("⑤ 말로 «미니창으로 띄워» — 알아들었다", said is True, said)
    check("⑤ 말로 시켜도 미니창이 떴다", st["pip"]["on"] is True and st["pip"]["kind"] == "tv", st["pip"])

    pg.evaluate("()=>{try{return window.rkGateSay('미니창 중간으로 키워')===true;}catch(e){return false;}}")
    pg.wait_for_timeout(800)
    st = pg.evaluate(ST)
    check("⑤ 말로 «중간으로 키워»", st["pip"]["size"] == "m", st["pip"]["size"])
    pg.evaluate("()=>{try{return window.rkGateSay('미니창 닫아')===true;}catch(e){return false;}}")
    pg.wait_for_timeout(1000)
    st = pg.evaluate(ST)
    check("⑤ 말로 «미니창 닫아» — 닫혔다", st["pipHidden"] is True and st["pip"]["on"] is False, st["pip"])
    pg.screenshot(path=OUT + "/m2_06_voicedone.png")

    print("\nPAGEERRORS:", errs[:8])
    check("pageerror 0건", len(errs) == 0, errs[:3])
    br.close()

print("\n=== FAIL ===" if FAIL else "\n=== ALL PASS ===")
for f in FAIL: print(" -", f)
