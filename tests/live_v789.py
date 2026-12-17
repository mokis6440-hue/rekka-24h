#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v789 실서버 검수 — 첫 화면 배지 · 오늘의 레키 창 · 1:1 대화방 · CCTV 지도 · 관리자 경고"""
import os, sys, time, json
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
OUT = "/workspace/shots/v789"
os.makedirs(OUT, exist_ok=True)
from playwright.sync_api import sync_playwright

URL = "https://mokis6440-hue.github.io/rekka-24h/?v=789&cb=%d" % int(time.time())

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
    pg.on("pageerror", lambda e: errs.append(str(e)[:140]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(8000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove(); const t=document.getElementById('rk-idle-tip'); if(t)t.remove();}")
        pg.wait_for_timeout(300)

    # ① 첫 화면 배지
    print("HOME", json.dumps(pg.evaluate("""()=>{const b=document.getElementById('rkd-home');
      if(!b) return {home:false};
      const r=b.getBoundingClientRect(), pn=b.parentElement.getBoundingClientRect();
      return {home:true, txt:b.innerText.replace('\\n',' · '), y:Math.round(r.y), h:Math.round(r.height),
              inside:(r.left>=pn.left-1&&r.right<=pn.right+1&&r.bottom<=pn.bottom+1)};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "live-789-home.png"))

    # ② 오늘의 레키 창
    pg.evaluate("()=>window.rkDaily.open()")
    pg.wait_for_timeout(2600)
    print("SHEET", json.dumps(pg.evaluate("""()=>{const s=document.getElementById('rkd-sheet'), v=document.getElementById('rkd-vid');
      return {open:!s.hidden, playing:v?(!v.paused&&v.currentTime>0):null, t:v?Math.round(v.currentTime*10)/10:null,
              w:v?v.videoWidth:null, badge:(document.getElementById('rkd-badge')||{}).textContent,
              hist:(document.getElementById('rkd-hist-cnt')||{}).textContent,
              checks:document.querySelectorAll('#rkd-sheet .rkd-ck').length};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "live-789-sheet.png"))
    pg.evaluate("()=>window.rkDaily.close()")
    pg.wait_for_timeout(600)

    # ③ 1:1 대화방 — 빈 칸 0
    pg.evaluate("()=>{ const f=window.rkVsOpen||window.rkEnterChat; if(f) f.call(window); }")
    pg.wait_for_timeout(9000)
    pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove(); const t=document.getElementById('rk-idle-tip'); if(t)t.remove();}")
    pg.wait_for_timeout(600)
    print("ROOM", json.dumps(pg.evaluate("""()=>{
      const bb=(s)=>{const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect();
        return {y:Math.round(r.y),h:Math.round(r.height),b:Math.round(r.bottom)};};
      const sc=bb('#rk-vs .vs-scroll'), dk=bb('#rk-vs .vs-dock'), nv=bb('#rk-vs #rk-vs-nav'), tk=bb('#rk-vs .vs-talk');
      const vid=document.querySelector('#rk-vs video.vs-hero-3d');
      return {sc,dk,nv,tk, gap1:dk&&sc?Math.round(dk.y-sc.b):null,
              gap2:(nv&&dk)?Math.round(nv.y-dk.b):null, gap3:(tk&&nv)?Math.round(tk.y-nv.b):null,
              tvShadow:getComputedStyle(document.getElementById('vs-tv-main')).boxShadow.slice(0,12),
              vid: vid?{w:Math.round(vid.getBoundingClientRect().width),h:Math.round(vid.getBoundingClientRect().height),
                        fit:getComputedStyle(vid).objectFit, blend:getComputedStyle(vid).mixBlendMode}:null};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "live-789-room.png"))
    pg.evaluate("()=>{ try{ if(window.rkVsEnd) rkVsEnd(); }catch(e){} }")
    pg.wait_for_timeout(1500)

    # ④ CCTV 지도
    pg.evaluate("()=>{ if(window.rkCctvOpen) rkCctvOpen({}); }")
    pg.wait_for_timeout(7000)
    pg.evaluate("()=>{const t=document.getElementById('rk-idle-tip'); if(t)t.remove(); const b=document.getElementById('cctv-more'); if(b) b.classList.add('show','hot');}")
    pg.wait_for_timeout(700)
    print("CCTV", json.dumps(pg.evaluate("""()=>{const b=document.getElementById('cctv-more'), m=document.getElementById('cctv-map');
      if(!b||!m) return {found:false}; const br=b.getBoundingClientRect(), mr=m.getBoundingClientRect();
      const tabs=document.querySelector('#cctv-map > .cctv-maptabs'), ring=document.querySelector('#cctv-map .cctv-ringcap');
      const tr=tabs?tabs.getBoundingClientRect():null, rr=ring?ring.getBoundingClientRect():null;
      return {found:true, parent:b.parentNode.id, belowMap: br.y>=mr.bottom-1,
              tab:{y:Math.round(tr.y-mr.y), h:Math.round(tr.height), x:Math.round(tr.x-mr.x)},
              ring:{y:Math.round(rr.y-mr.y), h:Math.round(rr.height)},
              overlap: (rr&&tr)? (rr.top < tr.bottom - 1) : null,
              tabBg: tabs?getComputedStyle(tabs).backgroundColor:null};}"""), ensure_ascii=False), flush=True)
    try:
        pg.query_selector('#cctv-map').screenshot(path=os.path.join(OUT, "live-789-cctv-map.png"))
    except Exception as e:
        print("shot", str(e)[:80])
    pg.screenshot(path=os.path.join(OUT, "live-789-cctv.png"))

    print("ERR", errs[:6], flush=True)
    br.close()
