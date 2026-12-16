#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""PC(1280×800)에서 4채널 '1 레키 AI' 칸의 3D 레키 확인."""
import json, os, sys, time

ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
OUT = "/workspace/shots/live3d_pc"
os.makedirs(OUT, exist_ok=True)
URL = "https://rekka24h.kr/rekka-24h/"

from playwright.sync_api import sync_playwright
pw = None
for a in range(25):
    try:
        pw = sync_playwright().start(); break
    except Exception:
        time.sleep(10)
p = pw
b = None
for a in range(25):
    try:
        b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
                                              "--renderer-process-limit=1", "--autoplay-policy=no-user-gesture-required"])
        break
    except Exception:
        time.sleep(10)
ctx = b.new_context(viewport={"width": 1280, "height": 800}, device_scale_factor=1,
                    permissions=["geolocation", "microphone"], geolocation={"latitude": 37.3345, "longitude": 126.8636})
pg = ctx.new_page()
pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
pg.goto(URL, wait_until="domcontentloaded", timeout=120000)
pg.wait_for_timeout(8000)
pg.evaluate("()=>{try{window.rkVsOpen('talk')}catch(e){}}")
pg.wait_for_timeout(4000)
pg.evaluate("()=>{try{window.rkSplit.ch4()}catch(e){}}")
pg.wait_for_timeout(6000)
pg.screenshot(path=os.path.join(OUT, "ch4_pc.png"))
print(json.dumps(pg.evaluate(r"""()=>{
  const vs=document.getElementById('rk-vs');
  const vids=[...document.querySelectorAll('#rk-vs video.vs-hero-3d')].map(x=>({cls:x.className,paused:x.paused,rs:x.readyState}));
  const face=document.getElementById('vs-face');
  const f=face?face.getBoundingClientRect():null;
  return {lay:vs.getAttribute('data-rklay'), hidden:vs.hidden, vids, cur:window.rkRekki3D?window.rkRekki3D.cur:null,
          face:f?[Math.round(f.x),Math.round(f.y),Math.round(f.width),Math.round(f.height)]:null};
}"""), ensure_ascii=False), flush=True)
# 레키 칸만 잘라 두기
bb = pg.evaluate("()=>{const f=document.getElementById('vs-hero');if(!f)return null;const r=f.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}")
if bb and bb["width"] > 10:
    pg.screenshot(path=os.path.join(OUT, "ch4_cell.png"), clip={"x": max(0, bb["x"]), "y": max(0, bb["y"]), "width": bb["width"], "height": bb["height"]})
    print("cell", bb, flush=True)
ctx.close(); b.close(); pw.stop()
