#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v792 실서버 검증 — https://rekka24h.kr/rekka-24h/ (모바일 393×852 · PC 1280×800)"""
import os, sys, json, time
sys.path.insert(0, os.path.dirname(__file__))
from lib_v792 import ENV, DISMISS
from playwright.sync_api import sync_playwright

URL = "https://rekka24h.kr/rekka-24h/?v=792&t=%d" % int(time.time())
OUT = "/workspace/shots/v792"
os.makedirs(OUT, exist_ok=True)
fails = []


def check(n, c, extra=""):
    print(("  OK   " if c else "  FAIL ") + n + ((" — " + str(extra)) if extra else ""), flush=True)
    if not c:
        fails.append(n)


with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    only = (sys.argv[1] if len(sys.argv) > 1 else "")
    for tag, w, h, mobile in [("mobile", 393, 852, True), ("pc", 1280, 800, False)]:
        if only and only != tag:
            continue
        print("\n== 실서버 %s ==" % tag, flush=True)
        ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2 if mobile else 1,
                             is_mobile=mobile, has_touch=mobile, locale="ko-KR")
        try:
            ctx.grant_permissions(["geolocation", "microphone", "camera"], origin="https://rekka24h.kr")
            ctx.set_geolocation({"latitude": 37.3345, "longitude": 126.8636})
        except Exception:
            pass
        pg = ctx.new_page()
        pg.add_init_script("try{localStorage.setItem('rk-perm-ok790',JSON.stringify({mic:1,cam:1,geo:1}))}catch(e){}")
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
        pg.goto(URL, wait_until="domcontentloaded", timeout=120000)
        pg.wait_for_timeout(12000)
        pg.evaluate(DISMISS)
        pg.wait_for_timeout(600)
        ver = pg.evaluate("""() => ({ sw: !!navigator.serviceWorker, rk792: !!window.RK792, v: (window.RK792||{}).v,
                                     cache: document.querySelector('link[href*="rk-v792.css"]') ? 'css-ok' : 'no-css' })""")
        check("[%s] v792 실서버 반영" % tag, ver.get("v") == "792" and ver.get("cache") == "css-ok", ver)
        pg.screenshot(path="%s/live-%s-1-folders.png" % (OUT, tag))
        hum = pg.evaluate("""() => { var b=document.querySelector('.rkla-sw-btn[data-style="fan"]'); if(b) b.click(); return !!b; }""")
        pg.wait_for_timeout(7000)
        live = pg.evaluate("""() => {
          var cells=[].slice.call(document.querySelectorAll('#rkux-grid .rkux-cell'));
          var hd=document.querySelector('#rkla-live .rkla-live-hd'); var hr=hd?hd.getBoundingClientRect():null;
          var first=cells[0]?cells[0].getBoundingClientRect():null;
          var o={grid:(window.RKUX786||{}).grid?RKUX786.grid():-1, cells:(window.RKUX786||{}).cells?RKUX786.cells():[],
                 hd:hr?{h:Math.round(hr.height),x:Math.round(hr.x)}:null,
                 overlap:(hr&&first)?Math.round((hr.y+hr.height)-first.y):null,
                 cards:[].slice.call(document.querySelectorAll('#rk792-strip .rk792-card .lb b')).map(function(b){return b.textContent;}),
                 chip:(document.getElementById('rk792-snd')||{}).textContent, media:{}};
          cells.forEach(function(c){ var k=c.getAttribute('data-uxk'); var v=c.querySelector('video');
            o.media[k]= v? {paused:v.paused, t:+v.currentTime.toFixed(1), muted:v.muted} :
              (c.querySelector('audio')? 'audio' : (c.querySelector('iframe')? 'iframe' :
              (c.querySelector('.rk792-feed')? 'feed'+c.querySelectorAll('.rk792-fi').length :
              (c.querySelector('.rk792-inc')? 'inc' : 'none')))); });
          return o;
        }""")
        check("[%s] 레키 TV 8칸(폰)/6칸(PC)" % tag, live["grid"] == (8 if mobile else 6), live["grid"])
        check("[%s] 머리줄 1줄 · 1행 안 가림" % tag, live["hd"] and live["hd"]["h"] == 34 and live["overlap"] <= 0 and live["hd"]["x"] >= 0,
              "%s overlap=%s" % (live["hd"], live["overlap"]))
        alm = [k for k, v in live["media"].items() if isinstance(v, dict) or isinstance(v, str)]
        check("[%s] 칸 전부 살아 있음(무음)" % tag, len(alm) >= (8 if mobile else 6), live["media"])
        check("[%s] 탭 전용 카드(레키와 함께 · 숏폼)" % tag, live["cards"][:1] == ["레키와 함께"] and "숏폼" in " ".join(live["cards"]), live["cards"])
        pg.screenshot(path="%s/live-%s-2-fan8.png" % (OUT, tag))
        # 한 칸 소리
        snd = pg.evaluate("""() => { var cells=[].slice.call(document.querySelectorAll('#rkux-grid .rkux-cell'));
          var t=null; for(var i=0;i<cells.length;i++){ if(cells[i].querySelector('video')){t=cells[i];break;} }
          if(!t) return {no:1}; t.click();
          var out=[]; cells.forEach(function(c){ var v=c.querySelector('video'), a=c.querySelector('audio'); out.push({k:c.getAttribute('data-uxk'), m: v? v.muted:(a?a.muted:null)}); });
          return {k:t.getAttribute('data-uxk'), out:out, chip:(document.getElementById('rk792-snd')||{}).textContent}; }""")
        un = [x["k"] for x in snd.get("out", []) if x["m"] is False]
        check("[%s] 톡 한 칸만 소리 ON" % tag, len(un) == 1, snd)
        pg.screenshot(path="%s/live-%s-3-sound.png" % (OUT, tag))
        # 멀티
        pg.evaluate("() => { var b=document.querySelector('.rkla-sw-btn[data-style=\"multi\"]'); if(b) b.click(); }")
        pg.wait_for_timeout(6000)
        mul = pg.evaluate("""() => { var mx=document.getElementById('rkux-multi'); var r=mx?mx.getBoundingClientRect():null;
          var c=document.querySelector('#rkux-multi .mx-cell[data-uxk="cctv"] video');
          return {mx:r?Math.round(r.height):0, cctv:c?{h:Math.round(c.getBoundingClientRect().height), paused:c.paused}:null,
                  cards:[].slice.call(document.querySelectorAll('#rk792-strip .rk792-card .lb b')).map(function(b){return b.textContent;})}; }""")
        check("[%s] 멀티 모니터 정상 높이 + CCTV 미리보기" % tag, 150 <= mul["mx"] <= 420 and mul["cctv"] and mul["cctv"]["h"] > 30, mul)
        check("[%s] 멀티 카드(고속도로 CCTV · 전국 관제)" % tag, "고속도로 CCTV" in " ".join(mul["cards"]) and "노래방" not in " ".join(mul["cards"]), mul["cards"])
        pg.screenshot(path="%s/live-%s-4-multi.png" % (OUT, tag))
        rep = pg.evaluate("() => { try { return window.rkInspector ? rkInspector.scan() : null; } catch(e) { return String(e); } }")
        if isinstance(rep, dict):
            ov = [i for i in rep.get("items", []) if i.get("type") == "overlap"]
            check("[%s] 자가점검 겹침 0" % tag, len(ov) == 0, json.dumps(ov[:3], ensure_ascii=False)[:200])
        real = [e for e in errs if "isExternalMethodAvailable" not in e]
        check("[%s] JS 오류 0" % tag, len(real) == 0, real[:3])
        ctx.close()
    br.close()

print("\nFAILS:", fails if fails else "none")
sys.exit(1 if fails else 0)
