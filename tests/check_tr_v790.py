#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 — 외국인 집중 모드: 밝은 유리 톤 · 언어 선택 안 잘림 · 음성 파형 움직임"""
import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT = "/workspace/work/wt-v790"
OUT = "/workspace/shots/v790"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html?v=790&cb=%d" % (srv.server_address[1], int(time.time()))
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(7000)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ try{ rkTrOpen && rkTrOpen('vi'); }catch(e){ window.__trerr=String(e); } }")
    pg.wait_for_timeout(1800)
    print("OPEN", pg.evaluate("()=>{const s=document.getElementById('tr-sheet'); return s? {hidden:s.hidden} : null;}"), flush=True)
    pg.evaluate("()=>{ try{ rkTrLangSet && rkTrLangSet('vi'); }catch(e){} }")
    pg.wait_for_timeout(500)
    print("GEOM", json.dumps(pg.evaluate("""()=>{const b=(s)=>{const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return {x:Math.round(r.x),r:Math.round(r.right),w:Math.round(r.width),y:Math.round(r.y),h:Math.round(r.height)};};
      const sel=document.getElementById('tr-lang');
      return {vw: window.innerWidth, card:b('#tr-sheet .tr-card'), head:b('#tr-sheet .tr-head'), lang:b('#tr-lang'), x:b('#tr-sheet .tr-x'),
        langVal: sel? sel.value : null, langScroll: sel? sel.scrollWidth : null, langClient: sel? sel.clientWidth : null,
        wave:b('#tr-wave'), waveBg: (()=>{const w=document.getElementById('tr-wave'); return w?getComputedStyle(w).backgroundColor:null;})(),
        sheetBg: getComputedStyle(document.getElementById('tr-sheet')).backgroundImage.slice(0,80),
        cardBg: getComputedStyle(document.querySelector('#tr-sheet .tr-card')).backgroundImage.slice(0,60)};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "tr-idle.png"))

    # 파형이 실제로 움직이는지 — 두 번 재서 transform 값이 달라야 한다
    pg.evaluate("()=>{ const a=document.getElementById('tr-mic-ko'); if(a) a.classList.add('on'); }")
    pg.wait_for_timeout(700)
    print("TRANS-1", pg.evaluate("()=>[...document.querySelectorAll('#tr-wave .trw-bars i')].slice(0,5).map(e=>e.style.transform)"), flush=True)
    pg.wait_for_timeout(700)
    print("TRANS-2", pg.evaluate("()=>[...document.querySelectorAll('#tr-wave .trw-bars i')].slice(0,5).map(e=>e.style.transform)"), flush=True)
    print("MODE", pg.evaluate("()=>{const w=document.getElementById('tr-wave'); return w?{cls:w.className, lb:w.querySelector('.trw-lb').textContent}:null;}"), flush=True)
    pg.screenshot(path=os.path.join(OUT, "tr-listen.png"))
    pg.evaluate("()=>{ const a=document.getElementById('tr-mic-ko'); if(a) a.classList.remove('on'); }")
    pg.wait_for_timeout(600)
    print("MODE-AFTER", pg.evaluate("()=>{const w=document.getElementById('tr-wave'); return w?{cls:w.className, lb:w.querySelector('.trw-lb').textContent}:null;}"), flush=True)
    print("ERR", errs[:5], flush=True)
    br.close()
