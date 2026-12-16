#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""실서버(rekka24h.kr)에서 3D 레키 영상 확인 — 대문 · 1:1 상담방 · 4채널(1 레키 AI)."""
import json
import os
import sys
import time

ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.cache/chlibs/usr/lib/x86_64-linux-gnu"}
OUT = sys.argv[1] if len(sys.argv) > 1 else "/workspace/shots/live3d"
URL = "https://rekka24h.kr/rekka-24h/"
os.makedirs(OUT, exist_ok=True)

from playwright.sync_api import sync_playwright
pw = None
for a in range(30):
    try:
        pw = sync_playwright().start(); break
    except Exception:
        time.sleep(10)
p = pw
b = None
for a in range(30):
    try:
        b = p.chromium.launch(env=ENV, args=["--no-sandbox", "--disable-gpu", "--disable-dev-shm-usage",
                                              "--renderer-process-limit=1", "--autoplay-policy=no-user-gesture-required"])
        break
    except Exception:
        time.sleep(10)
ctx = b.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
                    permissions=["geolocation", "microphone"], geolocation={"latitude": 37.3345, "longitude": 126.8636})
pg = ctx.new_page()
errs = []
pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
pg.add_init_script("setInterval(function(){var d=document.getElementById('rk-perm');if(d&&d.parentNode)d.parentNode.removeChild(d);},80);")
pg.goto(URL, wait_until="domcontentloaded", timeout=120000)
pg.wait_for_timeout(9000)

pg.screenshot(path=os.path.join(OUT, "1_gate.png"))
print("gate", json.dumps(pg.evaluate(r"""()=>{
  const box=document.querySelector('#rk-gate .gt-rk-box');
  if(!box) return null;
  const v=[...box.querySelectorAll('video.gt-rk-v')].map(x=>({cls:x.className,paused:x.paused,rs:x.readyState,w:x.videoWidth}));
  return {vids:v, arms:(()=>{const a=box.querySelector('.rkl-arms');return a?getComputedStyle(a).display:null})(),
          fx:(()=>{const f=box.querySelector('.rk-face-fx');return f?getComputedStyle(f).display:null})(),
          size:[Math.round(box.getBoundingClientRect().width),Math.round(box.getBoundingClientRect().height)]};
}"""), ensure_ascii=False), flush=True)

pg.evaluate("()=>{try{window.rkVsOpen('talk')}catch(e){}}")
pg.wait_for_timeout(6000)
pg.screenshot(path=os.path.join(OUT, "2_vs.png"))
print("vs", json.dumps(pg.evaluate(r"""()=>{
  const vs=document.getElementById('rk-vs'), face=document.getElementById('vs-face');
  const vids=[...document.querySelectorAll('#rk-vs video.vs-hero-3d')].map(x=>({cls:x.className,paused:x.paused,rs:x.readyState,w:x.videoWidth}));
  return {vsCls:vs.className, faceCls:face?face.className:null, vids,
    arms:(()=>{const a=face&&face.querySelector('.rkl-arms');return a?getComputedStyle(a).display:null})(),
    fx:(()=>{const f=face&&face.querySelector('.rk-face-fx');return f?getComputedStyle(f).display:null})(),
    rk3d:!!(window.rkRekki3D&&window.rkRekki3D.live), cur:window.rkRekki3D?window.rkRekki3D.cur:null,
    face:[face?Math.round(face.getBoundingClientRect().width):0,face?Math.round(face.getBoundingClientRect().height):0]};
}"""), ensure_ascii=False), flush=True)
# 말하기 전환
pg.evaluate("""()=>{try{window.rkVsSub('[ai] 안녕하세요! 24시 레키입니다. 무엇을 도와드릴까요?');}catch(e){}
  try{var v=document.getElementById('rk-vs');v.setAttribute('data-st','answer');}catch(e){}
  try{if(window.rkVsHeroImg)window.rkVsHeroImg('answer');}catch(e){}}""")
pg.wait_for_timeout(1400)
pg.screenshot(path=os.path.join(OUT, "3_vs_speaking.png"))
print("speak", json.dumps(pg.evaluate("()=>window.rkRekki3D?window.rkRekki3D.cur:null"), ensure_ascii=False), flush=True)

# 4채널
pg.evaluate("()=>{try{window.rkSplit.ch4()}catch(e){}}")
pg.wait_for_timeout(5000)
pg.screenshot(path=os.path.join(OUT, "4_ch4.png"))
pg.wait_for_timeout(1500)
pg.screenshot(path=os.path.join(OUT, "5_ch4b.png"))
print("ch4", json.dumps(pg.evaluate(r"""()=>{
  const vs=document.getElementById('rk-vs');
  const vids=[...document.querySelectorAll('#rk-vs video.vs-hero-3d')].map(x=>({cls:x.className,paused:x.paused,rs:x.readyState}));
  return {hidden:vs.hidden, lay:vs.getAttribute('data-rklay'), vids, cur:window.rkRekki3D?window.rkRekki3D.cur:null};
}"""), ensure_ascii=False), flush=True)
print("errors", json.dumps(errs[:6], ensure_ascii=False), flush=True)
ctx.close(); b.close(); pw.stop()
