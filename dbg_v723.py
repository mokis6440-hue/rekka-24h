#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""v723 디버그 — 기능을 열 때 위 모니터 채널이 왜 홍보영상으로 돌아가는지"""
import functools, http.server, json, os, socketserver, sys, threading
from playwright.sync_api import sync_playwright
import _pw

BASE = os.path.dirname(os.path.abspath(__file__))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class TServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True; daemon_threads = True
srv = TServer(("127.0.0.1", 0), functools.partial(Q, directory=BASE))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = "http://127.0.0.1:%d/index.html" % srv.server_address[1]

TV = "()=>{ try{ var s=window.rkTV611.state(); var v=document.getElementById('rkt-v'); return {ch:s.ch, open:s.open, paused:v? v.paused:null, src:(v&&v.currentSrc||'').split('/').pop()}; }catch(e){ return {err:String(e)}; } }"

with sync_playwright() as p:
    br = _pw.launch(p)
    ctx = br.new_context(viewport={"width":393,"height":852}, is_mobile=True, has_touch=True,
        user_agent="Mozilla/5.0 (Linux; Android 13) Chrome/124.0 Mobile Safari/537.36",
        geolocation={"latitude":37.3345,"longitude":126.8636}, permissions=["geolocation"])
    pg = ctx.new_page()
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e)[:160]))
    pg.goto(URL, wait_until="domcontentloaded"); pg.wait_for_timeout(4500)
    if pg.locator("#rkp-later").count():
        try: pg.click("#rkp-later")
        except Exception: pass
    pg.wait_for_timeout(600)
    pg.locator('#gt-pages .gt-ch[data-k="cctv"]').first.click(); pg.wait_for_timeout(2400)
    print("after tap1:", json.dumps(pg.evaluate(TV), ensure_ascii=False))
    print("runKey fee:", pg.evaluate("()=>String(window.rkMenuRunKey && window.rkMenuRunKey('fee'))"))
    for ms in (150, 400, 900, 1600):
        pg.wait_for_timeout(ms)
        print(" +%d:" % ms, json.dumps(pg.evaluate(TV), ensure_ascii=False))
    print("layers:", pg.evaluate("()=>{try{return window.rkNav611.layers();}catch(e){return String(e);}}"))
    print("bodyCls:", pg.evaluate("()=>document.body.className"))
    print("ERRS:", errs[:6])
    br.close()
