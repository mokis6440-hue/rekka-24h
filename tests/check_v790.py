#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 중간 점검 — 폰: 계산기/CCTV/관리자 3단 · 꺼내기 → 닫기 복귀 · 관리자 잠금"""
import os, time, threading, functools, json, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = "/workspace/work/wt-v790"
OUT = "/workspace/shots/v790"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs",
       "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright


class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html?v=790&cb=%d" % (srv.server_address[1], int(time.time()))

JS_INFO = r"""() => {
  const box = (e)=>{ if(!e) return null; const r=e.getBoundingClientRect(); return {x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}; };
  const panel = document.querySelector('#fold-view[data-panel="calc"]');
  const px = (k)=> panel && panel.querySelector('.rkc789-page[data-p="'+k+'"]');
  const fee = px('fee');
  return {
    tabs: [...document.querySelectorAll('.rkc789-tab')].map(b=>b.textContent.trim()),
    feeFirst: fee ? (fee.children[0] ? (fee.children[0].id || fee.children[0].className || fee.children[0].tagName) : null) : null,
    feeKids: fee ? [...fee.children].map(c=>({tag:c.tagName.toLowerCase(), id:c.id||'', cls:String(c.className).slice(0,40), open:c.open===true, tables:c.querySelectorAll('table').length})) : null,
    optPins: [...document.querySelectorAll('.rkc789-page[data-p="opt"] .rk3-mdf')].length,
    optMods: [...document.querySelectorAll('.rkc789-page[data-p="opt"] .rk3-mod')].map(e=>e.getAttribute('data-rk3title')||(e.querySelector('summary')||{}).textContent?.trim().slice(0,24)||e.id),
    dock: box(document.querySelector('.rkc789-page[data-p="calc"] #rk3-dock-calc')),
    dockItems: [...document.querySelectorAll('#rk3-dock-calc .rk3-dk')].map(d=>({t:d.querySelector('b').textContent, bodyKids:[...d.querySelector('.rk3-dk-b').children].map(c=>c.id||c.className)})),
    wrapCls: (()=>{const w=document.querySelector('.rkc789-wrap'); return w?w.className:null;})()
  };
}"""

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2,
                         is_mobile=True, has_touch=True,
                         permissions=["geolocation", "camera", "microphone"],
                         geolocation={"latitude": 37.3345, "longitude": 126.8636},
                         user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 "
                                    "(KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.on("console", lambda m: errs.append("CONSOLE:" + m.text[:160]) if m.type == "error" else None)
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(6500)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}")
        pg.wait_for_timeout(200)

    # ── 계산기
    pg.evaluate("()=>{ try{ if(window.openCalculator) openCalculator(); }catch(e){} }")
    pg.wait_for_timeout(2600)
    info = pg.evaluate(JS_INFO)
    print("CALC", json.dumps(info, ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "p-calc-1.png"))

    # 꺼내기 버튼 클릭 → 작업대
    btn = pg.query_selector('.rkc789-page[data-p="opt"] .rk3-mdf')
    print("PINBTN", bool(btn), flush=True)
    if btn:
        btn.evaluate("el=>el.click()")
        pg.wait_for_timeout(900)
        print("AFTER-PULL", json.dumps(pg.evaluate(JS_INFO), ensure_ascii=False), flush=True)
        pg.screenshot(path=os.path.join(OUT, "p-calc-pulled.png"))
        # 닫기
        cl = pg.query_selector('#rk3-dock-calc .rk3-dk button[data-a="close"]')
        print("CLOSEBTN", bool(cl), flush=True)
        if cl:
            cl.evaluate("el=>el.click()")
            pg.wait_for_timeout(900)
            print("AFTER-CLOSE", json.dumps(pg.evaluate(JS_INFO), ensure_ascii=False), flush=True)
            pg.screenshot(path=os.path.join(OUT, "p-calc-closed.png"))

    print("ERR", errs[:6], flush=True)
    br.close()
