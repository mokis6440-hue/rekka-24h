#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""실서버(v788) 1:1 대화방 — 상단 빈 흰 화면·레키 AI 흰 카드 잘림 재현/진단"""
import os, sys, time, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
OUT = "/workspace/shots/v789"
os.makedirs(OUT, exist_ok=True)
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else "https://rekka24h.kr/?v=788"
TAG = sys.argv[2] if len(sys.argv) > 2 else "live"

PROBE = r"""() => {
  const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return {id:el.id||'', cls:String(el.className||'').slice(0,40),
            x:Math.round(r.x), y:Math.round(r.y), w:Math.round(r.width), h:Math.round(r.height),
            disp:cs.display, pos:cs.position, flex:cs.flex, ov:cs.overflow, bg:cs.backgroundColor, tr:cs.transform}; };
  const vs = document.getElementById('rk-vs');
  const o = {win:{w:innerWidth,h:innerHeight}, vs: box(vs), st: vs && vs.getAttribute('data-st'),
             cls: vs ? vs.className : '', kids: {}};
  if (vs) [...vs.children].forEach(k => { o.kids[(k.id||k.className||k.tagName)] = box(k); });
  const sc = document.querySelector('#rk-vs .vs-scroll');
  o.scroll = box(sc);
  o.mid = box(document.querySelector('#rk-vs .vs-mid'));
  o.hero = box(document.querySelector('#rk-vs .vs-hero'));
  o.lekki = box(document.querySelector('#rk-vs .vs-hero-lekki'));
  o.img = box(document.querySelector('#rk-vs #vs-hero-img'));
  o.mic = box(document.querySelector('#rk-vs .vs-mic, #rk-vs .vs-wave, #rk-vs .vs-vol'));
  o.talk = box(document.querySelector('#rk-vs .vs-talk'));
  o.cell1 = box(document.querySelector('#rk-cell-ret'));
  const conv = document.querySelector('#rk-vs .vs-hero-img');
  o.imgNatural = conv ? {nw: conv.naturalWidth, nh: conv.naturalHeight, src: conv.currentSrc,
                         fit: getComputedStyle(conv).objectFit, w: conv.clientWidth, h: conv.clientHeight} : null;
  return o;
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 440, "height": 1000}, device_scale_factor=2,
                         is_mobile=True, has_touch=True,
                         permissions=["geolocation", "camera", "microphone"],
                         geolocation={"latitude": 37.3345, "longitude": 126.8636},
                         user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 "
                                    "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("pageerror:" + str(e)[:160]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(7000)
    for _ in range(3):
        pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }")
        pg.wait_for_timeout(300)
    pg.screenshot(path=os.path.join(OUT, "%s-first.png" % TAG))
    pg.evaluate("() => { const f = window.rkVsOpen || window.rkEnterChat || window.openVoice; if (f) f.call(window); }")
    pg.wait_for_timeout(5000)
    pg.evaluate("() => { const d=document.getElementById('rk-perm'); if(d) d.remove(); }")
    pg.wait_for_timeout(800)
    d = pg.evaluate(PROBE)
    print(json.dumps(d, ensure_ascii=False, indent=1)[:4000], flush=True)
    pg.screenshot(path=os.path.join(OUT, "%s-room.png" % TAG))
    print("ERRORS", errs[:6], flush=True)
    br.close()
