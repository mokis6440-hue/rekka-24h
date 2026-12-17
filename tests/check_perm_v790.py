#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v790 — ① 권한 팝업 안 뜸(다 허용) ② 계산기 2-2 표 먼저 ③ 관리자 경고 겹침"""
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
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000)
    pg.wait_for_timeout(9000)
    print("PERM-ON-LOAD", pg.evaluate("()=>!!document.getElementById('rk-perm')"), flush=True)
    print("PERM-STATES", pg.evaluate("""async()=>{const q=(n)=>navigator.permissions.query({name:n}).then(p=>p.state).catch(()=>'x');
      return [await q('microphone'), await q('camera'), await q('geolocation'), localStorage.getItem('rk-perm-ok790')];}"""), flush=True)
    pg.screenshot(path=os.path.join(OUT, "perm-load.png"))

    # 계산기 2-2 (요금표 먼저)
    pg.evaluate("()=>{ try{ if(window.openCalculator) openCalculator(); }catch(e){} }")
    pg.wait_for_timeout(2600)
    pg.evaluate("()=>{ try{ window.rkCalcTab && window.rkCalcTab('fee'); }catch(e){} }")
    pg.wait_for_timeout(900)
    print("CALC-FEE", json.dumps(pg.evaluate("""()=>{const pg=document.querySelector('.rkc789-page[data-p="fee"]');
      return {first: pg.children[0] ? (pg.children[0].id||pg.children[0].className) : null,
        tables: pg.querySelectorAll('table').length,
        topTableY: (()=>{const t=pg.querySelector('table'); if(!t) return null; const r=t.getBoundingClientRect(); return Math.round(r.y);})(),
        hintY: (()=>{const h=pg.querySelector('.calc-hint'); if(!h) return null; const r=h.getBoundingClientRect(); return Math.round(r.y);})()};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "p-calc-fee.png"))
    pg.evaluate("()=>{ try{ if(window.closeCalculator) closeCalculator(); }catch(e){} var f=document.getElementById('fold-view'); if(f) f.hidden=true; }")
    pg.wait_for_timeout(500)

    # 관리자 경고 겹침 — 시트 머리줄 좌표와 경고 좌표
    pg.evaluate("()=>{ try{ localStorage.removeItem('rk_admin_key_v1'); }catch(e){} }")
    pg.evaluate("()=>{ try{ openAdminSheet(); }catch(e){} }")
    pg.wait_for_timeout(1400)
    print("WARN-GEOM", json.dumps(pg.evaluate("""()=>{const b=(s)=>{const e=document.querySelector(s); if(!e) return null; const r=e.getBoundingClientRect(); return {y:Math.round(r.y),b:Math.round(r.bottom),h:Math.round(r.height)};};
      const w=document.getElementById('rk-adm-warn'); const h=document.querySelector('#admin-sheet .rg-head');
      const wr=w?w.getBoundingClientRect():null;
      return {warn: wr?{y:Math.round(wr.y),b:Math.round(wr.bottom)}:null, head: b('#admin-sheet .rg-head'), card: b('#admin-sheet .rg-card'),
        overlap: (wr && h)? Math.max(0, Math.min(wr.bottom, h.getBoundingClientRect().bottom)-Math.max(wr.top,h.getBoundingClientRect().top)) : null,
        bodyCls: document.body.className.includes('rk-adm-warn-on')};}"""), ensure_ascii=False), flush=True)
    pg.screenshot(path=os.path.join(OUT, "p-adm-warn-geom.png"))
    print("ERR", errs[:5], flush=True)
    br.close()
