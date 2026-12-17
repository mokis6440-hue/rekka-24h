#!/usr/bin/env python3
# -*- coding: utf-8 -*-
import os, time, threading, functools, json
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
ROOT = "/workspace/work/wt-v790"
ENV = {**os.environ, "LD_LIBRARY_PATH": "/workspace/.local/chromelibs", "PLAYWRIGHT_BROWSERS_PATH": "/workspace/.cache/ms-playwright"}
from playwright.sync_api import sync_playwright
class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Q, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html?v=790&cb=%d" % (srv.server_address[1], int(time.time()))
ST = r"""() => { const s=document.getElementById('admin-sheet'), b=document.getElementById('adm-body');
  const r=s?s.getBoundingClientRect():null;
  return {sheetHidden: s? s.hidden : null, sheetCls: s? s.className : null, bodyHidden: b? b.hidden:null,
    rect: r?{x:Math.round(r.x),y:Math.round(r.y),w:Math.round(r.width),h:Math.round(r.height)}:null,
    key: (()=>{try{return localStorage.getItem('rk_admin_key_v1');}catch(e){return 'x';}})(),
    listLen: (document.getElementById('adm-list')||{}).innerHTML?.length||0,
    wrap: !!document.getElementById('rk3adm')};}"""
with sync_playwright() as p:
    br = p.chromium.launch(env=ENV, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 393, "height": 852}, device_scale_factor=2, is_mobile=True, has_touch=True,
        permissions=["geolocation","camera","microphone"], geolocation={"latitude":37.3345,"longitude":126.8636},
        user_agent="Mozilla/5.0 (Linux; Android 14; SM-S921N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36")
    pg = ctx.new_page(); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(URL, wait_until="domcontentloaded", timeout=90000); pg.wait_for_timeout(6500)
    for _ in range(3):
        pg.evaluate("()=>{const d=document.getElementById('rk-perm'); if(d)d.remove();}"); pg.wait_for_timeout(200)
    pg.evaluate("()=>{ try{ localStorage.setItem('rk_admin_key_v1','4984'); }catch(e){} }")
    print("BEFORE", json.dumps(pg.evaluate(ST), ensure_ascii=False), flush=True)
    pg.evaluate("()=>{ try{ openAdminSheet(); }catch(e){ window.__e1=String(e); } }")
    pg.wait_for_timeout(300)
    print("T300", json.dumps(pg.evaluate(ST), ensure_ascii=False), flush=True)
    pg.wait_for_timeout(2000)
    print("T2300", json.dumps(pg.evaluate(ST), ensure_ascii=False), flush=True)
    pg.screenshot(path="/workspace/shots/v790/dbg-adm-1.png")
    pg.evaluate("()=>{ try{ window.admTab('erp'); }catch(e){} }")
    pg.wait_for_timeout(1500)
    print("ERP", json.dumps(pg.evaluate(ST), ensure_ascii=False), flush=True)
    pg.screenshot(path="/workspace/shots/v790/dbg-adm-2.png")
    print("ERR", errs[:5], flush=True)
    br.close()
