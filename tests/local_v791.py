#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import os, sys, time, json, threading, functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT = "/workspace/work/wt-v791"
OUT = "/workspace/shots/v791"
os.makedirs(OUT, exist_ok=True)
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
PORT = srv.server_address[1]
URL = "http://127.0.0.1:%d/index.html?v=791&cb=%d" % (PORT, int(time.time()))

with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox", "--autoplay-policy=no-user-gesture-required"])
    ctx = br.new_context(viewport={"width":393,"height":852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636}, locale="ko-KR",
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(9000)
    print("loaded. rkInspector:", pg.evaluate("()=>typeof window.rkInspector"), "rkRbac:", pg.evaluate("()=>typeof window.rkRbac"), "stage:", pg.evaluate("()=>typeof window.rkStage791"))
    print("errs:", errs[:5])
    # open chat room
    pg.evaluate("()=>{ try{ var g=document.getElementById('rk-gate'); if(g) g.hidden=true; document.body.classList.remove('rk-gate-on'); if(window.rkVsOpen) rkVsOpen(); }catch(e){return e.message} }")
    pg.wait_for_timeout(1500); pg.evaluate("()=>{var d=document.getElementById('rk-perm'); if(d) d.remove();}"); pg.wait_for_timeout(4500)
    pg.screenshot(path=OUT+"/local-room-393.png")
    info = pg.evaluate("""()=>{
      const g=document.getElementById('rk791-greet'); const rb=document.getElementById('rk791-stage-ribbon');
      const o={greet: g?{hidden:g.hidden, txt:g.innerText.slice(0,120), r:g.getBoundingClientRect().toJSON()}:null, ribbon: rb?rb.innerText:null};
      const sp=document.getElementById('rk-vs'); o.vsHidden=sp.hidden; o.errs=[];
      return o; }""")
    print("GREET:", json.dumps(info, ensure_ascii=False)[:600])
    # inspector clean scan
    rep = pg.evaluate("()=>{ try{ return window.rkInspector.scan(); }catch(e){ return {error: e.message}; } }")
    print("SCAN-ROOM:", json.dumps(rep, ensure_ascii=False)[:1500])
    # click welcome chip family (last chip)
    pg.evaluate("()=>{ const b=[...document.querySelectorAll('#rk791-greet .r791g-chip')].pop(); if(b) b.click(); }")
    pg.wait_for_timeout(1500)
    pg.screenshot(path=OUT+"/local-family.png")
    fam = pg.evaluate("()=>{ const f=document.getElementById('rk791-family'); return {on: f?f.classList.contains('on'):false, img: f&&f.querySelector('img')?{nw:f.querySelector('img').naturalWidth, w:f.querySelector('img').getBoundingClientRect().width}:null, ans:(document.getElementById('vs-ans')||{}).innerText}; }")
    print("FAMILY:", json.dumps(fam, ensure_ascii=False)[:500])
    # greet hidden after ask?
    print("greet hidden after ask:", pg.evaluate("()=>{const g=document.getElementById('rk791-greet'); return g?g.hidden:null}"))
    # inspector detection of injected broken element
    det = pg.evaluate("""()=>{
      const box=document.createElement('div');
      box.id='rk-test-broken'; box.setAttribute('style','position:fixed;left:20px;top:400px;z-index:99999;');
      box.innerHTML='<span style="display:block;width:120px;height:20px;background:#fdd;overflow:hidden;white-space:nowrap;">이 글자는 아주 길어서 넘쳐서 잘릴 것입니다</span><span style="position:absolute;left:0;top:0;width:120px;height:20px;">겹치는 글자</span><button style="width:40px;height:20px;overflow:hidden;white-space:nowrap;display:block;">아주 긴 버튼 글씨 잘림</button>';
      (document.getElementById('rk-vs')||document.body).appendChild(box);
      const r=window.rkInspector.scan();
      box.remove();
      return r;
    }""")
    print("SCAN-BROKEN:", json.dumps(det, ensure_ascii=False)[:1200])
    # RBAC non-admin refusal
    pg.evaluate("()=>{ try{ localStorage.removeItem('rk_admin_key_v1'); }catch(e){} }")
    rb1 = pg.evaluate("()=>{ return window.rkRbac.handle('레키야, 지금 화면 점검해 봐','test'); }")
    pg.wait_for_timeout(500)
    print("NONADMIN inspect handled:", rb1, "| ans:", pg.evaluate("()=>(document.getElementById('vs-ans')||{}).innerText.slice(0,120)"))
    # complaint
    pg.evaluate("()=>{ window.rkInspector._clearQueue(); }")
    rb2 = pg.evaluate("()=>{ return window.rkRbac.handle('여기 글자가 잘렸어','test'); }")
    pg.wait_for_timeout(600)
    print("COMPLAINT handled:", rb2, "| complaints:", pg.evaluate("()=>window.rkInspector.complaints().slice(-1)"))
    print("ans2:", pg.evaluate("()=>(document.getElementById('vs-ans')||{}).innerText.slice(0,140)"))
    # admin inspect
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){} }")
    rb3 = pg.evaluate("()=>{ return window.rkRbac.handle('레키야, 지금 화면 점검해 봐','test'); }")
    pg.wait_for_timeout(1200)
    print("ADMIN inspect handled:", rb3, "| card:", pg.evaluate("()=>{const c=document.getElementById('rk791-insp'); return c?{on:c.classList.contains('on'), txt:c.innerText.slice(0,220)}:null}"))
    print("queue:", pg.evaluate("()=>window.rkInspector.queue().slice(-3)"))
    pg.screenshot(path=OUT+"/local-admin-insp.png")
    print("errs2:", errs[:8])
    br.close()
